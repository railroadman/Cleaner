// The garage in the yard: storage, the starting mess and the fixed seat of every thing.
import * as T from 'three'
import {tr} from './i18n.js'
import {group,box,cyl,ball,ring,label,shadow,plane,texture,dial,paint,types,add,cream,PI} from './models.js'
import {bake} from './yard.js'
import {buildCar,inCar} from './car.js'
import {reward} from './garageReward.js'
import {garageGroups,garageModel,metalGroups,folds} from './garageItems.js'

export {garageGroups}
const steel='#8fa1ac',silver='#c3d0d8',slate='#59636b',oak='#e3ad6c',wood='#b57747',dark='#353f49',red='#d9503f'
const sign=['#fff6e0','#4b5531']
const shiny=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.25})
const pale=new T.MeshBasicMaterial({vertexColors:true}),ghost=new T.MeshBasicMaterial({color:'#8fae9c'})
const rows=Object.fromEntries(garageGroups.map(row=>[row[0],row]))

// The camera cannot see the floor just behind the car.
const behindCar=(x,z)=>{
  for(let t=0;t<=1.001;t+=.1)if(inCar(x+1.92*t,z+2.42*t))return true
  return false
}
export const garageFloor=()=>0
export const garageFits=(x,z,r)=>x>-5.75+r&&x<6.8-r&&z>-3.6+r&&z<4.8-r
  // Keep clear of the open drawers.
  &&!(x>-4.2&&x<1.8&&z<-2.85+r)&&!inCar(x,z,r)&&!behindCar(x,z)

// Where thing `i` of a section rests, seen from the middle of its zone.
function seat(key,i,top,h){
  const [,,titles,,columns,dx,dy]=rows[key]
  const line=Math.floor(i/columns),lines=Math.ceil(titles.length/columns)
  const inLine=line<lines-1?columns:titles.length-columns*(lines-1)
  const x=(i%columns-(inLine-1)/2)*dx
  const at={x,y:-h/2+.01,z:0,lie:false,scale:1,hangs:false}
  // Things on the pegboard hang from their tops.
  if(['g-wrench','g-driver','g-pliers','g-hammer','g-measure','g-saw'].includes(key)){
    at.y=h/2-.12-top;at.z=.03;at.hangs=true
  }else if(['g-fastener','g-socket','g-supply'].includes(key)){
    at.z=(line-.5)*dy
    // Tall things lie down so the drawer can close over them.
    if(top>.3){
      at.lie=true;at.scale=Math.min(1,.38/top)
      at.y+=.05;at.z+=top*at.scale/2
    }
  }else if(key==='g-wheel')at.y=-h/2+.02+line*dy
  else if(key==='g-cloth'){
    at.y=h/2-.05-top;at.hangs=true
  }
  else if(key==='g-wash'){
    at.x=i?.34:-.32
    at.y=i?.53-top+(.9-h/2):-.89
  }else if(key==='g-wear'){
    // Overalls, apron, two pairs of gloves and goggles on hooks, boots below, the cap on top.
    at.x=[-.8,-.3,.13,.53,.9,.62,0][i]
    at.y=i===5?.32-1.95:i===6?3.4-1.95:2.9-top-1.95
    at.hangs=i<5
    if(i===5)at.z=.1
  }else if(key!=='g-tyrekit')at.z=.08
  return at
}
// The mesh of a thing: built once upright, merged, and measured.
function visualOf(key,i,hung){
  const g=new T.Group()
  garageModel(g,key,i,hung)
  g.updateMatrixWorld(true)
  const top=new T.Box3().setFromObject(g,true).max.y
  bake(g,metalGroups.includes(key)?shiny:undefined)
  return {g,top}
}
export function garageShelve(it){
  if(folds(it.key,it.i)){
    // Loose cloth is crumpled; put away it hangs straight.
    const {g,top}=visualOf(it.key,it.i,true)
    it.visual.clear()
    it.visual.add(...g.children)
    it.top=top
  }
  const at=seat(it.dest,it.i,it.top,it.slot.h)
  it.p.position.set(at.x,at.y,at.z)
  it.p.rotation.set(at.lie?-PI/2:0,0,0)
  it.p.scale.setScalar(at.scale)
  it.hangs=at.hangs
}
// Loose things lie the way they would have fallen.
export function garagePose(it){
  const {key,i}=it
  if(['g-wrench','g-driver','g-pliers','g-hammer','g-saw','g-wheel'].includes(key))return 3
  if(key==='g-measure')return i?3:0
  if(key==='g-socket'&&[4,5,7].includes(i)||key==='g-tyrekit'&&i===1)return 3
  if(['g-fluid','g-care'].includes(key)||key==='g-supply'&&i===6)return [0,0,1,2][Math.floor(Math.random()*4)]
  return 0
}

