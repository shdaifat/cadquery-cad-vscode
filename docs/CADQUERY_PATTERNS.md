# CadQuery Patterns Reference

> **AI Agent Knowledge Base** - Use these patterns when generating CadQuery code.
> This file contains tested, working patterns extracted from official CadQuery documentation
> plus project-specific discoveries and gotchas.

---

## 🚨 INCREMENTAL EDITS - NEVER REPLACE CODE!

When modifying existing code, ALWAYS output the COMPLETE program:

```python
# ❌ WRONG - Partial code, loses existing features!
result = result.faces(">Z").hole(5)

# ✅ CORRECT - Complete program with ALL existing code + new feature
import cadquery as cq

# Existing parameters
length = 10
width = 5
height = 3
color = (1, 0, 0)

# Existing geometry - KEEP THIS!
result = cq.Workplane("XY").box(length, width, height)

# NEW: Add hole to top face
result = result.faces(">Z").workplane().hole(5)
```

---

## ⚠️ CRITICAL GOTCHAS (Read First!)

### 1. Colors - NOT a Workplane Method!
```python
# ❌ WRONG - .color() does not exist on Workplane
result = cq.Workplane("XY").box(10, 10, 5).color((1, 0, 0))

# ✅ CORRECT - Define color as separate variable for viewer
result = cq.Workplane("XY").box(10, 10, 5)
color = (1, 0, 0)  # RGB tuple, values 0-1

# ✅ For assemblies, use Assembly.add() with color parameter
assy = cq.Assembly()
assy.add(result, color=cq.Color(1, 0, 0))
```

### 2. Multiple Holes - USE pushPoints!
```python
# ❌ WRONG - Only ~2 holes will render with chained .hole() calls
result = (
    cq.Workplane("XY")
    .box(20, 20, 5)
    .faces(">Z").workplane()
    .center(0, 0).hole(3)
    .center(5, 5).hole(3)
    .center(-5, -5).hole(3)  # May not appear!
)

# ✅ CORRECT - Use pushPoints for multiple holes
result = (
    cq.Workplane("XY")
    .box(20, 20, 5)
    .faces(">Z").workplane()
    .pushPoints([(0, 0), (5, 5), (-5, -5)])
    .hole(3)
)
```

### 3. Axis Mapping (THREE.js ↔ CadQuery)
```
THREE.js (Viewer)     CadQuery
─────────────────     ─────────
Y = Up                Z = Up
Z = Depth (forward)   Y = Depth (forward)
X = Right             X = Right

When converting click coordinates from viewer to CadQuery:
- Viewer Y → CadQuery Z
- Viewer Z → CadQuery Y
```

### 4. Workplane Origin After .faces()
The origin of a new workplane is the **projection of the previous origin** onto the new face, NOT the center of the face!
```python
# To work from face center, use centerOption:
.faces(">Z").workplane(centerOption="CenterOfMass")

# Or explicitly move to center:
.faces(">Z").workplane().center(0, 0)
```

### 5. Face Selector Directions
```python
# Face selectors refer to the NORMAL direction of the face:
">Z"  # Top face (normal points up in +Z)
"<Z"  # Bottom face (normal points down in -Z)
">X"  # Right face (normal points right in +X)
"<X"  # Left face (normal points left in -X)
">Y"  # Front face (normal points forward in +Y)
"<Y"  # Back face (normal points backward in -Y)
```

---

## Named Planes Reference

| Name   | xDir | yDir | zDir |
|--------|------|------|------|
| XY     | +x   | +y   | +z   |
| YZ     | +y   | +z   | +x   |
| XZ     | +x   | +z   | -y   |
| front  | +x   | +y   | +z   |
| back   | -x   | +y   | -z   |
| left   | +z   | +y   | -x   |
| right  | -z   | +y   | +x   |
| top    | +x   | -z   | +y   |
| bottom | +x   | +z   | -y   |

---

## Selector String Reference

