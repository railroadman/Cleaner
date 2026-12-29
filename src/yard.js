// The start screen: the house on its lawn, seen in 2.5D, with a garden that moves.
// Camera looks along -z, so x is left to right and z comes toward the player.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,box,cyl,ball,add,paint,PI} from './models.js'
import {createCottage,bush,wood,darkWood} from './cottage.js'
import {createGarageHouse} from './garageHouse.js'
import {createStableHouse} from './stableHouse.js'
import {createPoultryHouse} from './poultryHouse.js'

const PITCH=.5
// The house is turned to show two sides; the garage stands apart and faces the street.
const HOME={x:-4.1,z:-2.1,turn:-.77,scale:[.8,.83,.98]},GARAGE={x:3.45,z:-1.1,scale:[.88,.8,.75]}
// The stable and the poultry house stand far behind; a narrow screen draws the pair closer.
// `edge` is the room each needs beside its own middle, `lock` where its padlock hangs.
const STABLE={x:-7.45,z:-11.3,s:.7,turn:.42,edge:3.4,lock:[0,1.35,1.95]}
const POULTRY={x:8.5,z:-11.8,s:.64,turn:-.3,edge:3.4,lock:[0,1.15,1.9]}
const POND={x:-7.9,z:2.05},BENCH={x:-8.4,z:-.6},SWING={x:8.4,z:.3}
// The footpath from the front door, the paved drive from the garage, and where the fence lets them out.
const PATH=[[-3.2,.7],[-2.5,1.7],[-1.7,2.8],[-1.35,3.8],[-1.55,5],[-1.45,6.5],[-1.44,8]],PATH_GAP=[-2.24,-.64]
const DRIVE=[1.75,5.4],PILLARS=[1.2,6.4]
let seed=7
const rand=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647}
const pick=list=>list[Math.floor(rand(0,list.length))]

