# Chat Interface

## Overview

Add an interactive chat panel where users issue natural language commands to create and modify 3D geometry. The chat interprets commands like "add a cylinder, set color to red, make it 50mm tall" and generates/updates the 3D model in real-time.

---

## Chat Panel Layout

### Left Sidebar Chat

```
┌─────────────────────────────────────┐
│ 🔵 DESIGN CHAT                      │ ← Header
├─────────────────────────────────────┤
│ Assistant: Hi! I can help you       │
│ create a 3D design. Describe what   │
│ you'd like to build.                │
│                                     │
│ You: Add a cylinder                 │
│ 11:23 AM                            │
│                                     │
│ Assistant: Created a cylinder with  │
│ diameter 50mm and height 100mm.     │
│ Would you like to adjust the size?  │
│                                     │
│ You: Make it height 150mm           │
│ 11:24 AM                            │
│                                     │
│ Assistant: Updated! Height is now   │
│ 150mm. The model has been           │
│ regenerated. What's next?           │
│                                     │
│ [Message history scrollable above]  │
├─────────────────────────────────────┤
│ [Text input field with placeholder] │
│ "Type a command (e.g., add box)..." │
│                                     │
│ [Send button] ✓                     │
│ [Clear history button] 🗑            │
├─────────────────────────────────────┤
│ ℹ️  Tip: Try "help" for commands    │
└─────────────────────────────────────┘
```

---

## Supported Commands

### Category 1: Create/Add Primitives

| Command | Example | Result |
|---------|---------|--------|
| **Add Primitive** | "add a cylinder" | Creates basic cylinder (50mm Ø, 100mm H) |
| **Add Primitive (sized)** | "add a box 100x50x20mm" | Creates box with specified dimensions |
| **Add by Name** | "add sphere" | Creates sphere (50mm diameter) |

**Supported Primitives:** box, cylinder, sphere, cone, torus, wedge

---

### Category 2: Modify Dimensions

| Command | Example | Result |
|---------|---------|--------|
| **Set Height** | "make it height 150mm" or "height 150" | Updates Z dimension |
| **Set Width/Diameter** | "diameter 40mm" or "width 60" | Updates X dimension |
| **Set Depth** | "depth 30mm" | Updates Y dimension |
| **Scale All** | "scale 2x" or "make it bigger" | Proportionally scale model |

---

### Category 3: Positioning & Alignment

| Command | Example | Result |
|---------|---------|--------|
| **Translate** | "move it up 20mm" or "move right" | Translate along axis |
| **Align** | "make it touching the box" or "align top" | Position relative to other part |
| **Rotate** | "rotate 90 degrees" | Rotate around axis |
| **Center** | "center it" | Move to origin |

---

### Category 4: Appearance

| Command | Example | Result |
|---------|---------|--------|
| **Set Color** | "set color to red" or "make it blue" | Change appearance |
| **Set Material** | "make it plastic" or "material aluminum" | Set material properties |
| **Transparency** | "make it transparent" or "opacity 50%" | Set transparency |

---

### Category 5: Multi-Part Operations

| Command | Example | Result |
|---------|---------|--------|
| **Create Part** | "new part" or "start over" | Create separate part |
| **Delete** | "delete that" or "remove cylinder" | Remove last/named part |
| **Duplicate** | "copy it" or "duplicate" | Clone current/last part |
| **Name** | "call it base" | Assign name to part |

---

### Category 6: History & Undo

| Command | Example | Result |
|---------|---------|--------|
| **Undo** | "undo" or "undo last" | Remove last command |
| **Redo** | "redo" | Reapply last undone command |
| **Clear** | "clear" or "start over" | Reset design |
| **Repeat** | "repeat that" | Repeat last command |

---

### Category 7: Information & Help

| Command | Example | Result |
|---------|---------|--------|
| **Show Dimensions** | "show me dimensions" or "what are the sizes?" | Display all current parameters |
| **List Parts** | "list parts" or "what parts do I have?" | Show all created parts |
| **Help** | "help" or "what can I do?" | Show available commands |
| **Status** | "status" or "where are we?" | Describe current design |

