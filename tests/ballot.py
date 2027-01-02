from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page()
 p.set_default_timeout(60000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(content_type='text/html',body=Path('docs/index.html').read_text().replace("if(!isOn('#lobby'))render(dt)","")))
 p.goto('http://127.0.0.1:3000',wait_until='domcontentloaded')
 assert not errors,errors
 p.locator('#bSolo').evaluate('e=>e.click()')
 p.locator('#lStart').evaluate('e=>e.click()')
 p.locator('#reveal').evaluate('e=>e.click()')
 p.wait_for_timeout(500)
 p.evaluate("""()=>{
 const d=__dbg,g=__G(),a=g.ents;
 const crew=a.find(e=>e.role==='crew');
 d.hAct(crew,'task',{ti:0});
 if(g.reportedDone!==0||g.taskDone!==1)throw Error('early progress');
 d.hStartMeeting(a[0],null);
 if(g.reportedDone!==1)throw Error('missing progress');
 while(g.meet.phase!=='vote')d.hMeetTick(.1);
 g.meet.sched=[];
 for(let i=1;i<6;i++)d.hAct(a[i],'vote',{tg:i<4?0:i===4?1:'skip'});
 }""")
 p.wait_for_timeout(450)
 p.set_viewport_size(dict(width=390,height=844))
 p.screenshot(path='/tmp/voting.png')
 assert p.inner_text('#mProgress')=='投票済み 5 / 8'
 p.click('#mSkip')
 assert 'スキップ' in p.inner_text('#mWhy')
 p.evaluate('__dbg.hMeetTick(70)')
 for w,h in [(390,844),(844,390),(1280,800)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(350)
  p.screenshot(path=f'/tmp/votes{w}.png')
  assert p.locator('.pass .ballotName').count()==2
  assert p.locator('.late .ballotName').count()==2
  assert p.locator('.mbody').evaluate('e=>e.scrollHeight<=e.clientHeight+1')
 p.evaluate("""()=>{
 const d=__dbg,g=__G();while(g.meet)d.hMeetTick(.1);
 d.RU().anon=1;d.hStartMeeting(g.ents[1],null);
 while(g.meet.phase!=='vote')d.hMeetTick(.1);
 g.meet.sched=[];
 document.querySelector('#meet [data-records]').click();
 if(!document.querySelector('#records').open)throw Error('history unavailable');
 for(const e of g.ents)if(e.alive)d.hAct(e,'vote',{tg:'skip'});
 d.hMeetTick(70)
 }""")
 assert p.locator('.names .ballotName').count()==0
 assert p.inner_text('.pass strong')=='8票'
 assert not p.is_visible('#records')
 p.evaluate('while(__G().meet)__dbg.hMeetTick(.1)')
 p.evaluate("document.querySelector('#bMenu').click()")
 p.click('#menu [data-records]')
 assert p.inner_text('#recordIndex')=='第2回 / 全2回'
 assert p.locator('#recordBody .names .ballotName').count()==0
 p.click('#olderVote')
 assert p.locator('#recordBody .names .ballotName').count()==8
 for w,h in [(390,844),(844,390),(1280,800)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(310)
  p.screenshot(path=f'/tmp/history{w}.png')
  assert p.locator('#records').evaluate('e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1')
 p.keyboard.press('ArrowRight')
 assert p.locator('#recordBody .names .ballotName').count()==0
 p.screenshot(path='/tmp/private-vote.png')
 p.keyboard.press('Escape')
 assert not p.is_visible('#records') and p.is_visible('#menu')
 p.click('#mRes')
 p.evaluate("__dbg.hEnd('crew','test')")
 p.click('#result [data-records]')
 assert p.inner_text('#recordIndex')=='第2回 / 全2回'
 p.click('#recordsClose');p.click('#rAgain')
 assert p.evaluate('__G().records.length')==0
 assert not errors,errors
 print('ballot OK')
