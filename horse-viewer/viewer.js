import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {scene,add,PI} from '../src/models.js'
import {createHorse,coats} from '../src/horse.js'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
// The lights and the angle of the game, but mirrored: the stable is seen from the left and will mirror its lights too.
const sun=add(scene,new T.DirectionalLight(0xfff0dc,2.27),-2.5,10,5)
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:28})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.019
sun.shadow.bias=-.00024
sun.castShadow=true
add(scene,new T.HemisphereLight(0xfff9ee,0xffdecc,1.48),0,1,0)
add(scene,new T.DirectionalLight(0xd4f6ff,.68),5,6,-4)
const camera=new T.OrthographicCamera(-4,4,3,-3,.1,60)
const controls=new OrbitControls(camera,canvas)
controls.target.set(0,1.05,0)
camera.position.setFromSphericalCoords(20,PI/2-.515,-.67).add(controls.target)
controls.minZoom=.5
controls.maxZoom=6
controls.update()

const floor=add(scene,new T.Mesh(new T.CircleGeometry(4.6,64),new T.MeshStandardMaterial({color:'#d3c09a',roughness:.9})))
floor.rotation.x=-PI/2
floor.receiveShadow=true

const start=performance.now()
const horses=['chestnut','grey'].map((name,i)=>{
  const horse=createHorse(coats[name])
  scene.add(horse.root)
  horse.place([-1.05,1.05][i],[.2,-.2][i],[-.25,.1][i])
  return horse
})
// The chestnut grazes, the grey only sniffs at the floor. Both look at each other and at the camera.
horses[0].grass=true
horses.forEach((horse,k)=>{horse.sights=[horses[1-k].root.position,camera.position]})

// The horses walk round an oval on opposite sides, so they do not meet. It is long across the screen, on a phone away from us.
const POINTS=16,long=innerWidth>innerHeight?PI/2-.67:-.67
const oval=n=>{
  const a=n/POINTS*PI*2,u=3*Math.sin(a),v=2*Math.cos(a)
  return [u*Math.sin(long)+v*Math.cos(long),u*Math.cos(long)-v*Math.sin(long)]
}
// The point of the oval next to a horse.
function spot(horse){
  const {x,z}=horse.root.position,far=n=>Math.hypot(oval(n)[0]-x,oval(n)[1]-z)
  let near=0
  for(let n=1;n<POINTS;n++)if(far(n)<far(near))near=n
  return near
}
let walking=false
const acts={walk(){walking=true}}
for(const act of ['eat','drink','greet','idle'])acts[act]=()=>{
  walking=false
  for(const horse of horses){
    if(horse.moving)horse.walk([])
    horse.act(act)
  }
}
for(const button of document.querySelectorAll('button'))button.onclick=acts[button.dataset.do]
function step(dt){
  if(walking){
    const at=horses.map(spot)
    horses.forEach((horse,k)=>{
      // The one that has come too close to the other from behind waits.
      const gap=(at[1-k]-at[k]+POINTS)%POINTS
      if(!horse.moving&&gap>5)horse.walk(Array.from({length:POINTS*20},(_,i)=>oval(at[k]+2+i)))
      else if(horse.moving&&gap<4)horse.walk([])
    })
  }
  for(const horse of horses)horse.update(dt)
}
window.viewer={horses,step,camera,controls,built:performance.now()-start}

function resize(){
  const w=innerWidth,h=innerHeight,half=Math.max(3.05,(w>h?4.6:3)*h/w)
  Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half})
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.setSize(w,h,false)
}
addEventListener('resize',resize)
resize()
let last=0
renderer.setAnimationLoop(time=>{
  // The first frame and the one after a hidden tab are long.
  const dt=Math.min((time-last)/1000,.05)
  last=time
  step(dt)
  controls.update()
  renderer.render(scene,camera)
})
