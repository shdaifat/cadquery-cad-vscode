# FreeCAD AI Chat Workbench — Feature Plan

**Date:** March 19, 2026  
**Status:** Planning  
**Goal:** Native FreeCAD workbench with AI chat panel — type natural language, get 3D models

---

## Vision

A FreeCAD workbench that adds a chat panel on the right side. User types natural language, AI returns FreeCAD Python code, workbench executes it directly — FreeCAD updates the 3D view instantly.

No external CAD software. No copy-pasting scripts. Just words becoming geometry inside FreeCAD.

```
┌─────────────────────────────────────────────────────┐
│                    FreeCAD                            │
│  ┌──────────────────────┐  ┌───────────────────────┐ │
│  │                      │  │    AI Chat Panel       │ │
│  │    3D Viewport       │  │  ┌─────────────────┐  │ │
│  │                      │  │  │ Chat history     │  │ │
│  │   (updates live)     │  │  │                  │  │ │
│  │                      │  │  │ User: "make a    │  │ │
│  │                      │  │  │ plate with bolts"│  │ │
│  │                      │  │  │                  │  │ │
│  │                      │  │  │ AI: ✅ Generated │  │ │
│  │                      │  │  │ [code block]     │  │ │
│  │                      │  │  └─────────────────┘  │ │
│  │                      │  │  ┌─────────────────┐  │ │
│  │                      │  │  │ Type message...  │  │ │
│  └──────────────────────┘  │  └─────────────────┘  │ │
│                            └───────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

---

## Architecture

### Folder Structure

```
%APPDATA%\FreeCAD\Mod\AIChat\
├── __init__.py              # Package init
├── InitGui.py               # Workbench registration with FreeCAD
├── AIChat.py                # Main workbench class
├── ChatPanel.py             # PySide6 QDockWidget (chat UI)
├── AIBackend.py             # LLM API calls (OpenAI / Claude / Ollama)
├── CodeExecutor.py          # Executes AI-generated code in FreeCAD
├── SkillPrompt.py           # System prompt — FreeCAD rules & patterns
├── DocumentContext.py       # Reads current doc state for AI context
├── Preferences.py           # API key & model settings
└── resources/
    └── icon.svg             # Workbench icon
```

### Data Flow

```
User prompt
    │
    ▼
ChatPanel.py (Qt UI)
    │
    ├── DocumentContext.py → scans active doc (part names, dims, selection)
    │
    ▼
AIBackend.py
    │
    ├── SkillPrompt.py → system prompt with FreeCAD rules
    ├── Document context → current state
    ├── Chat history → conversation memory
    │
    ├── Calls LLM API (OpenAI / Claude / Ollama)
    │
    ▼
AI Response (FreeCAD Python code)
    │
    ▼
CodeExecutor.py
    │
    ├── Extracts code blocks from response
    ├── exec() in FreeCAD Python environment
    ├── doc.recompute()
    ├── FreeCADGui.ActiveDocument.ActiveView.fitAll()
    │
    ├── On error → sends traceback back to AI for auto-fix (max 2 retries)
    │
    ▼
3D Viewport updates instantly
```

---

## Implementation Phases

### Phase 1: Workbench Skeleton

**Files:** `__init__.py`, `InitGui.py`, `AIChat.py`

- Register workbench with FreeCAD
- Appears in workbench dropdown as "AI Chat"
- Activating it opens the chat dock widget on the right

**Key code — InitGui.py:**
- `AIChatWorkbench` class extends `FreeCADGui.Workbench`
- `Initialize()` creates `ChatDockWidget`, docks to `Qt.RightDockWidgetArea`
- `Activated()` shows the panel
- `FreeCADGui.addWorkbench(AIChatWorkbench())` registers it

### Phase 2: Chat Panel (Qt UI)

**File:** `ChatPanel.py`

- PySide6 `QDockWidget` with:
  - `QTextBrowser` — scrollable chat history (HTML formatted)
  - `QLineEdit` or `QTextEdit` — input box
  - `QPushButton` — Send button
  - Per-response buttons: "Run Code" / "Copy Code" / "Retry"
  - Model selector dropdown
  - Status indicator (connected / generating / error)

**Key behavior:**
- Enter key sends message
- AI responses show code blocks with syntax highlighting
- Code auto-executes on generation (with toggle to disable)
- Chat history persists per document

### Phase 3: AI Backend

**File:** `AIBackend.py`

- Supports multiple providers:
  - OpenAI (GPT-4o / GPT-4) via `openai` Python package
  - Anthropic (Claude) via `anthropic` Python package
  - Ollama (local) via HTTP to `localhost:11434`
- API key stored in FreeCAD preferences
- Streaming support for long responses

**File:** `SkillPrompt.py`

System prompt that teaches the AI FreeCAD Python:

```
You are a FreeCAD expert. Generate Python code for FreeCAD 1.0+.

