import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Project template types
 */
export type ProjectTemplate = 'simple' | 'standard' | 'full';

/**
 * Template descriptions for UI
 */
export const PROJECT_TEMPLATES = {
    simple: {
        name: 'Simple',
        icon: '🟢',
        description: 'Single file, quick start',
        features: ['design.py', 'config.py', 'exports/']
    },
    standard: {
        name: 'Standard',
        icon: '🟡',
        description: 'Multi-part assembly',
        features: ['parts/', 'assembly.py', 'config.py', 'vendor_parts/', 'exports/']
    },
    full: {
        name: 'Full',
        icon: '🔵',
        description: 'Manufacturing-ready',
        features: ['Nested assemblies', 'Tests', 'BOM', 'Drawings', '.cadproject']
    }
};

/**
 * Templates for project initialization
 */
const TEMPLATES = {
    // .cadproject metadata file
    cadproject: (projectName: string) => JSON.stringify({
        name: projectName,
        version: "0.1.0",
        template: "full",
        units: "mm",
        defaultColor: [0.7, 0.7, 0.8],
        rootAssembly: "assembly.py",
        created: new Date().toISOString(),
        dependencies: {
            cadquery: ">=2.4.0"
        }
    }, null, 2),

    // Vendor parts catalog
    catalog: JSON.stringify({
        "example_bolt": {
            file: "m3x10_shcs.step",
            supplier: "McMaster-Carr",
            partNumber: "91292A113",
            cost: 0.15,
            quantity: 0,
            url: "https://www.mcmaster.com/91292A113"
        }
    }, null, 2),

    // BOM template
    bom: `Part,Quantity,Material,Supplier,Unit Cost,Total Cost
base_plate,1,Aluminum 6061,Custom,0,0
`,

    // Test file template
    testAssembly: `"""
Assembly validation tests.
Run with: python -m pytest tests/
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

def test_assembly_builds():
    """Test that main assembly builds without errors."""
    from assembly import build
    result = build()
    assert result is not None

def test_no_interference():
    """Test that parts don't overlap (placeholder)."""
    # TODO: Implement interference checking
    pass

def test_constraints_solved():
    """Test that all constraints are satisfied."""
    # TODO: Implement constraint validation
    pass
`,

    config: `"""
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
`,

    part: (name: string) => `"""
${name} - CadQuery part definition.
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
    ${name} part.
    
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
`,

    assembly: (name: string) => `"""
${name} - CadQuery assembly definition.
"""
import cadquery as cq

# Import parts (update these imports as needed)
# from parts.example_part import build as make_part

# Import shared configuration
try:
    from config import COLORS
except ImportError:
    COLORS = {'structural': (0.7, 0.7, 0.7), 'moving': (0.2, 0.6, 0.9)}


def build():
    """
    ${name} assembly.
    
    Returns:
        CadQuery Assembly with constrained parts
    """
    assy = cq.Assembly(name="${name}")
    
    # ─── Add Parts ──────────────────────────────────────────────
    
    # Example: Add a placeholder part
    placeholder = cq.Workplane("XY").box(50, 30, 10)
    placeholder.faces(">Z").tag("top")
    placeholder.faces("<Z").tag("bottom")
    
    assy.add(placeholder, name="base", color=cq.Color(*COLORS['structural']))
    
    # TODO: Add your parts here
    # assy.add(make_part(), name="part1", color=cq.Color(*COLORS['moving']))
    
    # ─── Define Constraints ─────────────────────────────────────
    
    # TODO: Add constraints here
    # assy.constrain("base?top", "part1?bottom", "Plane")
    
    # ─── Solve ──────────────────────────────────────────────────
    
    if assy.constraints:
        assy.solve()
    
    return assy


# ─── Standalone Preview ─────────────────────────────────────────
result = build()
`,

    main: (projectName: string) => `"""
${projectName} - Main assembly file.
Top-level product that imports and connects all sub-assemblies.
"""
import cadquery as cq

# Import sub-assemblies
# from assemblies.example_assembly import build as make_subassy

# Import individual parts (if needed at top level)
# from parts.base_plate import build as make_base

# Import configuration
from config import COLORS


# ─── Create Top-Level Assembly ──────────────────────────────────

assy = cq.Assembly(name="${projectName}")

# Example: Add a simple placeholder part
placeholder = cq.Workplane("XY").box(100, 50, 10)
placeholder.faces(">Z").tag("top")
placeholder.faces("<Z").tag("bottom")

assy.add(placeholder, name="base_plate", color=cq.Color(*COLORS['structural']))

# ─── Add Sub-Assemblies ─────────────────────────────────────────

# TODO: Import and add your sub-assemblies
# assy.add(make_subassy(), name="subassy1")
# assy.add(make_subassy(), name="subassy2", loc=cq.Location((0, 0, 100)))

# ─── Connect Sub-Assemblies ─────────────────────────────────────

# TODO: Add constraints between sub-assemblies
# assy.constrain("subassy1/part?top", "subassy2/part?bottom", "Plane")

# ─── Solve ──────────────────────────────────────────────────────

if assy.constraints:
    assy.solve()

# ─── Result ─────────────────────────────────────────────────────

result = assy
`,

    gitignore: `# Generated exports (regenerate from code)
exports/*.step
exports/*.stl
exports/*.gltf
exports/*.glb

# Temporary files
*.pyc
__pycache__/
.cadquery_cache/

# IDE files
.vscode/settings.json
*.code-workspace

# OS files
.DS_Store
Thumbs.db

# Virtual environment
venv/
.venv/
`,

    readme: (projectName: string) => `# ${projectName}

A modular CadQuery assembly project.

## Project Structure

\`\`\`
${projectName}/
├── parts/           # Individual component definitions
├── assemblies/      # Sub-assembly definitions
├── vendor_parts/    # External STEP files
├── exports/         # Generated output files
├── main.py          # Top-level assembly
├── config.py        # Shared parameters
└── README.md        # This file
\`\`\`

## Getting Started

1. **Edit parts** in \`parts/\` folder - each file defines a single component
2. **Create assemblies** in \`assemblies/\` folder - combine parts with constraints
3. **Build main assembly** in \`main.py\` - import and connect everything

## Usage

### Preview a part
Open any \`.py\` file and use the @cad chat to generate/preview.

### Export
Use \`@cad /export\` to export to STEP/STL/GLTF.

### Create new components
- \`@cad /new-part <name>\` - Create a new part
- \`@cad /new-assembly <name>\` - Create a new assembly

## Requirements

- Python 3.10+
- CadQuery (installed via conda)
- VS Code with CadQuery CAD extension
`,

    init: `# Package marker for Python imports
`
};

