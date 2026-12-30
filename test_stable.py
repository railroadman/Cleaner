"""Let both horses out of the stable, put its 24 things away with pointer gestures, clean it and let the horses back."""
from base64 import b64encode
from math import sin, cos
from pathlib import Path
from playwright.sync_api import sync_playwright

KEY='cleaner.stable.1'

def projector(w=1360,h=852,top=16,bottom=125,X=7.8,Z=5.2,back=4,tall=4,yaw=-.67):
    pitch=.515
    u=lambda x,y,z:cos(yaw)*x-sin(yaw)*z
    v=lambda x,y,z:cos(pitch)*y-sin(pitch)*(sin(yaw)*x+cos(yaw)*z)
    pts=[(x,y,z) for x in (-X-.23,X+.23) for z in (-Z-.25,Z+.25)
         for y in (-.59,tall if x>0 or z<0 else 0)]
    pts+=[(x,y,-Z-back) for x in (-X-.23,X+.23) for y in (0,1.6)]
    us,vs=[u(*p) for p in pts],[v(*p) for p in pts]
    s=min((w-30)/(max(us)-min(us)),(h-top-bottom)/(max(vs)-min(vs)))
    cx=(max(us)+min(us))/2
    cy=(max(vs)+min(vs))/2+(top-bottom)*.5/s
    return lambda x,y,z:(round(w/2+(u(x,y,z)-cx)*s),round(h/2-(v(x,y,z)-cy)*s))

project=projector()
# The latch beside each back door, and the middle of the body of a horse in its stall and in its paddock.
LATCH=[(-4.15,.95,-5.05),(1.05,.95,-5.05)]
INSIDE=[(-5.2,1.5,-2.6),(0,1.5,-2.6)]
OUTSIDE=[(-5.2,1.5,-6.8),(0,1.5,-6.8)]
# Where each of the 24 things belongs, in the order of the save: first the pairs of both horses.
TACK=[4.05,6.15]
SADDLE,CLOTH=[[(x-.35,y,-4.75) for x in TACK] for y in (2.3,1.25)]
# The middle of a bridle hanging on its left peg.
BRIDLE=[(x+.43,2.35,-4.99) for x in TACK]
STRAP=[(x+.62,2.3,-4.98) for x in TACK]
CHEST=[(x,.6,-4.63) for x in TACK]
BUCKET=[(-6.95,.85,-4.78),(-1.75,.85,-4.78)]
BALL=[(-3.5,1.15,-4.78),(1.7,1.15,-4.78)]
CLOSET,DESK,BOARD=(7.36,1.5,-2.5),(7.28,1.2,1.95),(7.58,2.55,1.95)
TARGETS=[*SADDLE,*CLOTH,STRAP[0],STRAP[0],STRAP[1],STRAP[1],CHEST[0],CHEST[0],CHEST[1],CHEST[1],*BUCKET,*BALL,
         *[CLOSET]*4,*[DESK]*2,*[BOARD]*2]

TOOLS=[('1','Рука'),('2','Вилы'),('3','Метла'),('4','Щётка'),('5','Тряпка')]
GROUPS={'Лошади':2,'Убрать денники':8,'Постелить солому':4,'Вода и сено':4,'Снять паутину':3,'Проход и ворота':8,'Таблички и доски':3}
# The work in the stalls, for the chestnut and the grey. In the save the heaps begin at 16, the mats at 22,
# the straw at 24, the water at 28 and the hay at 30.
HEAPS=[[(-7,.15,-2.05),(-3.45,.15,-3.3),(-6.75,.15,-4.3)],[(1.7,.15,-2.15),(1.75,.15,-3.75),(-1.1,.15,-4.3)]]
MAT=[(-5.2,0,-3),(0,0,-3)]
STRAW=[[(-6.4,0,-3),(-4,0,-3)],[(-1.2,0,-3),(1.2,0,-3)]]
WATER=[(-6.95,1.05,-4.83),(-1.75,1.05,-4.83)]
HAY=[(-2.92,1.2,-2),(2.28,1.2,-2)]
# The full barrow stands before the door of the stall it was filled from.
BARROW=[(-5.95,.75,1.6),(-.95,.75,1.6)]
# The splashes behind the grey.
SPLASH,BOARDS=15,(1.55,.48,-5.12)

def state(page):
    return page.evaluate("k=>JSON.parse(localStorage.getItem(k))",KEY)

def ready(page):
    page.wait_for_selector('#loader',state='detached',timeout=60000)

def unlock(page):
    """The stable opens only while the rest of the home is tidy."""
    page.evaluate("""for(const [key,n] of [['livingRoom.1',64],['kitchen.1',95],['bath.7',69],['garage.2',120],['outside.1',46]])
        localStorage.setItem('cleaner.'+key,JSON.stringify({items:Array(n).fill(0),tasks:[true]}))""")

def enter(page):
    page.evaluate("sessionStorage.setItem('cleaner.restart','stable')")
    page.reload()
    ready(page)
    assert page.inner_text('#roomTitle')=='Конюшня'

def wait(page,k,value):
    """Wait until task k is saved as `value`: 1 the horse is out, True it is back."""
    page.wait_for_function("([key,k,v])=>JSON.parse(localStorage.getItem(key)).tasks[k]===v",arg=[KEY,k,value],timeout=60000)