RULES:
- Use Part module: Part.makeBox(), Part.makeCylinder(), Part.makeSphere()
- Boolean ops: shape.cut(), shape.fuse(), shape.common()
- Always add to doc: doc.addObject("Part::Feature", "Name")
- Always call doc.recompute() at the end
- Set colors: obj.ViewObject.ShapeColor = (r, g, b)
- Position: FreeCAD.Vector(x, y, z), obj.Placement
- For hex shapes, use polygon extrusion
- Use math module for trigonometry
- Assume import FreeCAD, Part, math are available
- Use doc = FreeCAD.activeDocument() (not newDocument)

DIMENSIONS: Always use millimeters.
STANDARDS: Use ISO/DIN standard dimensions for bolts, nuts, etc.

NEVER:
- Import FreeCADGui in headless operations
- Create new documents unless asked
- Delete existing objects unless asked
```

### Phase 4: Code Execution

**File:** `CodeExecutor.py`

- Extracts Python code blocks from AI response (triple-backtick python blocks)
- Executes via `exec()` in FreeCAD's Python interpreter
- Wraps in try/except — on error:
  - Shows error in chat
  - Sends traceback + original code to AI for auto-fix
  - Max 2 retry attempts
- After success: `doc.recompute()` + `fitAll()`

### Phase 5: Document Context

**File:** `DocumentContext.py`

Before each AI call, scans the active document:
- Document name
- All objects: name, type, bounding box
- Currently selected object(s)
- This lets the AI know what's already in the scene and modify it intelligently

### Phase 6: Preferences

**File:** `Preferences.py`

Add to FreeCAD preferences: **Edit → Preferences → AI Chat**

- API Provider (Ollama / GitHub Models / OpenAI / Anthropic)
- Ollama Server IP and Port (default: `192.168.1.100:11434`)
- API Base URL (auto-constructed from server IP, or custom for cloud providers)
- API Key (only needed for cloud providers — not needed for Ollama)
- Model name (qwen3:14b, qwen2.5-coder:14b, qwen3-coder:30b-cloud, etc.)
- Auto-execute code (toggle)
- Max retries on error (default: 2)

---

## LLM Provider: Ollama on Network Server

### Architecture

One powerful GPU machine on the local network runs Ollama. All FreeCAD workstations connect to it.

```
┌─────────────────────────────────────────────────────────────┐
│                    Local Network                             │
│                                                              │
│  ┌──────────────┐    HTTP     ┌──────────────────────────┐  │
│  │ FreeCAD PC 1 │ ──────────→│   Ollama Server           │  │
│  │ (no GPU)     │            │   192.168.1.100:11434     │  │
│  └──────────────┘            │                           │  │
│                              │   GPU: 12 GB VRAM         │  │
│  ┌──────────────┐            │   Model: qwen3:14b        │  │
│  │ FreeCAD PC 2 │ ──────────→│                           │  │
│  │ (no GPU)     │            │   RAM: 32+ GB             │  │
│  └──────────────┘            │   VRAM: 12 GB             │  │
│                              └──────────────────────────┘  │
│  ┌──────────────┐                        ▲                  │
│  │ FreeCAD PC 3 │ ───────────────────────┘                  │
│  │ (no GPU)     │                                           │
│  └──────────────┘                                           │
└─────────────────────────────────────────────────────────────┘
```

**Key advantages:**
- **No GPU needed** on FreeCAD workstations — any PC runs FreeCAD, AI runs on the server
- **Free, unlimited** — no API keys, no rate limits, no per-token cost
- **Private** — all data stays on your network, nothing sent to the cloud
- **Fast** — LAN latency is negligible (~1ms), model inference is the bottleneck
- **Multi-user** — whole team shares one powerful GPU

### Ollama Server Setup

On the GPU machine (one-time setup):

#### Step 1: Install Ollama

**Windows (if your GPU machine runs Windows):**
1. Download from https://ollama.com/download/windows
2. Run the installer — Ollama runs as a background service automatically
3. Open a terminal and verify: `ollama --version`

**Linux (recommended for dedicated servers):**
```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama --version
```

#### Step 2: Pull the recommended model

```bash
# Best model for 12 GB GPU (9.3 GB download)
ollama pull qwen3:14b

