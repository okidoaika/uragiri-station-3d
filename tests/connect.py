"""Drive late events from cancelled attempts without requiring an external PeerJS service."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.route('**/lib/peerjs.min.js',lambda r:r.fulfill(content_type="text/javascript",body="""
  window.peers=[];
  class Channel {
    constructor(){this.events={}}
    on(k,f){this.events[k]=f}
    emit(k,v){this.events[k]?.(v)}
    close(){this.emit('close')}
    send(){}
  }
  window.Peer=class extends Channel{
   constructor(id){super();peers.push(this);this.id=id}
   destroy(){this.gone=true}
   connect(){return this.pipe=new Channel()}
  }
 """))
 html=Path('docs/index.html').read_text().replace('requestAnimationFrame(loop);','')
 p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
 p.goto('http://127.0.0.1:3000/')
 assert 'SPACE SPY' in p.title().upper()
 p.tap('#online');p.fill('#pname','テスト');p.fill('#jcode','ABCD')
 p.tap('#bJoin');p.evaluate("peers[0].emit('open','me')")
 assert p.is_visible('#cancelLink')
 p.wait_for_timeout(420)
 p.screenshot(path='docs/review/connect.jpg')
 p.tap('#cancelLink');p.tap('#bJoin')
 p.evaluate("peers[0].pipe.emit('open');peers[0].pipe.emit('data',{t:'welcome'});peers[0].pipe.close()")
 assert p.evaluate('peers[0].gone && __dbg.Net.peer===peers[1]') and not p.is_visible('#lobby')
 p.evaluate("peers[1].emit('open','me');peers[1].pipe.emit('open')")
 assert p.evaluate('!!__dbg.Net.timeout') and '入室' in p.inner_text('#netNote')
 p.evaluate("peers[1].pipe.emit('data',{t:'reject',why:'満員'})")
 assert p.inner_text('#netNote')=='満員' and p.is_enabled('#bJoin')
 p.tap('#bHost');p.tap('#back')
 p.evaluate("peers[2].emit('open','host')")
 p.wait_for_timeout(250)
 assert p.evaluate("peers[2].gone&&!__dbg.Net.peer&&!__dbg.Net.timeout")
 assert not p.is_visible('#lobby')
 assert not errors,errors
 print("PASS cancellation, repeat join, rejection, back, stale callbacks")
