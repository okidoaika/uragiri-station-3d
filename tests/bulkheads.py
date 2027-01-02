"""Exercise host timing, client replay, route recovery and all six bays."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=844,height=390),has_touch=True,reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:450]) if m.type=='error' else None)
 html=Path('docs/index.html').read_text().replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias').replace('renderCols();applySettings();requestAnimationFrame(loop);',"""renderCols();applySettings();window.run=cmd=>eval(cmd);
 window.examine=(idx)=>{
 const me=P(),bot=G.ents[1],bay=stage.locks[idx],[l,t,r,b]=bay,wide=r-l>1;
 const check=(v,k)=>{if(!v)throw Error(stage.code+'/'+idx+'/'+k)};
 const start={x:wide?(l+r)/2:l-.6,z:wide?t-.6:(t+b)/2};
 const end={x:wide?(l+r)/2:r+.6,z:wide?b+.6:(t+b)/2};
 const cross=()=>los(start.x,start.z,end.x,end.z);
 const activate=()=>{G.sabCd=0;hAct(me,'lock',{i:idx})};
 check(cross(),'initial LOS');
 G.sabCd=0;const crew=G.ents.find(e=>e.role==='crew');hAct(crew,'lock',{i:idx});
 check(!G.lock,'crew');activate();check(G.lock&&!G.lock.down,'lead time');
 bot.x=(l+r)/2;bot.z=(t+b)/2;G.time+=1.1;tickLock();check(cross(),'occupied');
 G.time+=2.1;tickLock();check(!G.lock&&cross(),'release');
 Object.assign(bot,start);bot.ctl='bot';goTo(bot,end.x,end.z);activate();
 G.time+=1.1;tickLock();check(G.lock.down&&!cross()&&!canStand((l+r)/2,(t+b)/2),'collision');
 const snap=JSON.parse(JSON.stringify(snapFor(me)));
 check(bot.path.length>1,'bot detour');
 let prev=start;
 for(const v of bot.path){check(clearLine(prev.x,prev.z,v.x,v.z),'bot route');prev=v}
 const points=[...Object.values(CON).map(c=>[c.sx,c.sz]),...VENTS.map(v=>[v.x,v.z]),...Object.values(SABS).flatMap(s=>s.panels),...CAMS];
 for(const [x,z] of points)check(canStand(x,z)&&astar(32,6,x,z),'station '+x+','+z);
 G.time+=6.1;tickLock();check(!G.lock&&cross(),'auto open');
 syncLock(snap.lock);check(!cross(),'replay');syncLock(null,true);
 bot.x=32;bot.z=10;G.sabCd=0;activate();G.time+=1.1;tickLock();
 return points.length
 };
 """)
 base='http://127.0.0.1:3000/'
 p.route(base,lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto(base,timeout=90000)
 p.add_style_tag(content='.off{display:none!important}')
 def run(cmd):return p.evaluate('run',cmd)
 def shot(name):
  p.wait_for_timeout(250);p.screenshot(path=str(out/(name+'.jpg')),quality=94)
 run("S.role='traitor';S.traitors=1;S.players=5;soloStart();startPlay();G.sabCd=0;act('sab')")
 p.wait_for_timeout(550)
 assert p.locator('[data-lock]:visible').count()==2,errors
 shot('menu')
 p.tap('[data-lock="0"]')
 assert run("G.lock?.i===0")
 for site in ['orbit','frost','forge']:
  run("syncLock(null,true);loadStage('"+site+"')")
  for idx in [0,1]:
   print(site,idx,p.evaluate("examine",idx),flush=True)
   if idx==0:
    run("""{const [l,t,r,b]=stage.locks[0];Object.assign(P(),{x:(l+r)/2,z:t-3.6,yaw:0,pitch:-.04});updHUD(.1);render(.1)}""")
    shot(site+'-lock')
    run("toggleMap()");shot(site+'-closed');run("toggleMap()")
   run('syncLock(null,true)')
 run("G.sabCd=0;hAct(P(),'lock',{i:0});G.time+=1.1;tickLock();hStartMeeting(P(),null)")
 assert run('!G.lock && G.meet!==null')
 assert not errors,errors
 print('PASS')
