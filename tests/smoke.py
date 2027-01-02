from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page()
 p.on('pageerror',lambda e:print('ERROR',e))
 p.goto('http://127.0.0.1:3000')
 for w,h in [(1280,800),(390,844),(844,390)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.screenshot(path=f'/tmp/{w}.png')
 p.locator('#online').evaluate("e=>e.click()")
 p.locator('#back').evaluate("e=>e.click()")
 p.locator('#bSolo').evaluate("e=>e.click()")
 p.locator('#lStart').evaluate("e=>e.click()")
 p.evaluate("document.querySelector('#reveal').click()")
 p.wait_for_timeout(600)
 p.screenshot(path='/tmp/game.png')
 result=p.evaluate("""()=>{let g=__G(),d=__dbg,a=g.ents,k=a.find(e=>e.role=='traitor'),[r,v]=a.filter(e=>e.role=='crew')
 d.hAct(r,'task',{ti:0});d.hAct(r,'task',{ti:0});
 k.killCd=0;k.x=r.x=v.x;k.z=r.z=v.z;d.hAct(k,'kill',{tg:v.i});d.hAct(r,'rep',{pid:v.i})
 for(let i=0;i<4000&&g.meet.phase!='vote';i++)d.hMeetTick(.05)
 for(let e of a)if(e.alive)d.hAct(e,'vote',{tg:k.i})
 for(let i=0;i<4000&&g.meet;i++)d.hMeetTick(.05)
 let k2=a.find(e=>e.alive&&e.role=='traitor');d.hStartMeeting(r,null);for(let i=0;i<4000&&g.meet.phase!='vote';i++)d.hMeetTick(.05);for(let e of a)if(e.alive)d.hAct(e,'vote',{tg:k2.i});for(let i=0;i<4000&&g.meet;i++)d.hMeetTick(.05)
 return [g.taskDone,v.alive,k.alive,g.over,document.querySelector('#result').innerText.slice(0,80)]}"""); assert result[:4]==[1,False,False,True]
 p.wait_for_selector('#result.on'); assert 'クルーの勝利' in p.inner_text('#result'); print('crew win confirmed')
 assert p.evaluate("""async()=>{let v=__dbg.VC;await v.enable();let t=v.stream.getTracks()[0];await v.enable();return t.readyState}""")=='ended'
