# Phase 3 Plan - Assemblies & Direct Manipulation

## Overview

**Phase 3 (2-3 weeks after Phase 2)** completes the bi-directional vision with **multi-part assemblies**, **constraint editing**, and **direct manipulation** (drag parts → code updates).

---

## 🎯 The Ultimate Goal: Direct Manipulation

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│   User drags part in viewer                                 │
│              │                                              │
│              ▼                                              │
│   System detects: "Motor moved 15mm on X axis"              │
│              │                                              │
│              ▼                                              │
│   AI updates code:                                          │
│     loc=cq.Location((0, 0, 0))  →  loc=cq.Location((15, 0, 0))
│              │                                              │
│              ▼                                              │
│   Or suggests constraint: "Add PointOnPlane to lock this?"  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**This is CAD that feels like Figma** - drag, drop, and code syncs automatically.

---

## 🏗️ Core Architecture: Modular Assembly System

### Design Philosophy

```
📦 Assembly Project (Default)
├── assembly.py           (main assembly)
├── parts/                (individual components)
│   ├── __init__.py
│   └── <partname>.py
├── <sub_assembly>/       (sub-assembly folders)
│   ├── __init__.py
│   └── assembly.py
├── config.py             (shared parameters)
└── exports/              (generated output)
```

**Note:** All code generation defaults to assembly structure. Single-file `design.py` is no longer created.

**Key Principles:**
- Each `.py` file is **standalone executable** (has `result = build()`)
- Parts export a `build()` function for parametric instantiation
- Assemblies import parts and define **constraints** between them
- **Click any part → opens its source file**
- **Drag part → AI suggests code change or constraint**

---

## 📁 Project Structure

### Full Assembly Project Layout

```
robot-arm/
├── .github/
│   └── skills/                    # Agent Skills (Copilot auto-loads)
│       ├── cad-code-generation/
│       │   └── SKILL.md
│       ├── cadquery-export/
│       │   └── SKILL.md
│       ├── design-versioning/
│       │   └── SKILL.md
│       └── assembly-constraints/   # NEW: Assembly skill
│           └── SKILL.md
│
├── parts/                          # Individual components
│   ├── __init__.py
│   ├── base_plate.py              # Each opens standalone
│   ├── servo_bracket.py
│   ├── link_arm.py
│   └── gripper_finger.py
│
├── assemblies/                     # Sub-assemblies
│   ├── __init__.py
│   ├── arm_section.py             # Uses servo_bracket + link_arm
│   └── gripper_assembly.py        # Uses gripper_finger × 2
│
├── vendor_parts/                   # External STEP files
│   ├── motor_nema17.step
│   └── bearing_608.step
│
├── main.py                         # Top-level assembly
├── config.py                       # Shared parameters
├── .gitignore
├── exports/
│   ├── assembly.step
│   └── assembly.gltf
└── README.md
```

---

## 🔧 Part File Pattern

Every part follows this structure:

```python
# parts/servo_bracket.py
import cadquery as cq
from config import WALL_THICKNESS, COLORS

def build(width=42.3, height=50, thickness=None):
    """
    Servo mounting bracket for NEMA 17 stepper.
    
    Args:
        width: Face width (default: NEMA 17 size)
        height: Bracket height
        thickness: Wall thickness (default from config)
    """
    thickness = thickness or WALL_THICKNESS
    
    bracket = (
        cq.Workplane("XY")
        .box(width + 10, width + 10, thickness)
        .faces(">Z").workplane()
        .rect(31, 31, forConstruction=True)
        .vertices()
        .cboreHole(3.4, 6.5, 3)  # NEMA 17 pattern
        .faces(">Z").workplane()
        .hole(22)  # Center shaft hole
    )
    
    # Tag mate faces for assembly connections
    bracket.faces(">Z").tag("top")
    bracket.faces("<Z").tag("bottom")
    bracket.faces(">X").tag("side_right")
    bracket.faces("<X").tag("side_left")
    
    return bracket

# ─── Standalone Preview ───────────────────────────────────
result = build()
color = COLORS.get('structural', (0.7, 0.7, 0.7))
```

