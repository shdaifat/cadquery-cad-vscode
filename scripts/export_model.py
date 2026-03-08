#!/usr/bin/env python3
"""
CadQuery Model Exporter
Exports CadQuery models to various formats (STEP, STL, GLTF).
"""

import sys
import json
import os
import warnings

warnings.filterwarnings('ignore')


def export_model(code: str, output_path: str, format: str = 'gltf') -> dict:
    """Execute CadQuery code and export to specified format."""
    try:
        import cadquery as cq
        from cadquery import exporters
        
        # Execute the code in a namespace with cadquery available
        namespace = {'cq': cq}
        exec(code, namespace)
        
        # Get the result
        if 'result' not in namespace:
            return {'success': False, 'error': 'Code must define a "result" variable'}
        
        result = namespace['result']
        
        # Export based on format
        format_lower = format.lower()
        
        if format_lower in ['step', 'stp']:
            exporters.export(result, output_path)
        elif format_lower == 'stl':
            exporters.export(result, output_path, tolerance=0.01, angularTolerance=0.1)
        elif format_lower in ['gltf', 'glb']:
            # Get color from code if defined
            if 'color' in namespace:
                c = namespace['color']
                model_color = cq.Color(c[0], c[1], c[2])
            else:
                model_color = cq.Color(0.2, 0.6, 0.9)
            
            assy = cq.Assembly()
            assy.add(result, name='model', color=model_color)
            assy.save(output_path)
        else:
            return {'success': False, 'error': f'Unsupported format: {format}'}
        
        file_size = os.path.getsize(output_path)
        
        return {
            'success': True,
            'outputPath': output_path,
            'fileSize': file_size,
            'format': format_lower
        }
        
    except Exception as e:
        return {
            'success': False,
            'error': str(e)
        }


def main():
    if len(sys.argv) < 3:
        print(json.dumps({
            'success': False, 
            'error': 'Usage: export_model.py <output_path> <code_file> [format]'
        }))
        sys.exit(1)
    
    output_path = sys.argv[1]
    code_file = sys.argv[2]
    format = sys.argv[3] if len(sys.argv) > 3 else 'gltf'
    
    try:
        with open(code_file, 'r', encoding='utf-8') as f:
            code = f.read()
    except Exception as e:
        print(json.dumps({'success': False, 'error': f'Failed to read code file: {e}'}))
        sys.exit(1)
    
    result = export_model(code, output_path, format)
    print(json.dumps(result))
    sys.stdout.flush()
    
    sys.exit(0 if result['success'] else 1)


if __name__ == '__main__':
    main()
