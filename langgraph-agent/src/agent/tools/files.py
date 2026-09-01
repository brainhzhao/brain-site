"""File tools, confined to the configured working directory (sandbox)."""
from __future__ import annotations

from pathlib import Path

from langchain_core.tools import BaseTool, tool

from ..config import Settings


def _resolve_within(workdir: Path, relpath: str) -> Path:
    """Resolve ``relpath`` and guarantee it stays inside ``workdir``.

    Prevents path traversal (e.g. ``../../etc/passwd``).
    """
    candidate = (workdir / relpath).resolve()
    if candidate != workdir and workdir not in candidate.parents:
        raise ValueError(
            f"Path '{relpath}' escapes the sandboxed workdir; access denied."
        )
    return candidate


def get_file_tools(settings: Settings) -> list[BaseTool]:
    workdir = settings.workdir_path

    @tool
    def list_files(subdir: str = ".") -> str:
        """List files and directories under the given subdir of the workspace.

        Args:
            subdir: Directory relative to the workspace root. Defaults to root.
        """
        try:
            target = _resolve_within(workdir, subdir)
        except ValueError as exc:
            return str(exc)
        if not target.exists():
            return f"Not found: {subdir}"
        if target.is_file():
            return f"{subdir} is a file ({target.stat().st_size} bytes)."
        entries = []
        for p in sorted(target.iterdir()):
            kind = "dir " if p.is_dir() else "file"
            size = p.stat().st_size if p.is_file() else "-"
            entries.append(f"[{kind}] {p.name} ({size})")
        return "\n".join(entries) if entries else "(empty directory)"

    @tool
    def read_file(path: str, max_chars: int = 20000) -> str:
        """Read a UTF-8 text file from the workspace.

        Args:
            path: File path relative to the workspace root.
            max_chars: Truncate output beyond this many characters.
        """
        try:
            target = _resolve_within(workdir, path)
        except ValueError as exc:
            return str(exc)
        if not target.is_file():
            return f"Not a file: {path}"
        text = target.read_text(encoding="utf-8", errors="replace")
        if len(text) > max_chars:
            return text[:max_chars] + f"\n... [truncated, {len(text)} chars total]"
        return text

    @tool
    def write_file(path: str, content: str) -> str:
        """Create or overwrite a text file in the workspace.

        Args:
            path: File path relative to the workspace root.
            content: Full text content to write.
        """
        try:
            target = _resolve_within(workdir, path)
        except ValueError as exc:
            return str(exc)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
        return f"Wrote {len(content)} chars to {path}"

    @tool
    def append_file(path: str, content: str) -> str:
        """Append text to a file in the workspace (creates it if missing).

        Args:
            path: File path relative to the workspace root.
            content: Text to append.
        """
        try:
            target = _resolve_within(workdir, path)
        except ValueError as exc:
            return str(exc)
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open("a", encoding="utf-8") as f:
            f.write(content)
        return f"Appended {len(content)} chars to {path}"

    return [list_files, read_file, write_file, append_file]