---

### Category 8: Export & File Operations

| Command | Example | Result |
|---------|---------|--------|
| **Export** | "export as STEP" or "save as STL" | Export model to file |
| **Screenshot** | "take a screenshot" | Render high-quality image |
| **Save Design** | "save as my_design" | Save project with name |

---

## Command Parsing & Execution

### Text-to-Intent Mapping

```typescript
interface Command {
  intent: string;      // 'create' | 'modify' | 'align' | 'delete' | etc.
  target: string;      // 'cylinder' | 'box' | 'last' | 'all'
  parameters: {
    [key: string]: string | number;  // 'height': 150, 'color': 'red'
  };
  confidence: number;   // 0-1, how sure we are
}
```

### Processing Flow

```
User Input: "Make the cylinder height 150mm"
    ↓
Natural Language Understanding (Copilot Chat + rule-based validation)
    ├─→ Copilot generates code or intent
    ├─→ Rule-based validation layer checks result
    ├─→ Confidence: high for standard commands
    └─→ Falls back to user clarification if ambiguous
    ↓
Validation Layer
    ├─→ Check if target exists
    ├─→ Validate parameter values (height > 0, etc.)
    └─→ If valid → execute; if invalid → ask for clarification
    ↓
Execution
    ├─→ Update parametric model
    ├─→ Regenerate CadQuery code
    ├─→ Re-render 3D viewport
    └─→ Update design state
    ↓
Response Generation
    ├─→ "Updated! Cylinder height is now 150mm."
    ├─→ Show result in chat
    └─→ Display updated model in 3D viewport
```

---

## AI-Powered Interpretation (MVP + Phase 3+)

### Option A: Copilot Chat + Rule-Based Parsing (MVP)

**Pros:**
- Copilot already in VS Code
- Rule-based validation ensures accuracy
- No additional API calls
- Zero additional cost

**Cons:**
- Limited to explicit commands
- Less flexible for creative requests

**Implementation:**
```typescript
function parseCommand(text: string): Command {
  // Copilot Chat generates intent + target + parameters
  // Rule-based validation checks execution safety
}
```

---

### Option B: Claude-Enhanced Parsing (Phase 3+, Optional)

**For complex/creative commands, optionally add Claude:**

```
User: "make it like a drinking cup"
    ↓
Copilot Chat OR Claude API interprets creatively
Claude: {
  intent: 'create',
  target: 'cylinder',
  parameters: {
    height: 100,
    diameter: 80,
    thickness: 5
  }
}
    ↓
Execute generated command
```

**Benefits (Phase 3+):**
- Handle creative/conversational input
- Optional enhancement to MVP
- Learn user patterns
- Suggest next steps

---

## Chat History & Design Versioning

### Design History Structure

```typescript
interface DesignVersion {
  id: string;                    // "v1", "v2", etc.
  timestamp: Date;
  userCommand: string;           // Original chat message
  generatedCode: string;         // CadQuery code
  parameters: {
    [key: string]: any;
  };
  modelPath: string;             // Path to GLTF/STL
  thumbnail: string;             // Preview image
  status: 'success' | 'failed';
}

interface DesignHistory {
  versions: DesignVersion[];
  current: DesignVersion;
}
```

### Timeline View (Phase 3+)

```
Design Timeline
┌─────────────────────────────────────┐
│ v1 [Initial cylinder] ← Current     │
│ v2 [Height 150mm]                   │
│ v3 [Added box]                      │
│ v4 [Failed: invalid dimension]      │
│ v5 [Color set to red]               │
└─────────────────────────────────────┘

Click on any version to restore design state
```

---

## Undo/Redo Implementation

**Mechanism:**

