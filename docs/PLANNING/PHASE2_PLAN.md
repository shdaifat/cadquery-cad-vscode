# Phase 2 Plan - Smart Selection & Bi-Directional Editing

## Overview

**Phase 2 (2-3 weeks after MVP)** deepens the AI-CAD integration with **smart selection** (faces, edges, features), **code-model sync**, and **dimension awareness**.

---

## 🎯 The Goal: True Bi-Directional Editing

```
┌──────────────────────────────────────────────────────────────┐
│                    CODE ↔ MODEL SYNC                         │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  Edit Code              ──────────────►    Model Updates     │
│  .box(100, 50, 20)      instant rebuild    [3D preview]      │
│       ↑                                         │            │
│       │                                         │            │
│       │         ◄──────────────────────         ▼            │
│  Code Updates           selection context   Click Part       │
│  AI modifies line 42    + AI inference     [in viewer]       │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## Phase 2: Smart Selection (2-3 weeks)

### Features

| Feature | Description | Priority |
|---------|-------------|----------|
| **Face/Edge Selection** | Click specific faces, not just whole parts | P0 |
| **Dimension Extraction** | Parse `width=50` from code, show in context | P0 |
| **Selection → AI Context** | "Selected: top face of bracket (50×30mm)" | P0 |
| **Code Highlighting** | Click part → highlight relevant code lines | P1 |
| **Dimension Handles** | Show bbox handles, drag to resize (stretch) | P2 |
| **Image-to-3D** | Upload sketch → generate starting code | P2 |

### Selection Context Flow

```
1. User clicks face in viewer
   │
   ▼
2. three-cad-viewer.pick() fires
   → path: "/assembly/bracket"
   → faceIndex: 3
   │
   ▼
3. Extension resolves context:
   → file: parts/bracket.py
   → line: 15 (.faces(">Z"))
   → dimensions: 50mm × 30mm
   → tagged as: "top"
   │
   ▼
4. Context passed to Copilot:
   "User selected: bracket's top face (50×30mm, line 15)"
   │
   ▼
5. User prompts: "Add 4 mounting holes"
   │
   ▼
6. AI generates code targeting THAT face:
   .faces(">Z").workplane()
   .rect(40, 20, forConstruction=True)
   .vertices().hole(4)
```

### Dimension Awareness

**Parse dimensions from code:**
```python
# AI extracts: width=100, height=50, depth=20
result = cq.Workplane("XY").box(100, 50, 20)
```

**Show in selection context:**
```
Selected: main body
├── Type: box
├── Dimensions: 100 × 50 × 20 mm
├── File: parts/bracket.py:12
└── Parameters: width, height, depth
```

**Enable smart modifications:**
> User: "Make it twice as tall"
> AI: *finds `50` in `.box(100, 50, 20)`, changes to `100`*

---

## Code-Model Mapping

### Part Name → Code Location

```python
# parts/bracket.py
def build():
    bracket = (
        cq.Workplane("XY")
        .box(50, 30, 5)              # ← line 4: main body
        .faces(">Z").tag("top")      # ← line 5: tagged face
        .faces(">Z").workplane()
        .hole(10)                    # ← line 7: center hole
    )
    return bracket
```

**Mapping table:**
| Part Path | File | Line | Feature |
|-----------|------|------|---------|
| `/bracket` | bracket.py | 4 | box (main body) |
| `/bracket?top` | bracket.py | 5 | face tag |
| `/bracket/hole_1` | bracket.py | 7 | hole |

### AST-Based Parsing

```typescript
// Parse Python code to extract:
interface CADFeature {
  name: string;           // "hole_1"
  type: "box" | "hole" | "fillet" | ...;
  line: number;           // 7
  dimensions?: number[];  // [10] for hole diameter
  tag?: string;           // "top" if tagged
}
```

---

## Dimension Handles (Stretch Goal)

```
┌─────────────────────────────────────────┐
│                                         │
│    ○───────────────────○                │
│    │                   │   ← drag to    │
│    │    [bracket]      │     resize     │
│    │                   │                │
│    ○───────────────────○                │
│              │                          │
│              ▼                          │
│    "Height changed: 50 → 75mm"          │
│    AI updates code: .box(100, 75, 20)   │
│                                         │
└─────────────────────────────────────────┘
```

**Implementation:**
1. Show bounding box handles on selected part
2. Track drag delta (e.g., +25mm on Y axis)
3. AI infers: "User wants to change height from 50 to 75"
4. AI finds parameter in code, modifies it
5. Rebuild and re-render

---

## Image-to-3D (Copilot Vision)

```
1. User: "Generate 3D from this sketch"
   → Uploads image

