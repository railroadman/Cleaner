// Ten more things of the bathroom.
import * as T from 'three'
import {add,group,box,cyl,ball,ring,PI} from './models.js'
import {mat} from './real.js'
import {label,terry,tube as strand} from './bathArt.js'

const white='#fbf8f2',ink='#3a3f4b'
const brass=mat('#d2a95c',.28,.85),wood=mat('#c58a52',.5),cork=mat('#c99a66',.9)
const noise=n=>{const v=Math.sin(n*91.7)*43758.5453;return v-Math.floor(v)}
function solid(p,geometry,material,x=0,y=0,z=0){
  const m=add(p,new T.Mesh(geometry,material),x,y,z)
  m.castShadow=m.receiveShadow=true
  return m
}

// A long wooden handle with an oval head of soft bristles.
function backBrush(p){
  const loose=group(p,0,0,0),stored=group(p,0,0,0),turned=group(stored,0,0,0),up=group(turned,0,.4,0)
  brush(loose);brush(up)
  turned.rotation.y=PI;up.rotation.x=-PI/2
  return {loose,stored}
}
function brush(p){
  strand(p,[[0,.05,.34],[0,.07,.12],[0,.06,-.08]],.032,wood,20)
  ball(p,wood,0,.07,-.22,.12,.045,.18)
  for(let i=-5;i<=5;i++)for(let k=-3;k<=3;k++){
    if((i/5.5)**2+(k/3.6)**2>1)continue
    cyl(p,'#f3e2bd',k*.028,.13,-.22+i*.028,.009,.065,.007,6)
  }
  ring(p,'#f4f0e8',0,.05,.38,.04,.009).rotation.x=PI/2
}
function frog(p){
  const green=mat('#6cc04a',.35),pale=mat('#d9f0a8',.4)
  ball(p,green,0,.12,-.02,.17,.11,.19);ball(p,pale,0,.1,.05,.135,.085,.14)
  for(const s of [-1,1]){
    ball(p,green,s*.085,.235,.06,.065);ball(p,white,s*.09,.25,.105,.038);ball(p,ink,s*.092,.252,.14,.018)
    ball(p,green,s*.17,.06,-.08,.08,.055,.14).rotation.y=s*.5
    ball(p,green,s*.21,.02,.03,.07,.02,.05)
    ball(p,green,s*.1,.025,.17,.05,.022,.065)
    ball(p,'#f59aa6',s*.115,.14,.14,.026,.018,.012)
  }
  box(p,'#3d7a2c',0,.14,.182,.1,.008,.006,.002)
  // The key that winds it up.
  cyl(p,brass,0,.24,-.11,.014,.07,.014,10)
  for(const s of [-1,1])ring(p,brass,s*.035,.295,-.11,.028,.009)
}
function bombs(p){
  for(const [x,y,z,color,spot] of [[-.1,.1,-.02,'#f6a9c4','#fff0f5'],[.11,.1,.02,'#a8d8f0','#f4fbff'],[0,.25,.0,'#c9b3ec','#fbf5ff']]){
    ball(p,mat(color,.95),x,y,z,.1)
    ring(p,mat(spot,.95),x,y,z,.099,.008).rotation.set(1.2,.4,0)
    for(let i=0;i<22;i++){
      const u=1-2*(i+.5)/22,f=Math.sqrt(1-u*u),a=i*2.4
      ball(p,mat(spot,.95),x+Math.cos(a)*f*.097,y+u*.097,z+Math.sin(a)*f*.097,.009+noise(i)*.008)
    }
  }
}
// A porous stone on a cord.
function pumice(p){
  const geo=new T.SphereGeometry(1,28,20),at=geo.attributes.position,v=new T.Vector3()
  for(let i=0;i<at.count;i++){
    v.fromBufferAttribute(at,i)
    const k=1+(noise(Math.round(v.x*40)+Math.round(v.y*40)*7+Math.round(v.z*40)*13)-.5)*.1
    at.setXYZ(i,v.x*.19*k,v.y*.085*k,v.z*.13*k)
  }
  geo.computeVertexNormals()
  solid(p,geo,mat('#c7a9a0',1),0,.085,0)
  for(let i=0;i<46;i++){
    const u=noise(i+3)*.95,f=Math.sqrt(1-u*u),a=i*2.4
    ball(p,'#94766f',Math.cos(a)*f*.188,.085+u*.084,Math.sin(a)*f*.128,.008+noise(i+9)*.009,.004,.008+noise(i+5)*.009)
  }
  strand(p,[[.18,.1,0],[.29,.07,.07],[.34,.03,0],[.28,.03,-.07],[.18,.09,0]],.01,mat('#efe3c8',.9),36)
}
function deodorant(p){
  const body=mat('#bfe3d3',.3)
  cyl(p,body,0,.2,0,.11,.4,.1,28).scale.z=.66
  cyl(p,white,0,.04,0,.104,.08,.104,28).scale.z=.68
  ball(p,mat('#4f9c86',.35),0,.4,0,.11,.13,.073)
  cyl(p,mat('#4f9c86',.35),0,.4,0,.113,.05,.113,28).scale.z=.66
  label(p,'sprig',.22,.11,.26,.68)
}
function perfume(p){
  const glass=mat('#f2a7c8',.06,.1,{transparent:true,opacity:.8,flatShading:true})
  cyl(p,glass,0,.13,0,.11,.2,.15,8)
  cyl(p,glass,0,.255,0,.045,.05,.11,8)
  cyl(p,brass,0,.3,0,.043,.05,.043,18)
  cyl(p,brass,0,.355,0,.062,.06,.05,18)
  ball(p,brass,0,.4,0,.04,.025,.04)
  // The little bulb of the spray.
  strand(p,[[.05,.35,0],[.14,.36,0],[.19,.24,.02],[.22,.11,.05]],.012,brass,24)
  ball(p,mat('#b9a0e0',.6),.23,.065,.06,.062,.062,.062)
  ring(p,white,0,.14,0,.135,.008).rotation.x=PI/2
}
// A headband with two round ears.
function headband(p){
  const pink=terry('#f59eb8',2,1),arc=PI*1.3
  const band=solid(p,new T.TorusGeometry(.21,.032,10,40,arc),pink,0,.035,0)
  band.rotation.set(PI/2,0,-PI/2-arc/2)
  for(const s of [-1,1]){
    const a=s*.62,x=Math.sin(a)*.21,z=-Math.cos(a)*.21
    ball(p,pink,x*1.28,.045,z*1.28,.085,.035,.095).rotation.y=-a
    ball(p,'#fbe0e8',x*1.3,.075,z*1.3,.048,.012,.058).rotation.y=-a
    ball(p,pink,Math.sin(s*arc/2)*.21,.035,-Math.cos(arc/2)*.21,.04)
  }
}
function hairdryer(p){
  const loose=group(p,0,0,0),stored=group(p,0,0,0),down=group(stored,0,.27,0)
  dryer(loose,true);dryer(down,false)
  down.rotation.x=PI/2
  return {loose,stored}
}
function dryer(p,lying){
  const body=mat('#f59e98',.28),dark=mat('#4a4550',.5),chrome=mat('#c9ced2',.25,.75)
  cyl(p,body,0,.14,-.02,.11,.28,.11,28).rotation.x=PI/2
  ball(p,body,0,.14,-.16,.11,.11,.06)
  cyl(p,chrome,0,.14,.15,.085,.07,.11,28).rotation.x=PI/2
  cyl(p,dark,0,.14,.225,.055,.09,.072,24).rotation.x=PI/2
  for(const k of [0,1,2])ring(p,chrome,0,.14,-.2-k*.012,.07-k*.022,.006)
  // The handle lies on the floor beside it.
  const handle=group(p,.05,.09,-.04)
  handle.rotation.set(0,.3,-.14)
  box(handle,body,.15,0,0,.28,.085,.095,.04)
  box(handle,white,.17,.048,0,.07,.012,.045,.005)
  // Lying, the cord runs over the floor; hung up, it loops down along the wall.
  strand(p,lying?[[.3,.06,-.12],[.4,.02,-.1],[.38,.02,.09],[.24,.02,.12],[.3,.02,.23]]
    :[[.3,.06,-.12],[.38,.02,.02],[.33,0,.2],[.22,.02,.24],[.17,.05,.05]],.014,dark,48)
}
function paperRolls(p){
  const roll=(x,y,z,turn)=>{
    const g=group(p,x,y,z)
    g.rotation.y=turn
    const paper=mat('#fdfcf8',.95,0,{side:T.DoubleSide})
    solid(g,new T.CylinderGeometry(.12,.12,.2,32,1,true),paper)
    solid(g,new T.CylinderGeometry(.045,.045,.202,24,1,true),mat('#c99a66',.9,0,{side:T.DoubleSide}))
    for(const s of [-1,1]){
      solid(g,new T.RingGeometry(.045,.12,32),paper,0,s*.1,0).rotation.x=-s*PI/2
      for(const r of [.07,.095])ring(g,'#e6e1d6',0,s*.101,0,r,.002).rotation.x=PI/2
    }
    ring(g,'#f6cdd8',0,0,0,.121,.006).rotation.x=PI/2
  }
  roll(-.125,.1,0,0);roll(.125,.1,.02,1);roll(.0,.3,.01,2)
  box(p,'#fdfcf8',-.17,.012,.17,.11,.008,.2,.003).rotation.y=-.3
}
function cardboard(p){
  const tube=group(p,0,.085,0)
  tube.rotation.set(PI/2,0,.6)
  solid(tube,new T.CylinderGeometry(.085,.085,.3,28,1,true),mat('#b9864f',.95,0,{side:T.DoubleSide}))
  for(const y of [-.15,.15])ring(tube,cork,0,y,0,.085,.007).rotation.x=PI/2
  // The seam winds round it.
  const seam=[]
  for(let i=0;i<=40;i++){const a=i*PI/14;seam.push([Math.cos(a)*.087,-.15+i*.0075,Math.sin(a)*.087])}
  strand(tube,seam,.0028,mat('#8d6338',.95),80)
  // A last scrap of paper still glued on.
  box(p,'#fdfcf8',.12,.015,.07,.13,.008,.09,.003).rotation.set(.1,.5,.15)
}

export const extras={
  'b-backbrush':backBrush,'b-frog':frog,'b-bombs':bombs,'b-pumice':pumice,'b-deodorant':deodorant,
  'b-perfume':perfume,'b-headband':headband,'b-hairdryer':hairdryer,'b-rolls':paperRolls,'b-cardboard':cardboard
}
