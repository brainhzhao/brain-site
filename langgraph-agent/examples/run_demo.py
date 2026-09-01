"""Programmatic usage example.

Prerequisites:
    cp .env.example .env  # then fill LLM_API_KEY / LLM_BASE_URL / LLM_MODEL
    pip install -e '.[all]'
    playwright install chromium   # for browser tools

Run:
    python examples/run_demo.py
"""
from __future__ import annotations

from agent import Agent


def main() -> None:
    agent = Agent()

    # A multi-step task exercising file + python tools.
    task = (
        "Create a file report.md in the workspace that lists the first 10 "
        "Fibonacci numbers, computing them with Python. Then read the file "
        "back and tell me its contents."
    )
    print(f"thread_id={agent.thread_id}\n")
    for node, message in agent.stream(task):
        tool_calls = getattr(message, "tool_calls", None)
        if node == "agent" and tool_calls:
            for tc in tool_calls:
                print(f"→ tool {tc['name']}({tc.get('args', {})})")
        elif node == "tools":
            print(f"✓ {getattr(message, 'name', 'tool')}: "
                  f"{str(getattr(message, 'content', ''))[:200]}")
        elif node == "agent" and getattr(message, "content", ""):
            print(f"\nassistant: {message.content}\n")


if __name__ == "__main__":
    main()
