// The garage reward: a possum asleep on a stack of clean towels.
import * as T from 'three'
import {group,box,ball,add,paint,dark,cream,PI} from './models.js'
import {bake} from './yard.js'

const fur='#9a9ea8',earFur='#4d4854',white='#fffaf0',pink='#f28ba0'
const lid=new T.TorusGeometry(.027,.0085,6,16,PI)

// A tube along the points that thins toward its tip.
function tail(p,points,r){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  const geo=new T.TubeGeometry(curve,64,r,10),at=geo.attributes.position
  const thin=t=>1-.6*t,v=new T.Vector3()
  for(let i=0;i<=64;i++){
    const c=curve.getPointAt(i/64)
    for(let j=0;j<=10;j++){
      const n=i*11+j
      v.fromBufferAttribute(at,n).sub(c).multiplyScalar(thin(i/64)).add(c)
      at.setXYZ(n,v.x,v.y,v.z)
    }
  }
  add(p,new T.Mesh(geo,paint(pink)))
  for(const t of [0,1]){
    const c=curve.getPointAt(t)
    ball(p,pink,c.x,c.y,c.z,r*thin(t))
  }
}

export function towels(p){
  // Three folded towels, each each with a woven stripe along the front.
  for(const [i,color,trim,w] of [[0,'#ee7568',cream,.77],[1,cream,'#e9a93f',.74],[2,'#36ada4',cream,.71]]){
    const x=[0,.012,-.008][i],y=.036+i*.07
    box(p,color,x,y,0,w,.072,.45,.03)
    box(p,trim,x,y,.2255,w-.08,.007,.002)
  }
}
export function curled(p){
  // Curled up body: a round back with the hip toward the left.
  ball(p,fur,-.055,.315,-.035,.245,.132,.17)
  ball(p,fur,-.17,.31,-.01,.15,.135,.16)

  // Head resting on the paws, turned a little toward the viewer.
  const head=group(p,.15,.325,.085)
  head.rotation.set(.08,.38,-.14)
  face(head)
  for(const s of [-1,1])ball(p,pink,.16+s*.062,.232,.185-s*.026,.032,.024,.038)

  // The tail comes round from the hip and ends in a curl over the front of the towels.
  tail(p,[[-.27,.29,-.04],[-.34,.245,.08],[-.29,.238,.19],[-.17,.24,.222],[-.04,.235,.226],
    [.035,.195,.227],[.015,.128,.228],[-.052,.118,.228],[-.082,.163,.228],[-.048,.194,.228],[-.018,.172,.228]],.026)
}
// The sleeping head by itself.
export function face(head){
  ball(head,fur,0,.012,-.012,.14,.122,.112)
  ball(head,white,0,-.008,.032,.12,.1,.09)
  ball(head,white,0,-.04,.105,.052,.04,.078)
  ball(head,pink,0,-.033,.178,.024,.02,.018)
  for(const s of [-1,1]){
    ball(head,earFur,s*.11,.11,-.012,.062,.064,.032).rotation.z=-s*.35
    ball(head,pink,s*.108,.108,.014,.033,.035,.012).rotation.z=-s*.35
    // Closed eyes curve downward.
    const eye=add(head,new T.Mesh(lid,paint(dark)),s*.055,.018,.119)
    eye.rotation.set(-.12,s*.42,PI)
    ball(head,'#ffb3ae',s*.082,-.027,.098,.022,.013,.01).rotation.y=s*.65
  }
}

export function reward(parent){
  const p=group(parent,0,0,0)
  towels(p)
  curled(p)
  return bake(p)
}
