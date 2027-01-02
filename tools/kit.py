"""Bake CC0 models, UI skins and licensed pictograms for the static build.
Pass the source directory described in ASSETS.md. No third-party requests at runtime.
"""
import base64
from collections import Counter
import json
from pathlib import Path
import subprocess
import sys
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'docs' / 'kit'
out.mkdir(exist_ok=True)
kay = next((src/'kayfiles').rglob('cargo_A.obj')).parent
ken = src/'spacefiles'/'Models'
atlas = Image.open(kay/'spacebits_texture.png').convert('RGB')
# Cool shadows, ceramic white, warm warning paint, display glass and room accent.
def material(uv):
    u,v=uv
    r,g,b=atlas.getpixel((min(int(u*atlas.width),atlas.width-1),min(int((1-v)*atlas.height),atlas.height-1)))
    if r>g*1.25: return 4 if g>b*1.28 else 5
    if b>r*1.45: return 6
    return 0 if g<73 else 1 if g<119 else 2 if g<182 else 3

def bake(folder,name):
    vertices,uv,faces=[],[],[]
    colors={'metal':5,'_defaultMat':3,'pipe':1,'rock':2,'glass':0,'alienPlant':6,'portal':6,'astronaut':3}
    for line in (folder/(name+'.obj')).read_text().splitlines():
        words=line.split()
        if not words: continue
        op,*args=words
        if op=='v':vertices.append(tuple(map(float,args[:3])))
        if op=='vt':uv.append(tuple(map(float,args[:2])))
        if op=='usemtl':paint=args[0]
        if op=='f':
            indices=[token.split('/') for token in args]
            tone=colors.get(paint,2)
            if folder==kay:
                tone=Counter(material(uv[int(pair[1])-1]) for pair in indices).most_common(1)[0][0]
            for i in range(1,len(indices)-1):
                faces.append(([int(indices[k][0])-1 for k in (0,i,i+1)],tone))
    bounds=[(min(axis),max(axis)) for axis in zip(*vertices)]
    normalized=[bytes(round(255*(c-lo)/(hi-lo)) for c,(lo,hi) in zip(v,bounds)) for v in vertices]
    data=bytearray()
    for tri,tone in faces:
        for i in tri:data.extend(normalized[i])
        data.append(tone)
    return base64.b64encode(data).decode()

assets={}
for folder,names in [(kay,'cargo_A cargo_B_packed cargo_A_stacked containers_B drill_structure drill_structure_drill_module lander_A lander_B lights roofmodule_solarpanels solarpanel basemodule_E'),
                     (ken,'spaceCraft3 spaceCraft5 satelliteDish portal barrelLarge metalStructureCross pipeSplit console rocksOre')]:
    for name in names.split():assets[name]=bake(folder,name)
