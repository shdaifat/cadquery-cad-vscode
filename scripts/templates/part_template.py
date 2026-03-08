"""
Part template for CadQuery assembly projects.
Each part exports a build() function and can be previewed standalone.
"""
import cadquery as cq

# Import shared configuration
try:
    from config import WALL_THICKNESS, COLORS
except ImportError:
    # Fallback for standalone preview
    WALL_THICKNESS = 3
    COLORS = {'structural': (0.7, 0.7, 0.7)}


def build(width=50, height=30, thickness=None):
    """
    Part description here.
    
    Args:
        width: Part width in mm
        height: Part height in mm
        thickness: Wall thickness (default from config)
    
    Returns:
        CadQuery Workplane with tagged faces
    """
    thickness = thickness or WALL_THICKNESS
    
    part = (
        cq.Workplane("XY")
        .box(width, height, thickness)
        .edges("|Z").fillet(2)
    )
    
    # Tag faces for assembly constraints
    part.faces(">Z").tag("top")
    part.faces("<Z").tag("bottom")
    part.faces(">X").tag("side_right")
    part.faces("<X").tag("side_left")
    part.faces(">Y").tag("front")
    part.faces("<Y").tag("back")
    
    return part


# ─── Standalone Preview ─────────────────────────────────────────
result = build()
color = COLORS.get('structural', (0.7, 0.7, 0.7))
