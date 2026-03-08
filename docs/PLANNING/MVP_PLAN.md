# MVP Plan - Phase 1 (Revised)

## Overview

**Phase 1 (2-4 weeks)** establishes VS Code as a **bi-directional AI CAD platform**. Users describe parts in natural language, see live 3D previews, and **click parts to give AI context** for smarter edits.

---

## 🎯 Product Vision: AI-Native CAD

> **"Point at a face, say 'fillet this 2mm', see it update live"**

```
┌─────────────────────────────────────────────────────────────┐
│  "make this hole larger"  ←── User Prompt                   │
│            │                                                │
│            ▼                                                │
│  ┌─────────────────┐         ┌─────────────────┐           │
│  │   AI (Copilot)  │ ←─────→ │   Python Code   │           │
│  └─────────────────┘         └─────────────────┘           │
│            │                         ↑                      │
│            ▼                         │                      │
│  ┌───────────────────────────────────┴───┐                 │
│  │              3D Viewer                 │                 │
│  │   [click part] → AI knows context      │                 │
│  │   [prompt] → code updates → re-render  │                 │
│  └────────────────────────────────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

### What Makes This a Product

| Existing Tools | Our Differentiator |
|----------------|-------------------|
| Fusion 360 has AI | ...but no code |
| OpenSCAD has code | ...but no AI |
| OCP CAD Viewer | ...but no AI integration |
| Copilot generates code | ...but no CAD context |

**The integration IS the product** - Click + Prompt + Code + Preview in one loop.

---

## Phase 1: MVP (2-4 weeks) - 90% Complete

### Core Features

- ✅ **Copilot Chat integration** - "Add a cylinder 50mm tall"
- ✅ **CadQuery code in editor** - Parametric design visible & editable
- ✅ **Live 3D preview** - Three.js WebView beside editor
- ✅ **3D manipulation tools** - rotate, zoom, measure, explode, clip planes
- ✅ **Click-to-select** - Click part in viewer → AI knows what you mean (with toggle deselect)
- ✅ **Export STEP/STL/GLTF** - CAD-compatible formats
- ✅ **Git integration** - Version control for designs
- ✅ **Project initialization** - Assembly-first project structure (/new command)
- ✅ **Assembly-first code generation** - All code saved to parts/ folder
- ✅ **Confidence system** - Action-oriented (not hard-stop) with documented assumptions
- ✅ **Enhanced error messages** - WRONG/CORRECT examples for AI self-correction
- [ ] **Git auto-commit** - "save version" commands
- [ ] **Multi-selection** - Select multiple parts + batch operations

### Workflow (The AI-CAD Loop)

```
┌─────────────────────────────────────────────────────────────┐
│  THE CORE LOOP - This is the product                        │
└─────────────────────────────────────────────────────────────┘

1. INTENT: "Create a mounting bracket with 4 holes"
   → Agent PLANNER: "I need a base plate, 4 cylinders for holes, and a main body."
   → Agent INDEXER: Retrieves "plate_with_holes" pattern from knowledge base.

2. GENERATE: AI writes the CadQuery code based on the plan
   → Preview shows 3D model instantly

3. SELECT: Click a hole in the 3D viewer
   → Extension: "User selected: hole_1 (∅5mm)"
   → AI now has context for next command

4. MODIFY: "Make this hole 8mm and add a countersink"
   → AI modifies the SPECIFIC code for hole_1
   → Preview updates, showing the change

5. CHECKPOINT (Git): "This looks good, save it."
   → Git commit "Update hole diameter to 8mm"
   → User can browse history and revert if needed

6. EXPORT: "Export as STEP for 3D printing"
   → Professional CAD format output
