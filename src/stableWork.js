// The cleaning of the stable: webs, the aisle, the gate and the plates, then the stalls with their barrow.
import * as T from 'three'
import {group,box,cyl,ball,ring,paint,shadow,texture,PI} from './models.js'
import {bake} from './yard.js'

const BIN=new T.Vector3(-4.85,.8,4.6)
// Paper crumpled into a ball.
const crumple=new T.IcosahedronGeometry(1,2)
{
  const at=crumple.attributes.position
  for(let i=0;i<at.count;i++){
    const x=at.getX(i),y=at.getY(i),z=at.getZ(i),r=.86+.16*Math.sin(x*7+y*11)*Math.cos(z*9-x*5)
    at.setXYZ(i,x*r,y*r,z*r)
  }
  crumple.computeVertexNormals()
}
// A few scraps in one heap; a press sends them into the bin.
function scraps(scene,x,z,turn,colors){
  const g=group(scene,x,0,z)
  g.rotation.y=turn
  const blot=shadow(g,0,.008,0,1.1,.95,.4)
  const paper=(color,x,y,z,r)=>{
    const m=new T.Mesh(crumple,new T.MeshStandardMaterial({color,roughness:.9,flatShading:true}))
    m.position.set(x,y,z);m.scale.setScalar(r)
    g.add(m)
  }
  paper(colors[0],-.14,.17,.04,.19);paper(colors[1],.2,.12,-.08,.14)
  const sheet=box(g,colors[2],.08,.03,.24,.36,.025,.24,.01)
  sheet.rotation.set(.12,.5,.1)
  ring(g,colors[3],-.2,.03,-.24,.12,.022).rotation.x=PI/2
  g.traverse(m=>{m.castShadow=false})
  const from=g.position.clone()
  return {p:g,tool:0,name:'Обрывки у ворот',group:'Проход и ворота',sound:'pillow',apply(t){
    g.position.lerpVectors(from,BIN,t)
    g.position.y+=1.3*Math.sin(PI*t)
    g.rotation.y=turn+4*t
    g.scale.setScalar(1-.55*t)
    blot.visible=t===0
    g.visible=t<1
  }}
}

const TAU=PI*2,clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep,any=(a,b)=>a+(b-a)*Math.random()
const DUNG=['#94623a','#7f5230','#a3713f'],GOLD=['#f6da7c','#d9a336','#ffe9a0','#c48a2c'],GREEN=['#b9bf5a','#9aa844','#d9d27a','#86963a']
const pea=new T.SphereGeometry(1,14,10)
function lump(p,i,x,y,z,r){
  const m=new T.Mesh(pea,paint(DUNG[i%3]))
  m.position.set(x,y,z);m.scale.set(r,r*.8,r)
  p.add(m)
}
// Loose stalks; `place(i)` says where each one lies: x, y, z and how far it may stand up.
function stalks(p,n,colors,length,place){
  for(let i=0;i<n;i++){
    const [x,y,z,up=.25]=place(i)
    const m=box(p,colors[i%colors.length],x,y,z,1,1,1)
    m.scale.set(any(.6,1)*length,.02,.022)
    m.rotation.set(0,any(0,PI),any(-up,up),'YXZ')
  }
}
// What moves or goes away has a soft blot instead of a shadow.
const unlit=p=>{p.traverse(m=>{m.castShadow=false});return p}
// An armful of straw or hay on its way from the stock.
function sheaf(scene,colors){
  const g=group(scene,0,0,0)
  ball(g,colors[1],0,0,0,.42,.2,.28)
  stalks(g,70,colors,.5,()=>{const a=any(0,TAU),r=any(.1,1);return [Math.cos(a)*r*.36,any(-.12,.2),Math.sin(a)*r*.26,.5]})
  unlit(bake(g)).visible=false
  return g
}
// Carries `m` from one point to another in a high arc and hides it at both ends.
function fly(m,from,to,u){
  m.visible=u>0&&u<1
  m.position.lerpVectors(from,to,u)
  m.position.y+=2.2*Math.sin(PI*u)
  m.rotation.y=5*u
}