# Optional: also pull the code-specialized model (9.0 GB)
ollama pull qwen2.5-coder:14b

# Optional: small model for quick tests (5.2 GB)
ollama pull qwen3:8b
```

#### Step 3: Test locally

```bash
# Quick test — should respond in a few seconds
ollama run qwen3:14b "Write a Python hello world"
```

#### Step 4: Open Ollama to the network

By default Ollama only listens on `localhost`. To allow other machines on your LAN to connect:

**Windows:**
1. Open System Properties → Environment Variables
2. Add a new **System variable**: `OLLAMA_HOST` = `0.0.0.0:11434`
3. Restart the Ollama service (quit from system tray → relaunch, or reboot)
4. Allow port 11434 through Windows Firewall:
   ```
   netsh advfirewall firewall add rule name="Ollama" dir=in action=allow protocol=TCP localport=11434
   ```

**Linux (systemd):**
```bash
sudo systemctl edit ollama
# Add these lines:
#   [Service]
#   Environment="OLLAMA_HOST=0.0.0.0:11434"
sudo systemctl daemon-reload
sudo systemctl restart ollama
```

#### Step 5: Verify from another machine

From any other PC on the same network, open a browser or run:

```bash
# Replace with your GPU machine's actual IP
curl http://192.168.1.100:11434/api/tags
```

If it returns a JSON list of models, the server is working. You can also open `http://192.168.1.100:11434` in a browser — it should show "Ollama is running".

#### Step 6: Find your server IP

```bash
# Windows (on the GPU machine)
ipconfig
# Look for "IPv4 Address" under your active adapter (e.g., 192.168.1.100)

# Linux
ip addr show
# or
hostname -I
```

> **Tip:** Set a static IP or DHCP reservation for the GPU machine so the address doesn't change.

**Security note:** `0.0.0.0` binds to all interfaces. For production, use firewall rules to restrict access to your LAN subnet only (e.g., `192.168.1.0/24`). Ollama has no built-in authentication.

### FreeCAD Client Connection

From any FreeCAD workstation on the network:

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://192.168.1.100:11434/v1",  # Ollama server IP on LAN
    api_key="ollama"                             # Any string — Ollama ignores it
)

