// A horse in one seamless skin over a skeleton. It stands on the origin and looks down local +z.
import * as T from 'three'
import {group,ball,add,paint,PI} from './models.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const lerp=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const SIDES=[['L',1],['R',-1]]

export const coats={
  // `eager`: greets with the whole neck and fidgets more.
  chestnut:{eager:true,base:'#b5622d',light:'#c98350',mane:'#f0d9a8',legs:'#a05324',hoof:'#6b5142',lining:'#e0a184',lip:'#5d2f1c',
    muzzle:'#a4633f',white:'#fff6e6',blaze:true,socks:['FR','HL']},
  grey:{base:'#aeb4bd',light:'#d9dee3',mane:'#3d4048',legs:'#4a4e58',hoof:'#3a3b41',lining:'#8d8a93',lip:'#33353c',
    muzzle:'#62666f',dapples:true,stockings:true,socks:[]}
}

// Joints at rest: name -> [parent, x, y, z]. No bone is turned at rest.
const joints={
  hips:[null,0,1.5,-.45],chest:['hips',0,1.5,.2],
  neck1:['chest',0,1.7,.66],neck2:['neck1',0,2.13,.95],head:['neck2',0,2.54,1.17],jaw:['head',0,2.22,1.3],
  tail1:['hips',0,1.78,-.88],tail2:['tail1',0,1.64,-1.08],tail3:['tail2',0,1.34,-1.16],tail4:['tail3',0,1.02,-1.16]
}
// A point of the head: u along the face from the poll, v up from it, x to the side.
const [,,POLL_Y,POLL_Z]=joints.head
const face=(u,v,x=0)=>[x,POLL_Y-.7*u+.714*v,POLL_Z+.714*u+.7*v]
const faceV=(y,z)=>(y-POLL_Y)*.714+(z-POLL_Z)*.7
// The skin wraps round cones: [bone, from, to, r0, r1, blend].
const cones=[
  ['hips',[0,1.56,-.51],[0,1.44,-.1],.36,.37],
  ['hips',[0,1.75,-.47],[0,1.72,-.1],.18,.15],
  ['hips',[0,1.66,-.72],[0,1.67,-.87],.17,.08],
  ['chest',[0,1.45,-.1],[0,1.42,.3],.37,.375],
  ['chest',[0,1.45,.35],[0,1.45,.61],.36,.3],
  ['chest',[0,1.72,-.1],[0,1.81,.38],.15,.14],
  ['neck1',[0,1.64,.62],[0,2.02,.88],.29,.215],
  ['neck1',[0,1.88,.48],[0,2.24,.8],.12,.095],
  ['neck2',[0,2.02,.88],[0,2.42,1.1],.21,.15],
  ['neck2',[0,2.24,.8],[0,2.57,1.05],.095,.08],
  ['head',face(0,-.03),face(.26,-.02),.165,.16],
  ['head',face(.26,.01),face(.66,.01),.135,.108],
  ['jaw',face(.44,-.12),face(.75,-.1),.085,.066,.08]
]
for(const [side,s] of SIDES){
  const at=(x,y,z)=>[s*x,y,z],F='F'+side,H='H'+side
  Object.assign(joints,{
    ['ear'+side]:['head',s*.09,2.68,1.12],
    ['upper'+F]:['chest',s*.2,1.42,.44],['lower'+F]:['upper'+F,s*.2,.62,.55],['hoof'+F]:['lower'+F,s*.2,.2,.52],
    ['upper'+H]:['hips',s*.19,1.42,-.5],['lower'+H]:['upper'+H,s*.2,.66,-.78],['hoof'+H]:['lower'+H,s*.2,.2,-.67]
  })
  cones.push(
    ['head',face(.22,.045,s*.075),face(.33,.03,s*.05),.095,.075],
    ['head',face(.2,-.14,s*.05),face(.43,-.1,s*.035),.14,.085],
    ['head',face(.68,.005,s*.035),face(.77,-.01,s*.035),.09,.085],
    ['upper'+F,at(.15,1.45,.54),at(.2,1.12,.47),.21,.165],
    ['upper'+F,at(.2,1.12,.47),at(.2,.66,.54),.155,.1],
    ['lower'+F,at(.2,.64,.55),at(.2,.56,.545),.1,.088,.06],
    ['lower'+F,at(.2,.56,.535),at(.2,.22,.52),.077,.075,.06],
    ['hoof'+F,at(.2,.21,.52),at(.2,.15,.55),.093,.09,.06],
    ['upper'+H,at(.13,1.46,-.58),at(.19,1.16,-.46),.265,.205],
    ['upper'+H,at(.19,1.16,-.46),at(.2,.7,-.75),.2,.1],
    ['lower'+H,at(.2,.7,-.8),at(.2,.58,-.77),.09,.085,.06],
    ['lower'+H,at(.2,.6,-.76),at(.2,.22,-.67),.084,.076,.06],
    ['hoof'+H,at(.2,.21,-.67),at(.2,.15,-.64),.093,.09,.06])
}
const names=Object.keys(joints)
const parts=cones.map(([bone,[ax,ay,az],[bx,by,bz],r0,r1,k=.12])=>{
  const x=bx-ax,y=by-ay,z=bz-az,l2=x*x+y*y+z*z,rr=r0-r1,a2=l2-rr*rr
  return {bone:names.indexOf(bone),ax,ay,az,bx,by,bz,x,y,z,r0,r1,k,l2,rr,a2,il2:1/l2,
    mx:(ax+bx)/2,my:(ay+by)/2,mz:(az+bz)/2,reach:Math.sqrt(l2)/2+Math.max(r0,r1)}
})
// Distance to a round cone, negative inside.
function cone(p,x,y,z){
  const px=x-p.ax,py=y-p.ay,pz=z-p.az,along=px*p.x+py*p.y+pz*p.z,back=along-p.l2
  const qx=px*p.l2-p.x*along,qy=py*p.l2-p.y*along,qz=pz*p.l2-p.z*along
  const x2=qx*qx+qy*qy+qz*qz,y2=along*along*p.l2,z2=back*back*p.l2
  const k=Math.sign(p.rr)*p.rr*p.rr*x2
  if(Math.sign(back)*p.a2*z2>k)return Math.sqrt(x2+z2)*p.il2-p.r1
  if(Math.sign(along)*p.a2*y2<k)return Math.sqrt(x2+y2)*p.il2-p.r0
  return (Math.sqrt(x2*p.a2*p.il2)+along*p.rr)*p.il2-p.r0
}
function blend(a,b,k){
  const h=k-Math.abs(a-b)
  return Math.min(a,b)-(h>0?h*h/k/4:0)
}
function distance(x,y,z){
  let d=1
  for(const p of parts){
    const reach=p.reach+d+p.k,dx=x-p.mx,dy=y-p.my,dz=z-p.mz
    if(dx*dx+dy*dy+dz*dz<reach*reach)d=blend(d,cone(p,x,y,z),p.k)
  }
  return d
}
// Moves v onto the skin, writes the outward direction to n.
function settle(v,n,steps=2){
  const e=.004
  for(let i=0;i<steps;i++){
    const {x,y,z}=v,a=distance(x+e,y-e,z-e),b=distance(x-e,y-e,z+e),c=distance(x-e,y+e,z-e),d=distance(x+e,y+e,z+e)
    n.set(a-b-c+d,c+d-a-b,b+d-a-c).normalize()
    v.addScaledVector(n,-(a+b+c+d)/4)
  }
  return v
}
// A thick part of the body bends over a wider stretch of skin.
const soft=names.map(()=>.07)
for(const p of parts)soft[p.bone]=Math.max(soft[p.bone],.03+.45*Math.max(p.r0,p.r1))
// Which side a leg is on; 0 for everything else.
const flank=names.map(n=>/[FH]L$/.test(n)?1:/[FH]R$/.test(n)?-1:0)
// The nearest bones by distance to their cones hold a point, mostly two of them. Three or four share the shoulder:
// with only two it folds when the neck goes down. The fifth is subtracted, so no bone joins in with a jump.
// A leg lets go of the skin past the middle, or it would drag the other leg along.
// The jaw does the same above the mouth, for the nostrils to stay in place.
const jaw=names.indexOf('jaw')
const pull=new Float64Array(names.length)
function weigh({x,y,z},index,weight){
  const chin=smooth(-faceV(y,z),0,.13)
  pull.fill(0)
  for(const p of parts){
    const gap=Math.max(0,cone(p,x,y,z))+soft[p.bone]
    const own=flank[p.bone]?smooth(flank[p.bone]*x,-.06,.06):p.bone===jaw?chin:1
    pull[p.bone]=Math.max(pull[p.bone],own/gap/gap)
  }
  const held=[]
  for(let n=0;n<5;n++){
    let best=0
    for(let i=1;i<pull.length;i++)if(pull[i]>pull[best])best=i
    if(n<4)index.push(best)
    held.push(pull[best])
    pull[best]=-1
  }
  const [a,b,c,d,rest]=held,sum=a+b+c+d-4*rest
  weight.push((a-rest)/sum,(b-rest)/sum,(c-rest)/sum,(d-rest)/sum)
}

