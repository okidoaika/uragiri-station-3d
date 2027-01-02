'use strict';
try{
 const display=JSON.parse(localStorage.getItem('uraStation3d.v2')||'{}');
 document.documentElement.toggleAttribute('data-still',display.anim===0);
}catch{}
const $=s=>document.querySelector(s);
const names={
 relay:'照明を復旧',
 sonar:'信号源を探す',
 sorter:'貨物を仕分ける',
 balance:'船体を水平にする',
 rover:'探査車を誘導',
 wires:'配線を直す',swipe:'カード認証',simon:'原子炉を起動',numbers:'バルブ圧を調整',fill:'燃料を補給',pour:'燃料を注入',align:'エンジン出力',calib:'分配器を調整',chart:'航路を設定',steer:'操舵を安定',aster:'隕石を破壊',leaves:'フィルター掃除',divert:'電力を回す',accept:'受電を確認',trash:'ゴミを排出',inspect:'サンプルを検査',scan:'スキャン',shield:'シールド補強',download:'受信',upload:'送信',switches:'停電復旧',hand:'原子炉の同期',code:'酸素供給の復旧',dial:'通信を復旧'};
const tips={
 relay:'中心と上下左右が同時に反転します。同じ場所を2回押すと元通り。',
 sonar:'1なら上下左右のどこかに信号あり。2つの信号源を見つけよう。',
 sorter:'基準の重さと同じなら右。箱をつかんで振り分けよう。',
 balance:'重い方を中心に近づけ、左右の積をそろえて手を離そう。',
 rover:'矢印1つで1マス。出発は何回でも可能。少しずつ旗を目指そう。',

 wires:'上の端子から、同じ形の下の端子へ。線が交差しても大丈夫。',
 swipe:'右端に着いてから、上の針が緑の帯に入るまで待てます。',
 simon:'光った位置を順番に覚えよう。最初は4個、次は6個。',
 numbers:'目標から選んだ数を引いてみよう。もう一度押すと閉じます。',
 fill:'白い帯に重ねるたびに次の目標が現れます。途中の高さにも注目。',
 pour:'右への引き幅が小さいほどゆっくり注げます。',
 align:'軸の中心から少し離れた位置で円を描いてみよう。',
 calib:'4回成功で完了。迷ったら次に針が戻ってくるのを待とう。',
 chart:'リングごとに指を離せます。星に当たったら直前のリングから再開。',
 steer:'短く噴射して微調整。水平に近づいたら手を離して1.1秒キープ。',
 aster:'移動する岩を9個狙おう。中央を飛ぶ衛星に注意。',
 leaves:'白いところを大きくジグザグになぞろう。',
 divert:'パネルを押すたびに90度回転。左の電源からつなげよう。',
 accept:'縦線の真下に受電器を先回りさせよう。だんだん加速します。',
 trash:'ゴミをつかんで投入口に向けて弾こう。速さより向きが大切。',
 inspect:'分析は12秒。終わったら正常値から外れた2本を探そう。',
 scan:'顔の帯を別の段へドラッグすると入れ替わります。輪郭を手がかりに。',
 shield:'左右から4枚をはめよう。白い影が置ける位置。置いた装甲はタップで戻せます。',
 download:'空いている場所から対角にドラッグ。青い印の中心を全部囲もう。',
 upload:'長い信号は、押しているキーが「長い」に変わってから離そう。',
 switches:'1番から順につまみをつかみ、矢印の先へ動かそう。',
 hand:'練習では相手が自動で応答します。途中で離したら最初から。',
 code:'5桁を左から入力。間違えたら「消去」で打ち直せます。',
 dial:'波形が重なるところで少し待とう。目標は3回変わります。'
};
const types=Object.keys(names),repair=['switches','hand','code','dial'];
const key='space-spy.training.v2';
const stats={};
let audible=true,ac,bus,filter='all',lastY=0;
try{
 const data=JSON.parse(localStorage.getItem(key));
 audible=(data?.audio??JSON.parse(localStorage.getItem('space-spy.training.v1'))?.audio)!==false;
 for(const id of types){
  const r=data?.stats?.[id];
  if(r)stats[id]={best:Number.isFinite(r.best)&&r.best>0?r.best:0,count:Math.max(0,Number(r.count)||0),review:!!r.review}
 }
}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify({stats,audio:audible}))}
 catch{$('#saveInfo').textContent='ブラウザの保存が無効です。記録はこの画面を閉じるまで残ります。'}
}
const sound=effects(()=>{
 if(!window.AudioContext)return null;
 if(!ac){ac=new AudioContext();bus=ac.createGain();bus.gain.value=audible?.24:0;bus.connect(ac.destination)}
 if(ac.state==='suspended')ac.resume();
 return ac
},()=>bus,()=>audible);
const audio=$('#audio');
audio.setAttribute('aria-pressed',audible);
audio.onclick=()=>{
 audible=!audible;audio.setAttribute('aria-pressed',audible);
 if(bus)bus.gain.value=audible?.24:0;
 save();sound.click()
};
const fmt=ms=>(ms/1000).toFixed(2);
const number=id=>String(types.indexOf(id)+1).padStart(2,'0');
const task=$('#task');
const hub=$('#hub');
const filters={
 all:()=>true,normal:id=>!repair.includes(id),repair:id=>repair.includes(id),
 new:id=>!stats[id]?.count,review:id=>stats[id]?.review
};
const actions={
 relay:'反転',
 sonar:'距離推理',
 sorter:'左右スワイプ',
 balance:'釣り合い',
 rover:'経路予約',

 wires:'つなぐ',swipe:'スライド',simon:'記憶',numbers:'合計',fill:'上下移動',pour:'傾ける',
 align:'回転',calib:'タイミング',chart:'誘導',steer:'姿勢制御',aster:'狙う',leaves:'なぞる',
 divert:'経路',accept:'キャッチ',trash:'フリック',inspect:'判別',scan:'入れ替え',shield:'はめ込む',
 download:'囲む',upload:'短押し・長押し',switches:'順番',hand:'同時押し',code:'入力',dial:'波形'
};
function updateCount(){$('#count').textContent=types.filter(id=>stats[id]?.count).length}
function render(){
 updateCount();
 for(const b of document.querySelectorAll('[data-filter]')){
  b.setAttribute('aria-pressed',b.dataset.filter===filter);
  if(b.dataset.filter==='review')b.textContent='復習 '+types.filter(filters.review).length
 }
 const list=types.filter(filters[filter]);
 $('#rack').innerHTML=list.map((id,i)=>{
  const s=stats[id],color=repair.includes(id)?'#ff825c':['#89daff','#ffc548','#99efa6','#cca2ff'][Math.floor(types.indexOf(id)/2)%4];
  return '<button class="unit" data-type="'+id+'" style="--accent:'+color+';--delay:'+Math.min(i*15,110)+'ms">'+
   '<span class="decal">'+practiceIcon(id)+'</span><span class="caption"><small>'+actions[id]+'</small><strong>'+names[id]+'</strong>'+
   (s?.count?'<span class="best">BEST　'+fmt(s.best)+' 秒</span>':'')+'</span>'+
   (s?.review?'<b class="flag repeat" aria-label="復習">!</b>':s?.count?'<b class="flag" aria-label="クリア">&#xe111;</b>':'')+'</button>'
 }).join('')||'<p class="empty">'+(filter==='review'?'ミスした種目がここに並びます。ノーミスでクリアすると復習完了！':'全24種クリア！')+'</p>'
}
function shuffle(items){
 const copy=[...items];
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[copy[j],copy[i]]=[copy[i],copy[j]]
 }
 return copy
}
let current=null,queue=[],course=false,scores=[],frame=0;
function stop(){
 cancelAnimationFrame(frame);
 if(current){current.fin=true;current.close?.();current=null}
 task.replaceChildren()
}
function view(id){
 if(id==='summary')direction.cue('#total','',true);else direction.clear();
 for(const section of document.querySelectorAll('main>section'))section.hidden=section.id!==id;
 $('#backHome').href=id==='hub'?'./':'practice.html';
 $('#backHome').ariaLabel=id==='hub'?'タイトルに戻る':'種目一覧に戻る';
 window.scrollTo(0,0)
}
function showList(){
 stop();view('hub');render();window.scrollTo(0,lastY)
}
function leave(){
 sound.back();
 if(history.state?.fromList)history.back();
 else{history.replaceState(null,'',location.pathname);showList()}
}
$('#backHome').onclick=e=>{if(hub.hidden){e.preventDefault();leave()}};
$('#list').onclick=$('#end').onclick=leave;
$('#filters').onclick=e=>{
 const b=e.target.closest('[data-filter]');if(!b)return;
 filter=b.dataset.filter;sound.click();render();direction.cue(b,'cool')
};
function markWrong(){
 if(!current||current.fin)return;
 current.miss++;$('#miss').textContent='ミス '+current.miss;
 const r=stats[current.type]??={count:0};
 if(!r.review){r.review=true;save()}
 sound.wrong()
}
const consoles=terminals({
 done,send(){},refresh(){},state:()=>({code:current.code,linked:[false,true]}),clock:()=>elapsed()/1000,
 sound:{...sound,wrong:markWrong},room:i=>['武器庫','通信室','ナビ','シールド','上部エンジン','酸素'][i],shuffle,
 portrait:()=>crewPortrait(4,0)
});
function elapsed(){return (current.paused??performance.now())-current.start}
function tick(){
 if(!current||current.fin||current.paused!=null)return;
 const t=elapsed();
 $('#time').textContent=fmt(t);
 const dt=Math.min(.05,(t-current.last)/1000);current.last=t;
 current.tick?.(dt);
 if(!current.fin)frame=requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',()=>{
 if(!current||current.fin)return;
 if(document.hidden){current.paused=performance.now();cancelAnimationFrame(frame)}
 else if(current.paused!=null){current.start+=performance.now()-current.paused;current.paused=null;tick()}
});
function done(c){
 if(c.fin||c!==current)return;
 const ms=Math.max(1,Math.round(elapsed()));
 c.fin=true;cancelAnimationFrame(frame);
 const r=stats[c.type]??={count:0};
 const improved=!r.best||ms<r.best;
 r.count++;r.review=c.miss>0;
 if(improved)r.best=ms;
 save();updateCount();
 if(course)scores.push({type:c.type,ms,miss:c.miss});
 $('#time').textContent=fmt(ms);
 $('#reset').hidden=course;
 cadence.clear(task,()=>current===c,()=>['switches','hand','code','dial'].includes(c.type)?sound.fix():sound.done(),()=>{
 $('#coach').hidden=true;
 $('#result').hidden=false;
 $('#record').textContent=(improved?(r.count===1?'初クリア！':'自己ベスト更新！'):'BEST '+fmt(r.best)+' 秒')+'　'+(c.miss?'復習に追加':'ノーミス')+'　通算 '+r.count+' 回';
 $('#next').textContent=course&&scores.length===queue.length?'結果を見る　\ue10f':!course&&queue.length===1?'一覧へ　\ue10f':'次の種目　\ue10f';
 $('#again').hidden=course;direction.cue('#next')
 })
}
function start(type,retry=false){
 const carry=retry&&course?current:null;
 stop();view('play');
 const now=performance.now();
 current={type,ctx:{t:{loc:Math.floor(Math.random()*6)},i:0,autoPartner:true},code:String(Math.floor(Math.random()*90000)+10000),
  start:carry?.start??now,last:0,miss:carry?.miss??0,paused:document.hidden?now:null};
 current.last=elapsed();
 $('#stage').textContent=course?'チャレンジ　'+(scores.length+1)+' / '+queue.length:'自由練習　'+number(type);
 $('#reset').hidden=false;$('#miss').textContent='ミス '+current.miss;
 $('#tTitle').textContent=names[type];
 $('#result').hidden=true;$('#coach').hidden=false;$('#coach span').textContent=tips[type];
 task.className='';task.innerHTML='<div class="tbox"><div id="tbody"></div></div>';
 consoles[type]($('#tbody'),current,current.ctx);direction.cue('#tTitle','cool',true)
 if(!course)$('#stage').textContent+='　'+String.fromCharCode(65+current.variant);
 tick()
}
function begin(type){
 lastY=scrollY;
 course=!type;scores=[];queue=course?shuffle(types).slice(0,5):types.filter(filters[filter]);
 history.pushState({fromList:true},'',course?'#run':'#'+type);
 sound.click();start(type||queue[0])
}
$('#rack').onclick=e=>{const id=e.target.closest('[data-type]')?.dataset.type;if(id)begin(id)};
$('#run').onclick=()=>begin();
$('#again').onclick=$('#reset').onclick=()=>{sound.click();start(current.type,true)};
$('#next').onclick=()=>{
 if(!course&&queue.length===1)return leave();
 if(course&&scores.length===queue.length){
  stop();view('summary');cadence.cut(true);setTimeout(()=>{if(!$('#summary').hidden)sound.win()},190);
  const total=scores.reduce((sum,r)=>sum+r.ms,0);
  $('#total').textContent=fmt(total)+' 秒　／　ミス '+scores.reduce((sum,r)=>sum+r.miss,0);
  $('#score').innerHTML=scores.map((r,i)=>'<div style="--i:'+i+'">'+practiceIcon(r.type)+'<strong>'+names[r.type]+'</strong><span>ミス '+r.miss+'</span><b>'+fmt(r.ms)+' 秒</b></div>').join('');
  return
 }
 const id=course?queue[scores.length]:queue[(queue.indexOf(current.type)+1)%queue.length];
 if(!course)history.replaceState(history.state,'','#'+id);
 sound.click();start(id)
};
$('#rerun').onclick=()=>{sound.click();scores=[];start(queue[0])};
function route(){
 const type=location.hash.slice(1);
 if(type==='run'||types.includes(type)){
  scores=[];course=type==='run';queue=course?shuffle(types).slice(0,5):types;
  start(course?queue[0]:type)
 }else showList()
}
window.addEventListener('popstate',route);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.repeat&&hub.hidden)leave()
});
history.scrollRestoration='manual';
updateCount();route();
