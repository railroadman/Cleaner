// The lobby house: built from the same pieces as the rooms.
import * as T from 'three'
import {group,box,cyl,ball,paint,add,PI} from './models.js'

export const plaster='#e9dcc4',wood='#8a5a3a',darkWood='#6b4330'
export const stones=['#a8a29a','#8f8a84','#bbb4a8'],tiles=['#c8874a','#d69a55','#b9773f','#dfaa66']
// The home on the start screen is painted brighter than the one seen from its own yard.
export const cream='#f4e9cf',sunny=['#e8782c','#f2913a','#da6a24','#f6a044']
const glass=new T.MeshStandardMaterial({color:'#ffd36b',emissive:'#ffa326',emissiveIntensity:.85,roughness:.4})
const pick=(list,i)=>list[((i%list.length)+list.length)%list.length]

function gable(p,half,rise,y,z,wall){
  const shape=new T.Shape()
  shape.moveTo(-half,0);shape.lineTo(half,0);shape.lineTo(0,rise)
  const m=add(p,new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false}),paint(wall)),0,y,z-.06)
  m.castShadow=m.receiveShadow=true
}
// Ridge runs along local z; gables are the two ends.
export function roof(p,x,z,turn,half,eave,rise,length,colors=tiles,wall=plaster){
  const g=group(p,x,0,z)
  g.rotation.y=turn
  const angle=Math.atan2(rise,half),run=Math.hypot(half,rise),over=.38
  for(const end of [-1,1])gable(g,half,rise,eave,end*(length/2-.06),wall)
  for(const s of [-1,1]){
    const slope=group(g,s*half,eave,0)
    slope.rotation.z=-s*angle
    box(slope,darkWood,-s*(run-over)/2,-.02,0,run+over,.14,length+.5)
    const rows=Math.floor((run+over)/.27),cols=Math.round((length+.5)/.38),step=(length+.5)/cols
    for(let r=0;r<rows;r++){
      const count=cols-r%2
      for(let c=0;c<count;c++){
        const tile=cyl(slope,pick(colors,r*3+c*7+(c>>1)),-s*(r*.27-over+.2),.085,(c-(count-1)/2)*step,.215,.07,.215,16)
        tile.rotation.z=s*.11
      }
    }
    for(const end of [-1,1])box(slope,wood,-s*(run-over)/2,.09,end*(length/2+.3),run+over+.1,.2,.16,.04)
  }
  box(g,wood,0,eave+rise+.14,0,.3,.26,length+.8,.07)
}
function arched(p,c,y,z,w,h,d){
  box(p,c,0,y,z,w,h,d)
  cyl(p,c,0,y+h/2,z,w/2,d).rotation.x=PI/2
}
// Windows and the door are drawn facing +z, then turned onto their wall.
function opening(p,x,y,z,turn){
  const g=group(p,x,y,z)
  g.rotation.y=turn
  return g
}
export function pane(p,x,y,z,turn,w,h){
  const g=opening(p,x,y,z,turn)
  arched(g,stones[0],0,.03,w+.3,h,.12)
  arched(g,darkWood,0,.06,w+.08,h,.12)
  arched(g,glass,0,.09,w-.08,h-.06,.1)
  box(g,darkWood,0,w/4,.15,.07,h+w/2,.05)
  box(g,darkWood,0,0,.15,w,.07,.05)
  box(g,wood,0,-h/2-.08,.16,w+.45,.16,.3,.04)
}
export function door(p,x,z,turn){
  const g=opening(p,x,1.35,z,turn)
  arched(g,stones[2],0,.04,1.24,1.5,.16)
  arched(g,wood,0,.09,.9,1.46,.14)
  for(const i of [-.2,.02,.24])box(g,darkWood,i,0,.165,.035,1.46,.02)
  ball(g,'#f0c24b',.27,-.05,.19,.065)
  for(let i=0;i<3;i++)box(g,stones[i%2*2],0,-.82-i*.17,.28+i*.26,1.35+i*.18,.17,.34,.04)
}
export function corner(p,x,z){
  for(let i=0;i<7;i++){
    const long=i%2
    box(p,pick(stones,i),x,.55+i*.29,z,long?.52:.34,.26,long?.34:.52,.05)
  }
}
// A course of rough blocks along the foot of a wall.
export function footing(p,x,z,turn,length){
  const g=opening(p,x,0,z,turn)
  for(let r=0;r<2;r++){
    const count=Math.round(length/.55)+r,step=length/count
    for(let c=0;c<count;c++)
      box(g,pick(stones,c*2+r),(c-(count-1)/2)*step,.45+r*.3,0,step-.04,.27,.24,.06)
  }
  box(g,'#d8c3a0',0,.99,.04,length+.12,.14,.36,.03)
}
export function bush(p,x,z,s=1){
  const g=group(p,x,.25,z)
  g.scale.setScalar(s)
  const green=['#5f9a46','#76b257','#4f8740']
  ;[[0,.24,0,.3],[.2,.17,.08,.2],[-.2,.16,.05,.21],[.03,.18,.22,.19],[0,.4,.03,.18]]
    .forEach(([a,b,c,r],i)=>ball(g,pick(green,i),a,b,c,r))
}
function chimney(p){
  const g=group(p,.85,0,.55)
  box(g,stones[1],0,4.1,0,.86,2,.86)
  for(let r=0;r<6;r++)for(let c=-1;c<=1;c+=2){
    const y=3.45+r*.29,shift=r%2?.07:-.07
    box(g,pick(stones,r+c),c*.215+shift,y,.43,.38,.25,.08,.03)
    box(g,pick(stones,r+c+1),.43,y,c*.215+shift,.08,.25,.38,.03)
  }
  box(g,stones[2],0,5.15,0,1.04,.16,1.04,.04)
  box(g,'#5a3a2a',0,5.6,0,.6,.75,.6)
  for(const a of [-.34,.34])for(const b of [-.34,.34])box(g,wood,a,5.6,b,.14,.8,.14,.03)
  box(g,wood,0,6.02,0,.9,.12,.9,.03)
  cyl(g,tiles[1],0,6.36,0,.06,.58,.82,4).rotation.y=PI/4
}

