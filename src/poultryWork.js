// The cleaning of the three sections and the aisle: trays, loads for the shovel, the broom and the net, stains, the pool,
// and what is mended with the hammer.
import * as T from 'three'
import {group,box,cyl,ball,ring,shadow,add,PI} from './models.js'
import {bake} from './yard.js'
import {tween} from './motion.js'
import {RAMP} from './poultryItems.js'
import {slab,oak,brass} from './poultry.js'
import {createHauling,rod} from './poultryHaul.js'

const GROUPS=['Курятник','Гусятник','Индюшатник','Проход']
// The things that put back what the washing took out of each zone.
const RESTORE=[[1,2],[17,18],[33,34,35,36],[]]
const ASK={13:'Уберите грязь лопатой',10:'Сметите мусор метлой',11:'Ототрите щёткой',14:'Выловите мусор сачком',15:'Почините молотком'}
// Water of the pool: up to the blue mark, or a wet bottom.
const FULL=.22,EMPTY=.015
// The plug of the pool: where it sits in the bottom, where it lies when pulled and where its chain is fixed.
const HOLE=new T.Vector3(.55,.016,-.35),ASIDE=new T.Vector3(1.62,.32,-.5),ANCHOR=new T.Vector3(1.66,.33,-1)

let seed=31
const rand=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
function stalks(p,n,colors,w,d,y){
  for(let i=0;i<n;i++){
    const m=box(p,colors[i%colors.length],rand(-w,w),y+rand(0,.035),rand(-d,d),rand(.1,.22),.016,.022)
    m.rotation.set(0,rand(0,PI),rand(-.25,.25))
  }
}
// What moves or goes away has a soft blot instead of a shadow. `bits` are what it breaks into over the bin.
function loose(g,w,d,colors,sticks){
  bake(g)
  g.traverse(m=>{m.castShadow=false})
  const blot=shadow(g,0,.006,0,w,d,.34)
  blot.raycast=()=>{}
  Object.assign(g.userData,{blot,size:w,bits:{colors,sticks}})
  return g
}
// A dark wet lump of straw and droppings.
function lump(parent,x,y,z){
  const g=group(parent,x,y,z)
  for(const [a,h,b,r] of [[0,.07,0,.15],[.13,.05,.03,.1],[-.12,.05,-.04,.11],[.02,.04,.12,.09],[-.02,.13,.01,.09]])
    ball(g,['#5e4126','#70502e','#4c3520'][Math.round(r*100)%3],a,h,b,r,r*.7,r)
  stalks(g,14,['#8a7434','#a78f43'],.17,.13,.09)
  return loose(g,.6,.5,['#5e4126','#70502e','#4c3520','#8a7434'],.25)
}
// The old bedding of a nest: grey flattened straw.
function bedding(scene,x,y,z){
  const g=group(scene,x,y,z)
  stalks(g,80,['#8d8266','#a39878','#726850','#6b5434'],.48,.32,0)
  return loose(g,1.1,.8,['#8d8266','#a39878','#726850','#6b5434'],.85)
}
// Feathers, husks and spilt grain.
function litter(scene,x,z){
  const g=group(scene,x,0,z)
  for(let i=0;i<26;i++)ball(g,['#e8c66a','#d8a94a','#f3dc94'][i%3],rand(-.26,.26),.022,rand(-.2,.2),.026,.018,.02)
  for(let i=0;i<9;i++){
    const m=box(g,['#b98a4a','#8a6a3a'][i%2],rand(-.25,.25),.014,rand(-.19,.19),.07,.01,.045)
    m.rotation.y=rand(0,PI)
  }
  for(let i=0;i<4;i++){
    const m=ball(g,i%2?'#fbf2e2':'#c46a34',rand(-.22,.22),.04,rand(-.17,.17),.12,.012,.035)
    m.rotation.y=rand(0,PI)
  }
  return loose(g,.75,.6,['#e8c66a','#d8a94a','#f3dc94','#fbf2e2'],.15)
}
// What floats on the pool.
function leaf(scene,x,z,color){
  const g=group(scene,x,FULL+.012,z)
  ball(g,color,0,0,0,.17,.012,.095)
  box(g,'#6b4a24',0,.014,0,.36,.008,.012)
  g.rotation.y=rand(0,PI)
  bake(g)
  return g
}
function fluff(scene,x,z){
  const g=group(scene,x,FULL+.02,z)
  for(let i=0;i<14;i++)ball(g,i%3?'#ffffff':'#e8edf0',rand(-.1,.1),rand(0,.035),rand(-.07,.07),rand(.03,.06),.022,rand(.02,.045))
  bake(g)
  return g
}
function twig(scene,x,z){
  const g=group(scene,x,FULL+.02,z)
  box(g,'#7a5230',0,0,0,.42,.022,.026,.01)
  for(const [a,s] of [[.08,1],[-.07,-1]])box(g,'#8a5f38',a,0,s*.055,.16,.016,.018,.007).rotation.y=-s*.8
  for(const [a,b] of [[.16,.1],[-.14,-.09]])ball(g,'#8fae4a',a,.004,b,.06,.008,.038)
  g.rotation.y=rand(0,PI)
  bake(g)
  return g
}
// Sludge that settled on the bottom of the pool.
function silt(scene,x,z){
  const g=group(scene,x,.018,z)
  for(let i=0;i<9;i++){
    const r=rand(.08,.17)
    ball(g,['#4c5236','#5d5f3c','#3c432e'][i%3],rand(-.2,.2),.012,rand(-.13,.13),r,rand(.025,.05),r*.75)
  }
  for(let i=0;i<5;i++)ball(g,['#8a7434','#6f7f3a'][i%2],rand(-.2,.2),.055,rand(-.13,.13),.07,.008,.03).rotation.y=rand(0,PI)
  return loose(g,.65,.45,['#4c5236','#5d5f3c','#3c432e','#6f7f3a'],.1)
}
// A trail of grain along the aisle.
function grain(scene,x,z){
  const g=group(scene,x,0,z)
  for(let i=0;i<60;i++)ball(g,['#e8c66a','#d8a94a','#f3dc94'][i%3],rand(-.42,.42),.022,rand(-.1,.1),.028,.02,.022)
  return loose(g,1,.35,['#e8c66a','#d8a94a','#f3dc94'],0)
}
// The dustpan by the threshold of a section: the lip faces -x, the handle rises towards +x.
// It stands turned, so that the player looks into it.
function dustpan(scene,x,z,turn=0){
  const g=group(scene,x,0,z),body='#2f9e97',rim='#23807a'
  g.rotation.y=turn
  // The floor widens towards the lip.
  slab(g,'#48b6ad',s=>{
    s.moveTo(-.3,-.31);s.lineTo(.16,-.26);s.quadraticCurveTo(.23,-.25,.23,-.18)
    s.lineTo(.23,.18);s.quadraticCurveTo(.23,.25,.16,.26);s.lineTo(-.3,.31)
  },0,.02,0,.024).rotation.x=-PI/2
  box(g,'#dfe7ea',-.305,.016,0,.05,.018,.63,.007)
  // Side walls grow from nothing at the lip to the height of the back.
  for(const s of [-1,1])slab(g,body,o=>{
    o.moveTo(-.29,0);o.lineTo(.21,0);o.lineTo(.21,.12);o.quadraticCurveTo(-.02,.075,-.29,.015)
  },0,.02,s*.28,.03,s*.1)
  slab(g,body,s=>{
    s.moveTo(-.265,0);s.lineTo(.265,0);s.lineTo(.265,.12);s.quadraticCurveTo(.25,.17,0,.18)
    s.quadraticCurveTo(-.25,.17,-.265,.12)
  },.22,.01,0,.045,PI/2)
  box(g,rim,.19,.168,0,.08,.028,.44,.012)
  rod(g,rim,[.23,.11,0],[.34,.17,0],.042)
  rod(g,'#c9604f',[.33,.165,0],[.55,.29,0],.038)
  ball(g,'#c9604f',.55,.29,0,.044)
  rod(g,brass,[.34,.17,0],[.37,.187,0],.048)
  bake(g)
  return g
}