def colour(page,at):
    """The mean colour round a point of the room."""
    page.mouse.move(2,2)
    page.wait_for_timeout(200)
    x,y=project(*at)
    shot=b64encode(page.screenshot(clip={'x':x-6,'y':y-6,'width':12,'height':12})).decode()
    return page.evaluate("""async data=>{
      const img=new Image();img.src='data:image/png;base64,'+data;await img.decode()
      const c=document.createElement('canvas');c.width=c.height=1
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0,1,1)
      return [...ctx.getImageData(0,0,1,1).data].slice(0,3)
    }""",shot)

def chestnut_at(page,at):
    """Whether the chestnut's red coat is seen at this point; the mat is grey and the grass green."""
    r,g,_=colour(page,at)
    return r>1.5*g

def stands(page,inside):
    """The chestnut is in its stall, or in its paddock, and not in the other place."""
    seen=[chestnut_at(page,INSIDE[0]),chestnut_at(page,OUTSIDE[0])]
    assert seen==[inside,not inside],(seen,state(page)['tasks'])

def drag(page,i,dest,lift=.1):
    x,z,_,y,*_=state(page)['items'][i]
    page.mouse.move(*project(x,y+lift,z))
    page.mouse.down()
    page.wait_for_timeout(60)
    page.mouse.move(*project(*dest),steps=3)
    page.mouse.up()
    page.wait_for_timeout(60)

def tidy(page,things):
    """Put things where they belong; one may lie before another, so go round a few times."""
    for turn in range(6):
        for i in things:
            if not isinstance(state(page)['items'][i],int):
                drag(page,i,TARGETS[i],.04+.07*(turn%4))
    left=[(i,state(page)['items'][i]) for i in things if not isinstance(state(page)['items'][i],int)]
    assert not left,left

def told(page):
    page.wait_for_selector('#marker:not([hidden])',timeout=2000)
    return page.inner_text('#marker')

def points_at(page,at):
    """The tail of the label ends on this place, and the label does not cover it."""
    page.wait_for_timeout(100)
    box=page.locator('#marker').bounding_box()
    tail=page.evaluate("parseFloat(document.querySelector('#marker').style.getPropertyValue('--tail'))")
    x,y=project(*at)
    assert abs(box['x']+box['width']/2+tail-x)<8,(box,tail,x)
    assert min(abs(box['y']-y),abs(box['y']+box['height']-y))<24 and not box['y']<y<box['y']+box['height'],(box,y)

def bubble(page,k):
    """What the bubble over horse k says, or None."""
    b=page.locator('#calls button').nth(k)
    return b.inner_text() if b.is_visible() else None

def apart(page,panels=('#info','#actions','#daylight','#view','#tools')):
    """The bubbles are on the screen and cover neither each other nor the panels."""
    size=page.viewport_size
    calls=[b.bounding_box() for b in page.locator('#calls button').all() if b.is_visible()]
    others=[page.locator(panel).bounding_box() for panel in panels]
    for i,a in enumerate(calls):
        assert a['x']>=0 and a['y']>=0 and a['x']+a['width']<=size['width'],a
        for b in calls[i+1:]+others:
            assert a['x']+a['width']<=b['x'] or b['x']+b['width']<=a['x'] or \
                a['y']+a['height']<=b['y'] or b['y']+b['height']<=a['y'],(a,b)

def lift(page,i,height=.2):
    """Take a thing and hold it over the aisle."""
    x,z,_,y,*_=state(page)['items'][i]
    page.mouse.move(*project(x,y+height,z))
    page.mouse.down()
    page.wait_for_timeout(300)
    page.mouse.move(*project(-1,.5,1.5),steps=3)
    page.wait_for_timeout(100)

def clean(page,group):
    """Pick the group in the task list and use its tool where the label points."""
    before=state(page)['tasks']
    page.click('#summary')
    page.locator('#tasks button',has_text=group).click()
    page.wait_for_selector('#marker:not([hidden])')
    # The label takes its place on the next frame.
    page.wait_for_timeout(150)
    y,x=page.evaluate("(()=>{const m=document.querySelector('#marker').style;return [parseFloat(m.top),parseFloat(m.left)+parseFloat(m.getPropertyValue('--tail'))]})()")
    page.mouse.click(x,y+14)
    page.wait_for_function("([key,old])=>JSON.stringify(JSON.parse(localStorage.getItem(key)).tasks)!==old",arg=[KEY,page.evaluate("t=>JSON.stringify(t)",before)],timeout=4000)
    page.wait_for_timeout(1200)

def counts(page):
    """The cleaning rows of the task list: name and what is done."""
    rows=page.eval_on_selector_all('#tasks button','list=>list.map(b=>[b.childNodes[1].textContent,b.querySelector("b").textContent])')
    return {name:n for name,n in rows if name in GROUPS}

def furnish(page):
    """Both stalls are ready, with their buckets and balls: a horse comes back only to them."""
    # In the menu the clock stands: a running one would save over the change on leaving the page.
    page.click('#rooms')
    page.evaluate("""k=>{
      const s=JSON.parse(localStorage.getItem(k))
      Object.assign(s.items,{12:4,13:10,14:5,15:11})
      s.tasks.fill(true,15)
      localStorage.setItem(k,JSON.stringify(s))
    }""",KEY)
    enter(page)
    assert state(page)['items'][12:16]==[4,10,5,11]