// `lobby` is the house of the start screen: a snug plinth, brighter paint and more windows.
export function createCottage(parent,{lobby=false}={}){
  const house=group(parent,0,0,0),wall=lobby?cream:plaster,colors=lobby?sunny:tiles
  if(lobby){
    box(house,'#9b948a',.45,-.05,.1,5.9,.3,5.7,.12)
    for(let i=0;i<6;i++)box(house,pick(stones,i),-2+i*.98,.14,2.66,.92,.22,.56,.11)
    for(let i=0;i<5;i++){
      box(house,pick(stones,i+1),3.12,.14,-2.2+i*.98,.56,.22,.92,.11)
      box(house,pick(stones,i+2),-2.22,.14,-2.2+i*.98,.56,.22,.92,.11)
    }
  }else{
    box(house,'#9b948a',.35,-.05,.2,7,.3,7,.12)
    for(let i=0;i<7;i++){
      const at=-2.55+i*.97
      box(house,pick(stones,i),.35+at-.35,.14,3.45,.92,.22,.62,.11)
      box(house,pick(stones,i+1),3.55,.14,at+.2,.62,.22,.92,.11)
      box(house,pick(stones,i+2),-2.85,.14,at+.2,.62,.22,.92,.11)
    }
  }
  box(house,wall,0,1.55,.1,4,2.7,4.6,.03)
  box(house,wall,2.35,1.55,-1.05,1.1,2.7,2.3,.03)
  roof(house,0,.1,0,2,2.9,2.25,4.6,colors,wall)
  roof(house,1.55,-1.05,PI/2,1.2,2.9,1.55,2.7,colors,wall)
  chimney(house)

  footing(house,0,2.42,0,4.1)
  // Either side of the door, so the ledge does not bar the way in.
  footing(house,2.02,.27,PI/2,.34)
  footing(house,2.02,2.15,PI/2,.5)
  footing(house,2.92,-1.05,PI/2,2.3)
  for(const [x,z] of [[-2,2.4],[2,2.4],[2.9,.1],[2.9,-2.2]])corner(house,x,z)
  box(house,wood,0,2.9,2.45,4.5,.18,.16,.04)
  box(house,wood,2.95,2.9,-1.05,.16,.18,2.6,.04)

  pane(house,-.1,1.6,2.4,0,.82,.82)
  pane(house,-.1,3.62,2.4,0,.54,.58)
  door(house,2,1.15,PI/2)
  if(lobby)for(const z of [-.45,-1.65])pane(house,2.9,1.65,z,PI/2,.58,.76)
  else pane(house,2.9,1.6,-1.05,PI/2,.72,.82)
  pane(house,2.9,3.4,-1.05,PI/2,.42,.42)

  for(const [x,z,s] of lobby?[[-1.6,2.8,.8],[1.4,2.85,.7],[3.2,-.3,.65],[3.2,-2.15,.65]]
    :[[-1.6,2.95,1],[1.55,3,.85],[3.3,.15,.9],[3.4,-1.6,1],[3.45,-2.3,.7]])bush(house,x,z,s)
  return house
}
