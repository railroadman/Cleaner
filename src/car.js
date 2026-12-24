// The mint retro sedan in the garage. Its nose looks down local +z; nothing on it is a real make.
import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,box,cyl,ball,ring,plane,label,texture,add,paint,cream,PI} from './models.js'
import {bake} from './yard.js'

export const CAR={x:4.7,z:1.3,turn:-.12}
// Is a floor spot (grown by r) under the car?
export function inCar(x,z,r=0){
  const dx=x-CAR.x,dz=z-CAR.z,c=Math.cos(CAR.turn),s=Math.sin(CAR.turn)
  return Math.abs(dx*c-dz*s)<1.1+r&&Math.abs(dx*s+dz*c)<2.15+r
}

// The washed state of the car: a coarse 3D grid in its own space, red for dirt, green for foam.
const CELL=.05,FROM=[-1.15,0,-2.3],GRID=[46,40,92]
// Which washable part a point of the car belongs to: [name, anchor], in the order of the tasks.
const PARTS=[
  ['Листья у дворников','leaves'],['Лобовое стекло','windshield'],['Боковое стекло','window'],
  ['Капот','hood'],['Двери','doors'],['Крыша','roof'],['Переднее колесо','frontWheel'],['Заднее колесо','backWheel'],
  ['Фары и бампер','front'],['Багажник','trunk'],['Переднее крыло','frontFender'],['Заднее крыло','backFender']
]
function partAt(x,y,z){
  const side=Math.abs(x),part=key=>PARTS.findIndex(p=>p[1]===key)
  for(const [zw,wheel,wing] of [[1.32,'frontWheel','frontFender'],[-1.32,'backWheel','backFender']]){
    const d=Math.hypot(z-zw,y-.4)
    if(side>.76&&d<.43)return part(wheel)
    if(side>.86&&d<.66&&y>.35)return part(wing)
  }
  if(z>1.88&&y<1.03)return part('front')
  if(y>1.55)return part('roof')
  if(y>1.09)return part(z>.24&&side<.74?'windshield':z<-1?'trunk':'window')
  if(y>.9&&side<.86){
    if(z>=1)return part('hood')
    if(z>.55)return part('leaves')
    if(z<-1)return part('trunk')
  }
  return part('doors')
}
// Lets a material show the mud and foam stored in the mask, wherever its surface is.
function soil(material,mask,sweep){
  material.onBeforeCompile=shader=>{
    shader.uniforms.mask=mask
    const after=(source,chunk,code)=>source.replace('#include <'+chunk+'>','#include <'+chunk+'>\n'+code)
    shader.vertexShader='varying vec3 carPos;\n'+after(shader.vertexShader,'begin_vertex','carPos=position;')
    let frag=`uniform highp sampler3D mask;
varying vec3 carPos;
float cover;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float grain(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 o=vec2(1.,0.);
  return mix(mix(mix(hash(i),hash(i+o.xyy),f.x),mix(hash(i+o.yxy),hash(i+o.xxy),f.x),f.y),
    mix(mix(hash(i+o.yyx),hash(i+o.xyx),f.x),mix(hash(i+o.yxx),hash(i+o.xxx),f.x),f.y),f.z);
}
float bubble(vec3 p){
  vec3 base=floor(p-.5);float best=1.;
  for(int k=0;k<8;k++){
    vec3 c=base+vec3(float(k&1),float((k>>1)&1),float((k>>2)&1));
    best=min(best,distance(p,c+vec3(hash(c),hash(c+7.3),hash(c+19.1))*.7+.15));
  }
  return best;
}
`+shader.fragmentShader
    frag=after(frag,'color_fragment',`vec2 state=texture(mask,(carPos-vec3(${FROM.map(v=>v.toFixed(2))}))/vec3(${GRID.map(n=>(n*CELL).toFixed(2))})).rg;
float mud=smoothstep(.5,.6,grain(carPos*7.)*.65+grain(carPos*21.)*.35);
float dirt=state.r*(.55+.43*mud);
float level=grain(carPos*9.+7.)*.7+.15;
float foam=smoothstep(level-.1,level+.1,state.g*1.1);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.15,.09),vec3(.085,.045,.022),mud),dirt);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.95,.97,1.),vec3(.45,.66,.8),smoothstep(.4,.75,bubble(carPos*14.))),foam);
diffuseColor.a=mix(max(diffuseColor.a,dirt*.75),1.,foam);
cover=max(dirt,foam);`)
    frag=after(frag,'roughnessmap_fragment','roughnessFactor=mix(roughnessFactor,1.,cover);')
    frag=after(frag,'metalnessmap_fragment','metalnessFactor*=1.-cover;')
    if(material.isMeshPhysicalMaterial)frag=after(frag,'lights_physical_fragment','material.clearcoat*=1.-cover;')
    if(sweep){
      shader.uniforms.sweep=sweep
      shader.vertexShader='varying float along;\n'+after(shader.vertexShader,'begin_vertex','along=position.z+position.y*.7+position.x*.4;')
      frag='varying float along;\nuniform float sweep;\n'+after(frag,'emissivemap_fragment','totalEmissiveRadiance+=vec3(.75)*smoothstep(.3,0.,abs(along-sweep));')
    }
    shader.fragmentShader=frag
  }
  return material
}

