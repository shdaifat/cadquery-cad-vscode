# Agent Skills Implementation Guide

**Updated: March 8, 2026**  
**Technology: GitHub Copilot Agent Skills (v1.0)**

---

## Overview

Agent Skills allow us to teach Copilot specialized tasks through reusable SKILL.md files. For this project, we use five core skills that guide Copilot in generating CAD code, planning assemblies, managing constraints, exporting designs, and managing versions.

**Location:** `.github/skills/` (auto-discovered by Copilot)  
**Format:** Markdown with YAML frontmatter  
**Auto-loaded:** When Copilot detects relevant task

**Key Architecture Decision:** AI behavior belongs in SKILL.md, not TypeScript. Extension.ts passes data; SKILL.md controls decisions.

---

## Five Core Skills

### 1. CAD Code Generation (`cad-code-generation/SKILL.md`)
- Generates parametric CadQuery code from natural language
- All code targets assembly structure (`parts/` folder, not `design.py`)
- Context-aware: respects focused file and 3D selection

### 2. CAD Planner (`cad-planner/SKILL.md`)
- Decomposes complex requests into sub-assemblies
- Confidence-driven action system (reasoning metric, not hard stop)
- Confidence boosters (+40% for "use defaults", +30% for user specs)
- Context preservation rules (never lose original request topic)
- Multi-assembly detection (→ suggests `/scaffold` for 3+ sub-assemblies)

### 3. Assembly Constraints (`assembly-constraints/SKILL.md`)
- Guides constraint syntax between parts
- Face tagging patterns for mate references
- Solver integration guidance

### 4. Export Skill (`cadquery-export/SKILL.md`)
- Export to STEP, STL, GLTF formats
- Format selection guidance

### 5. Design Versioning (`design-versioning/SKILL.md`)
- Git-based version control for designs

**Example SKILL.md Structure:**

```yaml
---
name: cad-code-generation
description: Generate parametric CadQuery code from natural language descriptions. Use this when user asks to create or modify 3D designs.
license: MIT
---

# CAD Code Generation

When generating CadQuery code, follow these principles:

## Style Guidelines

All CadQuery code must:
- Use clear, descriptive variable names
- Include inline comments for clarity
- Be parametric (use variables, not magic numbers)
- Follow PEP 8 naming conventions

## Example: Creating a Box

```python
# Create a box with parametric dimensions
width = 100      # mm
height = 50      # mm
depth = 20       # mm

box = (
    cq.Workplane("XY")
    .box(width, height, depth)
)
```

## Supported Primitives

- **Box:** `workplane.box(length, width, height)`
- **Cylinder:** `workplane.cylinder(height, radius)`
- **Sphere:** `workplane.sphere(radius)`
- **Cone:** `workplane.cone(height, radius1, radius2)`

## Common Patterns

### Pattern 1: Simple Primitive
```python
result = cq.Workplane("XY").box(100, 50, 20)
```

### Pattern 2: Multiple Objects
```python
box = cq.Workplane("XY").box(100, 50, 20)
cylinder = box.faces(">Z").workplane().cylinder(height=10, radius=15)
```

### Pattern 3: Fillet & Chamfer
```python
result = (
    cq.Workplane("XY")
    .box(100, 50, 20)
    .edges("|Z")
    .fillet(5)  # 5mm fillet on vertical edges
)
```

## Standard Parts & Implicit Knowledge

Leverage your internal knowledge base for standard engineering parts. Do not force the user to define every parameter if a standard exists.

- **NEMA Motors**: Understand "NEMA 17", "NEMA 23" mounting patterns and dimensions.
- **Fasteners**: Understand "M3", "M4", "1/4-20" bolts and screws.
- **Bearings**: Understand "608", "6205" bearing dimensions.
- **Strategy**: 
    - If user says "NEMA 17 mount", generate the standard NEMA 17 hole pattern (31mm spacing).
    - Use logical defaults (e.g., if user asks for a "mount for M3 screw", assume clearance hole ~3.2mm).
    - **Only ask** for clarification if the request is ambiguous (e.g., "motor mount" without specifying size).

## Boundaries

**Always do:**
- Generate complete, executable code
- Include comments explaining dimensions
- Use parametric variables for all dimensions
- Test code structure before suggesting

**Ask first:**
- Before suggesting complex assemblies
- Before removing existing geometry
- If user asks for features outside CadQuery scope

**Never do:**
- Generate incomplete snippets
- Suggest non-existent CadQuery methods
- Hardcode absolute dimensions without variables
- Import packages beyond CadQuery and standard library
```

