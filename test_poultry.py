"""The poultry house: birds out and home, eggs, the cleaning of all three sections, the pool and its plug, the repairs, the 60 things and the end of the game."""
from math import cos,sin
from pathlib import Path
from playwright.sync_api import sync_playwright

KEY='cleaner.poultry.2'
TASKS="k=>JSON.parse(localStorage.getItem(k)).tasks"


def ready(page):
    page.wait_for_selector('#loader',state='detached',timeout=90000)


def enter(page):
    page.evaluate("sessionStorage.setItem('cleaner.restart','poultry')")
    page.reload()
    ready(page)
    assert page.inner_text('#roomTitle')=='Птичник'


def tasks(page):
    return page.evaluate(TASKS,KEY)


def wait(page,k,value):
    """Wait until door k is saved as `value`: 1 the birds are out, True they are back."""
    page.wait_for_function("([key,k,v])=>JSON.parse(localStorage.getItem(key)).tasks[k]===v",arg=[KEY,k,value],timeout=90000)


def bubble(page,k):
    return page.locator('#calls button').nth(k)


def doors(page):
    # A reload while the hens are on their way leaves the door shut and the latch working.
    bubble(page,0).click()
    enter(page)
    assert tasks(page)[:3]==[False,False,False],tasks(page)
    # A second press on the latch does not start a second walk, and the neighbours stay.
    box=bubble(page,0).bounding_box()
    at=box['x']+box['width']/2,box['y']+box['height']/2
    page.mouse.click(*at)
    page.mouse.click(*at)
    wait(page,0,1)
    assert tasks(page)[:3]==[1,False,False],tasks(page)
    for k in (1,2):
        bubble(page,k).click()
        wait(page,k,1)


def projector(w=1360,h=852,top=16,bottom=125,X=7.5,Z=4.5,back=4,tall=4.3):
    """Seen from the front: both side walls are in the frame."""
    pitch=.515
    v=lambda y,z:cos(pitch)*y-sin(pitch)*z
    pts=[(x,y,z) for x in (-X-.23,X+.23) for z in (-Z-.25,Z+.25) for y in (-.59,tall)]
    pts+=[(x,y,-Z-back) for x in (-X-.23,X+.23) for y in (0,1.6)]
    us,vs=[p[0] for p in pts],[v(p[1],p[2]) for p in pts]
    s=min((w-30)/(max(us)-min(us)),(h-top-bottom)/(max(vs)-min(vs)))
    cx=(max(us)+min(us))/2
    cy=(max(vs)+min(vs))/2+(top-bottom)*.5/s
    return lambda x,y,z:(round(w/2+(x-cx)*s),round(h/2-(v(y,z)-cy)*s))


project=projector()
# The middles of the eggs, in the order of the save: hen 3, goose 1, turkey 3.
NEST=[(-3.22,.18,-3.6),(-3.76,.18,-3.86),(-4.14,.18,-3.63),(-1.02,.36,-3.52),(3.68,.2,-3.8),(3.96,.2,-3.72),(4.52,.2,-3.52)]
IN_BASKET=[(0,0),(.17,.02),(-.17,.02),(.08,.15),(-.08,.15),(.09,-.14),(-.09,-.14)]
# An egg in the basket is as high as it is big: the goose one the highest.
BASKET=[(2.74+x,.69+h,3.42+z) for (x,z),h in zip(IN_BASKET,[.095]*3+[.165]+[.115]*3)]
CUP=[(-1.75,1.03,3.42),(-1.45,1.03,3.42),(-1.15,1.03,3.42),(0,1.1,3.42),(1.15,1.05,3.42),(1.45,1.05,3.42),(1.75,1.05,3.42)]
TABLE=(.75,.95,3.75)


def drag(page,start,end,cancel=False):
    page.mouse.move(*project(*start))
    page.mouse.down()
    page.mouse.move(*project(*end),steps=8)
    if cancel:
        page.keyboard.press('Escape')
    page.mouse.up()
    page.wait_for_timeout(600)