// The barrow drives along these points only: between the things on the floor and the low row in front.
const COLUMN=[-5.95,-.95],LANE=3.55
const SPOTS={home:[COLUMN[0],4.1],lane:[COLUMN[0],LANE],exit:[COLUMN[0],1.7],out:[-9,1.7],turn:[COLUMN[1],LANE],door0:[COLUMN[0],1.6],door1:[COLUMN[1],1.6]}
const BEFORE={home:'lane',exit:'lane',out:'exit',turn:'lane',door0:'exit',door1:'turn'}
const hop=(at,goal)=>{
  for(let n=goal;n;n=BEFORE[n])if(BEFORE[n]===at)return n
  return BEFORE[at]
}
// No thing may lie where the barrow drives to a door and stands.
export const inBarrowWay=(x,z,r)=>z>0&&COLUMN.some(a=>Math.abs(x-a)<.5+r)

function barrowModel(scene){
  const p=group(scene,SPOTS.home[0],0,SPOTS.home[1]),body=group(p,0,0,0),wheels=group(p,0,.24,.34)
  const green='#5fa257',rim='#ecd2a2',wood='#8a5a36'
  const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,transparent:true})
  const blot=shadow(p,0,.016,-.1,1.4,2,.42)
  p.rotation.y=PI
  box(body,green,0,.42,.02,.58,.06,.76)
  for(const s of [-1,1]){
    box(body,green,s*.36,.6,.02,.05,.42,.94,.015).rotation.z=-s*.3
    box(body,rim,s*.425,.8,.03,.07,.05,1.06,.015)
    box(body,wood,s*.32,.48,-.4,.065,.065,1.05,.02).rotation.x=.2
    box(body,'#d9563f',s*.32,.572,-.85,.085,.085,.2,.03).rotation.x=.2
    box(body,wood,s*.3,.2,-.38,.065,.42,.065)
    cyl(wheels,'#454b50',s*.47,0,0,.24,.1).rotation.z=PI/2
    cyl(wheels,'#e6ae3c',s*.47,0,0,.09,.13).rotation.z=PI/2
    for(const a of [0,PI/2])box(wheels,rim,s*.525,0,0,.012,.36,.055).rotation.x=a
  }
  for(const [z,turn] of [[.47,.35],[-.42,-.3]]){
    box(body,green,0,.6,z,.8,.42,.05,.015).rotation.x=turn
    box(body,rim,0,.8,z*1.16,.92,.05,.07,.015)
  }
  bake(body,skin);bake(wheels,skin)
  // Three heaps of load, one upon another.
  const fill=[[.58,.31,8,.12],[.75,.3,8,.14],[.92,.17,5,.15]].map(([y,far,n,r],k)=>{
    const g=group(body,0,0,0)
    for(let i=0;i<n;i++)lump(g,i+k,Math.cos(i*TAU/n+k)*far*.65,y,.02+Math.sin(i*TAU/n+k)*far,r)
    ball(g,DUNG[1],0,y,.02,far*.8,.16,far*1.1)
    stalks(g,7,GOLD,.26,()=>[any(-far,far)*.6,y+.16,any(-far,far),.4])
    bake(g,skin).visible=false
    return g
  })
  const hits=box(body,new T.MeshBasicMaterial({visible:false}),0,.7,-.05,1.05,1,1.5)
  unlit(p)
  return {p,body,wheels,fill,hits,fade(a){skin.opacity=a;blot.material.opacity=.42*a;p.visible=a>0}}
}
// It comes to the stall where the fork works. Full, it stands there until a press sends it out.
function createBarrow(scene,stable,jobs,heaps){
  const model=barrowModel(scene),{p,body,wheels,fill,hits}=model
  // `load` counts at once, `shown` when a heap has landed. `away`: it is being emptied and takes nothing.
  let load=0,shown=0,away=false,side=0,at='home',next=null,goal='home'
  const left=k=>heaps.some(h=>h.stall===k&&!h.done)
  const show=n=>{shown=n;fill.forEach((g,i)=>{g.visible=i<n})}
  const station=()=>{
    const k=[side,1-side].find(k=>left(k)&&!stable.inside(k))
    return k===undefined?null:'door'+k
  }
  function empty(){
    if(!load||away)return false
    load=0
    away=true
    goal='out'
    return true
  }
  return {
    p,empty,
    get load(){return load},
    hit:ray=>load>0&&!away&&ray.intersectObject(hits,false).length>0,
    come(){if(!away&&load<3)goal=station()||goal},
    take(k){load++;side=k;goal='door'+k},
    land:()=>show(load),
    refusal:()=>away?{p,height:1.1,text:'Подождите: тачка сейчас вернётся'}:load>2?{p,height:1.1,text:'Тачка полна: нажмите на неё'}:null,
    call(){
      // Only while its load keeps the fork from a heap; high enough to leave the plate of the door free.
      if(away||shown<3||!station())return null
      return {advice:{barrow:p},text:'Опорожните тачку',name:'Опорожните тачку',at:p.position.clone().setY(1.75)}
    },
    set(n){
      load=n
      show(n)
      side=heaps.filter(h=>h.done).at(-1)?.stall??0
      if(n)at=goal='door'+side
      p.position.set(SPOTS[at][0],0,SPOTS[at][1])
    },
    tick(dt){
      dt=Math.min(dt,.1)
      if(load&&jobs.every(j=>j.done))empty()
      if(!next&&at!==goal)next=hop(at,goal)
      // Along the aisle it looks ahead; to a door and back it always faces the stalls.
      const dx=next?SPOTS[next][0]-p.position.x:0,dz=next?SPOTS[next][1]-p.position.z:0
      const off=(Math.abs(dx)>.01?PI+Math.sign(-dx)*PI/2:PI)-p.rotation.y,far=Math.hypot(dx,dz)
      p.rotation.y+=clamp(off,-9*dt,9*dt)
      const step=next&&Math.abs(off)<.5?Math.min(5.2*dt,far):0
      if(step){
        p.position.x+=dx/far*step;p.position.z+=dz/far*step
        wheels.rotation.x+=step/.24*(dz>.01?-1:1)
      }
      if(next&&step===far){
        at=next
        next=null
        if(at==='out'){show(0);goal=station()||'home'}
        if(at==='exit'&&goal!=='out')away=false
      }
      body.rotation.x+=((next?.13:0)-body.rotation.x)*Math.min(1,dt*9)
      model.fade(clamp((p.position.x+8.9)/.9,0,1))
    }
  }
}

