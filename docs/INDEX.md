# VS Code CAD Extension - Documentation Index

Welcome to the **AI-Native CAD** project! This is a paradigm shift: **point at a face, say "fillet this 2mm", see it update live**. VS Code becomes a bi-directional AI CAD platform where prompts become code, clicks give context, and drags update code.

---

## 📋 Documentation Structure

### 🎯 **PLANNING** - Product Roadmap

| Document | Purpose |
|----------|---------|
| [ROADMAP.md](PLANNING/ROADMAP.md) | **START HERE** - Product vision, phases, what makes this unique |
| [MVP_PLAN.md](PLANNING/MVP_PLAN.md) | **Phase 1** - Core AI-CAD loop (Prompt → Code → Preview) |
| [PHASE2_PLAN.md](PLANNING/PHASE2_PLAN.md) | **Phase 2** - Smart selection (Click → AI Context) |
| [PHASE3_PLAN.md](PLANNING/PHASE3_PLAN.md) | **Phase 3** - Assemblies + Direct manipulation (Drag → Code) |
| [FEATURE_BACKLOG.md](PLANNING/FEATURE_BACKLOG.md) | **Phase 4+** - Advanced features & future ideas |

---

### 🏗️ **ARCHITECTURE** - Technical Design

| Document | Purpose |
|----------|---------|
| [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) | Technology choices, licensing, cost analysis |
| [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) | Complete data pipeline with Agent Skills |
| [AGENT_SKILLS.md](ARCHITECTURE/AGENT_SKILLS.md) | **Agent Skills implementation** (SKILL.md files) |
| [GIT_WORKFLOW.md](ARCHITECTURE/GIT_WORKFLOW.md) | Design versioning, collaboration, CI/CD for 3D |

---

### 📚 **REFERENCE** - Knowledge Base

| Document | Purpose |
|----------|---------|
| [CADQUERY_PATTERNS.md](CADQUERY_PATTERNS.md) | **CadQuery patterns** - Tested code snippets, gotchas, selectors |

---

### 🎨 **UI/UX** - User Interface Design

| Document | Purpose |
|----------|---------|
| [3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) | 3D viewport controls (rotate, zoom, measure) |
| [CHAT_INTERFACE.md](UI_UX/CHAT_INTERFACE.md) | Copilot Chat commands & natural language |
| [WEBVIEW_LAYOUT.md](UI_UX/WEBVIEW_LAYOUT.md) | 3D preview WebView layout & components (coming soon) |

---

## 🚀 Quick Start

### For Project Managers

1. Start with [MVP_PLAN.md](PLANNING/MVP_PLAN.md) to understand Phase 1 scope (2-4 weeks)
2. Review [FEATURE_BACKLOG.md](PLANNING/FEATURE_BACKLOG.md) for future features
3. Check [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) for cost analysis

### For Architects

1. Read [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) for technology decisions
2. Study [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) for system design
3. Review [GIT_WORKFLOW.md](ARCHITECTURE/GIT_WORKFLOW.md) for version control strategy
4. Check phase plans for timeline

### For Developers (Frontend - WebView)

1. [3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) - 3D viewer & controls
2. [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) - WebView communication
3. [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) - Tech choices

### For Developers (Backend - Extension)

1. [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) - Technology choices
2. [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) - System architecture & MCP
3. [MVP_PLAN.md](PLANNING/MVP_PLAN.md) - Phase 1 scope
4. [GIT_WORKFLOW.md](ARCHITECTURE/GIT_WORKFLOW.md) - Git integration

---

## 📊 Project Overview

### Vision

**VS Code as a 3D Development IDE**

```
Software Developer              3D Developer
─────────────────              ──────────────
Uses VS Code                   Uses VS Code
  → Code                         → Design (CadQuery)
  → Copilot Chat                 → Copilot Chat
  → Git versioning               → Git versioning
  → Share on GitHub              → Share on GitHub
```

### MVP (Phase 1) - 2-4 Weeks

**Goal:** Deliver a working 3D development environment in VS Code

**Core Features:**
- ✅ Copilot Chat integration (no custom chat UI)
- ✅ CadQuery code in editor (like Python files)
- ✅ Live 3D preview (Three.js WebView)
- ✅ 3D manipulation (rotate, zoom, measure)
- ✅ Export to STEP/STL/GLTF
- ✅ Git version control for designs

