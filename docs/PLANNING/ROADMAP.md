# Product Roadmap: AI-Native CAD

## 🎯 Vision

> **Point at a face, say "fillet this 2mm", see it update live.**

The first truly bi-directional AI CAD system where:
- **Prompts → Code → Model** (natural language creates geometry)
- **Clicks → Context → Smarter AI** (selection informs AI edits)
- **Drags → AI → Code Updates** (direct manipulation syncs to code)

---

## 🏆 Competitive Advantage

| Tool | What It Has | What It's Missing |
|------|-------------|-------------------|
| Fusion 360 | AI features | No code, no version control |
| OpenSCAD | Code-based CAD | No AI, no direct manipulation |
| OCP CAD Viewer | Great 3D viewer | No AI integration |
| GitHub Copilot | AI code generation | No CAD context |
| **Our Product** | **All of the above, integrated** | — |

---

## 📅 Phases

### Phase 1: MVP (90% Complete) ✅
**Goal:** Prompt → Code → Preview loop works

| Feature | Status |
|---------|--------|
| Copilot Chat commands | ✅ Done |
| CadQuery code generation | ✅ Done |
| Live 3D preview (WebView) | ✅ Done |
| STEP/STL/GLTF export | ✅ Done |
| Git integration | ✅ Done |
| Project initialization | ✅ Done |
| Agent Skills (SKILL.md) | ✅ Done |
| Assembly-first code generation | ✅ Done |
| Confidence system (action-oriented) | ✅ Done |
| Toggle selection in 3D viewer | ✅ Done |
| Enhanced error messages | ✅ Done |

**Remaining:** Git auto-commit, multi-selection, CQ-editor integration.

---

### Phase 2: Smart Selection (Next) 🎯
**Goal:** Click gives AI context

```
User clicks hole in viewer
→ "Selected: hole_1 on bracket (∅5mm, line 15)"
→ User: "make this 8mm"
→ AI modifies exactly that hole
```

| Feature | Priority | Effort |
|---------|----------|--------|
| three-cad-viewer integration | P0 | 1 week |
| Part selection → AI context | P0 | 3 days |
| Face/edge selection | P1 | 1 week |
| Dimension extraction from code | P1 | 3 days |
| Code highlighting on click | P1 | 2 days |

**Success Metric:** User can click a part, prompt about it, and AI modifies the correct code.

---

### Phase 3: Assemblies
**Goal:** Multi-part designs with constraints

| Feature | Priority | Effort |
|---------|----------|--------|
| Assembly tree view | ✅ Done | — |
| Project templates (parts/, assemblies/) | ✅ Done | — |
| Assembly-first code generation | ✅ Done | — |
| /scaffold command (multi-assembly) | ✅ Done | — |
| Sub-assembly folder creation | ✅ Done | — |
| Scaffold proposal via AI (<scaffold> tag) | ✅ Done | — |
| Click part → open file | P0 | 3 days |
| Dependency graph (import parsing) | P1 | 3 days |
| Constraint visualization | P2 | 1 week |

**Success Metric:** User can build a 5-part assembly with proper constraints.

---

### Phase 4: Direct Manipulation
**Goal:** Drag in viewer → code updates

```
User drags motor +15mm
→ AI: "Update loc=cq.Location((15, 0, 0))?"
→ [Apply] → Code changes, model re-renders
```

| Feature | Priority | Effort |
|---------|----------|--------|
| TransformControls on selection | P1 | 3 days |
| Capture drag delta | P1 | 2 days |
| AI code update suggestions | P1 | 3 days |
| Dimension handles (stretch) | P2 | 1 week |

**Success Metric:** User can drag a part and code updates automatically.

---

### Phase 5: Polish & Launch
**Goal:** Production-ready experience

| Feature | Priority |
|---------|----------|
| Error handling & recovery | P0 |
| Performance (<500ms rebuild) | P0 |
| Documentation & tutorials | P0 |
| Marketplace listing | P0 |
| Template library (gears, brackets, etc.) | P1 |
| Image-to-3D (Copilot Vision) | P2 |

---

## 🔧 Technical Stack

| Layer | Technology |
|-------|------------|
| **Chat Interface** | VS Code Copilot Chat API |
| **AI Context** | Agent Skills (SKILL.md) + Selection Context |
| **3D Viewer** | three-cad-viewer npm package |
| **CAD Engine** | CadQuery (Python) |
| **Code Parsing** | Python AST |
| **Version Control** | Git (native) |

---

## 📊 Key Metrics

| Metric | Target | Current |
|--------|--------|---------|
| Prompt → Preview | <2s | ~3s |
| Code change → Rebuild | <500ms | Not measured |
| Click → Context | <200ms | Not implemented |
| Click → File open | <100ms | Not implemented |

---

## 🚀 Next Actions

1. **Integrate three-cad-viewer** — Replace basic WebView HTML
2. **Hook pick events** — Get part selection working
3. **Pass context to Copilot** — "User selected: X"
4. **Demo the loop** — Click → Prompt → Code → Update

This is the core product loop. Everything else is polish.