const chrome='#e6eef2',tyre='#2b2f34',leather='#8a5a3a',mint='#8ed3ba',seam='#3f7363',pit='#23262b'

function sticker(){
  return texture(128,128,c=>{
    const oval=(x,y,w,h,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill()}
    oval(64,64,60,60,'#fff3d6')
    for(const x of [34,94])oval(x,36,17,19,'#565a66')
    oval(64,70,40,34,'#c9ccd4');oval(64,84,22,20,'#f7f4ec')
    for(const x of [48,80])oval(x,64,7,8,'#2b3138')
    oval(64,95,7,5,'#e98ca0')
  })
}
// A painted studio around the car: what the lacquer, chrome and glass mirror once washed.
function studio(){
  const map=texture(512,256,c=>{
    const sky=c.createLinearGradient(0,0,0,256)
    for(const [at,color] of [[0,'#8fc4ee'],[.42,'#f4fbff'],[.5,'#fff1d6'],[.56,'#8a7a66'],[1,'#4a4038']]){
      sky.addColorStop(at,color)
    }
    c.fillStyle=sky;c.fillRect(0,0,512,256)
    c.fillStyle='#ffffff'
    for(const [x,w] of [[30,70],[170,26],[300,90],[440,34]])c.fillRect(x,48,w,46)
  })
  map.mapping=T.EquirectangularReflectionMapping
  return map
}
function solid(p,geometry,color){
  const m=add(p,new T.Mesh(geometry,paint(color)))
  m.castShadow=m.receiveShadow=true
  return m
}
// A shape drawn from the side (z to the nose, y up), pushed out across the car.
function slab(shape,width,round){
  const g=new T.ExtrudeGeometry(shape,{depth:width-2*round,bevelThickness:round,bevelSize:round,
    bevelOffset:-round,bevelSegments:4,curveSegments:14})
  g.translate(0,0,round-width/2)
  g.rotateY(-PI/2)
  return toCreasedNormals(g,.7)
}
function trace(path,steps){
  path.moveTo(...steps[0])
  for(const s of steps.slice(1))if(s.length>2)path.quadraticCurveTo(...s);else path.lineTo(...s)
  return path
}
// The lower body with both wheel arches cut out of it.
function hull(){
  const s=trace(new T.Shape(),[[-1.98,.38],[-2.04,.5],[-2.08,.82,-1.98,.95],[-1.92,1.05,-1.72,1.06],
    [-1.2,1.08],[.62,1.08],[1.3,1.07,1.72,.99],[2,.93,2.03,.7],[2.02,.47],[2.01,.37,1.9,.36]])
  s.absarc(1.32,.4,.48,-.083,PI+.083)
  s.absarc(-1.32,.4,.48,-.083,PI+.083)
  return slab(s,1.86,.1)
}
function fender(){
  const s=new T.Shape()
  s.absarc(0,0,.585,-.06,PI+.06)
  s.absarc(0,0,.455,PI+.06,-.06,true)
  return slab(s,.22,.055)
}
// The side of the cabin: pillars and roof rail around two window holes.
const cabin=[[-1.38,1.07],[-1.1,1.3,-.98,1.5],[-.88,1.66,-.62,1.67],[0,1.67],[.22,1.66,.3,1.56],[.75,1.07]]
function frame(){
  const s=trace(new T.Shape(),cabin)
  s.holes.push(
    trace(new T.Path(),[[-1.16,1.14],[-.92,1.4,-.85,1.49],[-.79,1.57,-.66,1.57],[-.38,1.57],[-.38,1.14]]),
    trace(new T.Path(),[[-.28,1.14],[-.28,1.57],[0,1.57],[.14,1.56,.2,1.5],[.55,1.14]]))
  return slab(s,.08,.02)
}
// Cabin sides lean in towards the roof.
function lean(g,side){
  g.translate(side*.82,0,0)
  const at=g.attributes.position
  for(let i=0;i<at.count;i++)at.setX(i,at.getX(i)-side*(at.getY(i)-1.07)*.17)
  at.needsUpdate=true
  return g
}
// Windshield and rear window: narrower at the top.
function screenPane(z0,y0,w0,z1,y1,w1){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-w0/2,y0,z0,w0/2,y0,z0,w1/2,y1,z1,-w1/2,y1,z1],3))
  g.setIndex([0,1,2,0,2,3])
  g.computeVertexNormals()
  return g
}