// The picture on a shelf shows in colour what belongs there.
function canvasPlate(p,draw,x,y,z,w,h){
  return plane(p,texture(160,128,c=>{
    c.fillStyle='#4b5531';c.beginPath();c.roundRect(0,0,160,128,22);c.fill()
    c.fillStyle='#fff6e0';c.beginPath();c.roundRect(5,5,150,118,18);c.fill()
    c.lineCap=c.lineJoin='round'
    draw(c)
  }),x,y,z,w,h)
}
const block=(c,color,x,y,w,h,r=4)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
const disc=(c,color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
const path=(c,color,points,width)=>{
  c.beginPath()
  points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y))
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
}
const pictograms={
  // A cordless drill.
  'g-power':c=>{
    path(c,'#353f49',[[52,62],[84,62],[72,100],[40,100]])
    block(c,'#ee8a38',24,28,88,40,16);block(c,'#353f49',110,35,16,26);block(c,'#8fa1ac',125,44,24,8,2)
    block(c,'#4f9d63',30,94,50,21,7)
  },
  // Drill bits standing in their box.
  'g-bits':c=>{
    for(const [x,top] of [[44,34],[80,16],[116,26]]){
      block(c,'#8fa1ac',x-9,top+12,18,80-top,2);path(c,'#8fa1ac',[[x-9,top+13],[x,top],[x+9,top+13]])
      for(let y=top+20;y<80;y+=13)path(c,'#353f49',[[x-7,y+7],[x+7,y-3]],4)
    }
    block(c,'#e05546',20,82,120,32,8)
  },
  // Oil and washer fluid.
  'g-fluid':c=>{
    block(c,'#d9a443',24,42,56,72,10);block(c,'#d9a443',28,30,26,18);block(c,'#2b3138',58,27,17,17)
    block(c,'#f7f4ec',34,66,36,28)
    block(c,'#3f7fc4',92,52,46,62,14);block(c,'#3f7fc4',106,34,18,22);block(c,'#f2bb35',104,24,22,13)
    disc(c,'#bfe6ff',115,88,11);path(c,'#bfe6ff',[[105,84],[115,66],[125,84]])
  },
  // An air filter and a spark plug.
  'g-part':c=>{
    block(c,'#ee8a38',16,60,86,50,8)
    for(let x=27;x<95;x+=12)path(c,'#f3e3b3',[[x,69],[x,101]],6)
    block(c,'#8fa1ac',126,14,8,14,2);block(c,'#f7f4ec',119,26,22,40);path(c,'#8fa1ac',[[119,27],[141,27],[141,66],[119,66]],2)
    block(c,'#8fa1ac',112,64,36,19);block(c,'#353f49',120,82,20,26,2);block(c,'#8fa1ac',127,107,6,9,1)
  },
  // A car battery with its plus and minus.
  'g-battery':c=>{
    block(c,'#e05546',36,22,28,18);block(c,'#3f7fc4',96,22,28,18)
    block(c,'#353f49',20,42,120,70,10);block(c,'#2b3138',16,36,128,15)
    block(c,'#f2bb35',32,62,96,38,7)
    path(c,'#2b3138',[[44,81],[66,81]],8);path(c,'#2b3138',[[55,70],[55,92]],8);path(c,'#2b3138',[[94,81],[116,81]],8)
  },
  // A jack and a spare wheel.
  'g-tyrekit':c=>{
    path(c,'#e05546',[[14,76],[46,42],[78,76],[46,106],[14,76]],11)
    block(c,'#353f49',14,104,66,12);block(c,'#353f49',28,28,36,12);path(c,'#8fa1ac',[[10,76],[84,76]],6)
    disc(c,'#2b3138',116,78,35);disc(c,'#c3d0d8',116,78,18);disc(c,'#8fa1ac',116,78,6)
  }
}

