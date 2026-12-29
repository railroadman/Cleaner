// The poultry house: hens, geese and turkeys side by side, an aisle in front and their run behind.
import * as T from 'three'
import {group,box,cyl,ball,ring,shadow,plane,texture,add,paint,PI} from './models.js'
import {bake} from './yard.js'
import {createDwellers} from './poultryLife.js'
import {buildItems,RAMP} from './poultryItems.js'
import {buildDrawers} from './poultryDrawers.js'
import {buildEggs} from './poultryEggs.js'
import {buildWork} from './poultryWork.js'

export const red=['#b4453a','#bd4f41','#a83e35','#c25646'],oak=['#d9a767','#cf9b5b','#e0b074']
export const timber='#8a5a36',cut='#f3dcae',iron='#454b50',brass='#e6ae3c',steel='#98a4aa',straw=['#eec24f','#dfae3a','#f6d573','#c99a30']
const shade='#6b4128',stones=['#a8a29a','#8f8a84','#bbb4a8','#9c968e']
// Half the floor and the wall height; the sections are five wide, the aisle is in front of their fences.
const X=7.5,Z=4.5,WALL=3,FRONT=1.5
export const CENTRES=[-5,0,5]
export const POOL={x:0,z:-.75,a:1.7,b:1.15,water:.22}
// The window and the back door of each section, and which way its door slides.
const WINDOWS=[-3.7,-.4,3.8],DOORS=[-5.6,1.6,5.9],SLIDE=[-1,1,1],LATCH=[.95,-.95,.95]
const DOOR={w:1.4,h:1.75},PANE={w:1.3,low:1.5,high:2.5}

let seed=77
const rand=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}

// The furniture of the aisle, as [left,right,back edge]; all of it stands against the front.
const SOLID=[[-7.5,-5.25,3.55],[-5.05,-4.1,3.65],[-4.1,-3.1,3.55],[-2.9,-2.6,3.65],[-2.3,2.3,2.9],[2.35,3.15,3.05],[3.2,4,3.6],[4.2,5.8,3.85],[5.3,7.35,3.6]]
export const poultryFits=(x,z,r)=>x>-X+r&&x<X-r&&z<Z-r&&z>FRONT+r&&!SOLID.some(([a,b,back])=>x>a-r&&x<b+r&&z>back-r)

// Upright boards from x0 to x1, standing on the floor; `holes` are [left,right,bottom,top].
function boards(p,colors,x0,x1,z,h,holes=[],d=.12){
  const n=Math.max(1,Math.round((x1-x0)/.34)),step=(x1-x0)/n
  for(let i=0;i<n;i++){
    const a=x0+i*step,b=a+step
    // Cut the board at the edges of every hole it crosses.
    const cuts=[...new Set([a,b,...holes.flatMap(h=>[h[0],h[1]]).filter(x=>x>a&&x<b)])].sort((u,v)=>u-v)
    for(let k=1;k<cuts.length;k++){
      const l=cuts[k-1],r=cuts[k],gaps=holes.filter(h=>h[0]<r-.001&&h[1]>l+.001).sort((u,v)=>u[2]-v[2])
      let y=0
      for(const [,,low,high] of [...gaps,[0,0,h,h]]){
        if(low>y+.01)box(p,colors[i*5%colors.length],(l+r)/2,(y+low)/2,z,r-l-(cuts.length>2?.004:.022),low-y,d,.012)
        y=Math.max(y,high)
      }
    }
  }
}
// Bent stalks of straw: four lengths, three bends of each.
const V=(x,y,z)=>new T.Vector3(x,y,z)
const STALKS=[.14,.21,.29,.37].map(l=>[-.13,.05,.15].map(bend=>
  new T.TubeGeometry(new T.QuadraticBezierCurve3(V(-l/2,0,0),V(0,0,bend*l*2),V(l/2,0,0)),5,.0095,4)))
