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
    Math.random=()=>0;let el=document.querySelector('main'),completed=[],events=[],time=0;
    let games=terminals({done:c=>{if(!c.fin)completed.push(c.type);c.fin=true}, send:(...a)=>events.push(a),
      sound:{click(){},tick(){},wrong(){}},state:()=>({code:'38015',linked:[false,true]}),clock:()=>time,
      shuffle:a=>a.reverse(),room:i=>'R'+i,portrait:()=>'<svg></svg>',refresh:()=>{}});
    function assert(v,msg){if(!v)throw Error(msg)}
    for(let [type,run] of Object.entries(games)){
      const ctx={i:0,t:{loc:1}}, c={ctx,type}; run(el,c,ctx);
      const q=s=>el.querySelector(s),keys=[...el.querySelectorAll('button')],press=i=>keys[i].click(),text=t=>keys.find(b=>b.textContent==t).click();
      const tick=n=>{for(let j=0;j<n&&!c.fin;j++)c.tick?.(.025)};
      const input=v=>{const s=q('input');s.value=v;s.oninput();s.onchange?.()};
      const hold=n=>{c.key(true);tick(n);c.key(false);tick(1)};
      assert(el.scrollWidth<=innerWidth,type+' overflow');
      const pad=q('canvas');
      if(pad)pad.setPointerCapture=()=>{};
      function pointer(type,x,y){
       const r=pad.getBoundingClientRect();
       pad.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:1,clientX:r.x+x*r.width/400,clientY:r.y+y*r.height/200}))
      }
      const down=(x,y)=>pointer('down',x,y),move=(x,y)=>pointer('move',x,y),up=(x,y)=>pointer('up',x,y);
      function drag(x,y,u,v,n=0){down(x,y);tick(n);move(u,v);up(u,v)}
      const tap=(x,y)=>{down(x,y);up(x,y)};
      switch(type){
       case 'wires':press(0);press(5);assert(q('output.err'),'wire mismatch');for(let i=0;i<5;i++){press(i);press(9-i)}break;
       case 'swipe':drag(64,87,340,88,4);assert(!c.fin,'early');drag(64,87,340,89,75);assert(!c.fin,'late');drag(64,88,340,90,28);break;
       case 'simon': for(const count of [4,6]){tick(count*24);const seq=q('.sequence').textContent.split(' ');tick(6);seq.forEach(text)}break;
       case 'numbers':{
        const goal=+q('.sum').textContent.match(/\/ (\d+)/)[1];
        [0,1,2].forEach(press);
        assert(!c.fin&&q('.sum.over')&&q('header span').textContent!=='100%','incorrect pressure marked complete');
        [0,1,2].forEach(press);
        assert(!q('.sum.over')&&q('header span').textContent==='0%','valve reset');
        for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)for(let k=j+1;k<8;k++)if(!c.fin&&24-i-j-k===goal)[i,j,k].forEach(press);}break;
       case 'chart':drag(31,100,136,151);assert(q('output.err'),'star collision');down(31,100);move(112,44);move(210,150);move(304,50);up(367,102);break;
       case 'fill':down(121,31);for(const y of [165,31,135,60,165,31,118,45])move(122,y);up(122,45);break;
       case 'pour':down(75,100);move(210,100);tick(59);up(210,100);break;
       case 'align':drag(123,100,249,40);drag(249,40,205,177);drag(205,177,125,119);break;
       case 'dial':for(let n=0;n<3;n++){input(q('.readout').textContent.match(/\d+/)[0]);tick(34)}break;
       case 'calib':for(let j=0;j<500&&!c.fin;j++){tick(1);if(Math.abs(parseFloat(q('.track b').style.left)-parseFloat(q('.track i').style.left)-parseFloat(q('.track i').style.width)/2)<9)press(0)}break;
       case 'steer':down(330,157);tick(28);up(330,157);tick(65);break;
       case 'leaves':for(let y=30;y<180;y+=27)drag(32,y,369,y);break;
       case 'aster':[[52,51],[151,140],[250,51],[349,140],[367,51],[33,140],[367,51],[33,140],[33,51]].forEach(p=>tap(...p));break;
       case 'divert':[0,3,6,7,4,5,2].forEach(k=>{for(let n=0;n<3&&!c.fin;n++)press(k)});break;
       case 'accept':for(let i=0;i<5;i++){tap(i%2?244:64,161);for(let t=0;t<100&&!c.fin&&q('header span').textContent===i*20+'%';t++)tick(1)}break;
       case 'trash':for(let [x,u] of [[92,217],[273,122],[178,272]]){drag(x,156,u,29,7);tick(15)}break;
       case 'inspect':press(0);time+=13;tick(1);[...el.querySelectorAll('button')].filter(b=>+b.textContent>58||+b.textContent<42).forEach(b=>b.click());break;
       case 'scan':{
        const bio=q('.bio'),r=bio.getBoundingClientRect();
        bio.setPointerCapture=()=>{};
        const row=n=>({clientY:r.top+(n+.5)*r.height/5,pointerId:5});
        bio.onpointerdown(row(0));bio.onpointerup(row(4));
        assert(!c.fin,'not restored');
        bio.onpointerdown(row(1));bio.onpointerup(row(3));tick(70);break}
       case 'shield':{
        // Reversed supply order. Try an overlap, remove and replace the keel.
        drag(52,51,200,166); drag(348,51,178,166);assert(q('output.err'),'overlap');
        tap(215,169);assert(!c.fin,'early armor');
        drag(52,51,200,166);drag(348,51,178,100);
        drag(52,149,266,78);drag(348,149,178,56);}break;
       case 'switches':for(let i=4;i>=0;i--){const y=i<2?76:153;drag(52+i*74,y,52+i*74,229-y)}break;
       case 'download':drag(80,48,245,149);drag(320,48,155,149);drag(80,55,245,145);break;
       case 'upload':[19,3,3,19,3,19,3].forEach(hold);break;
       case 'code':Array.from('38015').forEach(text);text('確定');break;
       case 'hand':hold(72);assert(events.some(a=>a[0]==='hold'),'no hold');break
      }
      assert(type==='hand'||c.fin,type+' failed');c.close?.()
    }
    assert(events.filter(a=>a[0]==='fix').length===3,'fix count');
    assert(!events.some(a=>a[0]==='scan'),'private scan');
    return completed.concat('hand')
    }""")
    assert not errors,errors
    assert len(result)==24,result
    print('PASS',len(result),result)
