from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
Path('docs/review').mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(has_touch=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(e))
 p.goto(base+'practice.html')
 p.set_default_timeout(13000)
 for w,h in [(360,740),(844,390),(1280,720)]:
  p.set_viewport_size({'width':w,'height':h})
  overflow=p.evaluate("""()=>{
   const results=[];
   for(const button of document.querySelectorAll('.unit')){
    const id=button.dataset.type;
    if(button.scrollWidth>button.clientWidth+2)results.push(id+' card');
    start(id);
    const m=document.querySelector('.machine');
    if(!m||m.scrollWidth>m.clientWidth+2||document.body.scrollWidth>innerWidth)results.push([id,m.scrollWidth,m.clientWidth,document.body.scrollWidth,innerWidth]);
   }
   showList();
   return results
  }""")
  assert not overflow,(w,overflow)
  print(w,"PASS")
  p.tap('[data-type=chart]')
  p.wait_for_timeout(600)
  pad=p.locator('.panelPad')
  r=pad.bounding_box()
  cd=p.context.new_cdp_session(p)
  def finger(kind,x,y):
   pts=[] if kind=='End' else [dict(x=r['x']+r['width']*x/400,y=r['y']+r['height']*y/200,id=1)]
   cd.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=pts))
  finger('Start',31,100)
  v=p.evaluate('current.variant')
  def navigate(x,y):finger('Move',x+[0,0,13,13,-12][v],200-y if v%2 else y)
  for pair in [(112,44),(210,150),(304,50)]:navigate(*pair)
  p.screenshot(path=f'docs/review/nav{w}.jpg')
  navigate(367,102);finger('End',0,0)
  p.wait_for_selector('#task.ok')
  p.tap('#list');p.tap('[data-type=hand]');p.wait_for_timeout(450)
  for digit in ['','13','31','213','321'][p.evaluate('current.variant')]:
   p.get_by_role('button',name=digit,exact=True).tap()
  assert p.evaluate('''()=>[document.querySelector('output'),document.querySelector('.keys button')].every(el=>
    getComputedStyle(el).userSelect==='none'&&!el.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true}))&&!el.dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true})))''')
  r=p.locator('.keys button').bounding_box()
  for _ in range(2):
   finger('Start',200,100);p.wait_for_timeout(610);finger('End',0,0)
   p.wait_for_timeout(100)
   assert not p.locator('#task.ok').count()
  finger('Start',200,100);p.wait_for_selector('#task.ok');finger('End',0,0)
  assert p.locator('#task.ok').is_visible() and not p.evaluate('String(getSelection())')
  p.tap('#list');p.wait_for_selector('#hub')
 assert not errors,errors
