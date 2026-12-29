// The poultry house seen from the yard: red boards under a gable roof, white trim and a feather on top.
import * as T from 'three'
import {group,box,cyl,ball,paint,add,PI} from './models.js'
import {roof,bush} from './cottage.js'
import {emblem} from './poultry.js'

const red=['#b4453a','#bd4f41','#a83e35','#c25646'],tiles=['#7c5a4a','#8a6452','#6f4f41','#956f5b']
const milk='#fbf0d9',shade='#5d4030',hay=['#e6c25f','#dcb34e']
const HALF=1.75,EAVE=2.1,RISE=1.35,LENGTH=3.4

// Upright planks in local x and y; `top` says where each one ends.
function planks(p,x,z,turn,length,top){
  const g=group(p,x,0,z),n=Math.round(length/.5)*2,step=length/n
  g.rotation.y=turn
  for(let i=0;i<n;i++){
    const a=i*step-length/2+.012,b=a+step-.024
    const shape=new T.Shape([[a,0],[b,0],[b,top(b)],[a,top(a)]].map(v=>new T.Vector2(...v)))
    const m=add(g,new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.1,bevelEnabled:false}),paint(red[i*5%4])))
    m.castShadow=m.receiveShadow=true
  }
}
function window(p,x,y,z,turn){
  const g=group(p,x,y,z)
  g.rotation.y=turn
  box(g,'#ffd98a',0,0,0,.72,.66,.05)
  for(const dy of [-.37,0,.37])box(g,milk,0,dy,.04,dy?.94:.72,dy?.12:.06,.08)
  for(const dx of [-.41,0,.41])box(g,milk,dx,0,.04,dx?.12:.06,.7,.08)
}

// A wire run against the right wall, with the hens' ladder leading up into the house.
function chickenRun(p,left,right,back,front){
  const post='#6b4c38',wire='#8d9499',tall=1.6,wide=right-left,deep=front-back
  box(p,'#c9ab7a',left+wide/2,-.03,back+deep/2,wide,.06,deep)
  for(const x of [left,left+wide/2,right])for(const z of [back,front])box(p,post,x,tall/2,z,.11,tall,.11,.02)
  for(const z of [back,front]){
    box(p,post,left+wide/2,tall,z,wide,.09,.09,.02)
    for(let x=left+.25;x<right;x+=.25)box(p,wire,x,tall/2,z,.022,tall,.022)
    for(let y=.3;y<tall;y+=.3)box(p,wire,left+wide/2,y,z,wide,.022,.022)
  }
  box(p,post,right,tall,back+deep/2,.09,.09,deep,.02)
  for(let z=back+.25;z<front;z+=.25)box(p,wire,right,tall/2,z,.022,tall,.022)
  for(let y=.3;y<tall;y+=.3)box(p,wire,right,y,back+deep/2,.022,.022,deep)
  for(let x=left+.5;x<right;x+=.5)box(p,wire,x,tall,back+deep/2,.022,.022,deep)
  const ladder=group(p,left+.45,.34,front+.3)
  ladder.rotation.z=-.55
  box(ladder,'#c99a5e',0,0,0,1.15,.07,.4,.02)
  for(let x=-.42;x<.5;x+=.21)box(ladder,post,x,.05,0,.06,.05,.4)
}
export function createPoultryHouse(p){
  const g=group(p,0,0,0),front=LENGTH/2
  box(g,'#8f8a84',0,.06,0,2*HALF+.3,.16,LENGTH+.3,.05)
  const gable=x=>EAVE+RISE*(1-Math.abs(x)/HALF)
  planks(g,0,front,0,2*HALF,gable);planks(g,0,-front-.1,0,2*HALF,gable)
  planks(g,-HALF,0,-PI/2,LENGTH,()=>EAVE);planks(g,HALF-.1,0,-PI/2,LENGTH,()=>EAVE)
  roof(g,0,0,0,HALF,EAVE,RISE,LENGTH,tiles)
  for(const x of [-HALF,HALF])for(const z of [-front,front+.05])box(g,milk,x,EAVE/2,z,.17,EAVE,.17,.03)
  // The double door with white braces and the three signs over it.
  for(const s of [-1,1]){
    box(g,shade,s*.45,.82,front+.12,.86,1.56,.08,.02)
    for(const y of [.16,1.5])box(g,milk,s*.45,y,front+.18,.8,.1,.04,.012)
    box(g,milk,s*.45,.83,front+.175,.09,1.45,.035,.012).rotation.z=s*.48
    box(g,milk,s*.92,.83,front+.13,.1,1.66,.1,.02)
  }
  box(g,milk,0,1.66,front+.13,1.95,.12,.1,.02)
  ;[0,1,2].forEach(k=>emblem(g,k,(k-1)*.62,2.02,front+.14,.46))
  for(const s of [-1,1])window(g,s*(HALF+.02),1.2,.2,s*PI/2)
  window(g,0,2.75,front+.12,0)
  // The feather weathervane on the ridge.
  const vane=group(g,0,EAVE+RISE+.12,front-.5)
  cyl(vane,shade,0,.3,0,.03,.6,.03,8)
  ball(vane,'#f0c24b',0,.62,0,.06)
  const quill=group(vane,.05,.78,0)
  quill.rotation.z=-1.05
  ball(quill,'#fbf0d9',0,.12,0,.11,.4,.035)
  box(quill,'#c99a5e',0,-.05,0,.025,.7,.05)
  for(const [x,y,z,w] of [[-2.1,.2,1.3,.8],[2.2,.2,.6,.7]])box(g,hay[0],x,y+.04,z,w,.4,.5,.06)
  chickenRun(g,1.85,4.1,-.6,1.9)
  bush(g,-2.1,-.8,.9)
  return g
}
