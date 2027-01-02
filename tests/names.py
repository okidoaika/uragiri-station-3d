"""Compare the sprite's lower edge to the projected vertices of all 30 suits."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page()
    for f in ['lib/three.min.js','kit/models.js','kit/equipment.js','equipment.js','kit/pose.js','kit.js','hangar.js','look.js']:
        page.add_script_tag(path='docs/'+f)
    html=Path('docs/index.html').read_text()
    page.add_script_tag(content=html[html.index('function makeLabel('):html.index('// Shared panel texture')])
    print(page.evaluate("""()=>{
      const lobby=new THREE.OrthographicCamera(-6,6,3.32,-3.32,.1,60);
      lobby.position.set(0,11,13);lobby.lookAt(0,1,0);
      const fp=new THREE.PerspectiveCamera(75,1.8,.05,90);
      fp.position.set(0,1.45,3);
      const monitor=new THREE.PerspectiveCamera(80,1.8,.05,60);
      monitor.position.set(0,2.3,5);monitor.rotation.x=-.28;
      const point=new THREE.Vector3(),clip=new THREE.Matrix4();
      let checks=0,minGap=Infinity;
      for(let id=0;id<hats.length;id++){
        const m=podModel('#ff9054',id),u=m.userData;
        for(const camera of [lobby,fp,monitor]){
          const dock=camera===lobby;
          const tag=makeLabel('テスト','#fff',1.36,!dock);
          attachCallsign(m,tag);
          const height=dock?280:camera===monitor?195:844;
          for(let j=0;j<6;j++){
            m.rotation.y=j*1.1;
            animateSuit(u,j*.61,j*1.7,j%2,1);
            u.head.rotation.x=dock?-.19:.07*Math.sin(j);
            u.head.rotation.y=.23*Math.cos(j);
            if(j===2)u.arms[1].rotation.z=2.85;
            if(j===3||j===4)pilotWave(u,1,j===3?.4:.55);
            placeCallsigns(camera,[m],height);
            if(!tag.visible)throw Error('missing '+id);
            const bottom=tag.getWorldPosition(point).project(camera).y-tag.center.y*tag.scale.y*camera.projectionMatrix.elements[5];
            let top=-Infinity;
            m.traverse(o=>{
              if(!o.isMesh||o===u.shadow)return;
              clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
              const a=o.geometry.attributes.position;
              for(let k=0;k<a.count;k++)top=Math.max(top,point.fromBufferAttribute(a,k).applyMatrix4(clip).y)
            });
            const gap=(bottom-top)*height/2;
            if(gap<2.99||gap>height*.14)throw Error([id,j,gap]);
            minGap=Math.min(minGap,gap);checks++;
          }
          placeCallsigns(camera,[m],height,false);
          if(tag.visible)throw Error('names disabled');
          placeCallsigns(camera,[m],height,true,()=>false);
          if(tag.visible)throw Error('name behind wall');
          m.remove(tag)
        }
      }
      return {checks,minGap}
    }"""))