function storage(ctx){
  const {scene,zone,slots,lighting,props,landscape}=ctx
  // A drop zone with its sign along the lower edge.
  function bay(p,key,x,y,z,w,h,d,signAt,width){
    zone(p,key,x,y,z,w,h,d)
    const name=rows[key][1]
    const tag=label(p,name,x,signAt??y-h/2,z+d/2+.05,width??Math.min(w-.05,.5+name.length*.1),.22,...sign)
    return slots.at(-1).tag=tag
  }
  const rear=group(scene,0,0,-5),still=group(rear,0,0,0)

  // Pegboard with round holes, metal hooks and the outline of every tool.
  box(still,'#4f6357',-1.2,3.075,.03,5.9,2.75,.08,.03)
  for(const y of [1.72,4.43])box(still,wood,-1.2,y,.07,5.96,.08,.11,.02)
  for(const x of [-4.14,1.74])box(still,wood,x,3.075,.07,.08,2.8,.11,.02)
  plane(rear,texture(1024,480,c=>{
    c.fillStyle='#2b3a31'
    for(let x=14;x<1024;x+=30)for(let y=14;y<480;y+=30){c.beginPath();c.arc(x,y,4.5,0,PI*2);c.fill()}
  }),-1.2,3.075,.074,5.8,2.66)
  const outlines=[]
  const board=[['g-wrench',-2.95,3.75,2.4],['g-pliers',-.9,3.75,1.7],['g-hammer',.85,3.75,1.8],
    ['g-driver',-3.15,2.4,2],['g-measure',-1.1,2.4,2.1],['g-saw',.85,2.4,1.8]]
  for(const [key,x,y,w] of board){
    bay(rear,key,x,y,.19,w,1.3,.2,y-.62)
    rows[key][2].forEach((title,i)=>{
      const g=group(rear,0,0,0)
      garageModel(g,key,i)
      g.updateMatrixWorld(true)
      const top=new T.Box3().setFromObject(g,true).max.y
      g.traverse(m=>{if(m.isMesh)m.material=ghost})
      const at=seat(key,i,top,1.3)
      g.position.set(x+at.x,y+at.y,.095)
      g.scale.set(1.12,1.04,.07)
      outlines.push(g)
      if(key!=='g-driver')cyl(still,silver,x+at.x,y+at.y+top+.035,.17,.022,.19,.022,8).rotation.x=PI/2
    })
  }
  const shapes=group(rear,0,0,0)
  shapes.add(...outlines)
  bake(shapes,pale)
  shapes.traverse(m=>{if(m.isMesh){m.castShadow=false;m.raycast=()=>{}}})
  // Screwdrivers stand in a bar with holes, handles up.
  box(still,steel,-3.15,2.55,.2,2,.07,.17,.015)
  for(let i=0;i<8;i++)cyl(still,dark,-3.15+(i-3.5)*.24,2.588,.22,.055,.008,.055,12)

  // Workbench: light oak top, metal corners and three drawers side by side.
  box(still,oak,-1.2,1.09,.6,6.05,.13,1.24,.035)
  for(const x of [-4.14,-2.18,-.22,1.74]){
    box(still,slate,x,.52,1.1,.1,1.03,.1,.02)
    box(still,slate,x,.52,.12,.1,1.03,.1,.02)
    box(still,slate,x,.46,.6,.06,.07,1.05)
  }
  box(still,wood,-1.2,.22,.55,5.9,.08,1,.02)
  for(const x of [-4.2,1.8])for(const z of [0,1.2])box(still,steel,x,1.09,z,.13,.15,.13,.02)
  shadow(rear,-1.2,.008,.9,7.2,2.4)
  for(const [key,x] of [['g-fastener',-3.15],['g-socket',-1.2],['g-supply',.75]]){
    const tray=group(rear,x,0,1.67),name=rows[key][1]
    const front=box(tray,'#5f7a52',0,.68,.46,1.85,.36,.07,.022)
    box(tray,silver,0,.74,.51,.6,.06,.06,.022)
    box(tray,oak,0,.65,0,1.8,.06,.9,.012)
    for(const s of [-1,1])box(tray,wood,s*.885,.76,0,.05,.18,.9,.012)
    box(tray,wood,0,.76,-.43,1.8,.18,.05,.012)
    if(key==='g-fastener')for(let i=0;i<8;i++){ // clear plastic boxes
      const bx=(i%4-1.5)*.44,bz=(Math.floor(i/4)-.5)*.4
      box(tray,'#cfe6ee',bx,.685,bz,.4,.02,.36,.006)
      for(const s of [-1,1]){
        box(tray,'#a9cfdc',bx+s*.2,.72,bz,.014,.07,.37)
        box(tray,'#a9cfdc',bx,.72,bz+s*.18,.4,.07,.014)
      }
    }else if(key==='g-socket')for(let i=0;i<8;i++){ // black foam with cut-outs
      const bx=(i%4-1.5)*.44,bz=(Math.floor(i/4)-.5)*.4
      box(tray,'#2b3138',bx,.69,bz,.43,.03,.39,.008)
      box(tray,'#141a20',bx,.707,bz,.32,.006,.27,.02)
    }else for(let i=-1;i<=1;i++)box(tray,wood,i*.44,.72,0,.028,.08,.86,.006)
    zone(tray,key,0,.88,0,1.75,.4,.8)
    const slot=slots.at(-1)
    slot.tag=label(tray,name,0,.58,.53,Math.min(1.6,.5+name.length*.1),.2,...sign)
    props.push({kind:'drawer-'+key,name:'Ящик «'+name+'»',p:tray,front,slot,open:true,progress:1,
      move:f=>{tray.position.z=.77+.9*f}})
  }
  // Fixed things on the bench, low enough to hide no seat: vise, lamp, dish, organizer and mug.
  const vise=group(still,1.42,1.155,.9)
  box(vise,'#3f7fc4',0,.07,0,.34,.14,.3,.04)
  for(const z of [-.1,.14]){box(vise,'#3f7fc4',0,.2,z,.3,.16,.09,.02);box(vise,silver,0,.29,z,.31,.04,.1,.008)}
  cyl(vise,silver,0,.11,.3,.028,.32,.028,10).rotation.x=PI/2
  cyl(vise,silver,0,.11,.46,.015,.32,.015,8).rotation.z=PI/2
  const desk=group(still,-4,1.155,.45)
  cyl(desk,dark,0,.025,0,.14,.05,.16,20)
  box(desk,dark,.07,.2,0,.045,.38,.045,.012).rotation.z=-.35
  box(desk,dark,.04,.47,0,.045,.3,.045,.012).rotation.z=.6
  cyl(desk,red,-.07,.58,0,.06,.15,.13,18).rotation.z=-.7
  cyl(still,steel,.35,1.175,.38,.17,.035,.14,24)
  for(const [dx,dz] of [[-.05,.02],[.06,-.03],[.02,.07]])cyl(still,silver,.35+dx,1.2,.38+dz,.025,.02,.025,6)
  box(still,wood,-2.55,1.25,.2,.5,.2,.22,.02)
  for(let k=0;k<6;k++)cyl(still,[red,'#f2bb35','#3f7fc4'][k%3],-2.74+k*.075,1.43,.2,.018,.2,.018,8)
  const mug=group(still,-1.65,1.155,.28)
  cyl(mug,cream,0,.11,0,.1,.22,.09,20)
  ring(mug,cream,.11,.12,0,.055,.018)
  ball(mug,'#9a9ea8',0,.24,0,.085,.06,.085)
  for(const s of [-1,1])ball(mug,'#565a66',s*.055,.29,0,.028)
  ball(mug,'#e98ca0',0,.245,.085,.018)

  // Window over the hose, sharing the evening sky of the house windows.
  landscape(rear,3.2,3,.106,1.9,1.5,true)
  for(const x of [2.27,3.2,4.13])box(still,cream,x,3,.19,.07,1.55,.07,.015)
  box(still,cream,3.2,3,.19,1.9,.065,.08,.015)
  box(still,cream,3.2,2.19,.2,2.2,.1,.34,.03)

  // Car care: a low cabinet, a cloth rail above it and the hose hook under the window.
  box(still,slate,5.2,.93,.05,2.8,1.85,.07,.02)
  for(const x of [3.83,6.57])box(still,slate,x,.93,.4,.08,1.87,.78,.02)
  for(const y of [.27,1.02,1.83])box(still,oak,5.2,y,.42,2.82,.07,.82,.015)
  shadow(rear,5.2,.008,.6,3.6,1.6)
  bay(rear,'g-care',5.2,1.42,.45,2.65,.7,.6,1.02)
  bay(rear,'g-scrub',5.2,.66,.45,2.65,.7,.6,.27)
  cyl(still,silver,5.6,2.5,.19,.025,2.1,.025,12).rotation.z=PI/2
  for(const x of [4.58,6.62])box(still,steel,x,2.5,.11,.05,.08,.18,.012)
  bay(rear,'g-cloth',5.6,2.22,.16,2.1,.62,.2,2.6)
  box(still,steel,3.19,1.4,.1,.09,.09,.22,.02)
  bay(rear,'g-wash',2.85,.9,.4,1.6,1.65,.6,1.66)

  // A small red tool cabinet, a radio on it: furniture only.
  box(still,red,-5.3,.66,.42,1.15,1.25,.75,.05)
  for(let k=0;k<4;k++)box(still,silver,-5.3,.3+k*.27,.81,.8,.04,.04,.01)
  for(const x of [-5.75,-4.85])for(const z of [.15,.68])ball(still,dark,x,.05,z,.07)
  box(still,'#8a5a3a',-5.45,1.5,.4,.62,.36,.24,.07)
  cyl(still,cream,-5.6,1.5,.53,.11,.02,.11,20).rotation.x=PI/2
  for(let k=0;k<2;k++)cyl(still,'#d9a443',-5.34+k*.14,1.5,.53,.035,.03,.035,12).rotation.x=PI/2
  box(still,silver,-5.25,1.88,.4,.012,.45,.012).rotation.z=-.4

  // Left wall, turned to face the room. Local x runs toward the back of the room.
  const side=group(scene,-7,0,0)
  side.rotation.y=PI/2
  const fixed=group(side,0,0,0)
  // The front posts stand wide of the seats so they hide none, and the top board sits high.
  for(const x of [.84,4.18])for(const z of [.06,.86])box(fixed,dark,x,2.18,z,.07,4.36,.07,.012)
  for(const y of [.3,1.1,1.9,2.7,3.5,4.35])box(fixed,oak,2.51,y-.035,.46,3.4,.07,.9,.012)
  shadow(side,2.6,.008,.6,4,1.9)
  // The far end of every shelf is kept for its picture.
  for(const [key,y] of [['g-power',3.5],['g-bits',2.7],['g-fluid',1.9],['g-part',1.1],['g-battery',.3]]){
    bay(side,key,2.35,y+.36,.55,2.6,.68,.68,y-.09)
    canvasPlate(side,pictograms[key],3.91,y+.27,.93,.52,.42)
  }
  // Wheels on two rails, with a shelf for their gear above.
  for(const x of [-2.2,.6])box(fixed,dark,x,1.45,.08,.08,2.9,.1,.012)
  for(const y of [.33,1.33])for(const z of [.12,.48])box(fixed,dark,-.8,y,z,2.86,.07,.07,.012)
  box(fixed,oak,-.8,2.765,.34,3.1,.07,.66,.012)
  shadow(side,-.8,.008,.4,3.6,1.4)
  bay(side,'g-wheel',-.8,1.3,.3,2.8,1.9,.5,.2)
  bay(side,'g-tyrekit',-.8,3.15,.35,3,.7,.55,2.7)
  canvasPlate(side,pictograms['g-tyrekit'],-.8,2.48,.68,.52,.4)
  // Workwear: hooks, a top shelf for the cap and a low stand for the boots.
  // The board stands clear of the wall panelling.
  box(fixed,'#c9a56f',-3.6,2.05,.16,2.2,2.65,.05,.02)
  box(fixed,wood,-3.6,2.93,.2,2.2,.14,.08,.02)
  for(const x of [-.8,-.3,.13,.53,.9])cyl(fixed,silver,-3.6+x,2.91,.27,.022,.17,.022,8).rotation.x=PI/2
  box(fixed,oak,-3.6,3.365,.26,2.3,.07,.52,.012)
  box(fixed,oak,-3.6,.285,.32,2.2,.07,.6,.012)
  for(const x of [-4.62,-2.58])box(fixed,wood,x,.13,.32,.07,.27,.56,.012)
  shadow(side,-3.6,.008,.45,2.8,1.3)
  bay(side,'g-wear',-3.6,1.95,.25,2.2,3.35,.45,3.72)

  decorations(still,rear,fixed,side)
  bake(still);bake(fixed)
}