// The sedan itself, shared with the little one in the lobby: painted body, chrome and the rest.
export function sedan(body,shine,parts,lens='#fff6cf'){
  const shell=[solid(body,hull(),mint)]
  for(const s of [-1,1]){
    shell.push(solid(body,lean(frame(),s),mint))
    for(const z of [-1.32,1.32]){
      const arch=solid(body,fender(),mint)
      arch.position.set(s*.95,.4,z)
      shell.push(arch)
    }
  }
  const top=trace(new T.Shape(),[[-1,1.53],[-.9,1.72,-.6,1.72],[0,1.72],[.28,1.71,.36,1.53],
    [.28,1.53],[.2,1.63,0,1.63],[-.62,1.63],[-.86,1.62,-.92,1.51]])
  shell.push(solid(body,slab(top,1.56,.04),cream))

  // Underside and dark wheel wells.
  box(parts,pit,0,.4,0,1.5,.12,1.7)
  for(const z of [-1.32,1.32])box(parts,pit,0,.57,z,1.5,.42,.86)
  const wheels=[]
  for(const s of [-1,1])for(const z of [-1.32,1.32]){
    const tread=ring(parts,tyre,s*.9,.4,z,.275,.12)
    tread.rotation.y=PI/2
    ring(parts,'#f7f4ec',s*1,.4,z,.213,.028).rotation.y=PI/2
    cyl(parts,pit,s*.9,.4,z,.2,.18,.2,28).rotation.z=PI/2
    const cap=cyl(shine,chrome,s*.995,.4,z,.17,.06,.17,28)
    cap.rotation.z=PI/2
    ball(shine,chrome,s*1.025,.4,z,.045,.085,.085)
    for(let k=0;k<5;k++){
      const a=k*PI*2/5
      ball(parts,'#6c7880',s*1.026,.4+Math.cos(a)*.125,z+Math.sin(a)*.125,.012,.022,.022)
    }
    if(s>0)wheels.push(tread,cap)
  }
  // Seams, handles and the chrome line along each side.
  for(const s of [-1,1]){
    for(const z of [-.8,-.06,.72])box(parts,seam,s*.93,.75,z,.012,.62,.018)
    box(parts,seam,s*.93,.44,-.04,.012,.018,1.52)
    for(const z of [-.66,.1])box(shine,chrome,s*.945,.99,z,.035,.04,.17,.015)
    box(shine,chrome,s*.928,.93,0,.02,.028,3.8,.008)
    box(shine,chrome,s*.9,1.12,.66,.16,.03,.035,.01)
    ball(shine,chrome,s*1.01,1.17,.65,.06,.085,.11)
    // Front: headlights and indicators. Back: tail lights.
    const rim=cyl(shine,chrome,s*.61,.76,2.01,.175,.1,.175,30)
    rim.rotation.x=PI/2
    shell.push(rim,ball(parts,lens,s*.61,.76,2.06,.135,.135,.06))
    ball(parts,'#ffa53d',s*.63,.54,2.035,.085,.05,.035)
    box(shine,chrome,s*.66,.82,-2.045,.25,.2,.05,.03)
    box(parts,'#e05546',s*.66,.82,-2.07,.2,.15,.04,.025)
  }
  // Grille, bumpers, number plates, aerial and exhaust.
  shell.push(box(shine,chrome,0,.7,2.015,.72,.32,.07,.06),box(parts,pit,0,.7,2.035,.62,.23,.045,.04))
  for(let k=-4;k<=4;k++)box(shine,chrome,k*.064,.7,2.06,.018,.22,.012)
  for(const z of [-2.1,2.075]){
    const bumper=box(shine,chrome,0,.43,z,1.96,.13,.15,.055)
    if(z>0)shell.push(bumper)
    for(const x of [-.48,.48])box(shine,chrome,x,.47,z+Math.sign(z)*.05,.09,.2,.07,.03)
  }
  label(parts,'ПОСУМ',0,.45,2.157,.44,.13,'#f7f4ec')
  label(parts,'ПОСУМ',0,.66,-2.092,.44,.13,'#f7f4ec').rotation.y=PI
  cyl(shine,chrome,-.8,1.35,-1.25,.008,.6,.012,8)
  cyl(shine,chrome,-.55,.36,-2.08,.055,.2,.055,16).rotation.x=PI/2
  box(shine,chrome,0,1.085,1.35,.025,.02,.7,.008)
  // Brown seats, dashboard and wheel seen through the glass.
  box(parts,leather,0,1.085,-.3,1.55,.03,1.7)
  for(const x of [-.37,.37]){
    box(parts,leather,x,1.13,-.02,.56,.1,.42,.04)
    box(parts,leather,x,1.27,-.24,.56,.34,.14,.06)
    box(parts,leather,x,1.48,-.27,.24,.12,.09,.04)
  }
  box(parts,leather,0,1.23,-.88,1.36,.28,.16,.06)
  box(parts,'#5a3a2a',0,1.12,.55,1.56,.09,.18,.035)
  ring(parts,'#4a3024',-.37,1.24,.38,.14,.022).rotation.x=-.45
  return {shell,wheels}
}
// Windshield, rear window and both side panes.
export function panes(){
  const list=[
    screenPane(.73,1.09,1.6,.31,1.57,1.43),
    screenPane(-1.36,1.09,1.6,-.97,1.55,1.44)
  ]
  for(const s of [-1,1]){
    const side=new T.ShapeGeometry(trace(new T.Shape(),cabin),14)
    side.rotateY(-PI/2)
    list.push(lean(side,s))
  }
  return list
}

