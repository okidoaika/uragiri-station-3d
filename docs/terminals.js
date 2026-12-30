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
  el.innerHTML='<section class="machine" data-unit="'+c.type+'"><header><b>'+label+'</b><span>操作ガイド</span></header><div class="device">'+html+'</div><output aria-live="polite"></output></section>';
  const find=s=>el.querySelector(s),status=find('output'),screen=find('.machine');
  const tell=(text,error=false)=>{
   if(status.textContent!==text)status.textContent=text;
   status.classList.toggle('err',error);
   if(error){sound.wrong();screen.classList.remove('reject');void screen.offsetWidth;screen.classList.add('reject')}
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
   const info=find('header span'),text=Math.floor(value)+'%';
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
  function draw(){
   rect(0,0,400,200,'#101622',0);
   for(let y=10;y<200;y+=20)for(let x=10;x<400;x+=20)dot(x,y,.9,'#303944');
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
  let angle=0,n=0,target=.68,pos=0;
  const width=()=>.14-.025*n;const update=()=>{find('.track i').style.left=(target-width())*100+'%';find('.track i').style.width=200*width()+'%'};update();
  c.tick=dt=>{angle+=dt*(2+n*.3);pos=.5-.48*Math.cos(angle);find('.track b').style.left=100*pos+'%'};
  press(()=>{if(Math.abs(pos-target)>width())return tell(pos<target?'白い帯より左です。帯の中で止める':'白い帯より右です。帯の中で止める',true);
   sound.tick(n);progress(++n/goal);if(n===goal)return finish();
   target=target>.5?.2+.15*Math.random():.65+.15*Math.random();update();tell(n+' / '+goal+'　次の帯を狙う')
  })
 }
 function tune(el,c){
  let target=20+random(21),round=0;
  const {find,tell,progress,finish}=mount(el,c,'COM / MHz','目標値に合わせて少し保つ','<div class="scope"><svg viewBox="0 0 320 66"><path/><path/></svg></div><div class="readout"></div>'+range(0,'調整')+meter);
  const input=find('input'),lines=el.querySelectorAll('.scope path');let stable=0;
  const wave=v=>indices(81).map(i=>(i?'L':'M')+i*4+' '+(33+21*Math.sin(i*.19+v*.047))).join('');
  lines[0].setAttribute('d',wave(target));
  input.oninput=()=>{lines[1].setAttribute('d',wave(+input.value));find('.readout').textContent='目標 '+target+'　現在 '+input.value};input.oninput();
  c.tick=dt=>{const ok=Math.abs(+input.value-target)<=3;stable=ok?stable+dt:0;progress((round+stable/.65)/2);
   tell((round+1)+'/2　'+(ok?'同期中…':'波形を重ねる　許容差 ±3'));
   if(stable>=.65){if(!round){round=1;stable=0;target=60+random(21);sound.tick(1);lines[0].setAttribute('d',wave(target));input.oninput();return}send('fix',{i:c.ctx.i});finish()}
  }
 }
 function inject(el,c){
  surface(el,c,'ENGINE / IN','缶を右に傾けて注入。白い枠で手を離す',({ctx,rect,dot,line,text,cap,tell,progress,finish,lime,sun,red,white,blue,ink})=>{
   let flow=0,level=0,drag=false,origin=0;
   function move(x){if(drag)flow=cap((x-origin)/115,0,1)}
   return {
    draw(t){
     rect(236,22,128,160,'#445166',16);rect(244,30,112,144,ink,9);
     if(level)rect(248,170-136*level,104,136*level,level>.9?red:sun,3);
     ctx.strokeStyle=white;ctx.lineWidth=3;ctx.strokeRect(241,47,118,33);
     text(Math.round(level*100)+'%',300,116,level>.54?ink:white,24);
     ctx.save();ctx.translate(83+flow*70,101-flow*20);ctx.rotate(flow*1.49);
     rect(-37,-46,74,99,sun,11);rect(-19,-59,34,24,sun);rect(-12,-53,19,10,ink);
     rect(17,-61,18,23,'#c6cdd5',4);rect(14,-63,24,8,red);rect(-27,-15,54,38,ink);
     text('FUEL',0,4,sun);ctx.restore();
     if(flow>.2){
      const a=flow*1.49,sx=83+flow*70+26*Math.cos(a)+63*Math.sin(a),sy=101-flow*20+26*Math.sin(a)-63*Math.cos(a);
      ctx.strokeStyle=sun;ctx.lineWidth=flow*6;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(258,-74,293,27);ctx.stroke();
      dot(293,31+(t*80%13),flow*4,sun)
     }else text('\ue11b',174,84,blue,32)
    },down(x){if(x>151)return tell('左の缶を右へドラッグ',true);drag=true;origin=x;sound.click()},move,
    step(dt){
     if(!drag||flow<=.2)return;
     level=Math.min(1,level+dt*.52*flow);progress(level);
     tell(level<.66?'傾きで流量を調節':level<=.90?'今、離す！':'入れすぎ！ 手を離してやり直す')
    },up(){
     if(!drag)return;drag=false;flow=0;
     if(level>=.66&&level<=.90)return finish();
     tell(level>.9?'過充填。次は少し早く離す':'不足です。右へ引いたまま注入',true);level=0;progress(0)
    },cancel(){flow=0;drag=false;level=0;progress(0)}
   }
  })
 }
 function matrix(el,c){
  const {press,finish,progress,tell}=mount(el,c,'FIELD / 06','',buttons(indices(6),3)+meter);
  const keys=[...el.querySelectorAll('button')];
  const values=indices(6).map(()=>true),pending=new Set(shuffle(indices(6)).slice(0,3));
  // Scramble only by reversible player moves. Each row is an independent circuit.
  function flip(i){
   for(const j of indices(6)){
    if(j===i||(Math.floor(j/3)===Math.floor(i/3)&&Math.abs(i-j)===1))values[j]=!values[j]
   }
  }
  pending.forEach(flip);
  const rules='押した所と左右が反転。全て \ue111 にする';
  function draw(){
   keys.forEach((b,i)=>{b.classList.toggle('lit',values[i]);b.textContent=(i+1)+' '+(values[i]?'\ue111':'\ue106');b.setAttribute('aria-pressed',values[i]);});
   progress(values.filter(Boolean).length/6)
  }
  draw();tell(rules);let count=0;
  press(i=>{
   flip(i);draw();sound.tick(i);count++;
   if(values.every(Boolean)){finish();return}
   if(pending.has(i))pending.delete(i);else pending.add(i);
   tell(count>=4?'ヒント　'+([...pending][0]+1)+' 番を押すと解決に近づきます':rules)
  })
 }
 return {
  wires(el,c){
   const ids=[0,1,2,3],right=shuffle(ids.slice());
   const {press,tell,progress,finish}=mount(el,c,'LINK / 04','上から下へ同じ記号をつなぐ。ドラッグか2回タップ',buttons(ids.map(i=>glyphs[i]))+'<svg class="wire-gap" viewBox="0 0 400 50" preserveAspectRatio="none" aria-hidden="true"></svg>'+buttons(right.map(i=>glyphs[i]))+meter);
   const keys=[...el.querySelectorAll('button')];let selected=null,n=0;
   const gap=el.querySelector('.wire-gap');
   for(const key of keys.slice(0,4)){
    let wire=null;
    key.onpointerdown=e=>{
     key.setPointerCapture(e.pointerId);
     wire=document.createElementNS('http://www.w3.org/2000/svg','path');
     wire.setAttribute('stroke',key.style.color);gap.append(wire)
    };
    key.onpointermove=e=>{
     if(!wire)return;
     const r=gap.getBoundingClientRect();
     wire.setAttribute('d','M'+(50+100*Number(key.dataset.id))+' 0 L'+(e.clientX-r.x)*400/r.width+' '+(e.clientY-r.y)*50/r.height)
    };
    key.onpointerup=e=>{
     const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('button');
     wire?.remove();wire=null;
     if(keys.indexOf(target)>=4&&!target.disabled){key.click();target.click()}
    };
    key.onlostpointercapture=key.onpointercancel=()=>{wire?.remove();wire=null}
   }
   keys.forEach((b,i)=>{b.style.color=colors[i<4?i:right[i-4]];b.dataset.id=i});
   press((i,b)=>{
    if(i<4){selected?.classList.remove('active');selected=b;b.classList.add('active');sound.click();tell('下段の '+b.textContent+' を選択');return}
    if(!selected||selected.textContent!==b.textContent)return tell(selected?'記号が一致しません':'先に上段を選択',true);
    const start=50+100*Number(selected.dataset.id),end=50+100*(i-4);
    el.querySelector('.wire-gap').insertAdjacentHTML('beforeend','<path stroke="'+selected.style.color+'" d="M'+start+' 0 C'+start+' 33 '+end+' 17 '+end+' 50"/>');
    for(const key of [selected,b]){key.disabled=true;key.className='linked';key.textContent+=' \ue111'}
    selected=null;sound.tick(n);progress(++n/4);if(n===4)finish();else tell('上段から次の端子を選択')
   })
  },
  swipe(el,c){
   surface(el,c,'ID / PASS','カードを右端へ。0.5〜1.4秒かけて通す',({rect,line,dot,text,tell,progress,finish,lime,ink,white,blue,sun,cap})=>{
    let x=0,start=null;
    const move=u=>{if(start!==null){x=cap(u-64,0,272);progress(x/272)}};
    return {
     draw(){
      rect(8,100,384,77,'#3e4957');rect(9,118,382,27,'#080d12');
      for(let i=0;i<4;i++)text('\ue10e',155+40*i,83,blue,23);
      rect(9+x,38,110,104,white);rect(9+x,47,110,20,ink,0);text('ID   /   07',64+x,82,ink);
      rect(19+x,97,87,14,'#b6b4ac',2);for(let j=0;j<19;j++)line(24+x+4*j,98,24+x+4*j,109,ink,1+j%3);
      dot(372,161,7,x>=258?lime:sun);text('START',60,161,white,14);text('FINISH',328,161,white,14);
     },
     down(u,y,t){if(u>130||y<24||y>153)return tell('左のカードをつかむ',true);start=t;sound.click();tell('一定の速さで右へ')},move,
     up(u,y,t){if(start===null)return;move(u);const dt=t-start;start=null;
      if(x>=258&&dt>=.5&&dt<=1.4)return finish();
      tell(x<258?'右端まで引いてください':(dt<.5?'速すぎます':'遅すぎます')+'　'+dt.toFixed(2)+'秒',true);x=0;progress(0)
     },cancel(){x=0;start=null;progress(0)}
    }
   })
  },
  numbers(el,c){
   const amounts=shuffle([1,2,3,4,5,6]),goal=7+random(8);
   const {press,progress,finish,tell,find}=mount(el,c,'VALVES / BAR','バルブを3個開き、合計を '+goal+' にする','<div class="sum"></div>'+buttons(amounts.map(x=>'＋'+x),3)+meter);
   const opened=new Set(),total=()=>[...opened].reduce((s,i)=>s+amounts[i],0);
   function refresh(){find('.sum').textContent=total()+' / '+goal+' BAR　　'+opened.size+' / 3';progress(opened.size/3)}
   refresh();
   press((i,b)=>{
    if(opened.has(i))opened.delete(i);
    else if(opened.size===3)return tell('開いたバルブを押して閉じる',true);
    else opened.add(i);
    b.classList.toggle('lit',opened.has(i));refresh();
    if(opened.size===3){
     if(total()===goal)return finish();
     return tell((total()<goal?'圧力不足':'圧力超過')+'　開いたバルブを1個閉じて交換',true)
    }
    sound.click();tell('合計 '+goal+' になる3個を選ぶ')
   })
  },
  chart(el,c){
   surface(el,c,'NAV / ORBIT','左の船を 1\ue11b2\ue11b3\ue11b港 へ。赤い星は避ける',({rect,line,dot,text,tell,dist,finish,progress,hit,lime,ink,sun,white,blue,red})=>{
    let x=31,y=100,go=false,index=0;
    const points=[[112,44],[210,150],[304,50],[367,102]];
    const hazards=[[136,151],[202,40],[294,161]];
    let trail=[];
    function move(u,v){
     if(!go)return;
     const steps=Math.ceil(dist(x,y,u,v)/3),dx=(u-x)/steps,dy=(v-y)/steps;
     for(let j=0;j<steps;j++){
      x+=dx;y+=dy;
      if(hazards.some(([a,b])=>dist(x,y,a,b)<33)){
       tell('星に接触。前のリングから再開',true);go=false;
       [x,y]=points[index-1]||[31,100];trail=[];return
      }
      if(dist(x,y,...points[index])<28){
       index++;hit(x,y,index/4);
       if(index===4){go=false;finish();return}
       tell(index===3?'右の港に入る':'次は '+(index+1)+' 番のリング')
      }
     }
     trail.push([x,y]);if(trail.length>26)trail.shift()
    }
    return {live:true,draw(t){
     for(const [a,b] of hazards){dot(a,b,32,'#ff627733');dot(a,b,24,red);dot(a-8,b-8,7,'#bd3d59');dot(a+7,b+4,4,'#bd3d59')}
     points.forEach(([a,b],i)=>{dot(a,b,23+(i===index?2*Math.sin(t*6):0),i<=index?lime:blue);dot(a,b,19,ink);text(i<index?'\ue111':i===3?'港':i+1,a,b,i<=index?lime:white)});
     trail.forEach(([a,b],i)=>dot(a,b,2+i*.09,'#68d7ff99'));dot(x,y,19,lime);text('\ue112',x+1,y,ink)
    },down(u,v){if(dist(x,y,u,v)<36){go=true;tell('数字の順にリングをくぐる')}else tell('黄緑の船からドラッグ',true)},move,
    up(u,v){move(u,v);go=false},cancel(){go=false}}
   })
  },
  fill(el,c){
   surface(el,c,'TANK / PUMP','ハンドルを下まで押して戻す。3往復で満タン',({rect,line,text,tell,finish,hit,cap,blue,lime,ink,sun})=>{
    let y=31,held=false,n=0;
    function move(x,v){
     if(!held||c.fin)return;
     y=cap(v,31,165);
     if((n%2===0&&y>151)||(n%2===1&&y<45)){
      n++;hit(122,y,n/6);if(n===6)return finish();
      tell(n%2?'上端まで引き上げる':'もう一度下げる')
     }
    }
    return {draw(){
     rect(198,17,141,169,'#424c5d',17);rect(211,28,115,147,ink,11);
     if(n)rect(216,170-23*n,105,23*n,sun);
     for(let j=0;j<6;j++)line(218,32+j*23,233,32+j*23,'#adbccd',2);
     text(n+' / 6',270,60,blue,24);
     rect(110,16,24,169,'#555e6d');rect(114,19,16,162,ink);
     text(n%2?'\ue119':'\ue11a',54,99,blue,38);
     rect(72,y-17,100,34,lime,12);text('PUMP',122,y,ink,17)
    },down(x,v){held=x>48&&x<195&&Math.abs(y-v)<38;if(!held)tell('黄緑のハンドルをつかむ',true)},move,
    up(x,v){move(x,v);held=false},cancel(){held=false}}
   })
  },
  align(el,c){
   surface(el,c,'AXIS / ROTOR','外周のハンドルを回し、矢印を青い切り欠きへ',({ctx,line,dot,text,tell,finish,hit,dist,blue,white,lime,ink})=>{
    let angle=Math.PI,target=(-1+random(3))*.88,n=0,drag=false;
    function move(x,y){if(drag&&dist(x,y,200,100)>22)angle=Math.atan2(y-100,x-200)}
    return {draw(){
     dot(200,100,92,'#455264');dot(200,100,82,ink);
     for(let i=0;i<36;i++){const a=i*Math.PI/18;line(200+64*Math.cos(a),100+64*Math.sin(a),200+77*Math.cos(a),100+77*Math.sin(a),'#627185',2)}
     ctx.beginPath();ctx.arc(200,100,86,target-.19,target+.19);ctx.strokeStyle=blue;ctx.lineWidth=11;ctx.stroke();
     ctx.save();ctx.translate(200,100);ctx.rotate(angle);
     line(0,0,68,0,lime,7);line(55,-12,69,0,lime,5);line(55,12,69,0,lime,5);dot(77,0,13,lime);ctx.restore();
     dot(200,100,31,'#303948');text(n+1+' / 2',200,100,white);text('\ue11e',45,100,blue,38)
    },down(x,y){drag=dist(x,y,200+77*Math.cos(angle),100+77*Math.sin(angle))<39;if(!drag)tell('矢印の先端から回す',true)},move,
    up(x,y){if(!drag)return;move(x,y);drag=false;
     if(Math.cos(angle-target)<Math.cos(.23))return tell('青い目印に合わせて離す',true);
     hit(x,y,++n/2);if(n===2)return finish();
     target=target<0?1.5:-1.5;tell('もう一方の軸を合わせて離す')
    },cancel(){drag=false}}
   })
  },
  aster(el,c){
   surface(el,c,'RADAR / INTERCEPT','動く岩を6個撃つ。青い衛星は守る',({ctx,line,dot,text,tell,hit,finish,dist,rect,ink,blue,sun})=>{
    let n=0;const rocks=indices(4).map(i=>({x:52+99*i,y:i%2?140:51,v:i%2?-69:56}));
    const sat={x:200,y:100};
    return {step(dt,t){
     for(const r of rocks){r.x+=dt*r.v;if(r.x<27||r.x>373)r.v*=-1}
     sat.x=200+133*Math.sin(t*1.47)
    },draw(t){
     for(const {x,y,v} of rocks){
      line(x-v*.68,y,x,y,'#694537',7);dot(x,y,23,sun);dot(x-6,y-3,8,'#bd6833');dot(x+8,y+8,5,'#874732')
     }
     rect(sat.x-36,90,72,20,blue);rect(sat.x-14,83,28,34,'#ecfcff');text('\ue109',sat.x,100,ink);
     text(n+' / 6',200,182,blue,16)
    },down(x,y){
     if(Math.abs(x-sat.x)<36&&Math.abs(y-100)<17){tell('衛星には撃たないで！',true);return}
     const i=rocks.findIndex(r=>dist(x,y,r.x,r.y)<31);
     if(i<0)return tell('岩の進行方向を狙う',true);
     const r=rocks.splice(i,1)[0];hit(r.x,r.y,++n/6);
     if(n===6)return finish();
     if(n<=2)rocks.push({x:r.v>0?367:33,y:r.y,v:-r.v*1.36});
     tell('あと '+(6-n)+' 個')
    }}
   })
  },
  leaves(el,c){
   surface(el,c,'O2 / FILTER','フィルターを指でこすり、葉を全部払う',({ctx,rect,line,dot,dist,hit,finish,lime,ink,blue})=>{
    let bits=indices(30).map(i=>[59+i%6*56+random(9),31+Math.floor(i/6)*33+random(7)]);
    let prev=null;
    function clean(x,y){
     if(prev===null)return;
     const [a,b]=prev,steps=Math.ceil(dist(a,b,x,y)/8),old=bits.length;
     for(let i=1;i<=steps;i++)bits=bits.filter(([u,v])=>dist(a+(x-a)*i/steps,b+(y-b)*i/steps,u,v)>36);
     if(bits.length<old)hit(x,y,1-bits.length/30);
     prev=[x,y];if(!bits.length)finish()
    }
    return {live:true,draw(t){
     rect(15,8,370,184,'#294845');for(let y=17;y<192;y+=12)rect(24,y,352,6,ink);
     bits.forEach(([x,y])=>{ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(x)*2+Math.sin(t*4+y)*.12);
      ctx.beginPath();ctx.ellipse(0,0,17,10,0,0,7);ctx.fillStyle=x%2?'#95db6a':'#f6cf61';ctx.fill();
      line(-18,0,11,0,'#40572b',2);ctx.restore()});
     if(prev){dot(...prev,35,'#b5efff55');line(prev[0]-25,prev[1],prev[0]+25,prev[1],blue,4)}
    },down(x,y){prev=[x,y]},move:clean,up(x,y){clean(x,y);prev=null},cancel(){prev=null}}
   })
  },
  divert(el,c,ctx){
   const target=room(ctx.t.loc);
   // Clockwise port masks N=1 E=2 S=4 W=8. Generate by rotating a connected path.
   const path=[0,1,4,5,2],solved=[10,12,6,5,3,9];
   const turn=v=>((v<<1)&15)|(v>>3);
   const tiles=solved.map(v=>{for(let k=1+random(3);k;k--)v=turn(v);return v});
   if(tiles[0]===10)tiles[0]=5;
   const {find,press,finish,tell,progress}=mount(el,c,'GRID / ROUTE','管をタップで回し、左の電源から右の '+target+' へ','<div class="networkGrid"><b>\ue10c</b>'+buttons(indices(6),3)+'<b>\ue121</b></div>'+meter);
   const keys=[...find('.keys').children];
   function update(){
    const lit=new Set(),todo=tiles[0]&8?[0]:[];
    while(todo.length){
     const i=todo.pop();if(lit.has(i))continue;lit.add(i);
     for(const [bit,j,opp] of [[1,i-3,4],[2,i%3===2?-1:i+1,8],[4,i+3,1],[8,i%3===0?-1:i-1,2]])
      if((tiles[i]&bit)&&(tiles[j]&opp))todo.push(j)
    }
    keys.forEach((b,i)=>{
     b.innerHTML='<svg viewBox="0 0 60 60" preserveAspectRatio="none">'+['30,0','60,30','30,60','0,30'].map((p,j)=>tiles[i]&(1<<j)?'<path d="M30 30L'+p+'"/>':'').join('')+'<circle cx="30" cy="30" r="6"/></svg>';
     b.classList.toggle('livePort',lit.has(i));b.setAttribute('aria-label','管 '+(i+1))
    });
    progress(path.filter(i=>lit.has(i)).length/path.length);
    if(lit.has(2)&&(tiles[2]&2))finish()
   }
   update();press(i=>{tiles[i]=turn(tiles[i]);sound.click();update()})
  },
  accept(el,c){
   surface(el,c,'GRID / CATCH','下の受電器を左右に滑らせ、電荷を4個受ける',({rect,dot,text,tell,finish,hit,cap,ink,lime,sun,blue})=>{
    let pos=200,x=64,y=0,n=0;
    const steer=u=>pos=cap(u,44,356);
    return {draw(){
     rect(x-2,y,4,163-y,'#475067');dot(x,y,17,sun);text('\ue122',x,y,ink,24);
     rect(pos-44,166,88,24,lime);rect(pos-34,164,68,10,ink);
     text('\ue113',pos-30,180,ink,12);text('\ue112',pos+30,180,ink,12);text(n+' / 4',200,30,blue)
    },step(dt){
     y+=dt*(93+n*16);
     if(y<162)return;
     if(Math.abs(pos-x)<43){
      hit(x,162,++n/4);if(n===4)return finish();
      tell('受電成功　あと '+(4-n)+' 個')
     }else tell('落下位置まで受電器を移動',true);
     y=0;x=x<200?244+random(118):40+random(117)
    },down:steer,move:steer}
   })
  },
  trash(el,c){
   surface(el,c,'WASTE / EJECT','下のゴミを上の投入口へフリック。3個排出',({line,rect,dot,text,tell,hit,finish,dist,ink,blue,sun})=>{
    let n=0,x=92,y=156,vx=0,vy=0,start=null,flying=false;
    const ports=[217,122,272],starts=[92,273,178];
    const reset=()=>{x=starts[n];y=156;start=null;flying=false};
    return {draw(){
     const p=ports[Math.min(2,n)];
     rect(p-65,4,130,42,blue);rect(p-58,10,116,30,ink);text('OUT',p,25,blue);
     if(start)line(x,y,start.x,start.y,blue,3);
     rect(x-24,y-22,48,44,sun,10);line(x-13,y-12,x+12,y+12,ink);line(x-13,y+12,x+12,y-12,ink)
    },down(u,v,t){if(flying)return;if(dist(x,y,u,v)<42)start={x:u,y:v,t};else tell('ゴミをつかんでから弾く',true)},
    move(u,v){if(start){start.x=u;start.y=v}},
    up(u,v,t){
     if(!start)return;const dt=Math.max(.09,t-start.t);start=null;
     if((y-v)/dt<105||v>y-21)return tell('もっと素早く上に弾く',true);
     vy=-390;vx=390*(u-x)/(y-v);flying=true;sound.click()
    },cancel(){start=null},step(dt){
     if(!flying)return;const m=Math.min(dt,(y-29)/390);x+=vx*m;y+=vy*m;
     if(y>29.01)return;
     if(Math.abs(x-ports[n])<58){
      hit(x,y,++n/3);if(n===3){flying=false;return finish()}tell('次の投入口を狙う')
     }else tell('投入口から外れました',true);
     reset()
    }}
   })
  },
  download(el,c){
   surface(el,c,'RX / ISOLATE','青いデータだけを四角でまとめて囲む。赤は除外',({rect,dot,text,line,tell,hit,finish,blue,ink,red,white})=>{
    let from=null,to=null,n=0;
    const records=()=>[[110,68],[185,88],[125,133],[235,120],[53,100],[155,23],[257,46],[268,166]].map(([x,y])=>[n?400-x:x,y]);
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
     hit(x,y,++n/2);if(n===2)finish();else tell('残りの4個も囲んで受信')
    }}
   })
  },
  upload(el,c){
   const seq=['\ue108','\ue11f',random(2)?'\ue108':'\ue11f','\ue108','\ue11f'];
   const {find,finish,progress,tell}=mount(el,c,'TX / PULSE','左から送信。\ue108 は短く、\ue11f は長押し','<div class="sequence"></div>'+buttons(['送信キー'])+meter);
   let n=0,elapsed=0,active=false;
   const draw=()=>find('.sequence').textContent=seq.map((v,i)=>i<n?'\ue111':v).join('　');draw();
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
   const desired=shuffle([1,1,1,0,0]),actual=desired.map(v=>1-v);
   surface(el,c,'BUS / BREAKER','レバーを上下にスライドして、矢印の向きに揃える',({rect,text,hit,tell,finish,blue,lime,white,ink})=>{
    let key=null,slide=0;
    return {draw(){
     desired.forEach((v,i)=>{
      const x=52+i*74;
      rect(x-30,10,60,180,'#2c3546');text(v?'\ue119':'\ue11a',x,35,v===actual[i]?lime:white,29);rect(x-8,59,16,110,ink);
      const y=i===key?slide:actual[i]?76:153;
      rect(x-24,y-18,48,35,v===actual[i]?lime:blue);text(v===actual[i]?'\ue111':'\ue120',x,y,ink)
     })
    },down(x,y){const i=Math.round((x-52)/74);key=i>=0&&i<5&&Math.abs(y-(actual[i]?76:153))<39?i:null;slide=Math.max(76,Math.min(153,y))},move(x,y){slide=Math.max(76,Math.min(153,y))},
    up(x,y){
     if(key===null||+(y<114)===actual[key]){key=null;return tell('つまみを反対の端まで動かす',true)}
     actual[key]=+(y<114);key=null;
     const n=actual.filter((v,i)=>v===desired[i]).length;
     hit(x,y,n/5);tell('残り '+(5-n)+' 本');
     if(n===5){send('fix',{i:ctx.i});finish()}
    },cancel(){key=null}}
   })
  },
  simon(el,c){
   const seq=indices(5).map(()=>random(4));let size=3;
   const {find,press,finish,tell,progress}=mount(el,c,'CORE / ECHO','3個 \ue11b 5個の順に記憶。まず3個を覚える','<div class="sequence"></div>'+buttons(glyphs.slice(0,4))+meter);
   let time=0,n=0,played=-1;const keys=[...el.querySelectorAll('button')];
   c.tick=dt=>{time+=dt;const idx=Math.floor(time/.62);if(idx<size&&played!==idx){played=idx;sound.tone?.(seq[idx])}keys.forEach((b,i)=>{b.disabled=idx<size;b.classList.toggle('lit',idx<size&&seq[idx]===i&&time%.62<.49)});
    find('.sequence').textContent=idx<size?seq.slice(0,idx+1).map(i=>glyphs[i]).join('　'):Array(size).fill('?').join('　');
    if(idx>=size){tell(size+'個を同じ順に入力');c.tick=null}};
   const replay=c.tick;replay(0);
   press(i=>{if(seq[n]!==i){tell('順番が違います。もう一度見てください',true);n=time=0;progress(size===3?0:3/8);c.tick=replay;replay(0);return}
    sound.tick(i);n++;progress(((size===3?0:3)+n)/8);tell(n+' / '+size+'　次の記号を入力');
    if(n===size){if(size===5)return finish();size=5;time=n=0;tell('次は5個を覚える');c.tick=replay;replay(0)}})
  },
  pour:inject,dial:tune,
  calib:(el,c)=>timing(el,c,'RELAY / SYNC',3),
  steer(el,c){
   surface(el,c,'GYRO / TRIM','左右の噴射で傾きを戻す。水平になったら手を離す',({ctx,rect,dot,line,text,progress,cap,tell,finish,lime,sun,blue,ink})=>{
    let bank=(random(2)?1:-1)*.78,spin=0,force=0,steady=0;
    function control(x){force=x<125?-1:x>275?1:0}
    return {draw(){
     ctx.save();ctx.translate(200,86);ctx.rotate(bank);
     rect(-100,-5,200,11,blue);rect(-25,-14,50,28,blue);
     for(const side of [-1,1]){
      rect(80*side-13,-18,26,36,'#edf3fe');
      if(side===-force)rect(side*80-7,16,14,32,sun)
     }
     ctx.restore();
     line(80,86,112,86,lime);line(288,86,320,86,lime);
     for(const s of [-1,1]){const x=200+s*140;rect(x-53,139,106,53,s===force?lime:'#374762');text(s<0?'\ue11c':'\ue11d',x,165,s===force?ink:blue,36)}
     text(Math.abs(Math.round(bank*57.3))+'°',200,165,Math.abs(bank)<.13?lime:sun,25)
    },down(x){control(x);sound.click()},move:control,up(){force=0},cancel(){force=0},
    step(dt){
     spin=spin*Math.exp(-8*dt)+force*dt*8;
     bank=cap(bank+spin*dt,-.99,.99);
     const level=Math.abs(bank)<.13;
     steady=level&&!force?steady+dt:0;
     progress(steady/.8);
     tell(level?(force?'手を離す！':'姿勢安定…'):bank>0?'左の \ue11c で水平に戻す':'右の \ue11d で水平に戻す');
     if(steady>=.8)finish()
    }}
   })
  },
  inspect(el,c,ctx){
   const task=ctx.t;
   const {find,tell,press,progress,finish}=mount(el,c,'LAB / 05','検査開始後は離れても分析が進みます','<div class="readout"></div>'+meter+buttons(['分析を開始']));
   function run(){
    const left=Math.max(0,task.ins.end-clock());find('.readout').textContent=Math.ceil(left)+' s';progress(1-left/12);
    if(left>0)return;
    c.tick=null;find('.device').innerHTML=buttons(indices(5).map(i=>i===task.ins.bad?'\ue10a':'\ue109'));tell('異常な検体 \ue10a を選択');
    press(i=>i===task.ins.bad?finish():tell('正常な検体です。中心を確認',true))
   }
   function start(){find('button').disabled=true;c.tick=run;run()}
   if(task.ins)start();else press(()=>{task.ins={end:clock()+12,bad:random(5)};refresh();start()})
  },
  scan(el,c){
   const tiles=shuffle([0,1,2,3]);
   if(tiles.every((v,i)=>v===i))tiles.reverse();
   const {find,progress,tell,finish}=mount(el,c,'BIO / SCAN','上下の帯をドラッグで交換し、顔の画像を元に戻す','<div class="bio">'+tiles.map(()=>'<div class="slice">'+portrait()+'</div>').join('')+'</div>'+meter);
   const slices=[...el.querySelectorAll('.slice')];
   let source=null,dest=null,locked=false;
   function show(){
    slices.forEach((b,i)=>{
     b.querySelector('svg').style.top=-100*tiles[i]+'%';
     b.classList.toggle('inPlace',tiles[i]===i)
    });
    progress(tiles.filter((v,i)=>i===v).length*.2)
   }
   show();
   const board=find('.bio');
   function index(e){
    const r=board.getBoundingClientRect();
    return Math.max(0,Math.min(3,Math.floor(4*(e.clientY-r.y)/r.height)))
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
    locked=true;send('scan',{on:1});c.close=()=>send('scan',{on:0});
    board.classList.add('reading');tell('画像復元！ 生体を照合中…');
    let elapsed=0;c.tick=dt=>{elapsed+=dt;progress(.8+elapsed/8);if(elapsed>=1.6)finish()}
   }
  },
  shield:matrix,
  code(el,c,ctx){
   const target=state().code;
   const {find,tell,press,finish}=mount(el,c,'O2 / PIN','左の番号を入力し、確定','<div class="sequence">'+target+'　\ue10f　<b>_____</b></div>'+buttons([1,2,3,4,5,6,7,8,9,'消去',0,'確定'],4));
   let value='';press((i,b)=>{if(i===9)value='';else if(i===11){if(value===target){send('fix',{i:ctx.i,code:value});return finish()}tell('コード不一致。再入力',true);value=''}else if(value.length<5)value+=b.textContent;
    find('.sequence b').textContent=value.padEnd(5,'_');sound.click()})
  },
  hand(el,c,ctx){
   const {find,tell,progress,finish}=mount(el,c,'DUAL / LOCK','別の端末と同時に1秒間長押し','<div class="syncPair"><b>自分</b><i></i><b>相手</b></div>'+buttons(['同期パッド'])+meter);
   const held=hold(c,find('button'));let t=0,p=0;
   c.tick=dt=>{const s=state();if(!s)return;
    if((t-=dt)<=0&&held()){send('hold',{i:ctx.i});t=.15}
    const linked=s.linked[1-ctx.i];
    find('.syncPair b').classList.toggle('joined',held());find('.syncPair b:last-child').classList.toggle('joined',!!linked);
    p=linked&&held()?p+dt:0;progress(p);
    if(p>=1&&ctx.autoPartner)return finish();
    tell((linked?'相手が接続中':'相手を待機中')+(held()?'　／　入力中':'　／　長押しで同期'))}
  }
 }
}