2. Copilot Vision analyzes:
   → "I see a bracket with 4 holes, ~100mm wide"

3. AI generates starting code:
   → CadQuery code with approximate dimensions

4. User refines with selection + prompts:
   → "Make these holes 5mm"
   → "Add fillets to all edges"
```

**Accuracy expectations:**
| Input | Accuracy | Refinement needed |
|-------|----------|-------------------|
| Technical drawing | 80-90% | Minor |
| Photo of part | 50-70% | Moderate |
| Hand sketch | 40-60% | Significant |

---

## Success Criteria

| Metric | Target |
|--------|--------|
| Click-to-context latency | <200ms |
| Dimension extraction accuracy | >90% |
| Code-to-model sync | <500ms rebuild |
| Face selection precision | Works on 95% of models |


---

## Claude Vision API Specifications

### Supported Formats
- JPEG, PNG, GIF, WebP
- Up to 8000×8000 px (recommend ≤1092×1092 for efficiency)

### Accuracy by Input Type

| Task | Accuracy | Notes |
|------|----------|-------|
| Clear technical drawings | 80-90% | With labeled dimensions |
| Isometric/orthographic sketches | 70-85% | Professional quality |
| Hand-drawn sketches | 60-75% | Depends on line clarity |
| Photos of objects | 40-60% | Limited spatial reasoning |

### Cost & Performance

- **Pricing:** ~$0.004 per 1000×1000 px image (Claude Sonnet 4.5)
- **Processing time:** ~2-3 seconds per image
- **Request limits:** Up to 100 images per API request

---

## Workflow: Auto-Extract + Refinement

```
1. User uploads image/sketch
  ↓
2. Claude analyzes → extracts JSON (dimensions, shapes, constraints)
  ↓
3. System shows confidence scores for each parameter
  ↓
4. User confirms or refines uncertain values in UI
  ↓
5. Generate parametric CadQuery code
  ↓
6. Render 3D preview
  ↓
7. User can edit code directly if needed or regenerate
```

### Why Refinement Loop?

- Handles missing dimensions (user provides scale reference)
- Clarifies ambiguous geometry
- Manages user expectations (Claude is 70-80% accurate, not 100%)
- Builds trust with transparent confidence scores

---

## UI Changes for Phase 2

### Image Upload Panel
- Drag-and-drop area for image upload
- File browser integration
- Image preview with overlay grid/guides

### Parameter Refinement Interface
- Table showing extracted parameters:
  - Dimension name, extracted value, confidence score (%), allow edit
- Color-code by confidence:
  - Green (>85%): High confidence
  - Yellow (70-85%): Medium confidence
  - Red (<70%): Low confidence, requires review
- "Refine" button to regenerate model after edits

### Multi-Image Analysis
- Support orthogonal views (front, side, top)
- Combine insights from multiple images
- Show which image each dimension came from

---

## Dependencies (Phase 2 Only)

### Required for Phase 2 Features

- **Claude Vision API Key** - Anthropic subscription (pay-as-you-go)
- **API Cost** - ~$0.004 per 1000x1000px image
- **Estimated monthly cost** - $5-30 (depends on sketch upload volume)
- **Note:** Users who don't need image analysis can skip Phase 2 entirely

### Phase 1 Dependencies (Still Required)

- Node.js 18+
- Python 3.10+
- VS Code 1.90+
- GitHub Copilot subscription

---

## Implementation Tasks

1. Create image upload component
2. Add image preview and display in WebView
3. Implement Claude vision API call with error handling
4. Parse returned JSON and extract parameters
5. Build refinement UI with confidence scores
6. Integrate with existing parametric pipeline
7. Add unit tests for image analysis
8. Create example images for testing

---

## Success Criteria

- Upload and analyze technical drawing in <5 seconds
- Extract >70% of visible dimensions correctly
- Confidence scores within ±15% of actual accuracy
- User can refine parameters without errors
- Regenerated 3D model matches original drawing

---

## Known Limitations

| Limitation | Workaround |
|-----------|-----------|
| Missing scale reference in photo | User provides reference object dimension |
| Ambiguous geometry from single view | Support multi-image upload |
| Hand-drawn lines with poor quality | Recommend clear technical drawings |
| Complex constraints (tangent, parallel) | Show as notes; user refines manually |
