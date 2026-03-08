"""
Main assembly file - top-level product.
Imports and connects all sub-assemblies and parts.
"""
import cadquery as cq

# Import sub-assemblies
# from assemblies.example_assembly import build as make_subassy

# Import individual parts (if needed at top level)
# from parts.base_plate import build as make_base

# Import configuration
from config import COLORS


# ─── Create Top-Level Assembly ──────────────────────────────────

assy = cq.Assembly(name="product")

# Example: Add a simple placeholder part
placeholder = cq.Workplane("XY").box(100, 50, 10)
placeholder.faces(">Z").tag("top")
placeholder.faces("<Z").tag("bottom")

assy.add(placeholder, name="base_plate", color=cq.Color(*COLORS['structural']))

# ─── Add Sub-Assemblies ─────────────────────────────────────────

# Example:
# assy.add(make_subassy(), name="subassy1")
# assy.add(make_subassy(), name="subassy2", loc=cq.Location((0, 0, 100)))

# ─── Connect Sub-Assemblies ─────────────────────────────────────

# Example:
# assy.constrain("subassy1/part?top", "subassy2/part?bottom", "Plane")

# ─── Solve ──────────────────────────────────────────────────────

if assy.constraints:
    assy.solve()

# ─── Result ─────────────────────────────────────────────────────

result = assy