/**
 * Initialize a project based on template type
 */
export async function initializeProject(
    projectPath: string, 
    projectName: string,
    template: ProjectTemplate = 'standard'
): Promise<{ success: boolean; message: string; filesCreated: string[] }> {
    const filesCreated: string[] = [];
    
    try {
        switch (template) {
            case 'simple':
                return await initializeSimpleProject(projectPath, projectName);
            case 'standard':
                return await initializeStandardProject(projectPath, projectName);
            case 'full':
                return await initializeFullProject(projectPath, projectName);
            default:
                return await initializeStandardProject(projectPath, projectName);
        }
    } catch (error) {
        return { 
            success: false, 
            message: `Failed to create project: ${error}`,
            filesCreated: []
        };
    }
}

/**
 * Simple project - single design file
 */
async function initializeSimpleProject(
    projectPath: string,
    projectName: string
): Promise<{ success: boolean; message: string; filesCreated: string[] }> {
    const filesCreated: string[] = [];
    
    // Create exports folder
    const exportsDir = path.join(projectPath, 'exports');
    if (!fs.existsSync(exportsDir)) {
        fs.mkdirSync(exportsDir, { recursive: true });
    }
    
    // Create simple design.py
    const designContent = `"""
${projectName} - Simple CadQuery design.
"""
import cadquery as cq

# ─── Parameters ─────────────────────────────────────────────────
length = 100  # mm
width = 50    # mm
height = 20   # mm

# ─── Color (RGB 0-1) ────────────────────────────────────────────
color = (0.2, 0.6, 0.9)  # blue

# ─── Build Geometry ─────────────────────────────────────────────
result = (
    cq.Workplane("XY")
    .box(length, width, height)
)
`;
    fs.writeFileSync(path.join(projectPath, 'design.py'), designContent);
    filesCreated.push('design.py');
    
    // Create simple config
    const configContent = `"""
Shared parameters for ${projectName}.
"""
# Add your parameters here
`;
    fs.writeFileSync(path.join(projectPath, 'config.py'), configContent);
    filesCreated.push('config.py');
    
    // Create .gitignore
    fs.writeFileSync(path.join(projectPath, '.gitignore'), TEMPLATES.gitignore);
    filesCreated.push('.gitignore');
    
    // Git init
    await initGit(projectPath);
    
    return {
        success: true,
        message: `Created simple project: ${projectName}`,
        filesCreated
    };
}

