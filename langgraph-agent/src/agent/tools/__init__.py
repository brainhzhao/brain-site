"""Tool registry.

``build_toolset`` assembles the list of LangChain tools based on the enabled
groups in settings. Optional heavy dependencies (Playwright, pyautogui) are
imported lazily so the core agent still works when they are absent.
"""
from __future__ import annotations

from langchain_core.tools import BaseTool

from ..config import Settings, get_settings
from ..logging_config import get_logger

logger = get_logger(__name__)


def build_toolset(settings: Settings | None = None) -> list[BaseTool]:
    """Return the enabled tools, skipping any group whose deps are missing."""
    settings = settings or get_settings()
    groups = settings.enabled_tools
    tools: list[BaseTool] = []

    if "files" in groups:
        from .files import get_file_tools

        tools += get_file_tools(settings)

    if "shell" in groups:
        from .shell import get_shell_tools

        tools += get_shell_tools(settings)

    if "http" in groups:
        from .http_tools import get_http_tools

        tools += get_http_tools(settings)

    if "python" in groups:
        from .python_exec import get_python_tools

        tools += get_python_tools(settings)

    if "browser" in groups:
        try:
            from .browser import get_browser_tools

            tools += get_browser_tools(settings)
        except ImportError as exc:  # pragma: no cover - optional dep
            logger.warning(
                "Browser tools disabled (missing dependency: %s). "
                "Install with: pip install '.[browser]' && playwright install chromium",
                exc,
            )

    if "desktop" in groups:
        try:
            from .desktop import get_desktop_tools

            tools += get_desktop_tools(settings)
        except (ImportError, Exception) as exc:  # pragma: no cover - optional dep
            logger.warning(
                "Desktop tools disabled (%s). Install with: pip install '.[desktop]' "
                "(requires a graphical display).",
                exc,
            )

    return tools
