import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {scene,add,PI} from '../src/models.js'
import {createBird} from '../src/poultryBirds.js'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
// The lights and the angle of the game, seen from the front as the poultry house will be.
const sun=add(scene,new T.DirectionalLight(0xfff0dc,2.27),2.5,10,5)
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:28})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.019
sun.shadow.bias=-.00024
sun.castShadow=true
add(scene,new T.HemisphereLight(0xfff9ee,0xffdecc,1.48),0,1,0)
add(scene,new T.DirectionalLight(0xd4f6ff,.68),-5,6,-4)
const camera=new T.OrthographicCamera(-4,4,3,-3,.1,60)
const controls=new OrbitControls(camera,canvas)
controls.target.set(0,.6,0)
camera.position.setFromSphericalCoords(20,PI/2-.515,.3).add(controls.target)
controls.minZoom=.5
controls.maxZoom=6
controls.update()

const floor=add(scene,new T.Mesh(new T.CircleGeometry(4.8,64),new T.MeshStandardMaterial({color:'#d3b274',roughness:.9})))
floor.rotation.x=-PI/2
floor.receiveShadow=true

// Hens and a turkey in front, geese and the other turkey behind.
const homes=[
  ['hen',0,-2.6,1.2],['hen',1,-1.2,1.2],['hen',2,.2,1.2],['turkey',0,2.2,1.1],
  ['goose',0,-2.5,-1.1],['goose',1,-.8,-1.1],['goose',2,.9,-1.1],['turkey',1,2.6,-1.1]
]
const water=new T.MeshStandardMaterial({color:'#4bb4d8',transparent:true,opacity:.55,depthWrite:false,roughness:.2})
const birds=homes.map(([kind,look,x,z])=>{
  const bird=createBird(kind,look)
  scene.add(bird.root)
  bird.place(x,z,0)
  return bird
})
const puddles=homes.map(([,,x,z])=>{
  const puddle=add(scene,new T.Mesh(new T.CircleGeometry(.62,40),water),x,.012,z)
  puddle.rotation.x=-PI/2
  puddle.visible=false
  return puddle
})

let walking=false
function home(bird,i){
  const [,,x,z]=homes[i]
  bird.place(x,z,0)
}
const round=(i,n)=>{
  const [,,x,z]=homes[i],a=n/10*PI*2
  return [x+Math.sin(a)*.45,z+Math.cos(a)*.45-.45,0]
}
function act(name){
  walking=name==='walk'
  birds.forEach((bird,i)=>{
    puddles[i].visible=name==='swim'
    if(bird.moving||bird.root.position.y)home(bird,i)
    if(name==='walk')return
    if(name==='perch'){
      const [,,x,z]=homes[i]
      bird.walk([[x,z+.3,.65]],()=>setTimeout(()=>bird.walk([[x,z,0]]),1200))
    }else bird.act(name)
  })
}
for(const button of document.querySelectorAll('button'))button.onclick=()=>act(button.dataset.do)
function step(dt){
  birds.forEach((bird,i)=>{
    if(walking&&!bird.moving)bird.walk(Array.from({length:40},(_,n)=>round(i,n+1)))
    bird.update(dt)
  })
}
// A test sets `paused` to move the birds frame by frame itself.
window.viewer={THREE:T,birds,step,camera,controls,paused:false}

function resize(){
  const w=innerWidth,h=innerHeight,half=Math.max(2.6,4.2*h/w)
  Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half})
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.setSize(w,h,false)
}
addEventListener('resize',resize)
resize()
let last=0
renderer.setAnimationLoop(time=>{
  const dt=Math.min((time-last)/1000,.05)
  last=time
  if(!window.viewer.paused)step(dt)
  controls.update()
  renderer.render(scene,camera)
})
