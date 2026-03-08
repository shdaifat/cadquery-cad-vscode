# VS Code CAD Extension - Research & Planning Summary

## ⚠️ Note: Documentation Reorganized

This file contains research findings and overview. For detailed planning and implementation guidance, **see the [docs/](docs/) folder**:

- **Planning:** [docs/PLANNING/](docs/PLANNING/) - MVP, Phase 2, Phase 3, Backlog
- **Architecture:** [docs/ARCHITECTURE/](docs/ARCHITECTURE/) - Tech stack, data flow
- **UI/UX:** [docs/UI_UX/](docs/UI_UX/) - 3D manipulation, chat interface
- **Index:** [docs/INDEX.md](docs/INDEX.md) - Start here for navigation

---

## Executive Summary

Building a VS Code extension that replaces SolidWorks using AI agents **is feasible and practical**. The approach focuses on **parametric design generation** (code-driven) rather than full CAD feature parity. Users describe or sketch designs → AI generates parametric code → VS Code renders 3D models.

---

## 1. Core Feasibility Assessment

### ✅ What IS Possible (MVP-Ready)

1. **Parametric Design Generation**
   - User provides text description or sketch
   - AI agents generate CadQuery/OpenSCAD Python code
   - Export STEP (CAD-compatible) and STL (3D printing)

2. **Image-to-3D Workflow**
   - Upload technical drawing or sketch
   - Claude vision extracts geometry and dimensions
   - Generate parametric code automatically
   - User refines parameters interactively

3. **3D WebView Preview**
   - Embed Three.js or Babylon.js in VS Code WebView
   - Visualize exported models (STL/GLTF)
   - Interactive rotation, zoom, measurement
   - Real-time updates as parameters change

4. **AI Agent Integration**
   - Use official GitHub Copilot agents (built into VS Code 1.106+)
   - Or embed open-source agent frameworks (CrewAI, MetaGPT, AutoGen)
   - Expose custom tools via MCP (Model Context Protocol)

### ⚠️ Feasible with Caveats

- Real-time complex 3D visualization (works well for ≤1M polygons)
- Multi-part assemblies (can generate, but visualization harder)
- Design history/rollback (requires tracking script versions)

### ❌ Not Feasible in VS Code (Requires External Tools)

- Advanced clash detection and FEA (stress analysis)
- Full CAD modeling history (Fusion 360/SolidWorks feature)
- Detailed constraint solver
- Real-time collaborative editing

---

## 2. Technology Stack

### Backend (Extension)

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Extension Framework** | VS Code Extension API (TypeScript/Node.js) | Official, well-documented |
| **AI Integration** | Claude API (vision + text) or GitHub Copilot | Claude excels at code generation |
| **Runtime** | Python 3.10+ with CadQuery | Open-source, clean API |
| **CAD Generation** | CadQuery (parametric design library) | LLMs generate clean CadQuery code |
| **Export** | STEP/STL/GLTF | Industry-standard formats |

### Frontend (Visualization)

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **3D Viewer** | Three.js (in WebView) | Mature, excellent STL/GLTF support |
| **UI Framework** | React or Vue (optional, for complex UIs) | Standard VS Code WebView approach |
| **Interaction** | WebView ↔ Extension messaging API | Secure, standard communication |

### Agent Framework

| Option | Type | License | Best For |
|--------|------|---------|----------|
| **GitHub Copilot Agents** | Built-in, proprietary (free to extend) | Proprietary | Integrated multi-agent orchestration |
| **CrewAI** | Python framework | MIT | Multi-agent workflows, custom agent teams |
| **AutoGen** (Microsoft) | Python framework | MIT | Collaborative agents, flexible architecture |
| **MCP Servers** | Open standard | MIT (Linux Foundation) | Tool exposure, VS Code native integration |

---

## 3. AI Agent Architecture

### Option A: MCP Server Pattern (Recommended)

```
VS Code Extension
  ↓
Provides MCP Server
  ↓
GitHub Copilot Agents
  ├── Can call: "Generate CAD code"
  ├── Can call: "Analyze image"
  ├── Can call: "Render model"
  └── User sees full transparency & control
```

**Advantages:**
- Standard open protocol (MCP by Linux Foundation)
- No vendor lock-in
- Agents automatically available in Copilot chat
- User has explicit control over tool calls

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
- Specialized reasoning

---

## 4. Claude Vision API for Image-to-3D

### Capabilities

