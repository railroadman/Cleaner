import * as T from 'three'
import {scene,add,PI,types,setTime} from './models.js'
import {icons,tools,grip,glove,gloveGrip} from './icons.js'
import {RoomSound} from './sound.js'
import {tween,stop,follow,releasePointer,pointerTool,useTool,toolBusy,hands,splash} from './motion.js'
import {kitchenGroups,kitchenFloor,kitchenFits,underTable,onTable,tableTop,shelve,mixShelves} from './kitchen.js'
import {createYard} from './yard.js'
import {bathGroups,bathFloor,bathFits,shelveBath,bathPose} from './bathroom.js'
import {garageGroups,garageFloor,garageFits,garageShelve,garagePose} from './garage.js'
import {outsideGroups,outsideFloor,outsideFits,outsideShelve,outsidePose} from './outside.js'
import {createRoom,items,slots,jobs,doors,props,plants,lighting} from './room.js'
import {floorY,fits} from './layout.js'
import {suspendTimer,setupTimer,startTimer,chargeSearch,chargeMistake,finishTimer,saveTimer,timerSummary} from './timer.js'

const $=sel=>document.querySelector(sel)
const canvas=$('#room')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
// The house around the yard is cut off at its edges.
renderer.localClippingEnabled=true
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const camera=new T.OrthographicCamera(-9,9,6,-6,.1,100)
const sun=add(scene,new T.DirectionalLight(0xfff0dc,2.27),2.5,10,5)
Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:28})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.normalBias=.019
sun.shadow.bias=-.00024
sun.castShadow=true
const ambient=add(scene,new T.HemisphereLight(0xfff9ee,0xffdecc,1.48),0,1,0)
const rim=add(scene,new T.DirectionalLight(0xd4f6ff,.68),-5,6,-4)
const warm=add(scene,new T.PointLight(0xffc588,0,11),1.46,4.49,-.224)
// The kitchen and the bathroom sort things onto labelled shelves; the living room has its own rules.
const roomText={
  living:{won:'В гостиной порядок!',open:'Откройте шкаф',first:'Сначала откройте шкаф нажатием на дверцы',door:'Шкаф',table:'Протереть стол',names:{}},
  kitchen:{won:'На кухне порядок!',open:'Откройте холодильник',first:'Сначала откройте холодильник',door:'Холодильник',table:'Протереть столешницу',names:{}},
  bath:{won:'В ванной порядок!',open:'Откройте зеркало',first:'Сначала откройте зеркало',door:'Зеркало',table:'Протереть раковину',glass:'Протереть зеркало',names:{'Стол':'Раковина','Окно':'Зеркало','Ковёр':'Коврик'}},
  garage:{won:'В гараже порядок!'},
  outside:{won:'Вокруг дома порядок!'}
}
// What differs from place to place. `size` is half the floor; `tools` are indexes into the tool list.
const ROOM={x:5.3,z:4.4}
const rules={
  living:{size:ROOM,tools:[0,1,2,3,4],surfaces:true,doorKey:'shirt',floor:floorY,fits},
  kitchen:{size:ROOM,tools:[0,1,2,3],surfaces:true,doorKey:'fridge',groups:kitchenGroups,floor:kitchenFloor,fits:kitchenFits,shelve,pose:it=>kitchenPose(it)},
  bath:{size:ROOM,tools:[0,1,2,3],surfaces:true,doorKey:'cream',groups:bathGroups,floor:bathFloor,fits:bathFits,shelve:shelveBath,pose:bathPose},
  // No doors and no surface buttons; its cleaning tasks are listed by group.
  outside:{size:{x:7,z:5},tools:[0,4],groups:outsideGroups,floor:outsideFloor,fits:outsideFits,shelve:outsideShelve,pose:outsidePose,tasks:[]},
  garage:{size:{x:7,z:5},tools:[0,5,7,8,6,2],gloves:true,groups:garageGroups,floor:garageFloor,fits:garageFits,shelve:garageShelve,pose:garagePose,
    tasks:['Вымыть пол','Отмыть масло','Убрать мусор','Убрать пыль','Протереть окно и верстак','Помыть машину']}
}
let alarm,current=null,rule=rules.living,kitchen=false,shelved=false,words=roomText.living,storageKey,groups,doorKey,initialized=false,winDelay
const readout=$('#clockReadout')
let evening=false,readoutTimer,warmth=0
// The kitchen is lit softer and filmic, so its materials keep their depth.
function light(id){
  const soft=id==='kitchen'
  renderer.toneMapping=soft?T.ACESFilmicToneMapping:T.NoToneMapping
  renderer.toneMappingExposure=soft?1.08:1
  return soft?{sun:2.75,dusk:1.9,fill:1.02,fade:.3}:{sun:2.27,dusk:1.62,fill:1.48,fade:.48}
}
function setEvening(value,animate=true){
  evening=value
  document.body.classList.toggle('evening',value)
  document.querySelectorAll('#daylight button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(value))))
  const from=lighting.sky.material.opacity,day=light(current.id)
  function adjust(_,u){
    const f=T.MathUtils.lerp(from,Number(value),u)
    lighting.sky.material.opacity=f
    sun.color.set(0xfff0dc).lerp(new T.Color(0xffd9a0),.6*warmth).lerp(new T.Color(0xabb4ff),f)
    sun.intensity=day.sun-day.dusk*f
    ambient.color.set(0xfff9ee).lerp(new T.Color(0xa39cd8),f)
    ambient.groundColor.set(0xffdecc).lerp(new T.Color(0x9f7499),f)
    ambient.intensity=day.fill-day.fade*f
    rim.color.set(0xd4f6ff).lerp(new T.Color(0x988fff),f)
    warm.intensity=12*f
    lighting.lamp.light.intensity=shelved?1.8+6*f:3+12*f
    if(shelved){
      warm.position.set(.2,3.16,-1.86)
      warm.intensity=10*f
    }else warm.position.set(1.46,4.49,-.224)
    lighting.lamp.shade.emissiveIntensity=lighting.lamp.light.visible?.28+.88*f:0
    draw()
  }
  if(animate)tween(lighting,620,adjust)
  else adjust(1,1)
}
function tick(){
  const now=new Date()
  setTime(now)
  readout.textContent=now.toTimeString().slice(0,8)
  if(!document.hidden)draw()
}
function showClock(){
  clearTimeout(readoutTimer)
  readout.hidden=false
  tick()
  readoutTimer=setTimeout(()=>readout.hidden=true,6000)
}
let zoom=1,yaw=.67
const center=new T.Vector3(),offset=new T.Vector2()
function resize(){
  if(!current)return
  const w=innerWidth,h=innerHeight
  if(canvas.clientWidth!==w||canvas.clientHeight!==h||!canvas.style.width){
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(w,h)
  }
  const small=w<=730||h<=650
  const top=h<=530?10:small?54:16,bottom=h<=530?82:small?106:125
  frameRoom(w,h,top,bottom,rule.size)
  draw()
}
function frameRoom(w,h,top,bottom,{x:X,z:Z}){
  const pitch=.515
  const reach=Math.ceil(X*1.55),shade=sun.shadow.camera
  if(shade.right!==reach){
    Object.assign(shade,{left:-reach,right:reach,top:reach,bottom:-reach})
    shade.updateProjectionMatrix()
  }
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(28)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const bounds=new T.Box3()
  for(let x of [-X-.23,X+.23])for(let z of [-Z-.25,Z+.25])for(let y of [-.59,(x<0||z<0)?4.84:0])
    bounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse))
  const size=bounds.getSize(new T.Vector3())
  bounds.getCenter(center)
  const scale=Math.min((w-30)/size.x,(h-top-bottom)/size.y)*zoom
  const cx=center.x+offset.x,cy=center.y+(top-bottom)*.5/scale+offset.y
  Object.assign(camera,{left:cx-w/2/scale,right:cx+w/2/scale,bottom:cy-h/2/scale,top:cy+h/2/scale})
  camera.updateProjectionMatrix()
}

