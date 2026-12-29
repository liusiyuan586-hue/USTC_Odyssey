"""Static PBR GLB writer. Coordinates passed here are already Y-up metres."""
import numpy as np, json, struct

class GLB:
    def __init__(self):
        self.data=bytearray()
        self.j=dict(asset=dict(version='2.0',generator='USTC Odyssey / Blender'),scene=0,scenes=[dict(nodes=[])],
                    meshes=[],nodes=[],materials=[],buffers=[],bufferViews=[],accessors=[])
        self.mats={}
        self.triangles=self.instances=0

    def accessor(self,array):
        a=np.ascontiguousarray(array)
        j=self.j
        self.data.extend(bytes(-len(self.data)%4))
        j['bufferViews'].append(dict(buffer=0,byteOffset=len(self.data),byteLength=a.nbytes))
        self.data.extend(a.tobytes())
        acc=dict(bufferView=len(j['bufferViews'])-1,count=len(a),
                 componentType={'f':5126,'I':5125,'H':5123}[a.dtype.char],
                 type='VEC3' if a.ndim==2 else 'SCALAR')
        if a.ndim==2:
            acc.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        j['accessors'].append(acc)
        return len(j['accessors'])-1

    def add(self,name,tri,material=None,instances=None,smooth=False):
        j=self.j
        tri=tri.astype('f')
        normal=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
        length=np.linalg.norm(normal,axis=1)
        ok=length>1e-9
        tri=tri[ok]
        if not len(tri):return
        p=tri.reshape(-1,3)
        if material:
            n=p if smooth else np.repeat(normal[ok]/length[ok,None],3,axis=0)
            p=np.hstack([p,n.round(5)])
        verts,idx=np.unique(p,axis=0,return_inverse=True)
        attributes=dict(POSITION=self.accessor(verts[:,:3]))
        primitive=dict(attributes=attributes,indices=self.accessor(idx.ravel().astype('H' if len(verts)<65535 else 'I')))
        if material:
            attributes['NORMAL']=self.accessor(verts[:,3:])
            key=material['name']
            if key not in self.mats:
                self.mats[key]=len(j['materials'])
                j['materials'].append(material)
            primitive['material']=self.mats[key]
        node=dict(name=name,mesh=len(j['meshes']))
        if instances is not None:
            ext='EXT_mesh_gpu_instancing'
            j['extensionsUsed']=j['extensionsRequired']=[ext]
            node['extensions']={ext:dict(attributes=dict(TRANSLATION=self.accessor(instances[:,:3].astype('f')),
                                                        SCALE=self.accessor(instances[:,3:].astype('f'))))}
            self.instances+=len(instances)
        self.triangles+=len(tri)*(1 if instances is None else len(instances))
        j['scenes'][0]['nodes'].append(len(j['nodes']))
        j['nodes'].append(node)
        j['meshes'].append(dict(name=name,primitives=[primitive]))

    def save(self,path):
        if not self.j['materials']:del self.j['materials']
        self.data.extend(bytes(-len(self.data)%4))
        self.j['buffers']=[dict(byteLength=len(self.data))]
        head=json.dumps(self.j,ensure_ascii=False,separators=(',',':')).encode()
        head+=b' '*(-len(head)%4)
        with path.open('wb') as f:
            f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(head)+len(self.data),len(head),b'JSON'))
            f.write(head)
            f.write(struct.pack('<I4s',len(self.data),b'BIN\0'))
            f.write(self.data)
        return dict(bytes=path.stat().st_size,triangles=self.triangles,instances=self.instances,
                    batches=len(self.j['nodes']),materials=len(self.mats))