**Key Features:**
- `build()` function with default parameters
- Docstring for Copilot context
- **Tagged faces** for constraint references
- `result =` and `color =` for standalone preview

---

## 🧩 Assembly File Pattern

Assemblies import parts and define constraints:

```python
# assemblies/arm_section.py
import cadquery as cq
from parts.servo_bracket import build as make_bracket
from parts.link_arm import build as make_link
from config import COLORS

def build():
    """
    Arm section: servo bracket with attached link arm.
    """
    assy = cq.Assembly(name="arm_section")
    
    # Add parts with names and colors
    assy.add(make_bracket(), name="bracket", color=cq.Color(*COLORS['structural']))
    assy.add(make_link(length=80), name="link", color=cq.Color(*COLORS['moving']))
    
    # Constrain: link's bottom face mates to bracket's top face
    assy.constrain("bracket?top", "link?bottom", "Plane")
    
    # Constrain: axes align (shaft through hole)
    assy.constrain("bracket@faces@>Z", "link@faces@<Z", "Axis", param=0)
    
    # Solve constraints
    assy.solve()
    
    return assy

# ─── Standalone Preview ───────────────────────────────────
result = build()
```

---

## 🎯 Top-Level Assembly (main.py)

```python
# main.py
import cadquery as cq
from assemblies.arm_section import build as make_arm
from assemblies.gripper_assembly import build as make_gripper
from config import COLORS

# Create top-level assembly
assy = cq.Assembly(name="robot_arm")

# Add sub-assemblies
assy.add(make_arm(), name="arm1")
assy.add(make_arm(), name="arm2", loc=cq.Location((0, 0, 100)))
assy.add(make_gripper(), name="gripper", loc=cq.Location((0, 0, 200)))

# Connect sub-assemblies
assy.constrain("arm1/link?top", "arm2/bracket?bottom", "Plane")
assy.constrain("arm2/link?top", "gripper/base?bottom", "Plane")

# Solve and export
assy.solve()

# ─── Result ───────────────────────────────────────────────
result = assy
```

**Note:** Sub-assembly parts accessed via `subassy_name/part_name?tag`

---

## ⚙️ Constraint Types

| Constraint | Purpose | Syntax |
|------------|---------|--------|
| **Plane** | Faces touch and align | `assy.constrain("a?top", "b?bottom", "Plane")` |
| **Axis** | Centerlines align | `assy.constrain("a@faces@>Z", "b@faces@<Z", "Axis")` |
| **Point** | Centers coincide | `assy.constrain("a?center", "b?pivot", "Point")` |
| **PointInPlane** | Point slides on surface | `assy.constrain("a?pin", "b?slot", "PointInPlane")` |
| **Fixed** | Lock position/rotation | `assy.constrain("base", "Fixed")` |

**Face Selector Syntax:**
- `part?tag` - Tagged face (preferred)
- `part@faces@>Z` - Selector syntax (top face)
- `part@edges@|Z` - Vertical edges

---

## �️ Direct Manipulation (The Killer Feature)

### Concept: Drag in Viewer → Code Updates

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  1. User drags motor part +15mm on X axis                   │
│     ↓                                                       │
│  2. Extension captures: delta = (15, 0, 0)                  │
│     ↓                                                       │
│  3. AI prompt (auto-generated):                             │
│     "User moved 'motor' by (15, 0, 0). Current code:        │
│      loc=cq.Location((0, 0, 0))                             │
│      Should I update to loc=cq.Location((15, 0, 0))?"       │
│     ↓                                                       │
│  4. Options:                                                │
│     [Apply] → Code updates automatically                    │
│     [Add Constraint] → "Lock motor to base with offset"     │
│     [Cancel] → Reverts to original position                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Use Cases

| Action | AI Response |
|--------|-------------|
| Drag part | Update `loc=cq.Location(...)` |
| Rotate part | Update rotation quaternion |
| Drag to snap near face | "Add Plane constraint?" |
| Drag dimension handle | Update dimension parameter |
| Move past collision | "Warning: parts intersect" |

