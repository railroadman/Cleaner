import * as T from 'three'
import {tr,startLanguage,lang} from './i18n.js'
import {showFolder,listSaved} from './history.js'
import {scene,add,PI,types,setTime} from './models.js'
import {icons,tools,grip,glove,gloveGrip} from './icons.js'
import {RoomSound} from './sound.js'
import {tween,stop,follow,releasePointer,pointerTool,useTool,toolBusy,hands,splash} from './motion.js'
import {isDish,tubPose} from './dishes.js'
import {isFood,kitchenGroups,kitchenFloor,kitchenFits,underTable,onTable,tableTop,shelve,mixShelves} from './kitchen.js'
import {createYard} from './yard.js'
import {bathFloor,bathFits} from './bathroom.js'
import {bathSorting,bathShelve,bathPose} from './bathItems.js'
import {garageGroups,garageFloor,garageFits,garageShelve,garagePose} from './garage.js'
import {outsideGroups,outsideFloor,outsideFits,outsideShelve,outsidePose} from './outside.js'
import {stableFits} from './stable.js'
import {poultryFits} from './poultry.js'
import {poultryShelve,poultryPose} from './poultryItems.js'
import {inBarrowWay} from './stableWork.js'
import {stableGroups,stableShelve,stablePose} from './stableItems.js'
import {createRoom,items,slots,jobs,doors,props,plants,lighting} from './room.js'
import {floorY,fits,byTv} from './layout.js'
import {suspendTimer,setupTimer,startTimer,chargeSearch,chargeMistake,finishTimer,saveTimer,timerSummary,format,logRun} from './timer.js'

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
// The kitchen sorts things onto labelled shelves; the living room has its own rules.
const roomText={
  living:{won:'В гостиной порядок!',open:'Откройте шкаф',first:'Сначала откройте шкаф нажатием на дверцы',door:'Шкаф',table:'Протереть стол',names:{}},
  kitchen:{won:'На кухне порядок!',open:'Откройте холодильник',first:'Сначала откройте холодильник',door:'Холодильник',table:'Протереть столешницу',names:{}},
  bath:{won:'В ванной порядок!'},
  garage:{won:'В гараже порядок!'},
  outside:{won:'Вокруг дома порядок!'},
  stable:{won:'В конюшне порядок!'},
  poultry:{won:'В птичнике порядок!'}
}
// What differs from place to place. `size` is half the floor; `tools` are indexes into the tool list.
// `back` is the depth seen behind the floor, `tall` the height of the walls, `yaw` the side the camera looks from.
// With `timeAll` the clock runs from the first task to the last one, not only while things are sorted.
// With `guide` the labels that lead to dirt and name its tool are shown with hints off too.
const ROOM={x:5.3,z:4.4}
const rules={
  living:{size:ROOM,tools:[0,1,2,3,4],surfaces:true,doorKey:'shirt',floor:floorY,fits},
  kitchen:{size:ROOM,tools:[0,1,2,3,6],toolHints:{6:'Зажмите кнопку на посуде в мойке и трите'},surfaces:true,doorKey:'fridge',inside:['fruit','veg'],groups:kitchenGroups,floor:kitchenFloor,fits:kitchenFits,shelve,pose:it=>kitchenPose(it)},
  // Seen a little from above, so the floor of the tub and the open drawer show. `counter` counts the cleaning apart.
  bath:{size:ROOM,pitch:.6,tools:[0,2,1,11],toolNames:{2:'Салфетка',11:'Щётка для ванны'},toolWords:{2:'салфетку'},
    toolHints:{1:'Зажмите кнопку и трите лужи',2:'Зажмите кнопку и трите зеркало, раковину и краны',11:'Зажмите кнопку и отмывайте пустую ванну'},
    sorting:bathSorting,floor:bathFloor,fits:bathFits,shelve:bathShelve,pose:bathPose,floorPercent:true,counter:true,timeAll:true,
    tasks:['Спустить воду','Вымыть ванну','Протереть зеркало','Вымыть раковину','Отполировать смесители','Высушить пол','Поставить стирку']},
  // No doors and no surface buttons; its cleaning tasks are listed by group.
  outside:{size:{x:7,z:5},tools:[0,4],groups:outsideGroups,floor:outsideFloor,fits:outsideFits,shelve:outsideShelve,pose:outsidePose,tasks:[],photo:1.12},
  garage:{size:{x:7,z:5},tools:[0,5,7,8,6,2],gloves:true,groups:garageGroups,floor:garageFloor,fits:garageFits,shelve:garageShelve,pose:garagePose,rings:true,
    tasks:['Вымыть пол','Отмыть масло','Убрать мусор','Убрать пыль','Протереть окно и верстак','Помыть машину']},
  stable:{size:{x:7.8,z:5.2,back:4,tall:4},yaw:-.67,tools:[0,9,10,11,2],groups:stableGroups,floor:()=>0,fits:stableFits,shelve:stableShelve,pose:stablePose,
    tasks:['Лошади','Убрать денники','Постелить солому','Вода и сено','Снять паутину','Проход и ворота','Таблички и доски'],timeAll:true,guide:true},
  // Seen from the front: `front` keeps both side walls in the frame, `swing` limits the turn.
  poultry:{size:{x:7.5,z:4.5,back:4,tall:4.3},yaw:0,front:true,swing:[-.5,.5],tools:[0,12,13,10,11,14,15],groups:[],floor:()=>0,fits:poultryFits,
    // With `pairs` a tap on a thing that cannot go yet tells why.
    shelve:poultryShelve,pose:poultryPose,pairs:true,
    sorting:items=>[...['Вещи: курятник','Вещи: гусятник','Вещи: индюшатник','Вещи: проход'].map((name,k)=>[name,items.filter(i=>i.section===k),0]),
      ['Яйца в лотки',items.filter(i=>i.egg),0]],
    toolHints:{10:'Сметите мусор в совок',11:'Потрите пятно щёткой',15:'Стучите по поломке'},
    // With `zones` the panel shows what is clean, with `edges` a thing carried to the edge steps the camera back,
    // and `last` is what the camera looks at when all is done.
    zones:true,edges:true,last:()=>lighting.poultry.trays(),
    tasks:['Птицы','Яйца','Курятник','Гусятник','Индюшатник','Проход'],timeAll:true,guide:true,photo:1.04}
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
  frameRoom(w,h,top,bottom,rule)
  draw()
}
// The walls on the camera's side are cut away, and the light falls from that side.
const sideOf=rule=>rule.front?1:Math.sign(rule.yaw??1)
// What lives in the place: the horses of the stable or the birds of the poultry house.
const actor=()=>lighting.stable||lighting.poultry
function frameRoom(w,h,top,bottom,rule){
  const pitch=rule.pitch??.515,side=sideOf(rule),{x:X,z:Z,back=0,tall=4.84}=rule.size
  sun.position.x=2.5*side;rim.position.x=-5*side
  const reach=Math.ceil(X*1.55),shade=sun.shadow.camera
  if(shade.right!==reach){
    Object.assign(shade,{left:-reach,right:reach,top:reach,bottom:-reach})
    shade.updateProjectionMatrix()
  }
  camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(28)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const bounds=new T.Box3()
  for(let x of [-X-.23,X+.23])for(let z of [-Z-.25,Z+.25])for(let y of [-.59,(rule.front||x*side<0||z<0)?tall:0])
    bounds.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse))
  if(back)for(let x of [-X-.23,X+.23])for(let y of [0,1.6])
    bounds.expandByPoint(new T.Vector3(x,y,-Z-back).applyMatrix4(camera.matrixWorldInverse))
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
      // Stains lie turned and flat: with `guide` the height is counted straight up, not along their own axis.
      const at=screen(rule.guide?world(target.p).add(vec(0,target.height||0,0)):world(target.p,target.height||0)),margin=Math.max(68,marker.offsetWidth/2+6)
      const x=Math.max(margin,Math.min(innerWidth-margin,at.x))
      marker.style.left=x+'px'
      // The tail keeps pointing at the place while the label is held back by the edge.
      marker.style.setProperty('--tail',T.MathUtils.clamp(at.x-x,16-margin,margin-16)+'px')
      marker.style.top=(target.below?at.y+14:Math.max(44,at.y-14))+'px'
    }
    if(actor())drawCalls()
  })
}
// The horses ask to be let out and back: a button floats over each of them.
const calls=$('#calls')
function drawCalls(){
  // Nothing may stop a thing on its way.
  calls.classList.toggle('still',!!selected)
  const shown=[],panel=$('#info').getBoundingClientRect()
  actor().calls.forEach((call,k)=>{
    const b=calls.children[k],need=call(),at=need&&screen(need.at)
    // A label at the barrow says the same.
    b.hidden=!need||target&&target.p===need.advice?.barrow||at.x<0||at.x>innerWidth||at.y<0||at.y>innerHeight
    if(b.hidden)return
    if(b.textContent!==tr(need.text)){
      b.textContent=tr(need.text)
      b.setAttribute('aria-label',need.name)
      b.classList.toggle('advice',!!need.advice)
      // Asked again: the same words may mean the next heap by now.
      b.onclick=()=>{
        const now=call()
        if(now)now.advice?obey(now.advice):handJob(now.job)
      }
    }
    const width=b.offsetWidth,height=b.offsetHeight,y=Math.max(6,at.y-height-9)
    // It keeps to the right of the panel in the corner.
    shown.push({b,width,height,to:at.x,x:T.MathUtils.clamp(at.x-width/2,y<panel.bottom+6?panel.right+6:6,innerWidth-width-6),y})
  })
  // A bubble makes room for the label and for a lower bubble by moving up.
  const placed=marker.hidden?[]:[marker.getBoundingClientRect()]
  for(const one of shown.sort((a,b)=>b.y-a.y)){
    for(const o of placed)
      if(one.x<o.x+o.width+6&&o.x<one.x+one.width+6&&one.y+one.height+9>o.y&&one.y<o.y+o.height+9)one.y=o.y-one.height-9
    placed.push(one)
  }
  for(const {b,width:w,to,x,y} of shown){
    b.style.transform='translate('+x+'px,'+y+'px)'
    b.style.setProperty('--tail',T.MathUtils.clamp(to-x-w/2,20-w/2,w/2-20)+'px')
  }
}
function drawLocator(){
  locator.hidden=!found||found.done||!!selected||tool!==0
  if(locator.hidden)return
  const locked=found.place==='wardrobe'&&!wardrobeAccessible()
  const shut=found.drawer!==undefined&&found.hidden
  const dirty=lighting.dishes&&isDish(found)&&!found.clean,stacked=found.place==='tub'
  const pt=screen(stacked?world(lighting.dishes.slot.p):locked?world(lighting.wardrobeLabel):shut?world(lighting.poultry.drawers.front(found.drawer)):world(found.p,found.height))
  const size=locked?38:T.MathUtils.clamp(found.r*found.scale*innerWidth/(camera.right-camera.left)*2.4,32,100)
  locator.style.width=locator.style.height=size+'px'
  locator.style.left=pt.x+'px'
  locator.style.top=pt.y+'px'
  locator.classList.toggle('below',pt.y<size/2+56)
  const name=stacked?'Нажмите на стопку · '+found.title:dirty&&found.place==='sink'?'Помойте губкой · '+found.title:found.place==='ready'&&!lighting.dishes.top(found)?'Сначала верхние · '+found.title:locked?'Открой шкаф · '+found.title:shut?'Откройте ящик · '+found.title:found.hidden?'Уберите кучу вилами · '+found.title:found.title+' → '+(dirty?'Грязная посуда':types[found.key][1])
  if(tag.textContent!==tr(name))tag.textContent=tr(name)
  const margin=tag.offsetWidth/2+6
  tag.style.marginLeft=(T.MathUtils.clamp(pt.x,margin,innerWidth-margin)-pt.x)+'px'
}
// An egg that is still under a bird or under the cloth is not to be found.
const seekable=it=>!it.done&&!(it.egg&&it.hidden)
function findItem(list){
  if(press||selected||toolBusy())return
  const pool=list.filter(seekable)
  if(!pool.length)return
  const it=pool.find(o=>items.indexOf(o)>lastFound)||pool[0]
  chargeSearch(()=>audio.play('time'))
  seek(it)
}
// The ring shows where this thing lies.
function seek(it){
  toggleTasks(false)
  selectTool(0)
  fit()
  if(lighting.poultry?.drawers.reveal(it))lookIn(it.drawer)
  found=it
  lastFound=items.indexOf(it)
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
  marker.classList.toggle('below',!!obj?.below)
  if(!obj)return
  marker.textContent=title
  draw()
  if(ms)markerTimer=setTimeout(()=>mark(null),ms)
}
// A second of the pointer resting on a thing tells what it is.
let dwell=null,dwellTimer
function dwellOn(it){
  if(it===dwell)return
  clearTimeout(dwellTimer)
  if(dwell&&target?.p===dwell.p&&!markerTimer)mark(null)
  dwell=it
  if(it)dwellTimer=setTimeout(()=>mark({p:it.p,height:.53},it.title,0,true),1000)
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
  hint.textContent=message||(selected?selected.title+' в руке · Отпустите над подсвеченной секцией':rule.toolHints?.[tool]||tools[tool][1])
  if(message)noticeTimer=setTimeout(()=>notice(),time)
}
function dialog(title,body,ok,action,cancel='Отмена'){
  modal.className=''
  modal.querySelector('h2').textContent=title
  modal.querySelector('div').innerHTML=body
  $('#cancel').hidden=!action
  $('#modalRuns').hidden=true
  $('#cancel').textContent=cancel
  $('#ok').textContent=ok
  $('#ok').onclick=()=>{modal.close();action?.()}
  $('#cancel').onclick=()=>modal.close()
  modal.showModal()
}
// The folder of finished runs, with a tab for every room.
function showStats(title,open){
  dialog(title,'','Закрыть')
  modal.className='runs'
  const rooms=cards.map(card=>({id:card.id,title:card.title,items:things(card),
    // A room whose picture is not drawn yet has no photo.
    photo:()=>card.painted?$('#'+card.id+' canvas').toDataURL():''}))
  showFolder(modal.querySelector('div'),rooms,open,format,lang)
}
// The folder opens on this room. It may take the place of an open window: `back` brings that one back.
function showRuns(back){
  showStats('Мои уборки',current.id)
  if(back)modal.addEventListener('close',back,{once:true})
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
      floor:rubbed('Пол')?.save(),counter:rubbed('Стол')?.save(),
      lamp:lighting.lamp.light.visible,
      stable:lighting.stable?.save(),
      poultry:lighting.poultry?.save(),
      bath:lighting.bath?.save(),
      dishes:lighting.dishes?.save(),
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
  if(!open)for(const o of props)if(o.inFridge&&o.open){o.open=false;slide(o)}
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
// What stands behind the door: its own shelf, and the crates of the fridge.
const inside=key=>key===doorKey||!!rule.inside?.includes(key)
// Put-away pillows are props with a slot too; only furniture that moves can be a drawer.
const drawerOf=it=>props.find(o=>o.move&&!o.lid&&o.slot?.key===it.dest)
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
    // Drawers one above the other never stand open together.
    if(obj.open&&obj.exclusive)for(const other of props)if(other!==obj&&other.exclusive===obj.exclusive&&other.open){other.open=false;slide(other)}
    playAt(obj.open?'open':'close',obj.front,obj.kind)
    slide(obj)
    notice(obj.said?obj.said[Number(obj.open)]:obj.name?obj.name+(obj.open?' открыт':' закрыт'):obj.kind==='drawer'?(obj.open?'Ящик открыт':'Ящик закрыт'):(obj.open?'Тумба открыта':'Тумба закрыта'))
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
// The floor or a worktop, rubbed clean by holding the tool over it.
const rubbed=name=>jobs.find(j=>j.rub&&j.name===name)
// A surface rubbed clean flashes: a light runs over it and sparks follow.
function shine(job){
  const from=performance.now()
  requestAnimationFrame(function run(now){
    const t=Math.max(0,Math.min(1,(now-from)/1500))
    job.sweep(t);draw()
    if(t<1)requestAnimationFrame(run)
  })
  job.sparks.forEach((p,i)=>setTimeout(()=>sparkle(p),150+i*170))
}
function finishJob(j,animate=false){
  // The grime on the floor and the worktops is rubbed away by hand, not in one click.
  if(j.wipe){
    j.done=true
    if(animate)shine(j)
    else j.wipe()
    return
  }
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
  if(animate)j.onStart?.()
  function step(t){
    if(j.apply)j.apply(t,reached)
    else if(j.droop){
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
      if(used===3||used===5||used===10)j.p.scale.set(j.size*remaining,(j.tall||j.size)*remaining,1)
      j.p.visible=!last||t<1
    }
    if(t===1){
      j.onStep?.(reached,animate)
    }
    draw(!!j.leaves&&t===1)
  }
  if(!animate){step(1);return}
  // By hand there is no tool to show, nor with the basket or a load that flies off. Plants name no tool at all.
  if(used===0||used===12||j.haul){
    if(j.sound)playAt(j.sound,j.p)
    // Water takes its time.
    tween(j,j.time||700,step,()=>sparkle(j.p))
    return
  }
  const duration=j.leaves?1230:960
  playAt(j.sound||j.leaves&&'water'||['','mop','cloth','vacuum','','shopvac','sponge','solvent','washer','fork','broom','scrub'][used],j.p)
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
  // The cutting boards came later and lie about loose.
  if(card.id==='kitchen'&&data?.items?.length===85){
    data.items.push(...Array(5).fill(null))
    // A finished kitchen is unfinished again, so its stopped clock starts over.
    if(data.timer?.phase==='done')data.timer=null
  }
  // Nor were there any steaks.
  if(card.id==='kitchen'&&data?.items?.length===90){
    data.items.push(...Array(3).fill(null))
    if(data.timer?.phase==='done')data.timer=null
  }
  // Or burgers.
  if(card.id==='kitchen'&&data?.items?.length===93){
    data.items.push(null,null)
    if(data.timer?.phase==='done')data.timer=null
  }
  // The car grew three washable parts; a car already washed stays washed.
  if(card.id==='garage'&&data?.tasks?.length===35){
    const clean=data.tasks.slice(-9).every(t=>t===true)
    data.tasks.push(clean,clean,clean)
  }
  // The first stables had only their horses, then the aisle. The work in the stalls is new, so the horses wait outside.
  if(card.id==='stable'&&[2,16].includes(data?.tasks?.length)){
    for(const k of [0,1])if(data.tasks[k]===true)data.tasks[k]=1
    data.tasks.push(...Array(32-data.tasks.length).fill(false))
    if(data.timer?.phase==='done')data.timer=null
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
    if(Array.isArray(dest)&&!(kitchen&&isFood(it.dest)&&dest[5]==='floor')){
      const [x,z,a,y,scale,place,pose]=dest
      it.pose=pose
      it.p.rotation.y=it.angle=a
      it.place=place;it.scale=scale;it.p.scale.setScalar(scale)
      it.origin.set(x,y,z);it.p.position.copy(it.origin)
      // Saves made before the dining table, the barrow or the television may have left things where they stand.
      if(place==='floor'&&(kitchen?underTable(x,z,it.r):current.id==='stable'?inBarrowWay(x,z,it.r):current.id==='living'&&byTv(x,z,it.r))){
        const free=floorTarget(it,it.origin)
        if(free){it.origin.set(free.x,rule.floor(free.x,free.z)+.008,free.z);it.p.position.copy(it.origin)}
      }
    }else if(slots[dest]?.key===it.dest){
      if(it.key==='pillow')it.straight=!!data.pillows?.[it.i]
      if(it.key==='game')it.level=data.games?.[it.i]
      putAway(it,slots[dest])
    }
  })
  lighting.dishes?.load(data.dishes)
  rubbed('Пол')?.load(data.floor)
  rubbed('Стол')?.load(data.counter)
  // `true` is a finished job, a number is how many of its steps are done.
  ;[...jobs,...plants].forEach((job,i)=>{
    const saved=data.tasks[i]
    if(saved===true)while(!job.done)finishJob(job)
    else for(let n=0;n<saved;n++)finishJob(job)
  })
  // After the jobs: the tub may have been filled again since it was drained.
  lighting.bath?.load(data.bath)
  if(data.stable)lighting.stable?.load(data.stable)
  if(data.poultry)lighting.poultry?.load(data.poultry)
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
 const sorting=rule.sorting?rule.sorting(items):shelved?rule.groups.map(([key,name])=>[key==='plates'?'Тарелки':name,items.filter(i=>i.dest===key),0]):[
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
// The kitchen is not clean while its fridge stands open. The reminder shows even with hints off.
const askToShut=(text,ms)=>mark({p:lighting.wardrobeLabel,height:0},text,ms,true)
function remindDoor(){
  toggleTasks(false);selectTool(0);fit()
  askToShut('Закройте холодильник',2800)
}
function progress(win=false){
  ringStains()
  const door=kitchen?[{done:!opened}]:[]
  const all=[...items,...jobs,...plants,...door]
  const n=all.filter(j=>j.done).length
  const percent=(rule.floorPercent?Math.floor:Math.round)(n*100/all.length)+'%'
  $('#fill').style.width=percent
  $('#percent').textContent=percent
  const sorted=items.filter(it=>it.done).length
  const finished=sorted===items.length
  // Eggs are counted apart from the things.
  const things=items.filter(it=>!it.egg),eggs=items.filter(it=>it.egg)
  $('#itemCount').textContent='Вещи '+things.filter(it=>it.done).length+'/'+things.length
  $('#eggCount').textContent=rule.counter?'Уборка '+jobs.filter(j=>j.done).length+'/'+jobs.length:
    eggs.length?'Яйца '+eggs.filter(it=>it.done).length+'/'+eggs.length:''
  const left=all.length-n
  finder.disabled=!left
  finder.querySelector('b').hidden=finished
  finder.querySelector('span').textContent=!left?'Всё убрано!':finished?'Осталась уборка: '+left:'Найти вещь'
  finder.title=!left?'Всё убрано':finished?'Показать, где ещё грязно':'Показать одну вещь · штраф 10 секунд'
  if(finished&&n<all.length&&!eggs.length&&!rule.counter)$('#itemCount').textContent='Уборка '+(n-sorted)+'/'+(all.length-sorted)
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
  // A tidy bathroom has its drawers shut.
  if(lighting.bath&&n===all.length)for(const o of lighting.bath.drawers())if(o.open){o.open=false;slide(o)}
  zoneSigns()
  $('#tasks').replaceChildren()
  groups.forEach(([name,list,t,s])=>{
    const done=list.filter(j=>j.done).length
    const paid=t===0&&list.some(seekable)
    const fee=paid?'<em>+10 с</em>':''
    const b=button('#tasks',paid?'Найти · '+name+' (+10 с)':name,'<i>'+(done===list.length?'✓':'')+'</i>'+name+'<b>'+done+'/'+list.length+'</b>'+fee,()=>{
      if(paid){findItem(list);return}
      if(t===0&&list.some(it=>it.egg)){leadToEggs();return}
      const obj=nextJob(list)
      if(!obj)return
      // A group without a fixed tool takes the one its first unfinished job needs now.
      toggleTasks(false);leadTo(obj,t??obj.tool,s,t===4?1.5:0,obj.name||'Полить')
    })
    b.disabled=done===list.length
    b.classList.toggle('done',b.disabled)
  })
  if(kitchen){
    const b=button('#tasks','Закрыть холодильник','<i>'+(opened?'':'✓')+'</i>Закрыть холодильник<b>'+(opened?0:1)+'/1</b>',remindDoor)
    b.disabled=!opened
    b.classList.toggle('done',b.disabled)
  }
  if(win&&kitchen&&opened&&n===all.length-1)askToShut('Осталось закрыть холодильник',6000)
  if(n===all.length){
    if(win&&logRun())save()
    const message=words.won
    notice(message,60000)
    if(win){
      audio.play('win')
      winDelay=setTimeout(celebrate,1450)
    }
  }
}
function celebrate(){
  if(resetting)return
  // A dialog the player has open is not to be replaced.
  if(modal.open){modal.addEventListener('close',celebrate,{once:true});return}
  if(!rule.last){cheer();return}
  winDelay=setTimeout(()=>{
    focus(rule.last())
    winDelay=setTimeout(cheer,900)
  },600)
}
function cheer(){
  if(resetting)return
  if(modal.open){modal.addEventListener('close',cheer,{once:true});return}
  const {time,badge,penalty,mistakes}=timerSummary()
  dialog('Вот и порядок!',
    '<p class="over">Уборка завершена</p>'+
    '<figure><canvas width="720" height="580"></canvas><figcaption>'+$('#roomTitle').textContent+'</figcaption>'+DAISY+'</figure>'+
    (badge?'<p class="badge">'+badge+'</p>':'')+
    '<div class="stats"><p class="time"><b>'+time+'</b><span>Время</span></p><p class="things"><b>'+items.filter(it=>!it.egg).length+'</b><span>Предметов</span></p></div>'+
    '<p class="score"><small>'+[mistakes,penalty].filter(Boolean).join(' · ')+'</small></p>',
    'Начать сначала',reset,'Домой')
  $('#modalRuns').hidden=false
  $('#modalRuns').onclick=()=>showRuns(cheer)
  $('#cancel').onclick=()=>{modal.close();showMenu()}
  modal.className='win'
  photo(modal.querySelector('canvas'))
}
const DAISY='<svg viewBox="-20 -20 40 40" aria-hidden="true"><g fill="#fffdf4">'+
  [0,45,90,135,180,225,270,315].map(a=>'<ellipse cy="-11" rx="5" ry="9" transform="rotate('+a+')"/>').join('')+
  '</g><circle r="6.5" fill="#f2b632"/></svg>'
// The picture on the last window: the tidy room from its usual side, drawn close.
function photo(img){
  const view=[zoom,yaw,offset.x,offset.y]
  zoom=rule.photo??1.25;yaw=rule.yaw??.67;offset.set(0,0)
  renderer.setSize(img.width,img.height,false)
  frameRoom(img.width,img.height,0,0,rule)
  renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
  img.getContext('2d').drawImage(canvas,0,0,img.width,img.height)
  ;[zoom,yaw]=view;offset.set(view[2],view[3])
  canvas.style.width=''
  resize()
}
// The four signs of the poultry house: what is clean, and a way to what is left.
const ZONES=[
  ['Курятник','<circle cx="12" cy="12" r="5" fill="#eda51e"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" stroke="#eda51e" stroke-width="2.4" stroke-linecap="round"/>'],
  ['Гусятник','<path d="M2 10c4-6 8 5 12 0s6-1 8-2M2 17c4-6 8 5 12 0s6-1 8-2" fill="none" stroke="#2f7fbe" stroke-width="2.8" stroke-linecap="round"/>'],
  ['Индюшатник','<path d="M19 3c-2 3-7 2-9 6-3 1-3 5-1 7l-4 5 2 1 4-5c3 1 6 0 6-3 3-1 3-5 1-6 2-1 2-3 1-5Z" fill="#4f8f3a"/>'],
  ['Проход','<path d="M3 11 12 3l9 8Z" fill="#c9604f"/><path d="M6 11h12v10H6Z" fill="#8a5a36"/><path d="M10 15h4v6h-4Z" fill="#fff3d6"/>']
]
function zoneSigns(){
  const box=$('#zones')
  box.hidden=!rule.zones
  box.replaceChildren()
  if(!rule.zones)return
  ZONES.forEach(([name,art],k)=>{
    const clean=lighting.poultry.clean(k)
    button('#zones',name+(clean?': чисто':': ещё не убрано'),'<svg viewBox="0 0 24 24">'+art+'</svg>'+(clean?'<i>✓</i>':''),()=>visit(k),clean?'clean':'')
  })
}
// The sign of a zone brings it close and shows what is left to do there.
function visit(k){
  if(press||selected||toolBusy())return
  toggleTasks(false)
  const need=lighting.poultry.next(k)
  if(need?.item){seek(need.item);return}
  selectTool(need?.tool||0)
  focus(lighting.poultry.sectionBox(k))
  lighting.poultry.focused=k<3?k:null
  if(!need){notice('Здесь всё готово');return}
  // What is left may lie outside the zone, like eggs in the basket.
  const at=screen(world(need.p))
  if(at.x<0||at.x>innerWidth||at.y<0||at.y>innerHeight)fit()
  mark(need,need.text,2800,true)
}
// The open drawer is looked at close up; a phone needs it closer still.
function lookIn(k){
  focus(lighting.poultry.drawers.box(k),innerWidth<730?5.5:3)
  peeking=k
}
function useDrawer({drawer:k,arrow}){
  const {drawers}=lighting.poultry
  if(arrow){
    drawers.page(k,drawers.shown(k)+arrow)
    audio.play('select')
  }else{
    drawers.toggle(k)
    const open=drawers.open===k
    playAt(open?'open':'close',drawers.front(k),'drawer-wood')
    if(open)lookIn(k)
    else fit()
  }
  mark(null);save()
}
// A place may call a tool by its own name.
const toolName=i=>rule.toolNames?.[i]||tools[i][0]
const toolWord=i=>rule.toolWords?.[i]||toolWords[i]
// Work that can be done now comes before work that still waits for something.
const nextJob=list=>list.find(j=>!j.done&&!j.blocked?.())||list.find(j=>!j.done)
function leadTo(job,tool,surface,height,name,asked=rule.guide||rule.rings){
  const need=job.blocked?.()
  selectTool(need?need.tool||0:tool,surface);fit()
  if(need)refuse(need)
  else{
    // A part of the car may be washed for the most part: the label goes to what is left of it.
    const p=job.part===undefined?job.p:lighting.car.spot(job.part)
    // Without `guide` the label names the tool too, and stays long enough to get there.
    if(rule.guide)mark({p,height:height||job.height||0},name,2800,asked)
    else mark({p,height:height||job.height||0},job.tool?name+' · '+toolName(job.tool):name,8000,asked)
  }
}
// No egg is at hand: the rest are in their nests, or wait under the cloth of the basket.
function leadToEggs(){
  const job=nextJob(jobs.filter(j=>j.tool===12))
  toggleTasks(false)
  if(job)leadTo(job,12,undefined,0,job.name)
  else{selectTool(0);fit();mark({p:lighting.poultry.eggs.basket,height:0},'Коснитесь корзины',2800,true)}
}
function showDirt(){
  const job=nextJob([...jobs,...plants])
  if(press||toolBusy())return
  if(!job){if(kitchen&&opened)remindDoor();return}
  const plant=plants.includes(job)
  toggleTasks(false)
  // The button was asked where the dirt is, so the label shows even with hints off.
  leadTo(job,plant?4:job.tool,rule.surfaces&&job.tool===2?(job.name==='Стол'?'Стол':'Окно'):undefined,plant?job.reach??1.5:0,plant?'Полить':job.name,true)
}
// With `quiet` the label on screen stays: it belongs to something else.
function complete(quiet=false){
  if(found?.done)found=null
  if((rule.timeAll?[...items,...jobs,...plants]:items).every(it=>it.done))finishTimer()
  if(!quiet)mark(null)
  save();progress(true);draw()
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
// The drawer the camera looks into, or null.
let peeking=null
function fit(){
  peeking=null
  zoom=1;yaw=rule.yaw??.67;offset.set(0,0)
  if(lighting.poultry)lighting.poultry.focused=null
  resize()
}
// Fills the screen with a box of the room, as far as the zoom goes.
function focus(box,most=3.4){
  peeking=null
  zoom=1;offset.set(0,0);resize()
  const seen=new T.Box3()
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])
    seen.expandByPoint(vec(x,y,z).applyMatrix4(camera.matrixWorldInverse))
  const w=innerWidth,h=innerHeight,size=seen.getSize(vec()),middle=seen.getCenter(vec())
  const now=w/(camera.right-camera.left),goal=Math.min((w-30)/size.x,(h-190)/size.y)
  zoom=T.MathUtils.clamp(goal/now,1,most)
  offset.set(middle.x-center.x,middle.y-center.y)
  resize()
}
function pan(x,y){
  const {size}=rule
  offset.set(T.MathUtils.clamp(x,-size.x-.7,size.x+.7),T.MathUtils.clamp(y,-size.z-.6,size.z+.6))
  resize()
}
function changeView(value,angle=0){
  zoom=T.MathUtils.clamp(zoom*value,.83,Math.max(2.65,Math.min(zoom,3.4)))
  const side=sideOf(rule)
  yaw=rule.swing?T.MathUtils.clamp(yaw+angle,...rule.swing):side*T.MathUtils.clamp(side*(yaw+angle),.225,1.298)
  if(zoom<=1){
    offset.set(0,0)
    if(lighting.poultry)lighting.poultry.focused=null
  }
  resize()
}
function setup(){
  finder.onclick=()=>items.some(seekable)?findItem(items):items.every(it=>it.done)?showDirt():leadToEggs()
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
    dialog('Как играть',`${current.id==='stable'?`
      <p><b>1.</b> Выпустите лошадей: нажмите «Выпустить» над каждой.<br><b>2.</b> Уберите пустой денник: белая подпись над ним говорит, что делать дальше, а нажатие на неё даёт нужный инструмент.<br><b>3.</b> Разложите вещи по местам: золотое кольцо показывает место вещи, которую вы держите.<br><b>4.</b> Когда денник готов, верните лошадь.</p>`:''}
      <label class="setting">Показывать подсказки<input type="checkbox" id="hints" role="switch"></label>
      <details class="mix"><summary>Громкость звука</summary>
        <label>Эффекты<input data-channel="effects" type="range" min="0" max="100"></label>
        <label>Природа<input data-channel="nature" type="range" min="0" max="100"></label>
        <label>Дождь<input data-channel="rain" type="range" min="0" max="100"></label>
        <label>Музыка<input data-channel="music" type="range" min="0" max="100"></label>
      </details>
      <small class="music-credit"><a href="https://www.scottbuckley.com.au/library/meanwhile/" target="_blank" rel="noopener noreferrer">Meanwhile</a> by Scott Buckley · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a><br>www.scottbuckley.com.au · Фрагмент, обработан для повтора.</small>
      <p><b>Поиск.</b> Нажмите «Найти вещь» или выберите категорию с отметкой «+10 с» в списке задач. Кольцо покажет вещь, а подпись подскажет, куда её убрать. Каждый поиск добавляет 10 секунд к результату.</p>
      <p><b>Ошибки.</b> Если отпустить вещь над чужой секцией, к времени добавится 5 секунд. На пол можно бросать без штрафа.</p>
      <p><b>Сборка.</b> ${rule.timeAll?'Отсчёт начинается с первого дела и останавливается, когда '+(current.id==='poultry'?'убран весь птичник.':current.id==='bath'?'убрана вся ванная.':'готова вся конюшня.'):'Отсчёт начинается с первого поиска или поднятия вещи.'} Нажмите на таймер, чтобы выбрать лимит. При обратном отсчёте штраф вычитается из оставшегося времени. После сигнала можно продолжать.</p>
      ${current.id==='poultry'?`<p><b>Выпустите птиц.</b> Нажмите «Выпустить» над дверцей: выйдут только жители этой секции. Нажатие на знак у калитки приближает секцию, повторное возвращает общий вид. Ставни открываются нажатием.</p>
      <p><b>Соберите яйца.</b> Возьмите корзину и коснитесь каждого яйца. Яйца под птицей откроются, когда она сойдёт с гнезда. Коснитесь стола, чтобы открыть корзину, и разложите яйца рукой по лоткам с тем же знаком.</p>
      <p><b>Уберите курятник.</b> Когда куры вышли, вытяните поддон рукой. Комки и старую подстилку возьмите лопатой и донесите до бака, россыпи метлой сгоните в совок, пятна ототрите щёткой. Потом задвиньте поддон и уложите в чистое гнездо вкладыш и солому.</p>
      <p><b>Обновите купальню.</b> Сачком выловите листья, пух и ветку и донесите до бака, потом выньте пробку. Лопатой уберите ил со дна и мокрую подстилку, щёткой пройдите дно, борт, трап и следы на плитке. Верните пробку, установите решётку, носик и поплавок и откройте кран. Кораблик пускают на чистую воду, в любое место купальни.</p>
      <p><b>Почините.</b> Молотком постучите по сломанной ступеньке лесенки, планке бортика, ножке ступени и дверце шкафа — по три удара.</p>
      <p><b>Индюшатник</b> убирают так же, как курятник: лоток, комки, кучки шелухи, три пятна. Потом постелите мат, венок и стружку, а на чистый брус положите накладку.</p>
      <p><b>Проход.</b> Сметите две дорожки зерна в совок, ототрите столешницу и почините дверцу шкафа.</p>
      <p><b>Ящики.</b> Под столом четыре ящика: солнце, волна, лист и домик. Нажмите на ящик, чтобы открыть его, стрелками листайте страницы. Вещь можно унести через край экрана — камера отъедет сама. Отпущенная мимо места вещь вернётся в ящик.</p>
      <p><b>Знаки чистоты</b> на панели показывают, где уже убрано. Нажмите на знак, чтобы увидеть, что там осталось сделать.</p>`:current.id==='outside'?`<p><b>Разберите вещи.</b> Зажмите вещь и перетащите её на место. Инструменты вешают на крючки, перчатки и фартуки убирают в сундук. Сундуки, шкаф и баки сначала откройте нажатием. Ветки, сорняки и листья несите в компост. Лейкой полейте поникшие цветы на клумбах — они поднимутся.</p>`:current.id==='stable'?`<p><b>Выпустите лошадей.</b> Нажмите на кнопку над лошадью, на засов задней двери или на саму лошадь, и она выйдет на выгул. Пока лошадь в деннике, туда ничего не положить.</p>
      <p><b>Разберите вещи.</b> Зажмите вещь и перетащите её на место. Зелёные вещи со знаком листа принадлежат рыжей, синие со знаком звезды серой. Такие же знаки висят над их местами в комнате амуниции: седло кладут на опору, вальтрап на перекладину под ним, уздечку и недоуздок вешают на колышки, попону и щётку убирают в сундук. Шлем, сапоги, перчатки и жилет уберите в шкаф, журнал и карандаш на стол, розетки на доску над столом.</p>
      <p><b>Порядок в деннике.</b> Когда лошадь вышла, уберите вилами три кучи навоза, ототрите щёткой мат и постелите вилами свежую солому с двух сторон. Вставьте ведро в кольцо слева от задней двери и нажмите на него: нальётся вода. Нажмите на кормушку справа, и в ней появится сено. Мяч положите в корзинку справа от двери; мяч рыжей спрятан под навозом. Потом нажмите «Вернуть в денник», на засов или на лошадь: она вернётся. Если чего-то не хватает, подпись покажет, что принести. Список задач открывается по нажатию на название конюшни.</p>
      <p><b>Тачка.</b> Она сама подъезжает к деннику, где работают вилами. Три кучи её заполняют: нажмите на тачку, и она уедет и вернётся пустой.</p>
      <p><b>Наведите чистоту.</b> Метлой снимайте паутину и сметайте солому, щёткой оттирайте следы копыт, тряпкой протирайте таблички и доски, а обрывки у ворот уберите рукой.</p>`:current.id==='garage'?`<p><b>Разберите вещи.</b> Зажмите вещь и перетащите её в нужную секцию: инструменты на стенд с крючками, мелочи в ящики верстака, остальное на стеллаж, в шкаф и на крючки. Нажмите на ящик, чтобы открыть или закрыть его: в закрытый ящик ничего не положить.</p>
      <p><b>Наведите чистоту.</b> Выберите инструмент на панели и проведите по грязи или нажмите на пятно. Масло сначала сбрызните растворителем, а потом смойте мойкой. Машину мойте вручную: зажмите губку и натрите каждую деталь пеной, а потом так же смойте мойкой. Мусор и пыль соберите промышленным пылесосом. Не забывайте о безопасности: в гараже работают в перчатках. Часть вещей стоит не на своих местах. Список задач открывается по нажатию на название гаража.</p>`:`<p><b>Разберите вещи.</b> Зажмите вещь и перетащите её на место. ${current.id==='bath'?'У каждой вещи своё место: название видно, когда подводишь указатель. Ящики тумбы открываются нажатием, крышка ведра поднимается сама. Полотенце сначала сверните: нажмите на него или протяните от жёлтой метки к другому краю. Коврик при первом переносе сворачивается в сухом углу.':kitchen?'Поставьте тарелки в сушилку у мойки, а кастрюли на полку под специями. Сковородки поставьте в отсек рядом с холодильником. Сыр, молоко и яйца уберите в холодильник. Открывайте и закрывайте его нажатием руки. Посуду сначала сложите в тазик «Грязная посуда» у мойки. Возьмите губку на панели: вещь из стопки сама окажется в мойке. Трите её, зажав кнопку. Чистая сама перейдёт на поднос «Чистая посуда», а в мойку придёт следующая. Потом рукой разнесите чистые вещи по местам. Разделочные доски тоже моют. Еду из холодильника на пол не кладут.':'Загляните в шкаф и на полки. Принадлежности для рисования положите на стол, глобус поставьте на книжный шкаф.'}</p>
      <p><b>Наведите чистоту.</b> Выберите инструмент и проведите по грязи или нажмите на пятно. ${current.id==='bath'?'Воду спускают пробкой, когда в ней не осталось вещей. Пустую ванну отмойте щёткой, зеркало, раковину и краны протрите салфеткой, пол высушите шваброй, в том числе под ковриком. Когда всё бельё в корзине, откройте стиральную машину и нажмите на корзину.':kitchen?'Проверьте полки — часть вещей стоит не на своих местах. Пол грязный весь: водите шваброй, зажав кнопку, а пятна трите дольше.':'Лейкой полейте растения.'} Список задач открывается по нажатию на название комнаты.</p>
      ${current.id==='bath'?'':kitchen?'<p>Под мойкой есть полка для тряпок и губок. Фрукты и овощи положите в выдвижные ящики внизу холодильника, каждые в свой: нажмите на ящик, чтобы выдвинуть или задвинуть его. Нажмите на «Приборы», чтобы открыть или закрыть ящик. Вилки и ложки можно положить только в открытый ящик. Дверца под сушилкой тоже открывается нажатием. Ножи повесьте на магнитную планку под светильником рядом с окном, а разделочные доски поставьте на полку под ними.</p>':`<p>Часы, бинокль и фотоаппарат поставьте на верхнюю полку. Нажмите на часы на полке, чтобы увидеть точное время. Картины повесьте на крючки у окна и над стеллажом.</p>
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
  // On a small screen the camera buttons are behind this one.
  const unfold=button('#view','Управление камерой',icons.camera,()=>unfold.setAttribute('aria-expanded',String($('#view').classList.toggle('open'))),'fold')
  unfold.setAttribute('aria-expanded','false')
  tools.forEach(([name,,svg],i)=>button('#tools',name,'<small>'+(i+1)+'</small>'+svg+name,()=>selectTool(i),'tool'))
}
function selectTool(i,choice=''){
  if(!rule.tools.includes(i))return
  cancel()
  if(tool!==i||surface!==choice)audio.play('select')
  tool=i;surface=choice
  releasePointer(tool)
  if(tool===9)lighting.stable.barrow.come()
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
  // With the sponge in hand the first dirty dish comes to the sink by itself.
  if(i===6&&lighting.dishes)takeNext(true)
  wipeHints()
  ringStains()
}
// With `rings` the tool in hand circles every stain that still waits for it, also behind other things.
const ringShape=new T.RingGeometry(.44,.5,40)
const ringPaint=new T.MeshBasicMaterial({color:'#d2382c',transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide})
function ringStains(held=tool){
  if(!rule.rings)return
  for(const j of jobs){
    // A part of the car has no decal to circle.
    if(j.part!==undefined)continue
    const on=!j.done&&j.tool===held
    if(on&&!j.ring){
      j.ring=new T.Mesh(ringShape,ringPaint)
      j.ring.renderOrder=3
      j.ring.raycast=()=>{}
      j.p.add(j.ring)
    }
    if(j.ring)j.ring.visible=on
  }
  draw()
}
// With the cloth in hand the worktop shows what is in the way and what is still dirty.
let wipeFrame=0
function wipeHints(){
  cancelAnimationFrame(wipeFrame)
  const room=current,job=rubbed('Стол')
  if(!job?.show)return
  ;(function run(now){
    const on=current===room&&tool===2&&!job.done
    const shown=job.show(on?lyingOn(job.level).map(it=>({...it.p.getWorldPosition(vec()),r:it.r})):null,now)
    canvas.dataset.wipe=on?shown.rings+' '+shown.patches:''
    draw()
    if(on)wipeFrame=requestAnimationFrame(run)
  })(performance.now())
}

function clearHold(e){
  selected=null;press=null;mark(null);sign()
  letGo()
  for(const slot of slots){
    slot.glow.visible=false
    slot.glow.material.opacity=.49
  }
  const tub=lighting?.dishes?.slot
  if(tub){tub.glow.visible=false;tub.glow.material.opacity=.49}
  releasePointer(tool,e)
  notice();draw()
}
function cancel(){
  const it=selected,load=press?.action==='haul'?press:null,view=press?.view
  const towel=press?.action==='fold'?press.obj:null
  if(towel){lighting.bath.folding(towel,0);draw(true)}
  clearHold()
  if(it){land(it);restoreView(view)}
  if(load){load.obj.haul.back();restoreView(load.view)}
}
// A load of dirt is taken with its tool and brought to the bin or the dustpan.
const loadAt=e=>near(e,jobs.filter(j=>j.haul&&j.tool===tool&&!j.blocked()),j=>world(j.p),19,.476)
// The section whose sign is under the press, or near enough for a finger.
function gateAt(e){
  if(!lighting.poultry)return null
  return near(e,[0,1,2].map(k=>({k,p:lighting.poultry.sign(k)})),o=>world(o.p),22,.3)?.k??null
}
// The view as it was before the camera stepped back to show where a load goes.
function restoreView(view){
  if(!view)return
  ;({zoom,yaw}=view)
  offset.copy(view.offset)
  lighting.poultry.focused=view.focused
  peeking=view.peek??null
  resize()
}
function haul(e){
  const job=press.obj,{target,level,name}=job.haul
  // A finger hides what is under it: the load rides above it.
  const at={clientX:e.clientX,clientY:e.clientY-(e.pointerType==='touch'?36:0),pointerType:e.pointerType}
  if(press.reach===undefined){
    const from=screen(world(job.p)),to=screen(world(target))
    // The bin may be out of sight when a section is looked at close up.
    if(to.x<40||to.x>innerWidth-40||to.y<40||to.y>innerHeight-90){
      press.view={zoom,yaw,offset:offset.clone(),focused:lighting.poultry.focused}
      fit()
    }
    press.reach=T.MathUtils.clamp(screen(world(job.p)).distanceTo(screen(world(target)))*.6,24,44)
    mark({p:target,height:0},name,0,true)
  }
  point(at)
  const spot=ray.ray.intersectPlane(new T.Plane(vec(0,1,0),-level),vec())
  if(spot)job.haul.hold(spot)
  draw()
  const to=screen(world(target))
  if(Math.hypot(to.x-at.clientX,to.y-at.clientY)>=press.reach)return
  const {view}=press
  press=null
  finishJob(job,true)
  notice(job.thanks)
  complete()
  // The camera stays until the load is in.
  setTimeout(()=>{if(!press)restoreView(view)},(job.time||700)+50)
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
  if(lighting.bath){
    // The rug is carried rolled up; a spread towel shows where its fold would start.
    if(it===lighting.bath.rug)it.look('rolled')
    lighting.bath.guide(it)
  }
  tween(it,215,t=>{
    it.lift=1-Math.pow(1-t,3)
    carry(it)
  })
  if(lighting.dishes&&isDish(it)&&!it.clean){
    const {slot}=lighting.dishes
    slot.glow.visible=hints||it===found
    mark(null)
    mark({p:slot.p,height:slot.h/2},'Грязная посуда')
    playAt('pick',it.p,soundOf(it));notice()
    return
  }
  if(inside(it.dest)&&!wardrobeAccessible()){
    mark({p:lighting.wardrobeLabel,height:0},words.open)
    playAt('pick',it.p,soundOf(it));notice(words.first)
    return
  }
  if(drawerLocked(it)){
    mark({p:drawerOf(it).slot.tag},'Откройте ящик')
    playAt('pick',it.p,soundOf(it));notice('Нажмите на «'+types[it.key][1]+'», чтобы открыть ящик')
    return
  }
  const matches=slots.filter(s=>s.key===it.dest)
  for(const s of matches)s.glow.visible=hints||it===found
  // With hints off the next line shows nothing: an old refusal must not stay.
  mark(null)
  mark({p:matches.at(-1).p,height:matches[0].h/2},types[it.key][1])
  closed=undefined;tellClosed()
  playAt('pick',it.p,soundOf(it));notice()
}
// A stall takes nothing while its horse is there: the thing in the hand says so at once, and again when that changes.
let closed
function tellClosed(){
  if(!selected)return
  const own=slots.find(s=>s.key===selected.dest),need=own.blocked?.()
  if(need?.text===closed)return
  closed=need?.text
  mark(null)
  if(need)mark(need,need.text,0,true)
  else mark({p:own.p,height:own.h/2},types[selected.key][1])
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
  if(['plates','clean','knives','cutlery','pans','boards'].includes(it.key)||it.key==='fridge'&&it.i>=24&&it.i<27)return Math.random()<.45?4:0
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
      if(['floor','counter','table','tub','sink','ready'].includes(it.place))poseItem(it,it.pose??roomPose(it))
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
function land(it,slot=null,short=false,thrown=false,pose){
  stop(it)
  const m=it.visual,from=m.position.clone(),turn=m.quaternion.clone()
  if(slot&&it.pose)poseItem(it,0)
  if(pose!==undefined)poseItem(it,pose)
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
    it.blob.visible=!['tub','sink','ready','water'].includes(it.place)
    if(it===lighting.bath?.rug)it.look(it.place==='rest'?'rolled':'crumpled')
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
  let closest=null,best=Infinity
  for(const obj of list){
    if(obj.done)continue
    const d=screen(center(obj)).distanceTo(pos)
    // `grab` is the reach of a stain wider than usual.
    if(d<best&&d<Math.max(e.pointerType==='touch'?24:minRadius,scale*(obj.grab??units))){best=d;closest=obj}
  }
  return closest
}
const itemHeight=it=>it.height
function itemAt(e){
  const loose=items.filter(it=>!it.done&&!it.hidden&&it.place!=='tub'&&(it.place!=='ready'||lighting.dishes.top(it))&&(wardrobeAccessible()||it.place!=='wardrobe'))
  const centre=it=>world(it.p,itemHeight(it))
  if(found&&loose.includes(found)&&near(e,[found],centre,17,.29))return found
  return near(e,loose,centre,12,.21)||intersect(loose)||near(e,loose,centre,17,.405)
}
// In the bathroom a tap, the plug or a drawer front under the pointer comes before a thing that is only near.
const bathHandle=()=>!!lighting.bath&&!intersect(lying())&&
  !!(lighting.bath.control(ray)||lighting.bath.drawers().some(d=>ray.intersectObject(d.front,false).length))
// A drawer front yields only to a thing that is right under the pointer.
function drawerAt(){
  const at=lighting.poultry?.drawers.at(ray)
  return at&&!intersect(items.filter(it=>!it.done&&!it.hidden))?at:null
}
function slotAt(e){
  const tag=slots.find(s=>s.tag&&ray.intersectObject(s.tag,false).length)
  if(tag)return tag
  const intersection=ray.intersectObjects(slots.map(s=>s.hit),false)[0]
  return slots.find(s=>s.hit===intersection?.object)||near(e,slots,s=>world(s.p),15,.41)
}
function destination(e,it){
  // A thing that may lie anywhere on its ground, the boat on the water, takes its place along.
  if(it.land){
    let on=it.land(ray)
    if(!on){
      point({clientX:e.clientX,clientY:e.clientY-(it.pointer.touch?53:34)})
      on=it.land(ray)
      point(e)
    }
    if(on)return slots.find(s=>s.key===it.dest)
  }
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
  // The sections of the tack room lie one before another there: its own counts even behind a nearer one.
  const own=current.id==='stable'&&slots.find(s=>s.key===it.dest)
  const seen=own&&ray.intersectObject(own.hit,false).length
  point(e)
  if(seen)return own
  // In the outbuildings sections are small and close: there the thing counts where it is seen.
  if(above?.key===it.dest&&rule.tasks)return above
  if(slot&&(shelved||slot.key==='socks'||slot.key==='linen'))return slot
  return above?.key===it.dest?above:slot
}
// A finger hides the drop point, so the tub also counts a little above it.
function overTub(e,it){
  const at=lift=>{point({clientX:e.clientX,clientY:e.clientY-lift});return !!lighting.dishes.at(ray)}
  const over=at(0)||at(it.pointer.touch?53:34)
  point(e)
  return over
}
// With `quiet` nothing is said about a busy sink.
function takeNext(quiet=false){
  const busy=lighting.dishes.sink
  if(busy){if(!quiet)refuse({p:busy.p,height:.2,text:'Сначала уберите вещь из мойки'});return}
  const it=lighting.dishes.next()
  if(!it)return
  land(it,null,false,false,0)
  playAt('water',it.p)
  save();notice('Возьмите губку и потрите вещь')
}
const onDish=(e,it)=>intersect([it])||near(e,[it],o=>world(o.p,o.height),30,.5)
// A dish in the sink is washed while the sponge is held over it.
function rubDish(it){
  let last=performance.now(),heard=0,splashed=0
  pointerTool(6)
  // The sponge goes round the dish, so that the turning dish is seen.
  $('#cursor').classList.add('scrubbing')
  requestAnimationFrame(function run(now){
    if(press?.action!=='rub'||press.obj!==it||it.clean)return
    const seconds=Math.min(.1,Math.max(0,now-last)/1000)
    last=now
    const at={clientX:press.at.x,clientY:press.at.y,pointerType:press.type}
    point(at)
    if(onDish(at,it)){
      const share=lighting.dishes.rub(it,seconds)
      if(now>heard){playAt('sponge',it.p);playAt('water',it.p);heard=now+900}
      if(now>splashed){splash(6,press.at.x,press.at.y);splashed=now+120}
      if(share===1){
        releasePointer(tool);sparkle(it.p)
        const washed=lighting.dishes.stow()
        land(washed,null,false,false,tubPose(washed))
        takeNext(true);save()
        notice('Чисто! Вещь в чистой стопке')
      }else notice('Помыто '+Math.round(share*100)+'%')
      // The turning dish moves its shadow.
      draw(true)
    }
    requestAnimationFrame(run)
  })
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
    const need=rule.pairs&&slots.find(s=>s.key===it.dest).blocked?.()
    if(need){
      // A base shut away in a drawer is brought out.
      if(need.item&&lighting.poultry?.drawers.reveal(need.item)){lookIn(need.item.drawer);need.p=need.item.p}
      refuse(need);return
    }
    if(it.unfolded){lighting.bath.fold(it);playAt('pick',it.p,soundOf(it));save();notice('Полотенце сложено');return}
    notice('Удерживайте кнопку и тяните вещь к секции')
    return
  }
  const dish=lighting.dishes&&isDish(it),dirty=dish&&!it.clean,washed=dish&&it.clean
  if(dirty&&overTub(e,it)){
    lighting.dishes.add(it)
    land(it,null,false,false,tubPose(it))
    save();notice(it.title+' в стопке')
    return
  }
  let slot=destination(e,it)
  // A place on the floor takes only its own thing; anything else just lands there.
  if(slot?.quiet&&slot.key!==it.dest)slot=null
  // The top of the bench or the vanity comes before a place seen through it: a shut drawer, the room under the bench.
  const spot=lighting.bath?.rest(ray.ray)
  if(spot&&slot&&(slot.key!==it.dest||slot.shut?.())){
    const seen=ray.intersectObjects([slot.hit,slot.tag].filter(Boolean),false)[0]
    if(!seen||seen.distance>ray.ray.origin.distanceTo(spot))slot=null
  }
  if(dirty&&slot?.key===it.dest){
    land(it);refuse({p:slot.p,height:slot.h/2,text:'Сначала помойте'})
    return
  }
  const own=slots.find(s=>s.key===it.dest)
  // The rug is only ever rolled up out of the way, or laid back in its place.
  if(it===lighting.bath?.rug&&slot!==own){
    lighting.bath.rollRug();land(it);save();notice('Коврик свёрнут в сухом углу')
    return
  }
  if(it.unfolded&&slot===own){
    land(it);refuse({p:own.p,height:own.h/2,text:'Сначала сверните полотенце'})
    return
  }
  // An egg never lies about: anywhere but in its tray it goes back to the basket.
  if(it.egg&&slot?.key!==it.dest){
    land(it);audio.play('return');notice('Яйцо вернулось в корзину')
    return
  }
  // With a horse inside a stall takes neither its own bucket or ball nor those of the other horse.
  if(slot?.blocked?.()&&own.blocked){
    land(it);refuse(own.blocked()||{p:own.p,height:own.h/2,text:types[it.key][1]})
    return
  }
  if(slot&&slot.key===it.dest){
    if(inside(it.dest)&&!wardrobeAccessible()){
      land(it);audio.play('return')
      notice(words.first)
      return
    }
    if(drawerLocked(it)){
      land(it);audio.play('return');notice('Сначала откройте ящик «'+types[it.key][1]+'»')
      return
    }
    land(it,slot)
    if(washed)lighting.dishes.take(it)
    notice(it.title+' на месте!')
    complete()
    return
  }
  const top=kitchen&&!slot&&!washed&&ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-tableTop.y),vec())
  if(top&&onTable(top.x,top.z)){
    it.scale=1;it.place='table'
    it.angle+=(Math.random()-.5)*1.6
    it.origin.set(top.x,tableTop.y+.008,top.z)
    land(it,null,false,true);save();notice('Вещь осталась на столе');return
  }
  const rest=!slot&&spot
  if(rest){
    it.scale=1;it.place='rest'
    it.angle+=(Math.random()-.5)*1.6
    it.origin.set(rest.x,rest.y+.008,rest.z)
    land(it,null,false,true);save();notice('Вещь осталась здесь');return
  }
  const at=ray.ray.intersectPlane(ground,vec())
  const food=kitchen&&isFood(it.dest)
  if(!slot&&!washed&&!food&&at&&it.drawer===undefined){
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
  if(slot&&!slot.shut?.()&&(ray.intersectObject(slot.hit,false).length||slot.tag&&ray.intersectObject(slot.tag,false).length)){
    chargeMistake(()=>audio.play('time'))
    save()
    const fee=document.createElement('b')
    fee.textContent='+5 с'
    fee.style.cssText='position:absolute;border-radius:14px;padding:5px 10px;color:white;background:#bd4325;left:'+Math.max(0,Math.min(innerWidth-60,e.clientX-25))+'px;top:'+Math.max(50,e.clientY-45)+'px'
    $('#burst').append(fee)
    fee.animate([{transform:'translateY(0)'},{transform:'translateY(-14px)',offset:.65},{transform:'translateY(-40px)',opacity:0}],{duration:950}).onfinish=()=>fee.remove()
  }
  if(food&&!slot){refuse({p:it.p,height:.3,text:'Еду на пол не кладут'});return}
  audio.play('return');notice(dirty?'Сначала сложите в тазик «Грязная посуда»':'Подойдёт секция «'+types[it.key][1]+'»')
}
// Things that still lie about: the mop and the cloth do not work where one of them is.
const lying=()=>items.filter(it=>!it.done&&!it.hidden&&it.p.visible&&(wardrobeAccessible()||it.place!=='wardrobe'))
const lyingOn=level=>lying().filter(it=>{
  const y=it.p.getWorldPosition(vec()).y
  return y>level-.15&&y<level+.6
})
function covers(it,job){
  const a=it.p.getWorldPosition(vec()),b=job.p.getWorldPosition(vec()),reach=it.r+(job.size||.5)*.3
  // A stain on a pane stands upright, the others lie flat.
  if(!job.p.rotation.x)return a.distanceTo(b)<reach
  return Math.abs(a.y-b.y)<.5&&Math.hypot(a.x-b.x,a.z-b.z)<reach
}
// A refusal that is heard and seen: the thing in the way shakes inside a crossed red ring.
let denied=0
function deny(it){
  const now=performance.now()
  if(now<denied)return
  denied=now+900
  playAt('deny',it.p)
  // The label stands above the tool on the pointer.
  mark({p:it.p,height:1.4},'Сначала уберите: '+it.title,1800,true)
  const at=screen(world(it.p,itemHeight(it)))
  const size=Math.max(54,it.r*2.6*innerWidth/(camera.right-camera.left))
  const no=document.createElement('b')
  no.style.cssText='position:absolute;box-sizing:border-box;border:5px solid #d2382c;border-radius:50%;'+
    'background:linear-gradient(45deg,transparent 46%,#d2382c 46% 54%,transparent 54%);'+
    'width:'+size+'px;height:'+size+'px;left:'+(at.x-size/2)+'px;top:'+(at.y-size/2)+'px'
  $('#burst').append(no)
  no.animate([{transform:'scale(1.4)',opacity:0},{transform:'scale(1)',opacity:.95,offset:.2},
    {transform:'scale(1.05)',opacity:.95,offset:.7},{transform:'scale(1.2)',opacity:0}],{duration:850}).onfinish=()=>no.remove()
  const art=it.visual
  if(!art)return
  it.rest??=art.position.x
  tween(art,450,t=>{art.position.x=it.rest+Math.sin(t*PI*8)*.06*(1-t);draw()})
}
function scrub(e,feedback=false){
  if(toolBusy())return
  let job
  if(tool===4){
    const available=plants.filter(p=>!p.done)
    job=intersect(available)||near(e,available,obj=>world(obj.p,obj.reach??1.24),21,.35)
  }else{
    // A load is carried, not rubbed away.
    const list=jobs.filter(j=>j.part===undefined&&!j.rub&&!j.own&&j.tool===tool&&!(j.haul&&!j.blocked())&&(!surface||tool!==2||(surface==='Стол'?j.name==='Стол':j.name==='Стекло')))
    const find=list=>near(e,list,j=>world(j.p),19,.476)
    job=find(list.filter(j=>!j.blocked?.()))||find(list)
  }
  const need=job?.blocked?.(),wiping=tool===1||tool===2
  // Right on a thing, or on dirt it hides, while this tool has anything left to do.
  const over=wiping&&(intersect(lying())||job&&lying().find(it=>covers(it,job)))
  if(over&&(job||jobs.some(j=>!j.done&&j.tool===tool))){deny(over);return}
  if(need){
    if(feedback)refuse(need)
  }else if(job){
    if(rule.timeAll)startTimer()
    finishJob(job,true)
    notice(job.thanks||(!job.done&&job.steps?(tool===15?'Ещё удар':tool===1||tool===11?'Ещё потрите пятно':'Теперь смойте мойкой'):['','Чисто!','Чисто!','Крошки собраны!','Растение полито!','Собрано!','Чисто!','Чисто!','Смыто!','Убрано!','Выметено!','Оттёрто!','','','','Починено!'][tool]))
    complete()
  }else if(feedback){
    const onCar=lighting.car?.touches(ray)
    const other=near(e,jobs.filter(j=>!j.rub&&!j.own&&(j.part===undefined||onCar)),j=>world(j.p),16,.396)
    if(other&&rule.guide)advise(other,e.pointerType!=='touch')
    else if(other)notice('Выберите '+(rule.surfaces&&other.tool===2?'тряпку для '+(other.name==='Стол'?'стола':'окна'):toolWord(other.tool)))
    else if(tool===4)notice(current.id==='outside'?'Полейте цветы на клумбах':'Полейте растения в горшках')
  }
}
const toolWords=['руку','швабру','тряпку','пылесос','лейку','промышленный пылесос','губку','растворитель','мойку','вилы','метлу','щётку','корзину','лопату','сачок','молоток']
// Dirt pressed with something else names its tool, or what comes before it.
// The tool at the mouse stands above the dirt, so the label goes `below`; a finger shows no tool.
function advise(job,below=false){
  refuse(job.blocked?.()||{p:job.p,below,height:below?0:job.height,text:'Выберите '+toolWord(job.tool)})
}
// What lacks and where it is, told even with hints off. A refusal costs nothing.
function refuse(need){
  mark(need,need.text,2800,true)
  audio.play('return')
}
// Tasks of the bare hand are found by their place, horses also by their whole body.
function handJobAt(e){
  const list=jobs.filter(j=>j.tool===0&&!j.own),find=list=>near(e,list,j=>world(j.p),14,.6)
  // What is right under the pointer comes before what is only near, unless it is a horse that cannot go yet.
  const own=actor()?.handAt(ray)
  const job=own&&!own.blocked()?own:find(list.filter(j=>!j.blocked?.()))||own||find(list)
  // A scrap, or a horse that cannot go yet, leaves the press to a thing that is nearer to it.
  if(job&&(!job.walk||job.blocked())){
    const it=itemAt(e)
    return it&&near(e,[job,it],o=>world(o.p,o.height),14,.6)===it?null:job
  }
  return job
}
function handJob(job){
  const need=job.blocked?.()
  if(need){refuse(need);return}
  if(rule.timeAll)startTimer()
  // A horse arrives on its own while the player is busy elsewhere.
  const finish=()=>{finishJob(job,true);complete(!!job.walk)}
  if(!job.walk)finish()
  else if(job.walk(finish)){
    playAt('latch',job.p)
    // A label that asked for this has been answered.
    if(!selected)mark(null)
  }
}
// A white bubble does what it advises: takes the tool, does the work of the hand or shows the thing, at no cost.
function obey({job,item,barrow}){
  if(press||selected||toolBusy())return
  if(barrow)emptyBarrow()
  else if(item)seek(item)
  else if(!job.tool)handJob(job)
  else{
    toggleTasks(false)
    leadTo(job,job.tool,undefined,0,job.name)
  }
}
function emptyBarrow(){
  const {barrow}=lighting.stable
  if(!barrow.empty())return
  playAt('barrow',barrow.p)
  mark(null);save()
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
// The mop and the cloth work while they are held down: over the whole surface, and longer on the stains.
function mopFloor(floor){
  const level=new T.Plane(vec(0,1,0),-floor.level)
  let last=performance.now(),heard=0,splashed=0
  requestAnimationFrame(function run(now){
    if(press?.action!=='mop')return
    const amount=Math.min(.1,Math.max(0,now-last)/1000)
    last=now
    const at={clientX:press.at.x,clientY:press.at.y,pointerType:press.type}
    point(at)
    const spot=ray.ray.intersectPlane(level,vec())
    const things=floor.done?[]:lyingOn(floor.level)
    const under=things.map(it=>({...it.p.getWorldPosition(vec()),r:it.r}))
    const over=spot&&(intersect(things)||things.find((it,i)=>Math.hypot(under[i].x-spot.x,under[i].z-spot.z)<it.r))
    if(over)deny(over)
    else if(!floor.done&&spot&&floor.rub(spot.x,spot.z,amount,under)){
      if(now>heard){playAt(floor.sound,floor.p);heard=now+900}
      if(now>splashed){splash(floor.tool,press.at.x,press.at.y);splashed=now+130}
      const share=floor.share()
      if(share>=floor.enough){finishJob(floor,true);notice(floor.said+'!');complete()}
      else notice(floor.said+' на '+Math.round(share/floor.enough*100)+'%')
      draw()
    }
    scrub(at)
    requestAnimationFrame(run)
  })
}
// The cloth, the mop and the brush of the bathroom work while they are held down.
function rubBath(){
  let last=performance.now(),heard=0,splashed=0
  const room=current
  requestAnimationFrame(function run(now){
    if(press?.action!=='bathRub'||current!==room)return
    const amount=Math.min(.1,Math.max(0,now-last)/1000)
    last=now
    point({clientX:press.at.x,clientY:press.at.y})
    const things=lying(),over=intersect(things)
    // What stands on the floor keeps the water under it.
    const covered=spot=>things.some(it=>it.origin.y<.3&&Math.hypot(spot.x-it.origin.x,spot.z-it.origin.z)<it.r)
    let got=null
    if(over&&lighting.bath.jobAt(ray.ray,tool))deny(over)
    else got=lighting.bath.wash(ray.ray,tool,amount,covered)
    if(got?.need){
      if(!press.told){press.told=true;refuse(got.need)}
    }else if(got?.touched){
      startTimer()
      if(now>heard){playAt({1:'mop',2:'cloth',11:'scrub'}[tool],got.job.p);heard=now+900}
      if(now>splashed){splash(tool,press.at.x,press.at.y);splashed=now+130}
      if(got.done){finishJob(got.job,true);notice(got.job.name+': готово');complete()}
      else notice(got.job.name+': '+Math.min(99,Math.round(got.share/.9*100))+'%')
      draw()
    }else if(!got&&!over&&!press.told){
      const other=lighting.bath.jobAt(ray.ray)
      if(other){press.told=true;advise(other)}
    }
    requestAnimationFrame(run)
  })
}
// What the taps and the plug need from the game.
const bathUi={draw:()=>draw(true),play:playAt,say:notice,refuse,unmark:()=>mark(null),save,
  finish(job){startTimer();finishJob(job,true);complete()}}
// A thing held over the basket or the bin lifts the lid; held on a drawer front, it pulls the drawer out.
let pulled=null,pullTimer
function hoverHeld(){
  if(!lighting.bath)return
  const lid=lighting.bath.lid(selected)
  if(lid){
    const over=ray.intersectObject(lid.slot.hit,false).length>0
    if(over!==lid.open){lid.open=lid.hovered=over;playAt(over?'open':'close',lid.p,lid.kind);slide(lid)}
  }
  // Over a drawer that stands open the shut one, seen through it, is left alone.
  const drawers=lighting.bath.drawers(),inOpen=drawers.some(d=>d.open&&ray.intersectObjects([d.front,d.slot.hit],false).length)
  const drawer=!inOpen&&drawers.find(d=>!d.open&&ray.intersectObject(d.front,false).length)||null
  if(drawer===pulled)return
  clearTimeout(pullTimer)
  pulled=drawer
  if(drawer)pullTimer=setTimeout(()=>{if(selected&&!drawer.open)toggleProp(drawer)},600)
}
function letGo(){
  if(!lighting?.bath)return
  clearTimeout(pullTimer);pulled=null
  lighting.bath.guide(null)
  for(const lid of lighting.bath.lids())if(lid.hovered){
    lid.hovered=false
    if(lid.open){lid.open=false;slide(lid)}
  }
}
// A press on the marked edge of a spread towel starts to fold it.
// A fold starts on the marked half of a spread towel, near its tab, when the towel itself is under the pointer.
function tabAt(e){
  const it=lighting.bath&&intersect(lying())
  if(!it?.unfolded)return null
  const [from,to]=lighting.bath.edges(it).map(screen)
  return Math.hypot(from.x-e.clientX,from.y-e.clientY)<Math.min(e.pointerType==='touch'?26:20,from.distanceTo(to)/2)?it:null
}
// A shelf's name floats above the pointer while it rests there.
const shelfName=$('#shelfName')
let signTimer
function sign(slot,e,ms){
  clearTimeout(signTimer)
  const shut=slot&&slot.key!==doorKey&&inside(slot.key)&&!wardrobeAccessible()
  const text=shut?undefined:slot?.tag?.userData.text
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
  const eggs=lighting.poultry?.eggs
  if(tool===12)eggs?.approach(ray)
  if(tool&&eggs?.covered(ray)){
    action='basket'
  // A stain that the car stands in front of takes the press from the car.
  }else if((tool===6||tool===8)&&lighting.car?.touches(ray)&&!near(e,jobs.filter(j=>j.part===undefined&&j.tool===tool),j=>world(j.p),19,.476)){
    action='wash'
  }else if(tool===6&&lighting.dishes?.sink&&onDish(e,lighting.dishes.sink)){
    const dish=lighting.dishes.sink
    if(!dish.clean){action='rub';obj=dish}
    else refuse({p:dish.p,height:.2,text:'Возьмите рукой'})
  }else if(tool&&lighting.stable?.barrow.hit(ray)&&!near(e,jobs.filter(j=>j.tool===tool&&!j.blocked?.()),j=>world(j.p),19,.476)){
    action='barrow'
  }else if(tool&&(obj=loadAt(e))){
    action='haul'
    if(rule.timeAll)startTimer()
  }else if((obj=gateAt(e))!=null){
    action='sign'
  }else if(tool&&lighting.bath){
    action='bathRub'
  }else if(tool){
    // The cloth chosen for the window leaves the worktop alone.
    const floor=jobs.find(j=>j.rub&&j.tool===tool&&!(tool===2&&surface==='Окно'))
    action=floor?'mop':'clean';scrub(e,true)
    obj=floor
  }else if((obj=drawerAt())){
    action='drawer'
  }else{
    const reveal=found?.place==='wardrobe'&&!opened&&near(e,[{p:lighting.wardrobeLabel}],o=>world(o.p),22,.42)
    const stacked=!reveal&&lighting.dishes?.stack.length&&lighting.dishes.at(ray)&&!intersect(items.filter(o=>!o.done&&o.place!=='tub'))
    const it=reveal||stacked||(obj=handJobAt(e))||bathHandle()?null:itemAt(e)
    if(obj)action='hand'
    else if(stacked)action='stack'
    else if(it?.place==='sink'&&!it.clean)refuse({p:it.p,height:.2,text:'Возьмите губку'})
    else if((obj=tabAt(e))){action='fold';lighting.bath.guide(obj);draw()}
    else if(it){pick(it,e);action='drop'}
    else if(eggs?.covered(ray))action='basket'
    else if(lighting.stable?.barrow.hit(ray))action='barrow'
    else if((obj=lighting.bath?.control(ray)))action='control'
    else if(wardrobeAccessible()&&(obj=intersect(props.filter(o=>o.inFridge))))action='prop'
    else if(alarm?.done&&(intersect([alarm])||screen(world(alarm.p,.37)).distanceTo(new T.Vector2(e.clientX,e.clientY))<20))action='clock'
    else if(reveal||doorKey&&slotAt(e)?.key===doorKey||intersect(doors)||lighting.wardrobeLabel&&intersect([{p:lighting.wardrobeLabel}]))action='doors'
    else if((obj=intersect(props)))action='prop'
    else if((obj=near(e,jobs.filter(j=>!j.rub&&!j.own),j=>world(j.p),14,.372)))action='dirt'
    else if(intersect(plants))action='plant'
  }
  // A finger cannot hover: a tap on a shelf shows its sign for a moment.
  if(e.pointerType==='touch'&&!tool&&action!=='drop'&&action!=='hand'&&action!=='rub'&&!(action==='dirt'&&rule.guide))sign(lighting.dishes?.at(ray)||slotAt(e),e,1800)
  press={id:e.pointerId,type:e.pointerType,action,obj,step:obj?.step,x:e.clientX,y:e.clientY,at:{x:e.clientX,y:e.clientY},moved:false,offset:offset.clone()}
  dwellOn(null)
  if(action==='wash')rubCar()
  if(action==='mop')mopFloor(obj)
  if(action==='rub')rubDish(obj)
  if(action==='bathRub')rubBath()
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
    sign(tool||selected||itemAt(e)?null:lighting.dishes?.at(ray)||slotAt(e),e)
    if(!hints&&!found&&!markerTimer)dwellOn(tool?null:itemAt(e))
    if(hints&&!found&&!tool&&!markerTimer){
      const it=itemAt(e)
      if(it&&target?.p!==it.p)mark({p:it.p,height:.53},it.title)
      if(!it&&target)mark(null)
    }
    return
  }
  press.at={x:e.clientX,y:e.clientY}
  if(press.action==='wash'||press.action==='mop'||press.action==='rub'||press.action==='bathRub')return
  const dx=e.clientX-press.x,dy=e.clientY-press.y
  if(Math.hypot(dx,dy)>5)press.moved=true
  if(!press.moved)return
  if(press.action==='fold'){
    const [from,to]=lighting.bath.edges(press.obj).map(screen),way=to.sub(from)
    press.t=T.MathUtils.clamp((dx*way.x+dy*way.y)/way.lengthSq(),0,1)
    lighting.bath.folding(press.obj,press.t)
    draw(true)
    return
  }
  // The shovel or the broom may also slide under a load from the side.
  const load=press.action==='clean'&&loadAt(e)
  if(load){press.action='haul';press.obj=load;if(rule.timeAll)startTimer()}
  if(press.action==='haul')haul(e)
  else if(press.action==='clean')scrub(e)
  else if(selected){
    selected.pointer=pointerPos(e)
    const edge=e.clientX<56||e.clientX>innerWidth-56||e.clientY<90||e.clientY>innerHeight-150
    if(rule.edges&&zoom>1&&edge&&!press.view){
      press.view={zoom,yaw,offset:offset.clone(),focused:lighting.poultry.focused,peek:peeking}
      fit()
    }
    carry(selected)
    hoverHeld()
    if(hints){
      const hover=destination(e,selected)
      for(const s of slots)s.glow.material.opacity=s===hover?.8:.49
      const tub=lighting.dishes?.slot
      if(tub)tub.glow.material.opacity=overTub(e,selected)?.8:.49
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
  const {action,obj,moved,step,view,t}=press
  press=null
  if(action==='drop'&&selected){
    const it=selected
    drop(e,moved)
    // The thing went back: so does the camera.
    if(!it.done)restoreView(view)
  }
  else if(action==='haul'){
    // Let go short of the bin: the load goes back where it lay.
    obj.haul.back();mark(null);restoreView(view)
    notice('Донесите до бака или совка')
  }
  else if(action==='clean')scrub(e)
  else if(action==='bathRub')save()
  else if(action==='fold'){
    // A tap folds it at once; a drag has to get most of the way across.
    lighting.bath.guide(null)
    if(!moved||t>=.75){lighting.bath.fold(obj);playAt('pick',obj.p,soundOf(obj));save();notice('Полотенце сложено')}
    else lighting.bath.folding(obj,0)
    draw(true)
  }
  else if(action==='mop')save()
  else if(action==='rub'){releasePointer(tool,e);save()}
  else if(!moved){
    // A tap on the sign of a section looks at it close up, a second one steps back.
    if(action==='sign'){
      if(lighting.poultry.focused===obj)fit()
      else{focus(lighting.poultry.sectionBox(obj));lighting.poultry.focused=obj}
    }
    if(action==='drawer')useDrawer(obj)
    if(action==='stack')takeNext()
    // A horse may arrive while the press is held: that press asked for the walk just ended.
    if(action==='hand'&&obj.step===step)handJob(obj)
    if(action==='barrow')emptyBarrow()
    if(action==='basket'){
      const {eggs}=lighting.poultry
      eggs.open();selectTool(0);playAt('place',eggs.basket);save()
      notice('Корзина раскрыта: разложите яйца по лоткам')
    }
    if(action==='clock')showClock()
    if(action==='prop')toggleProp(obj)
    if(action==='control')obj.press(bathUi)
    if(action==='doors'){setDoors(!opened);save();notice(words.door+(current.id==='bath'?(opened?' открыто':' закрыто'):(opened?' открыт':' закрыт')));if(kitchen)progress(!opened)}
    if(action==='dirt'&&rule.guide)advise(obj)
    else if(action==='dirt')notice('Пригодится инструмент «'+tools[obj.tool][0]+'»')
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
function onWheel(e){
  e.preventDefault()
  const old=(camera.right-camera.left)/innerWidth
  changeView(Math.exp(-e.deltaY*.0014))
  if(zoom>1){
    const delta=old-(camera.right-camera.left)/innerWidth
    pan(offset.x+(e.clientX-innerWidth/2)*delta,offset.y+(innerHeight/2-e.clientY)*delta)
  }
}
// The bubbles lie over the room and must not stop the zoom.
for(const el of [canvas,calls])el.addEventListener('wheel',onWheel,{passive:false})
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
  {id:'living',title:'Гостиная',storage:'cleaner.livingRoom.1',count:64},
  {id:'kitchen',title:'Кухня',storage:'cleaner.kitchen.1',count:95},
  {id:'bath',title:'Ванная',storage:'cleaner.bath.7',count:69},
  {id:'garage',title:'Гараж',storage:'cleaner.garage.2',count:120},
  {id:'outside',title:'Вокруг дома',storage:'cleaner.outside.1',count:46},
  {id:'stable',title:'Конюшня',storage:'cleaner.stable.1',count:24},
  {id:'poultry',title:'Птичник',storage:'cleaner.poultry.2',count:67,things:60}
]
const things=card=>(card.things??card.count)+' предмет'+([24,64].includes(card.things??card.count)?'а':'ов')
function updateCard(card){
  const data=readSave(card)
  let percent=card.state?.percent
  if(!percent&&data?.items?.length===card.count&&Array.isArray(data.tasks)){
    const n=data.items.filter(Number.isInteger).length+data.tasks.filter(t=>t===true).length
    percent=Math.round(n*100/(card.count+data.tasks.length))+'%'
  }
  card.tidy=percent==='100%'
  const status=card.tidy?'Готово ✓':percent&&percent!=='0%'?'Продолжить · '+percent:things(card)
  $('#'+card.id+' small').textContent=status
}
// The horses move all the time, so the open stable is drawn on every frame. In the menu they wait.
let living
function live(){
  const still=matchMedia('(prefers-reduced-motion:reduce)')
  const alive=actor()
  alive.hear=playAt
  alive.enter(camera.position)
  let last=performance.now()
  living=requestAnimationFrame(function run(now){
    alive.tick(Math.max(0,now-last)/1000,still.matches,selected,(camera.right-camera.left)/innerWidth)
    tellClosed()
    last=now
    draw()
    living=requestAnimationFrame(run)
  })
}
function showMenu(){
  if(!current||press||toolBusy())return
  toggleTasks(false);follow(null);mark(null)
  clearTimeout(winDelay)
  suspendTimer();save()
  current.state={timer:saveTimer(),opened,found,lastFound,evening,percent:$('#percent').textContent}
  stop(lighting);stop(doors)
  cancelAnimationFrame(living)
  lighting.bath?.pause()
  // The marks of the cloth are not part of the picture of the room.
  rubbed('Стол')?.show?.(null)
  ringStains(0)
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
  previews()
}
function enterRoom(card){
  if(current)return
  current=card
  kitchen=card.id==='kitchen';shelved=card.id!=='living';words=roomText[card.id];rule=rules[card.id]
  storageKey=card.storage
  doorKey=rule.doorKey
  build(card)
  // A room entered before its picture was drawn has not placed its things in the world yet.
  card.root.updateWorldMatrix(true,true)
  alarm=items.find(it=>it.key==='clock')
  groups=makeGroups()
  $('#lobby').hidden=true
  $('#playfield').hidden=false
  yard.stop();audio.place(['garage','outside','stable','poultry'].includes(card.id)?'garage':'room')
  $('#roomTitle').textContent=card.title
  document.title=card.title+' · Cleaner'
  canvas.setAttribute('aria-label',card.title)
  calls.hidden=!actor()
  marker.classList.toggle('front',!!rule.guide)
  $('#daylight button:last-child').lastChild.textContent=kitchen?'Ночь':'Вечер'
  document.body.classList.toggle('dishwashing',kitchen)
  $('#runs').hidden=!kitchen
  $('#runs').onclick=()=>showRuns()
  opened=false;found=null;lastFound=-1;evening=false
  const saved=card.state||restore()
  if(kitchen&&(!saved||saved.needsShelfLayout))mixShelves(items,slots)
  if(card.state)({found,lastFound,evening}=card.state)
  else scatterPoses()
  const open=saved?.opened??true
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
    b.lastChild.textContent=toolName(i)
    b.setAttribute('aria-label',toolName(i))
  })
  // The tests ask where the things of the bathroom are on the screen.
  canvas.places=lighting.bath&&(()=>lighting.bath.places(v=>{const at=screen(v);return [Math.round(at.x),Math.round(at.y)]}))
  $('#tools').classList.toggle('six',rule.tools.length>5)
  $('#tools').classList.toggle('seven',rule.tools.length>6)
  canvas.style.width=''
  selectTool(0);progress();fit();save();draw(true)
  if(actor())live()
}
// Draw the illustrations with the same models and camera as the game:
// each room is shown as messy as it currently is.
function paint(card){
  const img=$('#'+card.id+' canvas')
  zoom=1;yaw=rules[card.id].yaw??.67;offset.set(0,0)
  renderer.setSize(img.width,img.height,false)
  frameRoom(img.width,img.height,12,17,rules[card.id])
  card.root.visible=true
  const day=light(card.id)
  sun.intensity=day.sun;ambient.intensity=day.fill
  renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
  const ctx=img.getContext('2d')
  ctx.clearRect(0,0,img.width,img.height)
  ctx.drawImage(canvas,0,0,img.width,img.height)
  card.root.visible=false
  card.painted=true
}
const yard=createYard($('#yard'))
// A button lies over each building in the picture.
const spots={house:$('#house'),garage:$('#garageSpot'),stable:$('#stableSpot'),poultry:$('#poultrySpot')}
const building=id=>['garage','stable','poultry'].includes(id)?id:'house'
let places=null
// The stable and the poultry house are open only while the home is tidy all over.
const outbuildings=['stable','poultry']
let locked=true
function checkLock(){
  locked=!cards.every(card=>outbuildings.includes(card.id)||card.tidy)
  for(const id of outbuildings)spots[id].toggleAttribute('data-locked',locked)
  yard.lock(locked)
}
function placeHouse(boxes){
  if(!boxes)return
  places=boxes
  for(const name in spots){
    const box=boxes[name]
    Object.assign(spots[name].style,{left:box.min.x+'px',top:box.min.y+'px',width:box.max.x-box.min.x+'px',height:box.max.y-box.min.y+'px'})
    const lock=boxes.locks[name]
    if(lock){
      spots[name].style.setProperty('--lock-x',lock.x-box.min.x+'px')
      spots[name].style.setProperty('--lock-y',lock.y-box.min.y+'px')
    }
  }
  arrange()
}
// Centres a cloud on a point and remembers the way back to where it flies from.
function put(id,x,y,from){
  const card=$('#'+id),bubble=card.firstElementChild,w=card.offsetWidth,h=card.offsetHeight
  x=T.MathUtils.clamp(x,w/2+8,innerWidth-w/2-8)
  card.style.transition=bubble.style.transition='none'
  card.style.left=x-w/2+'px';card.style.top=y-h/2+'px'
  card.style.setProperty('--dx',from.x-x+'px')
  card.style.setProperty('--dy',from.y-y+'px')
  void card.offsetWidth
  card.style.transition=bubble.style.transition=''
  card.flight={from,x:x-from.x,y:y-from.y}
}
// The house clouds cover no building. On a wide screen they stand in a row below the home,
// on a tall one two above the buildings and two below, or four abreast below when there is no room above.
function arrange(){
  if(!places)return
  const {house,garage,stable,poultry,chimney}=places,ids=cloudsOf.house
  // Narrows the house clouds, or gives them back their own width, and tells their height.
  const size=width=>{
    for(const id of ids)$('#'+id).style.width=width?width+'px':''
    return $('#living').offsetHeight
  }
  const h=size(),w=$('#living').offsetWidth
  const bottom=Math.max(house.max.y,garage.max.y)
  // Four side by side under the home, the row centred on a point.
  const row=mid=>{
    const width=Math.min(w,(innerWidth-64)/4)
    const height=size(width),step=width+T.MathUtils.clamp((innerWidth-16-width*4)/3,16,width*.25)
    const from=T.MathUtils.clamp(mid-step*1.5,width/2+8,innerWidth-width/2-8-step*3)
    const y=Math.min(bottom+height*.6+6,innerHeight-height/2-8)
    ids.forEach((id,i)=>put(id,from+step*i,y,chimney))
  }
  // Two between the sign and the buildings, two under them, the buttons at the foot left free.
  const split=()=>{
    const sky=$('#sign').getBoundingClientRect().bottom+8,roof=Math.min(stable.min.y,poultry.min.y)
    const width=Math.min(w,(roof-sky)*w/h)
    if(width<90)return false
    const height=size(width),under=bottom+height*.6+6
    if(sky+height>roof+4||under+height/2+8>innerHeight-58)return false
    put('living',innerWidth*.27,sky+height/2,chimney);put('kitchen',innerWidth*.73,sky+height/2,chimney)
    put('bath',innerWidth*.27,under,chimney);put('outside',innerWidth*.73,under,chimney)
    return true
  }
  if(innerWidth/innerHeight>.8)row((house.min.x+garage.max.x)/2)
  else if(!split()){
    const slim=Math.min(w,(innerWidth-64)/4)
    if(slim>=130&&bottom+h*slim/w*1.1+6<=innerHeight-58)row(innerWidth/2)
    else{
      // Too short for either: two rows over the buildings.
      size()
      const y=Math.max($('#sign').getBoundingClientRect().bottom+8+h/2,house.min.y-h*1.6-24)
      put('living',innerWidth*.27,y,chimney);put('kitchen',innerWidth*.73,y,chimney)
      put('bath',innerWidth*.27,y+h+24,chimney);put('outside',innerWidth*.73,y+h+24,chimney)
    }
  }
  // The clouds of the outbuildings float above them.
  for(const [id,box] of [['garage',garage],['stable',stable],['poultry',poultry]]){
    const height=$('#'+id).offsetHeight
    let x=(box.min.x+box.max.x)/2
    // The garage stands near the middle, where its cloud would cover the logo.
    if(id==='garage'&&innerWidth/innerHeight>.8)x=Math.max(x,$('#sign img').getBoundingClientRect().right+w/2+12)
    // A building near the top of the screen has its cloud under it.
    const above=box.min.y-height-48
    put(id,x,(above<8?box.max.y+24:above)+height/2,{x,y:box.min.y+(box.max.y-box.min.y)*.15})
  }
}
function showYard(){
  checkLock()
  yard.start();placeHouse(yard.resize())
  audio.place('yard')
}
addEventListener('resize',()=>{if(!current)placeHouse(yard.resize())})
// Only one building shows its clouds at a time.
const cloudsOf={house:['living','kitchen','bath','outside'],garage:['garage'],stable:['stable'],poultry:['poultry']}
let closing=0
function openClouds(name='house'){
  clearTimeout(closing)
  const lobby=$('#lobby'),note=$('#locked')
  // A locked building only says what to do first.
  if(locked&&outbuildings.includes(name)){
    closeClouds()
    const box=places[name]
    note.hidden=false
    note.style.left=T.MathUtils.clamp((box.min.x+box.max.x)/2,note.offsetWidth/2+8,innerWidth-note.offsetWidth/2-8)+'px'
    note.style.top=Math.max(box.min.y-6,note.offsetHeight+8)+'px'
    return
  }
  note.hidden=true
  if(lobby.classList.contains('open')&&lobby.dataset.open===name)return
  arrange()
  lobby.classList.add('open')
  lobby.dataset.open=name
  for(const key in spots)spots[key].setAttribute('aria-expanded',String(key===name))
  for(const id of cloudsOf[name])trail($('#'+id))
}
function closeClouds(){
  clearTimeout(closing)
  $('#lobby').classList.remove('open')
  $('#locked').hidden=true
  for(const key in spots)spots[key].setAttribute('aria-expanded','false')
}
// Puffs of smoke follow a cloud along its arc and melt away.
function trail(card){
  if(!card.flight||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  const {from,x,y}=card.flight,delay=parseFloat(getComputedStyle(card).getPropertyValue('--delay'))*1000||0
  for(let k=1;k<6;k++){
    const puff=document.createElement('i'),size=8+k*5,t=k/6
    puff.className='puff'
    Object.assign(puff.style,{left:from.x-size/2+'px',top:from.y-size/2+'px',width:size+'px',height:size+'px'})
    $('#cards').prepend(puff)
    const end=`translate(${x*t}px,${y*(1-(1-t)**2)}px)`
    puff.animate([{transform:'scale(.3)',opacity:0},{opacity:.95,offset:.35},{transform:end+' scale(1)',opacity:.9,offset:.6},{transform:end+' translateY(-14px) scale(1.5)',opacity:0}],
      {duration:1100,delay:delay+k*40,easing:'ease-out',fill:'both'}).onfinish=()=>puff.remove()
  }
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
  if(!card.painted)return
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
  const begin=performance.now()
  // Each step redraws the whole room, so no more than thirty a second.
  let last=0
  function frame(now){
    if(current){hop=0;return}
    hop=requestAnimationFrame(frame)
    if(now-last<32)return
    last=now
    const loose=card.items.filter(it=>!it.done),rest=loose.map(it=>it.p.position.y)
    loose.forEach((it,i)=>it.p.position.y+=Math.max(0,Math.sin((now-begin)/130+i*1.7))*.22)
    paint(card)
    loose.forEach((it,i)=>it.p.position.y=rest[i])
  }
  hop=requestAnimationFrame(frame)
}
function build(card){
  card.root=createRoom(card.id)
  card.items=items
  card.count=items.length
}
// The pictures of the rooms are drawn once the menu is up, one at a time and only while it is open.
let drawing=false
async function previews(){
  if(drawing)return
  drawing=true
  for(const card of cards){
    // A locked building never shows its picture, and the poultry house is the slowest to build.
    if(card.painted||locked&&outbuildings.includes(card.id))continue
    // A breath between rooms keeps the menu answering.
    await new Promise(done=>setTimeout(done,100))
    if(current)break
    if(!card.root){build(card);card.root.visible=false}
    // The shaders compile aside without holding the page. The room steps out of the scene
    // for the call, or its own lamps would be counted twice.
    light(card.id)
    const home=card.root.parent
    home.remove(card.root)
    card.root.visible=true
    const ready=renderer.compileAsync(card.root,camera,scene)
    card.root.visible=false
    home.add(card.root)
    await ready
    if(current)break
    paint(card);updateCard(card);checkLock()
  }
  drawing=false
}
function setupCard(card){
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
    previews()
  }
}
async function boot(){
  const begin=performance.now()
  // Let the loading screen reach the display before the heavy 3D work starts.
  await new Promise(done=>requestAnimationFrame(()=>setTimeout(done)))
  await Promise.all([$('#sign img').decode().catch(()=>{}),document.fonts.ready])
  listSaved(cards)
  for(const card of cards)setupCard(card)
  showYard()
  $('#records').onclick=()=>showStats('Мои рекорды')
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
  // The clouds go home a second after the mouse has left the buildings and the clouds.
  for(const el of [...Object.values(spots),...cards.map(card=>$('#'+card.id))]){
    el.addEventListener('pointerenter',()=>clearTimeout(closing))
    el.addEventListener('pointerleave',e=>{
      if(e.pointerType!=='mouse')return
      clearTimeout(closing)
      closing=setTimeout(closeClouds,1000)
    })
  }
  // A tap or click on the open sky or the garden sends them home at once.
  $('#lobby').addEventListener('pointerdown',e=>{if(!e.target.closest('button'))closeClouds()})
  startLanguage($('#language'))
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
