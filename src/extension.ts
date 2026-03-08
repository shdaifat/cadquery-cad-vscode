import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { executeCadQuery, extractCodeFromMarkdown, exportModel } from './pythonExecutor';
import { PreviewPanel, getSelectionContext, clearSelectionContext, SelectionContext } from './preview/PreviewPanel';
import { AssemblyTreeProvider } from './assembly/AssemblyTreeProvider';
import { 
    initializeAssemblyProject,
    initializeProject,
    ProjectTemplate,
    PROJECT_TEMPLATES,
    createPartFile, 
    createAssemblyFile,
    createSubAssemblyFolder,
    scaffoldProjectTree,
    isAssemblyProject 
} from './assembly/projectInitializer';
import { PatternIndexer } from './ai/PatternIndexer';

// Chat result with metadata
interface CadChatResult extends vscode.ChatResult {
    metadata: {
        command?: string;
    };
}

// Store extension context globally for use in chat handler
let extensionContext: vscode.ExtensionContext;
let treeProvider: AssemblyTreeProvider;
let patternIndexer: PatternIndexer;

export function activate(context: vscode.ExtensionContext) {
    console.log('CadQuery CAD extension activated');
    extensionContext = context;
    
    // Initialize AI Indexer
    patternIndexer = new PatternIndexer(context.extensionPath);
    patternIndexer.refresh();

    // Initialize Assembly Tree View
    treeProvider = new AssemblyTreeProvider();
    const treeView = vscode.window.createTreeView('cadqueryAssemblyTree', {
        treeDataProvider: treeProvider,
        showCollapseAll: true
    });

    // Set context for conditional tree view visibility
    updateAssemblyContext();

    // Watch for workspace changes
    const watcher = vscode.workspace.createFileSystemWatcher('**/*.py');
    watcher.onDidCreate(() => {
        treeProvider.refresh();
        updateAssemblyContext();
    });
    watcher.onDidDelete(() => {
        treeProvider.refresh();
        updateAssemblyContext();
    });
    watcher.onDidChange(() => treeProvider.refresh());

    // Register chat participant
    const participant = vscode.chat.createChatParticipant(
        'cadquery-cad.cad',
        chatHandler
    );

    participant.iconPath = new vscode.ThemeIcon('symbol-misc');

    // Provide follow-up suggestions
    participant.followupProvider = {
        provideFollowups(result: CadChatResult, context, token) {
            if (result.metadata.command === 'create') {
                return [
                    { prompt: 'Add a hole in the center', label: '🕳️ Add hole' },
                    { prompt: 'Fillet the edges', label: '🔘 Fillet edges' },
                    { prompt: 'Export as STEP', label: '📁 Export' }
                ];
            }
            if (result.metadata.command === 'new-project') {
                return [
                    { prompt: '/new-part base_plate', label: '🔧 Create part' },
                    { prompt: '/new-assembly frame', label: '🧩 Create assembly' }
                ];
            }
            return [];
        }
    };

    // Register preview command
    const previewCommand = vscode.commands.registerCommand(
        'cadquery-cad.openPreview',
        () => {
            PreviewPanel.createOrShow(context.extensionUri);
        }
    );

    // Register refresh tree command
    const refreshTreeCommand = vscode.commands.registerCommand(
        'cadquery-cad.refreshTree',
        () => {
            treeProvider.refresh();
            updateAssemblyContext();
        }
    );

    // Register preview part command
    const previewPartCommand = vscode.commands.registerCommand(
        'cadquery-cad.previewPart',
        async (item) => {
            if (item?.filePath) {
                // Open the file
                const doc = await vscode.workspace.openTextDocument(item.filePath);
                await vscode.window.showTextDocument(doc);
                
                // Execute and preview
                const code = doc.getText();
                const result = await executeCadQuery(code, extensionContext.extensionPath, vscode.workspace.workspaceFolders?.[0].uri.fsPath);
                if (result.success && result.outputPath) {
                    const panel = PreviewPanel.createOrShow(extensionContext.extensionUri);
                    panel.loadModel(result.outputPath);
                }
            }
        }
    );

    // Register new part command (from tree view)
    const newPartCommand = vscode.commands.registerCommand(
        'cadquery-cad.newPart',
        async () => {
            const name = await vscode.window.showInputBox({
                prompt: 'Enter part name',
                placeHolder: 'e.g., servo_bracket'
            });
            if (name) {
                const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
                if (workspaceFolder) {
                    const result = createPartFile(workspaceFolder.uri.fsPath, name);
                    if (result.success && result.filePath) {
                        treeProvider.refresh();
                        const doc = await vscode.workspace.openTextDocument(result.filePath);
                        await vscode.window.showTextDocument(doc);
                        vscode.window.showInformationMessage(result.message);
                    } else {
                        vscode.window.showErrorMessage(result.message);
                    }
                }
            }
        }
    );

    // Register new assembly command (from tree view)
    const newAssemblyCommand = vscode.commands.registerCommand(
        'cadquery-cad.newAssembly',
        async () => {
            const name = await vscode.window.showInputBox({
                prompt: 'Enter assembly name',
                placeHolder: 'e.g., arm_section'
            });
            if (name) {
                const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
                if (workspaceFolder) {
                    const result = createAssemblyFile(workspaceFolder.uri.fsPath, name);
                    if (result.success && result.filePath) {
                        treeProvider.refresh();
                        const doc = await vscode.workspace.openTextDocument(result.filePath);
                        await vscode.window.showTextDocument(doc);
                        vscode.window.showInformationMessage(result.message);
                    } else {
                        vscode.window.showErrorMessage(result.message);
                    }
                }
            }
        }
    );

    // Register scaffold creation from AI proposal (from chat buttons)
    const createScaffoldFromProposalCommand = vscode.commands.registerCommand(
        'cadquery-cad.createScaffoldFromProposal',
        async (projectName: string, assemblies: string[]) => {
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('Open a folder first.');
                return;
            }
            
            const projectPath = path.join(workspaceFolder.uri.fsPath, projectName);
            const subAssemblies = assemblies.map(name => ({ name, parts: [] }));
            
            const result = await scaffoldProjectTree(projectPath, projectName, subAssemblies);
            
            if (result.success) {
                treeProvider.refresh();
                updateAssemblyContext();
                vscode.window.showInformationMessage(`✅ Created project: ${projectName}`);
                
                // Open main assembly
                const mainPath = path.join(projectPath, 'assembly.py');
                if (fs.existsSync(mainPath)) {
                    const doc = await vscode.workspace.openTextDocument(mainPath);
                    await vscode.window.showTextDocument(doc);
                }
            } else {
                vscode.window.showErrorMessage(result.message);
            }
        }
    );

    // Register create project with template command (from chat buttons)
    const createProjectWithTemplateCommand = vscode.commands.registerCommand(
        'biCad.createProjectWithTemplate',
        async (template: ProjectTemplate, projectName: string) => {
            // Sanitize project name
            const sanitizedName = projectName
                .replace(/[<>:"|?*\/\\]/g, '_')  // Replace invalid Windows chars
                .replace(/\s+/g, '_')             // Replace spaces
                .replace(/^_+|_+$/g, '')          // Trim underscores
                .toLowerCase() || 'my_cad_project';
            
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (!workspaceFolder) {
                vscode.window.showErrorMessage('Open a folder first to create a project.');
                return;
            }
            
            const result = await initializeProject(
                path.join(workspaceFolder.uri.fsPath, sanitizedName),
                sanitizedName,
                template
            );
            
            if (result.success) {
                treeProvider.refresh();
                updateAssemblyContext();
                
                // Open main file
                const mainFile = template === 'simple' ? 'design.py' : 'assembly.py';
                const mainPath = path.join(workspaceFolder.uri.fsPath, sanitizedName, mainFile);
                if (fs.existsSync(mainPath)) {
                    const doc = await vscode.workspace.openTextDocument(mainPath);
                    await vscode.window.showTextDocument(doc);
                }
                
                const templateInfo = PROJECT_TEMPLATES[template];
                vscode.window.showInformationMessage(
                    `${templateInfo.icon} Created ${templateInfo.name} project: ${sanitizedName}`
                );
            } else {
                vscode.window.showErrorMessage(result.message);
            }
        }
    );

    context.subscriptions.push(
        participant, 
        previewCommand, 
        refreshTreeCommand,
        previewPartCommand,
        newPartCommand,
        newAssemblyCommand,
        createScaffoldFromProposalCommand,
        createProjectWithTemplateCommand,
        treeView,
        watcher
    );
}

/**
 * Update VS Code context for assembly project detection
 */
function updateAssemblyContext() {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (workspaceFolder) {
        const isAssembly = isAssemblyProject(workspaceFolder.uri.fsPath);
        vscode.commands.executeCommand('setContext', 'cadquery:isAssemblyProject', isAssembly);
    } else {
        vscode.commands.executeCommand('setContext', 'cadquery:isAssemblyProject', false);
    }
}

// Load a specific skill file - checks extension bundle first, then workspace override
function loadSkill(skillName: string, subFolder: string = 'cad-code-generation'): string {
    // 1. Check extension's bundled skills first (always available)
    const extensionSkillPath = path.join(
        extensionContext.extensionPath,
        '.github', 'skills', subFolder, 'SKILL.md'
    );
    
    if (fs.existsSync(extensionSkillPath)) {
        return fs.readFileSync(extensionSkillPath, 'utf-8');
    }
    
    // 2. Check workspace override (user can customize skills per project)
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (workspaceFolder) {
        const localPath = path.join(
            workspaceFolder.uri.fsPath,
            '.github', 'skills', subFolder, 'SKILL.md'
        );
        
        if (fs.existsSync(localPath)) {
            return fs.readFileSync(localPath, 'utf-8');
        }
    }

    console.warn(`Skill not found: ${subFolder}/SKILL.md`);
    return '';
}

// Load skill instructions from SKILL.md file - REMOVED (logic moved to SKILL.md and chatHandler)


// Main chat handler
const chatHandler: vscode.ChatRequestHandler = async (
    request: vscode.ChatRequest,
    context: vscode.ChatContext,
    stream: vscode.ChatResponseStream,
    token: vscode.CancellationToken
): Promise<CadChatResult> => {

    // Handle slash commands
    
    // /new - Create assembly project structure
    if (request.command === 'new') {
        stream.markdown('🏗️ Creating new assembly project...\n\n');
        
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            stream.markdown('⚠️ Open a folder first to create a project.');
            return { metadata: { command: 'new' } };
        }
        
        // Check if assembly.py already exists
        const assemblyPath = path.join(workspaceFolder.uri.fsPath, 'assembly.py');
        if (fs.existsSync(assemblyPath)) {
            stream.markdown('ℹ️ Assembly project already exists. Opening `assembly.py`...\n\n');
            const doc = await vscode.workspace.openTextDocument(assemblyPath);
            await vscode.window.showTextDocument(doc);
        } else {
            // Create standard assembly structure
            const result = await initializeProject(workspaceFolder.uri.fsPath, path.basename(workspaceFolder.uri.fsPath), 'standard');
            
            if (result.success) {
                stream.markdown('✅ Created assembly project structure:\n\n');
                stream.markdown('- `assembly.py` (main assembly)\n');
                stream.markdown('- `parts/` (for individual components)\n');
                stream.markdown('- `config.py` (shared parameters)\n\n');
                
                // Open assembly.py
                const doc = await vscode.workspace.openTextDocument(assemblyPath);
                await vscode.window.showTextDocument(doc);
            } else {
                stream.markdown(`⚠️ ${result.message}\n\n`);
            }
        }
        
        stream.markdown('💡 Start chatting to create parts, e.g., "Create a mounting bracket"');
        return { metadata: { command: 'new' } };
    }

    // /new-project - Create modular assembly project with template selection
    if (request.command === 'new-project') {
        const promptParts = request.prompt.trim().split(/\s+/);
        let projectName = 'my_cad_project';
        let templateType: ProjectTemplate | undefined;
        
        // Parse: "/new-project [template] [name]" or "/new-project [name]"
        for (const part of promptParts) {
            const lower = part.toLowerCase();
            if (lower === 'simple' || lower === 'standard' || lower === 'full') {
                templateType = lower as ProjectTemplate;
            } else if (part && !part.match(/^[\s\?\.\!]+$/)) {  // Filter out punctuation/whitespace
                projectName = part;
            }
        }
        
        // Sanitize project name - replace invalid filename characters
        projectName = projectName
            .replace(/[<>:"|?*\/\\]/g, '_')  // Replace invalid Windows chars
            .replace(/\s+/g, '_')             // Replace spaces
            .replace(/^_+|_+$/g, '')          // Trim underscores
            .toLowerCase();
        
        if (!projectName) projectName = 'my_cad_project';
        
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            stream.markdown('⚠️ Open a folder first to create a project.');
            return { metadata: { command: 'new-project' } };
        }
        
        // If no template specified, show picker
        if (!templateType) {
            stream.markdown('## 📐 Choose a Project Template\n\n');
            stream.markdown('Select the structure that fits your needs:\n\n');
            
            // Show template options with buttons
            for (const [key, template] of Object.entries(PROJECT_TEMPLATES)) {
                stream.markdown(`### ${template.icon} ${template.name}\n`);
                stream.markdown(`${template.description}\n\n`);
                stream.markdown(`**Includes:** ${template.features.join(', ')}\n\n`);
                
                // Create button for each template
                stream.button({
                    command: 'biCad.createProjectWithTemplate',
                    arguments: [key as ProjectTemplate, projectName],
                    title: `Create ${template.name}`
                });
                stream.markdown('\n\n---\n\n');
            }
            
            stream.markdown('💡 **Tip:** You can also specify directly: `/new-project standard my_project`\n');
            return { metadata: { command: 'new-project' } };
        }
        
        // Create project with specified template
        const template = PROJECT_TEMPLATES[templateType];
        stream.markdown(`${template.icon} Creating **${template.name}** project: **${projectName}**...\n\n`);
        
        const result = await initializeProject(
            path.join(workspaceFolder.uri.fsPath, projectName),
            projectName,
            templateType
        );
        
        if (result.success) {
            stream.markdown('✅ **Project created successfully!**\n\n');
            stream.markdown('📁 **Files created:**\n');
            stream.markdown('```\n');
            stream.markdown(`${projectName}/\n`);
            for (const file of result.filesCreated) {
                stream.markdown(`├── ${file}\n`);
            }
            stream.markdown('```\n\n');
            
            // Template-specific next steps
            if (templateType === 'simple') {
                stream.markdown('🎯 **Next steps:**\n');
                stream.markdown('- Open `design.py` and start modeling\n');
                stream.markdown('- Use `/export` to save as STEP\n');
                stream.markdown('- Upgrade later with `/upgrade-project standard`\n');
            } else if (templateType === 'standard') {
                stream.markdown('🎯 **Next steps:**\n');
                stream.markdown('- Use `/new-part <name>` to create parts\n');
                stream.markdown('- Edit `assembly.py` to connect parts\n');
                stream.markdown('- Use constraints: `assy.constrain("part1?face", "part2?face", "Plane")`\n');
            } else {
                stream.markdown('🎯 **Next steps:**\n');
                stream.markdown('- Use `/new-part <name>` and `/new-assembly <name>`\n');
                stream.markdown('- Add vendor parts to `vendor_parts/catalog.json`\n');
                stream.markdown('- Run tests: `pytest tests/`\n');
                stream.markdown('- Update BOM in `exports/bom.csv`\n');
            }
            
            // Refresh tree view
            treeProvider.refresh();
            updateAssemblyContext();
            
            // Open main file
            const mainFile = templateType === 'simple' ? 'design.py' : 'assembly.py';
            const mainPath = path.join(workspaceFolder.uri.fsPath, projectName, mainFile);
            if (fs.existsSync(mainPath)) {
                const doc = await vscode.workspace.openTextDocument(mainPath);
                await vscode.window.showTextDocument(doc);
            }
        } else {
            stream.markdown(`❌ ${result.message}`);
        }
        
        return { metadata: { command: 'new-project' } };
    }

    // /new-part - Create a new part file
    if (request.command === 'new-part') {
        const partName = request.prompt.trim();
        if (!partName) {
            stream.markdown('⚠️ Please provide a part name: `/new-part servo_bracket`');
            return { metadata: { command: 'new-part' } };
        }
        
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            stream.markdown('⚠️ Open a folder first.');
            return { metadata: { command: 'new-part' } };
        }
        
        const result = createPartFile(workspaceFolder.uri.fsPath, partName);
        
        if (result.success && result.filePath) {
            stream.markdown(`✅ **Created part:** \`${result.message}\`\n\n`);
            stream.markdown('📝 Template includes:\n');
            stream.markdown('- `build()` function with parameters\n');
            stream.markdown('- Tagged faces for assembly constraints\n');
            stream.markdown('- Standalone preview support\n\n');
            stream.markdown('💡 Edit the `build()` function to define your part geometry.');
            
            treeProvider.refresh();
            
            // Open the file
            const doc = await vscode.workspace.openTextDocument(result.filePath);
            await vscode.window.showTextDocument(doc);
        } else {
            stream.markdown(`❌ ${result.message}`);
        }
        
        return { metadata: { command: 'new-part' } };
    }

    // /new-assembly - Create a new assembly file
    if (request.command === 'new-assembly') {
        const assemblyName = request.prompt.trim();
        if (!assemblyName) {
            stream.markdown('⚠️ Please provide an assembly name: `/new-assembly arm_section`');
            return { metadata: { command: 'new-assembly' } };
        }
        
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            stream.markdown('⚠️ Open a folder first.');
            return { metadata: { command: 'new-assembly' } };
        }
        
        const result = createAssemblyFile(workspaceFolder.uri.fsPath, assemblyName);
        
        if (result.success && result.filePath) {
            stream.markdown(`✅ **Created assembly:** \`${result.message}\`\n\n`);
            stream.markdown('📝 Template includes:\n');
            stream.markdown('- `build()` function returning Assembly\n');
            stream.markdown('- Part import placeholders\n');
            stream.markdown('- Constraint examples\n\n');
            stream.markdown('💡 Import your parts and define constraints.');
            
            treeProvider.refresh();
            
            // Open the file
            const doc = await vscode.workspace.openTextDocument(result.filePath);
            await vscode.window.showTextDocument(doc);
        } else {
            stream.markdown(`❌ ${result.message}`);
        }
        
        return { metadata: { command: 'new-assembly' } };
    }

    // /scaffold - Create a project with multiple sub-assemblies at once
    if (request.command === 'scaffold') {
        const args = request.prompt.trim();

        if (!args) {
            stream.markdown('⚠️ **Usage:** `/scaffold project_name sub1 sub2 sub3`\n\n');
            stream.markdown('**Example:**\n');
            stream.markdown('```\n/scaffold desktop_vise base fixed_jaw sliding_jaw lead_screw\n```\n\n');
            stream.markdown('This creates:\n');
            stream.markdown('- `desktop_vise/` root project\n');
            stream.markdown('- `desktop_vise/base/assembly.py`\n');
            stream.markdown('- `desktop_vise/fixed_jaw/assembly.py`\n');
            stream.markdown('- etc.\n\n');
            return { metadata: { command: 'scaffold' } };
        }
        
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            stream.markdown('⚠️ Open a folder first.');
            return { metadata: { command: 'scaffold' } };
        }
        
        // Parse: first word is project name, rest are sub-assemblies
        const parts = args.split(/\s+/);
        const projectName = parts[0].replace(/[<>:"|?*\/\\]/g, '_');
        const subAssemblyNames = parts.slice(1);
        
        if (subAssemblyNames.length === 0) {
            stream.markdown('⚠️ Please specify at least one sub-assembly:\n');
            stream.markdown('`/scaffold my_machine base gantry z_axis`\n');
            return { metadata: { command: 'scaffold' } };
        }
        
        stream.markdown(`🏗️ **Scaffolding:** ${projectName}\n\n`);
        stream.markdown('📂 Creating structure:\n```\n');
        stream.markdown(`${projectName}/\n`);
        stream.markdown(`├── assembly.py (main)\n`);
        stream.markdown(`├── config.py\n`);
        stream.markdown(`├── parts/\n`);
        for (const sub of subAssemblyNames) {
            stream.markdown(`├── ${sub}/\n`);
            stream.markdown(`│   └── assembly.py\n`);
        }
        stream.markdown('```\n\n');
        
        const projectPath = path.join(workspaceFolder.uri.fsPath, projectName);
        const subAssemblies = subAssemblyNames.map(name => ({ name, parts: [] }));
        
        const result = await scaffoldProjectTree(projectPath, projectName, subAssemblies);
        
        if (result.success) {
            stream.markdown('✅ **Project scaffolded!**\n\n');
            stream.markdown('🎯 **Next steps:**\n');
            stream.markdown(`1. Open each sub-assembly folder and design its parts\n`);
            stream.markdown(`2. Use \`/new-part name\` inside each sub-folder\n`);
            stream.markdown(`3. Connect sub-assemblies in the main \`assembly.py\`\n\n`);
            stream.markdown('💡 **Tip:** Start with one sub-assembly at a time!');
            
            treeProvider.refresh();
            
            // Open main assembly
            const mainPath = path.join(projectPath, 'assembly.py');
            if (fs.existsSync(mainPath)) {
                const doc = await vscode.workspace.openTextDocument(mainPath);
                await vscode.window.showTextDocument(doc);
            }
        } else {
            stream.markdown(`❌ ${result.message}`);
        }
        
        return { metadata: { command: 'scaffold' } };
    }

    if (request.command === 'export') {
        // Get last generated code from context or ask user to generate first
        const history = context.history;
        let lastCode: string | null = null;
        
        // Find last generated code from chat history
        for (let i = history.length - 1; i >= 0; i--) {
            const turn = history[i];
            if (turn instanceof vscode.ChatResponseTurn) {
                for (const part of turn.response) {
                    if (part instanceof vscode.ChatResponseMarkdownPart) {
                        const code = extractCodeFromMarkdown(part.value.value);
                        if (code) {
                            lastCode = code;
                            break;
                        }
                    }
                }
                if (lastCode) break;
            }
        }
        
        if (!lastCode) {
            stream.markdown('⚠️ No model to export. Generate a model first with a prompt like "create a box 100x50x20mm"');
            return { metadata: { command: 'export' } };
        }
        
        // Parse format from prompt (default to STEP)
        const prompt = request.prompt.toLowerCase();
        let format = 'step';
        let ext = '.step';
        
        if (prompt.includes('stl')) {
            format = 'stl';
            ext = '.stl';
        } else if (prompt.includes('gltf') || prompt.includes('glb')) {
            format = 'glb';
            ext = '.glb';
        }
        
        stream.markdown(`📦 Exporting model as ${format.toUpperCase()}...\n\n`);
        
        // Get workspace folder for export
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            stream.markdown('⚠️ Open a folder first to export files.');
            return { metadata: { command: 'export' } };
        }
        
        // Create exports folder
        const exportsDir = path.join(workspaceFolder.uri.fsPath, 'exports');
        if (!fs.existsSync(exportsDir)) {
            fs.mkdirSync(exportsDir, { recursive: true });
        }
        
        const outputPath = path.join(exportsDir, `model_${Date.now()}${ext}`);
        
        const result = await exportModel(lastCode, extensionContext.extensionPath, outputPath, format);
        
        if (result.success) {
            stream.markdown(`✅ **Exported successfully!**\n\n`);
            stream.markdown(`📁 File: \`${outputPath}\`\n`);
            stream.markdown(`📊 Size: ${result.fileSize} bytes\n\n`);
            
            // Offer to open folder
            const openFolder = 'Open Exports Folder';
            stream.button({ title: openFolder, command: 'revealFileInOS', arguments: [vscode.Uri.file(exportsDir)] });
        } else {
            stream.markdown(`❌ Export failed: ${result.error}\n`);
        }
        
        return { metadata: { command: 'export' } };
    }

    if (request.command === 'preview') {
        stream.markdown('🖼️ Opening 3D preview...\n\n');
        
        // Get code from referenced file or active editor
        let code: string | null = null;
        let fileName = '';
        let filePath = '';
        
        // Check for file reference in the prompt
        for (const ref of request.references) {
            if (ref.value instanceof vscode.Uri) {
                const doc = await vscode.workspace.openTextDocument(ref.value);
                if (doc.fileName.endsWith('.py')) {
                    code = doc.getText();
                    fileName = path.basename(doc.fileName);
                    filePath = doc.fileName;
                    break;
                }
            }
        }
        
        // Fallback to active editor
        if (!code) {
            const editor = vscode.window.activeTextEditor;
            if (editor && editor.document.fileName.endsWith('.py')) {
                code = editor.document.getText();
                fileName = path.basename(editor.document.fileName);
                filePath = editor.document.fileName;
            }
        }
        
        if (!code) {
            stream.markdown('⚠️ No Python file found. Open a .py file or reference one with #file:name.py');
            return { metadata: { command: 'preview' } };
        }
        
        stream.markdown(`📂 Running \`${fileName}\`...\n\n`);
        
        // Execute and preview - pass the actual file path for assembly context
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        const result = await executeCadQuery(code, extensionContext.extensionPath, workspaceFolder, filePath);
        
        if (result.success && result.outputPath) {
            stream.markdown(`✅ Model generated!\n\n`);
            const panel = PreviewPanel.createOrShow(extensionContext.extensionUri);
            panel.loadModel(result.outputPath);
        } else {
            stream.markdown(`❌ Error: ${result.error}\n`);
        }
        
        return { metadata: { command: 'preview' } };
    }

    // Generate CadQuery code using language model (or answer questions - AI decides via SKILL.md)
    stream.progress('Processing request...');

    let generatedCode = '';

    // Get current code from active editor (if it's a .py file)
    let currentCode: string | null = null;
    let targetEditor = vscode.window.activeTextEditor;
    
    // If active editor isn't a .py file, find one in visible editors
    if (!targetEditor || !targetEditor.document.fileName.endsWith('.py')) {
        targetEditor = vscode.window.visibleTextEditors.find(
            e => e.document.fileName.endsWith('.py')
        );
    }
    
    // If still no .py editor, try to find assembly.py or design.py in workspace and open it
    if (!targetEditor) {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (workspaceFolder) {
            // Prefer assembly.py, fallback to design.py for backward compatibility
            const assemblyPath = path.join(workspaceFolder.uri.fsPath, 'assembly.py');
            const designPath = path.join(workspaceFolder.uri.fsPath, 'design.py');
            
            if (fs.existsSync(assemblyPath)) {
                const doc = await vscode.workspace.openTextDocument(assemblyPath);
                targetEditor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
            } else if (fs.existsSync(designPath)) {
                const doc = await vscode.workspace.openTextDocument(designPath);
                targetEditor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
            }
        }
    }
    
    if (targetEditor && targetEditor.document.fileName.endsWith('.py')) {
        // Read from editor (includes unsaved changes)
        currentCode = targetEditor.document.getText();
        stream.markdown(`📂 **Using:** \`${path.basename(targetEditor.document.fileName)}\`\n\n`);
    } else {
        // Fallback: read directly from assembly.py or design.py file
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (workspaceFolder) {
            const assemblyPath = path.join(workspaceFolder.uri.fsPath, 'assembly.py');
            const designPath = path.join(workspaceFolder.uri.fsPath, 'design.py');
            
            if (fs.existsSync(assemblyPath)) {
                currentCode = fs.readFileSync(assemblyPath, 'utf-8');
                stream.markdown(`📂 **Using (from file):** \`assembly.py\`\n\n`);
                // Open the file for later editing
                const doc = await vscode.workspace.openTextDocument(assemblyPath);
                targetEditor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
            } else if (fs.existsSync(designPath)) {
                currentCode = fs.readFileSync(designPath, 'utf-8');
                stream.markdown(`📂 **Using (from file):** \`design.py\`\n\n`);
                // Open the file for later editing
                const doc = await vscode.workspace.openTextDocument(designPath);
                targetEditor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
            }
        }
    }

    // If no editor, try to find last generated code from chat history
    if (!currentCode) {
        for (let i = context.history.length - 1; i >= 0; i--) {
            const turn = context.history[i];
            if (turn instanceof vscode.ChatResponseTurn) {
                for (const part of turn.response) {
                    if (part instanceof vscode.ChatResponseMarkdownPart) {
                        const code = extractCodeFromMarkdown(part.value.value);
                        if (code) {
                            currentCode = code;
                            break;
                        }
                    }
                }
                if (currentCode) break;
            }
        }
    }

    // Get selection context if available
    const selection = getSelectionContext();
    
    // Build context for AI
    let contextPrompt = '';
    
    // Show context gathering to user
    stream.markdown('🔍 **Context**\n\n');
    stream.markdown('| | |\n|:--|:--|\n');
    
    // File info
    if (targetEditor) {
        const fileName = path.basename(targetEditor.document.fileName);
        const lineCount = targetEditor.document.lineCount;
        stream.markdown(`| 📂 File | \`${fileName}\` (${lineCount} lines) |\n`);
    }
    
    // Code is now passed in userPrompt, not here (to make it more prominent)
    
    if (selection) {
        // Convert dimensions from viewer coords (Y=up) to CadQuery coords (Z=up)
        // Viewer: X, Y(up), Z(depth) → CadQuery: X, Y(depth), Z(up)
        const dimsCQ = {
            x: selection.dimensions.x,
            y: selection.dimensions.z,  // Viewer Z → CadQuery Y (width/depth)
            z: selection.dimensions.y   // Viewer Y → CadQuery Z (height)
        };
        
        // Build rich selection context for AI
        let selectionText = `Part dimensions (CadQuery coords): ${dimsCQ.x}×${dimsCQ.y}×${dimsCQ.z}mm (length×width×height)`;
        
        // Part dimensions - show in CadQuery order
        stream.markdown(`| 📐 Part | ${dimsCQ.x}×${dimsCQ.y}×${dimsCQ.z}mm |\n`);
        
        // Face info
        if (selection.face) {
            selectionText += `\nFace: "${selection.face.selector}" (${selection.face.size.width}×${selection.face.size.height}mm)`;
            // Convert face center from viewer coords (Y=up) to CadQuery coords (Z=up)
            const faceCQ = {
                x: selection.face.center.x,
                y: selection.face.center.z,  // Viewer Z → CadQuery Y
                z: selection.face.center.y   // Viewer Y → CadQuery Z
            };
            selectionText += `\nFace center (CadQuery coords): (${faceCQ.x}, ${faceCQ.y}, ${faceCQ.z})`;
            stream.markdown(`| 🎯 Face | \`${selection.face.selector}\` (${selection.face.size.width}×${selection.face.size.height}mm) |\n`);
        }
        
        // Click info - convert from viewer coords to CadQuery coords
        if (selection.click) {
            // Viewer: Y=up, Z=depth. CadQuery: Z=up, Y=depth
            const clickCQ = {
                x: selection.click.point.x,
                y: selection.click.point.z,  // Viewer Z → CadQuery Y
                z: selection.click.point.y   // Viewer Y → CadQuery Z
            };
            
            // Calculate workplane coordinates based on selected face
            let workplaneX = 0, workplaneY = 0;
            const face = selection.face?.selector || '>Z';
            
            if (face === '>Z' || face === '<Z') {
                // Top/bottom: workplane X=world X, Y=world Y
                workplaneX = clickCQ.x;
                workplaneY = clickCQ.y;
            } else if (face === '>Y' || face === '<Y') {
                // Front/back: workplane X=world X, Y=world Z
                workplaneX = clickCQ.x;
                workplaneY = clickCQ.z;
            } else if (face === '>X' || face === '<X') {
                // Left/right: workplane X=world Y, Y=world Z
                workplaneX = clickCQ.y;
                workplaneY = clickCQ.z;
            }
            
            // Send EXACT workplane coordinates for this face
            selectionText += `\nClick point (CadQuery world): X=${clickCQ.x}, Y=${clickCQ.y}, Z=${clickCQ.z}`;
            selectionText += `\nFor face "${face}": use .center(${workplaneX}, ${workplaneY}) to position at click`;
            stream.markdown(`| 📍 Click | **(${clickCQ.x}, ${clickCQ.y}, ${clickCQ.z})** → .center(${workplaneX}, ${workplaneY}) |\n`);
        }
        
        // Material info
        if (selection.material) {
            selectionText += `\nCurrent color: RGB(${selection.material.color.r}, ${selection.material.color.g}, ${selection.material.color.b})`;
            stream.markdown(`| 🎨 Color | RGB(${selection.material.color.r}, ${selection.material.color.g}, ${selection.material.color.b}) |\n`);
        }
        
        contextPrompt += `\n\nSELECTION:\n${selectionText}`;
    } else {
        stream.markdown(`| 📍 Selection | none |\n`);
    }
    
    stream.markdown('\n');

    try {
        // Get available language models
        stream.progress('Generating code...');
        
        const models = await vscode.lm.selectChatModels({
            vendor: 'copilot',
            family: 'gpt-4o'
        });

        if (models.length === 0) {
            stream.markdown('❌ No language model available. Make sure GitHub Copilot is active.');
            return { metadata: { command: 'error' } };
        }

        const model = models[0];

        // Build the user prompt - make CURRENT CODE very prominent
        if (currentCode) {
            // Show user what code we're modifying
            const codeLines = currentCode.split('\n').length;
            stream.markdown(`\n📝 **Modifying existing code** (${codeLines} lines)\n\n`);
        } else {
            stream.markdown(`\n📝 **Creating new code** (no existing code found)\n\n`);
        }

        // --- STEP 1: UNIFIED AI CALL (THINKING + CODING) ---
        // Let the AI decide whether to plan or code directly (defined in SKILL.md)
        let relevantPatterns = '';
        let aiResponse = '';
        
        // Load both skills to create a unified prompt
        const plannerSkill = loadSkill('SKILL.md', 'cad-planner');
        const coderSkill = loadSkill('SKILL.md', 'cad-code-generation');
        
        // Get relevant patterns from user's original prompt (not AI response)
        relevantPatterns = patternIndexer.search(request.prompt);
        if (!relevantPatterns) {
            relevantPatterns = patternIndexer.getAllCritical();
        }
        
        // Build unified skill instructions
        const unifiedSkill = `${plannerSkill}

---

${coderSkill}

## PATTERN LIBRARY (DYNAMIC)
${relevantPatterns}`;
        
        // --- STEP 2: SINGLE AI CALL WITH DEEP REASONING ---
        stream.progress('🧠 Analyzing request...');
        stream.markdown('\n🧠 **AI Processing...**\n\n');
        
        // Build context - SKILL.md defines all AI behavior, we just pass data
        const systemPrompt = currentCode 
            ? `${unifiedSkill}

CURRENT CODE:
\`\`\`python
${currentCode}
\`\`\`

Selection context: ${contextPrompt}`
            : `${unifiedSkill}\n\nContext: ${contextPrompt}`;
        
        const messages = [
            vscode.LanguageModelChatMessage.User(systemPrompt),
            vscode.LanguageModelChatMessage.User(`TASK: "${request.prompt}"`)
        ];
        
        try {
            const response = await model.sendRequest(messages, {}, token);
            
            for await (const chunk of response.text) {
                aiResponse += chunk;
            }
            
            // Extract code from AI response
            const extractedCode = extractCodeFromMarkdown(aiResponse);
            generatedCode = extractedCode || '';
            
            // Check if AI proposed a scaffold structure (parse XML-like tag)
            const scaffoldMatch = aiResponse.match(/<scaffold>([\s\S]*?)<\/scaffold>/i);
            if (scaffoldMatch) {
                // Parse scaffold proposal
                const scaffoldContent = scaffoldMatch[1];
                const projectMatch = scaffoldContent.match(/project:\s*([\w_-]+)/i);
                const assembliesMatch = scaffoldContent.match(/assemblies:([\s\S]*?)(?=\n\S|$)/i);
                
                if (projectMatch && assembliesMatch) {
                    const projectName = projectMatch[1].trim();
                    const assembliesList = assembliesMatch[1]
                        .split('\n')
                        .map(line => line.trim().replace(/^-\s*/, ''))
                        .filter(name => name.length > 0);
                    
                    // Show scaffold proposal to user
                    stream.markdown(`\n## 🏗️ Proposed Project Structure\n\n`);
                    stream.markdown(`**Project:** \`${projectName}\`\n\n`);
                    stream.markdown('**Assemblies:**\n');
                    assembliesList.forEach(asm => stream.markdown(`- \`${asm}/\`\n`));
                    stream.markdown('\n');
                    
                    // Create button to trigger scaffold creation
                    stream.button({
                        command: 'cadquery-cad.createScaffoldFromProposal',
                        arguments: [projectName, assembliesList],
                        title: '✅ Create Project Structure'
                    });
                    stream.markdown('\n\n');
                }
            }
            
            if (!generatedCode) {
                // No code found - show AI response as-is
                stream.markdown(aiResponse);
                return { metadata: { command: 'planning' } };
            }
            
            // Code generated - proceed to execution
            stream.markdown(`✅ **Code generated**\n\n`);
        } catch (err) {
            stream.markdown(`❌ AI request failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
            return { metadata: { command: 'error' } };
        }
        
        // --- STEP 3: SAVE CODE TO FILE ---
        const code = generatedCode;

        // Auto-create assembly structure if no .py file is open
        if (!targetEditor || !targetEditor.document.fileName.endsWith('.py')) {
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            if (workspaceFolder) {
                const assemblyPath = path.join(workspaceFolder.uri.fsPath, 'assembly.py');
                
                // Check if assembly structure exists
                if (!fs.existsSync(assemblyPath)) {
                    // Create standard assembly structure
                    const projectName = path.basename(workspaceFolder.uri.fsPath);
                    await initializeProject(workspaceFolder.uri.fsPath, projectName, 'standard');
                    stream.markdown(`✅ Created assembly project structure\n\n`);
                }
                
                // Create new part file in parts/ folder
                // Try to infer part name from code (function name or first comment)
                let partName = 'part';
                const funcMatch = code.match(/def\s+(\w+)\s*\(/);
                if (funcMatch && funcMatch[1] !== 'build') {
                    partName = funcMatch[1];
                } else {
                    // Use timestamp to ensure unique filename
                    partName = `part_${Date.now()}`;
                }
                
                const partsDir = path.join(workspaceFolder.uri.fsPath, 'parts');
                const partPath = path.join(partsDir, `${partName}.py`);
                
                // Create part file with generated code
                fs.writeFileSync(partPath, code);
                stream.markdown(`✅ Created \`parts/${partName}.py\`\n\n`);
                
                // Open the file in editor
                const doc = await vscode.workspace.openTextDocument(partPath);
                targetEditor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
            }
        } else {
            // Update existing .py file
            const document = targetEditor.document;
            const fullRange = new vscode.Range(
                document.positionAt(0),
                document.positionAt(document.getText().length)
            );
            
            const edit = new vscode.WorkspaceEdit();
            edit.replace(document.uri, fullRange, code);
            await vscode.workspace.applyEdit(edit);
            await document.save();
            
            stream.markdown('✏️ Updated `' + path.basename(document.fileName) + '`\n\n');
        }

        // Execute CadQuery and generate 3D model
        stream.progress('Building 3D model...');

        // --- STEP 4: EXECUTE WITH AUTO-RETRY (ONLY FOR EXECUTION FAILURES) ---
        const MAX_RETRIES = 2;
        let codeToExecute = code;
        let result = await executeCadQuery(codeToExecute, extensionContext.extensionPath, vscode.workspace.workspaceFolders?.[0].uri.fsPath);
        let retryCount = 0;

        // Only retry if execution failed (not if AI was in planning mode)
        while (!result.success && retryCount < MAX_RETRIES && code) {
            retryCount++;
            stream.markdown(`\n⚠️ **Attempt ${retryCount} failed:** ${result.error}\n\n`);
            stream.markdown(`🔄 **Auto-fixing** (attempt ${retryCount + 1}/${MAX_RETRIES + 1})...\n\n`);
            stream.progress(`Fixing code (attempt ${retryCount + 1})...`);

            // Build retry prompt with error context - SKILL.md defines fix behavior
            const retryPrompt = `This CadQuery code execution failed.

ERROR:
\`\`\`
${result.error}
\`\`\`

FAILING CODE:
\`\`\`python
${codeToExecute}
\`\`\`

Analyze the error using your CadQuery expertise:
1. Identify which geometry operation failed (union, fillet, extrude, etc.)
2. Diagnose the root cause (invalid geometry, feature size, workplane issue)
3. Apply proven CadQuery patterns to fix it

Generate complete working code with the fix applied.`;

            const retryMessages = [
                vscode.LanguageModelChatMessage.User(unifiedSkill),
                vscode.LanguageModelChatMessage.User(retryPrompt)
            ];

            try {
                const retryResponse = await model.sendRequest(retryMessages, {}, token);
                let retryCode = '';
                
                stream.markdown('<details><summary>🔧 <b>AI Fix Attempt</b></summary>\n\n');
                for await (const chunk of retryResponse.text) {
                    stream.markdown(chunk);
                    retryCode += chunk;
                }
                stream.markdown('\n</details>\n\n');

                const extractedRetryCode = extractCodeFromMarkdown(retryCode);
                if (extractedRetryCode) {
                    codeToExecute = extractedRetryCode;
                    
                    // Update the file with fixed code
                    if (targetEditor && targetEditor.document.fileName.endsWith('.py')) {
                        const document = targetEditor.document;
                        const fullRange = new vscode.Range(
                            document.positionAt(0),
                            document.positionAt(document.getText().length)
                        );
                        const edit = new vscode.WorkspaceEdit();
                        edit.replace(document.uri, fullRange, codeToExecute);
                        await vscode.workspace.applyEdit(edit);
                        await document.save();
                    }
                    
                    // Retry execution
                    result = await executeCadQuery(codeToExecute, extensionContext.extensionPath, vscode.workspace.workspaceFolders?.[0].uri.fsPath);
                } else {
                    stream.markdown('⚠️ Could not extract fixed code from response.\n');
                    break;
                }
            } catch (retryError) {
                stream.markdown(`⚠️ Retry failed: ${retryError instanceof Error ? retryError.message : 'Unknown error'}\n`);
                break;
            }
        }

        if (result.success && result.outputPath) {
            if (retryCount > 0) {
                stream.markdown(`✅ Fixed after ${retryCount} retry(s)!\n`);
            } else {
                stream.markdown(`✅ Model ready!\n`);
            }
            
            stream.markdown('\n🖼️ 3D Preview updated\n');
            
            // Open preview panel and load model - don't reveal to avoid panel resize
            const panel = PreviewPanel.createOrShow(extensionContext.extensionUri, false);
            panel.loadModel(result.outputPath);
        } else {
            stream.markdown(`❌ Build failed after ${retryCount + 1} attempts\n`);
            stream.markdown('💡 **Tip:** Check the code in the editor or try a simpler prompt.\n');
            return { metadata: { command: 'error' } };
        }

    } catch (error) {
        stream.markdown(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return { metadata: { command: 'error' } };
    }

    return { metadata: { command: 'create' } };
};

export function deactivate() {
    console.log('CadQuery CAD extension deactivated');
}
