# ===========================================================================
# MediScan AI — backend container (Hugging Face Spaces / any Docker host)
# ---------------------------------------------------------------------------
# Runs the REAL hybrid engine:
#   * TorchXRayVision DenseNet-121 (densenet121-res224-all) — 18 findings
#   * The original Keras/VGG16 pneumonia specialist (model/mediscan_model.h5)
#
# Both models are genuinely loaded — nothing is stubbed or mocked. That needs
# roughly 2 GB of RAM, which is why this targets Hugging Face Spaces
# (free CPU tier = 2 vCPU / 16 GB RAM) rather than a 512 MB free dyno.
#
# Hugging Face Spaces expects the app on port 7860 and runs the container as
# uid 1000, so we create a matching `user` and keep all caches under $HOME.
# ===========================================================================

FROM python:3.11-slim

# --- OS packages -----------------------------------------------------------
# libglib2.0-0 : required by opencv-python-headless
# libgomp1     : OpenMP runtime used by torch / scikit-image
RUN apt-get update && apt-get install -y --no-install-recommends \
        libglib2.0-0 \
        libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# --- Non-root user (Hugging Face Spaces runs as uid 1000) ------------------
RUN useradd -m -u 1000 user
USER user

ENV HOME=/home/user \
    PATH=/home/user/.local/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    TF_CPP_MIN_LOG_LEVEL=2

WORKDIR $HOME/app

# --- Python dependencies ---------------------------------------------------
COPY --chown=user:user backend/requirements.txt ./requirements.txt

# numpy is pinned <2 first so TensorFlow doesn't get a 2.x build pulled in.
# torch/torchvision come from the CPU-only index, which keeps the image about
# 2 GB smaller than the default CUDA wheels (there is no GPU on the free tier).
RUN python -m pip install --upgrade pip \
 && python -m pip install "numpy<2.0" \
 && python -m pip install --index-url https://download.pytorch.org/whl/cpu \
        torch torchvision \
 && python -m pip install -r requirements.txt

# --- Application code (includes model/mediscan_model.h5) -------------------
COPY --chown=user:user backend/ ./

# --- Bake the pretrained weights into the image ----------------------------
# Without this, the very first user request pays a ~90 MB download and looks
# like the app has hung. Baking them in makes a cold start just a model load.
RUN python -c "import torchxrayvision as xrv; xrv.models.DenseNet(weights='densenet121-res224-all'); print('XRV weights cached')"

# --- Sanity check at build time -------------------------------------------
# Fail the build loudly if the multi-disease engine cannot load, rather than
# shipping a container that silently degrades to pneumonia-only. The Keras
# specialist is reported but not required (the app degrades gracefully).
RUN python -c "\
from inference import engine; \
s = engine.status(); \
md = s['multiDiseaseModel']; \
pn = s['pneumoniaSpecialist']; \
print('multi-disease :', md['loaded'], md['pathologyCount'], 'pathologies', md['error'] or ''); \
print('pneumonia     :', pn['loaded'], pn['error'] or ''); \
assert md['loaded'], 'multi-disease model failed to load'; \
assert md['pathologyCount'] >= 14, 'unexpected pathology count'"

EXPOSE 7860

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
