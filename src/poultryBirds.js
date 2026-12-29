// Hens, geese and turkeys: faceted bodies under layers of scale feathers, on a few joints.
// A bird stands on its origin with the beak towards +z.
import * as T from 'three'
import {group,add,paint,PI} from './models.js'
import {bake} from './yard.js'

const faceted=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,flatShading:true})
const lump=new T.IcosahedronGeometry(1,2),pebble=new T.IcosahedronGeometry(1,1)
// Flat and narrowing towards -z, where the tip is.
const scaleShape=new T.SphereGeometry(1,8,5)
{
  const at=scaleShape.attributes.position
  for(let i=0;i<at.count;i++)if(at.getZ(i)<0)at.setX(i,at.getX(i)*(1+at.getZ(i)*.6))
}
const cone=new T.ConeGeometry(1,1,6).rotateX(PI/2)
const stick=new T.CylinderGeometry(1,1,1,6)
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

function part(p,geometry,color,x,y,z,sx,sy=sx,sz=sx){
  const m=add(p,new T.Mesh(geometry,paint(color)),x,y,z)
  m.scale.set(sx,sy,sz)
  m.castShadow=m.receiveShadow=true
  return m
}
// A feather lying on a surface at `at` with the normal `n`; its tip points along `flow`.
function feather(p,color,at,n,flow,length,width,thick=.014,lift=.16){
  const up=n.clone().normalize(),z=flow.clone().addScaledVector(up,-flow.dot(up)).normalize().negate()
  const m=part(p,scaleShape,color,0,0,0,width/2,thick,length/2)
  m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(z),up,z))
  m.rotateX(lift)
  m.position.copy(at).addScaledVector(z,-length*.2).addScaledVector(up,thick*.6)
  return m
}
// A point of an ellipsoid with its normal; `a` turns from the front, `e` rises from the middle.
function skin([rx,ry,rz],a,e){
  const x=Math.sin(a)*Math.cos(e),y=Math.sin(e),z=Math.cos(a)*Math.cos(e)
  return [V(rx*x,ry*y,rz*z),V(x/rx,y/ry,z/rz)]
}
const pick=(list,i)=>list[i%list.length]

const kinds={
  hen:{legs:.26,radii:[.3,.28,.36],speed:.9,stride:.34,waddle:.03,head:.15,
    looks:[
      {body:'#a8532b',wing:['#8f4324','#a9572f','#c47c49'],tail:['#7d351f','#94432a'],collar:['#f2dcae','#f7e6c2'],head:'#a04a27'},
      {body:'#f3e8d4',wing:['#e8d9bd','#f1e6d0','#faf3e2'],tail:['#dfcdaa','#ecdfc2'],head:'#f6ecda'},
      {body:'#bd6630',wing:['#a2522a','#bd6a35','#d5894c'],tail:['#8e4222','#a5542c'],head:'#b55c2c'}
    ],leg:'#e9a52d',beak:'#f2b530'},
  goose:{legs:.3,radii:[.36,.32,.55],speed:.75,stride:.36,waddle:.07,head:.135,
    looks:[
      {body:'#f4f1ea',wing:['#e6e2da','#efece5','#fbf9f4'],tail:['#e9e5dd','#f6f3ec'],head:'#f6f3ec'},
      {body:'#efece3',wing:['#e0dcd2','#eae7de','#f7f4ec'],tail:['#e2ded4','#f0ede4'],head:'#f2efe7'},
      {body:'#f8f5ef',wing:['#eae7e0','#f3f0ea','#ffffff'],tail:['#ece9e2','#faf8f3'],head:'#faf8f3'}
    ],leg:'#ec8a2c',beak:'#f28d22'},
  turkey:{legs:.34,radii:[.45,.42,.52],speed:.8,stride:.38,waddle:.06,head:.115,
    looks:[
      {body:'#74422a',coat:['#8a5232','#9d6540','#643620'],wing:['#764429','#8d5532','#573019'],edge:'#f3e2bd',head:'#8d92da'},
      {body:'#683d29',coat:['#7a4930','#8c5a3b','#583020'],wing:['#693c26','#7f4c2e','#4c2a17'],edge:'#dcb888',head:'#8d92da'}
    ],leg:'#b98a5c',beak:'#e8c48c'}
}

