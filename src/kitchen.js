import * as T from 'three'
import {tr} from './i18n.js'
import {group,box,cyl,ball,ring,shadow,plane,texture,types,PI,add} from './models.js'
import {kitchenModel} from './food.js'
import {createDishes,GLASSES} from './dishes.js'
import {mat,wood,painted,stone,linen,speckle,plate,steel as brushed} from './real.js'

const repeat=(n,title)=>Array(n).fill(title)
// Each row defines one shelf, its contents and the picking dimensions.
// What is kept in the fridge is never left lying on the floor.
export const isFood=key=>key==='fridge'
export const kitchenGroups=[
  ['cups','Чашки',repeat(5,'Чашка'),.29,.19],
  ['plates','Сушилка',repeat(6,'Тарелка'),.36,.07],
  ['clean','Для мытья',[...repeat(3,'Тряпка'),...repeat(3,'Губка')],.29,.095],
  ['cutlery','Приборы',[...repeat(3,'Вилка'),...repeat(3,'Ложка')],.39,.06],
  ['knives','Магнит для ножей',['Нож для хлеба','Кухонный нож','Нож для овощей'],.4,.06],
  ['pots','Кастрюли',repeat(3,'Кастрюля'),.41,.21],
  ['fridge','Холодильник',['Молоко','Сыр','Яйца','Курица','Творог','Пельмени','Рыба','Сэндвич с ветчиной','Сэндвич с сыром',
    'Отбивные','Котлеты','Колбаса','Сосиски','Сметана','Сливочное масло','Йогурт','Кефир','Сок','Торт','Салат','Ветчина','Креветки','Пицца','Зелень'],.3,.19],
  ['jars','Банки',['Варенье','Огурцы','Мёд','Томаты'],.23,.23],
  ['fruit','Фрукты',['Яблоко','Апельсин','Груша','Виноград','Бананы','Лимон'],.29,.19],
  ['veg','Овощи',['Морковь','Огурец','Брокколи','Баклажан','Помидор','Перец'],.31,.18],
  ['pans','Сковородки',['Чугунная сковорода','Сковорода-гриль','Блинная сковорода','Вок','Медный сотейник','Сковорода для яиц','Сковорода для паэльи'],.439,.094],
  ['spices','Специи',['Паприка','Карри','Орегано','Корица','Чили'],.17,.21],
  ['grains','Крупы',['Рис','Гречка','Овсянка','Пшено'],.22,.3],
  ['boards','Разделочные доски',['Прямоугольная доска','Круглая доска','Овальная доска','Узкая доска','Квадратная доска'],.4,.03]
]
// Packed steaks came later: they are listed last, as saved games count the things in order.
const steaks=['fridge','Холодильник',['Стейк рибай','Стейк стриплойн','Филе-миньон'],.34,.05,24]
// Burgers came later still.
const burgers=['fridge','Холодильник',['Гамбургер','Чизбургер'],.2,.12,27]
const things=[...kitchenGroups,steaks,burgers]
// Which foods stand on each fridge shelf, from the top: four behind, four in front.
const fridgeShelves=[[0,16,17,18,13,14,15,4],[19,11,20,22,1,7,8,12],[3,6,5,23,2,9,10,21]]
const spots=[[-2.4,-1.59],[2.29,-1.75],[4.55,-.05],[-2.19,3.39],[.55,3.3]]
// The dining table and its chairs take up a circle of floor.
const table={x:2.85,z:1.9,r:2.4}
export const tableTop={r:1.85,y:1.135}
export const onTable=(x,z)=>Math.hypot(x-table.x,z-table.z)<tableTop.r-.1
// The camera cannot see the floor just behind the table top.
const behindTable=(x,z)=>Math.hypot(x+1.24-table.x,z+1.56-table.z)<tableTop.r+.1
export const underTable=(x,z,r)=>Math.hypot(x-table.x,z-table.z)<table.r+r
const crumbs=[[-1.25,.54],[.04,.06],[-1.9,.7]]
export const kitchenFloor=(x,z)=>Math.abs(x)<2.11&&Math.abs(z-.38)<1.02?.055:0
function clearOfCabinets(x,z,r){
  // Keep the door swing and the space under the exposed tray clear.
  if(x-r< -2.13&&z+r>.15&&z-r<2.33)return false
  if(x+r> -1.62&&x-r<.49&&z-r< -1.91)return false
  return true
}
export const kitchenFits=(x,z,r)=>x>-3.72+r&&x<5.28-r&&z>-2.62+r&&z<4.35-r&&clearOfCabinets(x,z,r)&&!underTable(x,z,r)&&!behindTable(x,z)

