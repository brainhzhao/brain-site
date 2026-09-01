"""Graph state definition for the agent."""
from __future__ import annotations

from typing import Annotated, TypedDict

from langchain_core.messages import BaseMessage
from langgraph.graph.message import add_messages


class AgentState(TypedDict):
    """Shared state threaded through the LangGraph.

    ``messages`` uses the ``add_messages`` reducer so each node can append to
    the running conversation instead of overwriting it.
    ``steps`` counts how many agent<->tool loops have executed, used to enforce
    a hard ceiling and prevent runaway loops.
    """

    messages: Annotated[list[BaseMessage], add_messages]
    steps: int