### Implementation

```typescript
// In viewer (three-cad-viewer)
viewer.onDragEnd((partName, newPosition, oldPosition) => {
  const delta = subtract(newPosition, oldPosition);
  
  // Find code location
  const codeLocation = mapPartToCode(partName);
  
  // Generate AI prompt
  vscode.postMessage({
    type: 'directManipulation',
    part: partName,
    delta: delta,
    codeFile: codeLocation.file,
    codeLine: codeLocation.line,
    currentCode: codeLocation.snippet
  });
});
```

### Stretch: Dimension Handles

```
    ┌─────────────────────────────────┐
    │                                 │
  ○─┤         [bracket]               ├─○  ← drag to change width
    │                                 │
    └─────────────────────────────────┘
                    │
                    ○  ← drag to change height
                    
User drags right handle +10mm
→ AI finds: .box(50, 30, 5)
→ AI updates: .box(60, 30, 5)
```

---

## �🖥️ Extension Features for Assemblies

### 1. Assembly Tree View (Sidebar)

```
📦 robot-arm
├── 🔧 parts/
│   ├── base_plate.py
│   ├── servo_bracket.py ← click to open
│   ├── link_arm.py
│   └── gripper_finger.py
├── 🧩 assemblies/
│   ├── arm_section.py
│   └── gripper_assembly.py
└── 🎯 main.py
```

**Implementation:** VS Code TreeDataProvider parsing folder structure

### 2. Click-to-Navigate (3D → Code)

```
User clicks part in 3D preview
  ↓
Three.js raycaster identifies mesh
  ↓
mesh.name = "arm1/bracket" (from GLTF)
  ↓
Extension maps to: parts/servo_bracket.py
  ↓
Opens file in editor
```

**Implementation:** 
- CadQuery Assembly preserves part names in GLTF export ✅
- Three.js `getObjectByName()` + raycaster ✅

### 3. Dependency Graph & Auto-Refresh

```
servo_bracket.py modified
  ↓
Extension parses imports in all files (Python AST)
  ↓
Finds: arm_section.py imports servo_bracket
  ↓
Finds: main.py imports arm_section
  ↓
Re-executes main.py → updates preview
```

**Implementation:** Python `ast` module parses all import forms ✅

### 4. Constraint Visualization

```
┌──────────────────────────────────┐
│          3D Preview              │
│                                  │
│    ┌─────┐                       │
│    │     │ ← bracket             │
│    │  ●──┼──● constraint icon    │
│    └──┬──┘   (green = solved)    │
│       │                          │
│    ┌──┴──┐                       │
│    │     │ ← link                │
│    └─────┘                       │
└──────────────────────────────────┘
```

**Implementation:**
- Parse `assy.constrain()` calls from code
- Draw Three.js LineSegments between face centers
- Sprite icons at constraint points
- Color: green = solved, red = failed

---

## 💬 Chat Commands for Assemblies

### Project Commands

| Command | Action |
|---------|--------|
| `/new-project assembly` | Create full assembly folder structure |
| `/new-part <name>` | Create `parts/<name>.py` with template |
| `/new-assembly <name>` | Create `assemblies/<name>.py` with template |
| `/upgrade-to-assembly` | Convert single `design.py` to modular structure |

### Assembly Commands

| Command | Action |
|---------|--------|
| "Add servo_bracket to arm_section" | Imports part, adds to assembly |
| "Connect bracket?top to link?bottom" | Generates constraint code |
| "Show me the assembly tree" | Opens tree view sidebar |
| "Preview just the gripper" | Opens gripper_assembly.py standalone |

### Constraint Commands

| Command | Action |
|---------|--------|
| "Mate these two faces" | Generates Plane constraint |
| "Align the axes" | Generates Axis constraint |
| "Fix the base in place" | Generates Fixed constraint |
| "Offset by 10mm" | Adds param to constraint |

---

## 📋 Implementation Phases