// A wing hangs from the shoulder and reaches back; `s` is its side.
function wing(joint,s,colors,size,edge){
  const [t,h,l]=size,g=group(joint,0,0,0),centre=V(s*t*.35,-h*.55,-l*.62)
  part(g,lump,colors[0],centre.x,centre.y,centre.z,t,h,l)
  const flow=V(0,-.32,-1)
  for(const [r,n] of [[0,3],[1,4],[2,4]])for(let i=0;i<n;i++){
    const dz=l*(.62-1.22*i/(n-1))-r*l*.06,dy=h*(.48-r*.45)
    const rest=Math.max(.12,1-(dy/h)**2-(dz/l)**2)
    const at=V(centre.x+s*(t*Math.sqrt(rest)+(2-r)*.008),centre.y+dy,centre.z+dz)
    feather(g,colors[r],at,V(s,dy*1.4,dz*.3),flow,l*.66,h*.66)
    if(edge&&r)feather(g,edge,at.clone().addScaledVector(flow,l*.2).add(V(s*.012,0,0)),V(s,0,0),flow,l*.26,h*.46)
  }
  for(let i=0;i<3;i++){
    const at=V(centre.x+s*t*.25,centre.y+h*(.3-i*.3),centre.z-l*.82)
    feather(g,colors[2],at,V(s,0,0),V(0,.12-i*.1,-1),l*.85,h*.42)
    if(edge)feather(g,edge,at.clone().add(V(s*.012,.012*(1-i),-l*.32)),V(s,0,0),V(0,.12-i*.1,-1),l*.3,h*.3)
  }
  bake(g,faceted)
}

function tail(joint,kind,look){
  const g=group(joint,0,0,0)
  if(kind==='hen'){
    for(const [x,h,i] of [[-.085,.3,0],[0,.38,1],[.085,.3,0]])
      feather(g,pick(look.tail,i),V(x,.04,-.02),V(x*2,.6,1),V(x*1.5,1,-.75),h,.15,.04,0)
    for(const x of [-.05,.05])feather(g,look.body,V(x,-.02,.02),V(x,1,.4),V(x,.5,-1),.22,.13,.03,0)
  }else if(kind==='goose'){
    for(const [x,i] of [[-.09,0],[.09,0],[0,1]])
      feather(g,pick(look.tail,i),V(x,i*.03,0),V(x,1,.3),V(x*.6,.5,-1),.34,.15,.035,.12)
  }else{
    g.scale.setScalar(.9)
    const n=11
    for(let i=0;i<n;i++){
      const a=-1.75+3.5*i/(n-1),out=V(Math.sin(a),Math.cos(a),0),face=V(0,0,1)
      const at=len=>out.clone().multiplyScalar(len).add(V(0,0,-.004*Math.abs(i-(n-1)/2)))
      feather(g,look.wing[i%2*2],at(.34),face,out,.68,.27,.012,0)
      feather(g,'#c8915a',at(.52),face,out,.2,.22,.015,0)
      feather(g,look.wing[2],at(.6),face,out,.08,.17,.017,0)
      feather(g,look.edge,at(.68),face,out,.17,.16,.016,0)
    }
  }
  bake(g,faceted)
}