def take(page,i):
    """Tap an egg with the basket."""
    page.mouse.click(*project(*NEST[i]))
    page.wait_for_function("([k,i])=>JSON.parse(localStorage.getItem(k)).tasks[3+i]===true",arg=[KEY,i])
    page.wait_for_timeout(800)


def count(page):
    return page.inner_text('#eggCount')


def eggs(page):
    # Under the sitting hen nothing is taken; the egg by her wing is.
    page.keyboard.press('2')
    page.mouse.click(*project(*NEST[1]))
    page.wait_for_timeout(500)
    assert tasks(page)[4] is False,tasks(page)
    take(page,0)
    # The table uncovers the basket; a wrong tray costs nothing and keeps the egg.
    page.mouse.click(*project(*TABLE))
    before=page.inner_text('#mistakes')
    drag(page,BASKET[0],CUP[3])
    assert count(page)=='Яйца 0/7' and page.inner_text('#mistakes')==before
    drag(page,BASKET[0],CUP[0],cancel=True)
    assert count(page)=='Яйца 0/7'
    drag(page,BASKET[0],CUP[0])
    assert count(page)=='Яйца 1/7'
    # The rest after the birds have gone out; what is in the basket survives a reload.
    for k in (0,1,2):
        bubble(page,k).click()
        wait(page,k,1)
    page.keyboard.press('2')
    for i in range(1,7):
        take(page,i)
    enter(page)
    assert count(page)=='Яйца 1/7' and tasks(page)[3:10]==[True]*7,tasks(page)
    for i in range(1,6):
        drag(page,BASKET[i],CUP[i])
    assert count(page)=='Яйца 6/7'
    drag(page,BASKET[6],CUP[6],cancel=True)
    assert count(page)=='Яйца 6/7'
    drag(page,BASKET[6],CUP[6])
    assert count(page)=='Яйца 7/7'


# The hen house: keys 1-5 are the hand, the basket, the shovel, the broom and the brush.
# Jobs 10-20: the tray, two lumps in it, one by the ladder, the old bedding, three piles, three stains.
TRAY_IN,TRAY_OUT=(-6.2,.1,-1.6),(-6.2,.1,-.85)
LUMPS=[(-6.6,.17,-.82),(-5.86,.17,-.91),(-4.45,.1,-.78),(-3.7,.15,-3.85)]
BIN,PAN=(3.6,.84,4),(-2.95,.05,-.5)
PILES=[(-4.4,.03,.02),(-5.35,.03,-.04),(-3.6,.03,-.08)]
STAINS=[(-6.2,.98,-1.515),(-6.2,.11,-.85),(-3.35,.15,-3.315)]
# Where thing N belongs.
TO={1:(-3.7,.14,-3.85),2:(-3.7,.2,-3.85),3:(-5.55,.02,.85),4:(-5.55,.16,.85),5:(-7.3,.64,-2.4),6:(-7.22,.34,-2.4),
    7:(-4.95,.02,1),8:(-3.7,1.38,-4.34),9:(-6.85,.16,-.03),10:(-6.25,.16,-.03),11:(-3.7,.95,-4.34),
    13:(-6.85,.6,-2.95),14:(-7,1.17,-3.75),15:(-7.58,2.1,1.5),16:(-4.34,1.02,1.62),
    17:(-.4,.25,-3.75),18:(-.4,.3,-3.75),19:(-.8,.14,-1.6),21:(1.15,.35,.23),
    23:(1.35,.78,-1.25),24:(.8,.2,-1.57),25:(-2.2,.16,-2),26:(-2.2,.2,-2),27:(1.25,.02,-2.35),28:(1.25,.24,-2.35),
    29:(-2.34,.76,-2),30:(-2.26,.88,-2),31:(.7,.22,-.45),32:(.66,1.06,1.62),
    33:(3.8,.15,-3.75),34:(3.8,.18,-3.75),35:(6.2,.1,-2.8),36:(5.9,.68,-1.1),38:(7.08,.02,-1.95),
    39:(7.08,.5,-1.95),40:(5.6,.02,1.05),41:(5.6,.02,.6),42:(6.95,1.0,.85),43:(6.95,1.24,.85),44:(7.34,.88,-.4),
    45:(7.1,.16,-.4),46:(3.2,1.45,-4.34),47:(7.22,.72,-2.8),48:(5.66,1.09,1.64),
    49:(-6.9,.25,3.95),50:(-6.3,.25,3.95),51:(-5.7,.25,3.95),52:(-6.9,.73,3.95),53:(-6.3,.73,3.95),54:(-5.7,.73,3.95),
    55:(-3.6,.16,3.95),56:(-.14,.48,3.82),57:(.34,.49,3.84),58:(0,.21,3.55),59:(-.83,.92,3.42),60:(-.62,.92,3.42),
    61:(2.12,1.0,3.52),62:(2.12,1.2,3.08),63:(6.65,.18,3.95),64:(5.68,1.1,4.38)}
