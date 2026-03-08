"""
Assembly template for CadQuery multi-part projects.
Assemblies import parts and define constraints between them.
"""
import cadquery as cq

# Import parts
from parts.example_part import build as make_part

# Import shared configuration
try:
    from config import COLORS
except ImportError:
    COLORS = {'structural': (0.7, 0.7, 0.7), 'moving': (0.2, 0.6, 0.9)}


def build():
    """
    Assembly description here.
    
    Returns:
        CadQuery Assembly with constrained parts
    """
    assy = cq.Assembly(name="assembly_name")
    
    # ─── Add Parts ──────────────────────────────────────────────
    
    # Add first part (base)
    assy.add(
        make_part(), 
        name="base", 
        color=cq.Color(*COLORS['structural'])
    )
    
    # Add second part with initial position
    assy.add(
        make_part(width=30, height=20), 
        name="top_piece", 
        color=cq.Color(*COLORS['moving']),
        loc=cq.Location((0, 0, 10))  # Helps solver converge
    )
    
    # ─── Define Constraints ─────────────────────────────────────
    
    # Mate top_piece bottom to base top
    assy.constrain("base?top", "top_piece?bottom", "Plane")
    
    # ─── Solve ──────────────────────────────────────────────────
    
    assy.solve()
    
    return assy


# ─── Standalone Preview ─────────────────────────────────────────
result = build()