function head(p,kind,look,r){
  const k=kinds[kind],g=group(p,0,0,0),still=group(g,0,0,0)
  part(still,pebble,look.head,0,0,0,r,r*.98,r*1.05)
  const eyes=[-1,1].map(s=>{
    const eye=group(g,s*r*.78,r*.2,r*.55)
    part(eye,lump,'#1d1412',0,0,0,r*.17)
    part(eye,pebble,'#ffffff',s*r*.08,r*.07,r*.13,r*.05)
    return eye
  })
  const jaw=group(g,0,-r*.18,r*.82)
  if(kind==='hen'){
    part(still,cone,k.beak,0,-r*.06,r*1.2,r*.36,r*.32,r*.8)
    part(jaw,cone,'#d8961f',0,0,r*.24,r*.24,r*.14,r*.5)
    for(const [z,y,s] of [[.45,.98,.26],[0,1.12,.34],[-.45,.95,.28]])part(still,lump,'#d9362f',0,r*y,r*z,r*s*.85,r*s,r*s)
    for(const s of [-1,1])part(still,lump,'#d9362f',s*r*.16,-r*.78,r*.78,r*.14,r*.34,r*.14)
  }else if(kind==='goose'){
    part(still,pebble,k.beak,0,-r*.08,r*1.02,r*.55,r*.38,r*.45)
    part(still,cone,k.beak,0,-r*.14,r*1.65,r*.46,r*.3,r*1.25)
    part(jaw,cone,'#dd7a1a',0,-r*.08,r*.5,r*.36,r*.14,r*1)
    for(const s of [-1,1])part(still,pebble,'#8a4a14',s*r*.26,r*.04,r*1.35,r*.06)
  }else{
    part(still,cone,k.beak,0,-r*.08,r*1.3,r*.4,r*.36,r*.95)
    part(jaw,cone,'#cfa46a',0,0,r*.28,r*.28,r*.16,r*.6)
    // The red drop over the beak and the lappet under it.
    for(const [y,z,s] of [[.34,1.05,.16],[.04,1.3,.18],[-.28,1.36,.15]])part(still,lump,'#d8444a',r*.2,r*y,r*z,r*s,r*s*1.4,r*s)
    for(const [y,z,s] of [[-.72,.74,.22],[-1.08,.68,.3],[-1.45,.6,.23]])part(still,lump,'#d8444a',0,r*y,r*z,r*s,r*s*1.15,r*s)
  }
  bake(still,faceted)
  return {g,eyes,jaw}
}

