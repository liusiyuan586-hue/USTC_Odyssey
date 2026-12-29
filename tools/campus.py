"""Blender 5.3: blender -b SOURCE --disable-autoexec --python-exit-code 1 -P tools/campus.py"""
from pathlib import Path
import sys, re, json, collections
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy, bmesh, numpy as np
from audit import arrays,write,bbox,reports
from glb import GLB

source=Path(bpy.data.filepath)
assert source.name=='USTC_Gaoxin_v6_3.blend'
out=Path('public/assets/campus')
out.mkdir(parents=True,exist_ok=True)
s=bpy.context.scene
assert s.unit_settings.scale_length==1
# Library tower footprint centre at E382.5 S217, Blender ground Z=0.55.
def game(v):
    return v[..., [0,2,1]]*[1,1,-1]+[32.5,-.55,20.5]
def blender(v):
    return v[..., [0,2,1]]*[1,-1,1]
def category(n,m):
    if '玻璃' in m or '窗' in m:return 'Windows'
    if '永怀湖' in m:return 'Water'
    if '草坪' in m or '草坡' in m or '种植带' in m:return 'Grass'
    if '路灯' in n and ('白色铝板' in m or '深灰金属' in m):return 'Lights'
    if re.search('桥|跨水|架空连廊',n):return 'Bridges'
    if re.search('平台|接台|外廊|旋梯|楼梯|接缝|踏步|WL · P',n):return 'Platforms'
    if re.search('步道|路缘|校园路面|市政|人行道|标线|园路|九章路',n):return 'Roads'
    if re.search('湖|广场|勒脚|基础|垫层|球场|跑道|tennis|basketball|散水|铺地|水庭',n):return 'Terrain'
    if re.search('楼|公寓|中心|体量|食堂|WL · [BRF]|体育馆|宿舍',n):return 'Buildings'
    return 'Props'

def pbr(m):
    bs=next(node for node in m.node_tree.nodes if node.type=='BSDF_PRINCIPLED')
    b=bs.inputs
    col=b['Base Color'].default_value[:] if not b['Base Color'].is_linked else m.diffuse_color[:]
    prop=dict(baseColorFactor=list(col),metallicFactor=b['Metallic'].default_value,roughnessFactor=b['Roughness'].default_value)
    emission=[x*b['Emission Strength'].default_value for x in b['Emission Color'].default_value[:3]]
    key=(re.sub(r'\.\d+$','',m.name),str(prop),str(emission))
    if key not in mats:
        name=key[0] if key[0] not in materials else m.name
        mats[key]=name
        materials[name]=dict(name=name,doubleSided=True,pbrMetallicRoughness=prop,emissiveFactor=emission)
    return mats[key]

def extract_boxes(a):
    # Only accept complete sequences of 12 triangles with each of six faces
    # covering one side of the same axis-aligned box.
    n=len(a)//12
    if n<3:return a,None
    faces=a[:n*12].reshape(n,6,2,3,3)
    lo=faces.min((1,2,3));hi=faces.max((1,2,3));size=hi-lo
    valid=(size>1e-5).all(1)
    valid &= ((faces==lo[:,None,None,None])|(faces==hi[:,None,None,None])).all((1,2,3,4))
    flat=np.ptp(faces,axis=(2,3))==0
    valid &= (flat.sum(2)==1).all(1)&(flat.sum(1)==2).all(1)
    valid &= ((flat&(faces[:,:,0,0]==lo[:,None])).sum(1)==1).all(1)
    if valid.sum()<3:return a,None
    return np.concatenate([faces[~valid].reshape(-1,3,3),a[n*12:]]),np.hstack([(hi+lo)/2,size])[valid]

def unit(kind):
    bm=bmesh.new()
    if kind=='crown':bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
    elif kind=='trunk':bmesh.ops.create_cone(bm,cap_ends=True,segments=7,radius1=1,radius2=1,depth=2)
    else:bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    a=blender(np.array([[v.co[:] for v in f.verts] for f in bm.faces]))
    bm.free()
    return a

def mesh(name,tri,mat=None):
    m=bpy.data.meshes.new(name)
    v,ids=np.unique(blender(tri.reshape(-1,3)).astype('f'),axis=0,return_inverse=True)
    m.from_pydata(v.tolist(),[],ids.reshape(-1,3).tolist());m.update()
    if mat:m.materials.append(bmat[mat])
    return m