# RobotExpressive has independent rigid members in a Z-up bind pose. Reuse
# the game's joint hierarchy so wardrobe, movement and ghost all share a rig.
def pilot():
    import struct
    import numpy as np
    with (src/'bot.glb').open('rb') as f:
        f.seek(12)
        size,kind=struct.unpack('<II',f.read(8))
        model=json.loads(f.read(size))
        f.read(8)
        blob=f.read()
    def array(idx):
        a=model['accessors'][idx]
        view=model['bufferViews'][a['bufferView']]
        dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        dim={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
        assert 'byteStride' not in view
        return np.frombuffer(blob,dtype,a['count']*dim,view.get('byteOffset',0)+a.get('byteOffset',0))
    for mesh in model['meshes']:
        name=mesh['name']
        tris=[]
        for prim in mesh['primitives']:
            paint=prim['material']
            if name=='Head' and paint==2:continue  # replace facial features with the visor
            pos=array(prim['attributes']['POSITION']).reshape(-1,3)
            indices=array(prim['indices']).reshape(-1,3)
            if name.startswith('Hand'):
                # The source Hand contains the lower arm too. Keep only palm and
                # finger triangles. The new cuff covers the cut at the wrist.
                skin=next(n['skin'] for n in model['nodes'] if n.get('name')==name and 'skin' in n)
                joints=model['skins'][skin]['joints']
                lower=next(i for i,n in enumerate(joints) if model['nodes'][n]['name'].startswith('LowerArm'+name[-2:]))
                attr=prim['attributes']
                joint=array(attr['JOINTS_0']).reshape(-1,4)
                weight=array(attr['WEIGHTS_0']).reshape(-1,4)
                palm=((joint==lower)*weight).sum(axis=1)<.5
                indices=indices[palm[indices].all(axis=1)]
                # Remove the outward rake of the bind pose. Both hands share
                # a downward finger axis and a palm normal pointing forward.
                pos=pos.copy()
                pos[:,1]+=.52*np.maximum(abs(pos[:,0])-.026,0)
            faces=pos[indices]

            tris.append((faces,[1,5,0][paint]))
        allverts=np.concatenate([f for f,_ in tris]).reshape(-1,3)
        low=allverts.min(axis=0)
        extent=np.ptp(allverts,axis=0)
        data=bytearray()
        for faces,tone in tris:
            xyz=((faces-low)/extent-.5)[:,:,[0,2,1]].copy()
            xyz[:,:,2]*=-1
            if name.startswith(('Arm','Hand')):
                side=1 if name.endswith('.L') else -1
                xyz=xyz[:,:,[1,0,2]]*[side,-side,1]
            if name=='Torso':
                xyz[:,:,0]*=.92+.16*xyz[:,:,1]
            if name.startswith('LowerLeg'):tone=1
            for tri in np.rint(255*(xyz+.5)).astype('uint8'):
                data.extend(tri.tobytes())
                data.append(tone)
        assets['Pilot'+name]=base64.b64encode(data).decode()
pilot()

(out/'models.js').write_text('// Generated by tools/kit.py. Quaternius RobotExpressive, Kenney Space Kit and KayKit Space Base Bits, CC0.\nconst kitModels='+json.dumps(assets,indent=1)+';\n')

# Texture conversion for low-bandwidth mobile delivery. Tinting happens in the game.
for source,name in [('plate','tread'),('blue','hull')]:
    subprocess.run(['convert',src/(source+'.jpg'),'-resize','384x384','-colorspace','Gray','-auto-level','-quality','85',out/(name+'.webp')],check=True)
for shape in ('square','rectangle','round'):
    image=src/'uifiles/PNG/Grey/Default'/('button_'+shape+'_depth_gloss.png')
    (out/(shape+'.png')).write_bytes(image.read_bytes())
(out/'lucide-LICENSE.txt').write_bytes((src/'package/LICENSE').read_bytes())
names='relay sonar sorter balance rover wires swipe simon numbers fill pour align calib chart steer aster leaves divert accept trash inspect scan shield download upload switches hand code dial solo online training'.split()
marks='lightbulb radar package-open scale bot cable credit-card brain list-ordered fuel droplets rotate-3d goal route joystick orbit wind unplug plug-zap trash-2 flask-conical scan-face shield-plus arrow-down-to-line arrow-up-from-line sliders-horizontal hand lock-keyhole radio-tower user-round globe gamepad-2'.split()
icons={}
for key,mark in zip(names,marks,strict=True):
    svg=(src/'package/icons'/(mark+'.svg')).read_text()
    icons[key]=''.join(svg.split('<svg',1)[1].split('>',1)[1].split('</svg>')[0].splitlines()).strip()
(out.parent/'practice-icons.js').write_text("""// Adapted Lucide 0.468.0 (ISC / MIT). See kit/lucide-LICENSE.txt.
const terminalMarks="""+json.dumps(icons,indent=1)+""";
function practiceIcon(type){
 const art=terminalMarks[type]||terminalMarks.training;
 return `<svg aria-hidden="true" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.55" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(2 2)">${art}</g></svg>`
}
""")
