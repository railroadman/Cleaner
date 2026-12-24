// The yard by the walls of the lobby cottage. The house is big: only its corner fits in.
import * as T from 'three'
import {group,box,cyl,ball,ring,label,shadow,types,PI,cream} from './models.js'
import {outsideGroups,outsideModel} from './outsideItems.js'
import {wood,darkWood,stones,bush,createCottage} from './cottage.js'
import {bake} from './yard.js'

const soil='#6f4f34',green='#5f9a46',leaf='#76b257',metal='#5f6b70',tile=['#c9bfae','#bdb3a2','#d3cabb']
const rows=Object.fromEntries(outsideGroups.map(row=>[row[0],row]))
export {outsideGroups}
// The cottage is the lobby's own, only bigger; its front wall faces +z at this z, its wall with the door +x at this x.
const size=1.8,front=-.8,side=0
// Its stones and the paving lie above the lawn.
export const outsideFloor=(x,z)=>z>.53&&z<1.65&&x<3.35||x>2.23&&x<3.35&&z<1.65?.28:x>2.3&&x<3.95&&z>1.65&&z<4.9?.07:0
// The wall, the steps, the bushes, the two flower beds and the boxes take up ground.
const taken=[[-7,side+.45,-5,front+.7],[side,1.9,-4.4,-1.8],[-7,-5.9,-.5,.8],[-6.1,-4.6,-.1,.75],[-1.4,-.2,-.4,.8],
  [-4.8,-2.8,1.85,2.75],[2,3.35,-1.65,.05],[3.4,7,-5,-3.9],[5.3,7,-3.2,-2],[5.4,7,.8,2.1],[-6.7,-5.3,1.4,4.2],[4.2,6.4,3.95,5]]
export const outsideFits=(x,z,r)=>x>-6.8+r&&x<6.8-r&&z>-4.8+r&&z<4.8-r&&
  !taken.some(([x0,x1,z0,z1])=>x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)
// Long tools and the branch lie flat, the rest stands as it fell.
export const outsidePose=it=>it.key==='o-tools'?3:0

// Where thing `i` of a section rests, seen from the middle of its zone.
export function outsideShelve(it){
  const {key,i,p}=it,r=it.r,top=it.top
  const set=(x,y,z,s=1,turn=0)=>{p.position.set(x,y,z);p.rotation.set(turn,0,0);p.scale.setScalar(s)}
  const fit=(height,width)=>Math.min(1,height/top,width/r)
  it.hangs=false
  if(key==='o-tools'){set((i-2)*.34,.82-top,(i%2)*.06);it.hangs=true}
  else if(key==='o-glove')set((i-1.5)*.3,-.33,(i%2-.5)*.24,fit(.5,.26))
  else if(key==='o-hose')set(0,0,-.04,.9,PI/2)
  else if(key==='o-bags'||key==='o-toys'){
    const step=key==='o-bags'?.55:.45
    set((i%3-1)*step,-.33,(Math.floor(i/3)-.5)*.3,fit(.5,.26))
  }else if(key==='o-pots')set((i%4-1.5)*.3,(i<4?.55:1.29)-1.1,-.05,fit(.55,.15))
  else if(key==='o-compost')set((i%2-.5)*.46,-.17,(Math.floor(i/2)-.5)*.46,fit(.4,.24))
  else set((i%3-1)*.19,-.79+Math.floor(i/3)*.3,(i%2-.5)*.18,fit(.3,.17))
}

