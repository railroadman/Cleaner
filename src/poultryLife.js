// Everything alive in the poultry house: eight birds, their ways out and back and the doors that open for them.
import * as T from 'three'
import {box,shadow,PI} from './models.js'
import {createBird} from './poultryBirds.js'

const CENTRES=[-5,0,5],WHOM=['кур','гусей','индеек'],WHERE=['курятника','гусятника','индюшатника']
// Water of the pool: its middle, the ellipse the geese swim and its level.
const SWIM={x:0,z:-.75,a:.85,b:.42,y:.22}
// Where the bubble of each back door floats, and the way through it: inside, then outside.
const WAY=[-5.6,1.6,5.9].map(x=>[[x,-3.8,0],[x,-5.1,0]])
// Each bird: its section, home [x,z,y] and heading, how it rests there, the way from home to the door
// and its place on the grass. `leave` are steps: points to walk or a name of something to do.
const BIRDS=[
  {kind:'hen',look:0,k:0,home:[-3.7,-3.85,.14],face:.2,rest:'sit',leave:['rise',[[-4.6,-3.1,0]]],spot:[-5.4,-6.8]},
  {kind:'hen',look:1,k:0,home:[-6.65,-1.6,1.03],face:.25,rest:'idle',leave:['flap',[[-6.55,-.95,0],[-6,-2.7,0]]],spot:[-4.5,-5.8]},
  {kind:'hen',look:2,k:0,home:[-5.85,-1.6,1.03],face:-.2,rest:'idle',leave:['flap',[[-5.75,-.95,0],[-5.5,-2.7,0]]],spot:[-3.3,-6.6]},
  {kind:'goose',look:0,k:1,home:[-.4,-3.7,.24],face:.3,rest:'sit',leave:['rise',[[.75,-2.75,0]]],spot:[.1,-5.9]},
  {kind:'goose',look:1,k:1,rest:'swim',phase:0,spot:[1.6,-6.9]},
  {kind:'goose',look:2,k:1,rest:'swim',phase:PI,spot:[-.9,-6.8]},
  {kind:'turkey',look:0,k:2,home:[3.8,-3.75,.14],face:.2,rest:'sit',leave:['rise',[[5.1,-2.8,0]]],spot:[4.6,-6.2]},
  {kind:'turkey',look:1,k:2,home:[5.9,-1.1,.65],face:-.25,rest:'idle',leave:['flap',[[5,-.5,0],[4.95,-2.6,0]]],spot:[6.2,-6.9]}
]
const SIZE={hen:1,goose:.85,turkey:.9}
const HIT={hen:[.75,1,.85],goose:[.9,1.6,1.3],turkey:[1.2,1.55,1.1]}
const lap=(phase,from=0)=>Array.from({length:12},(_,i)=>{
  const a=phase+from+(i+1)/12*PI*2
  return [SWIM.x+Math.sin(a)*SWIM.a,SWIM.z+Math.cos(a)*SWIM.b,SWIM.y]
})
const rand=(a,b)=>a+(b-a)*Math.random()
// Where each section strolls on the grass, left to right: clear of the panel and of the buttons at the corners.
const PEN=[[-5.6,-2.9],[-2.1,2.1],[2.9,6.4]]
// How long a bird stands after each thing it does on the grass.
const LASTS={peck:1.35,dip:1.9,flap:1.2,shake:1.2,look:2.4}
// What a bird does first once it is out, each kind its own.
const OPENING={hen:['peck','peck','peck'],goose:['flap','look','flap'],turkey:['shake','shake','look']}
// What it may do between two walks; a name that comes twice comes up twice as often.
const GRASS={
  hen:['peck','peck','peck','peck','look','flap'],
  goose:['dip','dip','dip','look','flap','shake'],
  turkey:['peck','peck','shake','shake','look','flap']
}

// The water and the bed of the pool while it is dirty and once it is clean.
const MURKY=new T.Color('#647f3c'),CLEAR=new T.Color('#45c4f0'),GRIMY=new T.Color('#565c3c'),WASHED=new T.Color('#8fd0e0')