def work(page,key,at,task):
    """Take a tool and use it on this place until the task is saved."""
    page.keyboard.press(key)
    page.mouse.click(*project(*at))
    wait(page,task,True)
    page.wait_for_timeout(1200)

def refused(page,key,at,text):
    """A press that changes nothing and says what comes first."""
    before=state(page)
    page.keyboard.press(key)
    page.mouse.click(*project(*at))
    assert text in told(page),(text,told(page))
    after=state(page)
    assert after['tasks']==before['tasks'] and after['timer']['mistakes']==before['timer']['mistakes']

def load(page):
    return state(page)['stable']['load']

def share(page):
    """The percent of all 24 things and 32 tasks."""
    now=state(page)
    # `is True`: a horse that is out is saved as 1, which `count(True)` would take for a finished task.
    done=sum(isinstance(it,int) for it in now['items'])+sum(task is True for task in now['tasks'])
    percent=page.inner_text('#percent')
    assert percent==f'{int(done*100/56+.5)}%' and (percent=='100%')==(done==56),(percent,done)
    return percent

def finish_stall(page,k):
    """Mat, straw, bucket, water, hay and ball, each after its own advice."""
    def advised(text):
        page.wait_for_timeout(150)
        b=page.locator('#calls button').nth(k)
        assert bubble(page,k)==text and 'advice' in b.get_attribute('class'),(bubble(page,k),text)
    advised('Вымойте мат')
    refused(page,'2',STRAW[k][0],'Сначала вымойте мат щёткой')
    work(page,'4',MAT[k],22+k)
    for i in (0,1):
        advised('Постелите солому')
        work(page,'2',STRAW[k][i],24+2*k+i)
    advised('Повесьте ведро')
    refused(page,'1',WATER[k],'Ведро')
    # The advice shows the bucket at no cost.
    searches=state(page)['timer']['searches']
    page.locator('#calls button').nth(k).click()
    page.wait_for_selector('#locator:not([hidden])')
    assert state(page)['timer']['searches']==searches
    tidy(page,[12+k])
    advised('Налейте воды')
    work(page,'1',WATER[k],28+k)
    # For work of the bare hand a press on the advice is enough.
    advised('Положите сено')
    page.locator('#calls button').nth(k).click()
    wait(page,30+k,True)
    page.wait_for_timeout(900)
    advised('Верните мяч')
    tidy(page,[14+k])
    page.wait_for_timeout(150)
    assert bubble(page,k)=='Вернуть в денник'

def fresh(browser,errors,**options):
    page=browser.new_page(locale='ru-RU',**options)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:m.type=='error' and errors.append(m.text))
    page.goto(Path('index.html').resolve().as_uri())
    ready(page)
    unlock(page)
    enter(page)
    return page

def won(page):
    """The window shows a snapshot of the stable, comes once, and a finished stable stays finished."""
    page.wait_for_selector('dialog[open]')
    assert 'Конюшня' in page.inner_text('dialog') and '24' in page.inner_text('dialog')
    page.wait_for_timeout(700)
    assert page.is_visible('dialog.win figure canvas')
    timer=state(page)['timer']
    assert timer['phase']=='done' and timer['ms']>0 and load(page)==0,timer
    page.wait_for_timeout(5000)
    assert state(page)['timer']['ms']==timer['ms']
    page.get_by_role('button',name='Домой').click()
    page.click('#stableSpot')
    assert 'Готово' in page.inner_text('#stable small')
    page.reload()
    ready(page)
    page.click('#stableSpot')
    assert 'Готово' in page.inner_text('#stable small')
    # Coming back starts nothing: no window, and the horses are in their stalls.
    enter(page)
    page.wait_for_timeout(2500)
    assert not page.is_visible('dialog') and share(page)=='100%'
    stands(page,inside=True)

