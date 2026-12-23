"""Real Chromium multitouch, using the browser's native touch dispatch."""
from playwright.sync_api import sync_playwright
import os
import json
url = "http://127.0.0.1:8773/games/stormwalker/"
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width,height in [(360,800),(800,360),(320,568),(412,915)]:
        page = browser.new_page(viewport=dict(width=width,height=height),has_touch=True,is_mobile=True)
        errors = []
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        page.set_default_timeout(5000)
        page.goto(url)
        page.wait_for_function("last>0")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert page.locator("canvas").bounding_box()['height']>170
        session = page.context.new_cdp_session(page)
        def point(selector,i,dx=0,dy=0):
            box = page.locator(selector).bounding_box()
            return dict(id=i,x=box['x']+box['width']*(.5+dx),y=box['y']+box['height']*(.5+dy))
        def send(kind,*points):
            session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(points)))
        stick = point('#stick',1,.34)
        sprint = point('#dash',2)
        attack = point('#hit',3)
        send('Start',stick)
        page.wait_for_function('m===1 && d===2')
        send('Start',stick,sprint)
        page.wait_for_function('m===2 && sprintHeld')
        send('Start',stick,sprint,attack)
        page.wait_for_function('strike!==null')
        send('End')
        page.wait_for_function('!keys.size && !sprintHeld && !strike && !m')
        send('Start',point('#stick',4,0,-.32))
        page.wait_for_function('m===1 && d===3')
        send('Cancel')
        page.wait_for_function('!keys.size && !m')
        page.tap('#padTune')
        page.locator('#edit').tap()
        assert page.locator('#panel').is_visible()
        page.tap('#closePanel')
        assert page.locator('#saveTune').is_visible()
        assert page.evaluate("document.querySelector('#tuneDrawer').scrollWidth<=document.querySelector('#tuneDrawer').clientWidth+1")
        page.tap('#padTune')
        assert not errors,errors
        print('Touch passed',width,height)
        page.close()
    page = browser.new_page()
    page.set_default_timeout(5000)
    page.goto(url)
    page.wait_for_function("document.querySelector('#publishTune').hasAttribute('href')")
    page.click('#saveTune')
    page.click('#localTune')
    assert page.evaluate("JSON.parse(localStorage.getItem(storageKey)).frames===3")
    page.route('**/defaults.json',lambda route:route.fulfill(json=dict(revision=1,settings=dict(
        frames=7,distance=3.25,radius=2,rockMaxHits=8,curve=[0,.2,.7,1],mode='Custom'))))
    page.reload()
    page.wait_for_function("settings().frames===7 && settings().rockMaxHits===8")
    page.click('#saveTune')
    from urllib.parse import urlparse,parse_qs
    link=urlparse(page.get_attribute('#publishTune','href'))
    assert link.netloc=='github.com' and link.path=='/DanRavouna/Welcome/issues/new'
    args=parse_qs(link.query)
    assert args['title']==['Stormwalker: publish defaults']
    request=json.loads(args['body'][0])
    assert request==dict(revision=1,settings=page.evaluate('settings()'))
    page.click('#restoreTune')
    assert page.evaluate('settings().frames===3')
    page.click('#saveTune')
    page.click('#resetTune')
    assert page.evaluate('settings().frames===7')
    print('Shared defaults, confirmation link, local recovery passed')
    browser.close()