**Technology Stack:**
- **Frontend:** VS Code Extension (TypeScript) + Three.js WebView
- **MVP Backend:** Copilot Chat (MCP) + Python/CadQuery (100% free)
- **Storage:** Git (native design history)

### Full Roadmap

```
Phase 1 (MVP)              Phase 2                Phase 3               Phase 4+
└─ 2-4 weeks              └─ 2-3 weeks           └─ 2-3 weeks          └─ Ongoing
  • Copilot Chat          • Image intelligence   • Multi-part          • Advanced
  • CadQuery editor       • Code templates       • Collaboration         features
  • 3D preview            • Code editing         • GitHub workflow     • CI/CD
  • 3D tools              • Multi-image support  • Design comparison   • Marketplace
  • Export STEP/STL       • Sketch intelligence  • Team workspace      • Templates
  • Git tracking
```

---

## 🔑 Key Design Decisions

### 1. Use Copilot Chat, Not Custom Chat Panel

**Why:** Leverage existing VS Code infrastructure

**Benefits:**
- ✅ Proven chat interface
- ✅ No custom UI to build
- ✅ Developers already use Copilot
- ✅ Can extend with MCP (Model Context Protocol)

---

### 2. Code-First Design (CadQuery in Editor)

**Why:** Treat design like software

**Benefits:**
- ✅ Designers edit like developers
- ✅ Code is version-controllable
- ✅ Easy to understand what changed (diffs)
- ✅ Familiar workflow for technical users

---

### 3. Git for Version Control

**Why:** Eliminate proprietary history systems

**Benefits:**
- ✅ Full design history
- ✅ Branching & pull requests
- ✅ Team collaboration
- ✅ Easy to share (GitHub)

---

### 4. Three.js WebView for Preview

**Why:** Lightweight, browser-based, integrated

**Benefits:**
- ✅ No external viewer needed
- ✅ Interactive manipulation
- ✅ Performance good for <1M polygons
- ✅ Future: FreeCAD export for complex models

---

## 📈 Success Metrics

### Phase 1 (MVP)

- ✅ User opens VS Code → Creates new 3D project in <30 seconds
- ✅ Chat: "Add a cylinder" → 3D model appears in preview
- ✅ Edit code → Preview updates in real-time
- ✅ Export to STEP/STL works without errors
- ✅ Git commit saves design version
- ✅ Performance: generation <3 seconds, preview renders <2 seconds

### Phase 2

- ✅ Upload sketch → CadQuery code generated in <5 seconds
- ✅ Code templates accessible from chat
- ✅ Direct code editing smooth and responsive

### Phase 3

- ✅ Multi-part assemblies export correctly
- ✅ Team collaboration via Git/GitHub works smoothly
- ✅ Design CI/CD auto-exports on push

---

## 💰 Cost Analysis

### MVP (Phase 1) - ZERO API COSTS

| Item | Cost |
|------|------|
| GitHub Copilot subscription | Existing (users already have) |
| VS Code | Free |
| Infrastructure | Free |
| **Total** | **FREE** |

### Phase 2+ (Image Intelligence)

Copilot Vision (optional, not required for MVP):
- Included as part of the GitHub Copilot subscription (no separate API keys)

**Key decision:** MVP requires zero new spending.

---

## 🔗 External Resources

### Official Documentation