# The things that lie in the open at the start: x, z and the height they lie at.
START={3:(-2.05,-3.55),5:(-2.15,-1.35),15:(2.25,-.45),21:(3.15,-2.15),
    23:(3.05,-.85),24:(4.3,-1.6),38:(-4.15,-1.9),39:(-3.05,-2.75),40:(-3.25,-2.05),
    49:(-6.7,3.95,1.225),50:(-5.9,3.95,1.225),51:(6.65,3.95,1.285),52:(4.9,4.28)}
# The rest wait in the four drawers, one to each sixteen numbers, four to a page.
DRAWER={n:(k,c) for k in range(4)
    for c,n in enumerate(n for n in range(16*k+1,16*k+17) if n in TO and n not in START)}
PLACES=[(-1.335,.49),(-1.335,.2),(1.335,.49),(1.335,.2)]
CELLS=[(-.34,.27,3.2),(.34,.27,3.2),(-.34,.03,3.62),(.34,.03,3.62)]
# The save lists the things in the order of their numbers, with no gaps.
PLACED="([k,i])=>Number.isInteger(JSON.parse(localStorage.getItem(k)).items[i])"
DRAWERS="k=>(JSON.parse(localStorage.getItem(k))||{}).poultry?.drawers||{open:null,pages:[0,0,0,0]}"


def drawers(page):
    return page.evaluate(DRAWERS,KEY)


def press(page,at,time=1000):
    page.mouse.click(*project(*at))
    page.wait_for_timeout(time)


def shut(page):
    k=drawers(page)['open']
    if k is not None:
        x,y=PLACES[k]
        press(page,(x,y+.03,5.0),600)


def put(page,n,expected=True):
    """Drag thing `n` to its place, out of its drawer if it lives in one."""
    page.keyboard.press('1')
    if n in START:
        s=START[n]
        start=(s[0],s[2]+.1 if len(s)>2 else .06,s[1])
    else:
        k,c=DRAWER[n]
        x,y=PLACES[k]
        if drawers(page)['open']!=k:
            shut(page)
            press(page,(x,y+.13,3.88),900)
            page.keyboard.press('0')
            page.wait_for_timeout(400)
        for _ in range(3):
            if drawers(page)['pages'][k]!=c//4:
                press(page,(x+.9,y+.2,4.45),400)
        cx,cy,cz=CELLS[c%4]
        start=(x+cx,y+cy+.05,cz+1)
    drag(page,start,TO[n])
    assert page.evaluate(PLACED,[KEY,sorted(TO).index(n)]) is expected,(n,expected,page.inner_text('#hint'))
    if not expected:
        page.keyboard.press('0')
        page.wait_for_timeout(400)


def scrub(page,i,at):
    page.keyboard.press('5')
    for _ in range(2):
        press(page,at,1200)
    assert tasks(page)[i] is True,(i,tasks(page))


def haul(page,key,i,start,end):
    page.keyboard.press(key)
    drag(page,start,end)
    assert tasks(page)[i] is True,(i,tasks(page))


# The breakages: the job and where the hammer strikes.
RUNG,PLANK=(54,(-5.1,.4,-.98)),(55,(.25,.4,.36))
STEP,DOOR=(56,(4.65,.2,-1.1)),(57,(5.68,.75,4.36))


