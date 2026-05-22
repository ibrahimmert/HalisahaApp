"""Train and save the fake news baseline model."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from sklearn.model_selection import train_test_split
PROJECT_DIR = Path(__file__).resolve().parents[1]
if str(PROJECT_DIR) not in sys.path:
    sys.path.insert(0, str(PROJECT_DIR))

from sklearn.pipeline import Pipeline

from src.preprocessing import NewsPreprocessor


DATA_DIR = PROJECT_DIR / "data"
MODEL_DIR = PROJECT_DIR / "models"
MODEL_PATH = MODEL_DIR / "fake_news_pipeline.joblib"
METRICS_PATH = MODEL_DIR / "metrics.json"
LABEL_NAMES = {0: "Fake News", 1: "Real News"}
LIAR_COLUMNS = [
    "id",
    "label",
    "statement",
    "subject",
    "speaker",
    "job_title",
    "state",
    "party",
    "barely_true_count",
    "false_count",
    "half_true_count",
    "mostly_true_count",
    "pants_on_fire_count",
    "context",
]


def load_kaggle_dataset() -> pd.DataFrame | None:
    """Load Fake.csv and True.csv when the Kaggle files are available."""
    fake_path = DATA_DIR / "Fake.csv"
    real_path = DATA_DIR / "True.csv"
    if not fake_path.exists() or not real_path.exists():
        return None

    fake_news = pd.read_csv(fake_path)
    real_news = pd.read_csv(real_path)
    fake_news = fake_news.assign(label=0)
    real_news = real_news.assign(label=1)
    return pd.concat([fake_news[["text", "label"]], real_news[["text", "label"]]])


def load_liar_dataset() -> pd.DataFrame | None:
    """Load LIAR TSV files and convert supported labels to a binary task."""
    liar_dir = DATA_DIR / "liar_raw" if (DATA_DIR / "liar_raw").exists() else DATA_DIR
    paths = [liar_dir / name for name in ("train.tsv", "valid.tsv", "test.tsv")]
    if not any(path.exists() for path in paths):
        return None

    frames = [
        pd.read_csv(path, sep="\t", names=LIAR_COLUMNS, header=None)
        for path in paths
        if path.exists()
    ]
    liar = pd.concat(frames, ignore_index=True)
    fake_labels = {"false", "barely-true", "pants-fire"}
    real_labels = {"true", "mostly-true"}
    liar = liar[liar["label"].isin(fake_labels | real_labels)].copy()
    liar["label"] = liar["label"].map(lambda value: int(value in real_labels))
    return liar.rename(columns={"statement": "text"})[["text", "label"]]


def load_demo_dataset() -> pd.DataFrame:
    """Load the small bundled dataset used for instant offline demos."""
    return pd.read_csv(DATA_DIR / "demo_news.csv")


def load_training_data() -> tuple[pd.DataFrame, str]:
    """Select the best available dataset without blocking local demos."""
    for loader, name in (
        (load_kaggle_dataset, "Fake and Real News Dataset"),
        (load_liar_dataset, "LIAR Dataset"),
    ):
        dataset = loader()
        if dataset is not None and len(dataset) >= 10:
            return dataset.dropna(subset=["text", "label"]), name
    return load_demo_dataset(), "Bundled demo dataset"


def build_pipeline() -> Pipeline:
    """Build a fast, explainable TF-IDF and Logistic Regression classifier."""
    return Pipeline(
        steps=[
            (
                "tfidf",
                TfidfVectorizer(
                    max_features=30_000,
                    ngram_range=(1, 2),
                    min_df=1,
                    sublinear_tf=True,
                ),
            ),
            (
                "classifier",
                LogisticRegression(max_iter=1_000, class_weight="balanced"),
            ),
        ]
    )


def evaluate_model(y_true: pd.Series, y_pred: list[int]) -> dict[str, float]:
    """Calculate the required binary classification metrics."""
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, y_pred, average="binary", zero_division=0
    )
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision), 4),
        "recall": round(float(recall), 4),
        "f1_score": round(float(f1), 4),
    }


def train_and_save() -> dict[str, object]:
    """Train a model, persist it, and return a compact metrics payload."""
    dataset, dataset_name = load_training_data()
    cleaner = NewsPreprocessor()
    texts = cleaner.clean_many(dataset["text"].tolist())
    labels = dataset["label"].astype(int)

    train_texts, test_texts, train_labels, test_labels = train_test_split(
        texts,
        labels,
        test_size=0.2,
        random_state=42,
        stratify=labels,
    )

    pipeline = build_pipeline()
    pipeline.fit(train_texts, train_labels)
    predictions = pipeline.predict(test_texts)
    metrics = evaluate_model(test_labels, predictions)
    payload: dict[str, object] = {
        "dataset": dataset_name,
        "samples": int(len(dataset)),
        "test_samples": int(len(test_labels)),
        "labels": LABEL_NAMES,
        **metrics,
    }

    MODEL_DIR.mkdir(exist_ok=True)
    joblib.dump({"pipeline": pipeline, "preprocessor": cleaner}, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return payload


if __name__ == "__main__":
    result = train_and_save()
    print(json.dumps(result, indent=2))
