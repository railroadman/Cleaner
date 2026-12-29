"""Check the shape, the skin and the motion of both horses on the viewer page."""
from pathlib import Path
from playwright.sync_api import sync_playwright

# Everything is measured in the space of the horse, wherever the page has put it.
MEASURE="""k=>{
  const {root,body,place}=viewer.horses[k],v=body.position.clone(),box=[[9,9,9],[-9,-9,-9]]
  // Standing square, not in the middle of a scene.
  place(root.position.x,root.position.z,root.rotation.y)
  root.updateWorldMatrix(true,true)
  root.traverse(o=>{
    if(!o.isMesh)return
    for(let i=0;i<o.geometry.attributes.position.count;i++){
      root.worldToLocal(o.localToWorld(o.getVertexPosition(i,v))).toArray().forEach((n,a)=>{
        box[0][a]=Math.min(box[0][a],n)
        box[1][a]=Math.max(box[1][a],n)
      })
    }
  })
  const {position,skinWeight,skinIndex}=body.geometry.attributes,index=body.geometry.index
  // Walk over the triangles; corners at the same position are one point.
  const ids=new Map(),up=[],corner=[]
  for(let i=0;i<position.count;i++){
    const key=[position.getX(i),position.getY(i),position.getZ(i)].map(n=>n.toFixed(5)).join()
    if(!ids.has(key)){ids.set(key,up.length);up.push(up.length)}
    corner.push(ids.get(key))
  }
  const top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
  for(let t=0;t<index.count;t+=3)for(const n of [1,2])up[top(corner[index.getX(t)])]=top(corner[index.getX(t+n)])
  let worst=0
  for(let i=0;i<skinWeight.count;i++){
    const sum=skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i)
    worst=Math.max(worst,Math.abs(sum-1))
  }
  return {
    skinned:body.isSkinnedMesh,box,worst,vertices:position.count,
    finite:[...position.array,...skinWeight.array].every(Number.isFinite),
    pieces:new Set(up.map((_,i)=>top(i))).size,
    bones:body.skeleton.bones.map(b=>b.name),
    maxBone:Math.max(...skinIndex.array)
  }
}"""
BONES=['hips','chest','neck1','neck2','head','jaw','earL','earR','tail1','tail2','tail3','tail4']+[
    part+leg for leg in ('FL','FR','HL','HR') for part in ('upper','lower','hoof')]

# Turns bones of the chestnut and compares the skin before and after.
POSE="""([turns,job])=>{
  const {root,body,place}=viewer.horses[0],bone=n=>body.skeleton.getBoneByName(n)
  place(root.position.x,root.position.z,root.rotation.y)
  const at=mesh=>{
    root.updateWorldMatrix(true,true)
    const out=[]
    for(let i=0;i<mesh.geometry.attributes.position.count;i++)
      out.push(root.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,root.position.clone()))))
    return out
  }
  const mouth=root.getObjectByName('mouth'),old=[at(body),at(mouth)]
  for(const n in turns)bone(n).rotation.x+=turns[n]
  const now=[at(body),at(mouth)]
  for(const n in turns)bone(n).rotation.x-=turns[n]
  const moved=(k,i)=>now[k][i].clone().sub(old[k][i])
  return new Function('old','moved',job)(old,moved)
}"""

def legs(page):
    """A leg moves its own skin and leaves the other three legs alone."""
    worst={}
    for leg in ('FL','FR','HL','HR'):
        for turn in (-.45,.45):
            own,mirror,ends=page.evaluate(POSE,[{'upper'+leg:turn,'lower'+leg:.6,'hoof'+leg:.3},f"""
              const s={1 if leg[1]=='L' else -1},z={1 if leg[0]=='F' else -1},far=[0,0,0]
              old[0].forEach((v,i)=>{{
                const d=moved(0,i).length(),side=v.x*s,end=v.z*z
                if(v.y<.5&&side>.1&&end>0)far[0]=Math.max(far[0],d)
                if(side<-.06)far[1]=Math.max(far[1],d)
                if(v.y<.9&&end<0)far[2]=Math.max(far[2],d)
              }})
              return far"""])
            assert own>.2,(leg,own)
            worst[leg]=max(worst.get(leg,0),mirror,ends)
    print('other legs moved by',{leg:round(d,4) for leg,d in worst.items()})
    assert max(worst.values())<.002,worst

