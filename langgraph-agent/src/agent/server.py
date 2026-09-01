"""FastAPI service exposing the agent's conversational skills over HTTP.

Endpoints
---------
POST /agent/command      Generic site assistant. Understands natural language
                         and returns a navigation action for the whole site
                         (open a book/article, switch page, filter, or just
                         reply). Supports multi-turn memory via sessionId.
POST /agent/book-search  Focused book-search skill (kept for compatibility).
GET  /agent/health       Liveness + configured model.

The assistant pulls live data (books / articles / stats) from the blog backend
so it can map fuzzy language onto real, existing targets and never invent them.

Run:
    pip install -e '.[server]'
    uvicorn agent.server:app --host 0.0.0.0 --port 8100
"""
from __future__ import annotations

import json
import time
from collections import defaultdict, deque

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel

from .config import get_settings
from .llm import build_llm
from .logging_config import get_logger, setup_logging

logger = get_logger(__name__)
setup_logging(get_settings().log_level)


# ============================================================================
# Backend data access (books / articles / stats) with a short-lived cache
# ============================================================================
_CACHE: dict[str, tuple[float, object]] = {}
_CACHE_TTL = 30.0  # seconds


def _backend_get(path: str, params: dict | None = None):
    """GET {backend}/path and unwrap the {code,data} envelope. Cached briefly."""
    s = get_settings()
    key = f"{path}?{params}"
    now = time.time()
    hit = _CACHE.get(key)
    if hit and now - hit[0] < _CACHE_TTL:
        return hit[1]
    url = s.backend_base_url.rstrip("/") + path
    try:
        with httpx.Client(timeout=8) as client:
            resp = client.get(url, params=params or {})
        payload = resp.json()
        data = payload.get("data") if isinstance(payload, dict) else payload
    except Exception as exc:  # noqa: BLE001
        logger.warning("backend GET %s failed: %s", url, exc)
        data = None
    _CACHE[key] = (now, data)
    return data


def _book_front_route(book: dict) -> str:
    """Map a book record to its front-end route."""
    route = book.get("route") or ""
    if route == "/three-body":
        return "/three-body"
    return f"/book/{book.get('id')}"


def _load_targets() -> dict:
    """Assemble the navigable targets + live data for the LLM prompt."""
    books = _backend_get("/book/list") or []
    stats = _backend_get("/stats") or {}
    articles_page = _backend_get("/article/list", {"page": 1, "size": 50}) or {}
    articles = articles_page.get("records", []) if isinstance(articles_page, dict) else []

    book_targets = [
        {"title": b.get("title"), "route": _book_front_route(b)}
        for b in books
        if b.get("title")
    ]
    article_targets = [
        {"title": a.get("title"), "route": f"/article/{a.get('id')}"}
        for a in articles
        if a.get("title") and a.get("id") is not None
    ]
    return {"books": book_targets, "articles": article_targets, "stats": stats}


# Static site pages the assistant can navigate to.
_PAGES = [
    {"label": "首页", "route": "/"},
    {"label": "文章列表", "route": "/articles"},
    {"label": "关于我", "route": "/about"},
    {"label": "书架", "route": "/bookshelf"},
    {"label": "玫瑰", "route": "/roses"},
    {"label": "3D太阳系", "route": "/solar-system"},
    {"label": "地月系统", "route": "/earth-moon"},
    {"label": "三体人物关系", "route": "/three-body"},
    {"label": "三体时间线", "route": "/three-body/timeline"},
    {"label": "PPT编辑器", "route": "/ppt-editor"},
]


# ============================================================================
# Session memory (in-process, per sessionId; keeps the last few turns)
# ============================================================================
_SESSIONS: dict[str, deque] = defaultdict(lambda: deque(maxlen=6))


# ============================================================================
# Models
# ============================================================================
class CommandRequest(BaseModel):
    message: str
    sessionId: str | None = None


class Action(BaseModel):
    type: str = "none"  # "navigate" | "filter_books" | "none"
    route: str | None = None
    keyword: str | None = None


class CommandResponse(BaseModel):
    reply: str
    action: Action


class BookItem(BaseModel):
    id: int
    title: str
    author: str | None = ""
    tags: list[str] | str | None = None
    route: str | None = ""


class BookSearchRequest(BaseModel):
    message: str
    books: list[BookItem] = []


class BookSearchResponse(BaseModel):
    reply: str
    action: Action