function stalk(p,color,x,y,z,size,turn,tilt=0){
  const m=add(p,new T.Mesh(STALKS[size][Math.floor(rand(0,3))],paint(color)),x,y,z)
  m.rotation.set(0,turn,tilt)
  m.castShadow=m.receiveShadow=true
}
// Stalks that fell together, fanned from one spot.
function tuft(p,x,y,z,n,size){
  const turn=rand(0,PI*2),tone=Math.floor(rand(0,4))
  for(let i=0;i<n;i++)stalk(p,straw[(tone+(i>n/2))%4],x+rand(-.06,.06),y+i*.0025,z+rand(-.06,.06),size-i%2,turn+rand(-.65,.65),rand(-.09,.09))
}
// Tufts spread evenly over a w by d patch: one in every cell of a grid.
function strewn(p,x,z,w,d,y,cols,rows,n=7,size=2){
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
    tuft(p,x+w*((i+rand(.15,.85))/cols-.5),y+rand(0,.008),z+d*((j+rand(.15,.85))/rows-.5),n,size)
}
// A board cut to a curved outline, `thick` across and centred on its own plane.
export function slab(p,color,outline,x,y,z,thick,turn=0){
  const shape=new T.Shape()
  outline(shape)
  const bevel=Math.min(.01,thick/4)
  const g=new T.ExtrudeGeometry(shape,{depth:thick-bevel*2,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:16})
  g.translate(0,0,bevel-thick/2)
  const m=add(p,new T.Mesh(g,paint(color)),x,y,z)
  m.rotation.y=turn
  m.castShadow=m.receiveShadow=true
  return m
}
// The sign of a section on a round-cornered board: sun, wave, oak leaf.
export function emblem(p,k,x,y,z,size){
  const map=texture(128,128,c=>{
    c.fillStyle='#7a4a2e';c.beginPath();c.roundRect(0,0,128,128,24);c.fill()
    c.fillStyle='#fff3d6';c.beginPath();c.roundRect(8,8,112,112,18);c.fill()
    c.translate(64,64);c.lineCap=c.lineJoin='round'
    if(k===0){
      c.fillStyle=c.strokeStyle='#eda51e';c.lineWidth=9
      c.beginPath();c.arc(0,0,23,0,PI*2);c.fill()
      for(let i=0;i<8;i++){c.rotate(PI/4);c.beginPath();c.moveTo(0,-33);c.lineTo(0,-45);c.stroke()}
    }else if(k===1){
      c.strokeStyle='#2f7fbe';c.lineWidth=12
      for(const dy of [-17,11]){c.beginPath();c.moveTo(-42,dy+8);c.bezierCurveTo(-18,dy-30,2,dy+32,42,dy-4);c.stroke()}
    }else if(k===2){
      c.rotate(.6);c.fillStyle='#4f8f3a'
      c.beginPath();c.moveTo(0,-46)
      for(const [x,y] of [[24,-34],[13,-22],[34,-8],[18,2],[30,20],[6,26],[0,38],[-6,26],[-30,20],[-18,2],[-34,-8],[-13,-22],[-24,-34]])c.lineTo(x,y)
      c.closePath();c.fill()
      c.strokeStyle='#e9f3d8';c.lineWidth=5;c.beginPath();c.moveTo(0,-34);c.lineTo(0,34);c.stroke()
    }else{
      c.fillStyle='#c9604f';c.beginPath();c.moveTo(-44,-2);c.lineTo(0,-42);c.lineTo(44,-2);c.closePath();c.fill()
      c.fillStyle='#8a5a36';c.fillRect(-28,-4,56,42)
      c.fillStyle='#fff3d6';c.fillRect(-9,12,18,26)
    }
  })
  const sign=plane(p,map,x,y,z,size,size,true)
  return sign
}

