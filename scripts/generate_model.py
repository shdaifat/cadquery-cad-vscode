#!/usr/bin/env python3
"""
CadQuery Model Generator
Executes CadQuery code and exports to GLTF for 3D preview.
"""

import sys
import json
import tempfile
import os
import warnings

# Suppress all warnings to keep stdout clean for JSON parsing
warnings.filterwarnings('ignore')

def generate_model(code: str, output_path: str, project_root: str = '', code_file: str = '') -> dict:
    """Execute CadQuery code and export to GLTF."""
    try:
        import cadquery as cq
        import importlib.util
        
        # Check if code is calling build() from assembly - special handling needed
        is_assembly = 'from .' in code or 'build()' in code
        
        if is_assembly and project_root and code_file:
            # For assembly files, we need to properly import the module
            original_cwd = os.getcwd()
            original_path = sys.path.copy()
            
            try:
                os.chdir(project_root)
                sys.path.insert(0, project_root)
                
                # Determine module name from the code file path
                # e.g., cnc_machine/assembly.py -> cnc_machine.assembly
                rel_path = os.path.relpath(code_file, project_root)
                module_name = rel_path.replace(os.sep, '.').replace('/', '.').rstrip('.py')
                if module_name.endswith('.py'):
                    module_name = module_name[:-3]
                
                # Load and execute the actual module file (not temp file)
                # This allows relative imports to work correctly
                spec = importlib.util.spec_from_file_location(module_name, code_file, 
                    submodule_search_locations=[os.path.dirname(code_file)])
                if spec is None or spec.loader is None:
                    return {'success': False, 'error': f'Could not load module spec for {code_file}'}
                
                module = importlib.util.module_from_spec(spec)
                
                # Set up parent package for relative imports
                package_parts = module_name.rsplit('.', 1)
                if len(package_parts) > 1:
                    parent_name = package_parts[0]
                    # Ensure parent package exists in sys.modules
                    if parent_name not in sys.modules:
                        parent_spec = importlib.util.spec_from_file_location(
                            parent_name,
                            os.path.join(project_root, parent_name, '__init__.py'),
                            submodule_search_locations=[os.path.join(project_root, parent_name)]
                        )
                        if parent_spec and parent_spec.loader:
                            parent_module = importlib.util.module_from_spec(parent_spec)
                            sys.modules[parent_name] = parent_module
                            parent_spec.loader.exec_module(parent_module)
                
                sys.modules[module_name] = module
                spec.loader.exec_module(module)
                
                # Get result from the module
                if hasattr(module, 'result'):
                    namespace = {'result': module.result, 'cq': cq}
                elif hasattr(module, 'build'):
                    # Call build() to get the assembly
                    result = module.build()
                    namespace = {'result': result, 'cq': cq}
                else:
                    return {'success': False, 'error': 'Module must define either "result" variable or "build()" function'}
                    
            finally:
                os.chdir(original_cwd)
                sys.path = original_path
        else:
            # For simple files, execute normally
            namespace = {'cq': cq}
            exec(code, namespace)
        
        # Get the result
        if 'result' not in namespace:
            # Provide detailed error with examples
            error_msg = '''Code must define a "result" variable at module level.

❌ WRONG (result hidden in if-block):
if __name__ == "__main__":
    result = build()

❌ WRONG (result hidden in function):
def create_model():
    result = cq.Workplane("XY").box(10, 10, 10)

✅ CORRECT (result at module level):
result = build()

✅ CORRECT (direct assignment):
result = cq.Workplane("XY").box(10, 10, 10)

The execution environment does NOT define __name__, so if-blocks checking it will never run.
Always assign "result" directly at module level.'''
            return {'success': False, 'error': error_msg}
        
        result = namespace['result']
        
        # Handle both Assembly and Workplane objects
        if isinstance(result, cq.Assembly):
            # Already an assembly, just export
            result.save(output_path)
        else:
            # Wrap in assembly for GLTF export
            # Get color from code if defined, otherwise use default blue
            if 'color' in namespace:
                c = namespace['color']
                model_color = cq.Color(c[0], c[1], c[2])
            else:
                model_color = cq.Color(0.2, 0.6, 0.9)  # Default nice blue
            
            assy = cq.Assembly()
            assy.add(result, name='model', color=model_color)
            assy.save(output_path)
        
        # Get file size for verification
        file_size = os.path.getsize(output_path)
        
        return {
            'success': True,
            'outputPath': output_path,
            'fileSize': file_size
        }
        
    except Exception as e:
        import traceback
        # Capture full traceback with line numbers for better debugging
        error_details = traceback.format_exc()
        error_str = str(e)
        
        # Enhance common error messages with helpful guidance
        if 'StdFail_NotDone' in error_str or 'BRep_API' in error_str:
            error_str = f'''{error_str}

💡 This is a geometry error. Common causes:
- Fillet radius too large for edge
- Boolean operation on invalid geometry
- Feature size conflicts with model dimensions

Try:
- Reduce fillet/chamfer radius
- Simplify geometry (remove some features)
- Check that holes/cuts don't exceed part boundaries'''
        
        elif 'cannot import name' in error_str or 'No module named' in error_str:
            error_str = f'''{error_str}

💡 Import error. For sub-assemblies:
- Use: from .part_name import PartClass
- Ensure __init__.py exists in folder
- File name must match: base_plate.py → from .base_plate import BasePlate'''
        
        elif '__name__' in error_str or 'KeyError' in error_str and '__name__' in error_details:
            error_str = '''Error: Code references __name__ variable which doesn't exist in execution environment.

❌ WRONG:
if __name__ == "__main__":
    result = build()

✅ CORRECT:
result = build()

Remove all if __name__ == "__main__" blocks and assign result directly at module level.'''
        
        return {
            'success': False,
            'error': error_str,
            'traceback': error_details
        }

def main():
    """Main entry point - reads code from stdin or file."""
    import traceback
    
    if len(sys.argv) < 2:
        print(json.dumps({'success': False, 'error': 'Usage: generate_model.py <output_path> [temp_code_file] [actual_code_file] [project_root]'}))
        sys.exit(1)
    
    # Convert forward slashes back to OS-appropriate separators
    # Args: output_path, temp_code_file, actual_code_file (for package context), project_root
    output_path = sys.argv[1].replace('/', os.sep)
    temp_code_file = sys.argv[2].replace('/', os.sep) if len(sys.argv) >= 3 else ''
    actual_code_file = sys.argv[3].replace('/', os.sep) if len(sys.argv) >= 4 else ''
    project_root = sys.argv[4].replace('/', os.sep) if len(sys.argv) >= 5 else ''
    
    # Read code from temp file or stdin
    if temp_code_file:
        try:
            with open(temp_code_file, 'r', encoding='utf-8') as f:
                code = f.read()
        except Exception as e:
            print(json.dumps({'success': False, 'error': f'Failed to read code file: {e}'}))
            sys.exit(1)
    else:
        code = sys.stdin.read()
    
    # Pass actual_code_file for package context (not temp file)
    result = generate_model(code, output_path, project_root, actual_code_file)
    print(json.dumps(result))
    sys.stdout.flush()
    
    sys.exit(0 if result['success'] else 1)

if __name__ == '__main__':
    # Add project root to sys.path if provided
    # This allows importing modules from the project directory
    if len(sys.argv) >= 5:
        project_root = sys.argv[4].replace('/', os.sep)
        if project_root and os.path.isdir(project_root):
            sys.path.insert(0, project_root)

    main()