def link(name,group,data=None):
    o=bpy.data.objects.new(name,data)
    cols[group].objects.link(o)
    return o

materials={};mats={}
groups='Buildings Windows Terrain Roads Water Trees Grass Bridges Platforms Lights Props Colliders Landmarks'.split()
batches=collections.defaultdict(list)
inst=collections.defaultdict(list)
collisions=collections.defaultdict(list)
lights=[];trees=[];removed=0
prototypes={k:unit(k) for k in ['box','crown','trunk']}
def batch(group,mat,tri):
    if not len(tri):return
    center=tri.mean((0,1))
    # retain spatial batches rather than merging the entire campus
    sector=(int(center[0]//210),int(center[2]//180))
    batches[group,mat,sector].append(tri.astype('f'))

for o in s.objects:
    if o.type=='FONT':
        o.data.bevel_depth=0
        o.data.resolution_u=min(3,o.data.resolution_u)
bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
for o in list(s.objects):
    n=o.name
    if o.type not in ('MESH','FONT') or o.hide_render or '摄影棚' in n:continue
    obj=o.evaluated_get(deps);m=obj.to_mesh()
    v,t,mi=arrays(o,m)
    v=game(v)
    if n=='乔木林带':
        # V6.3 has one 14-vertex trunk + three crowns per tree.
        assert len(v)==1618*283
        parts=v.reshape(-1,283,3)
        cm=mi[t[:,0]%283>=14].reshape(len(parts),-1)[:,0]
        for i,part in enumerate(parts):
            for kind,points,mat in [('trunk',part[:14],'树干'),('crown',part[14:],m.materials[cm[i]].name)]:
                p=points.mean(0) if kind=='trunk' else (points.min(0)+points.max(0))/2
                extent=np.ptp(points,axis=0)/2
                if kind=='trunk':
                    trees.append([p[0],float(points[:,1].min()),p[2]])
                    collisions['Walls'].append(prototypes[kind]*extent+p)
                mid=pbr(bpy.data.materials[mat])
                inst['Trees',mid,kind].append(np.r_[p,extent][None])
        obj.to_mesh_clear()
        continue
    for index in np.unique(mi):
        material=m.materials[index]
        if '沙盘底座' in material.name:continue
        mid=pbr(material)
        group=category(n,mid)
        a=v[t[mi==index]]
        if '路灯' in n and '白色铝板' in mid:
            for piece in a.reshape(-1,12,3,3):
                lights.append(piece.reshape(-1,3).mean(0).tolist())
        if len(a)>1:
            _,ids=np.unique(a.reshape(-1,3).round(5),axis=0,return_inverse=True)
            _,keep=np.unique(np.sort(ids.reshape(-1,3),axis=1),axis=0,return_index=True)
            removed+=len(a)-len(keep)
            a=a[np.sort(keep)]
        if o.type=='MESH':
            normal=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])
            area=np.linalg.norm(normal,axis=1)
            low=(a[:,:,1].min(1)<7.1)&(a[:,:,1].max(1)>-.55)
            floor=np.abs(normal[:,1])>.68*area
            horizontal=low&floor&(area>(.035 if group in ("Platforms","Bridges") else .16))
            wall=low&(~floor)&(area>(.045 if group in ("Platforms","Bridges") else .28))&(np.ptp(a[:,:,1],axis=1)>.24)
            if group=='Water':collisions['Water'].append(a[horizontal])
            else:
                collisions['Surfaces'].append(a[horizontal])
                collisions['Walls'].append(a[wall])
        left,boxes=extract_boxes(a)
        if boxes is not None:inst[group,mid,'box'].append(boxes)
        batch(group,mid,left)
    obj.to_mesh_clear()

# Only the in-memory scene changes. Never write to the input path.
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.unit_settings.system='METRIC'
cols={g:bpy.data.collections.new(g) for g in groups}
for c in cols.values():s.collection.children.link(c)
bmat={}
for name,props in materials.items():
    m=bmat[name]=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF').inputs
    p=props['pbrMetallicRoughness']
    m.diffuse_color=bs['Base Color'].default_value=p['baseColorFactor']
    bs['Metallic'].default_value=p['metallicFactor']
    bs['Roughness'].default_value=p['roughnessFactor']
    bs['Emission Color'].default_value=[*props['emissiveFactor'],1]
    bs['Emission Strength'].default_value=1

