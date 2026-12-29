// The cottage bathroom: the shell, the furniture and the nineteen places a thing may belong to.
import * as T from 'three'
import {group,box,cyl,ball,ring,plane,shadow,texture,add,PI} from './models.js'
import {wood,plaster,mat} from './real.js'
import {fern,pothos,label,decal,wicker,tube} from './bathArt.js'
import {bathItems} from './bathItems.js'
import {createBathWork} from './bathWork.js'

export const oak=wood('#bd814c','#5f3818',.5)
export const brass=mat('#c6a36a',.3,.8)
export const porcelain=mat('#fbf7f0',.18,0,{envMapIntensity:.8})
const sage='#83ae98'

// Where loose things start: x, height, z, turn and how they lie there.
export const spots={
  tubFar:[-4.96,1.55,.85,1.4,'rest'],sillRight:[-5.12,2.13,-1.45,1.2,'rest'],counterLeft:[-1.82,1.9,-3.42,.3,'rest'],
  waterEdge:[-4.35,1.05,1.0,.4,'water'],benchTop1:[3.05,.98,-1.2,.2,'rest'],sillPlant:[-5.1,2.13,-.45,1.4,'rest'],
  water1:[-3.85,1.08,.25,.9,'water'],water2:[-4.2,1.08,-.85,.3,'water'],tubRim:[-4.05,1.55,1.95,.3,'rest'],
  tubLeft:[-4.75,1.55,1.6,.5,'rest'],basinRim:[-1.05,2.14,-3.4,.1,'rest'],byMirror:[-1.45,1.9,-4.14,-.3,'rest'],
  counterFront:[-1.2,1.9,-3.28,.25,'rest'],washerLeft:[1.92,2.04,-3.4,.2,'rest'],sillLeft:[-5.1,2.13,1.5,1.3,'rest'],
  benchTop2:[3.7,.98,-1.05,.7,'rest'],counterRight:[.3,1.9,-3.3,.15,'rest'],mirrorFoot:[-.12,1.9,-4.22,0,'rest'],
  counterCorner:[.75,1.9,-3.32,.4,'rest'],tapLeft:[-1.05,1.9,-4.13,0,'rest'],tapRight:[.1,1.9,-4.13,0,'rest'],
  tubByTap:[-4.96,1.55,-.95,1.2,'rest'],counterHang:[.86,1.25,-3.14,.2,'rest'],washerTop1:[2.3,2.04,-3.95,.2,'rest'],
  washerTop2:[2.95,2.04,-3.4,-.3,'rest'],benchTop3:[4.3,.98,-1.25,.4,'rest'],cabinetTop:[-4.75,2.27,3.55,1.4,'rest'],
  sillMid:[-5.1,2.13,.95,1.5,'rest'],washerTop3:[2.35,2.04,-3.3,.5,'rest'],benchEdge:[4.75,.25,-.75,.5,'rest'],
  tubNear:[-3.02,.72,.75,1.57,'rest'],floorDoor:[3.7,0,3.0,.9,'floor'],floorWasher:[1.95,0,-2.55,-.5,'floor'],
  rugCrumpled:[-2.15,0,-.55,.25,'floor'],cabinetSide:[-4.75,2.27,2.8,1.2,'rest'],sillFar:[-5.1,2.13,-.95,1.5,'rest'],
  floorCabinet:[-4.0,0,3.35,.6,'floor'],floorBetween:[1.3,0,-2.85,.4,'floor'],floorBasket:[4.15,0,-2.55,-.2,'floor'],
  floorBenchLeg:[4.8,0,-.15,.5,'floor'],floorRug:[-.9,0,-.55,1.1,'floor'],floorEntry:[2.6,0,3.55,.2,'floor'],
  floorFrontWasher:[3.05,0,-2.35,.3,'floor'],floorBench:[2.2,0,-.7,-.4,'floor'],floorBin:[-2.3,0,-2.9,.2,'floor'],
  floorRoll:[3.5,0,1.1,.6,'floor'],floorPaddle:[.1,0,.7,-.5,'floor'],floorCurlers:[1.6,0,2.6,.3,'floor'],
  floorPads:[-2.4,0,3.1,0,'floor'],floorScrub:[4.2,0,2.2,.4,'floor'],
  floorJeans:[-1.2,0,-1.7,.5,'floor'],floorShirt:[1.55,0,-1.6,-.4,'floor'],floorDress:[-1.1,0,3.5,.8,'floor'],
  floorShorts:[.6,0,2.0,-.9,'floor'],floorSweater:[4.3,0,3.4,.3,'floor'],floorApron:[2.5,0,.85,-.2,'floor'],
  floorBackbrush:[-1.9,0,1.3,.9,'floor'],water3:[-3.75,1.08,-1.3,.5,'water'],floorBombs:[-.4,0,-2.5,0,'floor'],
  floorPumice:[-3.6,0,2.7,.7,'floor'],floorDeodorant:[.9,0,.9,-.3,'floor'],floorPerfume:[3.0,0,2.3,.4,'floor'],
  floorHeadband:[-1.7,0,2.7,1.2,'floor'],floorDryer:[.1,0,-.7,-.7,'floor'],floorRolls:[-3.2,0,3.9,.2,'floor'],
  floorCardboard:[1.9,0,3.4,.5,'floor'],
  inBasin:[-.45,2.0,-3.68,.3,'rest'],floorTubLeg:[-2.75,0,1.95,.8,'floor'],floorExit:[1.1,0,3.7,-.6,'floor'],
  rugRolled:[-2.6,0,3.8,0,'rest']
}
// What the cleaning tasks need to know about the furniture.
export const anchors={
  tub:{x:-4.05,z:-.1,a:.95,b:2.1,water:[.55,1.17]},
  plug:[-4.55,1.62,-.35],tapBath:[-4.05,2.0,-2.17],tapSink:[-.55,2.2,-4.08],
  mirror:[-.55,3.5,-4.22],basin:[-.55,1.985,-3.72],
  // Puddles and wet footprints; the first one lies under the crumpled rug.
  puddles:[[-2.15,-.55,1.25,1.5],[-1.0,1.9,1.3,1.1],[.35,-1.7,1.5,1.2],[2.0,1.5,1.3,1.3],[.3,3.0,1.6,1.0]],
  // Free places to put a thing down for a while: x from and to, z from and to, height.
  rests:[[2.85,4.55,-1.5,-.9,.97],[-1.95,-1.3,-3.6,-3.2,1.9],[.2,.85,-3.6,-3.2,1.9]]
}
const RUG={x0:-2.8,x1:-1.5,z0:-1.6,z1:2.0}
export const bathFloor=(x,z)=>x>RUG.x0&&x<RUG.x1&&z>RUG.z0&&z<RUG.z1?.05:0
const SOLID=[[-5.3,-3.0,-2.35,2.15],[-5.3,-4.3,2.35,4.4],[-3.4,-2.6,-4.4,-3.0],[-2.05,1.0,-4.4,-3.15],[1.6,3.4,-4.4,-3.05],[3.65,5.3,-4.4,-3.05],[2.7,4.7,-1.65,-.75],[4.2,5.1,.3,1.2]]
export const bathFits=(x,z,r)=>x>-5.15+r&&x<5.15-r&&z>-4.2+r&&z<4.25-r&&
  !SOLID.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r)

