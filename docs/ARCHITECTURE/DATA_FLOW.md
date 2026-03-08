# Data Flow Architecture (Revised with Agent Skills)

## VS Code as 3D Development IDE

This architecture treats VS Code as a **native 3D development platform**, with developers using **Copilot Chat naturally** (no custom UI) to design in natural language. Copilot loads **Agent Skills** (SKILL.md files) that provide specialized instructions for CAD generation, then developers edit **CadQuery code directly in the editor**, see **live 3D previews**, and track designs with **Git**.

---

## Complete Data Pipeline (With Agent Skills)

### High-Level Flow

```
Copilot Chat (Interaction Layer)
    ↓ Command: "Add a cylinder 50mm tall"
    ↓
Copilot Detects Skill Needed
    ├─→ Loads .github/skills/cad-code-generation/SKILL.md
    └─→ Applies specialized CAD instructions
    ↓
VS Code Extension (Processing)
    ├─→ Single unified AI call (planner + coder SKILLs merged)
    ├─→ Generate CadQuery code (Copilot + Skill guidance)
    └─→ Save to assembly structure (parts/ folder)
    ↓
CadQuery Code (Design Specification)
    └─ assembly.py + parts/*.py (visible in editor, user can edit)
    ↓
Python Runtime
    ├─→ Execute Python code
    ├─→ Generate geometry
    └─→ Export to GLTF/STL
    ↓
3D Visualization (Three.js WebView)
    ├─→ Load GLTF model
    ├─→ Render interactive preview
    ├─→ Enable manipulation (rotate, zoom, measure)
    └─→ Show alongside editor
    ↓
Git Version Control + Skills
    ├─→ Commit design with message
    ├─→ Full history tracked
    └─→ Skills versioned with code
```

---

## Agent Skills Structure

Agent Skills are auto-loaded by Copilot and provide specialized instructions:

```
.github/skills/
├── cad-code-generation/          # Main CAD generation
│   ├── SKILL.md                  # Code generation rules, context handling
│   ├── assemblies.md             # Assembly code patterns
│   ├── fillets.md                # Fillet/chamfer patterns
│   ├── holes.md                  # Hole pattern library
│   └── preferences.md            # User preferences
├── cad-planner/                  # Design planning & decomposition
│   └── SKILL.md                  # Confidence system, scaffold detection
├── assembly-constraints/          # Assembly constraint guidance
│   └── SKILL.md
├── cadquery-export/              # Export to STEP/STL/GLTF
│   └── SKILL.md
└── design-versioning/            # Git-based version control
    └── SKILL.md
```

**How it works:**
1. Extension loads planner + coder SKILLs into a single unified prompt
2. PatternIndexer provides relevant code patterns (RAG)
3. AI generates code with confidence-driven assumptions
4. Extension saves to assembly structure and executes

---

## Detailed Component Interactions

### 1. Copilot Chat + Agent Skills → Design Code Pipeline

