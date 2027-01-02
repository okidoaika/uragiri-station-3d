"""Bake all wearable portraits with the in-game materials, no remote renderer."""
import base64,re
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('docs/kit')
colors=re.findall('#[a-f0-9]{6}',Path('docs/index.html').read_text().split('const COLORS=')[1].split(';')[0])
assert len(colors)==12
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page()
 p.on('console',lambda m:print(m.text[:500]) if m.type=='error' else None)
 for name in ['lib/three.min.js','kit/models.js','kit/equipment.js','equipment.js','kit/pose.js','kit.js','hangar.js','look.js']:
  p.add_script_tag(path='docs/'+name)
 p.evaluate("""()=>{
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
 window.sheet=color=>{
  const scene=new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff9e7,0x8a8bb6,2));
  const key=new THREE.DirectionalLight(0xffeede,1.6);key.position.set(-3,6,4);scene.add(key);
  const hero=!color,cam=new THREE.OrthographicCamera(-6,6,6.5,-6.5,.1,80);
  cam.position.z=12;renderer.setSize(1200,1300);
  if(hero){
   renderer.setSize(960,520);Object.assign(cam,{left:-1.92,right:1.92,top:2.22,bottom:.14});cam.updateProjectionMatrix();
  }
  hats.forEach((_,i)=>{
   if(hero&&i)return;
   const m=podModel(color||'#ff692e',i),u=m.userData;scene.add(m);
   m.position.set(-5+2*(i%6),4.03-2.6*Math.floor(i/6),0);
   animateSuit(u,1,0,false,1);u.shadow.visible=false;
   u.head.rotation.set(0,0,0);u.head.position.y=1.3;
   if(hero){m.position.set(-.08,.03,0);m.rotation.set(.08,-.45,-.17);pilotWave(u,1,.48)}
   else u.eyes.forEach(o=>o.visible=false)
  });
  renderer.render(scene,cam);
  const uri=renderer.domElement.toDataURL('image/webp',.94);
  scene.traverse(o=>{if(o.isMesh)o.material.dispose()});
  return uri
 }
 }""")
 for i,color in enumerate(colors+[None]):
  path=out/(f'crew{i}.webp' if color else 'training.webp')
  path.write_bytes(base64.b64decode(p.evaluate('sheet',color).split(',')[1]))
  print(path,flush=True)
