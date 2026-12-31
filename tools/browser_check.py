"""Visual smoke test. Requires Playwright for Python with Chrome installed."""
import hashlib
from pathlib import Path
import sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
site = root/'docs'
shot = root/'.local'
shot.mkdir(exist_ok=True)
live = '--live' in sys.argv
base = 'https://cosmiksoul.github.io/singularity-2027/' if live else 'http://127.0.0.1:48727/'
mode = 'pub' if live else 'local'
errors = []


def local(route):
    path = (site/(urlparse(route.request.url).path.strip('/') or 'index.html')).resolve()
    if site not in path.parents or not path.is_file():
        route.fulfill(status=404, body='missing')
    else:
        route.fulfill(path=path, content_type='text/javascript' if path.suffix=='.mjs' else None)


def open_page(browser, w, h):
    p = browser.new_page(viewport=dict(width=w,height=h), reduced_motion='reduce',
                         has_touch=w<500, is_mobile=w<500)
    p.set_default_timeout(10000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('requestfailed',lambda r: errors.append([r.url,r.failure]))
    p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    if not live:
        p.route('**/*',local)
    return p


def check_viewports(browser):
    # Browser content area after tabs, bookmarks and taskbar, in CSS pixels.
    sizes=[(1912,869),(1530,695),(1275,579),(1366,600),(1280,720),(1024,500),
           (1440,900),(943,880),(768,620),(390,844),(375,812),(320,640),(320,568)]
    p=open_page(browser,*sizes[0])
    assert p.goto(base,wait_until='networkidle').status==200
    p.evaluate('document.fonts.ready')
    for w,h in sizes:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate('window.scrollTo(0,0)')
        p.wait_for_selector('header:not(.scrolled)')
        bounds=p.evaluate("""() => {
            const box=s=>document.querySelector(s).getBoundingClientRect()
            return [box('.eyebrow').top-box('header').bottom,
                    innerHeight-box('#start').bottom,
                    document.documentElement.scrollWidth-innerWidth]
        }""")
        gap,space,overflow=bounds
        assert gap>=6 and space>=12 and overflow<=1,(w,h,bounds)
        if w in (1912,1275):
            p.screenshot(path=shot/f'{mode}-{w}-cover.png')
        p.locator('#future figure').evaluate("e=>e.scrollIntoView({block:'center'})")
        p.wait_for_selector('header.scrolled')
        assert p.locator('#future figure').evaluate("""e=>{
            const r=e.getBoundingClientRect()
            return r.top>=document.querySelector('header').getBoundingClientRect().bottom
                   && r.bottom<=innerHeight
        }"""),(w,h)
    assert not errors,errors
    print(mode, len(sizes), 'cover and scenario layouts passed',flush=True)
    p.close()


def check_page(p, w, h):
    def snap(name):
        p.screenshot(path=shot/f'{mode}-{w}-{name}.png')
    def click(selector):
        p.locator(selector).click()
    def visible(selector):
        p.wait_for_selector(selector, state='visible')
    def at_anchor(selector):
        p.wait_for_function("""s => {
           const y=document.querySelector(s).getBoundingClientRect().top
           return y>=document.querySelector('header').getBoundingClientRect().bottom-1
              && y<=innerHeight*.42
        }""",arg=selector)
    assert p.goto(base+'#pulse',wait_until='networkidle').status == 200
    p.evaluate('document.fonts.ready')
    at_anchor('#pulse')
    assert p.locator('#story .chapter').count()==5
    assert p.locator('#contents h3').count()==5
    assert p.locator('#contents .jump').count()==18
    assert p.locator('.timeline li').count()==8
    assert p.locator('#story figure canvas').count()==15
    headline=p.locator('#question').text_content()
    assert p.title().startswith(headline)
    assert p.locator('meta[property="og:title"]').get_attribute('content')==headline
    assert p.locator('meta[name="twitter:title"]').get_attribute('content')==headline
    preview=p.locator('meta[property="og:image"]').get_attribute('content')
    assert urlparse(preview).path.endswith('assets/share.jpg')
    assert preview.endswith(p.locator('#sharing img').get_attribute('src'))
    assert p.locator('#sharing img').get_attribute('alt')==headline
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),w
    assert p.evaluate('document.documentElement.scrollHeight > innerHeight*8')
    click('.brand')
    assert p.evaluate('scrollY')<=1
    snap('cover')
    click('#start')
    at_anchor('#year')
    snap('year')
    click('.timeline li:has(time[datetime="2026-05"]) .noteref')
    visible('#erdos')
    assert p.locator('.geometry').bounding_box()['width']>200
    assert '1,0001' in p.locator('#erdos').inner_text()
    p.keyboard.press('Escape')
    assert p.locator('.noteref').evaluate('e=>document.activeElement===e')
    click('#chapters')
    snap('ledger')
    click('#contents [href="#math"]')
    at_anchor('#math')
    assert not p.locator('dialog[open]').count()
    for passage in p.locator('.passage').all():
        name=passage.get_attribute('id')
        figure=passage.locator('figure')
        figure.evaluate("e=>e.scrollIntoView({block:'center'})")
        p.wait_for_function("""id=>{
            const c=document.querySelector('#'+id+' canvas')
            return c.height>150 && c.width>=245 &&
              c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0)
        }""",arg=name)
        assert figure.evaluate("""e=>e.scrollWidth<=e.clientWidth+1 &&
            e.getBoundingClientRect().bottom<=innerHeight+1"""),(name,w,figure.bounding_box())
        if name in ['pulse','basket','loop','compute','math','errors','breach','limit','work','check','forecast','future','zoom']:
            snap(name)
        if name in ('math','check'):
            toggle=p.locator('#solveMath' if name=='math' else '#showActual')
            answer=p.locator('#'+toggle.get_attribute('aria-controls'))
            canvas=figure.locator('canvas')
            assert toggle.get_attribute('aria-expanded')=='false' and not answer.is_visible()
            canvas.evaluate('e=>window.beforeReveal=e.toDataURL()')
            toggle.press('Enter')
            assert toggle.get_attribute('aria-expanded')=='true' and answer.is_visible()
            p.wait_for_function('s=>document.querySelector(s).toDataURL()!==window.beforeReveal',arg='#'+name+' canvas')
            snap(name+'-answer')
            toggle.press('Space')
            assert toggle.get_attribute('aria-expanded')=='false' and not answer.is_visible()
            p.wait_for_function('s=>document.querySelector(s).toDataURL()===window.beforeReveal',arg='#'+name+' canvas')
        button=passage.locator('[data-method]')
        if w in [390,943] and button.count():
            key=button.get_attribute('data-method')
            button.click()
            visible('#method')
            assert 40<p.locator('#'+key).bounding_box()['y']<h*.48,(key,w,p.locator('#'+key).bounding_box())
            assert p.locator('#details').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(key,w)
            if name=='basket':
                assert p.locator('#mix output').inner_text()=='19,9%'
                snap('groups')
                click('#mix label:first-of-type')
                assert p.locator('#mix output').inner_text()=='13,1%'
                click('#mix button')
                assert p.locator('#mix output').inner_text()=='19,9%'
            click('#method .close')
    for i,expected in [(2,'≈ 48 ч'),(0,'≈ 3 ч'),(1,'≈ 12 ч')]:
        click(f'[data-speed="{i}"]')
        assert p.locator('#result').inner_text()==expected
    click('#outlook')
    at_anchor('#predictions')
    snap('forecasts')
    for a in p.locator('#bets a').all():
        dest=a.get_attribute('href')
        a.click()
        at_anchor(dest)
    click('#bets a[href="#bet-power"]')
    p.locator('#build').focus()
    for key,val in [('Home','19,7'),('End','39,2')]:
        p.keyboard.press(key)
        assert p.locator('#capacity').inner_text()==val
    click('.info')
    p.locator('#method [href="#predictions"]').last.click()
    at_anchor('#predictions')
    assert not p.locator('dialog[open]').count()
    click('#chapters')
    click('#contents [href="#answer"]')
    p.wait_for_function("document.querySelector('#answer h2').getBoundingClientRect().top<innerHeight")
    p.keyboard.press('End')
    p.wait_for_function('Math.abs(innerHeight+scrollY-document.documentElement.scrollHeight)<2')
    click('#answer a[href="#cover"]')
    assert p.evaluate('scrollY')<=1
    if w==1440:
        click('.share')
        p.wait_for_function('document.querySelector("#sharing img").naturalWidth === 1200')
        assert p.locator('#sharing img').evaluate('el=>el.naturalHeight')==630
        click('#sharing .close')
    p.goto(base+'#predictions')
    at_anchor('#predictions')
    assert not errors,errors
    print(mode, w, h, 'passed',flush=True)