function ground(scene,still){
  const lit=map=>new T.MeshStandardMaterial({map,roughness:.95})
  const blot=texture(768,640,c=>{
    c.filter='blur(24px)';c.fillStyle='#76390f59';c.fillRect(76,69,616,506)
  })
  plane(scene,blot,0,-.6,-1.6,2*X+3.4,2*Z+6.6).rotation.x=-PI/2
  // Packed earth under the straw of the hens and the turkeys.
  const earth=lit(texture(512,612,(c,w,h)=>{
    c.fillStyle='#cda056';c.fillRect(0,0,w,h)
    c.filter='blur(18px)'
    for(let i=0;i<70;i++){
      c.fillStyle=['#dcb266','#bd8f47','#d6a94f'][i%3]
      c.beginPath();c.ellipse(rand(0,w),rand(0,h),rand(24,60),rand(18,44),rand(0,PI),0,PI*2);c.fill()
    }
    c.filter='none';c.lineCap='round'
    for(let i=0;i<900;i++){
      c.strokeStyle=['#ecca74aa','#dfb558aa','#a97c3566'][i%3];c.lineWidth=rand(2,3)
      const x=rand(0,w),y=rand(0,h),a=rand(0,PI),l=rand(10,24)
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.4)*l*.6,y+Math.sin(a+.4)*l*.6,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()
    }
  }))
  for(const x of [CENTRES[0],CENTRES[2]])box(scene,earth,x,-.05,(FRONT-Z)/2,5,.1,Z+FRONT).castShadow=false
  // Grey tiles round the pool.
  box(scene,lit(texture(500,600,(c,w,h)=>{
    c.fillStyle='#8d8a84';c.fillRect(0,0,w,h)
    for(let i=0;i<7;i++)for(let j=0;j<9;j++){
      c.fillStyle=['#bdb9b0','#b3afa7','#c5c1b7','#aeaaa3'][(i*3+j*5)%4]
      c.beginPath();c.roundRect(i*72-(j%2)*36+2,j*68+2,68,64,6);c.fill()
    }
  })),0,-.05,(FRONT-Z)/2,5,.1,Z+FRONT).castShadow=false
  // Boards of the aisle.
  for(let i=0;i<9;i++)box(still,['#b97f4b','#c48a54','#ae7443'][i*5%3],0,-.05,FRONT+.17+i*.333,2*X,.1,.32,.012)
  // Grass behind, worn where the birds come out.
  box(scene,lit(texture(1500,420,(c,w,h)=>{
    c.fillStyle='#8fbf55';c.fillRect(0,0,w,h)
    c.filter='blur(16px)';c.fillStyle='#b9a05f'
    for(const x of DOORS){c.beginPath();c.ellipse((x+X)*100,h,110,90,0,0,PI*2);c.fill()}
    c.filter='none'
    for(let i=0;i<9000;i++){
      c.fillStyle=['#6f9f3c55','#a9d36a50','#5c8a3444','#d8b67a30'][i%4]
      c.fillRect(rand(0,w),rand(0,h),rand(2,4),rand(4,11))
    }
  })),0,-.06,-Z-2.1,2*X,.1,4.2).castShadow=false
  box(still,'#8a5a36',0,-.34,(Z-Z)/2,2*X+.1,.46,2*Z+.1)
  box(still,'#7d5f43',0,-.34,-Z-2.1,2*X+.1,.46,4.2)
  // The stone foot along the front.
  for(let i=0;i<24;i++)box(still,stones[i*3%4],-X+.31+i*.625,-.42,Z+.08,.6,.3,.2,.03)
  // Loose tufts over the floor and a deeper drift along the back wall.
  for(const x of [CENTRES[0],CENTRES[2]]){
    strewn(still,x,(FRONT-Z)/2,4.6,5.6,.01,4,6)
    strewn(still,x,-Z+.3,4.6,.35,.02,14,2,6,1)
  }
}

// The red back wall of one section with its window, shutters and the hole of the door. It fades as a whole.
function backWall({scene,props},k){
  const solid=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.85,transparent:true})
  const skin=solid(),cx=CENTRES[k],wx=WINDOWS[k],dx=DOORS[k]
  const wall=group(scene,0,0,0)
  const hole=[wx-PANE.w/2,wx+PANE.w/2,PANE.low,PANE.high],way=[dx-DOOR.w/2,dx+DOOR.w/2,0,DOOR.h]
  boards(wall,red,cx-2.5,cx+2.5,-Z-.06,WALL,[hole,way])
  // Trim round the window and the door, the beam on top and the braces.
  for(const [x,y,w,h] of [[wx,PANE.low-.05,PANE.w+.24,.1],[wx,PANE.high+.05,PANE.w+.2,.1],
    [dx,DOOR.h+.06,DOOR.w+.22,.12],[cx,WALL+.02,5.02,.14]])box(wall,y>2.9?timber:cut,x,y,-Z,w,h,.14,.02)
  for(const [x,w,y,h] of [[wx-PANE.w/2-.05,.1,2,1],[wx+PANE.w/2+.05,.1,2,1],
    [dx-DOOR.w/2-.06,.12,DOOR.h/2,DOOR.h],[dx+DOOR.w/2+.06,.12,DOOR.h/2,DOOR.h]])box(wall,cut,x,y,-Z,w,h,.14,.02)
  for(const y of [1.5+1/3,1.5+2/3])box(wall,cut,wx,y,-Z-.04,PANE.w,.05,.05)
  for(const s of [-1,0,1])box(wall,cut,wx+s*PANE.w/4,2,-Z-.04,.05,1,.05)
  for(const s of [-1,1])box(wall,timber,cx+s*2.08,2.45,-Z+.04,.12,1.05,.08,.015).rotation.z=s*PI/4
  bake(wall,skin)
  // Two shutters inside, hinged at the jambs.
  const shutters=group(scene,0,0,0),leaves=[-1,1].map(s=>{
    const hinge=group(shutters,wx+s*PANE.w/2,2,-Z+.09),leaf=group(hinge,0,0,0)
    for(let i=0;i<3;i++)box(leaf,['#7fa66a','#8bb375','#72995f'][i],-s*(.11+i*.215),0,0,.205,1,.05,.012)
    for(const y of [-.3,.3])box(leaf,'#5d7f4d',-s*.325,y,.035,.6,.08,.02)
    ball(leaf,brass,-s*.58,0,.05,.035)
    bake(leaf,skin)
    return {hinge,s}
  })
  props.push({p:shutters,kind:'shutter'+k,name:'Ставни',said:['Ставни закрыты','Ставни открыты'],open:false,progress:0,
    front:leaves[0].hinge,move:t=>{for(const {hinge,s} of leaves)hinge.rotation.y=s*t*PI*.86}})
  // The sliding door, outside the wall.
  const door=group(scene,dx,0,-Z-.17)
  boards(door,oak,-DOOR.w/2-.05,DOOR.w/2+.05,0,DOOR.h+.05,[],.07)
  for(const y of [.2,DOOR.h-.2])box(door,timber,0,y,.05,DOOR.w,.14,.04,.012)
  box(door,timber,0,DOOR.h/2,.045,.12,Math.hypot(DOOR.w-.2,DOOR.h-.5),.04,.012).rotation.z=Math.atan2(DOOR.w-.2,DOOR.h-.5)
  bake(door,skin)
  // The brass latch beside it: the bolt slides towards the door.
  const side=Math.sign(LATCH[k]),latch=group(scene,dx+LATCH[k],.95,-Z+.1),bolt=group(latch,0,0,.06)
  box(latch,'#b98428',0,0,0,.36,.26,.05,.02)
  cyl(bolt,brass,-side*.14,0,0,.045,.52,.045,14).rotation.z=PI/2
  ball(bolt,'#f6cf6d',side*.1,-.02,.07,.07)
  // A board over the latch, its sign turned to the wall until the section is done.
  const board=group(scene,dx+LATCH[k],1.42,-Z+.13)
  box(board,timber,0,0,0,.44,.44,.05,.015)
  emblem(board,k,0,0,.032,.38)
  board.rotation.y=PI
  return {skin,shutters,door,x:dx,slide:SLIDE[k],latch,bolt,side,board}
}

