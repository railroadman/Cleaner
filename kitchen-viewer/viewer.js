import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const $ = s => document.querySelector(s)
const canvas = $('canvas'), item = $('#item'), part = $('#part'), action = $('#action'), tip = $('#tip')
const palette = { Мята:'#7bd9cc', Бирюза:'#228f85', Коралл:'#ed7356', Мёд:'#ffbc43', Сливки:'#fff0d2', Голубой:'#7caddc', Графит:'#364257' }
const labels = {Body:'Корпус', Front:'Фасад', Door:'Дверца', Grip:'Ручка', Handles:'Ручки', Lid:'Крышка',
  Trim:'Отделка', Pattern:'Узор', Back:'Спинка', Glass:'Стекло', Contents:'Начинка'}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const scene = new T.Scene(), camera = new T.OrthographicCamera(-6,6,4,-4,.05,100)
const ray = new T.Raycaster(), pointer = new T.Vector2()
const objects = new Map(), owner = new Map(), motions = new Map(), originals = new Map()
let renderer, orbit, selected, selectedMotion, drag, frame=0
const invalidate = () => { if (!frame) frame=requestAnimationFrame(render) }
function render(time){
  frame=0
  for (const m of motions.values()){
    if(m.start==null) continue
    const t = reduced.matches ? 1 : Math.min(1,Math.max(0,(time-m.start)/390))
    m.progress = T.MathUtils.lerp(m.from,Number(m.open),t*t*(3-2*t))
    m.move(m.progress)
    if(t<1) invalidate()
    else m.start=null
  }
  renderer.render(scene,camera)
}
function zoom(factor){
  camera.zoom=T.MathUtils.clamp(camera.zoom*factor,orbit.minZoom,orbit.maxZoom)
  camera.updateProjectionMatrix()
  invalidate()
}
function home(){
  camera.zoom=1
  orbit.target.set(0,1.63,-.16)
  camera.position.copy(orbit.target).add(new T.Vector3(3,10.1,14))
  orbit.update()
  resize()
}
function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setSize(w,h,false)
  const top=$('header').getBoundingClientRect().bottom
  const bottom=$('.dock').getBoundingClientRect().top
  const height=Math.max(10.85*h/w,7.52*h/Math.max(h*.56,bottom-top))
  camera.top=height/2
  camera.bottom=-height/2
  camera.right=height*w/h/2
  camera.left=-camera.right
  camera.setViewOffset(w,h,0,(h-top-bottom)/2,w,h)
  camera.updateProjectionMatrix()
  invalidate()
}
function studio(){
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const pmrem=new T.PMREMGenerator(renderer), room=new RoomEnvironment()
  scene.environment=pmrem.fromScene(room,.04).texture
  scene.environmentIntensity=.32
  room.dispose()
  pmrem.dispose()
  scene.add(new T.HemisphereLight(0xfff9f2,0xe7cfba,1.23))
  const sun=new T.DirectionalLight(0xfff3df,1.27)
  sun.position.set(-3,9,4)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:28})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.009
  sun.shadow.bias=-.00018
  scene.add(sun)
  const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({color:0x6b4c30,opacity:.10}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  scene.add(floor)
  orbit=new OrbitControls(camera,canvas)
  orbit.minZoom=.65
  orbit.maxZoom=7
  orbit.maxPolarAngle=Math.PI/2-.055
  orbit.minPolarAngle=.06
  orbit.addEventListener('change',invalidate)
  orbit.addEventListener('start',()=>tip.hidden=true)
  addEventListener('resize',resize)
}
function contactTexture(){
  const cv=document.createElement('canvas')
  cv.width=cv.height=128
  const c=cv.getContext('2d')
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#63371766')
  g.addColorStop(.56,'#63371738')
  g.addColorStop(1,'#63371700')
  c.fillStyle=g
  c.fillRect(0,0,128,128)
  const texture=new T.CanvasTexture(cv)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}
