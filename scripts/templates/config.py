"""
Configuration file for CadQuery assembly project.
Shared parameters and colors used across all parts and assemblies.
"""

# ─── Dimensions (mm) ────────────────────────────────────────────

WALL_THICKNESS = 3
PLATE_THICKNESS = 5

# Standard clearance holes
BOLT_CLEARANCE = {
    'M2': 2.4,
    'M3': 3.4,
    'M4': 4.5,
    'M5': 5.5,
    'M6': 6.6,
    'M8': 9.0,
}

# Counterbore diameters
COUNTERBORE = {
    'M2': 4.4,
    'M3': 6.5,
    'M4': 8.0,
    'M5': 10.0,
    'M6': 11.0,
    'M8': 15.0,
}

# NEMA stepper motor dimensions
NEMA = {
    '17': {'face': 42.3, 'holes': 31.0, 'screw': 'M3'},
    '23': {'face': 56.4, 'holes': 47.1, 'screw': 'M4'},
    '34': {'face': 86.0, 'holes': 69.6, 'screw': 'M5'},
}

# ─── Colors (RGB 0-1) ───────────────────────────────────────────

COLORS = {
    # Structural parts (gray tones)
    'structural': (0.7, 0.7, 0.7),
    'frame': (0.5, 0.5, 0.5),
    'dark': (0.3, 0.3, 0.3),
    
    # Moving parts (blue tones)
    'moving': (0.2, 0.6, 0.9),
    'actuator': (0.3, 0.5, 0.8),
    
    # Accent parts (warm tones)
    'accent': (1.0, 0.5, 0.0),
    'highlight': (1.0, 0.8, 0.0),
    
    # Functional colors
    'motor': (0.2, 0.2, 0.2),
    'bearing': (0.6, 0.6, 0.7),
    'fastener': (0.4, 0.4, 0.45),
}

# ─── Project-Specific Parameters ────────────────────────────────

# Add your custom parameters here
# Example:
# ARM_LENGTH = 100
# GRIPPER_WIDTH = 40
