// Signals and network actions are provided by the current match.
function terminals({done,send,sound,state,clock,shuffle,room,portrait,refresh}){
 const random=n=>Math.floor(Math.random()*n);
 const indices=n=>Array.from({length:n},(_,i)=>i);
 const glyphs=['◆','✚','▲','●','★','⬟'];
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
 function sortGrid(el,c,items,cols,name,instruction,order){
  const course=c.type==='chart';if(course)instruction='下のルートを左から順にタップ';
  const {press,tell,finish,progress}=mount(el,c,name,instruction,(course?'<div class="flight">'+order.join(' › ')+'</div>':'')+buttons(items,cols)+meter);
  let path;
  if(course){
   const grid=el.querySelector('.keys');
   grid.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 300 160" preserveAspectRatio="none" aria-hidden="true"><polyline points="" fill="none" stroke="#c2ff27" stroke-width="3"/></svg>');
   path=grid.querySelector('polyline')
  }
  let n=0;
  press((i,b)=>{
   if(items[i]!==order[n])return tell('次は '+order[n]+' を選択',true);
   if(path)path.setAttribute('points',path.getAttribute('points')+' '+(50+100*(i%3))+','+(40+80*Math.floor(i/3)));
   b.disabled=true;b.classList.add('lit');progress(++n/order.length);
   if(course)el.querySelector('.flight').textContent=order.map((v,i)=>i<n?'✓':v).join(' › ');sound.tick(n);
   n===order.length?finish():tell('次は '+order[n]+'　／　残り '+(order.length-n))
  })
 }
 function transfer(el,c,up){
  const order=shuffle(['A','B','C','D','E']);if(up)order.reverse();
  const {find,press,tell,progress,finish}=mount(el,c,up?'TX / 05':'RX / 05',up?'右から左へ送信':'左から右へ受信','<div class="sequence">'+(up?order.slice().reverse().join(' ‹ '):order.join(' › '))+'</div>'+buttons(shuffle(order.slice()))+meter);
  let n=0,target=0;
  press((i,b)=>{
   if(b.textContent!==order[n])return tell('宛先が違います。次は '+order[n],true);
   b.disabled=true;b.classList.add('lit');sound.tick(n);target=(++n)/5;
   tell(n===5?'整合性チェック中…':(up?'右から左へ　':'左から右へ　')+n+'/5')
  });
  let v=0;c.tick=dt=>{v=Math.min(target,v+dt*.53);progress(v);if(v>=1)finish()};
  find('.sequence').classList.toggle('tx',up)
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
 function tune(el,c,dial){
  let target=20+random(21),round=0;
  const {find,tell,progress,finish}=mount(el,c,dial?'COM / MHz':'AXIS / 01','目標値に合わせて少し保つ','<div class="scope"><svg viewBox="0 0 320 66"><path/><path/></svg></div><div class="readout"></div>'+range(0,'調整')+meter);
  const input=find('input'),lines=el.querySelectorAll('.scope path');let stable=0;
  const wave=v=>indices(81).map(i=>(i?'L':'M')+i*4+' '+(33+21*Math.sin(i*.19+v*.047))).join('');
  lines[0].setAttribute('d',wave(target));
  input.oninput=()=>{lines[1].setAttribute('d',wave(+input.value));find('.readout').textContent='目標 '+target+'　現在 '+input.value};input.oninput();
  c.tick=dt=>{const ok=Math.abs(+input.value-target)<=3;stable=ok?stable+dt:0;progress((round+stable/.65)/2);
   tell((round+1)+'/2　'+(ok?'同期中…':'波形を重ねる　許容差 ±3'));
   if(stable>=.65){if(!round){round=1;stable=0;target=60+random(21);sound.tick(1);lines[0].setAttribute('d',wave(target));input.oninput();return}if(dial)send('fix',{i:c.ctx.i});finish()}
  }
 }
 function route(el,c,leaves){
  const {press,tell,finish,progress}=mount(el,c,leaves?'O₂ / FILTER':'RADAR / 03','',buttons(indices(8).map(()=>''),4)+meter);
  const keys=[...el.querySelectorAll('button')];
  let round=0,targets,cleared=0;
  function next(){
   const plan=shuffle(indices(8));
   targets=plan.slice(0,leaves?3:2);
   keys.forEach((b,i)=>{
    b.disabled=false;b.className='';
    const n=targets.indexOf(i);
    b.textContent=n<0?(leaves?'≋':'◇'):(leaves?'✳'+(n+1):'✹');
    b.classList.toggle('target',n>=0)
   });
   tell(leaves?'送風順に ✳1 → ✳2 → ✳3 を清掃　'+(round+1)+'/2':'衛星 ◇ を避けて隕石 ✹ を撃つ　'+(round+1)+'/3')
  }
  next();
  press((i,b)=>{
   if(!targets.includes(i))return tell(leaves?'ここは通気中。番号のある場所を選択':'◇ は味方の衛星。✹ だけを選択',true);
   if(leaves&&targets[0]!==i)return tell('気流が逆です。次は '+keys[targets[0]].textContent,true);
   targets.splice(targets.indexOf(i),1);b.disabled=true;b.className='lit';b.textContent='✓';progress(++cleared/6);sound.tick(cleared);
   if(!targets.length){
    if(cleared===6)return finish();
    round++;keys.forEach(b=>b.disabled=true);tell(leaves?'次のフィルターに切替中':'次の隕石を捕捉中');
    let wait=.34;c.tick=dt=>{if((wait-=dt)<=0){c.tick=null;next()}}
   }else tell(leaves?'次は '+keys[targets[0]].textContent:'残りの ✹ を撃つ')
  })
 }
 function pump(el,c,pour){
  const {find,tell,finish,progress}=mount(el,c,pour?'ENGINE / IN':'TANK / OUT',pour?'押して注入し、白い帯で離す':'長押しで給油。半分で一度離して再開','<div class="readout">0 %</div>'+meter+buttons([pour?'注入':'ポンプ']));
  const held=hold(c,find('button'));let p=0,prev=false,vented=false;
  if(pour)find('.meter').classList.add('limit');
  c.tick=dt=>{
   if(!pour&&p>=.5&&!vented){
    if(held()){tell('圧力上昇！ 一度離して排気');return}
    vented=true;sound.tick(1);tell('もう一度長押しして満タンにする')
   }
   if(held()){p=Math.min(1,p+dt*.42);if(!pour&&p===1)return finish()}
   if(pour&&prev&&!held()){if(p>=.66&&p<=.9)return finish();tell(p<.66?'不足です。66〜90%で離す':'過充填です。66〜90%で離す',true);p=0}
   prev=held();progress(p);find('.readout').textContent=Math.round(p*100)+' %'
  }
 }
 function matrix(el,c,repair){
  const {press,finish,progress,tell}=mount(el,c,repair?'POWER / BUS':'FIELD / 06','',buttons(indices(6),3)+meter);
  const keys=[...el.querySelectorAll('button')];
  const values=indices(6).map(()=>true),pending=new Set(shuffle(indices(6)).slice(0,repair?2:3));
  // Scramble only by reversible player moves. Each row is an independent circuit.
  function flip(i){
   for(const j of indices(6)){
    if(j===i||(!repair&&Math.floor(j/3)===Math.floor(i/3)&&Math.abs(i-j)===1))values[j]=!values[j]
   }
  }
  pending.forEach(flip);
  const rules=repair?'OFF を番号の小さい順に復旧':'押した所と左右が反転。全て ✓ にする';
  function draw(){
   keys.forEach((b,i)=>{b.classList.toggle('lit',values[i]);b.textContent=(i+1)+' '+(values[i]?'✓':repair?'OFF':'×');b.setAttribute('aria-pressed',values[i]);b.disabled=repair&&values[i]});
   progress(values.filter(Boolean).length/6)
  }
  draw();tell(rules);let count=0;
  press(i=>{
   if(repair&&i!==values.indexOf(false))return tell('先に '+(values.indexOf(false)+1)+' 番を復旧',true);
   flip(i);draw();sound.tick(i);count++;
   if(values.every(Boolean)){if(repair)send('fix',{i:c.ctx.i});finish();return}
   if(pending.has(i))pending.delete(i);else pending.add(i);
   tell(count>=4?'ヒント　'+([...pending][0]+1)+' 番を押すと解決に近づきます':rules)
  })
 }
 return {
  wires(el,c){
   const ids=[0,1,2,3],right=shuffle(ids.slice());
   const {press,tell,progress,finish}=mount(el,c,'LINK / 04','上段の端子を選び、下段の同じ記号に接続',buttons(ids.map(i=>glyphs[i]))+'<svg class="wire-gap" viewBox="0 0 400 50" preserveAspectRatio="none" aria-hidden="true"></svg>'+buttons(right.map(i=>glyphs[i]))+meter);
   const keys=[...el.querySelectorAll('button')];let selected=null,n=0;
   keys.forEach((b,i)=>{b.style.color=colors[i<4?i:right[i-4]];b.dataset.id=i});
   press((i,b)=>{
    if(i<4){selected?.classList.remove('active');selected=b;b.classList.add('active');sound.click();tell('下段の '+b.textContent+' を選択');return}
    if(!selected||selected.textContent!==b.textContent)return tell(selected?'記号が一致しません':'先に上段を選択',true);
    const start=50+100*Number(selected.dataset.id),end=50+100*(i-4);
    el.querySelector('.wire-gap').insertAdjacentHTML('beforeend','<path stroke="'+selected.style.color+'" d="M'+start+' 0 C'+start+' 33 '+end+' 17 '+end+' 50"/>');
    for(const key of [selected,b]){key.disabled=true;key.className='linked';key.textContent+=' ✓'}
    selected=null;sound.tick(n);progress(++n/4);if(n===4)finish();else tell('上段から次の端子を選択')
   })
  },
  swipe(el,c){
   const {find,tell,finish,progress}=mount(el,c,'ID / AUTH','押して認証し、緑の区間で離す','<div class="credential">'+portrait()+'<b>CREW PASS<br>SS — 07</b></div>'+meter+buttons(['認証パッド']));
   find('.meter').classList.add('limit');const held=hold(c,find('button'));let p=0;
   c.tick=dt=>{if(held()){p=Math.min(1,p+dt*.65);progress(p);find('.credential').style.translate=(p-.5)*24+'px';tell(p<.66?'読み取り中':p<=.9?'今、離す！':'時間超過。離して再試行')}
    else if(p){if(p>=.66&&p<=.9)return finish();tell(p<.66?'離すのが早すぎます':'離すのが遅すぎます',true);p=0;progress(0)}}
  },
  simon(el,c){
   const seq=indices(5).map(()=>random(4));let size=3;
   const {find,press,finish,tell,progress}=mount(el,c,'CORE / ECHO','3個 → 5個の順に記憶。まず3個を覚える','<div class="sequence"></div>'+buttons(glyphs.slice(0,4))+meter);
   let time=0,n=0,played=-1;const keys=[...el.querySelectorAll('button')];
   c.tick=dt=>{time+=dt;const idx=Math.floor(time/.62);if(idx<size&&played!==idx){played=idx;sound.tone?.(seq[idx])}keys.forEach((b,i)=>{b.disabled=idx<size;b.classList.toggle('lit',idx<size&&seq[idx]===i&&time%.62<.49)});
    find('.sequence').textContent=idx<size?seq.slice(0,idx+1).map(i=>glyphs[i]).join('　'):Array(size).fill('?').join('　');
    if(idx>=size){tell(size+'個を同じ順に入力');c.tick=null}};
   const replay=c.tick;replay(0);
   press(i=>{if(seq[n]!==i){tell('順番が違います。もう一度見てください',true);n=time=0;progress(size===3?0:3/8);c.tick=replay;replay(0);return}
    sound.tick(i);n++;progress(((size===3?0:3)+n)/8);tell(n+' / '+size+'　次の記号を入力');
    if(n===size){if(size===5)return finish();size=5;time=n=0;tell('次は5個を覚える');c.tick=replay;replay(0)}})
  },
  numbers(el,c){const a=indices(10).map(i=>i+1);sortGrid(el,c,shuffle(a.slice()),5,'VALVE / 10','1 から 10 まで順に開く',a)},
  chart(el,c){const a=shuffle(['A','B','C','D','E','F']);sortGrid(el,c,shuffle(a.slice()),3,'NAV / ROUTE',a.join(' → '),a)},
  fill:(el,c)=>pump(el,c,false),pour:(el,c)=>pump(el,c,true),
  align:(el,c)=>tune(el,c,false),dial:(el,c)=>tune(el,c,true),
  calib:(el,c)=>timing(el,c,'RELAY / SYNC',3),
  steer(el,c){
   const {find,finish,tell,progress}=mount(el,c,'GYRO / XY','十字を中央に合わせ、押したまま1秒キープ','<button class="gyro" aria-label="操舵面"><i>＋</i></button>'+meter);
   const pad=find('.gyro');let drag=false,inside=false,steady=0;
   c.tick=dt=>{steady=inside&&drag?steady+dt:0;progress(steady);if(steady>=1)finish()};
   function move(e){if(!drag)return;const r=pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;find('i').style.left=100*x+'%';find('i').style.top=100*y+'%';
    inside=Math.hypot((x-.5)*r.width,(y-.5)*r.height)<27;
    if(c.fin)return;
    if(e.type==='pointerup'){drag=false;steady=0;tell(inside?'ゲージが満ちるまで離さないでください':'中心から外れています',true)}
    else tell(inside?'位置を維持…':'中央のリングに合わせる')}
   pad.onpointerdown=e=>{drag=true;pad.setPointerCapture(e.pointerId);move(e)};pad.onpointermove=pad.onpointerup=move;pad.onpointercancel=()=>drag=false
  },
  aster:(el,c)=>route(el,c,false),leaves:(el,c)=>route(el,c,true),
  divert(el,c,ctx){
   const target=room(ctx.t.loc),rooms=shuffle([...new Set(indices(6).map(room))]);
   const via=shuffle(rooms.filter(r=>r!==target)).slice(0,2).concat(target);
   const {press,tell,finish,progress}=mount(el,c,'GRID / TX','中継点を順に押して送電　次は '+via[0],'<div class="relay">'+via.join(' › ')+'</div>'+buttons(rooms,3)+meter);
   let n=0;press((i,b)=>{
    if(rooms[i]!==via[n])return tell('接続先が違います。次は '+via[n],true);
    b.disabled=true;b.classList.add('lit');sound.tick(n);progress(++n/3);
    if(n===3)finish();else tell((n===2?'送電先':'中継点')+'　'+via[n])
   })
  },
  accept:(el,c)=>timing(el,c,'GRID / RX',2),
  trash(el,c){
   const {find,tell,progress,finish}=mount(el,c,'PRESS / 03','右へ圧縮 → 左へ戻す → 右で排出','<div class="pressload">▣　▤　▥</div>'+range(0,'圧縮レバー')+meter);
   let n=0;const lever=find('input');lever.oninput=()=>{find('.pressload').style.scale=(1-+lever.value/140)+' 1'};
   lever.onchange=()=>{if(n===1?+lever.value>6:+lever.value<94)tell(n===1?'左端まで戻す':'右端まで動かす',true);else{sound.tick(n);progress(++n/3);tell(n===1?'左端まで戻す':'右端まで動かして排出');if(n===3)finish()}}
  },
  inspect(el,c,ctx){
   const task=ctx.t;
   const {find,tell,press,progress,finish}=mount(el,c,'LAB / 05','検査開始後は離れても分析が進みます','<div class="readout"></div>'+meter+buttons(['分析を開始']));
   function run(){
    const left=Math.max(0,task.ins.end-clock());find('.readout').textContent=Math.ceil(left)+' s';progress(1-left/12);
    if(left>0)return;
    c.tick=null;find('.device').innerHTML=buttons(indices(5).map(i=>i===task.ins.bad?'◈':'◇'));tell('異常な検体 ◈ を選択');
    press(i=>i===task.ins.bad?finish():tell('正常な検体です。中心を確認',true))
   }
   function start(){find('button').disabled=true;c.tick=run;run()}
   if(task.ins)start();else press(()=>{task.ins={end:clock()+12,bad:random(5)};refresh();start()})
  },
  scan(el,c){
   const {find,press,progress,finish,tell}=mount(el,c,'BIO / SCAN','検査を開始し、途中で本人確認を行う','<div class="patient">'+portrait()+'</div>'+meter+buttons(['検査開始']));
   let started=false,verified=false;
   press((i,b)=>{if(started){verified=true;b.disabled=true;b.textContent='認証済み';sound.tick(2);return}
    started=true;b.disabled=true;b.textContent='検査中';send('scan',{on:1});c.close=()=>send('scan',{on:0});find('.patient').classList.add('running');let p=0;
    c.tick=dt=>{if(p>=.5&&!verified){b.disabled=false;b.textContent='本人確認';tell('本人確認を押して再開');return}
     p+=dt/5;progress(p);tell(['識別信号を確認','外装を検査','心拍を記録','検査完了'][Math.min(3,Math.floor(p*3))]);if(p>=1)finish()}})
  },
  shield:(el,c)=>matrix(el,c,false),switches:(el,c)=>matrix(el,c,true),
  download:(el,c)=>transfer(el,c,false),upload:(el,c)=>transfer(el,c,true),
  code(el,c,ctx){
   const target=state().code;
   const {find,tell,press,finish}=mount(el,c,'O₂ / PIN','左の番号を入力し、確定','<div class="sequence">'+target+'　›　<b>_____</b></div>'+buttons([1,2,3,4,5,6,7,8,9,'消去',0,'確定'],4));
   let value='';press((i,b)=>{if(i===9)value='';else if(i===11){if(value===target){send('fix',{i:ctx.i,code:value});return finish()}tell('コード不一致。再入力',true);value=''}else if(value.length<5)value+=b.textContent;
    find('.sequence b').textContent=value.padEnd(5,'_');sound.click()})
  },
  hand(el,c,ctx){
   const {find,tell,progress}=mount(el,c,'DUAL / LOCK','別の端末と同時に1秒間長押し',buttons(['同期パッド'])+meter);
   const held=hold(c,find('button'));let t=0,p=0;
   c.tick=dt=>{const s=state();if(!s)return;
    if((t-=dt)<=0&&held()){send('hold',{i:ctx.i});t=.15}
    const linked=s.linked[1-ctx.i];p=linked&&held()?p+dt:0;progress(p);
    tell((linked?'相手が接続中':'相手を待機中')+(held()?'　／　入力中':'　／　長押しで同期'))}
  }
 }
}
