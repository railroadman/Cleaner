"""Browser smoke test. Build with npm run build before running with Python Playwright and Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import subprocess

def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('cleaner.livingRoom.1'))")

def centres(page,mobile=False):
    # Map the saved random layout to screen pixels at the default camera angle.
    heights=json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {inventory} from './src/layout.js';console.log(JSON.stringify(inventory.map(i=>i.height)))"]))
    points=[]
    for item,h in zip(state(page)['items'], heights):
        if isinstance(item,int):
            points.append(None)
            continue
        x,z,_,y,scale,place,pose=item
        if pose in (1,2,3):
            h *= .64
        h = y+h*scale
        px=680+47.637*x-37.74*z
        py=483.896+18.589*x+23.463*z-52.892*h
        if mobile:
            px,py=195+(px-680)*.41009,442.093+(py-483.896)*.41009
        points.append((round(px),round(py)))
    return points

def play(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(Path("index.html").resolve().as_uri())
    # Loading screen first: the logo in the middle, then it travels to the top.
    logo=page.locator("#sign img")
    assert page.is_visible("#loader")
    middle=logo.bounding_box()
    assert abs(middle["y"]+middle["height"]/2-852/2)<60,middle
    page.wait_for_selector("#loader",state="detached")
    page.wait_for_timeout(500)
    top=logo.bounding_box()
    assert top["y"]<40 and abs(top["x"]+top["width"]/2-680)<5,top
    assert page.is_visible("#house")
    assert page.evaluate("""()=>{const i=document.querySelector('#sign img');return !!i&&i.naturalWidth>0&&i.alt==='Room to Breathe'}""")
    house=page.locator("#house").bounding_box()
    assert house["height"]>852*.45,house
    # The wind keeps blowing even when the system has animations turned off.
    page.emulate_media(reduced_motion="reduce")
    page.reload()
    page.wait_for_selector("#loader",state="detached")
    moving=page.locator("#yard").screenshot()
    page.wait_for_timeout(600)
    assert page.locator("#yard").screenshot()!=moving
    page.emulate_media(reduced_motion="no-preference")
    assert not page.is_visible("#living") and not page.is_visible("#kitchen")
    page.locator("#house").focus()
    page.keyboard.press("Enter")
    assert page.is_visible("#living") and page.is_visible("#kitchen")
    page.click("#house")
    page.locator("#living").click()
    page.wait_for_selector(".tool")
    # A slow approach to the house, dissolving into the room.
    page.wait_for_timeout(500)
    assert page.is_visible("#lobby") and page.locator("#lobby").evaluate("e=>new DOMMatrix(getComputedStyle(e).transform).a")>1.05
    page.wait_for_selector("#lobby",state="hidden",timeout=4000)
    mouse = page.mouse
    def click(at):
        mouse.click(*at)
    def drag(start, end):
        mouse.move(*start)
        mouse.down()
        assert page.is_visible("#cursor.held")
        assert not page.is_visible("#marker")
        mouse.move(*end,steps=4)
        mouse.up()
        assert not page.is_visible("#cursor.held")
    def expect(count):
        actual = page.inner_text("#percent")
        assert actual == f"{int(count * 100 / 79 + .5)}%", (count, actual, page.inner_text("#hint"), errors)
    expect(0)
    initial_layout=state(page)['items']
    assert len(initial_layout)==64
    assert sum(row[5]=='floor' for row in initial_layout)==40
    assert sum(row[5]=='wardrobe' for row in initial_layout)==5
    assert {0,1,2,3,4} <= {row[6] for row in initial_layout}
    positions=centres(page)
    first=positions[4]
    mouse.move(*first)
    assert not page.is_visible("#hint") and not page.is_visible("#marker")
    page.locator("#actions button").first.click()
    assert not page.is_checked("#hints")
    page.check("#hints")
    page.click("#ok")
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector(".tool")
    mouse.move(*first)
    assert page.is_visible("#hint") and page.is_visible("#marker")
    page.locator("#actions button").first.click()
    page.uncheck("#hints")
    page.click("#ok")
    assert not page.is_visible("#hint") and not page.is_visible("#marker")
    shelves = [(893,345), (786,309), (850,256), (762,348), (828,378), (893,406),
               (673,232),(670,278),(990,355),(481,361),(850,145),(305,272),(596,428),(707,144)]
    assert page.inner_text("#elapsed")=="00:00"
    shelves.extend([(368,431),(368,466)])
    page.select_option("#limit","5")
    assert page.inner_text("#elapsed")=="05:00"
    # Two clicks cannot place an object. Releasing outside its slot ends the grab.
    click(first)
    click(shelves[0])
    expect(0)
    page.wait_for_timeout(430)
    drag(first,shelves[1])
    click(shelves[0])
    expect(0)
    page.wait_for_timeout(490)
    mouse.move(*first)
    mouse.down()
    mouse.move(810,390)
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    mouse.move(*shelves[0])
    mouse.up()
    expect(0)
    page.wait_for_timeout(490)
    drag(first,shelves[0])
    expect(1)
    page.locator("#daylight button").last.click()
    page.wait_for_timeout(700)
    assert page.locator("body.evening").count()==1
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector(".tool")
    assert page.locator("#daylight button").last.get_attribute("aria-pressed")=="true"
    expect(1)
    assert page.input_value("#limit")=="5"
    assert page.inner_text("#elapsed")!="05:00"
    assert state(page)['items'][3]==initial_layout[3]
    assert state(page)['opened']
    click((927,345))
    page.wait_for_timeout(670)
    assert not state(page)['opened']
    drag(positions[17],shelves[8])
    page.wait_for_timeout(670)
    assert not state(page)['opened']
    assert state(page)['items'][17]==initial_layout[17]
    expect(1)
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector('.tool')
    assert not state(page)['opened']
    hidden=[i for i,a in enumerate(initial_layout) if a[5]=='wardrobe']
    mouse.move(*positions[hidden[0]])
    mouse.down()
    assert not page.is_visible('#cursor.held')
    mouse.up()
    page.wait_for_timeout(680)
    assert state(page)['opened']
    assert state(page)['timer']['mistakes']==1, state(page)['timer']
    for item,wrong in [(41,14),(58,15),(41,8),(56,14)]:
        drag(positions[item],shelves[wrong])
        page.wait_for_timeout(480)
        assert state(page)['items'][item]==initial_layout[item]
        expect(1)
    for item in list(dict.fromkeys(hidden+[11])):
        drag(positions[item],(754,546))
        page.wait_for_timeout(535)
        assert state(page)['items'][item][5]=='floor'
        expect(1)
    assert state(page)['timer']['mistakes']==5, state(page)['timer']
    tossed=state(page)['items']
    assert tossed[11][6] in (1,2,3,4)
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector('.tool')
    assert state(page)['items']==tossed
    positions=centres(page)
    print("Manual doors, throws, poses and shelf restrictions passed.")
    destinations=[1,1,1,0,0,2,2,9,9,10,11,3,3,4,4,5,5,8,8,6,7,6,1,1,7,0,8,8,12,12]
    destinations += [3]*4+[1]*5+[8]*5+[4]*4+[5]*3+[12]*3+[13,2]
    destinations[41]=15
    destinations += [8,8,14,14,14,15,15,15]
    count=1
    for i,slot in enumerate(destinations):
        if i==4: continue
        try:
            drag(positions[i],shelves[slot])
            assert isinstance(state(page)['items'][i],int)
        except AssertionError:
            print(i,positions[i],initial_layout[i],shelves[slot],state(page)['items'][i],errors)
            raise
        count+=1
        expect(count)
    assert count==64
    assert state(page)['opened']
    assert page.locator("#timer.done").count()==1
    assembly_time=page.inner_text("#elapsed")
    page.wait_for_timeout(1300)
    assert page.inner_text("#elapsed")==assembly_time
    assert state(page)['timer']['ms']>1000
    click((902,269))
    assert page.is_visible("#clockReadout")
    initial = page.inner_text("#clockReadout")
    page.wait_for_function("v=>document.querySelector('#clockReadout').textContent!==v",arg=initial,timeout=2500)
    assert page.evaluate("""() => {
      const t=Number(document.querySelector('#clockReadout').textContent.replaceAll(':',''))
      return [Date.now(),Date.now()-1000].some(ms=>Number(new Date(ms).toTimeString().slice(0,8).replaceAll(':',''))===t)
    }""")
    page.locator("#daylight button").first.click()
    click((565,192))
    assert not page.evaluate("JSON.parse(localStorage.getItem('cleaner.livingRoom.1')).lamp")
    click((565,192))
    assert page.evaluate("JSON.parse(localStorage.getItem('cleaner.livingRoom.1')).lamp")
    for index,points in [
        (1,[(520,532),(984,509),(677,624),(793,543),(705,392)]),
        (2,[(402,226),(463,238),(585,430)]),
        (3,[(689,489),(685,535),(535,492)]),
        (4,[(660,120),(770,217),(618,374),(351,359)])]:
        page.locator(".tool").nth(index).click()
        for point in points:
            click(point)
            assert page.is_visible(f".action-effect .tool-{index}")
            count+=1
            expect(count)
            if point==points[0]:
                mouse.move(*points[1])
                assert not page.is_visible("#cursor")
                click(points[1])
                assert page.locator(".action-effect").count()==1
                expect(count)
                if index==2:
                    page.keyboard.press("1")
                    mouse.move(585,430)
                    assert not page.is_visible("#cursor")
                    page.keyboard.press("3")
            page.wait_for_selector(".action-effect",state="detached",timeout=3500)
            # The last animation may finish after the victory dialog has taken focus.
            assert page.is_visible("#cursor") or (count==79 and page.is_visible("dialog[open]"))
            assert not page.is_visible("#hint")
    page.wait_for_selector("dialog[open]",timeout=3500)
    assert '+00:10' in page.inner_text('dialog')
    page.click("#cancel")
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector(".tool")
    expect(79)
    assert page.inner_text("#elapsed")==assembly_time
    page.locator("#actions button").last.click()
    page.click("#ok")
    page.wait_for_function("document.querySelector('#percent').textContent==='0%'")
    page.wait_for_selector(".tool")
    assert state(page)['items']!=initial_layout
    assert page.inner_text("#elapsed")=="05:00"
    assert not errors, errors
    assert state(page)['opened']
    print("All 79 actions passed, including manual doors, shelves, timer, lighting, drag, reload, victory and reset.")

def touch(page):
    page.goto(Path("index.html").resolve().as_uri())
    page.tap("#house")
    assert page.is_visible("#lobby") and page.is_visible("#kitchen")
    page.locator("#living").click()
    page.wait_for_selector(".tool")
    x,y=centres(page,True)[4]
    page.touchscreen.tap(x,y)
    page.touchscreen.tap(282,388)
    assert page.inner_text("#percent") == "0%"
    page.wait_for_timeout(450)
    session=page.context.new_cdp_session(page)
    def finger(kind,points):
        session.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":points})
    finger("touchStart",[{"x":x,"y":y}])
    assert page.is_visible("#cursor.held")
    page.wait_for_timeout(170)
    finger("touchMove",[{"x":260,"y":400}])
    page.wait_for_timeout(100)
    finger("touchMove",[{"x":282,"y":388}])
    page.wait_for_timeout(100)
    finger("touchEnd",[])
    assert page.inner_text("#percent") == "1%"
    page.wait_for_timeout(440)
    page.tap("#summary")
    page.locator("#tasks button").nth(12).tap()
    assert page.locator(".tool").nth(1).get_attribute("aria-pressed") == "true"
    assert not page.is_visible("#marker")
    page.touchscreen.tap(130,460)
    assert page.inner_text("#percent") == "3%"
    assert page.is_visible(".action-effect .tool-1")
    page.wait_for_selector(".action-effect",state="detached",timeout=3500)
    assert not page.is_visible("#cursor")
    print("Mobile sorting and floor cleaning passed.")

def small(page):
    page.goto(Path("index.html").resolve().as_uri())
    page.click("#house")
    page.wait_for_timeout(700)
    boxes=[page.locator(part).bounding_box() for part in ("#sign","#living","#kitchen")]
    for box in boxes:
        assert box["x"]>=0 and box["x"]+box["width"]<=360 and box["y"]+box["height"]<=512,box
    sign,living,kitchen=boxes
    assert sign["y"]+sign["height"]<=living["y"],boxes
    assert living["x"]+living["width"]<=kitchen["x"],boxes

if __name__ == '__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome",args=["--enable-unsafe-swiftshader"])
        play(browser.new_page(locale='ru-RU',viewport={"width":1360,"height":852}))
        touch(browser.new_page(locale='ru-RU',viewport={"width":390,"height":844},has_touch=True))
        small(browser.new_page(locale='ru-RU',viewport={"width":360,"height":512}))
        browser.close()