const hint=$('#hint'),marker=$('#marker'),choices=$('#choices'),modal=$('#modal')
const finder=$('#findItem'),locator=$('#locator'),tag=locator.querySelector('span')
let found=null,lastFound=-1
const hintsKey='cleaner.hints'
let hints=false
try{hints=localStorage.getItem(hintsKey)==='true'}catch{}
const audio=new RoomSound()
let selected=null,tool=0,surface='',target=null,press=null,opened=false
let noticeTimer,markerTimer,renderPending=false
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0)
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const world=(p,y=0)=>p.localToWorld(vec(0,y,0))
function screen(v){
  const n=v.clone().project(camera)
  return new T.Vector2((n.x+1)*innerWidth/2,(1-n.y)*innerHeight/2)
}
function draw(shadows=false){
  if(!current)return
  if(shadows)renderer.shadowMap.needsUpdate=true
  if(renderPending)return
  renderPending=true
  requestAnimationFrame(()=>{
    renderPending=false
    if(!current)return
    renderer.render(scene,camera)
    drawLocator()
    if(alarm&&!readout.hidden){
      const pt=screen(world(alarm.p,.82))
      readout.style.left=T.MathUtils.clamp(pt.x,58,innerWidth-58)+'px'
      readout.style.top=Math.max(pt.y-12,42)+'px'
    }
    if(target){
      const at=screen(world(target.p,target.height||0))
      marker.style.left=Math.max(68,Math.min(innerWidth-68,at.x))+'px'
      marker.style.top=Math.max(44,at.y-14)+'px'
    }
  })
}
function drawLocator(){
  locator.hidden=!found||found.done||!!selected||tool!==0
  if(locator.hidden)return
  const locked=found.place==='wardrobe'&&!wardrobeAccessible()
  const pt=screen(locked?world(lighting.wardrobeLabel):world(found.p,found.height))
  const size=locked?38:T.MathUtils.clamp(found.r*found.scale*innerWidth/(camera.right-camera.left)*2.4,32,100)
  locator.style.width=locator.style.height=size+'px'
  locator.style.left=pt.x+'px'
  locator.style.top=pt.y+'px'
  locator.classList.toggle('below',pt.y<size/2+56)
  const name=locked?'Открой шкаф · '+found.title:found.title+' → '+types[found.key][1]
  if(tag.textContent!==name)tag.textContent=name
  const margin=tag.offsetWidth/2+6
  tag.style.marginLeft=(T.MathUtils.clamp(pt.x,margin,innerWidth-margin)-pt.x)+'px'
}
function findItem(list){
  if(press||selected||toolBusy())return
  const pool=list.filter(it=>!it.done)
  if(!pool.length)return
  const it=pool.find(o=>items.indexOf(o)>lastFound)||pool[0]
  toggleTasks(false)
  selectTool(0)
  fit()
  found=it
  lastFound=items.indexOf(it)
  chargeSearch(()=>audio.play('time'))
  audio.play('select')
  save()
  draw()
}
// `asked` shows a name even with hints off: the pointer has been waiting for it.
function mark(obj,title,ms=0,asked=false){
  if(obj&&!hints&&!asked)return
  clearTimeout(markerTimer)
  markerTimer=null
  target=obj
  marker.hidden=!obj
  if(!obj)return
  marker.textContent=title
  draw()
  if(ms)markerTimer=setTimeout(()=>mark(null),ms)
}
// Three seconds of the pointer resting on a thing tell what it is.
let dwell=null,dwellTimer
function dwellOn(it){
  if(it===dwell)return
  clearTimeout(dwellTimer)
  if(dwell&&target?.p===dwell.p&&!markerTimer)mark(null)
  dwell=it
  if(it)dwellTimer=setTimeout(()=>mark({p:it.p,height:.53},it.title,0,true),3000)
}
function sparkle(p){
  const at=screen(world(p))
  for(let i=0;i<8;i++){
    const star=document.createElement('i')
    star.style.left=at.x-10+'px';star.style.top=at.y-12+'px'
    star.textContent='✦'
    $('#burst').append(star)
    const a=i*PI/4,r=32+23*Math.random()
    star.animate([{transform:'scale(.25)'},{opacity:1,offset:.55},
      {transform:'translate('+r*Math.cos(a)+'px,'+(r*Math.sin(a)-15)+'px) scale(.6)',opacity:0}],
      {duration:680,easing:'ease-out'}).onfinish=()=>star.remove()
  }
}
const soundOf=it=>it.title==='Трещотка'?'ratchet':it.key
function playAt(name,p,material){
  const pan=T.MathUtils.clamp(screen(world(p)).x/innerWidth*2-1,-.78,.78)
  audio.play(name,material,pan)
}
function notice(message='',time=2000){
  clearTimeout(noticeTimer)
  if(!hints){hint.textContent='';return}
  hint.textContent=message||(selected?selected.title+' в руке · Отпустите над подсвеченной секцией':tools[tool][1])
  if(message)noticeTimer=setTimeout(()=>notice(),time)
}
function dialog(title,body,ok,action,cancel='Отмена'){
  modal.className=''
  modal.querySelectorAll(':scope>i').forEach(bit=>bit.remove())
  modal.querySelector('h2').textContent=title
  modal.querySelector('div').innerHTML=body
  $('#cancel').hidden=!action
  $('#cancel').textContent=cancel
  $('#ok').textContent=ok
  $('#ok').onclick=()=>{modal.close();action?.()}
  $('#cancel').onclick=()=>modal.close()
  modal.showModal()
}
let resetting=false
function reset(){
  resetting=true
  try{localStorage.removeItem(storageKey)}catch{}
  try{sessionStorage.setItem('cleaner.restart',current.id)}catch{}
  location.reload()
}
function save(){
  if(resetting||!current)return
  try{
    localStorage.setItem(storageKey,JSON.stringify({
      version:shelved?7:5,evening,timer:saveTimer(),opened,
      furniture:shelved?Object.fromEntries(props.filter(o=>o.move).map(o=>[o.kind,o.open])):undefined,
      found:found&&!found.done?items.indexOf(found):-1,
      items:items.map(it=>it.slot?slots.indexOf(it.slot):[it.origin.x,it.origin.z,it.angle,it.origin.y,it.scale,it.place,it.pose]),
      games:items.filter(it=>it.key==='game').map(it=>it.level),
      tasks:[...jobs,...plants].map(j=>j.done?true:j.step||false),sound:audio.enabled,
      floor:jobs.find(j=>j.rub)?.save(),
      lamp:lighting.lamp.light.visible,
      pillows:items.filter(it=>it.key==='pillow').map(it=>!!it.straight)
    }))
  }catch{}
}
function wardrobeAccessible(){
  return !doors.length||opened&&doors[0].progress>=.999
}
function setDoors(open,animate=true){
  if(open===opened)return
  if(animate)playAt(open?'open':'close',doors[0].p)
  opened=open
  const initial=doors[0]?.progress||0
  const move=(_,u)=>{
    const f=T.MathUtils.lerp(initial,open?1:0,u)
    doors.forEach(door=>{
      door.progress=f
      // The hinge stays fixed at the front corner throughout the swing.
      door.p.rotation.y=door.s*PI*.5*f
      if(!door.panels){
        door.panels=door.p.children.slice(0,door.width?undefined:2)
        for(const panel of door.panels){
          panel.material=panel.material.clone()
          panel.material.transparent=true
        }
        const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(door.width||.963,door.height||3.532,.111)),new T.LineBasicMaterial({color:'#9c6036',transparent:true,opacity:.46}))
        outline.position.x=-door.s*(door.width/2||.486)
        // The decorative outline must not intercept taps on adjacent shelves.
        outline.raycast=()=>{}
        door.p.add(outline)
        door.outline=outline
      }
      const reveal=T.MathUtils.smoothstep(f,.3,.92)
      door.outline.visible=reveal>.1
      door.panels.forEach((panel,i)=>{
          panel.material.opacity=1-reveal*(door.width?(i>1?.75:.913):(i?.955:.9))
        panel.material.depthWrite=reveal===0
        panel.castShadow=reveal<.7
      })
    })
    draw(true)
  }
  if(animate)tween(doors,530*Math.abs(initial-Number(open))||1,move)
  else move(1,1)
}
// Put-away pillows are props with a slot too; only furniture that moves can be a drawer.
const drawerOf=it=>props.find(o=>o.move&&o.slot?.key===it.dest)
function drawerLocked(it){
  const drawer=drawerOf(it)
  return !!drawer&&(!drawer.open||drawer.progress<1)
}
function slide(obj){
  const start=obj.progress,end=Number(obj.open)
  tween(obj,420*Math.abs(end-start)||1,(_,u)=>{
    obj.progress=T.MathUtils.lerp(start,end,u)
    obj.move(obj.progress)
    draw(true)
  })
}
function toggleProp(obj){
  if(obj.move){
    obj.open=!obj.open
    playAt(obj.open?'open':'close',obj.front,obj.kind)
    slide(obj)
    notice(obj.name?obj.name+(obj.open?' открыт':' закрыт'):obj.kind==='drawer'?(obj.open?'Ящик открыт':'Ящик закрыт'):(obj.open?'Тумба открыта':'Тумба закрыта'))
    save()
    return
  }
  if(obj.kind==='lamp'){
    obj.light.visible=!obj.light.visible
    obj.shade.emissiveIntensity=obj.light.visible?(evening?1.16:.28):0
    notice(obj.name+(obj.light.visible?' включён':' выключен'))
  }else{
    obj.straight=!obj.straight
    const start=obj.p.rotation.y
    tween(obj,380,(t,u)=>{
      obj.p.rotation.y=T.MathUtils.lerp(start,obj.straight?0:-obj.s*.18,u)
      obj.p.position.y=.155+.16*Math.sin(t*PI)
      draw(true)
    })
    notice(obj.straight?'Подушка стоит ровно':'Подушка лежит под углом')
  }
  playAt(obj.kind==='lamp'?'switch':'pillow',obj.p);save();draw()
}
function putAway(it,slot){
  it.done=true;it.slot=slot
  it.blob.visible=false
  const {p,key,i}=it
  slot.p.add(p)
  p.rotation.set(0,0,0)
  if(shelved){rule.shelve(it);draw();return}
  if(key==='pillow'){
    it.s=i===0?-1:1
    it.kind='pillow'
    p.position.set(it.s*1.38,.155,-.307)
    p.rotation.set(PI/2-.27,it.straight?0:-it.s*.18,0)
    p.scale.setScalar(1)
    props.push(it)
  }else if(key==='picture'||key==='poster'){
    p.position.set(0,0,-.063)
    p.rotation.x=PI/2
    p.scale.setScalar(1/.695)
  }else if(key==='game'){
    it.level??=items.filter(other=>other!==it&&other.slot===slot).length
    p.position.set(-.221,-.49+.202*it.level,-.355)
    p.scale.setScalar(.797)
  }else if(key==='figure'){
    p.position.set((i%5-2)*.452,i<5?-.419:-.347,i<5?-.18:-.578)
    p.rotation.y=.33
    p.scale.setScalar(1)
  }else if(it.dest==='top'){
    const x={camera:-.962,clock:.906,binoculars:-.196}[key]
    p.position.set(x,-.32,key==='binoculars'?.104:.009)
    p.rotation.y=.44
    p.scale.setScalar(key==='camera'?1.26:key==='clock'?1.21:1)
  }else if(key==='globe'){
    p.position.set(.596,-.369,0)
    p.scale.setScalar(1)
  }else if(key==='book'){
    p.position.set(-.398+i*.176,-.012,-.32)
    p.rotation.set(PI/2,PI/2,0,'YXZ')
    p.scale.setScalar(.87)
  }else if(key==='socks'||key==='linen'){
    const socks=key==='socks'
    p.position.set(socks?(i-1.5)*.367:(i-1)*.485,-.31,-.265)
    p.scale.setScalar(socks?.585:.67)
  }else if(it.dest==='shirt'){
    const right=key==='wear'||key==='sweater'
    const row={wear:i,cap:4,shorts:1,shirt:i+2,jeans:0,sweater:2}[key]
    p.position.set(right?.53:-.56,[.276,.973,1.706,2.432,3.159][row]-2.018,-.431)
    p.scale.setScalar(right?.71:.665)
  }else if(it.dest==='desk'){
    const [x,z,s]=key==='sketch'?[.257,-.294,.78]:key==='pencils'?[-.456,-.366,.87]:
      [[-.454,.035,.72],[-.408,.453,.69],[.509,.112,.81]][i]
    p.position.set(x,.002,z)
    p.rotation.y=key==='sketch'?-.08:.06
    p.scale.setScalar(s)
  }else{
    const n=i+(['vehicle','sport'].includes(key)?2:0)
    const back=n>=3
    p.position.set((n%3-1)*.404,back?-.345:-.488,back?-.754:-.365)
    p.rotation.y=it.dest==='car'?.06:.29
    p.scale.setScalar(it.dest==='plush'?.56:it.dest==='car'?.533:.674)
  }
  draw()
}
// A job may take several tools in turn: `steps` lists them and `step` counts the finished ones.
// The washed car flashes once a light runs over it.
function gleam(){
  const car=lighting.car,from=performance.now()
  if(!car?.clean)return
  requestAnimationFrame(function run(now){
    const t=Math.max(0,Math.min(1,(now-from)/1500))
    car.sweep(t);draw()
    if(t<1)requestAnimationFrame(run)
  })
}
function finishJob(j,animate=false){
  // The grime on the floor is mopped away by hand, not in one click.
  if(j.wipe){j.done=true;j.wipe();return}
  // A part of the car has no decal: its mud and foam are painted on the car itself.
  if(j.part!==undefined){
    j.step++
    if(j.step===j.steps.length)j.done=true
    else j.tool=j.steps[j.step]
    j.onStep()
    if(animate&&j.done)gleam()
    return
  }
  const used=j.tool,last=!j.steps||j.step>=j.steps.length-1
  const from=j.p.material?.opacity
  if(j.steps)j.step++
  if(last)j.done=true
  else j.tool=j.steps[j.step]
  const reached=j.step
  function step(t){
    if(j.droop){
      // Watered flowers straighten up and stretch.
      const rise=Math.max(0,(t-.33)/.67),up=rise+Math.sin(PI*rise)*.22
      j.leaves.scale.y=.45+.55*up
      j.leaves.rotation.x=.95*(1-up)
    }else if(j.leaves){
      const rise=Math.max(0,(t-.33)/.67)
      const scale=rise+Math.sin(PI*rise)*.77
      j.leaves.scale.set(1+.18*scale,1+.13*scale,1+.18*scale)
      j.leaves.rotation.z=.087*Math.sin(4*PI*rise)*(1-rise)
    }else{
      // An earlier step only loosens the dirt; the last one takes it away.
      const remaining=1-Math.min(1,t*1.29)*(last?1:.55)
      j.p.material.opacity=from*remaining
      if(used===3||used===5)j.p.scale.set(j.size*remaining,(j.tall||j.size)*remaining,1)
      j.p.visible=!last||t<1
    }
    if(t===1){
      j.onStep?.(reached)
    }
    draw(!!j.leaves&&t===1)
  }
  if(!animate){step(1);return}
  const duration=j.leaves?1230:960
  playAt(j.leaves?'water':['','mop','cloth','vacuum','','shopvac','sponge','solvent','washer'][used],j.p)
  useTool(tool,()=>screen(world(j.p,j.reach??(j.leaves?1.12:0))),duration,step,()=>sparkle(j.p))
}
function readSave(card){
  let data
  try{data=JSON.parse(localStorage.getItem(card.storage))}catch{}
  // Earlier kitchen saves ended with the two watering tasks.
  if(card.id==='kitchen'&&data?.tasks?.length===13){
    data.tasks=data.tasks.slice(0,-2)
    data.needsShelfLayout=true
  }
  // Keep completed categories across the replacement of water, sugar and salt.
  // Loose objects get new safe positions because the cabinet and shelves moved.
  if(card.id==='kitchen'&&data?.items?.length===65&&data.version<=6){
    const old=data.items
    const collected=old.every(Number.isInteger)
    const order=[...old.slice(0,48),...Array(7).fill(collected?0:null),...old.slice(52,57),...old.slice(61)]
    data.items=order.map(value=>Number.isInteger(value)?0:null)
    const i=data.found
    data.found=i<48?i:i>=52&&i<57?i+3:i>=61?i-1:-1
    data.needsShelfLayout=data.legacyKitchen=true
  }
  if(card.id==='kitchen'&&data?.items?.length===64&&data.tasks?.length===11){
    data.items.splice(32,0,...Array(21).fill(null))
    if(data.found>=32)data.found+=21
    data.tasks.push(false)
    // A finished kitchen is unfinished again, so its stopped clock starts over.
    if(data.timer?.phase==='done')data.timer=null
  }
  // The car grew three washable parts; a car already washed stays washed.
  if(card.id==='garage'&&data?.tasks?.length===35){
    const clean=data.tasks.slice(-9).every(t=>t===true)
    data.tasks.push(clean,clean,clean)
  }
  return data
}
function restore(){
  const data=readSave(current)
  if(!data||data.tasks?.length!==jobs.length+plants.length)return
  // Older rooms stored slot indices and had two cameras, two clocks and two cups.
  if(!data.version&&data.items?.length===17){
    const first={plush:6,car:8,ball:10,shirt:12,book:14}
    data.items=items.map(it=>{
      if(it.i>1&&it.key!=='book')return null
      const old=data.items[first[it.key]+it.i]
      if(typeof old!=='number')return null
      const options=slots.filter(s=>s.key===it.dest)
      return slots.indexOf(options[it.key==='book'?old:0])
    })
    data.pillows=[]
  }
  if(({2:22,3:30,4:56})[data.version]===data.items?.length&&data.items){
    // Preserve completed work, including the socks that formerly went in the wardrobe.
    data.items=items.map((it,i)=>{
      if(typeof data.items[i]!=='number')return null
      return it.key==='socks'?slots.findIndex(s=>s.key==='socks'):data.items[i]
    })
    data.opened=true
    data.timer=null
  }
  if(data.items?.length!==items.length)return
  for(const obj of props){
    if(!obj.move)continue
    obj.open=data.furniture?.[obj.kind]??obj.open
    obj.progress=Number(obj.open)
    obj.move(obj.progress)
  }
  evening=!!data.evening
  items.forEach((it,i)=>{
    let dest=data.items[i]
    if(data.legacyKitchen&&Number.isInteger(dest))dest=slots.findIndex(slot=>slot.key===it.dest)
    if(Array.isArray(dest)){
      const [x,z,a,y,scale,place,pose]=dest
      it.pose=pose
      it.p.rotation.y=it.angle=a
      it.place=place;it.scale=scale;it.p.scale.setScalar(scale)
      it.origin.set(x,y,z);it.p.position.copy(it.origin)
      // Saves made before the dining table may have left things where it stands.
      if(kitchen&&place==='floor'&&underTable(x,z,it.r)){
        const free=floorTarget(it,it.origin)
        if(free){it.origin.set(free.x,kitchenFloor(free.x,free.z)+.008,free.z);it.p.position.copy(it.origin)}
      }
    }else if(slots[dest]?.key===it.dest){
      if(it.key==='pillow')it.straight=!!data.pillows?.[it.i]
      if(it.key==='game')it.level=data.games?.[it.i]
      putAway(it,slots[dest])
    }
  })
  jobs.find(j=>j.rub)?.load(data.floor)
  // `true` is a finished job, a number is how many of its steps are done.
  ;[...jobs,...plants].forEach((job,i)=>{
    const saved=data.tasks[i]
    if(saved===true)while(!job.done)finishJob(job)
    else for(let n=0;n<saved;n++)finishJob(job)
  })
  const lamp=props.find(p=>p.kind==='lamp')
  lamp.light.visible=data.lamp!==false;lamp.shade.emissiveIntensity=lamp.light.visible?.28:0
  if(!initialized)audio.enable(data.sound!==false)
  if(data.version>=5&&items[data.found]&&!items[data.found].done){
    found=items[data.found]
    lastFound=data.found
  }
  return {timer:data.timer,opened:data.opened,needsShelfLayout:data.needsShelfLayout}
}