function sides(still,landscape,scene){
  for(const s of [-1,1]){
    const x=s*(X+.08)
    // Tall at the back, stepping down towards the front.
    for(const [z0,z1,h] of [[-Z-.12,-1,WALL],[-1,FRONT,1.9],[FRONT,Z,.85]]){
      const run=group(still,x,0,(z0+z1)/2)
      run.rotation.y=PI/2
      boards(run,red,-(z1-z0)/2,(z1-z0)/2,0,h,[],.16)
      box(run,cut,0,h+.04,0,z1-z0+.04,.09,.26,.02)
    }
    for(const [z,h] of [[-Z-.06,WALL+.25],[-1,WALL+.15],[FRONT,2.05],[Z,1.05]])box(still,timber,x,h/2,z,.3,h,.3,.03)
  }
  const pane=group(scene,X-.02,0,0)
  pane.rotation.y=-PI/2
  landscape(pane,-2.8,1.9,.04,1,.8,true)
}

// A front fence with a gate in the middle, as one group so that it can sink while its section is looked at.
function fence(scene,k){
  const rails=group(scene,0,0,0),cx=CENTRES[k]
  const post=x=>{box(rails,oak[1],x,.42,FRONT,.17,.84,.17,.025);box(rails,cut,x,.855,FRONT,.13,.03,.13,.008)}
  for(const s of [-1,1]){
    post(cx+s*2.42);post(cx+s*.66)
    for(const y of [.32,.66])box(rails,oak[2],cx+s*1.54,y,FRONT,1.7,.11,.07,.015)
  }
  for(const y of [.24,.46,.68])box(rails,oak[0],cx,y,FRONT,1.12,.1,.05,.012)
  for(const s of [-1,0,1])box(rails,oak[0],cx+s*.5,.46,FRONT+.01,.09,.62,.05,.012)
  bake(rails)
  // The sign stands on its own stake beside the gate: it stays when the rails sink.
  box(scene,timber,cx-.66,.98,FRONT+.04,.09,.3,.06,.012)
  return {rails,sign:emblem(scene,k,cx-.66,1.32,FRONT+.1,.55)}
}