// Glints and ripples over the pool: a burst when it comes clean, a few twinkles afterwards.
function sheen(scene){
  const star=new T.Shape()
  for(let i=0;i<8;i++){
    const a=i*PI/4,r=i%2?.16:1
    star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
  }
  const shape=new T.ShapeGeometry(star)
  const glints=Array.from({length:22},(_,i)=>{
    const m=new T.Mesh(shape,new T.MeshBasicMaterial({color:i%3?'#ffffff':'#fff2a8',transparent:true,depthWrite:false,depthTest:false}))
    const a=i*2.4,r=Math.sqrt((i+.5)/22)
    m.position.set(Math.cos(a)*r*1.35,0,SWIM.z+Math.sin(a)*r*.82)
    m.rotation.x=-.515
    m.renderOrder=5
    m.visible=false
    scene.add(m)
    return m
  })
  const rings=Array.from({length:3},()=>{
    const m=new T.Mesh(new T.RingGeometry(.9,1,48),new T.MeshBasicMaterial({color:'#e8fbff',transparent:true,depthWrite:false}))
    m.rotation.x=-PI/2
    m.visible=false
    scene.add(m)
    return m
  })
  let left=0,rippling=false,age=0
  return {
    start(seconds,ripple){left=seconds;rippling=!!ripple;age=0},
    tick(dt,time,level,clear){
      left=Math.max(0,left-dt);age+=dt
      const y=Math.max(.05,level)+.05
      glints.forEach((m,i)=>{
        const burst=left>0,idle=clear&&i%4===0
        const s=burst?Math.max(0,Math.sin(time*5+i*1.9))**2*.2*Math.min(1,left):idle?Math.max(0,Math.sin(time*1.7+i*2.3))**8*.11:0
        m.visible=s>.005
        m.position.y=y+(burst?.12*Math.sin(time*2+i):0)
        m.scale.setScalar(s)
      })
      rings.forEach((m,i)=>{
        const u=(age/1.5-i*.33)%1,on=rippling&&left>0&&age/1.5>i*.33
        m.visible=on
        if(!on)return
        m.position.set(0,y-.03,SWIM.z)
        m.scale.set(.2+u*1.3,.14+u*.82,1)
        m.material.opacity=(1-u)*.8
      })
    }
  }
}

