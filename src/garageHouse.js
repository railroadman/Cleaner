// The garage beside the lobby house: cottage walls and tiles, gate open on a little silver car.
import * as T from 'three'
import {group,box,add,PI} from './models.js'
import {sedan,panes} from './car.js'
import {cream,sunny,wood,darkWood,stones,roof,pane,corner,footing} from './cottage.js'

const shadow='#a8957a'
const lamp=new T.MeshStandardMaterial({color:'#fff6cf',emissive:'#ffd36b',emissiveIntensity:.6,roughness:.3})
const glass=new T.MeshStandardMaterial({color:'#22364a',roughness:.1,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide})

// The same car as inside, scaled to stand with its nose in the gate.
function car(p){
  const g=group(p,0,.1,.45)
  g.scale.setScalar(.85)
  sedan(g,g,g,lamp)
  for(const pane of panes()){
    const m=add(g,new T.Mesh(pane,glass))
    m.receiveShadow=true
  }
}
// A plank leaf hinged at the jamb and folded back against it, so the car shows in the doorway.
function leaf(p,s){
  const g=group(p,s*1.02,0,1.86)
  // Local x runs from the hinge to the free edge.
  g.rotation.y=Math.atan2(-.22,s*.97)
  for(let i=0;i<3;i++)box(g,wood,.14+i*.26,1.23,0,.25,2.22,.09,.03)
  for(const y of [.45,2])box(g,darkWood,.4,y,.065,.78,.14,.04)
  box(g,darkWood,.4,1.23,.065,.11,1.7,.035).rotation.z=-s*.4
}

export function createGarageHouse(parent){
  const g=group(parent,0,0,0)
  box(g,'#9b948a',0,-.05,0,3.9,.3,4,.12)
  box(g,cream,0,1.35,-1.69,3.5,2.5,.22,.03)
  box(g,shadow,0,1.3,-1.56,3.1,2.4,.04)
  for(const s of [-1,1]){
    box(g,cream,s*1.64,1.35,0,.22,2.5,3.6,.03)
    box(g,cream,s*1.38,1.35,1.69,.74,2.5,.22,.03)
    for(const z of [-1.76,1.76])corner(g,s*1.72,z)
    leaf(g,s)
    footing(g,s*1.78,0,s*PI/2,3.2)
    // The same rough stones at the foot as round the house.
    for(let i=0;i<4;i++)box(g,stones[i%3],s*1.86,.14,-1.45+i*.97,.5,.22,.92,.11)
  }
  box(g,cream,0,2.48,1.69,2.75,.26,.22)
  box(g,wood,0,2.39,1.84,3.1,.18,.14,.04)
  roof(g,0,0,0,1.75,2.6,1.35,3.6,sunny,cream)
  pane(g,0,3.1,1.8,0,.4,.3)
  pane(g,1.75,1.65,-.2,PI/2,.62,.62)
  car(g)
  return g
}