def play(page):
    click=lambda at:page.mouse.click(*project(*at))
    percent=lambda:page.inner_text('#percent')
    rows=state(page)['items']
    assert len(rows)==24 and len(state(page)['tasks'])==32 and percent()=='0%',state(page)
    # Everything lies in the aisle or the tack room, clear of the exits, the front row and the way of the barrow.
    for i,(x,z,_,_,_,place,_) in enumerate(rows):
        if i==14:
            assert (x,z)==(HEAPS[0][1][0],HEAPS[0][1][2]),(x,z)
            continue
        assert place=='floor' and -6.5<x<6.6 and -3.9<z<3.1 and (z>.3 or x>2.8),(x,z,place)
        assert z<=0 or min(abs(x+5.95),abs(x+.95))>.5,(x,z)
    assert state(page)['timer']['phase']=='ready'
    assert sum(GROUPS.values())==32 and counts(page)=={name:f'0/{n}' for name,n in GROUPS.items()},counts(page)
    # Nothing can be done in a stall while its horse stands there.
    for key,at,whom in (('5',BOARDS,'серую'),('2',HEAPS[0][1],'рыжую'),('4',MAT[0],'рыжую'),('1',HAY[1],'серую')):
        refused(page,key,at,f'Сначала выпустите {whom}: нажмите на засов')
    assert not any(state(page)['tasks']) and state(page)['timer']['mistakes']==0
    # The ball under the heap cannot be taken; a search leads to the heap.
    page.keyboard.press('1')
    drag(page,14,(0,0,2))
    # Such a drag moves the view.
    page.keyboard.press('0')
    assert state(page)['items'][14]==rows[14]

    # The latch lets the chestnut out; pressing it again on the way changes nothing.
    click(LATCH[0])
    page.wait_for_timeout(1500)
    assert state(page)['tasks'][:2]==[False,False],state(page)
    assert page.evaluate("document.querySelector('#elapsed').textContent")!='00:00'
    click(LATCH[0])
    wait(page,0,1)
    page.wait_for_timeout(1500)
    assert state(page)['tasks'][:2]==[1,False] and percent()=='0%',state(page)

    # It does not come back to a dirty stall, and nothing goes before the heaps.
    refused(page,'1',LATCH[0],'Сначала уберите навоз вилами')
    refused(page,'4',MAT[0],'Сначала уберите навоз вилами')
    refused(page,'2',(-4.8,0,-2.6),'Сначала уберите навоз вилами')
    refused(page,'1',WATER[0],'Ведро с листом')
    assert bubble(page,0)=='Уберите навоз'
    page.click('#summary')
    page.locator('#tasks button',has_text='Мяч рыжей').click()
    page.wait_for_selector('#locator:not([hidden])')
    assert 'Уберите кучу вилами' in page.inner_text('#locator')
    # Three heaps fill the barrow, and a reload keeps them in it.
    for i,at in enumerate(HEAPS[0]):
        work(page,'2',at,16+i)
        assert load(page)==i+1
    page.wait_for_timeout(1500)
    # The heaps that are left wait for the grey, not for the barrow.
    assert bubble(page,2) is None
    share(page)
    enter(page)
    assert load(page)==3
    # The ball has rolled out. Moved elsewhere, it stays there after a reload.
    ball=state(page)['items'][14]
    assert ball[:2]!=rows[14][:2] and ball[1]<0,ball
    drag(page,14,(2.2,0,2.4),.3)
    moved=state(page)['items'][14]
    assert moved[1]>0,moved
    enter(page)
    assert state(page)['items'][14]==moved
    # The grey is still in its stall: its bucket goes back at no cost, and the label points at the latch.
    # The thing may be hidden behind another one at first, so the label tells whether it was carried.
    before=state(page)['items']
    for lift in (.2,.1,.3):
        drag(page,13,BUCKET[1],lift)
        if page.is_visible('#marker') and 'выпустите серую' in page.inner_text('#marker'):
            break
    else:
        raise AssertionError('The bucket was not refused')
    assert state(page)['items'][13]==before[13] and state(page)['timer']['mistakes']==0
    # A saddle on the arm of the other horse costs one mistake and five seconds.
    ms=state(page)['timer']['ms']
    drag(page,0,SADDLE[1],.3)
    after=state(page)
    assert after['items'][0]==before[0] and after['timer']['mistakes']==1,after['timer']
    assert after['timer']['ms']-ms>=5000

    # A press on the grey itself does the same. The walk waits while the player is in the menu.
    click(INSIDE[1])
    page.wait_for_timeout(1500)
    page.click('#rooms')
    page.wait_for_timeout(300)
    assert page.is_visible('#lobby') and state(page)['tasks'][:2]==[1,False]
    page.click('#stableSpot')
    page.click('#stable')
    page.wait_for_selector('#lobby',state='hidden')
    wait(page,1,1)
    page.wait_for_timeout(300)

    # A full barrow takes no more and stays where it is when the fork is picked.
    assert bubble(page,2)=='Опорожните тачку'
    page.keyboard.press('2')
    page.wait_for_timeout(1500)
    refused(page,'2',HEAPS[1][0],'Тачка полна')
    page.wait_for_timeout(100)
    assert bubble(page,2) is None
    # A press with the fork empties it; until it is back the heaps wait.
    click(BARROW[0])
    page.wait_for_timeout(200)
    assert load(page)==0 and bubble(page,2) is None
    refused(page,'2',HEAPS[1][0],'Подождите')
    page.wait_for_timeout(6000)
    page.keyboard.press('1')

    # A bridle seen 7 px low and left of its peg is not taken for one on the saddle arm.
    for i,at in ((4,BRIDLE[0]),(6,BRIDLE[1])):
        x,z,_,y,*_=state(page)['items'][i]
        page.mouse.move(*project(x,y+.05,z))
        page.mouse.down()
        # Long enough for the thing to rise to its place above the pointer.
        page.wait_for_timeout(300)
        # The thing is seen 34 px above the mouse.
        x,y=project(*at)
        page.mouse.move(x-7,y+7+34,steps=3)
        page.mouse.up()
        page.wait_for_timeout(400)
        assert isinstance(state(page)['items'][i],int),(i,state(page)['items'][i])
        assert state(page)['timer']['mistakes']==1,(i,state(page)['timer'])

    finish_stall(page,0)
    share(page)
    # The chestnut comes back; its task is done only once it has arrived.
    click(LATCH[0])
    page.wait_for_timeout(1500)
    assert state(page)['tasks'][:2]==[1,1]
    wait(page,0,True)
    share(page)
    # It stays: neither the latch nor the horse answers any more.
    click(LATCH[0]);click(INSIDE[0])
    page.wait_for_timeout(6000)
    assert state(page)['tasks'][:2]==[True,1]
    stands(page,inside=True)
    # A reload keeps the horses where they were.
    page.reload()
    ready(page)
    enter(page)
    assert state(page)['tasks'][:2]==[True,1]
    share(page)

    # The boards of the grey come first, then its heaps.
    assert bubble(page,1)=='Протрите доски'
    refused(page,'1',LATCH[1],'брызги')
    work(page,'5',BOARDS,SPLASH)
    for i,at in enumerate(HEAPS[1]):
        work(page,'2',at,19+i)
        assert load(page)==i+1
    page.wait_for_timeout(1500)
    finish_stall(page,1)
    # Nothing waits for the barrow any more: it may stay full, and its load hides no dirt from its tool.
    assert load(page)==3 and bubble(page,2) is None
    work(page,'5',(0,.64,.27),14)
    assert load(page)==3
    # Sort the rest. The clock runs on: the grey is still out.
    page.keyboard.press('1')
    tidy(page,range(24))
    assert page.inner_text('#itemCount')=='Уборка 19/32',page.inner_text('#itemCount')
    assert state(page)['timer']['phase']=='running'
    # Everything else is cleaned; it survives a reload.
    for group,left in (('Снять паутину',3),('Проход и ворота',8),('Таблички и доски',1)):
        for n in range(left):
            clean(page,group)
            assert counts(page)[group]==f'{GROUPS[group]-left+n+1}/{GROUPS[group]}',counts(page)
        saved=state(page)['tasks']
        enter(page)
        assert state(page)['tasks']==saved
    assert state(page)['tasks']==[True,1]+[True]*30 and share(page)=='98%'
    assert not page.is_visible('dialog') and state(page)['timer']['phase']=='running'
    click(OUTSIDE[1])
    wait(page,1,True)
    assert share(page)=='100%' and state(page)['timer']['phase']=='done' and load(page)==0
    won(page)
    print('Both horses went out and came back to 24 things in their places and a clean stable, through the menu and a reload.')

