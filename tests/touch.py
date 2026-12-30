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
  pad=p.locator('.panelPad')
  r=pad.bounding_box()
  cd=p.context.new_cdp_session(p)
  def finger(kind,x,y):
   pts=[] if kind=='End' else [dict(x=r['x']+r['width']*x/400,y=r['y']+r['height']*y/200,id=1)]
   cd.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=pts))
  finger('Start',31,100)
  for pair in [(112,44),(210,150),(304,50)]:finger('Move',*pair)
  p.screenshot(path=f'docs/review/nav{w}.jpg')
  finger('Move',367,102);finger('End',0,0)
  assert p.locator('#task.ok').is_visible()
  p.select_option('select','hand');p.wait_for_timeout(330)
  assert p.evaluate('''()=>[document.querySelector('output'),document.querySelector('.keys button')].every(el=>
    getComputedStyle(el).userSelect==='none'&&!el.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true}))&&!el.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true})))''')
  r=p.locator('.keys button').bounding_box()
  finger('Start',200,100);p.wait_for_timeout(1550);finger('End',0,0)
  assert p.locator('#task.ok').is_visible() and not p.evaluate('String(getSelection())')
 assert not errors,errors
