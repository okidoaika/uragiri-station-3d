// Two-tab test double. This never ships in docs/ or substitutes for a real network test.
class Pipe {
 constructor(peer){this.peer=peer;this.open=true;this.events={}}
 on(event,fn){this.events[event]=fn}
 emit(event,data){this.events[event]?.(data)}
}
window.Peer=class extends Pipe{
 constructor(id='guest'){
  super(id);this.bus=new BroadcastChannel('test-lobby');
  this.bus.onmessage=({data:{dst,src,type,msg}})=>{
   if(dst!==id)return;
   if(type==='join'){this.emit('connection',this.link(src));this.tx('ready')}
   if(type==='ready')this.conn.emit('open');
   if(type==='packet')this.conn.emit('data',msg)
  };
  setTimeout(()=>this.emit('open',id),20)
 }
 tx(type,msg){this.bus.postMessage({type,msg,src:this.peer,dst:this.conn.peer})}
 link(id){this.conn=new Pipe(id);this.conn.send=msg=>this.tx('packet',msg);return this.conn}
 connect(id){this.link(id);this.tx('join');return this.conn}
 destroy(){this.bus.close()}
}