function register(root,shadow){
  const id=root.name, movable=!['Fridge','Cabinet','Sink','Hutch','Stove'].includes(id)
  const data={id,root,movable,home:root.position.clone(),colors:new Map(),parts:[],title:root.userData.title}
  objects.set(id,data)
  root.traverse(o=>{
    if(!o.isMesh) return
    owner.set(o,data)
    const mat=o.material
    o.castShadow=o.receiveShadow=!mat.transparent
    if(mat.transparent) mat.depthWrite=false
    if(mat.name.startsWith(id+'.')){
      const key=mat.name.split('.')[1]
      data.colors.set(key,mat)
      originals.set(mat,mat.color.clone())
    }
  })
  // The Blender empties are located at each hinge or drawer origin.
  for(const child of root.children){
    if(child.isMesh) continue
    const key=child.name.slice(id.length+1), base=child.position.clone()
    let move
    if(key.startsWith('Drawer')) move=f=>child.position.z=base.z+.88*f
    if(key.startsWith('Door')) move=id==='Stove'
      ? f=>child.rotation.x=f*1.565
      : f=>child.rotation.y=(key==='DoorL'?-1:1)*f*1.58
    if(key==='Lid') move=f=>child.position.y=base.y+f*.225
    if(move){
      const m={key,move,open:false,progress:0}
      data.parts.push(m)
      motions.set(child,m)
    }
  }
  const size=new T.Box3().setFromObject(root).getSize(new T.Vector3())
  data.size=size
  const shade=new T.Mesh(new T.PlaneGeometry(1,1),shadow)
  shade.rotation.x=-Math.PI/2
  shade.scale.set(size.x*1.52,size.z*1.42,1)
  shade.position.y=.003
  root.add(shade)
}
function refreshAction(){
  action.textContent=selectedMotion?(selectedMotion.open?'Закрыть':'Открыть'):'Рассмотреть'
  action.setAttribute('aria-expanded',String(!!selectedMotion?.open))
}
function toggle(m){
  m.open=!m.open
  m.start=performance.now()
  m.from=m.progress
  refreshAction()
  invalidate()
}
function select(data,m,color){
  selected=data
  selectedMotion=m || data.parts.at(-1)
  item.value=data.id
  part.replaceChildren()
  for(const key of data.colors.keys()) part.add(new Option(labels[key]||key,key))
  const preferred=['Door','Front','Body','Lid','Pattern'].find(key=>data.colors.has(key))
  part.value=data.colors.has(color)?color:preferred||part.options[0].value
  part.disabled=data.colors.size===1
  refreshAction()
  refreshColors()
}
function refreshColors(){
  const color='#'+selected.colors.get(part.value).color.getHexString()
  $('#picker').value=color
  $('#custom').style.setProperty('--chosen',color)
  $('#custom').classList.toggle('on',!Object.values(palette).includes(color))
  for(const b of document.querySelectorAll('.color')) b.setAttribute('aria-pressed',String(b.value===color))
}
function paint(value){
  selected.colors.get(part.value).color.set(value)
  refreshColors()
  invalidate()
}
function focus(){
  const bounds=new T.Box3().setFromObject(selected.root)
  const direction=camera.position.clone().sub(orbit.target)
  bounds.getCenter(orbit.target)
  camera.position.copy(orbit.target).add(direction)
  camera.zoom=1
  zoom(Math.min(camera.right*1.12,camera.top*.88)/Math.max(...selected.size.toArray()))
  orbit.update()
}
function reset(){
  for(const [mat,c] of originals) mat.color.copy(c)
  for(const data of objects.values()) data.root.position.copy(data.home)
  for(const m of motions.values()){
    m.start=null
    m.open=false
    m.progress=0
    m.move(0)
  }
  select(objects.get('Fridge'))
  home()
}
function controls(){
  const groups=new Map()
  for(const data of [...objects.values()].sort((a,b)=>a.title.localeCompare(b.title,'ru'))){
    const category=data.root.userData.category
    if(!groups.has(category)){
      const group=document.createElement('optgroup')
      group.label=category
      groups.set(category,group)
      item.append(group)
    }
    groups.get(category).append(new Option(data.title,data.id))
  }
  for(const [name,color] of Object.entries(palette)){
    const b=document.createElement('button')
    b.className='color'
    b.title=name
    b.setAttribute('aria-label',name)
    b.value=b.style.backgroundColor=color
    b.onclick=()=>paint(color)
    $('#custom').before(b)
  }
  item.onchange=()=>{select(objects.get(item.value));focus()}
  part.onchange=refreshColors
  $('#picker').oninput=e=>paint(e.target.value)
  action.onclick=()=>selectedMotion?toggle(selectedMotion):focus()
  $('#plus').onclick=()=>zoom(1.25)
  $('#minus').onclick=()=>zoom(.8)
  $('#home').onclick=home
  $('#reset').onclick=reset
  $('#help').onclick=()=> $('dialog').showModal()
  $('#count').textContent=objects.size+' предмет'
  $('.dock').hidden=false
  $('#status').hidden=true
  reset()
}
function pick(e){
  pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  ray.setFromCamera(pointer,camera)
  const hits=ray.intersectObjects([...owner.keys()],false)
  const hit=hits[0]
  if(!hit) return null
  const data=owner.get(hit.object)
  let o=hit.object
  while(o.parent!==data.root) o=o.parent
  return {data,motion:motions.get(o),color:hit.object.material.name.split('.')[1],point:hit.point}
}
function hint(e,text){
  tip.textContent=text
  tip.hidden=false
  tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-8,e.clientX+15))+'px'
  tip.style.top=Math.max(6,e.clientY-43)+'px'
}
function intersect(y){
  return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3())
}
// Surfaces are expressed in the exported scene's world coordinates.
function destination(data){
  const surfaces=[
    [1.598,-1.22,-1.58,2.02,1.38],
    [1.46,3.37,-1.19,2.24,.76],
    ...[2.954,2.266,1.578].map(y=>[y,3.37,-1.762,1.96,.87])
  ]
  if(objects.get('Fridge').parts[0].progress>.9)
    for(const y of [2.788,1.608,.428]) surfaces.push([y,-3.53,-1.473,1.91,.945])
  for(const [y,x,z,w,d] of surfaces){
    const p=intersect(y+Math.min(.16,data.size.y*.44))
    if(!p||Math.abs(p.x-x)>w/2||Math.abs(p.z-z)>d/2)continue
    const dx=Math.max(0,(w-data.size.x)/2),dz=Math.max(0,(d-data.size.z)/2)
    return new T.Vector3(T.MathUtils.clamp(p.x,x-dx,x+dx),y,T.MathUtils.clamp(p.z,z-dz,z+dz))
  }
  const p=intersect(0)
  if(!p)return drag.origin
  p.x=T.MathUtils.clamp(p.x,-5,5)
  p.z=T.MathUtils.clamp(p.z,Math.abs(p.x)<4.67?-.34:-2.6,3.25)
  return p
}
function pointerControls(){
  canvas.addEventListener('pointerdown',e=>{
    tip.hidden=true
    if(e.button!==0||!e.isPrimary||drag) return
    const hit=pick(e)
    if(!hit) return
    drag={...hit,id:e.pointerId,x:e.clientX,y:e.clientY,origin:hit.data.root.position.clone()}
    if(hit.data.movable){
      e.stopImmediatePropagation()
      canvas.setPointerCapture(e.pointerId)
    }
  },true)
  canvas.addEventListener('pointermove',e=>{
    if(!drag){
      if(e.buttons||e.pointerType==='touch') return
      const hit=pick(e)
      canvas.style.cursor=hit&&!hit.data.movable?'pointer':'grab'
      if(hit)hint(e,hit.data.title)
      else tip.hidden=true
      return
    }
    if(e.pointerId!==drag.id)return
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true
    if(!drag.moved||!drag.data.movable)return
    pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
    ray.setFromCamera(pointer,camera)
    drag.target=destination(drag.data)
    drag.data.root.position.copy(drag.target)
    drag.data.root.position.y+=.07
    canvas.style.cursor='grabbing'
    invalidate()
  })
  function release(e){
    if(!drag||drag.id!==e.pointerId) return
    const {data,motion,color,moved,target,origin}=drag
    drag=null
    canvas.style.cursor='grab'
    if(e.type!=='pointerup'){
      data.root.position.copy(origin)
    }else if(!moved){
      select(data,motion,color)
      if(motion) toggle(motion)
    }else if(target){
      data.root.position.copy(target)
      select(data,motion)
    }
    invalidate()
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release,true)
  canvas.addEventListener('pointerleave',()=>tip.hidden=true)
}
async function init(){
  const bytes=Uint8Array.from(atob(KITCHEN_MODEL),c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const model=await new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(),'')
  studio()
  const shadow=new T.MeshBasicMaterial({map:contactTexture(),transparent:true,depthWrite:false,opacity:.62})
  scene.add(model.scene)
  for(const root of model.scene.children) register(root,shadow)
  controls()
  pointerControls()
}
init().catch(error=>{
  console.error(error)
  $('#status').textContent='Не удалось открыть 3D-сцену. Проверьте поддержку WebGL 2 в браузере.'
})
