import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Tree item representing a part, assembly, or folder in the CAD project
 */
export class AssemblyTreeItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly filePath?: string,
        public readonly itemType?: 'part' | 'assembly' | 'main' | 'config' | 'folder'
    ) {
        super(label, collapsibleState);
        
        this.tooltip = filePath || label;
        this.contextValue = itemType || 'folder';
        
        // Set icons based on type
        switch (itemType) {
            case 'part':
                this.iconPath = new vscode.ThemeIcon('symbol-misc');
                break;
            case 'assembly':
                this.iconPath = new vscode.ThemeIcon('symbol-class');
                break;
            case 'main':
                this.iconPath = new vscode.ThemeIcon('package');
                break;
            case 'config':
                this.iconPath = new vscode.ThemeIcon('settings-gear');
                break;
            case 'folder':
                this.iconPath = new vscode.ThemeIcon('folder');
                break;
        }
        
        // Make files clickable to open
        if (filePath && itemType !== 'folder') {
            this.command = {
                command: 'vscode.open',
                title: 'Open File',
                arguments: [vscode.Uri.file(filePath)]
            };
        }
    }
}

/**
 * Provides tree data for the CAD Assembly view
 */
export class AssemblyTreeProvider implements vscode.TreeDataProvider<AssemblyTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AssemblyTreeItem | undefined | null | void> = 
        new vscode.EventEmitter<AssemblyTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AssemblyTreeItem | undefined | null | void> = 
        this._onDidChangeTreeData.event;

    private workspaceRoot: string | undefined;

    constructor() {
        this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: AssemblyTreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: AssemblyTreeItem): Promise<AssemblyTreeItem[]> {
        if (!this.workspaceRoot) {
            return [];
        }

        // Check if this is an assembly project
        const isAssemblyProject = this.isAssemblyProject();
        if (!isAssemblyProject && !element) {
            return [];
        }

        if (!element) {
            // Root level - show project structure
            return this.getRootItems();
        }

        // Get children of a folder
        if (element.filePath && element.itemType === 'folder') {
            return this.getFolderItems(element.filePath);
        }

        return [];
    }

    /**
     * Check if current workspace is an assembly project
     */
    isAssemblyProject(): boolean {
        if (!this.workspaceRoot) {
            return false;
        }

        // Check for assembly project indicators
        const hasPartsFolder = fs.existsSync(path.join(this.workspaceRoot, 'parts'));
        const hasAssembliesFolder = fs.existsSync(path.join(this.workspaceRoot, 'assemblies'));
        const hasMainPy = fs.existsSync(path.join(this.workspaceRoot, 'main.py'));
        const hasConfig = fs.existsSync(path.join(this.workspaceRoot, 'config.py'));

        return (hasPartsFolder || hasAssembliesFolder) && (hasMainPy || hasConfig);
    }

    /**
     * Get root level items
     */
    private getRootItems(): AssemblyTreeItem[] {
        if (!this.workspaceRoot) {
            return [];
        }

        const items: AssemblyTreeItem[] = [];

        // Main.py at top
        const mainPath = path.join(this.workspaceRoot, 'main.py');
        if (fs.existsSync(mainPath)) {
            items.push(new AssemblyTreeItem(
                '🎯 main.py',
                vscode.TreeItemCollapsibleState.None,
                mainPath,
                'main'
            ));
        }

        // Config.py
        const configPath = path.join(this.workspaceRoot, 'config.py');
        if (fs.existsSync(configPath)) {
            items.push(new AssemblyTreeItem(
                '⚙️ config.py',
                vscode.TreeItemCollapsibleState.None,
                configPath,
                'config'
            ));
        }

        // Parts folder
        const partsPath = path.join(this.workspaceRoot, 'parts');
        if (fs.existsSync(partsPath)) {
            items.push(new AssemblyTreeItem(
                '🔧 parts',
                vscode.TreeItemCollapsibleState.Expanded,
                partsPath,
                'folder'
            ));
        }

        // Assemblies folder
        const assembliesPath = path.join(this.workspaceRoot, 'assemblies');
        if (fs.existsSync(assembliesPath)) {
            items.push(new AssemblyTreeItem(
                '🧩 assemblies',
                vscode.TreeItemCollapsibleState.Expanded,
                assembliesPath,
                'folder'
            ));
        }

        // Vendor parts folder
        const vendorPath = path.join(this.workspaceRoot, 'vendor_parts');
        if (fs.existsSync(vendorPath)) {
            items.push(new AssemblyTreeItem(
                '📦 vendor_parts',
                vscode.TreeItemCollapsibleState.Collapsed,
                vendorPath,
                'folder'
            ));
        }

        return items;
    }

    /**
     * Get items in a folder
     */
    private getFolderItems(folderPath: string): AssemblyTreeItem[] {
        if (!fs.existsSync(folderPath)) {
            return [];
        }

        const items: AssemblyTreeItem[] = [];
        const files = fs.readdirSync(folderPath);

        for (const file of files) {
            const filePath = path.join(folderPath, file);
            const stat = fs.statSync(filePath);

            // Skip __pycache__ and __init__.py
            if (file === '__pycache__' || file === '__init__.py') {
                continue;
            }

            if (stat.isDirectory()) {
                items.push(new AssemblyTreeItem(
                    file,
                    vscode.TreeItemCollapsibleState.Collapsed,
                    filePath,
                    'folder'
                ));
            } else if (file.endsWith('.py')) {
                // Determine if it's a part or assembly based on parent folder
                const parentFolder = path.basename(folderPath);
                const itemType = parentFolder === 'assemblies' ? 'assembly' : 'part';
                
                items.push(new AssemblyTreeItem(
                    file.replace('.py', ''),
                    vscode.TreeItemCollapsibleState.None,
                    filePath,
                    itemType
                ));
            } else if (file.endsWith('.step') || file.endsWith('.stp')) {
                // Vendor STEP files
                items.push(new AssemblyTreeItem(
                    file,
                    vscode.TreeItemCollapsibleState.None,
                    filePath,
                    'part'
                ));
            }
        }

        return items;
    }

    /**
     * Update workspace root when folders change
     */
    updateWorkspaceRoot(): void {
        this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        this.refresh();
    }
}