def things_first(page):
    """The other order: the things, a reload, the work in the stalls with their buckets and balls, a web at the very end."""
    tidy(page,[*range(12),*range(16,24)])
    assert state(page)['timer']['phase']=='running' and share(page)=='36%'
    enter(page)
    assert share(page)=='36%'
    for at in LATCH:
        page.mouse.click(*project(*at))
    wait(page,0,1)
    wait(page,1,1)
    work(page,'5',BOARDS,SPLASH)
    for k in (0,1):
        for i,at in enumerate(HEAPS[k]):
            work(page,'2',at,16+3*k+i)
        page.wait_for_timeout(1500)
        if k==0:
            page.mouse.click(*project(*BARROW[0]))
            page.wait_for_timeout(6000)
        finish_stall(page,k)
        page.locator('#calls button').nth(k).click()
        wait(page,k,True)
    assert page.inner_text('#itemCount')=='Уборка 19/32',page.inner_text('#itemCount')
    for group,left in (('Проход и ворота',8),('Таблички и доски',2),('Снять паутину',2)):
        for _ in range(left):
            clean(page,group)
    assert share(page)=='98%' and not page.is_visible('dialog') and state(page)['timer']['phase']=='running'
    clean(page,'Снять паутину')
    assert share(page)=='100%'
    won(page)
    print('Things first, the work after them: the stable is finished too.')

def waits(page):
    """The last window does not replace a dialog that is open when the last horse arrives."""
    page.click('#rooms')
    page.evaluate("""k=>{
      const s=JSON.parse(localStorage.getItem(k))
      s.items=[0,6,1,7,2,2,8,8,3,3,9,9,4,10,5,11,12,12,12,12,13,13,14,14]
      s.tasks.fill(true);s.tasks[1]=1
      localStorage.setItem(k,JSON.stringify(s))
    }""",KEY)
    enter(page)
    page.locator('#calls button').nth(1).click()
    page.wait_for_timeout(1000)
    page.locator('#actions button').first.click()
    wait(page,1,True)
    page.wait_for_timeout(2500)
    assert 'Как играть' in page.inner_text('dialog')
    page.click('#ok')
    page.wait_for_selector('dialog.win')
    print('The last window waits for an open dialog.')

