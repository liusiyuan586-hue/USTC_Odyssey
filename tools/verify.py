import bpy,json
from pathlib import Path
s=bpy.context.scene
meta=json.loads(Path('public/assets/campus/metadata.json').read_text())
assert sorted(c.name for c in s.collection.children)==sorted(meta['categories'])
out={}
for c in s.collection.children:
    out[c.name]=dict(objects=len(c.objects),meshes=len(set(o.data for o in c.objects if o.type=='MESH')),
                     triangles=sum(len(o.data.loop_triangles) for o in c.objects if o.type=='MESH'))
assert out['Colliders']['triangles']==meta['collision']['triangles']
print('Total',sum(v['triangles'] for k,v in out.items() if k!='Colliders'))
assert sum(v['triangles'] for k,v in out.items() if k!='Colliders')==meta['visual']['triangles']
Path('reports/game_collections.json').write_text(json.dumps(out,indent=2))
print(out)


