from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=844,height=390))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 html=Path('docs/index.html').read_text().replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias').replace('renderCols();applySettings();requestAnimationFrame(loop);',"""renderCols();applySettings();
 window.checkStage=id=>{
 loadStage(id);
 const errors=[];
 const points=[...Object.values(CON).map(c=>[c.sx,c.sz]),...VENTS.map(v=>[v.x,v.z]),...Object.values(SABS).flatMap(s=>s.panels),...CAMS];
 for(const [x,z] of points)if(!canStand(x,z)||!astar(32,6,x,z))errors.push([x,z]);
 for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(pass[z*W+x]&&!astar(32,6,x+.5,z+.5))throw Error('island '+x+','+z);
 if(errors.length)throw Error(id+' unreachable '+JSON.stringify(errors));
 return [stage.name,points.length,pass.reduce((a,b)=>a+b),scene.children.length]
 };
 window.tryGame=()=>{S.role='crew';S.traitors=1;soloStart();startPlay();updHUD(.1);render(.01);toggleMap()};
 window.finish=()=>{
  toggleMap();
  const k=G.ents.find(e=>e.role==='traitor'),[r,v]=G.ents.filter(e=>e.role==='crew');
  hAct(r,'task',{ti:0});k.killCd=0;k.x=r.x=v.x;k.z=r.z=v.z;
  hAct(k,'kill',{tg:v.i});hAct(r,'rep',{pid:v.i});
  while(G.meet.phase!=='vote')hMeetTick(.1);
  for(const e of alive())hAct(e,'vote',{tg:k.i});
  while(G.meet)hMeetTick(.1);
  if(!G.over||k.alive||G.taskDone!==1)throw Error('game did not end');
  toTitle()
 };
 window.titleShot=()=>drawTitle(0,true);
 """)
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/',wait_until="domcontentloaded",timeout=65000)
 for key in ['orbit','frost','forge','orbit']:
  print(p.evaluate("k=>checkStage(k)",key),flush=True)
 p.set_viewport_size(dict(width=360,height=740))
 p.evaluate('titleShot()');p.wait_for_timeout(500);p.screenshot(path='/tmp/title12.jpg')
 p.set_viewport_size(dict(width=844,height=390))
 for site in ['frost','forge','orbit']:
  p.click('#sitePick');p.evaluate('tryGame()')
  assert p.locator('#routeBoard header small').text_content()==site.upper()
  p.wait_for_timeout(600);p.screenshot(path='/tmp/'+site+'-plan.jpg')
  p.evaluate('finish()')
  print(site,'win',flush=True)
 assert not errors,errors
