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
    for(let [type,run] of Object.entries(games))for(let v=0;v<5;v++){
      const ctx={i:0,t:{loc:1}}, c={ctx,type}; run(el,c,ctx);assert(c.variant===v,type+" repeat");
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
       case 'relay':[[0,4,7],[1,3,5,8],[0,2,4,6,8],[0,1,4,5],[2,3,4,7,8]][v].forEach(i=>tap(137+i%3*63,37+Math.floor(i/3)*63));break;
       case 'sonar':for(const i of [[2,21],[6,16],[8,19],[3,23],[10,14]][v])tap(33+i%6*48,28+Math.floor(i/6)*48);break;
       case 'balance':tap(200-34*[3,3,2,5,5][v],125);tap(200+34*[2,4,5,3,4][v],125);tick(30);break;
       case 'sorter':for(const x of ['LRRLRL','RLLRLR','LRLRRL','RLRLRL','RRLLRL'][v])drag(200,100,x==='L'?60:340,100);break;
       case 'rover':for(const x of ['DDRRRR','RDDRRR','DRDRRR','RDRRDR','RRRDDR'][v])tap(x==='D'?310:363,91);tap(344,168);tick(90);break;
       case 'wires':press(0);press(5);assert(q('output.err'),'wire mismatch');for(let i=0;i<5;i++){press(i);press(keys.findIndex((k,j)=>j>=5&&k.textContent===keys[i].textContent))}break;
       case 'swipe':drag(64,87,340,88,4);assert(!c.fin,'early');drag(64,87,340,89,75);assert(!c.fin,'late');drag(64,88,340,90,[28,25,38,30,34][v]);break;
       case 'simon': for(const count of [4,6]){tick(count*24);const seq=q('.sequence').textContent.split(' ');tick(6);seq.forEach(text)}break;
       case 'numbers':{
        const goal=+q('.sum').textContent.match(/\/ (\d+)/)[1];
        [0,1,2].forEach(press);
        assert(!c.fin&&q('.sum.over')&&q('header span').textContent!=='100%','incorrect pressure marked complete');
        [0,1,2].forEach(press);
        assert(!q('.sum.over')&&q('header span').textContent==='0%','valve reset');
        for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)for(let k=j+1;k<8;k++)if(!c.fin&&24-i-j-k===goal)[i,j,k].forEach(press);}break;
       case 'chart':if(!v){drag(31,100,136,151);assert(q('output.err'),'star collision')}down(31,100);for(const [x,y] of [[112,44],[210,150],[304,50],[367,102]])move(x+[0,0,13,13,-12][v],v%2?200-y:y);up(367,102);break;
       case 'fill':down(121,31);for(const y of [[165,31,135,60,165,31,118,45],[115,52,160,85,130,40,150,67],[145,75,121,38,163,64,105,31],[105,31,150,58,110,47,140,80],[156,94,142,32,119,63,161,44]][v])move(122,y);up(122,45);break;
       case 'pour':down(75,100);move(210,100);tick([59,42,52,64,47][v]);up(210,100);break;
       case 'align':let angle=Math.PI;
        for(const a of [[-.88,.62,-1.56,1.18,.1][v],v%2||v===4?-1.5:1.5,2.9]){
         drag(200+77*Math.cos(angle),100+77*Math.sin(angle),200+77*Math.cos(a),100+77*Math.sin(a));angle=a
        }break;
       case 'dial':for(let n=0;n<3;n++){input(q('.readout').textContent.match(/\d+/)[0]);tick(34)}break;
       case 'calib':for(let j=0;j<500&&!c.fin;j++){tick(1);if(Math.abs(parseFloat(q('.track b').style.left)-parseFloat(q('.track i').style.left)-parseFloat(q('.track i').style.width)/2)<9)press(0)}break;
       case 'steer':down(330,157);tick([34,42,30,43,38][v]);up(330,157);tick(65);break;
       case 'leaves':for(let y=30;y<180;y+=27)drag(32,y,369,y);break;
       case 'aster':[[52,51],[151,140],[250,51],[349,140],[367,51],[33,140],[367,51],[33,140],[33,51]].forEach(p=>tap(...p));break;
       case 'divert':[[0,3,6,7,4,5,2],[0,1,4,7,8,5,2],[0,3,4,1,2],[0,3,6,7,8,5,2],[0,1,4,3,6,7,8,5,2]][v].forEach(k=>{for(let n=0;n<3&&!c.fin;n++)press(k)});break;
       case 'accept':for(let i=0;i<5;i++){tap(i===0?[64,330,125,260,185][v]:(i+v)%2?244:64,161);for(let t=0;t<100&&!c.fin&&q('header span').textContent===i*20+'%';t++)tick(1)}break;
       case 'trash':for(let i=0;i<3;i++){let x=[92,273,178][i],u=[[217,122,272],[150,290,99],[290,210,115],[120,240,300],[264,175,80]][v][i];drag(x,156,u,29,7);tick(15)}break;
       case 'inspect':press(0);time+=13;tick(1);[...el.querySelectorAll('button')].filter(b=>+b.textContent>58||+b.textContent<42).forEach(b=>b.click());break;
       case 'scan':{
        const bio=q('.bio'),r=bio.getBoundingClientRect();
        bio.setPointerCapture=()=>{};
        const row=n=>({clientY:r.top+(n+.5)*r.height/5,pointerId:5});
        for(let i=0;i<4;i++){
          const j=[...bio.querySelectorAll('svg')].findIndex(e=>parseFloat(e.style.top)===-100*i);
          if(i!==j){bio.onpointerdown(row(i));bio.onpointerup(row(j))}
        }tick(70);break}
       case 'shield':{
        if(!v){drag(52,51,200,166);drag(348,51,178,166);assert(q('output.err'),'overlap');tap(215,169);assert(!c.fin,'early armor')}
        const grid=[['AAAB','ACCB','CCCB','DDDD'],['AABB','ACCB','ACDB','CCDD'],['AAAB','ACCB','DCCB','DDDB']][v%3];
        if(v>2)grid.reverse();
        [...'DCBA'].forEach((ch,i)=>{
         const xs=[],ys=[];
         grid.forEach((row,y)=>[...row].forEach((s,x)=>{if(ch===s){xs.push(v===4?3-x:x);ys.push(y)}}));
         const mid=a=>22*(1+Math.min(...a)+Math.max(...a));
         drag(i%2?348:52,i<2?51:149,112+mid(xs),12+mid(ys))
        });}break;
       case 'switches':for(let j=0;j<5;j++){const i=[[4,3,2,1,0],[1,4,2,0,3],[3,1,4,0,2],[0,3,1,4,2],[2,0,4,1,3]][v].indexOf(j),y=i<2?76:153;drag(52+i*74,y,52+i*74,229-y)}break;
       case 'download':for(const [a,b,x,y] of [[80,48,245,149],[320,48,155,149],[80,55,245,145]]){
        const dx=[0,32,-35,15,-20][v],dy=[0,6,-5,-5,5][v];drag(a+dx,b+dy,x+dx,y+dy)
       }break;
       case 'upload':for(const k of ['1001010','0101100','1100010','0011010','1010001'][v])hold(k==='1'?19:3);break;
       case 'code':Array.from('38015').forEach(text);text('確定');break;
       case 'hand':for(const key of ['','13','31','213','321'][v])text(key);hold(72);assert(events.some(a=>a[0]==='hold'),'no hold');break
      }
      assert(type==='hand'||c.fin,type+' #'+v+' failed');c.close?.()
    }
    assert(events.filter(a=>a[0]==='fix').length===15,'fix count');
    assert(!events.some(a=>a[0]==='scan'),'private scan');
    return completed.concat(Array(5).fill('hand'))
    }""")
    assert not errors,errors
    assert len(result)==145,result
    print('PASS',len(result),len(set(result)))
