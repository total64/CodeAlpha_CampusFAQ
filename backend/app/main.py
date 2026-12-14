from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router as api_router
from app.core.config import Settings, settings as default_settings
from app.services.chatbot import FAQChatbotService
from app.services.preprocessing import PreprocessingConfig
from app.services.vectorizer import VectorizerMode


logger = logging.getLogger("campusfaq")


def create_app(app_settings: Settings | None = None) -> FastAPI:
    cfg = app_settings or default_settings

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        prep_cfg = PreprocessingConfig(
            reduction_method=cfg.nlp_reduction_method,  # type: ignore[arg-type]
            keep_question_words=cfg.nlp_keep_question_words,
        )
        vec_mode: VectorizerMode = cfg.nlp_vectorizer_mode  # type: ignore[assignment]
        faq_path = cfg.resolve_faq_path()

        application.state.settings = cfg
        application.state.chatbot_service = FAQChatbotService.from_json(
            file_path=faq_path,
            threshold=cfg.similarity_threshold,
            top_suggestions=cfg.top_suggestions,
            preprocessing_config=prep_cfg,
            vectorizer_mode=vec_mode,
        )
        yield

    application = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description="Retrieval-based University FAQ Chatbot powered by NLTK, TF-IDF, and Cosine Similarity.",
        lifespan=lifespan,
    )
    application.state.settings = cfg

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error while processing request: %s", exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal error occurred."},
        )

    application.include_router(api_router)
    return application


app = create_app()