# ============================================================================
# App
# ============================================================================
app = FastAPI(title="langgraph-agent assistant", version="0.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


_COMMAND_SYSTEM = """你是博客网站「Brain's Blog」的站内 AI 助手。用户用自然语言下达指令，
你要理解意图并返回一个前端要执行的「导航动作」。你能做的事：打开某本书、打开某篇文章、
切换到某个页面、在书架里筛选、或仅用文字回答（例如报统计数字）。

你只能从下面提供的「可用目标」里选择 route，绝不能编造不存在的 route 或标题。

必须返回严格 JSON（不要多余文字）：
{"reply": "给用户看的一句话中文回复", "action": {"type": "navigate|filter_books|none", "route": "目标路由或null", "keyword": "书架筛选关键词或null"}}

规则：
- 打开具体的书/文章、或去某个页面 -> type="navigate"，route 填对应路由
- 想在书架里按关键词筛选一类书 -> type="filter_books"，route="/bookshelf"，keyword=关键词
- 只是问信息（如“有多少文章”“总浏览量”），用 reply 直接回答，type="none"
- 无法匹配 -> type="none"，reply 友好说明
结合最近的对话历史理解“再往下、换一本、上一个”这类指代。"""


def _targets_text(t: dict) -> str:
    pages = "\n".join(f'  - {p["label"]} -> {p["route"]}' for p in _PAGES)
    books = "\n".join(f'  - 《{b["title"]}》 -> {b["route"]}' for b in t["books"]) or "  (无)"
    arts = "\n".join(f'  - {a["title"]} -> {a["route"]}' for a in t["articles"]) or "  (无)"
    stats = t.get("stats") or {}
    return (
        f"【页面】\n{pages}\n\n【书籍】\n{books}\n\n【文章】\n{arts}\n\n"
        f"【统计】文章数={stats.get('articleCount', '?')}, 总浏览量={stats.get('totalViews', '?')}"
    )


def _history_text(session_id: str | None) -> str:
    if not session_id or session_id not in _SESSIONS:
        return ""
    turns = _SESSIONS[session_id]
    if not turns:
        return ""
    lines = []
    for turn in turns:
        lines.append(f"用户: {turn['user']}")
        lines.append(f"助手: {turn['reply']} (action={turn['action']})")
    return "最近对话：\n" + "\n".join(lines) + "\n\n"


@app.get("/agent/health")
def health() -> dict:
    return {"ok": True, "model": get_settings().llm_model}


@app.post("/agent/command", response_model=CommandResponse)
def command(req: CommandRequest) -> CommandResponse:
    targets = _load_targets()
    llm = build_llm().bind(response_format={"type": "json_object"})
    prompt = [
        SystemMessage(content=_COMMAND_SYSTEM),
        HumanMessage(
            content=(
                f"{_history_text(req.sessionId)}"
                f"可用目标：\n{_targets_text(targets)}\n\n"
                f"用户说：{req.message}"
            )
        ),
    ]
    try:
        data = json.loads(llm.invoke(prompt).content)
    except Exception as exc:  # noqa: BLE001
        logger.warning("command parse/LLM error: %s", exc)
        return CommandResponse(reply="我没太理解，换个说法试试？", action=Action(type="none"))

    act = data.get("action") or {}
    route = act.get("route")
    # Guard: navigate route must be one we actually exposed.
    valid_routes = {p["route"] for p in _PAGES}
    valid_routes |= {b["route"] for b in targets["books"]}
    valid_routes |= {a["route"] for a in targets["articles"]}
    a_type = act.get("type", "none")
    if a_type == "navigate" and route not in valid_routes:
        a_type, route = "none", None

    reply = str(data.get("reply", "")).strip() or "好的。"
    action = Action(type=a_type, route=route, keyword=act.get("keyword"))

    if req.sessionId:
        _SESSIONS[req.sessionId].append(
            {"user": req.message, "reply": reply, "action": action.model_dump()}
        )
    return CommandResponse(reply=reply, action=action)


# ---- legacy focused endpoint (kept for compatibility) ----------------------
_BOOK_SYSTEM = """你是博客网站的「书籍助手」。用户用自然语言描述想找或想打开的书，
从给定书籍列表里选最匹配的一本，只能从列表中选，不能编造。
返回严格 JSON：
{"reply": "一句话中文回复", "action": {"type": "navigate|filter_books|none", "route": "书籍路由或null", "keyword": "关键词或null"}}"""


@app.post("/agent/book-search", response_model=BookSearchResponse)
def book_search(req: BookSearchRequest) -> BookSearchResponse:
    def route_of(b: BookItem) -> str:
        return "/three-body" if b.route == "/three-body" else f"/book/{b.id}"

    listing = "\n".join(
        f'- 《{b.title}》 作者:{b.author or "?"} 标签:{b.tags} -> {route_of(b)}'
        for b in req.books
    ) or "(书单为空)"
    llm = build_llm().bind(response_format={"type": "json_object"})
    prompt = [
        SystemMessage(content=_BOOK_SYSTEM),
        HumanMessage(content=f"书籍列表：\n{listing}\n\n用户说：{req.message}"),
    ]
    try:
        data = json.loads(llm.invoke(prompt).content)
    except Exception:  # noqa: BLE001
        return BookSearchResponse(reply="我没太理解，换个说法试试？", action=Action(type="none"))
    act = data.get("action") or {}
    valid = {route_of(b) for b in req.books}
    route = act.get("route")
    if act.get("type") == "navigate" and route not in valid:
        route = None
    return BookSearchResponse(
        reply=str(data.get("reply", "")).strip() or "好的。",
        action=Action(type=act.get("type", "none"), route=route, keyword=act.get("keyword")),
    )
