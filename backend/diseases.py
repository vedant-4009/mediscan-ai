"""
diseases.py
-----------
Metadata for the chest-X-ray findings that MediScan AI can report.

The keys here are the *exact* pathology identifiers used by the
TorchXRayVision `densenet121-res224-all` model (``model.pathologies``).
Keeping this mapping in one place lets the API return human-friendly
labels, plain-language descriptions and sensible, non-alarmist guidance
without hard-coding anything inside the prediction logic.

Nothing here fakes a prediction — these are simply reference descriptions
for the conditions the real model outputs a probability for.
"""

from typing import Dict, List, Optional

# ---------------------------------------------------------------------------
# Reference information for each supported finding.
#   label       -> clean display name
#   category    -> rough grouping used by the dashboard
#   description -> one-line, plain-language explanation
# ---------------------------------------------------------------------------
DISEASE_INFO: Dict[str, Dict[str, str]] = {
    "Atelectasis": {
        "label": "Atelectasis",
        "category": "Lung",
        "description": "Partial or complete collapse of a lung or a lobe, reducing air volume.",
    },
    "Consolidation": {
        "label": "Consolidation",
        "category": "Lung",
        "description": "Air spaces filled with fluid, pus or cells — often seen in infection.",
    },
    "Infiltration": {
        "label": "Infiltration",
        "category": "Lung",
        "description": "Substance denser than air (fluid, cells) accumulating in lung tissue.",
    },
    "Pneumothorax": {
        "label": "Pneumothorax",
        "category": "Pleura",
        "description": "Air trapped between the lung and chest wall, which can collapse the lung.",
    },
    "Edema": {
        "label": "Pulmonary Edema",
        "category": "Lung",
        "description": "Excess fluid in the lungs, frequently related to heart failure.",
    },
    "Emphysema": {
        "label": "Emphysema",
        "category": "Lung",
        "description": "Damaged air sacs causing over-inflation — a form of chronic lung disease.",
    },
    "Fibrosis": {
        "label": "Pulmonary Fibrosis",
        "category": "Lung",
        "description": "Scarring and thickening of lung tissue that stiffens the lungs.",
    },
    "Effusion": {
        "label": "Pleural Effusion",
        "category": "Pleura",
        "description": "Build-up of fluid in the space surrounding the lungs.",
    },
    "Pneumonia": {
        "label": "Pneumonia",
        "category": "Infection",
        "description": "Infection that inflames the air sacs, which may fill with fluid.",
    },
    "Pleural_Thickening": {
        "label": "Pleural Thickening",
        "category": "Pleura",
        "description": "Thickening of the lung lining, often from old infection or exposure.",
    },
    "Cardiomegaly": {
        "label": "Cardiomegaly",
        "category": "Heart",
        "description": "An enlarged heart silhouette on the X-ray.",
    },
    "Nodule": {
        "label": "Lung Nodule",
        "category": "Lung",
        "description": "A small, round spot in the lung that warrants further evaluation.",
    },
    "Mass": {
        "label": "Lung Mass",
        "category": "Lung",
        "description": "A larger lesion (>3 cm) in the lung that should be investigated.",
    },
    "Hernia": {
        "label": "Hernia",
        "category": "Other",
        "description": "Protrusion of abdominal contents into the chest (e.g. hiatal hernia).",
    },
    "Lung Lesion": {
        "label": "Lung Lesion",
        "category": "Lung",
        "description": "A general abnormal area of lung tissue.",
    },
    "Fracture": {
        "label": "Fracture",
        "category": "Bone",
        "description": "A break in one of the visible bones, typically a rib.",
    },
    "Lung Opacity": {
        "label": "Lung Opacity",
        "category": "Lung",
        "description": "An area that appears whiter than normal — a non-specific abnormality.",
    },
    "Enlarged Cardiomediastinum": {
        "label": "Enlarged Cardiomediastinum",
        "category": "Heart",
        "description": "Widening of the central chest region containing the heart and vessels.",
    },
}


def friendly_name(pathology_id: str) -> str:
    """Return a clean display label for a raw pathology id."""
    info = DISEASE_INFO.get(pathology_id)
    if info:
        return info["label"]
    # Fall back to a tidied version of the id.
    return pathology_id.replace("_", " ").strip() or pathology_id


def describe(pathology_id: str) -> str:
    info = DISEASE_INFO.get(pathology_id)
    return info["description"] if info else ""


def category_of(pathology_id: str) -> str:
    info = DISEASE_INFO.get(pathology_id)
    return info["category"] if info else "Other"


def build_recommendation(
    flagged: List[dict],
    pneumonia_specialist: Optional[dict] = None,
) -> str:
    """
    Compose a plain-language, non-alarmist recommendation string.

    `flagged` is the list of prediction dicts (with a "label" key) that
    crossed the detection threshold. `pneumonia_specialist` is the optional
    output of the dedicated Keras model.
    """
    parts: List[str] = []

    if flagged:
        names = ", ".join(item["label"] for item in flagged[:5])
        if len(flagged) == 1:
            parts.append(
                f"The model flagged findings consistent with {names}. "
                "Please review with a qualified radiologist for confirmation."
            )
        else:
            parts.append(
                f"The model flagged multiple possible findings ({names}). "
                "Correlation with the patient's history and a radiologist's "
                "review is strongly recommended."
            )
    else:
        parts.append(
            "No findings crossed the detection threshold. This is not a "
            "clinical clearance — subtle or early disease can be missed."
        )

    # Add the dedicated pneumonia model's opinion when available.
    if pneumonia_specialist and "label" in pneumonia_specialist:
        ps_label = pneumonia_specialist["label"]
        ps_conf = pneumonia_specialist.get("confidence")
        if ps_label == "PNEUMONIA":
            parts.append(
                f"The dedicated pneumonia model also indicates PNEUMONIA "
                f"({ps_conf}% confidence)."
            )
        else:
            parts.append(
                f"The dedicated pneumonia model reads this as NORMAL "
                f"({ps_conf}% confidence)."
            )

    return " ".join(parts)


def list_supported() -> List[dict]:
    """Return the full catalogue of supported findings (for the /diseases API)."""
    return [
        {
            "id": key,
            "label": info["label"],
            "category": info["category"],
            "description": info["description"],
        }
        for key, info in DISEASE_INFO.items()
    ]