// A cosy heap: two forkfuls that fly into the barrow one after the other.
const HEAPS=[[[-7,-2.05],[-3.45,-3.3],[-6.75,-4.3]],[[1.7,-2.15],[1.75,-3.75],[-1.1,-4.3]]]
function dungHeap(scene,stable,k,x,z){
  const p=group(scene,x,0,z),blot=shadow(p,0,.02,0,1.75,1.55,.5),from=new T.Vector3(),to=new T.Vector3()
  // The upper forkful is a small mound, the lower one a wide mound with lumps round its foot.
  const parts=[[.37,.24,5],[.2,.5,11]].map(([y,wide,n],low)=>{
    const g=group(p,0,0,0)
    ball(g,DUNG[1],0,y-.05,0,wide,low?.27:.2,wide*.9)
    for(let i=0;i<n;i++){
      const a=i*TAU/n+low,r=wide*(i%2?.72:.86)
      lump(g,i,Math.cos(a)*r,y+(i%2?.03:-.08),Math.sin(a)*r*.9,low?any(.12,.17):any(.09,.12))
    }
    stalks(g,low?16:8,GOLD,.3,()=>{
      const a=any(0,TAU),r=any(.2,.9)
      return [Math.cos(a)*r*wide,y-.05+(low?.29:.22)*Math.sqrt(1-r*r)+.02,Math.sin(a)*r*wide*.9,.35]
    })
    return unlit(bake(g))
  })
  return {p,tool:9,name:'Навоз',group:'Убрать денники',sound:'dung',stall:k,grab:.75,height:.6,
    want:'Сначала уберите навоз вилами',say:'Уберите навоз',
    blocked:()=>stable.occupied(k)||stable.barrow.refusal(),
    onStart:()=>stable.barrow.take(k),
    onStep(_,animate){if(animate)stable.barrow.land()},
    apply(t){
      // The barrow may still be on its way: they fly to where it is now.
      to.copy(stable.barrow.p.position).sub(p.position).setY(.85)
      parts.forEach((part,i)=>{
        const u=smooth(t,.12+i*.38,.6+i*.38)
        part.position.lerpVectors(from,to,u)
        part.position.y+=1.5*Math.sin(PI*u)
        part.scale.setScalar(1-.4*u)
        part.visible=u<1
      })
      blot.visible=t<.6
    }}
}
// The ball of the chestnut lies under a heap until that one is taken away, then it rolls out.
function hideBall(heap,ball){
  const under=heap.p.position,{apply,onStart}=heap,skin=ball.visual.children.at(-1)
  heap.onStart=()=>{
    onStart()
    if(!ball.done)ball.origin.set(-5.7,.008,-3.2)
  }
  heap.apply=t=>{
    apply(t)
    if(ball.done)return
    const u=1-(1-smooth(t,.45,1))**2
    ball.hidden=t<1
    ball.p.visible=t>.45
    ball.p.position.lerpVectors(under,ball.origin,u)
    skin.rotation.z=-4*(1-u)
  }
  const cover=()=>{
    const lost=ball.hidden=!heap.done&&!ball.done
    ball.p.visible=!lost
    if(lost)ball.p.position.copy(ball.origin.set(under.x,.008,under.z))
  }
  cover()
  return cover
}