const STEP=.05
// Surface nets: one point in every cell the skin passes through, one quad across every edge it cuts.
function net(){
  const low=[-.6,-.05,-1.15],[w,h,d]=[25,61,65],field=new Float32Array(w*h*d).fill(1)
  const node=(i,j,k)=>i+w*(j+h*k)
  for(const p of parts){
    const r=Math.max(p.r0,p.r1)+p.k+.1
    const [from,to]=[[Math.floor,Math.min,-r],[Math.ceil,Math.max,r]].map(([round,pick,grow])=>
      ['x','y','z'].map((a,i)=>T.MathUtils.clamp(round((pick(p['a'+a],p['b'+a])+grow-low[i])/STEP),0,[w,h,d][i]-1)))
    for(let k=from[2];k<=to[2];k++)for(let j=from[1];j<=to[1];j++)for(let i=from[0];i<=to[0];i++){
      const n=node(i,j,k)
      field[n]=blend(field[n],cone(p,low[0]+i*STEP,low[1]+j*STEP,low[2]+k*STEP),p.k)
    }
  }
  const points=[],quads=[],cells=new Int32Array(field.length).fill(-1)
  // Corners of a cell by number: bit 0 is x, bit 1 is y, bit 2 is z. `ahead` is their way in the field.
  const corners=[0,1,2,3,4,5,6,7],ahead=corners.map(n=>node(n&1,n>>1&1,n>>2))
  const edges=corners.flatMap(a=>[1,2,4].filter(bit=>!(a&bit)).map(bit=>[a,a|bit]))
  for(let k=0;k<d-1;k++)for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
    const n=node(i,j,k)
    let inside=0
    for(let c=0;c<8;c++)if(field[n+ahead[c]]<0)inside++
    if(inside%8===0)continue
    const sum=V(0,0,0)
    let cuts=0
    for(const [a,b] of edges){
      const fa=field[n+ahead[a]],fb=field[n+ahead[b]]
      if(fa<0===fb<0)continue
      const t=fa/(fa-fb),part=bit=>a&bit?1:b&bit?t:0
      sum.add(V(part(1),part(2),part(4)))
      cuts++
    }
    cells[n]=points.length
    points.push(sum.divideScalar(cuts).add(V(i,j,k)).multiplyScalar(STEP).add(V(...low)))
  }
  const [X,Y,Z]=[1,w,w*h]
  for(let n=X+Y+Z;n<field.length-Z;n++)for(const [step,u,v] of [[X,Y,Z],[Y,Z,X],[Z,X,Y]]){
    const here=field[n]<0
    if(here===field[n+step]<0)continue
    const quad=[cells[n-u-v],cells[n-v],cells[n],cells[n-u]]
    quads.push(here?quad:quad.reverse())
  }
  return {points,quads}
}
// Splits every quad in four, so that the skin and the markings on it stay smooth.
function split({points,quads}){
  const index=[],middles=new Map()
  const middle=(a,b)=>{
    const key=Math.min(a,b)*1e5+Math.max(a,b)
    if(!middles.has(key))middles.set(key,points.push(points[a].clone().lerp(points[b],.5))-1)
    return middles.get(key)
  }
  for(const q of quads){
    const mid=q.map((a,i)=>middle(a,q[(i+1)%4]))
    const c=points.push(V(0,0,0).add(points[mid[0]]).add(points[mid[1]]).add(points[mid[2]]).add(points[mid[3]]).multiplyScalar(.25))-1
    q.forEach((a,i)=>index.push(a,mid[i],c,a,c,mid[(i+3)%4]))
  }
  return index
}
function skinned(points,normals,index,joint,weight){
  const g=new T.BufferGeometry(),flat=list=>new T.Float32BufferAttribute(list.flatMap(v=>v.toArray()),3)
  g.setAttribute('position',flat(points))
  if(normals)g.setAttribute('normal',flat(normals))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  g.setIndex(index)
  if(!normals)g.computeVertexNormals()
  return g
}
function skin(){
  const mesh=net()
  for(const v of mesh.points)settle(v,V())
  const index=split(mesh),normals=[],joint=[],weight=[]
  for(const v of mesh.points){
    const n=V()
    settle(v,n,1)
    normals.push(n)
    weigh(v,joint,weight)
  }
  return skinned(mesh.points,normals,index,joint,weight)
}