// A square of canvas tiles; `bond` shifts every other row by half a tile.
function tiles(w,h,cols,rows,colors,grout,bond=false){
  return texture(w,h,c=>{
    c.fillStyle=grout;c.fillRect(0,0,w,h)
    const tw=w/cols,th=h/rows
    for(let j=0;j<rows;j++)for(let i=-1;i<cols;i++){
      const x=i*tw+(bond&&j%2?tw/2:0)
      c.fillStyle=colors[(i*7+j*3+21)%colors.length]
      c.beginPath();c.roundRect(x+3,j*th+3,tw-6,th-6,6);c.fill()
      c.fillStyle='#ffffff20';c.fillRect(x+8,j*th+6,tw-16,4)
    }
  })
}
const surface=(map,roughness=.55)=>new T.MeshStandardMaterial({map,roughness})

function shell(scene){
  const under=texture(768,640,c=>{
    c.filter='blur(24px)';c.fillStyle='#76390f55';c.fillRect(76,69,616,506)
  })
  plane(scene,under,0,-.595,.08,13.8,11.7).rotation.x=-PI/2
  box(scene,oak,0,-.3,0,11.0,.5,9.2,.1)
  const floor=surface(tiles(1200,1000,12,9,['#dcb795','#d6b08c','#e1bf9e'],'#f1e0c9'),.62)
  box(scene,floor,0,-.031,0,10.6,.062,8.8)
  const cream=plaster('#f6e7d6')
  for(const [x,z,w,angle] of [[0,-4.4,10.97,0],[-5.3,0,9.17,PI/2]]){
    const wall=group(scene,x,0,z)
    wall.rotation.y=angle
    box(wall,cream,0,2.345,-.14,w,4.77,.27,.04)
    plane(wall,tiles(1024,256,Math.round(w*1.9),7,['#8faa7f','#839f74','#99b389'],'#ece6cc',true),0,.98,.004,w,1.96,true)
    box(wall,oak,0,1.99,.035,w,.08,.07,.02)
    box(wall,oak,0,.09,.05,w,.18,.11,.02)
    box(wall,oak,0,4.77,-.12,w+.06,.15,.38,.04)
    box(wall,oak,(w/2-.06)*(angle?-1:1),2.36,-.11,.18,4.8,.36,.04)
  }
  box(scene,oak,-5.3,2.36,-4.4,.2,4.8,.2,.04)
}