function makeGroups(){
 const sorting=shelved?rule.groups.map(([key,name])=>[key==='plates'?'Тарелки':name,items.filter(i=>i.dest===key),0]):[
 ['Мягкие игрушки',items.filter(i=>i.dest==='plush'),0],
 ['Мячи и транспорт',items.filter(i=>['ball','car'].includes(i.dest)),0],
 ['Фигурки в ящик',items.filter(i=>i.key==='figure'),0],
 ['Игры на полку',items.filter(i=>i.key==='game'),0],
 ['Оптика и часы',items.filter(i=>i.dest==='top'),0],
 ['Подушки на диван',items.filter(i=>i.key==='pillow'),0],
 ['Повесить картины',items.filter(i=>['picture','poster'].includes(i.key)),0],
 ['Книги и глобус',items.filter(i=>['book','globe'].includes(i.key)),0],
 ['Одежда в шкаф',items.filter(i=>i.dest==='shirt'),0],
 ['Бельё в тумбочку',items.filter(i=>i.dest==='linen'),0],
 ['Носки в тумбочку',items.filter(i=>i.dest==='socks'),0],
 ['Для рисования',items.filter(i=>i.dest==='desk'),0],
 ]
 const watering=plants.length?[['Полить растения',plants,4]]:[]
 if(rule.tasks)return [...sorting,...rule.tasks.map(name=>[name,jobs.filter(j=>j.group===name)]),...watering]
 return [...sorting,
 ['Вымыть пол',jobs.filter(j=>j.tool===1),1,'Пол'],
 [words.table,jobs.filter(j=>j.name==='Стол'),2,'Стол'],
 [words.glass||'Вымыть окно',jobs.filter(j=>j.name==='Стекло'),2,'Окно'],
 ['Пропылесосить',jobs.filter(j=>j.tool===3),3,'Ковёр'],
 ...watering
]
}
function progress(win=false){
  const all=[...items,...jobs,...plants]
  const n=all.filter(j=>j.done).length
  const percent=Math.round(n*100/all.length)+'%'
  $('#fill').style.width=percent
  $('#percent').textContent=percent
  const sorted=items.filter(it=>it.done).length
  const finished=sorted===items.length
  $('#itemCount').textContent='Вещи '+sorted+'/'+items.length
  const left=all.length-n
  finder.disabled=!left
  finder.querySelector('b').hidden=finished
  finder.querySelector('span').textContent=!left?'Всё убрано!':finished?'Осталась уборка: '+left:'Найти вещь'
  finder.title=!left?'Всё убрано':finished?'Показать, где ещё грязно':'Показать одну вещь · штраф 30 секунд'
  if(finished&&n<all.length)$('#itemCount').textContent='Уборка '+(n-sorted)+'/'+(all.length-sorted)
  // The garage light grows warmer as it gets tidier.
  const glow=rule.tasks?n/all.length:0
  if(glow!==warmth){warmth=glow;setEvening(evening,false)}
  if(lighting.reward){
    lighting.reward.visible=n===all.length
    if(n===all.length){
      for(const o of props)if(o.move&&o.open){o.open=false;slide(o)}
      draw(true)
    }
  }
  $('#tasks').replaceChildren()
  groups.forEach(([name,list,t,s])=>{
    const done=list.filter(j=>j.done).length
    const paid=t===0&&done<list.length
    const fee=paid?'<em>+30 с</em>':''
    const b=button('#tasks',paid?'Найти · '+name+' (+30 с)':name,'<i>'+(done===list.length?'✓':'')+'</i>'+name+'<b>'+done+'/'+list.length+'</b>'+fee,()=>{
      const obj=list.find(j=>!j.done)
      if(!obj)return
      if(paid){findItem(list);return}
      // A group without a fixed tool takes the one its first unfinished job needs now.
      toggleTasks(false);selectTool(t??obj.tool,s);fit()
      mark({p:obj.p,height:t===4?1.5:0},obj.name||'Полить',2800)
    })
    b.disabled=done===list.length
    b.classList.toggle('done',b.disabled)
  })
  if(n===all.length){
    const message=words.won
    notice(message,60000)
    if(win){
      audio.play('win')
      winDelay=setTimeout(celebrate,1450)
    }
  }
}
function celebrate(){
  const {time,note}=timerSummary()
  dialog($('#roomTitle').textContent,
    '<p class="score" style="left:28.7%"><b>'+time+'</b><small>'+note+'</small></p>'+
    '<p class="score" style="left:73%"><b>'+items.length+'</b></p>',
    'Начать сначала',reset,'Домой')
  $('#cancel').onclick=()=>{modal.close();showMenu()}
  modal.className='win'
  for(let i=0;i<90;i++){
    const bit=document.createElement('i')
    bit.style.cssText='left:'+Math.random()*100+'%;background:'+['#ff6b6b','#ffc13b','#4ecdc4','#6c8cff','#ff8fd0','#7ed957'][i%6]+
      ';animation-delay:'+(-Math.random()*4)+'s;animation-duration:'+(2.6+Math.random()*2)+'s'
    modal.append(bit)
  }
}
function showDirt(){
  const job=[...jobs,...plants].find(j=>!j.done)
  if(!job||press||toolBusy())return
  const plant=plants.includes(job)
  toggleTasks(false)
  selectTool(plant?4:job.tool,rule.surfaces&&job.tool===2?(job.name==='Стол'?'Стол':'Окно'):undefined)
  fit()
  mark({p:job.p,height:plant?job.reach??1.5:0},plant?'Полить':job.name,2800)
}
function complete(){
  if(found?.done)found=null
  if(items.every(it=>it.done))finishTimer()
  mark(null);save();progress(true);draw()
}
function toggleTasks(open){
  $('#tasks').hidden=!open
  $('#summary').setAttribute('aria-expanded',String(open))
}
function button(selector,title,html,fn,cls=''){
  const b=document.createElement('button')
  if(selector==='#actions'||selector==='#view')b.title=title
  b.setAttribute('aria-label',title);b.className=cls;b.innerHTML=html;b.onclick=fn
  $(selector).append(b)
  return b
}
function fit(){
  zoom=1;yaw=.67;offset.set(0,0);resize()
}
function pan(x,y){
  const {size}=rule
  offset.set(T.MathUtils.clamp(x,-size.x-.7,size.x+.7),T.MathUtils.clamp(y,-size.z-.6,size.z+.6))
  resize()
}
function changeView(value,angle=0){
  zoom=T.MathUtils.clamp(zoom*value,.83,2.65)
  yaw=T.MathUtils.clamp(yaw+angle,.225,1.298)
  if(zoom<=1)offset.set(0,0)
  resize()
}
function setup(){
  finder.onclick=()=>items.every(it=>it.done)?showDirt():findItem(items)
  setEvening(evening,false)
  document.querySelectorAll('#daylight button').forEach((b,i)=>b.onclick=()=>{
    if(evening===!!i)return
    setEvening(!!i);save();audio.play('select')
  })
  tick()
  setInterval(tick,1000)
  document.addEventListener('visibilitychange',tick)
  // A fast flick can suppress the next synthetic click on mobile.
  const summary=$('#summary')
  summary.onpointerup=e=>{
    if(e.pointerType==='touch'&&e.isPrimary)toggleTasks($('#tasks').hidden)
  }
  summary.onclick=e=>{
    if(e.pointerType!=='touch'&&!e.sourceCapabilities?.firesTouchEvents)toggleTasks($('#tasks').hidden)
  }
  button('#actions','Как играть',icons.help,()=>{
    dialog('Как играть',`
      <label class="setting">Показывать подсказки<input type="checkbox" id="hints" role="switch"></label>
      <details class="mix"><summary>Громкость звука</summary>
        <label>Эффекты<input data-channel="effects" type="range" min="0" max="100"></label>
        <label>Природа<input data-channel="nature" type="range" min="0" max="100"></label>
        <label>Дождь<input data-channel="rain" type="range" min="0" max="100"></label>
        <label>Музыка<input data-channel="music" type="range" min="0" max="100"></label>
      </details>
      <small class="music-credit"><a href="https://www.scottbuckley.com.au/library/meanwhile/" target="_blank" rel="noopener noreferrer">Meanwhile</a> by Scott Buckley · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a><br>www.scottbuckley.com.au · Фрагмент, обработан для повтора.</small>
      <p><b>Поиск.</b> Нажмите «Найти вещь» или выберите категорию с отметкой «+30 с» в списке задач. Кольцо покажет вещь, а подпись подскажет, куда её убрать. Каждый поиск добавляет 30 секунд к результату.</p>
      <p><b>Ошибки.</b> Если отпустить вещь над чужой секцией, к времени добавится 7 секунд. На пол можно бросать без штрафа.</p>
      <p><b>Сборка.</b> Отсчёт начинается с первого поиска или поднятия вещи. Нажмите на таймер, чтобы выбрать лимит. При обратном отсчёте штраф вычитается из оставшегося времени. После сигнала можно продолжать.</p>
      ${current.id==='outside'?`<p><b>Разберите вещи.</b> Зажмите вещь и перетащите её на место. Инструменты вешают на крючки, перчатки и фартуки убирают в сундук. Сундуки, шкаф и баки сначала откройте нажатием. Ветки, сорняки и листья несите в компост. Лейкой полейте поникшие цветы на клумбах — они поднимутся.</p>`:current.id==='garage'?`<p><b>Разберите вещи.</b> Зажмите вещь и перетащите её в нужную секцию: инструменты на стенд с крючками, мелочи в ящики верстака, остальное на стеллаж, в шкаф и на крючки. Нажмите на ящик, чтобы открыть или закрыть его: в закрытый ящик ничего не положить.</p>
      <p><b>Наведите чистоту.</b> Выберите инструмент на панели и проведите по грязи или нажмите на пятно. Масло сначала сбрызните растворителем, а потом смойте мойкой. Машину мойте вручную: зажмите губку и натрите каждую деталь пеной, а потом так же смойте мойкой. Мусор и пыль соберите промышленным пылесосом. Не забывайте о безопасности: в гараже работают в перчатках. Часть вещей стоит не на своих местах. Список задач открывается по нажатию на название гаража.</p>`:`<p><b>Разберите вещи.</b> Зажмите вещь и перетащите её на место. ${current.id==='bath'?'Каждой вещи нужна полка, крючок или подставка с подходящей надписью. Мыльные пузыри, шампуни и лаки стоят на открытых полках, халаты висят на штанге.':kitchen?'Поставьте тарелки в сушилку у мойки, а кастрюли на полку под специями. Сковородки поставьте в отсек рядом с холодильником. Сыр, молоко и яйца уберите в холодильник. Открывайте и закрывайте его нажатием руки.':'Загляните в шкаф и на полки. Принадлежности для рисования положите на стол, глобус поставьте на книжный шкаф.'}</p>
      <p><b>Наведите чистоту.</b> Выберите инструмент и проведите по грязи или нажмите на пятно. ${current.id==='bath'?'Проверьте полки: часть вещей стоит не на своих местах. Крема убираются в шкафчик за зеркалом: открывайте и закрывайте зеркало нажатием руки.':kitchen?'Проверьте полки — часть вещей стоит не на своих местах. Пол грязный весь: водите шваброй, зажав кнопку, а пятна трите дольше.':'Лейкой полейте растения.'} Список задач открывается по нажатию на название комнаты.</p>
      ${current.id==='bath'?'':kitchen?'<p>Под мойкой есть полка для тряпок и губок. Фрукты и овощи положите в разные деревянные ящики. Нажмите на «Приборы», чтобы открыть или закрыть ящик. Вилки и ложки можно положить только в открытый ящик. Дверца под сушилкой тоже открывается нажатием. Ножи повесьте на магнитную планку под светильником рядом с окном.</p>':`<p>Часы, бинокль и фотоаппарат поставьте на верхнюю полку. Нажмите на часы на полке, чтобы увидеть точное время. Картины повесьте на крючки у окна и над стеллажом.</p>
      <p><b>Тумбочка у дивана.</b> На верхнюю полку сложите бельё, на нижнюю — носки. Остальную одежду уберите в большой шкаф. Открывайте и закрывайте дверцы нажатием руки.</p>
      <p>Рукой можно поправить подушки и включить торшер.</p>`}`}
      <p>Домик возвращает к выбору комнаты и останавливает таймер. Колесо меняет масштаб. Клавиши 1–${rule.tools.length} выбирают инструмент, Q и E поворачивают комнату, Esc отменяет выбор.</p>`,'Понятно')
    const toggle=$('#hints')
    for(const slider of modal.querySelectorAll('[data-channel]')){
      const id=slider.dataset.channel
      slider.value=audio.levels[id]
      slider.oninput=()=>audio.volume(id,slider.valueAsNumber)
      slider.onchange=()=>{if(id==='effects')audio.play('select')}
    }
    toggle.checked=hints
    toggle.onchange=()=>{
      hints=toggle.checked
      try{localStorage.setItem(hintsKey,String(hints))}catch{}
      mark(null);notice()
    }
  },'round')
  const mute=button('#actions','Звук',audio.enabled?icons.sound:icons.mute,()=>{
    audio.enable(!audio.enabled);mute.innerHTML=audio.enabled?icons.sound:icons.mute
    mute.setAttribute('aria-pressed',audio.enabled);save();audio.play('select')
  },'round')
  mute.setAttribute('aria-pressed',audio.enabled)
  const home=button('#actions','Выбор комнаты','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><path d="M2 11 12 3l10 8m-17-2v12h5v-7h4v7h5V9"/></svg>',showMenu,'round')
  home.id='rooms'
  home.onpointerup=e=>{
    if(e.pointerType==='touch'&&e.isPrimary&&document.elementFromPoint(e.clientX,e.clientY)===home)showMenu()
  }
  button('#actions','Начать заново',icons.reset,()=>dialog('Начать заново?','<p>Вещи снова окажутся в разных местах комнаты, а прогресс уборки сбросится.</p>','Заново',reset),'round')
  for(const [name,icon,fn] of [
    ['Повернуть влево','left',()=>changeView(1,-.16)],['Отдалить','minus',()=>changeView(.83)],
    ['Вся комната','fit',fit],['Приблизить','plus',()=>changeView(1.2)],['Повернуть вправо','right',()=>changeView(1,.16)]
  ])button('#view',name,icons[icon],fn)
  tools.forEach(([name,,svg],i)=>button('#tools',name,'<small>'+(i+1)+'</small>'+svg+name,()=>selectTool(i),'tool'))
}
function selectTool(i,choice=''){
  if(!rule.tools.includes(i))return
  cancel()
  if(tool!==i||surface!==choice)audio.play('select')
  tool=i;surface=choice
  releasePointer(tool)
  document.querySelectorAll('.tool').forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
  choices.replaceChildren()
  if(i>0&&i<4&&rule.surfaces){
    for(const [name,n] of [['Пол',1],['Стол',2],['Окно',2],['Ковёр',3]]){
      const shown=words.names[name]||name
      const b=button('#choices',shown,shown,()=>selectTool(n,name))
      const active=n===tool&&(!choice||name===choice)
      b.classList.toggle('chosen',active)
      b.setAttribute('aria-pressed',active)
    }
  }
  notice()
}

