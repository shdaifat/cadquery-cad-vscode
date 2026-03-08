# CadQuery CAD — AI-Powered 3D Design in VS Code

<p align="center"><em>"In the beginning was the Word… and the Word became form."</em></p>

> Speak your design into existence. Type what you want in plain English, get parametric CadQuery code with a live 3D preview — all inside VS Code.

![VS Code](https://img.shields.io/badge/VS%20Code-1.90+-blue)
![CadQuery](https://img.shields.io/badge/CadQuery-2.x-green)
![License](https://img.shields.io/badge/license-MIT-brightgreen)

---

<p align="center">
  <img src="docs/images/cad-designer-preview.png" alt="CadQuery CAD Designer — code editor, 3D preview, and AI chat working together" width="100%">
</p>

<p align="center"><em>Write <code>@cad add holes</code> in chat → AI modifies your CadQuery code → 3D preview updates instantly</em></p>

---

## What It Does

**CadQuery CAD** turns VS Code into a parametric 3D CAD environment powered by AI:

1. **You describe** what you want in plain English (`@cad` in the chat panel)
2. **AI generates** production-ready CadQuery Python code with documented assumptions
3. **3D preview** renders your model in an interactive Three.js viewer
4. **You iterate** — click faces, add holes, fillet edges, all through natural language

<table>
<tr>
<td width="50%">

**AI Chat Panel** — type `@cad add holes` and the AI modifies your code, updates the model, and shows contextual actions like *Add hole* and *Fillet edges*.

</td>
<td width="50%">

<img src="docs/images/chat-panel.png" alt="AI Chat Panel with contextual actions" width="100%">

</td>
</tr>
</table>

### Key Features

| | Feature | Description |
|---|---|---|
| 💬 | **Natural Language → 3D** | Describe parts in plain English, get parametric CadQuery code |
| 🖱️ | **Click-to-Select** | Click any face/edge in the 3D viewer — the AI knows what you selected |
| 🔧 | **Contextual Actions** | One-click buttons: *Add hole*, *Fillet edges*, *Export* |
| 🏗️ | **Assembly-First** | Every project uses `assembly.py` + `parts/` folder structure |
| 📐 | **Smart Scaffolding** | `/scaffold` creates multi-assembly project hierarchies |
| 🎯 | **Confidence System** | AI proceeds with documented assumptions instead of endless questions |
| 📦 | **Export** | STEP, STL, GLTF output for manufacturing and visualization |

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

### Install & Run

```bash
git clone https://github.com/shdaifat/cadquery-cad-vscode.git
cd cadquery-cad-vscode
npm install
npm run compile
```

Press **F5** to launch the Extension Development Host, then type `@cad` in the chat panel.

### Try It

```
@cad Create a mounting bracket 50x30x3mm with 4 M3 holes
@cad Add fillets to the vertical edges
@cad /export step
```

## How It Works

```
 ┌─────────────┐      ┌──────────────────┐      ┌─────────────────┐
 │  You type    │ ──── │  @cad chat       │ ──── │  GitHub Copilot │
 │  "@cad ..."  │      │  participant     │      │  LLM + SKILL.md │
 └─────────────┘      └──────────────────┘      └────────┬────────┘
                                                          │
                                               Generates CadQuery code
                                                          │
                                                          ▼
 ┌─────────────┐      ┌──────────────────┐      ┌─────────────────┐
 │  Three.js    │ ◀─── │  GLTF model      │ ◀─── │  conda run      │
 │  3D Viewer   │      │  output          │      │  generate_model  │
 └─────────────┘      └──────────────────┘      └─────────────────┘
```

The AI uses a **confidence-driven action** system — instead of asking endless questions, it proceeds with documented engineering assumptions:

- **95%+** → Precise implementation
- **70-94%** → Code with `# ASSUMPTION:` comments
- **<70%** → Asks 1-2 critical questions OR proceeds with heavy documentation

## Assembly Structure

Every project follows this convention:

```
my_project/
├── assembly.py         # Top-level assembly (imports & positions parts)
├── config.py           # Shared dimensions, colors, tolerances
├── parts/
│   ├── __init__.py
│   ├── base.py         # build() → cq.Workplane
│   └── bracket.py      # build() → cq.Workplane
└── exports/            # Generated STEP/STL/GLTF files
```

## Chat Commands

| Command | Description |
|---------|-------------|
| `@cad <prompt>` | Generate or modify a 3D part from natural language |
| `@cad /new <name>` | Create a new project with assembly structure |
| `@cad /scaffold <name> <parts...>` | Create multi-assembly project hierarchy |
| `@cad /new-part <name>` | Add a new part file to current project |
| `@cad /preview` | Open the 3D preview panel |
| `@cad /export <format>` | Export to STEP, STL, or GLTF |

## Example: Bicycle Assembly

A complete multi-part assembly demonstrating the workflow:

```
@cad Create a bicycle with frame, wheels, seat, and handlebars
```

```
examples/bicycle/
├── assembly.py          # Imports all parts, positions & constraints
├── config.py            # Colors and shared dimensions
└── parts/
    ├── frame.py         # Diamond frame from tubes
    ├── wheel.py         # Rim + hub + spokes + tire
    ├── seat.py          # Saddle with seat post
    └── handlebars.py    # Drop bars with stem
```

Each part is a self-contained module with a `build()` function:

```python
def build(radius=340, width=25):
    rim = cq.Workplane("XY").circle(radius).circle(radius - 8).extrude(width)
    hub = cq.Workplane("XY").circle(25).extrude(40)
    # ...
    return rim.union(hub).union(spokes).union(tire)
```

The main `assembly.py` imports and positions them:

```python
assy = cq.Assembly(name="bicycle")
assy.add(make_frame(),  name="frame",       color=cq.Color(0.3, 0.3, 0.3))
assy.add(make_wheel(),  name="rear_wheel",  loc=cq.Location((-400, 0, 0)))
assy.add(make_wheel(),  name="front_wheel", loc=cq.Location((500, 0, 0)))
assy.add(make_seat(),   name="seat",        loc=cq.Location((0, 0, 520)))
```

> See the full example in [`examples/bicycle/`](examples/bicycle/)

## Project Structure

```
src/
├── extension.ts               # Chat participant & command handling
├── pythonExecutor.ts           # Conda/CadQuery execution bridge
├── ai/PatternIndexer.ts        # CadQuery pattern matching
├── assembly/
│   ├── AssemblyTreeProvider.ts  # Explorer tree view
│   └── projectInitializer.ts   # Project scaffolding
└── preview/PreviewPanel.ts     # Three.js 3D viewer

scripts/
├── generate_model.py           # CadQuery → GLTF export
├── templates/                  # Python code templates
└── skills/                     # AI skill definitions
```

## Development

```bash
npm install          # Install dependencies
npm run compile      # Build TypeScript
npm run watch        # Watch mode for development
```

Press **F5** in VS Code to launch the Extension Development Host.

## Documentation

- [Architecture Overview](docs/ARCHITECTURE/DATA_FLOW.md)
- [Agent Skills Design](docs/ARCHITECTURE/AGENT_SKILLS.md)
- [MVP Plan](docs/PLANNING/MVP_PLAN.md)
- [Roadmap](docs/PLANNING/ROADMAP.md)

## License

[MIT](LICENSE)
