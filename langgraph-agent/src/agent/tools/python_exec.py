"""Python execution tool.

Runs a snippet in a separate Python subprocess (not in-process ``exec``) so a
crash or ``sys.exit`` cannot take down the agent. Execution happens in the
workspace directory with a wall-clock timeout and bounded output.
"""
from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

from langchain_core.tools import BaseTool, tool

from ..config import Settings


def get_python_tools(settings: Settings) -> list[BaseTool]:
    workdir = settings.workdir_path

    @tool
    def run_python(code: str, timeout_seconds: int = 60) -> str:
        """Execute a Python 3 snippet and return its stdout/stderr.

        The code runs in a fresh subprocess whose working directory is the
        agent workspace. Use ``print(...)`` to surface results.

        Args:
            code: Python source to execute.
            timeout_seconds: Kill execution after this many seconds (max 300).
        """
        timeout_seconds = max(1, min(timeout_seconds, 300))
        with tempfile.NamedTemporaryFile(
            "w", suffix=".py", dir=str(workdir), delete=False, encoding="utf-8"
        ) as f:
            f.write(code)
            script = f.name
        try:
            proc = subprocess.run(
                [sys.executable, script],
                cwd=str(workdir),
                capture_output=True,
                text=True,
                timeout=timeout_seconds,
            )
        except subprocess.TimeoutExpired:
            return f"TIMEOUT after {timeout_seconds}s"
        except Exception as exc:  # pragma: no cover
            return f"ERROR: {exc}"
        finally:
            Path(script).unlink(missing_ok=True)

        out = (proc.stdout or "")[-8000:]
        err = (proc.stderr or "")[-4000:]
        parts = [f"exit_code={proc.returncode}"]
        if out:
            parts.append(f"stdout:\n{out}")
        if err:
            parts.append(f"stderr:\n{err}")
        return "\n".join(parts)

    return [run_python]
