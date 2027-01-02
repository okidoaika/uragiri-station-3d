"""Render the wardrobe atlas directly from all selectable character models."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page()
 p.set_content('<canvas></canvas>')
 for name in ['lib/three.min.js','kit/models.js','kit/equipment.js','equipment.js','kit/pose.js','kit.js','hangar.js','look.js']:
  p.add_script_tag(path='docs/'+name)
 data=p.evaluate("""()=>{
 const r=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),alpha:true,antialias:true});
 r.setSize(1800,1500);
 const world=new THREE.Scene(),cam=new THREE.OrthographicCamera(-6,6,5,-5,.1,80);
 cam.position.z=12;
 world.add(new THREE.HemisphereLight(0xfff8e0,0x9eafff,2));
 const key=new THREE.DirectionalLight(0xffefe5,1.8);key.position.set(-2,5,4);world.add(key);
 hats.forEach((h,i)=>{
  const m=podModel('#e5ebf3',i);m.position.set(-5+2*(i%6),2.36-2*Math.floor(i/6),0);
  m.rotation.set(.16,-.29,0);m.userData.shadow.visible=false;
  const wrap=new THREE.Group();world.add(wrap);
  const clip=new THREE.Plane(new THREE.Vector3(0,1,0),-(m.position.y+.68));
  m.traverse(o=>{if(o.material)o.material.clippingPlanes=[clip]});wrap.add(m);
 });
 r.localClippingEnabled=true;r.render(world,cam);
 return r.domElement.toDataURL('image/webp',.96)
 }""")
 Path('docs/gear.webp').write_bytes(base64.b64decode(data.split(',')[1]))
