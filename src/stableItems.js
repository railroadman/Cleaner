// The 24 things of the stable: one model each, built upright on its own origin and facing +z.
import * as T from 'three'
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,box,cyl,ball,ring,paint,texture,add,PI,cream} from './models.js'
import {bake} from './yard.js'

const steel='#98a4aa',brass='#e6ae3c',dark='#353f49',leather='#7d4a2a',oak='#d9a767'
// A green leaf marks the things of the chestnut, a blue star those of the grey.
const coat=['#4a9a4d','#3d79c4'],deep=['#33713a','#2a5793']

const own=(key,name,titles,r)=>[
  ['s-'+key+'-leaf',name+' рыжей',titles.map(title=>title+' с листом'),r],
  ['s-'+key+'-star',name+' серой',titles.map(title=>title+' со звездой'),r]
]
// key, sign, titles, floor radius.
export const stableGroups=[
  ...own('saddle','Седло',['Седло'],.42),
  ...own('cloth','Вальтрап',['Вальтрап'],.4),
  ...own('strap','Ремни',['Уздечка','Недоуздок'],.42),
  ...own('chest','Сундук',['Попона','Щётка'],.38),
  ...own('bucket','Ведро',['Ведро'],.32),
  ...own('ball','Мяч',['Мяч'],.32),
  ['s-closet','Шкаф всадника',['Шлем','Сапоги','Перчатки','Жилет'],.34],
  ['s-desk','Стол',['Журнал','Карандаш'],.34],
  ['s-board','Розетки',['Розетка с листом','Розетка со звездой'],.32]
]
const kindOf=key=>key.replace(/-(leaf|star)$/,'')

// The signs as flat outlines: a leaf with its vein cut out and a star.
const shapes=[new T.Shape(),new T.Shape()]
shapes[0].moveTo(0,1)
shapes[0].bezierCurveTo(.95,.5,.8,-.55,.07,-.79)
shapes[0].lineTo(.07,-1.15).lineTo(-.07,-1.15).lineTo(-.07,-.79)
shapes[0].bezierCurveTo(-.8,-.55,-.95,.5,0,1)
shapes[0].holes.push(new T.Path([[-.02,.6],[.02,.6],[.06,-.58],[-.06,-.58]].map(([x,y])=>new T.Vector2(x,y))))
for(let i=0;i<10;i++){
  const a=i*PI/5,d=i%2?.46:1.05
  shapes[1][i?'lineTo':'moveTo'](Math.sin(a)*d,Math.cos(a)*d)
}
// Cut fine enough to follow a round side.
const marks=shapes.map((shape,k)=>{
  const g=new T.ShapeGeometry(shape,8)
  if(!k)g.rotateZ(-.6)
  return new TessellateModifier(.2,12).modify(g)
})
// The sign of horse `k` painted on a surface facing +z; `wrap` lays its points onto a round one.
function mark(p,k,x,y,z,size,wrap){
  let g=marks[k].clone().scale(size,size,1)
  g.deleteAttribute('uv');g.deleteAttribute('normal')
  g=mergeVertices(g)
  const at=g.attributes.position
  for(let i=0;i<at.count;i++){
    const u=at.getX(i),v=at.getY(i)
    at.setXYZ(i,...(wrap?wrap(u,v):[u,v,.003]))
  }
  g.computeVertexNormals()
  const m=add(p,new T.Mesh(g,paint(cream)),x,y,z)
  m.receiveShadow=true
  return m
}
// A round tag with the sign, facing +z.
function tag(p,k,x,y,z,r){
  cyl(p,coat[k],x,y,z,r,.04).rotation.x=PI/2
  mark(p,k,x,y,z+.02,r*.72)
}
const half=new T.SphereGeometry(1,24,10,0,PI*2,0,PI/2)
function dome(p,c,x,y,z,w,h,d){
  add(p,new T.Mesh(half,paint(c)),x,y,z).scale.set(w,h,d)
}
const arch=new T.Shape()
arch.absarc(0,0,.23,0,PI,false)
arch.absarc(0,0,.175,PI,0,true)
const tree=new T.ExtrudeGeometry(arch,{depth:.6,bevelEnabled:false,curveSegments:12}).translate(0,0,-.3)
const onBucket=(u,v)=>{
  const r=.17+.08*(.23+v)/.44+.003,a=u/.212
  return [Math.sin(a)*r,v,Math.cos(a)*r]
}
// The strap of the brush is half a ring pressed flat; the sign lies on its front slope.
const STRAP=.16,LEAN=.76,FLAT=.62
const onStrap=(u,v)=>{
  const a=LEAN+v/STRAP,r=STRAP+.003
  return [u,Math.sin(a)*r*FLAT,Math.cos(a)*r]
}
const hoop=new T.Shape()
hoop.absarc(0,0,STRAP,0,PI,false)
hoop.absarc(0,0,STRAP-.022,PI,0,true)
const band=new T.ExtrudeGeometry(hoop,{depth:.2,bevelEnabled:false,curveSegments:14}).translate(0,0,-.1).rotateY(PI/2).scale(1,FLAT,1)
const oval=new T.ExtrudeGeometry(new T.Shape().absellipse(0,0,.245,.14,0,PI*2),
  {depth:.045,bevelThickness:.022,bevelSize:.022,bevelSegments:4,curveSegments:28}).rotateX(-PI/2)