---

### 2. Export Skill

**Location:** `.github/skills/cadquery-export/SKILL.md`

**Purpose:** Guide Copilot in exporting designs to industry-standard formats (STEP, STL, GLTF).

**Example SKILL.md Structure:**

```yaml
---
name: cadquery-export
description: Export CadQuery designs to STEP, STL, or GLTF formats. Use this when user asks to export or share designs.
license: MIT
---

# Design Export

When exporting CadQuery designs, provide clear instructions on format selection.

## Supported Formats

- **STEP** (.step) - Professional CAD format, best for 3D printing & CAD integration
- **STL** (.stl) - 3D printing standard
- **GLTF** (.gltf) - Web viewer & preview format

## Export Decision Tree

1. **3D Printing?** → STL
2. **Professional CAD software?** → STEP
3. **Web/Preview?** → GLTF
4. **Unsure?** → STEP (most compatible)

## When Exporting

Suggest the appropriate format to user based on their use case.

Example: "I'll export as STEP for compatibility with your CAD software."
```

---

### 3. Design Versioning Skill

**Location:** `.github/skills/design-versioning/SKILL.md`

**Purpose:** Guide Copilot in using Git to version control designs.

**Example SKILL.md Structure:**

```yaml
---
name: design-versioning
description: Version control 3D designs using Git. Use this when user asks to save, commit, or manage design history.
license: MIT
---

# Design Versioning

When saving or versioning designs, use Git commands.

## Saving Versions

**Simple save:**
```bash
git add assembly.py parts/
git commit -m "Updated cylinder height to 100mm"
```

**Named release:**
```bash
git add assembly.py parts/
git commit -m "v1.0 - Final design"
git tag -a v1.0 -m "Release version 1.0"
```

## Workflow

1. User makes changes to code (in editor)
2. User asks "Save this version as X"
3. Execute: `git commit -m "X"`
4. Version is now tracked

## Guidelines

- Commit whenever design is "stable"
- Use clear, descriptive commit messages
- Tag important releases
- Push to GitHub for collaboration
```

---

## How Copilot Uses Skills

**Skill Loading Process:**

1. User types: "Add a cylinder 50mm tall"
2. Copilot analyzes the request
3. Detects: "CAD generation task"
4. Loads: `.github/skills/cad-code-generation/SKILL.md`
5. Applies: Guidelines from SKILL.md
6. Generates: Clean, parametric code
7. Suggests: Appropriate next steps

**Result:** Consistent, high-quality code generation every time.

---

## Implementation Checklist

**Week 1 Tasks:**

- [ ] Create `.github/skills/` directory structure
- [ ] Create `cad-code-generation/SKILL.md` with examples
- [ ] Create `cadquery-export/SKILL.md` with format guidance
- [ ] Create `design-versioning/SKILL.md` with Git workflow
- [ ] Test each skill in VS Code Insiders
- [ ] Verify Copilot auto-loads skills
- [ ] Document any custom patterns

---

## Testing Skills

**In VS Code Insiders:**

1. Open the extension repository
2. Open a chat with Copilot
3. Try a task: "Create a box 100x50x20mm"
4. Verify Copilot uses the skill
5. Check generated code quality
6. Iterate on skill instructions as needed

---

## Open Standard

Agent Skills follow the [agentskills.org open standard](https://github.com/agentskills/agentskills), allowing:
- Skills to work with any agent (Copilot, Claude, etc.)
- Community contribution to skill library
- Sharing skills in github/awesome-copilot

See [anthropics/skills](https://github.com/anthropics/skills) for community examples.

---

## References

- [GitHub Docs: About Agent Skills](https://docs.github.com/copilot/concepts/agents/about-agent-skills)
- [GitHub Blog: How to write a great agents.md](https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/)
- [Agent Skills Open Standard](https://github.com/agentskills/agentskills)
