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
    (4,.23,(-.511,2.72,-3.317)),(6,.19,(3.545,.77,-2.13)),
    (6,.18,(4.495,.77,-2.13)),(7,.094,(1.682,.792,-2.763)),
    (5,.21,(1.624,3.799,-3.317)),
    (4,.3,(-.511,3.799,-3.317)),(5,.03,(-4.94,1.86,3.3)),(5,.05,(4.02,2.04,-2.749))
]

# Dishes are collected in the tub and washed in the sink before they are put away.
DISHES=['plates','cutlery','knives','pots','pans','boards']

def tub():
    return project(-4.51,1.6,-1.88)

def sink(h):
    return project(-4.46,1.36+h*.9,-.434)

def drag_to(page,start,end):
    page.mouse.move(*start)
    page.mouse.down()
    assert page.is_visible('#cursor.held'),(start,end)
    page.mouse.move(*end,steps=2)
    page.mouse.up()

def take_next(page):
    page.mouse.click(*tub())
    page.wait_for_timeout(500)

def rub(page,h,i):
    """Washes thing i with the sponge; it moves to the clean tray by itself."""
    page.keyboard.press('5')
    page.wait_for_timeout(500)
    page.mouse.move(*sink(h))
    page.mouse.down()
    page.wait_for_function(f"JSON.parse(localStorage.getItem('cleaner.kitchen.1')).items[{i}][5]=='ready'",timeout=30000)
    page.mouse.up()
    page.wait_for_timeout(500)
    page.keyboard.press('1')

def ready_at(page,i,h):
    x,z,_,y,s,_,pose=state(page)['items'][i]
    return project(x,y+(.38 if pose==1 else h)*s,z)

def open_kitchen(page):
    page.click('#house')
    page.click('#kitchen')
    page.wait_for_selector('#lobby',state='hidden')

