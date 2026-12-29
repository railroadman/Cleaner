// The toothpaste, and what the washing machine is fed with: two canisters and a cardboard box.
import * as T from 'three'
import {add,group,box,cyl,ball,texture,PI} from './models.js'
import {mat} from './real.js'
import {printed} from './bathArt.js'

function solid(p,geometry,material,x=0,y=0,z=0){
  const m=add(p,new T.Mesh(geometry,material),x,y,z)
  m.castShadow=m.receiveShadow=true
  return m
}
const disc=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}

// Pictures for the labels, centred on (x, y) and `s` across. No words: they would not translate.
function shirt(c,x,y,s,color){
  c.fillStyle=color;c.beginPath()
  const at=[[-.18,-.4],[-.5,-.22],[-.36,.04],[-.24,-.04],[-.24,.42],[.24,.42],[.24,-.04],[.36,.04],[.5,-.22],[.18,-.4]]
  for(const [a,b] of at)c.lineTo(x+a*s,y+b*s)
  c.quadraticCurveTo(x,y-.22*s,x-.18*s,y-.4*s);c.fill()
}
function washingMachine(c,x,y,s){
  c.fillStyle='#ffffff';c.beginPath();c.roundRect(x-s*.42,y-s*.5,s*.84,s,s*.08);c.fill()
  c.fillStyle='#8a98a6';c.fillRect(x-s*.42,y-s*.29,s*.84,s*.04)
  disc(c,x+s*.24,y-s*.39,s*.055,'#8a98a6');c.fillRect(x-s*.32,y-s*.42,s*.3,s*.07)
  disc(c,x,y+s*.11,s*.29,'#8a98a6');disc(c,x,y+s*.11,s*.21,'#4fb4e8')
  disc(c,x-s*.07,y+s*.04,s*.055,'#ffffffcc');disc(c,x+s*.08,y+s*.17,s*.035,'#ffffffcc')
}
function flower(c,x,y,r){
  for(let i=0;i<6;i++){const a=i*PI/3;disc(c,x+Math.cos(a)*r,y+Math.sin(a)*r,r*.66,'#ffffff')}
  disc(c,x,y,r*.6,'#ffd23f')
}
function bubbles(c,list){
  for(const [x,y,r] of list){
    disc(c,x,y,r,'#ffffff66')
    c.strokeStyle='#ffffff';c.lineWidth=r*.18;c.beginPath();c.arc(x,y,r,0,PI*2);c.stroke()
  }
}

// A jerrycan: flat sides, a hole for the hand, the spout on a sloping shoulder.
function canister(p,color,cap,art){
  const shape=new T.Shape()
  shape.moveTo(-.2,.04)
  shape.quadraticCurveTo(-.2,.01,-.16,.01);shape.lineTo(.16,.01);shape.quadraticCurveTo(.2,.01,.2,.04)
  shape.lineTo(.2,.56);shape.quadraticCurveTo(.2,.63,.13,.63)
  shape.lineTo(-.01,.63);shape.lineTo(-.2,.48)
  shape.closePath()
  const hole=new T.Path()
  hole.moveTo(.0,.45);hole.lineTo(.12,.45);hole.quadraticCurveTo(.14,.45,.14,.47)
  hole.lineTo(.14,.53);hole.quadraticCurveTo(.14,.56,.11,.56);hole.lineTo(.04,.56)
  hole.quadraticCurveTo(-.02,.53,-.02,.47);hole.quadraticCurveTo(-.02,.45,.0,.45)
  shape.holes.push(hole)
  const depth=.17,edge=.035
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:edge*.7,bevelThickness:edge,bevelSegments:3,curveSegments:10})
  solid(p,geo,mat(color,.32),0,0,-depth/2)
  // The wide ribbed cap, that doubles as the measure.
  const spout=group(p,-.12,.56,0)
  spout.rotation.z=.67
  cyl(spout,color,0,.01,0,.06,.05,.065,20)
  solid(spout,new T.CylinderGeometry(.072,.08,.11,16),mat(cap,.4,0,{flatShading:true}),0,.08,0)
  cyl(spout,cap,0,.14,0,.055,.015,.055,20)
  printed(p,art,.34,.35,0,.22,depth/2+edge+.003,256,264)
}
function detergent(p){
  canister(p,'#f7c531','#2f7fc4',(c,w,h)=>{
    c.fillStyle='#2f7fc4';c.beginPath();c.roundRect(4,4,w-8,h-8,34);c.fill()
    washingMachine(c,w*.5,h*.42,150)
    shirt(c,w*.3,h*.82,82,'#ffffff')
    bubbles(c,[[w*.62,h*.82,19],[w*.76,h*.75,12],[w*.82,h*.87,9]])
  })
}
function softener(p){
  canister(p,'#7fc8c2','#f27aa2',(c,w,h)=>{
    c.fillStyle='#fdf6fb';c.beginPath();c.roundRect(4,4,w-8,h-8,34);c.fill()
    shirt(c,w*.5,h*.4,190,'#f59ab2')
    flower(c,w*.5,h*.44,17)
    for(let i=0;i<3;i++){
      c.strokeStyle='#7fc8c2';c.lineWidth=9;c.lineCap='round';c.beginPath()
      const y=h*(.72+i*.08)
      c.moveTo(w*.18,y);c.bezierCurveTo(w*.36,y-18,w*.56,y+18,w*.82,y-4);c.stroke()
    }
  })
}