def jaw(page):
    """The mouth and the nostrils stay on the skin when the jaw opens."""
    skin,gap,nose=page.evaluate(POSE,[{'jaw':.25},"""
      // Points spread over the triangles near the mouth: [place at rest, move].
      const {index}=viewer.horses[0].body.geometry,skin=[]
      for(let t=0;t<index.count;t+=3){
        const ids=[0,1,2].map(n=>index.getX(t+n))
        if(!old[1].some(v=>v.distanceTo(old[0][ids[0]])<.05))continue
        for(let a=0;a<=6;a++)for(let b=0;a+b<=6;b++){
          const mix=f=>[a,b,6-a-b].reduce((sum,w,n)=>sum.addScaledVector(f(ids[n]),w/6),old[0][0].clone().set(0,0,0))
          skin.push([mix(i=>old[0][i]),mix(i=>moved(0,i))])
        }
      }
      let far=0,gap=0
      old[1].forEach((v,i)=>{
        const [,d]=skin.reduce((best,p)=>p[0].distanceToSquared(v)<best[0].distanceToSquared(v)?p:best)
        far=Math.max(far,d.length())
        gap=Math.max(gap,d.distanceTo(moved(1,i)))
      })
      // The nostrils are carried by the head, so the skin round them must not move.
      const {root}=viewer.horses[0],spots=root.getObjectsByProperty('name','nostril').map(o=>root.worldToLocal(o.getWorldPosition(root.position.clone())))
      let nose=spots.length===2?0:9
      old[0].forEach((p,i)=>{if(spots.some(v=>v.distanceTo(p)<.04))nose=Math.max(nose,moved(0,i).length())})
      return [far,gap,nose]"""])
    print(f'skin at the mouth moved by {skin:.3f}, the line left it by {gap:.3f}, the nostrils by {nose:.3f}')
    assert skin>.03 and gap<.01 and nose<.01,(skin,gap,nose)

def shape(page):
    print(f"built in {page.evaluate('viewer.built'):.0f} ms")
    for k,name in enumerate(('chestnut','grey')):
        m=page.evaluate(MEASURE,k)
        low,high=m['box']
        size=[b-a for a,b in zip(low,high)]
        print(f"{name}: {size[0]:.2f} x {size[1]:.2f} x {size[2]:.2f}, {m['vertices']} vertices")
        assert m['skinned'] and m['finite'],name
        assert 2.5<=size[1]<=3.3 and 2.8<=size[2]<=3.6,(name,size)
        assert -.02<=low[1]<=.02,(name,low)
        assert m['worst']<=.001,(name,m['worst'])
        assert m['pieces']==1,(name,m['pieces'])
        assert set(BONES)==set(m['bones']) and m['maxBone']<len(m['bones']),(name,m['bones'])
    shared=page.evaluate("""()=>{
      const [a,b]=viewer.horses.map(h=>h.body.geometry.attributes)
      return [a.position===b.position,a.color!==b.color]
    }""")
    assert shared==[True,True],shared
    # The muzzle looks down +z and place() moves and turns the whole horse.
    nose=page.evaluate("""()=>{
      const {root,body,place}=viewer.horses[0],head=body.skeleton.getBoneByName('head')
      const old=[root.position.x,root.position.z,root.rotation.y],v=root.position.clone()
      const at=(...to)=>{place(...to);root.updateWorldMatrix(true,true);return head.getWorldPosition(v).toArray()}
      const seen=[at(0,0,0),at(2,3,Math.PI/2)]
      place(...old)
      return seen
    }""")
    (x,_,z),(x2,_,z2)=nose
    assert abs(x)<.01 and z>.8,nose
    assert abs(x2-2-z)<.01 and abs(z2-3)<.01,nose