visual=GLB();collision=GLB()
bounds=[]
for (g,mid,sector),chunks in batches.items():
    a=np.concatenate(chunks);name=f'{g}_{mid}_{sector}'
    # Apply the same float32 degeneracy test to the editor and runtime geometry.
    a=a[np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)>1e-9]
    bounds.extend(bbox(a.reshape(-1,3)))
    visual.add(name,a,materials[mid])
    link(name,g,mesh(name,a,mid))
for (g,mid,kind),chunks in inst.items():
    x=np.concatenate(chunks)
    proto=prototypes[kind]
    name=f'{g}_{mid}_{kind}'
    if len(x)>900:
        cells=np.floor(x[:,[0,2]]/[230,210]).astype(int)
        for i,j in np.unique(cells,axis=0):
            visual.add(f'{name}_{i}_{j}',proto,materials[mid],x[(cells==[i,j]).all(1)],kind=='crown')
    else:visual.add(name,proto,materials[mid],x,kind=='crown')
    bounds.extend([np.min(x[:,:3]+proto.min((0,1))*x[:,3:],0),np.max(x[:,:3]+proto.max((0,1))*x[:,3:],0)])
    if kind=='box':
        # keep Blender responsive by batching large box arrays in the editor
        a=(proto[None]*x[:,None,None,3:]+x[:,None,None,:3]).reshape(-1,3,3)
        link(name,g,mesh(name,a,mid))
    else:
        shared=mesh(name,proto,mid)
        for row in x:
            t=link(name,g,shared);t.location=blender(row[:3]);t.scale=row[[3,5,4]]
surfaces={}
for name,chunks in collisions.items():
    tri=surfaces[name]=np.concatenate(chunks)
    collision.add(name,tri)
    ob=link(name,'Colliders',mesh(name,tri))
    ob.hide_render=True;ob.display_type='WIRE'
cols['Colliders'].hide_viewport=True
cols['Colliders'].hide_render=True

def heights(x,z):
    a=surfaces['Surfaces']
    u=a[:,1]-a[:,0];v=a[:,2]-a[:,0]
    d=u[:,0]*v[:,2]-u[:,2]*v[:,0]
    dx=x-a[:,0,0];dz=z-a[:,0,2]
    r=(dx*v[:,2]-dz*v[:,0])/d
    t=(dz*u[:,0]-dx*u[:,2])/d
    h=a[:,0,1]+r*u[:,1]+t*v[:,1]
    return sorted(set(h[(r>=-1e-6)&(t>=-1e-6)&(r+t<=1.000001)].round(4).tolist()))

sites=[]
for key,title,x,z,yaw,pitch in [('library','图书教育中心',0,-94,3.141593,.45),('lake','永怀湖 · 思佩桥',-76.5,64,.20,.04),('dormitory','学生公寓',-253,150,.24,.32),('canteen','学生食堂',-146,81,1.01,.16)]:
    levels=heights(x,z)
    print(key,levels)
    y=max(h for h in levels if h<2.5)
    pos=[x,y,z]
    sites.append(dict(id=key,name=title,position=pos,radius=6,yaw=yaw,pitch=pitch))
    link(title,'Landmarks').location=blender(np.array(pos))
meta=dict(source=source.name,units='m',axis='Y-up',originBlender=[-32.5,20.5,.55],bounds=bbox(np.array(bounds)),
          spawn=sites[0]['position'],visual=visual.save(out/'campus.glb'),collision=collision.save(out/'collision.glb'),
          removedTriangles=removed,trees=len(trees),lights=len(lights),categories=groups,
          platformSample=dict(x=-150.95,z=81,levels=heights(-150.95,81)))
write(out/'landmarks.json',sites)
write(out/'vegetation.json',np.array(trees).round(4).tolist())
write(out/'lights.json',np.array(lights).round(4).tolist())
write(out/'metadata.json',meta)
print(meta)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path('USTC_Gaoxin_Game.blend').resolve()),compress=True)