def check_assets(p):
    for asset in site.rglob('*'):
        if not asset.is_file() or asset.name.startswith('.') or asset.suffix=='.txt':
            continue
        rel=asset.relative_to(site).as_posix()
        response=p.request.get(base+rel)
        assert response.status==200,rel
        data=response.body()
        expected=asset.read_bytes()
        if asset.suffix in ('.mjs','.css','.html','.json','.svg'):
            expected=expected.replace(b'\r\n',b'\n')
            data=data.replace(b'\r\n',b'\n')
        assert hashlib.sha256(data).digest()==hashlib.sha256(expected).digest(),rel
        print(rel, 'matches',flush=True)


def animation(browser):
    p=open_page(browser,943,880)
    p.emulate_media(reduced_motion='no-preference')
    p.goto(base+'#math',wait_until='networkidle')
    assert p.locator('#mathHint').is_visible()
    p.wait_for_selector('#mathAnswer',state='visible')
    p.locator('#zoom figure').evaluate("e=>scrollBy(0,e.getBoundingClientRect().top-innerHeight+e.clientHeight*.3)")
    canvas=p.locator('#zoom canvas')
    p.wait_for_function("document.querySelector('#zoom canvas').width>300")
    frame=canvas.evaluate('e=>e.toDataURL()')
    p.wait_for_timeout(500)
    assert canvas.evaluate('e=>e.toDataURL()')==frame
    p.locator('#zoom figure').evaluate("e=>e.scrollIntoView({block:'center'})")
    start=p.evaluate('scrollY')
    frame=canvas.evaluate('e=>e.toDataURL()')
    p.wait_for_timeout(650)
    assert canvas.evaluate('e=>e.toDataURL()')!=frame
    p.wait_for_selector('#zoom:not(.waiting)',timeout=20000)
    assert p.evaluate('scrollY')==start
    end=canvas.evaluate('e=>e.toDataURL()')
    p.locator('.replay').click()
    p.wait_for_timeout(370)
    assert canvas.evaluate('e=>e.toDataURL()')!=end
    p.mouse.wheel(0,431)
    p.wait_for_function('y=>scrollY>y+50',arg=start)
    assert not errors,errors
    print('Charts animate, replay and leave scrolling to the reader',flush=True)
    p.close()


if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    with sync_playwright() as ps:
        browser=ps.chromium.launch(channel='chrome',headless=True)
        check_viewports(browser)
        for width,height in [(943,880),(390,844),(1440,900),(320,640)]:
            page=open_page(browser,width,height)
            if live and width==943:
                check_assets(page)
            check_page(page,width,height)
            page.close()
        animation(browser)
        browser.close()
