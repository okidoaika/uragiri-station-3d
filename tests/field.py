"""Run the ship's movement loop without rendering every frame on software GL.
Use actual navigation, collision and interaction. Simulate terminal success after arrival.
tests/terminals.py exercises the games themselves.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=browser.new_page(has_touch=True,viewport=dict(width=844,height=390))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    hooks="""window.drive=()=>{
     function assert(value,msg){if(!value)throw Error(msg)}
     const me=P(),steps=[];
     assert(G.ents.length===1 && !G.mates.length && !G.sab && !G.meet,'solo only');
     const tick=()=>{localUpdate(.04);updHUD(.04);assert(canStand(me.x,me.z),'clipped wall')};
     const info=()=>JSON.stringify([me.x,me.z,route.state.target,route.state.points[0],walking]);
     beginWalk('g');tick();cancelWalk();
     const pos=[me.x,me.z];tick();
     assert(me.x===pos[0]&&me.z===pos[1],'walk after release');
     for(let n=0;n<9&&!G.over;n++){
      const goal=route.state.target;
      assert(goal,'no destination');
      beginWalk('g');
      for(let j=0;j<900&&walking;j++)tick();
      assert(!walking&&NEAR.use?.ti===goal.index,'missed target '+info());
      act('use');const panel=MG.cur;assert(panel,'no panel');
      steps.push(panel.type);mgDone(panel);closePanel();
      if(!G.over)tick()
     }
     assert(G.over&&G.taskDone===G.taskTotal,'finish');
     return steps
    };"""
    html=Path('docs/index.html').read_text().replace('renderCols();applySettings();requestAnimationFrame(loop);','renderCols();applySettings();'+hooks)
    p.route('http://127.0.0.1:3000/?drill=1',lambda r:r.fulfill(body=html,content_type='text/html'))
    p.goto('http://127.0.0.1:3000/?drill=1')
    assert not errors,errors
    units=[]
    for i in range(5):
        p.evaluate("i=>{document.querySelector('[data-field=\"'+i+'\"]').click();document.querySelector('#courseGo').click()}",i)
        steps=p.evaluate("drive()")
        print('Arrived',i+1,steps)
        units+=steps
        p.wait_for_selector('#school.graduated.on:not(.off)',timeout=6000)
        assert p.inner_text('#courseTotal')==str(i+1)+' / 5'
    assert len(set(units))==len(units)==20,units
    p.reload()
    assert p.inner_text('#courseTotal')=='5 / 5'
    assert not errors,errors
