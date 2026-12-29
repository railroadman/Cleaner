"""The bathroom round: 69 things, 21 places, 7 jobs. Build first, then run with Python Playwright and Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright

URL=(Path(__file__).resolve().parent/'index.html').as_uri()
SIZE=(1360,852)

# Thing number to the place it belongs.
DEST={**{n:'b-p1' for n in (1,2,3)},**{n:'b-p2' for n in (4,5,6)},**{n:'b-net' for n in (7,8,9)},10:'b-loofah',
  **{n:'b-cup' for n in (11,12,13)},14:'b-tray',15:'b-tray',**{n:'b-d1' for n in (16,17,18,19)},**{n:'b-d2' for n in (20,21,22)},23:'b-ring',
  **{n:'b-p3' for n in (24,25,26)},**{n:'b-p4' for n in (27,28,29)},30:'b-robe',31:'b-wet',32:'b-bench',33:'b-bench',34:'b-rug',
  35:'b-p5',36:'b-p5',37:'b-p5',**{n:'b-p6' for n in (38,39,40)},**{n:'b-basket' for n in (41,42,43,44)},**{n:'b-bin' for n in (45,46,47,48)},49:'b-d1',50:'b-d1',51:'b-d1',52:'b-d2',53:'b-d2',**{n:'b-basket' for n in range(54,60)},
  60:'b-loofah',61:'b-net',62:'b-p2',63:'b-p5',64:'b-tray',65:'b-tray',66:'b-d1',67:'b-dryer',68:'b-paper',69:'b-bin'}
JOB_KEYS={'mirror':'2','sink':'2','taps':'2','tub':'4','floor':'3'}

errors=[]

def fresh(browser,size=SIZE,touch=False):
    page=browser.new_page(locale='ru-RU',viewport={'width':size[0],'height':size[1]},has_touch=touch)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL)
    return page

def open_bath(page):
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    page.click('#house')
    page.click('#bath')
    page.wait_for_selector('#lobby',state='hidden',timeout=60000)
    page.wait_for_timeout(2500)
    return page

def reopen(page):
    page.reload()
    return open_bath(page)

def state(page): return page.evaluate("JSON.parse(localStorage.getItem('cleaner.bath.7'))")
def places(page): return page.evaluate("document.querySelector('#room').places()")
def item(page,n): return places(page)['items'][str(n)]
def slot(page,key): return places(page)['slots'][key]
def loose(page): return [i+1 for i,row in enumerate(state(page)['items']) if not isinstance(row,int)]
def tools(page): return sorted(page.locator('.tool:visible').all(),key=lambda b:b.bounding_box()['x'])
def key(page,name): page.keyboard.press(name)

def drag(page,start,end):
    page.mouse.move(*start);page.mouse.down();page.wait_for_timeout(40)
    page.mouse.move(*end,steps=4);page.mouse.up();page.wait_for_timeout(450)

def tap(page,at,wait=600):
    page.mouse.click(*at);page.wait_for_timeout(wait)

def control(page,name,wait=600):
    tap(page,places(page)['controls'][name],wait)

def open_drawer(page,dest):
    name='drawer-'+('top' if dest=='b-d1' else 'bottom')
    if not state(page).get('furniture',{}).get(name): tap(page,places(page)['drawers'][dest])

def put(page,n):
    dest=DEST[n]
    if dest in ('b-d1','b-d2'): open_drawer(page,dest)
    if 24<=n<=29 and n not in state(page)['bath']['folded']: tap(page,item(page,n))
    if str(n) in places(page)['items']: drag(page,item(page,n),slot(page,dest))

def put_all(page,numbers):
    # A thing hidden behind another is taken on a later turn.
    for _ in range(3):
        for n in [n for n in numbers if n in loose(page)]: put(page,n)
    left=[n for n in numbers if n in loose(page)]
    assert not left,left

def rub(page,job,passes=4,share=1):
    key(page,JOB_KEYS[job])
    for _ in range(passes):
        points=places(page)['jobs'][job]
        if not points: break
        points=points[::max(1,len(points)//60)]
        points=points[:max(1,int(len(points)*share))]
        page.mouse.move(*points[0]);page.mouse.down()
        for at in points:
            page.mouse.move(*at);page.wait_for_timeout(90)
        page.mouse.up();page.wait_for_timeout(200)
    key(page,'1')

def edge_drag(page,n,share=1,release=True):
    (x0,y0),(x1,y1)=places(page)['edges'][str(n)]
    page.mouse.move(x0,y0);page.mouse.down();page.wait_for_timeout(40)
    page.mouse.move(x0+(x1-x0)*share,y0+(y1-y0)*share,steps=6)
    if release:
        page.mouse.up();page.wait_for_timeout(600)

def wash(page):
    control(page,'washer')
    control(page,'basket',9000)

def finish_everything(page):
    put_all(page,[4,7,8,61])
    put_all(page,[n for n in range(1,70) if n!=34])
    wash(page)
    drag(page,item(page,34),slot(page,'b-bench'))
    control(page,'plug',3500)
    for job in JOB_KEYS: rub(page,job)
    put(page,34)
    page.wait_for_timeout(2500)

def test_room(browser):
    page=open_bath(fresh(browser))
    assert page.locator('.tool:visible').count()==4
    assert [b.inner_text().split('\n')[-1] for b in tools(page)]==['Рука','Салфетка','Швабра','Щётка для ванны']
    assert page.locator('#choices button').count()==0
    assert len(places(page)['slots'])==21

def test_sorting(browser):
    page=open_bath(fresh(browser))
    assert len(state(page)['items'])==69
    assert page.inner_text('#itemCount')=='Вещи 0/69' and page.inner_text('#eggCount')=='Уборка 0/7'
    put_all(page,[4,7,8,61])
    put_all(page,[n for n in range(1,70) if n!=34])
    drag(page,item(page,34),slot(page,'b-bench'))    # the mat waits for a dry floor
    rub(page,'floor')
    put_all(page,[34])
    assert page.inner_text('#itemCount')=='Вещи 69/69' and page.inner_text('#mistakes')=='Ошибки 0'

def test_mistakes(browser):
    page=open_bath(fresh(browser))
    drag(page,item(page,1),slot(page,'b-p2'))
    assert page.inner_text('#mistakes')=='Ошибки 1'
    drag(page,item(page,1),slot(page,'b-rug'))       # the floor
    drag(page,item(page,16),slot(page,'b-d2'))       # a shut drawer
    assert page.inner_text('#mistakes')=='Ошибки 1'

def test_old_save(browser):
    page=fresh(browser)
    page.evaluate("""localStorage.setItem('cleaner.bath.3','{"items":[1],"tasks":[true]}');localStorage.setItem('cleaner.best.bath.70','1000')""")
    page.reload()
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    page.click('#house')
    assert page.inner_text('#bath small')=='69 предметов'

def test_phone(browser):
    page=open_bath(fresh(browser,(360,740),True))
    assert page.locator('.tool:visible').count()==4
    for b in tools(page):
        box=b.bounding_box()
        assert box['x']>=0 and box['x']+box['width']<=360,box
    assert all(0<x<360 and 0<y<740 for x,y in places(page)['slots'].values())
    put_all(page,[18,19,46])

def test_cleaning(browser):
    page=open_bath(fresh(browser))
    rub(page,'floor')                                # the floor before the tub
    assert state(page)['tasks'][5] is False          # still wet under the mat
    drag(page,item(page,34),slot(page,'b-bench'))    # move the mat aside
    rub(page,'floor')
    assert state(page)['tasks'][5] is True
    rub(page,'sink')
    assert state(page)['tasks'][3] is False          # a brush and a pad in the basin

def test_partial_saved(browser):
    page=open_bath(fresh(browser))
    rub(page,'mirror',passes=1,share=.5)
    before=state(page)['bath']['mirror']
    assert '1' in before[0] and state(page)['tasks'][2] is False
    reopen(page)
    assert state(page)['bath']['mirror']==before

def test_wash(browser):
    page=open_bath(fresh(browser))
    control(page,'washer')
    control(page,'basket')                           # empty yet
    assert state(page)['tasks'][6] is False
    control(page,'washer')
    put_all(page,[41,42,43,44,54,55,56,57,58,59])
    control(page,'basket')                           # the door is shut
    assert state(page)['tasks'][6] is False
    control(page,'washer')
    control(page,'basket',1200)
    reopen(page)                                     # a pour cut short is not counted
    assert state(page)['tasks'][6] is False
    wash(page)
    assert state(page)['tasks'][6] is True and page.inner_text('#eggCount')=='Уборка 1/7'
    reopen(page)
    assert state(page)['tasks'][6] is True and page.inner_text('#mistakes')=='Ошибки 0'

def test_drain(browser):
    page=open_bath(fresh(browser))
    control(page,'plug')
    assert state(page)['bath']['water']==1 and not state(page)['tasks'][0]
    put_all(page,[4,7,8,61])
    control(page,'plug',3500)
    assert state(page)['bath']['water']==0 and state(page)['tasks'][0] is True
    control(page,'tapBath',8000)
    assert state(page)['bath']['water']==1           # the tap shuts itself
    control(page,'plug',3500)
    assert state(page)['tasks'][0] is True and page.inner_text('#eggCount')=='Уборка 1/7'

def test_reload_mid_drain(browser):
    page=open_bath(fresh(browser))
    put_all(page,[4,7,8,61])
    control(page,'plug',800)
    reopen(page)
    control(page,'plug',3500)
    assert state(page)['tasks'][0] is True

def test_towels(browser):
    page=open_bath(fresh(browser))
    drag(page,item(page,24),slot(page,'b-p3'))       # not folded yet
    assert page.inner_text('#itemCount')=='Вещи 0/69' and page.inner_text('#mistakes')=='Ошибки 0'
    tap(page,item(page,24))
    assert 24 in state(page)['bath']['folded']
    drag(page,item(page,24),slot(page,'b-p3'))
    assert page.inner_text('#itemCount')=='Вещи 1/69'
    edge_drag(page,27)
    assert 27 in state(page)['bath']['folded']
    reopen(page)
    assert {24,27}<=set(state(page)['bath']['folded'])

def test_fold_interrupted(browser):
    page=open_bath(fresh(browser))
    edge_drag(page,25,share=.5,release=False)
    page.keyboard.press('Escape');page.mouse.up();page.wait_for_timeout(400)
    assert 25 not in state(page)['bath']['folded'] and '25' in places(page)['edges']

def test_open_drawer_stays(browser):
    page=open_bath(fresh(browser))
    open_drawer(page,'b-d1')
    page.mouse.move(*item(page,17));page.mouse.down()
    page.mouse.move(*slot(page,'b-d1'),steps=4);page.wait_for_timeout(1300)
    furniture=state(page)['furniture']
    page.mouse.up();page.wait_for_timeout(450)
    assert furniture['drawer-top'] and not furniture.get('drawer-bottom'),furniture
    assert page.inner_text('#itemCount')=='Вещи 1/69'

def test_phone_taps(browser):
    page=open_bath(fresh(browser,(360,740),True))
    before=state(page)['items']
    page.touchscreen.tap(*places(page)['drawers']['b-d1']);page.wait_for_timeout(600)
    assert state(page)['furniture']['drawer-top']
    page.touchscreen.tap(*places(page)['controls']['plug']);page.wait_for_timeout(300)
    assert page.get_by_text('Сначала достаньте вещи из воды').count() and state(page)['items']==before

def test_rest(browser):
    # The bench and both sides of the vanity top take a thing for a while.
    for n,(x,z) in enumerate([(3.7,-1.2),(-1.625,-3.4),(.525,-3.4)]):
        page=open_bath(fresh(browser))
        drag(page,item(page,35),places(page)['rests'][n])
        row=state(page)['items'][34]
        assert abs(row[0]-x)<.4 and abs(row[1]-z)<.3 and page.inner_text('#mistakes')=='Ошибки 0',(n,row)
        page.close()

def test_full_round(browser):
    page=open_bath(fresh(browser))
    finish_everything(page)
    page.wait_for_selector('dialog[open]')
    assert page.inner_text('#percent')=='100%' and 'Ванная' in page.inner_text('dialog')
    assert page.locator('dialog[open]').count()==1
    page.get_by_role('button',name='Домой').click()
    page.reload()
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    page.click('#house')
    assert 'Готово' in page.inner_text('#bath small')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        for name,test in list(globals().items()):
            if name.startswith('test_'):
                test(browser)
                assert not errors,errors
                print('ok',name)
        browser.close()