function decorations(still,rear,fixed,side){
  dial(group(rear,-5.3,3.75,.1),'#8c9567',.36)
  // A vintage calendar and a car poster.
  plane(rear,texture(192,256,c=>{
    c.fillStyle='#fff3d6';c.fillRect(0,0,192,256)
    c.fillStyle='#e9a15f';c.fillRect(14,14,164,104)
    c.fillStyle='#6fb394';c.beginPath();c.ellipse(96,118,100,46,0,PI,PI*2);c.fill()
    c.fillStyle='#d9503f';c.font='bold 30px Segoe UI';c.textAlign='center';c.fillText(tr('МАЙ'),96,152,150)
    c.fillStyle='#5a4a3a'
    for(let i=0;i<28;i++)c.fillRect(24+(i%7)*23,170+Math.floor(i/7)*20,11,11)
  }),5.25,3.45,.015,.6,.8)
  plane(rear,texture(256,192,c=>{
    c.fillStyle='#f4d9a0';c.fillRect(0,0,256,192)
    c.strokeStyle='#8a5a3a';c.lineWidth=10;c.strokeRect(5,5,246,182)
    c.fillStyle='#ee8a38';c.beginPath();c.arc(178,62,34,0,PI*2);c.fill()
    c.fillStyle='#3d9c9a';c.beginPath();c.roundRect(40,102,176,44,20);c.fill()
    c.beginPath();c.roundRect(78,70,92,50,24);c.fill()
    c.fillStyle='#2b3138'
    for(const x of [78,178]){c.beginPath();c.arc(x,146,19,0,PI*2);c.fill()}
  }),-5.25,2.6,.015,1.05,.78)
  // Enamel signs and a ring of keys.
  for(const [x,c] of [[-1.55,'#3d9c9a'],[-.2,'#d9503f']]){
    box(fixed,c,x,4.02,.03,.78,.5,.03,.012)
    box(fixed,cream,x,4.02,.05,.6,.08,.012)
    ring(fixed,cream,x,4.02,.052,.18,.018)
  }
  ring(still,'#d9a443',6.45,3.55,.05,.11,.016)
  for(let k=-1;k<=1;k++)box(still,'#d9a443',6.45+k*.07,3.3,.05,.028,.24,.014).rotation.z=k*.28
  // A cactus on the sill and a toy car on the cabinet.
  cyl(still,'#c9693f',3.85,2.34,.24,.1,.19,.075,18)
  ball(still,'#4f9d63',3.85,2.55,.24,.075,.17,.075)
  for(const s of [-1,1])ball(still,'#4f9d63',3.85+s*.09,2.54,.24,.035,.08,.035)
  ball(still,'#f58fb0',3.85,2.73,.24,.035)
  box(still,'#ee8a38',6.3,1.95,.3,.4,.11,.2,.045)
  box(still,'#ee8a38',6.26,2.05,.3,.21,.11,.18,.04)
  for(const x of [6.18,6.43])cyl(still,dark,x,1.905,.41,.055,.04,.055,16).rotation.x=PI/2
}

