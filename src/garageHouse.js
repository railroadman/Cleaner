// The garage beside the lobby house: cottage walls and tiles, gate open on a little mint car.
import * as T from 'three'
import {group,box,ring,add,PI} from './models.js'
import {sedan,panes} from './car.js'
import {plaster,wood,darkWood,stones,roof,pane,corner,footing,bush} from './cottage.js'

const tyre='#2f343a',shadow='#a8957a'
const lamp=new T.MeshStandardMaterial({color:'#fff6cf',emissive:'#ffd36b',emissiveIntensity:.6,roughness:.3})
const glass=new T.MeshStandardMaterial({color:'#bfe4f2',roughness:.2,transparent:true,opacity:.4,depthWrite:false,side:T.DoubleSide})

// The same sedan as inside, scaled to stand with its nose in the gate.
function car(p){
  const g=group(p,0,.1,.45)
  g.scale.setScalar(.85)
  sedan(g,g,g,lamp)
  for(const pane of panes()){
    const m=add(g,new T.Mesh(pane,glass))
    m.receiveShadow=true
  }
}
// A plank leaf hinged at the jamb and swung out onto the drive.
function leaf(p,s){
  const g=group(p,s*1.36,0,1.86)
  // Local x runs from the hinge to the free edge.
  g.rotation.y=Math.atan2(-.41,s*.91)
  for(let i=0;i<4;i++)box(g,wood,.17+i*.33,1.23,0,.31,2.22,.09,.03)
  for(const face of [-.065,.065]){
    for(const y of [.45,2])box(g,darkWood,.66,y,face,1.26,.14,.04)
    box(g,darkWood,.66,1.23,face,.12,1.95,.035).rotation.z=-.64
  }
}

export function createGarageHouse(parent){
  const g=group(parent,0,0,0)
  box(g,'#9b948a',0,-.05,0,3.9,.3,4,.12)
  // Gravel drive from the gate.
  box(g,'#d8d0bf',0,-.18,2.75,2.7,.05,1.9)
  box(g,plaster,0,1.35,-1.69,3.5,2.5,.22,.03)
  box(g,shadow,0,1.3,-1.56,3.1,2.4,.04)
  for(const s of [-1,1]){
    box(g,plaster,s*1.64,1.35,0,.22,2.5,3.6,.03)
    box(g,plaster,s*1.56,1.35,1.69,.4,2.5,.22,.03)
    for(const z of [-1.76,1.76])corner(g,s*1.72,z)
    leaf(g,s)
    footing(g,s*1.78,0,s*PI/2,3.2)
  }
  box(g,plaster,0,2.48,1.69,2.75,.26,.22)
  box(g,wood,0,2.39,1.84,3.1,.18,.14,.04)
  roof(g,0,0,0,1.75,2.6,1.35,3.6)
  pane(g,0,3.1,1.8,0,.4,.3)
  pane(g,1.75,1.65,-.2,PI/2,.62,.62)
  // A spare tyre or two and greenery by the walls.
  for(let i=0;i<3;i++){
    ring(g,tyre,2.15,.0+i*.24,.95,.27,.12).rotation.x=PI/2
    ring(g,stones[2],2.15,.02+i*.24,.95,.15,.035).rotation.x=PI/2
  }
  bush(g,-2,1.6,.9)
  bush(g,2.05,-1.3,1.1)
  car(g)
  return g
}
