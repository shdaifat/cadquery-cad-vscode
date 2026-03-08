import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

interface PatternSection {
    title: string;
    content: string;
    keywords: string[];
}

export class PatternIndexer {
    private patternsPath: string;
    private sections: PatternSection[] = [];
    private initialized = false;

    constructor(extensionPath: string) {
        // 1. Check extension's bundled patterns first (always available)
        const extensionPatternsPath = path.join(extensionPath, 'docs', 'CADQUERY_PATTERNS.md');
        if (fs.existsSync(extensionPatternsPath)) {
            this.patternsPath = extensionPatternsPath;
            return;
        }
        
        // 2. Check workspace patterns (for project-specific overrides)
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (workspaceFolder) {
            const workspacePatternsPath = path.join(workspaceFolder.uri.fsPath, 'docs', 'CADQUERY_PATTERNS.md');
            if (fs.existsSync(workspacePatternsPath)) {
                this.patternsPath = workspacePatternsPath;
                return;
            }
        }
        
        this.patternsPath = '';
    }

    public refresh(): void {
        if (!this.patternsPath || !fs.existsSync(this.patternsPath)) {
            console.warn("Pattern file not found:", this.patternsPath);
            return;
        }

        const content = fs.readFileSync(this.patternsPath, 'utf-8');
        this.parseMarkdown(content);
        this.initialized = true;
    }

    private parseMarkdown(content: string) {
        const lines = content.split('\n');
        let currentSection: PatternSection | null = null;

        for (const line of lines) {
            if (line.startsWith('## ')) {
                if (currentSection) {
                    this.sections.push(currentSection);
                }
                const title = line.replace('## ', '').trim();
                currentSection = {
                    title: title,
                    content: line + '\n',
                    keywords: this.extractKeywords(title)
                };
            } else if (currentSection) {
                currentSection.content += line + '\n';
                // Add words from content to keywords (simple simulation of indexing)
                // In a real RAG, we would vector embed this.
                // For now, checks if lines are code blocks or text
                if (!line.trim().startsWith('```') && line.length > 5) {
                     // Very naive keyword extraction from text lines
                     const words = line.toLowerCase().match(/\b(\w+)\b/g);
                     if (words) {
                         words.forEach(w => {
                             if (w.length > 3 && !currentSection!.keywords.includes(w)) {
                                 currentSection!.keywords.push(w);
                             }
                         });
                     }
                }
            }
        }
        if (currentSection) {
            this.sections.push(currentSection);
        }
    }

    private extractKeywords(text: string): string[] {
        return text.toLowerCase().match(/\b(\w+)\b/g) || [];
    }

    public search(userQuery: string): string {
        if (!this.initialized) this.refresh();

        const queryTerms = userQuery.toLowerCase().match(/\b(\w{3,})\b/g) || [];
        if (queryTerms.length === 0) return this.getAllCritical();

        // Synonym expansion for better matching
        const synonyms: Record<string, string[]> = {
            'hole': ['hole', 'drill', 'bore', 'cbore', 'csk', 'counterbore', 'countersink'],
            'cylinder': ['cylinder', 'tube', 'rod', 'pipe', 'circle'],
            'box': ['box', 'cube', 'rect', 'rectangle', 'block'],
            'fillet': ['fillet', 'round', 'radius', 'chamfer'],
            'extrude': ['extrude', 'push', 'pull', 'height'],
            'cut': ['cut', 'subtract', 'remove', 'boolean'],
            'mount': ['mount', 'bracket', 'holder', 'plate'],
            'shell': ['shell', 'hollow', 'wall', 'thickness'],
        };

        // Expand query terms with synonyms
        const expandedTerms = new Set<string>();
        for (const term of queryTerms) {
            expandedTerms.add(term);
            // Check if this term has synonyms
            for (const [key, syns] of Object.entries(synonyms)) {
                if (syns.includes(term) || key === term) {
                    syns.forEach(s => expandedTerms.add(s));
                }
            }
        }

        const scoredSections = this.sections.map(section => {
            // Always include CRITICAL or GOTCHAS with high base score
            let score = 0;
            if (section.title.toUpperCase().includes('CRITICAL') || 
                section.title.toUpperCase().includes('GOTCHA') ||
                section.title.toUpperCase().includes('INCREMENTAL')) {
                score = 100; // Always include
            }
            
            // Score based on term matches with word boundaries
            for (const term of expandedTerms) {
                const termRegex = new RegExp(`\\b${term}\\b`, 'gi');
                const titleMatches = (section.title.match(termRegex) || []).length;
                const bodyMatches = (section.content.match(termRegex) || []).length;
                score += titleMatches * 10 + bodyMatches * 2;
            }

            return { section, score };
        });

        // Sort by score and take top matches (minimum score threshold)
        const relevantSections = scoredSections
            .filter(s => s.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 8)  // Limit to top 8 sections to avoid context bloat
            .map(s => s.section);

        if (relevantSections.length === 0) {
            return this.getAllCritical();
        }

        return relevantSections.map(s => s.content).join('\n---\n');
    }

    public getAllCritical(): string {
        if (!this.initialized) this.refresh();
        return this.sections
            .filter(s => s.title.toUpperCase().includes('CRITICAL') || s.title.toUpperCase().includes('GOTCHA'))
            .map(s => s.content)
            .join('\n');
    }
}