function shell(ctx){
  const {scene,lighting,props}=ctx
  // Concrete apron, a strip of grass and the low posts of the open gate.
  box(scene,'#c9c6bd',0,-.14,5.5,14.4,.18,1,.04)
  box(scene,'#86c156',0,-.17,6.3,14.4,.16,.6,.05)
  for(let i=0;i<60;i++)ball(scene,i%2?'#6fae47':'#a4d65f',-7+i*.237,-.08,6.2+(i*7%5)*.06,.04,.09,.04)
  for(const s of [-1,1]){
    for(const z of [5.1,5.9])box(scene,slate,s*6.95,.2,z,.14,.46,.14,.03)
    for(const y of [.18,.37])box(scene,silver,s*6.95,y,5.5,.06,.055,.85,.012)
  }
  // Hanging lamp over the bench, high enough to hide no tool.
  const lamp=group(scene,.35,5.07,-4.4)
  const shade=new T.MeshStandardMaterial({color:'#ffe2a0',emissive:'#ffb347',emissiveIntensity:.28})
  cyl(lamp,dark,0,.4,0,.012,.55,.012,8)
  cyl(lamp,'#3d9c9a',0,.07,0,.07,.18,.32,24)
  ball(lamp,shade,0,-.04,0,.12)
  const light=add(lamp,new T.PointLight(0xffbc62,3,6),0,-.3,.2)
  lighting.lamp={p:lamp,name:'Светильник',kind:'lamp',light,shade}
  props.push(lighting.lamp)
}