# Everything runs inside one evaluate, so the page's own loop never steps in between.
# `watch` steps a horse and collects what must hold in any motion.
MOTION="""([k,job])=>{
  const horse=viewer.horses[k],{root,body}=horse,DT=1/60,bone=n=>body.skeleton.getBoneByName(n)
  const nose=root.getObjectByName('nostril'),V=root.position.constructor
  const muzzle=()=>{root.updateWorldMatrix(true,true);return root.worldToLocal(nose.getWorldPosition(new V()))}
  const seen={slip:0,jump:0,flick:0,knee:0,hock:0,low:9,near:9,finite:true,landed:[]}
  let feet=null
  const watch=(seconds,each=()=>{})=>{
    for(let i=0;i<Math.round(seconds/DT);i++){
      const old=body.skeleton.bones.map(b=>b.quaternion.clone())
      horse.update(DT)
      const now=horse.feet()
      now.forEach((f,n)=>{
        seen.low=Math.min(seen.low,f.y)
        for(const other of now.slice(n+1))seen.near=Math.min(seen.near,f.distanceTo(other))
        if(!feet)return
        if(f.y<.03&&feet[n].y<.03)seen.slip=Math.max(seen.slip,Math.hypot(f.x-feet[n].x,f.z-feet[n].z))
        if(f.y<.03&&feet[n].y>=.03)seen.landed.push(n)
      })
      feet=now
      body.skeleton.bones.forEach((b,n)=>{
        const part=/lower|hoof/.test(b.name)?'flick':'jump'
        seen[part]=Math.max(seen[part],b.quaternion.angleTo(old[n]))
        seen.finite&&=[...b.quaternion.toArray(),...b.position.toArray()].every(Number.isFinite)
      })
      for(const side of 'LR'){
        // At rest a hock is bent by .59, a front knee by .2.
        seen.knee=Math.max(seen.knee,-bone('lowerF'+side).rotation.x)
        seen.hock=Math.max(seen.hock,bone('lowerH'+side).rotation.x)
      }
      if(each(i*DT)===false)break
    }
    return seen
  }
  const start=[root.position.x,root.position.z,root.rotation.y]
  const place=(...to)=>{feet=null;horse.place(...to)}
  place(0,0,0)
  const out=new Function('horse','watch','seen','bone','muzzle','place',job)(horse,watch,seen,bone,muzzle,place)
  horse.place(...start)
  return out
}"""

def sound(seen):
    """Planted hooves hold their ground, no joint jumps or bends the wrong way, the hooves pass by each other."""
    seen={k:v for k,v in seen.items() if k!='landed'}
    assert seen['finite'] and seen['slip']<=.012 and seen['jump']<.2 and seen['flick']<.33 and seen['knee']<.1 and seen['hock']<.4 and seen['low']>-.01 and seen['near']>=.2,seen