// A low post with a flat top, for the small figures.
function post(still,x,z,h){
  box(still,timber,x,h/2,z,.11,h,.11,.015)
  box(still,cut,x,h+.012,z,.17,.025,.17,.008)
}
function nest(scene,still,k,x,z,w,d,base){
  const g=group(still,x,base,z),half=w/2,deep=d/2
  box(g,shade,0,.03,0,w,.06,d,.012)
  // The back and the front rise in an arch; a light moulding follows each edge.
  for(const [at,side,peak,color] of [[-deep,.42,.64,oak[1]],[deep,.24,.37,oak[0]]]){
    const top=2*peak-side
    slab(g,color,s=>{
      s.moveTo(-half,0);s.lineTo(half,0);s.lineTo(half,side);s.quadraticCurveTo(0,top,-half,side)
    },0,0,at,.08)
    slab(g,cut,s=>{
      s.moveTo(-half,side-.035);s.quadraticCurveTo(0,top-.035,half,side-.035)
      s.lineTo(half,side+.015);s.quadraticCurveTo(0,top+.015,-half,side+.015)
    },0,0,at,.105)
  }
  // The sides sweep down from the back to the front.
  for(const a of [-1,1]){
    slab(g,oak[2],s=>{
      s.moveTo(-deep,0);s.lineTo(deep,0);s.lineTo(deep,.23);s.bezierCurveTo(deep*.2,.23,-deep*.1,.44,-deep,.44)
    },a*half,0,0,.08,-PI/2)
    slab(g,cut,s=>{
      s.moveTo(deep,.19);s.bezierCurveTo(deep*.2,.19,-deep*.1,.4,-deep,.4)
      s.lineTo(-deep,.455);s.bezierCurveTo(-deep*.1,.455,deep*.2,.245,deep,.245)
    },a*half,0,0,.105,-PI/2)
    for(const [at,h] of [[-deep,.48],[deep,.28]]){
      cyl(g,timber,a*half,h/2,at,.058,h,.066,16)
      ball(g,cut,a*half,h+.035,at,.072,.06,.072)
    }
  }
  // Straw wound into a ring, with shorter bits pressed down in the middle.
  const rx=half-.17,rz=deep-.17
  for(let i=0;i<130;i++){
    const a=rand(0,PI*2),r=rand(.72,1.08)
    stalk(g,straw[i%4],Math.cos(a)*rx*r,.075+rand(0,.06),Math.sin(a)*rz*r,2-i%2,Math.atan2(-rz*Math.cos(a),-rx*Math.sin(a))+rand(-.2,.2),rand(-.12,.12))
  }
  strewn(g,0,0,rx*1.4,rz*1.4,.062,4,3,5,1)
  emblem(scene,k,x,base+.155,z+deep+.048,.23)
}

function chickens(scene,still){
  nest(scene,still,0,-3.7,-3.85,1.24,.96,0)
  // The perch on two posts, the ladder to its right end and the tray under it.
  for(const x of [-7.05,-5.35]){box(still,timber,x,.5,-1.6,.14,1,.14,.02);box(still,shade,x,.04,-1.6,.34,.08,.6,.02)}
  cyl(still,oak[0],-6.2,.96,-1.6,.075,1.9,.075,12).rotation.z=PI/2
  const foot=new T.Vector3(-4.95,0,-.72),top=new T.Vector3(-5.4,1.02,-1.52),run=top.clone().sub(foot)
  const along=run.clone().normalize(),across=new T.Vector3(0,1,0).cross(along).normalize()
  for(const s of [-1,1]){
    const rail=box(still,timber,0,0,0,.07,run.length()+.1,.07,.012)
    rail.position.copy(foot).addScaledVector(run,.5).addScaledVector(across,s*.2)
    rail.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),along)
  }
  // The lowest rung is missing: the short step goes there.
  for(const t of [.66,.95]){
    const rung=box(still,oak[2],0,0,0,.48,.05,.14,.012)
    rung.position.copy(foot).addScaledVector(run,t)
    rung.rotation.y=Math.atan2(across.x,across.z)+PI/2
  }
  // The tray slides, so it is a mesh of its own.
  const tray=group(scene,-6.2,.05,-1.6)
  box(tray,steel,0,0,0,1.55,.07,.72,.02)
  box(tray,'#c3cdd1',0,.045,0,1.45,.02,.62)
  for(const [x,z,w,d] of [[0,-.34,1.55,.04],[0,.34,1.55,.04],[-.755,0,.04,.72],[.755,0,.04,.72]])box(tray,steel,x,.065,z,w,.05,d,.012)
  box(tray,brass,0,.02,.39,.28,.05,.05,.012)
  bake(tray)
  // The sand bath in the front corner.
  for(const [x,z,w,d] of [[-6.55,-.45,1.3,.1],[-6.55,.4,1.3,.1],[-7.15,-.03,.1,.9],[-5.95,-.03,.1,.9]])box(still,oak[1],x,.11,z,w,.22,d,.02)
  box(still,'#e4d3a8',-6.55,.07,-.03,1.15,.1,.78)
  // The stand of the drinker on the left wall, the shelf under the window and the pegs of the awning.
  box(still,timber,-7.41,.46,-2.4,.05,.62,.34,.012)
  box(still,oak[1],-3.7,1.3,-4.34,1.05,.06,.24,.012)
  for(const x of [-4.25,-3.15])box(still,timber,x,.9,-4.4,.06,.06,.2,.012)
  // The swing hangs in a frame left of the perch, the cob on a post of its own.
  for(const x of [-7.3,-6.4])box(still,timber,x,.63,-2.95,.08,1.26,.08,.012)
  box(still,timber,-6.85,1.27,-2.95,.98,.08,.08,.012)
  box(still,timber,-7.18,.6,-3.85,.09,1.2,.09,.012)
  box(still,brass,-7.07,1.18,-3.8,.22,.03,.03,.008)
  post(still,-4.34,1.62,.94)
  return tray
}