// Every kind of dirt has its own look.
const oval=(c,x,y,w,h,color,turn=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,turn,0,PI*2);c.fill()}
function specks(c,rand,n,colors,min,max,spread=110){
  for(let i=0;i<n;i++){
    const a=rand()*PI*2,r=Math.sqrt(rand())*spread,s=min+rand()*(max-min)
    oval(c,128+Math.cos(a)*r,128+Math.sin(a)*r*.8,s,s*(.6+rand()*.5),colors[i%colors.length],rand()*3)
  }
}
export const dirtLooks={
  scum(c,rand){
    specks(c,rand,16,['#4f7a3a99','#6f8f4a88'],14,32,72)
    specks(c,rand,36,['#35562a','#8aa858cc'],3,11,88)
  },
  // A chain of webbed prints from one end to the other.
  tracks(c){
    c.fillStyle='#6d5236b0'
    for(let i=0;i<5;i++){
      c.save();c.translate(i%2?166:90,226-i*49);c.rotate(i%2?.2:-.2)
      c.scale(1.5,.5)
      c.beginPath();c.moveTo(0,28);c.lineTo(-22,-24);c.lineTo(-9,-14);c.lineTo(0,-32);c.lineTo(9,-14);c.lineTo(22,-24);c.closePath();c.fill()
      c.restore()
    }
  },
  droppings(c,rand){
    specks(c,rand,16,['#8a6a4299','#6d513699'],12,30,70)
    specks(c,rand,30,['#f4efe2dd','#e8e0cc'],4,13,84)
    specks(c,rand,14,['#57402a'],3,9,74)
  },
  tyre(c){
    c.fillStyle='#3b352f8c'
    for(const x of [62,160])for(let y=8;y<248;y+=20){
      c.save();c.translate(x,y);c.rotate(.35);c.fillRect(0,0,36,9);c.restore()
    }
  },
  boots(c){
    for(const [x,y,t] of [[74,176,-.25],[150,120,.15],[100,54,-.2]]){
      oval(c,x,y,24,36,'#6d4a2c99',t);oval(c,x-t*40,y+48,19,17,'#6d4a2c99',t)
      c.fillStyle='#d8c3a055'
      for(let k=-2;k<3;k++)c.fillRect(x-18,y+k*11,36,4)
    }
  },
  oil(c,rand){
    oval(c,128,132,86,64,'#1d1b22cc');specks(c,rand,9,['#1d1b22cc'],14,30,74)
    oval(c,108,112,34,19,'#7a5fa866',-.4);oval(c,142,134,30,15,'#3f8f8f55',-.3);oval(c,101,105,12,7,'#ffffff55',-.4)
  },
  shavings(c,rand){
    c.lineCap='round'
    for(let i=0;i<34;i++){
      c.strokeStyle=['#e3ad6c','#c98a48','#f3cd92'][i%3];c.lineWidth=5+rand()*4
      const x=40+rand()*176,y=50+rand()*156,a=rand()*6
      c.beginPath();c.arc(x,y,7+rand()*12,a,a+3+rand()*2);c.stroke()
    }
  },
  leaves(c,rand){
    for(let i=0;i<15;i++){
      const x=42+rand()*172,y=52+rand()*152,t=rand()*PI
      oval(c,x,y,29,14,['#d98a2b','#b9552f','#c9a93a','#7d9b3f'][i%4],t)
      c.strokeStyle='#5a3a1e';c.lineWidth=2.5
      c.beginPath();c.moveTo(x-33*Math.cos(t),y-33*Math.sin(t));c.lineTo(x+22*Math.cos(t),y+22*Math.sin(t));c.stroke()
    }
  },
  litter(c,rand){
    for(const [x,y,color] of [[88,100,'#e8ecef'],[158,146,'#f2bb35'],[104,176,'#e05546']]){
      c.fillStyle=color;c.beginPath()
      for(let k=0;k<9;k++){
        const a=k*PI*2/9,r=26+rand()*22
        c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.75)
      }
      c.fill()
      c.strokeStyle='#00000033';c.lineWidth=3
      c.beginPath();c.moveTo(x-20,y-8);c.lineTo(x+2,y+6);c.lineTo(x+22,y-12);c.stroke()
    }
  },
  dust(c,rand){
    oval(c,128,128,112,82,'#b9b0a066');specks(c,rand,150,['#8f877acc','#d8d2c4cc'],2,6)
  },
  web(c){
    c.strokeStyle='#ffffffe0';c.lineWidth=2.5
    for(let k=0;k<10;k++){
      const a=k*PI/5
      c.beginPath();c.moveTo(128,128);c.lineTo(128+124*Math.cos(a),128+124*Math.sin(a));c.stroke()
    }
    for(const r of [28,54,82,112]){
      c.beginPath()
      for(let k=0;k<=10;k++){
        const a=k*PI/5
        c.lineTo(128+r*Math.cos(a),128+r*Math.sin(a))
      }
      c.stroke()
    }
  },
  smears(c,rand){
    c.lineCap='round'
    for(let i=0;i<7;i++){
      c.strokeStyle='#8a7a5a66';c.lineWidth=12+rand()*16
      const x=40+rand()*130,y=50+rand()*150
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+30,y-28,x+66,y+rand()*24-12);c.stroke()
    }
    specks(c,rand,40,['#7a6a4a88'],2,6)
  },
  coffee(c,rand){
    c.strokeStyle='#7a4a2ecc';c.lineWidth=13;c.beginPath();c.arc(104,118,56,.4,6.1);c.stroke()
    oval(c,170,154,38,28,'#3d9c9aaa',.5);specks(c,rand,16,['#7a4a2eaa','#3d9c9aaa'],4,10)
  },
  drops(c,rand){
    for(let i=0;i<11;i++){
      const x=40+rand()*176,y=40+rand()*176,r=7+rand()*15
      oval(c,x,y,r,r*.82,'#2c241ee6');oval(c,x-r*.3,y-r*.3,r*.22,r*.16,'#b9a98ab0')
    }
  },
  // Muddy horseshoes, left and right in turn, going up.
  hoof(c,rand){
    c.lineCap='round'
    specks(c,rand,34,['#6b4427b0','#8a5c37a0'],2,7,118)
    for(const [x,y,t] of [[88,214,-.12],[168,154,.1],[88,96,-.05],[166,38,.14]]){
      c.save();c.translate(x,y);c.rotate(t)
      oval(c,0,0,37,35,'#8a5c3780')
      c.strokeStyle='#4f2f18';c.lineWidth=14
      c.beginPath();c.moveTo(-15,25);c.bezierCurveTo(-34,-6,-22,-27,0,-27);c.bezierCurveTo(22,-27,34,-6,15,25);c.stroke()
      oval(c,0,7,6,11,'#4f2f18c0')
      c.restore()
    }
  },
  // Trodden straw with dust and lumps of earth in it.
  straw(c,rand){
    oval(c,128,130,104,76,'#6b533a58');oval(c,122,128,70,50,'#6b533a60')
    c.lineCap='round'
    for(let i=0;i<120;i++){
      const a=rand()*PI*2,r=Math.sqrt(rand())*88,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r*.78,t=rand()*PI,l=13+rand()*17
      const dx=Math.cos(t)*l,dy=Math.sin(t)*l
      for(const [color,w,s] of [['#6d4513b0',8,2.5],[['#f2cf62','#d9a336','#fbe48e','#b97f25'][i%4],4.5,0]]){
        c.strokeStyle=color;c.lineWidth=w
        c.beginPath();c.moveTo(x-dx+s,y-dy+s);c.quadraticCurveTo(x+dy*.2+s,y-dx*.2+s,x+dx+s,y+dy+s);c.stroke()
      }
    }
    specks(c,rand,16,['#5a3a20e0'],4,9,84)
  },
  // Mud splashed on boards and running down.
  damp(c,rand){
    const mud='#5b3a20e0'
    oval(c,120,112,56,42,mud,-.2);oval(c,166,96,30,24,mud);oval(c,80,134,28,20,mud)
    for(let i=0;i<30;i++){
      const a=rand()*PI*2,r=62+rand()*52,s=3+rand()*9
      oval(c,124+Math.cos(a)*r,112+Math.sin(a)*r*.82,s*1.3,s,mud,a)
    }
    c.lineCap='round';c.strokeStyle=mud
    for(const [x,y,l,w] of [[92,140,62,9],[122,146,92,12],[150,130,58,8],[174,110,74,9]]){
      c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+l);c.stroke()
      oval(c,x,y+l,w*.75,w,mud)
    }
    oval(c,108,98,20,11,'#a8764a90',-.3);oval(c,164,88,10,6,'#a8764a90')
  },
  // A wet dirty floor: puddles, smears and trodden bits.
  muck(c,rand){
    for(let i=0;i<16;i++)oval(c,128+(rand()-.5)*150,128+(rand()-.5)*150,26+rand()*24,18+rand()*18,'#7a5128a0',rand()*3)
    for(let i=0;i<9;i++){
      const x=50+rand()*156,y=50+rand()*156,w=13+rand()*14
      oval(c,x,y,w,w*.65,'#54361ce0',rand()*3);oval(c,x-w*.25,y-w*.2,w*.4,w*.14,'#c9a27890',-.4)
    }
    specks(c,rand,60,['#54361cd0','#7a5128d0','#d9a336d0'],1.5,5,120)
  },
  // Dust over a name plate, splashed with mud.
  grime(c,rand){
    for(let i=0;i<12;i++)oval(c,128+(rand()-.5)*110,128+(rand()-.5)*110,30+rand()*26,24+rand()*20,'#8a765c4a',rand()*3)
    const mud='#5b3a20d8'
    for(const [x,y,w,h] of [[84,92,30,21],[166,172,40,27],[182,84,17,13],[78,176,19,15]]){
      oval(c,x,y,w,h,mud,-.3)
      for(let i=0;i<9;i++){
        const a=rand()*PI*2,r=w*(1.1+rand()*.7),s=2.5+rand()*5
        oval(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.85,s*1.3,s,mud,a)
      }
      oval(c,x-w*.2,y-h*.3,w*.35,h*.2,'#a8764a90',-.3)
    }
    c.lineCap='round';c.strokeStyle=mud
    for(const [x,y,l] of [[90,104,40],[158,186,44],[180,184,30]]){
      c.lineWidth=9;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+l);c.stroke()
    }
  },
  // A web spun into the top right corner, with its spider.
  cobweb(c){
    const at=(k,r)=>[250-r*Math.cos(k*PI/12),6+r*Math.sin(k*PI/12)]
    const far=[236,214,238,204,232,212,238]
    c.beginPath();c.moveTo(250,6);far.forEach((r,k)=>c.lineTo(...at(k,r)));c.closePath()
    c.fillStyle='#4f5a6399';c.fill()
    for(const [color,w] of [['#4b4a5266',8],['#ffffff',3.6]]){
      c.strokeStyle=color;c.lineWidth=w
      far.forEach((r,k)=>{c.beginPath();c.moveTo(250,6);c.lineTo(...at(k,r));c.stroke()})
      for(const part of [.2,.37,.55,.74,.92]){
        c.beginPath()
        far.forEach((r,k)=>k?c.quadraticCurveTo(...at(k-.5,part*(r+far[k-1])*.44),...at(k,part*r)):c.moveTo(...at(0,part*r)))
        c.stroke()
      }
    }
    c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();c.moveTo(...at(3,150));c.lineTo(144,196);c.stroke()
    c.strokeStyle='#2c2430';c.lineWidth=4.5
    for(const s of [-1,1])for(const [y,h] of [[-10,-16],[-3,-5],[4,8],[10,20]]){
      c.beginPath();c.moveTo(144+s*8,204+y*.6);c.lineTo(144+s*25,200+y+h*.3);c.lineTo(144+s*31,208+y+h*.7);c.stroke()
    }
    oval(c,144,206,16,18,'#2c2430');oval(c,144,188,9,8,'#2c2430')
    oval(c,140,187,3,3,'#fff');oval(c,148,187,3,3,'#fff')
  }
}