function bathtub(scene,surfaces){
  const {x,z,a,b}=anchors.tub
  const g=group(scene,x,0,z)
  shadow(g,.1,.008,0,a*3.2,b*2.8,.42)
  const lathe=(points,material)=>{
    const m=add(g,new T.Mesh(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),56),material))
    m.scale.set(a,1,b)
    m.castShadow=m.receiveShadow=true
    return m
  }
  lathe([[0,.3],[.6,.3],[.84,.46],[.96,.9],[1.0,1.42],[1.07,1.48],[1.03,1.55],[.94,1.54],[.9,1.44],[.84,.95],[.72,.62],[.54,.52],[0,.52]],porcelain)
  for(const sx of [-1,1])for(const sz of [-1,1]){
    ball(g,brass,sx*.52,.28,sz*1.2,.13,.2,.13)
    ball(g,brass,sx*.58,.08,sz*1.27,.16,.09,.16)
  }
  // A slim mixer on the far end of the tub, clear of the window: its spout reaches in over the water.
  const tap=group(g,anchors.tapBath[0]-x,1.55,anchors.tapBath[2]-z)
  tap.rotation.y=-PI/2
  for(const s of [-1,1]){
    cyl(tap,brass,0,.02,s*.2,.055,.04,.065,18)
    cyl(tap,brass,0,.14,s*.2,.026,.24,.032,12)
    cross(tap,0,.29,s*.2,.7)
  }
  cyl(tap,brass,0,.2,0,.03,.4,.03,12).rotation.x=PI/2
  tube(tap,[[0,.2,0],[.06,.4,0],[.22,.47,0],[.36,.4,0]],.028,brass)
  cyl(tap,brass,.36,.37,0,.036,.06,.042,14)
  // The hand shower rests on its cradle above.
  cyl(tap,brass,-.02,.36,0,.018,.3,.022,10)
  for(const s of [-1,1])box(tap,brass,-.02,.52,s*.05,.03,.06,.022,.008)
  cyl(tap,porcelain,-.02,.55,0,.026,.2,.026,12).rotation.x=PI/2
  cyl(tap,brass,-.02,.55,.13,.046,.06,.032,16).rotation.x=PI/2
  cyl(tap,brass,-.02,.55,-.12,.03,.045,.03,12).rotation.x=PI/2
  tube(tap,[[-.02,.55,-.14],[-.04,.45,-.29],[0,.12,-.3],[.08,.02,-.22],[.03,.19,-.1]],.013,brass,40)
  surfaces.tubShape={group:g,a,b}
}

function cabinet(scene){
  // Open shelves along the left wall, with two hooks above them.
  const g=group(scene,-4.82,0,3.2)
  shadow(g,.1,.008,0,1.9,2.4,.45)
  box(g,oak,-.42,1.13,0,.1,2.2,1.6,.03)
  for(const s of [-1,1])box(g,oak,0,1.13,s*.8,.94,2.2,.1,.04)
  for(const y of [.2,1.15,2.2])box(g,oak,.02,y,0,.94,.1,1.64,.035)
  pothos(g,.04,2.25,-.55,.68,[
    [[0,.5,0],[.34,.56,.08],[.6,.22,.1],[.6,-.45,.16],[.62,-1.05,.1]],
    [[0,.5,0],[.3,.5,.34],[.58,.1,.46],[.58,-.4,.5]]
  ])
  for(const z of [2.7,3.6]){
    cyl(scene,brass,-5.22,3.72,z,.1,.08,.1,18).rotation.z=PI/2
    cyl(scene,brass,-5.12,3.72,z,.035,.22,.035,10).rotation.z=PI/2
    ball(scene,brass,-5.02,3.74,z,.065)
  }
}

