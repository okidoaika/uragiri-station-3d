"""Match each real Web Audio source to the sprite segment the player heard."""
from playwright.sync_api import sync_playwright
import sys

base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(has_touch=True,viewport=dict(width=844,height=390))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("""window.logSound=[];
        const startSource=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(t,o,d){
          if(o+d>this.buffer.duration+.001)throw Error('truncated source');
          logSound.push(Object.keys(cues).find(k=>cues[k][0]===o&&cues[k][1]===d));
          return startSource.apply(this,arguments);
        };""")
    p.goto(base+'se/')
    p.set_default_timeout(8000)
    p.tap('main button')
    p.wait_for_function('logSound.length===1')
    p.evaluate("()=>document.querySelectorAll('main button').forEach((b,i)=>{if(i)b.click()})")
    assert p.evaluate("logSound.length===32 && logSound.join()===Object.keys(cues).join()")
    print('PASS decoded, 32 playable cues')
    p.goto(base+'practice.html#leaves')
    p.wait_for_selector('.panelPad')
    p.wait_for_timeout(500)
    r=p.locator('.panelPad').bounding_box()
    def pos(x,y):
        return r['x']+x*r['width']/400,r['y']+y*r['height']/200
    def sweep(y):
        p.mouse.move(*pos(26,y))
        p.mouse.down()
        p.mouse.move(*pos(374,y),steps=3)
        p.mouse.up()
    sweep(32)
    fraction=p.inner_text('.machine header span')
    sweep(32)
    assert p.inner_text('.machine header span')==fraction and fraction!='0%'
    for y in (69,105,140,174):
        sweep(y)
    p.wait_for_selector('#task.ok')
    p.wait_for_function("logSound.includes('done')")
    assert p.evaluate("logSound.includes('wipe') && logSound.filter(k=>k==='done').length===1")
    print('PASS no double credit, swipe and success sounds')
    p.evaluate("start('steer')")
    p.wait_for_timeout(430)
    direction=p.inner_text('output')[0]
    p.mouse.move(*pos(330 if direction=='右' else 70,165))
    p.mouse.down()
    p.wait_for_function("document.querySelector('output').innerText.includes('離す')")
    p.mouse.up()
    p.wait_for_selector('#task.ok')
    p.wait_for_function("logSound.filter(k=>k==='done').length===2")
    assert p.evaluate("logSound.slice(-3).join()==='jet,lock,done'")
    print('PASS stabilised and completed',p.evaluate('logSound'))
    assert not errors,errors