def tools(page):
    """The panel holds five tools at every size, and dirt names the tool it wants with hints off."""
    for w,h in ((1360,852),(390,844),(360,740)):
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(200)
        buttons=sorted(page.locator('.tool:visible').all(),key=lambda b:b.bounding_box()['x'])
        assert [(b.locator('small').text_content(),b.inner_text().split('\n')[-1]) for b in buttons]==TOOLS,(w,h)
        for b in buttons:
            box=b.bounding_box()
            assert box['x']>=0 and box['x']+box['width']<=w and b.evaluate('b=>b.scrollWidth<=b.clientWidth'),(w,h,box)
    page.set_viewport_size({'width':1360,'height':852})
    page.wait_for_timeout(200)
    web=(7.12,3.3,-5.08)
    # The hand and the fork change nothing on a web; a miss says nothing.
    for key in ('1','2'):
        page.keyboard.press(key)
        page.mouse.click(*project(*web))
        assert told(page)=='Выберите метлу'
        page.wait_for_timeout(3000)
        assert not page.is_visible('#marker') and not any(state(page)['tasks'])
    # On flat dirt, and on a turned print, the label points at the very place that was pressed.
    for at,text in (((-7,0,1.75),'метлу'),((.35,0,1.15),'метлу'),((-2.75,0,3.8),'щётку'),((-3.72,0,2.53),'щётку'),((-4.7,0,1.25),'щётку'),
                    ((-5.2,.64,.27),'тряпку')):
        page.keyboard.press('2')
        page.mouse.click(*project(*at))
        assert told(page)=='Выберите '+text
        points_at(page,at)
        page.wait_for_timeout(3000)
    assert not any(state(page)['tasks'])
    page.keyboard.press('3')
    page.mouse.click(*project(*web))
    page.wait_for_timeout(1400)
    assert [i for i,t in enumerate(state(page)['tasks']) if t]==[4],state(page)['tasks']
    page.click('#rooms')
    page.click('#garageSpot')
    page.click('#garage')
    page.wait_for_selector('#lobby',state='hidden')
    names=[b.inner_text().split('\n')[-1] for b in page.locator('.tool:visible').all()]
    assert not {'Вилы','Метла','Щётка'}&set(names),names
    print('Five tools fit the panel, dirt names its tool, the garage keeps its own.')

def earlier(page):
    """Finished saves from before the work in the stalls keep their things; the horses wait outside for it."""
    for old in (2,16):
        page.evaluate("""([k,n])=>{
          const s=JSON.parse(localStorage.getItem(k))
          s.items=[0,6,1,7,2,2,8,8,3,3,9,9,4,10,5,11,12,12,12,12,13,13,14,14]
          s.tasks=Array(n).fill(true);s.stable={};s.timer.phase='done'
          localStorage.setItem(k,JSON.stringify(s))
        }""",[KEY,old])
        enter(page)
        now=state(page)
        assert all(isinstance(it,int) for it in now['items']) and now['tasks']==[1,1]+[True]*(old-2)+[False]*(32-old),now
        assert now['timer']['phase']!='done' and share(page)=={2:'43%',16:'68%'}[old]
        assert load(page)==0
    print('Saves from before the work in the stalls open with their things in place.')

def bubbles(page):
    """The horses ask to be let out and back, and a closed stall says so while its thing is in the hand."""
    calls=page.locator('#calls button')
    assert [bubble(page,k) for k in (0,1)]==['Выпустить']*2
    assert [calls.nth(k).get_attribute('aria-label') for k in (0,1)]==['Выпустить рыжую','Выпустить серую']
    apart(page)
    # The label comes with the thing, even with hints off, and fits the screen.
    before=state(page)['items'][12]
    lift(page,12)
    assert told(page)=='Сначала выпустите рыжую: нажмите на засов'
    box=page.locator('#marker').bounding_box()
    assert box['x']>=0 and box['x']+box['width']<=1360,box
    assert calls.first.evaluate("b=>getComputedStyle(b).pointerEvents")=='none'
    # The closed stall of the other horse refuses the bucket at no cost.
    page.mouse.move(*project(*BUCKET[1]),steps=3)
    page.mouse.up()
    page.wait_for_timeout(500)
    assert 'выпустите рыжую' in told(page)
    assert state(page)['items'][12]==before and state(page)['timer']['mistakes']==0,state(page)
    # The bubble works as the latch does and is gone while the horse walks.
    calls.first.click()
    page.wait_for_timeout(1000)
    assert bubble(page,0) is None and state(page)['tasks'][:2]==[False,False]
    lift(page,12)
    assert told(page)=='Подождите, рыжая выходит'
    wait(page,0,1)
    page.wait_for_timeout(200)
    assert not page.is_visible('#marker') and bubble(page,0)=='Уберите навоз'
    page.mouse.move(*project(*BUCKET[0]),steps=3)
    page.mouse.up()
    page.wait_for_timeout(500)
    assert state(page)['items'][12]==4,state(page)['items'][12]
    apart(page)
    # The advice takes the fork and shows a heap.
    calls.first.click()
    assert told(page)=='Навоз' and page.locator('.tool[aria-pressed=true]').get_attribute('aria-label')=='Вилы'
    furnish(page)
    page.wait_for_timeout(400)
    assert bubble(page,0)=='Вернуть в денник'
    assert calls.first.get_attribute('aria-label')=='Вернуть в денник рыжую'
    apart(page)
    calls.first.click()
    page.wait_for_timeout(1000)
    assert bubble(page,0) is None
    wait(page,0,True)
    page.wait_for_timeout(200)
    assert bubble(page,0) is None and bubble(page,1)=='Выпустить'
    page.click('#rooms')
    assert not calls.nth(1).is_visible()
    page.click('#garageSpot')
    page.click('#garage')
    page.wait_for_selector('#lobby',state='hidden')
    assert not calls.nth(1).is_visible()
    print('The bubbles let the chestnut out and back, a closed stall refuses in time.')