let teal,mint,pine,brass,timber,oak,black,steel,top,dark,enamel,smoked
function materials(){
  teal=painted('#56685a');mint=painted('#667a69');pine=painted('#35443b')
  timber=wood('#8a5a36');oak=wood('#b7885a');dark=wood('#5d3b25')
  brass=mat('#b8935a',.3,.85);black=mat('#17191c',.3,.4);steel=brushed()
  top=stone();enamel=mat('#e6dfd0',.22);smoked=mat('#101317',.06,.4)
}
// A turned shape: points are [radius, height] pairs.
function turn(p,points,material,x=0,y=0,z=0){
  const m=add(p,new T.Mesh(new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),36),material),x,y,z)
  m.castShadow=m.receiveShadow=true
  return m
}
function stove(scene){
  const p=group(scene,-2.68,0,-3.53)
  box(p,steel,0,.746,0,2.02,1.38,1.38,.025)
  box(p,black,0,1.465,0,1.987,.07,1.25,.033)
  for(const x of [-.456,.456])for(const z of [-.317,.317]){
    cyl(p,smoked,x,1.51,z,.25,.02)
    cyl(p,steel,x,1.53,z,.12,.03)
    cyl(p,black,x,1.552,z,.085,.03)
    for(const a of [0,PI/2])box(p,black,x,1.585,z,.5,.034,.034,.008).rotation.y=a
    ring(p,black,x,1.585,z,.23,.016).rotation.x=PI/2
  }
  box(p,black,0,.606,.698,1.68,.88,.052,.025)
  box(p,smoked,0,.59,.73,1.36,.558,.044,.008)
  for(let i=0;i<4;i++){
    cyl(p,steel,(i-1.5)*.398,1.248,.744,.082,.098).rotation.x=PI/2
    box(p,black,(i-1.5)*.398,1.278,.801,.016,.05,.012)
  }
  box(p,steel,0,1,.845,1.5,.05,.05,.02)
  for(const s of [-.68,.68])box(p,steel,s,1,.79,.05,.05,.09,.01)
}
function fridge({scene,zone,slots,lighting,doors}){
  const p=group(scene,4.02,0,-3.55)
  const body=mat('#d9d1bf',.2,.1),inner=mat('#eef0ee',.3)
  shadow(p,0,.006,.477,3.28,2.63,.48)
  box(p,body,0,2.062,-.559,2.234,4.028,.31,.15)
  box(p,inner,0,2.051,-.348,2.026,3.73,.189,.065)
  for(let s of [-1,1]){
    box(p,body,s*1.024,2.056,0,.211,3.906,1.371,.091)
    box(p,body,0,2.055+s*1.866,0,2.249,.345,1.425,.137)
  }
  box(p,mat('#cfe3e8',.08,.2,{transparent:true,opacity:.6}),0,.85,.2,1.899,.035,.929,.008)
  box(p,steel,0,.855,.666,1.9,.045,.04,.012)
  for(const y of [.383,1.235,2.085,2.935]){
    box(p,inner,0,y,.202,1.899,.109,.929,.047)
    box(p,steel,0,y+.03,.666,1.90,.084,.066,.03)
    box(p,inner,0,y+.68,-.221,.554,.068,.062,.026)
  }
  const door=group(p,1.075,2.068,.754)
  box(door,body,-1.074,0,0,2.15,3.841,.159,.076)
  box(door,body,-1.074,0,.082,2.014,3.69,.111,.054)
  box(door,steel,-1.861,.273,.196,.07,.94,.08,.03)
  box(door,brass,-1.074,.963,.144,1.988,.026,.012)
  const note=texture(256,320,c=>{
    c.fillStyle='#f4ecd8';c.fillRect(0,0,256,320)
    c.fillStyle='#4a3320';c.font='600 38px Georgia, serif';c.fillText(tr('Купить'),62,54,180)
    c.font='italic 30px Georgia, serif'
    ;['молоко','яйца','сыр','лимоны'].forEach((text,i)=>c.fillText('– '+tr(text),40,116+i*52,190))
  })
  plane(door,note,-.56,1.45,.146,.46,.58,true).rotation.z=-.05
  cyl(door,brass,-.56,1.72,.162,.045,.03).rotation.x=PI/2
  for(const [x,y,c] of [[-1.35,1.5,'#9d5a42'],[-1.2,1.34,'#41566b']])cyl(door,mat(c,.25),x,y,.155,.07,.03).rotation.x=PI/2
  doors.push({p:door,s:1,width:2.15,height:3.841})
  zone(p,'fridge',0,2.04,.801,2.217,3.95,.39)
  lighting.wardrobeLabel=slots.at(-1).tag=plate(p,'Холодильник',0,4.013,.784,1.4)
}
function knifeRack({scene,zone,slots}){
  const rack=group(scene,-5.3,2.904,3.34)
  rack.rotation.y=PI/2
  box(rack,timber,0,.168,.079,1.716,.32,.149,.06)
  box(rack,black,0,.168,.168,1.661,.228,.067,.031)
  for(const s of [-1,1]){
    cyl(rack,steel,.741*s,.168,.205,.041,.023).rotation.x=PI/2
    box(rack,steel,0,.168+s*.081,.201,1.34,.014,.009)
  }
  zone(rack,'knives',0,0,.254,1.792,1.302,.337)
  slots.at(-1).tag=plate(rack,'Ножи',0,-.695,.232,.9)
}
// A shelf on the worktop under the knives: the boards stand on it against the wall.
function boardShelf({scene,zone,slots}){
  const rack=group(scene,-5.06,1.52,3.3)
  rack.rotation.y=PI/2
  box(rack,oak,0,-.03,.02,1.86,.06,.3,.012)
  box(rack,timber,0,.02,.17,1.86,.05,.025,.008)
  zone(rack,'boards',0,.34,.12,1.86,.68,.3)
  slots.at(-1).tag=plate(rack,'Доски',0,-.03,.19,.8)
}
function topShelf(p){
  box(p,oak,-3.2,.34,-.22,.5,.68,.05,.02).rotation.x=-.13
  turn(p,[[0,0],[.11,0],[.14,.06],[.125,.3],[.14,.32]],enamel,-2.55)
  for(const [a,b] of [[-.22,0],[.05,.12],[.27,-.08]]){
    const spoon=group(p,-2.55,.26,0)
    spoon.rotation.set(b,0,a)
    cyl(spoon,timber,0,.2,0,.018,.42)
    ball(spoon,timber,0,.45,0,.05,.085,.022)
  }
  const oil=mat('#8d8a1e',.06,.1,{transparent:true,opacity:.82})
  for(const [x,s] of [[-1.05,1],[-.82,.8]]){
    turn(p,[[0,0],[.09,0],[.092,.3],[.034,.38],[.03,.5]],oil,x).scale.setScalar(s)
    cyl(p,dark,x,.52*s,0,.038*s,.06*s)
  }
  for(const [x,s] of [[.75,1],[2.5,1.25]]){
    cyl(p,mat('#a45c3c',.85),x,.12*s,0,.17*s,.24*s,.12*s)
    for(let i=0;i<60;i++){
      const a=i*2.4,d=(.03+.15*((i*37)%11)/11)*s
      ball(p,mat(['#3f5c2b','#547438','#6c8b46'][i%3],.7),x+Math.cos(a)*d,(.27+((i*13)%17)*.017)*s,Math.sin(a)*d,.055*s,.02*s,.036*s).rotation.set(a,i,0)
    }
  }
  const tin=mat('#c9c2b1',.3,.6)
  for(const [x,h] of [[1.55,.34],[1.86,.26]]){
    cyl(p,tin,x,h/2,0,.13,h)
    cyl(p,brass,x,h+.025,0,.138,.05)
  }
}
function counters({scene,zone,slots,props}){
  const side=group(scene,-4.51,0,.05)
  side.rotation.y=PI/2
  function bay(p,key,x,y,z,w,h,d=.29){
    zone(p,key,x,y,z,w,h,d)
    const name=kitchenGroups.find(row=>row[0]===key)[1]
    slots.at(-1).tag=plate(p,name,x,y-h/2+.03,z+.099,Math.min(w-.054,.62+name.length*.07))
  }
  function cabinet(p,x,w,deep=false,sink=false){
    if(sink)box(p,pine,x,.565,-.338,w,1.04,.65,.029)
    else box(p,pine,x,.712,deep?-.614:-.338,w,1.334,deep?.098:.65,.029)
    box(p,mint,x,.172,.043,w,.136,1.295,.031)
    for(let s of [-1,1])box(p,mint,x+s*(w/2-.066),.793,.621,.125,1.17,.219,.022)
    if(sink){
      // Worktop around the bowl: behind it, in front of it and on both sides.
      const half=(w+.035)/2,side=half-.7
      box(p,top,x,1.41,-.554,w+.035,.1,.388,.012)
      box(p,top,x,1.41,.604,w+.035,.1,.288,.012)
      for(const s of [-1,1])box(p,top,x+s*(half-side/2),1.41,.05,side,.1,.82)
    }else box(p,top,x,1.41,0,w+.035,.1,1.497,.012)
    shadow(p,x,.011,.493,w*1.352,1.699)
  }
  const rear=group(scene,0,0,-3.53)
  cabinet(rear,-.565,2.24,true)
  cabinet(rear,1.682,2.24,true)
  for(let s of [-1,1])box(rear,teal,1.682+s*1.067,.76,.008,.109,1.12,1.25,.019)
  for(let s of [-1,1])box(side,teal,.484+s*.894,.76,.32,.109,1.12,.71,.019)
  for(let i=0;i<3;i++){
    const x=-2.646+i*2.135
    box(rear,dark,x,3.24,-.643,2.136,2.247,.147,.008)
    for(const s of [-1,1])box(rear,teal,x+s*1.022,3.24,-.276,.107,2.266,.82,.024)
    for(const y of [2.165,3.244,4.331])box(rear,y===4.331?teal:oak,x,y,-.258,2.164,.152,.89,.032)
    for(const j of [0,1]){
      if(!i&&!j){
        const hood=new T.CylinderGeometry(.42,1.36,.62,4,1)
        hood.rotateY(PI/4)
        const cap=add(rear,new T.Mesh(hood,steel),x,2.92,-.19)
        cap.scale.z=.46
        cap.castShadow=cap.receiveShadow=true
        box(rear,steel,x,2.57,-.19,1.95,.11,.9,.012)
        box(rear,brass,x,2.57,.265,1.95,.035,.02,.004)
        for(let k=0;k<3;k++)ball(rear,black,x+.5+k*.12,2.57,.275,.024)
        box(rear,mat('#fff3d0',.4,0,{emissive:'#ffd58a',emissiveIntensity:1}),x,2.51,-.1,1.3,.012,.3)
        continue
      }
      const key=[['','jars','pots'],['cups','grains','spices']][j][i]
      bay(rear,key,x,2.72+1.079*j,.213,2.09,1.01,.36)
    }
  }
  topShelf(group(rear,0,4.41,-.25))
  // The top drawer slides in an open carcass, above the fixed lower front.
  const unit=group(rear,-.565,0,0)
  for(const s of [-1,1]){
    box(unit,teal,s*1.054,.778,-.029,.124,1.1,1.07,.018)
    box(unit,steel,s*.973,.94,.018,.034,.084,1.142,.012)
  }
  box(unit,pine,0,.76,.056,2,.084,1.203,.014)
  box(unit,teal,0,.485,.667,2.084,.522,.122,.034)
  box(unit,mint,0,.485,.731,1.925,.383,.034,.016)
  box(unit,brass,0,.49,.784,.588,.068,.087,.027)
  const tray=group(unit,0,0,1.579)
  const front=box(tray,teal,0,1.026,0,2.084,.476,.121,.034)
  box(tray,mint,0,1.026,.062,1.933,.362,.029,.014)
  box(tray,timber,0,.94,-.58,1.9,.05,1.05,.012)
  box(tray,dark,0,.985,-.58,1.78,.04,.99)
  for(const s of [-1,1]){
    box(tray,oak,s*.922,1.085,-.58,.075,.34,1.06,.017)
    box(tray,steel,s*.975,1.04,-.62,.03,.055,1.1,.01)
    box(tray,brass,s*.688,1.025,.112,.084,.118,.122,.026)
  }
  box(tray,oak,0,1.085,-1.085,1.85,.34,.065,.012)
  for(let j=-2;j<=2;j++)box(tray,oak,.298*j,1.045,-.564,.029,.085,.976,.011)
  box(tray,brass,0,1.024,.18,1.452,.074,.078,.029)
  zone(tray,'cutlery',0,1.17,-.39,2.08,.564,1.21)
  const slot=slots.at(-1)
  slot.tag=plate(tray,'Приборы',0,1.025,.229,1.1)
  props.push({kind:'drawer',p:tray,front,slot,open:true,progress:1,
    move:f=>{tray.position.z=.679+.9*f}})
  // Seven vertical pan dividers. Grips face outwards.
  box(rear,oak,1.682,.263,.121,2.018,.126,1.323,.02)
  for(let j=0;j<8;j++){
    const x=1.682+(j-3.5)*.276
    box(rear,steel,x,.392,.079,.029,.144,.877,.014)
    for(const z of [-.229,.398])cyl(rear,steel,x,.51,z,.021,.334)
  }
  bay(rear,'pans',1.682,.792,.767,2.151,1.135,.535)
  cabinet(side,-3.204,1.808)
  cabinet(side,.484,1.89,false,true)
  box(side,teal,-3.204,.772,.69,1.616,1.026,.115,.042)
  box(side,mint,-3.204,.772,.741,1.431,.859,.063,.027)
  ball(side,brass,-3.204,1.075,.814,.075)
  // The whole drainer unit is on the near side of the sink. No door in the corner.
  const start=-2.30,end=-.461,corner=4.34,cornerStart=1.429
  const mid=(start+end)/2
  cabinet(side,mid,end-start,true)
  box(side,pine,(corner+cornerStart)/2,.68,0,corner-cornerStart,1.303,1.276,.018)
  box(side,teal,(corner+cornerStart)/2,.749,.652,corner-cornerStart,1.129,.065,.015)
  box(side,top,(corner+cornerStart)/2,1.41,0,corner-cornerStart,.1,1.497,.012)
  for(let x=1.498;x<2.77;x+=.153)box(side,mint,x,.757,.69,.042,.973,.03,.014)
  for(const x of [start+.055,end-.055])box(side,teal,x,.78,.012,.105,1.077,1.18,.016)
  const shelf=box(side,oak,mid,.43,.04,1.626,.07,1.2,.015)
  // Hinged on the sink side, so the open door never stands between the camera and the shelf.
  const hinge=group(side,end-.067,.767,.697)
  const panel=box(hinge,teal,-.85,0,0,1.695,1.033,.098,.034)
  box(hinge,mint,-.85,0,.05,1.53,.882,.039,.018)
  ball(hinge,brass,-1.48,.273,.111,.068)
  props.push({kind:'rackDoor',p:hinge,front:panel,open:false,progress:0,
    // The shelf slides out once the door is clear of it.
    move:f=>{hinge.rotation.y=PI*.5*f;shelf.position.z=.04+.6*Math.max(0,f*2-1)}})
  box(side,oak,.484,.712,.477,1.751,.103,.93,.03)
  bay(side,'clean',.484,.781,.937,1.866,1.161)
  // A deep bowl let into the worktop.
  const bowl=mat('#8d9396',.34,.85),floor=mat('#6c7275',.4,.8)
  box(side,floor,.484,1.09,.05,1.4,.04,.82,.012)
  for(const s of [-1,1]){
    box(side,bowl,.484+s*.685,1.27,.05,.035,.38,.82,.008)
    box(side,bowl,.484,1.27,.05+s*.392,1.4,.38,.035,.008)
    box(side,steel,.484+s*.705,1.466,.05,.05,.026,.87,.008)
    box(side,steel,.484,1.466,.05+s*.41,1.46,.026,.05,.008)
  }
  cyl(side,black,.484,1.114,.05,.085,.012)
  ring(side,steel,.484,1.122,.05,.09,.014).rotation.x=PI/2
  // A mixer tap standing on the worktop behind the bowl.
  cyl(side,steel,.484,1.475,-.5,.11,.035)
  cyl(side,steel,.484,1.72,-.5,.048,.48)
  for(let j=0;j<=12;j++){
    const t=j*PI/12
    cyl(side,steel,.484,1.96+Math.sin(t)*.21,-.29-Math.cos(t)*.21,.046,.082).rotation.x=t
  }
  cyl(side,steel,.484,1.89,-.08,.055,.15)
  cyl(side,steel,.62,1.6,-.5,.028,.2).rotation.z=-PI/2
  ball(side,brass,.73,1.6,-.5,.042)
  box(side,steel,mid,1.532,.023,1.526,.132,1.038,.057)
  for(let j=-3;j<=3;j++)
    ring(side,steel,mid+j*.219,1.584,.038,.385,.025).rotation.y=PI/2
  bay(side,'plates',mid,1.908,.634,1.617,.823,.92)
  drawers(scene,zone,slots,props)
  cleanTray(side)
  for(const places of Object.values(GLASSES))glasses(scene,places)
  return {tub:dishTub(side,zone,slots)}
}
// Two pull-out drawers side by side at the bottom of the fridge: white slatted baskets
// with a clear front. Built here, not with the fridge: saved games count the shelves in this order.
function drawers(scene,zone,slots,props){
  const p=group(scene,4.02,0,-3.55)
  const white=mat('#f4f6f4',.35),clear=mat('#d8eef4',.08,.1,{transparent:true,opacity:.24,depthWrite:false})
  for(const [key,x] of [['fruit',-.475],['veg',.475]]){
    const drawer=group(p,x,0,0)
    box(drawer,white,0,.458,.2,.9,.04,.8,.012)
    for(const s of [-1,1]){
      for(const y of [.6,.72])box(drawer,white,.435*s,y,.2,.03,.035,.8,.008)
      for(let k=0;k<7;k++)box(drawer,white,.435*s,.59,-.17+k*.123,.025,.26,.035,.008)
    }
    for(const y of [.6,.72])box(drawer,white,0,y,-.185,.9,.035,.03,.008)
    for(let k=0;k<8;k++)box(drawer,white,-.39+k*.111,.59,-.185,.035,.26,.025,.008)
    const front=box(drawer,clear,0,.62,.6,.92,.34,.03,.012)
    front.castShadow=false
    box(drawer,white,0,.478,.6,.92,.07,.05,.015)
    box(drawer,steel,0,.77,.615,.5,.035,.045,.015)
    zone(drawer,key,0,.77,.8,.9,.66,.5)
    const slot=slots.at(-1),name=kitchenGroups.find(row=>row[0]===key)[1]
    // Behind the shut door.
    slot.glow.position.z=-.16
    // A line is hit from far around it and would take the taps meant for the other drawer.
    slot.glow.children[0].raycast=()=>{}
    slot.tag=plate(drawer,name,0,.49,.632,.5)
    props.push({kind:key+'Drawer',inFridge:true,p:drawer,front,slot,open:false,progress:0,
      said:['Ящик «'+name+'» задвинут','Ящик «'+name+'» выдвинут'],
      move:f=>{drawer.position.z=.62*f}})
  }
}
// A wide tray for the washed dishes, where the vegetables used to stand.
function cleanTray(side){
  const p=group(side,3.36,1.46,0),white=mat('#e8efe9',.3,.2)
  box(p,white,0,.02,0,1.75,.04,1.1,.012)
  for(const s of [-1,1]){
    box(p,white,s*.855,.07,0,.04,.12,1.1,.012)
    box(p,white,0,.07,s*.53,1.75,.12,.04,.012)
  }
  plate(p,'Чистая посуда',-.2,.07,.575,.8)
}
// Clear glasses in which knives, forks and spoons stand, each kind with a coloured rim.
function glasses(scene,places){
  const glass=mat('#9fd0e6',.06,.1,{transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide})
  places.forEach(({x,z},i)=>{
    const p=group(scene,x,1.46,z)
    turn(p,[[0,.04],[.082,.04],[.108,.24],[.1,.24],[.076,.058],[0,.058]],glass).castShadow=false
    const rim=mat(['#c2554a','#3f6f9c','#5a8a4e'][i],.3)
    ring(p,rim,0,.24,0,.106,.016).rotation.x=PI/2
    ring(p,rim,0,.05,0,.084,.012).rotation.x=PI/2
    p.traverse(o=>{o.raycast=()=>{}})
  })
}
// An open tub for the dirty dishes, between the sink and the clean tray.
function dishTub(side,zone,slots){
  const p=group(side,1.93,1.46,0),white=mat('#d8d3c6',.3,.2)
  box(p,white,0,.02,0,.9,.04,1.1,.012)
  for(const s of [-1,1]){
    box(p,white,s*.43,.11,0,.04,.22,1.1,.012)
    box(p,white,0,.11,s*.53,.9,.22,.04,.012)
  }
  zone(side,'tub',1.93,1.85,0,.9,.8,1.1)
  // Not one of the shelves: saved games count those by number.
  const tub=slots.pop()
  tub.glow.position.z=.58
  tub.tag=plate(tub.p,'Грязная посуда',0,-.28,.575,.86)
  return tub
}

