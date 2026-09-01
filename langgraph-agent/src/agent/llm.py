"""LLM factory.

Builds an OpenAI-compatible chat model. The provider is configured entirely
through environment variables so the same code targets OpenAI, Zhipu, Qwen,
DeepSeek, local vLLM, etc.
"""
from __future__ import annotations

from langchain_openai import ChatOpenAI

from .config import Settings, get_settings


def build_llm(settings: Settings | None = None) -> ChatOpenAI:
    """Instantiate the chat model from settings.

    Raises a clear error if the API key is missing, since that is the most
    common misconfiguration.
    """
    settings = settings or get_settings()
    if not settings.llm_api_key:
        raise RuntimeError(
            "LLM_API_KEY is not set. Copy .env.example to .env and fill in your "
            "provider API key (secrets are env-only)."
        )

    kwargs: dict = {
        "model": settings.llm_model,
        "temperature": settings.llm_temperature,
        "api_key": settings.llm_api_key,
        "base_url": settings.llm_base_url,
        "timeout": 60,
        "max_retries": 2,
    }
    if settings.llm_max_tokens > 0:
        kwargs["max_tokens"] = settings.llm_max_tokens

    return ChatOpenAI(**kwargs)