// Bristles spread towards their ragged ends.
const FLARE=1.22
const skirt=new T.CylinderGeometry(1,FLARE,.2,72,4,true),sole=new T.CircleGeometry(1,40).rotateX(PI/2)
{
  const at=skirt.attributes.position
  for(let i=0;i<at.count;i++)if(at.getY(i)<-.09)at.setY(i,-.1+.022*Math.abs(Math.sin(i*2.4)))
}
const once=make=>{const made=[];return (k=0)=>made[k]??=make(k)}
const bristles=once(()=>new T.MeshStandardMaterial({roughness:.95,map:texture(1024,128,(c,w,h)=>{
  c.fillStyle='#3a2216';c.fillRect(0,0,w,h)
  for(let i=0;i<900;i++){
    const x=Math.random()*w,top=Math.random()*h*.5
    c.strokeStyle=['#2b1a12','#6e4a30','#8c6340','#3a2418','#a67a50'][i%5]
    c.lineWidth=1.5+Math.random()*2
    c.beginPath();c.moveTo(x,top);c.lineTo(x+Math.random()*10-5,h);c.stroke()
  }
  // The ends are worn pale.
  for(let i=0;i<260;i++){
    c.fillStyle='#e0b985';c.fillRect(Math.random()*w,h*(.5+Math.random()*.25),2.5,h)
  }
})}))
const ends=once(()=>new T.MeshStandardMaterial({roughness:.95,map:texture(256,256,(c,w,h)=>{
  c.fillStyle='#3a2418';c.fillRect(0,0,w,h)
  for(let i=0;i<2600;i++){
    c.fillStyle=['#a67a50','#6e4a30','#c29a68'][i%3]
    c.fillRect(Math.random()*w,Math.random()*h,3,3)
  }
})}))
// The ball: three signs and bright panels between them that meet at the ends.
const sphere=new T.SphereGeometry(.3,48,32)
const skin=once(k=>new T.MeshStandardMaterial({roughness:.55,map:texture(1024,512,(c,w,h)=>{
  c.fillStyle=coat[k];c.fillRect(0,0,w,h)
  for(let i=0;i<3;i++)for(const [color,wide] of [[cream,.095],['#ffc640',.055]]){
    c.fillStyle=color
    c.fillRect((i/3+.25+1/6)%1*w-wide*w/2,0,wide*w,h)
  }
  c.fillStyle=cream;c.fillRect(0,0,w,h*.075);c.fillRect(0,h*.925,w,h*.075)
  const stamp=document.createElement('canvas'),size=stamp.width=stamp.height=256
  const s=stamp.getContext('2d'),{shape,holes}=shapes[k].extractPoints(16)
  s.translate(size/2,size/2);s.scale(size*.42,-size*.42)
  if(!k)s.rotate(-.6)
  s.fillStyle=cream;s.beginPath()
  for(const line of [shape,...holes]){line.forEach(({x,y},i)=>s[i?'lineTo':'moveTo'](x,y));s.closePath()}
  s.fill('evenodd')
  // Rows are stretched towards the ends, so the signs keep their shape on the sphere.
  const tall=h*.4
  for(let y=0;y<tall;y++){
    const wide=tall/Math.cos((y/tall-.5)*tall/h*PI)
    for(let i=0;i<3;i++)c.drawImage(stamp,0,y/tall*size,size,size/tall,(i/3+.25)*w-wide/2,(h-tall)/2+y,wide,1.5)
  }
})}))