### Phase 3A: Core Assembly Support (Week 1) ✅ DONE

| Task | Status |
|------|--------|
| Folder structure templates | ✅ Complete |
| `/new-project assembly` command | ✅ Complete |
| `/new-part` and `/new-assembly` commands | ✅ Complete |
| Tree view sidebar (TreeDataProvider) | ✅ Complete |
| Assembly Agent Skill (SKILL.md) | ✅ Complete |

### Phase 3B: Click-to-Context (Week 2) — 90% Confidence

| Task | Time | Priority |
|------|------|----------|
| Integrate three-cad-viewer package | 4h | P0 |
| Hook notifyCallback for pick events | 2h | P0 |
| Part name → file path mapping | 3h | P0 |
| Selection context → Copilot | 2h | P0 |
| Highlight code on click | 2h | P1 |

**This is the key differentiator** — click gives AI context.

### Phase 3C: Code ↔ Model Sync (Week 2-3) — 80% Confidence

| Task | Time | Priority |
|------|------|----------|
| Python AST dimension extraction | 4h | P0 |
| File watcher → auto-rebuild | 2h | P0 |
| Dependency graph (import parsing) | 4h | P1 |
| <500ms rebuild time | 3h | P1 |

### Phase 3D: Direct Manipulation (Week 3-4) — 70% Confidence

| Task | Time | Priority |
|------|------|----------|
| TransformControls for selected part | 4h | P1 |
| Capture drag delta | 2h | P1 |
| AI prompt generation for move | 3h | P1 |
| Code update preview + confirm | 4h | P1 |
| Dimension handles (stretch) | 6h | P2 |

### Phase 3E: Constraint Visualization (Week 4) — 75% Confidence

| Task | Time | Priority |
|------|------|----------|
| Parse `assy.constrain()` calls | 3h | P2 |
| Draw connection lines (Three.js) | 3h | P2 |
| Constraint status icons | 2h | P2 |

---

## 📊 Research Findings (Verified)

| Question | Answer | Source |
|----------|--------|--------|
| CadQuery GLTF preserves part names? | ✅ YES | CadQuery source: `toCAF()` + `setName()` |
| Three.js can access named nodes? | ✅ YES | `scene.getObjectByName()` API |
| Raycaster identifies clicked part? | ✅ YES | `intersects[0].object.name` |
| Python AST handles all imports? | ✅ YES | Standard library, all forms |
| Constraint visualization pattern? | ✅ Icons + lines | FreeCAD Coin3D reference |

---

## Workflow: Multi-Part Assemblies

```
1. Chat: "/new-project assembly robot-arm"
   → Creates folder structure with templates
   
2. Chat: "/new-part servo_bracket"
   → Creates parts/servo_bracket.py
   
3. Edit servo_bracket.py, preview updates
   
4. Chat: "/new-assembly arm_section"
   → Creates assemblies/arm_section.py
   
5. Chat: "Add servo_bracket to arm_section"
   → Generates import + assy.add() code
   
6. Chat: "Connect bracket?top to link?bottom"
   → Generates assy.constrain() code
   
7. Chat: "Export assembly as STEP"
   → Generates multi-part STEP file
```

---

## 🤝 GitHub Integration & Collaboration

### GitHub Integration

**Design as code:**
```bash
$ git log --oneline
* 5f3d2a1 "Added 5mm fillet to edges"
* 3e2c1a0 "Increased base height to 30mm"
* 2b1a9f0 "Initial design"

$ git diff 3e2c1a0 HEAD
- .box(100, 50, 20)
+ .box(100, 50, 30)

$ git show 2b1a9f0:design.py
# Full design code from that version
```

**Pull requests for design reviews:**
```
Designer A: "Add improved cooling fins"
  → Creates feature/cooling-fins branch
  → Push to GitHub
  → Creates pull request

Designer B: Reviews design
  → Comments on code
  → Requests changes
  
Designer A: Updates design
  → Commits changes
  → CI/CD exports STL preview
  → Merge to main
```

### CI/CD for Designs (Optional)