- [VS Code Extension API](https://code.visualstudio.com/api)
- [GitHub Copilot](https://docs.github.com/copilot)
- [CadQuery Documentation](https://cadquery.readthedocs.io/)
- [Three.js Documentation](https://threejs.org/docs/)

### Open-Source Tools

- **CadQuery** - Parametric CAD library (Python)
- **OpenSCAD** - Functional CAD language
- **FreeCAD** - Full CAD suite (export target)
- **Three.js** - 3D web visualization

---

## 📞 Questions?

- **"Why Copilot Chat?"** → See TECH_STACK.md
- **"How does Git work?"** → See GIT_WORKFLOW.md
- **"What's the data flow?"** → See DATA_FLOW.md
- **"How do I design?"** → See MVP_PLAN.md
- **"What commands work?"** → See CHAT_INTERFACE.md + 3D_MANIPULATION.md

---

**Last Updated:** January 12, 2026  
**Project Status:** Planning Phase Complete - Ready for Implementation  
**Next Step:** Initialize VS Code extension project & begin Phase 1 development


---

## 📋 Documentation Structure

### 🎯 **PLANNING** - Project Phases & Roadmap

| Document | Purpose |
|----------|---------|
| [MVP_PLAN.md](PLANNING/MVP_PLAN.md) | **Phase 1 (2-4 weeks)** - Core MVP with text-to-3D workflow |
| [PHASE2_PLAN.md](PLANNING/PHASE2_PLAN.md) | **Phase 2 (2-3 weeks)** - Image-to-3D intelligence |
| [PHASE3_PLAN.md](PLANNING/PHASE3_PLAN.md) | **Phase 3 (2-3 weeks)** - AI agent integration & chat |
| [FEATURE_BACKLOG.md](PLANNING/FEATURE_BACKLOG.md) | **Phase 4+** - Advanced features & future roadmap |

---

### 🏗️ **ARCHITECTURE** - Technical Design

| Document | Purpose |
|----------|---------|
| [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) | Technology choices & licensing (TypeScript, Three.js, CadQuery, Claude) |
| [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) | Complete data pipeline & component interactions |
| [CLAUDE_INTEGRATION.md](ARCHITECTURE/CLAUDE_INTEGRATION.md) | Claude API usage patterns & cost analysis (coming soon) |
| [AGENT_FRAMEWORK.md](ARCHITECTURE/AGENT_FRAMEWORK.md) | MCP vs embedded agents decision framework (coming soon) |

---

### 🎨 **UI/UX** - User Interface Design

| Document | Purpose |
|----------|---------|
| [3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) | 3D viewport controls (rotate, zoom, measure) |
| [CHAT_INTERFACE.md](UI_UX/CHAT_INTERFACE.md) | Natural language chat for design editing |
| [WEBVIEW_LAYOUT.md](UI_UX/WEBVIEW_LAYOUT.md) | Complete WebView layout & component organization (coming soon) |

---

## 🚀 Quick Start

### For Project Managers

1. Start with [MVP_PLAN.md](PLANNING/MVP_PLAN.md) to understand Phase 1 scope (2-4 weeks)
2. Review [FEATURE_BACKLOG.md](PLANNING/FEATURE_BACKLOG.md) for future features
3. Check [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) for cost analysis

### For Architects

1. Read [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) for technology decisions
2. Study [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) for system design
3. Review phase plans for timeline

### For Developers (Frontend)

1. [3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) - 3D viewer & controls
2. [CHAT_INTERFACE.md](UI_UX/CHAT_INTERFACE.md) - Chat panel & commands
3. [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) - Message flows

### For Developers (Backend)

1. [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) - Technology choices
2. [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) - System architecture
3. [MVP_PLAN.md](PLANNING/MVP_PLAN.md) - Phase 1 scope

---

## 📊 Project Overview

### MVP (Phase 1) - 2-4 Weeks

**Goal:** Deliver a working prototype for text-to-3D CAD design

**Core Features:**
- ✅ Text description → CadQuery code generation (Claude API)
- ✅ Interactive 3D preview (Three.js WebView)
- ✅ Rotation, zoom, measure tools
- ✅ Export to STEP/STL
- ✅ Basic parameter editor

**Technology Stack:**
- **Frontend:** VS Code Extension (TypeScript) + Three.js WebView
- **Backend:** Claude API (text generation) + Python/CadQuery (execution)
- **Export:** STEP, STL, GLTF formats

---

### Full Roadmap

```
Phase 1 (MVP)              Phase 2                Phase 3               Phase 4+
└─ 2-4 weeks              └─ 2-3 weeks           └─ 2-3 weeks          └─ Ongoing
  • Text→3D               • Image→3D             • Chat interface      • Assemblies
  • 3D preview            • Confidence scores    • AI agents            • FEA integration
  • Basic editing         • Parameter refine     • Design history       • Marketplace
  • Export STEP/STL       • Multi-image support  • Undo/Redo            • Templates
  • Measure tool          • Sketch intelligence  • Multi-turn chat      • Collaboration
```

---

## 🔑 Key Design Decisions

### 1. Technology: Claude API for Code Generation

**Why:** Claude excels at generating clean parametric Python code

**Trade-offs:**
- ✅ Best-in-class for structured code generation
- ❌ Requires API subscription (~$20-50/month dev cost)
- ✅ Image-to-3D via Claude Vision (Phase 2)

---

### 2. Architecture: VS Code Native (No SolidWorks Clone)

**Why:** Avoid full CAD feature parity; focus on AI-accelerated design

**Approach:**
- Users describe designs → AI generates code → Visualize
- Fast iteration cycles
- Developer-friendly (integrates with VS Code)

**Trade-offs:**
- ✅ Lightweight, easy to maintain
- ❌ Not a full CAD replacement
- ✅ Unique value proposition

---

### 3. Visualization: Three.js in WebView

**Why:** Lightweight, browser-based, integrates with VS Code

**Features:**
- Interactive rotation, zoom, pan
- Measurement tool
- Support for STL, GLTF, 3D preview

**Trade-offs:**
- ✅ No external dependencies
- ❌ Limited to <1M polygons for smooth performance
- ✅ Future: FreeCAD export for complex simulation

---

### 4. Agent Framework: MCP + GitHub Copilot (Phase 3)

**Why:** Standard protocol, transparent, no lock-in

**Alternative:** Embedded Python agents (more complex, more autonomous)

**Trade-offs:**
- ✅ Uses existing GitHub Copilot infrastructure
- ❌ Requires Copilot subscription
- ✅ Standard open protocol (Linux Foundation)

---

## 📈 Success Metrics

### Phase 1 (MVP)

- ✅ User can generate simple 3D part in <1 minute
- ✅ Model renders in <2 seconds
- ✅ Export to STEP/STL works without errors
- ✅ Measurement tool accurate to ±0.1mm

### Phase 2

- ✅ Technical drawing → 3D model with 70-80% accuracy
- ✅ Parameter refinement UI reduces manual editing by 50%

### Phase 3

- ✅ Multi-turn chat conversation feels natural
- ✅ Agent correctly interprets 90% of commands
- ✅ Design history/undo works reliably

---

## 💰 Cost Analysis

### Development (Monthly)

| Item | Cost |
|------|------|
| Claude API usage | $20-50 |
| VS Code subscription | Free |
| Infrastructure | Free |
| **Total** | **~$30/month** |

### Per-User (Monthly, After Launch)

| Scenario | Usage | Cost |
|----------|-------|------|
| Light user | 10 designs | $0.04 |
| Active user | 100 designs | $0.40 |
| Power user | 1000 designs | $4.00 |

**Pricing:** Claude API ~$3 per 1M input tokens

---

## 🔗 External Resources

### Official Documentation

- [VS Code Extension API](https://code.visualstudio.com/api)
- [Claude API Documentation](https://docs.anthropic.com/)
- [CadQuery Docs](https://cadquery.readthedocs.io/)
- [Three.js Documentation](https://threejs.org/docs/)
- [Model Context Protocol](https://modelcontextprotocol.io/)

### Open-Source Tools

- **CadQuery** - Parametric CAD library (Python)
- **OpenSCAD** - Functional CAD language
- **FreeCAD** - Full CAD suite with Python API
- **CrewAI** - Multi-agent orchestration (Python)
- **AutoGen** - Collaborative agents (Python)

---

## 📝 Contributing

When adding new documentation:

1. Follow this folder structure
2. Use Markdown formatting
3. Include code examples where applicable
4. Link to related documents
5. Update this index

---

## 📞 Questions?

- **Architecture questions?** → See [ARCHITECTURE/](ARCHITECTURE/)
- **Planning questions?** → See [PLANNING/](PLANNING/)
- **UI/UX questions?** → See [UI_UX/](UI_UX/)
- **Feature requests?** → Add to [FEATURE_BACKLOG.md](PLANNING/FEATURE_BACKLOG.md)

---

**Last Updated:** January 12, 2026  
**Project Status:** Planning Phase - Ready for Implementation
