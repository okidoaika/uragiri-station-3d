"""Map, route pin, path through a door, interruption and next-step transitions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(has_touch=True,viewport=dict(width=1180,height=710))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 hooks="""window._rotOk=true;
 window.init=()=>{
  $('#bSolo').click();$('#lStart').click();$('#reveal').click();
  Object.assign(P(),{role:'crew',tasks:[0,3,11,6,19].map(d=>({d,step:0,loc:0,done:false})),x:32.45,z:19.3,yaw:.1,pitch:-.11});
  __G().ents.slice(1).forEach(e=>e.inVent=0);updTaskList();paint()
 };
 window.updPlan=()=>updHUD(.4);
 window.paint=()=>{NEAR=scanNear();updHUD(.4);render(.04)};
 window.guide=()=>({id:route.state.target?.id,index:route.state.target?.index,gate:decks.signal.group.visible,pin:pinned,steps:route.state.points.length});
 window.failure=v=>{G.sab=v?{kind:v,t:10,T:15,fixed:[false,false]}:null;paint()};
 """
 html=Path('docs/index.html').read_text().replace('renderCols();applySettings();requestAnimationFrame(loop);','renderCols();applySettings();'+hooks)
 html=html.replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias')
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/')
 assert p.title()=='SPACE SPY' and p.is_visible('#bSolo'),errors
 p.evaluate('document.fonts.ready');p.evaluate('init()')
 p.set_default_timeout(15000)
 Path('docs/review').mkdir(exist_ok=True)
 def shot(name):
  p.wait_for_timeout(340);p.screenshot(path='docs/review/'+name+'.jpg',quality=93)
 p.tap('#aMap');p.wait_for_timeout(320)
 r=p.locator('#bigmap').bounding_box()
 scale=min((r['width']-20)/64,(r['height']-20)/46)
 p.touchscreen.tap(r['x']+r['width']/2+11.5*scale,r['y']+r['height']/2-1.5*scale)
 print('manual',p.evaluate('guide()'))
 assert p.evaluate('guide().pin===1 && guide().index===1 && guide().gate')
 for w,h in [(1180,710),(390,844),(844,390),(360,680)]:
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(150)
  p.evaluate('updPlan()');shot('plan'+str(w))
  if w==360:assert p.evaluate("document.querySelector('#destinations').scrollHeight<=document.querySelector('#destinations').clientHeight")
  assert p.evaluate("""()=>['#routeGo','#routeClose','#chartGrid','#destinations'].every(s=>{
    const r=document.querySelector(s).getBoundingClientRect();
    return r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&r.height>=44
   })""")
 p.tap('#routeGo');p.set_viewport_size(dict(width=940,height=470))
 p.wait_for_timeout(300);p.evaluate('paint()');shot('doorway')
 p.evaluate("failure('lights')")
 assert p.evaluate("guide().id==='lights0' && guide().pin===1")
 p.evaluate("failure('comms')");p.tap('#aMap')
 assert not p.locator('[data-route]').count()
 p.evaluate('failure(null)')
 assert p.evaluate('guide().index===1')
 p.tap('[data-route="3"]')
 print('fuel',p.evaluate('guide()'))
 assert p.evaluate("guide().id==='29.5,24.5'")
 p.evaluate("__dbg.P().tasks[3].step=1;paint()")
 assert p.evaluate("guide().id==='2.5,3.5'")
 p.evaluate("__dbg.P().tasks[3].done=true;paint()")
 assert p.evaluate('guide().pin===-1')
 p.tap('[data-route="0"]');p.tap('#routeAuto')
 assert p.evaluate('guide().pin===-1')
 p.tap('#routeClose');p.wait_for_timeout(300)
 assert p.locator('#tasks li[data-task]:visible').count()<=1
 p.tap('#taskFold')
 assert p.locator('#tasks li[data-task]:visible').count()==5
 p.tap('#tasks li[data-task="1"]')
 assert p.evaluate('guide().pin===1')
 p.keyboard.press('Tab');assert p.is_visible('#map')
 p.keyboard.press('Escape');p.wait_for_timeout(300)
 assert not p.is_visible('#map')
 assert not errors,errors
 print("4 viewports, task pin, route gate, recovery, task sequence, auto, keys PASS")