function gardenView(night){
  return texture(768,512,(c,W,H)=>{
    let n=57
    const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
    const oval=(x,y,w,h,color,turn=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,turn,0,PI*2);c.fill()}
    const sky=c.createLinearGradient(0,0,0,H*.6)
    sky.addColorStop(0,'#bfe0f4');sky.addColorStop(1,'#fdf6d8')
    c.fillStyle=sky;c.fillRect(0,0,W,H)
    // Far hills, then fields with their hedges.
    oval(150,330,330,110,'#a9c38e');oval(600,320,360,120,'#9dba86');oval(390,360,420,100,'#b9cf8c')
    c.fillStyle='#a8c468';c.fillRect(0,350,W,H-350)
    for(let i=0;i<70;i++)oval(r()*W,305+r()*95,9+r()*16,6+r()*10,['#7d9c55','#8fae5e','#6f8c4b'][i%3])
    // The cottage across the fields.
    c.fillStyle='#e8d3ab';c.fillRect(486,246,116,86)
    c.fillStyle='#9a6248';c.beginPath();c.moveTo(470,252);c.lineTo(544,188);c.lineTo(618,252);c.fill()
    c.fillRect(572,196,18,34)
    c.fillStyle='#7a5238';c.fillRect(530,286,26,46)
    c.fillStyle='#8fb6cc';for(const x of [500,572])c.fillRect(x,268,20,22)
    // The tree by the window.
    c.strokeStyle='#8a6238';c.lineCap='round'
    for(const [w,path] of [[44,[[92,512],[118,330],[96,120]]],[20,[[108,300],[180,220],[262,190]]],[15,[[104,220],[40,130],[10,120]]],[14,[[100,160],[170,80],[250,52]]]]){
      c.lineWidth=w;c.beginPath();c.moveTo(...path[0]);c.quadraticCurveTo(...path[1],...path[2]);c.stroke()
    }
    const leaves=(cx,cy,w,h,count)=>{
      for(let i=0;i<count;i++){
        const a=r()*PI*2,d=Math.sqrt(r())
        oval(cx+Math.cos(a)*d*w,cy+Math.sin(a)*d*h,13,7,['#6f9f3c','#8fbc48','#b7d462','#578332'][i%4],r()*PI)
      }
    }
    leaves(110,40,210,95,330);leaves(330,22,130,50,120);leaves(700,30,120,75,150)
    // Bushes in flower under the sill.
    for(let i=0;i<46;i++)oval(r()*W,455+r()*60,26+r()*28,20+r()*20,['#5f8a3c','#75a04a','#4e7633'][i%3])
    for(let i=0;i<13;i++){
      const x=i<8?430+r()*330:r()*240,y=425+r()*70,color=['#f7d3da','#fbeef0','#e9d2ee'][i%3]
      for(let k=0;k<22;k++)oval(x+(r()-.5)*52,y+(r()-.5)*36,8,7,color)
    }
    if(night){
      c.fillStyle='#14204acc';c.fillRect(0,0,W,H)
      oval(640,86,30,30,'#f2f3ff')
      c.fillStyle='#ffd77a';for(const x of [500,572])c.fillRect(x,268,20,22)
      for(let i=0;i<34;i++)oval(280+r()*330,r()*170,2,2,'#fff6d8')
    }
  })
}

function windowPane(scene,lighting){
  const side=group(scene,-5.3,0,0)
  side.rotation.y=PI/2
  const frame=mat('#f7ecd7',.45),y=3.25
  plane(side,gardenView(false),0,y,.06,3.0,2.05)
  lighting.sky=plane(side,gardenView(true),0,y,.062,3.0,2.05)
  lighting.sky.renderOrder=1
  lighting.sky.material.opacity=0
  // The casing with its lintel, then two sashes of six panes.
  for(const s of [-1,1])box(side,frame,s*1.59,y,.14,.18,2.3,.2,.025)
  box(side,frame,0,4.37,.15,3.46,.18,.24,.035);box(side,frame,0,4.49,.18,3.62,.08,.3,.02)
  box(side,frame,0,y,.14,.13,2.08,.16,.02)
  for(const s of [-1,1]){
    const x=s*.77
    for(const e of [-1,1])box(side,frame,x+e*.68,y,.13,.09,2.05,.1,.018)
    for(const e of [-1,1])box(side,frame,x,y+e*.98,.13,1.4,.1,.1,.018)
    box(side,frame,x,y,.12,.045,1.9,.06,.01)
    for(const e of [-1,1])box(side,frame,x,y+e*.33,.12,1.3,.045,.06,.01)
    cyl(side,mat('#8d6a32',.35,.8),s*.14,y-.18,.23,.022,.24,.022,10)
    ball(side,mat('#8d6a32',.35,.8),s*.14,y-.06,.23,.036)
  }
  box(side,frame,0,2.14,.2,3.5,.1,.42,.035);box(side,frame,0,2.04,.16,3.34,.12,.3,.03)
  fern(scene,-5.06,2.18,.3,.85)
}