```

### The Key Insight

**Without selection context:**
> User: "Make the hole bigger"
> AI: "Which hole? There are 4 holes..."

**With selection context:**
> User: *clicks hole in viewer*
> User: "Make this bigger"
> AI: *modifies exactly that hole*

**With "Developer Experience" (Git):**
> User: "Undo that change, the previous version was better"
> AI: *executes `git checkout HEAD~1`*
> User: "What did I change in the last version?"
> AI: *shows file diff of the geometry parameters*

---

### Architecture

**Agentic "Thinking" Architecture:**

```
┌─────────────────────────────────────────────────────────────┐
│ Layer 1: Context & Intent                                  │
│   └─ Natural Language + Selection + Git History            │
├─────────────────────────────────────────────────────────────┤
│ Layer 2: Thinking & Planning (Agentic)                     │
│   └─ Planner: Breaks request into operations               │
│   └─ Indexer: Retrieves relevant patterns (RAG)            │
├─────────────────────────────────────────────────────────────┤
│ Layer 3: Parametric Code Generation                        │
│   └─ CadQuery Python (tagged features, named parts)        │
├─────────────────────────────────────────────────────────────┤
│ Layer 4: Execution & Git State                             │
│   └─ Run Python → Generate Model → Commit Changes          │
├─────────────────────────────────────────────────────────────┤
│ Layer 5: 3D Viewer & Feedback                              │
│   └─ Pick events → notifyCallback → selection context      │
└─────────────────────────────────────────────────────────────┘
```

### Key Components

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Chat Interface** | Copilot Chat | Natural language commands |
| **Planner Agent** | System Prompting | Decomposes complex tasks |
| **Selection Context** | three-cad-viewer pick | "User is looking at X" |
| **Git Manager** | simple-git / CLI | Checkpoints, diffs, restores |
| **Skills** | SKILL.md files | CAD-specific AI instructions |
| **3D Preview** | three-cad-viewer npm | Viewer with pick/measure/explode |
| **Code Editor** | VS Code native | CadQuery file editing |
| **Assembly Structure** | Nested folders | Infinitely deep hierarchies (no tree UI yet) |
| **Execution** | Python + CadQuery | Generate geometry |
| **Export** | CadQuery output | STEP, STL, GLTF |

### No Custom UI to Build

**We DON'T build:**
- ❌ Custom chat panel (use Copilot Chat)
- ❌ Parameter editor panel (edit code directly)
- ❌ Design history viewer (Git handles it)
- ❌ Assembly tree viewer (Phase 2+)
- ❌ Custom 3D viewer from scratch (use three-cad-viewer)

**We DO build:**
- ✅ Selection context provider (click → AI knows what's selected)
- ✅ Part-to-code mapper (part name → file path)
- ✅ Chat command handler (receives commands from Copilot)
- ✅ File I/O & Python executor
- ✅ 3D preview WebView + toolbar (inspection only: rotate camera, zoom, measure)
- ✅ Export pipeline
- ✅ Nested assembly project structure (self-contained assemblies, each with its own assembly.py)

### Supported Commands (Phase 1)

**Primitive Creation & Planning:**
- "Create a box 100x50x20mm"
- "Plan a mounting bracket for a NEMA17 motor" (uses Thinking Mode)

**Dimension Modification:**
- "Make it 150mm tall"
- "Change diameter to 60mm"

**Assembly Creation:**
- "/new-assembly arm_assembly" (creates self-contained sub-assembly)
- "/new-assembly arm_assembly/joint_servo" (creates nested sub-assembly)

**Git & Version Control (Developer Experience):**
- "Save this as 'initial prototype'" (Commit)
- "Undo the last change" (Revert)
- "What changed since yesterday?" (Diff)
- "Create a branch for 'threaded_holes'" (Branching)

**Appearance:**
- "Set color to red"
- "Make it blue"

**Export:**
- "Export as STEP"
- "Export as STL"

**Version Control:**
- "Save this version as base-design"
- "Show me the git history"

**General:**
- "Show me the code"
- "Reset design"
- "Help"

### Assembly Structure (Nested, Infinitely Deep)

**Key Features:**
- Each assembly is **self-contained** in its own folder
- Each assembly has its own `assembly.py` that builds and returns a complete assembly
- Assemblies can be nested to **any depth** (no limit)
- Parent assemblies **import and constrain** child assemblies (black-box approach)
- Viewer shows **currently open file** (MVP) - assembly tree viewer added in Phase 2

**Example - Drone Project:**
```
drone/                          (main assembly)
├── assembly.py               (imports and constrains sub-assemblies)
├── parts/
│   ├── motor_mount.py
│   └── landing_gear.py
├── assemblies/
│   ├── arm_assembly/
│   │   ├── assembly.py       (self-contained, imports its own parts)
│   │   ├── parts/
│   │   │   ├── segment_upper.py
│   │   │   └── segment_lower.py
│   │   └── servos/           (nested sub-assembly)
│   │       ├── assembly.py
│   │       └── servo_motor.py
│   └── battery_module/
│       ├── assembly.py
│       └── cell_holder.py
└── config.py
```

**How it works:**
```python
# arm_assembly/assembly.py - self-contained
def build():
    assy = cq.Assembly()
    upper = build_upper()   # Import own parts
    lower = build_lower()
    assy.add(upper, name="upper")
    assy.add(lower, name="lower")
    assy.constrain("upper?top", "lower?bottom", "Plane")
    return assy