// The plug on its chain and the wheel of the tap, the hole in the bottom and the blue mark.
function fittings(scene){
  const still=group(scene,0,0,0)
  cyl(still,'#2a3236',HOLE.x,.016,HOLE.z,.13,.004,.13,20)
  ring(still,'#98a4aa',HOLE.x,.02,HOLE.z,.14,.018).rotation.x=PI/2
  box(still,'#eef2f4',.8,.17,-1.66,.06,.34,.03,.008)
  box(still,'#2f7fbe',.8,FULL,-1.64,.16,.035,.02,.006)
  box(still,'#4b6673',.25,.303,.36,.66,.012,.2,.004).rotation.y=.1
  bake(still)
  const plug=group(scene,...HOLE.toArray())
  cyl(plug,'#c8382c',0,.05,0,.14,.09,.11,24)
  ring(plug,'#8f2a22',0,.095,0,.12,.02).rotation.x=PI/2
  cyl(plug,'#e6ae3c',0,.11,0,.04,.03,.04,14)
  ring(plug,'#f3c95e',0,.165,0,.05,.016)
  bake(plug)
  const links=Array.from({length:22},()=>ball(scene,'#b9c3c8',0,0,0,.022))
  // `u` takes the plug from its hole onto the rim, its chain after it.
  const movePlug=u=>{
    plug.position.lerpVectors(HOLE,ASIDE,u)
    plug.position.y+=Math.sin(PI*u)*.55
    const end=plug.position.clone().add(new T.Vector3(0,.18,0))
    const middle=end.clone().add(ANCHOR).multiplyScalar(.5)
    middle.y=Math.max(.06,Math.min(end.y,ANCHOR.y)-.22*(1-u))
    const curve=new T.QuadraticBezierCurve3(ANCHOR,middle,end)
    links.forEach((l,i)=>l.position.copy(curve.getPoint((i+.5)/links.length)))
  }
  movePlug(0)
  // The plug lies under dirty water: the red handle of its chain on the rim is what the hand pulls.
  const handle=group(scene,ANCHOR.x,ANCHOR.y,ANCHOR.z)
  cyl(handle,'#8a5a36',0,.02,0,.1,.04,.11,20)
  ring(handle,'#d2382c',0,.14,0,.085,.03)
  ball(handle,'#e6ae3c',0,.055,0,.035)
  bake(handle)
  const wheel=group(scene,2.22,.98,-1.75)
  ring(wheel,'#d2483d',0,0,0,.13,.025).rotation.x=PI/2
  for(const a of [0,PI/2])box(wheel,'#d2483d',0,0,0,.26,.025,.03).rotation.y=a
  cyl(wheel,'#e6ae3c',0,-.04,0,.03,.1,.03,10)
  const stream=add(scene,new T.Mesh(new T.CylinderGeometry(.028,.028,1,10),
    new T.MeshStandardMaterial({color:'#8fd8f0',transparent:true,opacity:.75,depthWrite:false})),1.35,.5,-1.25)
  stream.visible=false
  return {plug,handle,movePlug,wheel,stream}
}