| Task | Accuracy | Notes |
|------|----------|-------|
| Clear technical drawings | 80-90% | With labeled dimensions |
| Isometric/orthographic sketches | 70-85% | Professional quality |
| Hand-drawn sketches | 60-75% | Depends on line clarity |
| Photos of objects | 40-60% | Limited spatial reasoning |

### API Specifications

- **Supported formats:** JPEG, PNG, GIF, WebP
- **Size limits:** Up to 8000×8000 px (recommend ≤1092×1092 for efficiency)
- **Cost:** ~$0.004 per 1000×1000 px image (using Claude Sonnet 4.5)
- **Request limits:** Up to 100 images per API request
- **Processing:** Returns structured JSON or code directly

### Recommended Workflow: Auto-Extract + Refinement

```
1. User uploads image/sketch
2. Claude analyzes → extracts JSON (dimensions, shapes, constraints)
3. System shows confidence scores for each parameter
4. User confirms or refines uncertain values in UI
5. Generate parametric CadQuery code
6. Render 3D preview
7. User can edit code directly if needed
```

**Why refinement loop?**
- Handles missing dimensions (user provides scale reference)
- Clarifies ambiguous geometry
- Manages user expectations (Claude is 70-80% accurate, not 100%)

---

## 5. Data Flow Diagram

### Sketch/Image → 3D Model Pipeline

```
┌─────────────────────────────────────────────────────────┐
│ User Input (Text Description, Sketch, Photo, File)      │
└────────────────┬────────────────────────────────────────┘
                 │
         ┌───────▼────────────┐
         │  Process Input     │
         ├────────────────────┤
         │ If image: Encode   │
         │ If text: Use as-is │
         └───────┬────────────┘
                 │
         ┌───────▼──────────────────────────────┐
         │  Claude API (Vision + Text)          │
         ├─────────────────────────────────────┤
         │ If image: Analyze, extract geometry │
         │ If text: Direct code generation     │
         │ Output: JSON params + CadQuery code │
         └───────┬──────────────────────────────┘
                 │
         ┌───────▼──────────────────────────┐
         │  Parameter Refinement UI         │
         ├──────────────────────────────────┤
         │ Show extracted values            │
         │ Highlight uncertain parameters  │
         │ Allow user edits                 │
         └───────┬──────────────────────────┘
                 │
         ┌───────▼──────────────────────┐
         │  Code Generation             │
         ├──────────────────────────────┤
         │ Generate parametric code     │
         │ (CadQuery/OpenSCAD)          │
         └───────┬──────────────────────┘
                 │
         ┌───────▼──────────────────────┐
         │  Python Runtime              │
         ├──────────────────────────────┤
         │ Execute CadQuery script      │
         │ Export STEP/STL/GLTF         │
         └───────┬──────────────────────┘
                 │
         ┌───────▼──────────────────────┐
         │  3D Visualization            │
         ├──────────────────────────────┤
         │ Three.js WebView in VS Code  │
         │ Interactive preview          │
         │ Export/Download options      │
         └──────────────────────────────┘
```

---

## 6. Project Scope & Implementation Phases

### Phase 1: MVP (2-4 weeks)

**Core Features:**
- ✅ Text description → CadQuery code (Claude API)
- ✅ Simple 3D preview (Three.js in WebView)
- ✅ Export STEP/STL
- ✅ Basic parameter editor

**Constraints:**
- Single-part designs only
- Simple geometric shapes (box, cylinder, etc.)
- Manual Python installation required

### Phase 2: Image Intelligence (2-3 weeks)

**Add Features:**
- ✅ Image upload (sketch/technical drawing)
- ✅ Claude vision → geometry extraction
- ✅ Parameter refinement UI
- ✅ Confidence scoring

### Phase 3: Agent Integration (2-3 weeks)

**Add Features:**
- ✅ GitHub Copilot agent integration
- ✅ MCP server for custom tools
- ✅ Multi-turn agent conversations
- ✅ Design history/versioning

### Phase 4: Advanced (Ongoing)

**Future Features:**
- ✅ Multi-part assemblies
- ✅ FreeCAD integration for simulation
- ✅ DXF/PDF export (2D drawings)
- ✅ Design templates and libraries
- ✅ Collaboration features

---

## 7. Installation & Deployment

### User Setup (One-Time)

```bash
# 1. Install Python (if not present)
# Download from python.org or use system package manager

# 2. Install CadQuery
pip install cadquery

# 3. Install VS Code extension
# Via VS Code Extensions Marketplace
```

**Alternative: Docker-Based Setup**
- Provide pre-built Docker image with Python + CadQuery
- Extension spawns Docker container for CAD operations
- Zero local installation friction

