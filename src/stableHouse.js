// The stable beside the lobby house: faded red boards under green tiles, gate open on the hay.
import * as T from 'three'
import {group,box,cyl,paint,add,PI} from './models.js'
import {roof,bush} from './cottage.js'

const red=['#bb6552','#c67262','#b05d4c','#c06c58'],green=['#5f9160','#6c9f69','#528355','#7bab73']
const milk='#fbf0d9',shade='#5d4030',hay=['#e6c25f','#dcb34e'],pipe='#8e9a9c'
const HALF=1.75,EAVE=2.35,RISE=1.6,LENGTH=3.6,GATE=1.2

// Upright planks in local x and y; `foot` and `top` say where each one starts and ends.
function planks(p,x,z,turn,length,foot,top){
  const g=group(p,x,0,z),n=Math.round(length/.5)*2,step=length/n
  g.rotation.y=turn
  for(let i=0;i<n;i++){
    const a=i*step-length/2+.012,b=a+step-.024,low=foot((a+b)/2)
    const shape=new T.Shape([[a,low],[b,low],[b,top(b)],[a,top(a)]].map(v=>new T.Vector2(...v)))
    const m=add(g,new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.1,bevelEnabled:false}),paint(red[i*5%4])))
    m.castShadow=m.receiveShadow=true
  }
}
// Half of the gate, hinged at the jamb and swung out. Local x runs from the hinge to the free edge.
function leaf(p,s){
  const g=group(p,s*(GATE+.1),0,1.98)
  g.rotation.y=Math.atan2(-.41,s*.91)
  for(let i=0;i<4;i++)box(g,red[i],.16+i*.29,1.16,0,.27,2.06,.08)
  for(const face of [-.06,.06]){
    for(const y of [.22,1.16,2.1])box(g,milk,.6,y,face,1.16,.13,.05)
    for(const x of [.08,1.12])box(g,milk,x,1.16,face,.13,2,.05)
    for(const y of [.69,1.63])box(g,milk,.6,y,face,1.28,.12,.04).rotation.z=.74*(y<1?1:-1)
  }
}
function bale(p,x,y,z,turn=0){
  const g=group(p,x,y,z)
  g.rotation.y=turn
  box(g,hay[0],0,0,0,.95,.5,.55,.06)
  for(const s of [-.24,.24])box(g,'#b98a3a',s,0,0,.05,.52,.57,.01)
}

// A post and rail fence through the given corners, round the yard before the gate.
function paddock(p,corners){
  const timber='#b09274'
  for(let i=1;i<corners.length;i++){
    const [ax,az]=corners[i-1],[bx,bz]=corners[i],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),n=Math.ceil(length/.9)
    for(let k=0;k<=n;k++)box(p,timber,ax+dx*k/n,.32,az+dz*k/n,.15,1,.15,.04)
    for(const y of [.35,.66])box(p,timber,(ax+bx)/2,y,(az+bz)/2,length,.11,.07,.02).rotation.y=Math.atan2(-dz,dx)
  }
}
export function createStableHouse(parent){
  const g=group(parent,0,0,0)
  box(g,'#9b948a',0,-.05,0,3.8,.3,3.9,.12)
  // Sandy way out of the gate.
  box(g,'#dccba4',0,-.18,2.75,2.5,.05,1.9)
  box(g,shade,0,1.2,-1.74,3.4,2.3,.1)
  for(const s of [-1,1])box(g,shade,s*1.68,1.2,0,.08,2.3,3.5)
  planks(g,-HALF+.05,0,-PI/2,LENGTH,()=>.05,()=>EAVE)
  planks(g,HALF-.05,0,PI/2,LENGTH,()=>.05,()=>EAVE)
  planks(g,0,LENGTH/2,0,HALF*2,x=>Math.abs(x)<GATE?2.2:.05,x=>EAVE+RISE*(1-Math.abs(x)/HALF))
  roof(g,0,0,0,HALF,EAVE,RISE,LENGTH,green)

  // Milk-white trim: corners, gate and window.
  for(const s of [-1,1]){
    box(g,milk,s*1.76,1.2,1.84,.2,2.3,.2,.03)
    box(g,milk,s*(GATE+.05),1.15,1.93,.17,2.2,.12,.03)
    leaf(g,s)
  }
  box(g,milk,0,2.31,1.94,2.75,.19,.16,.03)
  const window=group(g,-1.88,1.4,-.2)
  window.rotation.y=-PI/2
  box(window,'#ffd98a',0,0,0,.95,.85,.05)
  for(const y of [-.47,0,.47])box(window,milk,0,y,.04,y?1.2:.95,y?.14:.07,.08)
  for(const x of [-.53,0,.53])box(window,milk,x,0,.04,x?.14:.07,.9,.08)
  // The lucky horseshoe, open end up.
  const shoe=add(g,new T.Mesh(new T.TorusGeometry(.27,.075,8,24,PI*1.5),paint('#f0c24b')),0,2.88,1.95)
  shoe.rotation.z=PI*.75

  // The gutter runs down at the front corner into a puddle.
  cyl(g,pipe,-2.12,2.06,0,.08,4.1,undefined,8).rotation.x=PI/2
  cyl(g,pipe,-2.12,1.08,1.9,.065,1.95,undefined,8)
  for(const [x,z,r,c,y] of [[-2.3,2,.48,'#7fbcd6',-.18],[-2.6,2.15,.3,'#7fbcd6',-.18],[-2.25,1.98,.24,'#bfe4f0',-.172]])
    cyl(g,c,x,y,z,r,.03,undefined,24).scale.z=.7

  // A vent with its own little roof on the ridge.
  box(g,milk,0,EAVE+RISE+.3,-.5,.62,.5,.8,.04)
  for(const x of [-.32,.32])for(const y of [.2,.34,.48])box(g,shade,x,EAVE+RISE+y,-.5,.02,.07,.6)
  roof(g,0,-.5,0,.42,EAVE+RISE+.52,.3,.9,green)
  paddock(g,[[1.9,.3],[3.2,2.2],[.6,3.8],[-1.9,2.5]])

  bale(g,-.55,.35,-.9);bale(g,.5,.35,-.9);bale(g,0,.86,-.95,.1)
  bale(g,2.35,.05,1.2,-.5)
  bush(g,-2.1,-1.1,1.1)
  bush(g,2.05,-.2,.9)
  return g
}