```
┌──────────────────────────────────────────────────────────────┐
│ VS Code with Chat Open                                       │
│                                                              │
│ User types: "Add a cylinder 50mm diameter, 100mm tall"     │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│ Copilot Chat Interface (Auto-loads Agent Skills)            │
│                                                              │
│ 1. Copilot analyzes intent                                  │
│ 2. Determines relevant skill: cad-code-generation           │
│ 3. Loads .github/skills/cad-code-generation/SKILL.md       │
│ 4. Applies specialized CAD instructions from SKILL.md      │
│ 5. Generates CadQuery code following skill guidelines       │
│ 6. Returns code to chat                                     │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│ VS Code Extension (TypeScript - Receives Result)            │
│                                                              │
│ Extension intercepts code generation:                       │
│ {                                                            │
│   command: "Save to parts/",                                │
│   code: """                                                 │
│     # Cylinder: 50mm diameter, 100mm tall                  │
│     cylinder = cq.Workplane("XY")\                         │
│       .cylinder(height=100, radius=25)                     │
│   """,                                                      │
│   action: "create_part_file"                               │
│ }                                                            │
│                                                              │
│ Extension then:                                             │
│ ├─→ Writes code to parts/ folder (assembly structure)       │
│ ├─→ Triggers Python executor                               │
│ └─→ Watches for file changes                               │
```
│     parameters: {                                          │
│       diameter: 50,                                        │
│       height: 100                                          │
│     }                                                      │
│   }                                                        │
│ }                                                          │
│                                                            │
│ Extension handler:                                         │
│ 1. Generate CadQuery code snippet                         │
│ 2. Save to parts/ folder (assembly structure)              │
│ 3. Execute Python to get GLTF                             │
│ 4. Send preview URL to Copilot                            │
│ 5. Return success response                                │
│                                                            │
├──────────────────────────────────────────────────────────────┤
│ assembly.py / parts/*.py (in Editor)                        │
│                                                              │
│ import cadquery as cq                                       │
│                                                              │
│ result = (                                                  │
│     cq.Workplane("XY")                                      │
│     .cylinder(height=100, radius=25)  # ← Generated        │
│ )                                                           │
│                                                              │
│ User can edit directly here ^                              │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│ Python CadQuery Runtime                                     │
│                                                              │
│ Executes Python code:                                      │
│ → Loads cylinder geometry                                  │
│ → Generates triangle mesh                                  │
│ → Exports to GLTF file                                     │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│ Three.js WebView (3D Preview)                              │
│                                                              │
│ Receives GLTF model:                                       │
│ → Renders 3D cylinder                                      │
│ → Sets up camera & lighting                                │
│ → Enables interaction (rotate, zoom, measure)              │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

### 2. Direct Code Editing → Auto-Regenerate Preview

```
Developer edits code in editor:

  .cylinder(height=100, radius=25)
              ↓
            change to
              ↓
  .cylinder(height=150, radius=25)
    ↓
Extension detects file change (on save or auto-save)
    ↓
Extension runs Python again:
  → Execute modified file
  → Generate new GLTF
    ↓
WebView receives new model
    ↓
3D preview updates automatically
    ↓
User sees new cylinder in viewport
```

---

### 3. Prompt-Driven Synchronization (Phase 2 - Future Feature)

> **Note:** Deferred to Phase 2 to avoid latency issues in MVP.

Instead of complex bi-directional binding, we use the 3D View to generate natural language prompts for Copilot.

```
┌──────────────────────────────────────────────────────────────┐
│ 3D WebView (Interactive)                                     │
│                                                              │
│ User Action: Rotates object 90° with Gizmo                   │
│                                                              │
│ WebView Logic:                                               │
│ 1. Calculates delta: { rotation: { z: 90 } }                 │
│ 2. Generates Intent: "Rotate the model 90 degrees on Z axis" │
│ 3. Sends message to Extension                                │
└──────────────────────────────┬───────────────────────────────┘
                               │ JSON Message
                               ▼
┌──────────────────────────────────────────────────────────────┐
│ VS Code Extension                                            │
│                                                              │
│ 1. Receives "transform_update" message                       │
│ 2. Formats as Chat Prompt:                                   │
│    "The user rotated the view. Update the code:              │
│     Rotate the model 90 degree on Z axis"                    │
│ 3. Feeds back into Copilot Chat                              │
└──────────────────────────────┬───────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────┐
│ Copilot Chat + Agent Skill                                   │
│                                                              │
│ 1. Receives update prompt                                    │
│ 2. Skill (cad-code-generation) modifies the active file      │
│ 3. Python re-runs -> 3D View updates positions permanently   │
└──────────────────────────────────────────────────────────────┘
```

---

### 4. Git Workflow Integration

```
┌──────────────────────────────────────────────────────────────┐
│ Design Development Session                                  │
│                                                              │
│ Step 1: User creates design via chat                       │
│   → Code is created/modified in parts/ folder              │
│   → File is unsaved (modified indicator in editor)         │
│                                                              │
│ Step 2: User saves file (Ctrl+S or auto-save)             │
│   → File is saved                                          │
│   → Extension detects change                               │
│   → Regenerates 3D preview                                 │
│                                                              │
│ Step 3: User commits via chat or Git CLI                  │
│   Chat: "Save this version as v1.0"                       │
│     ↓                                                      │
│   Extension runs:                                          │
│     git add assembly.py parts/                             │
│     git commit -m "v1.0: Initial cylinder design"          │
│                                                              │
│ Step 4: History is preserved                               │
│   $ git log --oneline                                     │
│   * a3f5b2c v1.0: Initial cylinder design                 │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## File Organization

```
src/
├── extension.ts                    # Main entry point
├── commands/
│   ├── createProjectCommand.ts     # "Create new 3D project"
│   ├── exportCommand.ts            # "Export as STEP/STL"
│   └── gitCommand.ts               # Git integration commands
├── services/
│   ├── CadQueryService.ts          # Execute CadQuery code
│   ├── PythonExecutor.ts           # Python subprocess manager
│   ├── FileManager.ts              # design.py file handling
│   ├── GitService.ts               # Git commit/history
│   └── PromptTemplates.ts           # Copilot prompt templates
├── webview/
│   ├── WebViewManager.ts           # WebView lifecycle
│   ├── viewer.html                 # 3D preview UI
│   ├── styles/
│   │   ├── viewer.css
│   │   └── toolbar.css
│   └── scripts/
│       ├── viewer.ts               # Three.js scene
│       ├── controls.ts             # Camera controls
│       └── tools/
│           ├── rotate.ts
│           ├── measure.ts
│           └── export.ts
└── utils/
    ├── logger.ts
    ├── errorHandler.ts
    └── prompts.ts                  # Copilot prompt templates
```

---

## Message Flow Sequences

### Sequence 1: User Issues Chat Command

```
User types in Copilot Chat:
  "Add a box 100x50x20mm"
       ↓
Copilot (via MCP):
Copilot (via Agent Skills):
       → Generates CadQuery code using `.github/skills/*/SKILL.md` guidance
       ↓
Extension processes:
  → Generates CadQuery code for box
  → Saves to parts/ folder (assembly structure)
  → Executes Python to get GLTF
       ↓
Extension responds to Copilot:
  {
    success: true,
    message: "Created box 100x50x20mm",
    previewUrl: "/tmp/model_12345.gltf"
  }
       ↓
Copilot displays response in chat:
  "Created box 100x50x20mm. Check the preview!"
       ↓
WebView auto-updates:
  → Receives new GLTF model
  → Renders 3D preview
  → User sees box in viewport
```