def walk(page,k):
    r=page.evaluate(MOTION,[k,"""
      let calls=0,time=0
      horse.walk([[0,3],[2,4]],()=>calls++)
      const began=horse.moving
      watch(8,t=>{time=t;return horse.moving})
      const {x,z}=horse.root.position,early=calls
      // The feet close up; with a job to do it plays no scene meanwhile.
      horse.act('eat')
      watch(2)
      const width=horse.feet().map(f=>horse.root.worldToLocal(f)).map(f=>[f.x,f.z])
      return {began,time,x,z,early,calls,width,moving:horse.moving,seen}"""])
    print(f"  walked in {r['time']:.2f} s, hooves slip {r['seen']['slip']:.4f}, sharpest turn of a bone {r['seen']['jump']:.2f}")
    assert r['began'] and not r['moving'] and r['time']<6,r
    assert abs(r['x']-2)<.05 and abs(r['z']-4)<.05 and r['early']==r['calls']==1,r
    sound(r['seen'])
    # It ends up standing square.
    for (x,z),(x0,z0) in zip(r['width'],((.2,.52),(-.2,.52),(.2,-.67),(-.2,-.67))):
        assert abs(x-x0)<.08 and abs(z-z0)<.08,r['width']
    # Four beats: hind left, front left, hind right, front right.
    steps=page.evaluate(MOTION,[k,"horse.walk([[0,9]]);watch(1.5);seen.landed.length=0;watch(3);return seen.landed"])
    order=[2,0,3,1]
    assert len(steps)>=8 and all(order[(order.index(a)+1)%4]==b for a,b in zip(steps,steps[1:])),steps
    # done may start the next walk, a new walk replaces the old one, no points means stop.
    r=page.evaluate(MOTION,[k,"""
      const log=[]
      horse.walk([[0,1]],()=>{log.push('a');horse.walk([[0,2]],()=>log.push('b'))})
      watch(5)
      horse.walk([[3,3]],()=>log.push('dropped'))
      watch(1)
      horse.walk([],()=>log.push('c'))
      watch(3)
      return {log,moving:horse.moving,seen}"""])
    assert r['log']==['a','b','c'] and not r['moving'],r
    sound(r['seen'])

def turn(page,k):
    """Right about on the spot, then back along the line: there is a door on the way."""
    r=page.evaluate(MOTION,[k,"""
      let side=0
      horse.walk([[0,-4]])
      watch(12,()=>{side=Math.max(side,Math.abs(horse.root.position.x));return horse.moving})
      watch(1)
      const {x,z}=horse.root.position
      return {x,z,side,seen}"""])
    print(f"  turned round within {r['side']:.2f} of the line, slip {r['seen']['slip']:.4f}")
    assert abs(r['x'])<.05 and abs(r['z']+4)<.05 and r['side']<.4,r
    sound(r['seen'])

def idle(page,k):
    r=page.evaluate(MOTION,[k,"""
      const ears=['earL','earR'].map(bone),old=ears.map(e=>e.quaternion.clone())
      let ear=0
      watch(5,()=>{ear=Math.max(ear,...ears.map((e,i)=>e.quaternion.angleTo(old[i])))})
      return {ear,seen}"""])
    print(f"  an ear turned by {r['ear']:.2f} at rest")
    assert r['ear']>.15,r
    sound(r['seen'])

# A constant instead of Math.random chooses the first scene: name -> number, for the chestnut and for the grey.
SCENES=({'graze':.1,'gaze':.4,'shake':.65,'paw':.9},{'graze':.1,'gaze':.45,'shake':.68,'doze':.9})

def scenes(page,k):
    """The little scenes of a standing horse: each is seen, keeps the hooves in place and gives way to a walk at once."""
    for name,number in SCENES[k].items():
        r=page.evaluate(MOTION,[k,f"""
          const random=Math.random,rest=muzzle(),out={{low:9,side:0,roll:0,feet:[0,0,0,0]}}
          horse.sights=[]
          try{{
            Math.random=()=>{number}
            place(0,0,0)
            // The pause before the first scene, then most of the shortest one.
            watch({'(4+5*' if k else '(2+3*'}{number})*.6+1.4,()=>{{
              const m=muzzle()
              out.low=Math.min(out.low,m.y)
              out.side=Math.max(out.side,Math.abs(m.x))
              out.roll=Math.max(out.roll,Math.abs(bone('head').rotation.z))
              horse.feet().forEach((f,n)=>{{out.feet[n]=Math.max(out.feet[n],f.y)}})
            }})
            out.rest=rest.y
            horse.walk([[0,3]])
            watch(1.5)
            out.gone=horse.root.position.z
            watch(8,()=>horse.moving)
            out.end=horse.root.position.z
          }}finally{{Math.random=random}}
          return {{...out,seen}}"""])
        print(f"  {name}: muzzle {r['rest']:.2f} -> {r['low']:.2f}, {r['side']:.2f} aside, walks {r['gone']:.2f} in 1.5 s")
        front,hind=max(r['feet'][:2]),max(r['feet'][2:])
        assert {'graze':.05<r['low']<.35,'gaze':r['side']>.6,'shake':r['roll']>.2,
                'paw':front>.15 and min(r['feet'][:2])<.01,'doze':r['low']<r['rest']-.3 and hind>.05}[name],(name,r)
        assert name=='paw' or front<.01,(name,r)
        assert r['gone']>.4 and abs(r['end']-3)<.05,(name,r)
        sound(r['seen'])