// A four armed tap handle.
function cross(p,x,y,z,size){
  const g=group(p,x,y,z)
  g.scale.setScalar(size)
  ball(g,brass,0,0,0,.055,.045,.055)
  for(const [w,d] of [[.22,.032],[.032,.22]])box(g,brass,0,0,0,w,.032,d,.014)
  for(const [dx,dz] of [[-.11,0],[.11,0],[0,-.11],[0,.11]])ball(g,brass,dx,0,dz,.03)
  ball(g,porcelain,0,.045,0,.028,.016,.028)
}
function vanity(ctx,surfaces){
  const {scene,props,slots}=ctx
  const x=-.55,g=group(scene,x,0,-3.8)
  shadow(g,0,.008,.3,3.7,2.1,.45)
  for(const sx of [-1,1])for(const sz of [-1,1])box(g,oak,sx*1.35,.17,sz*.48,.16,.34,.16,.03)
  for(const sx of [-1,1])box(g,oak,sx*1.39,.98,0,.14,1.54,1.14,.035)
  box(g,oak,0,.98,-.53,2.8,1.54,.08,.02)
  for(const y of [.28,.99,1.7])box(g,oak,0,y,0,2.8,.09,1.1,.02)
  box(g,porcelain,0,1.82,.04,3.04,.16,1.26,.05)
  // The bowl stands on the top: four walls round a floor.
  box(g,porcelain,0,1.93,.08,1.36,.06,.82,.02)
  for(const s of [-1,1]){
    box(g,porcelain,s*.66,2.03,.08,.12,.22,.86,.05)
    box(g,porcelain,0,2.03,.08+s*.39,1.4,.22,.12,.05)
  }
  cyl(g,brass,0,1.965,.08,.07,.012,.07,16)
  const tap=group(g,0,1.9,-.45)
  cyl(tap,brass,0,.02,0,.06,.04,.072,18)
  tube(tap,[[0,0,0],[0,.34,0],[0,.47,.1],[0,.45,.27],[0,.33,.37]],.034,brass,36)
  cyl(tap,brass,0,.31,.375,.044,.05,.044,14)
  for(const s of [-1,1]){
    cyl(tap,brass,s*.23,.015,0,.045,.03,.055,16)
    cyl(tap,brass,s*.23,.14,0,.027,.24,.034,12)
    cross(tap,s*.23,.28,0,.75)
  }
  // Two drawers that never stand open together.
  for(const [key,y,dest] of [['top',1.345,'b-d1'],['bottom',.635,'b-d2']]){
    const tray=group(g,0,y,0)
    const front=box(tray,oak,0,0,.57,2.62,.6,.09,.025)
    box(tray,oak,0,.02,.62,2.3,.36,.03,.012)
    for(const e of [-1,1]){
      box(tray,oak,0,e*.215,.635,2.42,.05,.04,.018)
      box(tray,oak,e*1.185,0,.635,.05,.48,.04,.018)
    }
    for(const s of [-1,1]){
      cyl(tray,brass,s*.72,0,.65,.075,.03,.075,18).rotation.x=PI/2
      ball(tray,brass,s*.72,0,.7,.082,.082,.06)
      box(tray,oak,s*1.24,-.05,.05,.06,.34,.98,.01)
    }
    box(tray,'#e9dcc4',0,-.22,.05,2.46,.05,.98,.008)
    box(tray,oak,0,-.05,-.43,2.46,.34,.06,.01)
    // Low walls mark the compartments.
    for(const cut of key==='top'?[-.87,-.54,-.2,.1,.54]:[-.71,-.24,.24,.71])box(tray,oak,cut,-.14,.05,.035,.12,.94,.008)
    const slot=flat(slots,tray,dest,0,-.18,.05,2.4,.9,key==='top'?'Расчёски и заколки':'Уход за лицом')
    const prop={kind:'drawer-'+key,name:'Ящик',p:tray,front,slot,exclusive:'vanity',open:false,progress:0,
      move:f=>{tray.position.z=.95*f}}
    slot.shut=()=>!prop.open||prop.progress<1
    props.push(prop)
  }
  surfaces.vanity=g
}

// A horizontal place: a drawer bottom or a spot on the floor.
function flat(slots,p,key,x,y,z,w,d,name){
  const area=group(p,x,y,z)
  const hit=box(area,new T.MeshBasicMaterial({visible:false}),0,.14,0,w,.3,d)
  hit.castShadow=hit.receiveShadow=false
  const glow=box(area,new T.MeshBasicMaterial({transparent:true,opacity:.49,color:'#6bffd1',depthWrite:false}),0,.02,0,w,.02,d)
  glow.visible=false;glow.castShadow=glow.receiveShadow=false
  const tag=group(area,0,.2,0)
  tag.userData.text=name
  const slot={p:area,key,glow,hit,w,h:.4,tag}
  slots.push(slot)
  return slot
}