---

### Sequence 2: User Edits Code Directly

```
Developer in VS Code editor:
  Opens a part file (e.g., parts/bracket.py)
  Edits line: .box(100, 50, 20)
          ↓ Changes to
          .box(100, 50, 30)  # Height increased
       ↓
File save triggered (Ctrl+S or auto-save)
       ↓
Extension detects file change event
       ↓
Extension handler:
  1. Read modified file
  2. Execute Python CadQuery
  3. Get new GLTF
  4. Send to WebView
       ↓
WebView updates:
  → 3D preview shows taller box
  → User sees immediate feedback
       ↓
Developer can edit again or commit
```

---

### Sequence 3: User Commits Design

```
Chat: "Save this version as base-design"
       ↓
Extension handler:
  1. Check what files changed (assembly.py, parts/)
  2. Run git add assembly.py parts/
  3. Run git commit -m "base-design: Box 100x50x30mm"
       ↓
Git operations complete:
  $ git log --oneline
  * f2e1d4c base-design: Box 100x50x30mm
  * a3b5c2e Initial project
       ↓
Copilot responds:
  "Design saved! Commit: f2e1d4c"
       ↓
User can later:
  - Revert: "Go back to initial"
  - Compare: "Show diff with initial"
  - Branch: "Create branch for cooling-fins"
```

---

## Error Handling

### Case 1: Invalid CadQuery Code

```
User: "Add a box with height -50mm"
       ↓
Extension generates code:
  .box(100, 50, -50)  # Negative height
       ↓
Python execution fails:
  "ValueError: height must be positive"
       ↓
Extension catches error
       ↓
Copilot responds:
  "Height must be positive. Did you mean 50mm instead?"
```

---

### Case 2: File Doesn't Exist

```
User: "Export as STEP" (but no .py file found)
       ↓
Extension checks file:
  FileNotFoundError: No Python file found
       ↓
Extension prompts:
  "No assembly project found. Create new project first?"
       ↓
Chat suggests:
  "Try: 'Create new 3D project'"
```

---

### Case 3: Git Conflict

```
User: "Merge feature branch"
       ↓
Git merge fails (conflict in code files)
       ↓
Extension detects:
  CONFLICT in parts/bracket.py
       ↓
Copilot suggests:
  "Merge conflict detected. Resolve and try again."
  "Both branches added different features."
       ↓
User manually edits files to resolve
       ↓
User: "Complete merge"
       ↓
Extension runs: git add . && git commit -m "Merge resolved"
```

---

## Performance Optimization

### Caching & Lazy Loading

- **Cache GLTF exports** - Don't regenerate if code hasn't changed
- **Lazy-load WebView** - Only when user first opens 3D tab
- **Debounce file changes** - Wait 500ms after edit before regenerating

### Async Operations

- **All CadQuery execution** - Non-blocking via subprocess
- **File I/O** - Async/await throughout
- **WebView messaging** - Fire-and-forget for model updates

### Resource Management

- **Dispose WebView listeners** on close
- **Kill Python process** on extension unload
- **Clean temp files** after export
- **Limit preview quality** for large models (decimation)

---

## Integration Points

### VS Code APIs Used

- **File System API** - Read/write design.py
- **Terminal/Process API** - Execute Python
- **WebView API** - Render 3D preview
- **MCP/Copilot API** - Receive commands from chat
- **Source Control API** - Git integration (optional: VS Code Git extension)

### External Tools

- **Python 3.10+** - CadQuery runtime
- **CadQuery** - Parametric CAD library
- **Three.js** - 3D visualization
- **GitHub Copilot** - Chat interface (optional: can use Claude directly)

---

## Summary

**Revised architecture:**

✅ No custom chat UI (use Copilot Chat)  
✅ CadQuery code in editor (like any Python file)  
✅ 3D preview beside code (WebView)  
✅ Git for version control (native workflow)  
✅ Clean separation: Chat → Code → Preview → History  
✅ Same developer experience as software development  