### Selector Modifiers
| Mod | Description | Example |
|-----|-------------|---------|
| `\|` | Parallel to axis | `.edges("\|Z")` - edges parallel to Z |
| `#` | Perpendicular to axis | `.faces("#Z")` - faces perpendicular to Z |
| `+` | Positive direction | `.faces("+Z")` - faces with +Z normal |
| `-` | Negative direction | `.faces("-X")` - faces with -X normal |
| `>` | Maximum (farthest) | `.faces(">Z")` - topmost face |
| `<` | Minimum (closest) | `.faces("<Z")` - bottommost face |
| `%` | Type selector | `.edges("%Circle")` - circular edges |

### Combining Selectors
```python
# AND - both conditions
.edges("|Z and >Y")

# OR - either condition
.faces(">Z or <Z")

# NOT - exclude
.edges("not(<X or >X or <Y or >Y)")

# Complex
.faces("+Z or -X or +X").shell(0.1)
```

### Nth Selectors
```python
.faces(">Y[-2]")   # 2nd farthest face in Y direction
.faces("<Y[0]")    # 1st closest face in Y direction
.edges(">>Y[-2]")  # 2nd farthest edge by center position
```

---

## Basic Shapes

### Box
```python
# Simple box
result = cq.Workplane("XY").box(length, width, height)

# Box with centered=False (corner at origin)
result = cq.Workplane("XY").box(10, 20, 5, centered=False)

# Box centered on specific axes only
result = cq.Workplane("XY").box(10, 20, 5, centered=(True, True, False))
```

### Cylinder
```python
result = cq.Workplane("XY").cylinder(height, radius)
```

### Sphere
```python
result = cq.Workplane("XY").sphere(radius)
```

---

## Holes & Cuts

### Single Hole at Center
```python
result = (
    cq.Workplane("XY")
    .box(10, 10, 5)
    .faces(">Z").workplane()
    .hole(3)  # diameter 3, through entire part
)
```

### Single Hole at Specific Position
```python
result = (
    cq.Workplane("XY")
    .box(20, 20, 5)
    .faces(">Z").workplane()
    .center(5, 3)  # Move to position (5, 3) on face
    .hole(4)       # diameter 4
)
```

### Multiple Holes at Specific Positions
```python
# ✅ ALWAYS use pushPoints for multiple holes!
result = (
    cq.Workplane("XY")
    .box(30, 30, 5)
    .faces(">Z").workplane()
    .pushPoints([(0, 0), (10, 0), (-10, 0), (0, 10), (0, -10)])
    .hole(3)
)
```

### Holes in a Grid Pattern (rarray)
```python
result = (
    cq.Workplane("XY")
    .box(50, 50, 5)
    .faces(">Z").workplane()
    .rarray(10, 10, 4, 4, center=True)  # 4x4 grid, 10mm spacing
    .hole(3)
)
```

### Holes at Rectangle Corners (Construction Geometry)
```python
result = (
    cq.Workplane("XY")
    .box(30, 20, 5)
    .faces(">Z").workplane()
    .rect(25, 15, forConstruction=True)  # Construction rect
    .vertices()                           # Select corners
    .hole(4)
)
```

### Counterbore Hole
```python
result = (
    cq.Workplane("XY")
    .box(20, 20, 10)
    .faces(">Z").workplane()
    .cboreHole(3, 6, 2)  # hole_dia, cbore_dia, cbore_depth
)
```

### Countersink Hole
```python
result = (
    cq.Workplane("XY")
    .box(20, 20, 10)
    .faces(">Z").workplane()
    .cskHole(3, 6, 82)  # hole_dia, csk_dia, csk_angle
)
```

### Cut Through All
```python
result = (
    cq.Workplane("XY")
    .box(20, 20, 10)
    .faces(">Z").workplane()
    .circle(5)
    .cutThruAll()
)
```

