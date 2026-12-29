"""Check item search and timing with a fresh room and one last missing toy."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from test_room import state

def check(page):
    page.goto(Path("index.html").resolve().as_uri())
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector('.tool')
    assert state(page)['timer']['searches']==0
    page.click('#findItem')
    page.wait_for_selector('#locator')
    first=state(page)
    assert first['found']==0 and first['timer']['searches']==1
    assert 10000<=first['timer']['ms']<11000
    assert '00:10' in page.inner_text('#penalty')
    page.select_option('#limit','3')
    page.click('#findItem')
    assert state(page)['found']==1
    assert state(page)['timer']['searches']==2
    assert 20000<=state(page)['timer']['ms']<25000
    for _ in range(16):
        page.click('#findItem')
    page.wait_for_selector('#timer.over')
    assert state(page)['timer']['searches']==18
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector('#locator')
    assert '03:00' in page.inner_text('#penalty')
    assert state(page)['found']==17
    page.add_init_script("""(()=>{
      if (sessionStorage.caseLoaded) return
      sessionStorage.caseLoaded='yes'
      const key='cleaner.livingRoom.1', d=JSON.parse(localStorage.getItem(key))
      d.items=[5,5,5,6,6,10,10,2,2,0,1,7,7,8,8,9,9,11,11,3,4,4,5,5,4,6,11,11,12,12,7,7,7,7,5,5,5,5,5,11,11,15,11,11,8,8,8,8,9,9,9,12,12,12,13,10,11,11,14,14,14,15,15,15]
      d.items[11]=[3.93,-3.506,.5,1.712,.65,'wardrobe',4]
      d.games=[0,1,2];d.opened=false;d.found=-1
      d.timer={ms:12000,phase:'running',eligible:true,record:false}
      d.tasks.fill(true);d.tasks[0]=false
      localStorage.setItem(key,JSON.stringify(d))
    })()""")
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector('#findItem')
    assert '63/64' in page.inner_text('#itemCount')
    page.click('#summary')
    page.locator('#tasks button').first.click()
    page.wait_for_selector('#locator')
    assert state(page)['found']==11 and state(page)['timer']['searches']==1
    assert 'Открой шкаф' in page.inner_text('#locator')
    assert not state(page)['opened']
    def point():
        box=page.locator('#locator').bounding_box()
        return box['x']+box['width']/2,box['y']+box['height']/2
    page.mouse.click(*point())
    page.wait_for_timeout(740)
    assert state(page)['opened'] and 'Мишка' in page.inner_text('#locator')
    assert state(page)['timer']['searches']==1
    page.mouse.move(*point())
    page.mouse.down()
    page.mouse.move(762,348,steps=6)
    page.mouse.up()
    page.wait_for_selector('#timer.done')
    assert 'Осталась уборка' in page.inner_text('#findItem')
    assert not page.is_visible('#locator')
    assert state(page)['items'][11]==7
    assert state(page)['timer']['searches']==1
    assert 'Уборка' in page.inner_text('#itemCount')
    page.locator('.tool').nth(1).click()
    page.mouse.click(520,532)
    page.wait_for_selector('dialog[open]')
    assert 'Штраф +00:10' in page.inner_text('dialog')
    assert state(page)['timer']['searches']==1
    print('Search, countdown, penalty persistence, last hidden toy, result breakdown passed.')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome",args=["--enable-unsafe-swiftshader"])
        check(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        browser.close()
