"""Check shader compilation, the two resolution paths and map changes."""
from playwright.sync_api import sync_playwright
import sys
from pathlib import Path
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=840,height=450),reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
 html=Path('docs/index.html').read_text().replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias').replace('renderCols();applySettings();requestAnimationFrame(loop);',"""renderCols();applySettings();window.act=cmd=>eval(cmd);""")
 base='http://127.0.0.1:3000/'
 p.route(base,lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto(base,timeout=90000)
 def act(cmd):return p.evaluate('act',cmd)
 assert not errors,errors
 act("S.role='crew';soloStart();startPlay();P().pitch=-.46;P().yaw=.66;updHUD(.1);window.orig=plates.get(true)")
 p.wait_for_timeout(500)
 for mode in ['flat','shaded']:
  info=act(f"""S.quality={.8 if mode=='flat' else 1.5};applySettings();render(.01);
  [shell.children.filter(o=>o.isInstancedMesh&&[...plates.values()].some(pair=>o.material===pair.{mode})).length,R.info.render.calls,R.info.render.triangles]""")
  print(mode,info,errors)
  assert info[0]==2 and not errors
  p.screenshot(path=str(out/(mode+'.jpg')),quality=95)
 assert act("loadStage('frost');loadStage('forge');loadStage('orbit');plates.size===2&&orig===plates.get(true)&&orig.shaded.roughnessMap===orig.shaded.aoMap")
 print('PASS plate cache and detail switch')