// What the default camera sees of the car: points in its own space, one per small screen square.
function visible(meshes,turn){
  const towards=new T.Vector3(Math.sin(.67)*Math.cos(.515),Math.sin(.515),Math.cos(.67)*Math.cos(.515))
    .applyAxisAngle(new T.Vector3(0,1,0),-turn)
  const right=new T.Vector3(0,1,0).cross(towards).normalize(),up=towards.clone().cross(right)
  const found=new Map(),step=.06
  const p=[0,1,2].map(()=>new T.Vector3()),s=[0,1,2].map(()=>({x:0,y:0,z:0}))
  for(const {geometry} of meshes){
    const at=geometry.attributes.position,index=geometry.index
    for(let i=0,n=index?index.count:at.count;i<n;i+=3){
      for(let k=0;k<3;k++){
        p[k].fromBufferAttribute(at,index?index.getX(i+k):i+k)
        s[k].x=p[k].dot(right)/step;s[k].y=p[k].dot(up)/step;s[k].z=p[k].dot(towards)
      }
      const [a,b,c]=s,d=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
      if(Math.abs(d)<1e-9)continue
      for(let y=Math.ceil(Math.min(a.y,b.y,c.y));y<=Math.max(a.y,b.y,c.y);y++)
        for(let x=Math.ceil(Math.min(a.x,b.x,c.x));x<=Math.max(a.x,b.x,c.x);x++){
          const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/d,v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/d,w=1-u-v
          if(u<0||v<0||w<0)continue
          const depth=u*a.z+v*b.z+w*c.z,key=x+','+y
          if(found.get(key)?.[3]>=depth)continue
          found.set(key,[0,1,2].map(n=>u*p[0].getComponent(n)+v*p[1].getComponent(n)+w*p[2].getComponent(n)).concat(depth))
        }
    }
  }
  return found.values()
}