response = client.chat.completions.create(
    model="qwen3:14b",
    messages=[
        {"role": "system", "content": skill_prompt},
        {"role": "user", "content": "make a plate 100x100x3 with 4 corner holes"}
    ]
)
```

Same `openai` Python SDK — just point `base_url` to the server IP instead of `localhost`.

### Recommended Models for 12 GB GPU

Your GPU has **12 GB VRAM**. The table below lists models that fit, ordered by quality:

| Model | Size | VRAM Used | Tool Calling | Quality | Speed | Notes |
|-------|------|-----------|-------------|---------|-------|-------|
| **qwen3:14b** | 9.3 GB | ~10 GB | ✅ | Excellent | Fast | **Recommended** — thinking + tools, latest gen |
| **qwen2.5-coder:14b** | 9.0 GB | ~10 GB | ✅ | Excellent | Fast | Code-specialized, GPT-4o class on code |
| **qwen3.5:9b** | 6.6 GB | ~8 GB | ✅ | Very good | Fast | Vision + tools + thinking, multimodal |
| **qwen3:8b** | 5.2 GB | ~7 GB | ✅ | Very good | Very fast | Room for long context window |
| **qwen2.5-coder:7b** | 4.7 GB | ~6 GB | ✅ | Good | Very fast | Fast iteration, lots of VRAM headroom |
| **qwen3:4b** | 2.5 GB | ~4 GB | ✅ | Decent | Instant | 256K context, quick prototyping |

> **Start with `qwen3:14b`** — best balance of quality and speed for 12 GB. If code quality matters more, try `qwen2.5-coder:14b` which is specifically trained on code.

#### Models Too Large for 12 GB (Use Cloud)

| Model | Size | Quality | How to Run |
|-------|------|---------|-----------|
| **qwen3-coder:30b** | 19 GB | Outstanding | `ollama run qwen3-coder:30b-cloud` (Ollama Cloud) |
| **qwen3.5:27b** | 17 GB | Outstanding | `ollama run qwen3.5:27b-cloud` (Ollama Cloud) |
| **qwen2.5-coder:32b** | 20 GB | Outstanding | `ollama run qwen2.5-coder:32b-cloud` (Ollama Cloud) |
| **qwen3-coder:480b** | 290 GB | Best | `ollama run qwen3-coder:480b-cloud` (Ollama Cloud) |

Ollama's **Cloud Models** feature (Sep 2025) lets you run models too large for your GPU on datacenter hardware — same API, same syntax, just add `-cloud` tag. This gives you access to the very best coding models without upgrading hardware.

**Recommendation:** Start with `qwen3:14b` locally. When you need higher quality for complex assemblies, switch to `qwen3-coder:30b-cloud`.

### Server Hardware Recommendations (12 GB GPU)

| GPU | VRAM | Cost | Best Local Model | Concurrent Users |
|-----|------|------|-----------------|-----------------|
| **RTX 3060 12GB** | 12 GB | ~$200 used | qwen3:14b / qwen2.5-coder:14b | 1 |
| RTX 4070 | 12 GB | ~$400 | qwen3:14b / qwen2.5-coder:14b | 1-2 |
| RTX 3080 12GB | 12 GB | ~$300 used | qwen3:14b / qwen2.5-coder:14b | 1-2 |

**Tip:** Ollama's new **model scheduling engine** (Sep 2025) provides better GPU utilization and fewer OOM crashes. It intelligently manages model loading/unloading, making 12 GB GPUs more reliable. Use the `keep_alive` parameter to control how long models stay in memory.

### FreeCAD Workbench Preferences

```
Edit → Preferences → AI Chat:

  Ollama Server:  [192.168.1.100]  Port: [11434]
  Model:          [qwen3:14b         ▼]
  Auto-execute:   [✓]
  Max retries:    [2]
```

The workbench constructs the URL as `http://{server}:{port}/v1` and uses the `openai` package.

### Ollama Capabilities (2025-2026)

Ollama has evolved significantly. Key features we can leverage:

#### Tool Calling (Native)

Models like `qwen3` and `qwen2.5-coder` support native tool calling. Instead of extracting code from text, the LLM can call defined tools directly:

```python
response = client.chat.completions.create(
    model="qwen3:14b",
    messages=[{"role": "user", "content": "make a plate 100x100x5"}],
    tools=[{
        "type": "function",
        "function": {
            "name": "execute_freecad_code",
            "description": "Execute Python code in FreeCAD",
            "parameters": {
                "type": "object",
                "properties": {
                    "code": {"type": "string", "description": "FreeCAD Python code"},
                    "description": {"type": "string", "description": "What the code does"}
                },
                "required": ["code"]
            }
        }
    }]
)

# Model returns structured tool_calls instead of raw text
tool_call = response.choices[0].message.tool_calls[0]
code = json.loads(tool_call.function.arguments)["code"]
```

**Benefit:** No more regex extraction of code blocks — the model returns structured function calls. This is more reliable and enables multi-step tool chains.

Ollama supports **streaming tool calls** (May 2025) — the UI can start showing progress while the tool call is still being generated.

#### Structured Outputs (JSON Schema)

Force the model to return structured data via the `format` parameter:

```python
from pydantic import BaseModel

class CADResponse(BaseModel):
    code: str           # FreeCAD Python code
    description: str    # What the code creates
    objects: list[str]  # Names of objects created
    dimensions: dict    # Key dimensions in mm

response = ollama.chat(
    model="qwen3:14b",
    messages=[{"role": "user", "content": "make a plate 100x100x5"}],
    format=CADResponse.model_json_schema()
)

result = CADResponse.model_validate_json(response.message.content)
exec(result.code)  # Execute the code
print(result.description)  # Show description in chat
```

**Benefit:** Guaranteed valid JSON output. No parsing errors. Get metadata (descriptions, object names, dimensions) alongside the code.