export function buildWork({scene,items,slots,jobs,stain},dwellers,{trays,bin}){
  const work=[[],[],[],[]]
  // The pans of the hens, the turkeys and the aisle.
  const pans=[dustpan(scene,-2.95,-.5,.85),dustpan(scene,3,-.15,PI-.85),dustpan(scene,0,4.22,1.15)]
  // Why the birds of a section are in the way, or null.
  const out=k=>()=>dwellers.occupied(k)
  const into={p:bin.mouth,name:'В бак'},hauling=createHauling(scene,bin,dwellers)
  const push=(k,job)=>{
    job.group=GROUPS[k]
    jobs.push(job)
    work[k].push(job)
    return job
  }

  // A load is taken with its tool and carried to `goal`; what goes into a pan pours on into the bin.
  function haul(k,m,{tool,name,goal,level,sound,thanks,blocked}){
    const pan=pans.includes(goal.p)?goal.p:null
    const {hold,back,apply}=hauling(m,pan?'pan':tool===14?'net':'shovel',pan)
    return push(k,{p:m,tool,name,sound,thanks,height:.2,blocked,apply,time:pan?1600:1400,
      haul:{target:goal.p,name:goal.name,level,hold,back}})
  }

  const shovel={tool:13,goal:into,level:.35,sound:'scoop',thanks:'Убрано в бак!'}
  const sweep=k=>({tool:10,goal:{p:pans[k/2],name:'В совок'},level:.02,sound:'sweep',thanks:'Сметено!',blocked:out(k)})
  // The bedding of an empty nest stays while there is an egg on it.
  const oldBedding=(k,x,y,z)=>haul(k,bedding(scene,x,y,z),{...shovel,name:'Старая подстилка',blocked:()=>{
    const egg=dwellers.eggs.left(k)
    return out(k)()||(egg?{p:egg,height:.2,tool:12,text:'Пока в гнезде яйцо, лопата останавливается у края'}:null)
  }})

  function brush(k,parent,x,y,z,size,wall,tall,name,blocked,look='droppings'){
    stain(11,parent,x,y,z,size,wall,{name,steps:[11,11],look,group:GROUPS[k],tall})
    const job=jobs.at(-1)
    Object.assign(job,{height:0,blocked})
    work[k].push(job)
    return job
  }

  // A tray slides out for cleaning and goes back only clean.
  function tray(k,p,[shut,open],name){
    const job={p,tool:0,name,sound:'shut',steps:[0,0],step:0,height:.2,
      get ask(){return this.step?'Задвиньте поддон':'Вытяните поддон'}}
    job.apply=(t,reached)=>{
      const [a,b]=reached===1?[shut,open]:[open,shut]
      p.position.z=T.MathUtils.lerp(a,b,T.MathUtils.smoothstep(t,0,1))
    }
    push(k,job)
    return {job,
      pulled:()=>job.step?null:{p,height:.2,text:'Сначала вытяните поддон'},
      clean(loads,dirt){
        job.blocked=()=>{
          const busy=out(k)()
          if(busy||!job.step)return busy
          const left=loads.find(j=>!j.done)||(dirt.done?null:dirt)
          return left?{p:left.p,height:.2,tool:left.tool,text:'Сначала очистите поддон'}:null
        }
      }}
  }
  // The stain on the bottom of a tray waits for its lumps.
  const onTray=(k,under,loads)=>()=>{
    const load=loads.find(j=>!j.done)
    return out(k)()||under.pulled()||(load?{p:load.p,height:.2,tool:13,text:'Сначала уберите комки лопатой'}:null)
  }

  // The hen house: the tray under the perch.
  const perch=tray(0,trays[0],[-1.6,-.85],'Поддон под насестом')
  const inPerch=[[-.4,.03],[.34,-.06]].map(([x,z])=>
    haul(0,lump(trays[0],x,.06,z),{...shovel,name:'Комок в поддоне',blocked:()=>out(0)()||perch.pulled()}))
  haul(0,lump(scene,-4.45,0,-.78),{...shovel,name:'Комок у лесенки',blocked:out(0)})
  const henNest=oldBedding(0,-3.7,.13,-3.85)
  // The piles lie where the front rails hide little.
  for(const [x,z,name] of [[-4.4,.02,'Мусор у кормушки'],[-5.35,-.04,'Мусор у песочной ванны'],[-3.6,-.08,'Мусор у порога']])
    haul(0,litter(scene,x,z),{...sweep(0),name})
  brush(0,scene,-6.2,.98,-1.515,.8,true,.24,'Жердочка',out(0))
  perch.clean(inPerch,brush(0,trays[0],0,.062,0,.8,false,.56,'Дно поддона',onTray(0,perch,inPerch)))
  const henEdge=brush(0,scene,-3.35,.15,-3.315,.5,true,.4,'Край гнезда',out(0))

  // What is mended with three blows of the hammer. Each part turns about its pivot from broken to whole,
  // and a nail stays after every blow. Nails are measured from the pivot of their part.
  function repair(k,at,turn,name,parts,nails,blocked){
    const g=group(scene,...at)
    g.rotation.y=turn
    const moving=parts.map(({pivot,rot,build})=>{
      const part=group(g,...pivot),art=group(part,-pivot[0],-pivot[1],-pivot[2])
      build(art)
      bake(art)
      return {part,rot}
    })
    const heads=nails.map(([x,y,z,n])=>{
      const head=ball(moving[n||0].part,'#59636a',x,y,z,.022,.012,.022)
      head.visible=false
      return head
    })
    const job={p:g,tool:15,name,sound:'hammer',steps:[15,15,15],step:0,height:.2,blocked}
    job.apply=(t,reached)=>{
      const left=1-(reached-1+T.MathUtils.smoothstep(t,.34,.5))/3
      for(const {part,rot} of moving)part.rotation.set(rot[0]*left,rot[1]*left,rot[2]*left)
      heads.forEach((head,i)=>head.visible=reached>i+1||reached===i+1&&t>.36)
    }
    job.apply(0,1)
    return push(k,job)
  }

  // The goose house: the net first, then the plug, the sludge, the washing and the tap.
  const {plug,handle,movePlug,wheel,stream}=fittings(scene)
  const float=slots.find(s=>s.key==='p-24').p
  const level=v=>{
    dwellers.level=v
    // The float rides on the water.
    float.position.y=Math.max(.02,v-.04)
  }
  const floating=[]
  const net={tool:14,goal:into,level:.5,sound:'net',thanks:'Выловлено!',blocked:out(1)}
  for(const [x,z,color] of [[-.9,-.55,'#d98a2b'],[.15,-1.25,'#7d9b3f'],[.85,-.7,'#c9a93a'],[.5,-.2,'#b5652b']])
    floating.push(haul(1,leaf(scene,x,z,color),{...net,name:'Лист на воде'}))
  for(const [x,z] of [[-.35,-.45],[.55,-1.35],[1.15,-.95]])floating.push(haul(1,fluff(scene,x,z),{...net,name:'Пух на воде'}))
  floating.push(haul(1,twig(scene,-.85,-1.15),{...net,name:'Ветка на воде'}))
  // Out it comes to let the water go, and back it goes once the bowl is clean.
  const sludge=[],bowl=[]
  const drain=push(1,{p:handle,tool:0,name:'Пробка купальни',sound:'drain',time:3000,height:.3,steps:[0,0],step:0,
    get ask(){return this.step?'Вставьте пробку на место':'Выньте пробку: спустите воду'},
    blocked:()=>{
      const busy=out(1)()
      if(busy)return busy
      if(!drain.step){
        const left=floating.find(j=>!j.done)
        return left?{p:left.p,height:.2,tool:14,text:'Сначала выловите мусор сачком'}:null
      }
      return scrubbed()
    },
    apply(t,reached){
      const u=T.MathUtils.smoothstep(t,0,.3)
      movePlug(reached===1?u:1-u)
      if(reached===1)level(T.MathUtils.lerp(FULL,EMPTY,T.MathUtils.clamp((t-.2)/.8,0,1)))
    }})
  const drained=()=>drain.step?null:{p:handle,height:.3,text:'Сначала выньте пробку и спустите воду'}
  // What is still left in the bowl.
  const scrubbed=()=>{
    const mud=sludge.find(j=>!j.done)
    if(mud)return {p:mud.p,height:.2,tool:13,text:'Сначала уберите ил лопатой'}
    const dirty=bowl.find(j=>!j.done)
    return dirty?{p:dirty.p,height:0,tool:11,text:'Сначала вымойте чашу щёткой'}:null
  }
  const inMud=()=>out(1)()||drained()
  for(const [x,z] of [[-.7,-.45],[.2,-1.25],[.95,-.6]])
    sludge.push(haul(1,silt(scene,x,z),{...shovel,name:'Ил на дне',blocked:inMud}))
  haul(1,lump(scene,-1.95,0,-2.9),{...shovel,name:'Мокрая подстилка у помоста',blocked:out(1)})
  const gooseNest=oldBedding(1,-.4,.23,-3.75)
  const inBowl=()=>{
    const mud=sludge.find(j=>!j.done)
    return inMud()||(mud?{p:mud.p,height:.2,tool:13,text:'Сначала уберите ил лопатой'}:null)
  }
  bowl.push(...[[-.95,-.9],[-.1,-.65],[.65,-1.05]].map(([x,z])=>brush(1,scene,x,.022,z,.75,false,.7,'Дно купальни',inBowl,'scum')),
    brush(1,scene,.05,.15,-1.73,.9,true,.24,'Внутренний борт',inBowl,'scum'))
  // The last patch gone, the bare bowl flashes.
  for(const job of bowl)job.onStep=(reached,animate)=>{
    dwellers.scrubbed=bowl.every(j=>j.done)
    if(animate&&dwellers.scrubbed)dwellers.shine(3.5)
  }
  // The stain on the ramp lies along it.
  const low=new T.Vector3(...RAMP.low),high=new T.Vector3(...RAMP.high)
  const slope=group(scene,...low.clone().add(high).multiplyScalar(.5).toArray())
  slope.lookAt(slope.position.clone().add(high.clone().sub(low)))
  const ramp=brush(1,slope,0,.056,-.12,.56,false,.52,'Трап',out(1),'scum')
  brush(1,scene,-2.1,.012,-.9,.5,false,1.6,'Следы на плитке',out(1),'tracks')
  // What the bowl lacks before anything goes into it.
  const unwashed=()=>drained()||scrubbed()
  const tap=push(1,{p:wheel,tool:0,name:'Кран',sound:'fill',time:3000,height:.25,ask:'Откройте кран',
    blocked:()=>{
      const busy=out(1)()||unwashed()
      if(busy)return busy
      if(!drain.done)return {p:handle,height:.3,text:'Сначала вставьте пробку на место'}
      const part=[19,23,24].map(n=>items.find(it=>it.n===n)).find(it=>!it.done)
      return part?{p:part.p,height:.2,text:'Сначала поставьте: '+part.title}:null
    },
    apply(t){
      wheel.rotation.y=t*PI*3
      level(T.MathUtils.lerp(EMPTY,FULL,t))
      // From the spout down to the water.
      stream.visible=t>0&&t<1
      stream.scale.y=.76-dwellers.level
      stream.position.y=(.76+dwellers.level)/2
      dwellers.clear=t===1
    },
    onStep(reached,animate){if(animate)dwellers.shine(7,true)}})

  // The turkey house: the tray under the beam.
  const beam=tray(2,trays[1],[-1.1,-.35],'Поддон под брусом')
  const inBeam=[haul(2,lump(trays[1],-.3,.05,0),{...shovel,name:'Комок в лотке',blocked:()=>out(2)()||beam.pulled()})]
  const bed=haul(2,lump(scene,5.6,.03,-2.85),{...shovel,name:'Комок на лежанке',blocked:out(2)})
  const turkeyNest=oldBedding(2,3.8,.13,-3.75)
  for(const [x,z] of [[3.5,-1.25],[4.45,.02]])haul(2,litter(scene,x,z),{...sweep(2),name:'Кучка шелухи'})
  const bar=brush(2,scene,5.9,.657,-1.1,1.4,false,.42,'Брус',out(2))
  beam.clean(inBeam,brush(2,trays[1],.24,.062,0,.7,false,.5,'Лоток',onTray(2,beam,inBeam)))
  const front=brush(2,scene,3.3,.16,-2.99,.55,true,.38,'Передняя стенка ящика',out(2))

  // The aisle: two trails of grain and the top of the table.
  for(const x of [-1.3,1.3])haul(3,grain(scene,x,4.25),{tool:10,goal:{p:pans[2],name:'В совок'},level:.02,sound:'sweep',thanks:'Сметено!',name:'Дорожка зерна',blocked:()=>null})
  brush(3,scene,.73,.875,3.45,.42,false,.9,'Столешница',()=>null)

  // The breakages: a rung, a plank of the rim, a step and the door of the closet.
  repair(0,[-5.1,.34,-.98],-2.63,'Ступенька лесенки',[{pivot:[-.2,0,0],rot:[0,0,-1.15],build:p=>{
    box(p,'#e0b074',0,0,0,.46,.06,.13,.018)
    for(const x of [-.07,.07])box(p,'#8a5a36',x,.031,0,.012,.004,.12)
  }}],[[0,.036,.02],[.4,.036,-.02],[.2,.036,0]],out(0))
  repair(1,[.25,.335,.36],.1,'Планка бортика',[{pivot:[-.28,0,0],rot:[0,.75,.5],build:p=>{
    box(p,'#2f7fbe',0,0,0,.66,.07,.17,.026)
    box(p,'#8fd0f0',0,.037,0,.54,.008,.045)
  }}],[[.01,.04,.05],[.55,.04,-.05],[.55,.04,.05]],out(1))
  repair(2,[4.65,0,-1.1],0,'Ножка ступени',[
    {pivot:[-.17,.18,0],rot:[0,0,-.42],build:p=>{
      box(p,'#e0b074',0,.2,0,.46,.055,.34,.018)
      box(p,'#8a5a36',-.17,.09,0,.065,.18,.3,.014)
    }},
    {pivot:[.17,0,0],rot:[0,.35,-1.45],build:p=>box(p,'#8a5a36',.17,.09,0,.065,.18,.3,.014)}
  ],[[0,.052,.08],[.34,.052,-.08],[.34,.052,.08]],out(2))
  const door=repair(3,[5.68,.66,4.32],0,'Дверца шкафа',[{pivot:[.33,.45,0],rot:[0,.3,.2],build:p=>{
    box(p,'#e0b074',0,0,0,.66,1.14,.05,.012)
    for(const y of [-.45,.45])box(p,'#8a5a36',0,y,.03,.6,.07,.015,.006)
    ball(p,'#e6ae3c',0,.44,.05,.035)
    for(const y of [-.45,0,.45])box(p,'#59636a',.29,y,.034,.09,.07,.012,.004)
  }}],[[-.03,-.03,.05],[-.03,-.9,.05],[-.03,-.48,.05]],()=>null)

  // What keeps the bedding out of the nest of section `k`.
  const nests=[[henNest,henEdge],[gooseNest],[turkeyNest,front]]
  dwellers.dirty=k=>{
    const job=nests[k].find(j=>!j.done)
    return job?{p:job.p,height:job.height,tool:job.tool,text:'Сначала вычистите гнездо'}:null
  }
  // What a place waits for before its thing can lie there.
  const after=(job,text)=>()=>job.done?null:{p:job.p,height:job.height,tool:job.tool,text}
  dwellers.waits={
    bowl:unwashed,
    filled:()=>tap.done?null:{p:wheel,height:.25,text:'Сначала наполните купальню'},
    ramp:after(ramp,'Сначала ототрите трап'),
    bed:after(bed,'Сначала уберите комок с лежанки'),
    beam:after(bar,'Сначала ототрите брус'),
    door:after(door,'Сначала почините дверцу шкафа')
  }

  // What is still needed before the birds of a section come back.
  dwellers.ready=k=>{
    const job=work[k].find(j=>!j.done)
    if(job)return job.blocked()||{p:job.p,height:job.height,tool:job.tool,text:job.ask||ASK[job.tool]}
    const egg=dwellers.eggs.missing(k)
    if(egg)return egg
    const thing=items.find(it=>it.section===k&&!it.done)
    return thing?{p:dwellers.where(thing),height:.2,text:'Положите на место: '+thing.title,item:thing}:null
  }
  // A zone is marked clean once its work is done and the bedding is back.
  dwellers.clean=k=>work[k].every(j=>j.done)&&items.every(it=>!RESTORE[k].includes(it.n)||it.done)
  // The nearest thing left to do in a zone, the aisle being the fourth, or null.
  dwellers.next=k=>{
    if(k<3){
      const need=dwellers.ready(k)
      if(need)return need
      return dwellers.inside(k)?null:{p:dwellers.latch(k),height:.2,text:'Впустите птиц обратно'}
    }
    const job=work[3].find(j=>!j.done)
    if(job)return {p:job.p,height:job.height,tool:job.tool,text:ASK[job.tool]}
    const thing=items.find(it=>it.section===3&&!it.done)
    return thing?{p:dwellers.where(thing),height:.2,text:'Положите на место: '+thing.title,item:thing}:null
  }
}
