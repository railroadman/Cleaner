// Painted details of the bathroom: flower labels, cloth, wicker and plants, after the concept picture.
import * as T from 'three'
import {add,group,cyl,ring,texture,PI} from './models.js'
import {mat} from './real.js'

const cache=new Map()
const memo=(key,build)=>{
  if(!cache.has(key))cache.set(key,build())
  return cache.get(key)
}
let seed=23
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Labels are painted on a clear ground.
function petals(c,x,y,r,color='#fffdf6',eye='#f2b732',n=7){
  c.fillStyle=color
  for(let i=0;i<n;i++){
    const a=i*PI*2/n
    c.beginPath();c.ellipse(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.46,r*.24,a,0,PI*2);c.fill()
  }
  c.fillStyle=eye;c.beginPath();c.arc(x,y,r*.26,0,PI*2);c.fill()
}
function leaf(c,x,y,len,angle,color){
  c.fillStyle=color;c.beginPath()
  c.ellipse(x+Math.cos(angle)*len/2,y+Math.sin(angle)*len/2,len/2,len/5,angle,0,PI*2);c.fill()
}
function branch(c,x,y,h,color){
  c.strokeStyle=color;c.lineWidth=h/34;c.lineCap='round'
  c.beginPath();c.moveTo(x,y+h/2);c.quadraticCurveTo(x+h*.08,y,x-h*.02,y-h/2);c.stroke()
  for(let i=0;i<4;i++){
    const at=y+h*.3-i*h*.21
    leaf(c,x+h*.02,at,h*.27,-PI/2+.9,color);leaf(c,x+h*.02,at-h*.05,h*.27,-PI/2-.9,color)
  }
}
const painters={
  daisies(c){petals(c,62,54,34);petals(c,92,90,22);petals(c,40,96,17);leaf(c,60,70,44,1.9,'#6f9a4e')},
  blossoms(c){petals(c,58,58,30,'#fff3ea','#e8894f',5);petals(c,92,84,20,'#ffffff','#e8894f',5);leaf(c,60,74,40,2.4,'#7ca45a');leaf(c,70,60,36,-.5,'#7ca45a')},
  sprig(c){branch(c,64,64,104,'#f7fbff')},
  olive(c){branch(c,64,64,104,'#5e8a46')},
  bluesprig(c){branch(c,64,66,100,'#5b86b8')},
  lavender(c){
    c.strokeStyle='#5d7a52';c.lineWidth=3
    for(const [x,tip] of [[44,30],[64,14],[86,34]]){
      c.beginPath();c.moveTo(64,116);c.lineTo(x,tip+26);c.stroke()
      c.fillStyle='#6f4fa0'
      for(let i=0;i<7;i++){c.beginPath();c.ellipse(x+(i%2?5:-5),tip+i*7,5,7,i%2?.5:-.5,0,PI*2);c.fill()}
    }
  }
}
const art=name=>memo('art'+name,()=>texture(128,128,painters[name]))
const clear=map=>memo('clear'+map.uuid,()=>new T.MeshStandardMaterial({map,transparent:true,roughness:.55,depthWrite:false}))

// A label bent round the front of a bottle of radius `r`, turned a little towards the eye.
export function label(p,name,y,r,h,squash=1){
  const arc=Math.min(2.2,h/r*1.05)
  const m=add(p,new T.Mesh(new T.CylinderGeometry(r*1.035,r*1.035,h,20,1,true,.3-arc/2,arc),clear(art(name))),0,y,0)
  m.scale.z=squash
  m.raycast=()=>{}
  return m
}
export function decal(p,name,x,y,z,w,h=w){
  const m=add(p,new T.Mesh(new T.PlaneGeometry(w,h),clear(art(name))),x,y,z)
  m.raycast=()=>{}
  return m
}
export function printed(p,draw,w,h,x,y,z,px=256,py=256){
  const m=add(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:texture(px,py,draw),transparent:true,roughness:.6,depthWrite:false})),x,y,z)
  m.raycast=()=>{}
  return m
}

function tiled(map,x,y){
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(x,y)
  return map
}
// Towelling: thousands of little loops.
export const terry=(color,x=2,y=2)=>memo('terry'+color+x+','+y,()=>mat('#ffffff',.98,0,{envMapIntensity:.12,map:tiled(texture(256,256,c=>{
  c.fillStyle=color;c.fillRect(0,0,256,256)
  for(let i=0;i<3400;i++){
    c.fillStyle=i%2?'#ffffff3a':'#7a5a3a24'
    c.beginPath();c.arc(rand()*256,rand()*256,1.4+rand()*2.2,0,PI*2);c.fill()
  }
}),x,y)}))
// White and blue stripes across the striped towel.
export const striped=()=>memo('striped',()=>mat('#ffffff',.96,0,{envMapIntensity:.12,map:tiled(texture(256,256,c=>{
  c.fillStyle='#f5f0e4';c.fillRect(0,0,256,256)
  c.fillStyle='#6f8fc4';c.fillRect(0,28,256,54);c.fillRect(0,156,256,54)
  c.fillStyle='#a9bfdf';c.fillRect(0,100,256,14);c.fillRect(0,228,256,14)
  for(let i=0;i<2600;i++){c.fillStyle=i%2?'#ffffff30':'#3a3f5a1c';c.fillRect(rand()*256,rand()*256,3,3)}
}),1,1.5)}))
// A basket weave, over and under.
export const wicker=(x,y)=>memo('wicker'+x+','+y,()=>mat('#ffffff',.85,0,{side:T.DoubleSide,envMapIntensity:.2,map:tiled(texture(128,128,c=>{
  c.fillStyle='#8a5a2b';c.fillRect(0,0,128,128)
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const px=col*32,py=row*32,across=(row+col)%2
    for(let k=0;k<2;k++){
      const g=across?c.createLinearGradient(0,py+k*16,0,py+k*16+15):c.createLinearGradient(px+k*16,0,px+k*16+15,0)
      g.addColorStop(0,'#a9713a');g.addColorStop(.5,'#e0b473');g.addColorStop(1,'#a9713a')
      c.fillStyle=g
      c.beginPath()
      across?c.roundRect(px,py+k*16+1,32,14,6):c.roundRect(px+k*16+1,py,14,32,6)
      c.fill()
    }
  }
}),x,y)}))