**Auto-export on push:**
```yaml
# .github/workflows/export-design.yml
on: [push]
jobs:
  export:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup CadQuery
        run: |
          pip install cadquery-ocp
          pip install cadquery
      - name: Export STEP
        run: python main.py && python -c "result.save('exports/assembly.step')"
      - name: Upload artifact
        uses: actions/upload-artifact@v2
        with:
          name: assembly-exports
          path: exports/
```

---

## 📚 Reusable Component Library

### Organization-wide components:

```
~/.cadquery-components/          # User's local library
├── mechanical/
│   ├── base_plate.py
│   ├── mounting_bracket.py
│   └── fastener_library.py
├── electronics/
│   ├── pcb_mount.py
│   └── heat_sink.py
└── hardware/
    ├── nema17_mount.py
    └── bearing_mount.py
```

### Chat Commands for Components

| Command | Action |
|---------|--------|
| "Save as component `bracket`" | Copies to library |
| "Insert component `nema17_mount` at (0,0,50)" | Imports from library |
| "List my components" | Shows available library |
| "Share component `bracket` to team" | Publishes to org repo |

---

## 🔍 Version Comparison Visual

```
Design v1 vs v2

┌─────────────────────────┬─────────────────────────┐
│ Version 1 (Old)         │ Version 2 (New)         │
├─────────────────────────┼─────────────────────────┤
│ [3D Model v1]           │ [3D Model v2]           │
│                         │                         │
│ - Height: 50mm          │ + Height: 70mm          │
│ - Fillets: 2mm          │ + Fillets: 5mm          │
│                         │ + Color: Blue           │
├─────────────────────────┼─────────────────────────┤
│ Code diff:              │ Code diff:              │
│ - .box(100, 50, 20)     │ + .box(100, 50, 30)     │
│ - .fillet(2)            │ + .fillet(5)            │
└─────────────────────────┴─────────────────────────┘
```

---

## ✅ Success Criteria

### Phase 3A (Core Assembly)
- [ ] `/new-project assembly` creates correct folder structure
- [ ] `/new-part` and `/new-assembly` create valid templates
- [ ] Tree view shows assembly hierarchy correctly
- [ ] Any part/assembly file opens and previews standalone
- [ ] Assemblies with constraints render correctly

### Phase 3B (Navigation & Refresh)
- [ ] Click on part in 3D → opens correct source file
- [ ] Dependency graph correctly identifies imports
- [ ] Editing a part triggers re-render of parent assemblies
- [ ] Performance: <3s for dependency graph on 20-file project

### Phase 3C (Constraint Visualization)
- [ ] Constraint lines drawn between mated faces
- [ ] Green = solved, red = failed constraints
- [ ] Constraint icons visible at mate points
- [ ] Toggle constraint visibility on/off

### Phase 3D (Chat Integration)
- [ ] "Add X to Y" generates correct import + add code
- [ ] "Connect A?face to B?face" generates correct constraint
- [ ] Assembly skill provides accurate guidance
- [ ] Multi-part STEP export works correctly

---

## Agent Framework Options

### Option A: GitHub Copilot + Agent Skills (Recommended)

