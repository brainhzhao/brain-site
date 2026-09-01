"""Agent graph construction.

Implements a production-minded ReAct loop on top of LangGraph:

    START -> agent -> (tools -> agent)* -> END

Features:
  * bound tool-calling LLM
  * ToolNode for parallel tool execution
  * a hard step ceiling so a misbehaving model cannot loop forever
  * a MemorySaver checkpointer so conversations are stateful per thread_id
  * a strong system prompt describing the available capabilities and safety
"""
from __future__ import annotations

from langchain_core.messages import AnyMessage, SystemMessage
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.prebuilt import ToolNode

from .config import Settings, get_settings
from .llm import build_llm
from .logging_config import get_logger
from .state import AgentState
from .tools import build_toolset

logger = get_logger(__name__)

SYSTEM_PROMPT = """You are a capable, autonomous operations agent.

You can control a real computer through tools: automating a web browser
(navigate, click, type, read, screenshot), clicking on the desktop UI,
running shell commands, reading/writing files, making HTTP requests, and
executing Python.

Operating principles:
1. Think step by step. Break the goal into concrete tool actions.
2. Prefer observing state (screenshots, page text, file listings) before
   acting, so clicks and edits target the right thing.
3. Use the most specific tool available; do not shell out for things a
   dedicated tool already does.
4. After acting, verify the result actually happened before moving on.
5. Be safe: never run destructive commands, exfiltrate secrets, or access
   internal networks unless the user explicitly asked for it.
6. When the task is complete, stop and give the user a concise summary of
   what you did and the outcome.

If a tool returns an error, read it, adjust, and retry a different way rather
than repeating the same failing call.
"""


def _build_agent_node(llm_with_tools, max_steps: int):
    """Create the 'agent' node closure that calls the LLM."""

    def agent_node(state: AgentState) -> dict:
        steps = state.get("steps", 0)
        messages: list[AnyMessage] = state["messages"]

        # Ensure the system prompt is present exactly once, at the front.
        if not messages or not isinstance(messages[0], SystemMessage):
            messages = [SystemMessage(content=SYSTEM_PROMPT), *messages]

        # Enforce the hard ceiling: if exceeded, ask the model to wrap up
        # without offering tools so the graph terminates.
        if steps >= max_steps:
            logger.warning("Max steps (%s) reached; forcing final answer.", max_steps)
            final = build_llm().invoke(
                [
                    *messages,
                    SystemMessage(
                        content="Step budget exhausted. Summarize progress and "
                        "give the best final answer now. Do not call tools."
                    ),
                ]
            )
            return {"messages": [final], "steps": steps + 1}

        response = llm_with_tools.invoke(messages)
        return {"messages": [response], "steps": steps + 1}

    return agent_node


def _route(state: AgentState) -> str:
    """Conditional edge: go to tools if the last message requested tools."""
    last = state["messages"][-1]
    if getattr(last, "tool_calls", None):
        return "tools"
    return END


def build_graph(settings: Settings | None = None):
    """Compile and return the runnable agent graph."""
    settings = settings or get_settings()
    tools = build_toolset(settings)
    logger.info("Loaded %d tools: %s", len(tools), ", ".join(t.name for t in tools))

    llm = build_llm(settings)
    llm_with_tools = llm.bind_tools(tools) if tools else llm

    graph = StateGraph(AgentState)
    graph.add_node("agent", _build_agent_node(llm_with_tools, settings.agent_max_steps))
    graph.add_node("tools", ToolNode(tools))

    graph.add_edge(START, "agent")
    graph.add_conditional_edges("agent", _route, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")

    checkpointer = MemorySaver()
    return graph.compile(checkpointer=checkpointer)