### Extension Distribution

- Publish to **VS Code Extensions Marketplace**
- Free, open-source (recommend MIT license)
- Auto-updates via VS Code

---

## 8. Open Source & Licensing

| Component | License | Notes |
|-----------|---------|-------|
| VS Code Extension | MIT (your choice) | Free to develop |
| CadQuery | Apache 2.0 | Open-source CAD library |
| Three.js | MIT | Free to use |
| Claude API | Proprietary | Anthropic subscription (pay-as-you-go) |
| GitHub Copilot | Proprietary | GitHub subscription required (or free tier) |
| MCP Standard | MIT | Linux Foundation open standard |
| CrewAI/AutoGen | MIT | Open-source agent frameworks |

**No licensing conflicts.** Your extension is fully free to develop and distribute.

---

## 9. Cost Analysis

### Development Costs

| Item | Cost | Notes |
|------|------|-------|
| Claude API (estimate) | $10-50/month | During development (~100 images/month) |
| VS Code/GitHub account | Free | Extension development |
| Infrastructure | Free | VS Code runs locally |
| **Total** | **~$20/month** | Very cheap for MVP |

### Production Costs (Per User, Monthly)

| Scenario | Cost |
|----------|------|
| Light user (10 images/month) | ~$0.04 |
| Active user (100 designs/month) | ~$0.40 |
| Power user (1000 designs/month) | ~$4.00 |

**Claude API pricing:** $3 per 1M input tokens (as of Jan 2026)

---

## 10. Market & Differentiation

### Market Gap

- ✅ **No existing VS Code CAD tool** combines AI + 3D modeling
- ✅ **Huge demand** from engineers, makers, CAD hobbyists
- ✅ **Growing AI-assisted design trend** (Fusion 360 adopting AI, Spline, etc.)

### Competitive Positioning

| Tool | Model | Cost | Strength | Weakness |
|------|-------|------|----------|----------|
| **SolidWorks** | Desktop CAD | $1000s/year | Full CAD suite | Expensive, steep learning curve |
| **Fusion 360** | Cloud CAD | $500/year | Industry standard, AI features | Proprietary, locked-in |
| **FreeCAD** | Open-source CAD | Free | Powerful, free | Complex UI, less polished |
| **Your Extension** | VS Code + AI | $20-50/year | Lightweight, developer-friendly, AI-native | Limited to parametric design |

### Positioning

**"AI-Assisted Parametric CAD for Engineers & Makers"**
- Target: Engineers who want fast prototyping via code
- Value: 5-10x faster initial design vs. manual CAD
- Ecosystem: Integrates with VS Code, GitHub Copilot, open-source tools

---

## 11. Known Limitations & Mitigations

| Limitation | Impact | Mitigation |
|-----------|--------|-----------|
| **Image accuracy** | 70-80% on average; misses fine details | Refinement loop + user confirmation |
| **Complex geometry** | LLMs struggle with intricate spatial reasoning | Start with simple parts; provide templates |
| **No simulation** | Can't do FEA, fluid dynamics, etc. | Export to FreeCAD/Fusion for validation |
| **Requires Python** | Installation barrier for non-developers | Provide Docker or bundled Python |
| **Model complexity** | WebView rendering slows with >1M polygons | Simplify models; offer external viewer |
| **Dimension inference** | Can't extract precise measurements from photos | Require scale reference or manual input |

---

## 11A. Minimal 3D Manipulation Features (Inspired by 3D Builder)

### Overview

Add lightweight interactive 3D editing capabilities to the WebView viewer, inspired by 3D Builder's UI patterns. These features enhance the visualization layer without adding complexity to the parametric code generation pipeline.

### Planned Features

#### 1. **Top Toolbar** (Main Actions)

| Button | Action | Icon | Shortcut |
|--------|--------|------|----------|
| **Rotate** | Toggle rotation mode (mouse drag to rotate) | ⟲ | R |
| **Reset View** | Reset camera to default isometric view | ⊙ | Home |
| **Fit All** | Auto-zoom to fit model in viewport | ⊡ | F |
| **Measure** | Activate measurement tool (click points to measure distance) | ⧱ | M |
| **Export** | Open export menu (STEP, STL, GLTF) | ↓ | E |
| **Settings** | Show/hide advanced options | ⚙ | S |

#### 2. **Right Sidebar** (Selection & Properties)

**Components:**
- **Selection Panel**
  - Shows selected parts/faces
  - Highlight/isolate selected geometry
  - List of parts in assembly (if multi-part)

