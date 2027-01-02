"""Check actual text runs rather than CSS family declarations. Serve docs on :3000."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    p=b.new_page(has_touch=True,reduced_motion='reduce',viewport=dict(width=390,height=844))
    html=Path('docs/index.html').read_text().replace('requestAnimationFrame(loop);','window.dockPanel=dockPanel;')
    base='http://127.0.0.1:3000/'
    p.route(base,lambda r:r.fulfill(body=html,content_type='text/html'))
    cdp=p.context.new_cdp_session(p)
    cdp.send('DOM.enable')
    cdp.send('CSS.enable')
    def check(selector):
        p.evaluate('document.fonts.ready')
        root=cdp.send('DOM.getDocument')['root']['nodeId']
        node=cdp.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId']
        fonts=cdp.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts']
        assert fonts and all(f['isCustomFont'] for f in fonts),(selector,fonts)
        assert any('ZenKaku' in f['postScriptName'] for f in fonts),(selector,fonts)
    p.goto(base)
    p.tap("#bSolo");p.evaluate("dockPanel('rules')")
    for site in ['frost','forge','orbit']:
        p.tap('#sitePick')
        check(f'[data-site={site}] strong')
        check(f'[data-site={site}] p')
        p.tap(f'[data-site={site}]')
        check('#sitePick div')
        check('#sitePick small')
    p.evaluate("dockPanel('')");p.tap("#lLeave")
    for w,h in [(320,568),(390,844),(568,320),(844,390),(1280,720)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate("""()=>document.querySelector('#bSet1').getBoundingClientRect().right<=innerWidth"""),w
    assert not p.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('-extra.woff'))")
    p.goto(base+'practice.html')
    check('.caption strong' if p.locator('.caption strong').count() else '.caption')
    p.goto(base+'se/index.html')
    check('h2')
    print('PASS map selector, practice and SE font runs')