// Locks of hair: flat tubes along a curve, thin at the root and at the tip.
function hair(){
  const points=[],index=[],joint=[],weight=[],tones=[]
  const RINGS=9,SIDE=8
  // `out` is the direction away from the body, `hold` writes the weights of a ring.
  function lock(path,width,thick,out,tone,hold=weigh,root=.55){
    const curve=new T.CatmullRomCurve3(path),first=points.length
    for(let r=0;r<=RINGS;r++){
      const t=r/RINGS,at=curve.getPoint(t),along=curve.getTangent(t)
      const side=V().crossVectors(along,out).normalize(),up=V().crossVectors(side,along)
      const size=r===RINGS?.02:Math.min(1,root+t*1.6)*Math.min(1,(1-t)*2.1)**.7
      for(let s=0;s<SIDE;s++){
        const a=s/SIDE*PI*2
        points.push(at.clone().addScaledVector(side,Math.cos(a)*width*size).addScaledVector(up,Math.sin(a)*thick*size))
        tones.push(tone,tone,tone)
        hold(at,joint,weight,t)
        if(r<RINGS){
          const n=first+r*SIDE+s,m=first+r*SIDE+(s+1)%SIDE
          index.push(n,n+SIDE,m,m,n+SIDE,m+SIDE)
        }
      }
    }
  }
  const n=V(),tone=i=>[1,.88,.95,.84][i%4]
  // The mane falls to the right, shorter locks cover the left side.
  const crest=new T.CatmullRomCurve3([V(0,2.72,1.12),V(0,2.62,.93),V(0,2.38,.72),V(0,2.16,.55),V(0,2.02,.36)])
  const COUNT=11
  for(let i=0;i<COUNT;i++)for(const s of [1,-1]){
    const t=(i+(s>0?.6:.1))/COUNT,root=settle(crest.getPoint(t),n),long=(s<0?.56:.42)*(1-.4*t)*(1+.12*Math.sin(i*2.4))
    const path=[root.clone().addScaledVector(n,-.02).add(V(-s*.03,0,0)),root.clone().addScaledVector(n,.03).add(V(s*.03,0,0))]
    for(let j=1;j<=4;j++){
      const p=root.clone().add(V(s*(.08+j*.05),-long*j/4,-.02*j+.014*Math.sin(i+j*1.7)))
      path.push(settle(p,n,3).addScaledVector(n,.03))
    }
    lock(path,.075,.036,V(s,.35,0).normalize(),tone(i))
  }
  lock([0,.2,.4,.6,.8,1].map(t=>settle(crest.getPoint(t),n).add(V(0,.012,0))),.06,.045,V(0,.7,-.7),.93)
  // The forelock comes forward between the ears.
  for(const [i,x] of [-.05,.05,0].entries()){
    const path=[[-.12,.1,.4],[-.04,.2,.7],[.05,.2,1],[.15,.2,1.3],[.29-Math.abs(x),.2,1.2]]
      .map(([u,v,w])=>settle(V(...face(u,v,x*w)),n,3).addScaledVector(n,.022))
    lock(path,.055,.03,V(...face(0,1)).sub(V(...face(0,0))),tone(i))
  }
  const tail=names.indexOf('tail1')
  function sway(at,joint,weight,t){
    const u=Math.min(2.999,t*3.6),n=Math.floor(u)
    joint.push(tail+n,tail+n+1,0,0)
    weight.push(1-u+n,u-n,0,0)
  }
  for(let i=0;i<9;i++){
    const a=i*2.4,x=Math.cos(a)*(i?.06:0),z=Math.sin(a)*(i?.055:0),end=.62+.05*(i%4)
    const path=[V(x*.5,1.74+z*.3,-.8),V(x*.9,1.75+z*.5,-.98),V(x*1.5,1.5,-1.13+z),V(x*2,1.05,-1.17+z*1.5),V(x*1.1,end,-1.12+z)]
    lock(path,.095,.06,V(x*8,0,z*8-.4).normalize(),tone(i),sway,.35)
  }
  const g=skinned(points,null,index,joint,weight)
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  return g
}

// A thin line from one corner of the mouth round to the other.
function mouth(){
  const n=V(),line=[[.6,.115],[.68,.12],[.76,.1],[.83,.06],[.86,0]]
  const half=s=>line.map(([u,x],i)=>settle(V(...face(u,-.065+(i?0:.012),s*x)),n,3))
  const curve=new T.CatmullRomCurve3([...half(1),...half(-1).slice(0,-1).reverse()]),RINGS=40,SIDE=6
  const tube=new T.TubeGeometry(curve,RINGS,.0065,SIDE),joint=[],weight=[]
  // A ring moves as a whole, so the line keeps its width when the jaw opens.
  for(let i=0;i<=RINGS;i++)for(let j=0;j<=SIDE;j++)weigh(curve.getPointAt(i/RINGS),joint,weight)
  tube.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4))
  tube.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  return tube
}

// Paints the skin: markings follow the pose at rest.
function dye(geometry,coat){
  const {position,normal}=geometry.attributes,color=new Float32Array(position.count*3)
  const [base,light,legs,muzzle,white]=['base','light','legs','muzzle','white'].map(k=>new T.Color(coat[k]||coat.base))
  const c=new T.Color()
  // Dapples: soft light spots scattered over a jittered grid.
  const rnd=n=>{const v=Math.sin(n*127.1)*43758.5;return v-Math.floor(v)}
  function spots(x,y,z){
    const from=[x,y,z].map(v=>Math.floor(v/.15)-1)
    let best=1
    for(let i=from[0];i<from[0]+3;i++)for(let j=from[1];j<from[1]+3;j++)for(let k=from[2];k<from[2]+3;k++){
      const seed=i*57+j*131+k*17,off=n=>.1+.8*rnd(seed+n*9)
      best=Math.min(best,Math.hypot(x/.15-i-off(0),y/.15-j-off(1),z/.15-k-off(2))/(.6+.6*rnd(seed+31)))
    }
    return 1-smooth(best,.25,.6)
  }
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i),side=Math.abs(x)
    const u=(y-POLL_Y)*-.7+(z-POLL_Z)*.714,v=faceV(y,z),head=u>.05&&z>1.1&&y>1.8
    c.copy(base)
    c.lerp(light,.5*smooth(-normal.getY(i),.2,.9)*smooth(y,.9,1.1))
    if(!head)c.lerp(legs,1-smooth(y,coat.stockings?.5:.3,coat.stockings?.95:.9))
    if(coat.dapples&&y>1.1&&z<.6)c.lerp(light,.9*spots(x,y,z)*smooth(y,1.1,1.35)*(1-smooth(z,.1,.6)))
    if(head)c.lerp(muzzle,.9*smooth(u,.52,.68))
    if(coat.blaze&&head&&v>-.03)c.lerp(white,1-smooth(side,lerp(.015,.03,smooth(u,.3,.7)),lerp(.07,.085,smooth(u,.3,.7))))
    const leg=(z>0?'F':'H')+(x>0?'L':'R')
    if(coat.socks.includes(leg))c.lerp(white,1-smooth(y,.4,.45))
    c.toArray(color,i*3)
  }
  return new T.BufferAttribute(color,3)
}