const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.85})
const clock={value:0}
// Gusts roll across the garden from left to right; `bend` says how far each point gives way.
function windy(bend){
  const material=solid.clone()
  material.onBeforeCompile=shader=>{
    shader.uniforms.time=clock
    shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 at=(modelMatrix*vec4(position,1.)).xyz;
      float gust=.6+.4*sin(time*.9-at.x*.22);
      ${bend}`)
  }
  material.customProgramCacheKey=()=>bend
  return material
}
const grassWind=windy('transformed.x+=max(0.,position.y+.2)*gust*(.45*sin(time*2.3+at.x*1.1+at.z*.8)+.25);')
const leafWind=windy(`float high=smoothstep(.8,3.,position.y);
      transformed.x+=high*gust*.09*sin(time*2.7+position.y*2.6+position.z*3.+at.x);
      transformed.y+=high*gust*.05*sin(time*3.4+position.x*3.5+at.z);`)
// Static pieces become one mesh per finish, so a whole garden costs a few draw calls.
export function bake(root,finish=solid){
  root.updateMatrixWorld(true)
  const inverse=root.matrixWorld.clone().invert(),plain=[],special=new Map(),keep=[]
  root.traverse(m=>{
    if(!m.isMesh)return
    if(m.material.transparent){keep.push(m);return}
    let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    g.applyMatrix4(inverse.clone().multiply(m.matrixWorld))
    // Foliage arrives already painted leaf by leaf.
    const painted=m.material.vertexColors
    for(const name in g.attributes)if(name!=='position'&&name!=='normal'&&!(painted&&name==='color'))g.deleteAttribute(name)
    g.clearGroups()
    const glow=m.material.emissive?.getHex()
    if(glow){
      if(!special.has(m.material))special.set(m.material,[])
      special.get(m.material).push(g);return
    }
    if(!painted){
      const color=m.material.color,count=g.attributes.position.count,data=new Float32Array(count*3)
      for(let i=0;i<count;i++)color.toArray(data,i*3)
      g.setAttribute('color',new T.BufferAttribute(data,3))
    }
    plain.push(g)
  })
  keep.forEach(m=>root.attach(m))
  for(const child of [...root.children])if(!keep.includes(child))root.remove(child)
  const make=(list,material)=>{
    if(!list.length)return
    const mesh=add(root,new T.Mesh(mergeGeometries(list),material))
    mesh.castShadow=mesh.receiveShadow=true
  }
  make(plain,finish)
  for(const [material,list] of special)make(list,material)
  return root
}
function shape(p,geometry,color,x,y,z,sx,sy=sx,sz=sx){
  const m=add(p,new T.Mesh(geometry,paint(color)),x,y,z)
  m.scale.set(sx,sy,sz)
  return m
}
const leaf=new T.IcosahedronGeometry(1,1),tuft=new T.IcosahedronGeometry(1,0),pebble=new T.DodecahedronGeometry(1,0),blade=new T.ConeGeometry(1,1,4)
// A skirt of a fir: a cone with a ragged hem.
const skirt=new T.ConeGeometry(1,1,18,1,true)
{
  const at=skirt.attributes.position
  for(let i=0;i<at.count;i++)if(at.getY(i)<0){
    const k=Math.round((Math.atan2(at.getZ(i),at.getX(i))+PI)/(PI*2)*18)%2
    at.setXYZ(i,at.getX(i)*(k?.72:1.08),at.getY(i)+(k?.12:-.06),at.getZ(i)*(k?.72:1.08))
  }
  skirt.computeVertexNormals()
}

function rocks(p,x,z,s){
  for(let i=0;i<5;i++){
    const r=s*rand(.2,.45)
    shape(p,pebble,pick(['#b9b4a6','#9c978c','#d2ccba']),x+rand(-1,1)*s,r*.4-.2,z+rand(-.3,1)*s,r,r*.75,r).rotation.y=rand(0,3)
  }
}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const UP=vec(0,1,0)
function scatter(){
  const u=rand(-1,1),v=rand(0,PI*2),q=Math.sqrt(1-u*u)
  return vec(q*Math.cos(v),u,q*Math.sin(v))
}
// Thousands of small pointed leaves in one piece of geometry. Each leaf is lit as part
// of its bough (`out`), which gives the soft painted look, and is visible from both sides.
function foliage(){
  const position=[],normal=[],color=[],tint=new T.Color()
  function leafAt(at,axis,out,length,width,shade){
    const side=vec().crossVectors(axis,out).normalize().multiplyScalar(width)
    if(!side.lengthSq())side.set(width,0,0)
    const tip=at.clone().addScaledVector(axis,length),base=at.clone().addScaledVector(axis,-length)
    const left=at.clone().add(side),right=at.clone().sub(side)
    tint.set(shade).offsetHSL(rand(-.012,.012),0,rand(-.035,.035))
    for(const face of [[base,right,tip],[base,tip,left],[base,tip,right],[base,left,tip]])
      for(const v of face){position.push(v.x,v.y,v.z);normal.push(out.x,out.y,out.z);color.push(tint.r,tint.g,tint.b)}
  }
  function done(tree){
    const g=new T.BufferGeometry()
    for(const [name,data] of [['position',position],['normal',normal],['color',color]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,3))
    add(tree,new T.Mesh(g,solid))
  }
  return {leafAt,done}
}
// A tapered limb from one point to another.
function limb(p,color,from,to,thick,thin){
  const way=to.clone().sub(from),length=way.length()
  const m=cyl(p,color,(from.x+to.x)/2,(from.y+to.y)/2,(from.z+to.z)/2,thin,length,thick,7)
  m.quaternion.setFromUnitVectors(UP,way.normalize())
}
// A bough: a shaded heart, then leaves over it, sunlit on top and deep below.
function bough(tree,crown,centre,r,greens,count){
  shape(tree,leaf,greens[0],centre.x,centre.y-r*.12,centre.z,r*.5,r*.4,r*.5)
  for(let i=0;i<count;i++){
    const way=scatter(),far=r*rand(.68,1.08)
    const at=centre.clone().add(vec(way.x*far,way.y*far*.78,way.z*far))
    const light=way.y*.9+way.x*.25+way.z*.15+rand(-.3,.3)
    const level=light>.6?3:light>.1?2:light>-.45?1:0
    const out=way.clone().addScaledVector(UP,.45).normalize()
    const axis=scatter().addScaledVector(way,-.4).normalize()
    crown.leafAt(at,axis,out,rand(.13,.2),rand(.06,.095),greens[level])
  }
}
const palettes=[
  ['#376f34','#569f3b','#83c443','#c2e45a'],['#1f4a40','#2f6b4c','#4c8f55','#84b864'],
  ['#b0507a','#dc7399','#f59dbc','#ffd0e0'],['#b4741a','#dd9c1c','#f8c42c','#ffe57a'],
  ['#8c3424','#bd4c28','#e5702d','#ffa443'],['#4d3282','#6d4aa8','#9168c6','#c3a2e8']
]
function oak(p,x,z,s,tone=0,fruit){
  const tree=group(p,x,-.2,z),crown=foliage(),greens=palettes[tone],bark='#76503a'
  const fork=vec(rand(-.12,.12),1.75,0)
  limb(tree,bark,vec(),fork,.44,.27)
  for(let i=0;i<5;i++){
    const a=i/5*PI*2+rand(0,.5)
    limb(tree,bark,vec(0,.34,0),vec(Math.cos(a)*.68,0,Math.sin(a)*.68),.19,.04)
  }
  const boughs=[[0,4.45,0,.95],[-1.3,3.55,.2,.86],[1.35,3.7,.1,.9],[-.62,2.95,.82,.7],[.82,2.85,.66,.66],
    [.05,3.55,-.6,1],[-.95,4.35,0,.7],[.98,4.45,.15,.68],[.08,3.6,.82,.72]]
  boughs.forEach(([a,b,c,r],i)=>{
    const centre=vec(a+rand(-.12,.12),b+rand(-.12,.12),c)
    if(i<5){
      const elbow=fork.clone().lerp(centre,.5).add(vec(0,-.22,0))
      limb(tree,'#6a4633',fork,elbow,.19,.12)
      limb(tree,'#6a4633',elbow,centre,.12,.045)
    }
    bough(tree,crown,centre,r,greens,Math.round(r*r*330))
    if(fruit)for(let n=0;n<6;n++){
      const way=scatter()
      way.z=Math.abs(way.z)
      shape(tree,leaf,fruit,centre.x+way.x*r,centre.y+way.y*r*.78,centre.z+way.z*r,.11)
    }
  })
  crown.done(tree)
  rocks(tree,rand(-.5,.5),.45,.5)
  tree.scale.setScalar(s)
  return bake(tree,leafWind)
}
function willow(p,x,z,s){
  const tree=group(p,x,-.2,z),crown=foliage(),greens=['#567f3c','#7aa64a','#a3c660','#cfe08a'],bark='#8a7560'
  const knee=vec(.22,1.4,0),head=vec(-.1,2.7,0)
  limb(tree,bark,vec(),knee,.46,.3)
  limb(tree,bark,knee,head,.3,.2)
  for(let i=0;i<7;i++){
    const a=i/7*PI*2,end=vec(Math.cos(a)*1.05,3.6+rand(-.2,.3),Math.sin(a)*1.05)
    limb(tree,bark,head,end,.13,.04)
    bough(tree,crown,end,.62,greens,110)
  }
  bough(tree,crown,vec(0,3.95,0),.85,greens,210)
  // Long weeping strands, shorter in front so the trunk shows.
  for(let i=0;i<120;i++){
    const a=rand(0,PI*2),r=rand(.8,1.85),front=Math.sin(a)>.55
    const top=3.95-(r-.8)*.55,long=rand(1.3,2.7)*(front?.5:1),shade=greens[Math.floor(rand(0,4))]
    const out=vec(Math.cos(a),.35,Math.sin(a)).normalize()
    for(let d=0;d<long;d+=.14){
      const reach=r+Math.sin(d*1.3)*.1
      crown.leafAt(vec(Math.cos(a)*reach+rand(-.05,.05),top-d,Math.sin(a)*reach+rand(-.05,.05)),
        vec(rand(-.25,.25),-1,rand(-.25,.25)).normalize(),out,.13,.042,shade)
    }
  }
  crown.done(tree)
  tree.scale.setScalar(s)
  return bake(tree,leafWind)
}
function birch(p,x,z,s){
  const tree=group(p,x,-.2,z),crown=foliage(),greens=['#668f38','#86b344','#aacd55','#d3e682']
  limb(tree,'#f3f0e6',vec(),vec(.08,3.9,0),.18,.06)
  for(let i=0;i<9;i++)box(tree,'#4a4440',rand(-.05,.07),.3+i*.34,.15-i*.011,rand(.08,.18),.045,.05)
  for(const [a,b,c,r] of [[.08,4.3,0,.55],[-.45,3.6,.15,.55],[.55,3.25,.1,.52],[-.35,2.75,.2,.42],[.3,3.8,-.3,.5]]){
    limb(tree,'#d9d4c6',vec(.05,b-.7,0),vec(a,b,c),.05,.02)
    bough(tree,crown,vec(a,b,c),r,greens,Math.round(r*r*340))
  }
  crown.done(tree)
  tree.scale.setScalar(s)
  return bake(tree,leafWind)
}
// Firs are tiers of drooping boughs, each a fan of needle tufts with a ragged tip.
function fir(p,x,z,s){
  const tree=group(p,x,-.2,z),crown=foliage(),greens=['#1d4236','#2a5a3c','#3d7741','#66a24a']
  limb(tree,'#6a4633',vec(),vec(0,4.4,0),.26,.05)
  for(let tier=0;tier<9;tier++){
    const k=tier/8,y=.85+tier*.47,reach=1.55*(1-k*.86),arms=Math.round(13-k*6),turn=rand(0,PI)
    shape(tree,skirt,greens[0],0,y+.08,0,reach*.6,.5,reach*.6)
    for(let i=0;i<arms;i++){
      const a=turn+i/arms*PI*2+rand(-.15,.15),far=reach*rand(.85,1.12),out=vec(Math.cos(a),0,Math.sin(a))
      for(let n=0;n<7;n++){
        const t=n/6,at=out.clone().multiplyScalar(far*(.25+t*.75))
        at.y=y+.22-t*t*.42*(reach+.35)+rand(-.03,.03)
        const light=t>.75?3:t>.4?2:1
        for(const spread of [-1,0,1]){
          const axis=out.clone().applyAxisAngle(UP,spread*.8).add(vec(0,-.45,0)).normalize()
          crown.leafAt(at,axis,out.clone().addScaledVector(UP,.9).normalize(),.17*(1-k*.35),.055,greens[spread?light-1:light])
        }
      }
    }
  }
  bough(tree,crown,vec(0,4.95,0),.2,[greens[1],greens[2],greens[3],greens[3]],40)
  crown.done(tree)
  tree.scale.setScalar(s)
  return bake(tree,leafWind)
}

function ground(p){
  box(p,'#8ecb57',0,-.6,3,90,.8,44)
  // The far meadow beyond the firs, paler for the distance.
  box(p,'#9bd263',0,-.61,-31,90,.8,24)
  // Sunny and shady patches of lawn.
  for(let i=0;i<70;i++)cyl(p,pick(['#94cf5d','#89c653']),rand(-26,26),-.205+rand(0,.004),rand(-17,20),rand(.5,1.8),.012,undefined,14)
  // Tiled pavement, a kerb that drops where the drive meets the road, and the road.
  box(p,'#dcd5c6',0,-.17,8.6,90,.08,1.5)
  for(let x=-40;x<40;x+=.95)box(p,'#c2baaa',x,-.128,8.6,.035,.006,1.5)
  box(p,'#c2baaa',0,-.128,8.6,90,.006,.035)
  for(const [a,b] of [[-45,DRIVE[0]],[DRIVE[1],45]])box(p,'#eee8dc',(a+b)/2,-.15,9.42,b-a,.12,.14)
  box(p,'#6e7178',0,-.18,17,90,.05,15)
  for(let x=-40;x<40;x+=2.2)box(p,'#f4f4ee',x,-.15,10.75,1,.02,.12)
  // The drive from the garage, laid with paving stones in staggered rows.
  const [left,right]=DRIVE
  box(p,'#b9af9c',(left+right)/2,-.15,4.55,right-left+.2,.05,9.6)
  for(let row=0;row<18;row++)for(let x=left-row%2*.45;x<right;x+=.9){
    const a=Math.max(x,left),b=Math.min(x+.9,right)
    if(b-a>.1)box(p,pick(['#e3dbc9','#d8cfbb','#dfd6c3']),(a+b)/2,-.122,.02+row*.54,b-a-.06,.03,.48,.008)
  }
  // Round stepping stones from the door to the gate.
  const way=new T.CatmullRomCurve3(PATH.map(([x,z])=>new T.Vector3(x,0,z))),steps=Math.round(way.getLength()/.6)
  for(let i=0;i<=steps;i++){
    const at=way.getPointAt(i/steps)
    cyl(p,pick(['#ebe4d2','#ded6c2','#e6deca']),at.x+rand(-.05,.05),-.18,at.z,.34,.08,.37,14)
  }
}
// Stone pillars and a sliding gate of wooden slats in a steel frame, with its motor, keypad and beacon.
function driveGate(p){
  const [a,b]=PILLARS,steel='#3b4046',from=a+.36,to=b-.36,wide=to-from,middle=(from+to)/2
  for(const x of PILLARS){
    for(let i=0;i<7;i++)box(p,['#a8a29a','#8f8a84','#bbb4a8'][i%3],x,-.06+i*.28,7.6,.72,.26,.72,.05)
    box(p,'#d8c3a0',x,1.84,7.6,.86,.14,.86,.04)
  }
  ball(p,'#a8a29a',a,2.02,7.6,.16)
  cyl(p,steel,b,1.98,7.6,.19,.14)
  ball(p,new T.MeshStandardMaterial({color:'#ffb53c',emissive:'#ff8a00',emissiveIntensity:.8}),b,2.14,7.6,.16,.2,.16)
  box(p,steel,b,1,7.99,.32,.48,.06,.02)
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(p,'#cfd6da',b-.08+i*.08,.88+j*.1,8.03,.05,.06,.02,.008)
  box(p,'#6d737a',(a+b)/2,-.1,7.76,b-a,.06,.12)
  for(const y of [.05,1.6])box(p,steel,middle,y,7.72,wide,.14,.1,.02)
  for(const x of [from+.07,middle,to-.07])box(p,steel,x,.83,7.73,.14,1.68,.1,.02)
  for(let i=0;i<7;i++)box(p,i%2?'#b06c33':'#9b592b',middle,.22+i*.205,7.69,wide-.1,.17,.06,.015)
  box(p,'#5b6168',to-.45,.08,8.02,.7,.52,.34,.06)
}
// The little arched gate across the footpath.
function footGate(p){
  const [a,b]=PATH_GAP,from=a+.18,wide=b-a-.36
  for(let i=0;i<6;i++){
    const high=.95+.4*Math.sin(PI*(i+.5)/6)
    box(p,'#b9773f',from+(i+.5)*wide/6,-.1+high/2,7.6,wide/6-.03,high,.08,.03)
  }
  for(const y of [.18,.82])box(p,darkWood,(a+b)/2,y,7.66,wide,.11,.05)
  box(p,darkWood,(a+b)/2,.5,7.66,wide*1.02,.09,.04).rotation.z=.46
  for(const x of PATH_GAP){box(p,'#a9714a',x,.5,7.6,.3,1.4,.3,.06);ball(p,'#ffc93c',x,1.36,7.6,.21)}
}
function fence(p){
  const gaps=[PATH_GAP,[PILLARS[0]-.3,PILLARS[1]+.3]]
  for(let x=-24;x<=24;x+=.5){
    if(gaps.some(([a,b])=>x>a&&x<b))continue
    box(p,'#fff3d8',x,.27,7.6,.2,.95,.1,.04)
    cyl(p,'#fff3d8',x,.8,7.6,0,.18,.14,4).rotation.y=PI/4
  }
  for(const [a,b] of [[-24,PATH_GAP[0]],[PATH_GAP[1],PILLARS[0]],[PILLARS[1],24]])
    for(const y of [.15,.52])box(p,'#e9d9b6',(a+b)/2,y,7.52,b-a,.1,.06)
  footGate(p)
  driveGate(p)
}
// Is this spot taken by a building, a way or a piece of garden furniture?
function taken(x,z){
  return Math.hypot(x+3.9,z+1.6)<4.1||x>1&&x<5.9&&z>-4.2&&z<.3||x>DRIVE[0]-.3&&x<DRIVE[1]+.3&&z>-.2
    ||z>7.2||Math.hypot(x-POND.x,z-POND.z)<2.5||Math.hypot(x-BENCH.x,z-BENCH.z)<1.3||Math.hypot(x-SWING.x,z-SWING.z)<1.5
    ||PATH.some(([a,b])=>Math.hypot(x-a,z-b)<1)
    ||[STABLE,POULTRY].some(g=>Math.abs(x-g.x)<4&&z>g.z-3&&z<g.z+3.8)
}
function greenery(p){
  for(let i=0;i<450;i++){
    const x=rand(-22,22),z=rand(-17,7)
    if(taken(x,z))continue
    for(let j=-1;j<=1;j++){
      const b=shape(p,blade,pick(['#6fae47','#8fca55','#5f9c42','#a4d65f']),x+j*.09,-.08,z+rand(-.05,.05),.05,rand(.18,.34),.05)
      b.rotation.z=-j*.35
    }
  }
  const petals=['#fff6f0','#ffd84d','#fff6f0','#ffb03a','#ff8fb1','#ff7a59']
  for(let i=0;i<120;i++){
    const x=rand(-17,17),z=rand(-13,7),color=pick(petals)
    if(taken(x,z))continue
    for(let k=0;k<4;k++){
      const fx=x+rand(-.35,.35),fz=z+rand(-.3,.3),h=rand(.12,.26)
      cyl(p,'#5f9c42',fx,-.2+h/2,fz,.018,h,undefined,5)
      for(let n=0;n<5;n++)shape(p,tuft,color,fx+Math.cos(n*1.26)*.075,-.2+h,fz+Math.sin(n*1.26)*.075,.07,.035,.07)
      shape(p,tuft,'#ffb52e',fx,-.17+h,fz,.042)
    }
  }
  // The flower bed beside the footpath.
  for(let i=0;i<60;i++){
    const x=rand(-5.9,-2.9),z=rand(3.5,4.9)
    shape(p,leaf,'#5f9a46',x,-.06,z,.22,.17,.22)
    shape(p,leaf,pick(['#ff8fb1','#ffd84d','#fff6f0','#ff7a59','#7fc8ff']),x+rand(-.1,.1),.14,z+rand(-.1,.1),.1,.08,.1)
  }
}
// A young fir or a grown one: a trunk and stacked skirts, cheap enough to plant by the hundred.
function pine(p,x,z,s){
  const tree=group(p,x,-.2,z)
  tree.scale.set(s*.78,s,s*.78)
  cyl(tree,'#6a4633',0,.35,0,.14,.7,.18,7)
  for(let i=0;i<5;i++){
    const r=1.05-i*.18
    shape(tree,skirt,['#24573a','#2c6a3c','#357a3e','#418c41','#52a046'][i],0,.9+i*.55,0,r,.95,r).rotation.y=i*.7
  }
}
function saplings(p){
  for(let i=0;i<180;i++){
    const x=rand(-23,23),z=rand(-14,6.6)
    if(!taken(x,z)&&!taken(x+.4,z)&&!taken(x-.4,z))pine(p,x,z,rand(.13,.2))
  }
}
function bench(p){
  const g=group(p,BENCH.x,-.2,BENCH.z),oakwood='#c4813f'
  g.scale.setScalar(.78)
  g.rotation.y=.3
  for(const z of [-.18,.04,.26])box(g,oakwood,0,.52,z,1.9,.08,.18,.02)
  for(const y of [.82,1.08])box(g,oakwood,0,y,-.34,1.9,.18,.08,.02)
  for(const x of [-.86,.86]){
    for(const z of [-.3,.3])box(g,darkWood,x,z<0?.6:.36,z,.12,z<0?1.2:.72,.12,.03)
    box(g,darkWood,x,.74,0,.14,.08,.72,.03)
  }
}
// A garden swing on two A-shaped frames.
function swing(p){
  const g=group(p,SWING.x,-.2,SWING.z),timber='#a8662f'
  g.scale.setScalar(.9)
  g.rotation.y=-.25
  for(const x of [-.95,.95]){
    for(const s of [-1,1])limb(g,timber,vec(x,0,s*.6),vec(x,1.9,0),.09,.08)
    box(g,timber,x,.75,0,.09,.09,.75,.02)
  }
  box(g,darkWood,0,1.9,0,2.25,.15,.17,.04)
  for(const x of [-.66,.66])for(const z of [-.2,.2])cyl(g,'#6b5a46',x,1.22,z,.018,1.3,undefined,6)
  for(const z of [-.16,.08])box(g,wood,0,.56,z,1.45,.08,.22,.02)
  for(const y of [.82,1.04])box(g,wood,0,y,-.3,1.45,.16,.07,.02)
}
function furnishings(p){
  // A round pond ringed with stones.
  cyl(p,'#c9bea2',POND.x,-.19,POND.z,1.95,.05,undefined,40)
  for(let i=0;i<22;i++){
    const a=i/22*PI*2
    shape(p,pebble,pick(['#cfcabd','#e2ddd0','#b7b2a5']),POND.x+Math.cos(a)*2.02+rand(-.05,.05),-.12,POND.z+Math.sin(a)*2.02,rand(.24,.32),.17,rand(.22,.3))
  }
  // Lamp post and mailbox on the pavement.
  cyl(p,'#4a5a63',-7,1.1,8.6,.07,2.7,.1,8)
  ball(p,new T.MeshStandardMaterial({color:'#fff1b8',emissive:'#ffc648',emissiveIntensity:.7}),-7,2.6,8.6,.24)
  cyl(p,'#4a5a63',-7,2.87,8.6,0,.2,.36,8)
  cyl(p,'#7a4a2e',.05,.25,8.2,.07,1,undefined,8)
  box(p,'#e8564a',.05,.9,8.2,.62,.46,.46,.2)
  box(p,'#ffd85c',.39,1.05,8.2,.05,.4,.1)
  bench(p);swing(p)
  for(const [x,z,s] of [[-14.5,-8,2.1],[-9.9,-6.3,2.2],[-16.4,-14,1.4],[-3.4,-13,1.1],[-4.2,-14.6,1.2],[15.4,-13.5,1.3]])
    bush(group(p,x,-.45,z),0,0,s)
}

function butterfly(p,color){
  const g=group(p,0,0,0),wings=[]
  ball(g,'#503836',0,0,0,.03,.03,.11)
  for(const s of [-1,1]){
    const w=group(g,0,0,0)
    ball(w,color,s*.14,0,.03,.14,.012,.11)
    ball(w,color,s*.1,0,-.09,.09,.012,.08)
    wings.push(w)
  }
  return {g,wings}
}

function pond(p){
  const g=group(p,POND.x,-.13,POND.z)
  const water=add(g,new T.Mesh(new T.CircleGeometry(1.8,48),new T.ShaderMaterial({
    uniforms:{time:clock},
    vertexShader:'varying vec2 spot;void main(){spot=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float time;varying vec2 spot;
      void main(){
        float wave=sin(spot.x*5.+time*1.6+sin(spot.y*4.+time))+sin(spot.y*8.-time*2.1+spot.x*2.);
        vec3 color=mix(vec3(.21,.64,.80),vec3(.40,.80,.90),.5+.25*wave);
        color=mix(color,vec3(.93,.99,1.),smoothstep(1.55,1.95,wave));
        gl_FragColor=vec4(color,1.);
      }`
  })))
  water.rotation.x=-PI/2
  const rings=[[-1,.3],[.8,-.5],[.2,.7]].map(([x,z])=>{
    const ring=add(g,new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false})),x,.008,z)
    ring.rotation.x=-PI/2
    return ring
  })
  const pads=[[-1.1,-.4],[-.3,.9],[1.1,.4],[.5,-1],[-.8,.8],[1.2,-.3]].map(([x,z],i)=>{
    const pad=group(g,x,.02,z)
    cyl(pad,'#4f9d54',0,0,0,.24,.02,undefined,12)
    if(i%2)shape(pad,leaf,'#ffb3cd',0,.06,0,.11,.09,.11)
    return pad
  })
  return t=>{
    rings.forEach((ring,i)=>{
      const k=(t*.35+i/3)%1
      ring.scale.setScalar(.08+k*.6)
      ring.material.opacity=.75*(1-k)
    })
    pads.forEach((pad,i)=>{
      pad.position.x+=Math.cos(t*.7+i*2)*.0016
      pad.position.y=.02+Math.sin(t*2+i)*.012
      pad.rotation.y=Math.sin(t*.5+i)*.5
    })
  }
}

