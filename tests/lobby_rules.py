"""Start from the actual solo menu; check lobby constraints and host state replication."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 html=Path('docs/index.html').read_text().replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias').replace('renderCols();applySettings();requestAnimationFrame(loop);',"""renderCols();applySettings();window._rotOk=true;window.act=cmd=>eval(cmd);""")
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/',timeout=90000)
 p.evaluate('document.fonts.ready')
 p.add_style_tag(content='.off{display:none!important}')
 def act(cmd):return p.evaluate('act',cmd)
 def shot(name):
  p.wait_for_timeout(250);p.screenshot(path=str(out/(name+'.png')),timeout=90000)
 assert not p.is_visible('#sitePick'),errors
 p.tap('#bSolo',timeout=12000)
 print('entered',errors,flush=True)
 def station(name):
  act('walkLobby(.02)')
  p.tap('[data-station='+name+']',timeout=6000)
  act('walkLobby(2);walkLobby(.02)')
  assert p.get_attribute('#lobby','data-panel')==name,errors
 act("walkLobby(.02)")
 assert not any(p.is_visible(selector) for selector in ['#rack','#crewSide','#sitePick','#lRule'])
 shot('walk390')
 station('rules')
 p.tap('#sitePick',timeout=10000);p.tap('[data-site=forge]')
 p.select_option('#lTraitors','3')
 p.tap('#lRule')
 assert p.input_value('#s_site')=='forge' and p.input_value('#s_traitors')=='3'
 p.locator('#s_players').fill('4')
 assert p.input_value('#lTraitors')=='1' and p.input_value('#s_traitors')=='1'
 p.locator('#s_players').fill('8')
 p.locator('#s_traitors').fill('2')
 p.tap('#sClose')
 for w,h in [(320,568),(390,844),(844,390),(1280,720)]:
  p.set_viewport_size(dict(width=w,height=h));act('walkLobby(.02)')
  assert p.evaluate("""()=>['#sitePick','#lTraitors','#lRule','#dockBack'].every(id=>{
   const r=document.querySelector(id).getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
  })"""),(w,h)
  if w!=320:shot('solo'+str(w))
  p.tap('#dockBack')
  act('walkLobby(.02)');shot('walk'+str(w))
  station('dress');shot('closet'+str(w))
  if w==390:
   act('walkLobby(.02)');shot('zoom')
   p.tap('[data-hat="2"]');act('walkLobby(.02)')
   p.tap('#wave');act('walkLobby(.02)');shot('cap')
   before=act('JSON.stringify(Net.players[0].dock)||"none"')
   r=p.locator('#walk').bounding_box()
   p.mouse.move(r['x']+90,r['y']+120);p.mouse.down();p.mouse.move(r['x']+230,r['y']+120);p.mouse.up()
   act('walkLobby(.02)');shot('side')
   assert act('JSON.stringify(Net.players[0].dock)||"none"')==before
   p.tap('[data-hat="0"]');act('walkLobby(.02)')
  p.tap('#dockBack')
  if w!=1280:station('rules')
 p.tap('#lStart')
 assert act("[G.ents.length,G.ents.filter(e=>e.role==='traitor').length,stage.code]")==[8,2,'FORGE'],errors
 print('solo match OK',flush=True)
 act("toTitle();MODE='host';Net.myId='host';Net.players=[{id:'host',ci:0,host:true,name:'Host',dock:{x:0,z:0}},{id:'guest',ci:1,name:'Guest',dock:{x:-2,z:0}}];Net.code='SPY2';RU.cpu=5;showLobby()")
 act("walkLobby(.02)");shot("online")
 p.tap('#crewToggle');shot('chat');p.tap('#dockBack')
 station('rules')
 p.select_option('#lTraitors','3')
 p.tap('#sitePick');p.tap('[data-site=frost]')
 assert act('[lobbyMsg().rules.site,lobbyMsg().rules.traitors]')==['frost',3]
 act('walkLobby(.02)');shot('host')
 act("MODE='client';renderLobby()")
 assert p.is_disabled('#lTraitors') and not p.is_visible('#lStart')
 p.tap('#lRule')
 assert p.is_disabled('#s_site') and p.is_disabled('#s_traitors')
 act("setVal('site','orbit');setVal('traitors',1)")
 assert act("[RU.site,RU.traitors]")==['frost',3]
 assert not errors,errors
 print('PASS solo, host packet, read-only client')