```
VS Code Extension (TypeScript)
  ↓
Copilot Chat (with Agent Skills)
  ├── Uses `.github/skills/*/SKILL.md` for guidance
  ├── Generates/modifies CadQuery code
  └── User/extension runs code to update preview
  ↓
User sees full transparency & control
```

**Advantages:**

- No custom server/protocol needed
- Skills are versioned in-repo
- Natural language refinement remains the core workflow

**Disadvantages:**
- Requires Copilot subscription
- External to extension UI

### Option B: Embedded Python Agent (Advanced)

```
VS Code Extension (TypeScript)
  ↓
Spawns Python Process
  ↓
Agent Framework (CrewAI/AutoGen)
  ├── Agent 1: Design Analyst (reads requirements)
  ├── Agent 2: Code Generator (writes CadQuery)
  ├── Agent 3: Reviewer (validates code)
  └── Multi-turn refinement loop
```

**Advantages:**
- Full autonomy, no Copilot dependency
- Complex multi-agent workflows
- Specialized reasoning per agent
- Built-in to extension

**Disadvantages:**
- More complex to implement
- Python dependency heavier
- More resource intensive

---

## MCP Server Tools (Option A Recommended)

### Tool 1: Generate CAD Code

**Input:**
```json
{
  "description": "Create a cylindrical container, 50mm diameter, 100mm height",
  "parameters": {
    "width": 50,
    "height": 100,
    "material": "plastic"
  }
}
```

**Output:**
```python
import cadquery as cq

result = (
    cq.Workplane("XY")
    .cylinder(height=100, radius=25, centered=True)
    .val()
)
```

### Tool 2: Modify Design

**Input:**
```json
{
  "action": "change_dimension",
  "parameter": "height",
  "new_value": 150
}
```

**Output:**
```python
# Updated CadQuery script with new height
```

### Tool 3: Render Model

**Input:**
```json
{
  "format": "GLTF",
  "quality": "high"
}
```

**Output:**
- Returns model path + preview image

### Tool 4: Get Design State

**Output:**
```json
{
  "current_parameters": {
    "height": 100,
    "diameter": 50,
    "color": "red"
  },
  "design_history": [
    "Initial cylinder created",
    "Height changed to 120mm",
    "Color set to red"
  ]
}
```

---

## Chat Interface (WebView)

### Chat Panel Layout

```
┌─────────────────────────────────────┐
│ 🔵 Chat                             │
├─────────────────────────────────────┤
│ Assistant: I can help you create    │
│ a 3D design. What would you like?   │
│                                     │
│ You: Add a cylinder                 │
│ Assistant: Created a cylinder,      │
│ 50mm diameter, 100mm height. Would  │
│ you like to adjust the dimensions?  │
│                                     │
│ You: Make it height 150mm           │
│ Assistant: Updated! Height is now   │
│ 150mm.                              │
├─────────────────────────────────────┤
│ [Message input field...]            │
│ [Send button]                       │
└─────────────────────────────────────┘
```

### Supported Commands

| Command | Example | Action |
|---------|---------|--------|
| Add primitive | "add a cylinder" | Create new part |
| Modify dimension | "make it 50mm tall" | Update parameter |
| Change property | "set color to red" | Modify appearance |
| Position | "move it right" | Apply transformation |
| Combine | "make it touching the box" | Align parts |
| Show | "show me dimensions" | Display parameters |
| Undo | "undo last change" | Revert design state |

---

## Design History & Versioning

### History Tracking

Each design iteration stores:
- Timestamp
- User command
- Generated CadQuery code
- Resulting 3D model (GLTF)
- Parameters snapshot

### UI for History

- Timeline view showing design evolution
- Click to jump to any previous state
- Diff view showing what changed between states

---

## Implementation Tasks

1. **Option A (MCP):**
   - Create MCP server interface
   - Define tools (generate, modify, render, get state)
   - Expose MCP server from extension
   - Test with Copilot agents
   - Add agent configuration guide

2. **Option B (Embedded Agents):**
   - Set up CrewAI/AutoGen in Python process
   - Define agent roles and tools
   - Build agent orchestration logic
   - Add communication layer (extension ↔ agents)
   - Implement design refinement loop

3. **Chat UI (Both Options):**
   - Build chat panel in WebView
   - Add message parsing/command extraction
   - Implement command handlers
   - Add design history visualization
   - Create undo/redo functionality

---

## Success Criteria

- User can have multi-turn conversation about design
- Agent correctly interprets natural language commands
- Design updates reflect user intentions >90% of the time
- Design history is complete and accurate
- Undo/Redo works without errors
- Performance: <1 second per command execution

---

## Known Limitations

| Limitation | Workaround |
|-----------|-----------|
| Ambiguous commands | Agent asks for clarification |
| Complex spatial instructions | Show current state + suggest alternatives |
| Conflicting parameters | Validate and warn user |
| Unsupported operations | Gracefully fail with explanation |
