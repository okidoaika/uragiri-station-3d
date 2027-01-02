"""Check cabinet ratios and overflow. Serve docs on port 3000."""
from playwright.sync_api import sync_playwright
from pathlib import Path

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 issues=[]
 for game in [False,True]:
  p=b.new_page(has_touch=True,reduced_motion='reduce')
  p.on('pageerror',lambda e:issues.append(str(e)))
  if game:
   html=Path('docs/index.html').read_text().replace('requestAnimationFrame(loop);','')
   p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
  p.goto('http://127.0.0.1:3000/'+('' if game else 'practice.html'))
  p.evaluate('document.fonts.ready')
  if not game:keys=p.evaluate('types')
  else:p.evaluate("""()=>{window._rotOk=true;document.querySelector('#bSolo').click();document.querySelector('#lStart').click();document.querySelector('#reveal').click(); __G().sab={kind:"lights",code:"38015",h:[0,0]}}""")
  p.add_style_tag(content="*{animation:none!important;transition:none!important}")
  p.evaluate("""game=>window.audit=(key)=>{
    if(game) __dbg.openPanel(key==='divert'?'電力を回す':'端末を操作','電気室',key,{t:{loc:0},i:0,autoPartner:true});
    else start(key);
    const q=s=>document.querySelector(s),r=e=>e.getBoundingClientRect(),m=q('.machine'),fail=[];
    for(const el of [m,...m.querySelectorAll('.device,.keys button,.panelPad,.networkGrid svg,output,.bio,input,.sequence')]){
     const a=r(el);
     if(a.width===0)continue;
     if(a.left< -1||a.right>innerWidth+1||el.scrollWidth>el.clientWidth+2)fail.push('wide '+(el.className||el.nodeName));
     if(a.bottom>innerHeight+1||a.top< -1)fail.push('bottom '+Math.ceil(a.bottom));
     if(el.matches('.panelPad')&&Math.abs(a.width-a.height*2)>1)fail.push('canvas');
     if(el.matches('.networkGrid button,[data-unit=numbers] button')&&Math.abs(a.width-a.height)>1)fail.push('ratio '+Math.round(a.width)+'x'+Math.round(a.height));
    }
    if(game&&q('.tbox').scrollHeight>q('.tbox').clientHeight+2)fail.push('scroll '+(q('.tbox').scrollHeight-q('.tbox').clientHeight))
    return [...new Set(fail)].slice(0,3).join(' ')
  }""",game)
  for w,h in [(320,568),(360,740),(390,844),(568,320),(640,360),(667,375),(844,390),(932,430),(1024,768),(1280,720),(1440,900),(768,1024),(800,560)]:
   p.set_viewport_size(dict(width=w,height=h))
   err=p.evaluate('keys=>keys.map(k=>[k,audit(k)]).filter(a=>a[1])',keys)
   if err:print('game' if game else 'practice',w,len(err),err[:6]);issues.extend(err)
  p.close()
 assert not issues,issues[:10]
 print('PASS 29 consoles in both modes, 13 viewport sizes')
