"""Run in Blender with Kitchen.blend open, passing the output GLB path after --."""
import sys
import bpy

assets = [c for c in bpy.data.collections if c.asset_data]
for collection in assets:
    root, = [o for o in collection.objects if not o.parent]
    root["title"] = collection.name
    root["category"] = next(c.name.split(maxsplit=1)[-1]
                            for c in bpy.context.scene.collection.children
                            if collection.name in c.children)
    for obj in collection.objects:
        obj.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=sys.argv[-1], export_format='GLB', use_selection=True,
    export_apply=True, export_extras=True, export_animations=False,
    export_yup=True, export_texcoords=False,
)