def feed(page,k):
    for act in ('eat','drink'):
        r=page.evaluate(MOTION,[k,f"""
          const head=()=>{{muzzle();return bone('head').getWorldPosition(horse.root.position.clone()).y}}
          const rest=head()
          horse.act('{act}')
          watch(1.5)
          const down=head(),low=[]
          watch(4,()=>{{low.push(muzzle())}})
          const y=low.map(v=>v.y),z=low.map(v=>v.z)
          horse.act('idle')
          // Shorter than the pause before a scene.
          watch(1.1)
          return {{rest,down,back:head(),y:[Math.min(...y),Math.max(...y)],z:[Math.min(...z),Math.max(...z)],seen}}"""])
        print(f"  {act}: head {r['rest']:.2f} -> {r['down']:.2f} -> {r['back']:.2f}, muzzle y {r['y'][0]:.2f}..{r['y'][1]:.2f}, z {r['z'][0]:.2f}..{r['z'][1]:.2f}")
        assert r['down']<r['rest']-.5 and r['back']>r['rest']-.25,r
        assert .95<r['y'][0] and r['y'][1]<1.4,r
        sound(r['seen'])

def greet(page,k):
    r=page.evaluate(MOTION,[k,"""
      const from=muzzle(),ear=bone('earR').rotation.y
      let out=0,heard=9,looked=9
      horse.act('greet')
      watch(6,t=>{
        const m=muzzle()
        if(t<3)out=Math.max(out,m.z-from.z)
        if(Math.abs(bone('earR').rotation.y-ear)>.3)heard=Math.min(heard,t)
        if(Math.abs(m.x)>.2)looked=Math.min(looked,t)
      })
      return {out,heard,looked,seen}"""])
    if k==0:
        print(f"  greets: muzzle forward by {r['out']:.2f}")
        assert r['out']>.12,r
    else:
        print(f"  greets: ear at {r['heard']:.2f} s, head at {r['looked']:.2f} s")
        assert r['heard']<r['looked']-.2 and r['looked']<3,r
    sound(r['seen'])

def pause(page,k):
    """A long pause between two frames is no jump."""
    far=page.evaluate(MOTION,[k,"""
      horse.walk([[0,3],[2,4]])
      watch(1.2)
      const z=horse.root.position.z,old=bone('upperFL').quaternion.clone()
      horse.update(5)
      return [horse.root.position.z-z,bone('upperFL').quaternion.angleTo(old),watch(1).finite]"""])
    assert 0<far[0]<.1 and far[1]<.5 and far[2],far

