from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(e))
 p.goto('http://127.0.0.1:3000/practice.html')
 for w,h in [(360,740),(844,390),(1280,720)]:
  p.set_viewport_size({'width':w,'height':h})
  overflow=p.evaluate("""()=>{let results=[];for(let option of document.querySelectorAll('option')){let s=document.querySelector('select');s.value=option.value;s.dispatchEvent(new Event('change'));const m=document.querySelector('.machine');if(!m||m.scrollWidth>m.clientWidth+2||document.body.scrollWidth>innerWidth)results.push(option.value)}return results}""")
  assert not overflow,(w,overflow)
  print(w,"PASS")
  p.select_option('select','chart')
  p.wait_for_timeout(300)
  route=p.locator('.flight').inner_text().split(' › ')
  for letter in route[:4]:p.get_by_role('button',name=letter,exact=True).tap()
  p.screenshot(path=f'/tmp/route{w}.jpg')
  for letter in route[4:]:p.get_by_role('button',name=letter,exact=True).tap()
  assert p.locator('#task.ok').is_visible()
 assert not errors,errors