def names(page):
    """A thing tells its name after a second under the pointer; a refusal does not stay over the next thing."""
    x,z,_,y,*_=state(page)['items'][0]
    page.mouse.move(*project(x,y+.3,z))
    page.wait_for_timeout(700)
    assert not page.is_visible('#marker')
    page.wait_for_timeout(700)
    assert told(page)=='Седло с листом'
    before=state(page)['items'][12]
    lift(page,12)
    page.mouse.move(*project(*BUCKET[0]),steps=3)
    page.mouse.up()
    page.wait_for_timeout(500)
    assert 'выпустите рыжую' in told(page) and state(page)['items'][12]==before
    lift(page,0,.3)
    assert not page.is_visible('#marker'),page.inner_text('#marker')
    page.mouse.up()
    # The wheel zooms over a bubble too.
    b=page.locator('#calls button').nth(1)
    box=b.bounding_box()
    page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
    old=page.locator('#calls button').first.bounding_box()
    page.mouse.wheel(0,-300)
    page.wait_for_timeout(200)
    assert page.locator('#calls button').first.bounding_box()!=old
    print('Names come after a second, a refusal goes with its thing, the wheel works over a bubble.')

def alive(page):
    """The horses move while they stand, with reduced motion too."""
    assert page.evaluate("matchMedia('(prefers-reduced-motion:reduce)').matches")
    page.mouse.move(2,2)
    for x,y,z in INSIDE:
        x,y=project(x,y,z)
        clip={'x':x-70,'y':y-60,'width':140,'height':120}
        seen={page.screenshot(clip=clip) for _ in range(6) if page.wait_for_timeout(500) is None}
        assert len(seen)>3,len(seen)
    print('The horses live under reduced motion.')

def carried(page):
    # A horse that arrives leaves the label of the thing in the hand alone.
    page.evaluate("localStorage.setItem('cleaner.hints','true')")
    furnish(page)
    page.mouse.click(*project(*LATCH[0]))
    page.wait_for_timeout(2500)
    x,z,_,y,*_=state(page)['items'][0]
    page.mouse.move(*project(x,y+.3,z))
    page.mouse.down()
    page.mouse.move(*project(0,1,2),steps=3)
    before=told(page)
    assert state(page)['tasks'][0] is False
    wait(page,0,1)
    page.wait_for_timeout(300)
    assert told(page)==before
    page.mouse.up()
    print('The label of a carried thing outlives the arrival of a horse.')

def held(page):
    furnish(page)
    # A press that began on the way and ends after the arrival does not start another walk, out or back.
    for value,inside in ((1,False),(True,True)):
        page.mouse.click(*project(*LATCH[0]))
        page.wait_for_timeout(2500)
        page.mouse.down()
        wait(page,0,value)
        page.wait_for_timeout(300)
        page.mouse.up()
        # Long enough for a walk to leave the place.
        page.wait_for_timeout(6000)
        assert state(page)['tasks'][0]==value,state(page)
        stands(page,inside)
    print('A press held across the arrival starts nothing.')

def reload(page):
    furnish(page)
    # A reload in the middle of a walk puts the horse back, and the latch works again.
    page.mouse.click(*project(*LATCH[0]))
    page.wait_for_timeout(2500)
    enter(page)
    assert state(page)['tasks'][:2]==[False,False],state(page)
    page.mouse.click(*project(*LATCH[0]))
    wait(page,0,1)
    # The same on the way back: it is still out.
    page.mouse.click(*project(*LATCH[0]))
    page.wait_for_timeout(2500)
    enter(page)
    assert state(page)['tasks'][:2]==[1,False],state(page)
    # The view turns between the same limits as elsewhere, mirrored.
    for key,limit in (('e',-.225),('q',-1.298)):
        for _ in range(9):
            page.keyboard.press(key)
        page.wait_for_timeout(200)
        page.mouse.click(*projector(yaw=limit)(*LATCH[1 if key=='e' else 0]))
        wait(page,*((1,1) if key=='e' else (0,True)))
    print('A reload on the way loses no horse, the view turns within its limits.')

def phone(page):
    ball=state(page)['items'][14]
    apart(page)
    furnish(page)
    small=projector(390,844,54,106)
    # The smallest things are taken by a finger and dropped where they are seen, above it.
    session=page.context.new_cdp_session(page)
    for i in (21,9,18,22):
        x,z,_,y,*_=state(page)['items'][i]
        x,y=small(x,y+.1,z)
        tx,ty=small(*TARGETS[i])
        for event,points in [('touchStart',[{'x':x,'y':y}]),('touchMove',[{'x':tx,'y':ty+53}]),('touchEnd',[])]:
            session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
        page.wait_for_timeout(600)
        assert isinstance(state(page)['items'][i],int),i
    for at in LATCH:
        page.touchscreen.tap(*small(*at))
    wait(page,0,1)
    wait(page,1,1)
    page.wait_for_timeout(200)
    apart(page)
    for at in OUTSIDE:
        page.touchscreen.tap(*small(*at))
        # The bubble of the first horse is in the way of the second one until it leaves.
        page.wait_for_timeout(200)
    wait(page,0,True)
    wait(page,1,True)
    # The ball lies right under the latch of its horse, which waits outside for it. A finger a little above takes the ball.
    page.click('#rooms')
    page.evaluate("""([k,ball])=>{
      const s=JSON.parse(localStorage.getItem(k))
      s.items[14]=ball;s.tasks[0]=1
      localStorage.setItem(k,JSON.stringify(s))
    }""",[KEY,[-5.7,-3.2,*ball[2:]]])
    page.set_viewport_size({'width':360,'height':740})
    enter(page)
    small=projector(360,740,54,106)
    x,z,_,y,*_=state(page)['items'][14]
    x,y=small(x,y+.32,z)
    tx,ty=small(*TARGETS[14])
    for event,points in [('touchStart',[{'x':x,'y':y-6}]),('touchMove',[{'x':tx,'y':ty+53}]),('touchEnd',[])]:
        session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
    page.wait_for_timeout(600)
    assert isinstance(state(page)['items'][14],int)
    print('Small things and both horses obey a finger on a phone.')