// Floor dirt, shelf dust, window and bench stains: twenty six jobs; the car has twelve more.
const floorDirt=[
  ['tyre',8,'Следы шин','Вымыть пол',[[2.7,3.9],[-2,3.6]],1.25],
  ['boots',8,'Следы обуви','Вымыть пол',[[-4.6,3.3],[.3,2.7],[-3.1,.2]],.95],
  // Oil takes two tools: solvent, then the washer.
  ['oil',[7,8],'Масляное пятно','Отмыть масло',[[.8,-.6],[-4.2,-1.4]],1.05],
  ['drops',[7,8],'Капли масла','Отмыть масло',[[3.2,2.9],[4.6,4],[1.6,-1.6]],.75],
  ['shavings',5,'Стружка','Убрать мусор',[[-3.5,-2.1],[-1.5,-2.2],[.3,-2.1]],.9],
  ['leaves',5,'Листья','Убрать мусор',[[6,4.3],[-.6,4.2],[-5,1.5]],1],
  ['litter',5,'Мятая упаковка','Убрать мусор',[[-1.6,1.2],[1,1.3]],.8]
]
function mess(ctx,car){
  const {scene,stain,jobs}=ctx
  for(const [look,tool,name,group_,places,size] of floorDirt)
    for(const [x,z] of places){
      const steps=Array.isArray(tool)?tool:undefined
      stain(steps?steps[0]:tool,scene,x,.012,z,size,false,{name,look,group:group_,steps})
    }
  const dusty={name:'Пыль на полке',look:'dust',group:'Убрать пыль'}
  // Flat on the top of the rack, the care cabinet and the workwear shelf.
  stain(5,scene,-6.52,4.156,-2.6,.85,false,dusty)
  stain(5,scene,4.7,1.87,-4.55,.75,false,dusty)
  stain(5,scene,-6.72,3.41,4.45,.55,false,dusty)
  for(const x of [-6.2,6.35])stain(5,scene,x,4.2,-4.93,.95,true,{name:'Паутина',look:'web',group:'Убрать пыль'})
  const wipe={name:'Грязь на окне',look:'smears',group:'Протереть окно и верстак'}
  stain(2,scene,2.75,3.3,-4.78,.75,true,wipe)
  stain(2,scene,3.65,2.68,-4.78,.75,true,wipe)
  stain(2,scene,-.45,1.162,-4.32,.75,false,{name:'Пятно на верстаке',look:'coffee',group:'Протереть окно и верстак'})

  // The car is washed by hand: each part takes the sponge, then the washer.
  const leaves=plane(car.car,texture(256,256,c=>dirtLooks.leaves(c,Math.random)),0,1.048,1,1.3,.36)
  leaves.rotation.x=-PI/2;leaves.renderOrder=2;leaves.raycast=()=>{}
  car.parts.forEach(([name,key],part)=>{
    const job={p:car.anchors[key],tool:6,name,group:'Помыть машину',steps:[6,8],step:0,part}
    job.onStep=()=>{
      car.set(part,job.done?2:job.step)
      // The leaves go out of sight as soon as foam covers them.
      if(key==='leaves')leaves.visible=!job.step
    }
    jobs.push(job)
  })
}

