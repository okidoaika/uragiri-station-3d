import numpy as np,struct,json,io
from pathlib import Path
from PIL import Image
def read(name):
 file,_,node=name.partition('/')
 p=next(Path('.').rglob(file+('.glb' if node else '.gltf')))
 if node:
  f=p.open('rb'); f.seek(12);s,_=struct.unpack('II',f.read(8));g=json.loads(f.read(s));f.read(8);b=f.read()
 else:
  g=json.loads(p.read_text());b=(p.parent/g['buffers'][0]['uri']).read_bytes()
 def data(i):
  v=g['bufferViews'][i];start=v.get('byteOffset',0)
  return b[start:start+v['byteLength']]
 def arr(i):
  a=g['accessors'][i];dim={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
  return np.frombuffer(data(a['bufferView']),{5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']],dim*a['count'],a.get('byteOffset',0)).reshape(-1,dim)
 m=g['meshes'][next(n['mesh'] for n in g['nodes'] if n['name']==node) if node else 0]
 tris=[];colors=[]
 for part in m['primitives']:
  a=part['attributes'];idx=arr(part['indices']).reshape(-1,3)
  tris.append(arr(a['POSITION'])[idx])
  material=g['materials'][part.get('material',0)]['pbrMetallicRoughness']
  if 'baseColorTexture' in material:
   im=g['images'][g['textures'][material['baseColorTexture']['index']]['source']]
   tex=np.array(Image.open(io.BytesIO(data(im['bufferView'])) if 'bufferView' in im else p.parent/im['uri']).convert('RGB'))
   uv=arr(a['TEXCOORD_0'])[idx].mean(1)%1
   colors.append(tex[(uv[:,1]*len(tex)).astype(int)%len(tex),(uv[:,0]*tex.shape[1]).astype(int)%tex.shape[1]])
  else: colors.append(np.tile(np.array(material.get('baseColorFactor',[.4]*3)[:3])*255,(len(idx),1)))
 return np.vstack(tris),np.vstack(colors)

# One 8-bit paint code per triangle, in the same order as kitGeometry.
def enamel(key,color):
 r,g,b=map(int,color)
 if key=='witch':
  return (5 if b>65 else 0) if b>r else (4 if r>130 else 1)
 if key=='bear':
  return 0 if r<55 else 3 if r>172 else 5
 if key=='viking':
  if r>b*1.3:return 3 if g>105 else 4
  return 1 if r<118 else 5 if r<147 else 2
 if key=='beacon' and r>g*1.15:return 4 if g>135 else 5
 if b>r*1.35 or g>r*1.4:return 6 if b>150 and r>55 else 5
 if r>b*1.4:return 4 if g>r*.47 else 5
 if r>b*1.1:return 0 if r<120 else 1
 return 0 if r<74 else 1 if r<109 else 2 if r<176 else 3

def bake(key,name):
 import base64
 v,c=read(name)
 low=v.min((0,1))
 xyz=(v-low)/np.ptp(v,axis=(0,1))-.5
 if key=='viking':
  # Shorten the ear guards to clear the pilot's radio.
  xyz[:,:,1]=np.where(xyz[:,:,1]<0,xyz[:,:,1]*.6-.2,xyz[:,:,1]*1.4-.2)
 if key=='witch':
  xyz[:,:,0]-=.15*(xyz[:,:,1]+.5)**2
 data=bytearray()
 for tri,col in zip(np.rint((xyz+.5)*255).astype('uint8'),c,strict=True):
  data.extend(tri.tobytes());data.append(enamel(key,col))
 return base64.b64encode(data).decode()

if __name__=='__main__':
 import os,sys
 target=Path(__file__).resolve().parents[1]/'docs/kit/equipment.js'
 os.chdir(sys.argv[1])
 items=dict(witch='Skeleton_Mage/Skeleton_Mage_Hat',viking='Skeleton_Warrior/Skeleton_Warrior_Helmet',
            bear='Barbarian/Barbarian_Hat',radio='shield_round',insignia='shield_badge_color',
            beacon='lantern_hanging',tankRack='roofmodule_cargo_A',battery='containers_D',
            depot='cargodepot_A',dock='landingpad_small')
 target.write_text('// Adapted KayKit assets, CC0. See ASSETS.md and tools/equipment.py.\nObject.assign(kitModels,'+json.dumps({k:bake(k,v) for k,v in items.items()},indent=1)+');\n')
