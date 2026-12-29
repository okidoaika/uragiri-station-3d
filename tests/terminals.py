"""Exercise every console with deterministic matches, a simulated clock and transport."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport=dict(width=390,height=844))
    p.set_content('<main></main>')
    p.add_style_tag(path='docs/motion.css')
    p.add_script_tag(path='docs/terminals.js')
    errors=[]
    p.on('pageerror',lambda e:errors.append(e))
    result=p.evaluate(r"""()=> {
    let el=document.querySelector('main'),completed=[],events=[],time=0;
    let games=terminals({done:c=>{if(!c.fin)completed.push(c.type);c.fin=true}, send:(...a)=>events.push(a),
      sound:{click(){},tick(){},wrong(){}},state:()=>({code:'38015',linked:[false,true]}),clock:()=>time,
      shuffle:a=>a.reverse(),room:i=>'R'+i,portrait:()=>'',refresh:()=>{}});
    function assert(v,msg){if(!v)throw Error(msg)}
    for(let [type,run] of Object.entries(games)){
      const ctx={i:0,t:{loc:1}}, c={ctx,type}; run(el,c,ctx);
      const q=s=>el.querySelector(s),keys=[...el.querySelectorAll('button')],press=i=>keys[i].click(),text=t=>keys.find(b=>b.textContent==t).click();
      const tick=n=>{for(let j=0;j<n&&!c.fin;j++)c.tick?.(.025)};
      const input=v=>{const s=q('input');s.value=v;s.oninput();s.onchange?.()};
      const hold=n=>{c.key(true);tick(n);c.key(false);tick(1)};
      assert(el.scrollWidth<=innerWidth,type+' overflow');
      switch(type){
       case 'wires':press(0);press(4);assert(q('output.err'),'wire mismatch');for(let i=0;i<4;i++){press(i);press(7-i)}break;
       case 'swipe':hold(4);assert(!c.fin,'early');hold(80);assert(!c.fin,'late');hold(48);break;
       case 'simon': tick(96);const seq=q('.sequence').textContent.split('　');tick(6);seq.forEach(text);break;
       case 'numbers':press(5);for(let i=1;i<=10;i++)text(i);break;
       case 'chart':Array.from('ABCDEF').forEach(text);break;
       case 'fill':hold(100);break;
       case 'pour':hold(70);break;
       case 'align':case 'dial':input(q('.readout').textContent.match(/\d+/)[0]);tick(30);break;
       case 'accept':case 'calib':for(let j=0;j<500&&!c.fin;j++){tick(1);if(Math.abs(parseFloat(q('.track b').style.left)-parseFloat(q('.track i').style.left)-14)<9)press(0)}break;
       case 'steer':const pad=q('.gyro'),r=pad.getBoundingClientRect();pad.setPointerCapture=()=>{};pad.onpointerdown({type:'pointerdown',clientX:r.x,clientY:r.y});pad.onpointerup({type:'pointerup',clientX:r.x+r.width/2,clientY:r.y+r.height/2});break;
       case 'leaves':case 'aster':keys.filter(b=>['✹','✳'].includes(b.textContent)).forEach(b=>b.click());break;
       case 'divert':text('R1');break;
       case 'trash':input(20);input(100);input(100);input(100);break;
       case 'inspect':press(0);time+=13;tick(1);[...el.querySelectorAll('button')].find(b=>b.textContent==='◈').click();break;
       case 'scan':press(0);tick(205);break;
       case 'shield':case 'switches':keys.forEach(b=>b.click());break;
       case 'download':case 'upload':Array.from(type==='upload'?'ABCD':'DCBA').forEach(text);tick(100);break;
       case 'code':Array.from('38015').forEach(text);text('確定');break;
       case 'hand':hold(52);assert(events.some(a=>a[0]==='hold'),'no hold');break
      }
      assert(type==='hand'||c.fin,type+' failed');c.close?.()
    }
    assert(events.filter(a=>a[0]==='fix').length===3,'fix count');
    assert(events.filter(a=>a[0]==='scan').length===2,'scan cleanup');
    return completed.concat('hand')
    }""")
    assert not errors,errors
    assert len(result)==24,result
    print('PASS',len(result),result)
