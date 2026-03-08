# Feature Backlog - Phase 4+

## Advanced Features (Beyond Phase 3)

### Phase 4: Multi-Part Assemblies & Advanced Features

- ✅ **Multi-part assemblies** (combine multiple designs)
- ✅ **Part positioning** (align, snap, constrain relationships)
- ✅ **Assembly constraints** (mate, align, tangent, parallel)
- ✅ **FreeCAD integration** (export for FEA/simulation)
- ✅ **2D drawings export** (DXF, PDF with orthogonal views)
- ✅ **Design templates** (library of common parts)
- ✅ **Collaboration features** (share designs, comment, version control)

---

## Proposed Features by Category

### 3D Modeling

- [ ] Loft operations (create smooth transitions between profiles)
- [ ] Sweep operations (extrude along path)
- [ ] Fillet and chamfer (smooth edges)
- [ ] Boolean operations via UI (union, difference, intersection)
- [ ] Pattern creation (linear, circular array)
- [ ] Mirror and symmetry
- [ ] Shell/hollow operations

### Analysis & Validation

- [ ] Mesh quality analysis
- [ ] Surface continuity checking
- [ ] Self-intersection detection
- [ ] Weight/mass properties calculation
- [ ] FEA integration (stress analysis, thermal, motion)
- [ ] Collision detection (for assemblies)

### Collaboration & Sharing

- [ ] Share designs via link
- [ ] Comment/annotation system
- [ ] Version history with branching
- [ ] Team design workspace
- [ ] Real-time collaborative editing
- [ ] Design review with markups

### Export & Interoperability

- [ ] FreeCAD export (maintain parametric link)
- [ ] Fusion 360 export
- [ ] SolidWorks compatibility
- [ ] STEP AP242 (newer standard)
- [ ] PDF technical drawings (2D orthogonal projections)
- [ ] DXF for laser cutting / CNC
- [ ] SVG export (2D profiles)
- [ ] render as image (PNG, JPG, 360° spinner)

### Design Library

- [ ] Built-in library of standard parts (fasteners, bearings, etc.)
- [ ] User-created component library
- [ ] Part catalog with parameters
- [ ] Templates for common assemblies (frames, enclosures)
- [ ] Design patterns marketplace

### Performance & Optimization

- [ ] Parametric model caching
- [ ] Incremental regeneration (don't recalculate unchanged parts)
- [ ] Progressive mesh decimation for complex models
- [ ] WebWorkers for 3D computation (offload from main thread)
- [ ] Server-side rendering for large models

### AI & Automation

- [ ] Design optimization (minimize weight, maximize strength)
- [ ] Automatic part generation from description + reference
- [ ] Style transfer (apply design style from one model to another)
- [ ] Generative design (AI-suggested variations)
- [ ] CAM integration (auto-generate toolpaths for manufacturing)

### User Experience

- [ ] Keyboard shortcuts customization
- [ ] Dark/light theme support
- [ ] Accessibility improvements (high contrast, screen reader)
- [ ] Tutorial & onboarding system
- [ ] Contextual help (hover tooltips, documentation links)
- [ ] Quick-start examples (pre-built starter projects)

---

## Not Planned (Out of Scope)

- ❌ Full CAD feature parity with SolidWorks/Fusion 360 (unfeasible)
- ❌ Real-time photorealistic rendering (use external visualizer)
- ❌ Complex constraint solver (parametric approach preferred)
- ❌ Real-time collaborative editing with conflict resolution (too complex for MVP)
- ❌ Mobile app (VS Code desktop only)