def heading(page,k):
    """A walk ends facing along its last segment, however short it is."""
    ends=page.evaluate(MOTION,[k,"""
      const ends=[]
      for(const last of [.5,1,1.5,2,3])for(const bend of [45,90,135,180,-45,-90,-135,-180]){
        const a=bend*Math.PI/180,x=last*Math.sin(a),z=2.5+last*Math.cos(a)
        let end=null
        place(0,0,0)
        horse.walk([[0,2.5],[x,z]],()=>{
          const {position,rotation}=horse.root,off=(rotation.y-a)/Math.PI/2
          end=[Math.abs(off-Math.round(off))*360,Math.hypot(position.x-x,position.z-z)]
        })
        watch(20,()=>horse.moving)
        watch(1)
        ends.push([last,bend,...end])
      }
      // A segment without a length has no direction: the heading stays.
      place(0,0,1)
      horse.walk([[0,0]])
      watch(3,()=>horse.moving)
      return {ends,kept:horse.root.rotation.y,moving:horse.moving,seen}"""])
    off,far=(max(ends['ends'],key=lambda e:e[n]) for n in (2,3))
    print(f"  ends a walk within {off[2]:.1f} degrees and {far[3]:.3f} of the target")
    assert off[2]<3 and far[3]<.05,[e for e in ends['ends'] if e[2]>=3 or e[3]>=.05]
    assert abs(ends['kept']-1)<.01 and not ends['moving'],ends['kept']
    sound(ends['seen'])