export function buildCar(scene){
  const car=group(scene,CAR.x,0,CAR.z)
  car.rotation.y=CAR.turn
  const env=studio()
  const data=new Uint8Array(GRID[0]*GRID[1]*GRID[2]*2)
  for(let i=0;i<data.length;i+=2)data[i]=255
  const map=new T.Data3DTexture(data,...GRID)
  Object.assign(map,{format:T.RGFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,unpackAlignment:1,needsUpdate:true})
  const mask={value:map}
  // A band of light that runs over the clean body.
  const sweep={value:-10}
  const lacquer=soil(new T.MeshPhysicalMaterial({vertexColors:true,color:'#e6e6e6',roughness:.26,envMap:env,
    envMapIntensity:.38,clearcoat:1,clearcoatRoughness:.04}),mask,sweep)
  const metal=soil(new T.MeshStandardMaterial({vertexColors:true,envMap:env,envMapIntensity:1.1,metalness:.85,roughness:.14}),mask)
  const trim=soil(new T.MeshStandardMaterial({vertexColors:true,roughness:.7}),mask)
  const glass=soil(new T.MeshStandardMaterial({color:'#bfe4f2',envMap:env,envMapIntensity:1.25,roughness:.05,
    transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide}),mask)
  const body=group(car,0,0,0),shine=group(car,0,0,0),parts=group(car,0,0,0)
  sedan(body,shine,parts)

  bake(body,lacquer)
  bake(shine,metal)
  bake(parts,trim)
  const glazing=panes().map(g=>add(car,new T.Mesh(g,glass)))
  // Everything the sponge and the washer can touch.
  const skin=[...body.children,...shine.children,...parts.children.filter(m=>!m.material.transparent),...glazing]
  const windshield=group(car,0,1.33,.52)
  windshield.rotation.x=-.72
  for(const x of [-.45,.2]){
    box(windshield,tyre,x,-.25,.02,.46,.022,.018).rotation.z=.2
  }
  const badge=plane(car,sticker(),.42,1.33,-1.175,.26,.26)
  badge.rotation.set(-.72,PI,0,'YXZ')

  // Flat frames on the surfaces that get dirty; a decal in them faces local +z.
  function anchor(x,y,z,rx=0,ry=0,parent=car){
    const g=add(parent,new T.Group(),x,y,z)
    g.rotation.set(rx,ry,0)
    return g
  }
  const side=PI/2
  // The part of every grid cell, and the points of the skin seen from the default camera.
  const zone=new Uint8Array(GRID[0]*GRID[1]*GRID[2])
  const centre=(n,axis)=>FROM[axis]+(n+.5)*CELL
  const cellOf=(v,axis)=>Math.max(0,Math.min(GRID[axis]-1,Math.floor((v-FROM[axis])/CELL)))
  const index=(i,j,k)=>(k*GRID[1]+j)*GRID[0]+i
  for(let k=0;k<GRID[2];k++)for(let j=0;j<GRID[1];j++)for(let i=0;i<GRID[0];i++)
    zone[index(i,j,k)]=partAt(centre(i,0),centre(j,1),centre(k,2))
  const samples=PARTS.map(()=>[])
  // A point counts for the part that owns its grid cell; a cell is listed once.
  for(const at of new Set(Array.from(visible(skin,car.rotation.y),([x,y,z])=>index(cellOf(x,0),cellOf(y,1),cellOf(z,2)))))
    samples[zone[at]].push(at)

  // 0 dirty, 1 foamed, 2 washed.
  const state=PARTS.map(()=>0)
  // How much of a part has had enough of the current tool.
  function covered(part){
    const list=samples[part]
    let n=0
    for(const at of list)if(state[part]?data[at*2]<115:data[at*2+1]>140)n++
    return n/list.length
  }
  const api={
    car,
    parts:PARTS,
    clean:false,
    anchors:{
      leaves:anchor(0,1.09,.8,-side),
      windshield:anchor(0,0,.025,0,0,windshield),
      window:anchor(.84,1.34,-.36,0,side),
      hood:anchor(0,1.09,1.33,-side),
      doors:anchor(.958,.74,-.06,0,side),
      roof:anchor(0,1.73,-.32,-side),
      frontWheel:anchor(1.115,.4,1.32,0,side),
      backWheel:anchor(1.115,.4,-1.32,0,side),
      front:anchor(0,.72,2.16),
      trunk:anchor(0,1.09,-1.65,-side),
      frontFender:anchor(1.15,.92,1.32,0,side),
      backFender:anchor(1.15,.92,-1.32,0,side)
    },
    set(part,to){
      state[part]=to
      for(let at=0;at<zone.length;at++)if(zone[at]===part){
        data[at*2]=to===2?0:255
        data[at*2+1]=to===1?255:0
      }
      map.needsUpdate=true
      api.clean=state.every(s=>s===2)
    },
    state:part=>state[part],
    touches:ray=>ray.intersectObjects(skin,false).length>0,
    // Holds the sponge (soap) or the washer to the spot under the ray for a moment.
    rub(ray,soap,amount){
      const hit=ray.intersectObjects(skin,false)[0]
      if(!hit)return null
      const p=car.worldToLocal(hit.point.clone()),R=.28,touched=new Set()
      const range=axis=>{
        const at=p.getComponent(axis)
        return [cellOf(at-R,axis),cellOf(at+R,axis)]
      }
      const [i0,i1]=range(0),[j0,j1]=range(1),[k0,k1]=range(2)
      for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        const d=Math.hypot(centre(i,0)-p.x,centre(j,1)-p.y,centre(k,2)-p.z)
        const at=index(i,j,k),part=zone[at]
        if(d>R||state[part]!==(soap?0:1))continue
        const step=Math.round(255*amount*Math.min(1,(R-d)/(R*.5)))
        if(soap)data[at*2+1]=Math.min(255,data[at*2+1]+step)
        else{
          data[at*2]=Math.max(0,data[at*2]-step)
          data[at*2+1]=Math.max(0,data[at*2+1]-step)
        }
        touched.add(part)
      }
      if(touched.size)map.needsUpdate=true
      const part=partAt(p.x,p.y,p.z)
      return {part,covered:covered(part),ready:[...touched].filter(k=>covered(k)>=.88)}
    },
    // One pass of the light band, t from 0 to 1.
    sweep(t){
      sweep.value=t<1?-2.8+6.6*t:-10
    }
  }
  return api
}