// A smooth neck over a chain of five bones, which stand at the points given.
function longNeck(p,points,r0,r1,colors){
  const curve=new T.CatmullRomCurve3(points),rings=16,sides=8
  const position=[],color=[],index=[],indices=[],weights=[],tint=colors.map(c=>new T.Color(c))
  for(let i=0;i<=rings;i++){
    const t=i/rings,at=curve.getPoint(t),along=curve.getTangent(t)
    const side=V(1,0,0),front=along.clone().cross(side).normalize(),r=T.MathUtils.lerp(r0,r1,Math.min(1,t*1.5))
    const bone=Math.min(3,Math.floor(t*4)),f=t*4-bone,c=tint[t<.55?0:1]
    for(let j=0;j<sides;j++){
      const a=j/sides*PI*2
      position.push(...at.clone().addScaledVector(side,Math.cos(a)*r).addScaledVector(front,Math.sin(a)*r).toArray())
      color.push(c.r,c.g,c.b)
      index.push(bone,bone+1,0,0)
      weights.push(1-f,f,0,0)
    }
    if(i)for(let j=0;j<sides;j++){
      const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides
      indices.push(a,b,a+sides,b,b+sides,a+sides)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setIndex(indices)
  g.computeVertexNormals()
  const bones=points.map((at,i)=>{
    const bone=new T.Bone()
    bone.position.copy(at).sub(i?points[i-1]:V())
    return bone
  })
  bones.forEach((bone,i)=>(i?bones[i-1]:p).add(bone))
  const mesh=add(p,new T.SkinnedMesh(g,faceted))
  p.updateMatrixWorld(true)
  mesh.bind(new T.Skeleton(bones))
  mesh.castShadow=mesh.receiveShadow=true
  // The pose moves the skin out of the box computed at rest.
  mesh.frustumCulled=false
  return {mesh,bones}
}

// A leg of two parts from the hip to a flat foot, bent backwards.
function leg(root,x,k,length,webbed){
  const hip=group(root,x,0,0),knee=group(hip,0,-length,0),foot=group(knee,0,-length,0)
  part(hip,stick,k.leg,0,-length/2,0,.032,length,.032)
  part(knee,stick,k.leg,0,-length/2,0,.026,length,.026)
  const toes=group(foot,0,0,0)
  part(toes,pebble,k.leg,0,0,0,.034,.028,.034)
  for(const a of [-.55,0,.55]){
    const toe=group(toes,0,-.006,0)
    toe.rotation.y=a
    part(toe,pebble,k.leg,0,0,.07,.022,.022,.08)
  }
  if(webbed)part(toes,pebble,k.leg,0,-.018,.075,.085,.01,.065)
  bake(toes,faceted)
  return {hip,knee,foot,x}
}

const ANKLE=.028
const shots={dip:1.8,flap:1.1,shake:1.1,look:2.4,peck:1.3}
const calls={hen:'cluck',goose:'honk',turkey:'gobble'}
const approach=(value,goal,step)=>value+T.MathUtils.clamp(goal-value,-step,step)

export function createBird(kind,look=0){
  const k=kinds[kind],style=k.looks[look],[rx,ry,rz]=k.radii
  const root=new T.Group(),centre=k.legs+ry*.9,body=group(root,0,centre,0),trunk=group(body,0,0,0)

  part(trunk,lump,style.body,0,0,0,rx,ry,rz)
  part(trunk,lump,style.body,0,ry*.08,rz*.42,rx*.86,ry*.92,rz*.68)
  part(trunk,lump,style.body,0,ry*.2,-rz*.55,rx*.66,ry*.68,rz*.58)
  if(kind==='turkey'){
    let n=0
    for(const [e,count] of [[1.05,5],[.68,9],[.3,11],[-.08,11]])for(let i=0;i<count;i++){
      const a=PI-2.55+5.1*i/(count-1),[at,normal]=skin([rx*1.01,ry*1.01,rz*1.01],a,e)
      feather(trunk,pick(style.coat,n++),at,normal,V(0,-.6,-1),.25,.17)
    }
  }else for(const s of [-1,1])for(let i=0;i<3;i++){
    const [at,normal]=skin([rx,ry,rz],s*(2.3+i*.34),.55-i*.12)
    feather(trunk,style.wing[1],at,normal,V(0,-.3,-1),rz*.5,rx*.4)
  }

  // The neck: a short one under a collar for the hen, a long bending one for the others.
  let neck=null,bones=null,nape=null,face,lift=null
  if(kind==='hen'){
    nape=group(body,0,ry*.45,rz*.55)
    const column=group(nape,0,0,0)
    part(column,lump,style.head,0,.1,.04,.14,.17,.14)
    part(column,lump,style.head,0,.19,.07,.12,.12,.12)
    bake(column,faceted)
    face=head(nape,kind,style,k.head)
    lift=V(0,.3,.09)
    if(style.collar){
      const collar=group(nape,0,0,0)
      for(const [y,r,n,len] of [[.11,.15,12,.11],[.03,.18,15,.12]])for(let i=0;i<n;i++){
        const a=i/n*PI*2,out=V(Math.sin(a),.35,Math.cos(a))
        feather(collar,pick(style.collar,i+(y>.05)),V(Math.sin(a)*r,y,Math.cos(a)*r+.03),out,V(Math.sin(a)*.45,-1,Math.cos(a)*.45),len,.1)
      }
      bake(collar,faceted)
    }
  }else{
    const points=kind==='goose'
      ?[V(0,ry*.2,rz*.62),V(0,.33,rz*.96),V(0,.53,rz*.9),V(0,.71,rz*.68),V(0,.87,rz*.82)]
      :[V(0,ry*.5,rz*.66),V(0,.4,rz*.92),V(0,.53,rz*1.02),V(0,.63,rz*1),V(0,.71,rz*1.06)]
    const thick=kind==='goose'?[.175,.09]:[.14,.07]
    ;({mesh:neck,bones}=longNeck(body,points,...thick,[style.body,style.head==='#8d92da'?style.head:style.body]))
    face=head(bones[4],kind,style,k.head)
    lift=V(0,.03,.03)
    // Hides where the neck leaves the body.
    part(trunk,lump,style.body,0,ry*.28,rz*.6,thick[0]*1.35,thick[0]*1.2,thick[0]*1.25)
    if(kind==='turkey')for(let i=0;i<9;i++){
      const a=i/9*PI*2,out=V(Math.sin(a),.5,Math.cos(a))
      feather(trunk,pick(style.coat,i),V(Math.sin(a)*.15,ry*.55,rz*.62+Math.cos(a)*.15),out,V(Math.sin(a),-1,Math.cos(a)),.19,.11)
    }
  }
  face.g.position.copy(lift)
  bake(trunk,faceted)

  const size=kind==='hen'?[.075,.17,.24]:kind==='goose'?[.085,.2,.38]:[.09,.26,.36]
  const wings=[-1,1].map(s=>{
    const joint=group(body,s*rx*(kind==='hen'?.8:.86),ry*.42,rz*.3)
    joint.rotation.y=s*.06
    wing(joint,s,style.wing,size,style.edge)
    return {joint,s}
  })
  const rump=group(body,0,ry*(kind==='turkey'?.3:.42),-rz*(kind==='goose'?.98:.86))
  tail(rump,kind,style)

  const hipRest=centre-ry*.6,bone=(hipRest-ANKLE)*.55
  const legs=[-1,1].map(s=>leg(root,s*rx*.4,k,bone,kind!=='hen'))

  let path=[],done=null,segment=null,angle=0,mode='idle',shot=null
  let sit=0,swim=0,facing=null,walking=0,phase=0,clock=Math.random()*9,wait=1,glance=0,goal=0,steps=0

  function move(dt){
    if(!path.length)return
    const [x,z,y]=path[0],at=root.position
    if(!segment){
      const length=Math.hypot(x-at.x,z-at.z),hop=Math.abs(y-at.y)>.05
      segment={x:at.x,y:at.y,z:at.z,length,hop,time:Math.max(hop?.6:.001,length/k.speed),k:0}
      if(hop)self.tell?.('flap')
    }
    const s=segment
    s.k=Math.min(1,s.k+dt/s.time)
    at.set(T.MathUtils.lerp(s.x,x,s.k),T.MathUtils.lerp(s.y,y,s.k)+(s.hop?Math.sin(PI*s.k)*Math.min(.3,.06+Math.abs(y-s.y)*.4):0),T.MathUtils.lerp(s.z,z,s.k))
    if(s.length>.01){
      const turn=Math.atan2(x-s.x,z-s.z)-angle
      angle+=T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-8*dt,8*dt)
    }
    if(s.k<1)return
    path.shift()
    segment=null
    if(!path.length){
      const call=done
      done=null
      call?.()
    }
  }

  // Bends a leg so that its ankle is at `z`, `y` under a hip at `hy`.
  function solve({hip,knee,foot,x},hy,z,y){
    hip.position.set(x,hy,0)
    const dy=y-hy,d=T.MathUtils.clamp(Math.hypot(dy,z),.002,bone*2-.001)
    const upper=Math.atan2(-z,-dy)+Math.acos(d/(2*bone))
    const ky=hy-bone*Math.cos(upper),kz=-bone*Math.sin(upper)
    const lower=Math.atan2(-(z-kz),-(y-ky))
    hip.rotation.x=upper
    knee.rotation.x=lower-upper
    foot.rotation.x=-lower
  }

  function pose(){
    const name=shot?.name,t=shot?.k??0,e=shot?Math.min(1,t*4,(1-t)*4):0
    const hop=segment?.hop?Math.sin(PI*segment.k):0
    const breath=Math.sin(clock*2.2)
    const bob=walking*Math.abs(Math.sin(phase))*.022+swim*Math.sin(clock*1.7)*.018
    const y=centre-sit*k.legs*.85-swim*(k.legs+ry*.45)+bob
    body.position.y=y
    body.scale.y=1+breath*.008
    let pitch=swim*-.03,roll=walking*(1-swim)*Math.sin(phase)*k.waddle,open=hop*(.5+.6*Math.abs(Math.sin(segment?.k*18||0)))
    let nod=walking*Math.sin(phase*2)*.06,yaw=glance,spread=0,tailUp=0,gape=0
    let bend=[0,0,0,0]
    if(name==='dip'){
      pitch+=e*(kind==='goose'?.16:.34)
      bend=[.62,.62,.5,.36].map(a=>a*e)
      nod+=e*(kind==='hen'?1.15:0)
      yaw*=1-e
    }else if(name==='peck'){
      const tap=e*(.55+.45*Math.abs(Math.sin(t*PI*4)))
      pitch+=tap*.2
      bend=[.45,.45,.4,.3].map(a=>a*tap)
      nod+=tap*(kind==='hen'?1.05:0)
      yaw*=1-e
    }else if(name==='flap'){
      open+=e*(.35+.85*Math.abs(Math.sin(t*PI*6)))
      pitch-=e*.14
      spread=e
    }else if(name==='shake'){
      roll+=e*Math.sin(t*PI*14)*.14
      open+=e*.3
      spread=e*.5
      tailUp=e*Math.sin(t*PI*16)*.2
      yaw+=e*Math.sin(t*PI*12)*.3
    }else if(name==='look'){
      bend=[-.08,-.16,.02,.1].map(a=>a*e)
      nod-=e*.15
      yaw=glance*(1-e)+Math.sin(t*PI*2)*.95*e
      gape=Math.max(0,Math.sin(t*PI*6))*e*(t>.4&&t<.7)
    }
    body.rotation.set(pitch,0,roll)
    const lean=bend[0]+bend[1]+bend[2]+bend[3]
    if(bones){
      bones.forEach((b,i)=>{
        if(i<4)b.rotation.set(bend[i]+(i?0:nod*.4),i>1?yaw*.3:0,0)
      })
      face.g.rotation.set(-lean*.62+nod*.3-pitch*.5,yaw*.4,0)
    }else{
      nape.rotation.set(nod,yaw*.55,0)
      face.g.rotation.set(-nod*.25,yaw*.45,0)
    }
    face.jaw.rotation.x=gape*.5
    for(const eye of face.eyes)eye.scale.y=clock%3.7<.12?.15:1
    for(const {joint,s} of wings)joint.rotation.z=s*(open+swim*.04)
    rump.rotation.set((kind==='turkey'?-.12-spread*.1:0)+tailUp*.3,tailUp,0)
    rump.scale.x=kind==='turkey'?1+spread*.18+sit*-.06:1
    // The feet keep to the ground while the body moves over them.
    const travel=k.stride/2,hy=y-ry*.6
    legs.forEach((l,i)=>{
      const u=(phase/(PI*2)+i*.5)%1,stance=u<.5,s=stance?u*2:(u-.5)*2
      const z=walking*travel*.5*(stance?1-2*s:2*s-1)
      const up=walking*(stance?0:Math.sin(PI*s)*.07)
      l.hip.visible=swim<.6
      solve(l,hy,z-sit*.03,ANKLE+up+hop*.08)
    })
  }

  const self={
    root,kind,look,body,neck,height:0,tell:null,
    get moving(){return path.length>0},
    place(x,z,a,y=0){
      path=[];done=null;segment=null
      angle=a;facing=null
      root.position.set(x,y,z)
      root.rotation.y=a
      pose()
    },
    // Points are [x,z,y]; a point without a height keeps that of the one before. A change of height is a hop.
    face(a){facing=a},
    walk(points,then){
      facing=null
      let y=root.position.y
      path=points.map(([x,z,h])=>[x,z,y=h??y])
      done=then??null
      segment=null
      if(path.length){
        if(mode==='sit')mode='idle'
        shot=null
      }
    },
    act(name){
      if(shots[name]){
        shot={name,k:0}
        if(name==='flap')this.tell?.('flap')
      }else mode=name==='rise'?'idle':name
    },
    // With `calm` a bird at rest holds still; it still walks and does what it is told.
    update(dt,calm=false){
      dt=Math.min(Math.max(dt,0),.05)
      move(dt)
      if(!path.length&&facing!==null){
        const turn=facing-angle
        angle+=T.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-4*dt,4*dt)
      }
      const going=path.length&&!segment?.hop
      walking=approach(walking,going?1:0,dt*6)
      sit=approach(sit,mode==='sit'?1:0,dt*2.4)
      swim=approach(swim,mode==='swim'?1:0,dt*2.4)
      if(path.length){
        const before=Math.floor(phase/PI)
        phase+=dt*k.speed/k.stride*PI*2
        if(going&&Math.floor(phase/PI)!==before&&++steps%2)this.tell?.('step')
      }
      if(shot&&(shot.k+=dt/shots[shot.name])>=1)shot=null
      if(!calm){
        clock+=dt
        if(!path.length&&!shot&&(wait-=dt)<=0){
          wait=1.5+Math.random()*2.2
          goal=(Math.random()<.5?-1:1)*(.25+Math.random()*.45)
          if(Math.random()<.14)this.tell?.(calls[kind])
        }
      }
      glance=approach(glance,path.length||calm?0:goal,dt*2.6)
      root.rotation.y=angle
      pose()
    }
  }
  self.place(0,0,0)
  root.updateMatrixWorld(true)
  self.height=new T.Box3().setFromObject(root).max.y
  return self
}