def play(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    assert page.is_visible('#lobby') and not page.is_visible('#room')
    assert not living(page) and not state(page)
    page.click('#house')
    page.click('#kitchen')
    rows=state(page)['items']
    assert len(rows)==95 and len(state(page)['tasks'])==12
    assert page.locator('.tool:visible').count()==5
    page.keyboard.press('6')
    assert page.locator('.tool').first.get_attribute('aria-pressed')=='true'
    assert 'Полить' not in page.locator('#tasks').text_content()
    assert page.inner_text('#percent')=='0%'
    names=['cups','plates','clean','cutlery','knives','pots','fridge','jars','fruit','veg','pans','spices','grains','boards','fridge']
    targets=[name for name,(n,_,_) in zip(names,categories) for _ in range(n)]
    misplaced=[(i,row[5].split(':')[1]) for i,row in enumerate(rows) if row[5].startswith('shelf:')]
    assert len(misplaced)==12 and all(targets[i]!=key for i,key in misplaced)
    for key in ['cups','grains','spices','jars']:
        assert sum(place==key for _,place in misplaced)==3
    assert sum(r[5]=='table' for r in rows)>=12
    # Food from the fridge never starts on the floor; fruit and vegetables may.
    food=range(29,53)
    assert all(rows[i][5]!='floor' for i in food)
    poses={r[6] for r in rows if r[5]=='floor'}
    assert 4 in poses and poses.intersection({1,2,3})
    assert len(categories)==15 and sum(r[0] for r in categories)==95
    page.locator('#daylight button').last.click()
    page.click('#findItem')
    assert state(page)['timer']['searches']==1 and state(page)['timer']['ms']>=10000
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
    assert state(page)['furniture']==dict(drawer=True,rackDoor=False,fruitDrawer=False,vegDrawer=False)
    toggle(open_handle)
    toggle(project(-3.702,1.04,.803))
    assert state(page)['furniture']==dict(drawer=False,rackDoor=True,fruitDrawer=False,vegDrawer=False)
    drag(17,.06,closed_handle)
    assert state(page)['items'][17]==rows[17] and not state(page)['furniture']['drawer']
    page.reload()
    page.click('#house')
    page.click('#kitchen')
    page.wait_for_selector('#lobby',state='hidden')
    assert state(page)['furniture']==dict(drawer=False,rackDoor=True,fruitDrawer=False,vegDrawer=False)
    toggle(project(-2.963,.767,.578))
    toggle(closed_handle)
    assert state(page)['furniture']==dict(drawer=True,rackDoor=False,fruitDrawer=False,vegDrawer=False)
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
    # The two drawers at the bottom of the fridge are pulled out by a tap.
    for x in (3.545,4.495):
        toggle(project(x,.6,-2.96))
    assert state(page)['furniture']['fruitDrawer'] and state(page)['furniture']['vegDrawer']
    for i,h,wrong in [(23,.06,pots),(26,.21,fridge),(27,.21,rack)]:
        drag(i,h,wrong)
        assert state(page)['items'][i]==rows[i]
    page.wait_for_timeout(500)
    assert state(page)['timer']['mistakes']==3 and state(page)['timer']['ms']>=16000
    assert '+00:16' in page.inner_text('#penalty') and page.inner_text('#mistakes').endswith('3')
    print('Menu, independent timers, hint penalty, lighting and fridge passed.')
    i=0
    for name,(count,height,dest) in zip(names,categories):
        for _ in range(count):
            if name in DISHES:
                drag(i,height,tub())
                rub(page,height,i)
                drag_to(page,ready_at(page,i,height),project(*dest))
            else:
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
    print('All 95 kitchen items and 15 groups passed.')
    for tool,points in [
        (1,[(-2.4,0,-1.59),(2.29,0,-1.75),(4.55,0,-.05),(-2.19,0,3.39),(.55,0,3.3)]),
        (2,[(-5.07,3.549,.887),(-5.07,2.511,-.745)]),
        (3,[(-1.25,.066,.54),(.04,.066,.06),(-1.9,.066,.7)])]:
        page.locator('.tool').nth(tool).click()
        # A floor stain gives way only after three passes.
        for point in points*(3 if tool==1 else 1):
            mouse.click(*project(*point))
            page.wait_for_selector(f'.action-effect .tool-{tool}',timeout=2500)
            page.wait_for_selector('.action-effect',state='detached',timeout=3500)
    # The worktops are wiped by hand all over.
    page.locator('.tool').nth(2).click()
    for _ in range(4):
        for x0,x1,z0,z1 in [(-1.69,2.81,-4.22,-2.8),(-4.88,-3.78,2.37,4.15),(-3.87,-3.87,-4.22,2.37),
            (-5.1,-5.1,-1.38,2.37),(-4.47,-4.47,-1.3,-1.2),(-4.47,-4.47,.35,.45)]:
            nx,nz=max(1,round((x1-x0)/.25)),max(1,round((z1-z0)/.25))
            mouse.move(*project((x0+x1)/2,1.463,(z0+z1)/2))
            mouse.down()
            for a in range(nx+1):
                for b in range(nz+1):
                    z=z0+(z1-z0)*(b if a%2==0 else nz-b)/nz
                    mouse.move(*project(x0+(x1-x0)*a/nx,1.463,z))
                    page.wait_for_timeout(70)
            mouse.up()
        if state(page)['tasks'][8]:break
    assert state(page)['tasks'][8]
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
        if state(page)['tasks'][11]:break
    mouse.up()
    # Everything is clean, yet the kitchen is not done while the fridge stands open.
    assert state(page)['tasks'][11] and page.inner_text('#percent')!='100%'
    page.locator('.tool').nth(0).click()
    mouse.click(*fridge)
    page.wait_for_selector('dialog[open]',timeout=3500)
    assert page.inner_text('#percent')=='100%'
    assert '+00:16' in page.inner_text('dialog')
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
    del data['dishes']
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
    assert saved['dishes']=={'tub':[],'sink':-1,'clean':False,'ready':[]}
    assert saved['timer']['searches']==1 and saved['timer']['ms']>=36000
    assert [i for i,v in enumerate(saved['items']) if isinstance(v,int)]==[0,5,26,68,76,81]
    data['items']=[1]*65
    data['timer']['phase']='done'
    items=load()['items']
    # The foods added since then start out loose.
    assert [i for i,v in enumerate(items) if not isinstance(v,int)]==[*range(32,53),*range(85,95)]
    print('Partial and completed kitchen saves upgraded.')

def washing(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    open_kitchen(page)
    rows=state(page)['items']
    def collect(i,h):
        x,z,_,y,s,*_=rows[i]
        drag_to(page,project(x,y+h*s,z),tub())
        page.wait_for_timeout(500)
    collect(5,.07)
    collect(6,.07)
    assert state(page)['dishes']=={'tub':[5,6],'sink':-1,'clean':False,'ready':[]}
    take_next(page)
    busy={'tub':[5],'sink':6,'clean':False,'ready':[]}
    assert state(page)['dishes']==busy
    take_next(page)
    assert state(page)['dishes']==busy
    page.reload()
    open_kitchen(page)
    assert state(page)['dishes']==busy
    # A bare hand does not wash.
    page.mouse.move(*sink(.07))
    page.mouse.down()
    page.wait_for_timeout(2600)
    page.mouse.up()
    assert state(page)['dishes']==busy
    # Escape in the middle of washing keeps what is already done.
    page.keyboard.press('5')
    page.mouse.move(*sink(.07))
    page.mouse.down()
    page.wait_for_timeout(700)
    page.keyboard.press('Escape')
    page.mouse.up()
    assert state(page)['dishes']==busy
    # The washed plate goes to the tray and the next one comes to the sink.
    rub(page,.07,6)
    assert state(page)['dishes']=={'tub':[],'sink':5,'clean':False,'ready':[6]}
    rub(page,.07,5)
    assert state(page)['dishes']=={'tub':[],'sink':-1,'clean':False,'ready':[6,5]}
    page.reload()
    open_kitchen(page)
    assert state(page)['dishes']['ready']==[6,5]
    # Dropped on the floor it returns to the tray; only the top one can be taken.
    drag_to(page,ready_at(page,5,.07),project(0,0,3))
    page.wait_for_timeout(500)
    assert state(page)['items'][5][5]=='ready'
    drag_to(page,ready_at(page,5,.07),project(*categories[1][2]))
    drag_to(page,ready_at(page,6,.07),project(*categories[1][2]))
    assert state(page)['dishes']['ready']==[] and isinstance(state(page)['items'][6],int)
    # A washed fork cannot go into a shut drawer and returns to the tray.
    collect(17,.06)
    rub(page,.06,17)
    page.mouse.click(*project(-.565,1.025,-1.722))
    page.wait_for_timeout(540)
    drag_to(page,ready_at(page,17,.06),project(-.565,1.025,-2.622))
    page.wait_for_timeout(500)
    assert state(page)['items'][17][5]=='ready'
    assert not errors,errors
    print('Tub, sink, clean tray, washing, interruption and reload passed.')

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

def reload_with(page,data):
    page.click('#rooms')
    page.evaluate("v=>localStorage.setItem('cleaner.kitchen.1',JSON.stringify(v))",data)
    page.reload()
    open_kitchen(page)

# The slot each thing belongs in, in the order of the saved game.
SLOTS=[0]*5+[8]*6+[7]*6+[5]*6+[12]*3+[3]*3+[11]*24+[1]*4+[9]*6+[10]*6+[6]*7+[4]*5+[2]*4+[13]*5+[11]*5

def finished(page,**timer):
    """Loads a kitchen with everything done but the fridge door, then shuts it."""
    data=state(page)
    data.update(items=SLOTS,tasks=[True]*len(data['tasks']),opened=True,
        counter='1'*len(data['counter']),floor='1'*len(data['floor']),
        dishes={'tub':[],'sink':-1,'clean':False,'ready':[]},
        timer=dict(dict(ms=83000,phase='done',eligible=True,record=False,searches=1,mistakes=2),**timer))
    reload_with(page,data)
    page.mouse.click(*project(4.02,2.04,-2.749))
    page.wait_for_selector('dialog.win')

def finish_screen(page):
    page.goto(Path('index.html').resolve().as_uri())
    page.evaluate("localStorage.setItem('cleaner.lang','de')")
    page.reload()
    open_kitchen(page)
    finished(page,record=True,searches=9,mistakes=99)
    page.wait_for_timeout(800)
    note=page.locator('.score small').last.bounding_box()
    button=page.locator('#ok').bounding_box()
    assert note['y']+note['height']<=button['y'],(note,button)
    print('The long note stays above the buttons.')

def runs(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    open_kitchen(page)
    history=lambda:page.evaluate("JSON.parse(localStorage.getItem('cleaner.history.kitchen'))")
    finished(page,at=1766830800000)
    first=[{'at':1766830800000,'ms':83000,'mistakes':2,'searches':1}]
    assert history()==first
    page.click('#modalRuns')
    assert page.locator('#modal tbody tr').count()==1
    assert '01:23' in page.inner_text('#modal')
    page.click('#ok')
    page.wait_for_selector('dialog.win')
    page.keyboard.press('Escape')
    # Opening and shutting the fridge again does not add the same run.
    for _ in range(2):
        page.mouse.click(*project(4.02,2.04,-2.749))
        page.wait_for_timeout(680)
    page.wait_for_selector('dialog.win')
    assert history()==first
    page.keyboard.press('Escape')
    # A kitchen finished before runs were dated is not logged as a new one.
    finished(page)
    assert history()==first
    page.keyboard.press('Escape')
    page.evaluate("localStorage.setItem('cleaner.history.kitchen','{oops')")
    page.click('#runs')
    assert 'Пока нет законченных уборок' in page.inner_text('#modal')
    assert not errors,errors
    print('Run history passed.')

def unfinished(page):
    page.goto(Path('index.html').resolve().as_uri())
    open_kitchen(page)
    page.evaluate("localStorage.setItem('cleaner.best.kitchen.85','300000')")
    row=state(page)['items'][0]
    data=state(page)
    data['items']=[row,*SLOTS[1:]]
    reload_with(page,data)
    x,z,_,y,s,*_=row
    drag_to(page,project(x,y+.19*s,z),project(*categories[0][2]))
    # Sorted but not wiped: the list still shows the record from before, not this run.
    page.click('#runs')
    assert 'Прежний рекорд 05:00' in page.inner_text('#modal')
    assert page.locator('#modal tbody tr').count()==0
    print('An unfinished run does not pose as the old record.')

def wiping(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    open_kitchen(page)
    def marks():
        page.keyboard.press('3')
        page.wait_for_function("document.querySelector('#room').dataset.wipe")
        return [int(n) for n in page.get_attribute('#room','data-wipe').split()]
    rings,patches=marks()
    assert rings>0 and patches==0
    # The surface buttons stay below the counters of the panel.
    counters=page.locator('#sortStats').bounding_box()
    assert page.locator('#choices').bounding_box()['y']>=counters['y']+counters['height']
    # With more than half wiped the rest lights up.
    data=state(page)
    cells=len(data['counter'])
    data['counter']='1'*(cells*3//4)+'0'*(cells-cells*3//4)
    reload_with(page,data)
    assert marks()[1]>0
    page.keyboard.press('1')
    page.wait_for_function("!document.querySelector('#room').dataset.wipe")
    assert not errors,errors
    print('Rings and patches passed.')

if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        finish_screen(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        runs(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        wiping(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        unfinished(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        play(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        washing(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        touch(browser.new_page(locale='ru-RU',viewport={'width':390,'height':844},has_touch=True))
        legacy(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        browser.close()