/**
 * Standard project - multi-part assembly
 */
async function initializeStandardProject(
    projectPath: string,
    projectName: string
): Promise<{ success: boolean; message: string; filesCreated: string[] }> {
    const filesCreated: string[] = [];
    
    // Create folder structure
    const folders = ['parts', 'vendor_parts', 'exports'];
    for (const folder of folders) {
        const folderPath = path.join(projectPath, folder);
        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }
    }
    
    // Create __init__.py
    fs.writeFileSync(path.join(projectPath, 'parts', '__init__.py'), TEMPLATES.init);
    
    // Create main assembly.py
    const assemblyContent = `"""
${projectName} - Main assembly.
"""
import cadquery as cq
from config import COLORS

# Import parts
# from parts.base import build as make_base

def build():
    """Build the main assembly."""
    assy = cq.Assembly(name="${projectName}")
    
    # Placeholder - replace with your parts
    base = cq.Workplane("XY").box(100, 50, 10)
    assy.add(base, name="base", color=cq.Color(*COLORS['structural']))
    
    # TODO: Add your parts and constraints
    # assy.add(make_base(), name="base_plate")
    # assy.constrain("base?top", "part1?bottom", "Plane")
    
    if assy.constraints:
        assy.solve()
    return assy

# ─── Standalone Preview ─────────────────────────────────────────
result = build()
`;
    fs.writeFileSync(path.join(projectPath, 'assembly.py'), assemblyContent);
    filesCreated.push('assembly.py');
    
    // Create config.py
    fs.writeFileSync(path.join(projectPath, 'config.py'), TEMPLATES.config);
    filesCreated.push('config.py');
    
    // Create example part
    fs.writeFileSync(
        path.join(projectPath, 'parts', 'base.py'), 
        TEMPLATES.part('base')
    );
    filesCreated.push('parts/base.py');
    
    // Create .gitignore and README
    fs.writeFileSync(path.join(projectPath, '.gitignore'), TEMPLATES.gitignore);
    fs.writeFileSync(path.join(projectPath, 'README.md'), TEMPLATES.readme(projectName));
    filesCreated.push('.gitignore', 'README.md');
    
    // Git init
    await initGit(projectPath);
    
    return {
        success: true,
        message: `Created standard project: ${projectName}`,
        filesCreated
    };
}

/**
 * Full project - manufacturing-ready with tests, BOM, etc.
 */