function toyNet(scene,zone,named){
  const g=group(scene,-2.98,1.0,-1.55)
  g.rotation.y=PI/2
  cyl(g,brass,0,.62,-.04,.035,.14,.035,10).rotation.x=PI/2
  ball(g,brass,0,.62,.04,.055)
  // A white string bag: strands wound both ways round a drop shape.
  const string=new T.MeshStandardMaterial({color:'#f7f3ea',roughness:.9})
  const profile=[[.04,.46],[.2,.24],[.36,-.04],[.42,-.3],[.34,-.48],[.14,-.57],[.02,-.58]]
  const point=(t,angle)=>{
    const s=t*(profile.length-1),i=Math.min(profile.length-2,Math.floor(s)),f=s-i
    const r=profile[i][0]+(profile[i+1][0]-profile[i][0])*f
    return [Math.sin(angle)*r,profile[i][1]+(profile[i+1][1]-profile[i][1])*f,.08+Math.cos(angle)*r*.55]
  }
  for(let k=0;k<11;k++)for(const way of [-1,1]){
    const strand=tube(g,Array.from({length:13},(_,i)=>point(i/12,k*PI*2/11+way*i/12*2.3)),.0075,string,26)
    strand.castShadow=false
    strand.raycast=()=>{}
  }
  for(const t of [.02,.34])tube(g,Array.from({length:25},(_,i)=>point(t,i*PI/12)),.02,string,36).raycast=()=>{}
  tube(g,[[0,.46,.08],[-.07,.55,.05],[0,.64,.04],[.07,.55,.05],[0,.46,.08]],.016,string,30)
  zone(g,'b-net',0,-.1,0,.95,.9,.4)
  named('Сетка на ванне')
}

function shelf(p,x,y,z,w,d){
  box(p,oak,x,y,z,w,.09,d,.025)
  for(const s of [-1,1]){
    box(p,brass,x+s*(w/2-.18),y-.13,z-d/2+.12,.05,.2,.05,.012)
    box(p,brass,x+s*(w/2-.18),y-.07,z-.05,.05,.05,d-.22,.012)
  }
}

function furniture(ctx,surfaces){
  const {scene,zone,slots,props}=ctx
  const named=name=>{
    const slot=slots.at(-1),tag=group(slot.p,0,0,0)
    tag.userData.text=name
    slot.tag=tag
    return slot
  }
  const place=(p,key,x,y,z,w,h,d,name)=>{zone(p,key,x,y,z,w,h,d);return named(name)}
  // Two shelves and a hook in the corner by the bath.
  for(const [key,y,name] of [['b-p1',3.35,'Полка для волос'],['b-p2',2.4,'Средства для ванны']]){
    shelf(scene,-3.55,y,-4.1,1.6,.55)
    place(scene,key,-3.55,y+.4,-4.12,1.55,.7,.5,name)
  }
  for(const x of [-3.15,-3.57]){
    cyl(scene,brass,x,1.98,-4.3,.08,.12,.08,16).rotation.x=PI/2
    ball(scene,brass,x,1.98,-4.2,.06)
  }
  place(scene,'b-loofah',-3.35,1.62,-4.18,.95,.7,.4,'Мочалка и щётка')
  // The hairdryer hangs in a brass loop on an oak plate.
  box(scene,oak,4.45,2.68,-4.37,.36,.5,.06,.02)
  box(scene,brass,4.45,2.62,-4.3,.06,.05,.1,.012)
  ring(scene,brass,4.45,2.62,-4.14,.135,.022).rotation.x=PI/2
  place(scene,'b-dryer',4.45,2.7,-4.18,.8,.8,.45,'Держатель для фена')
  // A low basket for the spare paper.
  const paper=group(scene,4.65,0,.75),plait=wicker(7,2)
  shadow(paper,0,.008,0,1.3,1.3,.4)
  const wall=add(paper,new T.Mesh(new T.CylinderGeometry(.42,.36,.26,32,1,true),plait),0,.13,0)
  wall.castShadow=wall.receiveShadow=true
  cyl(paper,'#c08a4d',0,.03,0,.36,.06,.36,32)
  ring(paper,mat('#b57f45',.8),0,.26,0,.42,.035).rotation.x=PI/2
  place(paper,'b-paper',0,.35,0,.9,.6,.9,'Корзинка для бумаги')

  bathtub(scene,surfaces)
  toyNet(scene,zone,named)
  cabinet(scene)
  const side=group(scene,-5.3,0,0)
  side.rotation.y=PI/2
  place(side,'b-p3',-3.2,1.64,.55,1.5,.86,.8,'Большие полотенца')
  place(side,'b-p4',-3.2,.69,.55,1.5,.86,.8,'Маленькие полотенца')
  place(side,'b-robe',-3.6,3.0,.32,.85,1.45,.35,'Крючок для халата')
  place(side,'b-wet',-2.7,3.0,.32,.8,1.45,.35,'Крючок для полотенца')

  vanity(ctx,surfaces)
  cyl(scene,porcelain,-1.65,2.11,-3.82,.19,.42,.16,26)
  ring(scene,porcelain,-1.65,2.32,-3.82,.185,.018).rotation.x=PI/2
  label(group(scene,-1.65,0,-3.82),'bluesprig',2.11,.188,.34)
  place(scene,'b-cup',-1.65,2.25,-3.82,.5,.6,.45,'Стакан')
  box(scene,oak,.55,1.93,-3.8,1.0,.06,.56,.025)
  place(scene,'b-tray',.55,2.2,-3.8,1.0,.55,.55,'Поднос')
  cyl(scene,brass,1.25,2.45,-4.3,.09,.1,.09,16).rotation.x=PI/2
  ring(scene,brass,1.25,2.2,-4.2,.23,.028)
  place(scene,'b-ring',1.25,1.85,-4.15,.55,.9,.4,'Кольцо')

  // The washing machine under its wooden top.
  const washer=ctx.washer=group(scene,2.5,0,-3.75)
  shadow(washer,0,.008,.2,2.2,2.1,.45)
  box(washer,porcelain,0,.93,0,1.6,1.86,1.24,.08)
  box(washer,oak,0,1.94,0,1.74,.12,1.36,.035)
  const chrome=mat('#c9ced2',.22,.8)
  cyl(washer,porcelain,0,.82,.6,.56,.08,.56,40).rotation.x=PI/2
  // The door itself is hung by the wash.
  ring(washer,chrome,0,.82,.645,.41,.025)
  const drum=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,10,128,128,128)
    g.addColorStop(0,'#59636b');g.addColorStop(.6,'#8e989f');g.addColorStop(1,'#353d43')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    c.fillStyle='#2a3138'
    for(let ring=1;ring<6;ring++)for(let i=0;i<ring*9;i++){const a=i*PI*2/(ring*9);c.beginPath();c.arc(128+Math.cos(a)*ring*20,128+Math.sin(a)*ring*20,3.5,0,PI*2);c.fill()}
    c.strokeStyle='#ffffff90';c.lineWidth=12;c.lineCap='round';c.beginPath();c.arc(128,128,96,3.5,4.6);c.stroke()
  })
  add(washer,new T.Mesh(new T.CircleGeometry(.36,40),new T.MeshStandardMaterial({map:drum,roughness:.15,metalness:.3})),0,.82,.665)
  box(washer,porcelain,-.5,1.62,.655,.38,.2,.02,.008);box(washer,chrome,-.5,1.555,.67,.22,.022,.012,.004)
  box(washer,'#e8e4dc',0,1.62,.63,1.45,.3,.03,.012)
  cyl(washer,mat('#c9ced2',.25,.7),-.05,1.62,.67,.1,.07,.1,20).rotation.x=PI/2
  box(washer,'#2d3a44',.42,1.62,.655,.34,.14,.012,.004)
  for(const [key,y,name] of [['b-p5',3.82,'Полка для мыла'],['b-p6',2.75,'Полка для стирки']]){
    shelf(scene,2.6,y,-4.08,2.1,.62)
    place(scene,key,2.6,y+.36,-4.08,2.05,.66,.55,name)
  }
  // The soap lies in a wicker tray.
  const weave=wicker(5,1),tray=group(scene,2.15,3.94,-4.06)
  for(const [w,d,x,z] of [[1.02,.07,0,.21],[1.02,.07,0,-.21],[.07,.42,.5,0],[.07,.42,-.5,0]])box(tray,weave,x,0,z,w,.2,d,.03)
  box(tray,weave,0,-.085,0,.98,.04,.44,.015)
  tube(tray,[[-.5,.11,-.21],[.5,.11,-.21],[.52,.11,.21],[-.5,.11,.21],[-.52,.11,-.19]],.028,mat('#a9713a',.8),60)

  laundry(ctx)
  bench(scene,place)

  flat(slots,scene,'b-rug',-2.15,.01,.2,1.3,3.6,'Место коврика').quiet=true
  props.push(...ctx.lids)
}

