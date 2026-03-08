import * as vscode from 'vscode';
import * as path from 'path';

// Selection context - shared with extension
export interface SelectionContext {
    partName: string;
    dimensions: { x: number; y: number; z: number };
    timestamp: number;
    face?: {
        selector: string;           // CadQuery face selector: ">Z", "<X", etc.
        normal: { x: number; y: number; z: number };
        center: { x: number; y: number; z: number };   // Face center point
        size: { width: number; height: number };       // Face dimensions
    };
    click?: {
        point: { x: number; y: number; z: number };   // World click point
        relativePosition: string;                      // "center", "near-edge", "corner"
        distanceToCenter: number;                      // mm from face center
    };
    material?: {
        color: { r: number; g: number; b: number };   // Current color RGB 0-1
    };
}

// Global selection state
let currentSelection: SelectionContext | null = null;

export function getSelectionContext(): SelectionContext | null {
    return currentSelection;
}

export function clearSelectionContext(): void {
    currentSelection = null;
}

export class PreviewPanel {
    public static currentPanel: PreviewPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private _disposables: vscode.Disposable[] = [];

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._extensionUri = extensionUri;

        this._panel.webview.html = this._getHtmlContent();

        // Handle messages from WebView
        this._panel.webview.onDidReceiveMessage(
            message => this._handleMessage(message),
            null,
            this._disposables
        );

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    }

    private _handleMessage(message: any) {
        switch (message.type) {
            case 'partSelected':
                currentSelection = {
                    partName: message.partName,
                    dimensions: message.dimensions,
                    timestamp: Date.now(),
                    face: message.face,
                    click: message.click,
                    material: message.material
                };
                // Show notification with enhanced info
                const faceInfo = message.face ? ` face:${message.face.selector}` : '';
                const clickInfo = message.click ? ` (${message.click.relativePosition})` : '';
                vscode.window.showInformationMessage(
                    `Selected: ${message.partName} (${message.dimensions.x}×${message.dimensions.y}×${message.dimensions.z}mm)${faceInfo}${clickInfo}`
                );
                break;
            case 'selectionCleared':
                currentSelection = null;
                break;
        }
    }

    public static createOrShow(extensionUri: vscode.Uri, reveal: boolean = true): PreviewPanel {
        const column = vscode.ViewColumn.Beside;

        if (PreviewPanel.currentPanel) {
            // Only reveal if explicitly requested (not on model reload)
            if (reveal) {
                PreviewPanel.currentPanel._panel.reveal(column, true); // true = preserveFocus
            }
            return PreviewPanel.currentPanel;
        }

        const panel = vscode.window.createWebviewPanel(
            'cadPreview',
            '3D Preview',
            column,
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [
                    vscode.Uri.file(path.join(extensionUri.fsPath, 'media')),
                    vscode.Uri.file(require('os').tmpdir())
                ]
            }
        );

        PreviewPanel.currentPanel = new PreviewPanel(panel, extensionUri);
        return PreviewPanel.currentPanel;
    }
    
    // Get existing panel without revealing (for model updates)
    public static getExisting(): PreviewPanel | undefined {
        return PreviewPanel.currentPanel;
    }

    public loadModel(glbPath: string) {
        const glbUri = this._panel.webview.asWebviewUri(vscode.Uri.file(glbPath));
        this._panel.webview.postMessage({
            type: 'loadModel',
            modelUri: glbUri.toString()
        });
    }

    public showError(message: string) {
        this._panel.webview.postMessage({
            type: 'error',
            message: message
        });
    }

    public dispose() {
        PreviewPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const d = this._disposables.pop();
            if (d) d.dispose();
        }
    }

    private _getHtmlContent(): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>3D Preview</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body { 
            width: 100%; 
            height: 100%; 
            overflow: hidden; 
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        #canvas-container { 
            position: absolute;
            top: 0;
            left: 0;
            width: 100%; 
            height: 100%;
        }
        #toolbar {
            position: absolute;
            top: 10px;
            left: 10px;
            display: flex;
            gap: 8px;
            z-index: 100;
        }
        .toolbar-btn {
            background: rgba(255,255,255,0.1);
            border: 1px solid rgba(255,255,255,0.2);
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 14px;
            transition: all 0.2s;
        }
        .toolbar-btn:hover {
            background: rgba(255,255,255,0.2);
        }
        #status {
            position: absolute;
            bottom: 10px;
            left: 10px;
            color: rgba(255,255,255,0.7);
            font-size: 12px;
        }
        #selection-info {
            position: absolute;
            bottom: 10px;
            right: 10px;
            background: rgba(0, 200, 100, 0.2);
            border: 1px solid rgba(0, 200, 100, 0.5);
            color: #00ff88;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 13px;
            display: none;
            max-width: 300px;
        }
        #selection-info.visible {
            display: block;
        }
        #loading {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: white;
            font-size: 18px;
            display: none;
        }
        #error {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #ff6b6b;
            font-size: 16px;
            text-align: center;
            max-width: 80%;
            display: none;
        }
    </style>