let shape=null
const buildShape=()=>shape||={skin:skin(),hair:hair(),mouth:mouth()}

// The motion. A planted hoof stays where it is on the ground, a lifted one flies to where the horse will need it next;
// the legs are bent to fit, the rest of the body sways to the same beat.
const SPEED=1.6,TURN=1.05,STANCE=.62,TAU=PI*2
// The hoof under the fetlock: height, toe and heel. Hooves keep GAP between their middles.
const FETLOCK=.2,TOE=.198,HEEL=-.078,GAP=.28
const clamp=T.MathUtils.clamp,wrap=a=>a-TAU*Math.round(a/TAU),pick=(a,b)=>a+Math.random()*(b-a)
const X=V(1,0,0),Y=V(0,1,0),turned=(axis,a)=>new T.Quaternion().setFromAxisAngle(axis,a)
// Axes along a leg: y from the hoof up to the hip, z forward.
function along(to,yaw){
  const y=to.clone().negate().normalize(),x=V().crossVectors(y,V(Math.sin(yaw),0,Math.cos(yaw))).normalize()
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))
}
// Angles of both halves of a leg away from the line between its ends; a knee points forward, a hock back.
const corner=(a,b,c)=>Math.acos(clamp((a*a+b*b-c*c)/(2*a*b),-1,1))
const fold=({a,b,knee},d)=>[knee*corner(a,d,b),-knee*corner(b,d,a)]
// `beat` is the part of the stride at which the hoof lands: hind left, front left, hind right, front right.
const legs=[['FL',.25],['FR',.75],['HL',0],['HR',.5]].map(([name,beat])=>{
  const [hip,mid,end]=['upper','lower','hoof'].map(n=>V(...joints[n+name].slice(1))),front=name[0]==='F',to=end.clone().sub(hip)
  const leg={name,beat,front,side:Math.sign(hip.x),x:end.x,z:end.z,parent:joints['upper'+name][0],knee:front?1:-1,
    a:hip.distanceTo(mid),b:mid.distanceTo(end),axes:along(to,0).invert(),
    // A little short of straight: a knee that locks would snap.
    long:front?to.length():to.length()+.03}
  return Object.assign(leg,{rest:fold(leg,to.length())})
})
// Turns of the neck and the head for everything a horse does while it stands.
const poses={
  idle:{neck1:0,neck2:0,head:0},
  walk:{neck1:.1,neck2:.02,head:-.06},
  eat:{neck1:.84,neck2:.2,head:-.52},
  drink:{neck1:.84,neck2:.2,head:-.36},
  reach:{neck1:.5,neck2:.02,head:-.62},
  listen:{neck1:-.06,neck2:-.04,head:.04},
  graze:{neck1:1.34,neck2:.44,head:-1.45},
  gaze:{neck1:-.1,neck2:-.06,head:.06},
  shake:{neck1:.3,neck2:.06,head:-.12},
  paw:{neck1:.24,neck2:.12,head:.16},
  doze:{neck1:.55,neck2:.15,head:-.16}
}
// Little scenes a standing horse plays by itself: the shortest and the longest time,
// then how often the calm and the eager one chooses it.
const scenes={graze:[6,9,3,3],gaze:[2.6,4.5,2,2],shake:[1.5,1.9,1,2],paw:[2.6,3.8,0,2],doze:[7,11,2,0]}