function geese(scene,still){
  box(still,oak[1],-.4,.06,-3.7,2.02,.12,1.54,.03)
  nest(scene,still,1,-.4,-3.75,1.66,1.28,.11)
  const {x,z,a,b,water}=POOL
  const disc=(color,y,sx,sz,opacity=1)=>{
    const m=add(scene,new T.Mesh(new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color,roughness:.25,transparent:opacity<1,opacity,depthWrite:opacity===1})),x,y,z)
    m.rotation.x=-PI/2
    m.scale.set(sx,sz,1)
    m.receiveShadow=true
    return m
  }
  const bed=disc('#5b97ab',.012,a-.12,b-.12)
  const surface=disc('#5cc4e6',water,a-.14,b-.14,.62)
  // The stone rim.
  const n=28
  for(let i=0;i<n;i++){
    const t=i/n*PI*2,px=Math.sin(t)*(a-.02),pz=Math.cos(t)*(b-.02)
    const stone=box(still,stones[i*3%4],x+px,.15,z+pz,.37,.3,.24,.05)
    stone.rotation.y=Math.atan2(Math.sin(t)/a,Math.cos(t)/b)
  }
  // The ramp over the rim.
  const low=new T.Vector3(...RAMP.low),high=new T.Vector3(...RAMP.high),run=high.clone().sub(low)
  const ramp=group(still,...low.clone().add(high).multiplyScalar(.5).toArray())
  ramp.lookAt(ramp.position.clone().add(run))
  box(ramp,oak[0],0,0,0,.72,.05,run.length()+.12,.015)
  for(let i=-2;i<=2;i++)box(ramp,timber,0,.035,i*.2,.68,.025,.05,.008)
  // The tap on the right.
  cyl(still,steel,2.22,.42,-1.75,.05,.84,.05,12)
  // The pipe from the post out over the pool.
  const from=new T.Vector3(2.22,.82,-1.75),reach=new T.Vector3(1.35,.82,-1.25).sub(from)
  const pipe=cyl(still,steel,0,0,0,.04,reach.length(),.04,10)
  pipe.position.copy(from).addScaledVector(reach,.5)
  pipe.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),reach.clone().normalize())
  // The stones under the trough, the ring of the basin, the hooks of the basket and the post of the head.
  for(const z of [-1.62,-2.38])box(still,stones[1],-2.2,.06,z,.42,.12,.2,.03)
  ring(still,steel,1.25,.02,-2.35,.33,.025).rotation.x=PI/2
  for(const z of [-2.29,-1.71])box(still,brass,-2.4,.82,z,.1,.03,.03,.008)
  // The buoy by which the boat floats.
  const buoy=group(scene,-1.28,water,-.45)
  ball(buoy,'#2f7fbe',0,.03,0,.085,.07,.085)
  cyl(buoy,'#fbf6ea',0,.12,0,.012,.1,.012,8)
  bake(buoy)
  post(still,.66,1.62,.99)
  return {surface,bed,buoy}
}

