"""Put all 120 garage things away with pointer gestures, wash the car and clean the garage."""
from math import sin, cos
from pathlib import Path
from playwright.sync_api import sync_playwright

def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('cleaner.garage.2'))")

TOOLS=['Рука','Пылесос','Растворитель','Мойка','Губка','Тряпка']
GROUPS=['Вымыть пол','Отмыть масло','Убрать мусор','Убрать пыль','Протереть окно и верстак','Помыть машину']

def panel_tools(page):
    """The buttons on screen from left to right: number and name."""
    buttons=sorted(page.locator('.tool:visible').all(),key=lambda b:b.bounding_box()['x'])
    return [(b.locator('small').text_content(),b.inner_text().split('\n')[-1].replace('\u00ad','')) for b in buttons]

def projector(hx,hz,w=1360,h=852,top=16,bottom=125):
    yaw,pitch=.67,.515
    u=lambda x,y,z:cos(yaw)*x-sin(yaw)*z
    v=lambda x,y,z:cos(pitch)*y-sin(pitch)*(sin(yaw)*x+cos(yaw)*z)
    pts=[(x,y,z) for x in (-hx,hx) for z in (-hz,hz)
         for y in (-.59,4.84 if x<0 or z<0 else 0)]
    us,vs=[u(*p) for p in pts],[v(*p) for p in pts]
    s=min((w-30)/(max(us)-min(us)),(h-top-bottom)/(max(vs)-min(vs)))
    cx=(max(us)+min(us))/2
    cy=(max(vs)+min(vs))/2+(top-bottom)*.5/s
    return lambda x,y,z:(round(w/2+(u(x,y,z)-cx)*s),round(h/2-(v(x,y,z)-cy)*s))

project=projector(7.23,5.25)

# Section key, number of things and the middle of the section in world space.
categories=[
    ('wrench',11,(-2.95,3.75,-4.84)),('driver',8,(-3.15,2.4,-4.84)),('pliers',5,(-.9,3.75,-4.84)),
    ('hammer',4,(.85,3.75,-4.84)),('measure',5,(-1.1,2.4,-4.84)),('saw',5,(.85,2.4,-4.84)),
    ('fastener',8,(-3.15,.9,-3.33)),('socket',8,(-1.2,.9,-3.33)),('supply',7,(.75,.9,-3.33)),
    ('power',5,(-6.3,3.86,-2.35)),('bits',4,(-6.3,3.06,-2.35)),('fluid',6,(-6.3,2.26,-2.35)),
    ('part',5,(-6.3,1.46,-2.35)),('battery',4,(-6.3,.66,-2.35)),
    ('care',6,(5.2,1.4,-4.5)),('scrub',6,(5.2,.65,-4.5)),('cloth',4,(5.6,2.2,-4.84)),('wash',2,(2.85,.9,-4.6)),
    ('wheel',4,(-6.75,1.3,.8)),('tyrekit',6,(-6.55,3.15,.8)),('wear',7,(-6.75,1.9,3.6))
]
DRAWERS=(-3.15,-1.2,.75)

def enter(page):
    page.click('#garageSpot')
    page.click('#garage')
    page.wait_for_selector('#lobby',state='hidden')

