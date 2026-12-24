"""Exercise both rooms and finish the kitchen entirely with pointer gestures."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from test_room import state as living

def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('cleaner.kitchen.1'))")

def project(x,y,z):
    return round(680+47.637*x-37.74*z),round(483.896+18.589*x+23.463*z-52.892*y)

# Number, pickup height, drop point in world space at the default camera.
categories=[
    (5,.19,(-2.646,3.799,-3.317)),(6,.07,(-3.876,1.908,1.4305)),
    (6,.095,(-3.573,.781,-.434)),(6,.06,(-.565,1.17,-2.341)),
    (3,.06,(-5.046,2.904,3.34)),(3,.21,(1.624,2.72,-3.317)),(24,.19,(4.02,2.04,-2.749)),
    (4,.23,(-.511,2.72,-3.317)),(6,.19,(-3.847,2.037,3.254)),
    (6,.18,(-3.847,2.037,-2.303)),(7,.094,(1.682,.792,-2.763)),
    (5,.21,(1.624,3.799,-3.317)),
    (4,.3,(-.511,3.799,-3.317))
]

def play(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    assert page.is_visible('#lobby') and not page.is_visible('#room')
    assert not living(page) and not state(page)
    page.click('#house')
    page.click('#kitchen')
    rows=state(page)['items']
    assert len(rows)==85 and len(state(page)['tasks'])==12
    assert page.locator('.tool:visible').count()==4
    page.keyboard.press('5')
    assert page.locator('.tool').first.get_attribute('aria-pressed')=='true'
    assert 'Полить' not in page.locator('#tasks').text_content()
    assert page.inner_text('#percent')=='0%'
    names=['cups','plates','clean','cutlery','knives','pots','fridge','jars','fruit','veg','pans','spices','grains']
    targets=[name for name,(n,_,_) in zip(names,categories) for _ in range(n)]
    misplaced=[(i,row[5].split(':')[1]) for i,row in enumerate(rows) if row[5].startswith('shelf:')]
    assert len(misplaced)==12 and all(targets[i]!=key for i,key in misplaced)
    for key in ['cups','grains','spices','jars']:
        assert sum(place==key for _,place in misplaced)==3
    assert sum(r[5]=='table' for r in rows)>=12
    poses={r[6] for r in rows if r[5]=='floor'}
    assert 4 in poses and poses.intersection({1,2,3})
    assert len(categories)==13 and sum(r[0] for r in categories)==85
    page.locator('#daylight button').last.click()
    page.click('#findItem')
    assert state(page)['timer']['searches']==1 and state(page)['timer']['ms']>=30000
    page.click('#rooms')
    frozen=state(page)
    assert page.is_visible('#living')
    page.click('#living')
    assert page.locator('.tool:visible').count()==5
    assert living(page)['timer']['phase']=='ready' and not living(page)['evening']
    page.click('#findItem')
    page.click('#rooms')
    other=living(page)
    assert state(page)==frozen
    page.click('#house')
    page.click('#kitchen')
    assert state(page)['evening'] and state(page)['found']==0
    assert state(page)['timer']['ms']-frozen['timer']['ms']<750
    page.locator('#daylight button').first.click()
    rack,pots,fridge=[project(*categories[i][2]) for i in (4,5,6)]
    mouse=page.mouse
    def drag(i,h,dest):
        x,z,_,y,s,*_=rows[i]
        mouse.move(*project(x,y+h*s,z))
        mouse.down()
        assert page.is_visible('#cursor.held'),(i,rows[i],errors)
        mouse.move(*dest,steps=2)
        mouse.up()
    open_handle=project(-.565,1.025,-1.722)
    closed_handle=project(-.565,1.025,-2.622)
    def toggle(target):
        mouse.click(*target)
        page.wait_for_timeout(540)
    assert state(page)['furniture']==dict(drawer=True,rackDoor=False)
    toggle(open_handle)
    toggle(project(-3.702,1.04,.803))
    assert state(page)['furniture']==dict(drawer=False,rackDoor=True)
    drag(17,.06,closed_handle)
    assert state(page)['items'][17]==rows[17] and not state(page)['furniture']['drawer']
    page.reload()
    page.click('#house')
    page.click('#kitchen')
    page.wait_for_selector('#lobby',state='hidden')
    assert state(page)['furniture']==dict(drawer=False,rackDoor=True)
    toggle(project(-2.963,.767,.578))
    toggle(closed_handle)
    assert state(page)['furniture']==dict(drawer=True,rackDoor=False)
    print('Drainer cabinet, independent drawer, blocked drop and reload passed.')
    mouse.click(*fridge)
    assert not state(page)['opened']
    page.wait_for_timeout(680)
    drag(29,.21,fridge)
    assert state(page)['items'][29]==rows[29] and not state(page)['opened']
    mouse.click(*fridge)
    page.wait_for_timeout(680)
    assert state(page)['opened']
    assert state(page)['timer']['mistakes']==0
    for i,h,wrong in [(23,.06,pots),(26,.21,fridge),(27,.21,rack)]:
        drag(i,h,wrong)
        assert state(page)['items'][i]==rows[i]
    page.wait_for_timeout(500)
    assert state(page)['timer']['mistakes']==3 and state(page)['timer']['ms']>=51000
    assert '+00:51' in page.inner_text('#penalty') and page.inner_text('#mistakes').endswith('3')
    print('Menu, independent timers, hint penalty, lighting and fridge passed.')
    i=0
    for count,height,dest in categories:
        for _ in range(count):
            drag(i,height,project(*dest))
            assert isinstance(state(page)['items'][i],int),(i,rows[i],project(*dest),errors)
            i+=1
        if i==23:
            toggle(open_handle)
            assert not state(page)['furniture']['drawer']
            assert state(page)['items'][17:23]==[5]*6
            toggle(closed_handle)
            assert state(page)['furniture']['drawer']
        if i==53:
            saved=state(page)
            page.reload()
            page.click('#house')
            page.click('#kitchen')
            assert state(page)['items']==saved['items']
            assert state(page)['timer']['searches']==1
            assert state(page)['timer']['mistakes']==3
    assert state(page)['timer']['mistakes']==3
    assert page.is_visible('#timer.done') and 'Осталась уборка' in page.inner_text('#findItem')
    assert page.evaluate("!!localStorage.getItem('cleaner.best.kitchen.85')")
    assert not page.evaluate("localStorage.getItem('cleaner.best.64')")
    print('All 85 kitchen items and 13 destinations passed.')
    for tool,points in [
        (1,[(-2.4,0,-1.59),(2.29,0,-1.75),(4.55,0,-.05),(-2.19,0,3.39),(.55,0,3.3)]),
        (2,[(-5.07,3.549,.887),(-5.07,2.511,-.745),(.383,1.468,-3.267)]),
        (3,[(-1.25,.066,.54),(.04,.066,.06),(-1.9,.066,.7)])]:
        page.locator('.tool').nth(tool).click()
        # A floor stain gives way only after three passes.
        for point in points*(3 if tool==1 else 1):
            mouse.click(*project(*point))
            page.wait_for_selector(f'.action-effect .tool-{tool}',timeout=2500)
            page.wait_for_selector('.action-effect',state='detached',timeout=3500)
    # The rest of the floor is mopped by hand, row after row.
    page.locator('.tool').nth(1).click()
    assert page.inner_text('#percent')!='100%'
    mouse.move(*project(-2,0,3))
    mouse.down()
    for row in range(14):
        z=-2.5+row*.5
        for step in range(36):
            x=-3.6+(step if row%2==0 else 35-step)*.25
            mouse.move(*project(x,0,z))
            page.wait_for_timeout(40)
        if page.locator('dialog[open]').count():break
    mouse.up()
    page.wait_for_selector('dialog[open]',timeout=3500)
    assert page.inner_text('#percent')=='100%'
    assert '+00:51' in page.inner_text('dialog')
    page.click('#cancel')
    assert living(page)==other
    page.click('#house')
    page.click('#kitchen')
    assert page.inner_text('#percent')=='100%'
    page.locator('#actions button').last.click()
    page.click('#ok')
    page.wait_for_selector('#room')
    assert state(page)['items']!=rows and state(page)['timer']['searches']==0
    assert state(page)['timer']['mistakes']==0 and not page.is_visible('#penalty')
    assert living(page)==other and page.inner_text('#percent')=='0%'
    assert not errors,errors
    print('All 11 cleaning tasks, victory, reset and living room preservation passed.')

def legacy(page):
    page.goto(Path('index.html').resolve().as_uri())
    page.click('#house')
    page.click('#kitchen')
    data=state(page)
    data.update(version=6,items=[None]*65,found=62)
    data['tasks']=data['tasks'][:11]
    # Finished categories, retired products and an active search in an older kitchen.
    for i in (0,5,26,47,48,52,57,61):
        data['items'][i]=1
    data['tasks'][2]=True
    data['timer'].update(ms=36000,phase='running',searches=1)
    def load():
        page.click('#rooms')
        page.evaluate("v=>localStorage.setItem('cleaner.kitchen.1',JSON.stringify(v))",data)
        page.reload()
        page.click('#house')
        page.click('#kitchen')
        return state(page)
    saved=load()
    assert saved['version']==7 and saved['found']==82 and saved['tasks'][2]
    assert saved['timer']['searches']==1 and saved['timer']['ms']>=36000
    assert [i for i,v in enumerate(saved['items']) if isinstance(v,int)]==[0,5,26,68,76,81]
    data['items']=[1]*65
    data['timer']['phase']='done'
    items=load()['items']
    # The foods added since then start out loose.
    assert [i for i,v in enumerate(items) if not isinstance(v,int)]==list(range(32,53))
    print('Partial and completed kitchen saves upgraded.')

def touch(page):
    page.goto(Path('index.html').resolve().as_uri())
    page.tap('#house')
    page.tap('#kitchen')
    page.tap('#findItem')
    page.wait_for_selector('#locator')
    box=page.locator('#locator').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    px,py=project(*categories[0][2])
    tx,ty=195+(px-680)*.41009,442.093+(py-483.896)*.41009
    session=page.context.new_cdp_session(page)
    for event,points in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':tx,'y':ty}]),('touchEnd',[])]:
        session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
    assert isinstance(state(page)['items'][0],int)
    page.tap('#rooms')
    assert page.is_visible('#lobby') and page.is_visible('#kitchen')
    page.tap('#kitchen')
    assert page.inner_text('#percent')=='1%'
    print('Touch selection, kitchen drag and resume passed.')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        play(browser.new_page(viewport={'width':1360,'height':852}))
        touch(browser.new_page(viewport={'width':390,'height':844},has_touch=True))
        legacy(browser.new_page(viewport={'width':1360,'height':852}))
        browser.close()