- **Properties Panel**
  - Current dimensions (X, Y, Z)
  - Material/color settings
  - Show/hide individual components

- **Elements Library** (Optional for Phase 1)
  - Quick-insert primitive shapes (box, cylinder, sphere)
  - User-created component templates
  - Saved design snippets

#### 3. **Bottom Status Bar** (Coordinates & Measurements)

**Displays:**
- **Mouse Position:** Current 3D coordinates under cursor (e.g., "19.44, -44.71, 23.8")
- **Unit Display:** Model units (mm, cm, inches, etc.)
- **Selection Info:** "Face selected", "Edge length: 42.5mm"
- **Measurement Result:** "Distance: 127.4mm" (when measurement tool active)
- **Model Info:** Polygon count, file size, export format

#### 4. **Interactive 3D Viewport**

**Mouse/Keyboard Controls:**
- **Left-drag:** Rotate model (orbit around center)
- **Right-drag or Middle-drag:** Pan viewport
- **Scroll:** Zoom in/out
- **Double-click:** Focus on clicked element
- **Shift + Click:** Multi-select faces/edges
- **Delete key:** Remove selected element
- **Spacebar:** Toggle between rotation and measurement modes

**Visual Feedback:**
- Hovered geometry highlights in color
- Selected geometry shows bounding box
- Measurement points appear as spheres with connecting line
- Grid background for spatial reference
- Lighting adjustable (day/night mode)

#### 5. **Measurement Tool**

**Workflow:**
1. User clicks "Measure" button (or presses M)
2. Click first point on model → marker appears
3. Click second point → distance line drawn + dimension displayed
4. Dimension persists on screen until measure mode deactivated
5. Click "Clear" to remove all measurements

**Output:**
- Display distance with unit (mm, cm, etc.)
- Show measurement line in contrasting color
- Save measurement results to clipboard or file

---

### Implementation Details

#### Technology Stack

| Component | Technology | Notes |
|-----------|-----------|-------|
| **Camera Controls** | Three.js OrbitControls | Built-in, standard |
| **Raycasting** | Three.js Raycaster | For click detection on 3D objects |
| **UI Toolbar** | HTML/CSS + JavaScript | Simple, lightweight |
| **Sidebar** | React or vanilla JS | Dynamic property updates |
| **Communication** | Extension WebView messaging API | Extension ↔ WebView data sync |

#### File Structure (To Be Created)

```
src/webview/
├── viewer.html           # Main WebView UI
├── styles/
│   ├── toolbar.css       # Top toolbar styles
│   ├── sidebar.css       # Right sidebar styles
│   └── statusbar.css     # Bottom status bar styles
├── scripts/
│   ├── viewer.ts         # Three.js scene setup
│   ├── controls.ts       # Camera & interaction controls
│   ├── tools/
│   │   ├── rotate.ts     # Rotation tool
│   │   ├── measure.ts    # Measurement tool
│   │   └── select.ts     # Selection/highlight tool
│   ├── ui.ts             # Toolbar & sidebar event handlers
│   └── messaging.ts      # Extension ↔ WebView communication
└── components/
    ├── Toolbar.tsx       # Top toolbar component
    ├── Sidebar.tsx       # Right sidebar component
    └── StatusBar.tsx     # Bottom status bar component
```

#### Integration with Parametric Pipeline

**Data Flow:**
```
User Edits Parameters in VS Code
  ↓
Extension triggers CadQuery regeneration
  ↓
Exports new STEP/STL/GLTF
  ↓
Sends model to WebView via messaging
  ↓
WebView loads new geometry
  ↓
3D viewport updates with new model
  ↓ (User can then rotate, measure, etc.)
```

**Key Point:** Manipulation features (rotate, measure, scale) are **view-only** for MVP. The actual model geometry is regenerated via the parametric pipeline, not edited in-place.

#### Scaling Behavior

For MVP, implement scaling as **visual zoom only**:
- Scroll wheel or toolbar button to zoom camera
- Does NOT modify the parametric model (only viewport zoom)
- To scale the actual design, user edits parameters in the UI

**Future:** In Phase 2+, allow direct parameter editing via the sidebar properties panel.

---

### Phase 1 Scope (MVP)

**Minimal Features to Ship:**
- ✅ Rotation (OrbitControls with mouse drag)
- ✅ Zoom (scroll wheel)
- ✅ Reset view button
- ✅ Basic status bar (coordinates, polygon count)
- ✅ Measurement tool (click 2 points, show distance)
- ✅ Simple toolbar (5-6 buttons)

