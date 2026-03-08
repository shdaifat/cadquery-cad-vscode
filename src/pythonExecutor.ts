import * as vscode from 'vscode';
import { spawn } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

export interface ExecutionResult {
    success: boolean;
    outputPath?: string;
    fileSize?: number;
    error?: string;
}

/**
 * Get conda path
 */
function getCondaPath(): string {
    const home = os.homedir();
    // Common conda locations on Windows
    const condaPaths = [
        path.join(home, 'anaconda3', 'Scripts', 'conda.exe'),
        path.join(home, 'miniconda3', 'Scripts', 'conda.exe'),
        'conda' // fallback to PATH
    ];
    
    for (const p of condaPaths) {
        if (p === 'conda' || fs.existsSync(p)) {
            return p;
        }
    }
    return 'conda';
}

/**
 * Finds the root of a Python project by traversing up from a file's path.
 * The project root is considered the first directory *containing* the package,
 * i.e., the parent of the top-most directory that has an __init__.py file.
 * @param startPath The path to the file to start searching from.
 * @param workspaceRoot The absolute path to the workspace root, to prevent searching beyond it.
 * @returns The path to the project root.
 */
function findProjectRoot(startPath: string, workspaceRoot: string): string {
    let currentPath = path.dirname(startPath);
    let isPackage = fs.existsSync(path.join(currentPath, '__init__.py'));
    let lastPackagePath = isPackage ? currentPath : '';

    while (isPackage && currentPath !== workspaceRoot && currentPath !== path.dirname(currentPath)) {
        const parentPath = path.dirname(currentPath);
        if (fs.existsSync(path.join(parentPath, '__init__.py'))) {
            currentPath = parentPath;
            lastPackagePath = currentPath;
        } else {
            // Parent is not a package, so currentPath is the top-level package dir.
            // The project root is the parent of this top-level package.
            return parentPath;
        }
    }
    
    // If we walked all the way up to the workspace root, return it.
    // Or if the file wasn't in a package to begin with, return its directory.
    return lastPackagePath ? path.dirname(lastPackagePath) : path.dirname(startPath);
}

/**
 * Execute CadQuery code and generate GLTF model
 */
