# 3D Manipulation Features

## Overview

Minimal interactive 3D editing capabilities inspired by Microsoft 3D Builder, enabling users to rotate, zoom, measure, and inspect their generated models in real-time.

---

## Core Features

### 1. Rotation Control

**Mouse Interaction:**
- **Left-click + drag:** Rotate around center point (orbit)
- **Right-click + drag / Middle-mouse drag:** Pan viewport
- **Scroll wheel:** Zoom in/out

**Keyboard Shortcuts:**
- **R:** Toggle rotation mode
- **Arrow keys:** Fine-tune rotation (when in rotation mode)
- **+ / -:** Zoom in/out

**Implementation:**
- Use Three.js `OrbitControls` for standard camera behavior
- Center of rotation: model's bounding box center
- Smooth animation/easing for user comfort

---

### 2. Reset View

**Action:** Reset camera to default isometric view

**Behavior:**
- Restores camera to fixed isometric angle (e.g., 45°, 45°, 30° from model center)
- Auto-fits model to viewport
- Smooth animation (0.5 seconds)

**Button:** "⊙" in top toolbar
**Shortcut:** Home key

---

### 3. Fit All

**Action:** Auto-zoom to fit entire model in viewport

**Behavior:**
- Calculates model's bounding box
- Positions camera to view entire geometry
- Preserves current rotation angle
- Useful when model is too large/small

**Button:** "⊡" in top toolbar
**Shortcut:** F key

---

### 4. Measurement Tool

**Workflow:**
1. User clicks "Measure" button (⧱) or presses M
2. Enters measurement mode (indicator shows in UI)
3. **First click:** Places marker point #1 (shown as sphere)
4. **Second click:** Places marker point #2 + draws line between them
5. **Display:** Shows distance with unit (e.g., "127.4mm")
6. Measurement persists on screen until:
   - User clicks "Clear Measurements" button
   - Mode is deactivated (press M again)
   - New model is loaded

**Visual Elements:**
- Measurement points: Small colored spheres (red/green for 1st/2nd)
- Connection line: Contrasting color, slightly thicker
- Dimension text: 3D positioned near line midpoint
- Unit label: Automatically included (mm, cm, inches, etc.)

**Additional Measurements:**
- User can place multiple measurement pairs before clearing
- Each measurement is independent
- Save measurements to clipboard (copy button)

**Implementation:**
```typescript
// Pseudocode
class MeasurementTool {
  enabled: boolean = false;
  points: Vector3[] = [];
  
  onClick(raycasterHit: Vector3) {
    this.points.push(raycasterHit);
    
    if (this.points.length === 2) {
      const distance = this.points[0].distanceTo(this.points[1]);
      this.displayMeasurement(distance);
      this.points = []; // Reset for next measurement
    }
  }
}
```

---

### 5. Transform Gizmo & Intent Generation (Phase 2 - Future)

> **Note:** This feature is deferred to Phase 2 to keep MVP focused on core workflows.

**Purpose:** Allows direct manipulation of objects in 3D space, but instead of complex code parsing, it generates natural language prompts for Copilot to execute.

**Features:**
- **Transform Handles:** Standard Three.js Gizmo (Translate, Rotate, Scale) attached to the active object.
- **Manipulation:** User drags handles to modify the visual model.
- **Intent Generation:**
  - When user releases a handle, the WebView calculates the delta.
  - Generates a JSON "Intent Object":
    ```json
    {
      "type": "transform",
      "action": "rotate",
      "axis": "Z",
      "value": 45,
      "unit": "degrees",
      "description": "Rotate the model 45 degrees around the Z axis"
    }
    ```
- **Execution:**
  - This description is sent to the Chat Interface.
  - Copilot uses the `cad-code-generation` Skill to update the actual Python code.

**Why this approach?**
- Avoids complex bidirectional binding (GUI sliders ↔ Python variables).
- Leverage's Copilot's ability to understand "Rotate 45 degrees" and apply it to the correct line of code.
- Keeps the Python code files as the single source of truth.

**Deferred Reason:** Latency concerns (2-5 second delay for Copilot API + Python re-execution). Phase 2 will address with optimized parameter extraction.


---

### 6. Toolbar

**Top Toolbar Layout:**

```
[⟲] [⊙] [⊡] [⧱] [↓] [⚙]
 R   Home F   M   E   S
```

| Icon | Action | Shortcut | Mode |
|------|--------|----------|------|
| ⟲ | **Rotate** (toggle rotation mode) | R | Momentary |
| ⊙ | **Reset View** (isometric + fit) | Home | Instant |
| ⊡ | **Fit All** (zoom to fit) | F | Instant |
| ⧱ | **Measure** (toggle measurement mode) | M | Toggle |
| ↓ | **Export** (menu: STEP, STL, GLTF, PNG) | E | Menu |
| ⚙ | **Settings** (lighting, grid, help) | S | Menu |

