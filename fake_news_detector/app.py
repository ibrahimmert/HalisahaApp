"""Streamlit interface for fake news detection."""

from __future__ import annotations

import json
from pathlib import Path

import streamlit as st

from src.predict import FakeNewsPredictor
from src.train import METRICS_PATH, MODEL_PATH, train_and_save


PROJECT_DIR = Path(__file__).resolve().parent


@st.cache_resource
def load_predictor() -> FakeNewsPredictor:
    """Train once when needed, then cache the loaded predictor."""
    if not MODEL_PATH.exists():
        train_and_save()
    return FakeNewsPredictor()


def read_metrics() -> dict[str, object]:
    """Read the latest saved training metrics for the sidebar."""
    if not METRICS_PATH.exists():
        return {}
    return json.loads(METRICS_PATH.read_text(encoding="utf-8"))


def decode_upload(uploaded_file: object) -> str:
    """Decode an uploaded TXT file as UTF-8 text."""
    if uploaded_file is None:
        return ""
    return uploaded_file.getvalue().decode("utf-8", errors="ignore")


st.set_page_config(
    page_title="Fake News Detector",
    page_icon="Newspaper",
    layout="centered",
)

st.title("Fake News Detector")
st.caption("TF-IDF and Logistic Regression ile haber metni siniflandirma")

with st.sidebar:
    st.header("Model")
    metrics = read_metrics()
    if metrics:
        st.write(f"Veri seti: {metrics['dataset']}")
        st.metric("Accuracy", metrics["accuracy"])
        st.metric("Precision", metrics["precision"])
        st.metric("Recall", metrics["recall"])
        st.metric("F1-score", metrics["f1_score"])
    else:
        st.info("Ilk analizde model otomatik egitilir.")

typed_text = st.text_area(
    "Haber metni",
    height=250,
    placeholder="Analiz edilecek Ingilizce haber metnini buraya yapistirin...",
)
uploaded_file = st.file_uploader("Veya TXT dosyasi yukleyin", type=["txt"])
uploaded_text = decode_upload(uploaded_file)
news_text = typed_text.strip() or uploaded_text.strip()

if st.button("Analiz Et", type="primary", use_container_width=True):
    if len(news_text.split()) < 8:
        st.warning("Daha guvenilir tahmin icin en az birkac cumle girin.")
    else:
        prediction = load_predictor().predict(news_text)
        if prediction["label"] == "Real News":
            st.success(f"Model tahmini: {prediction['label']}")
        else:
            st.error(f"Model tahmini: {prediction['label']}")
        st.metric("Guven skoru", f"{prediction['confidence']}%")
        with st.expander("On isleme sonrasi metin"):
            st.write(prediction["cleaned_text"])

st.caption(
    "Not: Bu sonuc otomatik model tahminidir; haber dogrulama icin kaynak kontrolu gerekir."
)