// A cardboard box of powder, its pouring flap open and a full scoop beside it.
function powder(p){
  const card=mat('#3f86cc',.85),kraft=mat('#c9a06a',.95)
  box(p,card,0,.29,0,.46,.58,.22,.008)
  box(p,kraft,0,.582,0,.462,.006,.222,.002)
  // The flap torn open, with the powder under it.
  box(p,'#5b3d20',.1,.586,0,.17,.004,.13,.001)
  for(let i=0;i<14;i++)ball(p,'#ffffff',.1+Math.sin(i*2.4)*.06,.59,Math.cos(i*3.1)*.045,.02,.014,.02)
  box(p,card,.205,.64,0,.012,.12,.13,.002).rotation.z=-.5
  const face=(c,w,h)=>{
    c.fillStyle='#3f86cc';c.fillRect(0,0,w,h)
    c.fillStyle='#ffd23f';c.beginPath();c.moveTo(0,h*.66);c.bezierCurveTo(w*.3,h*.54,w*.62,h*.8,w,h*.6);c.lineTo(w,h);c.lineTo(0,h);c.fill()
    c.fillStyle='#e8564a';c.fillRect(0,h*.9,w,h*.1)
    washingMachine(c,w*.66,h*.38,118)
    shirt(c,w*.33,h*.66,140,'#ffffff')
    bubbles(c,[[46,52,24],[92,34,13],[34,104,12],[w*.76,h*.78,16],[w*.88,h*.72,9]])
  }
  printed(p,face,.44,.56,0,.29,.113,256,324)
  printed(p,(c,w,h)=>{
    c.fillStyle='#3f86cc';c.fillRect(0,0,w,h)
    shirt(c,w/2,h*.3,90,'#ffffff')
    for(let i=0;i<4;i++){c.fillStyle='#ffffffaa';c.fillRect(20,h*.54+i*30,w-40-i%2*26,9)}
  },.2,.56,.233,.29,0,128,324).rotation.y=PI/2
  const scoop=group(p,-.25,0,.2)
  solid(scoop,new T.CylinderGeometry(.075,.06,.085,24,1,true),mat('#f4f6f8',.4,0,{side:T.DoubleSide}),0,.045,0)
  cyl(scoop,'#dfe5ea',0,.006,0,.06,.01,.06,24)
  ball(scoop,'#ffffff',0,.082,0,.07,.04,.07)
  box(scoop,'#f4f6f8',-.11,.075,0,.1,.018,.035,.008)
}

// A tube on its cap: round at the neck, pressed flat at the far end.
function paste(p){
  const map=texture(512,256,(c,w,h)=>{
    c.fillStyle='#fbfdff';c.fillRect(0,0,w,h)
    for(const x of [128,384]){
      c.fillStyle='#2f7fc4';c.beginPath();c.moveTo(x-128,h);c.lineTo(x-128,h*.62)
      c.bezierCurveTo(x-50,h*.42,x+30,h*.86,x+128,h*.5);c.lineTo(x+128,h);c.fill()
      c.strokeStyle='#e8564a';c.lineWidth=13;c.beginPath();c.moveTo(x-128,h*.54);c.bezierCurveTo(x-50,h*.34,x+30,h*.78,x+128,h*.42);c.stroke()
      // A tooth and its sparkle.
      c.fillStyle='#ffffff';c.strokeStyle='#2f7fc4';c.lineWidth=7;c.beginPath()
      c.moveTo(x,58);c.bezierCurveTo(x+16,40,x+52,46,x+46,82);c.bezierCurveTo(x+42,104,x+34,112,x+30,138)
      c.quadraticCurveTo(x+20,160,x+12,132);c.quadraticCurveTo(x,108,x-12,132);c.quadraticCurveTo(x-20,160,x-30,138)
      c.bezierCurveTo(x-34,112,x-42,104,x-46,82);c.bezierCurveTo(x-52,46,x-16,40,x,58);c.fill();c.stroke()
      c.fillStyle='#ffc93c';c.beginPath()
      for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?5:19;c.lineTo(x+52+Math.cos(a)*r,44+Math.sin(a)*r)}
      c.fill()
    }
  })
  const geo=new T.PlaneGeometry(1,1,36,20),uv=geo.attributes.uv,at=geo.attributes.position
  for(let i=0;i<uv.count;i++){
    const a=-uv.getX(i)*PI*2+PI,k=uv.getY(i),flat=Math.pow(1-k,.8)
    at.setXYZ(i,Math.cos(a)*(.072+.038*k),.11+.4*k,Math.sin(a)*(.006+.066*flat))
  }
  geo.computeVertexNormals()
  solid(p,geo,mat('#ffffff',.3,.15,{map,side:T.DoubleSide}))
  // The crimped end.
  box(p,'#dfe6ee',0,.535,0,.224,.052,.016,.004)
  for(let i=-5;i<=5;i++)box(p,'#aebccb',i*.019,.535,0,.005,.048,.02,.001)
  // Shoulder and ridged cap.
  cyl(p,'#fbfdff',0,.11,0,.074,.02,.05,24)
  solid(p,new T.CylinderGeometry(.062,.072,.1,14),mat('#2f7fc4',.35,0,{flatShading:true}),0,.05,0)
}

export const packs={'b-paste':paste,'b-detergent':detergent,'b-softener':softener,'b-powder':powder}
