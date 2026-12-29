"""Check the shape and the motion of the eight birds on the viewer page."""
from pathlib import Path
from playwright.sync_api import sync_playwright

# Height and lowest point of each bird, and whether its numbers and neck weights are sound.
MEASURE="""()=>viewer.birds.map(({root,kind,neck,place},k)=>{
  place(root.position.x,root.position.z,0)
  root.updateWorldMatrix(true,true)
  const v=new viewer.THREE.Vector3()
  let low=9,high=-9,finite=true
  root.traverse(o=>{
    if(!o.isMesh)return
    const at=o.geometry.attributes.position
    finite=finite&&[...at.array].every(Number.isFinite)
    for(let i=0;i<at.count;i++){
      const y=o.localToWorld(o.getVertexPosition(i,v)).y
      low=Math.min(low,y);high=Math.max(high,y)
    }
  })
  let worst=0
  if(neck){
    const w=neck.geometry.attributes.skinWeight
    for(let i=0;i<w.count;i++)worst=Math.max(worst,Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1))
  }
  return {kind,low,high,finite,worst,skinned:!!neck?.isSkinnedMesh}
})"""

# Moves one bird frame by frame and reports what became of it.
FRAMES="""([k,seconds,calm])=>{
  const bird=viewer.birds[k]
  for(let i=0;i<seconds*60;i++)bird.update(1/60,calm)
  const turns=[]
  bird.root.traverse(o=>turns.push(o.rotation.x,o.rotation.y,o.rotation.z))
  return {at:bird.root.position.toArray(),body:bird.body.position.y,moving:bird.moving,turns}
}"""

HEIGHTS={'hen':(.9,1.2),'goose':(1.5,1.9),'turkey':(1.2,1.6)}


def frames(page,k,seconds,calm=False):
    return page.evaluate(FRAMES,[k,seconds,calm])


def shape(page):
    birds=page.evaluate(MEASURE)
    assert len(birds)==8,len(birds)
    for bird in birds:
        low,high=HEIGHTS[bird['kind']]
        assert low<=bird['high']<=high,bird
        assert -.02<=bird['low']<=.02,bird
        assert bird['finite'],bird
        if bird['kind']!='hen':
            assert bird['skinned'] and bird['worst']<.001,bird


def motion(page):
    for k in (0,3,4):
        page.evaluate("""k=>{
          window.arrived=0
          const bird=viewer.birds[k]
          bird.place(0,0,0);bird.walk([[0,2],[1,3]],()=>window.arrived++)
        }""",k)
        state=frames(page,k,8)
        assert abs(state['at'][0]-1)<.05 and abs(state['at'][2]-3)<.05,state['at']
        assert not state['moving'] and page.evaluate('arrived')==1
        # A hop onto a perch ends at its height.
        page.evaluate("k=>viewer.birds[k].walk([[0,1,.65]])",k)
        assert abs(frames(page,k,8)['at'][1]-.65)<1e-6
        page.evaluate("k=>viewer.birds[k].place(0,0,0)",k)
        standing=frames(page,k,1,True)['body']
        page.evaluate("k=>viewer.birds[k].act('sit')",k)
        assert standing-frames(page,k,1,True)['body']>=.15
        page.evaluate("k=>viewer.birds[k].act('rise')",k)
        assert abs(frames(page,k,1,True)['body']-standing)<=.02
        still=frames(page,k,3,True)['turns']
        later=frames(page,k,5,True)['turns']
        assert max(abs(a-b) for a,b in zip(still,later))<.001
        moved=any(max(abs(a-b) for a,b in zip(still,frames(page,k,1)['turns']))>.05 for _ in range(10))
        assert moved,'the head never turned'
        state=page.evaluate("""k=>{
          const bird=viewer.birds[k]
          bird.update(5)
          return bird.root.position.toArray().concat(bird.body.position.y)
        }""",k)
        assert all(n==n for n in state),state


if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        page=browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(Path('birds.html').resolve().as_uri())
        page.wait_for_function('window.viewer?.birds.length===8')
        page.evaluate('viewer.paused=true')
        shape(page)
        motion(page)
        assert not errors,errors
        browser.close()
    print('birds: ok')
