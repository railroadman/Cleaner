"""Put all seventy bathroom things away with pointer gestures and clean the room."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from test_kitchen import project

def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('cleaner.bath.3'))")

# Number of things and the middle of their shelf in world space.
categories=[
    (6,(-3.92,2.86,-3.9)),(6,(-3.92,1.82,-3.9)),(5,(-3.92,.78,-3.9)),
    (4,(1.14,2.83,-3.9)),(5,(1.14,1.77,-3.9)),(4,(1.14,.75,-3.9)),
    (6,(-1.35,.62,-3.56)),(3,(-1.35,2.27,-4.18)),(5,(-1.35,3.3,-3.98)),
    (7,(3.8,1.67,-3.9)),(8,(-4.84,1.07,-2.6)),(5,(-5.0,2.86,-2.6)),(6,(-4.8,.71,3.45))
]

def play(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(Path('index.html').resolve().as_uri())
    page.click('#house')
    page.click('#bath')
    page.wait_for_selector('#lobby',state='hidden')
    rows=state(page)['items']
    assert len(rows)==70==sum(n for n,_ in categories) and len(state(page)['tasks'])==11
    assert page.inner_text('#percent')=='0%' and page.locator('.tool:visible').count()==4
    targets=[at for n,at in categories for _ in range(n)]
    names=['shampoo','gel','sponge','spray','soap','bubbles','brush','paste','cream','device','towel','robe','slippers']
    own=[name for name,(n,_) in zip(names,categories) for _ in range(n)]
    shelved=[(own[i],row[5].split(':')[1]) for i,row in enumerate(rows) if row[5].startswith('shelf:')]
    assert len(shelved)==16 and all(a!=b for a,b in shelved),shelved
    assert len({b for _,b in shelved})==8
    mouse=page.mouse
    # Creams live behind the mirror, which starts closed.
    assert not state(page)['opened']
    mouse.click(*project(-1.35,3.3,-3.83))
    page.wait_for_timeout(700)
    assert state(page)['opened']
    for turn in range(6):
        rows=state(page)['items']
        loose=[i for i,row in enumerate(rows) if not isinstance(row,int)]
        if not loose:
            break
        for i in loose:
            row=state(page)['items'][i]
            if isinstance(row,int):
                continue
            x,z,_,y,*_=row
            mouse.move(*project(x,y+.1+.03*turn,z))
            mouse.down()
            page.wait_for_timeout(60)
            mouse.move(*project(*targets[i]),steps=3)
            mouse.up()
            page.wait_for_timeout(40)
    left=[i for i,row in enumerate(state(page)['items']) if not isinstance(row,int)]
    assert not left,left
    assert page.inner_text('#itemCount').startswith('Уборка')
    # Mop the floor, wipe the basin and the window, vacuum the mat.
    # Close the mirror again so it can be wiped.
    mouse.click(*project(-1.35,4.46,-3.9))
    page.wait_for_timeout(700)
    assert not state(page)['opened']
    jobs=[('2',[(-2.3,0,-1.4),(1.9,0,-1.6),(2.4,0,3.3),(-2.2,0,3.3),(.2,.05,1.9)]),
          ('3',[(-1.35,1.73,-3.88),(-1.85,3.52,-3.8),(-.85,2.98,-3.8)]),
          ('4',[(-.9,.066,.2),(.5,.066,-.2),(1.4,.066,.9)])]
    for key,places in jobs:
        page.keyboard.press(key)
        for at in places:
            mouse.click(*project(*at))
            page.wait_for_timeout(1400)
    assert page.inner_text('#percent')=='100%',state(page)['tasks']
    page.wait_for_selector('dialog[open]')
    assert 'Ванная' in page.inner_text('dialog')
    page.get_by_role('button',name='Домой').click()
    page.reload()
    page.wait_for_selector('#loader',state='detached')
    page.click('#house')
    assert 'Готово' in page.inner_text('#bath small')
    assert not errors,errors
    print('All 70 bathroom items and 11 cleaning tasks done and kept after reload.')

if __name__ == '__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        play(browser.new_page(viewport={'width':1360,'height':852}))
        browser.close()
