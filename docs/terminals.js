// Signals and network actions are provided by the current match.
function terminals({done,send,sound,state,clock,shuffle,room,portrait,refresh}){
 const random=n=>Math.floor(Math.random()*n);
 const indices=n=>Array.from({length:n},(_,i)=>i);
 const glyphs=['\ue115','\ue116','\ue114','\ue108','\ue117','\ue118'];
 const colors=['#ff925b','#66d8ff','#e18eff','#eafa64','#f58aa9','#86ffd7'];
 const buttons=(items,cols=items.length)=>'<div class="keys" style="--cols:'+cols+'">'+items.map((x,i)=>'<button data-id="'+i+'">'+x+'</button>').join('')+'</div>';
 const meter='<div class="meter"><i></i></div>';
 const range=(v,label)=>'<input aria-label="'+label+'" type="range" value="'+v+'" min="0" max="100">';
 function mount(el,c,label,instruction,html){
  const mark=typeof practiceIcon==='function'?practiceIcon(c.type):'';
  el.innerHTML='<section class="machine" data-unit="'+c.type+'"><header><b>'+mark+label+'</b><span>0 / 5</span></header><div class="device">'+html+'</div><output aria-live="polite"></output></section>';
  const find=s=>el.querySelector(s),status=find('output'),screen=find('.machine');
  const tell=(text,error=false)=>{
   if(status.textContent!==text)status.textContent=text;
   status.classList.toggle('err',error);
   if(error){if(typeof direction!=='undefined')direction.cue(status,'warn');sound.wrong();screen.classList.remove('reject');void screen.offsetWidth;screen.classList.add('reject')}
  };
  tell(instruction);
  function pulse(b){
   if(c.fin||screen.closest('[data-still]')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
   screen.classList.remove('hit','reject');void screen.offsetWidth;screen.classList.add('hit');
   if(!b)return;
   const x=b.offsetLeft+b.offsetWidth/2,y=b.offsetTop+b.offsetHeight/2;
   const host=b.offsetParent;
   for(let i=0;i<8;i++){
    const star=document.createElement('i');star.className='spark';
    star.style.cssText='left:'+x+'px;top:'+y+'px;--dir:'+45*i+'deg';
    host.append(star);setTimeout(()=>star.remove(),330)
   }
  }
  const press=fn=>{find('.device').onclick=e=>{
   const button=e.target.closest('button');if(!button||button.disabled||c.fin)return;
   screen.classList.remove('reject');
   fn(+button.dataset.id,button);
   if(!screen.classList.contains('reject')&&screen.isConnected)pulse(button)
  }};
  const progress=v=>{
   const value=Math.max(0,Math.min(100,v*100));
   find('.meter i').style.width=value+'%';
   const info=find('header span'),text=c.type==='wires'?Math.round(value/20)+' / 5':Math.floor(value)+'%';
   if(info.textContent!==text)info.textContent=text
  };
  if(find('.meter i'))progress(0);
  const finish=()=>{if(c.fin)return;tell('確認完了');done(c)};
  return {find,tell,press,progress,finish};
 }
 function hold(c,button){
  let held=false;
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);held=true};
  button.onpointerup=button.onlostpointercapture=button.onpointercancel=()=>held=false;
  c.key=v=>held=v;
  const release=()=>held=false;
  window.addEventListener('blur',release);c.close=()=>window.removeEventListener('blur',release);
  return ()=>held
 }
 // Device surfaces use a consistent coordinate system, independent of CSS size or DPR.
 function surface(el,c,label,instruction,setup){
  const ui=mount(el,c,label,instruction,'<canvas class="panelPad" width="1000" height="500"></canvas>'+meter);
  const {find,tell,progress,finish}=ui,canvas=find('canvas'),ctx=canvas.getContext('2d');
  canvas.setAttribute('aria-label',instruction);
  const lime='#cbff40',blue='#72e0ff',red='#ff697c',sun='#ffbc52',white='#fdfbef',ink='#10151f';
  const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
  const dist=(x,y,a,b)=>Math.hypot(x-a,y-b);
  function rect(x,y,w,h,color,r=6){
   ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
  }
  function dot(x,y,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  function line(x,y,a,b,color,width=4){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
  }
  function text(s,x,y,color=white,size=19){
   ctx.fillStyle=color;ctx.font='900 '+size+'px Orbit,Flight,ZenShip,sans-serif';ctx.fillText(s,x,y)
  }
  const sparks=[];let time=0;
  function hit(x,y,n=1){
   sound.tick(n);sparks.push({x,y,t:time});progress(n)
  }
  const game=setup({ctx,tell,progress,finish,rect,dot,line,text,hit,cap,dist,lime,blue,red,sun,white,ink});
  ctx.setTransform(2.5,0,0,2.5,0,0);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineCap='round';
  // Bake the unlit equipment faces once, not on every animation frame.
  const back=document.createElement('canvas');
  back.width=canvas.width;back.height=canvas.height;
  const plate=back.getContext('2d'),unit=c.type;
  plate.scale(2.5,2.5);
  const sky=['aster','chart'].includes(unit),fuel=['fill','pour'].includes(unit);
  const base=plate.createLinearGradient(0,0,45,200);
  base.addColorStop(0,sky?'#202745':fuel?'#303c48':'#1b2533');
  base.addColorStop(1,sky?'#060c21':'#0d121d');
  plate.fillStyle=base;plate.fillRect(0,0,400,200);
  if(sky){
   for(let i=0;i<91;i++){
    const size=i%13?1:2;
    plate.fillStyle=i%4?'#bbd6ff77':'#fff';
    plate.fillRect(i*73%397,i*i*19%199,size,size)
   }
   plate.strokeStyle='#779edd33';plate.lineWidth=1;
   for(const r of [98,156,215]){plate.beginPath();plate.arc(280,251,r,0,Math.PI*2);plate.stroke()}
  }else{
   plate.fillStyle='#aecbd41c';
   for(let y=10;y<200;y+=20)for(let x=10;x<400;x+=20)plate.fillRect(x,y,1.5,1.5);
   if(fuel||unit==='trash'){
    for(const x of [8,375]){
     plate.fillStyle='#0a0e15';plate.fillRect(x,0,17,200);
     for(let y=0;y<200;y+=22){
      plate.fillStyle='#475565';plate.fillRect(x+3,y,11,15);
      plate.fillStyle='#8191a1';plate.fillRect(x+3,y,11,2)
     }
    }
   }
  }
  function draw(){
   ctx.drawImage(back,0,0,400,200);
   game.draw(time);
   while(sparks.length&&time-sparks[0].t>.32)sparks.shift();
   for(const s of sparks){
    const k=(time-s.t)/.32;
    for(let i=0;i<8;i++){
     const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4);
     line(s.x+x*(10+k*34),s.y+y*(10+k*34),s.x+x*(21+k*23),s.y+y*(21+k*23),lime,3*(1-k))
    }
   }
  }
  document.fonts.load('18px Orbit').then(()=>{if(canvas.isConnected&&!c.fin)draw()});
  let finger=null;
  function input(e){
   if(c.fin)return;
   if(e.type==='pointerdown'){
    if(finger!==null||e.button!==0)return;
    finger=e.pointerId;canvas.setPointerCapture(finger)
   }
   if(finger!==e.pointerId)return;
   const r=canvas.getBoundingClientRect(),x=cap((e.clientX-r.left)*400/r.width,0,400),y=cap((e.clientY-r.top)*200/r.height,0,200);
   if(e.type==='pointerdown')game.down(x,y,time);
   else if(e.type==='pointermove')game.move?.(x,y,time);
   else{
    finger=null;
    if(e.type==='pointerup')game.up?.(x,y,time);
    else game.cancel?.()
   }
   draw()
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,input);
  c.tick=dt=>{time+=dt;game.step?.(dt,time);if(game.step||game.live||sparks.length)draw()};
  draw()
 }
 function timing(el,c,label,goal){
  const {find,press,tell,finish,progress}=mount(el,c,label,'針が白い帯に重なったら止める','<div class="track"><i></i><b></b></div>'+buttons(['ロック'])+meter);
  let angle=0,n=0,target=[.68,.28,.78,.38,.56][c.variant],pos=0;
  const width=()=>.115-.018*n;const update=()=>{find('.track i').style.left=(target-width())*100+'%';find('.track i').style.width=200*width()+'%'};update();
  c.tick=dt=>{angle+=dt*(2.1+n*.32);pos=.5-.48*Math.cos(angle);find('.track b').style.left=100*pos+'%'};
  press(()=>{if(Math.abs(pos-target)>width())return tell(pos<target?'白い帯より左です。帯の中で止める':'白い帯より右です。帯の中で止める',true);
   sound.tick(n);progress(++n/goal);if(n===goal)return finish();
   target=target>.5?.2+.15*Math.random():.65+.15*Math.random();update();tell(n+' / '+goal+'　次の帯を狙う')
  })
 }
 function tune(el,c){
  let target=20+4*c.variant+random(4),round=0;
  const {find,tell,progress,finish}=mount(el,c,'COM / MHz','目標値に合わせて少し保つ','<div class="scope"><svg viewBox="0 0 320 66"><path/><path/></svg></div><div class="readout"></div>'+range(0,'調整')+meter);
  const input=find('input'),lines=el.querySelectorAll('.scope path');let stable=0;
  const wave=v=>indices(81).map(i=>(i?'L':'M')+i*4+' '+(33+21*Math.sin(i*.19+v*.047))).join('');
  lines[0].setAttribute('d',wave(target));
  input.oninput=()=>{lines[1].setAttribute('d',wave(+input.value));find('.readout').textContent='目標 '+target+'　現在 '+input.value};input.oninput();
  c.tick=dt=>{const ok=Math.abs(+input.value-target)<=2;stable=ok?stable+dt:0;progress((round+stable/.8)/3);
   tell((round+1)+'/3　'+(ok?'同期中…':'波形を重ねる　許容差 ±2'));
   if(stable>=.8){if(round<2){round++;stable=0;target=(round===1?65:24)+random(21);sound.tick(1);lines[0].setAttribute('d',wave(target));input.oninput();return}send('fix',{i:c.ctx.i});finish()}
  }
 }
 function inject(el,c){
  surface(el,c,'ENGINE / IN','缶を右に傾けて注入。白い枠で手を離す',({ctx,rect,dot,line,text,cap,tell,progress,finish,lime,sun,red,white,blue,ink})=>{
   const low=[.71,.49,.62,.78,.56][c.variant],high=low+.12;let flow=0,level=0,drag=false,origin=0;
   function move(x){if(drag)flow=cap((x-origin)/115,0,1)}
   return {
    draw(t){
     rect(276,12,48,15,'#79899a',4);rect(283,12,34,7,ink,2);
     rect(236,22,128,160,'#445166',16);rect(244,30,112,144,ink,9);
     if(level)rect(248,170-136*level,104,136*level,level>high?red:sun,3);
     for(let i=0;i<11;i++)line(249,35+13*i,i%5?257:266,35+13*i,'#839aaa',2);
     rect(333,32,9,139,'#bff3ff1f');
     ctx.strokeStyle=white;ctx.lineWidth=3;ctx.strokeRect(241,170-136*high,118,16);
     text(Math.round(level*100)+'%',300,116,level>.54?ink:white,24);
     ctx.save();ctx.translate(83+flow*70,101-flow*20);ctx.rotate(flow*1.49);
     rect(-37,-46,74,99,sun,11);rect(-19,-59,34,24,sun);rect(-12,-53,19,10,ink);
     rect(17,-61,18,23,'#c6cdd5',4);rect(14,-63,24,8,red);rect(-27,-15,54,38,ink);
     for(let j=0;j<3;j++)rect(-25,-38+j*7,47,4,'#cb7529',2);
     line(-28,27,-14,43,'#cb7529',5);line(28,27,14,43,'#cb7529',5);
     rect(-34,-35,4,72,'#ffe799',2);
     text('FUEL',0,4,sun);ctx.restore();
     if(flow>.2){
      const a=flow*1.49,sx=83+flow*70+26*Math.cos(a)+63*Math.sin(a),sy=101-flow*20+26*Math.sin(a)-63*Math.cos(a);
      ctx.strokeStyle=sun;ctx.lineWidth=flow*6;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(282,3,293,20);ctx.stroke();
      dot(293,31+(t*80%13),flow*4,sun)
     }else text('\ue11b',174,84,blue,32)
    },down(x){if(x>151)return tell('左の缶を右へドラッグ',true);drag=true;origin=x;sound.click()},move,
    step(dt){
     if(!drag||flow<=.2)return;
     level=Math.min(1,level+dt*.52*flow);progress(level);
     tell(level<low?'傾きで流量を調節':level<=high?'今、離す！':'入れすぎ！ 手を離してやり直す')
    },up(){
     if(!drag)return;drag=false;flow=0;
     if(level>=low&&level<=high)return finish();
     tell(level>high?'過充填。次は少し早く離す':'不足です。右へ引いたまま注入',true);level=0;progress(0)
    },cancel(){flow=0;drag=false;level=0;progress(0)}
   }
  })
 }
 // Partition a known complete hull, then shuffle and mirror the supply trays.
 // Shapes never rotate during input. A tap on an installed plate returns it.
 function armor(el,c){
  surface(el,c,'HULL / ARMOR','左右の装甲を中央へドラッグ。すき間なく埋める',({ctx,rect,line,text,dot,hit,tell,finish,ink,white,blue,sun,lime,red})=>{
   const patterns=[['AAAB','ACCB','CCCB','DDDD'],['AABB','ACCB','ACDB','CCDD'],['AAAB','ACCB','DCCB','DDDB']];
   const grid=patterns[c.variant%3].slice();
   if(c.variant>=3)grid.reverse();
   const mirror=c.variant===4,swatches=[blue,sun,'#ee99ff',lime];
   const plates=shuffle(indices(4)).map((id,slot)=>{
    const cells=[];
    grid.forEach((row,y)=>[...row].forEach((v,x)=>{
     if(v==='ABCD'[id])cells.push([mirror?3-x:x,y])
    }));
    const minX=Math.min(...cells.map(p=>p[0])),minY=Math.min(...cells.map(p=>p[1]));
    const local=cells.map(([x,y])=>[x-minX,y-minY]);
    const w=1+Math.max(...local.map(p=>p[0])),h=1+Math.max(...local.map(p=>p[1]));
    return {cells:local,w,h,color:swatches[id],px:slot%2?348:52,py:slot<2?51:149,pos:null}
   });
   let drag=null,preview=null,sealed=0;
   const occupied=(x,y)=>plates.some(p=>p!==drag?.p&&p.pos&&p.cells.some(([u,v])=>u+p.pos.x===x&&v+p.pos.y===y));
   function block(x,y,size,color){
    rect(x+1,y+1,size-2,size-2,ink,5);
    rect(x+2,y+2,size-4,size-4,color,4);
    rect(x+3,y+size-7,size-6,5,'#10121b45',2);
    line(x+6,y+4,x+size-7,y+4,'#ffffff99',2);
    dot(x+size/2,y+size/2,Math.max(1.8,size*.09),ink)
   }
   function plate(p,cx,cy,size,color){
    for(const [u,v] of p.cells)block(cx+(u-p.w/2)*size,cy+(v-p.h/2)*size,size,color)
   }
   function aim(x,y){
    if(!drag)return;
    const p=drag.p;
    const u=Math.round((x-112)/44-p.w/2),v=Math.round((y-12)/44-p.h/2);
    preview={cx:x,cy:y,x:u,y:v,valid:u>=0&&u+p.w<=4&&v>=0&&v+p.h<=4&&!p.cells.some(([a,b])=>occupied(u+a,v+b))}
   }
   function draw(t){
    rect(105,5,190,190,'#577289',14);
    rect(109,9,182,182,ink,9);
    for(let i=0;i<16;i++)rect(114+44*(i%4),14+44*Math.floor(i/4),40,40,'#243143',6);
    for(const p of plates){
     rect(p.px-48,p.py-47,96,94,'#283141',12);
     if(p.pos)text('\ue111',p.px,p.py,p.color,32);
     else if(drag?.p!==p)plate(p,p.px,p.py,Math.min(30,88/Math.max(p.w,p.h)),p.color);
     if(p.pos&&drag?.p!==p)plate(p,112+(p.pos.x+p.w/2)*44,12+(p.pos.y+p.h/2)*44,44,p.color)
    }
    if(drag){
     const p=drag.p,a=preview;
     if(a.valid)plate(p,112+(a.x+p.w/2)*44,12+(a.y+p.h/2)*44,44,'#efffd4');
     ctx.globalAlpha=.78;plate(p,a.cx,a.cy,44,a.valid?p.color:red);ctx.globalAlpha=1
    }else if(!sealed){
     const k=(Math.sin(t*3)+1)*.18;
     ctx.strokeStyle='rgba(161,226,255,'+(.3+k)+')';ctx.lineWidth=2;ctx.strokeRect(108,8,184,184)
    }
   }
   return {live:true,draw,down(x,y){
    const p=plates.find(p=>p.pos?p.cells.some(([u,v])=>Math.floor((x-112)/44)===u+p.pos.x&&Math.floor((y-12)/44)===v+p.pos.y):Math.abs(x-p.px)<49&&Math.abs(y-p.py)<48);
    if(!p)return;
    drag={p,x,y};aim(x,y);sound.click();tell('白い影が出たら離す。配置済みの装甲はタップで戻す')
   },move:aim,cancel(){drag=null},up(x,y){
    if(!drag)return;
    aim(x,y);
    const p=drag.p,remove=p.pos&&(Math.hypot(x-drag.x,y-drag.y)<8||x<93||x>307);
    drag=null;
    if(remove){p.pos=null;sound.back?.()}
    else if(preview.valid)p.pos={x:preview.x,y:preview.y};
    else return tell('重なりか、はみ出しがあります。白い影を確認',true);
    sealed=plates.filter(p=>p.pos).length;
    hit(x,y,sealed/4);
    if(sealed===4)return finish();
    tell(sealed+' / 4　置いた装甲はタップで戻せます')
   }}
  })
 }
 const games={
  relay(el,c){
   surface(el,c,'RELAY / MATRIX','押すと上下左右も反転。9灯すべてを点灯',({rect,dot,line,text,hit,finish,lime,blue,ink,white})=>{
    const lamps=indices(9).map(()=>true);
    function flip(i){
     for(let j=0;j<9;j++)if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))<=1)lamps[j]=!lamps[j]
    }
    const plan=[[0,4,7],[1,3,5,8],[0,2,4,6,8],[0,1,4,5],[2,3,4,7,8]][c.variant];
    plan.forEach(flip);
    return {draw(){
     text('ON',57,68,blue);text(lamps.filter(Boolean).length+'/9',57,106,white,33);
     for(let i=0;i<9;i++){
      const x=137+i%3*63,y=37+Math.floor(i/3)*63;
      rect(x-29,y-29,58,58,'#52647a',9);rect(x-27,y-27,54,52,lamps[i]?lime:ink,8);
      dot(x,y,12,lamps[i]?ink:'#516379');if(lamps[i])dot(x,y,7,lime)
     }
     line(313,100,367,100,blue,9);line(340,73,340,127,blue,9)
    },down(x,y){
     const a=Math.round((x-137)/63),b=Math.round((y-37)/63);
     if(a<0||a>2||b<0||b>2)return;
     flip(a+3*b);const n=lamps.filter(Boolean).length;hit(x,y,n/9);if(n===9)finish()
    }}
   })
  },
  sonar(el,c){
   surface(el,c,'SONAR / ECHO','マスを探査。数字は近い方の信号までの縦横の合計',({rect,dot,text,hit,tell,finish,blue,lime,white,ink,sun})=>{
    const beacons=[[2,21],[6,16],[8,19],[3,23],[10,14]][c.variant],seen=new Map();
    let found=0;
    return {draw(){
     for(let i=0;i<24;i++){
      const x=33+i%6*48,y=28+Math.floor(i/6)*48,n=seen.get(i);
      rect(x-22,y-22,44,44,n===0?lime:n===1?sun:n?'#416076':'#26394c',6);
      if(n===0)text('\ue111',x,y,ink,25);else if(n)text(n,x,y,n===1?ink:white,24);else dot(x,y,3,blue)
     }
     for(let j=3;j>0;j--)dot(346,71,j*14,j%2?'#175167':ink);
     text(found+'/2',346,71,white,24);text('ECHO',346,144,blue)
    },down(x,y){
     const a=Math.floor((x-9)/48),b=Math.floor((y-4)/48),i=a+6*b;
     if(a<0||a>=6||b<0||b>=4||seen.has(i))return;
     const n=Math.min(...beacons.map(j=>Math.abs(a-j%6)+Math.abs(b-Math.floor(j/6))));
     seen.set(i,n);if(!n)found++;
     hit(x,y,found/2);
     if(found===2)return finish();
     tell(n?'近い信号まで '+n+' マス。発見済みも含む':'1つ発見！ もう1つを探そう')
    }}
   })
  },
  sorter(el,c){
   surface(el,c,'FREIGHT / SORT','重さを見て箱を左右にスワイプ。6箱を仕分ける',({rect,line,text,hit,tell,finish,cap,blue,sun,white,ink})=>{
    const limit=12+c.variant*3;
    const loads=[[-3,2,0,-2,4,-1],[1,-1,-3,0,-5,2],[-1,0,-4,1,3,-2],[3,-2,1,-4,0,-3],[0,1,-1,-2,3,-4]][c.variant];
    let n=0,grab=null,offset=0;
    return {draw(){
     for(let j=0;j<2;j++){
      const left=j===0,x=left?56:344,color=left?blue:sun;
      rect(x-50,16,100,168,color,9);text(limit+' kg',x,51,ink,25);text(left?'未満':'以上',x,81,ink,18);
      const k=left?-1:1;line(x-23*k,133,x+22*k,133,ink,7);
      for(const s of [-1,1])line(x+22*k,133,x+6*k,133+s*16,ink,7)
     }
     text(n+' / 6',200,26,white);
     const x=200+offset;
     rect(x-57,50,114,110,ink,9);rect(x-52,55,104,98,'#dbc39a',5);
     rect(x-10,55,20,98,'#b69365');rect(x-45,80,90,48,white);text((limit+loads[Math.min(n,5)])+' kg',x,104,ink,25)
    },down(x,y){if(Math.abs(x-200)<70&&y>36)grab=x},
    move(x){if(grab!==null)offset=cap(x-grab,-130,130)},
    cancel(){grab=null;offset=0},
    up(x,y){
     if(grab===null)return;
     const dx=x-grab;grab=null;offset=0;
     if(Math.abs(dx)<40)return tell('箱をつかんで左右にスワイプ');
     if((dx<0)!==(loads[n]<0))return tell(limit+' kg ちょうどなら右。重さを確認',true);
     hit(x,y,++n/6);if(n===6)finish();else tell('残り '+(6-n)+' 箱')
    }}
   })
  },
  balance(el,c){
   surface(el,c,'DOCK / TRIM','重りを左右に動かし、重さ × 目盛を同じにする',({rect,line,text,dot,hit,finish,progress,blue,sun,lime,white,ink})=>{
    const [left,right]=[[2,3],[4,3],[5,2],[3,5],[4,5]][c.variant];
    let a=1,b=1,side=0,stable=0;
    function move(x){
     if(!side)return;
     const n=Math.max(1,Math.min(5,Math.round(side*(x-200)/34)));
     if(side<0)a=n;else b=n
    }
    return {draw(){
     const tilt=Math.max(-7,Math.min(7,b*right-a*left));
     line(200,132,200,177,'#899aaf',17);line(165,178,235,178,'#899aaf',10);
     line(30,132-tilt*5,370,132+tilt*5,tilt?white:lime,7);dot(200,132,14,ink);dot(200,132,7,white);
     for(const k of [-1,1]){
      const mass=k<0?left:right,n=k<0?a:b,col=k<0?blue:sun;
      text(mass+' × '+n+' = '+mass*n,200+k*97,20,col,23);
      for(let i=1;i<=5;i++){
       const x=200+k*i*34,y=132+tilt*k*i;
       dot(x,y,4,ink);text(i,x,184,i===n?col:white,16);
       if(i===n){rect(x-21,y-51,42,45,col,7);text(mass,x,y-28,ink,25)}
      }
     }
    },down(x){side=x<200?-1:1;move(x)},move,up(){side=0},cancel(){side=0},
    step(dt){stable=!side&&a*left===b*right?stable+dt:0;progress(stable/.65);if(stable>=.65){hit(200,132);finish()}}}
   })
  },
  rover(el,c){
   surface(el,c,'ROVER / AUTO','矢印で経路を予約して出発。障害物を避けて旗へ',({rect,line,text,dot,hit,tell,finish,blue,lime,red,white,ink})=>{
    const walls=[[1,6,8,3],[5,2,7,10],[1,7,10,4],[2,9,4,12],[5,6,9,12]][c.variant];
    let pos=0,queue=[],running=false,wait=0;
    const arrows=['↑','←','↓','→'],delta=[-5,-1,5,1];
    return {draw(){
     for(let i=0;i<15;i++){
      const x=26+i%5*44,y=29+Math.floor(i/5)*45;
      rect(x-20,y-20,40,40,walls.includes(i)?'#653645':'#304257');
      if(walls.includes(i))text('×',x,y,red,26);
      if(i===14){line(x-6,y-10,x-6,y+12,lime);rect(x-5,y-11,17,12,lime,1)}
      if(i===pos){rect(x-16,y-12,32,24,white);rect(x-12,y-8,24,13,ink);dot(x-5,y-2,3,blue);dot(x+5,y-2,3,blue)}
     }
     for(let i=0;i<4;i++){
      const x=[310,257,310,363][i],y=i===0?35:91;
      rect(x-24,y-24,48,48,blue);text(arrows[i],x,y,ink,27)
     }
     rect(5,151,214,42,ink);text(queue.map(i=>arrows[i]).join('')||'ROUTE',112,171,white,17);
     rect(234,143,58,50,'#475263');text('戻す',263,168,white,16);
     rect(298,143,91,50,lime);text('出発',344,168,ink)
    },down(x,y){
     if(running||x<230)return;
     if(y>=140){
      if(x<295)queue.pop();
      else if(queue.length){running=true;wait=0}
     }else if(queue.length<10){
      if(y<62&&(x<284||x>336))return;
      queue.push(y<62?0:x<284?1:x<337?2:3)
     }else return tell('10手まで予約できます。出発を押そう');
     sound.click()
    },step(dt){
     if(!running||(wait-=dt)>0)return;
     wait=.22;const i=queue.shift(),next=pos+delta[i];
     if(next<0||next>=15||Math.abs(next%5-pos%5)>1||walls.includes(next)){
      queue=[];running=false;return tell('進めないマスです。今の位置から再入力',true)
     }
     pos=next;hit(26+pos%5*44,29+Math.floor(pos/5)*45,1-(6-pos%5-Math.floor(pos/5))/6);
     if(pos===14){running=false;finish()}
     else if(!queue.length){running=false;tell('続きの経路を予約しよう')}
    }}
   })
  },
  wires(el,c){
   const ids=[0,1,2,3,4],right=[[4,3,2,1,0],[2,0,4,1,3],[3,4,0,2,1],[1,3,4,0,2],[4,2,0,1,3]][c.variant];
   const {press,tell,progress,finish}=mount(el,c,'LINK / 05','上と下の同じ記号をつなぐ',buttons(ids.map(i=>glyphs[i]))+'<svg class="wire-gap" viewBox="0 0 500 50" preserveAspectRatio="none" aria-hidden="true"></svg>'+buttons(right.map(i=>glyphs[i]))+meter);
   const keys=[...el.querySelectorAll('button')];let selected=null,n=0;
   const gap=el.querySelector('.wire-gap');
   for(const key of keys.slice(0,5)){
    let wire=null;
    key.onpointerdown=e=>{
     key.setPointerCapture(e.pointerId);
     wire=document.createElementNS('http://www.w3.org/2000/svg','path');
     wire.setAttribute('stroke',key.style.color);gap.append(wire)
    };
    key.onpointermove=e=>{
     if(!wire)return;
     const r=gap.getBoundingClientRect();
     wire.setAttribute('d','M'+(50+100*Number(key.dataset.id))+' 0 L'+(e.clientX-r.x)*500/r.width+' '+(e.clientY-r.y)*50/r.height)
    };
    key.onpointerup=e=>{
     const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');
     wire?.remove();wire=null;
     if(keys.indexOf(target)>=5&&!target.disabled){key.click();target.click()}
    };
    key.onlostpointercapture=key.onpointercancel=()=>{wire?.remove();wire=null}
   }
   keys.forEach((b,i)=>{b.style.color=colors[i<5?i:right[i-5]];b.style.setProperty('--wire',b.style.color);b.dataset.id=i});
   press((i,b)=>{
    if(i<5){selected?.classList.remove('active');selected=b;b.classList.add('active');sound.click();tell('下段の '+b.textContent+' を選択');return}
    if(!selected||selected.textContent!==b.textContent)return tell(selected?'記号が一致しません':'先に上段を選択',true);
    const start=50+100*Number(selected.dataset.id),end=50+100*(i-5);
    el.querySelector('.wire-gap').insertAdjacentHTML('beforeend','<path stroke="'+selected.style.color+'" d="M'+start+' 0 C'+start+' 33 '+end+' 17 '+end+' 50"/>');
    for(const key of [selected,b]){key.disabled=true;key.className='linked'}
    selected=null;sound.tick(n);progress(++n/5);if(n===5)finish();else tell('上段から次の端子を選択')
   })
  },
  swipe(el,c){
   const slow=[.65,.42,.82,.55,.74][c.variant],late=slow+[.45,.39,.43,.42,.35][c.variant];
   surface(el,c,'ID / PASS',slow.toFixed(2)+'〜'+late.toFixed(2)+'秒でカードを右端へ',({ctx,rect,line,dot,text,tell,progress,finish,lime,ink,white,blue,sun,cap})=>{
    let x=0,start=null;
    const move=u=>{if(start!==null){x=cap(u-64,0,272);progress(x/272)}};
    return {
     live:true,draw(t){
      const elapsed=start===null?0:t-start,ready=elapsed>=slow&&elapsed<=late;
      const light=elapsed>late?'#ff6774':ready?lime:blue;
      // The illuminated segment always stays above the card and the player's thumb.
      rect(0,0,400,200,'#161f2a',0);
      rect(15,12,257,24,'#070e15',12);
      rect(22+slow*180,16,(late-slow)*180,16,'#526c30',5);
      for(let j=0;j<27;j++)rect(22+j*9,20,5,8,j>=slow*20&&j<=late*20?lime:'#435366',1);
      rect(19+Math.min(243,elapsed*180),10,6,28,white,2);
      text(elapsed.toFixed(2)+' s',335,25,light,21);
      rect(6,86,388,105,'#080e15',15);rect(8,84,384,101,'#536073',13);
      rect(9,87,382,95,'#334253',12);rect(14,104,372,42,'#0a1018',9);
      line(21,148,379,148,'#708397',2);
      for(let j=0;j<6;j++){
       const u=145+j*30,col=x>u-64?lime:'#8095a3';
       line(u,118,u+8,125,col,4);line(u+8,125,u,132,col,4)
      }
      rect(330,111,47,28,x>=258?lime:'#34475a',6);text('IN',353,125,x>=258?ink:white,16);
      for(let j=0;j<2;j++){dot(23+j*354,165,6,ink);line(21+j*354,167,25+j*354,163,'#91a3b8',2)}
      text('START',67,165,white,13);text('FINISH',331,165,white,13);
      for(let j=0;j<23;j++)rect(119+j*7,161,3,9,'#1b2937',1);
      ctx.save();ctx.translate(x+64,96);ctx.rotate(start===null?-.064:0);
      rect(-57,-47,114,99,'#070f1b',10);rect(-54,-46,108,93,white,8);
      rect(-54,-46,108,21,'#ff814b',7);rect(-54,-33,108,8,'#ff814b',0);
      text('CREW   07',0,-35,ink,14);
      rect(-47,-18,48,41,'#8bd8ef',5);
      rect(-41,-13,36,31,white,12);rect(-39,-7,33,21,ink,9);
      for(const u of [-29,-16])rect(u,-2,4,10,lime,2);
      rect(10,-14,34,7,ink,1);rect(10,-2,22,4,'#67778a',1);rect(10,8,29,4,'#67778a',1);
      for(let j=0;j<24;j++)rect(-46+j*4,29,1+j%3,11,ink,0);
      ctx.restore()
     },
     down(u,y,t){if(u>130||y<36||y>153)return tell('左のカードをつかむ',true);start=t;sound.click();tell('右端で、針が緑の帯に入ったら離す')},move,
     up(u,y,t){if(start===null)return;move(u);const dt=t-start;start=null;
      if(x>=258&&dt>=slow&&dt<=late)return finish();
      tell(x<258?'右端まで引いてください':(dt<slow?'速すぎます':'遅すぎます')+'　'+dt.toFixed(2)+'秒',true);x=0;progress(0)
     },cancel(){x=0;start=null;progress(0)}
    }
   })
  },
  numbers(el,c){
   const amounts=shuffle([1,2,3,4,5,6,7,8]),goal=[10,12,14,16,18][c.variant];
   const {press,progress,finish,tell,find}=mount(el,c,'VALVES / BAR','バルブ3個で '+goal+' BAR に合わせる','<div class="sum"></div>'+buttons(amounts.map(x=>'＋'+x),4)+meter);
   const opened=new Set(),total=()=>[...opened].reduce((s,i)=>s+amounts[i],0);
   function refresh(){
    const sum=total(),count=opened.size,correct=sum===goal&&count===3;
    const dial=find('.sum');
    dial.innerHTML='<strong>'+sum+' / '+goal+' BAR</strong><em>'+count+' / 3</em>';
    dial.classList.toggle('over',sum>goal||count===3&&!correct);
    progress(correct?1:Math.min(count,2)/3)
   }
   refresh();
   press((i,b)=>{
    if(opened.has(i))opened.delete(i);
    else if(opened.size===3)return tell('開いたバルブを押して閉じる',true);
    else opened.add(i);
    b.classList.toggle('lit',opened.has(i));b.setAttribute('aria-pressed',opened.has(i));refresh();
    if(opened.size===3){
     if(total()===goal)return finish();
     return tell((total()<goal?'圧力不足':'圧力超過')+'　開いたバルブを1個閉じて交換',true)
    }
    sound.click();tell(total()>=goal?'1個閉じて圧力を下げる':'あと'+(3-opened.size)+'個で ＋'+(goal-total())+' BAR')
   })
  },
  chart(el,c){
   surface(el,c,'NAV / ORBIT','左の船を 1\ue11b2\ue11b3\ue11b港 へ。赤い星は避ける',({rect,line,dot,text,tell,dist,finish,progress,hit,lime,ink,sun,white,blue,red})=>{
    let x=31,y=100,go=false,index=0;
    const points=[[112,44],[210,150],[304,50],[367,102]];
    const hazards=[[132,145],[201,45],[288,161],[44,35],[350,166]];
    // Reflect the full course, then shift both obstacles and gates together.
    for(const pt of [...hazards,...points]){
     if(c.variant%2)pt[1]=200-pt[1];
     if(c.variant>=2)pt[0]+=c.variant===4?-12:13
    }
    let trail=[];
    function move(u,v){
     if(!go)return;
     const steps=Math.ceil(dist(x,y,u,v)/3),dx=(u-x)/steps,dy=(v-y)/steps;
     for(let j=0;j<steps;j++){
      x+=dx;y+=dy;
      if(hazards.some(([a,b])=>dist(x,y,a,b)<40)){
       tell('星に接触。前のリングから再開',true);go=false;
       [x,y]=points[index-1]||[31,100];trail=[];return
      }
      if(dist(x,y,...points[index])<21){
       index++;hit(x,y,index/4);
       if(index===4){go=false;finish();return}
       tell(index===3?'右の港に入る':'次は '+(index+1)+' 番のリング')
      }
     }
     trail.push([x,y]);if(trail.length>26)trail.shift()
    }
    return {live:true,draw(t){
     for(const [a,b] of hazards){dot(a,b,40,'#ff627733');dot(a,b,24,red);dot(a-8,b-8,7,'#bd3d59');dot(a+7,b+4,4,'#bd3d59')}
     points.forEach(([a,b],i)=>{dot(a,b,23+(i===index?2*Math.sin(t*6):0),i<=index?lime:blue);dot(a,b,19,ink);text(i<index?'\ue111':i===3?'港':i+1,a,b,i<=index?lime:white)});
     trail.forEach(([a,b],i)=>dot(a,b,2+i*.09,'#68d7ff99'));dot(x,y,19,lime);text('\ue112',x+1,y,ink)
    },down(u,v){if(dist(x,y,u,v)<36){go=true;tell('数字の順にリングをくぐる')}else tell('黄緑の船からドラッグ',true)},move,
    up(u,v){move(u,v);go=false},cancel(){go=false}}
   })
  },
  fill(el,c){
   surface(el,c,'TANK / PUMP','白い帯までポンプを動かす。帯が変わったら折り返す',({rect,line,text,tell,finish,hit,cap,blue,lime,ink,sun})=>{
    let y=31,held=false,n=0;
    const stops=[[165,31,135,60,165,31,118,45],[115,52,160,85,130,40,150,67],[145,75,121,38,163,64,105,31],[105,31,150,58,110,47,140,80],[156,94,142,32,119,63,161,44]][c.variant];
    function move(x,v){
     if(!held||c.fin)return;
     y=cap(v,31,165);
     if(Math.abs(y-stops[n])<15){
      n++;hit(122,y,n/8);if(n===8)return finish();
      tell(n%2?'上の白い帯へ戻す':'次は下の白い帯へ')
     }
    }
    return {draw(){
     rect(198,17,141,169,'#424c5d',17);rect(211,28,115,147,ink,11);
     if(n)rect(216,170-17*n,105,17*n,sun);
     for(let j=0;j<6;j++)line(218,32+j*23,233,32+j*23,'#adbccd',2);
     rect(236,42,70,34,'#122434',6);text(n+' / 8',270,60,blue,22);
     for(let j=0;j<8;j++)rect(347,166-j*19,12,11,j<n?sun:'#566375',2);
     rect(110,16,24,169,'#555e6d');rect(114,19,16,162,ink);
     if(n<8)rect(63,stops[n]-14,118,28,'#fffaee');
     text(n%2?'\ue119':'\ue11a',54,99,blue,38);
     rect(72,y-15,100,35,'#6e912b',10);rect(72,y-17,100,31,lime,10);text('PUMP',122,y,ink,16);
     for(const side of [-1,1])for(let i=0;i<3;i++)rect(121+side*(29+i*5),y-9,3,16,'#6a962f',1)
    },down(x,v){held=x>48&&x<195&&Math.abs(y-v)<38;if(!held)tell('黄緑のハンドルをつかむ',true)},move,
    up(x,v){move(x,v);held=false},cancel(){held=false}}
   })
  },
  align(el,c){
   surface(el,c,'AXIS / ROTOR','外周のハンドルを回し、矢印を青い切り欠きへ',({ctx,line,dot,text,tell,finish,hit,dist,blue,white,lime,ink})=>{
    let angle=Math.PI,target=[-.88,.62,-1.56,1.18,.1][c.variant],n=0,drag=false;
    function move(x,y){if(drag&&dist(x,y,200,100)>22)angle=Math.atan2(y-100,x-200)}
    return {draw(){
     dot(200,100,92,'#455264');dot(200,100,82,ink);
     for(let i=0;i<36;i++){const a=i*Math.PI/18;line(200+64*Math.cos(a),100+64*Math.sin(a),200+77*Math.cos(a),100+77*Math.sin(a),'#627185',2)}
     ctx.beginPath();ctx.arc(200,100,86,target-.18+n*.02,target+.18-n*.02);ctx.strokeStyle=blue;ctx.lineWidth=11;ctx.stroke();
     ctx.save();ctx.translate(200,100);ctx.rotate(angle);
     line(0,0,68,0,lime,7);line(55,-12,69,0,lime,5);line(55,12,69,0,lime,5);dot(77,0,13,lime);ctx.restore();
     dot(200,100,31,'#303948');text(Math.min(n+1,3)+' / 3',200,100,white);text('\ue11e',45,100,blue,38)
    },down(x,y){drag=dist(x,y,200+77*Math.cos(angle),100+77*Math.sin(angle))<39;if(!drag)tell('矢印の先端から回す',true)},move,
    up(x,y){if(!drag)return;move(x,y);drag=false;
     if(Math.cos(angle-target)<Math.cos(.18-n*.02))return tell('青い目印に合わせて離す',true);
     hit(x,y,++n/3);if(n===3)return finish();
     target=n===2?2.9:target<0?1.5:-1.5;tell('次の切り欠きに合わせて離す')
    },cancel(){drag=false}}
   })
  },
  aster(el,c){
   surface(el,c,'RADAR / INTERCEPT','動く岩を9個撃つ。青い衛星は守る',({ctx,line,dot,text,tell,hit,finish,dist,rect,ink,blue,sun})=>{
    let n=0;const rocks=indices(4).map(i=>({x:52+99*i,y:i%2?140:51,v:(i%2?-69:56)*(1+c.variant*.09)}));
    const sat={x:200,y:100};
    return {step(dt,t){
     for(const r of rocks){r.x+=dt*r.v;if(r.x<27||r.x>373)r.v*=-1}
     sat.x=200+133*Math.sin(t*1.47+c.variant*1.2)
    },draw(t){
     for(const {x,y,v} of rocks){
      const dir=Math.sign(v);
      for(let j=-1;j<=1;j++)line(x-dir*(j?38:52),y+j*8,x-dir*15,y+j*9,j?'#ad5637':'#ff943d',j?3:6);
      ctx.save();ctx.translate(x,y);ctx.rotate(t*dir+y);
      const rock=new Path2D('M-23 -6L-12 -21 7 -23 22 -9 20 10 5 23 -13 20 -23 8Z');
      ctx.fillStyle='#a24a34';ctx.fill(rock);ctx.lineWidth=2.5;ctx.strokeStyle='#ffbb50';ctx.stroke(rock);
      ctx.fillStyle='#ef8747';ctx.fill(new Path2D('M-21 -6L-11 -20 6 -21 17 -8 5 1 -9 13 -20 9Z'));
      ctx.fillStyle='#ffca66';ctx.fill(new Path2D('M-19 -6L-11 -19 5 -20 -5 -12Z'));
      dot(-6,-2,7,'#ffb958');dot(-7,-4,6,'#884034');dot(9,7,4,'#55283a');dot(7,-11,3,'#9c4b39');
      ctx.restore()
     }
     rect(sat.x-36,90,72,20,blue,3);
     for(const side of [-1,1])for(let k=0;k<3;k++){
      rect(sat.x+side*(17+k*8)-3,92,6,16,'#244997',1)
     }
     rect(sat.x-13,83,26,34,'#ecfcff');dot(sat.x,100,11,'#123157');dot(sat.x,100,7,blue);dot(sat.x-2,98,2,'#fff');
     text(n+' / 9',200,182,blue,16)
    },down(x,y){
     if(Math.abs(x-sat.x)<36&&Math.abs(y-100)<17){tell('衛星には撃たないで！',true);return}
     const i=rocks.findIndex(r=>dist(x,y,r.x,r.y)<28);
     if(i<0)return tell('岩の進行方向を狙う',true);
     const r=rocks.splice(i,1)[0];hit(r.x,r.y,++n/9);
     if(n===9)return finish();
     if(n<=5)rocks.push({x:r.v>0?367:33,y:r.y,v:-r.v*1.45});
     tell('あと '+(9-n)+' 個')
    }}
   })
  },
  leaves(el,c){
   surface(el,c,'O2 / FILTER','白いくもりをなぞって消す',({ctx,rect,dot,line,progress,finish,lime,blue,ink})=>{
    // The alpha mask is both the visible frost and the area left to clean.
    const mask=document.createElement('canvas');
    mask.width=360;mask.height=160;
    const fog=mask.getContext('2d',{willReadFrequently:true});
    const ice=fog.createLinearGradient(0,0,70,160);
    ice.addColorStop(0,'#fffcf6');ice.addColorStop(.6,'#cee6f4');ice.addColorStop(1,'#95bdd9');
    fog.fillStyle=ice;fog.fillRect(0,0,360,160);
    for(const [x,y,w] of [[-70,106,138],[92,72,218],[230,168,147],[324,23,98]]){
     fog.save();fog.translate(x,y);fog.rotate(-.29);
     fog.fillStyle='#ffffff69';fog.fillRect(0,-14,w,37);fog.fillRect(28,30,w-20,4);fog.restore()
    }
    // Cut clear service channels into the frost; score only the actual covered surface.
    if(c.variant){
     fog.save();fog.translate(180,80);fog.rotate([0,.4,-.52,1.15,-1.35][c.variant]);
     for(const offset of [-55,55])fog.clearRect(-220,offset-11,440,22);
     fog.restore()
    }
    const total=fog.getImageData(0,0,360,160).data.reduce((sum,v,i)=>i%4===3?sum+v:sum,0);
    fog.globalCompositeOperation='destination-out';fog.lineWidth=44;fog.lineCap='round';
    let prev=null,cleared=0,band=0;
    const still=el.closest('[data-still]')||matchMedia('(prefers-reduced-motion:reduce)').matches;
    function clean(x,y){
     if(!prev||c.fin)return;
     const [a,b]=prev;
     if(x===a&&y===b)return;
     prev=[x,y];
     // Read only the dirty rectangle. Overlapping strokes never count twice.
     const l=Math.max(0,Math.floor(Math.min(a,x)-43)),r=Math.min(360,Math.ceil(Math.max(a,x)+3));
     const top=Math.max(0,Math.floor(Math.min(b,y)-43)),end=Math.min(160,Math.ceil(Math.max(b,y)+3));
     const alpha=()=>{
      const p=fog.getImageData(l,top,r-l,end-top).data;
      let sum=0;for(let i=3;i<p.length;i+=4)sum+=p[i];return sum
     };
     const before=alpha();
     fog.beginPath();fog.moveTo(a-20,b-20);fog.lineTo(x-20,y-20);fog.stroke();
     cleared+=before-alpha();
     // Forgive narrow remnants tucked underneath the frame.
     const fraction=Math.min(1,cleared/(total*.96));
     progress(fraction);
     if(fraction*9>=band+1){band=Math.floor(fraction*9);sound.wipe?.(fraction)}
     if(fraction===1){prev=null;fog.clearRect(0,0,360,160);finish()}
    }
    function glint(x,y,r){
     ctx.beginPath();ctx.moveTo(x,y-r);
     for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]])ctx.quadraticCurveTo(x,y,x+dx*r,y+dy*r);
     ctx.fillStyle='#fff';ctx.fill()
    }
    return {live:true,draw(t){
     if(still)t=0;
     rect(9,8,382,184,'#41576c',17);rect(12,12,376,176,'#0b1728',15);
     ctx.save();ctx.beginPath();ctx.roundRect(20,20,360,160,11);ctx.clip();
     const base=ctx.createLinearGradient(20,20,320,170);
     base.addColorStop(0,'#136081');base.addColorStop(1,'#0b203d');
     ctx.fillStyle=base;ctx.fillRect(20,20,360,160);
     for(let y=26;y<180;y+=17)rect(22,y,356,6,'#06192c80',0);
     dot(282,100,78,ink);dot(282,100,73,'#4bd4e6');dot(282,100,69,'#102f48');
     ctx.save();ctx.translate(282,100);ctx.rotate(.65*t);
     const blade=new Path2D('M-7 -12 Q-5 -56 28 -57 Q50 -46 53 -26 Q19 -35 8 2Z');
     for(let i=0;i<5;i++){ctx.fillStyle='#6ee4ec';ctx.fill(blade);ctx.rotate(Math.PI*.4)}
     ctx.restore();dot(282,100,19,ink);dot(282,100,13,'#badced');
     ctx.save();ctx.translate(109,102);ctx.transform(1,0,-.19,1,0,0);
     ctx.fillStyle='#edffff';ctx.font='900 74px Flight,sans-serif';ctx.fillText('O',-11,-1);
     ctx.font='900 35px Flight,sans-serif';ctx.fillText('2',30,16);ctx.restore();
     line(62,145,110,145,blue,4);
     line(123,145,160,145,lime,4);
     ctx.globalAlpha=.91;ctx.drawImage(mask,20,20);ctx.globalAlpha=1;
     if(cleared===0){
      glint(72,67,11);glint(329,135,8);
      const u=still?0:Math.sin(t*3)*24;
      line(148,116,252,84,'#95b2c8',5);
      ctx.save();ctx.translate(200+u,100-u*.3);ctx.rotate(-.3);
      rect(-18,-23,36,48,ink,8);rect(-15,-20,30,40,'#ffae39',5);rect(-14,-19,28,10,'#ffd979',4);
      rect(-7,-15,14,30,ink,5);rect(-4,-13,8,19,'#78859b',3);ctx.restore()
     }else if(!prev&&band===9){glint(148,71,15);glint(163,61,6)}
     ctx.restore();
     if(prev){
      const [x,y]=prev;dot(x,y,22,'#99f8ff52');ctx.beginPath();ctx.arc(x,y,21,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
      line(x-18,y,x+18,y,ink,9);line(x-17,y-1,x+17,y-1,'#ffc455',5)
     }
    },down(x,y){prev=[x,y]},move:clean,up(x,y){clean(x,y);prev=null},cancel(){prev=null}}
   })
  },
  divert(el,c,ctx){
   const target=room(ctx.t.loc);
   // Clockwise port masks N=1 E=2 S=4 W=8. Generate by rotating a connected path.
   const path=[[0,3,6,7,4,5,2],[0,1,4,7,8,5,2],[0,3,4,1,2],[0,3,6,7,8,5,2],[0,1,4,3,6,7,8,5,2]][c.variant];
   const solved=[12,5,6,5,6,9,3,9,10],port=d=>({'-3':1,1:2,3:4,'-1':8})[d];
   path.forEach((i,k)=>solved[i]=(k?port(path[k-1]-i):8)|(k===path.length-1?2:port(path[k+1]-i)));
   const turn=v=>((v<<1)&15)|(v>>3);
   const tiles=solved.map(v=>{for(let k=1+random(3);k;k--)v=turn(v);return v});
   if(tiles[0]===solved[0])tiles[0]=turn(solved[0]);
   const {find,press,finish,tell,progress}=mount(el,c,'GRID / ROUTE','管をタップで回し、左の電源から右の '+target+' へ','<div class="networkGrid"><b>\ue10c</b>'+buttons(indices(9),3)+'<b>\ue121</b></div>'+meter);
   const keys=[...find('.keys').children];
   function update(){
    const lit=new Set(),todo=tiles[0]&8?[0]:[];
    while(todo.length){
     const i=todo.pop();if(lit.has(i))continue;lit.add(i);
     for(const [bit,j,opp] of [[1,i-3,4],[2,i%3===2?-1:i+1,8],[4,i+3,1],[8,i%3===0?-1:i-1,2]])
      if((tiles[i]&bit)&&(tiles[j]&opp))todo.push(j)
    }
    keys.forEach((b,i)=>{
     b.innerHTML='<svg viewBox="0 0 60 60">'+['30,0','60,30','30,60','0,30'].map((p,j)=>tiles[i]&(1<<j)?'<path d="M30 30L'+p+'"/>':'').join('')+'<circle cx="30" cy="30" r="6"/></svg>';
     b.classList.toggle('livePort',lit.has(i));b.setAttribute('aria-label','管 '+(i+1))
    });
    progress(path.filter(i=>lit.has(i)).length/path.length);
    if(lit.has(2)&&(tiles[2]&2))finish()
   }
   update();press(i=>{tiles[i]=turn(tiles[i]);sound.click();update()})
  },
  accept(el,c){
   surface(el,c,'GRID / CATCH','下の受電器を左右に滑らせ、電荷を5個受ける',({rect,dot,text,tell,finish,hit,cap,ink,lime,sun,blue})=>{
    let pos=200,x=[64,330,125,260,185][c.variant],y=0,n=0;
    const steer=u=>pos=cap(u,44,356);
    return {draw(){
     rect(0,171,400,11,'#384753',1);
     for(let j=0;j<17;j++)rect(9+j*24,174,14,5,'#0c111c',2);
     rect(x-2,y,4,163-y,'#475067');dot(x,y,17,sun);text('\ue122',x,y,ink,24);
     for(const side of [-1,1])rect(pos+side*29-5,150,10,28,lime,3);
     rect(pos-35,166,70,24,lime);rect(pos-26,164,52,10,ink);
     text('\ue113',pos-30,180,ink,12);text('\ue112',pos+30,180,ink,12);text(n+' / 5',200,30,blue)
    },step(dt){
     y+=dt*(110+n*20);
     if(y<162)return;
     if(Math.abs(pos-x)<34){
      hit(x,162,++n/5);if(n===5)return finish();
      tell('受電成功　あと '+(5-n)+' 個')
     }else tell('落下位置まで受電器を移動',true);
     y=0;x=x<200?244+random(118):40+random(117)
    },down:steer,move:steer}
   })
  },
  trash(el,c){
   surface(el,c,'WASTE / EJECT','下のゴミを上の投入口へフリック。3個排出',({ctx,line,rect,dot,text,tell,hit,finish,dist,ink,blue,sun})=>{
    let n=0,x=92,y=156,vx=0,vy=0,start=null,flying=false;
    const ports=[[217,122,272],[150,290,99],[290,210,115],[120,240,300],[264,175,80]][c.variant],starts=[92,273,178];
    const reset=()=>{x=starts[n];y=156;start=null;flying=false};
    return {draw(){
     const p=ports[Math.min(2,n)];
     rect(p-64+n*9,1,128-n*18,55,'#4f5d6a',10);
     for(let j=0;j<7;j++)line(p-42+n*7+j*(14-n*2),49,p-39+n*7+j*(14-n*2),53,sun,4);
     rect(p-57+n*9,4,114-n*18,42,blue);rect(p-50+n*9,10,100-n*18,30,ink);text('OUT',p,25,blue);
     if(start)line(x,y,start.x,start.y,blue,3);
     if(!flying)rect(x-23,y+21,46,7,'#090d14');
     ctx.save();ctx.translate(x,y);ctx.rotate(flying?(156-y)*.047:-.18);
     // Crushed aluminium can, taped parcel, spent power cell.
     if(n===0){
      ctx.fillStyle='#ff784d';ctx.fill(new Path2D('M-18 -21H18L21 -6 14 4 20 21H-19L-14 8 -21 -5Z'));
      for(const h of [-23,20])rect(-19,h,38,5,'#e9ebdb',2);
      line(-14,-14,-11,-5,'#ffbd89',4);line(18,-4,6,3,'#993a31',4);
      text('07',0,1,'#fff',19)
     }else if(n===1){
      rect(-24,-21,48,43,'#c47a38',4);rect(-23,-20,46,34,sun,3);rect(-6,-21,12,43,'#ffe8b4',0);
      rect(2,-8,17,13,'#fff',1);for(let j=0;j<4;j++)rect(4+3*j,-5,2,7,ink,0)
     }else{
      rect(-8,-26,16,9,'#c2c9d6',2);rect(-17,-21,34,44,sun,6);
      rect(-17,-11,34,27,'#4b3638',2);text('\ue122',0,3,sun,21)
     }
     ctx.restore()
    },down(u,v,t){if(flying)return;if(dist(x,y,u,v)<42)start={x:u,y:v,t};else tell('ゴミをつかんでから弾く',true)},
    move(u,v){if(start){start.x=u;start.y=v}},
    up(u,v,t){
     if(!start)return;const dt=Math.max(.09,t-start.t);start=null;
     if((y-v)/dt<158||v>y-21)return tell('もっと素早く上に弾く',true);
     vy=-390;vx=390*(u-x)/(y-v);flying=true;sound.click()
    },cancel(){start=null},step(dt){
     if(!flying)return;const m=Math.min(dt,(y-29)/390);x+=vx*m;y+=vy*m;
     if(y>29.01)return;
     if(Math.abs(x-ports[n])<50-n*9){
      hit(x,y,++n/3);if(n===3){flying=false;return finish()}tell('次の投入口を狙う')
     }else tell('投入口から外れました',true);
     reset()
    }}
   })
  },
  download(el,c){
   surface(el,c,'RX / ISOLATE','青いデータだけを四角でまとめて囲む。赤は除外',({rect,dot,text,line,tell,hit,finish,blue,ink,red,white})=>{
    let from=null,to=null,n=0;
    const records=()=>[[110,68],[185,88],[125,133],[235,120],[74,100],[155,23],[263,53],[258,159]].map(([x,y])=>[(n===1?400-x:x)+[0,32,-35,15,-20][c.variant],(n===2?200-y:y)+[0,6,-5,-5,5][c.variant]]);
    const inside=([x,y])=>from&&(x-from[0])*(x-to[0])<=0&&(y-from[1])*(y-to[1])<=0;
    return {draw(){
     records().forEach(([x,y],i)=>{dot(x,y,18,i<4?blue:red);text(i<4?'\ue11a':'\ue106',x,y,ink,23);
      if(inside([x,y]))text('\ue111',x+20,y-15,white,15)});
     if(!from)return;
     const [a,b]=from,[x,y]=to;
     rect(a,b,x-a,y-b,'#ffffff26',0);
     line(a,b,x,b,blue,2);line(x,b,x,y,blue,2);line(x,y,a,y,blue,2);line(a,y,a,b,blue,2)
    },down(x,y){from=to=[x,y]},move(x,y){to=[x,y]},cancel(){from=null},
    up(x,y){
     to=[x,y];const flags=records().map(inside);from=null;
     if(flags.slice(4).some(Boolean))return tell('赤い破損データが含まれています',true);
     if(!flags.slice(0,4).every(Boolean))return tell('青い矢印4個を一度に囲む',true);
     hit(x,y,++n/3);if(n===3)finish();else tell('次の4個も囲んで受信')
    }}
   })
  },
  upload(el,c){
   const seq=[...'1001010 0101100 1100010 0011010 1010001'.split(' ')[c.variant]].map(i=>i==='1'?'\ue11f':'\ue108');
   const {find,finish,progress,tell}=mount(el,c,'TX / PULSE','左から送信。\ue108 は短く、\ue11f は長押し','<div class="sequence"></div>'+buttons(['送信キー'])+meter);
   let n=0,elapsed=0,active=false;
   const draw=()=>find('.sequence').textContent=seq.map((v,i)=>i<n?'\ue111':v).join(' ');draw();
   const button=find('button');
   function key(on){
    if(c.fin||active===on)return;active=on;
    if(on){elapsed=0;button.textContent='\ue108　短い';return}
    const v=elapsed>=.38?'\ue11f':'\ue108';button.textContent='送信キー';
    if(v!==seq[n])return tell(seq[n]==='\ue108'?'次は短くタップ':'次は長押し。\ue11f で離す',true);
    sound.tick(n);progress(++n/seq.length);draw();
    if(n===seq.length)finish();else tell('次は '+seq[n]+(seq[n]==='\ue108'?'　短くタップ':'　長押し'))
   }
   c.key=key;
   button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);key(true)};
   button.onpointerup=()=>key(false);
   button.onpointercancel=button.onlostpointercapture=()=>{active=false;button.textContent='送信キー'};
   c.tick=dt=>{if(active&&elapsed<.38&&(elapsed+=dt)>=.38)button.textContent='\ue11f　長い'}
  },
  switches(el,c,ctx){
   const order=[[4,3,2,1,0],[1,4,2,0,3],[3,1,4,0,2],[0,3,1,4,2],[2,0,4,1,3]][c.variant];let next=0;
   const desired=shuffle([1,1,1,0,0]),actual=desired.map(v=>1-v);
   surface(el,c,'BUS / BREAKER','番号順にレバーを矢印の向きへ。まず1番から',({rect,text,hit,tell,finish,blue,lime,white,ink})=>{
    let key=null,slide=0;
    return {draw(){
     desired.forEach((v,i)=>{
      const x=52+i*74;
      rect(x-30,10,60,180,order[i]===next?'#566b30':'#2c3546');text(v?'\ue119':'\ue11a',x,35,v===actual[i]?lime:white,29);rect(x-8,59,16,110,ink);
      const y=i===key?slide:actual[i]?76:153;
      rect(x-24,y-18,48,35,v===actual[i]?lime:blue);text(v===actual[i]?'\ue111':order[i]+1,x,y,ink)
     })
    },down(x,y){const i=Math.round((x-52)/74);key=i>=0&&i<5&&Math.abs(y-(actual[i]?76:153))<39?i:null;slide=Math.max(76,Math.min(153,y))},move(x,y){slide=Math.max(76,Math.min(153,y))},
    up(x,y){
     if(key===null||+(y<114)===actual[key]){key=null;return tell('つまみを反対の端まで動かす',true)}
     if(order[key]!==next){key=null;return tell('次は '+(next+1)+' 番のつまみです',true)}
     actual[key]=+(y<114);key=null;next++;
     const n=actual.filter((v,i)=>v===desired[i]).length;
     hit(x,y,n/5);tell('次は '+(n+1)+' 番');
     if(n===5){send('fix',{i:ctx.i});finish()}
    },cancel(){key=null}}
   })
  },
  simon(el,c){
   const seq=[c.variant%4,c.variant===4?3:1,...indices(4).map(()=>random(4))];let size=4;
   const {find,press,finish,tell,progress}=mount(el,c,'CORE / ECHO','光る順番を覚える（4個）','<div class="sequence"></div>'+buttons(glyphs.slice(0,4))+meter);
   let time=0,n=0,played=-1;const keys=[...el.querySelectorAll('button')];
   c.tick=dt=>{time+=dt;const idx=Math.floor(time/.62);if(idx<size&&played!==idx){played=idx;sound.tone?.(seq[idx])}keys.forEach((b,i)=>{b.disabled=idx<size;b.classList.toggle('lit',idx<size&&seq[idx]===i&&time%.62<.49)});
    find('.sequence').textContent=idx<size?seq.slice(0,idx+1).map(i=>glyphs[i]).join(' '):Array(size).fill('?').join(' ');
    if(idx>=size){tell(size+'個を同じ順に入力');c.tick=null}};
   const replay=c.tick;replay(0);
   keys.forEach((b,i)=>b.style.setProperty('--signal',colors[i]));
   press(i=>{if(seq[n]!==i){tell('順番が違います。もう一度見てください',true);n=time=0;progress(size===4?0:4/10);c.tick=replay;replay(0);return}
    sound.tick(i);n++;
    find('.sequence').textContent=Array.from({length:size},(_,k)=>k<n?glyphs[seq[k]]:'?').join(' ');
    progress(((size===4?0:4)+n)/10);tell(n+' / '+size+'　次の記号を入力');
    if(n===size){if(size===6)return finish();size=6;time=n=0;tell('次は6個を覚える');c.tick=replay;replay(0)}})
  },
  pour:inject,dial:tune,
  calib:(el,c)=>timing(el,c,'RELAY / SYNC',4),
  steer(el,c){
   surface(el,c,'GYRO / TRIM','左右の噴射で水平に戻す',({ctx,rect,dot,line,text,progress,cap,tell,finish,lime,sun,blue,ink,white})=>{
    let bank=(random(2)?1:-1)*[.78,.96,.63,1.08,.86][c.variant],spin=[0,.08,-.14,.13,-.07][c.variant],force=0,steady=0;
    const still=el.closest('[data-still]')||matchMedia('(prefers-reduced-motion:reduce)').matches;
    const sky=ctx.createLinearGradient(0,0,0,154);
    [[0,'#0a1027'],[.38,'#193c76'],[.57,'#37b5eb'],[.64,'#f8fdff'],[.66,'#457ccd'],[1,'#122041']].forEach(([p,v])=>sky.addColorStop(p,v));
    const parts=[
     ['M0 -10 L34 -12 L62 -38 L71 -37 L68 -10 L86 -17 L96 -16 L92 0 L55 10 L16 14 L0 23Z','#161e32'],
     ['M19 -5 L57 -11 L65 -31 L67 -31 L63 -5 L91 -13 L89 -4 L54 4 L24 9Z','#d7f1ff'],
     ['M55 -9 L63 -32 L67 -32 L64 -21Z','#ff6330'],
     ['M69 -6 L81 -10 L76 -1 L66 1Z','#ff6f26'],
     ['M42 -13 L56 -13 L61 9 L52 15 L34 14 L30 4Z','#0b1629'],
     ['M43 -10 L54 -10 L56 -3 L36 -3Z','#ff8031'],
     ['M16 -4 L22 -27 L29 -23 L34 6 L17 16Z','#7082aa'],
     ['M21 -6 L24 -23 L27 -20 L29 -3Z','#f1f8ff']
    ].map(([d,v])=>[new Path2D(d),v]);
    const hull=new Path2D('M-26 -1 L-14 -20 Q0 -33 14 -20 L26 -1 L20 17 L0 25 L-20 17Z');
    const glass=new Path2D('M-14 -6 L-9 -18 Q0 -24 9 -18 L14 -6Z');
    function ship(t){
     ctx.save();ctx.translate(200,84);ctx.rotate(bank);ctx.lineJoin='round';
     for(const s of [-1,1]){
      ctx.save();ctx.scale(s,1);
      for(const [path,v] of parts){ctx.fillStyle=v;ctx.fill(path)}
      line(83,-4,89,-6,blue,3);
      const boost=s===force,fire=boost?'#ff9543':blue;
      const length=(boost?38:12)+(still?0:Math.sin(t*33+s)*2);
      ctx.fillStyle=boost?'#ff732d9e':'#4fdcff73';ctx.beginPath();ctx.moveTo(38,6);ctx.lineTo(47,8+length);ctx.lineTo(55,6);ctx.fill();
      line(47,5,47,7+length*.53,fire,7);line(40,5,53,5,fire,9);line(41,5,52,5,white,4);
      ctx.restore()
     }
     ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke(hull);ctx.fillStyle='#e5f5ff';ctx.fill(hull);
     ctx.fillStyle=ink;ctx.fill(glass);line(-6,-15,5,-15,blue,3);
     rect(-18,-3,36,20,'#526484');rect(-15,0,30,16,ink);line(-9,7,9,7,'#31a7fe',9);line(-8,7,8,7,'#e0ffff',4);
     ctx.restore()
    }
    function control(x){
     const next=x<125?-1:x>275?1:0;
     if(next&&force!==next)sound.jet?.(1,next*.46);
     force=next
    }
    return {draw(t){
     if(still)t=0;
     ctx.fillStyle=sky;ctx.fillRect(0,0,400,200);
     for(let i=0;i<46;i++)dot((i*113+7*t*(1+i%3))%400,3+i*i*7%66,i%4?.7:1.25,'#dbf8ff');
     dot(59,41,21,'#98daff');dot(64,37,21,'#162c59');
     for(let i=0;i<13;i++){
      const x=(i*111+19*t)%500-100,y=104+i*29%46;
      line(x,y,x+20+i*17%64,y,'#85ccff78',2+i%4)
     }
     const level=Math.abs(bank)<.088,goal=level?lime:white;
     for(const s of [-1,1]){
      ctx.save();ctx.translate(200,84);ctx.scale(s,1);
      line(104,0,191,0,ink,5);line(104,0,191,0,goal,2);
      for(const y of [-32,-16,16,32])line(131,y,Math.abs(y)===16?146:154,y,'#ffffffb0',2);
      line(99,-6,107,0,ink,7);line(99,6,107,0,ink,7);
      line(99,-6,107,0,goal,3);line(99,6,107,0,goal,3);ctx.restore()
     }
     ship(t);
     rect(155,5,90,25,ink,11);text(level?'LOCK':Math.round(Math.abs(bank)*180/Math.PI)+'°',200,18,level?lime:sun,17);
     rect(0,140,400,60,'#0c1324',0);
     for(const s of [-1,1]){
      const active=force===s,suggest=!level&&bank*s<0;
      const bg=active?sun:suggest?lime:'#394963',fg=active||suggest?ink:white;
      ctx.save();ctx.translate(200+s*138,169+(active?3:0));ctx.scale(s,1);
      rect(-55,-22,110,48,'#121829',14);rect(-55,-23,110,44,bg,13);
      line(-35,-4,-22,-4,fg,5);line(-26,5,-16,5,fg,4);
      for(const i of [0,21]){line(i,-11,i+12,0,fg,6);line(i+12,0,i,11,fg,6)}
      ctx.restore()
     }
     text(steady?'HOLD':'ROLL',200,159,steady?lime:white,15);
     for(let i=0;i<12;i++)rect(134+11*i,173,8,13,steady>=1.1*(i+1)/12?lime:'#415472',2)
    },down:control,move:control,up(){force=0},cancel(){force=0},
    step(dt){
     // Once released in the green band, the stabiliser captures the bank.
     // Otherwise coast with the same drag at any frame rate.
     if(!force&&Math.abs(bank)<.088){
      spin=0;bank*=Math.exp(-9*dt)
     }else{
      const before=spin;
      spin=force+(before-force)*Math.exp(-8*dt);
      bank=cap(bank+force*dt+(before-spin)/8,-.99,.99)
     }
     const level=Math.abs(bank)<.088;
     if(level&&!force&&!steady)sound.lock?.();
     steady=level&&!force?steady+dt:0;
     progress(steady/1.1);
     // Include residual drift in the release cue so the player can brake on time.
     const release=force&&Math.abs(bank+spin/8)<.088;
     tell(release||level&&force?'手を離す！':level?'姿勢安定…':bank>0?'左の噴射で水平に戻す':'右の噴射で水平に戻す');
     if(steady>=1.1)finish()
    }}
   })
  },
  inspect(el,c,ctx){
   const task=ctx.t;
   const {find,tell,press,progress,finish}=mount(el,c,'LAB / 05','検査開始後は離れても分析が進みます','<div class="readout"></div>'+meter+buttons(['分析を開始']));
   function run(){
    const left=Math.max(0,task.ins.end-clock());find('.readout').textContent=Math.ceil(left)+' s';progress(1-left/12);
    if(left>0)return;
    c.tick=null;find('.device').innerHTML=buttons(task.ins.values);tell('正常値は 42〜58。範囲外の2本を選ぶ');
    let selected=0;
    press((i,b)=>{
     const v=task.ins.values[i];
     if(v>=42&&v<=58)return tell('正常値です。42 未満か 58 より大きい数を探す',true);
     b.disabled=true;b.classList.add('lit');sound.tick(++selected);
     if(selected===2)finish();else tell('残り1本。正常値は 42〜58')
    })
   }
   function start(){find('button').disabled=true;c.tick=run;run()}
   if(task.ins)start();else press(()=>{task.ins={end:clock()+12,values:shuffle([37+c.variant,63-c.variant,42+random(5),47+random(7),54+random(5)])};refresh();start()})
  },
  scan(el,c){
   const tiles=[[4,3,2,1,0],[2,4,1,0,3],[1,3,4,2,0],[3,0,4,1,2],[4,2,0,1,3]][c.variant];
   const {find,progress,tell,finish}=mount(el,c,'BIO / SCAN','上下の帯をドラッグで交換し、顔の画像を元に戻す','<div class="bio">'+tiles.map(()=>'<div class="slice">'+portrait()+'</div>').join('')+'</div>'+meter);
   const slices=[...el.querySelectorAll('.slice')];
   let source=null,dest=null,locked=false;
   function show(){
    slices.forEach((b,i)=>{
     b.querySelector('svg').style.top=-100*tiles[i]+'%';
     b.classList.toggle('inPlace',tiles[i]===i)
    });
    progress(tiles.filter((v,i)=>i===v).length*.16)
   }
   show();
   const board=find('.bio');
   function index(e){
    const r=board.getBoundingClientRect();
    return Math.max(0,Math.min(4,Math.floor(5*(e.clientY-r.y)/r.height)))
   }
   function clear(){source=dest=null;slices.forEach(b=>b.classList.remove('picked','drop'))}
   board.onpointerdown=e=>{
    if(locked||source!==null)return;
    board.setPointerCapture(e.pointerId);source=index(e);
    slices[source].classList.add('picked');sound.click()
   };
   board.onpointermove=e=>{
    if(source===null)return;dest=index(e);
    slices.forEach((b,i)=>b.classList.toggle('drop',i===dest&&i!==source))
   };
   board.onpointercancel=board.onlostpointercapture=clear;
   board.onpointerup=e=>{
    if(locked||source===null)return;
    dest=index(e);
    if(source===dest){clear();return tell('別の段まで動かして離す',true)}
    [tiles[source],tiles[dest]]=[tiles[dest],tiles[source]];
    sound.tick(1);clear();show();
    if(!tiles.every((v,i)=>i===v))return tell('緑の印は正しい位置。残りの帯を交換');
    locked=true;
    board.classList.add('reading');tell('画像復元！ 生体を照合中…');
    let elapsed=0;c.tick=dt=>{elapsed+=dt;progress(.8+elapsed/8);if(elapsed>=1.6)finish()}
   }
  },
  shield:armor,
  code(el,c,ctx){
   const target=state().code;
   const {find,tell,press,finish}=mount(el,c,'O2 / PIN','左の5桁を入力して確定','<div class="sequence"><strong>'+target+'</strong> <i>\ue10f</i> <b>_____</b></div>'+buttons([...indices(9).map(i=>1+(i*[8,4,2,5,7][c.variant]+8-c.variant)%9),'消去',0,'確定'],4));
   let value='';press((i,b)=>{if(i===9)value='';else if(i===11){if(value===target){send('fix',{i:ctx.i,code:value});return finish()}tell('コード不一致。再入力',true);value=''}else if(value.length<5)value+=b.textContent;
    find('.sequence b').textContent=value.padEnd(5,'_');
    find('header span').textContent=value.length+' / 5';
    if(i!==11)tell(value.length===5?'番号を確認して「確定」':'左の5桁を入力して確定');
    sound.click()})
  },
  hand(el,c,ctx){
   const {find,tell,progress,finish}=mount(el,c,'DUAL / LOCK','別の端末と同時に1.6秒間長押し','<div class="syncPair"><b>自分</b><i></i><b>相手</b></div>'+buttons(['同期パッド'])+meter);
   const pad=find('button'),held=hold(c,pad);let t=0,p=0;
   // Arm the correct interlock before sending holds. Both players still share the host timer.
   const latches=['','13','31','213','321'][c.variant];let armed=0;
   if(latches){
    pad.disabled=true;pad.parentElement.hidden=true;
    find('.syncPair').insertAdjacentHTML('afterend',buttons([1,2,3]));
    const bank=el.querySelectorAll('.keys')[0];
    bank.onclick=e=>{
     const key=e.target.closest('button');if(!key)return;
     if(key.textContent!==latches[armed]){armed=0;tell('順番を確認　'+latches,true);return}
     sound.tick(++armed);
     if(armed===latches.length){pad.disabled=false;pad.parentElement.hidden=false;bank.remove()}
    }
   }
   c.tick=dt=>{if(pad.disabled){tell('解除順　'+latches.split('').join(' → ')+'　次は '+latches[armed]);return}
    const s=state();if(!s)return;
    if((t-=dt)<=0&&held()){send('hold',{i:ctx.i});t=.15}
    const linked=s.linked[1-ctx.i];
    find('.syncPair b').classList.toggle('joined',held());find('.syncPair b:last-child').classList.toggle('joined',!!linked);
    p=linked&&held()?p+dt:0;progress(p/1.6);
    if(p>=1.6&&ctx.autoPartner)return finish();
    tell((linked?'相手が接続中':'相手を待機中')+(held()?'　／　入力中':'　／　長押しで同期'))}
  }
 }

 // Draw without replacement per terminal. Keep the same mission when closing and reopening a job.
 const bags=new Map();
 function next(type){
  const bag=bags.get(type)||{pool:[],last:-1};
  if(!bag.pool.length){
   bag.pool=shuffle(indices(5));
   if(bag.pool[4]===bag.last)[bag.pool[0],bag.pool[4]]=[bag.pool[4],bag.pool[0]]
  }
  bags.set(type,bag);return bag.last=bag.pool.pop()
 }
 return Object.fromEntries(Object.entries(games).map(([type,run])=>[type,(el,c,ctx={})=>{
  const memory=ctx.t?(ctx.t.variants??={}):{};
  c.variant=memory[type]??=next(type);
  run(el,c,ctx);
  const panel=el.querySelector('.machine');
  panel.dataset.variant=c.variant+1
 }]))
}
