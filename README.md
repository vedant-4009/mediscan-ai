---
title: MediScan AI
emoji: 🩻
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
license: mit
short_description: Multi-disease chest X-ray screening (research use only)
---

# MediScan AI 🩻

**Multi-disease chest X-ray analysis** — a research/educational web app that screens a
frontal chest radiograph for **18 findings**, shows per-condition probabilities, renders an
explainable **Grad-CAM** heatmap, and exports a PDF report.

> ⚠️ **Research & educational use only.** MediScan AI is **not** a medical device, has **not**
> been clinically validated, and must **never** be used as a substitute for diagnosis by a
> qualified healthcare professional. Model outputs can be wrong.

---

## What changed in this version (and the honest ML story)

The original MediScan was a **binary pneumonia classifier**: a Keras/VGG16 model (`mediscan_model.h5`)
that only outputs *Normal* vs *Pneumonia*. That single `.h5` file **cannot** be turned into a
7–10+ disease detector by changing code alone — a binary model has no learned representation for
other pathologies. Genuinely detecting more diseases requires **a different model trained on
multi-label chest X-ray data**.

So rather than fake extra classes, this version runs a **hybrid engine** of two *real* models:

| Engine | Model | Role | Source |
| --- | --- | --- | --- |
| **Multi-disease** | `densenet121-res224-all` (DenseNet-121) via **TorchXRayVision** | Predicts independent probabilities for **18 pathologies** | Pretrained on NIH ChestX-ray14, CheXpert, MIMIC-CXR, PadChest |
| **Pneumonia specialist** | The original Keras/VGG16 `mediscan_model.h5` | A focused *second opinion* on pneumonia | Your existing model |

