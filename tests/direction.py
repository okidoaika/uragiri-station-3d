"""Run on localhost:3000. Don't send invites or touch a real clipboard."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 html=Path('docs/index.html').read_text().replace('renderCols();applySettings();requestAnimationFrame(loop);','renderCols();applySettings();window.check=cmd=>eval(cmd);')
 p.route('**/index.html?*',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/index.html?drill=0&unused=xyz',timeout=100000)
 def act(text):return p.evaluate('check',text)
 assert not errors,errors
 act("MODE='host';Net.myId='h';Net.code='TEST';Net.players=[{id:'h',host:true,ci:1,name:'me'}];showLobby();Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.url=s}})")
 p.tap('#lCopy')
 assert p.evaluate('window.url')=='http://127.0.0.1:3000/?room=TEST'
 assert p.is_visible('#linkFeedback')
 act("navigator.clipboard.writeText=()=>Promise.reject();$('#lCopy').click()")
 assert p.is_visible('#linkFeedback.fail') and 'TEST' in p.inner_text('#linkFeedback')
 assert act("""new Promise(resolve=>{
   direction.cue('#lCopy');direction.cue('#lStart');
   requestAnimationFrame(()=>resolve(document.querySelectorAll('.focusInk').length===1&&getComputedStyle($('.focusInk')).pointerEvents==='none'))
 })""")
 p.emulate_media(reduced_motion='reduce')
 assert act("direction.cue('#lCopy');!$('.focusInk')")
 p.emulate_media(reduced_motion='no-preference')
 assert act("S.anim=0;applySettings();direction.cue('#lCopy');!$('.focusInk')")
 assert not errors,errors
 print('PASS clean invite, clipboard fallback, cue interruption, reduced motion')
