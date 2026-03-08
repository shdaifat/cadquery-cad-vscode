# CadQuery CAD — AI-Powered 3D Design in VS Code

Design 3D models using natural language. Type what you want, get parametric CadQuery code with a live 3D preview — all inside VS Code.

![VS Code](https://img.shields.io/badge/VS%20Code-1.90+-blue)
![CadQuery](https://img.shields.io/badge/CadQuery-2.x-green)
![License](https://img.shields.io/badge/license-MIT-brightgreen)

## Features

- **Natural language to 3D** — Describe a part in plain English via `@cad` chat, get CadQuery Python code
- **Live 3D preview** — Interactive Three.js viewer with rotation, zoom, and click-to-select
- **Assembly-first architecture** — Every project uses `assembly.py` + `parts/` folder structure
- **Multi-assembly scaffolding** — `/scaffold` command creates complex project hierarchies
- **AI confidence system** — Generates code with documented assumptions instead of endless questions
- **Assembly tree view** — Explorer panel showing your project's part hierarchy
- **CadQuery export** — STEP, STL, GLTF output for manufacturing and visualization

## Quick Start

### Prerequisites

1. **VS Code** 1.90+
2. **GitHub Copilot** extension (for `@cad` chat participant)
3. **Python + CadQuery** in a conda environment:

```bash
conda create -n cadquery python=3.10
conda activate cadquery
conda install -c cadquery cadquery
pip install cadquery-ocp
```

### Installation

1. Clone this repository
2. Open in VS Code
3. Run `npm install` then `npm run compile`
4. Press `F5` to launch the Extension Development Host
5. In the new VS Code window, open the chat panel and type `@cad`

### Usage

```
@cad Create a mounting bracket with 4 M3 holes
@cad /new my_project
@cad /scaffold robot_arm base shoulder elbow gripper
@cad /preview
@cad /export step
```

## Project Structure

```
src/
├── extension.ts              # Main extension entry point & chat handler
├── pythonExecutor.ts          # Conda/CadQuery code execution
├── ai/
│   └── PatternIndexer.ts     # Pattern matching for CadQuery snippets
├── assembly/
│   ├── AssemblyTreeProvider.ts  # Explorer tree view
│   └── projectInitializer.ts   # Project scaffolding templates
└── preview/
    └── PreviewPanel.ts        # Three.js 3D viewer WebView

scripts/
├── generate_model.py          # CadQuery → GLTF export bridge
└── templates/                 # Python project templates

.github/skills/                # AI Agent Skills (SKILL.md files)
├── cad-planner/              # Planning & confidence system
├── cad-code-generation/      # CadQuery code generation rules
├── assembly-constraints/     # Assembly constraint patterns
└── design-versioning/        # Git workflow for designs

docs/                          # Architecture & planning docs
```

## How It Works

```
User prompt → @cad chat participant → GitHub Copilot LLM
                                          ↓
                              AI reads SKILL.md files
                              (planning + code generation rules)
                                          ↓
                              Generates CadQuery Python code
                                          ↓
                    conda run python generate_model.py
                              (CadQuery → GLTF)
                                          ↓
                         Three.js WebView renders 3D model
```

The AI uses a **confidence-driven action** system:
- **95%+** → Precise code, minimal comments
- **70-94%** → Code with documented `# ASSUMPTION:` comments
- **<70%** → Asks 1-2 critical questions OR proceeds with heavy documentation

## Assembly Structure

Every project follows this convention:

```
my_project/
├── assembly.py         # Top-level assembly (imports parts)
├── config.py           # Shared colors, dimensions
├── parts/
│   ├── __init__.py
│   ├── base.py         # Individual part files
│   └── bracket.py
└── exports/            # Generated STEP/STL/GLTF files
```

## Chat Commands

| Command | Description |
|---------|-------------|
| `@cad <prompt>` | Generate/modify a 3D part from description |
| `@cad /new <name>` | Create a new project with assembly structure |
| `@cad /new-project <name>` | Create a modular assembly project |
| `@cad /scaffold <name> <sub1> <sub2> ...` | Create multi-assembly project |
| `@cad /new-part <name>` | Add a new part file |
| `@cad /preview` | Open the 3D preview panel |
| `@cad /export <format>` | Export to STEP/STL/GLTF |

## Development

```bash
# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Watch mode
npm run watch

# Launch extension (F5 in VS Code)
# Opens Extension Development Host
```

## Documentation

See [docs/](docs/) for detailed architecture and planning documentation:
- [Architecture Overview](docs/ARCHITECTURE/DATA_FLOW.md)
- [Agent Skills Design](docs/ARCHITECTURE/AGENT_SKILLS.md)
- [MVP Plan](docs/PLANNING/MVP_PLAN.md)
- [Roadmap](docs/PLANNING/ROADMAP.md)

## License

MIT