export function createYard(canvas){
  // Phones and modest computers get a coarser picture at a calmer frame rate.
  const lite=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4
  const renderer=new T.WebGLRenderer({canvas,antialias:!lite,alpha:true,powerPreference:'low-power'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,200)
  const sun=add(scene,new T.DirectionalLight(0xfff0d0,2.5),9,16,10)
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.1,far:60})
  sun.shadow.mapSize.setScalar(lite?1024:2048)
  sun.shadow.normalBias=.03
  sun.castShadow=true
  add(scene,new T.HemisphereLight(0xf4fbff,0xcbe090,1.75),0,1,0)

  const land=group(scene,0,0,0)
  ground(land)
  fence(land);furnishings(land)
  saplings(land)
  const meadow=group(scene,0,0,0)
  greenery(meadow)
  bake(meadow,grassWind)
  const ripple=pond(scene)
  for(const [x,z,s] of [[10.2,4,1],[12,-5.6,.7],[-8.6,-6.4,.6],[-10.6,-12,.6]])rocks(land,x,z,s)
  bake(land)
  // Two dense rows of firs close the garden, parting behind the logo.
  const forest=group(scene,0,0,0)
  for(const row of [-17.5,-15.2])for(let x=-31;x<=31;x+=1.15){
    const at=x+rand(-.3,.3)
    if(Math.abs(at)>2.9)pine(forest,at,row+rand(-.5,.5),rand(.66,.82))
  }
  bake(forest,leafWind)

  const house=group(scene,0,0,0)
  createCottage(house,{lobby:true})
  house.position.set(HOME.x,0,HOME.z)
  house.rotation.y=HOME.turn
  house.scale.set(...HOME.scale)
  bake(house)

  const garage=group(scene,GARAGE.x,0,GARAGE.z)
  createGarageHouse(garage)
  garage.scale.set(...GARAGE.scale)
  bake(garage)

  // The outbuildings share a finish of their own, to stand in the shade while they are locked.
  const shut=solid.clone()

  const stable=group(scene,0,0,0)
  createStableHouse(stable)
  stable.rotation.y=STABLE.turn
  bake(stable,shut)

  const poultry=group(scene,0,0,0)
  createPoultryHouse(poultry)
  poultry.rotation.y=POULTRY.turn
  bake(poultry,shut)

  const trees=[
    oak(scene,-13.3,-1.7,.72,4),willow(scene,-11.2,2.8,.86),oak(scene,-11.7,-8.8,.75),oak(scene,-9.3,-14,.65,2),
    oak(scene,6.4,-13.5,.7,3),oak(scene,4.3,-8.9,.6,0,'#f2c53d'),oak(scene,12.1,-13.4,.55,5),oak(scene,13.4,-6,.85),
    birch(scene,9.8,-3.4,.8),oak(scene,12,2.8,.8,2),oak(scene,-18.5,-6,.9),oak(scene,18,-2,.85)
  ]

  const petals=Array.from({length:42},(_,i)=>{
    const [x,z,color]=[[-10.4,-13.5,'#ffb6d0'],[5.4,-13,'#ffd23e'],[11,2.8,'#fbaecb'],[-14.4,-1.6,'#ee8a33'],[-12.6,-8.4,'#86c24a'],[9,-3,'#8cc565']][i%6]
    const petal=add(scene,new T.Mesh(leaf,paint(color)))
    petal.scale.set(.13,.035,.09)
    return {petal,x,z,delay:rand(),drift:rand(3,7)}
  })
  const flyers=['#ff8fb1','#ffd84d','#7fc8ff','#c79bff'].map(c=>butterfly(scene,c))
  const smokeSkin=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.5,depthWrite:false})
  const smoke=[0,1,2,3].map(()=>add(house,new T.Mesh(leaf,smokeSkin.clone())))

  function animate(t){
    clock.value=t
    ripple(t)
    petals.forEach(({petal,x,z,delay,drift},i)=>{
      const k=(t*.11+delay)%1
      petal.position.set(x+k*drift+Math.sin(t*2+i)*.35,4.2*(1-k*k)-.1,z+k*1.5+Math.cos(t*1.4+i)*.3)
      petal.rotation.set(t*2+i,t+i,Math.sin(t*3+i))
    })
    trees.forEach((tree,i)=>tree.rotation.z=(Math.sin(t*1.3-tree.position.x*.22)*.028+Math.sin(t*2.6+i)*.008)*(.6+.4*Math.sin(t*.9-tree.position.x*.22)))
    flyers.forEach((f,i)=>{
      const home=[[-5,5],[5.5,3],[-7.5,6],[3,6.5]][i],a=t*(.45+i*.07)+i*2
      f.g.position.set(home[0]+Math.sin(a)*1.6,1.1+Math.sin(a*2.3)*.45+i*.12,home[1]+Math.cos(a*1.4)*.8)
      f.g.rotation.y=Math.atan2(Math.cos(a)*1.6,-Math.sin(a*1.4)*1.1)
      f.wings.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.2+Math.sin(t*14+i)*.75))
    })
    smoke.forEach((puff,i)=>{
      const k=(t*.16+i/4)%1
      puff.position.set(.85+k*1.1,6.7+k*2.1,.55)
      puff.scale.setScalar(.16+k*.42)
      puff.material.opacity=.6*Math.sin(k*PI)
    })
  }

  let frame=0,last=0
  function render(t){
    animate(t)
    renderer.render(scene,camera)
  }
  function loop(now){
    frame=requestAnimationFrame(loop)
    if(now-last<(lite?40:32))return
    last=now
    render(now/1000)
  }
  function lock(on){
    for(const b of [stable,poultry])b.traverse(m=>m.isMesh&&m.material.color.set(on?'#9497a6':'#ffffff'))
  }
  function stop(){cancelAnimationFrame(frame);frame=0}
  function start(){
    stop();resize()
    // A gentle breeze runs even when system animations are off: the garden is meant to live.
    frame=requestAnimationFrame(loop)
  }
  // Where a building sits on screen, in canvas pixels.
  function onScreen(building,w,h){
    // The first solid mesh is the walls and roof; see-through pieces are kept ahead of it.
    const bounds=new T.Box3().setFromObject(building.children.find(m=>!m.material.transparent)),box=new T.Box2(),v=new T.Vector3()
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      v.set(x,y,z).project(camera)
      box.expandByPoint(new T.Vector2((v.x+1)*w/2,(1-v.y)*h/2))
    }
    // The box corners overshoot a turned building a little.
    return box.expandByVector(box.getSize(new T.Vector2()).multiplyScalar(-.08))
  }
  // Frames the house large and reports where the buildings sit, so they can be clicked.
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,lite?1.25:1.5))
    renderer.setSize(w,h,false)
    const aspect=w/h,tall=aspect<.8,half=tall?7.8/aspect:Math.max(8.5,12.4/aspect)
    // The street stays at the foot of a wide screen; a tall one keeps its upper part for the room clouds.
    const lift=tall?2.75+half*.34:(.666*half-3.64)/Math.cos(PITCH)-.2
    camera.position.set(0,lift+Math.sin(PITCH)*60,Math.cos(PITCH)*60)
    camera.lookAt(0,lift,0)
    Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half})
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const wide=half*aspect
    for(const [building,spot] of [[stable,STABLE],[poultry,POULTRY]]){
      building.position.set(Math.sign(spot.x)*Math.min(Math.abs(spot.x),wide-spot.edge),.2*(spot.s-1),spot.z-(tall?2:0))
      building.scale.set(spot.s,spot.s*.86,spot.s)
    }
    renderer.shadowMap.needsUpdate=true
    render(performance.now()/1000)
    // The room clouds fly out of the chimney.
    const at=(building,x,y,z)=>{
      const v=building.localToWorld(new T.Vector3(x,y,z)).project(camera)
      return new T.Vector2((v.x+1)*w/2,(1-v.y)*h/2)
    }
    return {house:onScreen(house,w,h),garage:onScreen(garage,w,h),stable:onScreen(stable,w,h),poultry:onScreen(poultry,w,h),
      chimney:at(house,.85,6.36,.55),locks:{stable:at(stable,...STABLE.lock),poultry:at(poultry,...POULTRY.lock)}}
  }
  return {start,stop,resize,lock}
}