#### Cloud Models (Sep 2025)

Run models too large for your 12 GB GPU on Ollama's datacenter hardware:

```bash
# Run the 480B coding model in the cloud — same API, no local GPU needed
ollama run qwen3-coder:480b-cloud
```

Same API, same syntax — just add the `-cloud` tag. Useful for complex assemblies that need the best reasoning capabilities.

#### Model Memory Management

The `keep_alive` parameter controls how long models stay loaded in VRAM:

```python
# Keep model loaded for 30 minutes (useful for interactive sessions)
response = client.chat.completions.create(
    model="qwen3:14b",
    messages=[...],
    extra_body={"keep_alive": "30m"}
)

# Unload model immediately (free VRAM for another model)
response = client.chat.completions.create(
    model="qwen3:14b",
    messages=[...],
    extra_body={"keep_alive": 0}
)
```

**Important for 12 GB GPU:** Use `keep_alive` to manage memory. Ollama's new model scheduling engine (Sep 2025) also reduces OOM crashes and improves GPU utilization on constrained hardware.

#### Other Notable Features

| Feature | Since | Use Case |
|---------|-------|----------|
| Thinking mode | May 2025 | Better reasoning for complex geometry |
| Streaming tool calls | May 2025 | Progressive UI updates during generation |
| New model scheduling | Sep 2025 | Fewer OOM crashes on 12 GB GPU |
| Cloud models | Sep 2025 | Access to 30B-480B models without local VRAM |
| Anthropic API compat | Jan 2026 | Claude Code works directly with Ollama |
| Embeddings API | Available | Future RAG over FreeCAD documentation |
| Image generation | Experimental | Potential concept art before CAD |

### Alternative Providers (Optional)

The workbench can also support cloud providers for users who prefer them:

| Provider | When to Use | Extra Setup |
|----------|------------|-------------|
| GitHub Models | Quick prototyping, no local GPU | GitHub PAT with `models:read` |
| OpenAI direct | Best quality needed, heavy budget | OpenAI API key + credit card |
| Anthropic direct | Claude preference | Anthropic API key + credit card |

All use the same `openai` SDK (except Anthropic direct). The Preferences page lets users switch providers.

---

## Agent Architecture — Why an LLM Alone Is Not Enough

An LLM is just a text generator. To get VS Code Copilot-level behavior, you need an **agent layer** that:
- Injects domain knowledge (system prompts / skills)
- Gathers scene context before each call
- Extracts and executes code from responses
- Handles errors with automatic retry
- Maintains conversation history

### What the VS Code Extension Actually Does

The existing `@cad` VS Code extension is **not** built on a framework. Its "agent" is just:

```
SKILL.md (system prompt) + PatternIndexer (keyword RAG) + Scene Context
    → Single LLM call via vscode.lm.sendRequest()
    → Extract ```python``` code blocks
    → Execute via conda (CadQuery → GLTF)
    → If error → feed traceback back to LLM → retry (max 2x)
```

That's ~1000 lines of TypeScript. The "magic" is in the **SKILL.md prompts + context injection + code execution loop** — not a framework.

### Can VS Code Copilot Run Inside FreeCAD?

**No.** The `vscode.lm.sendRequest()` API is locked to VS Code. It cannot be called from FreeCAD or any external application. The Chat Participant API, slash commands, and Copilot's LLM are VS Code-only.

However, the **patterns** are fully portable.

### Architecture Comparison: VS Code → FreeCAD

| Component | VS Code Extension | FreeCAD Workbench |
|-----------|------------------|-------------------|
| LLM Access | `vscode.lm.sendRequest()` (Copilot) | `openai.chat.completions.create()` or `anthropic` SDK |
| System Prompt | SKILL.md files loaded by `loadSkill()` | `SkillPrompt.py` — same content, FreeCAD rules |
| RAG | `PatternIndexer.ts` (keyword matching) | `PatternIndexer.py` — same algorithm, FreeCAD patterns |
| Context | Active editor code + 3D selection | `DocumentContext.py` — scan FreeCAD doc objects |
| Code Execution | `conda run python generate_model.py` | `exec()` inside FreeCAD's Python interpreter |
| Error Recovery | Send traceback → LLM → retry (2x) | Identical pattern |
| Chat UI | VS Code Chat panel (built-in) | PySide6 QDockWidget (custom) |
| Tool Calling | Not used (single prompt/response) | **Native tool calling** — LLM calls `execute_freecad_code` tool directly |