function clearHold(e){
  selected=null;press=null;mark(null);sign()
  for(const slot of slots){
    slot.glow.visible=false
    slot.glow.material.opacity=.49
  }
  releasePointer(tool,e)
  notice();draw()
}
function cancel(){
  const it=selected
  clearHold()
  if(it)land(it)
}

// Keep the model in the camera plane while dragging. It clears the furniture,
// and its final approach runs in the coordinate system of the chosen shelf.
function carry(it){
  const pos=it.pointer
  const lift=it.lift
  const units=(camera.right-camera.left)/innerWidth
  const above=pos.touch?53:34
  const point=vec(pos.x/innerWidth*2-1,1-(pos.y-above*lift)/innerHeight*2,0)
  const depth=it.origin.clone().project(camera).z
  point.z=depth-.18*lift
  point.unproject(camera)
  const size=it.scale+lift*(1-it.scale+T.MathUtils.clamp(42*units,.38,1.05))
  point.y-=itemHeight(it)*size
  it.p.position.copy(it.origin).lerp(point,lift)
  it.p.rotation.set(-.14*lift,it.angle+.22*lift,.12*lift)
  if(it.spin)it.spin.rotation.z=pos.x*.012
  it.p.scale.setScalar(size)
  it.blob.material.opacity=.44*(1-lift)
  draw()
}
function pointerPos(e){
  return {x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'}
}
function pick(it,e){
  startTimer()
  stop(it)
  selected=it
  it.visual.traverse(child=>{if(child.isMesh)child.castShadow=false})
  draw(true)
  it.pointer=pointerPos(e)
  it.blob.visible=true
  if(it.blob.parent!==current.root)current.root.attach(it.blob)
  it.blob.position.copy(it.origin)
  it.blob.position.y+=.002
  pointerTool(0,true);follow(e)
  tween(it,215,t=>{
    it.lift=1-Math.pow(1-t,3)
    carry(it)
  })
  if(drawerLocked(it)){
    mark({p:drawerOf(it).slot.tag},'Откройте ящик')
    playAt('pick',it.p,soundOf(it));notice('Нажмите на «'+types[it.key][1]+'», чтобы открыть ящик')
    return
  }
  if(it.dest===doorKey&&!wardrobeAccessible()){
    mark({p:lighting.wardrobeLabel,height:0},words.open)
    playAt('pick',it.p,soundOf(it));notice(words.first)
    return
  }
  const matches=slots.filter(s=>s.key===it.dest)
  for(const s of matches)s.glow.visible=hints||it===found
  mark({p:matches.at(-1).p,height:matches[0].h/2},types[it.key][1])
  playAt('pick',it.p,soundOf(it));notice()
}
// Rotate the model independently of its shadow, then rest it on its lowest point.
function poseItem(it,pose){
  if(!shelved&&it.key!=='figure'&&it.key!=='plush')return
  const m=it.visual
  it.pose=pose
  m.removeFromParent()
  m.position.set(0,0,0)
  m.rotation.set(pose===3?-PI/2:0,0,[0,PI/2,-PI/2,0,PI][pose])
  if(shelved&&pose===0){
    it.height=it.uprightHeight
    it.p.add(m)
    return
  }
  const bounds=new T.Box3().setFromObject(m,true)
  bounds.getCenter(m.position).negate()
  m.position.y=-bounds.min.y
  it.height=(bounds.max.y-bounds.min.y)/2
  it.p.add(m)
}
const roomPose=it=>rule.pose(it)
function kitchenPose(it){
  // Flat objects can turn over, but shouldn't balance on a thin edge.
  if(['plates','clean','knives','cutlery','pans'].includes(it.key))return Math.random()<.45?4:0
  // Everything else stands, lies on either side or its back, or is upside down.
  const options=[0,1,2,3,4]
  return options[Math.floor(Math.random()*options.length)]
}
function scatterPoses(){
  const poses=[1,2,3,4,0]
  for(const it of items){
    if(it.done)continue
    if(shelved){
      it.uprightHeight=it.height
      if(['floor','counter','table'].includes(it.place))poseItem(it,it.pose??roomPose(it))
      continue
    }
    if(!['figure','plush'].includes(it.key))continue
    if(it.pose!=null){poseItem(it,it.pose);continue}
    if(it.place==='floor'||it.place==='sofa'){
      if(!poses.length)poses.push(1,2,3,4,0)
      poseItem(it,poses.splice(Math.floor(Math.random()*poses.length),1)[0])
    }else poseItem(it,Math.random()<.25?4:0)
  }
}
function floorTarget(it,at){
  if(Math.abs(at.x)>rule.size.x+.25||Math.abs(at.z)>rule.size.z+.25)return null
  const other=items.filter(o=>o!==it&&!o.done&&o.place==='floor')
  let fallback=null,best=Infinity
  for(let ring=0;ring<=32;ring++){
    const radius=ring*.135,samples=Math.max(1,ring*6)
    for(let j=0;j<samples;j++){
      const a=j*2*PI/samples
      const x=at.x+Math.cos(a)*radius,z=at.z+Math.sin(a)*radius
      if(!rule.fits(x,z,it.r))continue
      let clearance=2
      for(const o of other){
        const d=Math.hypot(x-o.origin.x,z-o.origin.z)/(it.r+o.r)
        clearance=Math.min(clearance,d)
        if(clearance<.69)break
      }
      if(clearance>=1.02)return {x,z}
      const score=radius+(1-clearance)*4
      if(clearance>=.69&&score<best){fallback={x,z};best=score}
    }
    if(fallback&&radius>=best)return fallback
  }
  return fallback
}
// A hung thing swings briefly about its top.
function sway(it){
  const m=it.visual,top=it.top
  tween(m,800,t=>{
    const a=.15*Math.sin(t*PI*5)*(1-t)
    m.rotation.z=a
    m.position.set(top*Math.sin(a),top*(1-Math.cos(a)),0)
    draw()
  })
}
function land(it,slot=null,short=false,thrown=false){
  stop(it)
  const m=it.visual,from=m.position.clone(),turn=m.quaternion.clone()
  if(slot&&it.pose)poseItem(it,0)
  if(thrown)poseItem(it,shelved?roomPose(it):1+Math.floor(Math.random()*4))
  const to=m.position.clone(),finalTurn=m.quaternion.clone()
  const p=it.p
  const start=p.position.clone(),rot=p.quaternion.clone(),scale=p.scale.x
  if(slot){
    putAway(it,slot)
    slot.p.worldToLocal(start)
    rot.premultiply(slot.p.getWorldQuaternion(new T.Quaternion()).invert())
  }else{
    p.position.copy(it.origin)
    p.rotation.set(0,it.angle,0)
    p.scale.setScalar(it.scale)
    it.blob.position.copy(it.origin)
    it.blob.position.y+=.002
    it.blob.visible=true
  }
  const end=p.position.clone(),endRot=p.quaternion.clone(),endSize=p.scale.x
  tween(it,thrown?490:short?300:slot?320:385,(t,u)=>{
    if(thrown){
      const t1=Math.min(t/.76,1)
      u=t1*t1
    }
    m.position.lerpVectors(from,to,u)
    m.quaternion.slerpQuaternions(turn,finalTurn,u)
    const bounce=Math.sin(t*PI)
    p.position.lerpVectors(start,end,u)
    p.position.y+=thrown?(t<.76?.42*Math.sin(t/.76*PI):.096*Math.sin((t-.76)/.24*PI)):(short?.34:slot&&it.key==='figure'?.69:.18)*bounce
    p.quaternion.slerpQuaternions(rot,endRot,u)
    p.scale.setScalar(T.MathUtils.lerp(scale,endSize,u)+(short?.15:0)*bounce)
    if(!slot)it.blob.material.opacity=.44*u
    draw()
  },()=>{
    it.visual.traverse(child=>{if(child.isMesh)child.castShadow=true})
    draw(true)
    playAt('place',p,soundOf(it))
    if(slot)sparkle(p)
    if(slot&&it.hangs)sway(it)
  })
}
function point(e){
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
}
function near(e,list,center,minRadius,units){
  const scale=innerWidth/(camera.right-camera.left)
  const pos=new T.Vector2(e.clientX,e.clientY)
  let closest=null,best=Math.max(e.pointerType==='touch'?24:minRadius,scale*units)
  for(const obj of list){
    if(obj.done)continue
    const d=screen(center(obj)).distanceTo(pos)
    if(d<best){best=d;closest=obj}
  }
  return closest
}
const itemHeight=it=>it.height
function itemAt(e){
  const loose=items.filter(it=>!it.done&&(wardrobeAccessible()||it.place!=='wardrobe'))
  const centre=it=>world(it.p,itemHeight(it))
  if(found&&loose.includes(found)&&near(e,[found],centre,17,.29))return found
  return near(e,loose,centre,12,.21)||intersect(loose)||near(e,loose,centre,17,.405)
}
function slotAt(e){
  const tag=slots.find(s=>s.tag&&ray.intersectObject(s.tag,false).length)
  if(tag)return tag
  const intersection=ray.intersectObjects(slots.map(s=>s.hit),false)[0]
  return slots.find(s=>s.hit===intersection?.object)||near(e,slots,s=>world(s.p),15,.41)
}
function destination(e,it){
  const slot=slotAt(e)
  if(slot?.key===it.dest)return slot
  if(shelved){
    const match=slots.find(s=>s.key===it.dest)
    if(ray.intersectObject(match.hit,false).length)return match
  }
  // Also count the raised object's centre, especially when a finger obscures the drop point.
  const at={clientX:e.clientX,clientY:e.clientY-(it.pointer.touch?53:34),pointerType:e.pointerType}
  point(at)
  const above=slotAt(at)
  point(e)
  // Garage sections are small and close: there the thing counts where it is seen.
  if(above?.key===it.dest&&(current.id==='garage'||current.id==='outside'))return above
  if(slot&&(shelved||slot.key==='socks'||slot.key==='linen'))return slot
  return above?.key===it.dest?above:slot
}
function intersect(list){
  const roots=list.map(o=>o.p)
  let hit=ray.intersectObjects(roots,true).find(h=>h.object.visible&&h.object.material.visible)?.object
  while(hit&&!roots.includes(hit))hit=hit.parent
  return list.find(o=>o.p===hit)
}
function drop(e,moved){
  const it=selected
  clearHold(e)
  if(!moved){
    land(it,null,true)
    if(it===alarm){showClock();return}
    notice('Удерживайте кнопку и тяните вещь к секции')
    return
  }
  const slot=destination(e,it)
  if(slot&&slot.key===it.dest){
    if(drawerLocked(it)){
      land(it);audio.play('return');notice('Сначала откройте ящик «'+types[it.key][1]+'»')
      return
    }
    if(it.dest===doorKey&&!wardrobeAccessible()){
      land(it);audio.play('return')
      notice(words.first)
      return
    }
    land(it,slot)
    notice(it.title+' на месте!')
    complete()
    return
  }
  const top=kitchen&&!slot&&ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-tableTop.y),vec())
  if(top&&onTable(top.x,top.z)){
    it.scale=1;it.place='table'
    it.angle+=(Math.random()-.5)*1.6
    it.origin.set(top.x,tableTop.y+.008,top.z)
    land(it,null,false,true);save();notice('Вещь осталась на столе');return
  }
  const at=ray.ray.intersectPlane(ground,vec())
  if(!slot&&at){
    const landing=floorTarget(it,at)
    if(landing){
      const {x,z}=landing
      it.scale=1;it.place='floor'
      it.angle+=(Math.random()-.5)*1.6
      it.origin.set(x,rule.floor(x,z)+.008,z)
      land(it,null,false,true);save();notice('Вещь осталась на полу');return
    }
  }
  land(it)
  // Proximity alone helps aim but is never a penalty.
  if(slot&&(ray.intersectObject(slot.hit,false).length||slot.tag&&ray.intersectObject(slot.tag,false).length)){
    chargeMistake(()=>audio.play('time'))
    save()
    const fee=document.createElement('b')
    fee.textContent='+7 с'
    fee.style.cssText='position:absolute;border-radius:14px;padding:5px 10px;color:white;background:#bd4325;left:'+Math.max(0,Math.min(innerWidth-60,e.clientX-25))+'px;top:'+Math.max(50,e.clientY-45)+'px'
    $('#burst').append(fee)
    fee.animate([{transform:'translateY(0)'},{transform:'translateY(-14px)',offset:.65},{transform:'translateY(-40px)',opacity:0}],{duration:950}).onfinish=()=>fee.remove()
  }
  audio.play('return');notice('Подойдёт секция «'+types[it.key][1]+'»')
}
function scrub(e,feedback=false){
  if(toolBusy())return
  let job
  if(tool===4){
    const available=plants.filter(p=>!p.done)
    job=intersect(available)||near(e,available,obj=>world(obj.p,obj.reach??1.24),21,.35)
  }else{
    const list=jobs.filter(j=>j.part===undefined&&!j.rub&&j.tool===tool&&(!surface||tool!==2||(surface==='Стол'?j.name==='Стол':j.name==='Стекло')))
    job=near(e,list,j=>world(j.p),19,.476)
  }
  if(job){
    finishJob(job,true)
    notice(!job.done&&job.steps?(tool===1?'Ещё потрите пятно':'Теперь смойте мойкой'):['','Чисто!','Чисто!','Крошки собраны!','Растение полито!','Собрано!','Чисто!','Чисто!','Смыто!'][tool])
    complete()
  }else if(feedback){
    const onCar=lighting.car?.touches(ray)
    const other=near(e,jobs.filter(j=>!j.rub&&(j.part===undefined||onCar)),j=>world(j.p),16,.396)
    if(other)notice('Выберите '+(rule.surfaces&&other.tool===2?'тряпку для '+(other.name==='Стол'?'стола':'окна'):['','швабру','тряпку','пылесос','лейку','промышленный пылесос','губку','растворитель','мойку'][other.tool]))
    else if(tool===4)notice(current.id==='outside'?'Полейте цветы на клумбах':'Полейте растения в горшках')
  }
}
// The car is washed by hand: hold the sponge or the washer and go over every part.
function rubCar(){
  let last=performance.now(),heard=0,splashed=0
  requestAnimationFrame(function run(now){
    if(press?.action!=='wash')return
    const car=lighting.car,soap=tool===6
    const got=car.rub(ray,soap,Math.min(.1,Math.max(0,now-last)/1000)*3)
    last=now
    if(got){
      if(now>heard){playAt(soap?'sponge':'washer',car.car);heard=now+900}
      if(now>splashed){splash(tool,press.at.x,press.at.y);splashed=now+110}
      const done=got.ready.map(part=>jobs.find(j=>j.part===part))
      for(const job of done){finishJob(job,true);complete()}
      const [name]=car.parts[got.part],state=car.state(got.part)
      if(done.length)notice(soap?'Намылено! Теперь смойте мойкой':'Чисто!')
      else if(state===(soap?0:1))notice(name+': '+(soap?'намылено ':'смыто ')+Math.min(99,Math.round(got.covered/.88*100))+'%')
      else notice(name+(state===2?': уже чисто':soap?': уже в пене, смойте мойкой':': сначала намыльте губкой'))
      draw()
    }
    requestAnimationFrame(run)
  })
}
// The mop works while it is held down: over the whole floor, and longer on the stains.
function mopFloor(floor){
  let last=performance.now(),heard=0,splashed=0
  requestAnimationFrame(function run(now){
    if(press?.action!=='mop')return
    const amount=Math.min(.1,Math.max(0,now-last)/1000)
    last=now
    const at={clientX:press.at.x,clientY:press.at.y,pointerType:press.type}
    point(at)
    const spot=ray.ray.intersectPlane(ground,vec())
    if(!floor.done&&spot&&floor.rub(spot.x,spot.z,amount)){
      if(now>heard){playAt('mop',floor.p);heard=now+900}
      if(now>splashed){splash(1,press.at.x,press.at.y);splashed=now+130}
      const share=floor.share()
      if(share>=.93){finishJob(floor);complete();notice('Пол вымыт!')}
      else notice('Пол вымыт на '+Math.round(share/.93*100)+'%')
      draw()
    }
    scrub(at)
    requestAnimationFrame(run)
  })
}
// A shelf's name floats above the pointer while it rests there.
const shelfName=$('#shelfName')
let signTimer
function sign(slot,e,ms){
  clearTimeout(signTimer)
  const text=slot?.tag?.userData.text
  shelfName.hidden=!text
  if(!text)return
  shelfName.textContent=text
  shelfName.style.left=e.clientX+'px'
  shelfName.style.top=e.clientY-(e.pointerType==='touch'?44:18)+'px'
  if(ms)signTimer=setTimeout(sign,ms)
}
canvas.addEventListener('pointerdown',e=>{
  if(press||!e.isPrimary)return
  sign()
  if(toolBusy()){follow(e);return}
  if(e.button===2){cancel();return}
  if(e.button!==0)return
  if(innerWidth<1000)toggleTasks(false)
  canvas.setPointerCapture(e.pointerId)
  point(e);follow(e)
  let action='pan',obj=null
  if((tool===6||tool===8)&&lighting.car?.touches(ray)){
    action='wash'
  }else if(tool){
    const floor=jobs.find(j=>j.rub&&j.tool===tool)
    action=floor?'mop':'clean';scrub(e,true)
    obj=floor
  }else{
    const reveal=found?.place==='wardrobe'&&!opened&&near(e,[{p:lighting.wardrobeLabel}],o=>world(o.p),22,.42)
    const it=reveal?null:itemAt(e)
    if(it){pick(it,e);action='drop'}
    else if(alarm?.done&&(intersect([alarm])||screen(world(alarm.p,.37)).distanceTo(new T.Vector2(e.clientX,e.clientY))<20))action='clock'
    else if(reveal||doorKey&&slotAt(e)?.key===doorKey||intersect(doors)||lighting.wardrobeLabel&&intersect([{p:lighting.wardrobeLabel}]))action='doors'
    else if((obj=intersect(props)))action='prop'
    else if((obj=near(e,jobs.filter(j=>!j.rub),j=>world(j.p),14,.372)))action='dirt'
    else if(intersect(plants))action='plant'
  }
  // A finger cannot hover: a tap on a shelf shows its sign for a moment.
  if(e.pointerType==='touch'&&!tool&&action!=='drop')sign(slotAt(e),e,1800)
  press={id:e.pointerId,type:e.pointerType,action,obj,x:e.clientX,y:e.clientY,at:{x:e.clientX,y:e.clientY},moved:false,offset:offset.clone()}
  dwellOn(null)
  if(action==='wash')rubCar()
  if(action==='mop')mopFloor(obj)
})
canvas.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return
  if(press&&!(e.buttons&1)){cancel();return}
  follow(e)
  // The mop keeps moving while a stain is being scrubbed.
  if(press?.action==='mop')press.at={x:e.clientX,y:e.clientY}
  if(toolBusy())return
  point(e)
  if(!press){
    sign(tool||selected||itemAt(e)?null:slotAt(e),e)
    if(!hints&&!found&&!markerTimer)dwellOn(tool?null:itemAt(e))
    if(hints&&!found&&!tool&&!markerTimer){
      const it=itemAt(e)
      if(it&&target?.p!==it.p)mark({p:it.p,height:.53},it.title)
      if(!it&&target)mark(null)
    }
    return
  }
  press.at={x:e.clientX,y:e.clientY}
  if(press.action==='wash'||press.action==='mop')return
  const dx=e.clientX-press.x,dy=e.clientY-press.y
  if(Math.hypot(dx,dy)>5)press.moved=true
  if(!press.moved)return
  if(press.action==='clean')scrub(e)
  else if(selected){
    selected.pointer=pointerPos(e)
    carry(selected)
    if(hints){
      const hover=destination(e,selected)
      for(const s of slots)s.glow.material.opacity=s===hover?.8:.49
    }
  }else{
    const scale=(camera.right-camera.left)/innerWidth
    pan(press.offset.x-dx*scale,press.offset.y+dy*scale)
    resize()
  }
})
canvas.addEventListener('pointerup',e=>{
  if(press?.id!==e.pointerId)return
  point(e)
  const {action,obj,moved}=press
  press=null
  if(action==='drop'&&selected)drop(e,moved)
  else if(action==='clean')scrub(e)
  else if(action==='mop')save()
  else if(!moved){
    if(action==='clock')showClock()
    if(action==='prop')toggleProp(obj)
    if(action==='doors'){setDoors(!opened);save();notice(words.door+(current.id==='bath'?(opened?' открыто':' закрыто'):(opened?' открыт':' закрыт')))}
    if(action==='dirt')notice('Пригодится инструмент «'+tools[obj.tool][0]+'»')
    if(action==='plant')notice('Для полива выберите лейку')
  }
})
canvas.addEventListener('pointercancel',cancel)
canvas.addEventListener('lostpointercapture',e=>{if(press?.id===e.pointerId)cancel()})
addEventListener('blur',()=>{if(press)cancel()})
canvas.addEventListener('pointerleave',e=>{
  if(!press)follow(null)
  dwellOn(null)
  if(e.pointerType!=='touch')sign()
  if(!selected&&!markerTimer)mark(null)
})
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  const old=(camera.right-camera.left)/innerWidth
  changeView(Math.exp(-e.deltaY*.0014))
  if(zoom>1){
    const delta=old-(camera.right-camera.left)/innerWidth
    pan(offset.x+(e.clientX-innerWidth/2)*delta,offset.y+(innerHeight/2-e.clientY)*delta)
  }
},{passive:false})
addEventListener('keydown',e=>{
  if(!current||modal.open||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape')selectTool(0)
  // Keys follow the buttons on screen, not the whole tool list.
  if(/^[1-9]$/.test(e.key)){
    // The focused time limit would take the digit too.
    e.preventDefault()
    selectTool(rule.tools[e.key-1])
  }
  if(e.key==='0')fit()
  // By the key itself, so the Russian layout turns the room too.
  if(e.code==='KeyQ')changeView(1,-.16)
  if(e.code==='KeyE')changeView(1,.16)
})
addEventListener('resize',resize)
const cards=[
  {id:'living',title:'Гостиная',storage:'cleaner.livingRoom.1'},
  {id:'kitchen',title:'Кухня',storage:'cleaner.kitchen.1'},
  {id:'bath',title:'Ванная',storage:'cleaner.bath.3'},
  {id:'garage',title:'Гараж',storage:'cleaner.garage.1'},
  {id:'outside',title:'Вокруг дома',storage:'cleaner.outside.1'}
]
function updateCard(card){
  const data=readSave(card)
  let percent=card.state?.percent
  if(!percent&&data?.items?.length===card.count&&Array.isArray(data.tasks)){
    const n=data.items.filter(Number.isInteger).length+data.tasks.filter(t=>t===true).length
    percent=Math.round(n*100/(card.count+data.tasks.length))+'%'
  }
  const status=percent==='100%'?'Готово ✓':percent&&percent!=='0%'?'Продолжить · '+percent:card.count+' предмет'+(card.count===64?'а':'ов')
  $('#'+card.id+' small').textContent=status
}
function showMenu(){
  if(!current||press||toolBusy())return
  toggleTasks(false);follow(null);mark(null)
  clearTimeout(winDelay)
  suspendTimer();save()
  current.state={timer:saveTimer(),opened,found,lastFound,evening,percent:$('#percent').textContent}
  stop(lighting);stop(doors)
  current.root.visible=false
  updateCard(current);paint(current)
  $('#playfield').hidden=true
  settle()
  $('#lobby').hidden=false
  openClouds(building(current.id));showYard()
  document.body.classList.remove('evening')
  readout.hidden=true
  document.title='Cleaner'
  $('#'+current.id).focus({preventScroll:true})
  current=null
}
function enterRoom(card){
  if(current)return
  current=card
  kitchen=card.id==='kitchen';shelved=card.id!=='living';words=roomText[card.id];rule=rules[card.id]
  storageKey=card.storage
  doorKey=rule.doorKey
  createRoom(card.id)
  alarm=items.find(it=>it.key==='clock')
  groups=makeGroups()
  $('#lobby').hidden=true
  $('#playfield').hidden=false
  yard.stop();audio.place(card.id==='garage'||card.id==='outside'?'garage':'room')
  $('#roomTitle').textContent=card.title
  document.title=card.title+' · Cleaner'
  canvas.setAttribute('aria-label',card.title)
  $('#daylight button:last-child').lastChild.textContent=kitchen?'Ночь':'Вечер'
  opened=false;found=null;lastFound=-1;evening=false
  const saved=card.state||restore()
  if(kitchen&&(!saved||saved.needsShelfLayout))mixShelves(items,slots)
  if(card.state)({found,lastFound,evening}=card.state)
  else scatterPoses()
  // The mirror starts closed: it is a mirror first and a cabinet second.
  const open=saved?.opened??card.id!=='bath'
  opened=!open
  setDoors(open,false)
  setupTimer(saved?.timer,items.some(it=>it.done),save,()=>audio.play('time'),card.id)
  if(!initialized){setup();initialized=true}
  else setEvening(evening,false)
  hands.open=rule.gloves?glove:tools[0][2]
  hands.closed=rule.gloves?gloveGrip:grip
  $('#tools .tool svg').outerHTML=hands.open
  document.querySelectorAll('#tools .tool').forEach((b,i)=>{
    const at=rule.tools.indexOf(i)
    // The buttons stand in the order of the location's list.
    b.style.order=at
    b.hidden=at<0
    b.querySelector('small').textContent=at+1
  })
  $('#tools').classList.toggle('six',rule.tools.length>5)
  canvas.style.width=''
  selectTool(0);progress();fit();save();draw(true)
}
// Draw the illustrations with the same models and camera as the game:
// each room is shown as messy as it currently is.
function paint(card){
  const img=$('#'+card.id+' canvas')
  zoom=1;yaw=.67;offset.set(0,0)
  renderer.setSize(img.width,img.height,false)
  frameRoom(img.width,img.height,12,17,rules[card.id].size)
  card.root.visible=true
  const day=light(card.id)
  sun.intensity=day.sun;ambient.intensity=day.fill
  renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
  const ctx=img.getContext('2d')
  ctx.clearRect(0,0,img.width,img.height)
  ctx.drawImage(canvas,0,0,img.width,img.height)
  card.root.visible=false
}
const yard=createYard($('#yard'))
// A button lies over each building in the picture.
const spots={house:$('#house'),garage:$('#garageSpot')}
const building=id=>id==='garage'?'garage':'house'
function placeHouse(boxes){
  if(!boxes)return
  for(const name in spots){
    const box=boxes[name]
    Object.assign(spots[name].style,{left:box.min.x+'px',top:box.min.y+'px',width:box.max.x-box.min.x+'px',height:box.max.y-box.min.y+'px'})
  }
  // The garage cloud floats above the garage.
  const card=$('#garage'),box=boxes.garage
  card.style.left=T.MathUtils.clamp((box.min.x+box.max.x-card.offsetWidth)/2,8,innerWidth-card.offsetWidth-8)+'px'
  card.style.top=Math.max(28,box.min.y-card.offsetHeight-48)+'px'
}
function showYard(){
  yard.start();placeHouse(yard.resize())
  audio.place('yard')
}
addEventListener('resize',()=>{if(!current)placeHouse(yard.resize())})
// Only one building shows its clouds at a time.
function openClouds(name='house'){
  $('#lobby').classList.add('open')
  $('#lobby').dataset.open=name
  for(const key in spots)spots[key].setAttribute('aria-expanded',String(key===name))
}
// Entering from a cloud: the camera slowly nears the house and the room shows through.
// The room is ready underneath; the start screen only lingers on top, untouchable.
let nearing=null
function approach(card){
  enterRoom(card)
  const lobby=$('#lobby'),house=spots[building(card.id)]
  lobby.hidden=false;lobby.inert=true
  lobby.style.zIndex=50
  lobby.style.transformOrigin=`${house.offsetLeft+house.offsetWidth/2}px ${house.offsetTop+house.offsetHeight*.6}px`
  nearing=lobby.animate([{transform:'none',opacity:1},{opacity:1,offset:.35},{transform:'scale(2.4)',opacity:0}],
    {duration:2200,easing:'cubic-bezier(.45,0,.55,1)'})
  nearing.onfinish=()=>{settle();lobby.hidden=true}
}
function settle(){
  const lobby=$('#lobby')
  nearing?.cancel();nearing=null
  lobby.inert=false
  lobby.style.zIndex=lobby.style.transformOrigin=''
}
// Loose things hop while the pointer is over a room.
let hop=0
function stopHop(card){
  if(!hop)return
  cancelAnimationFrame(hop);hop=0
  if(!current)paint(card)
}
function startHop(card){
  cancelAnimationFrame(hop)
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
  const begin=performance.now()
  function frame(now){
    if(current){hop=0;return}
    const loose=card.items.filter(it=>!it.done),rest=loose.map(it=>it.p.position.y)
    loose.forEach((it,i)=>it.p.position.y+=Math.max(0,Math.sin((now-begin)/130+i*1.7))*.22)
    paint(card)
    loose.forEach((it,i)=>it.p.position.y=rest[i])
    hop=requestAnimationFrame(frame)
  }
  hop=requestAnimationFrame(frame)
}
function preview(card){
  card.root=createRoom(card.id)
  card.items=items
  card.count=items.length
  paint(card)
  updateCard(card)
  const button=$('#'+card.id)
  button.onclick=()=>{stopHop(card);approach(card)}
  button.onpointerenter=e=>{if(e.pointerType==='mouse')startHop(card)}
  button.onpointerleave=()=>stopHop(card)
}
// The logo leaves the middle of the loading screen for its place above the house.
function reveal(){
  const logo=$('#sign img'),loader=$('#loader'),from=logo.getBoundingClientRect()
  document.body.classList.replace('loading','arriving')
  const to=logo.getBoundingClientRect()
  if(to.height){
    const x=from.x+from.width/2-to.x-to.width/2,y=from.y+from.height/2-to.y-to.height/2
    logo.animate([{transform:`translate(${x}px,${y}px) scale(${from.height/to.height})`},{transform:'none'}],
      {duration:1100,easing:'cubic-bezier(.65,0,.25,1)'})
  }
  loader.animate([{opacity:1},{opacity:0}],{duration:900,delay:250,fill:'forwards'}).onfinish=()=>{
    loader.remove();document.body.classList.remove('arriving')
  }
}
async function boot(){
  const begin=performance.now()
  // Let the loading screen reach the display before the heavy 3D work starts.
  await new Promise(done=>requestAnimationFrame(()=>setTimeout(done)))
  await Promise.all([$('#sign img').decode().catch(()=>{}),document.fonts.ready])
  for(const card of cards)preview(card)
  showYard()
  for(const name in spots){
    spots[name].onclick=()=>openClouds(name)
    // Switching buildings waits for the mouse to rest: the way to a cloud may cross the other one.
    let wait
    spots[name].onpointerenter=spots[name].onpointermove=e=>{
      if(e.pointerType!=='mouse')return
      clearTimeout(wait)
      const lobby=$('#lobby'),other=lobby.classList.contains('open')&&lobby.dataset.open!==name
      wait=setTimeout(()=>openClouds(name),other?400:0)
    }
    spots[name].onpointerleave=()=>clearTimeout(wait)
  }
  const hush=$('#hush')
  function showHush(){
    hush.innerHTML=audio.enabled?icons.sound:icons.mute
    hush.setAttribute('aria-pressed',String(audio.enabled))
  }
  showHush()
  hush.onclick=()=>{audio.enable(!audio.enabled);showHush()}
  try{
    const restart=sessionStorage.getItem('cleaner.restart')
    sessionStorage.removeItem('cleaner.restart')
    const card=cards.find(c=>c.id===restart)
    if(card)enterRoom(card)
  }catch{}
  // Long enough to be seen even on a fast machine.
  await new Promise(done=>setTimeout(done,Math.max(0,1200-(performance.now()-begin))))
  reveal()
}
boot()
