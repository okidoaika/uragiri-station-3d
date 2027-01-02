"""Dual touch with a real Chromium input stream, including controls that also accept taps."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(has_touch=True,viewport=dict(width=844,height=390))
 errors=[]
 p.on('pageerror',lambda e:errors.append(e))
 html=Path('docs/index.html').read_text().replace('renderCols();applySettings();requestAnimationFrame(loop);','renderCols();applySettings();window.testStick=()=>joy.y;window.paint=()=>{updHUD(.4);render(.04)};').replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias')
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/')
 p.evaluate("""()=>{document.querySelector('#bSolo').click();document.querySelector('#lStart').click();document.querySelector('#reveal').click();paint()}""")
 p.wait_for_timeout(800)
 session=p.context.new_cdp_session(p)
 def touch(kind,*points):
  session.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]})
 def yaw(): return p.evaluate('__dbg.P().yaw')
 p.screenshot(path='docs/review/hud.jpg')
 for selector in ['#lookz','#aMap','#mini','#aRep']:
  r=p.locator(selector).bounding_box()
  x,y=(590,180) if selector=='#lookz' else (r['x']+r['width']/2,r['y']+r['height']/2)
  print(selector,x,y,p.evaluate('([x,y])=>document.elementFromPoint(x,y).id',[x,y]),flush=True)
  a=yaw()
  touch('Start',(120,295),(x,y));touch('Move',(120,255),(x-50,y));touch('Move',(120,245),(x-92,y))
  assert p.evaluate('testStick()')<-.5
  touch('End')
  assert abs(a-yaw())>.37,(selector,a,yaw())
  assert p.evaluate('testStick()')==0 and not p.is_visible('#map'),selector
 p.tap('#aMap')
 assert p.is_visible('#map')
 print('Two-finger movement, look, drag over controls and map tap PASS',errors)
 assert not errors
