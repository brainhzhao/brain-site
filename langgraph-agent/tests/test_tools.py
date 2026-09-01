"""Tool-level tests that do not require an LLM API key or heavy deps.

Run: pytest -q
"""
from __future__ import annotations

import os

os.environ.setdefault("AGENT_WORKDIR", "./.test_workspace")

from agent.config import Settings  # noqa: E402
from agent.tools.files import get_file_tools  # noqa: E402
from agent.tools.http_tools import get_http_tools  # noqa: E402
from agent.tools.shell import get_shell_tools  # noqa: E402


def _settings(**over) -> Settings:
    base = dict(
        agent_workdir="./.test_workspace",
        shell_safe_mode=True,
        http_block_internal=True,
    )
    base.update(over)
    return Settings(**base)


def test_file_write_read_roundtrip():
    tools = {t.name: t for t in get_file_tools(_settings())}
    tools["write_file"].invoke({"path": "sub/hello.txt", "content": "hi there"})
    out = tools["read_file"].invoke({"path": "sub/hello.txt"})
    assert "hi there" in out


def test_file_path_traversal_blocked():
    tools = {t.name: t for t in get_file_tools(_settings())}
    out = tools["read_file"].invoke({"path": "../../etc/passwd"})
    assert "escapes" in out or "denied" in out.lower()


def test_shell_safe_mode_blocks_rm_rf():
    tools = {t.name: t for t in get_shell_tools(_settings())}
    out = tools["run_shell"].invoke({"command": "rm -rf /"})
    assert "BLOCKED" in out


def test_shell_runs_safe_command():
    tools = {t.name: t for t in get_shell_tools(_settings())}
    out = tools["run_shell"].invoke({"command": "echo hello123"})
    assert "hello123" in out
    assert "exit_code=0" in out


def test_http_blocks_internal_host():
    tools = {t.name: t for t in get_http_tools(_settings())}
    out = tools["http_get"].invoke({"url": "http://127.0.0.1:8080/"})
    assert "BLOCKED" in out


def test_http_rejects_non_http_scheme():
    tools = {t.name: t for t in get_http_tools(_settings())}
    out = tools["http_get"].invoke({"url": "file:///etc/passwd"})
    assert "Refused" in out