function turkeys(scene,still){
  nest(scene,still,2,3.8,-3.75,1.76,1.42,0)
  // The wide flat beam, the tray under it, the straw bed behind and the stake for greens.
  box(still,oak[0],5.9,.6,-1.1,1.95,.1,.55,.025)
  for(const s of [-1,1]){box(still,timber,5.9+s*.8,.28,-1.1,.18,.56,.3,.02);box(still,shade,5.9+s*.8,.035,-1.1,.34,.07,.62,.02)}
  // The tray slides, so it is a mesh of its own.
  const tray=group(scene,5.9,.04,-1.1)
  box(tray,steel,0,0,0,1.3,.06,.68,.02)
  box(tray,'#c3cdd1',0,.04,0,1.2,.02,.58)
  for(const [x,z,w,d] of [[0,-.32,1.3,.04],[0,.32,1.3,.04],[-.63,0,.04,.68],[.63,0,.04,.68]])box(tray,steel,x,.058,z,w,.045,d,.012)
  box(tray,brass,0,.02,.37,.28,.045,.05,.012)
  bake(tray)
  // The straw bed in its frame, far enough back to be seen over the beam.
  for(const [x,z,w,d] of [[6.2,-3.28,1.55,.08],[6.2,-2.32,1.55,.08],[5.45,-2.8,.08,.96],[6.95,-2.8,.08,.96]])box(still,oak[2],x,.07,z,w,.14,d,.02)
  strewn(still,6.2,-2.8,1.3,.74,.035,5,3,9,2)
  strewn(still,6.2,-2.8,1.1,.6,.09,4,2,6,2)
  box(still,timber,6.95,.45,.85,.14,.9,.14,.02)
  box(still,oak[2],6.95,.92,.85,.3,.1,.3,.02)
  // The base of the green feeder, the cutouts of the bowls, the mount of the tank and the mineral stand.
  box(still,oak[1],7.08,.012,-1.95,.52,.02,.48,.006)
  for(const x of [5.4,5.8])box(still,shade,x,.008,1.05,.34,.012,.34,.004)
  box(still,timber,5.6,.3,.42,.12,.6,.06,.012)
  box(still,stones[2],7.1,.06,-.4,.4,.12,.32,.04)
  // The holder of the millet, the curtain rail and the post of the hanging ball.
  box(still,timber,7.41,.83,-.4,.08,.12,.68,.012)
  cyl(still,brass,3.2,1.45,-4.36,.02,.75,.02,8).rotation.z=PI/2
  box(still,timber,7.33,.55,-2.8,.08,1.1,.08,.012)
  box(still,brass,7.27,1,-2.8,.14,.03,.03,.008)
  post(still,5.66,1.62,1.02)
  return tray
}

// Low furniture of the aisle; the table holds three trays for the eggs.
function aisle(scene,still){
  const rack=group(still,-6.3,0,3.95)
  for(const s of [-1,1])box(rack,timber,s*.95,.62,0,.12,1.24,.7,.02)
  for(const y of [.18,.66,1.18])box(rack,oak[0],0,y,0,2,.08,.72,.015)
  // One bale of the store, and the pallet for the spare one beside it.
  const bale=group(still,-4.6,.22,3.95)
  bale.rotation.y=.05
  box(bale,'#e2b84f',0,0,0,.92,.44,.56,.05)
  for(const s of [-1,1])box(bale,'#b5653a',s*.22,0,0,.025,.455,.575,.008)
  strewn(bale,0,0,.8,.48,.225,4,2,4,1)
  for(let i=0;i<4;i++)box(still,oak[i%3],-3.93+i*.22,.095,3.95,.2,.04,.66,.008)
  for(const z of [3.67,3.95,4.23])box(still,timber,-3.6,.038,z,.9,.075,.08,.008)
  const table=group(still,0,0,3.4)
  box(table,oak[2],0,.82,0,4.5,.1,.95,.025)
  box(table,oak[1],0,.14,0,4.3,.07,.85,.015)
  for(const x of [-2.12,-.55,.55,2.12])box(table,timber,x,.4,0,.13,.8,.82,.02)
  for(const [i,x] of [-1.45,0,1.45].entries()){
    box(table,'#c9a878',x,.9,.02,1.02,.07,.55,.025)
    for(const cup of i===1?[0]:[-.3,0,.3])ball(table,'#a98457',x+cup,.935,.02,i===1?.17:.11,.012,i===1?.2:.13)
    emblem(scene,i,x,.82,3.89,.16)
  }
  // The pencil case, the slanted stand of the journal and the little shelf of the hourglass.
  box(table,timber,-.72,.885,.02,.44,.04,.52,.012)
  box(table,cut,-.72,.91,.02,.015,.02,.5)
  box(table,oak[0],2.12,.9,.12,.34,.03,.44,.008).rotation.x=.25
  for(const x of [1.98,2.26])box(table,timber,x,1,-.4,.03,.3,.03,.006)
  box(table,oak[0],2.12,1.16,-.32,.34,.03,.24,.008)
  // The axle of the sacking and the pin of the twine across the niche.
  cyl(table,iron,0,.56,.42,.018,1.05,.018,8).rotation.z=PI/2
  cyl(table,iron,.34,.56,.44,.018,.16,.018,8).rotation.x=PI/2
  const bin=group(still,3.6,0,4)
  cyl(bin,'#5f7a52',0,.36,0,.34,.72,.28,20)
  cyl(bin,'#253020',0,.72,0,.31,.02,.31,20)
  // The lid opens on a hinge at its back and shuts by itself.
  const lid=group(scene,3.6,.76,3.63)
  cyl(lid,'#4b6141',0,0,.37,.37,.09,.37,20)
  ball(lid,brass,0,.07,.37,.06)
  // Its underside and the hinge show while it stands open.
  cyl(lid,'#6f8a5e',0,-.05,.37,.3,.02,.3,20)
  cyl(lid,'#3f5236',0,-.065,.37,.09,.02,.09,16)
  box(lid,iron,0,-.02,.03,.24,.07,.11,.02)
  bake(lid)
  const mouth=group(scene,3.6,.84,4)
  const stand=group(still,5,0,4)
  for(const s of [-1,1])box(stand,timber,s*.7,.5,0,.1,1,.1,.02)
  for(const y of [.55,.95])box(stand,oak[1],0,y,0,1.5,.09,.08,.015)
  const closet=group(still,6.65,0,3.95)
  box(closet,timber,0,.62,-.3,1.3,1.24,.07,.02)
  for(const s of [-1,1])box(closet,oak[0],s*.65,.62,0,.09,1.24,.68,.02)
  for(const y of [.1,.66,1.24])box(closet,oak[1],0,y,0,1.36,.08,.7,.015)
  // Ribs for the boots; the left door, which hangs by one hinge until mended, is built with the repairs.
  for(let i=0;i<6;i++)box(closet,timber,-.3+i*.12,.15,.08,.04,.02,.5,.004)
  for(const [x,w,d] of [[-6.3,2.4,1],[-4.1,2.2,1.1],[0,5,1.3],[3.6,1,.9],[5,1.8,.7],[6.65,1.8,1.1]])shadow(scene,x,.012,3.95,w,d,.28)
  return {lid,mouth}
}

