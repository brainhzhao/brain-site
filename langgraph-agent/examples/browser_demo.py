"""A browser automation example: search and read a result.

Prerequisites:
    pip install -e '.[browser]'
    playwright install chromium
    # ensure AGENT_TOOLS includes 'browser' in your .env

Run:
    python examples/browser_demo.py
"""
from __future__ import annotations

from agent import Agent


def main() -> None:
    agent = Agent()
    task = (
        "Open https://example.com, read the page's main heading and first "
        "paragraph, take a screenshot named 'example', and summarize what the "
        "page is about."
    )
    print(f"thread_id={agent.thread_id}\n")
    answer = agent.run(task)
    print("\n=== FINAL ===\n", answer)


if __name__ == "__main__":
    main()