### Recommended Approach: Minimal Custom Agent (~500 lines)

Build a simple agent loop in pure Python — no framework needed:

```python
class FreeCADAgent:
    def __init__(self):
        self.skill_prompt = SkillPrompt.load()
        self.pattern_index = PatternIndexer.load()
        self.history = []
        self.max_retries = 2
        
        # Define tools the LLM can call
        self.tools = [{
            "type": "function",
            "function": {
                "name": "execute_freecad_code",
                "description": "Execute Python code in FreeCAD to create or modify 3D geometry",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "code": {"type": "string", "description": "FreeCAD Python code to execute"},
                        "description": {"type": "string", "description": "What the code does"}
                    },
                    "required": ["code"]
                }
            }
        }]
    
    def handle_message(self, user_message):
        # 1. Gather context
        context = DocumentContext.scan()
        patterns = self.pattern_index.query(user_message)
        
        # 2. Build prompt
        messages = [
            {"role": "system", "content": self.skill_prompt + patterns + context},
            *self.history,
            {"role": "user", "content": user_message}
        ]
        
        # 3. Call LLM with tool calling
        response = self.llm_call(messages, tools=self.tools)
        
        # 4. Handle tool calls (structured) or fallback to text extraction
        if response.tool_calls:
            for tool_call in response.tool_calls:
                args = json.loads(tool_call.function.arguments)
                code = args["code"]
                success, error = CodeExecutor.run(code)
                
                # 5. Auto-retry on error
                retries = 0
                while not success and retries < self.max_retries:
                    messages.append({"role": "tool", "content": f"Error: {error}",
                                     "tool_call_id": tool_call.id})
                    response = self.llm_call(messages, tools=self.tools)
                    if response.tool_calls:
                        code = json.loads(response.tool_calls[0].function.arguments)["code"]
                        success, error = CodeExecutor.run(code)
                    retries += 1
        else:
            # Fallback: extract code blocks from text (for models without tool support)
            code = extract_python_blocks(response.content)
            if code:
                CodeExecutor.run(code)
        
        # 6. Update history
        self.history.append({"role": "user", "content": user_message})
        self.history.append({"role": "assistant", "content": response.content or ""})
        
        return response
```

This is the **same pattern** as the VS Code extension, enhanced with native tool calling. Falls back to text extraction for older models.

### Open-Source Agent Frameworks (If Needed Later)

| Framework | What It Adds | When to Use |
|-----------|-------------|-------------|
| **smolagents** (HuggingFace) | Lightweight tool calling, code agent | If you want structured tool definitions |
| **LangGraph** | State machines, multi-step planning | For complex multi-part assemblies ("design a gearbox") |
| **Open Interpreter** | Local code execution + chat UI | Already close to what we're building |
| **OpenAI Assistants API** | Server-side memory, threads, file search | If you want cloud-managed state |
| **CrewAI** | Multi-agent orchestration | Overkill for single-user CAD |

**Start simple. Add a framework only when the minimal agent isn't enough.**

### Key Insight

> *"AI behavior belongs in SKILL.md, not code. The agent passes data; the skill prompt controls decisions."*  
> — Architecture principle from the VS Code extension

This means the **quality of the FreeCAD workbench depends on the skill prompt**, not the agent framework. A well-written `SkillPrompt.py` with FreeCAD rules and patterns will outperform a complex framework with weak prompts.

---

## Dependencies

