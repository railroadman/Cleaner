// What goes into the bin: crumpled paper, a used cotton pad, a squeezed tube and a sweet wrapper.
import * as T from 'three'
import {add,group,cyl,ball,ring,texture,PI} from './models.js'
import {mat} from './real.js'
import {tube as strand} from './bathArt.js'
import {sheet,lie,piece,line,dot} from './bathCloth.js'

const noise=(x,y,z)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v)}
function solid(p,geometry,material){
  const m=add(p,new T.Mesh(geometry,material))
  m.castShadow=m.receiveShadow=true
  return m
}
// Facets instead of a smooth surface, each with the colour `tint` gives its middle.
function faceted(geometry,tint){
  const geo=geometry.index?geometry.toNonIndexed():geometry,at=geo.attributes.position,colors=[]
  const color=new T.Color(),mid=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<at.count;i+=3){
    mid.set(0,0,0)
    for(let k=0;k<3;k++)mid.add(v.fromBufferAttribute(at,i+k))
    mid.divideScalar(3)
    color.set(tint(mid))
    for(let k=0;k<3;k++)colors.push(color.r,color.g,color.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}
// A surface from `at(u, v)`, both running from 0 to 1.
function surface(nu,nv,at){
  const geo=new T.PlaneGeometry(1,1,nu,nv),uv=geo.attributes.uv,position=geo.attributes.position
  for(let i=0;i<uv.count;i++)position.setXYZ(i,...at(uv.getX(i),uv.getY(i)))
  geo.computeVertexNormals()
  return geo
}

const paper=mat('#ffffff',.92,0,{vertexColors:true,side:T.DoubleSide})
// A ball of crushed paper: every corner of it pushed in or out.
function wad(p,r,x,y,z,flat){
  const geo=new T.IcosahedronGeometry(r,2),at=geo.attributes.position,v=new T.Vector3()
  for(let i=0;i<at.count;i++){
    v.fromBufferAttribute(at,i)
    const k=.62+noise(...v.toArray().map(n=>Math.round(n*1000)))*.62
    at.setXYZ(i,v.x*k,v.y*k*flat,v.z*k)
  }
  const m=solid(p,faceted(geo,mid=>{
    // A print of lipstick on one side.
    if(mid.distanceTo(new T.Vector3(r*.5,r*.4,r*.45))<r*.3)return '#e58a9a'
    return ['#e2ddd6','#cbc5bd','#d8d3cb','#bab3aa'][noise(mid.x*90,mid.y*90,mid.z*90)*4|0]
  }),paper)
  m.position.set(x,y,z)
}
function tissue(p){
  wad(p,.14,-.02,.09,0,.72)
  wad(p,.07,.13,.045,.09,.7)
  // Loose corners that stick out of the ball.
  for(const [a,b,c] of [[[-.1,.1,.02],[-.19,.02,.06],[-.1,.04,.11]],[[.03,.12,-.08],[.1,.14,-.13],[.1,.07,-.07]]]){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3))
    solid(p,faceted(geo,()=>'#dad5cd'),paper)
  }
}

// A used pad: quilted cotton with what was wiped off on it, one side turned up.
function pad(p){
  const creases=[[.02,.0,.9,.14,.03],[-.06,.05,-.4,.09,.02]]
  sheet(p,.4,.4,c=>{
    const points=[]
    for(let i=0;i<40;i++){const a=i*PI/20,r=.165+noise(i,3,1)*.014;points.push([Math.cos(a)*r,Math.sin(a)*r*.93])}
    piece(c,'#fbf9f5',points)
    for(let row=-7;row<=7;row++)for(let col=-7;col<=7;col++)dot(c,'#cfc8bd88',col*.025+(row%2)*.012,row*.024,.005)
    line(c,'#d8d0c4',.007,points.map(([x,z])=>[x*.82,z*.82]).concat([[.135,0]]),[.014,.01])
    dot(c,'#d9a284aa',.02,.01,.085,.058,.5);dot(c,'#c97f6e88',.05,.03,.05,.032,.3)
    dot(c,'#e0567099',-.05,-.05,.05,.026,-.6)
    for(const [x,z,a] of [[-.02,.08,.2],[-.06,.06,-.3],[.0,.095,.55]])line(c,'#3a2f38bb',.011,[[x,z],[x+Math.cos(a)*.07,z+Math.sin(a)*.04]])
  },(x,z)=>{
    const [,y]=lie(creases,.04)(x,z),up=Math.max(0,x-.05)
    return [x-up*up*2.2,y+up*.75,z]
  },{layers:4,gap:.009})
}