### Cut Blind (partial depth)
```python
result = (
    cq.Workplane("XY")
    .box(20, 20, 10)
    .faces(">Z").workplane()
    .circle(5)
    .cutBlind(-3)  # Negative = into the part
)
```

---

## Extrusion Patterns

### Basic Extrude
```python
result = cq.Workplane("XY").circle(5).extrude(10)
```

### Extrude with Taper
```python
result = cq.Workplane("XY").rect(10, 10).extrude(5, taper=10)  # 10 degree taper
```

### Extrude Both Directions
```python
result = cq.Workplane("XY").circle(5).extrude(10, both=True)  # 5 each direction
```

### Extrude Until Face
```python
result = (
    cq.Workplane("XY")
    .circle(2)
    .extrude("next")  # Extrude until next face encountered
)
```

---

## Workplane Operations

### Select Face and Create Workplane
```python
result = (
    cq.Workplane("XY")
    .box(10, 10, 10)
    .faces(">Z").workplane()  # Top face
    .circle(3).extrude(5)
)
```

### Offset Workplane
```python
result = (
    cq.Workplane("XY")
    .box(10, 10, 10)
    .faces("<X").workplane(offset=5)  # 5mm away from face
    .circle(3).extrude(5)
)
```

### Move Origin on Workplane
```python
.center(x, y)    # Move origin relative to current position
.moveTo(x, y)    # Move to absolute position on workplane
.move(dx, dy)    # Move by delta from current position
```

### Workplane from Tagged Position
```python
result = (
    cq.Workplane("XY")
    .box(10, 10, 10)
    .faces(">Z").workplane().tag("top")
    .circle(3).extrude(5)
    .workplaneFromTagged("top")  # Return to tagged workplane
    .center(4, 0).circle(1).extrude(2)
)
```

---

## Point Patterns

### pushPoints - Specific Locations
```python
.pushPoints([(0, 0), (5, 5), (-5, 5), (5, -5), (-5, -5)])
.circle(1)
.extrude(2)
```

### rarray - Rectangular Grid
```python
.rarray(xSpacing, ySpacing, xCount, yCount, center=True)
.circle(1)
.extrude(2)
```

### polygon - Regular Polygon Points
```python
.polygon(6, 10, forConstruction=True)  # Hexagon, radius 10
.vertices()
.hole(2)
```

---

## Fillets & Chamfers

### Fillet All Edges
```python
result = cq.Workplane("XY").box(10, 10, 10).edges().fillet(1)
```

### Fillet Specific Edges
```python
# Vertical edges only
result = cq.Workplane("XY").box(10, 10, 10).edges("|Z").fillet(1)

# Top edges only
result = cq.Workplane("XY").box(10, 10, 10).edges(">Z").fillet(1)
```

### Chamfer
```python
result = cq.Workplane("XY").box(10, 10, 10).edges("|Z").chamfer(1)

# Asymmetric chamfer
result = cq.Workplane("XY").box(10, 10, 10).edges("|Z").chamfer(1, 2)
```

---

## Boolean Operations

### Union (Add)
```python
box = cq.Workplane("XY").box(10, 10, 10)
cylinder = cq.Workplane("XY").cylinder(15, 3)
result = box.union(cylinder)
```

### Cut (Subtract)
```python
box = cq.Workplane("XY").box(10, 10, 10)
cylinder = cq.Workplane("XY").cylinder(15, 3)
result = box.cut(cylinder)
```

### Intersect
```python
box = cq.Workplane("XY").box(10, 10, 10)
cylinder = cq.Workplane("XY").cylinder(15, 3)
result = box.intersect(cylinder)
```

---

## Shell (Hollow Out)

### Shell Inward
```python
result = cq.Workplane("XY").box(20, 20, 10).shell(-2)  # 2mm wall thickness
```

### Shell with Open Face
```python
result = (
    cq.Workplane("XY")
    .box(20, 20, 10)
    .faces(">Z").shell(-2)  # Open top, 2mm walls
)
```

---