function enliven(root,bones,lids,eager){
  let tick=0,clock=0,angle=0,path=null,near=0,past=false,goal=null,arrived=null,going=false,mode='idle',since=0,phase=0,speed=0,springs={},wait={},runs={},mood={},scene=null,digger=null
  const flow={x:0,z:0,spin:0}
  const feet=legs.map(leg=>({leg}))
  // A spring without overshoot: starts and stops softly whatever its target does.
  function ease(name,to,rate){
    const s=springs[name]||={x:0,v:0},d=s.x-to,step=(s.v+rate*d)*tick,fade=Math.exp(-rate*tick)
    s.v=(s.v-rate*step)*fade
    s.x=to+(d+step)*fade
    if(Math.abs(s.x-to)+Math.abs(s.v)<2e-4)Object.assign(s,{x:to,v:0})
    return s.x
  }
  // True once in a while.
  function chance(name,from,to){
    wait[name]=(wait[name]??pick(from,to)*.6)-tick
    if(wait[name]>0)return false
    wait[name]=pick(from,to)
    return true
  }
  // A short motion that always runs to its end: 0..1, then 0 again.
  function run(name,start,length){
    if(start&&!runs[name])runs[name]=1e-6
    else if(runs[name])runs[name]=runs[name]+tick/length<1?runs[name]+tick/length:0
    return runs[name]||0
  }

  // Follows the line between the points, slows down for sharp turns and at the end, and ends up facing along the last line.
  // Every walk ends: along the last line, then, once past its end, straight to the point, and close to it `near` grows to 1
  // and never falls back. From then on the horse moves right at the point whichever way it faces.
  function steer(){
    const at=root.position
    let turn=0,vx=0,vz=0
    while(path?.length>2&&Math.hypot(path[1][0]-at.x,path[1][1]-at.z)<.5)path.shift()
    // The head comes up from the hay before the horse sets off, and the body waits for a hoof left far behind.
    const behind=Math.max(...feet.map(f=>f.flight?0:stretch(f)))
    const ready=(1-smooth(springs.neck1?.x||0,.35,.8))*(1-smooth(behind,.6,.75))
    if(path){
      const [[ax,az],[bx,bz]]=path,length=Math.hypot(bx-ax,bz-az),last=path.length===2,left=Math.hypot(bx-at.x,bz-at.z)
      const rest=path.slice(2).reduce((sum,[x,z],i)=>sum+Math.hypot(x-path[i+1][0],z-path[i+1][1]),left)
      const there=wrap(Math.atan2(bx-at.x,bz-at.z)-angle)
      if(last&&(near||left<.5))near=Math.min(1,Math.max(near+tick,1-smooth(left,.15,.5)))
      if(length>.01){
        // Aims at a point of the line a little ahead, on the last line even beyond its end.
        const t=((at.x-ax)*(bx-ax)+(at.z-az)*(bz-az))/length+.9
        past||=last&&t>length+.9
        const ahead=Math.max(0,last&&!past?t:Math.min(t,length))/length
        turn=wrap(Math.atan2(lerp(ax,bx,ahead)-at.x,lerp(az,bz,ahead)-at.z)-angle)
        if(last){
          goal=Math.atan2(bx-ax,bz-az)
          turn=wrap(turn+near*wrap(goal-angle-turn))
        }
      }else turn=there*(1-near)
      // The last bit is done sideways or backwards if need be, not in circles.
      const drive=Math.min(SPEED*Math.max(near*.35,1-smooth(Math.abs(lerp(turn,there,near)),.3,1)),Math.sqrt(3*rest))*ready
      const drift=angle+clamp(turn,-.15,.15)
      vx=drive*lerp(Math.sin(drift),Math.sin(angle+there),near)
      vz=drive*lerp(Math.cos(drift),Math.cos(angle+there),near)
      // Not when it only passes by.
      if(rest<.01&&speed<.2)path=null
    }else if(going&&goal!==null)turn=wrap(goal-angle)
    flow.spin=ease('spin',clamp(turn*2.8,-TURN,TURN)*ready,10)
    angle+=flow.spin*tick
    const dx=vx-flow.x,dz=vz-flow.z
    const gain=Math.min(1,(Math.hypot(vx,vz)>speed?2:3.5)*tick/(Math.hypot(dx,dz)||1))
    flow.x+=dx*gain
    flow.z+=dz*gain
    speed=Math.hypot(flow.x,flow.z)
    at.x+=flow.x*tick
    at.z+=flow.z*tick
    root.rotation.y=angle
    if(going&&!path&&speed<.02&&(goal===null||Math.abs(wrap(goal-angle))<.02&&Math.abs(flow.spin)<.06)){
      const done=arrived
      going=false
      goal=arrived=null
      since=0
      done?.()
    }
    return clamp(turn*.7,-.6,.6)
  }

  // Where a hoof belongs when the body has moved on for `time` seconds: wider in a turn, not to trip over the other one.
  function home({leg},time=0,back=0){
    const yaw=angle+flow.spin*time,sin=Math.sin(yaw),cos=Math.cos(yaw),x=leg.x*(1+.4*Math.abs(flow.spin)),z=leg.z-back
    return {x:root.position.x+flow.x*time+x*cos+z*sin,z:root.position.z+flow.z*time-x*sin+z*cos,yaw}
  }
  function stretch(foot){
    const to=home(foot)
    return Math.max(Math.hypot(foot.x-to.x,foot.z-to.z),Math.abs(wrap(foot.yaw-to.yaw))*.4)
  }
  const astray=(foot,far=.04)=>foot.stamp||stretch(foot)>far

  // Moves a spot out of the way of the other hooves: the left ones stay left of the right ones, the front ones ahead.
  // For a landing it counts where the others are going to be.
  function clear(foot,x,z,landing){
    const sin=Math.sin(angle),cos=Math.cos(angle)
    for(const other of feet){
      if(other===foot)continue
      const spot=landing&&other.flight?.to||other,dx=x-spot.x,dz=z-spot.z
      const pair=other.leg.front===foot.leg.front,sign=pair?foot.leg.side:foot.leg.front?1:-1
      const [ux,uz]=pair?[cos*sign,-sin*sign]:[sin*sign,cos*sign]
      const own=dx*ux+dz*uz,past=Math.abs(dx*uz-dz*ux)
      const need=past<GAP*Math.SQRT1_2?Math.sqrt(GAP*GAP-past*past):GAP*Math.SQRT2-past
      if(own<need){
        x+=ux*(need-own)
        z+=uz*(need-own)
      }
    }
    return {x,z}
  }
  function step(gait){
    const busy=speed>.03||Math.abs(flow.spin)>.03
    const active=busy||feet.some(f=>f.flight||astray(f))
    // Longer strides at speed, short ones to turn on the spot or to close the feet.
    const pace=Math.hypot(speed/(.8+.4*speed),flow.spin*1.35),rate=Math.max(.9,pace)
    if(active)phase=(phase+rate*tick)%1
    // Standing: the next stride begins with a hind leg, the one that will not get in the way of the other.
    else if(gait<.03)phase=flow.spin<0?.3:.8
    for(const f of feet){
      const at=(phase-f.leg.beat+1)%1,air=(at-STANCE)/(1-STANCE)
      // Where the hoof is needed if it lands in `time` seconds: the body passes over it halfway through its time on the ground.
      const aim=time=>{
        const to=home(f,time+STANCE/2/rate,f.leg.front?.07*gait:.16*gait)
        return {...to,...clear(f,to.x,to.z,true)}
      }
      if(!f.flight){
        if(at<STANCE)f.done=false
        f.roll=f.done?0:gait*.35*smooth(at,STANCE*.7,STANCE)
        const mate=feet.find(m=>m!==f&&m.leg.front===f.leg.front)
        // Its turn in the stride, or the leg is stretched too far to wait for it.
        const turn=!f.done&&air>=0&&air<.7&&(busy||astray(f))
        if(!active||mate.flight||!turn&&!astray(f,.64))continue
        // A step that starts late or goes far takes its time.
        const to=aim((1-at)/rate),time=Math.max(turn?(1-at)/rate:0,.24+.07*Math.hypot(to.x-f.x,to.z-f.z))
        f.flight={x:f.x,y:f.y,z:f.z,yaw:f.yaw,roll:f.shown,time,s:0,to}
        f.stamp=false
      }
      const {flight}=f,{to}=flight,s=flight.s=Math.min(1,flight.s+tick/flight.time)
      // The spot moves smoothly and is final before landing.
      if(s<.75){
        const next=aim((1-s)*flight.time)
        for(const k in to)to[k]+=(k==='yaw'?wrap(next[k]-to[k]):next[k]-to[k])*Math.min(1,15*tick)
      }
      const go=T.MathUtils.smootherstep(s,.03,.95),size=Math.min(1,.45+Math.hypot(to.x-flight.x,to.z-flight.z)*.6)
      const x=lerp(flight.x,to.x,go),z=lerp(flight.z,to.z,go),free=clear(f,x,z),aside=T.MathUtils.smootherstep(s,0,.35)*(1-smooth(s,.65,.87))
      f.x=lerp(x,free.x,aside)
      f.z=lerp(z,free.z,aside)
      f.yaw=flight.yaw+wrap(to.yaw-flight.yaw)*go
      f.y=s<1?size*(f.leg.front?.12:.09)*Math.sin(PI*s**.85)+flight.y*(1-smooth(s,0,.6)):0
      f.roll=flight.roll*(1-smooth(s,0,.5))+size*(f.leg.front?.8:.6)*Math.sin(PI*smooth(s,0,.85))
      if(s===1){
        Object.assign(f,{flight:null,done:true})
        self.tell?.('hooves')
      }
    }
  }

  // A pawing hoof swings forward through the air and scrapes back on its toe: height, way forward and roll.
  function stroke(){
    const paw=Math.abs(springs.paw.x),beat=scene.time*5.6
    return [paw*.2*Math.max(0,Math.sin(beat)),paw*(.13-.18*Math.cos(beat)),paw*(.5+.3*Math.sin(beat))]
  }
  // However the pawing ends, the hoof steps from where it is to where the horse needs it, and the stride begins with it.
  function release(){
    const [lift,reach]=stroke()
    digger.x+=reach*Math.sin(angle)
    digger.z+=reach*Math.cos(angle)
    Object.assign(digger,{y:lift,roll:digger.shown,stamp:true,done:false})
    phase=(digger.leg.beat+STANCE)%1
    digger=null
  }

  // Bends one leg so that the hoof ends up on its spot.
  const spin=new T.Quaternion(),frame=new T.Matrix4()
  function bend(f){
    const {leg}=f,[upper,lower,hoof]=f.bones,parent=bones[leg.parent]
    const dx=f.x-root.position.x,dz=f.z-root.position.z,sin=Math.sin(angle),cos=Math.cos(angle)
    const [lift,reach,tip]=f===digger?stroke():[0,0,0]
    const foot=V(dx*cos-dz*sin,f.y+lift,dx*sin+dz*cos+reach),yaw=wrap(f.yaw-angle),ahead=V(Math.sin(yaw),0,Math.cos(yaw))
    frame.copy(bones.hips.matrix)
    spin.copy(bones.hips.quaternion)
    if(leg.front){
      frame.multiply(parent.matrix)
      spin.multiply(parent.quaternion)
    }
    const socket=f.socket.clone().applyMatrix4(frame),hip=socket.clone()
    // The shoulder blade glides along with the leg.
    hip.z+=clamp((foot.z-leg.z)*.2,-.08,.08)
    // The chest sinks between the shoulders of a horse that grazes.
    if(leg.front)hip.y+=.06*springs.bow.x
    // The fetlock when the hoof is tipped over its toe, or back over its heel.
    const fetlock=roll=>{
      const tip=roll>0?TOE:HEEL,s=Math.sin(roll),c=Math.cos(roll)
      return V(foot.x,foot.y+FETLOCK*c+tip*s,foot.z).addScaledVector(ahead,tip+FETLOCK*s-tip*c)
    }
    let roll=Math.max(f.roll,tip,leg.front?0:.55*Math.max(0,(springs.rest?.x||0)*leg.side)),end=fetlock(roll)
    // Too far away: the shoulder sinks a little, then the heel of a leg left behind comes up, the shoulder does the rest.
    const lack=()=>Math.max(0,hip.y-end.y-Math.sqrt(Math.max(0,leg.long**2-(end.x-hip.x)**2-(end.z-hip.z)**2)))
    hip.y-=Math.min(lack(),.05)
    if(lack()>0){
      let low=roll,high=Math.max(roll,1.1*smooth(hip.z-end.z,0,.15))
      for(let i=0;i<9;i++){
        roll=(low+high)/2
        end=fetlock(roll)
        if(lack()>0)low=roll
        else high=roll
      }
    }
    // The heel takes its time even then.
    f.shown=roll=clamp(roll,f.shown-14*tick,f.shown+14*tick)
    end=fetlock(roll)
    hip.y-=lack()
    const to=end.sub(hip),d=Math.min(to.length(),leg.long),[thigh,shin]=fold(leg,d),axes=along(to,yaw)
    const half=a=>axes.clone().multiply(turned(X,-a)).multiply(leg.axes)
    const top=half(thigh-leg.rest[0]),low=half(shin-leg.rest[1])
    spin.invert()
    upper.position.copy(f.socket).add(hip.sub(socket).applyQuaternion(spin))
    upper.quaternion.copy(spin).multiply(top)
    lower.quaternion.copy(top).invert().multiply(low)
    hoof.quaternion.copy(low).invert().multiply(turned(Y,yaw)).multiply(turned(X,roll))
  }

  // Chooses the next scene, never the same one twice in a row.
  function begin(){
    const all=Object.keys(scenes).filter(n=>n!==mood.last).flatMap(n=>Array(scenes[n][eager?3:2]).fill(n))
    const name=mood.last=all[pick(0,all.length)|0],side=Math.random()<.5?1:-1
    mood.rest=name==='doze'?side:0
    if(name==='shake')self.tell?.('snort')
    if(name==='paw')digger=feet.find(({leg})=>leg.front&&leg.side===side)
    // Looks at one of the things around, if it can turn that far.
    const {x,z}=root.position,seen=self.sights.map(s=>wrap(Math.atan2(s.x-x,s.z-z)-angle)).filter(a=>Math.abs(a)<2)
    return {name,side,time:0,length:pick(...scenes[name]),look:clamp(seen[pick(0,seen.length)|0]??side*1.2,-1.2,1.2)}
  }
  // Small things a horse does by itself.
  function live(look){
    const still=!going,own=still&&mode==='idle'
    for(const ear of ['earL','earR'])if(chance(ear,.7,eager?2.4:3.6)){
      const old=mood[ear]||0
      mood[ear]=Math.abs(old)>.35?pick(-.1,.1):pick(.4,1)*(Math.random()<.75?1:-.6)
    }
    if(digger&&(!own||scene.time+tick>scene.length))release()
    if(!own)scene=null
    else if(!scene||(scene.time+=tick)>scene.length)scene=!feet.some(f=>f.flight||astray(f))&&chance('scene',eager?2:4,eager?5:9)?begin():null
    if(own&&!scene){
      if(chance('look',2.5,eager?5:7))Object.assign(mood,Math.random()<.35?{look:0,low:0}:{look:pick(-.55,.55),low:pick(-.08,eager?.15:.3)})
      if(chance('rest',6,12))mood.rest=mood.rest||eager&&Math.random()<.5?0:Math.random()<.5?1:-1
      if(eager&&!mood.rest&&chance('stamp',5,10))feet[pick(0,2)|0].stamp=true
    }
    if(!own)mood.look=mood.low=mood.rest=0
    if(still&&mode==='greet'&&since>(eager?2.8:3.6))mode='idle'
    const name=!still?'walk':scene?scene.name:mode!=='greet'?mode:eager?since<.3?'listen':'reach':since<.7?'idle':'listen'
    const greeting=still&&mode==='greet'
    const seen={...poses[name],look:look||mood.look||0,earL:mood.earL||0,earR:mood.earR||0,back:0,jaw:0,jawSide:0,nod:0,lean:0,sway:0}
    if(!scene)seen.neck1+=mood.low||0
    else{
      const {time,side}=scene
      seen.look=0
      if(name==='graze'){
        // Tears the grass, then chews it a little higher. On a bare floor it only sniffs about.
        const tug=time%3.4<1.6
        seen.sway=side*.16*Math.sin(time*.8)
        Object.assign(seen,self.grass?{jaw:.07+.06*Math.sin(time*8.5),jawSide:tug?0:.07*Math.cos(time*8.5),nod:tug?.05*Math.sin(time*7):-.07}:{nod:.03*Math.sin(time*15)-.03})
      }
      if(name==='gaze')seen.look=scene.look
      if(name==='shake')seen.back=.3
      if(name==='doze')Object.assign(seen,{nod:.05*Math.sin(time*.9),earL:.7,earR:.7,back:.1})
    }
    if(greeting){
      Object.assign(seen,{back:-.18,earL:-.35,earR:-.35})
      if(eager)Object.assign(seen,{lean:since>.3?.07:0,nod:since>1?.06*Math.sin((since-1)*7):0})
      // The calm one hears first and looks later.
      else Object.assign(seen,since<.7?{earL:mood.earL||0,earR:1.1,back:0}:{look:-.95,earR:-.1})
    }
    if(still&&mode==='eat'){
      // Pulls at the hay, then chews with the head a little higher.
      const tug=since%5<1.3
      Object.assign(seen,{jaw:.08+(tug?.05:.07)*Math.sin(since*8.5),jawSide:tug?0:.07*Math.cos(since*8.5),
        nod:tug?.05*Math.sin(since*9):-.09,back:.12})
    }
    if(still&&mode==='drink'){
      // The ears beat time to the gulps, now and then the muzzle leaves the water.
      const gulp=Math.sin(since*6),up=since%9>7.2
      Object.assign(seen,{jaw:up?.07:.04+.04*gulp,nod:up?-.16:.012*gulp,earL:.15,earR:.15,back:up?.05:.2+.16*gulp})
    }
    return seen
  }

  function pose(seen,gait){
    // `turns` times per stride, highest at `at`.
    const wave=(turns,at)=>gait*Math.cos(TAU*turns*(phase-at))
    const {hips,chest,neck1,neck2,head,jaw,earL,earR}=bones,air=Math.sin(clock*1.6)
    const rest=ease('rest',mood.rest||0,3.5),curve=ease('curve',flow.spin,4),blink=Math.sin(PI*run('blink',chance('blink',1.6,5),.24))
    const playing=scene?.name,bow=ease('bow',playing==='graze'?1:0,4),paw=ease('paw',playing==='paw'?scene.side:0,6)
    const shaken=ease('shake',playing==='shake'?1:0,8),shake=lag=>shaken*Math.sin(clock*17-lag)
    // The body dips between two steps, front and back in turn.
    const front=gait*.018+wave(2,.31)*.012,back=gait*.016-wave(2,.31)*.01+.012*Math.abs(rest)
    hips.position.set(-.035*rest-.05*paw+wave(1,.31)*.012,1.5-back,-.45+ease('lean',seen.lean,4))
    hips.rotation.set((front-back)/.9+.04*bow,-.05*wave(1,0)-curve*.1,-.035*wave(1,.81)-.05*rest)
    chest.rotation.set(.17*bow,.05*wave(1,0)-.04*wave(1,.25)+curve*.2,.03*wave(1,.81)+.04*rest)
    // Breath fills the chest only, not what hangs on it.
    chest.scale.x=1+.022*air
    neck1.scale.x=bones.upperFL.scale.x=bones.upperFR.scale.x=1/chest.scale.x
    const nod=ease('nod',seen.nod,14),look=ease('look',seen.look,4.5)
    neck1.rotation.set(ease('neck1',seen.neck1,4)+nod*.6+.05*wave(2,.33)-.012*air,look*.35+curve*.08,ease('sway',seen.sway,4)+.08*shake(0))
    neck2.rotation.set(ease('neck2',seen.neck2,4.5)+nod*.4+.02*wave(2,.38),look*.35+curve*.08,-.02*wave(1,.4)+.18*shake(.5))
    head.rotation.set(ease('head',seen.head,5)-.05*wave(2,.36)+.01*air,look*.3,-look*.12+.28*shake(1))
    jaw.rotation.set(ease('jaw',seen.jaw,20),ease('jawSide',seen.jawSide,20),0)
    const flat=ease('back',seen.back,9)
    for(const [ear,s] of [[earL,1],[earR,-1]])ear.rotation.set(-flat*1.6+.05*wave(2,.45),s*ease(ear.name,seen[ear.name],9),0)
    for(const lid of lids)lid.rotation.x=lerp(-.85,.7,Math.max(blink,ease('sleepy',playing==='doze'?.8:eager||going?0:.14,3)))
    // The tail swings from its root, every next part follows later and further.
    const swish=run('swish',chance('swish',2.5,eager?5:8)||scene?.time===0&&playing!=='doze',1.7)
    if(swish&&swish<.02)mood.toward=Math.random()<.5?1:-1
    const flick=Math.sin(PI*swish)*Math.sin(TAU*1.5*swish)*(mood.toward||1)
    let from=0
    for(let n=1;n<5;n++){
      const to=n===1?flick+.1*wave(1,.3)-curve*.22+.03*Math.sin(clock*.9):from*1.2
      const now=ease('tail'+n,to,10-n)
      bones['tail'+n].rotation.set(n===1?.14*gait+.3*Math.abs(flick):-.05*gait,0,now-from)
      from=now
    }
    hips.updateMatrix()
    chest.updateMatrix()
    feet.forEach(bend)
  }

  function update(dt){
    // A long pause between frames must not become a leap.
    tick=Math.min(dt,.05)
    clock+=tick
    since+=tick
    const look=steer(),gait=ease('gait',Math.min(1,Math.hypot(speed/1.2,flow.spin*.6)),6)
    step(gait)
    pose(live(look),gait)
  }
  function place(x,z,to){
    root.position.set(x,0,z)
    root.rotation.y=angle=to
    springs={}
    wait={}
    runs={}
    mood={}
    scene=digger=null
    Object.assign(flow,{x:0,z:0,spin:0})
    path=goal=arrived=null
    going=false
    mode='idle'
    speed=0
    phase=.8
    for(const f of feet)Object.assign(f,home(f),{y:0,roll:0,shown:0,flight:null,done:false,stamp:false})
    update(0)
  }
  for(const f of feet){
    f.bones=['upper','lower','hoof'].map(n=>bones[n+f.leg.name])
    f.socket=f.bones[0].position.clone()
  }
  const self={
    // `grass`: there is something to eat under the hooves. `sights`: points {x,z} worth looking at.
    // `tell` hears of what makes a sound: 'hooves' for each hoof that lands, 'snort' for a shake of the head.
    grass:false,sights:[],tell:null,
    place,update,
    get moving(){return going},
    // Without points the horse stops where it is. A new walk replaces the old one together with its `done`.
    walk(points,done){
      const {x,z}=root.position
      path=points.length?[[x,z],...points]:null
      near=0
      past=false
      goal=null
      arrived=done
      going=true
      mode='idle'
    },
    // During a walk it waits for the arrival.
    act(name){
      if(name!==mode||name==='greet')since=0
      mode=name
    },
    feet:()=>feet.map(({bones:[,,hoof]})=>{
      hoof.updateWorldMatrix(true,false)
      return hoof.localToWorld(V(0,-FETLOCK,0))
    })
  }
  place(0,0,0)
  return self
}

