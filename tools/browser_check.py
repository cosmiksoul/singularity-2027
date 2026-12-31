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


def check_page(p, w, h):
    def snap(name):
        p.screenshot(path=shot/f'{mode}-{w}-{name}.png')
    def click(selector):
        p.locator(selector).click()
    def visible(selector):
        p.wait_for_selector(selector, state='visible')
    assert p.goto(base+'#pulse', wait_until='networkidle').status == 200
    visible('#pulse')
    assert p.locator('#length').inner_text()=='03:51'
    assert p.locator('#track .tick').count()==16
    assert p.locator('#contents .jump').count()==16
    assert p.locator('meta[property="og:image"]').get_attribute('content').endswith('assets/share.jpg')
    click('.brand')
    visible('#cover')
    snap('cover')
    click('#start')
    click('#toggle')
    assert p.locator('#toggle').get_attribute('aria-label')=='Продолжить показ'
    for i in range(1,16):
        scene=p.locator('section:not([hidden])')
        name=scene.get_attribute('id')
        assert p.url.endswith('#'+name)
        assert p.locator('body').get_attribute('data-chapter')==str(i)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1 && document.documentElement.scrollHeight <= innerHeight+1')
        assert p.evaluate("""() => {
          const box = s => document.querySelector(s).getBoundingClientRect()
          const copy=box('section:not([hidden]) .copy')
          return copy.top>=box('header').bottom-1 && copy.bottom<=box('nav').top+1 &&
            box('section:not([hidden]) canvas').height>=90
        }"""), (w,name)
        if name in ['pulse','basket','compute','math','errors','breach','limit','forecast','future']:
            snap(name)
        if i==15: break
        if w in [390,943]:
            key=scene.locator('.source').get_attribute('data-method')
            scene.locator('.source').click()
            visible('#method')
            assert 40<p.locator('#'+key).bounding_box()['y']<h*.48,key
            assert p.locator('#details').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            if name=='basket':
                assert p.locator('#mix output').inner_text()=='19,9%'
                snap('groups')
                click('#mix label:first-of-type')
                assert p.locator('#mix output').inner_text()=='13,1%'
                click('#mix button')
                assert p.locator('#mix output').inner_text()=='19,9%'
            click('#method .close')
        click('#next')
    for i,expected in [(2,'≈ 48 ч'),(0,'≈ 3 ч'),(1,'≈ 12 ч')]:
        click(f'[data-speed="{i}"]')
        assert p.locator('#result').inner_text()==expected
    click('#outlook')
    visible('#predictions')
    snap('forecasts')
    assert p.locator('#predictions article').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    for a in p.locator('#bets a').all():
        dest=a.get_attribute('href')
        a.click()
        assert p.locator(dest).bounding_box()['y']<h*.5
    click('#bets a[href="#bet-power"]')
    p.locator('#build').focus()
    for key,val in [('Home','19,7'),('End','39,2')]:
        p.keyboard.press(key)
        assert p.locator('#capacity').inner_text()==val
    click('#predictions .close')
    click('.info')
    p.locator('#method [aria-controls="predictions"]').last.click()
    visible('#predictions')
    click('#predictions .close')
    click('#method .close')
    click('#chapters')
    snap('ledger')
    p.locator('#contents .jump').nth(6).click()
    visible('#math')
    click('#prev')
    visible('#task')
    p.keyboard.press('End')
    visible('#future')
    click('#next')
    visible('#cover')
    if w==1440:
        click('.share')
        p.wait_for_function('document.querySelector("#sharing img").naturalWidth === 1200')
        assert p.locator('#sharing img').evaluate('el=>el.naturalHeight')==630
        click('#sharing .close')
    p.goto(base+'#predictions')
    visible('#predictions')
    click('#predictions .close')
    visible('#future')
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


def autoplay(browser):
    p=open_page(browser,943,880)
    p.emulate_media(reduced_motion='no-preference')
    # Advance only the local film's animation clock in 200 ms steps.
    p.add_init_script("""let queue=[], t=0
        window.requestAnimationFrame=cb=>queue.push(cb)
        window.advance=(steps)=>{for(let i=0;i<steps;i++){
          t+=200
          const batch=queue.splice(0)
          for(const callback of batch)callback(t)
        }}""")
    p.goto(base,wait_until='networkidle')
    p.evaluate("document.getElementById('start').click();advance(2)")
    seen=[]
    for i in range(15):
        p.evaluate("advance(28)")
        name=p.locator('section:not([hidden])').get_attribute('id')
        seen.append(name)
        if name=='future':break
        if name=='zoom':
            for j in range(3):
                p.screenshot(path=shot/f'autonew-{j}.png')
                p.evaluate('advance(30)')
        p.evaluate("""id=>{for(let i=0;i<110;i++){
          if(document.querySelector('section:not([hidden])').id!==id)break
          advance(1)
        }}""",name)
    assert seen==p.locator('main section').evaluate_all('els=>els.slice(1).map(s=>s.id)'),seen
    assert not errors,errors
    print('Full autoplay, 15 scenes after the cover passed',flush=True)
    p.close()


if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    with sync_playwright() as ps:
        browser=ps.chromium.launch(channel='chrome',headless=True)
        for width,height in [(943,880),(390,844),(1440,900),(320,640)]:
            page=open_page(browser,width,height)
            if live and width==943:
                check_assets(page)
            check_page(page,width,height)
            page.close()
        if not live:
            autoplay(browser)
        browser.close()