async function initializeFullProject(
    projectPath: string,
    projectName: string
): Promise<{ success: boolean; message: string; filesCreated: string[] }> {
    const filesCreated: string[] = [];
    
    // Create folder structure
    const folders = [
        'parts',
        'assemblies',
        'vendor_parts',
        'exports',
        'tests',
        'docs',
        'docs/images'
    ];
    for (const folder of folders) {
        const folderPath = path.join(projectPath, folder);
        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }
    }
    
    // Create __init__.py files
    fs.writeFileSync(path.join(projectPath, 'parts', '__init__.py'), TEMPLATES.init);
    fs.writeFileSync(path.join(projectPath, 'assemblies', '__init__.py'), TEMPLATES.init);
    fs.writeFileSync(path.join(projectPath, 'tests', '__init__.py'), TEMPLATES.init);
    
    // Create .cadproject metadata
    fs.writeFileSync(
        path.join(projectPath, '.cadproject'), 
        TEMPLATES.cadproject(projectName)
    );
    filesCreated.push('.cadproject');
    
    // Create main assembly.py
    const assemblyContent = `"""
${projectName} - Main assembly.
Manufacturing-ready project with full structure.
"""
import cadquery as cq
from config import COLORS

# Import sub-assemblies
# from assemblies.base_assembly import build as make_base

def build():
    """Build the main assembly."""
    assy = cq.Assembly(name="${projectName}")
    
    # Placeholder - replace with your assemblies
    base = cq.Workplane("XY").box(100, 50, 10)
    assy.add(base, name="base", color=cq.Color(*COLORS['structural']))
    
    if assy.constraints:
        assy.solve()
    return assy

# ─── Standalone Preview ─────────────────────────────────────────
result = build()
`;
    fs.writeFileSync(path.join(projectPath, 'assembly.py'), assemblyContent);
    filesCreated.push('assembly.py');
    
    // Create config.py
    fs.writeFileSync(path.join(projectPath, 'config.py'), TEMPLATES.config);
    filesCreated.push('config.py');
    
    // Create example part with drawings folder
    const basePartDir = path.join(projectPath, 'parts', 'base');
    fs.mkdirSync(basePartDir, { recursive: true });
    fs.mkdirSync(path.join(basePartDir, 'drawings'), { recursive: true });
    fs.writeFileSync(path.join(basePartDir, 'part.py'), TEMPLATES.part('base'));
    filesCreated.push('parts/base/part.py');
    
    // Create example sub-assembly
    const subAssyDir = path.join(projectPath, 'assemblies', 'base_assembly');
    fs.mkdirSync(subAssyDir, { recursive: true });
    fs.writeFileSync(
        path.join(subAssyDir, 'assembly.py'), 
        TEMPLATES.assembly('base_assembly')
    );
    filesCreated.push('assemblies/base_assembly/assembly.py');
    
    // Create vendor_parts catalog
    fs.writeFileSync(
        path.join(projectPath, 'vendor_parts', 'catalog.json'),
        TEMPLATES.catalog
    );
    filesCreated.push('vendor_parts/catalog.json');
    
    // Create BOM template
    fs.writeFileSync(path.join(projectPath, 'exports', 'bom.csv'), TEMPLATES.bom);
    filesCreated.push('exports/bom.csv');
    
    // Create tests
    fs.writeFileSync(
        path.join(projectPath, 'tests', 'test_assembly.py'),
        TEMPLATES.testAssembly
    );
    filesCreated.push('tests/test_assembly.py');
    
    // Create docs
    const docsContent = `# ${projectName} Assembly Instructions

## Parts List
See \`exports/bom.csv\` for full bill of materials.

## Assembly Steps
1. Start with the base
2. Add sub-assemblies
3. Verify constraints

## Notes
Add your assembly notes here.
`;
    fs.writeFileSync(
        path.join(projectPath, 'docs', 'assembly_instructions.md'),
        docsContent
    );
    filesCreated.push('docs/assembly_instructions.md');
    
    // Create .gitignore and README
    fs.writeFileSync(path.join(projectPath, '.gitignore'), TEMPLATES.gitignore);
    fs.writeFileSync(path.join(projectPath, 'README.md'), TEMPLATES.readme(projectName));
    filesCreated.push('.gitignore', 'README.md');
    
    // Git init
    await initGit(projectPath);
    
    return {
        success: true,
        message: `Created full project: ${projectName}`,
        filesCreated
    };
}

/**
 * Initialize git repository
 */
async function initGit(projectPath: string): Promise<void> {
    const { exec } = require('child_process');
    await new Promise<void>((resolve) => {
        exec('git init', { cwd: projectPath }, () => {
            exec('git add -A && git commit -m "Initial project setup"', 
                { cwd: projectPath }, 
                () => resolve()
            );
        });
    });
}

/**
 * Initialize a new assembly project (legacy - redirects to standard)
 */