// Everything starts on the ground, each thing on a spot of its own.
function scatter(ctx){
  const spots=[]
  for(let x=-6.6;x<=6.6;x+=.6)for(let z=-4.6;z<=4.6;z+=.6)if(outsideFits(x,z,.15))spots.push([x,z])
  const things=outsideGroups.flatMap(([key,name,titles,r])=>{
    types[key]=[name,name]
    return titles.map((title,i)=>({key,i,title,r}))
  })
  // The widest things pick their spots first; the list keeps the order of the sections.
  for(const thing of [...things].sort((a,b)=>b.r-a.r)){
    const {r}=thing
    const fit=spots.filter(([x,z])=>outsideFits(x,z,r*.6))
    if(!fit.length)throw new Error('No room left around the house')
    const [x,z]=fit[Math.floor(Math.random()*fit.length)]
    for(let k=spots.length;k--;)if(Math.hypot(spots[k][0]-x,spots[k][1]-z)<Math.max(.1,r*2))spots.splice(k,1)
    thing.at=[x,z]
  }
  for(const {key,i,title,r,at:[x,z]} of things){
    const angle=.67+(Math.random()-.5)*1.6,y=outsideFloor(x,z)+.008
    const p=group(ctx.scene,x,y,z)
    p.rotation.y=angle
    const visual=new T.Group()
    outsideModel(visual,key,i)
    visual.updateMatrixWorld(true)
    const top=new T.Box3().setFromObject(visual,true).max.y
    bake(visual)
    p.add(visual)
    const blob=shadow(p,0,.002,0,r*2.4,r*2,.38)
    blob.raycast=()=>{}
    ctx.items.push({p,visual,blob,key,dest:key,i,title,origin:new T.Vector3(x,y,z),angle,r,height:top/2,top,place:'floor',scale:1})
  }
}

// Missing tiles of the path, by their number.
const holes=[1,4,7]