def bodies(page):
    """A finger on the body of the grey lets it out: the racks and rings around it do not take the press."""
    small=projector(390,844,54,106)
    def start(chestnut):
        # In the menu the clock stands: a running one would save over the change.
        page.click('#rooms')
        page.evaluate("""([k,v])=>{
          const s=JSON.parse(localStorage.getItem(k))
          s.tasks.fill(false);s.tasks[0]=v
          localStorage.setItem(k,JSON.stringify(s))
        }""",[KEY,chestnut])
        enter(page)
    for at in ((-.6,1.5,-3.4),(0,1.4,-2.6),(.4,1.3,-2),(.7,2.2,-1.6),(0,.8,-2.6)):
        for chestnut in (False,1):
            start(chestnut)
            assert bubble(page,1)=='Выпустить'
            page.touchscreen.tap(*small(*at))
            page.wait_for_timeout(400)
            assert bubble(page,1) is None and not page.is_visible('#marker'),(at,chestnut)
            assert not any(state(page)['tasks'][28:]),(at,chestnut)
    # The rack itself still answers.
    start(1)
    page.touchscreen.tap(*small(*HAY[0]))
    wait(page,30,True)
    print('A finger on the grey reaches the grey, one on the rack the rack.')

def lobby(browser,errors):
    names=['living','kitchen','bath','outside','garage','stable']
    for w,h in ((768,1024),(1360,852),(1024,768),(844,390)):
        page=browser.new_page(locale='ru-RU',viewport={'width':w,'height':h})
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(Path('index.html').resolve().as_uri())
        ready(page)
        unlock(page)
        page.reload()
        ready(page)
        def press(spot):
            """Press the middle of a building, which nothing may cover."""
            box=page.locator(spot).bounding_box()
            x,y=box['x']+box['width']/2,box['y']+box['height']/2
            top=page.evaluate("([x,y])=>'#'+document.elementFromPoint(x,y)?.id",[x,y])
            assert top==spot,(w,h,spot,top)
            page.mouse.click(x,y)
            # Not a fixed pause: the menu is still painting its pictures, and clouds fly late.
            page.wait_for_function("!document.getAnimations().some(a=>a instanceof CSSTransition&&a.effect.target.closest('.roomCard'))")
            return [name for name in names if page.is_visible('#'+name)]
        # The spot lies over a building left of the cottage, not over a mere button.
        stable,cottage=[page.locator(spot).bounding_box() for spot in ('#stableSpot','#house')]
        assert stable['height']>80 and stable['width']>80,(w,h,stable)
        assert stable['x']+stable['width']/2<cottage['x']+cottage['width']/2,(w,h,stable,cottage)
        house=names[:4]
        assert press('#stableSpot')==['stable'],(w,h)
        assert page.inner_text('#stable small')=='24 предмета',(w,h)
        assert press('#house')==house,(w,h)
        # The house clouds leave both neighbours free.
        assert press('#garageSpot')==['garage'],(w,h)
        assert press('#house')==house,(w,h)
        assert press('#stableSpot')==['stable'],(w,h)
        page.click('#stable')
        page.wait_for_selector('#lobby',state='hidden')
        assert page.inner_text('#roomTitle')=='Конюшня',(w,h)
        page.close()
    print('The stable opens its own cloud on every screen, and the cloud leads inside.')

if __name__ == '__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        errors=[]
        desk={'viewport':{'width':1360,'height':852}}
        lobby(browser,errors)
        play(fresh(browser,errors,**desk))
        things_first(fresh(browser,errors,**desk))
        waits(fresh(browser,errors,**desk))
        tools(fresh(browser,errors,**desk))
        earlier(fresh(browser,errors,**desk))
        bubbles(fresh(browser,errors,**desk))
        carried(fresh(browser,errors,**desk))
        held(fresh(browser,errors,**desk))
        names(fresh(browser,errors,**desk))
        alive(fresh(browser,errors,reduced_motion='reduce',**desk))
        reload(fresh(browser,errors,reduced_motion='reduce',**desk))
        phone(fresh(browser,errors,viewport={'width':390,'height':844},has_touch=True))
        bodies(fresh(browser,errors,viewport={'width':390,'height':844},has_touch=True))
        assert not errors,errors
        browser.close()
