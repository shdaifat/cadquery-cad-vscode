# Technology Stack

## Overview

This document outlines the technology choices and rationale for each component of the VS Code CAD Extension.

---

## Backend (Extension)

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Extension Framework** | VS Code Extension API (TypeScript/Node.js) | Official, well-documented, native to VS Code |
| **Language** | TypeScript | Type safety, VS Code ecosystem standard |
| **Runtime** | Node.js 18+ | Supports async/await, good library ecosystem |
| **LLM Integration** | GitHub Copilot (any supported model) | Free through existing subscription, no separate API costs |
| **CAD Runtime** | Python 3.10+ with CadQuery | Open-source, clean API, excellent for parametric design |
| **CAD Library** | CadQuery | Pythonic, integrates well with LLMs |
| **Export Engine** | CadQuery built-in + custom scripts | STEP, STL, GLTF formats |

---

## Cost Analysis

### GitHub Copilot (Selected Approach)
- **Monthly cost:** ~$20 (individual) or included in enterprise subscription
- **Per-request cost:** Covered by subscription
- **Total user cost:** FREE (already own subscription)
- **Multi-model support:** Claude 3.5 Sonnet, GPT-4, Gemini (varies by availability)
- **Bottom line:** 36x cheaper than Claude API alternative

### Claude API (Rejected Alternative)
- **Input pricing:** $3/1M tokens
- **Output pricing:** $15/1M tokens
- **Vision analysis:** ~$0.30 per image (sketches)
- **Estimated user cost:** $15-30/month per active developer
- **Why rejected:** Users already pay for Copilot; Claude API doubles the cost

### Decision: Copilot Subscription Only
Zero additional API costs. Users leverage existing subscriptions. Much better value proposition.

---

## Frontend (Visualization)

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **3D Viewer** | Three.js in WebView | Mature, excellent STL/GLTF support, no external deps |
| **Camera Controls** | Three.js OrbitControls | Built-in, standard, lightweight |
| **Raycasting** | Three.js Raycaster | For interactive selection and measurement |
| **UI Framework** | React or Vanilla JS | React for complex UIs; vanilla JS for minimal MVP |
| **Styling** | CSS/SCSS | Standard, integrates well with VS Code theming |
| **Communication** | WebView ↔ Extension messaging API | Secure, standard VS Code pattern |

---

## Agent Framework Options

### Option A: GitHub Copilot + Agent Skills (Recommended for MVP)

| Component | Technology | License | Use Case |
|-----------|-----------|---------|----------|
| **Prompt Standard** | Agent Skills (SKILL.md) | Open standard | Modular, reusable CAD instructions |
| **Agent Provider** | GitHub Copilot Chat | Proprietary | Natural language → code generation |
| **Deployment** | SKILL.md files in `.github/skills/` | N/A | Copilot auto-loads skills |

**Advantages:**
- No custom server/protocol needed
- Skills are versioned in-repo
- Works with the MVP workflow (Chat → code → preview)

---

### Option B: Embedded Python Agents (Future Option)

| Component | Technology | License | Use Case |
|-----------|-----------|---------|----------|
| **Framework** | CrewAI or AutoGen | MIT | Multi-agent workflows |
| **Language** | Python | N/A | Same as CadQuery runtime |
| **Communication** | Extension spawns Python process | N/A | Agent ↔ Extension via JSON |

**Advantages:**
- Full autonomy, no Copilot dependency
- Complex multi-agent workflows
- Specialized reasoning per agent

**Disadvantages:**
- More complex implementation
- Higher resource overhead

---

## Development & Build Tools

| Component | Tool | Purpose |
|-----------|------|---------|
| **Package Manager** | npm or yarn | Manage Node.js dependencies |
| **Build Tool** | esbuild or webpack | Bundle TypeScript into extension |
| **Testing** | Jest + Mocha | Unit tests, integration tests |
| **Linting** | ESLint | Code quality, consistency |
| **Formatting** | Prettier | Code style enforcement |
| **Version Control** | Git + GitHub | Source control, collaboration |

---

## Deployment & Distribution

| Component | Service | Purpose |
|-----------|---------|---------|
| **Distribution** | VS Code Extensions Marketplace | Official extension store |
| **Packaging** | .vsix (VS Code extension format) | Installable extension |
| **Hosting** | GitHub Releases (optional) | Alternative distribution |
| **Updates** | VS Code auto-update | Seamless version management |

---

## Optional: Docker Setup

| Component | Use Case |
|-----------|----------|
| **Python Runtime Image** | Bundle Python + CadQuery to avoid user installation |
| **Containerization** | Users without Python can still use extension |
| **Trade-off** | Adds Docker dependency; simpler setup |

---

## Cost & Licensing Summary

| Component | License | Cost | Notes |
|-----------|---------|------|-------|
| **VS Code** | Free | $0 | Open-source |
| **Extension Template** | MIT (your choice) | $0 | Your license choice |
| **Node.js** | MIT | $0 | Open-source |
| **TypeScript** | Apache 2.0 | $0 | Open-source |
| **Three.js** | MIT | $0 | Open-source |
| **CadQuery** | Apache 2.0 | $0 | Open-source |
| **GitHub Copilot** | Proprietary | $10-20/month | Required for MVP chat workflow |
| **CrewAI/AutoGen** | MIT | $0 | Open-source (if used) |

---

## No Licensing Conflicts

✅ All component licenses are compatible. Your extension can be MIT or Apache 2.0 without issues.

---

## System Requirements for Users

### Minimum

- **OS:** Windows 10+, macOS 10.15+, Linux (any recent distro)
- **VS Code:** 1.90+
- **RAM:** 4GB
- **Disk:** 500MB (for extension + Python + CadQuery)

### For Full Functionality

- **Python:** 3.10 or 3.11 (auto-installed or pre-existing)
- **Internet:** For Claude API calls (required for design generation)
- **CUDA** (optional): For GPU-accelerated mesh processing (advanced)

---

## Performance Targets

| Metric | Target | Notes |
|--------|--------|-------|
| **Extension load time** | <2 seconds | Lazy-load 3D viewer on first use |
| **Model generation** | <5 seconds | Claude API call + CadQuery execution |
| **Viewport render** | 60 FPS | Three.js typical performance |
| **Measurement tool** | <100ms | Immediate click response |
| **Undo/Redo** | <1 second | Model regeneration |
| **Export (STEP/STL)** | <10 seconds | Typical for mid-complexity models |

---

## Security Considerations

- ✅ **Claude API key:** Stored securely in VS Code keychain
- ✅ **Python execution:** Sandboxed subprocess (no system access)
- ✅ **WebView:** Isolated from extension process
- ✅ **No network calls:** Except to Claude API (HTTPS)
- ✅ **No persistent storage:** Of user designs (unless explicitly saved)
