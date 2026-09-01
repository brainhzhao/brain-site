# langgraph-agent

一个**生产级可用**的自主智能体（Agent），基于 **LangChain + LangGraph** 构建，具备**界面自动点击**能力（浏览器 + 桌面）以及一整套通用工具。

## 能力总览

| 工具组 | 能力 | 底层 |
|--------|------|------|
| `browser` | 打开网页、**点击**、输入、读文本、取链接、等待元素、整页截图 | Playwright |
| `desktop` | 屏幕**坐标点击**、移动鼠标、键盘输入、热键、滚动、截屏 | pyautogui |
| `shell` | 执行 shell 命令（安全模式拦截危险命令） | subprocess |
| `files` | 沙箱内列目录 / 读 / 写 / 追加（防路径穿越） | pathlib |
| `http` | GET / POST JSON（默认拦截内网，防 SSRF） | httpx |
| `python` | 独立子进程执行 Python 片段（超时 + 输出限长） | subprocess |

核心是一个 **ReAct 风格的 LangGraph 状态图**：

```
START ──▶ agent ──▶ (tools ──▶ agent)* ──▶ END
```

- 绑定工具的 LLM 决策下一步动作
- `ToolNode` 执行工具（支持并行工具调用）
- **硬性步数上限**，防止模型无限循环
- `MemorySaver` checkpointer 按 `thread_id` 维持多轮记忆

## 目录结构

```
langgraph-agent/
├── pyproject.toml            # 依赖与打包（可选组：browser/desktop/web/all/dev）
├── .env.example              # 配置模板（密钥仅走环境变量）
├── src/agent/
│   ├── config.py             # pydantic-settings 配置
│   ├── llm.py                # OpenAI 兼容 LLM 工厂
│   ├── state.py              # 图状态
│   ├── graph.py              # LangGraph 构建 + 系统提示 + 步数护栏
│   ├── runner.py             # Agent 高层封装（run / stream）
│   ├── cli.py                # 命令行入口（chat / run / tools）
│   └── tools/                # 工具套件
│       ├── browser.py        # 浏览器 UI 自动化（点击/输入/截图）
│       ├── desktop.py        # 桌面 UI 自动化（坐标点击/键盘）
│       ├── shell.py  files.py  http_tools.py  python_exec.py
├── examples/                 # run_demo.py / browser_demo.py
└── tests/                    # 无需 API Key 的工具单测
```

## 快速开始

### 1. 安装

```bash
cd langgraph-agent
python3 -m venv .venv && source .venv/bin/activate

# 仅核心（文件/shell/http/python 工具，可离线跑通链路）
pip install -e .

# 需要浏览器自动化
pip install -e '.[browser]'
playwright install chromium

# 需要桌面点击（需图形界面）
pip install -e '.[desktop]'

# 全部 + 开发依赖
pip install -e '.[all,dev]'
```

### 2. 配置（密钥仅走环境变量）

```bash
cp .env.example .env
# 编辑 .env，填入你的 LLM 提供商：
#   LLM_API_KEY=sk-xxx
#   LLM_BASE_URL=https://api.openai.com/v1   # 或智谱/通义/DeepSeek/本地 vLLM
#   LLM_MODEL=gpt-4o-mini
```

> 支持任何 **OpenAI 兼容** 接口，改 `LLM_BASE_URL` + `LLM_MODEL` 即可切换。

### 3. 运行

```bash
# 查看当前启用的工具
lg-agent tools

# 一次性任务（流式打印每一步工具调用）
lg-agent run "打开 https://example.com 并总结页面内容"

# 交互式多轮对话（跨轮共享记忆）
lg-agent chat
```

或在代码中调用：

```python
from agent import Agent

agent = Agent()
print(agent.run("用 Python 算出前 10 个斐波那契数并写入 report.md"))
```

## 接管你正在用的浏览器（CDP 模式，带登录态）

默认情况下 agent 会**新开一个自己的浏览器**。如果你想让它**接管你当前正在用的 Chrome**（复用你已登录的网站、当前打开的标签页），用 CDP 模式：

**第 1 步：用调试端口启动 Chrome**（脚本会用独立 profile，不影响你日常 Chrome）
```bash
bash scripts/start-chrome-debug.sh 9222
# 在弹出的这个 Chrome 窗口里，登录好你要操作的网站
```

**第 2 步：在 `.env` 里指向它**
```ini
BROWSER_CDP_URL=http://localhost:9222
BROWSER_TYPE=chromium
# 接管模式下 headless 不生效（连的是你可见的浏览器）
```

**第 3 步：正常下指令，agent 就操作你这个浏览器了**
```bash
lg-agent run "在当前标签页里，点开我购物车并把商品名念给我听"
lg-agent run "列出我现在打开的所有标签页"     # -> browser_list_tabs
lg-agent run "切到第 2 个标签页并截图"         # -> browser_switch_tab + screenshot
```

接管模式下多了两个工具：
- `browser_list_tabs`：列出你当前所有标签页（标 `*` 的是活动页）
- `browser_switch_tab`：切换 agent 操作的目标标签页

> 安全：接管模式下 agent **不会关闭你的浏览器**（那是你的实例），任务结束只断开连接。它能操作你的登录态，所以只对可信任务使用。

---

## 配置项（.env）

| 变量 | 说明 | 默认 |
|------|------|------|
| `LLM_API_KEY` | 提供商 API Key（**必填**） | — |
| `LLM_BASE_URL` | OpenAI 兼容端点 | `https://api.openai.com/v1` |
| `LLM_MODEL` | 模型名 | `gpt-4o-mini` |
| `AGENT_TOOLS` | 启用的工具组（逗号分隔） | `browser,shell,files,http,python` |
| `AGENT_MAX_STEPS` | 最大推理-执行循环数 | `25` |
| `AGENT_WORKDIR` | 文件/命令沙箱根目录 | `./workspace` |
| `SHELL_SAFE_MODE` | 拦截危险 shell 命令 | `true` |
| `HTTP_BLOCK_INTERNAL` | 拦截内网请求（防 SSRF） | `true` |
| `BROWSER_HEADLESS` | 无头浏览器 | `true` |
| `BROWSER_TYPE` | chromium / firefox / webkit | `chromium` |
| `BROWSER_CDP_URL` | 接管现有 Chrome 的 CDP 地址（空=新开浏览器） | 空 |

## 安全设计

- **密钥**：只从环境变量读取，`.env` 已在 `.gitignore`，绝不硬编码。
- **文件**：所有文件操作限制在 `AGENT_WORKDIR` 内，拒绝 `../` 路径穿越。
- **Shell**：安全模式下用正则拦截 `rm -rf`、`mkfs`、`dd`、fork bomb、`curl|sh`、`sudo` 等；执行限定在工作目录并有超时。
- **HTTP**：默认解析目标 IP，拦截 private / loopback / link-local / reserved 及 `9./10./11./21./30.` 网段，防 SSRF。
- **Python**：在独立子进程执行，带超时与输出截断，崩溃不影响主进程。

> 注意：这些是**务实的防护**而非完整沙箱。请勿在启用 shell/desktop 的情况下把本 Agent 直接暴露给不可信输入。

## 测试

```bash
pip install -e '.[dev]'
pytest -q          # 工具层单测，无需 API Key
```

## 扩展新工具

在 `src/agent/tools/` 下新增模块，用 `@tool` 装饰函数并返回列表，然后在
`tools/__init__.py` 的 `build_toolset` 里挂上一个新工具组即可。图和 CLI 无需改动。