## 2D Drawing Operations

### Lines and Arcs
```python
result = (
    cq.Workplane("XY")
    .lineTo(10, 0)
    .lineTo(10, 5)
    .threePointArc((5, 8), (0, 5))
    .close()
    .extrude(3)
)
```

### Horizontal/Vertical Lines
```python
result = (
    cq.Workplane("XY")
    .hLine(10)      # Horizontal line, 10 units
    .vLine(5)       # Vertical line, 5 units
    .hLineTo(0)     # Horizontal to X=0
    .close()
    .extrude(2)
)
```

### Spline
```python
pts = [(0, 0), (2, 1), (3, 1.5), (4, 1), (5, 0)]
result = cq.Workplane("XY").spline(pts).close().extrude(1)
```

---

## Mirror Operations

### Mirror 2D Geometry
```python
result = (
    cq.Workplane("XY")
    .hLine(5)
    .vLine(2)
    .hLine(-2)
    .vLine(-1)
    .hLineTo(0)
    .mirrorY()  # Mirror about Y axis
    .extrude(1)
)
```

### Mirror 3D Object
```python
result = (
    cq.Workplane("XY")
    .box(5, 10, 3)
    .mirror(mirrorPlane="YZ", basePointVector=(10, 0, 0))
)
```

---

## Loft & Sweep

### Loft Between Shapes
```python
result = (
    cq.Workplane("XY")
    .rect(10, 10)
    .workplane(offset=10)
    .circle(5)
    .loft()
)
```

### Sweep Along Path
```python
path = cq.Workplane("XZ").spline([(0, 0), (5, 5), (10, 0)])
result = (
    cq.Workplane("XY")
    .circle(1)
    .sweep(path)
)
```

---

## Common Patterns

### Mounting Plate with Corner Holes
```python
length, width, thickness = 80, 60, 5
hole_inset = 8
hole_dia = 4

result = (
    cq.Workplane("XY")
    .box(length, width, thickness)
    .faces(">Z").workplane()
    .rect(length - 2*hole_inset, width - 2*hole_inset, forConstruction=True)
    .vertices()
    .hole(hole_dia)
)
```

### Boss/Standoff
```python
result = (
    cq.Workplane("XY")
    .box(50, 50, 3)  # Base plate
    .faces(">Z").workplane()
    .pushPoints([(15, 15), (-15, 15), (15, -15), (-15, -15)])
    .circle(4).extrude(8)  # Outer cylinder
    .faces(">Z").workplane()
    .pushPoints([(15, 15), (-15, 15), (15, -15), (-15, -15)])
    .hole(2.5)  # Screw holes
)
```

### Bracket with Fillet
```python
result = (
    cq.Workplane("XY")
    .box(30, 20, 5)
    .faces("<Y").workplane()
    .center(0, 2.5)
    .rect(30, 25).extrude(3)
    .edges("|X").fillet(3)
)
```

---

## Export

```python
import cadquery as cq
from cadquery import exporters

result = cq.Workplane("XY").box(10, 10, 10)

# STEP format (recommended for CAD)
exporters.export(result, "model.step")

# STL format (for 3D printing)
exporters.export(result, "model.stl")

# SVG (2D projection)
exporters.export(result, "model.svg")
```

---

## Quick Reference: Method Chaining Order

```python
result = (
    cq.Workplane("XY")           # 1. Start with workplane
    .box(x, y, z)                # 2. Create base shape
    .faces(">Z")                 # 3. Select face
    .workplane()                 # 4. Create new workplane on face
    .center(x, y)                # 5. Position on workplane (optional)
    .pushPoints([...])           # 6. Define multiple points (optional)
    .circle(r) / .rect(w, h)     # 7. Draw 2D shape
    .extrude(h) / .hole(d)       # 8. Create 3D feature
    .edges(selector)             # 9. Select edges (optional)
    .fillet(r)                   # 10. Apply finishing (optional)
)
```
