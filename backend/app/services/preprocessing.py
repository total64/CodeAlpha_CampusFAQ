from dataclasses import dataclass
import re
from typing import Literal

import nltk
from nltk.corpus import stopwords
from nltk.stem import PorterStemmer, WordNetLemmatizer
from nltk.tokenize import word_tokenize


QUESTION_WORDS: frozenset[str] = frozenset(
    {"how", "when", "what", "where", "who", "whom", "whose", "which", "why"}
)

REQUIRED_NLTK_RESOURCES: tuple[tuple[str, str], ...] = (
    ("tokenizers/punkt_tab", "punkt_tab"),
    ("corpora/stopwords", "stopwords"),
    ("corpora/wordnet", "wordnet"),
)

_CONTRACTION_MAP: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bwi-fi\b"), "wifi"),
    (re.compile(r"\be-mail\b"), "email"),
    (re.compile(r"\badd/drop\b"), "add drop"),
    (re.compile(r"\bcan't\b"), "can not"),
    (re.compile(r"\bwon't\b"), "will not"),
    (re.compile(r"\bdon't\b"), "do not"),
    (re.compile(r"\bdoesn't\b"), "does not"),
    (re.compile(r"\bdidn't\b"), "did not"),
    (re.compile(r"\bi'm\b"), "i am"),
    (re.compile(r"\bi've\b"), "i have"),
    (re.compile(r"\bwhat's\b"), "what is"),
    (re.compile(r"\bwhere's\b"), "where is"),
    (re.compile(r"\bhow's\b"), "how is"),
)


def ensure_nltk_resources(download_if_missing: bool = True) -> None:
    """Verify required NLTK corpora/tokenizers are available, downloading if permitted."""
    for resource_path, package_name in REQUIRED_NLTK_RESOURCES:
        try:
            nltk.data.find(resource_path)
        except LookupError:
            if not download_if_missing:
                raise
            nltk.download(package_name, quiet=True)


@dataclass(frozen=True)
class PreprocessingConfig:
    lowercase: bool = True
    remove_punctuation: bool = True
    remove_stopwords: bool = True
    keep_question_words: bool = True
    reduction_method: Literal["lemmatize", "stem", "none"] = "lemmatize"


class TextPreprocessor:
    """Deterministic NLTK-based preprocessor shared identically by FAQ indexing and queries."""

    def __init__(self, config: PreprocessingConfig | None = None, auto_download: bool = True) -> None:
        self.config = config or PreprocessingConfig()
        ensure_nltk_resources(download_if_missing=auto_download)
        self._stemmer = PorterStemmer()
        self._lemmatizer = WordNetLemmatizer()

        base_stopwords = set(stopwords.words("english"))
        if self.config.keep_question_words:
            base_stopwords -= QUESTION_WORDS
        self._stopwords = frozenset(base_stopwords)

    def normalize_text(self, text: str) -> str:
        """Apply case normalization, common contraction/hyphen rules, and whitespace cleanup."""
        normalized = text.strip()
        if self.config.lowercase:
            normalized = normalized.lower()
        for pattern, replacement in _CONTRACTION_MAP:
            normalized = pattern.sub(replacement, normalized)
        normalized = re.sub(r"[-_/]+", " ", normalized)
        normalized = re.sub(r"\s+", " ", normalized).strip()
        return normalized

    def preprocess(self, text: str) -> str:
        """Run the full preprocessing pipeline and return normalized space-joined tokens."""
        if not isinstance(text, str) or not text.strip():
            return ""

        normalized = self.normalize_text(text)
        if not normalized:
            return ""

        tokens = word_tokenize(normalized)
        cleaned_tokens: list[str] = []

        for token in tokens:
            if self.config.remove_punctuation:
                token = re.sub(r"[^a-zA-Z0-9]", "", token)
            if not token:
                continue
            if self.config.remove_stopwords and token.lower() in self._stopwords:
                continue

            if self.config.reduction_method == "lemmatize":
                token = self._lemmatizer.lemmatize(token)
            elif self.config.reduction_method == "stem":
                token = self._stemmer.stem(token)

            if token:
                cleaned_tokens.append(token)

        return " ".join(cleaned_tokens)

    def preprocess_batch(self, texts: list[str]) -> list[str]:
        return [self.preprocess(text) for text in texts]