const models={
  's-saddle'(p,i,hung,k){
    const hide=k?'#46485a':leather
    add(p,new T.Mesh(tree,paint(cream)),0,.26,0)
    ball(p,hide,0,.49,0,.17,.05,.28)
    ball(p,hide,0,.53,-.25,.2,.1,.09)
    ball(p,hide,0,.53,.25,.12,.09,.08)
    for(const s of [-1,1]){
      const flap=group(p,s*.25,.24,0)
      flap.rotation.z=s*.12
      box(flap,coat[k],0,0,0,.05,.48,.56,.024)
      box(flap,hide,-s*.01,.2,0,.07,.12,.58,.03)
      mark(flap,k,s*.025,-.04,-.05,.17).rotation.y=s*PI/2
      box(flap,hide,s*.035,.02,.2,.02,.3,.04)
      ring(flap,steel,s*.04,-.17,.2,.05,.014).rotation.y=PI/2
    }
  },
  's-cloth'(p,i,hung,k){
    if(!hung){ // folded in two
      box(p,deep[k],.03,.03,-.03,.72,.05,.54,.02)
      box(p,cream,0,.06,0,.75,.02,.57,.008)
      box(p,coat[k],0,.085,0,.7,.04,.52,.018)
      mark(p,k,0,.105,0,.2).rotation.x=-PI/2
      return
    }
    // Over the rail, one half on each side.
    box(p,coat[k],0,.655,0,.95,.05,.15,.022)
    box(p,deep[k],0,.36,-.055,.95,.58,.035,.012)
    box(p,cream,0,.32,.052,.95,.64,.03,.012)
    box(p,coat[k],0,.345,.06,.87,.6,.035,.012)
    mark(p,k,0,.32,.078,.21)
  },
  's-strap'(p,i,hung,k){
    if(i===0){ // bridle: thin leather and long reins
      ring(p,leather,0,.77,0,.15,.02).scale.y=1.65
      box(p,coat[k],0,.93,.01,.29,.07,.05,.015)
      box(p,leather,0,.6,.01,.29,.05,.045,.015)
      ring(p,coat[k],0,.29,-.01,.12,.022).scale.y=2.1
      cyl(p,steel,0,.52,0,.016,.3,.016,8).rotation.z=PI/2
      for(const s of [-1,1])ring(p,steel,s*.15,.52,0,.045,.013)
      tag(p,k,0,.76,.03,.155)
    }else{ // halter: wide bright webbing with brass rings
      ring(p,coat[k],0,.52,0,.145,.034).scale.y=1.75
      box(p,coat[k],0,.62,.01,.31,.08,.06,.02)
      box(p,coat[k],0,.3,.01,.3,.09,.06,.02)
      for(const s of [-1,1])ring(p,brass,s*.15,.3,.02,.05,.016)
      ring(p,brass,0,.2,.01,.055,.016)
      box(p,cream,0,.09,.01,.05,.2,.03,.012)
      tag(p,k,0,.47,.035,.155)
    }
  },
  's-chest'(p,i,hung,k){
    if(i===0){ // blanket, folded thick
      for(let n=0;n<3;n++)box(p,n%2?cream:coat[k],0,.05+n*.095,(n%2)*.01,.62-n*.01,.1,.44,.045)
      for(const s of [-1,1])box(p,cream,s*.25,.245,0,.05,.11,.445,.04)
      mark(p,k,0,.29,0,.18).rotation.x=-PI/2
    }else{ // body brush: an oval back, a strap for the hand and a flared skirt of bristles
      // Loose it leans back, so that its bristles are seen.
      const b=hung?p:group(p,0,.08,0)
      if(!hung){b.rotation.x=-.5;b.scale.setScalar(1.2)}
      const hair=add(b,new T.Mesh(skirt,bristles()),0,.1,0),tips=add(b,new T.Mesh(sole,ends()),0,.004,0)
      hair.scale.set(.24,1,.135);tips.scale.set(.24*FLARE,1,.135*FLARE)
      hair.castShadow=hair.receiveShadow=tips.receiveShadow=true
      const back=add(b,new T.Mesh(oval,paint(oak)),0,.2,0)
      back.castShadow=back.receiveShadow=true
      const strap=add(b,new T.Mesh(band,paint(coat[k])),0,.245,0)
      strap.castShadow=strap.receiveShadow=true
      // Bars hold its ends to the back.
      for(const s of [-1,1])box(b,deep[k],0,.252,s*.15,.25,.035,.035,.012)
      mark(b,k,0,.245,0,.078,onStrap)
    }
  },
  's-bucket'(p,i,hung,k){
    cyl(p,coat[k],0,.22,0,.25,.44,.17,28)
    ring(p,deep[k],0,.44,0,.25,.022).rotation.x=PI/2
    ring(p,deep[k],0,.03,0,.172,.018).rotation.x=PI/2
    cyl(p,dark,0,.438,0,.23,.012,.23,28)
    for(const s of [-1,1]){
      mark(p,k,0,.23,0,.14,onBucket).rotation.y=s<0?PI:0
      ball(p,steel,s*.255,.42,0,.03)
    }
    // The handle lies back.
    const handle=add(p,new T.Mesh(new T.TorusGeometry(.255,.014,8,24,PI),paint(steel)),0,.43,0)
    handle.rotation.x=-1.05
  },
  's-ball'(p,i,hung,k){
    const m=add(p,new T.Mesh(sphere,skin(k)),0,.3,0)
    // One of the signs looks up at the camera.
    m.rotation.x=-.4
    m.castShadow=m.receiveShadow=true
  },
  's-closet'(p,i,hung){
    if(i===0){ // helmet
      cyl(p,'#4b3553',0,.05,0,.235,.1,.235,28)
      dome(p,'#4b3553',0,.1,0,.235,.21,.235)
      box(p,'#4b3553',0,.05,.25,.3,.035,.16,.016)
      ring(p,brass,0,.09,0,.236,.013).rotation.x=PI/2
      box(p,cream,0,.29,0,.07,.05,.24,.022)
      ball(p,brass,0,.315,0,.03,.02,.03)
    }else if(i===1)for(const x of [-.12,.12]){ // riding boots
      box(p,'#2e2826',x,.025,.05,.17,.05,.36,.02)
      box(p,'#4a352c',x,.1,.07,.16,.14,.3,.06)
      cyl(p,'#4a352c',x,.32,-.03,.092,.44,.078,18)
      cyl(p,'#b5763f',x,.54,-.03,.1,.1,.097,18)
      cyl(p,dark,x,.588,-.03,.08,.01,.08,18)
    }else if(i===2)for(const s of [-1,1]){ // gloves
      const g=group(p,s*.13,0,0),tan='#e2a45c'
      box(g,'#a8683a',0,.05,0,.17,.1,.075,.025)
      box(g,tan,0,.2,0,.18,.24,.065,.03)
      for(let n=0;n<4;n++)box(g,tan,-.066+n*.044,.36,0,.04,.16,.055,.018)
      box(g,tan,s*.105,.22,0,.05,.17,.055,.022).rotation.z=-s*.5
    }else{ // padded vest
      const red='#d9563f'
      box(p,red,0,.27,0,.5,.54,.13,.05)
      for(const s of [-1,1]){
        box(p,red,s*.15,.58,0,.13,.16,.12,.045)
        for(const y of [.16,.3,.44])box(p,'#b8432f',s*.13,y,.064,.2,.02,.012)
        box(p,cream,s*.13,.08,.066,.22,.04,.012,.004)
      }
      box(p,dark,0,.27,.066,.025,.5,.015)
      if(hung){
        box(p,oak,0,.665,0,.42,.035,.04,.015)
        ring(p,steel,0,.75,0,.045,.012)
      }
    }
  },
  's-desk'(p,i){
    if(i===0){ // journal
      box(p,'#93324a',0,.27,0,.42,.54,.085,.02)
      box(p,cream,.012,.27,0,.41,.5,.055)
      box(p,'#722439',-.19,.27,0,.05,.545,.09,.02)
      box(p,cream,.02,.33,.044,.24,.2,.006)
      for(const y of [.36,.31])box(p,dark,.02,y,.048,.16,.018,.004)
      box(p,brass,.1,-.02,0,.03,.08,.012)
    }else{ // a stout pencil
      cyl(p,oak,0,.06,0,.045,.12,.006,6)
      cyl(p,dark,0,.018,0,.014,.036,.003,6)
      cyl(p,'#f2b62f',0,.36,0,.045,.48,.045,6)
      cyl(p,steel,0,.62,0,.047,.05,.047,12)
      cyl(p,'#ef7f86',0,.67,0,.043,.06,.045,12)
    }
  },
  's-board'(p,k){ // rosettes
    for(const s of [-1,1])box(p,s<0?coat[k]:deep[k],s*.085,.16,-.01,.12,.32,.02,.006).rotation.z=s*.2
    for(let n=0;n<14;n++){
      const a=n*PI/7
      box(p,n%2?cream:coat[k],Math.sin(a)*.19,.42+Math.cos(a)*.19,0,.09,.12,.035,.012).rotation.z=-a
    }
    tag(p,k,0,.42,.02,.17)
  }
}
export function stableModel(p,key,i,hung=false){
  models[kindOf(key)](p,i,hung,Number(key.endsWith('star')))
}
// The mesh of a thing: built once upright, merged, and measured.
export function stableVisual(key,i,hung){
  const g=new T.Group()
  stableModel(g,key,i,hung)
  g.updateMatrixWorld(true)
  const top=new T.Box3().setFromObject(g,true).max.y
  // Baking keeps colours only, so whatever has a picture on it stays a mesh of its own.
  const skins=[]
  g.traverse(m=>{if(m.material?.map)skins.push(m)})
  for(const m of skins){g.attach(m);g.remove(m)}
  bake(g)
  if(skins.length)g.add(...skins)
  return {g,top}
}

