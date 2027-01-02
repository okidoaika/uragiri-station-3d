"""Two tabs with simulated transport. Set RTC=1 for an independent loopback RTC check."""
import os
rtc=os.getenv('RTC')=='1'
key=os.getenv('TURN_TEST_KEY') if rtc else None
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
import json
connections={}
def signal(ws):
 peer=parse_qs(urlsplit(ws.url).query)['id'][0]
 print('signal',peer);connections[peer]=ws
 def relay(msg):
  data=json.loads(msg);print(peer,data.get('type'))
  if data.get('dst') in connections:
   data['src']=peer
   connections[data['dst']].send(json.dumps(data))
 ws.on_message(relay)
 ws.send('{"type":"OPEN"}')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 errors=[]
 ctx=b.new_context(has_touch=True)
 def page(name,w,h):
  p=ctx.new_page();p.set_viewport_size(dict(width=w,height=h))
  p.on('pageerror',lambda e:(print(e,flush=True),errors.append(e)))
  p.set_default_timeout(45000)
  p.on('console',lambda m:print(m.text[:170],flush=True) if m.type=='error' else None)
  config={'iceServers':[]}
  if key:
   config={'iceTransportPolicy':'relay','iceServers':[dict(urls='turn:127.0.0.1:3481?transport=tcp',username='loop',credential=key)]}
  p.add_init_script('window.spaceSpyIce='+json.dumps(config))
  p.route('http://127.0.0.1:3000/**',lambda r:r.fulfill(path=Path('docs')/(urlsplit(r.request.url).path.strip('/') or 'index.html')))
  # Skip the animated title when testing under software rendering.
  html=Path('docs/index.html').read_text().replace('window.__dbg={','window.__dbg={dockPanel,').replace('drawTitle(now(),motionPref.matches||!S.anim);','')
  if os.getenv('BALLOT'):html=html.replace('walkLobby(dt);lobT','lobT').replace("if(!isOn('#lobby'))render(dt)",'')
  p.route('http://127.0.0.1:3000/?**',lambda r:r.fulfill(body=html,content_type='text/html'))
  p.route_web_socket('ws://127.0.0.1:9089/**',signal)
  p.route('http://127.0.0.1:9089/**',lambda r:r.fulfill(body='guest',headers={'Access-Control-Allow-Origin':'http://127.0.0.1:3000'}))
  if not rtc:p.route('**/lib/peerjs.min.js',lambda r:r.fulfill(path='tests/dock-transport.js'))
  p.goto('http://127.0.0.1:3000/?ph=127.0.0.1&pp=9089')
  p.evaluate("document.querySelector('#online').click()")
  p.fill('#pname',name)
  return p
 a=page('コダイ',1180,720)
 a.locator('#bHost').evaluate('e=>e.click()')
 a.wait_for_selector('#lobby.on')
 code=a.inner_text('#lCode')
 print('Host',code,flush=True)
 c=page('ミナ',844,390)
 c.fill('#jcode',code)
 c.locator('#bJoin').evaluate('e=>e.click()')
 c.wait_for_timeout(2500)
 print('join status',c.locator('#netNote').text_content(),c.evaluate('__dbg.Net.players.length'))
 c.wait_for_function('__dbg.Net.players.length===2',timeout=15000)
 print('connected')
 if os.getenv('CHECK_RULES'):
  for tab in (a,c): tab.evaluate("__dbg.dockPanel('rules')")
  a.select_option('#lTraitors','1')
  a.tap('#sitePick');a.tap('[data-site=forge]')
  c.wait_for_function("document.querySelector('#sitePick').textContent.includes('紅蓮') && document.querySelector('#lTraitors').value==='1'")
  assert c.is_disabled('#lTraitors')
  c.tap('#lRule')
  assert c.is_disabled('#s_site') and c.is_disabled('#s_traitors')
  a.select_option('#lTraitors','2')
  c.wait_for_function("document.querySelector('#s_traitors').value==='2'")
  c.tap('#sClose')
  for tab in (a,c): tab.evaluate("__dbg.dockPanel('')")
  print('lobby rules sync PASS',flush=True)
 if os.getenv('BALLOT'):
  # Use the two connected pages and a third participant who exits during voting.
  a.evaluate("""()=>{
    const n=__dbg.Net;
    // Keep the simulated peer present until the explicit disconnect below.
    n.players.push({...n.players[1],name:'ソラ',ci:7,id:'third',seen:Infinity});
    __dbg.RU().site='forge';__dbg.RU().anon=1;__dbg.RU().traitors=1;
    document.querySelector('#lStart').click()
  }""")
  for p in (a,c):
   p.wait_for_function('__G().ents.length>=4')
   p.evaluate("document.querySelector('#reveal').click()")
   p.wait_for_function('__G().started')
   assert p.locator('#routeBoard header small').text_content()=='FORGE'
  a.evaluate("()=>{const g=__G();g.sabCd=0;__dbg.hAct(g.ents.find(e=>e.role==='traitor'),'lock',{i:0})}")
  c.wait_for_function('__G().lock?.down && __G().lock.i===0')
  c.wait_for_function('!__G().lock',timeout=120000)
  print('bulkhead sync PASS',flush=True)
  a.evaluate("""()=>{
    const d=__dbg,g=__G(),e=g.ents;
    if(e[2].role==='traitor'){e[2].role='crew';e[4].role='traitor'}
    d.hAct(e.find(o=>o.role==='crew'),'task',{ti:0});
    d.hStartMeeting(e[0],null);
    while(g.meet.phase!=='vote')d.hMeetTick(.1);
    g.meet.sched=[];
  }""")
  c.wait_for_function("__dbg.VM()?.ph==='vote'")
  assert c.evaluate('__G().reportedDone')==1
  c.evaluate("""()=>{
    window.oldId=__dbg.VM().ballotId;
    document.querySelector('[data-i="2"].card').click();
    document.querySelector('#mVote').click();
    document.querySelector('#mSkip').click()
  }""")
  a.wait_for_function('__G().meet.votes[1]===2')
  a.evaluate("""()=>{
    __G().meet.t=4;__dbg.Net.players.find(p=>p.id==='third').seen=-1e6
  }""")
  c.wait_for_function('__dbg.VM()?.restart===true')
  assert c.evaluate('__dbg.VM().T>=15&&__dbg.VM().sel===null&&__dbg.VM().myVote===null')
  c.evaluate("""()=>{
    __dbg.req('vote',{tg:2,ballotId:oldId});
    __dbg.req('vote',{tg:0,ballotId:oldId});
    document.querySelector('#mSkip').click()
  }""")
  a.wait_for_function("__G().meet.votes[1]==='skip'")
  a.evaluate("""()=>{
    const d=__dbg,g=__G();g.meet.sched=[];
    for(const e of g.ents)if(e.alive&&e.i!==1)d.hAct(e,'vote',{tg:'skip'});
    d.hMeetTick(70)
  }""")
  c.wait_for_function("__dbg.VM()?.ph==='reveal'")
  for p in (a,c):
   assert p.inner_text('.pass strong')=='5票'
   assert p.evaluate('__dbg.VM().votes.every(([i])=>i<0)&&!__G().st.choices.length')
  a.evaluate('while(__G().meet)__dbg.hMeetTick(.1)')
  for p in (a,c):
   p.wait_for_function('!__dbg.VM()')
   p.evaluate("document.querySelector('#bMenu').click()")
   p.click('#menu [data-records]')
   assert p.inner_text('#recordIndex')=='第1回 / 全1回'
   assert p.inner_text('#recordBody .pass strong')=='5票'
   assert not p.locator('#recordBody .ballotName').count()
  a.evaluate('__dbg.hStartMeeting(__G().ents[0],null)')
  for p in (a,c):
   p.wait_for_function('!document.querySelector("#records").open')
  assert not errors,errors
  print('PASS WebRTC ballot restart, stale votes, anonymous tally, progress, RTC =',rtc)
  b.close()
  raise SystemExit
 if rtc:
  c.wait_for_function('Object.values(__dbg.VC.calls).some(c=>c.st==="OK")')
  assert c.evaluate('__dbg.VC.stream===null && __dbg.Net.hc.peerConnection.connectionState==="connected"')
  if key:
   assert c.evaluate('''async()=>[...await __dbg.Net.hc.peerConnection.getStats()].some(([,s])=>s.type==="local-candidate"&&s.candidateType==="relay")''')
  c.tap('#lMic')
  c.wait_for_function('__dbg.VC.mic')
  a.wait_for_function('__dbg.Net.players[1].mic')
  # Verify actual decoded signal in both directions before starting the match.
  a.wait_for_function('Object.values(__dbg.VC.calls).some(o=>o.g?.gain.value>.95 && o.lvl>.005)')
  a.tap('#lMic')
  c.wait_for_function('Object.values(__dbg.VC.calls).some(o=>o.g?.gain.value>.95 && o.lvl>.005)')
  print('PASS two-way lobby signal')
  a.tap('#lMic')
  c.evaluate('window.oldTrack=__dbg.VC.stream.getAudioTracks()[0]')
  c.tap('#lMic')
  assert c.evaluate('!__dbg.VC.stream && oldTrack.readyState==="ended"')
  a.wait_for_function('!__dbg.Net.players[1].mic')
  print('RTC data, audio track and fake microphone release PASS, relay =',bool(key))
 c.tap('[data-station=dress]')
 c.tap('.hatTurn:last-child');c.tap('[data-hat="11"]')
 a.wait_for_function('__dbg.Net.players[1].hat===11');print('hat ok')
 c.tap('#wave');a.wait_for_function('!!__dbg.Net.players[1].wave');print('wave ok')
 c.tap('#dockBack')
 r=c.locator('#walk').bounding_box();c.touchscreen.tap(r['x']+r['width']*.68,r['y']+r['height']*.54)
 a.wait_for_function('__dbg.Net.players[1].dock.x>1.2');print('move ok')
 a.keyboard.down('a');c.wait_for_function('__dbg.Net.players[0].dock.x<-.6');a.keyboard.up('a')
 c.tap('#crewToggle');a.tap('#crewToggle')
 c.fill('#lIn','準備できたよ');c.press('#lIn','Enter')
 a.wait_for_function("document.querySelector('#lChat').innerText.includes('準備できたよ')")
 c.tap('#dockBack');a.tap('#dockBack')
 print('gear/movement/chat PASS, RTC =',rtc,flush=True)
 for p,w in [(a,1180),(c,844)]:
  Path('docs/review').mkdir(exist_ok=True)
  p.screenshot(path=f'docs/review/dock{w}.jpg')
 c.set_viewport_size(dict(width=390,height=844))
 c.wait_for_timeout(600)
 c.screenshot(path='docs/review/dock390.jpg')
 a.locator('#lStart').evaluate("e=>e.click()")
 c.wait_for_function('__G().ents.length>=4')
 for p in [a,c]:assert p.evaluate('__G().ents[1].hat')==11
 print('game equipment PASS')
 assert not errors,errors
