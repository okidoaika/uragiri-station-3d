"""Retarget CC0 RobotExpressive channels for the shorter pilot rig."""
import sys,struct,json
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
f=open(sys.argv[1],'rb')
f.seek(12)
size,_=struct.unpack('<II',f.read(8))
j=json.loads(f.read(size))
f.read(8);buf=f.read()
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
 return np.frombuffer(buf,'<f4',a['count']*{'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']],v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
clips={}
channels={
 'Idle':[('Body',1),('Head',1)],
 'Walking':[('Foot.L',2),('Foot.L',1),('Body',1),('UpperArm.R',0),('Body',2)],
 'Wave':[('Shoulder.R',2),('LowerArm.R',1),('LowerArm.R',0),('Head',2)]}
for a in j['animations']:
    name=a['name']
    if name not in channels:continue
    tracks={}
    for c in a['channels']:
        t=c['target']
        if t['path']=='weights':continue
        s=a['samplers'][c['sampler']]
        v=arr(s['output'])
        node=j['nodes'][t['node']]['name']
        if node.startswith('Foot') and t['path']=='rotation':continue
        if node=='Body' and t['path']=='rotation':node='Twist'
        if t['path']=='rotation':
            r=Rotation.from_quat(v)
            v=(r*r[0].inv()).as_rotvec()
        tracks[node]=v
    result=[]
    for node,axis in channels[name]:
        if node=='Body' and axis==2:node='Twist'
        data=tracks[node][:,axis]
        norm=(data-data.min())/np.ptp(data)
        result.append(np.rint(norm*255).astype(int).tolist())
    clips[name]=result
Path('docs/kit/pose.js').write_text('// Quaternius RobotExpressive CC0. Regenerate with tools/pose.py.\nconst pilotPose='+json.dumps(clips,separators=(',',':'))+';\n')
