# Git Workflow for 3D Design

## Overview

Designs are stored as **parametric CadQuery code in Git repositories**, enabling version control, collaboration, and history tracking just like software projects.

---

## Why Git for 3D Design?

### **Problem with Traditional CAD**
```
❌ SolidWorks: Design history locked in proprietary file
❌ Fusion 360: Design history in cloud, hard to version
❌ FreeCAD: History limited by memory, hard to share
```

### **Solution: Design as Code + Git**
```
✅ Design stored as Python code (CadQuery)
✅ Full version history via Git
✅ Easy collaboration (branches, pull requests)
✅ Code review for design changes
✅ Easy to understand what changed (diffs)
✅ Share via GitHub/GitLab/Gitea
✅ Standard developer workflow
```

---

## Project Structure

```
my-awesome-product/
├── design/                     # All design files
│   ├── base.py                # Base plate
│   ├── cover.py               # Top cover
│   ├── assembly.py            # Combined assembly
│   └── components/            # Reusable parts
│       ├── fasteners.py
│       ├── mounting_plates.py
│       └── connectors.py
├── exports/                   # Generated files (STL, STEP, etc.)
│   ├── .gitignore             # Don't commit exports
│   ├── base.stl
│   ├── cover.stl
│   └── assembly.step
├── docs/                      # Design documentation
│   ├── README.md              # Design overview
│   ├── ASSEMBLY.md            # Assembly instructions
│   └── BOM.md                 # Bill of materials
├── .github/
│   └── workflows/
│       └── export-stl.yml     # Auto-export on push
├── .gitignore                 # Exclude exports, temp files
└── README.md                  # Project info
```

---

## Typical Workflow

### 1. Initialize Project

```bash
# Command in VS Code
"Create new 3D project"

# Creates
my-product/
├── assembly.py                # Main assembly file
├── parts/                     # Individual part files
│   └── __init__.py
├── config.py                  # Shared parameters
├── .git/                       # Git repo initialized
├── .gitignore                 # Excludes exports/
└── exports/
```

### 2. Develop Design

```
User → Chat: "Add a 100x50x20 box"
  ↓
Copilot generates code
  ↓
Code saved to parts/ folder
  ↓
Preview shows 3D model
  ↓
User → Chat: "Make it blue"
  ↓
Code updated
```

### 3. Commit Design Version

```python
# design.py at this point
result = (
    cq.Workplane("XY")
    .box(100, 50, 20)
    .edges(">Z").fillet(5)
)
```

```
User → Chat: "Save this as version 1.0"
  ↓
Extension runs:
  git add assembly.py parts/
  git commit -m "Save as v1.0: Base plate with rounded edges"
  ↓
Design version saved
```

### 4. View History

```bash
$ git log --oneline
* a3f5b2c "v1.0: Base plate with rounded edges"
* 2e1d4a7 "Initial design"

$ git show a3f5b2c:assembly.py
# Shows assembly.py content from that commit
```

### 5. Compare Versions

```bash
$ git diff 2e1d4a7 a3f5b2c

# Output:
- .box(100, 50, 20)
+ .box(100, 50, 20)
+ .edges(">Z").fillet(5)    # ← This was added
```

### 6. Revert If Needed

```
User → Chat: "Go back to version 2e1d4a7"
  ↓
Extension runs:
  git checkout 2e1d4a7 -- assembly.py parts/
  ↓
Design reverted
  ↓
Preview shows old model
```

---

## Branching & Collaboration

### Scenario: Two Designers Working Together

**Designer A: Main branch**
```bash
$ git log --oneline
* a3f5b2c "Base design v1.0"
```

**Designer B: Creates feature branch**
```bash
$ git checkout -b feature/cooling-fins

# Modifies parts to add cooling fins
# Exports and tests

$ git commit -m "Add cooling fins for heat dissipation"
```

**Designer B: Push and create pull request**
```bash
$ git push origin feature/cooling-fins

# Creates pull request on GitHub/GitLab
# Description: "Added 5 cooling fins for improved thermal performance"
```

**Designer A: Reviews design**
```
GitHub Pull Request:
  Files changed: parts/base_plate.py
  
  - .box(100, 50, 20)
  + .box(100, 50, 20)
  + .faces("<Z").workplane()
  +   .pushPoints([(10,10), (30,10), (50,10), ...])
  +   .circle(5).extrude(-5)  # Cooling fins
  
  Comments:
  - Looks good! Could you increase fin depth to 8mm?
```

**Designer B: Updates based on feedback**
```bash
$ git checkout feature/cooling-fins
# Modify parts/base_plate.py: change fin depth to 8mm
$ git commit -am "Increase fin depth to 8mm per review"
$ git push
```

**Designer A: Approves & merges**
```bash
$ git merge feature/cooling-fins
$ git push origin main

# Design is now merged to main
```

---

## Auto-Export on Commit (Optional)

### GitHub Actions Workflow

