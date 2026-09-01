"""Central configuration.

All settings are loaded from environment variables (optionally via a local
``.env`` file). Secrets (API keys) are ENV-ONLY and must never be hard-coded
or committed.
"""
from __future__ import annotations

from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings sourced from the environment."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- LLM ---
    llm_api_key: str = Field(default="", alias="LLM_API_KEY")
    llm_base_url: str = Field(default="https://api.openai.com/v1", alias="LLM_BASE_URL")
    llm_model: str = Field(default="gpt-4o-mini", alias="LLM_MODEL")
    llm_temperature: float = Field(default=0.0, alias="LLM_TEMPERATURE")
    llm_max_tokens: int = Field(default=0, alias="LLM_MAX_TOKENS")

    # --- Agent ---
    agent_tools: str = Field(default="browser,shell,files,http,python", alias="AGENT_TOOLS")
    agent_max_steps: int = Field(default=25, alias="AGENT_MAX_STEPS")
    agent_workdir: str = Field(default="./workspace", alias="AGENT_WORKDIR")
    # Base URL of the blog backend (Spring Boot, context-path /api). The
    # assistant service queries it for books/articles/stats.
    backend_base_url: str = Field(
        default="http://localhost:8080/api", alias="BACKEND_BASE_URL"
    )

    # --- Safety ---
    shell_safe_mode: bool = Field(default=True, alias="SHELL_SAFE_MODE")
    http_block_internal: bool = Field(default=True, alias="HTTP_BLOCK_INTERNAL")

    # --- Browser ---
    browser_headless: bool = Field(default=True, alias="BROWSER_HEADLESS")
    browser_type: str = Field(default="chromium", alias="BROWSER_TYPE")
    # When set (e.g. http://localhost:9222), the agent CONNECTS to an already
    # running Chrome via CDP instead of launching a fresh browser. This lets it
    # take over the user's current browser with existing login state / tabs.
    browser_cdp_url: str = Field(default="", alias="BROWSER_CDP_URL")

    # --- Logging ---
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")

    @property
    def enabled_tools(self) -> list[str]:
        return [t.strip().lower() for t in self.agent_tools.split(",") if t.strip()]

    @property
    def workdir_path(self) -> Path:
        p = Path(self.agent_workdir).expanduser().resolve()
        p.mkdir(parents=True, exist_ok=True)
        return p


_settings: Settings | None = None


def get_settings() -> Settings:
    """Return a process-wide cached Settings instance."""
    global _settings
    if _settings is None:
        _settings = Settings()
    return _settings