**Not in MVP:**
- ❌ Right sidebar with full property panel (Phase 2)
- ❌ Element library (Phase 2+)
- ❌ Touch gesture support (Phase 2+)
- ❌ Advanced selection/multi-select (Phase 2+)
- ❌ Persistent measurements on save (Phase 3+)

---

### UI Mockup (ASCII)

```
┌─────────────────────────────────────────────────────────────────┐
│ ⟲ ⊙ ⊡ ⧱ ↓ ⚙  │ TOOLBAR (Top)                                 │
├─────────────────────────────────────────────────────────────────┤
│                                    │ Selection Panel              │
│                                    │ ───────────────              │
│                                    │ □ Part 001                   │
│                                    │ □ Part 002                   │
│                                    │                              │
│         3D VIEWPORT                │ Properties                   │
│      (Three.js canvas)             │ ───────────                  │
│                                    │ X: 0.00 mm                  │
│     [3D MODEL IMAGE]               │ Y: 0.00 mm                  │
│                                    │ Z: 0.00 mm                  │
│                                    │                              │
│                                    │ Elements                     │
│                                    │ ────────                    │
│                                    │ [cube] [sphere] [cylinder]  │
│                                    │                              │
├─────────────────────────────────────────────────────────────────┤
│ ◎ 19.44, -44.71, 23.8 mm │ Polygons: 45,231 │ Size: 2.4MB     │
└─────────────────────────────────────────────────────────────────┘
```

---

### Benefits

1. **Familiar UI:** Users recognize patterns from 3D Builder
2. **Lightweight:** No heavy feature bloat, focused on core interactions
3. **Integrates seamlessly:** Works with existing parametric pipeline
4. **Extensible:** Easy to add more tools in future phases
5. **Low development overhead:** Minimal complexity for MVP

---

## 12. Next Steps

### Immediate (This Week)

1. **Define MVP scope:**
   - Which design patterns to support? (e.g., simple mechanical parts)
   - Which export formats? (STEP, STL, or both)
   - Image-to-3D in MVP or Phase 2?

2. **Architecture decision:**
   - GitHub Copilot agents + MCP? (recommended, simpler)
   - Or embedded Python agent framework? (more autonomous, more complex)

3. **Prototype setup:**
   - Initialize VS Code extension project
   - Create basic Python CadQuery skeleton
   - Test Claude API integration

### Week 2-3

- Build UI for text input & image upload
- Implement Claude API calls
- Create parameter refinement interface
- Set up Three.js WebView for visualization

### Week 4+

- Agent integration (Copilot or custom)
- Expand design templates
- Beta testing with engineers/makers
- Marketplace submission

---

## 13. Resources & References

### Official Documentation

- [VS Code Extension API](https://code.visualstudio.com/api)
- [Claude API Vision](https://docs.anthropic.com/vision)
- [GitHub Copilot Agent Framework](https://code.visualstudio.com/docs/copilot/customization/custom-agents)
- [Model Context Protocol (MCP)](https://modelcontextprotocol.io/)
- [CadQuery Documentation](https://cadquery.readthedocs.io/)
- [Three.js Documentation](https://threejs.org/docs/)

### Open-Source Tools

- **CadQuery:** Parametric CAD in Python
- **OpenSCAD:** Functional CAD language
- **FreeCAD:** Full CAD suite with Python API
- **Trimesh:** 3D mesh manipulation
- **CrewAI:** Multi-agent orchestration (Python)
- **AutoGen:** Collaborative agents (Python)

### Learning Resources

- VS Code Extension development: https://code.visualstudio.com/api/get-started/your-first-extension
- CadQuery tutorial: https://cadquery.readthedocs.io/
- Three.js fundamentals: https://threejsfundamentals.org/

---

## Conclusion

**Building an AI-powered parametric CAD tool in VS Code is feasible, cost-effective, and addresses a real market gap.** 

The MVP can be completed in 2-4 weeks using:
- Claude API for design generation from text/images
- CadQuery for parametric modeling
- Three.js for visualization
- GitHub Copilot agents for multi-turn refinement (optional)

The approach avoids the complexity of full CAD feature parity and instead positions the tool as an **AI-accelerated design sketcher** — perfect for rapid prototyping, parametric variations, and integration with traditional CAD software.

**Recommendation:** Start with Phase 1 MVP (text → code → 3D) + parameter editor, validate market demand with early users, then add image-to-3D and agent features based on feedback.
