"""High-level agent runner wrapping the compiled graph."""
from __future__ import annotations

import uuid

from langchain_core.messages import HumanMessage

from .config import Settings, get_settings
from .graph import build_graph
from .logging_config import get_logger, setup_logging

logger = get_logger(__name__)


class Agent:
    """Convenience wrapper around the LangGraph agent.

    Maintains a ``thread_id`` so multiple ``run`` calls share memory (the
    MemorySaver checkpointer keys conversations by thread).
    """

    def __init__(self, settings: Settings | None = None, thread_id: str | None = None):
        self.settings = settings or get_settings()
        setup_logging(self.settings.log_level)
        self.graph = build_graph(self.settings)
        self.thread_id = thread_id or uuid.uuid4().hex

    @property
    def _config(self) -> dict:
        # recursion_limit gives head-room above the logical step ceiling.
        return {
            "configurable": {"thread_id": self.thread_id},
            "recursion_limit": self.settings.agent_max_steps * 2 + 10,
        }

    def run(self, prompt: str) -> str:
        """Run the agent to completion and return the final text answer."""
        result = self.graph.invoke(
            {"messages": [HumanMessage(content=prompt)], "steps": 0},
            self._config,
        )
        final = result["messages"][-1]
        return final.content if hasattr(final, "content") else str(final)

    def stream(self, prompt: str):
        """Yield (node_name, message) tuples as the graph executes.

        Useful for showing tool calls and intermediate steps in a UI/CLI.
        """
        for chunk in self.graph.stream(
            {"messages": [HumanMessage(content=prompt)], "steps": 0},
            self._config,
            stream_mode="updates",
        ):
            for node, update in chunk.items():
                msgs = update.get("messages", []) if isinstance(update, dict) else []
                for m in msgs:
                    yield node, m