// The front row stays reachable even when every correct item is already behind it.
const shelfKeys=['cups','grains','spices','jars']
export function mixShelves(items,slots){
  const pool=items.filter(it=>!it.done&&['floor','table','counter'].includes(it.place)&&(
    shelfKeys.includes(it.dest)||
    it.dest==='fruit'&&it.i!==4||
    it.dest==='veg'&&[2,4,5].includes(it.i)||
    it.dest==='fridge'&&it.i===0
  ))
  for(const slot of slots.filter(s=>shelfKeys.includes(s.key))){
    let previous
    for(const side of [-1,0,1]){
      const choices=pool.filter(it=>it.dest!==slot.key&&it.dest!==previous)
      if(!choices.length)continue
      const it=choices[Math.floor(Math.random()*choices.length)]
      pool.splice(pool.indexOf(it),1)
      previous=it.dest
      it.place='shelf:'+slot.key
      it.angle=.16+Math.random()*.35
      it.scale=it.dest==='veg'||it.dest==='fruit'?.72:it.dest==='cups'?.84:.92
      it.origin.set(side*(.58+Math.random()*.049),-.473,-.204)
      slot.p.localToWorld(it.origin)
      it.p.position.copy(it.origin)
      it.p.rotation.y=it.angle
      it.p.scale.setScalar(it.scale)
    }
  }
}