// Half of a deep golden bed; its edges run down into the floor.
const WIDE=2.75,LONG=4.95
function bedding(){
  const map=texture(512,512,(c,w,h)=>{
    c.fillStyle='#d6a53f';c.fillRect(0,0,w,h)
    c.lineCap='round'
    for(let i=0;i<2600;i++){
      const x=any(0,w),y=any(0,h),a=any(0,PI),l=any(10,26)
      c.strokeStyle=['#f3d06a','#b98430','#ffe597','#e2b34c','#a87428'][i%5];c.lineWidth=any(2,4)
      c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()
    }
  })
  const lift=(x,z)=>{
    const edge=Math.min(WIDE/2-Math.abs(x),LONG/2-Math.abs(z))
    return .15*smooth(edge,-.02,.3)*(1+.35*Math.sin(x*4.1+z*2.3)*Math.cos(z*3.7-x))-.01
  }
  const g=new T.PlaneGeometry(WIDE,LONG,22,38).rotateX(-PI/2),at=g.attributes.position
  for(let i=0;i<at.count;i++)at.setY(i,lift(at.getX(i),at.getZ(i)))
  g.computeVertexNormals()
  const loose=new T.Group()
  stalks(loose,230,GOLD,.42,()=>{
    const x=any(-1,1)*(WIDE/2-.12),z=any(-1,1)*(LONG/2-.12)
    return [x,lift(x,z)+.02,z,.22]
  })
  return {soft:new T.Mesh(g,new T.MeshStandardMaterial({map,roughness:.95})),loose:bake(loose).children[0]}
}
// Where straw, hay and water are taken from: the bales, the feed chest and the barrel.
const BALES=new T.Vector3(.75,1.1,4.6),CHEST=new T.Vector3(6,1,4.55),BARREL=new T.Vector3(3.9,1.05,4.55)