def play(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("localStorage.setItem('cleaner.hints','true')")
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    enter(page)
    rows=state(page)['items']
    total=sum(n for _,n,_ in categories)
    assert len(rows)==120==total and len(state(page)['tasks'])==38
    assert page.inner_text('#percent')=='0%'
    assert [name for _,name in panel_tools(page)]==TOOLS,panel_tools(page)
    assert page.locator('.tool:visible .glove').count()==1
    targets=[at for _,n,at in categories for _ in range(n)]
    own=[key for key,n,_ in categories for _ in range(n)]
    places=[row[5] for row in rows]
    shelved=[(own[i],p.split('g-')[1]) for i,p in enumerate(places) if p.startswith('shelf:')]
    assert 18<=len(shelved)<=22 and all(a!=b for a,b in shelved),shelved
    assert places.count('counter')==8 and places.count('car')==2
    assert 86<=places.count('floor')<=94
    for x,z,_,_,_,place,_ in rows:
        if place=='floor':
            assert -5.75<=x<=6.8 and -3.6<=z<=4.8 and not (3.7<x<5.7 and -.6<z<3.2),(x,z)
    mouse=page.mouse

    def drag(i,dest,lift=.1):
        x,z,_,y,*_=state(page)['items'][i]
        mouse.move(*project(x,y+lift,z))
        mouse.down()
        page.wait_for_timeout(60)
        mouse.move(*project(*dest),steps=3)
        mouse.up()
        page.wait_for_timeout(60)

    # A wrong section costs seven seconds and returns the thing.
    batteries=[at for key,_,at in categories if key=='battery'][0]
    first=next(i for i,row in enumerate(rows) if own[i]=='wheel' and row[5]=='floor')
    drag(first,batteries)
    assert state(page)['items'][first]==rows[first]
    assert state(page)['timer']['mistakes']==1 and 2000<=state(page)['timer']['ms']<7000,state(page)['timer']

    # A closed drawer takes nothing and costs nothing.
    assert state(page)['furniture']=={'drawer-g-fastener':True,'drawer-g-socket':True,'drawer-g-supply':True}
    def handle(x,shut=False):
        # A thing on the floor may lie over one spot of the front, so try along it.
        before=state(page)['furniture']
        for dx in (0,-.55,.55):
            mouse.click(*project(x+dx,.7,-3.74 if shut else -2.84))
            page.wait_for_timeout(650)
            if state(page)['furniture']!=before:
                return
    handle(DRAWERS[0])
    assert state(page)['furniture']['drawer-g-fastener'] is False,state(page)['furniture']
    bolt=next(i for i,row in enumerate(rows) if own[i]=='fastener' and row[5]=='floor')
    drag(bolt,(DRAWERS[0],.9,-4.23))
    assert not isinstance(state(page)['items'][bolt],int)
    assert state(page)['timer']['mistakes']==1
    handle(DRAWERS[0],True)
    assert state(page)['furniture']['drawer-g-fastener'] is True

    for turn in range(8):
        rows=state(page)['items']
        loose=[i for i,row in enumerate(rows) if not isinstance(row,int)]
        if not loose:
            break
        for i in loose:
            if isinstance(state(page)['items'][i],int):
                continue
            drag(i,targets[i],.04+.07*(turn%4))
    left=[(i,own[i],state(page)['items'][i]) for i,row in enumerate(state(page)['items']) if not isinstance(row,int)]
    assert not left,left
    assert page.inner_text('#itemCount').startswith('Уборка')
    # Nothing but floor under the pointer must not break a garage without doors.
    mouse.click(*project(-2,0,2))
    assert not errors,errors

    def clean(group):
        """Pick the group in the task list and click where its marker points."""
        page.click('#summary')
        page.locator('#tasks button',has_text=group).click()
        page.wait_for_selector('#marker:not([hidden])')
        # The marker takes its place on the next frame.
        page.wait_for_timeout(150)
        x,y=page.evaluate("(()=>{const m=document.querySelector('#marker').style;return [parseFloat(m.left),parseFloat(m.top)]})()")
        mouse.click(x,y+14)
        page.wait_for_selector('.action-effect .implement',timeout=2500)
        page.wait_for_selector('.action-effect',state='detached',timeout=4000)

    # Solvent first loosens the oil, the washer then takes it away.
    clean('Отмыть масло')
    assert page.inner_text('#hint')=='Теперь смойте мойкой',page.inner_text('#hint')

    def car():
        return state(page)['tasks'][-12:]
    def rub(tool,done):
        """Hold the tool down and go over the car until done() or the passes run out."""
        page.keyboard.press(tool)
        corners=[project(x,y,z) for x in (3.4,6) for y in (.1,1.8) for z in (-1.2,3.8)]
        xs,ys=[c[0] for c in corners],[c[1] for c in corners]
        for step in (10,8,8,6,6,6,6):
            mouse.move(*project(4.75,1.0,1.3))
            mouse.down()
            for row,y in enumerate(range(min(ys),max(ys),step)):
                line=range(min(xs),max(xs),step)
                for x in (line if row%2==0 else reversed(line)):
                    mouse.move(x,y)
                    page.wait_for_timeout(25)
                if done():
                    break
            mouse.up()
            if done():
                return
        raise AssertionError(car())

    # The washer does nothing to a car that has no foam yet.
    before=car()
    page.keyboard.press('4')
    mouse.move(*project(4.75,1.0,1.3))
    mouse.down()
    page.wait_for_timeout(700)
    mouse.up()
    assert car()==before and 'намыльте' in page.inner_text('#hint'),page.inner_text('#hint')
    # Soap the whole car, reload: only the washer is still needed.
    rub('5',lambda:all(t==1 and t is not True for t in car()))
    saved=state(page)['tasks']
    page.reload()
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    enter(page)
    assert state(page)['tasks']==saved
    rub('4',lambda:all(t is True for t in car()))
    for group in GROUPS:
        for _ in range(30):
            if page.inner_text('#percent')=='100%':
                break
            page.click('#summary')
            done=page.locator('#tasks button',has_text=group).is_disabled()
            page.click('#summary')
            if done:
                break
            clean(group)
    assert page.inner_text('#percent')=='100%',state(page)['tasks']
    page.wait_for_selector('dialog[open]')
    text=page.inner_text('dialog')
    assert 'Гараж' in text and '120' in text and 'Ошибок' in text,text
    page.get_by_role('button',name='Домой').click()
    page.reload()
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    page.click('#garageSpot')
    assert 'Готово' in page.inner_text('#garage small')
    assert not errors,errors
    print('All 120 garage items and 38 cleaning tasks done and kept after reload.')

def lobby(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    opened=lambda:page.get_attribute('#lobby','data-open')
    # The way from the garage up to its cloud leads over the house on a squarish screen.
    spot=page.locator('#garageSpot').bounding_box()
    page.mouse.move(spot['x']+spot['width']/2,spot['y']+spot['height']*.6)
    page.wait_for_timeout(700)
    assert opened()=='garage'
    card=page.locator('#garage').bounding_box()
    page.mouse.move(card['x']+card['width']/2,card['y']+card['height']/2,steps=40)
    page.wait_for_timeout(200)
    assert opened()=='garage' and page.is_visible('#garage') and not page.is_visible('#living'),opened()
    # From the house to the kitchen cloud the mouse may cross the garage.
    def sweep(locator,down=.6,**kw):
        box=page.locator(locator).bounding_box()
        page.mouse.move(box['x']+box['width']/2,box['y']+box['height']*down,**kw)
    page.mouse.move(2,2)
    sweep('#house')
    page.wait_for_timeout(800)
    assert opened()=='house'
    sweep('#kitchen',steps=40)
    page.wait_for_timeout(800)
    assert opened()=='house' and page.is_visible('#kitchen'),opened()
    # A house cloud must not cover the garage, or a click on it enters a room.
    box=page.locator('#garageSpot').bounding_box()
    top=page.evaluate("([x,y])=>document.elementFromPoint(x,y).id",[box['x']+box['width']/2,box['y']+box['height']/2])
    assert top=='garageSpot',top
    # A slow mouse on its way over the garage does not switch: only a resting one does.
    for k in range(30):
        page.mouse.move(box['x']+box['width']*(.2+k*.02),box['y']+box['height']*.85)
        page.wait_for_timeout(60)
    assert opened()=='house',opened()
    # Resting on the other building switches to it. The kitchen cloud covers its top.
    sweep('#garageSpot',.9)
    page.wait_for_timeout(800)
    assert opened()=='garage',opened()
    for spot,name,shown,hidden in (('#house','house','#kitchen','#garage'),('#garageSpot','garage','#garage','#kitchen')):
        page.focus(spot)
        page.keyboard.press('Enter')
        page.wait_for_timeout(700)
        assert opened()==name and page.is_visible(shown) and not page.is_visible(hidden),opened()
    # The kitchen cloud keeps its own beat, and reduced motion stops them all.
    page.click('#house')
    style=lambda key:page.eval_on_selector('#kitchen .bubble','(e,k)=>getComputedStyle(e)[k]',key)
    assert style('animationName')=='bob' and style('animationDelay')=='-2s',style('animationDelay')
    page.emulate_media(reduced_motion='reduce')
    assert style('animationName')=='none',style('animationName')
    assert not errors,errors
    print('Each building opens only its own clouds, by mouse and keyboard.')

def phone(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    page.tap('#garageSpot')
    page.tap('#garage')
    page.wait_for_selector('#lobby',state='hidden')
    page.wait_for_timeout(600)
    small=projector(7.23,5.25,390,844,54,106)
    rows=state(page)['items']
    own=[key for key,n,_ in categories for _ in range(n)]
    loose={i:small(r[0],r[3]+.1,r[1]) for i,r in enumerate(rows) if not isinstance(r,int) and r[5]!='car'}
    room=lambda i:min((loose[i][0]-x)**2+(loose[i][1]-y)**2 for j,(x,y) in loose.items() if j!=i)
    session=page.context.new_cdp_session(page)
    # The finger is under the thing: it counts where the thing is seen, not where the finger is.
    for key in ('driver','measure','power','tyrekit'):
        i=max((i for i in loose if own[i]==key),key=room)
        x,y=loose[i]
        tx,ty=small(*[at for k,_,at in categories if k==key][0])
        for event,points in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':tx,'y':ty+53}]),('touchEnd',[])]:
            session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
        page.wait_for_timeout(600)
        assert isinstance(state(page)['items'][i],int),(key,page.inner_text('#hint'))
    assert not errors,errors
    print('Things dropped by sight on a phone land in their sections.')

def panel(page):
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_selector('#loader',state='detached',timeout=60000)
    enter(page)
    # Every row of the task list fits its panel, on wide and narrow screens.
    for w,h in ((1360,852),(390,844),(360,740),(844,390)):
        page.set_viewport_size({'width':w,'height':h})
        page.click('#summary')
        wide=page.eval_on_selector_all('#tasks,#tasks button,#tasks em','list=>list.filter(e=>e.scrollWidth>e.clientWidth).map(e=>e.innerText)')
        assert not wide,(w,h,wide)
        page.click('#summary')
    page.set_viewport_size({'width':1360,'height':852})
    # A number key picks a tool and leaves the focused time limit alone.
    page.focus('#limit')
    before=page.input_value('#limit')
    page.keyboard.press('3')
    assert page.input_value('#limit')==before,page.input_value('#limit')
    pressed=page.locator('.tool[aria-pressed=true]').inner_text().replace('\u00ad','')
    assert pressed.endswith(TOOLS[2]),pressed
    # The long tool names stay inside their buttons on phones.
    for w,h in ((390,844),(360,740)):
        page.set_viewport_size({'width':w,'height':h})
        wide=page.eval_on_selector_all('#tools .tool','list=>list.filter(e=>!e.hidden&&e.scrollWidth>e.clientWidth).map(e=>e.innerText)')
        assert not wide,(w,h,wide)
    page.set_viewport_size({'width':1360,'height':852})
    print('Task list fits and number keys leave the time limit alone.')

if __name__ == '__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        for w,h in ((768,1024),(1360,852),(1024,768),(844,390)):
            lobby(browser.new_page(locale='ru-RU',viewport={'width':w,'height':h}))
        panel(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        phone(browser.new_page(locale='ru-RU',viewport={'width':390,'height':844},has_touch=True))
        play(browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852}))
        browser.close()
