from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    app_name: str = "CampusFAQ API"
    app_version: str = "1.0.0"
    environment: str = "development"

    faq_data_path: str = "app/data/faqs.json"
    similarity_threshold: float = 0.30
    top_suggestions: int = 3
    max_question_length: int = 300
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # NLP configuration defaults (selected after validation experiments)
    nlp_reduction_method: str = "lemmatize"
    nlp_keep_question_words: bool = True
    nlp_vectorizer_mode: str = "hybrid"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def resolve_faq_path(self) -> Path:
        candidate = Path(self.faq_data_path)
        if candidate.is_absolute():
            return candidate
        return (BACKEND_DIR / candidate).resolve()


settings = Settings()