export function buildWork({scene,stain,jobs,items},stable){
  // `grab` is how far from its middle a stain answers.
  function dirt(tool,look,name,task,x,y,z,size,wall,grab){
    stain(tool,scene,x,y,z,size,wall,{name,look,group:task})
    const job=Object.assign(jobs.at(-1),{grab}),{map}=job.p.material
    // All but the webs darken in the evening like the floor under them.
    if(look!=='cobweb'){
      job.p.material=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false})
      job.p.receiveShadow=true
    }
    return job
  }
  const webs=[[-1.72,3.02,-5.04,1.5],[7.08,3.16,.16,1.25],[7.12,3.3,-5.08,1.25]].map(([x,y,z,size])=>
    dirt(10,'cobweb','Паутина','Снять паутину',x,y,z,size,true,size/2))
  // The first one hangs in the corner on its left: right of the middle post no bubble covers it.
  // It is bigger, to be seen against the grass.
  const {map}=webs[0].p.material
  map.wrapS=T.RepeatWrapping;map.repeat.x=-1
  const aisle='Проход и ворота'
  for(const [x,z] of [[.35,1.15],[-7,1.75]])dirt(10,'straw','Солома в проходе',aisle,x,.013,z,1.6,false,.7)
  // One trail from the gate to the door of the chestnut.
  for(const [x,z] of [[-2.75,3.8],[-3.72,2.53],[-4.7,1.25]])
    dirt(11,'hoof','Следы копыт',aisle,x,.012,z,1.5,false,.7).p.rotation.z=.65
  jobs.push(
    scraps(scene,-3.1,4.75,.4,['#fffaf0','#e9574a','#f4efe2','#e8792e']),
    scraps(scene,-1.75,4.75,2.2,['#f2b83a','#fffaf0','#6fb7d6','#e8792e']),
    scraps(scene,-1.35,3.75,4.1,['#fffaf0','#6fb7d6','#e9574a','#e8792e'])
  )
  const rag='Таблички и доски'
  for(const x of [-5.2,0])dirt(2,'grime','Пыль на табличке',rag,x,.64,.27,.8,true,.5)
  // The boards behind the grey: out of reach while it stands there, and to be wiped before it returns.
  Object.assign(dirt(2,'damp','Брызги на досках',rag,1.55,.48,-5.12,1.15,true,.5),
    {stall:1,want:'Протрите тряпкой брызги на досках',say:'Протрите доски',blocked:()=>stable.occupied(1)})

  // The stalls: every task has `stall`, or the horse would shut it in for good.
  const heaps=HEAPS.flatMap((list,k)=>list.map(([x,z])=>dungHeap(scene,stable,k,x,z)))
  jobs.push(...heaps)
  const barrow=stable.barrow=createBarrow(scene,stable,jobs,heaps)
  stable.calls.push(barrow.call)
  const cover=hideBall(heaps[1],items.find(it=>it.key==='s-ball-leaf'))
  // The first unfinished one of these comes before the task that asks.
  const before=(k,list)=>{
    const job=list.find(j=>j.stall===k&&!j.done)
    return job?{p:job.p,height:job.height,text:job.want,tool:job.tool}:null
  }
  const STALLS=[-5.2,0]
  const mats=STALLS.map((x,k)=>Object.assign(dirt(11,'muck','Грязный мат','Убрать денники',x,.011,-3,4.7,false,1.7),
    {stall:k,want:'Сначала вымойте мат щёткой',say:'Вымойте мат',blocked:()=>stable.occupied(k)||before(k,heaps)}))
  for(const {p} of mats)p.scale.y=4
  const {soft,loose}=bedding(),straw=sheaf(scene,GOLD)
  STALLS.forEach((x,k)=>[-1,1].forEach(s=>{
    // The task lies where the floor is seen, its bed round the middle of the stall.
    const p=group(scene,x+s*1.2,0,-3),bed=group(p,0,0,.4),to=p.position.clone().setY(.3)
    for(const m of [soft,loose]){const half=bed.add(m.clone()).children.at(-1);half.castShadow=false;half.receiveShadow=true}
    bed.visible=false
    jobs.push({p,tool:9,name:'Постелите солому',group:'Постелить солому',sound:'straw',stall:k,grab:1.3,height:.2,thanks:'Мягко!',
      want:'Сначала постелите солому вилами',say:'Постелите солому',blocked:()=>stable.occupied(k)||before(k,[...heaps,...mats]),
      apply(t){
        const u=smooth(t,.45,1)
        fly(straw,BALES,to,smooth(t,0,.55))
        bed.visible=u>0
        bed.scale.set(s*(.25+.75*u),.2+.8*u,.25+.75*u)
      }})
  }))
  // The place of a hand task, met by the pointer itself.
  const touch=(p,y,w,h,d)=>[box(p,new T.MeshBasicMaterial({visible:false}),0,y,0,w,h,d)]
  STALLS.forEach((x,k)=>{
    const pour=group(scene,0,0,0)
    ball(pour,'#8fd0ea',0,0,0,.17,.2,.17)
    for(const [px,y,z,r] of [[.2,.14,.05,.07],[-.17,.18,-.1,.08],[.02,.3,.1,.06],[-.08,-.22,.12,.06]])ball(pour,'#bfe6f5',px,y,z,r)
    unlit(pour).visible=false
    const p=group(scene,x-1.75,1.047,-4.83),water=cyl(p,new T.MeshStandardMaterial({color:'#6cc0e2',roughness:.25}),0,0,0,.226,.012,.226,28)
    ring(water,'#d5f1fb',.03,.008,.02,.11,.008).rotation.x=PI/2
    unlit(water).visible=false
    const to=p.position.clone()
    jobs.push({p,hits:touch(p,-.2,.56,.5,.56),tool:0,name:'Налейте воды',group:'Вода и сено',sound:'water',stall:k,height:.25,
      want:'Сначала налейте воды: нажмите на ведро',say:'Налейте воды',blocked:()=>stable.occupied(k)||stable.lacks('s-bucket',k),
      apply(t){
        const u=smooth(t,.6,1)
        fly(pour,BARREL,to,smooth(t,0,.75))
        water.visible=u>0
        water.scale.set(.3+.7*u,1,.3+.7*u)
      }})
  })
  STALLS.forEach((x,k)=>{
    // Between the back of the rack at x+2.5 and its slanting bars.
    const hay=sheaf(scene,GREEN),p=group(scene,x+2.28,1.2,-2),full=group(p,0,0,0),to=p.position.clone().setY(1.6)
    for(const [dx,y,r] of [[.08,-.2,.1],[.02,.02,.17],[-.03,.2,.22]])ball(full,GREEN[1],dx,y,0,r,.17,.6)
    stalks(full,190,GREEN,.4,i=>{
      const y=any(-.36,.36),deep=.06+.3*(y+.36)/.72
      return [.17-any(.3,1.12)*deep,y+(i%3?0:.1),any(-.58,.58),.9]
    })
    unlit(bake(full)).visible=false
    jobs.push({p,hits:touch(p,-.1,.5,.7,1.35),tool:0,name:'Положите сено',group:'Вода и сено',sound:'straw',stall:k,height:.35,
      want:'Сначала положите сено: нажмите на кормушку',say:'Положите сено',blocked:()=>stable.occupied(k),
      apply(t){
        const u=smooth(t,.6,1)
        fly(hay,CHEST,to,smooth(t,0,.75))
        full.visible=u>0
        full.scale.set(1,.3+.7*u,.6+.4*u)
      }})
  })
  Object.assign(stable,{
    // In the end the barrow empties itself.
    save:()=>({load:jobs.every(j=>j.done)?0:barrow.load}),
    load({load=0}){cover();barrow.set(load)}
  })
}
