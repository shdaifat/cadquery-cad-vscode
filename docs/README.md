# Documentation

Complete planning and architecture documentation for the VS Code CAD Extension project.

## 📁 Folder Structure

```
docs/
├── INDEX.md                           # 👈 START HERE - Documentation index & navigation
├── PLANNING/                          # Project phases & roadmap
│   ├── MVP_PLAN.md                   # Phase 1 (2-4 weeks): Core MVP
│   ├── PHASE2_PLAN.md                # Phase 2 (2-3 weeks): Image intelligence
│   ├── PHASE3_PLAN.md                # Phase 3 (2-3 weeks): Agent integration
│   └── FEATURE_BACKLOG.md            # Phase 4+: Advanced features
├── ARCHITECTURE/                      # Technical design
│   ├── TECH_STACK.md                 # Technology choices & licensing
│   ├── DATA_FLOW.md                  # System architecture & data pipeline
│   ├── AGENT_SKILLS.md               # Agent Skills design (SKILL.md structure)
│   └── GIT_WORKFLOW.md               # Design versioning & collaboration
└── UI_UX/                             # User interface design
    ├── 3D_MANIPULATION.md            # 3D viewer controls & toolbar
    ├── CHAT_INTERFACE.md             # Natural language chat interface
    └── WEBVIEW_LAYOUT.md             # Complete layout & components (coming soon)
```

---

## 🚀 Quick Navigation

### By Role

| Role | Start Here |
|------|-----------|
| **Project Manager** | [PLANNING/MVP_PLAN.md](PLANNING/MVP_PLAN.md) |
| **Architect** | [ARCHITECTURE/TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) |
| **Frontend Developer** | [UI_UX/3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) |
| **Backend Developer** | [ARCHITECTURE/DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) |
| **Everyone** | [INDEX.md](INDEX.md) |

---

### By Topic

| Topic | Document |
|-------|----------|
| **Project Phases** | [PLANNING/MVP_PLAN.md](PLANNING/MVP_PLAN.md) + others |
| **Technology Choices** | [ARCHITECTURE/TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) |
| **System Design** | [ARCHITECTURE/DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) |
| **3D Viewer** | [UI_UX/3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) |
| **Chat Feature** | [UI_UX/CHAT_INTERFACE.md](UI_UX/CHAT_INTERFACE.md) |
| **Future Features** | [PLANNING/FEATURE_BACKLOG.md](PLANNING/FEATURE_BACKLOG.md) |

---

## 📊 Project At A Glance

**Goal:** Create an AI-powered parametric CAD tool in VS Code

**MVP Timeline:** 2-4 weeks

**Tech Stack:**
- Frontend: TypeScript + Three.js WebView
- Backend: Copilot Chat (MCP) + Python/CadQuery
- Export: STEP, STL, GLTF

**Cost:** FREE (uses existing Copilot subscription)

---

## 📖 Reading Guide

### First Time?

1. Read [INDEX.md](INDEX.md) (5 min)
2. Read [MVP_PLAN.md](PLANNING/MVP_PLAN.md) (10 min)
3. Read [TECH_STACK.md](ARCHITECTURE/TECH_STACK.md) (10 min)

Then dive into your specific area:
- **Frontend?** → [3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) + [CHAT_INTERFACE.md](UI_UX/CHAT_INTERFACE.md)
- **Backend?** → [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md)
- **Management?** → [PLANNING/](PLANNING/) folder

### Reference Material

Use these as reference while coding:
- [DATA_FLOW.md](ARCHITECTURE/DATA_FLOW.md) - System architecture
- [3D_MANIPULATION.md](UI_UX/3D_MANIPULATION.md) - 3D viewport spec
- [CHAT_INTERFACE.md](UI_UX/CHAT_INTERFACE.md) - Chat commands

---

## 🔄 Document Status

| Document | Status | Notes |
|----------|--------|-------|
| MVP_PLAN.md | ✅ Complete | Ready for Phase 1 |
| PHASE2_PLAN.md | ✅ Complete | Phase 2 roadmap |
| PHASE3_PLAN.md | ✅ Complete | Agent integration |
| FEATURE_BACKLOG.md | ✅ Complete | Future features |
| TECH_STACK.md | ✅ Complete | All choices documented |
| DATA_FLOW.md | ✅ Complete | Full architecture |
| 3D_MANIPULATION.md | ✅ Complete | MVP spec |
| CHAT_INTERFACE.md | ✅ Complete | Full command set |
| CLAUDE_INTEGRATION.md | 🟡 Coming Soon | API patterns |
| AGENT_FRAMEWORK.md | 🟡 Coming Soon | Agent decisions |
| WEBVIEW_LAYOUT.md | 🟡 Coming Soon | Component org |

---

## 💡 Key Insights

### Technology Decisions

- **GitHub Copilot Chat** for code generation (free through subscription)
- **Three.js** for 3D visualization (lightweight, browser-based)
- **CadQuery** for parametric modeling (Python, clean API)
- **MCP + Copilot Agents** for multi-turn refinement (Phase 3)

### Architecture Philosophy

- **Focus on AI-accelerated parametric design**, not full CAD replacement
- **Lightweight and developer-friendly** (integrates with VS Code)
- **Layered approach** - MVP → Image → Agents → Advanced

### Cost Model

- Development: ~$30/month
- Per-user (production): $0.04-$4/month depending on usage

---

## 📞 Contributing

When adding documentation:

1. Place in appropriate folder (PLANNING, ARCHITECTURE, or UI_UX)
2. Use Markdown formatting
3. Include code examples and diagrams where helpful
4. Link to related documents
5. Update this README and INDEX.md

---

**Last Updated:** January 12, 2026  
**Project Status:** Planning Phase - Ready for Implementation  
**Next Step:** Initialize extension project structure and begin Phase 1 development