def mend(page,broken):
    """Three blows of the hammer make it whole."""
    i,at=broken
    if tasks(page)[i] is True:
        return
    page.keyboard.press('7')
    for _ in range(3):
        press(page,at,1100)
    assert tasks(page)[i] is True,(i,tasks(page))


def let(page,k,value=1):
    """Press the latch of section `k`: out, or home again."""
    page.keyboard.press('1')
    bubble(page,k).click()
    wait(page,k,value)
    page.wait_for_timeout(1500)


def carry(page,*eggs):
    """Uncover the basket and set the eggs into their trays."""
    press(page,TABLE,800)
    page.keyboard.press('1')
    for i in eggs:
        drag(page,BASKET[i],CUP[i])


def zones(page):
    return page.evaluate("[...document.querySelectorAll('#zones button')].map(b=>b.className==='clean')")


def hens(page):
    if tasks(page)[0] is False:
        let(page,0)
    mend(page,RUNG)
    # A lid waits for its feeder, a nest that is not clean takes nothing; neither is a mistake.
    put(page,4,False)
    put(page,1,False)
    assert page.inner_text('#mistakes')=='Ошибки 0'
    shut(page)
    if not tasks(page)[3]:
        # The old bedding stays while there is an egg in the nest.
        page.keyboard.press('3')
        drag(page,LUMPS[3],BIN)
        assert tasks(page)[14] is False
        page.keyboard.press('2')
        for i in (0,1,2):
            take(page,i)
        carry(page,0,1,2)
        assert count(page)=='Яйца 3/7'
    page.keyboard.press('1')
    press(page,TRAY_IN,1200)
    assert tasks(page)[10]==1
    # A load let go short of the bin, or dropped with another tool, is not counted.
    page.keyboard.press('3')
    drag(page,LUMPS[0],(-4,.3,.5))
    assert tasks(page)[11] is False
    page.mouse.move(*project(*LUMPS[0]))
    page.mouse.down()
    page.mouse.move(*project(-4,.3,.5),steps=6)
    page.keyboard.press('4')
    page.mouse.up()
    assert tasks(page)[11] is False
    for i,at in enumerate(LUMPS):
        haul(page,'3',11+i,at,BIN)
    for i,at in enumerate(PILES):
        haul(page,'4',15+i,at,PAN)
    for i,at in enumerate(STAINS):
        scrub(page,18+i,at)
    page.keyboard.press('1')
    press(page,TRAY_OUT,1200)
    assert tasks(page)[10] is True
    # The straw waits for the liner.
    put(page,2,False)
    for n in (n for n in range(1,17) if n in TO):
        put(page,n)
    shut(page)
    let(page,0,True)


# The goose pond: key 6 is the net. Jobs 21-41: eight bits of litter on the water, the plug, three loads of sludge,
# the wet lump, the old bedding, four stains of the bowl, the ramp, the footprints and the tap.
PLUG,TAP=(1.66,.4,-1.0),(2.22,.98,-1.75)
DEBRIS=[(-.9,.23,-.55),(.15,.23,-1.25),(.85,.23,-.7),(.5,.23,-.2),(-.35,.25,-.45),(.55,.25,-1.35),(1.15,.25,-.95),
    (-.85,.24,-1.15)]
SILT=[(-.7,.03,-.45),(.2,.03,-1.25),(.95,.03,-.6)]
WET,GOOSE_BED=(-1.95,.08,-2.9),(-.4,.25,-3.75)
POND_STAINS=[(-.95,.022,-.9),(-.1,.022,-.65),(.65,.022,-1.05),(.05,.15,-1.73),(1.5,.2,.61),(-2.1,.012,-.9)]
BOAT="k=>JSON.parse(localStorage.getItem(k)).poultry.boat"


def plug(page,done):
    """Press the handle of the chain; `done` is how the job is saved after it."""
    page.keyboard.press('1')
    press(page,PLUG,3800)
    assert tasks(page)[29] is done if isinstance(done,bool) else repr(tasks(page)[29])==repr(done),(done,tasks(page))


