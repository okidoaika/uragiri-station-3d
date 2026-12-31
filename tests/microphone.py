"""Local verification of the opt-in microphone with a Chromium test track."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(has_touch=True,viewport=dict(width=844,height=390))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 html=Path('docs/index.html').read_text().replace('requestAnimationFrame(loop);','')
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/')
 p.evaluate("""()=>{window.v=__dbg.VC;buildSet();document.querySelector('#online').click();document.querySelector('#fitting').click();document.querySelector('#lobby').classList.remove('fit')}""")
 p.wait_for_timeout(450)
 assert p.evaluate("!v.stream&&document.querySelector('#s_micMode').value==='open'")
 p.tap('#lMic')
 p.wait_for_function('v.talking()')
 p.evaluate('window.track=v.stream.getAudioTracks()[0]')
 p.evaluate("""()=>{const s=document.querySelector('#s_micMode');s.value='ptt';s.dispatchEvent(new Event('input',{bubbles:true}))}""")
 assert not p.evaluate('v.talking()')
 p.keyboard.down('t');assert p.evaluate('v.talking()')
 p.keyboard.up('t');assert not p.evaluate('v.talking()')
 r=p.locator('#lMic').bounding_box()
 p.mouse.move(r['x']+12,r['y']+11);p.mouse.down();p.wait_for_timeout(230)
 assert p.evaluate("v.talking() && track===v.stream.getAudioTracks()[0]")
 p.mouse.move(15,12);p.mouse.up()
 assert not p.evaluate('v.talking()')
 p.tap('#lMic')
 assert p.evaluate("!v.stream && track.readyState==='ended'")
 p.reload()
 assert p.evaluate("(()=>{buildSet();return document.querySelector('#s_micMode').value==='ptt' && !__dbg.VC.stream})()")
 assert not errors,errors
 print('PASS open default, opt in, PTT switch, T key, pointer capture and release, tap to mute, saved setting')
