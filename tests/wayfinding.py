"""Check the same simulated game state at a turn, a terminal and a failure."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(has_touch=True,viewport=dict(width=960,height=480))
 errors=[]
 p.on("console",lambda m:errors.append(m.text) if m.type=="error" and "Shader" in m.text else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 hooks="""window.go=(x,z,yaw,pitch)=>{
  const me=P();
  Object.assign(me,{x,z,yaw,pitch,role:'crew',tasks:[{d:3,loc:0,step:0,done:false}]});
  NEAR=scanNear();updTaskList();updHUD(.42);render(.04);
  return {guide:$('#guide').classList.contains('on'),lamps:route.marks.visible,goal:route.state.target?.id,action:NEAR.use?.kind,steps:route.state.points.length,highlight:!!$('#tasks li.primary')}
 };
 window.paths=()=>Object.values(CON).filter(c=>{
  const path=astar(32,6,c.sx,c.sz);
  if(!path)return true;
  let a={x:32,z:6};
  for(const b of smooth(path,32,6)){
   if(!clearLine(a.x,a.z,b.x,b.z))return true;
   a=b
  }
  return false
 }).map(c=>[c.x,c.z]);
 window.fault=()=>G.sab={kind:'lights',fixed:[false],t:0};
 window.disable=()=>{G.sab=null;S.guide=0};
 """
 html=Path('docs/index.html').read_text().replace('renderCols();applySettings();requestAnimationFrame(loop);','renderCols();applySettings();'+hooks)
 html=html.replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias')
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/')
 p.evaluate("""()=>{document.querySelector('#bSolo').click();document.querySelector('#lStart').click();document.querySelector('#reveal').click();__G().ents.slice(1).forEach(e=>e.inVent=0)}""")
 p.evaluate("document.fonts.ready")
 Path('docs/review').mkdir(exist_ok=True)
 print('blocked',p.evaluate('paths()'))
 def capture(name,js):
  r=p.evaluate('go('+js+')')
  print(name,r,flush=True)
  p.wait_for_timeout(340)
  p.screenshot(path='docs/review/'+name+'.jpg',quality=91)
  return r
 r=capture('turn','32.4,18.1,.12,-.19')
 assert r['guide'] and r['lamps'] and r['highlight'] and r['steps']>1
 capture('threshold','34.9,25.6,1.86,-.094')
 r=capture('guide','40.5,25.5,1.95,-.18')
 assert r['goal']=='43.5,21.5' and r['lamps']
 assert p.locator("#guide.locked").count()==1
 assert p.locator("#aUse.secondary").count()==1
 capture("approach","42.6,25.1,3.28,-.20")
 r=capture('use','43.5,23.09,Math.PI,-.32')
 assert not r['guide'] and not r['lamps'] and r['action']=='task'
 p.evaluate('fault()')
 r=capture('failure','20,31.2,1.77,-.2')
 assert r['goal']=='lights0' and not r['highlight']
 p.evaluate('disable()')
 r=p.evaluate('go(32,6,0,0)')
 assert not r['guide'] and not r['lamps'] and not r['highlight']
 assert not errors,errors
 assert not p.evaluate('paths()')
 print('PASS')