def geese(page):
    if tasks(page)[1] is False:
        let(page,1)
    # Neither the plug nor the tap answers on a pool full of leaves; the boat waits for water.
    page.keyboard.press('1')
    press(page,PLUG)
    press(page,TAP)
    assert tasks(page)[29] is False and tasks(page)[41] is False,tasks(page)
    put(page,31,False)
    shut(page)
    for i,at in enumerate(DEBRIS):
        haul(page,'6',21+i,at,BIN)
    mend(page,PLANK)
    plug(page,1)
    enter(page)
    assert repr(tasks(page)[29])=='1',tasks(page)
    # The bowl is washed only once the sludge is out, and the plug goes back only into a washed bowl.
    page.keyboard.press('5')
    press(page,POND_STAINS[0])
    assert tasks(page)[35] is False,tasks(page)
    haul(page,'3',33,WET,BIN)
    if not tasks(page)[6]:
        # The old bedding stays while the goose egg lies in it.
        drag(page,GOOSE_BED,BIN)
        assert tasks(page)[34] is False,tasks(page)
        page.keyboard.press('2')
        take(page,3)
        carry(page,3)
    haul(page,'3',34,GOOSE_BED,BIN)
    for i,at in enumerate(SILT):
        haul(page,'3',30+i,at,BIN)
    plug(page,1)
    for i,at in enumerate(POND_STAINS):
        scrub(page,35+i,at)
    # No water while the plug is out.
    page.keyboard.press('1')
    press(page,TAP)
    assert tasks(page)[41] is False,tasks(page)
    plug(page,True)
    # The hay waits for the liner, the tap for the float.
    put(page,18,False)
    for n in (17,18,19,21,23):
        put(page,n)
    shut(page)
    page.keyboard.press('1')
    press(page,TAP)
    assert tasks(page)[41] is False,tasks(page)
    put(page,24)
    shut(page)
    page.keyboard.press('1')
    press(page,TAP,3600)
    assert tasks(page)[41] is True,tasks(page)
    for n in range(25,33):
        put(page,n)
    shut(page)
    # The boat stays where it was let go, after a reload too.
    boat=page.evaluate(BOAT,KEY)
    assert abs(boat[0]-.7)<.15 and abs(boat[1]+.45)<.15,boat
    enter(page)
    assert page.evaluate(BOAT,KEY)==boat
    let(page,1,True)


# The turkeys. Jobs 42-50: the tray, its lump, the bed lump, the old bedding, two piles, three stains.
TURKEY_TRAY_IN,TURKEY_TRAY_OUT=(5.9,.1,-1.1),(5.9,.1,-.35)
TURKEY_LUMPS=[(5.6,.12,-.35),(5.6,.08,-2.85),(3.8,.15,-3.75)]
HUSKS,TURKEY_PAN=[(3.5,.03,-1.25),(4.45,.03,.02)],(3,.05,-.15)
TURKEY_STAINS=[(5.9,.66,-1.1),(6.14,.1,-.35),(3.3,.16,-2.99)]


def turkeys(page,home=True):
    if tasks(page)[2] is False:
        let(page,2)
    mend(page,STEP)
    put(page,36,False)
    shut(page)
    if not tasks(page)[7]:
        page.keyboard.press('2')
        for i in (4,5,6):
            take(page,i)
        carry(page,4,5,6)
    page.keyboard.press('1')
    press(page,TURKEY_TRAY_IN,1200)
    assert repr(tasks(page)[42])=='1',tasks(page)
    for i,at in enumerate(TURKEY_LUMPS):
        haul(page,'3',43+i,at,BIN)
    for i,at in enumerate(HUSKS):
        haul(page,'4',46+i,at,TURKEY_PAN)
    for i,at in enumerate(TURKEY_STAINS):
        scrub(page,48+i,at)
    page.keyboard.press('1')
    press(page,TURKEY_TRAY_OUT,1200)
    assert tasks(page)[42] is True,tasks(page)
    put(page,34,False)
    for n in (n for n in range(33,49) if n in TO):
        put(page,n)
    shut(page)
    if home:
        let(page,2,True)


