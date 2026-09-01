"""Shell command tool with a safety guard.

Security (RCE mitigation):
  * Commands run WITHOUT ``shell=True`` by default is not feasible here because
    the agent needs shell features, so instead we run via the shell but apply a
    deny-list of dangerous patterns when SHELL_SAFE_MODE is enabled.
  * Execution is confined to the workspace directory.
  * Output and runtime are bounded.

This is a pragmatic guard, not a security sandbox. Do not expose this agent to
untrusted input with shell enabled.
"""
from __future__ import annotations

import re
import subprocess

from langchain_core.tools import BaseTool, tool

from ..config import Settings

# Patterns considered dangerous in safe mode.
_DANGEROUS = [
    r"\brm\s+-rf?\b",
    r"\bmkfs\b",
    r"\bdd\s+if=",
    r":\(\)\s*\{",              # fork bomb
    r"\b(shutdown|reboot|halt|poweroff)\b",
    r"\bchmod\s+-R\s+777\b",
    r">\s*/dev/sd",
    r"\bmv\s+/\s",
    r"\bcurl\b.*\|\s*(sh|bash)",
    r"\bwget\b.*\|\s*(sh|bash)",
    r"\bsudo\b",
    r"\bkillall\b",
    r"\bpkill\b",
]
_DANGEROUS_RE = [re.compile(p) for p in _DANGEROUS]


def get_shell_tools(settings: Settings) -> list[BaseTool]:
    workdir = settings.workdir_path
    safe_mode = settings.shell_safe_mode

    @tool
    def run_shell(command: str, timeout_seconds: int = 60) -> str:
        """Run a shell command inside the workspace directory and return output.

        Args:
            command: The shell command to execute.
            timeout_seconds: Kill the command after this many seconds (max 300).
        """
        if safe_mode:
            for rx in _DANGEROUS_RE:
                if rx.search(command):
                    return (
                        "BLOCKED by safe mode: command matches a dangerous "
                        f"pattern ({rx.pattern!r}). Refuse to run."
                    )
        timeout_seconds = max(1, min(timeout_seconds, 300))
        try:
            proc = subprocess.run(
                command,
                shell=True,
                cwd=str(workdir),
                capture_output=True,
                text=True,
                timeout=timeout_seconds,
            )
        except subprocess.TimeoutExpired:
            return f"TIMEOUT after {timeout_seconds}s: {command}"
        except Exception as exc:  # pragma: no cover
            return f"ERROR launching command: {exc}"

        out = (proc.stdout or "")[-8000:]
        err = (proc.stderr or "")[-4000:]
        parts = [f"exit_code={proc.returncode}"]
        if out:
            parts.append(f"stdout:\n{out}")
        if err:
            parts.append(f"stderr:\n{err}")
        return "\n".join(parts)

    return [run_shell]
