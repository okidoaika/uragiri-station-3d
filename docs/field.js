// Each assignment uses the live task definition, including its follow-up stations.
function createFieldSchool({stageCode,root,rooms,corridors,definitions,locate,spawn,start}) {
 const courses=[
  {title:'船内の歩き方',tag:'BASIC',icon:'wires',color:'#c2ff27',jobs:[2,3,14]},
  {title:'航行訓練',tag:'FLIGHT',icon:'steer',color:'#70dbff',jobs:[13,11,12]},
  {title:'船内メンテナンス',tag:'SERVICE',icon:'scan',color:'#c6a3ff',jobs:[16,18,19,21]},
  {title:'動力と燃料',tag:'ENGINE',icon:'align',color:'#ff9464',jobs:[6,8,4,5]},
  {title:'電力と防衛',tag:'POWER',icon:'accept',color:'#ffda53',jobs:[10,15,20],loc:1},
  {title:'整備班の試験',tag:'LOGISTICS',icon:'rover',color:'#90f3da',jobs:[22,23,24,25,26]}
 ];
 const key='space-spy.field.v1';
 const $=s=>root.querySelector(s);
 const tasksFor=i=>courses[i].jobs.map(d=>({d,step:0,loc:courses[i].loc||0,done:false}));
 let selected=0;
 const stamps=courses.map((_,i)=>{
  try{return localStorage.getItem(key+'.'+i)==='1'}catch{return false}
 });
 function plan(tasks){
  const rect=([a,b,x,y],fill,stroke='none')=>'<rect x="'+a+'" y="'+b+'" width="'+(x-a)+'" height="'+(y-b)+'" rx=".9" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".28"/>';
  const goals=tasks.flatMap(t=>definitions[t.d].st.map((_,step)=>locate({...t,step})));
  const focus=new Set(goals.map(g=>g.room));
  return '<svg viewBox="-1 0 67 47" aria-hidden="true">'+
   corridors.map(c=>rect(c,'#616674')).join('')+
   rooms.map(([name,...bounds])=>focus.has(name)?rect(bounds,'var(--paint)','#fff'):rect(bounds,'#363945','#858992')).join('')+
   goals.map(({x,z})=>'<circle cx="'+x+'" cy="'+z+'" r="1.28" fill="#0e1016" stroke="#fff" stroke-width=".55"/>').join('')+
   '<g transform="translate('+spawn.x+' '+spawn.z+')"><circle class="sonar" r="2.3" fill="#fff"/><circle r="1.64" stroke="#17181e" stroke-width=".6" fill="#fff"/></g></svg>'
 }
 function render(i,finished=false,meters=0){
  selected=i;
  const course=courses[i],tasks=tasksFor(i);
  root.style.setProperty('--paint',course.color);
  root.classList.toggle('graduated',finished);
  $('#courseTotal').textContent=stamps.filter(Boolean).length+' / '+courses.length;
  $('#courseTabs').innerHTML=courses.map((c,j)=>
   '<button data-field="'+j+'" aria-label="'+(j+1)+' '+c.title+(stamps[j]?' 修了':'')+'" aria-pressed="'+(j===i)+'" style="--tone:'+c.color+'"><span>'+practiceIcon(c.icon)+'</span><div><small>0'+(j+1)+'　/　'+c.tag+'</small><strong>'+c.title+'</strong></div>'+(stamps[j]?'<b>&#xe111;</b>':'')+'</button>').join('');
  $('#coursePane').innerHTML='<div class="blueprint">'+plan(tasks)+'<small>01 — 14　/　'+stageCode()+'</small></div>'+
   '<div class="manifest"><small>'+(finished?'&#xe111;　実習クリア　'+meters+' m 歩行':'COURSE　0'+(i+1)+'　/　'+course.tag)+'</small>'+
   '<h2>'+course.title+'</h2><ol>'+tasks.map(t=>{
    const d=definitions[t.d];
    const stops=d.st.map((_,step)=>locate({...t,step}).room);
    return '<li><b>'+d.name+'</b><span>'+stops.join(' &#xe10f; ')+'</span></li>'
   }).join('')+'</ol></div>';
  $('#courseTip').textContent=finished?'記録はコースごとに残ります。次のコースも選べます。':'敵・時間制限なし。「案内」を長押しすると次の端末まで歩きます。';
  $('#courseGo').innerHTML=(finished?'もう一度':'実習スタート')+'　&#xe10e;';
  $('#courseNext').hidden=!finished||stamps.every(Boolean);
  $('#courseNext').textContent='未修了のコースへ';
 }
 function select(i){
  render(i);
  history.replaceState(null,'','?drill='+(i+1))
 }
 $('#courseTabs').onclick=e=>{
  const item=e.target.closest('[data-field]');
  if(item)select(Number(item.dataset.field))
 };
 $('#courseGo').onclick=()=>start(selected,tasksFor(selected));
 $('#courseNext').onclick=()=>select(stamps.indexOf(false));
 return {
  select,count:courses.length,
  complete(i,distance){
   stamps[i]=true;
   render(i,true,Math.round(distance));
   try{localStorage.setItem(key+'.'+i,'1')}catch{$('#courseTip').textContent='このブラウザでは修了記録を保存できません。'}
  },
  restart(){start(selected,tasksFor(selected))}
 }
}

// Follow the same collision-checked turns that feed the floor lights.
// Heading is rate limited, and each step is clamped to its current waypoint.
function fieldMotion(me,point,dt,speed){
 const dx=point.x-me.x,dz=point.z-me.z;
 const distance=Math.hypot(dx,dz);
 const turn=Math.atan2(dx,dz)-me.yaw;
 const angle=Math.atan2(Math.sin(turn),Math.cos(turn));
 const limit=dt*3.8;
 me.yaw+=Math.max(-limit,Math.min(limit,angle));
 me.pitch*=Math.exp(-dt*7);
 return distance<.001?0:Math.min(distance,dt*speed)*Math.max(0,Math.cos(angle))**3/distance
}