export async function executeCadQuery(
    code: string, 
    extensionPath: string,
    projectPath?: string,
    codeFilePath?: string
): Promise<ExecutionResult> {
    return new Promise((resolve) => {
        const condaPath = getCondaPath();
        const scriptPath = path.join(extensionPath, 'scripts', 'generate_model.py');
        
        // Create temp file for output
        const tempDir = os.tmpdir();
        const outputPath = path.join(tempDir, `cadquery_${Date.now()}.glb`);
        
        // Create temp file for code
        const codePath = path.join(tempDir, `cadquery_code_${Date.now()}.py`);
        fs.writeFileSync(codePath, code, 'utf-8');
        
        // Build command for shell execution
        // Normalize paths to forward slashes for Python compatibility
        const normalizedCodePath = codePath.replace(/\\/g, '/');
        const normalizedOutputPath = outputPath.replace(/\\/g, '/');
        let command = `"${condaPath}" run -n cadquery --no-capture-output python "${scriptPath}" "${normalizedOutputPath}" "${normalizedCodePath}"`;
        
        const isAssembly = code.includes('from .') || code.includes('build()');
        let effectiveProjectPath = projectPath;

        if (isAssembly && codeFilePath && projectPath) {
            effectiveProjectPath = findProjectRoot(codeFilePath, projectPath);
        }

        // Add code file path if available (for assembly package context)
        if (codeFilePath) {
            const normalizedCodeFilePath = codeFilePath.replace(/\\/g, '/');
            command += ` "${normalizedCodeFilePath}"`;
        }
        
        // Add project path if available to support local imports
        if (effectiveProjectPath) {
            const normalizedProjectPath = effectiveProjectPath.replace(/\\/g, '/');
            command += ` "${normalizedProjectPath}"`;
        }
        
        console.log('Executing command:', command);
        
        // Use exec instead of spawn for better Windows compatibility
        const { exec } = require('child_process');
        
        exec(command, { 
            cwd: path.dirname(scriptPath),
            timeout: 60000,
            maxBuffer: 1024 * 1024
        }, (error: any, stdout: string, stderr: string) => {
            // Clean up temp code file
            try { fs.unlinkSync(codePath); } catch {}
            
            console.log('CadQuery stdout:', stdout);
            console.log('CadQuery stderr:', stderr);
            console.log('CadQuery error:', error?.message);
            
            if (error) {
                resolve({
                    success: false,
                    error: `Execution error: ${error.message}. stderr: ${stderr || 'none'}. stdout: ${stdout || 'none'}`
                });
                return;
            }
            
            // Find JSON object in output - look for the last complete JSON object
            // (conda run may add warnings before the JSON output)
            // Updated regex to handle multi-line JSON with traceback field
            const jsonMatch = stdout.match(/\{"success":\s*(true|false)[\s\S]*?\}(?:\s*$)/m);
            if (!jsonMatch) {
                resolve({
                    success: false,
                    error: `No JSON in output. stdout: ${stdout?.substring(0, 200) || 'empty'}, stderr: ${stderr?.substring(0, 200) || 'empty'}`
                });
                return;
            }
            
            try {
                const result = JSON.parse(jsonMatch[0]);
                // If there's a traceback, append it to the error for more context
                if (result.traceback && !result.success) {
                    result.error = `${result.error}\n\nTraceback:\n${result.traceback}`;
                }
                resolve(result);
            } catch (e) {
                resolve({
                    success: false,
                    error: `Failed to parse JSON: ${e}. Raw: ${jsonMatch[0].substring(0, 100)}`
                });
            }
        });
    });
}

/**
 * Extract Python code from markdown code block
 */
export function extractCodeFromMarkdown(text: string): string | null {
    const match = text.match(/```python\n([\s\S]*?)```/);
    return match ? match[1].trim() : null;
}

/**
 * Export model to specified format (STEP, STL, etc.)
 */
export async function exportModel(
    code: string,
    extensionPath: string,
    outputPath: string,
    format: string
): Promise<ExecutionResult> {
    return new Promise((resolve) => {
        const condaPath = getCondaPath();
        const scriptPath = path.join(extensionPath, 'scripts', 'export_model.py');
        
        // Create temp file for code
        const tempDir = os.tmpdir();
        const codePath = path.join(tempDir, `cadquery_export_${Date.now()}.py`);
        fs.writeFileSync(codePath, code, 'utf-8');
        
        const command = `"${condaPath}" run -n cadquery --no-capture-output python "${scriptPath}" "${outputPath}" "${codePath}" "${format}"`;
        
        console.log('Export command:', command);
        
        const { exec } = require('child_process');
        
        exec(command, { 
            cwd: path.dirname(scriptPath),
            timeout: 120000,
            maxBuffer: 1024 * 1024
        }, (error: any, stdout: string, stderr: string) => {
            try { fs.unlinkSync(codePath); } catch {}
            
            console.log('Export result:', { stdout, stderr, error: error?.message });
            
            if (error && !stdout.includes('"success"')) {
                resolve({
                    success: false,
                    error: `Export error: ${error.message}`
                });
                return;
            }
            
            const jsonMatch = stdout.match(/\{"success":\s*(true|false)[^}]*\}/);
            if (!jsonMatch) {
                resolve({
                    success: false,
                    error: `No JSON in output. stdout: ${stdout?.substring(0, 200) || 'empty'}`
                });
                return;
            }
            
            try {
                const result = JSON.parse(jsonMatch[0]);
                resolve(result);
            } catch (e) {
                resolve({
                    success: false,
                    error: `Failed to parse JSON: ${e}`
                });
            }
        });
    });
}