export function createHorse(coat){
  const {skin,hair,mouth}=buildShape(),root=new T.Group(),bones={},lids=[]
  for(const name of names){
    const [parent,...at]=joints[name],bone=bones[name]=new T.Bone(),from=parent?joints[parent].slice(1):[0,0,0]
    bone.name=name
    add(parent?bones[parent]:root,bone,...at.map((v,i)=>v-from[i]))
  }
  root.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(names.map(n=>bones[n]))
  function wrap(geometry,material){
    const m=add(root,new T.SkinnedMesh(geometry,material))
    m.bind(skeleton)
    m.castShadow=m.receiveShadow=true
    // The pose moves the skin out of the box computed at rest.
    m.frustumCulled=false
    return m
  }
  // Both horses share the shape, only the colours are their own.
  const own=new T.BufferGeometry()
  for(const k in skin.attributes)own.setAttribute(k,skin.attributes[k])
  own.setIndex(skin.index)
  own.setAttribute('color',dye(skin,coat))
  const body=wrap(own,new T.MeshStandardMaterial({vertexColors:true,roughness:.75}))
  wrap(hair,new T.MeshStandardMaterial({color:coat.mane,vertexColors:true,roughness:.7}))
  wrap(mouth,paint(coat.lip)).name='mouth'
  // Details are placed in the space of the horse and carried by a bone.
  const on=(name,x,y,z)=>{
    const [,a,b,c]=joints[name]
    return group(bones[name],x-a,y-b,z-c)
  }
  for(const [side,s] of SIDES){
    const n=V(),eye=settle(V(...face(.25,.05,s*.2)),n,3)
    const socket=on('head',...eye.addScaledVector(n,-.028))
    socket.lookAt(V().copy(eye).add(n))
    ball(socket,'#231815',0,0,0,.062,.062,.058)
    ball(socket,'#ffffff',s*.014,.024,.05,.015,.015,.008)
    // Turning the lid forward round x closes the eye.
    const lid=group(socket,0,0,0)
    const shell=add(lid,new T.Mesh(lidShape,paint(coat.base)))
    shell.castShadow=true
    lids.push(lid)
    const nose=settle(V(...face(.79,.04,s*.1)),n,3),nostril=on('head',...nose)
    nostril.name='nostril'
    nostril.lookAt(V().copy(nose).add(n))
    ball(nostril,'#3a2420',0,0,0,.018,.026,.008)
    for(const leg of ['F','H']){
      const name='hoof'+leg+side,[,x,,z]=joints[name]
      const hoof=add(on(name,x,0,z+.04),new T.Mesh(hoofShape,paint(coat.hoof)))
      hoof.castShadow=hoof.receiveShadow=true
    }
    const ear=bones['ear'+side]
    const cup=group(ear,0,0,0)
    cup.rotation.set(.15,s*.5,-s*.22)
    add(cup,new T.Mesh(earShape,paint(coat.base))).castShadow=true
    add(cup,new T.Mesh(earShape,paint(coat.lining)),0,.03,.012).scale.set(.62,.78,.8)
  }
  // Not a copy: `moving` is a getter.
  return Object.assign(enliven(root,bones,lids,coat.eager),{root,body})
}
// Wide enough to cover the glint too.
const lidShape=new T.SphereGeometry(.071,20,10,0,PI*2,0,PI/2)
// The hoof widens downward and leans forward.
const hoofShape=new T.CylinderGeometry(.105,.138,.16,24)
hoofShape.applyMatrix4(new T.Matrix4().set(1,0,0,0, 0,1,0,.08, 0,-.35,1,.02, 0,0,0,1))
const earShape=new T.SphereGeometry(1,16,12)
{
  const at=earShape.attributes.position
  for(let i=0;i<at.count;i++){
    const t=(at.getY(i)+1)/2,wide=.066*Math.sin(PI*t**.75)**.8
    const a=Math.atan2(at.getZ(i),at.getX(i)),r=Math.hypot(at.getX(i),at.getZ(i))>.001?1:0
    const front=Math.max(0,Math.sin(a))
    at.setXYZ(i,Math.cos(a)*wide*r,t*.23-.02,Math.sin(a)*wide*.6*r-front*front*wide*.75)
  }
  earShape.computeVertexNormals()
}
