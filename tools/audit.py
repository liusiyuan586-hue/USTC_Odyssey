"""Run from project root with Blender -b SOURCE --disable-autoexec -P tools/audit.py."""
import bpy, numpy as np, json, hashlib, collections
from pathlib import Path
s=bpy.context.scene
reports=Path('reports')
reports.mkdir(exist_ok=True)
def write(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
def field(items,name,width=1,dtype=np.int32):
    a=np.empty(len(items)*width,dtype)
    items.foreach_get(name,a)
    return a.reshape(-1,width) if width>1 else a
def arrays(o,m):
    mat=np.asarray(o.matrix_world)
    v=field(m.vertices,'co',3,np.float32)@mat[:3,:3].T+mat[:3,3]
    t=field(m.loop_triangles,'vertices',3)
    mi=field(m.loop_triangles,'material_index')
    return v,t,mi
def bbox(v):
    return np.array([v.min(0),v.max(0)]).round(5).tolist()
def audit():
    types=collections.Counter(o.type for o in s.objects)
    stats=dict(source=Path(bpy.data.filepath).name,blender=bpy.app.version_string,objects=len(s.objects),types=types,
        meshData=len(bpy.data.meshes),materials=len(bpy.data.materials),textures=len(bpy.data.textures),
        imageTextures=[i.name for i in bpy.data.images if i.type=='IMAGE' and i.source=='FILE'],
        procedural=[m.name for m in bpy.data.materials if m.node_tree and any(n.type=='TEX_NOISE' for n in m.node_tree.nodes)],
        units=s.unit_settings.system,metersPerUnit=s.unit_settings.scale_length,axis='Blender XYZ Z-up',collections={},geometry=[])
    seen={};locations={};duplicates=[];same=[];total=collections.Counter()
    deps=bpy.context.evaluated_depsgraph_get()
    for o in s.objects:
        if o.type not in ('MESH','FONT'):continue
        obj=o.evaluated_get(deps);m=obj.to_mesh()
        v,t,mi=arrays(o,m)
        if not len(t):obj.to_mesh_clear();continue
        q=np.round(v*10000).astype(np.int64)
        # Compare unordered vertex coordinates, independent of triangle winding.
        _,vid=np.unique(q,axis=0,return_inverse=True)
        canon=np.sort(vid.reshape(-1)[t],axis=1)
        overlap=len(t)-len(np.unique(canon,axis=0))
        normal=field(m.polygons,'normal',3,np.float32)
        edges=np.column_stack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]).reshape(-1,2).astype('int64')
        codes=edges.min(1)*len(v)+edges.max(1)
        order=codes.argsort()
        pair=np.flatnonzero(np.diff(codes[order])==0)
        bad=int(np.sum(edges[order[pair],0]==edges[order[pair+1],0]))
        d=dict(vertices=len(v),faces=len(m.polygons),triangles=len(t),duplicateTriangles=overlap,
            zeroNormals=int((np.linalg.norm(normal,axis=1)<.5).sum()),suspectEdges=bad,
            rawBytes=len(v)*12+t.nbytes)
        total.update(d)
        for c in o.users_collection:
            stats['collections'].setdefault(c.name,collections.Counter()).update(d|dict(objects=1))
        key=hashlib.sha256((q-q.min(0)).tobytes()+t.tobytes()).hexdigest()
        if key in seen:duplicates.append([seen[key],o.name])
        seen[key]=o.name
        loc=(key,tuple(q.min(0)))
        if loc in locations:same.append([locations[loc],o.name])
        locations[loc]=o.name
        stats['geometry'].append(dict(name=o.name,type=o.type,bounds=bbox(v),height=round(float(np.ptp(v[:,2])),4),**d))
        obj.to_mesh_clear()
    stats.update(total)
    stats.update(duplicateMeshes=duplicates,coincidentObjects=same,bounds=bbox(np.array([g['bounds'] for g in stats['geometry']]).reshape(-1,3)))
    write(reports/'model_statistics.json',stats)
    print('AUDIT',total,len(duplicates),len(same))
if __name__=='__main__':audit()