export function tube(p,points,radius,material,segments=24){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  const m=add(p,new T.Mesh(new T.TubeGeometry(curve,segments,radius,8),material))
  m.castShadow=m.receiveShadow=true
  return m
}

// A cream pot with a blue sprig.
export function pot(p,x,y,z,s=1){
  const g=group(p,x,y,z)
  g.scale.setScalar(s)
  cyl(g,'#f6f0e2',0,.19,0,.24,.38,.17,28)
  ring(g,'#e9dfc8',0,.38,0,.23,.022).rotation.x=PI/2
  cyl(g,'#6b4a32',0,.37,0,.21,.02,.21,24)
  decal(g,'bluesprig',.075,.18,.205,.24).rotation.y=.35
  return g
}
// Many copies of one leaf: `place` moves the dummy for each of them.
function foliage(p,geometry,colors,n,place){
  const m=add(p,new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:'#ffffff',roughness:.7,side:T.DoubleSide}),n))
  const dummy=new T.Object3D(),shade=new T.Color()
  for(let i=0;i<n;i++){
    place(dummy,i)
    dummy.updateMatrix()
    m.setMatrixAt(i,dummy.matrix)
    m.setColorAt(i,shade.set(colors[i%colors.length]))
  }
  m.castShadow=m.receiveShadow=true
  m.raycast=()=>{}
  return m
}
const bladeGeometry=(()=>{const g=new T.SphereGeometry(1,8,6);g.scale(.022,.006,.075);g.translate(0,0,.062);return g})()
const heartGeometry=(()=>{
  const s=new T.Shape()
  s.moveTo(0,0)
  s.bezierCurveTo(.09,-.04,.14,.07,0,.19)
  s.bezierCurveTo(-.14,.07,-.09,-.04,0,0)
  const g=new T.ShapeGeometry(s,8)
  // Lying flat, the tip towards +z, a little folded along the middle.
  g.rotateX(PI/2)
  const at=g.attributes.position
  for(let i=0;i<at.count;i++)at.setY(i,Math.abs(at.getX(i))*.35)
  g.computeVertexNormals()
  return g
})()
// Arching fronds with a row of narrow blades on either side.
export function fern(p,x,y,z,s){
  const g=pot(p,x,y,z,s)
  const fronds=17,pairs=11,stem=mat('#4f8a34',.7)
  const curves=[]
  for(let i=0;i<fronds;i++){
    const a=i*2.4,out=.3+(i%4)*.1,up=.72-(i%5)*.09
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,.38,0),
      new T.Vector3(Math.max(-.12,Math.cos(a)*out*.5),.38+up,Math.sin(a)*out*.5),
      new T.Vector3(Math.max(-.2,Math.cos(a)*out),.36+up*.45-(i%3)*.07,Math.sin(a)*out))
    curves.push(curve)
    const m=add(g,new T.Mesh(new T.TubeGeometry(curve,10,.007,5),stem))
    m.raycast=()=>{}
  }
  const side=new T.Vector3()
  foliage(g,bladeGeometry,['#7fbf3f','#5ea232','#98cf52'],fronds*pairs*2,(d,i)=>{
    const curve=curves[Math.floor(i/(pairs*2))],k=i%(pairs*2),t=.14+.86*Math.floor(k/2)/pairs,way=k%2?1:-1
    curve.getPoint(t,d.position)
    const along=curve.getTangent(t)
    side.crossVectors(along,d.up).normalize().multiplyScalar(way).addScaledVector(along,.7)
    d.lookAt(side.add(d.position))
    d.scale.setScalar(1.25-t*.7)
  })
}
// Heart leaves heaped in a pot, with vines hanging over the front edge (`drop` is where they fall to).
export function pothos(p,x,y,z,s,vines){
  const g=pot(p,x,y,z,s)
  const colors=['#62a83c','#8ccb4c','#4c8c30','#a6d85c']
  foliage(g,heartGeometry,colors,56,(d,i)=>{
    const a=i*2.4,r=.04+(i%7)*.042
    d.position.set(Math.cos(a)*r,.42+(i%5)*.06-r*.2,Math.sin(a)*r)
    d.rotation.set(.3+(i%3)*.2,-a+PI/2,(i%2?.25:-.25))
    d.scale.setScalar(.95+(i%3)*.15)
  })
  const stem=mat('#4f8a34',.7)
  for(const path of vines){
    const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
    add(g,new T.Mesh(new T.TubeGeometry(curve,30,.01,5),stem)).raycast=()=>{}
    foliage(g,heartGeometry,colors,13,(d,i)=>{
      curve.getPoint((i+.6)/13,d.position)
      d.rotation.set(1.15,(i%2?1:-1)*.8+PI/4,0)
      d.scale.setScalar(1.1-i*.025)
    })
  }
}
