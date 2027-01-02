"""Verify hat identity, full lobbies and the settings shortcuts in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',
        args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=browser.new_page(viewport=dict(width=390,height=844),reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    html=Path('docs/index.html').read_text().replace('renderCols();applySettings();requestAnimationFrame(loop);','renderCols();applySettings();Object.assign(window,{podSVG,S,settingsNav,openSet,closeSet,soloStart});')
    p.route('http://127.0.0.1:3000/',lambda r:r.fulfill(body=html,content_type='text/html'))
    p.goto('http://127.0.0.1:3000/',timeout=90000)
    p.evaluate('document.fonts.ready')
    p.add_style_tag(content='*{animation:none!important;transition:none!important}.off{display:none!important}')
    assert p.evaluate("""()=>{
      const svg=hats.map((_,id)=>podSVG('#ff7942',false,'',id));
      return new Set(svg).size===30&&svg.every(s=>!s.includes('undefined'))
    }""")
    p.evaluate('openSet()')
    assert p.locator('#settingsNav button:visible').count()==3
    p.evaluate("closeSet();document.querySelector('#bSolo').click();openSet()")
    for i in range(5):
        assert p.evaluate("""i=>{
          settingsNav.children[i].click();
          const target=document.querySelector('#setBody').children[i];
          const y=target.getBoundingClientRect().top;
          return target.open&&y>=settingsNav.getBoundingClientRect().bottom-2&&y<innerHeight-38
        }""",i),i
    p.evaluate("closeSet();S.players=10;S.role='crew';soloStart()")
    assert p.locator('#reveal .pod').count()==10
    for w,h in [(320,568),(390,844),(568,320),(844,390),(1280,720)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate("""()=>[...document.querySelectorAll('#reveal .pod')].every(p=>{
          const r=p.getBoundingClientRect();
          return r.width>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
        })"""),(w,h)
    assert not errors,errors
    print('PASS 30 unique decals, 5 shortcuts, 10 avatars on 5 screen sizes')
