"""Prediction helpers shared by the Streamlit app."""

from __future__ import annotations

from pathlib import Path

import joblib


PROJECT_DIR = Path(__file__).resolve().parents[1]
MODEL_PATH = PROJECT_DIR / "models" / "fake_news_pipeline.joblib"


class FakeNewsPredictor:
    """Load the saved model and classify one news text at a time."""

    def __init__(self, model_path: Path = MODEL_PATH) -> None:
        """Initialize the persisted preprocessing and model pipeline."""
        bundle = joblib.load(model_path)
        self.pipeline = bundle["pipeline"]
        self.preprocessor = bundle["preprocessor"]

    def predict(self, text: str) -> dict[str, object]:
        """Return label, confidence, and cleaned input for one text."""
        cleaned_text = self.preprocessor.clean(text)
        probability = float(self.pipeline.predict_proba([cleaned_text])[0][1])
        is_real = probability >= 0.5
        confidence = probability if is_real else 1 - probability
        return {
            "label": "Real News" if is_real else "Fake News",
            "confidence": round(confidence * 100, 2),
            "cleaned_text": cleaned_text,
        }