// Coordinates are local to a shelf's drop zone. Items keep a fixed seat
// independent of collection order and of the random starting layout.
export function shelve(it){
  const {p,dest,i}=it
  function seat(x,y,z,s,rx=0,ry=0,rz=0){
    p.position.set(x,y,z)
    p.rotation.set(rx,ry,rz)
    p.scale.setScalar(s)
  }
  switch(dest){
    case 'fridge':{
      // The steaks lie on their own glass shelf, over the drawers, with the burgers between them.
      // The shelf above hides its back, so all five stand in front.
      if(i>=27)return seat((i-27.5)*.74,-1.165,-.36,.68)
      if(i>=24)return seat((i-25)*.74,-1.165,-.36,.58)
      const shelf=fridgeShelves.findIndex(row=>row.includes(i)),n=fridgeShelves[shelf].indexOf(i)
      return seat((n%4-1.5)*.455,.95-shelf*.85,n<4?-.74:-.33,.74)
    }
    case 'pots':return seat((i-1)*.57-.102,-.475,-.266,.765,0,.61)
    case 'cutlery':return seat((i-2.5)*.298,-.165,-.131,.89,0,-PI/2)
    case 'knives':return seat((i-1)*.46,0,-.08,1.22,PI/2,PI/2)
    case 'boards':return seat([-.719,-.3,.094,.394,.72][i],-.085,-.12,.85,PI/2,PI/2)
    case 'clean':return seat((i%3-1)*.55,i<3?-.538:-.015,-.331,.892)
    case 'plates':return seat((i-2.5)*.219+.055,.021,-.596,1.154,0,0,PI/2)
    case 'fruit':case 'veg':{
      const long=dest==='veg'?[0,1,3].includes(i):i===4
      return seat((i%3-1)*.27,-.29,i<3?-.42:-.77,long?.46:.5,0,long?PI/2:.28)
    }
    case 'pans':{
      const {depth,width}=it.visual.userData
      return seat((i-3)*.276+depth*.43,-.466+width*.86,-.512,.86,0,0,PI/2)
    }
    case 'cups':case 'spices':return seat((i-2)*.385,-.475,-.61,dest==='cups'?.813:1.137,0,.488)
    default:return seat((i-1.5)*.473,-.475,-.614,.964)
  }
}
function scatter(scene,items){
  const points=[]
  for(let i=0;i<19;i++)for(let j=0;j<16;j++){
    const x=-3.192+i*.46,z=-2.123+j*.43
    if(x>5||z>4.1)continue
    if([...spots,...crumbs].some(([a,b])=>Math.hypot(x-a,z-b)<.62))continue
    if(x>3&&z<-.975)continue
    if(!clearOfCabinets(x,z,.47)||underTable(x,z,.52)||behindTable(x,z))continue
    points.push([x,kitchenFloor(x,z)+.008,z])
  }
  function take(list){
    return list.splice(Math.floor(Math.random()*list.length),1)[0]
  }
  const count=things.reduce((n,row)=>n+row[2].length,0)
  const food=things.reduce((n,row)=>n+(isFood(row[0])?row[2].length:0),0)
  // Food goes on the worktop and the table. The floor holds only so many things,
  // so a few of the others join it up there.
  const floor=Math.min(57,count-food)
  const high=[-1.45,-.9,-.35,.35,.95,1.45,1.95,2.45].map(x=>[x,1.467,x===.35?-3.68:-3.55])
  // The last places are on the dining table, filled in by layTable.
  while(high.length<count-floor)high.push([table.x,tableTop.y+.008,table.z])
  const low=[]
  while(low.length<floor){
    let [x,,z]=take(points)
    x+=(Math.random()-.5)*.092
    z+=(Math.random()-.5)*.082
    low.push([x,kitchenFloor(x,z)+.008,z])
  }
  low.push(...high.splice(food))
  for(const [dest,name,names,r,height,first=0] of things){
    types[dest]=[name,name]
    names.forEach((title,k)=>{
      const i=first+k
      const [x,y,z]=take(isFood(dest)?high:low)
      const p=group(scene,x,y,z)
      const angle=p.rotation.y=Math.random()*PI*2
      const visual=group(p,0,0,0)
      kitchenModel(visual,dest,i,title)
      const blob=shadow(p,0,.002,0,r*2.78,r*2.2,.44)
      blob.raycast=()=>{}
      items.push({p,visual,blob,key:dest,dest,i,title,origin:p.position.clone(),angle,r,height,place:y>1.3?'counter':y>1?'table':'floor',scale:1})
    })
  }
  layTable(items.filter(it=>it.place==='table'))
}
// Spreads things over the table top: biggest first, evenly by area, clear of the
// vase in the middle. The allowed overlap grows only if a free seat is hard to find.
function layTable(things){
  const laid=[]
  for(const it of things.sort((a,b)=>b.r-a.r)){
    let x,z
    for(let attempt=0;attempt<300;attempt++){
      const a=Math.random()*PI*2,d=Math.sqrt(Math.random())*(tableTop.r-it.r*.6)
      x=table.x+Math.cos(a)*d;z=table.z+Math.sin(a)*d
      const room=Math.max(.45,.85-attempt*.002)
      if(d>.2+it.r*.6&&!laid.some(o=>Math.hypot(x-o.origin.x,z-o.origin.z)<(it.r+o.r)*room))break
    }
    it.origin.set(x,tableTop.y+.008,z)
    it.p.position.copy(it.origin)
    laid.push(it)
  }
}
// A round table with four chairs pushed up to it.
function dining(scene){
  const p=group(scene,table.x,0,table.z)
  shadow(p,0,.008,0,5.5,5.5,.4)
  turn(p,[[0,.02],[.6,.02],[.58,.08],[.26,.13],[.15,.22],[.12,.5],[.19,.72],[.13,.86],[.16,.96],[.45,1.02]],dark)
  cyl(p,oak,0,1.06,0,tableTop.r,.11,tableTop.r,48)
  ring(p,timber,0,1.06,0,tableTop.r,.05).rotation.x=PI/2
  cyl(p,linen('#d8cdb6'),0,1.121,0,1.12,.014,1.12,48)
  ring(p,mat('#9d5a42',.9),0,1.129,0,1,.008).rotation.x=PI/2
  turn(p,[[0,1.13],[.09,1.13],[.16,1.2],[.155,1.3],[.075,1.39],[.085,1.43]],mat('#41566b',.12))
  const stalk=mat('#54714a',.7)
  for(let i=0;i<5;i++){
    const a=i*2.4,g=group(p,0,1.36,0)
    g.rotation.set(Math.sin(a)*.34,a,Math.cos(a)*.34)
    cyl(g,stalk,0,.19,0,.008,.38,.008,8)
    for(let j=0;j<4;j++)ball(g,stalk,(j%2?1:-1)*.045,.1+j*.075,0,.05,.012,.03).rotation.z=(j%2?1:-1)*.5
    ball(g,mat(['#e9e2d2','#c2766a','#e3b660'][i%3],.6),0,.39,0,.055,.045,.055)
  }
  const rush=linen('#b99a68')
  for(let i=0;i<4;i++){
    const a=i*PI/2
    const chair=group(p,Math.sin(a)*1.99,0,Math.cos(a)*1.99)
    // Local +z points away from the table, where the back stands.
    chair.rotation.y=a
    for(const x of [-.27,.27])for(const z of [-.25,.25])cyl(chair,dark,x,.31,z,.045,.62,.032,12)
    box(chair,timber,0,.66,0,.72,.09,.68,.02)
    box(chair,rush,0,.72,0,.6,.05,.56,.024)
    for(const x of [-.29,.29])cyl(chair,dark,x,1.05,.29,.034,.8,.045,12)
    for(const x of [-.13,0,.13])cyl(chair,timber,x,1.01,.29,.018,.54,.018,10)
    box(chair,timber,0,1.33,.29,.72,.17,.07,.03)
  }
}
// Grime lying over some rectangles of a surface. The mop or the cloth rubs it away where it goes;
// `cells` are the spots that have to be rubbed, and a light runs over the whole once it is clean.
function grime(scene,{parts,cells,px,cell,reach,speed,paint,light:tint='255,255,255'}){
  const sheets=parts.map(({x0,x1,z0,z1,y},n)=>{
    const map=texture(Math.round((x1-x0)*px),Math.round((z1-z0)*px),(c,w,h)=>paint(c,w,h,n))
    const mesh=plane(scene,map,(x0+x1)/2,y,(z0+z1)/2,x1-x0,z1-z0,true)
    mesh.rotation.x=-PI/2
    mesh.renderOrder=1
    mesh.raycast=()=>{}
    return {x0,x1,z0,z1,mesh,map,ctx:map.image.getContext('2d')}
  })
  // What lies on the surface keeps the dirt under it: `under` lists those footprints as {x,z,r}.
  function erase(x,z,radius,strength,under=[]){
    for(const {x0,x1,z0,z1,map,ctx} of sheets){
      if(x<x0-radius||x>x1+radius||z<z0-radius||z>z1+radius)continue
      const u=(x-x0)*px,v=(z-z0)*px,size=radius*px
      const brush=ctx.createRadialGradient(u,v,size*.4,u,v,size)
      brush.addColorStop(0,'rgba(0,0,0,'+strength+')');brush.addColorStop(1,'rgba(0,0,0,0)')
      ctx.save()
      for(const o of under){
        ctx.beginPath()
        ctx.rect(0,0,ctx.canvas.width,ctx.canvas.height)
        ctx.arc((o.x-x0)*px,(o.z-z0)*px,o.r*px,0,PI*2)
        ctx.clip('evenodd')
      }
      ctx.globalCompositeOperation='destination-out'
      ctx.fillStyle=brush;ctx.fillRect(u-size,v-size,size*2,size*2)
      ctx.restore()
      map.needsUpdate=true
    }
  }
  const finish=(spot,under)=>{spot.v=1;erase(spot.x,spot.z,cell,1,under)}
  const from=Math.min(...parts.map(p=>p.x0+p.z0)),to=Math.max(...parts.map(p=>p.x1+p.z1)),half=1.1
  return {done:false,level:parts[0].y,
    // Holds the mop at a spot for a moment; false when there is nothing left to wipe there.
    rub(x,z,amount,under=[]){
      let touched=false
      for(const spot of cells){
        const d=Math.hypot(spot.x-x,spot.z-z)
        if(spot.v>=1||d>reach||under.some(o=>Math.hypot(spot.x-o.x,spot.z-o.z)<o.r))continue
        touched=true
        spot.v+=amount*speed*Math.min(1,1.4-d/reach)
        if(spot.v>=1)finish(spot,under)
      }
      if(touched)erase(x,z,reach,Math.min(1,amount*speed),under)
      return touched
    },
    share:()=>cells.filter(spot=>spot.v>=1).length/cells.length,
    save:()=>cells.map(spot=>spot.v>=1?1:0).join(''),
    load(bits){
      cells.forEach((spot,i)=>{if(bits?.[i]==='1')finish(spot)})
    },
    // A band of light crosses the surface from one corner to the other; `t` runs from 0 to 1.
    sweep(t){
      const at=from-half+(to-from+half*2)*t
      for(const {x0,z0,mesh,map,ctx} of sheets){
        const {width,height}=ctx.canvas
        const middle=(at-x0-z0)*px/2,size=half*px/2
        const light=ctx.createLinearGradient(middle-size,middle-size,middle+size,middle+size)
        light.addColorStop(0,'rgba('+tint+',0)')
        light.addColorStop(.5,'rgba('+tint+',.9)')
        light.addColorStop(1,'rgba('+tint+',0)')
        ctx.clearRect(0,0,width,height)
        ctx.fillStyle=light;ctx.fillRect(0,0,width,height)
        map.needsUpdate=true
        mesh.visible=t<1
      }
    },
    wipe(){for(const {mesh} of sheets)mesh.visible=false}
  }
}
// The same uneven dirt on every visit.
function dice(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function smears(c,w,h,r,count){
  for(let i=0;i<count;i++){
    const x=r()*w,y=r()*h,size=5+r()*26
    const smear=c.createRadialGradient(x,y,1,x,y,size)
    smear.addColorStop(0,['#3d2a1855','#6b4e2e4a','#2f2a2240'][i%3]);smear.addColorStop(1,'#3d2a1800')
    c.fillStyle=smear;c.fillRect(x-size,y-size,size*2,size*2)
  }
}
// Crumbs of dirt, round and uneven.
function specks(c,w,h,r,count){
  for(let i=0;i<count;i++){
    c.fillStyle=['#3a281588','#59432866','#c9b28a55'][i%3]
    c.beginPath();c.arc(r()*w,r()*h,.6+r()*r()*2.6,0,PI*2);c.fill()
  }
}
const sparkPoints=(scene,y,points)=>points.map(([x,z])=>group(scene,x,y,z))
// Grime all over the boards.
export function floorGrime(scene){
  const X=5.3,Z=4.4,CELL=.44,y=.006
  const cells=[]
  // Only boards that can be seen: not under the cabinets or the rug.
  for(let x=-3.5;x<5.1;x+=CELL)for(let z=-2.5;z<4.2;z+=CELL)
    if(!(Math.abs(x)<2.11&&Math.abs(z-.38)<1.02))cells.push({x,z,v:0})
  const job=grime(scene,{parts:[{x0:-X,x1:X,z0:-Z,z1:Z,y}],cells,px:50,cell:CELL,reach:.6,speed:4,paint(c,w,h){
    c.fillStyle='#5a42282e';c.fillRect(0,0,w,h)
    const r=dice(17)
    smears(c,w,h,r,750)
    specks(c,w,h,r,900)
    // A few muddy footprints.
    c.fillStyle='#4a331d66'
    for(let i=0;i<22;i++){
      c.save();c.translate(r()*w,r()*h);c.rotate(r()*PI*2)
      c.beginPath();c.ellipse(0,0,8,15,0,0,PI*2);c.ellipse(1,24,6,7,0,0,PI*2);c.fill();c.restore()
    }
  }})
  return Object.assign(job,{p:group(scene,0,y,0),tool:1,name:'Пол',said:'Пол вымыт',enough:.93,sound:'mop',
    sparks:sparkPoints(scene,y,[[-2.6,-1.6],[2.6,-1.4],[-.2,2.6],[4.2,.4],[-2.8,2.8],[1.4,3.6]])})
}
// The worktops: behind the things, round the sink and at the end under the knives.
const WORKTOPS=[
  [-1.69,2.81,-4.22,-2.8],[-4.88,-3.78,2.37,4.15],[-3.96,-3.78,-4.22,2.37],
  [-5.22,-4.99,-1.38,2.37],[-4.88,-4.06,-1.38,-1.15],[-4.88,-4.06,.29,.5]
].map(([x0,x1,z0,z1])=>({x0,x1,z0,z1,y:1.463}))
// What the cloth shows while it is in hand: a red ring round each thing that stands on dirt,
// and warm patches on the spots still left.
function wipeMarks(scene,y,size){
  const rings=[],patches=[]
  const red=new T.MeshBasicMaterial({color:'#d2382c',transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide})
  const circle=new T.RingGeometry(1,1.12,40)
  const warm=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(64,64,c=>{
    const glow=c.createRadialGradient(32,32,2,32,32,32)
    glow.addColorStop(0,'#ff8a1f');glow.addColorStop(1,'#ff8a1f00')
    c.fillStyle=glow;c.fillRect(0,0,64,64)
  })})
  function ringMesh(){
    const m=add(scene,new T.Mesh(circle,red))
    m.rotation.x=-PI/2
    m.renderOrder=3
    m.raycast=()=>{}
    return m
  }
  function patchMesh(){
    const m=plane(scene,null,0,y+.006,0,size,size)
    m.material=warm
    m.rotation.x=-PI/2
    m.renderOrder=2
    m.raycast=()=>{}
    return m
  }
  // Meshes are made as they are needed, and kept for the next frame.
  function lay(pool,list,make,set){
    while(pool.length<list.length)pool.push(make())
    pool.forEach((m,i)=>{
      m.visible=i<list.length
      if(m.visible)set(m,list[i])
    })
  }
  return (blocking,left,now)=>{
    warm.opacity=.35+.3*Math.sin(now/300)
    lay(rings,blocking,ringMesh,(m,o)=>{m.position.set(o.x,y+.012,o.z);m.scale.set(o.r,o.r,1)})
    lay(patches,left,patchMesh,(m,spot)=>{m.position.x=spot.x;m.position.z=spot.z})
    return {rings:blocking.length,patches:left.length}
  }
}
function counterGrime(scene){
  const CELL=.22,y=WORKTOPS[0].y,cells=[]
  for(const {x0,x1,z0,z1} of WORKTOPS){
    const across=Math.max(1,Math.round((x1-x0)/CELL)),along=Math.max(1,Math.round((z1-z0)/CELL))
    for(let i=0;i<across;i++)for(let j=0;j<along;j++)
      cells.push({x:x0+(x1-x0)*(i+.5)/across,z:z0+(z1-z0)*(j+.5)/along,v:0})
  }
  const job=grime(scene,{parts:WORKTOPS,cells,px:100,cell:CELL,reach:.34,speed:1.6,light:'255,188,50',paint(c,w,h,n){
    const r=dice(41+n),area=w*h/1e4
    c.fillStyle='#6b4a2a45';c.fillRect(0,0,w,h)
    smears(c,w,h,r,Math.ceil(area*14))
    specks(c,w,h,r,Math.ceil(area*40))
    // Rings left by mugs.
    c.strokeStyle='#5b301488';c.lineWidth=3
    for(let i=0;i<area;i++){
      const a=r()*PI*2
      c.beginPath();c.arc(r()*w,r()*h,11+r()*5,a,a+PI*(1.2+r()*.8));c.stroke()
    }
  }})
  // The hint points at what is still dirty, starting from the middle of the long worktop.
  const home={x:.56,z:-3.51},p=group(scene,home.x,y,home.z)
  const far=spot=>Math.hypot(spot.x-home.x,spot.z-home.z)
  function aim(){
    const left=cells.filter(spot=>spot.v<1).sort((a,b)=>far(a)-far(b))[0]
    if(left)p.position.set(left.x,y,left.z)
  }
  const {rub,load}=job
  const marks=wipeMarks(scene,y,CELL*1.4)
  const within=(spot,o)=>Math.hypot(spot.x-o.x,spot.z-o.z)<o.r
  return Object.assign(job,{p,tool:2,name:'Стол',said:'Столешница вытерта',enough:.96,sound:'cloth',
    sparks:sparkPoints(scene,y,[[-1.1,-3.5],[.7,-3.3],[2.3,-3.6],[-4.3,3.3],[-3.87,.4],[-3.87,-2.6]]),
    rub(x,z,amount,under){
      const touched=rub(x,z,amount,under)
      if(touched)aim()
      return touched
    },
    load(bits){load(bits);aim()},
    // `things` lie on the worktop as {x,z,r}; null puts the marks away.
    show(things,now){
      const left=things?cells.filter(spot=>spot.v<1):[]
      const blocking=things?things.filter(o=>left.some(spot=>within(spot,o))):[]
      // The rest lights up once half is wiped.
      const lit=things&&job.share()>=.5?left.filter(spot=>!things.some(o=>within(spot,o))):[]
      return marks(blocking,lit,now)
    }
  })
}
export function buildKitchen(ctx){
  const {scene,items,jobs,stain,lighting,props}=ctx
  materials()
  const {tub}=counters(ctx)
  fridge(ctx);stove(scene);knifeRack(ctx);boardShelf(ctx);dining(scene)
  const lamp=group(scene,-4.831,4.097,3.331)
  const shade=new T.MeshStandardMaterial({color:'#e9dcc0',emissive:'#ff9129',emissiveIntensity:.28,roughness:.8,side:T.DoubleSide})
  box(lamp,brass,-.25,.337,0,.492,.04,.04,.018)
  cyl(lamp,brass,-.49,.337,0,.11,.035).rotation.z=PI/2
  turn(lamp,[[.404,-.16],[.19,.3],[.06,.31]],shade)
  ring(lamp,brass,0,-.16,0,.404,.012).rotation.x=PI/2
  ball(lamp,mat('#fff3d0',.3,0,{emissive:'#ffd58a',emissiveIntensity:.8}),0,-.11,0,.12)
  const light=add(lamp,new T.PointLight(0xffbc62,3,5),0,-.246,0)
  lighting.lamp={p:lamp,name:'Светильник',kind:'lamp',light,shade}
  props.push(lighting.lamp)
  // A flat woven rug with a dark border and a row of diamonds.
  const weave=texture(1024,512,(c,w,h)=>{
    c.fillStyle='#c9bda3';c.fillRect(0,0,w,h)
    for(const [inset,color,width] of [[16,'#5c3a2c',26],[56,'#9d5a42',16],[84,'#3f4a5a',8]]){
      c.strokeStyle=color;c.lineWidth=width;c.strokeRect(inset,inset,w-inset*2,h-inset*2)
    }
    for(let i=0;i<5;i++){
      const x=200+i*156,y=h/2
      for(const [r,color] of [[78,'#9d5a42'],[48,'#e2d8c0'],[24,'#3f4a5a']]){
        c.fillStyle=color;c.beginPath();c.moveTo(x,y-r*1.5);c.lineTo(x+r,y);c.lineTo(x,y+r*1.5);c.lineTo(x-r,y);c.fill()
      }
    }
    for(let y=0;y<h;y+=5){c.fillStyle='#00000016';c.fillRect(0,y,w,2)}
    speckle(c,w,h,9000,['#ffffff22','#3a281c22'],2,5)
  })
  const rug=group(scene,0,0,.38)
  box(rug,linen('#b7a98c'),0,.026,0,4.22,.05,2.04,.024)
  box(rug,new T.MeshStandardMaterial({map:weave,roughness:.95}),0,.052,0,4.12,.004,1.95)
  for(const [x,z] of spots)stain(1,scene,x,.012,z,1.069,false,{steps:[1,1,1]})
  for(const [x,z] of crumbs)stain(3,scene,x,.066,z,.872)
  jobs.push(counterGrime(scene))
  scatter(scene,items)
  lighting.dishes=createDishes(scene,items,tub)
}
