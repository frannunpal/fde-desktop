#!/bin/bash
# Export FDE login scene from Blender to GLB with Draco compression
# Usage: ./scripts/export_login.sh [path/to/scene.blend]
#
# Default: /tmp/fde_login_scene.blend
# Output: public/assets/fde_login_scene.glb

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BLEND_FILE="${1:-/tmp/fde_login_scene.blend}"
OUTPUT="$PROJECT_DIR/public/assets/fde_login_scene.glb"

if [ ! -f "$BLEND_FILE" ]; then
  echo "❌ Blend file not found: $BLEND_FILE"
  echo "Usage: $0 [path/to/scene.blend]"
  exit 1
fi

echo "🔮 Exporting $BLEND_FILE → $OUTPUT"

# Create temp Python script for export
TMP_SCRIPT=$(mktemp)
cat > "$TMP_SCRIPT" << 'PYEOF'
import bpy, os, sys

blend_path = sys.argv[sys.argv.index('--') + 1]
output_path = sys.argv[sys.argv.index('--') + 2]

bpy.ops.wm.open_mainfile(filepath=blend_path)
bpy.ops.object.select_all(action='SELECT')

bpy.ops.export_scene.gltf(
    filepath=output_path,
    export_format='GLB',
    use_selection=True,
    export_materials='EXPORT',
    export_apply=True,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_yup=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
)

size_kb = os.path.getsize(output_path) / 1024
print(f"✅ Exported: {size_kb:.0f} KB")
PYEOF

blender --background "$BLEND_FILE" --python "$TMP_SCRIPT" -- "$BLEND_FILE" "$OUTPUT" 2>&1 | tail -3
rm "$TMP_SCRIPT"

echo "✨ Done! Refresh the browser to see changes."
