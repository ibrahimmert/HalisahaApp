"""Text preprocessing helpers for fake news classification."""

from __future__ import annotations

import re
from dataclasses import dataclass


ENGLISH_STOPWORDS = frozenset(
    {
        "a",
        "an",
        "and",
        "are",
        "as",
        "at",
        "be",
        "been",
        "being",
        "by",
        "for",
        "from",
        "has",
        "have",
        "he",
        "her",
        "his",
        "in",
        "is",
        "it",
        "its",
        "of",
        "on",
        "or",
        "she",
        "that",
        "the",
        "their",
        "they",
        "this",
        "to",
        "was",
        "were",
        "will",
        "with",
        "you",
        "your",
    }
)

NON_LETTER_PATTERN = re.compile(r"[^a-z\s]")
SPACE_PATTERN = re.compile(r"\s+")


@dataclass(frozen=True)
class NewsPreprocessor:
    """Normalize news text before TF-IDF vectorization."""

    stopwords: frozenset[str] = ENGLISH_STOPWORDS

    def clean(self, text: object) -> str:
        """Return lowercase tokens after punctuation and stopword removal."""
        normalized = str(text or "").lower()
        letters_only = NON_LETTER_PATTERN.sub(" ", normalized)
        tokens = (
            token for token in SPACE_PATTERN.split(letters_only.strip()) if token
        )
        return " ".join(token for token in tokens if token not in self.stopwords)

    def clean_many(self, texts: list[object]) -> list[str]:
        """Clean a batch of news texts in linear time over input tokens."""
        return [self.clean(text) for text in texts]