// A tube squeezed to the last: flat and rolled at one end, its cap off.
function emptyTube(p){
  const label=texture(256,256,c=>{
    c.fillStyle='#dfe6ea';c.fillRect(0,0,256,256)
    c.fillStyle='#2f86c9';c.fillRect(50,0,150,256)
    c.fillStyle='#ffffff';c.fillRect(82,0,30,256)
    c.fillStyle='#e0565a';c.fillRect(128,0,18,256)
    c.lineWidth=2
    for(let i=0;i<46;i++){
      const x=noise(i,1,0)*256,y=noise(i,2,0)*256
      c.strokeStyle=i%2?'#ffffffaa':'#24405566'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+noise(i,3,0)*50-25,y+noise(i,4,0)*60-30);c.stroke()
    }
  })
  const smooth=t=>t*t*(3-2*t)
  solid(p,surface(36,28,(u,v)=>{
    const a=v*PI*2,dent=1-.6*Math.exp(-(((u-.48)/.11)**2))*(Math.sin(a)>0?1:.2)
    const high=(.007+.05*smooth(u))*dent,wide=.1-.035*u
    return [-.2+.36*u,.008+high+Math.sin(a)*high+(noise(u*36|0,v*28|0,5)-.5)*.008,Math.cos(a)*wide*(1-.12*Math.exp(-(((u-.48)/.1)**2)))+Math.sin(u*8)*.012]
  }),mat('#ffffff',.34,.3,{map:label,side:T.DoubleSide,flatShading:true}))
  // The rolled end, the neck and the cap that came off.
  const metal=mat('#c9d2d8',.35,.45)
  cyl(p,metal,-.205,.028,0,.027,.2,.027,16).rotation.x=PI/2
  for(const z of [-.101,.101]){ring(p,mat('#8f9aa2',.5),-.205,.028,z,.017,.004);ring(p,mat('#8f9aa2',.5),-.205,.028,z,.007,.003)}
  cyl(p,metal,.185,.062,.004,.028,.05,.038,18).rotation.z=-PI/2
  const cap=group(p,.24,.036,.11)
  cap.rotation.set(0,.6,PI/2)
  cyl(cap,mat('#f4f6f7',.4),0,0,0,.036,.07,.04,14)
  // A last smear of paste.
  const paste=mat('#6fd3c4',.3)
  strand(p,[[.21,.04,.005],[.25,.015,.0],[.24,.014,-.06],[.29,.012,-.07]],.014,paste,30)
  ball(p,paste,.29,.012,-.07,.026,.012,.022)
}

// A twisted sweet wrapper: a crushed middle and two crinkled fans.
function wrapper(p){
  const foil=mat('#ffffff',.28,.4,{vertexColors:true,side:T.DoubleSide})
  const body=group(p,0,.064,0)
  body.rotation.set(0,.35,.06)
  const stripes=mid=>['#e8468f','#e8468f','#ffd04a','#e8468f','#f7f2ea'][Math.floor((mid.x+1)*34)%5]
  solid(body,faceted(surface(9,14,(u,v)=>{
    const a=v*PI*2,x=(u-.5)*.2,full=Math.sin(PI*(.14+.72*u)),k=.8+noise(u*9|0,(v*14|0)%14,2)*.42
    return [x,Math.sin(a)*.062*full*k,Math.cos(a)*.088*full*k]
  }),stripes),foil)
  for(const s of [-1,1])solid(body,faceted(surface(5,16,(u,v)=>{
    const a=v*PI*2+u*1.5*s,tooth=u===1&&(v*16|0)%2?.82:1
    const wide=(.016+u*.085)*tooth,high=(.016+u*.03)*(.6+noise(u*5|0,v*16|0,7)*.8)
    return [s*(.088+u*.11*tooth),Math.sin(a)*high,Math.cos(a)*wide]
  }),stripes),foil)
  // The strip torn off to open it.
  solid(p,faceted(surface(8,2,(u,v)=>[-.1+u*.2,.012+noise(u*8|0,v*2|0,9)*.022,.13+(v-.5)*.035+Math.sin(u*5)*.03]),
    ()=>'#5ec4d6'),foil)
}

export const trash={'b-tissue':tissue,'b-pad':pad,'b-empty-tube':emptyTube,'b-wrapper':wrapper}
