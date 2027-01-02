"""Exercise the public solo commands and capture the actual room meshes."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=800,height=450))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on("console",lambda m: errors.append(m.text) if m.type=="error" and "Shader" in m.text else None)
 html=Path('docs/index.html').read_text().replace('renderCols();applySettings();requestAnimationFrame(loop);','renderCols();applySettings();window.paint=()=>{updHUD(.4);render(.04)};').replace('canvas:cv,antialias','canvas:cv,preserveDrawingBuffer:true,antialias')
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/')
 p.evaluate("""()=>{document.querySelector('#bSolo').click();document.querySelector('#lStart').click();document.querySelector('#reveal').click()}""")
 def run(command):
  p.keyboard.press('/')
  p.locator("#consolePanel").wait_for(state="visible", timeout=3000)
  p.locator('#commandLine').fill(command)
  p.keyboard.press('Enter')
  assert not p.locator('#consolePanel').is_visible(),p.locator('#commandError').inner_text()
 run('/meeting');run('/vote')
 assert p.evaluate('__G().meet.phase')=='vote'
 p.locator('#mIn').fill('/skip');p.locator('#mIn').press('Enter')
 assert p.evaluate('!__G().meet&&!__dbg.VM()')
 run('/meeting');run('/skip')
 assert p.evaluate('!__G().meet')
 run('/task wires');assert p.locator('.machine[data-unit=wires]').is_visible()
 p.evaluate("document.querySelector('#tX').click()")
 p.evaluate("__G().ents.slice(1).forEach(e=>e.inVent=0)")
 p.add_style_tag(content='#hud,.ov{visibility:hidden!important}')
 p.wait_for_timeout(500)
 Path('docs/review').mkdir(exist_ok=True)
 for n in range(1,15):
  run('/goto '+str(n));p.evaluate('paint()')
  print(n,p.locator('#sector').text_content(),flush=True)
  p.screenshot(path=f'docs/review/deck{n}.jpg',quality=89)
  p.evaluate("()=>{__dbg.P().yaw+=1.09;paint()}")
  p.screenshot(path=f"docs/review/side{n}.jpg",quality=87)
 print('errors',errors)
 assert not errors,errors