# main drone/assembly.py - imports sub-assemblies
def build():
    assy = cq.Assembly()
    arm = arm_assembly.build()         # Import complete arm
    battery = battery_module.build()   # Import complete battery
    assy.add(arm, name="arm")
    assy.add(battery, name="battery")
    assy.constrain("arm?mount", "battery?attach", "Plane")
    return assy
```

### File Structure (MVP)

```
my-3d-project/
├── .github/
│   └── skills/                    # Agent Skills (Copilot auto-loads)
│       ├── cad-code-generation/   # Main CAD generation skill
│       │   └── SKILL.md
│       ├── cadquery-export/       # Export skill
│       │   └── SKILL.md
│       └── design-versioning/     # Git integration skill
│           └── SKILL.md
├── assembly.py                    # Main assembly file
├── parts/                         # Individual part files
│   ├── __init__.py
│   └── <partname>.py
├── config.py                      # Shared parameters
├── .git/                          # Git repository
├── .gitignore                     # Ignore exports, temp files
├── exports/                       # Generated 3D files
│   ├── assembly.step
│   ├── assembly.stl
│   └── assembly.gltf
└── README.md                      # Project documentation
```

### Success Criteria

- ✅ User runs "Create new 3D project" → proper structure initialized
- ✅ Chat: "Add a cylinder" → code generated + preview shows 3D model
- ✅ Chat: "Make it taller" → code updated + preview regenerates
- ✅ 3D preview: rotate, zoom, measure work smoothly
- ✅ Chat: "Export as STEP" → file created, ready to use
- ✅ Git integration: design changes tracked, committable
- ✅ Performance: code generation <3 seconds, preview renders in <2 seconds
- ✅ Copilot prompt success rate ≥ 90% on a benchmark suite of sample prompts
- ✅ One-click environment setup script for Python/CadQuery (setup script provided)
- ✅ Preview render time < 2s for models < 50k triangles

---

## Phase 2: Image Intelligence & Bidirectional Editing (2-3 weeks)

**Add Features:**
- ✅ **Assembly Tree Viewer** - Interactive tree panel to navigate and view nested assemblies
- ✅ **Transform Gizmo** - Direct 3D manipulation (rotate, scale, move objects)
- ✅ **Prompt-Driven Sync** - GUI changes → natural language → code updates
- ✅ Prototype Prompt-Driven Sync as an opt-in feature and measure average latency (target <3s per cycle)
- ✅ Image upload (sketch/technical drawing)
- ✅ Copilot Vision → geometry extraction
- ✅ Parameter refinement UI with confidence scores
- ✅ Auto-extract dimensions from technical drawings

---

## Phase 3: Advanced Automation & Assemblies (2-3 weeks)

**Add Features:**
- ✅ Assembly constraints UI and visualization
- ✅ Automated testing for designs (CI/CD for CAD)
- ✅ Custom user-defined component libraries (reuse bolts, gears)
- ✅ DXF/PDF export (2D drawings)

**Reusable Components (simple model):**
- Components saved as Python modules in `components/` (each exposes `build(...)`)
- Chat commands: “Save as component `<name>`” and “Insert component `<name>` at x/y/z (optional rotate)”

---

## Phase 4: Future / Ongoing

**Future Features:**
- ✅ FreeCAD integration for simulation
- ✅ Collaboration features (Live Share for CAD)
- ✅ Cloud rendering offload
- ✅ **Web/Mobile Version** - Browser-based CAD tool with touch-optimized 3D editing (3-6 months post-MVP, separate product)
- ✅ Perform AI-cost modeling and mobile UX prototype before full port

---

## Implementation Timeline

| Week | Tasks |
|------|-------|
| **Week 1** | Set up extension project, create Agent Skills (SKILL.md files), basic CadQuery execution, validate Copilot prompt templates with 10 representative prompts (measure success rate) |
| **Week 2** | Build WebView 3D viewer, Three.js setup, toolbar & controls |
| **Week 3** | Implement export pipeline (STEP/STL/GLTF), testing, polish |
| **Week 4** | Bug fixes, optimization, marketplace submission prep |

---

## Dependencies

### MVP (Phase 1) Requirements

- **Node.js 18+** - For VS Code extension
- **Python 3.10+** - For CadQuery runtime
- **VS Code 1.90+** - Minimum API version
- **GitHub Copilot subscription** - For chat integration and code generation (any supported model)
- **Git** - For design versioning

**Note:** All LLM costs are managed through GitHub Copilot subscription. No separate API keys needed.

---

## Deliverables

1. **VS Code Extension (.vsix file)** ready for marketplace
2. **Documentation** (README, setup guide, usage tutorial)
3. **Example projects** (sample 3D designs)
4. **Test suite** (unit tests for key components)