// The open laundry basket and the pedal bin, whose lid lifts.
function laundry(ctx){
  const {scene,zone,slots,lids}=ctx
  for(const [key,x,z,r,h,color,lid,name,kind] of [
    ['b-basket',4.3,-3.7,.55,1.35,'#c08a4d','#b37c40','Корзина для белья','basket'],
    ['b-bin',-3.0,-3.4,.36,1.0,'#efe3c8','#e3d3b0','Ведро','bin']]){
    const g=group(scene,x,0,z)
    if(kind==='basket')ctx.basket=g
    shadow(g,0,.008,0,r*3.4,r*3.4,.45)
    const woven=kind==='basket'&&wicker(7,4)
    const wall=add(g,new T.Mesh(new T.CylinderGeometry(r,r*.84,h,32,1,true),woven||mat(color,.3,0,{side:T.DoubleSide})),0,h/2,0)
    wall.castShadow=wall.receiveShadow=true
    cyl(g,color,0,.04,0,r*.84,.08,r*.84,32)
    if(woven){
      const rope=mat('#b57f45',.8)
      for(const [at,thick] of [[h,.06],[h-.1,.035],[.08,.05]])ring(g,rope,0,at,0,r*(.84+.16*at/h),thick).rotation.x=PI/2
      for(let i=0;i<22;i++){
        const a=i*PI/11
        ball(g,'#c8975a',Math.cos(a)*r*1.01,h+.02,Math.sin(a)*r*1.01,.075,.045,.045).rotation.y=-a+.9
      }
      for(const s of [-1,1])tube(g,[[s*r*.98,h-.12,-.16],[s*(r+.12),h-.02,0],[s*r*.98,h-.12,.16]],.035,rope,16)
    }else{
      ring(g,lid,0,h/2,0,r*.92,.02).rotation.x=PI/2
      ring(g,brass,0,h,0,r,.035).rotation.x=PI/2
    }
    if(kind==='bin')box(g,brass,0,.07,r*.92,.24,.06,.16,.02)
    zone(g,key,0,h*.75,0,r*2.1,h*.9,r*2)
    const slot=slots.at(-1),tag=group(slot.p,0,0,0)
    tag.userData.text=name
    slot.tag=tag
    if(kind==='basket')continue
    // The lid turns about its back edge.
    const hinge=group(g,0,h+.03,-r)
    cyl(hinge,lid,0,.04,r,r*1.04,.09,r*1.04,32)
    ball(hinge,lid,0,.07,r,r*.98,r*.32,r*.98)
    ball(hinge,brass,0,.2,r,.07,.05,.07)
    lids.push({kind:kind+'-lid',lid:true,name:'Крышка',said:['Крышка закрыта','Крышка открыта'],p:hinge,front:g,slot,open:false,progress:0,
      move:f=>{hinge.rotation.x=-f*1.9}})
  }
}