export async function initializeAssemblyProject(
    projectPath: string, 
    projectName: string
): Promise<{ success: boolean; message: string }> {
    const result = await initializeProject(projectPath, projectName, 'standard');
    return { success: result.success, message: result.message };
}

/**
 * Create a new part file
 */
export function createPartFile(
    workspacePath: string, 
    partName: string
): { success: boolean; filePath?: string; message: string } {
    try {
        const partsDir = path.join(workspacePath, 'parts');
        
        // Create parts folder if it doesn't exist
        if (!fs.existsSync(partsDir)) {
            fs.mkdirSync(partsDir, { recursive: true });
            fs.writeFileSync(path.join(partsDir, '__init__.py'), TEMPLATES.init);
        }

        // Sanitize part name
        const safeName = partName.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
        const filePath = path.join(partsDir, `${safeName}.py`);

        // Check if file already exists
        if (fs.existsSync(filePath)) {
            return { 
                success: false, 
                message: `Part '${safeName}' already exists` 
            };
        }

        // Create file
        fs.writeFileSync(filePath, TEMPLATES.part(safeName));

        return { 
            success: true, 
            filePath, 
            message: `Created part: parts/${safeName}.py` 
        };

    } catch (error) {
        return { 
            success: false, 
            message: `Failed to create part: ${error}` 
        };
    }
}

/**
 * Create a new assembly file
 */
export function createAssemblyFile(
    workspacePath: string, 
    assemblyName: string
): { success: boolean; filePath?: string; message: string } {
    try {
        const assembliesDir = path.join(workspacePath, 'assemblies');
        
        // Create assemblies folder if it doesn't exist
        if (!fs.existsSync(assembliesDir)) {
            fs.mkdirSync(assembliesDir, { recursive: true });
            fs.writeFileSync(path.join(assembliesDir, '__init__.py'), TEMPLATES.init);
        }

        // Sanitize assembly name
        const safeName = assemblyName.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
        const filePath = path.join(assembliesDir, `${safeName}.py`);

        // Check if file already exists
        if (fs.existsSync(filePath)) {
            return { 
                success: false, 
                message: `Assembly '${safeName}' already exists` 
            };
        }

        // Create file
        fs.writeFileSync(filePath, TEMPLATES.assembly(safeName));

        return { 
            success: true, 
            filePath, 
            message: `Created assembly: assemblies/${safeName}.py` 
        };

    } catch (error) {
        return { 
            success: false, 
            message: `Failed to create assembly: ${error}` 
        };
    }
}

/**
 * Detect if workspace is an assembly project
 */
export function isAssemblyProject(workspacePath: string): boolean {
    const hasPartsFolder = fs.existsSync(path.join(workspacePath, 'parts'));
    const hasAssembliesFolder = fs.existsSync(path.join(workspacePath, 'assemblies'));
    const hasMainPy = fs.existsSync(path.join(workspacePath, 'main.py'));
    const hasConfig = fs.existsSync(path.join(workspacePath, 'config.py'));

    return (hasPartsFolder || hasAssembliesFolder) && (hasMainPy || hasConfig);
}

/**
 * Create a sub-assembly folder with its own assembly.py and parts
 */