```yaml
# .github/workflows/export-design.yml
name: Export STL & STEP

on:
  push:
    paths:
      - 'design/**/*.py'
      - '.github/workflows/export-design.yml'

jobs:
  export:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Set up Python
        uses: actions/setup-python@v2
        with:
          python-version: '3.10'
      
      - name: Install CadQuery
        run: pip install cadquery
      
      - name: Export STL
        run: |
          python -c "
          import cadquery as cq
          exec(open('design/design.py').read())
          result.save('exports/design.stl')
          result.save('exports/design.step')
          "
      
      - name: Upload artifacts
        uses: actions/upload-artifact@v2
        with:
          name: exported-models
          path: exports/
```

### Result

```
Developer pushes to main
  ↓
GitHub Actions triggered
  ↓
CadQuery code executed
  ↓
STL/STEP exported automatically
  ↓
Files available in "Artifacts"
  ↓
Team can download 3D-printable files
```

---

## Tagging Releases

### Create Release Tags

```bash
# After successful design iteration
$ git tag -a v1.0 -m "Release 1.0: Initial product design"
$ git tag -a v1.1 -m "Release 1.1: Added cooling fins"
$ git tag -a v2.0 -m "Release 2.0: Redesigned housing"

$ git push origin --tags
```

### GitHub Release

```
GitHub Release v1.0
├── Tag: v1.0
├── Description: "Initial product design"
├── Assets:
│   ├── design.stl
│   ├── design.step
│   └── design.gltf
└── Date: Jan 15, 2026
```

---

## Design Documentation

### README.md Example

```markdown
# My 3D Product

Parametric design for [Product Name] using CadQuery and VS Code.

## Design Overview

- **Base plate:** 100x50x20mm aluminum
- **Cooling fins:** 5 fins, 8mm depth
- **Material:** Aluminum (base) + Plastic (cover)
- **Color:** Blue (cover), Metallic (base)

## Design Files

- `design/base.py` - Base plate
- `design/cover.py` - Top cover
- `design/assembly.py` - Full assembly

## How to Modify

1. Edit CadQuery code in VS Code
2. See changes in 3D preview immediately
3. Run: `python design/design.py --export stl`
4. Commit changes: `git commit -m "Description"`

## Building

```bash
# Export STL for 3D printing
python design/design.py --export stl

# Export STEP for CAD tools
python design/design.py --export step
```

## Version History

- **v2.0** - Redesigned housing, improved thermals
- **v1.1** - Added cooling fins
- **v1.0** - Initial design
```

---

## .gitignore Template

```
# Exports (generated, not stored in Git)
exports/
*.stl
*.step
*.gltf
*.obj

# Python
__pycache__/
*.py[cod]
*$py.class
*.egg-info/

# IDE
.vscode/
*.swp
*.swo
.DS_Store

# Temp files
*.tmp
~*
```

---

## Collaborative Design Tips

### 1. Clear Commit Messages

```bash
❌ Bad:   git commit -m "Updated design"
✅ Good:  git commit -m "Increase base height from 20mm to 30mm for cable routing"

❌ Bad:   git commit -m "Fix"
✅ Good:  git commit -m "Fix fillet radius: changed 2mm to 5mm for better rigidity"
```

### 2. Atomic Commits

```bash
❌ Bad:   One commit with: added base + added cover + added assembly
✅ Good:  Three commits:
           - Add base plate (100x50x20mm)
           - Add cover with 5mm clearance
           - Assemble base + cover
```

### 3. Design Comments in Code

```python
# Good: Code is self-documenting
result = (
    cq.Workplane("XY")
    # Base plate: structural support, aluminum
    .box(100, 50, 20)
    # Fillets: 5mm for safety and appearance
    .edges(">Z").fillet(5)
    # Mounting holes: 4x M3 for fastening
    .faces(">Z").workplane()
    .pushPoints([(10,10), (90,10), (10,40), (90,40)])
    .hole(3.2)  # 3.2mm for M3 bolt
)
```

### 4. Pull Request Descriptions

```markdown
## Description
Added cooling fins to improve thermal performance under load.

## Changes
- Added 5 fins, 8mm depth on bottom surface
- Maintains structural integrity
- Tested: 20% improvement in heat dissipation

## Exported Files
- `design.stl` - For 3D printing verification
- `design.step` - For CAD tool compatibility

## Screenshots/Video
[3D model comparison]

## Checklist
- [x] Code tested
- [x] Model exports correctly
- [x] Comments updated
- [x] No breaking changes
```

---

## Summary

**Git workflow for 3D design provides:**

- ✅ Full version history of every design change
- ✅ Easy collaboration (branches, pull requests)
- ✅ Code review for design changes
- ✅ Clear diffs showing what changed
- ✅ Ability to revert to any previous design
- ✅ Easy to share (GitHub, GitLab, Gitea)
- ✅ Integration with CI/CD (auto-export)
- ✅ Professional project management

**3D developers get the same tools as software developers.**