def arrive(page,k):
    """A walk that replaces another one at full speed always ends at its last point, even if that is under the horse."""
    r=page.evaluate(MOTION,[k,"""
      const bad=[],worst={away:0,far:0,time:0,extra:0}
      const check=(name,moment,points)=>{
        place(0,0,0)
        horse.walk([[0,9]])
        watch(moment)
        const {position,rotation}=horse.root,{x,z}=position,path=points.map(([a,b])=>[x+a,z+b]),[tx,tz]=path.at(-1)
        const gap=()=>Math.hypot(position.x-tx,position.z-tz)
        let calls=0,away=9,far=0,time=0,swing=0
        horse.walk(path,()=>{calls++;away=gap()})
        watch(12,t=>{time=t;far=Math.max(far,gap());swing=Math.max(swing,Math.abs(rotation.y));return horse.moving})
        watch(.5)
        // Apart from the curve back to the line it turns no further than it has to.
        const extra=swing-Math.abs(rotation.y)
        if(calls!==1||away>.05||gap()>.05||far>1.5||time>8||extra>.4)bad.push([name,moment,calls,...[away,far,time,extra].map(v=>+v.toFixed(2))])
        for(const [key,v] of Object.entries({away,far,time,extra}))worst[key]=Math.max(worst[key],v)
      }
      for(const moment of [1.5,1.75,2,2.25])for(let i=0;i<12;i++){
        const a=i*Math.PI/6,to=d=>[d*Math.sin(a),d*Math.cos(a)]
        for(const d of [.01,.012,.02,.03,.05,.1,.2,.35,.6])check(`${d} at ${i*30}`,moment,[to(d)])
        // The last segment doubles back.
        for(const d of [.1,.25,.4])check(`1 and back ${d} at ${i*30}`,moment,[to(1),to(1-d)])
      }
      return {bad,worst,seen}"""])
    w=r['worst']
    print(f"  replaced by a near point: ends within {w['away']:.3f} and {w['time']:.1f} s, never further than {w['far']:.2f}, turns {w['extra']:.2f} too far, lower leg {r['seen']['flick']:.2f}, hooves {r['seen']['near']:.2f} apart")
    assert not r['bad'],(len(r['bad']),r['bad'][::max(1,len(r['bad'])//6)])
    sound(r['seen'])

def anything(page,k):
    """Any order of commands at any moment, then walks to random points, half of them replaced on the way."""
    runs=[page.evaluate(MOTION,[k,f"""
      let seed={seed}
      const rnd=()=>(seed=seed*16807%2147483647)/2147483647
      for(let i=0;i<120;i++){{
        const n=Math.floor(rnd()*6)
        if(n<2)horse.walk(Array.from({{length:1+n}},()=>[rnd()*6-3,rnd()*6-3]))
        else horse.act(['idle','eat','drink','greet'][n-2])
        watch(rnd()*rnd()*3)
      }}
      return seen"""]) for seed in range(100+k*8,108+k*8)]
    runs+=[page.evaluate(MOTION,[k,f"""
      let seed={5+k}
      const point=()=>[0,0].map(()=>(seed=seed*16807%2147483647)/2147483647*6-3)
      for(let i=0;i<80;i++){{
        place(0,0,0)
        horse.walk([point()])
        if({replaced}){{
          watch((point()[0]+3)/2)
          horse.walk([point()])
        }}
        watch(20,()=>horse.moving)
        watch(1)
        if(horse.moving)throw Error('still walking')
      }}
      return seen"""]) for replaced in ('false','true')]
    worst={key:(min if key in ('low','near') else max)(r[key] for r in runs) for key in runs[0] if key!='landed'}
    print(f"  any order: slip {worst['slip']:.4f}, sharpest turn of a bone {worst['jump']:.2f}, of a lower leg {worst['flick']:.2f}, hooves {worst['near']:.2f} apart")
    for r in runs:
        sound(r)

def buttons(page):
    """Every button is large enough for a finger, and both horses obey."""
    near=lambda:page.evaluate("Math.hypot(...['x','z'].map(a=>viewer.horses[0].root.position[a]-viewer.horses[1].root.position[a]))")
    moving=lambda:page.evaluate('viewer.horses.map(h=>h.moving)')
    for size in ({'width':1360,'height':852},{'width':390,'height':844}):
        page.set_viewport_size(size)
        for name in ('Идти','Есть','Пить','Позвать','Стоять'):
            b=page.get_by_role('button',name=name,exact=True).bounding_box()
            assert b['height']>=48 and b['width']>=48 and b['x']>=0 and b['x']+b['width']<=size['width'] and b['y']+b['height']<=size['height'],(name,b)
    click=lambda name:page.get_by_role('button',name=name,exact=True).click()
    click('Идти')
    page.wait_for_timeout(1500)
    assert moving()==[True,True]
    for i in range(30):
        click(('Идти','Есть','Идти','Пить','Позвать','Идти','Стоять')[i*3%7])
        page.wait_for_timeout(i*37%200)
        assert near()>1.5
    click('Стоять')
    page.wait_for_timeout(2500)
    assert moving()==[False,False]
    # Half an hour of pressing at random: the horses never walk into each other and always set off again.
    for size in ({'width':1360,'height':852},{'width':390,'height':844}):
        page.set_viewport_size(size)
        page.reload()
        page.wait_for_function('window.viewer?.horses.length===2')
        gap,walked=page.evaluate("""()=>{
          const all=[...document.querySelectorAll('button')],[a,b]=viewer.horses.map(h=>h.root.position)
          let seed=11,gap=9
          const rnd=()=>(seed=seed*16807%2147483647)/2147483647
          const run=seconds=>{for(let i=0;i<seconds*60;i++){viewer.step(1/60);gap=Math.min(gap,a.distanceTo(b))}}
          for(let i=0;i<700;i++){
            all[rnd()<.5?0:Math.floor(rnd()*5)].click()
            run(rnd()**2*8)
          }
          all[0].click()
          run(6)
          const from=[a.clone(),b.clone()]
          run(2)
          return [gap,Math.min(a.distanceTo(from[0]),b.distanceTo(from[1]))]
        }""")
        print(f"{size['width']} wide: the horses keep {gap:.2f} apart, then walk {walked:.2f} in 2 s")
        assert gap>1.7 and walked>1,(gap,walked)

if __name__ == '__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
        page=browser.new_page(locale='ru-RU',viewport={'width':1360,'height':852})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:m.type=='error' and errors.append(m.text))
        page.goto(Path('horses.html').resolve().as_uri())
        page.wait_for_function('window.viewer?.horses.length===2')
        shape(page)
        legs(page)
        jaw(page)
        for k,name in enumerate(('chestnut','grey')):
            print(name)
            for check in (walk,turn,heading,arrive,idle,scenes,feed,greet,pause,anything):
                check(page,k)
        buttons(page)
        assert not errors,errors
        browser.close()
    print('Horses passed')