function paving(p){
  const step=.82,tiles=[]
  for(let row=0;row<4;row++)for(const x of [2.72,3.54])tiles.push([x,2.05+row*step])
  tiles.forEach(([x,z],i)=>{
    if(!holes.includes(i)){box(p,tile[i%3],x,.035,z,step-.07,.07,step-.07,.02);return}
    box(p,soil,x,.008,z,step-.1,.016,step-.1,.008)
    for(let k=0;k<5;k++)ball(p,stones[k%3],x+Math.sin(k*2.6)*.26,.035,z+Math.cos(k*4.1)*.24,.07,.035,.06)
  })
}
// A raised bed for the wild flowers.
function flowerbed(p,x,z,w){
  box(p,soil,x,.09,z,w,.16,.55,.05)
  for(let k=0;k<Math.round(w/.3);k++){
    box(p,stones[k%3],x-w/2+.15+k*.3,.11,z+.31,.27,.2,.13,.04)
  }
}
// A clump of thirsty flowers: it lies over until it is watered.
function flowers(ctx,x,z,n){
  const p=group(ctx.scene,x,.17,z)
  const leaves=group(p,0,0,0)
  for(let k=0;k<4;k++){
    const fx=(k-1.5)*.14,fz=Math.sin((n+k)*2.7)*.13,h=.4+.2*Math.abs(Math.sin((n+k)*1.9))
    cyl(leaves,green,fx,h/2,fz,.018,h,.018,6).rotation.z=.16*Math.sin(n+k)
    ball(leaves,['#f7d34c','#f4f1e6','#e77ea0','#8f7ad6'][(n+k)%4],fx,h,fz,.1,.07,.1)
    ball(leaves,'#f0a030',fx,h+.05,fz,.04)
    ball(leaves,leaf,fx+.07,h*.35,fz,.11,.035,.06)
  }
  bake(leaves)
  leaves.scale.y=.45
  leaves.rotation.x=.95
  ctx.plants.push({p,leaves,droop:true,reach:.35})
}
// A little house for the cat by the wall, with its bowl.
function catHouse(p,x,y,z){
  const g=group(p,x,y,z)
  box(g,'#d9a86c',0,.3,0,1,.6,.85,.03)
  const gable=new T.Shape()
  gable.moveTo(-.5,0);gable.lineTo(.5,0);gable.lineTo(0,.34)
  const front=new T.Mesh(new T.ExtrudeGeometry(gable,{depth:.85,bevelEnabled:false}),new T.MeshStandardMaterial({color:'#d9a86c',roughness:.82}))
  front.position.set(0,.6,-.425);front.castShadow=front.receiveShadow=true
  g.add(front)
  for(const s of [-1,1]){
    box(g,'#c8874a',s*.29,.79,0,.72,.09,1.05,.03).rotation.z=-s*.6
    cyl(g,'#b9773f',s*.14,1.07,.42,0,.22,.11,4)
  }
  box(g,wood,0,.96,0,.14,.1,1.08,.03)
  cyl(g,'#4a2f22',0,.34,.43,.2,.02,.2,24).rotation.x=PI/2
  box(g,'#4a2f22',0,.18,.43,.4,.32,.02,.005)
  cyl(g,'#e05546',.34,.07,.68,.15,.13,.18,18)
  cyl(g,'#8a5a3a',.34,.135,.68,.12,.02,.12,18)
}
// The three-coloured cat sits by its house, looking out at the yard.
function cat(p,x,y,z){
  const g=group(p,x,y,z),white='#f7f4ec',ginger='#ee8a38',black='#35303a'
  g.rotation.y=.5
  ball(g,white,0,.21,-.02,.17,.22,.19)
  ball(g,white,0,.5,.05,.16,.14,.14)
  // Patches stand a little proud of the white coat.
  ball(g,ginger,.1,.24,0,.09,.12,.13)
  ball(g,black,-.09,.27,-.05,.1,.12,.12)
  ball(g,ginger,-.01,.33,-.11,.11,.1,.1)
  ball(g,ginger,-.07,.565,.06,.1,.08,.11)
  ball(g,black,.075,.565,.03,.1,.085,.11)
  ball(g,white,0,.455,.16,.075,.048,.05)
  ball(g,'#e77ea0',0,.482,.207,.018)
  for(const s of [-1,1]){
    cyl(g,s<0?ginger:black,s*.095,.66,.04,0,.13,.065,4)
    ball(g,black,s*.058,.53,.178,.022,.027,.015)
    ball(g,white,s*.075,.045,.17,.058,.045,.08)
  }
  // The tail curls round one side to the paws.
  const tail=[ginger,ginger,black,black,white,ginger,black,white]
  tail.forEach((color,k)=>{
    const a=-1.3+k*.36
    ball(g,color,Math.cos(a)*.2,.05,Math.sin(a)*.2-.02,.052)
  })
}
// Long tools hang from a plank with pegs: here only the empty places.
function toolRail(ctx,p,x){
  ctx.zone(ctx.scene,'o-tools',x,2.7,front+.3,1.8,1.7,.3)
  box(p,wood,x,3.55,front+.07,1.8,.2,.1,.03)
  for(let i=0;i<5;i++){
    cyl(p,metal,x-.68+i*.34,3.52,front+.17,.028,.18,.028,10).rotation.x=PI/2
    ball(p,cream,x-.68+i*.34,3.52,front+.27,.042)
  }
  ctx.slots.at(-1).tag=label(p,'Инвентарь',x,3.88,front+.2,1.1,.24)
}
// Low on the stone plinth under the window, by its tap.
function hoseHanger(ctx,p,x){
  ctx.zone(ctx.scene,'o-hose',x,1.1,front+.6,.8,.8,.3)
  box(p,darkWood,x,1.1,front+.44,.7,.7,.08,.06)
  ring(p,metal,x,1.1,front+.54,.3,.035)
  cyl(p,metal,x,1.1,front+.52,.06,.22,.06,14).rotation.x=PI/2
  cyl(p,metal,x+.5,1.35,front+.5,.05,.2,.05,12).rotation.x=PI/2
  cyl(p,metal,x+.5,1.26,front+.6,.04,.16,.04,12)
  ball(p,'#e05546',x+.5,1.45,front+.56,.07)
  ctx.slots.at(-1).tag=label(p,'Шланг',x,1.7,front+.7,.7,.22)
}
// The whole cottage stands here; what reaches past the back and left edges of the yard is cut away.
function cottage(scene){
  const house=group(scene,side-2*size,-.17,front-2.4*size)
  createCottage(house)
  house.scale.setScalar(size)
  bake(house)
  const cut=[new T.Plane(new T.Vector3(1,0,0),7.05),new T.Plane(new T.Vector3(0,0,1),4.1)]
  house.traverse(m=>{
    if(!m.isMesh)return
    // The baked paints are shared with every other scene.
    m.material=m.material.clone()
    m.material.clippingPlanes=cut
    m.material.clipShadows=true
  })
}
// Closed storage. Each returns its moving part as a drawer-like prop of the game.
function container(ctx,key,name,g,front,tag,zoneAt,move){
  ctx.zone(g,key,...zoneAt)
  const slot=ctx.slots.at(-1)
  slot.tag=tag
  ctx.props.push({kind:'drawer-'+key,name,p:g,front,slot,open:false,progress:0,move})
}
function chest(ctx,key,x,z,w,color){
  const g=group(ctx.scene,x,0,z)
  box(g,darkWood,0,.07,0,w,.1,.75,.02)
  for(const s of [-1,1]){
    box(g,color,0,.43,s*.345,w,.68,.07,.02)
    box(g,color,s*(w/2-.035),.43,0,.07,.68,.64,.02)
  }
  const tag=label(g,rows[key][1],0,.36,.39,w*.7,.22)
  const hinge=group(g,0,.79,-.39)
  const lid=box(hinge,darkWood,0,.06,.41,w+.1,.12,.86,.04)
  box(hinge,'#e5b847',0,-.02,.84,.16,.14,.04,.02)
  container(ctx,key,'Сундук «'+rows[key][1]+'»',g,lid,tag,[0,.45,0,w,.8,.8],f=>{hinge.rotation.x=-1.95*f})
}
function cupboard(ctx,key,x,z){
  const g=group(ctx.scene,x,0,z)
  box(g,'#6f8a64',0,1.15,-.24,1.35,2.2,.07,.02)
  for(const s of [-1,1])box(g,'#7f9b74',s*.645,1.15,0,.07,2.2,.55,.02)
  for(const y of [.1,.52,1.26,2.22])box(g,wood,0,y,0,1.25,.06,.5,.01)
  box(g,darkWood,0,2.31,.02,1.5,.14,.66,.04)
  const tag=label(g,rows[key][1],0,2.08,.34,1,.2)
  const doors=[-1,1].map(s=>{
    const hinge=group(g,s*.66,0,.29)
    const leafBox=box(hinge,'#8fac83',-s*.33,1.12,0,.65,1.9,.05,.02)
    ball(hinge,'#e5b847',-s*.6,1.15,.05,.045)
    return {hinge,s,leafBox}
  })
  container(ctx,key,'Шкаф «'+rows[key][1]+'»',g,doors[0].leafBox,tag,[0,1.1,.05,1.3,1.9,.55],
    f=>{for(const {hinge,s} of doors)hinge.rotation.y=s*1.9*f})
}
function bin(ctx,key,x,z,color){
  const g=group(ctx.scene,x,0,z)
  const wall=new T.Mesh(new T.CylinderGeometry(.46,.38,1.1,24,1,true),new T.MeshStandardMaterial({color,roughness:.82,side:T.DoubleSide}))
  wall.position.y=.62;wall.castShadow=wall.receiveShadow=true
  g.add(wall)
  cyl(g,color,0,.09,0,.38,.05,.38,24)
  const tag=label(g,rows[key][1],0,.7,.47,.7,.2)
  const hinge=group(g,0,1.18,-.5)
  const lid=cyl(hinge,darkWood,0,.05,.5,.51,.1,.51,24)
  box(hinge,metal,0,.14,.5,.3,.08,.08,.03)
  container(ctx,key,'Бак «'+rows[key][1]+'»',g,lid,tag,[0,.9,0,1,.9,1],f=>{hinge.rotation.x=-1.9*f})
}
function compost(ctx,key,x,z){
  const g=group(ctx.scene,x,0,z)
  for(const s of [-1,1])for(let k=0;k<3;k++){
    box(g,wood,0,.14+k*.22,s*.55,1.2,.18,.08,.02)
    box(g,wood,s*.56,.14+k*.22,0,.08,.18,1.1,.02)
  }
  box(g,soil,0,.2,0,1.02,.34,1.02,.1)
  const tag=label(g,rows[key][1],0,.5,.61,.8,.2)
  ctx.zone(g,key,0,.55,0,1.2,.6,1.2)
  ctx.slots.at(-1).tag=tag
}
// The lobby's picket fence: pointed boards on two rails, with a gate at the end of the path.
function fence(p){
  const white='#fff3d8',rail='#e9d9b6'
  // A straight run; `along` is true when it goes along z.
  const run=(along,at,from,to)=>{
    const count=Math.round((to-from)/.36),step=(to-from)/count
    const put=(u,v)=>along?[v,u]:[u,v]
    for(let i=0;i<=count;i++){
      const [x,z]=put(from+i*step,at)
      box(p,white,x,.34,z,along?.09:.18,.68,along?.18:.09,.02)
      cyl(p,white,x,.76,z,0,.16,.127,4).rotation.y=PI/4
    }
    for(const y of [.18,.5]){
      const [x,z]=put((from+to)/2,at-Math.sign(at)*.07)
      box(p,rail,x,y,z,along?.05:to-from,.09,along?to-from:.05,.01)
    }
  }
  run(false,-4.93,3.4,6.93)
  run(false,4.93,-6.93,2.2)
  run(false,4.93,4.05,6.93)
  run(true,6.93,-4.93,4.93)
  run(true,-6.93,1.8,4.93)
  for(const [x,z] of [[2.2,4.93],[4.05,4.93],[6.93,4.93],[-6.93,4.93],[6.93,-4.93]]){
    box(p,'#a9714a',x,.45,z,.24,.9,.24,.05)
    ball(p,'#ffd85c',x,.98,z,.13)
  }
}
// Tall grass still to be cut, away from the house, the paving and the boxes.
function grass(p){
  for(let i=0;i<260;i++){
    const x=-6.6+((i*7.31)%13.2),z=-4.6+((i*3.17)%9.3)
    if(!outsideFits(x,z,.1)||outsideFloor(x,z)||x<3.4&&z<1.7)continue
    for(let k=0;k<4;k++){
      const h=.09+.07*Math.abs(Math.sin(i+k*2))
      const blade=cyl(p,k%2?green:leaf,x+(k-1.5)*.05,h/2,z+Math.sin(k*3+i)*.05,.004,h,.028,5)
      blade.rotation.set(Math.sin(i*k+1)*.25,0,(k-1.5)*.2)
    }
  }
}