// About twenty things start on the wrong open shelf, eight on the bench, two on the car
// and the rest on the floor.
function scatter(ctx,car){
  const {scene,items,slots}=ctx
  const all=[]
  for(const [key,name,titles,r] of garageGroups){
    types[key]=[name,name]
    titles.forEach((title,i)=>all.push({key,i,title,r}))
  }
  const take=list=>list.splice(Math.floor(Math.random()*list.length),1)[0]
  const spots=[]
  const put=(thing,place,at,scale=1,angle=.67+(Math.random()-.5)*1.6)=>{
    Object.assign(thing,{place,at,scale,angle})
  }
  // On the car.
  car.car.updateMatrixWorld(true)
  for(const [key,i,x,y,z] of [['g-cloth',0,-.3,1,1.45],['g-scrub',0,.25,1.54,-.45]])
    put(all.find(o=>o.key===key&&o.i===i),'car',car.car.localToWorld(new T.Vector3(x,y,z)))
  const free=()=>all.filter(o=>!o.place)
  // Small things on the bench.
  const small=free().filter(o=>['g-socket','g-supply','g-fastener','g-pliers','g-part'].includes(o.key))
  for(const x of [-3.55,-2.95,-2.25,-1.25,-.95,.02,.62,1])
    put(take(small),'counter',new T.Vector3(x,1.163,-4.12),.86)
  // Things that can stand, at the front edge of a shelf that is not theirs.
  const standing=['g-power','g-bits','g-battery','g-fluid','g-part','g-care','g-scrub','g-supply']
  const pool=free().filter(o=>standing.includes(o.key))
  const open=slots.filter(s=>['g-power','g-bits','g-fluid','g-part','g-battery','g-care','g-scrub','g-tyrekit'].includes(s.key))
  open.forEach((slot,n)=>{
    slot.p.updateWorldMatrix(true,false)
    const left=slot.p.getWorldQuaternion(new T.Quaternion()).y
    const places=n<4?[-.36,0,.36]:[-.28,.28]
    for(const k of places){
      const choices=pool.filter(o=>o.key!==slot.key&&!o.place)
      const thing=choices[Math.floor(Math.random()*choices.length)]
      const at=slot.p.localToWorld(new T.Vector3(k*slot.w+(Math.random()-.5)*.1,-slot.h/2+.012,slot.key.startsWith('g-c')||slot.key==='g-scrub'?.22:.24))
      put(thing,'shelf:'+slot.key,at,.82,(left?PI/2:0)+.15+Math.random()*.4)
    }
  })
  // The floor, on a jittered grid; the biggest things take their room first.
  const dirt=floorDirt.flatMap(row=>row[4])
  for(let x=-5.55;x<6.7;x+=.66)for(let z=-3.35;z<4.7;z+=.66){
    if(dirt.some(([a,b])=>Math.hypot(x-a,z-b)<.56))continue
    spots.push([x,z])
  }
  for(const thing of free().sort((a,b)=>b.r-a.r)){
    const fit=spots.filter(([x,z])=>garageFits(x,z,thing.r*.7))
    if(!fit.length)throw new Error('No room left on the garage floor')
    const [x,z]=fit[Math.floor(Math.random()*fit.length)]
    // A big thing clears its neighbours too.
    for(let k=spots.length;k--;)if(Math.hypot(spots[k][0]-x,spots[k][1]-z)<Math.max(.1,thing.r*2-.2))spots.splice(k,1)
    const jx=x+(Math.random()-.5)*.08,jz=z+(Math.random()-.5)*.08
    put(thing,'floor',new T.Vector3(...(garageFits(jx,jz,thing.r*.7)?[jx,.008,jz]:[x,.008,z])))
  }
  for(const {key,i,title,r,place,at,scale,angle} of all){
    const p=group(scene,at.x,at.y,at.z)
    p.rotation.y=angle
    p.scale.setScalar(scale)
    const {g:visual,top}=visualOf(key,i)
    p.add(visual)
    const blob=shadow(p,0,.002,0,r*2.4,r*2,.38)
    blob.raycast=()=>{}
    let spin
    if(key==='g-wheel'){
      // A wheel turns about its axle while it is carried.
      spin=group(visual,0,.43,0)
      for(const mesh of visual.children.filter(o=>o!==spin)){mesh.position.y-=.43;spin.add(mesh)}
    }
    items.push({p,visual,blob,spin,key,dest:key,i,title,origin:at.clone(),angle,r,height:top/2,top,place,scale})
  }
}

export function buildGarage(ctx){
  shell(ctx)
  storage(ctx)
  // A line is hit from a whole unit away, so a highlight frame would steal a neighbour's clicks.
  for(const slot of ctx.slots)for(const frame of slot.glow.children)frame.raycast=()=>{}
  const car=buildCar(ctx.scene)
  ctx.lighting.car=car
  mess(ctx,car)
  scatter(ctx,car)
  // The finishing prize: a possum asleep on clean towels, shown once all is tidy.
  ctx.lighting.reward=reward(ctx.scene)
  ctx.lighting.reward.position.set(-.6,1.155,-4.4)
  ctx.lighting.reward.visible=false
}