```typescript
class DesignHistory {
  private stack: DesignVersion[] = [];
  private currentIndex: number = -1;
  
  execute(command: Command) {
    // Truncate any redo history if we execute new command
    this.stack = this.stack.slice(0, this.currentIndex + 1);
    
    // Generate and execute new version
    const newVersion = generateDesignVersion(command);
    this.stack.push(newVersion);
    this.currentIndex++;
    
    return newVersion;
  }
  
  undo() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      return this.stack[this.currentIndex];
    }
  }
  
  redo() {
    if (this.currentIndex < this.stack.length - 1) {
      this.currentIndex++;
      return this.stack[this.currentIndex];
    }
  }
}
```

**UI Display:**

```
[↶ Undo] [↷ Redo] | History: 5 versions | [Clear all]
```

---

## Error Handling & Clarification

### Ambiguous Command

```
User: "add a cylinder"
Assistant: "I can create a cylinder. What dimensions would you like?
  • Small (30mm diameter, 50mm height)
  • Medium (50mm diameter, 100mm height)
  • Large (80mm diameter, 150mm height)
  Or specify: [diameter] x [height]"
```

### Invalid Parameter

```
User: "make it height -50mm"
Assistant: "Height should be positive. Did you mean 50mm?"
```

### Failed Execution

```
User: "align it with the box"  (but no box exists)
Assistant: "I don't see a box yet. Create one first?
  Try: 'add a box 100x50x20mm'"
```

---

## Chat Features

### Context Awareness

The chat remembers:
- All created parts and their properties
- Current design parameters
- User's preferences (units, naming style)
- Command history

**Example:**
```
User: "Create box 100x50x20"
Assistant: "Created box: 100x50x20mm"

User: "Add a cylinder on top"
Assistant: "I'll add a cylinder. Based on your box dimensions,
I suggest: diameter 50mm, height 50mm. Should I proceed?"
```

### Suggestions

```
Assistant: "Your design looks good! You might want to:
  • Add a base for stability
  • Round the corners (fillet)
  • Change material to aluminum"
```

### Copy-to-Clipboard

```
[Copy command] → Copies "add cylinder height:150 diameter:50"
Useful for saving/sharing exact commands
```

---

## Message Formatting

### Rich Text Support

```
Assistant: "Created a cylinder with:
  • Diameter: 50mm
  • Height: 100mm
  • Material: Plastic
  • Color: Red

[View in 3D] [Modify] [Export]"
```

### Code Block Display (for generated CadQuery)

```
User: "show me the code"
Assistant:
   import cadquery as cq
   result = (
     cq.Workplane("XY")
     .cylinder(height=100, radius=25)
   )
   
[Copy code] [Edit] [Regenerate]
```

---

## MVP Scope

**Minimal Chat for Phase 1:**
- ✅ Text input + send button
- ✅ Simple command parsing (rules-based)
- ✅ Basic primitives (add cylinder, box, sphere)
- ✅ Modify dimensions (height, diameter, color)
- ✅ Display responses + design state
- ✅ Undo/Redo basic commands
- ✅ Show generated code on request

**Not in MVP (Phase 2+):**
- ❌ Claude-enhanced parsing (Phase 3+, optional)
- ❌ Timeline view (Phase 3+)
- ❌ Advanced multi-turn reasoning (Phase 3+)
- ❌ Suggestions/context awareness (Phase 3+)
- ❌ Design templates/library (Phase 4+)

---

## Integration with 3D Viewport

### Synchronized Updates

```
Chat Command: "make it height 150mm"
    ↓
Model regenerates
    ↓
3D Viewport auto-updates with new model
    ↓
Measurement tool clears (to avoid confusion)
    ↓
Status bar shows new dimensions
```

### Highlighting

When user says "delete the cylinder":
- Cylinder is highlighted in 3D viewport (pulsing glow)
- Chat shows: "Deleting cylinder. Confirm? [Yes] [No]"
- User can click the model to confirm or cancel

---

## Accessibility

- **Voice input** (future): Speak commands via accessibility API
- **Screen reader:** Chat messages read aloud with context
- **Keyboard navigation:** Tab through chat history, send with Ctrl+Enter
- **Text sizing:** Chat text scales with VS Code font size