export function createSubAssemblyFolder(
    parentPath: string,
    subAssemblyName: string,
    partNames: string[] = []
): { success: boolean; folderPath?: string; message: string; filesCreated: string[] } {
    const filesCreated: string[] = [];
    
    try {
        // Sanitize name
        const safeName = subAssemblyName.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
        const folderPath = path.join(parentPath, safeName);
        
        // Create the sub-assembly folder
        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }
        
        // Create __init__.py for Python imports
        fs.writeFileSync(path.join(folderPath, '__init__.py'), TEMPLATES.init);
        filesCreated.push('__init__.py');
        
        // Create assembly.py for this sub-assembly
        const subAssemblyContent = `"""
${safeName} sub-assembly.
"""
import cadquery as cq

# Import parts from this sub-assembly folder
# from .part_name import build as build_part_name


def build():
    """
    Build the ${safeName} sub-assembly.
    
    Returns:
        cq.Assembly: The assembled sub-system
    """
    assy = cq.Assembly(name="${safeName}")
    
    # TODO: Add parts to this assembly
    # Example:
    # part = build_part_name()
    # assy.add(part, name="part_name", color=cq.Color(0.7, 0.7, 0.7))
    
    # For now, return a placeholder box
    placeholder = cq.Workplane("XY").box(50, 50, 10)
    assy.add(placeholder, name="placeholder", color=cq.Color(0.5, 0.5, 0.5))
    
    return assy


# Standalone preview
if __name__ == "__main__" or __name__ == "cq_viewer":
    result = build()
`;
        fs.writeFileSync(path.join(folderPath, 'assembly.py'), subAssemblyContent);
        filesCreated.push('assembly.py');
        
        // Create requested part files
        for (const partName of partNames) {
            const safePartName = partName.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
            fs.writeFileSync(path.join(folderPath, `${safePartName}.py`), TEMPLATES.part(safePartName));
            filesCreated.push(`${safePartName}.py`);
        }
        
        return {
            success: true,
            folderPath,
            message: `Created sub-assembly: ${safeName}/`,
            filesCreated
        };
        
    } catch (error) {
        return {
            success: false,
            message: `Failed to create sub-assembly: ${error}`,
            filesCreated: []
        };
    }
}

/**
 * Scaffold a complete project tree from a structure definition
 */
export async function scaffoldProjectTree(
    projectPath: string,
    projectName: string,
    subAssemblies: { name: string; parts: string[] }[]
): Promise<{ success: boolean; message: string; filesCreated: string[] }> {
    const allFilesCreated: string[] = [];
    
    try {
        // First create the base project
        const projectResult = await initializeProject(projectPath, projectName, 'standard');
        if (!projectResult.success) {
            return projectResult;
        }
        allFilesCreated.push(...projectResult.filesCreated);
        
        // Now create each sub-assembly folder
        for (const subAssy of subAssemblies) {
            const result = createSubAssemblyFolder(projectPath, subAssy.name, subAssy.parts);
            if (result.success) {
                allFilesCreated.push(`${subAssy.name}/`);
                for (const file of result.filesCreated) {
                    allFilesCreated.push(`${subAssy.name}/${file}`);
                }
            }
        }
        
        // Update the main assembly.py to import sub-assemblies
        const mainAssemblyPath = path.join(projectPath, 'assembly.py');
        if (fs.existsSync(mainAssemblyPath)) {
            // Generate correct import statements
            const imports = subAssemblies.map(s => {
                const safeName = s.name.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
                return `from .${safeName}.assembly import build as build_${safeName}`;
            }).join('\n');
            
            // Generate correct usage code
            const additions = subAssemblies.map(s => {
                const safeName = s.name.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
                return `    # Add ${safeName} sub-assembly\n    # ${safeName}_assy = build_${safeName}()\n    # assy.add(${safeName}_assy, name="${safeName}", color=cq.Color(0.7, 0.7, 0.7))`;
            }).join('\n\n');
            
            const updatedContent = `"""
${projectName} - Main Assembly
Auto-generated with sub-assembly structure.
"""
import cadquery as cq

# Sub-assembly imports
${imports}


def build():
    """
    Build the complete ${projectName} assembly.
    
    Uncomment the lines below to add each sub-assembly:
    """
    assy = cq.Assembly(name="${projectName}")
    
${additions}
    
    # Add a placeholder geometry until sub-assemblies are implemented
    placeholder = cq.Workplane("XY").box(100, 100, 10)
    assy.add(placeholder, name="placeholder", color=cq.Color(0.8, 0.8, 0.8))
    
    return assy


# Standalone preview
if __name__ == "__main__" or __name__ == "cq_viewer":
    result = build()
`;
            fs.writeFileSync(mainAssemblyPath, updatedContent);
        }
        
        return {
            success: true,
            message: `Scaffolded ${projectName} with ${subAssemblies.length} sub-assemblies`,
            filesCreated: allFilesCreated
        };
        
    } catch (error) {
        return {
            success: false,
            message: `Failed to scaffold project: ${error}`,
            filesCreated: []
        };
    }
}