function bench(scene,place){
  const g=group(scene,3.7,0,-1.2)
  shadow(g,0,.008,0,2.5,1.4,.4)
  for(let i=0;i<3;i++)box(g,oak,0,.9,-.25+i*.25,1.66,.13,.22,.04)
  for(const sx of [-1,1])box(g,oak,sx*.88,.9,0,.14,.14,.76,.045)
  for(const sx of [-1,1])for(const sz of [-1,1])box(g,oak,sx*.82,.43,sz*.27,.16,.86,.16,.04)
  for(const sx of [-1,1])box(g,oak,sx*.82,.74,0,.09,.16,.5,.025)
  box(g,oak,0,.74,-.27,1.56,.12,.08,.025)
  place(g,'b-bench',0,.3,.05,1.5,.55,.7,'Под скамейкой')
}

// Two lamps beside the mirror share one glass.
function sconces(ctx){
  const {scene,lighting,props}=ctx
  const shade=new T.MeshStandardMaterial({color:'#ffedc4',emissive:'#ffb347',emissiveIntensity:.28})
  const g=group(scene,0,0,-4.4)
  const globe=new T.SphereGeometry(.24,72,32),at=globe.attributes.position
  for(let i=0;i<at.count;i++){
    const a=Math.atan2(at.getZ(i),at.getX(i)),swell=1+.055*Math.abs(Math.sin(a*7))
    at.setXYZ(i,at.getX(i)*swell,at.getY(i),at.getZ(i)*swell)
  }
  globe.computeVertexNormals()
  for(const x of [-1.72,.62]){
    cyl(g,brass,x,3.72,.05,.14,.07,.14,24).rotation.x=PI/2
    ball(g,brass,x,3.72,.1,.07)
    tube(g,[[x,3.72,.1],[x,3.93,.2],[x,3.94,.36],[x,3.74,.4]],.03,brass)
    add(g,new T.Mesh(globe,shade),x,3.45,.4)
    cyl(g,brass,x,3.69,.4,.09,.09,.14,20)
  }
  const lamp=group(scene,-1.72,3.45,-4.0)
  const light=add(lamp,new T.PointLight(0xffbc62,3,5),1.15,0,.35)
  lighting.lamp={p:lamp,name:'Светильник',kind:'lamp',light,shade}
  props.push(lighting.lamp)
}

// Sun through the leaves; it fades with the evening.
function sunlight(scene,lighting){
  const map=texture(256,256,c=>{
    c.filter='blur(5px)'
    for(let i=0;i<46;i++){
      c.fillStyle='#fff2b8'
      c.beginPath()
      c.ellipse(40+(i*89)%180,30+(i*137)%195,7+i%5*3,4+i%3*3,i,0,PI*2)
      c.fill()
    }
  })
  const light=plane(scene,map,-1.3,.062,1.1,3.6,3.2)
  light.rotation.x=-PI/2
  light.renderOrder=2
  light.raycast=()=>{}
  light.material.blending=T.AdditiveBlending
  light.onBeforeRender=()=>{light.material.opacity=.16*(1-lighting.sky.material.opacity)}
}

export function buildBathroom(ctx){
  const {scene,lighting}=ctx
  const surfaces={}
  ctx.lids=[]
  shell(scene)
  windowPane(scene,lighting)
  sconces(ctx)
  furniture(ctx,surfaces)
  sunlight(scene,lighting)
  bathItems(scene,ctx.items,spots)
  createBathWork(ctx,surfaces,anchors,spots)
}
