"""Exercise the real training page, optionally on an already deployed Pages URL."""
import itertools
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=[
        '--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    p = browser.new_page(has_touch=True, viewport={'width':390,'height':844})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.micCalls=0;
        navigator.mediaDevices.getUserMedia=()=>{window.micCalls++;throw Error('unexpected mic')};""")
    p.set_default_timeout(30000)
    p.goto(base)
    assert p.is_visible('#bPractice')
    p.tap('#bPractice')
    p.wait_for_selector('#rack .unit')
    p.set_default_timeout(20000)
    def count(n):
        assert p.locator('.unit').count()==n
    def tap(s):
        p.tap(s)
    def snap(name):
        Path('docs/review').mkdir(exist_ok=True)
        p.wait_for_timeout(650)
        p.screenshot(path='docs/review/v6-'+name+'.jpg',quality=94)
    def enter_code():
        code=p.text_content('.sequence')[:5]
        for digit in code:
            p.get_by_role('button',name=digit,exact=True).tap()
        p.get_by_role('button',name='確定').tap()
        p.wait_for_selector('#task.ok')
    count(29)
    snap('hub390')
    tap('#audio')
    tap('[data-filter=normal]'); count(25)
    tap('[data-filter=repair]'); count(4)
    tap('[data-type=code]')
    tap('[data-id="11"]')
    assert p.inner_text('#miss')=='ミス 1'
    enter_code()
    p.wait_for_selector('#record')
    assert '復習に追加' in p.inner_text('#record')
    tap('#list'); p.wait_for_selector('#hub')
    p.reload()
    assert p.get_attribute('#audio','aria-pressed')=='false'
    tap('#audio')
    tap('[data-filter=new]'); count(28)
    tap('[data-filter=review]'); count(1)
    tap('[data-type=code]')
    enter_code()
    snap('clear')
    assert '通算 2 回' in p.inner_text('#record')
    tap('#again')
    assert not p.is_visible('#result')
    p.go_back()
    p.wait_for_selector('#hub'); count(0)
    tap('[data-filter=all]'); count(29)
    assert p.inner_text('#count')=='1'
    print('PASS title, filters, records, mute, review, retry, browser back')

    # First validate a random draw, then seed the shuffle for reproducible touch input.
    tap('#run')
    assert p.evaluate('queue.length===5 && new Set(queue).size===5')
    tap('#list'); p.wait_for_selector('#hub')
    p.evaluate("""()=>{
        const original=shuffle;
        shuffle=a=>a.length===29?['code','numbers','wires','chart','hand']:original(a)
    }""")
    tap('#run')
    tap('[data-id="11"]')
    tap('#reset')
    assert p.inner_text('#miss')=='ミス 1'
    enter_code()
    tap('#next')
    goal=int(p.inner_text('.sum').split('/')[1].split()[0])
    combo=next(c for c in itertools.combinations(range(1,9),3) if sum(c)==goal)
    for n in combo:
        p.get_by_role('button',name='＋'+str(n)).tap()
    tap('#next')
    labels=p.locator('.keys button').all_text_contents()
    for i in range(5):
        tap(f'[data-id="{i}"]')
        tap(f'[data-id="{labels.index(labels[i],5)}"]')
    tap('#next')
    p.wait_for_timeout(350)
    r=p.locator('.panelPad').bounding_box()
    def move(x,y):
        p.mouse.move(r['x']+x*r['width']/400,r['y']+y*r['height']/200)
    v=p.evaluate('current.variant')
    move(31,100);p.mouse.down()
    for point in [(112,44),(210,150),(304,50),(367,102)]:
        move(point[0]+[0,0,13,13,-12][v],200-point[1] if v%2 else point[1])
    p.mouse.up()
    tap('#next')
    for digit in ['','13','31','213','321'][p.evaluate('current.variant')]:
        p.get_by_role('button',name=digit,exact=True).tap()
    p.locator('.keys button').tap(timeout=4000)
    p.locator('.keys button').hover()
    p.mouse.down()
    p.wait_for_selector('#task.ok')
    p.mouse.up()
    tap('#next')
    assert p.locator('#score>div').count()==5
    assert 'ミス 1' in p.inner_text('#total'),p.inner_text('#total')
    snap('summary')
    tap('#rerun')
    assert p.is_visible('.machine[data-unit=code]') and p.inner_text('#miss')=='ミス 0'
    tap('#list'); p.wait_for_selector('#hub')
    p.goto(base+'practice.html#chart')
    p.wait_for_selector('.machine[data-unit=chart]')
    assert p.evaluate('micCalls')==0 and not errors,errors
    print('PASS shuffle, full five-stage course, summary, rematch, deep link, no mic request')
