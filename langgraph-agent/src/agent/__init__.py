"""langgraph-agent: a production-grade LangChain + LangGraph agent with UI
(browser & desktop) automation and a rich tool suite."""
from __future__ import annotations

from .config import Settings, get_settings
from .runner import Agent

__all__ = ["Agent", "Settings", "get_settings", "__version__"]
__version__ = "0.1.0"