export function buildOutside(ctx){
  cottage(ctx.scene)
  const wall=group(ctx.scene,0,0,0)
  toolRail(ctx,wall,-1.55)
  hoseHanger(ctx,wall,-3.9)
  // Beside the door.
  const lantern=group(ctx.scene,side+.14,3.4,-1.85)
  lantern.rotation.y=PI/2
  const shade=new T.MeshStandardMaterial({color:'#ffd36b',emissive:'#ffb347',emissiveIntensity:.28})
  box(lantern,darkWood,0,0,0,.22,.34,.2,.05)
  ball(lantern,shade,0,0,.12,.09,.12,.07)
  const light=new T.PointLight(0xffbc62,3,6)
  light.position.set(0,-.1,.4);lantern.add(light)
  ctx.lighting.lamp={p:lantern,name:'Фонарь',kind:'lamp',light,shade}
  ctx.props.push(ctx.lighting.lamp)
  // No window looks out of here; the evening switch still wants a sky to fade.
  ctx.lighting.sky={material:{opacity:0}}

  const ground=group(ctx.scene,0,0,0)
  paving(ground)
  flowerbed(ground,-3.8,2.2,1.9)
  flowerbed(ground,5.3,4.35,2.1)
  for(let k=-1;k<2;k++){
    flowers(ctx,-3.8+k*.62,2.2,k+1)
    flowers(ctx,5.3+k*.68,4.35,k+4)
  }
  catHouse(ground,2.65,.28,-1.1)
  cat(ground,2.2,.28,-.4)
  fence(ground)
  bush(ground,6.45,3.3,.9)
  grass(ground)

  chest(ctx,'o-glove',-5.35,.15,1.3,'#8a6f9e')
  cupboard(ctx,'o-pots',4.2,-4.45)
  chest(ctx,'o-bags',6,-4.45,1.8,'#a5744c')
  chest(ctx,'o-toys',6.15,-2.6,1.5,'#6f8ea0')
  bin(ctx,'o-trash',-6,2.05,'#5f8f4e')
  bin(ctx,'o-plastic',-6,3.55,'#4a7fb0')
  compost(ctx,'o-compost',6.15,1.45)
  // A line is hit from a whole unit away, so a highlight frame would steal a neighbour's clicks.
  for(const slot of ctx.slots)for(const frame of slot.glow.children)frame.raycast=()=>{}
  for(const [x,z,w,d] of [[-5.35,.2,1.6,1.1],[4.2,-4.45,1.7,1.1],[6,-4.4,2.1,1.2],[6.15,-2.55,1.9,1.2],[-6,2.05,1.3,1.3],[-6,3.55,1.3,1.3],[6.15,1.45,1.7,1.6]])
    shadow(ctx.scene,x,.012,z,w,d,.3)

  for(const part of [wall,ground])bake(part)
  scatter(ctx)
}