export function createDwellers({scene,jobs},{walls,fences,water,bed,buoy}){
  const shining=sheen(scene)
  // How far the water and the bed have turned from dirty to clean.
  let fresh=0,washed=0
  const hidden=new T.MeshBasicMaterial({visible:false})
  const flock=BIRDS.map(plan=>{
    const bird=createBird(plan.kind,plan.look),size=SIZE[plan.kind]
    bird.root.scale.setScalar(size)
    scene.add(bird.root)
    // It moves on every frame: a soft blot stands in for its shadow.
    bird.root.traverse(m=>{m.castShadow=false})
    const blot=shadow(bird.root,0,.012,0,plan.kind==='hen'?.9:1.3,plan.kind==='hen'?1.1:1.6,.36)
    const [w,h,d]=HIT[plan.kind],hit=box(bird.root,hidden,0,h/2,0,w,h,d)
    hit.castShadow=hit.receiveShadow=false
    if(plan.phase!==undefined){
      const [x,z,y]=lap(plan.phase,-PI/6)[0]
      Object.assign(plan,{home:[x,z,y],face:plan.phase?-PI/2:PI/2})
    }
    return {...plan,bird,blot,hit,queue:[],hold:0,next:rand(2,8),dip:plan.phase?3.4:1.6}
  })
  const sections=walls.map((wall,k)=>({wall,here:true,out:false,busy:false,open:0,pending:0,
    birds:flock.filter(b=>b.k===k)}))

  // Puts a bird at once at home or out on the grass.
  function put(b,out){
    const [x,z,y]=out?[...b.spot,0]:b.home
    b.queue=[];b.hold=0;b.goal=null
    if(out)b.next=rand(.2,1.5)
    b.bird.place(x,z,out?.3*Math.sign(b.spot[0]-CENTRES[b.k]):b.face,y)
    b.bird.act(out?'rise':b.rest)
  }
  function settle(k,out){
    const s=sections[k]
    Object.assign(s,{out,here:!out,busy:false,pending:0,open:0})
    for(const b of s.birds)put(b,out)
  }
  // The steps of the way out of one bird, or of the way back.
  function route(b,out){
    const [inside,outside]=WAY[b.k],spot=[...b.spot,0]
    if(b.rest==='swim'){
      const ramp=[[1.05,.13,.33],[1.8,.92,0]],edge=[.55,-.25,SWIM.y]
      return out
        ?[[[...edge]],'rise',[ramp[0]],[ramp[1]],'shake',[[2.1,0,0],[2.05,-2.6,0]],[inside,outside,spot]]
        :[[outside,inside],[[2.05,-2.6,0],[2.1,0,0],ramp[1]],[ramp[0]],'swim',[edge,b.home]]
    }
    if(out)return [...b.leave,[inside,outside,spot]]
    const back=b.leave.filter(Array.isArray).flatMap(points=>points).reverse()
    return [[outside,inside],[...back,b.home],b.rest]
  }
  function next(b,dt){
    if(b.bird.moving)return
    if(b.hold>0){b.hold-=dt;return}
    const step=b.queue.shift()
    if(step===undefined)return
    if(typeof step==='number')b.hold=step
    else if(typeof step==='string'){
      if(step==='rise')say(b)
      else if(step==='flap')dwellers.hear?.('flap',b.bird.root)
      // Only a goose fresh out of the pool splashes.
      else if(step==='shake'&&!sections[b.k].out)dwellers.hear?.('splash',b.bird.root)
      b.bird.act(step)
      b.hold=step==='shake'?1.1:step==='flap'?.5:step==='rise'?.5:0
    }else if(typeof step==='function')step()
    else b.bird.walk(step)
  }

  const say=b=>dwellers.hear?.({hen:'cluck',goose:'honk',turkey:'gobble'}[b.kind],b.bird.root)
  // Seconds to the next voice heard on its own, and to the answer of a turkey to a creaking door.
  let chatter=4,reply=0
  // The steps of one thing done on the grass, turned so that the player sees it.
  function doing(b,names){
    const aside=names[0]==='peck'||names[0]==='dip'
    const turn=names[0]==='shake'&&b.kind==='turkey'?0:(Math.random()<.5?-1:1)*rand(aside?.9:.2,aside?1.5:.9)
    return [()=>b.bird.face(turn),.45,...names.flatMap(name=>[name,LASTS[name]])]
  }
  // A short walk on the grass of its own section, to a spot clear of the others.
  function wander(b){
    const {x,z}=b.bird.root.position,others=flock.filter(o=>o!==b&&o.k===b.k)
    const clear=([u,v])=>Math.min(...others.map(o=>{
      const [ox,oz]=o.goal??[o.bird.root.position.x,o.bird.root.position.z]
      return Math.hypot(u-ox,v-oz)
    }))
    let best=null,room=-1
    for(let i=0;i<8&&room<1;i++){
      const spot=[T.MathUtils.clamp(x+rand(-1.7,1.7),...PEN[b.k]),T.MathUtils.clamp(z+rand(-1.1,1.1),-7.5,-5.4)]
      const free=Math.min(clear(spot),Math.hypot(spot[0]-x,spot[1]-z)*2)
      if(free>room){room=free;best=spot}
    }
    b.goal=best
    b.bird.walk([[...best,0]])
  }
  // What a bird does on its own while nothing is asked of it.
  function live(b,dt){
    const s=sections[b.k],{bird}=b
    if(s.busy||b.queue.length||bird.moving)return
    if(s.out){
      if((b.next-=dt)>0)return
      b.next=rand(.3,1.4)
      if(Math.random()<.5)wander(b)
      else{
        const list=GRASS[b.kind],name=list[Math.floor(rand(0,list.length))]
        b.queue=doing(b,name==='peck'?['peck','peck']:[name])
      }
      return
    }
    if(b.rest==='swim'){
      bird.walk(lap(b.phase,b.turns=(b.turns??-PI/6)+PI*2))
      return
    }
    if((b.next-=dt)>0)return
    b.next=rand(5,11)
    const i=flock.indexOf(b)
    if(i===2){
      // Down the ladder, over its last step, a peck and back up.
      const down=[[-5.45,-1.6,1.03],[-5.27,-1.29,.7],[-5.1,-1,.36],[-4.7,-.4,0]]
      b.queue=[[...down],'peck',1.6,[...down.slice(0,-1)].reverse().concat([b.home]),()=>bird.face(b.face)]
      b.next=rand(9,15)
    }else if(i===1)bird.act(Math.random()<.6?'flap':'look')
    else if(i===7)bird.act(Math.random()<.5?'shake':'flap')
    else bird.act(b.kind==='hen'?'peck':b.kind==='goose'?'look':'shake')
  }

  sections.forEach((s,k)=>{
    const {wall}=s
    const job={p:wall.latch,tool:0,name:'Засов '+WHERE[k],group:'Птицы',sound:'shut',steps:[0,0],step:0,height:.2}
    job.blocked=()=>job.step?dwellers.ready(k):null
    // Tells whether it has started: birds on their way are not called again.
    job.walk=done=>{
      if(s.busy)return false
      const out=!s.out
      s.busy=s.here=true
      dwellers.hear?.('creak',wall.latch)
      reply=.8
      wall.bolt.position.x=-wall.side*.24
      s.pending=s.birds.length
      s.birds.forEach((b,i)=>{
        // The one that was out for a stroll starts from where it is.
        if(b.bird.moving)b.bird.walk([[b.bird.root.position.x,b.bird.root.position.z]])
        b.hold=0
        b.goal=null
        b.queue=[(out?.5:.8)+i*.9,...route(b,out),()=>{
          if(!out)b.bird.face(b.face)
          if(--s.pending)return
          s.out=out;s.here=!out;s.busy=false
          done()
        },...out?doing(b,OPENING[b.kind]):[]]
      })
      return true
    }
    // The bolt goes home once the birds are through.
    job.apply=t=>{wall.bolt.position.x=-wall.side*.24*(1-T.MathUtils.smoothstep(t,.6,1))}
    job.onStep=(reached,animate)=>{if(!animate)settle(k,reached===1)}
    s.job=job
    jobs.push(job)
    settle(k,false)
  })

  // Hidden boxes over the latches, so that a finger finds them.
  const latches=sections.map(s=>{
    const hit=box(s.wall.latch,hidden,0,0,.1,.7,.6,.3)
    hit.castShadow=hit.receiveShadow=false
    return hit
  })
  let time=0
  const dwellers={
    // `hear(name,p,material)` is set by the game and plays a sound at `p`.
    hear:null,
    // The section looked at close up, or null.
    focused:null,
    enter(){},
    // The eggs hang on here once they are built.
    eggs:null,
    // How high the water of the pool stands, whether its bowl has been scrubbed and filled afresh.
    level:SWIM.y,
    scrubbed:false,
    clear:false,
    shine(seconds,ripple){
      shining.start(seconds,ripple)
      dwellers.hear?.('shine',water)
    },
    // The boat hangs on here once the things are built.
    boat:null,
    latch:k=>sections[k].wall.latch,
    sign:k=>fences[k].sign,
    busy:k=>sections[k].busy,
    // Has the bird that sits on the nest stepped off it?
    away(k){
      const b=sections[k].birds[0],{x,z}=b.bird.root.position
      return Math.hypot(x-b.home[0],z-b.home[1])>.45
    },
    // Where a label about a thing points: at its drawer while that is shut.
    where:it=>it.drawer!==undefined&&!it.done&&it.hidden?dwellers.drawers.front(it.drawer):it.p,
    // The drawers hang on here once they are built.
    drawers:null,
    // The sitting bird raises itself for a moment and settles again.
    stir(k){
      const s=sections[k],b=s.birds[0]
      if(s.busy||s.out||b.queue.length||b.bird.moving)return
      b.queue=['rise',['peck','look','shake'][k],1.2,'sit']
      b.next=rand(6,11)
    },
    tick(dt,calm){
      // Time in a hidden tab does not count.
      dt=Math.min(dt,.1)
      time+=dt
      for(const b of flock){
        next(b,dt)
        // A bird let out lives on even where the system asks for less motion: the yard is there to watch it.
        const still=calm&&!sections[b.k].out
        if(!still){
          live(b,dt)
          if(b.rest==='swim'&&!sections[b.k].busy&&!sections[b.k].out&&(b.dip-=dt)<0){b.dip=3.6;b.bird.act('dip');dwellers.hear?.('splash',b.bird.root)}
        }
        b.bird.update(dt,still)
        // The blot stays on the floor under a bird that sits high or swims.
        const {y}=b.bird.root.position
        b.blot.visible=y<.1
      }
      water.position.y=dwellers.level+(calm?0:Math.sin(time*1.6)*.006)
      buoy.position.y=Math.max(.02,dwellers.level)+(calm?0:Math.sin(time*2.1)*.008)
      if(reply>0&&(reply-=dt)<=0)say(flock[7])
      if(!calm&&(chatter-=dt)<0){chatter=rand(5,12);say(flock[Math.floor(rand(0,flock.length))])}
      // A drained pool shows its bottom.
      water.visible=dwellers.level>.03
      fresh=T.MathUtils.clamp(fresh+(dwellers.clear?1:-1)*dt/.9,0,1)
      washed=T.MathUtils.clamp(washed+(dwellers.scrubbed?1:-1)*dt/.9,0,1)
      // Water running into a scrubbed bowl is clean from the first drop.
      const clean=dwellers.scrubbed&&dwellers.level<.2?1:fresh
      water.material.color.lerpColors(MURKY,CLEAR,clean)
      water.material.opacity=T.MathUtils.lerp(.9,.6,clean)
      bed.material.color.lerpColors(GRIMY,WASHED,washed)
      shining.tick(dt,time,dwellers.level,dwellers.clear)
      const boat=dwellers.boat?.it
      if(boat?.done&&!calm){
        boat.p.position.y=Math.sin(time*2.1)*.012
        boat.p.rotation.set(Math.sin(time*1.3)*.05,Math.sin(time*.45)*.5,Math.sin(time*1.7)*.06)
      }
      dwellers.eggs?.tick(dt)
      dwellers.drawers?.tick(dt)
      sections.forEach((s,k)=>{
        const {wall}=s
        // The board over the latch turns its sign to the player once nothing holds the birds back.
        wall.board.rotation.y+=T.MathUtils.clamp((dwellers.ready(k)?PI:0)-wall.board.rotation.y,-dt*6,dt*6)
        s.open=T.MathUtils.clamp(s.open+(s.busy?1:-1)*dt/.6,0,1)
        wall.door.position.x=wall.x+wall.slide*1.45*T.MathUtils.smoothstep(s.open,0,1)
        const goal=s.here?1:.2,{opacity}=wall.skin
        if(opacity!==goal){
          wall.skin.opacity=goal>opacity?Math.min(goal,opacity+dt*1.6):Math.max(goal,opacity-dt*1.6)
          wall.skin.depthWrite=wall.skin.opacity>.9
        }
      })
      fences.forEach(({rails},k)=>{
        const goal=dwellers.focused===k?.28:1
        rails.scale.y+=T.MathUtils.clamp(goal-rails.scale.y,-dt*3,dt*3)
      })
    },
    inside:k=>sections[k].here,
    // Why nothing can be done in a section yet: its birds are to be let out first.
    occupied(k){
      const {here,busy,out,wall}=sections[k]
      return here?{p:wall.latch,height:.2,text:busy?'Подождите, птицы '+(out?'возвращаются':'выходят'):'Сначала выпустите '+WHOM[k]+': нажмите на засов'}:null
    },
    // What is still needed before the birds of a section come back.
    ready:()=>null,
    calls:sections.map((s,k)=>()=>{
      const {job}=s
      if(job.done||s.busy||job.step&&dwellers.ready(k))return null
      const text=job.step?'Вернуть':'Выпустить'
      return {job,text,name:text+' '+WHOM[k],at:new T.Vector3(s.wall.x,1.8,-4.4)}
    }),
    // The unfinished task under the pointer: a latch, or a bird of its section.
    handAt(ray){
      const near=sections.flatMap((s,k)=>[latches[k],...s.birds.map(b=>b.hit)].map(hit=>[ray.intersectObject(hit,false)[0]?.distance,s.job]))
        .filter(([d])=>d).sort((a,b)=>a[0]-b[0])[0]
      return near&&!near[1].done?near[1]:null
    },
    sectionBox:k=>k===3
      ?new T.Box3(new T.Vector3(-7.5,0,1.5),new T.Vector3(7.5,1.5,4.5))
      :new T.Box3(new T.Vector3(CENTRES[k]-2.55,0,-4.5),new T.Vector3(CENTRES[k]+2.55,2.6,1.6)),
    // The three trays of eggs, for the last look.
    trays:()=>new T.Box3(new T.Vector3(-2.2,.6,3),new T.Vector3(2.2,1.3,3.9)),
    save:()=>({eggs:dwellers.eggs?.save(),drawers:dwellers.drawers?.save(),boat:dwellers.boat?.save()}),
    load(data){
      dwellers.eggs?.load(data.eggs)
      dwellers.drawers?.load(data.drawers)
      dwellers.boat?.load(data.boat)
    }
  }
  return dwellers
}