// The run behind the house.
function paddock(still){
  const rail=(x0,z0,x1,z1)=>{
    const length=Math.hypot(x1-x0,z1-z0),n=Math.round(length/1.25)
    for(let i=0;i<=n;i++)box(still,oak[i%3],x0+(x1-x0)*i/n,.45,z0+(z1-z0)*i/n,.13,.9,.13,.02)
    for(const y of [.34,.7])box(still,oak[2],(x0+x1)/2,y,(z0+z1)/2,length,.1,.05,.012).rotation.y=x0===x1?PI/2:0
  }
  rail(-X+.08,-8.55,X-.08,-8.55)
  for(const x of [-X+.08,-2.5,2.5,X-.08])rail(x,-8.55,x,-4.8)
  for(let i=0;i<90;i++){
    const x=rand(-X+.2,X-.2),z=rand(-8.45,-4.8)
    if(DOORS.some(a=>Math.abs(x-a)<1)&&z>-6.6)continue
    ball(still,i%2?'#6fae47':'#a4d65f',x,.03,z,.05,rand(.08,.17),.05)
  }
}

function lantern({scene,lighting,props}){
  const p=group(scene,-2.75,0,3.85)
  const glow=new T.MeshStandardMaterial({color:'#ffe2a0',emissive:'#ffb347',emissiveIntensity:.28})
  cyl(p,iron,0,.6,0,.035,1.2,.05,8)
  cyl(p,iron,0,1.22,0,.14,.05,.14,16);cyl(p,glow,0,1.39,0,.1,.28,.1,16);cyl(p,iron,0,1.57,0,.04,.1,.17,16)
  for(let i=0;i<4;i++)cyl(p,iron,Math.cos(i*PI/2)*.12,1.39,Math.sin(i*PI/2)*.12,.01,.3,.01,6)
  const light=add(p,new T.PointLight(0xffbc62,3,7),0,1.4,.2)
  lighting.lamp={p,name:'Фонарь',kind:'lamp',light,shade:glow}
  props.push(lighting.lamp)
}

export function buildPoultry(ctx){
  const {scene,lighting,landscape}=ctx,still=group(scene,0,0,0)
  ground(scene,still)
  const walls=CENTRES.map((_,k)=>backWall(ctx,k))
  sides(still,landscape,scene)
  const fences=CENTRES.map((_,k)=>fence(scene,k))
  // The partitions between the sections and the posts where they meet the back wall.
  for(const x of [-2.5,2.5]){
    for(let i=0;i<=5;i++)box(still,oak[1],x,.4,-Z+.15+i*1.17,.15,.8,.15,.02)
    for(const y of [.32,.66])box(still,oak[2],x,y,(FRONT-Z)/2,.07,.11,Z+FRONT,.015)
    box(still,timber,x,(WALL+.2)/2,-Z,.22,WALL+.2,.22,.03)
  }
  const tray=chickens(scene,still)
  const {surface:water,bed,buoy}=geese(scene,still)
  const litterTray=turkeys(scene,still)
  const bin=aisle(scene,still)
  paddock(still)
  lantern(ctx)
  bake(still)
  lighting.poultry=createDwellers(ctx,{walls,fences,water,bed,buoy})
  // Things before eggs: the save lists them in this order.
  buildItems(ctx,lighting.poultry)
  buildDrawers(ctx,lighting.poultry)
  buildEggs(ctx,lighting.poultry)
  buildWork(ctx,lighting.poultry,{trays:[tray,litterTray],bin})
}