TorchXRayVision is a well-established open-source library whose weights were trained on large,
public, labelled datasets. **No disease names are hard-coded and no predictions are faked** — every
number in the UI comes from a real forward pass through one of these two models. If a model fails to
load (e.g. weights can't be downloaded), the app degrades gracefully and clearly reports which
engine produced the result.

### The 18 conditions screened
Atelectasis, Consolidation, Infiltration, Pneumothorax, Edema, Emphysema, Fibrosis, Pleural
Effusion, Pneumonia, Pleural Thickening, Cardiomegaly, Nodule, Mass, Hernia, Lung Lesion, Fracture,
Lung Opacity, and Enlarged Cardiomediastinum.

---

## Architecture

```
mediscan-ai/
├── backend/                     FastAPI service (Python)
│   ├── main.py                  API: /health, /diseases, /predict
│   ├── model.py                 MediScanEngine — loads & runs both models
│   ├── diseases.py              Metadata for the 18 conditions + recommendations
│   ├── gradcam.py               Real Grad-CAM for both Keras and Torch models
│   ├── utils.py                 Preprocessing, image quality checks
│   ├── selftest.py              Offline smoke test you can run locally
│   ├── requirements.txt         Python dependencies
│   └── model/mediscan_model.h5  Original pneumonia model (kept)
├── frontend/                    React 19 (Create React App)
│   └── src/
│       ├── api/mediscan.js      Single API client (baseURL from env)
│       ├── context/ThemeContext.jsx   Light/dark theme provider
│       ├── components/          UploadCard, ResultCard, HeatmapView,
│       │                        Dashboard, HistoryPanel, Auth, ProfilePage,
│       │                        LandingPage, ThemeToggle
│       ├── App.js               Shell: topbar, nav, disclaimer, views
│       └── App.css              Full design system (light + dark)
└── supabase/
    ├── migrations/0001_add_predictions_column.sql
    └── schema.sql               Full reference schema + RLS
```

**Backend flow:** `/predict` → validate upload → `MediScanEngine.predict()` runs the DenseNet
(18 probabilities) and the Keras pneumonia model, merges them into a ranked result, generates a
Grad-CAM heatmap for the top finding, and returns JSON.

**Frontend flow:** `UploadCard` posts the image → `ResultCard` renders the severity banner, ranked
confidence bars, the pneumonia second opinion, and the recommendation → `HeatmapView` shows the
Grad-CAM → results are saved to Supabase and listed in `HistoryPanel`.

---

## Setup & run (local)

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows:  .venv\Scripts\activate     |  macOS/Linux:  source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**First run downloads the DenseNet weights (~90 MB)** to `~/.torchxrayvision/` — an internet
connection is required *once*. After that it works offline. The first `/predict` after startup is
slower while both models load into memory; later requests are fast.

> **Memory:** loading PyTorch + TensorFlow together needs roughly **2–4 GB RAM**. This runs
> comfortably on a typical laptop. On a memory-constrained host you can disable one engine — see
> *Configuration* below — but per your requirement, no lightweight/fake model is substituted.

Verify the backend without the frontend:

```bash
python selftest.py                 # uses a synthetic test image
python selftest.py path/to/xray.png
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env               # optional; defaults to http://localhost:8000
npm install
npm start                          # dev server on http://localhost:3000
```

### 3. Supabase (auth + history)

Auth and scan history use Supabase. The project already ships with a working URL/key in
`frontend/src/supabaseClient.js` (overridable via `REACT_APP_SUPABASE_URL` /
`REACT_APP_SUPABASE_ANON_KEY`). To store the full multi-disease payload, apply the migration:

> Supabase Dashboard → **SQL Editor** → paste `supabase/migrations/0001_add_predictions_column.sql` → **Run**

The app still works **without** the migration — it just stores the summary columns and shows a
one-time tip. For a brand-new Supabase project, run `supabase/schema.sql` instead.

---

## Configuration (environment variables)

| Variable | Where | Default | Purpose |
| --- | --- | --- | --- |
| `REACT_APP_API_URL` | frontend | `http://localhost:8000` | Backend base URL |
| `REACT_APP_SUPABASE_URL` | frontend | project default | Supabase project URL |
| `REACT_APP_SUPABASE_ANON_KEY` | frontend | project default | Supabase anon/publishable key |
| `MEDISCAN_THRESHOLD` | backend | `0.5` | Probability at/above which a finding is "flagged" |
| `MEDISCAN_XRV_WEIGHTS` | backend | `densenet121-res224-all` | TorchXRayVision weight set |

---

## API reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Service status + which models are loaded |
| `GET` | `/diseases` | Metadata for all 18 supported conditions |
| `POST` | `/predict` | Multipart image upload → analysis JSON |

**`POST /predict` response (abridged):**

```jsonc
{
  "diagnosis": "Pleural Effusion",      // backwards-compatible summary
  "confidence": 82.4,
  "normal": false,
  "primary": { "id": "Effusion", "label": "Pleural Effusion", "confidence": 82.4, "flagged": true },
  "predictions": [                       // all 18, ranked by probability
    { "id": "Effusion", "label": "Pleural Effusion", "confidence": 82.4, "flagged": true,
      "category": "Pleural", "description": "Fluid in the pleural space." }
    /* … */
  ],
  "models": {
    "multiDisease": { "name": "TorchXRayVision densenet121-res224-all", "pathologyCount": 18 },
    "pneumoniaSpecialist": { "label": "NORMAL", "confidence": 91.2 }
  },
  "recommendation": "…",
  "heatmap": "<base64 jpeg>",
  "quality": { "width": 1024, "height": 1024, "warnings": [] },
  "elapsedMs": 640
}
```

Errors are explicit: `400` invalid/unsupported/corrupt image, `413` too large, `503` no models
available, `500` unexpected.

---

## Files changed / added

**Backend**
- `model.py` — *rewritten.* New `MediScanEngine` (thread-safe, lazy-loading) that runs both models and merges results. Keeps `predict_image()` for compatibility.
- `main.py` — *rewritten.* Multi-disease API, upload validation, structured error handling, `/health` and `/diseases`.
- `diseases.py` — *new.* Metadata + human-readable names, categories, descriptions, and recommendation builder for the 18 conditions.
- `gradcam.py` — *extended.* Kept the original Keras Grad-CAM; added a real Torch Grad-CAM (`generate_gradcam_torch`) using feature-map hooks.
- `utils.py` — *extended.* Kept Keras preprocessing; added TorchXRayVision preprocessing, PIL loading, and image-quality assessment.
- `requirements.txt` — *updated.* Added PyTorch, torchvision, torchxrayvision, scikit-image; pinned `numpy<2` for TF compatibility.
- `selftest.py` — *new.* Offline smoke test.

**Frontend**
- `src/api/mediscan.js` — *rewritten.* Single source of truth for the API base URL (fixes the previous conflicting-URL bug); typed error normalization.
- `src/context/ThemeContext.jsx`, `src/components/ThemeToggle.jsx` — *new.* Light/dark theme with OS-preference detection and persistence.
- `src/App.css` — *rewritten.* Complete design system with CSS variables for both themes.
- `src/App.js` — *rewritten.* Topbar, tabbed navigation (Dashboard / Analyze / History), prominent disclaimer, graceful `predictions` persistence.
- `src/components/UploadCard.jsx` — *rewritten.* Drag-and-drop, validation, preview, progress, "upload another".
- `src/components/ResultCard.jsx` — *rewritten.* Severity banner, ranked confidence bars, pneumonia second opinion, quality warnings, jsPDF report.
- `src/components/Dashboard.jsx` — *rewritten.* Multi-disease stats + most-frequent-findings chart.
- `src/components/HistoryPanel.jsx` — *rewritten.* New design; supports the new result shape and legacy binary records.
- `src/components/HeatmapView.jsx` — *rewritten.* Themed, handles missing original image.
- `src/components/LandingPage.jsx`, `Auth.jsx`, `ProfilePage.jsx` — *rewritten.* Theme-aware; honest copy (removed unfounded accuracy claims and pneumonia-only language).
- `src/supabaseClient.js`, `src/index.js` — *updated.* Env-driven config; wrapped app in `ThemeProvider`.

**Database**
- `supabase/migrations/0001_add_predictions_column.sql`, `supabase/schema.sql` — *new.*

---

## Extending to more / custom diseases (genuinely)

- **Change the weight set:** TorchXRayVision ships other pretrained backbones (e.g. dataset-specific
  DenseNets, a ResNet, and an autoencoder). Set `MEDISCAN_XRV_WEIGHTS` to try them.
- **Train your own multi-label model:** fine-tune on labelled datasets such as NIH ChestX-ray14 or
  CheXpert. Export it and add a loader in `model.py` alongside the existing engines. Because the
  engine merges named probabilities, adding a model is additive — the UI needs no changes.
- **Do not** add conditions by hard-coding labels or synthesizing scores; that would violate the
  core requirement that every prediction come from a real model.

---

## Troubleshooting

- **"No models available" / `503`** — the weights failed to load. Confirm the first run had internet
  (for the DenseNet download) and that `backend/model/mediscan_model.h5` exists.
- **Frontend can't reach backend** — check the backend is on port 8000 and `REACT_APP_API_URL`
  matches. CORS is open by default in `main.py`.
- **First prediction is slow** — expected; both models load lazily on the first request.
- **History shows a save tip** — apply migration `0001` to store full multi-disease detail.

---

## Tech stack

FastAPI · PyTorch + TorchXRayVision (DenseNet-121) · TensorFlow/Keras (VGG16) · OpenCV ·
React 19 · Supabase (auth + Postgres) · jsPDF.

*For educational and research purposes only. Not a substitute for professional medical advice.*