</head>
<body>
    <div id="canvas-container"></div>
    <div id="toolbar">
        <button class="toolbar-btn" onclick="resetView()">🏠 Reset View</button>
        <button class="toolbar-btn" onclick="toggleWireframe()">🔲 Wireframe</button>
        <button class="toolbar-btn" onclick="fitToView()">⊞ Fit</button>
        <button class="toolbar-btn" onclick="clearSelection()">✕ Clear Selection</button>
    </div>
    <div id="selection-info"></div>
    <div id="status">Click to select • Drag to rotate • Scroll to zoom • Shift+drag to pan</div>
    <div id="loading">⏳ Loading model...</div>
    <div id="error"></div>

    <script type="importmap">
    {
        "imports": {
            "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
            "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
        }
    }
    </script>

    <script type="module">
        import * as THREE from 'three';
        import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
        import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

        // Scene setup - use container size, not window size
        const container = document.getElementById('canvas-container');
        const scene = new THREE.Scene();
        
        // Use container dimensions for proper sizing
        function getContainerSize() {
            return {
                width: container.clientWidth || window.innerWidth,
                height: container.clientHeight || window.innerHeight
            };
        }
        
        const size = getContainerSize();
        const camera = new THREE.PerspectiveCamera(45, size.width / size.height, 0.1, 10000);
        camera.position.set(150, 100, 150);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(size.width, size.height);
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.setClearColor(0x000000, 0);
        container.appendChild(renderer.domElement);

        // Controls
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(50, 100, 50);
        scene.add(directionalLight);

        const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
        backLight.position.set(-50, -50, -50);
        scene.add(backLight);

        // Grid
        const gridHelper = new THREE.GridHelper(200, 20, 0x444444, 0x333333);
        scene.add(gridHelper);

        // Model container
        let currentModel = null;
        let wireframeMode = false;
        let selectedObject = null;
        let originalMaterials = new Map();
        let isFirstLoad = true;  // Track if this is the first model load
        let isTransitioning = false;  // Prevent double-loads during transition
        const TRANSITION_DURATION = 200;  // ms for fade transition

        // Raycaster for click detection
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        // VS Code API for messaging
        const vscode = acquireVsCodeApi();

        // GLTF Loader
        const loader = new GLTFLoader();

        // Load model function - preserves camera on reload with smooth transition
        window.loadModel = function(uri) {
            if (isTransitioning) return;  // Prevent double-loads
            
            document.getElementById('loading').style.display = 'block';
            document.getElementById('error').style.display = 'none';
            
            // Save current camera state before loading (for reloads)
            const savedCameraPos = camera.position.clone();
            const savedTarget = controls.target.clone();
            const savedWireframe = wireframeMode;  // Preserve wireframe state
            const oldModel = currentModel;
            
            // Clear selection before reload (object references become invalid)
            if (selectedObject) {
                selectedObject = null;
                originalMaterials.clear();
                document.getElementById('selection-info').classList.remove('visible');
            }

            // Fade out old model (if exists)
            if (oldModel) {
                isTransitioning = true;
                fadeModel(oldModel, 1.0, 0.3, TRANSITION_DURATION / 2, () => {
                    // Load new model while old fades
                });
            }

            loader.load(
                uri,
                (gltf) => {
                    const newModel = gltf.scene;
                    
                    // Set up new model with transparent materials for fade-in
                    newModel.traverse((child) => {
                        if (child.isMesh) {
                            child.material = child.material.clone();
                            child.material.transparent = true;
                            child.material.opacity = oldModel ? 0.3 : 1.0;
                            // Restore wireframe state
                            if (savedWireframe) {
                                child.material.wireframe = true;
                            }
                        }
                    });
                    
                    // Center and fit model
                    const box = new THREE.Box3().setFromObject(newModel);
                    const center = box.getCenter(new THREE.Vector3());
                    const size = box.getSize(new THREE.Vector3());
                    
                    newModel.position.sub(center);
                    newModel.position.y += size.y / 2;
                    
                    // Add new model to scene
                    scene.add(newModel);
                    
                    // Remove old model after slight delay
                    if (oldModel) {
                        setTimeout(() => {
                            scene.remove(oldModel);
                            // Fade in new model
                            fadeModel(newModel, 0.3, 1.0, TRANSITION_DURATION / 2, () => {
                                isTransitioning = false;
                            });
                        }, TRANSITION_DURATION / 2);
                    }
                    
                    currentModel = newModel;
                    
                    // Only reset camera on first load, preserve on reloads
                    if (isFirstLoad) {
                        const maxDim = Math.max(size.x, size.y, size.z);
                        camera.position.set(maxDim * 1.5, maxDim, maxDim * 1.5);
                        controls.target.set(0, size.y / 2, 0);
                        isFirstLoad = false;
                    } else {
                        // Restore saved camera position
                        camera.position.copy(savedCameraPos);
                        controls.target.copy(savedTarget);
                    }
                    controls.update();

                    document.getElementById('loading').style.display = 'none';
                    document.getElementById('status').textContent = 
                        'Model loaded • ' + Math.round(size.x) + ' × ' + Math.round(size.y) + ' × ' + Math.round(size.z) + ' mm';
                },
                undefined,
                (error) => {
                    isTransitioning = false;
                    document.getElementById('loading').style.display = 'none';
                    document.getElementById('error').style.display = 'block';
                    document.getElementById('error').textContent = 'Failed to load model: ' + error.message;
                }
            );
        };
        
        // Helper: Fade model opacity
        function fadeModel(model, fromOpacity, toOpacity, duration, onComplete) {
            const startTime = performance.now();
            
            function animate() {
                const elapsed = performance.now() - startTime;
                const progress = Math.min(elapsed / duration, 1.0);
                const currentOpacity = fromOpacity + (toOpacity - fromOpacity) * progress;
                
                model.traverse((child) => {
                    if (child.isMesh && child.material) {
                        child.material.opacity = currentOpacity;
                    }
                });
                
                if (progress < 1.0) {
                    requestAnimationFrame(animate);
                } else if (onComplete) {
                    onComplete();
                }
            }
            
            requestAnimationFrame(animate);
        }

        // Toolbar functions
        window.resetView = function() {
            camera.position.set(150, 100, 150);
            controls.target.set(0, 0, 0);
            controls.update();
        };

        window.toggleWireframe = function() {
            wireframeMode = !wireframeMode;
            if (currentModel) {
                currentModel.traverse((child) => {
                    if (child.isMesh) {
                        child.material.wireframe = wireframeMode;
                    }
                });
            }
        };

        window.fitToView = function() {
            if (currentModel) {
                const box = new THREE.Box3().setFromObject(currentModel);
                const size = box.getSize(new THREE.Vector3());
                const maxDim = Math.max(size.x, size.y, size.z);
                camera.position.set(maxDim * 1.5, maxDim, maxDim * 1.5);
                controls.target.set(0, size.y / 2, 0);
                controls.update();
            }
        };

        // Selection functions
        window.clearSelection = function() {
            if (selectedObject) {
                // Restore original material
                if (originalMaterials.has(selectedObject)) {
                    selectedObject.material = originalMaterials.get(selectedObject);
                }
                selectedObject = null;
            }
            document.getElementById('selection-info').classList.remove('visible');
            
            // Notify extension
            vscode.postMessage({ type: 'selectionCleared' });
        };

        function selectObject(mesh, faceInfo = null, clickInfo = null, materialInfo = null) {
            // Clear previous selection
            if (selectedObject && selectedObject !== mesh) {
                if (originalMaterials.has(selectedObject)) {
                    selectedObject.material = originalMaterials.get(selectedObject);
                }
            }

            selectedObject = mesh;
            
            // Store original material and apply highlight
            if (!originalMaterials.has(mesh)) {
                originalMaterials.set(mesh, mesh.material.clone());
            }
            
            // Create highlight material
            const highlightMaterial = mesh.material.clone();
            highlightMaterial.emissive = new THREE.Color(0x00ff88);
            highlightMaterial.emissiveIntensity = 0.3;
            mesh.material = highlightMaterial;

            // Get part info - find the main object (not just clicked mesh)
            const partName = getPartName(mesh);
            
            // Get bounding box of the whole part, not just clicked mesh
            // Walk up to find a named parent or use the model
            let bboxTarget = mesh;
            let current = mesh.parent;
            while (current && current !== scene) {
                if (current.name && current.name !== '' && current.name !== 'Scene') {
                    bboxTarget = current;
                    break;
                }
                current = current.parent;
            }
            // If still just a mesh and we have a model, use the whole model
            if (bboxTarget === mesh && currentModel) {
                bboxTarget = currentModel;
            }
            
            const bbox = new THREE.Box3().setFromObject(bboxTarget);
            const size = bbox.getSize(new THREE.Vector3());
            
            // Ensure no zero dimensions (minimum 1mm)
            size.x = Math.max(1, Math.round(size.x));
            size.y = Math.max(1, Math.round(size.y));
            size.z = Math.max(1, Math.round(size.z));

            // Update UI with enhanced info
            const infoEl = document.getElementById('selection-info');
            let infoHtml = '<strong>Selected:</strong> ' + partName + 
                '<br><small>' + size.x + ' × ' + size.y + ' × ' + size.z + ' mm</small>';
            
            if (faceInfo) {
                infoHtml += '<br><small>Face: ' + faceInfo.selector + ' (' + faceInfo.size.width + '×' + faceInfo.size.height + 'mm)</small>';
            }
            if (clickInfo) {
                // Show exact coordinates, not just "center/offset"
                infoHtml += '<br><small>Click: (' + clickInfo.point.x + ', ' + clickInfo.point.y + ', ' + clickInfo.point.z + ')</small>';
            }
            infoEl.innerHTML = infoHtml;
            infoEl.classList.add('visible');

            // Send enhanced selection to extension
            vscode.postMessage({
                type: 'partSelected',
                partName: partName,
                dimensions: {
                    x: size.x,
                    y: size.y,
                    z: size.z
                },
                face: faceInfo,
                click: clickInfo,
                material: materialInfo
            });
        }

        function getPartName(mesh) {
            // Walk up the hierarchy to find named parent
            let current = mesh;
            while (current) {
                if (current.name && current.name !== '' && current.name !== 'Scene') {
                    return current.name;
                }
                current = current.parent;
            }
            return mesh.name || 'unnamed_part';
        }

        // Map THREE.js normal to CadQuery face selector
        // THREE.js: Y=up, Z=depth → CadQuery: Z=up, Y=depth
        function normalToSelector(normal) {
            const threshold = 0.7; // cos(45°) - tolerance for axis alignment
            
            // THREE.js Y (up) → CadQuery Z
            if (normal.y > threshold) return '>Z';   // Top
            if (normal.y < -threshold) return '<Z';  // Bottom
            
            // THREE.js Z (depth) → CadQuery Y  
            if (normal.z > threshold) return '>Y';   // Front
            if (normal.z < -threshold) return '<Y';  // Back
            
            // X stays the same
            if (normal.x > threshold) return '>X';   // Right
            if (normal.x < -threshold) return '<X';  // Left
            
            // Non-axis-aligned face - return closest
            const absX = Math.abs(normal.x);
            const absY = Math.abs(normal.y);
            const absZ = Math.abs(normal.z);
            
            if (absY >= absX && absY >= absZ) return normal.y > 0 ? '>Z' : '<Z';
            if (absZ >= absX && absZ >= absY) return normal.z > 0 ? '>Y' : '<Y';
            return normal.x > 0 ? '>X' : '<X';
        }

        // Click handler
        function onMouseClick(event) {
            // Calculate mouse position in normalized device coordinates
            const rect = renderer.domElement.getBoundingClientRect();
            mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);

            if (currentModel) {
                const intersects = raycaster.intersectObject(currentModel, true);
                
                if (intersects.length > 0) {
                    const hit = intersects[0];
                    const hitObject = hit.object;
                    
                    if (hitObject.isMesh) {
                        // Toggle: clicking same mesh again clears selection
                        if (selectedObject === hitObject) {
                            window.clearSelection();
                            return;
                        }
                        
                        // Get face normal in world space
                        let faceInfo = null;
                        let clickInfo = null;
                        
                        if (hit.face) {
                            let worldNormal;
                            let vA, vB, vC;  // Declare outside for later use
                            
                            // Try to compute normal from geometry
                            const geometry = hitObject.geometry;
                            const face = hit.face;
                            
                            if (geometry.isBufferGeometry) {
                                // Get vertex positions from buffer geometry
                                const position = geometry.attributes.position;
                                const a = face.a, b = face.b, c = face.c;
                                
                                // Get the three vertices of the triangle
                                vA = new THREE.Vector3().fromBufferAttribute(position, a);
                                vB = new THREE.Vector3().fromBufferAttribute(position, b);
                                vC = new THREE.Vector3().fromBufferAttribute(position, c);
                                
                                // Compute face normal from vertices
                                const edge1 = new THREE.Vector3().subVectors(vB, vA);
                                const edge2 = new THREE.Vector3().subVectors(vC, vA);
                                const localNormal = new THREE.Vector3().crossVectors(edge1, edge2).normalize();
                                
                                // Transform to world space
                                worldNormal = localNormal.clone()
                                    .applyMatrix3(new THREE.Matrix3().getNormalMatrix(hitObject.matrixWorld))
                                    .normalize();
                                    
                                console.log('Computed normal from vertices:', localNormal, '-> world:', worldNormal);
                            } else {
                                // Fallback: use face.normal
                                worldNormal = hit.face.normal.clone()
                                    .applyMatrix3(new THREE.Matrix3().getNormalMatrix(hitObject.matrixWorld))
                                    .normalize();
                                // Use hit point as fallback for vA/vB/vC
                                vA = vB = vC = hit.point.clone();
                            }
                            
                            const selector = normalToSelector(worldNormal);
                            
                            // Compute face center (average of triangle vertices in world space)
                            const vAWorld = vA.clone().applyMatrix4(hitObject.matrixWorld);
                            const vBWorld = vB.clone().applyMatrix4(hitObject.matrixWorld);
                            const vCWorld = vC.clone().applyMatrix4(hitObject.matrixWorld);
                            const faceCenter = new THREE.Vector3()
                                .addVectors(vAWorld, vBWorld)
                                .add(vCWorld)
                                .divideScalar(3);
                            
                            // Estimate face size from bounding box of the object on this face plane
                            const bbox = new THREE.Box3().setFromObject(hitObject);
                            const bboxSize = bbox.getSize(new THREE.Vector3());
                            let faceWidth, faceHeight;
                            if (Math.abs(worldNormal.z) > 0.7) {
                                faceWidth = bboxSize.x; faceHeight = bboxSize.y;  // Top/bottom face
                            } else if (Math.abs(worldNormal.x) > 0.7) {
                                faceWidth = bboxSize.y; faceHeight = bboxSize.z;  // Left/right face
                            } else {
                                faceWidth = bboxSize.x; faceHeight = bboxSize.z;  // Front/back face
                            }
                            
                            // Compute click relative position
                            const clickPoint = hit.point;
                            const distanceToCenter = clickPoint.distanceTo(faceCenter);
                            const maxDist = Math.max(faceWidth, faceHeight) / 2;
                            let relativePosition = 'center';
                            if (distanceToCenter > maxDist * 0.7) {
                                relativePosition = 'near-edge';
                            } else if (distanceToCenter > maxDist * 0.4) {
                                relativePosition = 'offset';
                            }
                            
                            faceInfo = {
                                selector: selector,
                                normal: {
                                    x: Math.round(worldNormal.x * 100) / 100,
                                    y: Math.round(worldNormal.y * 100) / 100,
                                    z: Math.round(worldNormal.z * 100) / 100
                                },
                                center: {
                                    x: Math.round(faceCenter.x),
                                    y: Math.round(faceCenter.y),
                                    z: Math.round(faceCenter.z)
                                },
                                size: {
                                    width: Math.round(faceWidth),
                                    height: Math.round(faceHeight)
                                }
                            };
                            
                            clickInfo = {
                                point: {
                                    x: Math.round(clickPoint.x),
                                    y: Math.round(clickPoint.y),
                                    z: Math.round(clickPoint.z)
                                },
                                relativePosition: relativePosition,
                                distanceToCenter: Math.round(distanceToCenter)
                            };
                            
                            // Debug logging
                            console.log('Face clicked:', selector, 'position:', relativePosition, 'dist:', distanceToCenter);
                        }
                        
                        // Get material color
                        let materialInfo = null;
                        if (hitObject.material && hitObject.material.color) {
                            const c = hitObject.material.color;
                            materialInfo = {
                                color: {
                                    r: Math.round(c.r * 100) / 100,
                                    g: Math.round(c.g * 100) / 100,
                                    b: Math.round(c.b * 100) / 100
                                }
                            };
                        }
                        
                        selectObject(hitObject, faceInfo, clickInfo, materialInfo);
                    }
                }
            }
        }

        // Add click listener
        renderer.domElement.addEventListener('click', onMouseClick);

        // Listen for messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'loadModel') {
                window.loadModel(message.modelUri);
            } else if (message.type === 'error') {
                document.getElementById('loading').style.display = 'none';
                document.getElementById('error').style.display = 'block';
                document.getElementById('error').textContent = message.message;
            }
        });

        // Animation loop
        function animate() {
            requestAnimationFrame(animate);
            controls.update();
            renderer.render(scene, camera);
        }
        animate();

        // Handle resize - debounced to prevent rapid updates
        let resizeTimeout;
        function handleResize() {
            const newSize = getContainerSize();
            camera.aspect = newSize.width / newSize.height;
            camera.updateProjectionMatrix();
            renderer.setSize(newSize.width, newSize.height);
        }
        
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(handleResize, 100);
        });
        
        // Also use ResizeObserver for container-specific changes
        const resizeObserver = new ResizeObserver(() => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(handleResize, 100);
        });
        resizeObserver.observe(container);
    </script>
</body>
</html>`;
    }
}