**Styling:**
- Dark background (matches VS Code theme)
- Icons with hover tooltips (show shortcut)
- Active button highlight (e.g., measure mode shows pressed state)
- Disabled buttons grayed out when mode doesn't apply

---

### 6. Status Bar (Bottom)

**Contents:**

```
◎ X: 19.44  Y: -44.71  Z: 23.8 mm  │  Triangles: 45,231  │  Size: 2.4MB
```

**Real-Time Updates:**
- **Mouse coordinates:** X, Y, Z position under cursor (updated on hover)
- **Unit:** Display model unit (mm, cm, inches, etc.)
- **Triangle count:** Polygon count for performance monitoring
- **File size:** Model file size
- **Selection info:** If a face/edge selected, show its properties
- **Measurement result:** Current measurement distance (if active)

**Implementation:**
- Raycasting on mousemove to get 3D coordinates
- Count triangles from loaded geometry
- Display relevant context based on active tool

---

### 7. Settings Panel (Advanced Options)

**Accessible via:** ⚙ button or S key

**Options:**
- **Lighting Mode:**
  - Day (bright, neutral)
  - Night (dark background, bright model)
  - Studio (professional 3-light setup)
- **Grid Display:**
  - Show/hide background grid
  - Grid size (mm, cm, inches)
  - Grid opacity
- **Background Color:**
  - Light gray, dark gray, custom
- **Model Appearance:**
  - Shading: Solid, wireframe, points
  - Transparency slider
  - Highlight edges (enhance visibility)
- **Performance:**
  - Polygon decimation for large models (optional)
  - FPS counter display (debug mode)
- **Help:**
  - Show keyboard shortcuts
  - Tutorial tooltips
  - Link to documentation

---

## Interaction Modes

### Mode 1: Rotation (Default)

**Behavior:**
- Left-click + drag = rotate
- Right-click + drag = pan
- Scroll = zoom
- Double-click = focus on clicked element

**Cursor:** Rotate icon (circular arrow)

### Mode 2: Measurement

**Behavior:**
- Left-click = place measurement point
- Right-click = abort current measurement
- Scroll = zoom (still available)
- Esc = exit measurement mode

**Cursor:** Crosshair

### Mode 3: Selection (Future - Phase 2)

**Behavior:**
- Left-click = select face/edge
- Shift + click = multi-select
- Right-click = context menu (hide, isolate, properties)
- Delete = remove selected

**Cursor:** Pointer

---

## UI Layout (Complete WebView)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [⟲] [⊙] [⊡] [⧱] [↓] [⚙]                                              │ TOOLBAR
├────────────────────────────────────────────────────────────────────────┬┤
│                                                                  │ Props  │
│                                                                  ├────────┤
│                                                                  │ Color: │
│                                                                  │ □ Red  │
│                                    3D VIEWPORT                   │        │
│                              (Three.js Canvas)                  │ Dims:  │
│                          [Rotating Cube Image]                  │ X: 50  │
│                                                                  │ Y: 100 │
│                                                                  │ Z: 25  │
│                                                                  │        │
├────────────────────────────────────────────────────────────────────────┤
│ ◎ X: 0.0  Y: 0.0  Z: 0.0 mm  │  Triangles: 12,042  │  Size: 1.2MB   │ STATUS
└────────────────────────────────────────────────────────────────────────┘
```

---

## Accessibility

**Keyboard-First Design:**
- All functions accessible via keyboard
- Tab navigation through toolbar buttons
- Clear visual focus indicators
- Screen reader support (ARIA labels)

**Visual Accessibility:**
- High contrast mode support
- Colorblind-friendly palette (avoid red-green only)
- Resizable text (zoom in/out)
- Light/dark theme support

---

## Performance Considerations

**WebGL Optimization:**
- Vertex buffer objects (VBO) for geometry
- Frustum culling (don't render off-screen geometry)
- Level of detail (LOD) for large models
- Lazy rendering (only when user interacts)

**Model Decimation:**
- If >1M triangles: automatically simplify mesh
- Offer user option to reduce complexity
- Maintain high-detail version for export

**Frame Rate:**
- Target 60 FPS on modern GPUs
- Fallback to 30 FPS on older hardware
- Show FPS counter in debug mode

---

## File Sizes for Exported Models

| Format | Typical Size | Advantages |
|--------|--------------|------------|
| **GLTF** | 500KB - 5MB | Web-friendly, good compression |
| **STL** | 1MB - 10MB | 3D printing standard, binary efficient |
| **STEP** | 500KB - 3MB | CAD exchange format, parametric info |

---

## Future Enhancements (Phase 2+)

- ✅ Lighting adjustment sliders
- ✅ Material/texture assignment
- ✅ Exploded view (for assemblies)
- ✅ Animation/rotation preview (spin model automatically)
- ✅ Annotation (add text labels to model)
- ✅ Screenshot/image export (high-quality render)
- ✅ Touch gesture support (pinch to zoom, two-finger rotate)
- ✅ VR support (experimental)