// Seats measured from the furniture a section belongs to: x, y, z, then turn, tilt and roll.
const seats={
  's-saddle':[[-.35,2.04,.44]],
  's-cloth':[[-.35,.905,.4]],
  's-strap':[[.43,1.82,.17],[.81,2.03,.17]],
  's-chest':[[-.27,.42,.42,0,.6],[.31,.4,.62,0,-.55]],
  's-bucket':[[-1.75,.6,.37,-.67]],
  's-ball':[[1.7,.86,.4,-.67]],
  's-closet':[[-.6,2.29,.48,.5],[-.5,.79,.5,.5],[-.08,2.33,.72,0,-1.15],[.15,1.29,.4]],
  's-desk':[[-.17,1.045,.735,0,-PI/2,.5],[.84,1.045,.645,0,-PI/2,1.3]],
  's-board':[[-.36,2.2,.14],[.36,2.2,.14]]
}
function seat(p,slot,key,i){
  const [x,y,z,turn=0,tilt=0,roll=0]=seats[kindOf(key)][i]
  p.position.set(x,y,z).sub(slot.p.position)
  p.rotation.set(tilt,turn,roll)
}
const halo=new T.SpriteMaterial({depthTest:false,map:texture(128,128,c=>{
  const grad=c.createRadialGradient(64,64,26,64,64,64)
  grad.addColorStop(0,'#ffe27a00');grad.addColorStop(.42,'#ffdf6b');grad.addColorStop(.58,'#ffd24d');grad.addColorStop(1,'#ffc02e00')
  c.fillStyle=grad;c.fillRect(0,0,128,128)
})})
// Returns `show(held,wave,unit)`: it rings the place of the thing in the hand.
export function stableRing(scene,items,slots){
  const glow=add(scene,new T.Sprite(halo))
  glow.renderOrder=3;glow.visible=false
  // The middle of each thing as it lies in its place.
  const middles=new Map(items.map(it=>{
    const slot=slots.find(s=>s.key===it.dest),g=group(slot.p,0,0,0)
    stableModel(g,it.key,it.i,true)
    bake(g)
    seat(g,slot,it.key,it.i)
    g.updateWorldMatrix(true,true)
    const middle=new T.Box3().setFromObject(g).getCenter(new T.Vector3())
    g.removeFromParent()
    return [it,middle]
  }))
  return (held,wave,unit)=>{
    glow.visible=!!held
    if(!held)return
    glow.position.copy(middles.get(held))
    // At least a fingertip wide on a small screen.
    glow.scale.setScalar(Math.max(held.r*4,54*unit)*(1+.07*wave))
    halo.opacity=.85+.15*wave
  }
}
// Loose these are folded or leaning; put away they hang or stand straight.
const changes=it=>it.key.startsWith('s-cloth')||it.key.startsWith('s-chest')&&it.i===1||isVest(it)
const isVest=it=>it.key==='s-closet'&&it.i===3
export function stableShelve(it){
  const kind=kindOf(it.key)
  if(changes(it)){
    const {g,top}=stableVisual(it.key,it.i,true)
    it.visual.clear()
    it.visual.add(...g.children)
    it.top=top
  }
  seat(it.p,it.slot,it.key,it.i)
  it.p.scale.setScalar(1)
  it.hangs=['s-strap','s-board'].includes(kind)||isVest(it)
}
// Loose things lie so that their signs are seen.
export function stablePose(it){
  const kind=kindOf(it.key)
  if(['s-strap','s-desk','s-board'].includes(kind)||kind==='s-closet'&&it.i>1)return 3
  if(kind==='s-bucket'||kind==='s-closet'&&it.i===1)return [0,0,1,2][Math.floor(Math.random()*4)]
  return 0
}
