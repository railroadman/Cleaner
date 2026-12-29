// What waits for the end of the work in the tack room: a basket of towels with a sleepy possum, and the lids of the chests.
import * as T from 'three'
import {group,box,ball,ring,shadow,PI} from './models.js'
import {bake} from './yard.js'
import {towels,curled,face} from './garageReward.js'

const clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep
const straw=['#c98f4e','#b57a3c','#d9a562'],HIGH=.36

// An oval wicker basket, open to the front of the room.
function basket(scene){
  const p=group(scene,7.12,0,-.55),wicker=group(p,0,0,0)
  p.rotation.y=-.9
  p.scale.setScalar(1.2)
  const hoop=(color,y,r,t)=>{
    const m=ring(wicker,color,0,y,0,r,t)
    m.rotation.x=PI/2
    m.scale.set(1.14,.86,1)
  }
  ball(wicker,'#6b4128',0,.1,0,.53,.06,.4)
  for(let i=0;i<7;i++)hoop(straw[i%2],.03+i*.05,.43+i*.009,.03)
  for(let i=0;i<22;i++){
    const a=i*PI/11
    box(wicker,straw[2],Math.cos(a)*.548,HIGH/2,Math.sin(a)*.413,.03,HIGH,.03,.01).rotation.set(0,-a,-.07)
  }
  hoop(straw[2],HIGH,.495,.034)
  for(const s of [-1,1])ring(wicker,straw[1],s*.565,HIGH+.03,0,.09,.022).rotation.y=PI/2
  const pile=group(wicker,0,.2,0)
  towels(pile)
  bake(wicker)
  shadow(p,0,.012,0,1.7,1.4,.34)
  return p
}

export function buildEnd({scene,items,jobs}){
  const p=basket(scene),rosettes=items.filter(it=>it.key==='s-board')
  const over=()=>[...items,...jobs].every(o=>o.done)
  // First only its head looks out between the towels and the rim, with both paws on it.
  const head=group(p,0,0,0),nose=group(head,.1,.49,.3),nap=group(p,0,.2,0)
  nose.rotation.set(.12,.12,-.1)
  face(nose)
  for(const s of [-1,1])ball(head,'#f28ba0',.1+s*.17,HIGH+.03,.4,.036,.03,.045)
  curled(nap)
  for(const g of [head,nap])bake(g).traverse(m=>{m.castShadow=false})

  // The lids of both chests stand open until everything is done.
  const lids=[4.05,6.15].map((x,k)=>{
    const hinge=group(scene,x,.64,-5.045)
    box(hinge,k?'#4f83bd':'#5d9b57',0,.4,0,1.34,.8,.07,.02).castShadow=false
    return hinge
  })
  let seen=0,slept=0,shut=0,wait=.6,packed=null
  function show(){
    head.visible=seen>0
    // It draws back from the wall of the basket as it sinks.
    const down=1-smooth(seen,0,1)
    head.position.set(0,-.34*down,-.3*Math.min(1,2.5*down))
    nap.visible=slept>0
    nap.scale.setScalar(.5+.5*smooth(slept,0,1))
    const u=smooth(shut,0,1)
    for(const lid of lids)lid.rotation.x=-.12+(PI/2+.12)*u
    // The things that stood in the chests lie down under the lids.
    if(!shut)return
    packed||=items.filter(it=>it.key.startsWith('s-chest')).map(({p})=>({p,y:p.position.y,tilt:p.rotation.x}))
    for(const {p,y,tilt} of packed){
      p.position.y=y-.27*Math.min(1,2*u)
      p.rotation.x=tilt*(1-Math.min(1,2*u))
    }
  }
  show()
  return {
    over,
    // Coming in: everything is where it belongs by now.
    enter(){
      const end=over()
      seen=Number(!end&&rosettes.every(it=>it.done))
      slept=shut=Number(end)
      show()
    },
    tick(dt){
      const end=over(),was=seen+slept+shut
      seen=clamp(seen+(!end&&rosettes.every(it=>it.done)?dt:-dt)/.8,0,1)
      if(end){
        // The last thing may still be on its way into a chest.
        wait-=dt
        if(!seen)slept=Math.min(1,slept+dt/.6)
        if(wait<0)shut=Math.min(1,shut+dt/.9)
      }
      if(seen+slept+shut!==was)show()
    }
  }
}