# The passage. Jobs 51-53: two trails of grain and the table top.
TRAILS=[(-1.3,.03,4.25),(1.3,.03,4.25)]
AISLE_PAN,TOP=(0,.05,4.22),(.73,.88,3.45)


def aisle(page):
    for i,at in enumerate(TRAILS):
        haul(page,'4',51+i,at,AISLE_PAN)
    scrub(page,53,TOP)
    # The apron waits for the door of the closet.
    put(page,64,False)
    shut(page)
    mend(page,DOOR)
    for n in range(49,64):
        put(page,n)
    shut(page)
    # The last one by way of the finder, which opens its drawer.
    page.click('#findItem')
    page.wait_for_timeout(1200)
    assert drawers(page)['open']==3,drawers(page)
    page.keyboard.press('0')
    page.wait_for_timeout(400)
    put(page,64)


def whole(page,eggs_first):
    """A game to the end: all the eggs first, or one section finished before the next is opened."""
    assert zones(page)==[False]*4
    if eggs_first:
        for k in (0,1,2):
            let(page,k)
        page.keyboard.press('2')
        for i in range(7):
            take(page,i)
        carry(page,*range(6))
        # The last egg let go by Escape stays in the basket and is not counted.
        drag(page,BASKET[6],CUP[6],cancel=True)
        assert count(page)=='Яйца 6/7'
        drag(page,BASKET[6],CUP[6])
        assert count(page)=='Яйца 7/7'
    hens(page)
    assert zones(page)==[True,False,False,False]
    geese(page)
    assert zones(page)==[True,True,False,False]
    # What was done is still there after a way out to the yard and back.
    enter(page)
    assert page.inner_text('#itemCount')=='Вещи 29/60'
    # With the eggs done first, the turkeys going home is what ends the game.
    turkeys(page,home=not eggs_first)
    aisle(page)
    if eggs_first:
        assert page.locator('#modal[open]').count()==0
        let(page,2,True)
    page.wait_for_selector('#modal[open]',timeout=20000)
    assert page.inner_text('#percent')=='100%' and count(page)=='Яйца 7/7'
    assert zones(page)==[True]*4
    page.click('#cancel')
    page.wait_for_timeout(2500)
    # Its cloud stays shut while the rest of the home is not tidy, so the text is read unseen.
    assert 'Готово' in page.text_content('#poultry small')
    # The game ends once.
    enter(page)
    page.wait_for_timeout(2500)
    assert page.locator('#modal[open]').count()==0


def yard(page):
    """Birds let out keep moving, even where the system asks for less motion."""
    page.emulate_media(reduced_motion='reduce')
    let(page,2)
    def shot():
        return page.screenshot(clip={'x':900,'y':110,'width':260,'height':200})
    before=shot()
    page.wait_for_timeout(4000)
    assert shot()!=before
    page.emulate_media(reduced_motion='no-preference')


def views(page):
    def shot():
        page.wait_for_timeout(300)
        return page.screenshot(clip={'x':300,'y':150,'width':760,'height':500})
    start=shot()
    page.keyboard.press('q')
    left=shot()
    page.keyboard.press('e')
    page.keyboard.press('e')
    assert left!=start and shot()!=start
    # The sign by the gate of the hens brings their section close.
    enter(page)
    before=bubble(page,0).bounding_box()
    page.mouse.click(229,471)
    page.wait_for_timeout(1000)
    after=bubble(page,0).bounding_box()
    assert abs(after['x']-before['x'])+abs(after['y']-before['y'])>60,(before,after)


if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
        page=browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script("if(sessionStorage.getItem('test.fresh')){sessionStorage.removeItem('test.fresh');localStorage.clear()}")
        page.goto(Path('index.html').resolve().as_uri())
        ready(page)

        def fresh():
            page.evaluate("sessionStorage.setItem('test.fresh','1')")
            enter(page)

        for check in (views,yard,doors,eggs,hens,geese,turkeys):
            fresh()
            check(page)
        for eggs_first in (True,False):
            fresh()
            whole(page,eggs_first)
        assert not errors,errors
        browser.close()
    print('poultry: ok')
