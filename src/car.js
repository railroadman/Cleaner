// The silver fastback in the garage. Its nose looks down local +z; nothing on it is a real make.
import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,box,cyl,ball,ring,label,texture,add,paint,PI} from './models.js'
import {bake} from './yard.js'

// Its shape is drawn at one size and then shown this much larger.
export const CAR={x:4.7,z:1.2,turn:-.12,scale:1.14}
// A new number on each visit to the game, the same on both ends of both cars.
const letters=()=>[0,1].map(()=>'ABCEHIKMOPTX'[Math.floor(Math.random()*12)]).join('')
export const PLATE=`${letters()} ${String(Math.floor(Math.random()*10000)).padStart(4,'0')} ${letters()}`
// Is a floor spot (grown by r) under the car?
export function inCar(x,z,r=0){
  const dx=x-CAR.x,dz=z-CAR.z,c=Math.cos(CAR.turn),s=Math.sin(CAR.turn)
  return Math.abs(dx*c-dz*s)<1.23+r&&Math.abs(dx*s+dz*c)<2.5+r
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
  for(const [zw,wheel,wing] of [[1.36,'frontWheel','frontFender'],[-1.36,'backWheel','backFender']]){
    const d=Math.hypot(z-zw,y-.43)
    if(side>.74&&d<.44)return part(wheel)
    if(side>.8&&d<.7&&y>.35)return part(wing)
  }
  if(z>1.92&&y<.95)return part('front')
  if(y>1.43)return part('roof')
  if(y>1.09)return part(z>0&&side<.76?'windshield':z<-1.3?'trunk':'window')
  if(y>.8&&side<.88){
    if(z>=1.18)return part('hood')
    if(z>.78)return part('leaves')
    if(z<-1.6)return part('trunk')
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

const paintwork='#c3ccd6',gloss='#171b21',alloy='#dfe5ea',graphite='#545c66',tyre='#1d2024',pit='#15171a',cabinet='#2b2f36'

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
// With `taper` the two ends draw in, as on any car shaped for the wind.
function slab(shape,width,round,taper){
  const g=new T.ExtrudeGeometry(shape,{depth:width-2*round,bevelThickness:round,bevelSize:round,
    bevelOffset:-round,bevelSegments:5,curveSegments:18})
  g.translate(0,0,round-width/2)
  g.rotateY(-PI/2)
  if(taper){
    const at=g.attributes.position
    for(let i=0;i<at.count;i++)at.setX(i,at.getX(i)*(1-.11*Math.max(0,(Math.abs(at.getZ(i))-1.3)/.86)**2))
  }
  return toCreasedNormals(g,.7)
}
function trace(path,steps){
  path.moveTo(...steps[0])
  for(const s of steps.slice(1))if(s.length>2)path.quadraticCurveTo(...s);else path.lineTo(...s)
  return path
}
// The lower body: a low nose, a rising belt line and both wheel arches cut out.
function hull(){
  const s=trace(new T.Shape(),[[-2.02,.27],[-2.16,.42],[-2.17,.72],[-2.16,.98,-1.98,1.04],[-1.5,1.07,-.9,1.01],
    [.7,1.04],[1.5,1.07,1.98,.88],[2.16,.78,2.17,.58],[2.16,.34],[2.1,.26,1.99,.26]])
  // The metal above each arch stays thicker than twice the rounding, or the side folds through itself.
  s.absarc(1.36,.43,.47,-.37,PI+.37)
  s.absarc(-1.36,.43,.47,-.37,PI+.37)
  return slab(s,1.9,.055,true)
}
// The black cladding over a wheel.
function fender(){
  const s=new T.Shape()
  s.absarc(0,0,.53,-.3,PI+.3)
  s.absarc(0,0,.455,PI+.3,-.3,true)
  return slab(s,.16,.035)
}
// The side of the cabin: a fastback line with one long window.
const cabin=[[-1.78,1],[-1.32,1.36,-.86,1.47],[-.42,1.57,.08,1.46],[.36,1.36,.92,1.02]]
function frame(){
  const s=trace(new T.Shape(),cabin)
  s.holes.push(trace(new T.Path(),[[-1.45,1.08],[-1.14,1.32,-.82,1.4],[-.42,1.48,.02,1.4],[.24,1.31,.66,1.05]]))
  return slab(s,.07,.02)
}
// Cabin sides lean in towards the roof.
function lean(g,side){
  g.translate(side*.86,0,0)
  const at=g.attributes.position
  for(let i=0;i<at.count;i++)at.setX(i,at.getX(i)-side*(at.getY(i)-.98)*.3)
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

// The car itself, shared with the little one in the lobby: painted body, bright metal and the rest.
export function sedan(body,shine,parts,lens='#eef7ff'){
  const shell=[solid(body,hull(),paintwork)]
  for(const s of [-1,1]){
    shell.push(solid(body,lean(frame(),s),paintwork))
    for(const z of [-1.36,1.36]){
      const arch=solid(parts,fender(),gloss)
      arch.position.set(s*.9,.43,z)
    }
  }
  // A black roof, floating over the glass.
  const top=trace(new T.Shape(),[[-.95,1.43],[-.45,1.58,.1,1.46],[.06,1.43],[-.45,1.52,-.9,1.39]])
  shell.push(solid(body,slab(top,1.42,.03),gloss))

  // Underside and dark wheel wells.
  box(parts,pit,0,.4,0,1.5,.14,1.8)
  for(const z of [-1.36,1.36])box(parts,pit,0,.6,z,1.46,.44,.92)
  const wheels=[]
  for(const s of [-1,1])for(const z of [-1.36,1.36]){
    const tread=ring(parts,tyre,s*.9,.43,z,.335,.095)
    tread.rotation.y=PI/2
    cyl(parts,pit,s*.9,.43,z,.29,.14,.29,36).rotation.z=PI/2
    const lip=ring(shine,alloy,s*.985,.43,z,.285,.02)
    lip.rotation.y=PI/2
    // A brake disc and its red caliper show between the spokes.
    cyl(parts,graphite,s*.975,.43,z,.19,.02,.19,28).rotation.z=PI/2
    box(parts,'#c4352c',s*.99,.5,z-.15,.025,.17,.09,.03)
    for(let k=0;k<5;k++)for(const d of [-.13,.13]){
      const a=k*PI*2/5+d
      box(shine,alloy,s*1.01,.43+Math.cos(a)*.15,z+Math.sin(a)*.15,.03,.27,.034,.01).rotation.x=a
    }
    const cap=cyl(shine,alloy,s*1.015,.43,z,.07,.05,.07,24)
    cap.rotation.z=PI/2
    if(s>0)wheels.push(tread,cap)
  }
  for(const s of [-1,1]){
    // Side skirt, door cuts, flush handles and the mirror.
    box(parts,gloss,s*.93,.32,0,.06,.14,1.72,.025)
    for(const z of [.68,-.22,-1.08])box(parts,graphite,s*.95,.68,z,.008,.54,.012)
    for(const z of [.02,-.86])box(shine,alloy,s*.953,.84,z,.014,.032,.2,.006)
    box(shine,alloy,s*.9,1.02,-.45,.018,.022,2.2,.007)
    box(parts,gloss,s*.85,1.27,-.42,.03,.42,.09,.008).rotation.z=s*.29
    box(parts,gloss,s*.97,1.07,.66,.16,.035,.06,.012)
    shell.push(box(body,paintwork,s*1.06,1.11,.64,.11,.1,.22,.045))
    // Slim lamps swept back from the nose.
    box(parts,gloss,s*.6,.67,2.15,.52,.13,.05,.025).rotation.y=s*.1
    shell.push(box(parts,lens,s*.6,.69,2.175,.46,.045,.03,.012))
    box(parts,'#ffb04a',s*.66,.635,2.175,.3,.018,.028,.006)
    box(parts,gloss,s*.7,.37,2.13,.24,.2,.08,.03)
  }
  // A wide intake with a bright blade under it, one light bar across the tail.
  shell.push(box(parts,gloss,0,.42,2.14,.98,.24,.08,.04))
  for(let k=0;k<3;k++)box(parts,graphite,0,.36+k*.065,2.185,.84,.014,.012)
  box(shine,alloy,0,.285,2.15,1.5,.04,.09,.015)
  box(parts,gloss,0,.86,-2.15,1.6,.13,.05,.025)
  box(parts,'#ff3b30',0,.87,-2.175,1.52,.038,.02,.008)
  box(parts,gloss,0,.38,-2.11,1.46,.22,.1,.035)
  for(const x of [-.52,.52]){
    box(shine,alloy,x,.35,-2.16,.24,.09,.05,.03)
    box(parts,pit,x,.35,-2.185,.18,.05,.02,.01)
  }
  // Rear spoiler and the fin on the roof.
  box(parts,gloss,0,1.085,-1.93,1.34,.03,.2,.012).rotation.x=.12
  box(parts,gloss,0,1.57,-.74,.045,.09,.2,.02).rotation.x=.25
  label(parts,PLATE,0,.55,2.2,.52,.12,'#f7f4ec')
  label(parts,PLATE,0,.66,-2.185,.52,.12,'#f7f4ec').rotation.y=PI
  // Dark seats, dashboard and wheel behind the tinted glass.
  box(parts,cabinet,0,1.0,-.45,1.5,.03,2.2)
  for(const x of [-.37,.37]){
    box(parts,cabinet,x,1.12,-.3,.5,.26,.14,.06)
    box(parts,cabinet,x,1.29,-.34,.24,.11,.09,.04)
  }
  box(parts,cabinet,0,1.04,.52,1.5,.09,.26,.035)
  ring(parts,pit,-.37,1.13,.34,.12,.02).rotation.x=-.5
  return {shell,wheels}
}
// Windshield, rear window and both side panes.
export function panes(){
  const list=[
    screenPane(.91,1.035,1.66,.09,1.455,1.38),
    screenPane(-1.75,1.02,1.62,-.9,1.455,1.36)
  ]
  for(const s of [-1,1]){
    const side=new T.ShapeGeometry(trace(new T.Shape(),cabin),18)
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
  car.scale.setScalar(CAR.scale)
  const env=studio()
  const data=new Uint8Array(GRID[0]*GRID[1]*GRID[2]*2)
  for(let i=0;i<data.length;i+=2)data[i]=255
  const map=new T.Data3DTexture(data,...GRID)
  Object.assign(map,{format:T.RGFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,unpackAlignment:1,needsUpdate:true})
  const mask={value:map}
  // A band of light that runs over the clean body.
  const sweep={value:-10}
  const lacquer=soil(new T.MeshPhysicalMaterial({vertexColors:true,color:'#e6e6e6',roughness:.3,metalness:.45,envMap:env,
    envMapIntensity:.75,clearcoat:1,clearcoatRoughness:.04}),mask,sweep)
  const metal=soil(new T.MeshStandardMaterial({vertexColors:true,envMap:env,envMapIntensity:1.1,metalness:.85,roughness:.14}),mask)
  const trim=soil(new T.MeshStandardMaterial({vertexColors:true,roughness:.7}),mask)
  const glass=soil(new T.MeshStandardMaterial({color:'#22364a',envMap:env,envMapIntensity:1.6,roughness:.04,metalness:.3,
    transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide}),mask)
  const body=group(car,0,0,0),shine=group(car,0,0,0),parts=group(car,0,0,0)
  sedan(body,shine,parts)

  bake(body,lacquer)
  bake(shine,metal)
  bake(parts,trim)
  const glazing=panes().map(g=>add(car,new T.Mesh(g,glass)))
  // Everything the sponge and the washer can touch.
  const skin=[...body.children,...shine.children,...parts.children.filter(m=>!m.material.transparent),...glazing]
  const windshield=group(car,0,1.245,.5)
  windshield.rotation.x=-1.05
  for(const x of [-.42,.2]){
    box(windshield,tyre,x,-.38,.02,.5,.018,.016).rotation.z=.16
  }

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
  const enough=(part,at)=>state[part]?data[at*2]<115:data[at*2+1]>140
  // How much of a part has had enough of the current tool.
  const covered=part=>samples[part].filter(at=>enough(part,at)).length/samples[part].length
  const pin=add(car,new T.Group(),0,0,0)
  const api={
    car,
    parts:PARTS,
    clean:false,
    anchors:{
      leaves:anchor(0,1.045,1,-side),
      windshield:anchor(0,0,.025,0,0,windshield),
      window:anchor(.82,1.24,-.5,0,side),
      hood:anchor(0,1.01,1.5,-side),
      doors:anchor(.975,.7,-.2,0,side),
      roof:anchor(0,1.56,-.4,-side),
      frontWheel:anchor(1.06,.43,1.36,0,side),
      backWheel:anchor(1.06,.43,-1.36,0,side),
      front:anchor(0,.6,2.24),
      trunk:anchor(0,1.1,-1.86,-side),
      frontFender:anchor(1.1,.95,1.36,0,side),
      backFender:anchor(1.1,.95,-1.36,0,side)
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
    // A place on the part that still waits for its tool, seen from the default camera.
    spot(part){
      const left=samples[part].filter(at=>!enough(part,at))
        .map(at=>new T.Vector3(centre(at%GRID[0],0),centre(Math.floor(at/GRID[0])%GRID[1],1),centre(Math.floor(at/GRID[0]/GRID[1]),2)))
      const middle=left.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(left.length)
      // The middle itself may be washed already, or hang in the air.
      pin.position.copy(left.reduce((a,b)=>a.distanceTo(middle)<b.distanceTo(middle)?a:b))
      return pin
    },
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