- `pip install openai` (or via FreeCAD's bundled Python) — OpenAI-compatible SDK, works with Ollama
- `pip install pydantic` — for structured outputs (JSON schema generation)
- **Ollama server:** Install on GPU machine (12 GB VRAM) from https://ollama.com, set `OLLAMA_HOST=0.0.0.0:11434`, pull `qwen3:14b`
- **FreeCAD clients:** Only need `openai` + `pydantic` Python packages — no GPU, no Ollama install
- Firewall: Allow TCP port 11434 from LAN subnet to Ollama server

---

## Testing & Verification

1. **Install test:** Copy workbench folder → FreeCAD shows "AI Chat" in dropdown
2. **UI test:** Switch to AI Chat → chat panel appears on right
3. **Basic generation:** Type "make a 100x100x3 plate" → plate appears in 3D view
4. **Iteration:** Type "add 4 M10 holes at the corners" → model updates
5. **Error recovery:** Type something that causes an error → AI auto-fixes
6. **Context awareness:** With plate in scene, type "make it 5mm thick" → modifies existing plate
7. **Export:** Type "export to STEP" → file saved

---

## Comparison with VS Code Extension

| Feature | VS Code Extension (CadQuery) | FreeCAD Workbench |
|---------|------------------------------|-------------------|
| 3D Viewer | Three.js WebView (lightweight) | FreeCAD native (full CAD) |
| Geometry Kernel | CadQuery/OCP | FreeCAD/OpenCascade |
| Assembly | CadQuery Assembly API | FreeCAD Assembly WB |
| Standard Parts | Manual code | Fasteners WB library |
| Export | STEP/STL/GLTF via CadQuery | All FreeCAD formats |
| FEM Analysis | Not available | FreeCAD FEM WB |
| CNC Path | Not available | FreeCAD Path WB |
| Chat UI | GitHub Copilot chat panel | Native Qt dock widget |
| AI Model | GitHub Copilot LLM | Any (OpenAI/Claude/Ollama) |

**Key advantage:** FreeCAD workbench gives access to the full FreeCAD ecosystem — FEM simulation, CNC toolpaths, technical drawings, standard parts library — all controllable via AI chat.

---

## Future Vision

1. **Fasteners integration** — AI uses Fasteners WB for standard screws/bolts
2. **Assembly constraints** — AI creates assemblies with joints, not just positioned parts
3. **Parametric editing** — AI modifies Spreadsheet-driven parameters, not geometry
4. **FEM integration** — "Run a stress analysis on this bracket" → FEM mesh + solve
5. **Technical drawings** — "Generate a 2D drawing with dimensions" → TechDraw
6. **BOM generation** — "List all parts with quantities" → CSV/PDF
7. **Siemens catalog** — AI sources real part numbers from supplier APIs
8. **TIA Portal bridge** — Generate PLC code alongside mechanical design

---

## Decision Log

- **Agent architecture:** Minimal custom agent (~500 lines Python), no framework. Same pattern as VS Code extension: skill prompt + context + LLM call + code execution + error retry loop
- **Why not VS Code Copilot:** `vscode.lm.sendRequest()` is locked to VS Code — cannot be called from FreeCAD. But the SKILL.md prompt pattern and code execution loop are fully portable
- **Why not a framework:** LangChain/CrewAI are overkill for single-user CAD. The VS Code extension works without one. Can add LangGraph later for multi-step assembly planning if needed
- **UI framework:** PySide6 (FreeCAD's native Qt binding) — no extra dependencies
- **Code execution:** Direct `exec()` in FreeCAD Python — simplest, full API access
- **LLM provider:** Ollama on a network GPU server (12 GB VRAM) as primary. Free, unlimited, private, multi-user. One GPU machine serves all FreeCAD workstations via HTTP on LAN. Uses `openai` Python SDK with `base_url=http://<server>:11434/v1`. Cloud providers (GitHub Models, OpenAI, Anthropic) available as optional alternatives. Ollama Cloud models available for larger models (30B-480B) that don't fit in 12 GB VRAM
- **Recommended model:** `qwen3:14b` (9.3 GB, fits 12 GB GPU) — latest generation with native tool calling and thinking mode. Alternative: `qwen2.5-coder:14b` (9.0 GB) for code-specialized tasks
- **Tool calling:** Use native Ollama tool calling (supported since Jul 2024, streaming since May 2025) instead of regex code extraction. Models call `execute_freecad_code` tool directly, returning structured function arguments. Fallback to text extraction for older models
- **Structured outputs:** Use Pydantic + `format` parameter for guaranteed JSON responses when needed (e.g., extracting dimensions, BOM data)
- **Context passing:** Scan document objects before each AI call
- **Error handling:** Auto-retry with traceback sent to AI (max 2 retries)
- **Key principle:** Quality depends on the skill prompt, not the framework. Invest in `SkillPrompt.py` and `FREECAD_PATTERNS.md`

---

**Next step:** Start Phase 1 — workbench skeleton + minimal agent loop.
