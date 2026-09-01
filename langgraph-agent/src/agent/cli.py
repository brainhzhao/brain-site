"""Command-line interface for the agent.

Usage:
    lg-agent chat                 # interactive REPL
    lg-agent run "your task"      # one-shot
    lg-agent tools                # list enabled tools
"""
from __future__ import annotations

import typer
from rich.console import Console
from rich.panel import Panel

from .config import get_settings
from .logging_config import setup_logging
from .runner import Agent
from .tools import build_toolset

app = typer.Typer(add_completion=False, help="LangGraph agent CLI")
console = Console()


def _render(node: str, message) -> None:
    """Pretty-print a streamed step."""
    tool_calls = getattr(message, "tool_calls", None)
    if node == "agent" and tool_calls:
        for tc in tool_calls:
            console.print(f"[bold yellow]→ tool[/] [cyan]{tc['name']}[/] {tc.get('args', {})}")
    elif node == "tools":
        name = getattr(message, "name", "tool")
        content = str(getattr(message, "content", ""))[:500]
        console.print(f"[green]✓ {name}[/]: {content}")
    elif node == "agent":
        content = getattr(message, "content", "")
        if content:
            console.print(Panel(str(content), title="assistant", border_style="blue"))


@app.command()
def run(task: str = typer.Argument(..., help="The task/prompt for the agent")) -> None:
    """Run the agent once on a single task and stream the steps."""
    agent = Agent()
    console.print(f"[dim]thread_id={agent.thread_id}[/]")
    for node, message in agent.stream(task):
        _render(node, message)


@app.command()
def chat() -> None:
    """Start an interactive multi-turn chat (shared memory across turns)."""
    agent = Agent()
    console.print(
        Panel(
            "Interactive agent. Type your task, 'exit' to quit.\n"
            f"thread_id={agent.thread_id}",
            title="langgraph-agent",
            border_style="magenta",
        )
    )
    while True:
        try:
            user = console.input("[bold cyan]you>[/] ").strip()
        except (EOFError, KeyboardInterrupt):
            console.print("\n[dim]bye[/]")
            break
        if user.lower() in {"exit", "quit", "q"}:
            break
        if not user:
            continue
        for node, message in agent.stream(user):
            _render(node, message)


@app.command()
def tools() -> None:
    """List the tools that are currently enabled by configuration."""
    setup_logging(get_settings().log_level)
    ts = build_toolset()
    if not ts:
        console.print("[red]No tools enabled.[/] Check AGENT_TOOLS in your .env.")
        raise typer.Exit(code=1)
    console.print(f"[bold]{len(ts)} tools enabled:[/]")
    for t in ts:
        summary = (t.description or "").strip().splitlines()[0] if t.description else ""
        console.print(f"  [cyan]{t.name}[/] — {summary}")


if __name__ == "__main__":
    app()
