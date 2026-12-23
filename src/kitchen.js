import * as T from 'three'
import {group,box,cyl,ball,ring,label,shadow,types,PI,add,cream} from './models.js'
import {kitchenModel} from './food.js'

const teal='#389d91',mint='#80cabc',pine='#20665e',brass='#f3ad48',timber='#c37e45',oak='#f6bb76',black='#34404b',steel='#9fb8bf'
const repeat=(n,title)=>Array(n).fill(title)
// Each row defines one shelf, its contents and the picking dimensions.
export const kitchenGroups=[
  ['cups','Чашки',repeat(5,'Чашка'),.29,.19],
  ['plates','Сушилка',repeat(6,'Тарелка'),.36,.07],
  ['clean','Для мытья',[...repeat(3,'Тряпка'),...repeat(3,'Губка')],.29,.095],
  ['cutlery','Приборы',[...repeat(3,'Вилка'),...repeat(3,'Ложка')],.39,.06],
  ['knives','Магнит для ножей',['Нож для хлеба','Кухонный нож','Нож для овощей'],.4,.06],
  ['pots','Кастрюли',['Кастрюля с борщом','Кастрюля с супом','Кастрюля с рагу'],.41,.21],
  ['fridge','Холодильник',['Молоко','Сыр','Яйца'],.34,.21],
  ['jars','Банки',['Варенье','Огурцы','Мёд','Томаты'],.23,.23],
  ['fruit','Фрукты',['Яблоко','Апельсин','Груша','Виноград','Бананы','Лимон'],.29,.19],
  ['veg','Овощи',['Морковь','Огурец','Брокколи','Баклажан','Помидор','Перец'],.31,.18],
  ['pans','Сковородки',['Чугунная сковорода','Сковорода-гриль','Блинная сковорода','Вок','Медный сотейник','Сковорода для яиц','Сковорода для паэльи'],.439,.094],
  ['spices','Специи',['Паприка','Карри','Орегано','Корица','Чили'],.17,.21],
  ['grains','Крупы',['Рис','Гречка','Овсянка','Пшено'],.22,.3]
]
const spots=[[-2.4,-1.59],[2.29,-1.75],[4.55,-.05],[-2.19,3.39],[.55,3.3]]
// The dining table and its chairs take up a circle of floor.
const table={x:2.95,z:2,r:2.15}
export const tableTop={r:1.6,y:1.135}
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

function stove(scene){
  const p=group(scene,-2.68,0,-3.53)
  box(p,cream,0,.746,0,2.02,1.38,1.38,.075)
  box(p,black,0,1.465,0,1.987,.07,1.25,.033)
  for(const x of [-.456,.456])for(const z of [-.317,.317]){
    cyl(p,'#171f2a',x,1.518,z,.27,.04)
    ring(p,steel,x,1.54,z,.21,.019).rotation.x=PI/2
    cyl(p,'#4f6370',x,1.551,z,.102,.025)
  }
  box(p,black,0,.606,.698,1.68,.88,.052,.025)
  box(p,'#56667a',0,.59,.73,1.36,.558,.044,.02)
  for(let i=0;i<4;i++){
    cyl(p,black,(i-1.5)*.398,1.248,.744,.105,.098).rotation.x=PI/2
    box(p,cream,(i-1.5)*.398,1.291,.801,.021,.068,.02)
  }
  box(p,brass,0,1,.817,1.61,.083,.1,.038)
}
function fridge({scene,zone,slots,lighting,doors}){
  const p=group(scene,4.02,0,-3.55)
  shadow(p,0,.006,.477,3.28,2.63,.48)
  box(p,'#4c8ba6',0,2.062,-.559,2.234,4.028,.31,.15)
  box(p,'#badde7',0,2.051,-.348,2.026,3.73,.189,.065)
  for(let s of [-1,1]){
    box(p,'#82cfd6',s*1.024,2.056,0,.211,3.906,1.371,.091)
    box(p,'#82cfd6',0,2.055+s*1.866,0,2.249,.345,1.425,.137)
  }
  for(const y of [.384,1.563,2.742]){
    box(p,'#f1fcfb',0,y,.202,1.899,.109,.929,.047)
    box(p,'#73b6cd',0,y+.03,.666,1.90,.084,.066,.03)
    box(p,'#e3fbff',0,y+.92,-.221,.554,.068,.062,.026)
  }
  const door=group(p,1.075,2.068,.754)
  box(door,'#64b7c9',-1.074,0,0,2.15,3.841,.159,.076)
  box(door,'#89d6dc',-1.074,0,.082,2.014,3.69,.111,.054)
  box(door,cream,-1.861,.273,.196,.096,.812,.14,.046)
  box(door,cream,-1.074,.963,.144,1.988,.044,.021)
  for(let j=0;j<3;j++)box(door,cream,-.487,1.396,.148,.369,.047,.028,.011).rotation.z=j*PI/3
  doors.push({p:door,s:1,width:2.15,height:3.841})
  zone(p,'fridge',0,2.04,.801,2.217,3.95,.39)
  lighting.wardrobeLabel=slots.at(-1).tag=label(p,'Холодильник',0,4.013,.784,1.923,.336,'#ddfaff')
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
  slots.at(-1).tag=label(rack,'Ножи',0,-.695,.232,1.015,.297,'#fff5d9','#64412c')
}
function counters({scene,zone,slots,props}){
  const side=group(scene,-4.51,0,.05)
  side.rotation.y=PI/2
  function bay(p,key,x,y,z,w,h,d=.29){
    zone(p,key,x,y,z,w,h,d)
    const name=kitchenGroups.find(row=>row[0]===key)[1]
    slots.at(-1).tag=label(p,name,x,y-h/2+.038,z+.099,Math.min(w-.054,.6+name.length*.099),.304,'#fff5d9','#64412c')
  }
  function cabinet(p,x,w,deep=false){
    box(p,pine,x,.712,deep?-.614:-.338,w,1.334,deep?.098:.65,.029)
    box(p,mint,x,.172,.043,w,.136,1.295,.031)
    for(let s of [-1,1])box(p,mint,x+s*(w/2-.066),.793,.621,.125,1.17,.219,.022)
    box(p,cream,x,1.383,0,w+.035,.154,1.497,.05)
    shadow(p,x,.011,.493,w*1.352,1.699)
  }
  const rear=group(scene,0,0,-3.53)
  cabinet(rear,-.565,2.24,true)
  cabinet(rear,1.682,2.24,true)
  for(let s of [-1,1])box(rear,teal,1.682+s*1.067,.76,.008,.109,1.12,1.25,.019)
  for(let s of [-1,1])box(side,teal,.484+s*.894,.76,.32,.109,1.12,.71,.019)
  for(let i=0;i<3;i++){
    const x=-2.646+i*2.135
    box(rear,'#b76c39',x,3.24,-.643,2.136,2.247,.147,.028)
    for(const s of [-1,1])box(rear,teal,x+s*1.022,3.24,-.276,.107,2.266,.82,.024)
    for(const y of [2.165,3.244,4.331])box(rear,y===4.331?teal:oak,x,y,-.258,2.164,.152,.89,.032)
    for(const j of [0,1]){
      if(!i&&!j){
        box(rear,steel,x,2.87,-.34,1.15,.635,.496,.052)
        box(rear,black,x,2.57,-.201,1.946,.228,.823,.068)
        box(rear,steel,x,2.621,.201,1.922,.136,.075,.021)
        for(let k=0;k<3;k++)ball(rear,k===2?brass:cream,x+.42+k*.135,2.62,.247,.036)
        continue
      }
      const key=[['','jars','pots'],['cups','grains','spices']][j][i]
      bay(rear,key,x,2.72+1.079*j,.213,2.09,1.01,.36)
    }
  }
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
  box(tray,'#7a4a2c',0,.985,-.58,1.78,.04,.99)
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
  slot.tag=label(tray,'Приборы',0,1.025,.229,1.16,.28)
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
  cabinet(side,.484,1.89)
  box(side,teal,-3.204,.772,.69,1.616,1.026,.115,.042)
  box(side,mint,-3.204,.772,.741,1.431,.859,.063,.027)
  ball(side,brass,-3.204,1.075,.814,.075)
  // The whole drainer unit is on the near side of the sink. No door in the corner.
  const start=-2.30,end=-.461,corner=4.34,cornerStart=1.429
  const mid=(start+end)/2
  cabinet(side,mid,end-start,true)
  box(side,pine,(corner+cornerStart)/2,.68,0,corner-cornerStart,1.303,1.276,.018)
  box(side,teal,(corner+cornerStart)/2,.749,.652,corner-cornerStart,1.129,.065,.015)
  box(side,cream,(corner+cornerStart)/2,1.383,0,corner-cornerStart,.154,1.497,.05)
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
  // Sink and arched tap.
  box(side,steel,.484,1.492,0,1.736,.091,1.082,.045)
  box(side,'#466b77',.484,1.542,0,1.514,.033,.908,.016)
  cyl(side,steel,.484,1.565,0,.102,.028)
  cyl(side,steel,.484,1.823,-.532,.063,.66)
  for(let j=0;j<=12;j++){
    const t=j*PI/12
    cyl(side,steel,.484,2.134+Math.sin(t)*.246,-.286-Math.cos(t)*.246,.062,.094).rotation.x=t
  }
  cyl(side,steel,.484,2.052,-.04,.071,.175)
  box(side,'#a6d5d8',mid,1.532,.023,1.526,.132,1.038,.057)
  for(let j=-3;j<=3;j++)
    ring(side,steel,mid+j*.219,1.584,.038,.385,.025).rotation.y=PI/2
  bay(side,'plates',mid,1.908,.634,1.617,.823,.92)
  for(const [key,x] of [['fruit',-3.204],['veg',2.353]]){
    box(side,timber,x,1.515,0,1.71,.101,1.261,.024)
    for(const s of [-1,1]){
      box(side,timber,x+.814*s,1.702,0,.091,.414,1.239,.026)
      for(const y of [1.609,1.806])box(side,oak,x,y,.609*s,1.706,.152,.081,.024)
    }
    bay(side,key,x,2.037,.663,1.775,.79,.955)
  }
}

// The front row stays reachable even when every correct item is already behind it.
const shelfKeys=['cups','grains','spices','jars']
export function mixShelves(items,slots){
  const pool=items.filter(it=>!it.done&&it.place==='floor'&&(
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
    case 'fridge':return seat(0,.756-i*1.179,-.467,1.15)
    case 'pots':return seat((i-1)*.57-.102,-.475,-.266,.765,0,.61)
    case 'cutlery':return seat((i-2.5)*.298,-.165,-.131,.89,0,-PI/2)
    case 'knives':return seat((i-1)*.46,0,-.08,1.22,PI/2,PI/2)
    case 'clean':return seat((i%3-1)*.55,i<3?-.538:-.015,-.331,.892)
    case 'plates':return seat((i-2.5)*.219+.055,.021,-.596,1.154,0,0,PI/2)
    case 'fruit':case 'veg':{
      const long=dest==='veg'?[0,1,3].includes(i):i===4
      return seat((i%3-1)*.514,-.459,i<3?-.415:-.927,long?.67:.82,0,long?PI/2:.28)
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
  for(let i=0;i<15;i++)for(let j=0;j<13;j++){
    const x=-3.192+i*.58,z=-2.123+j*.515
    if([...spots,...crumbs].some(([a,b])=>Math.hypot(x-a,z-b)<.62))continue
    if(x>3&&z<-.975)continue
    if(!clearOfCabinets(x,z,.47)||underTable(x,z,.52)||behindTable(x,z))continue
    points.push([x,kitchenFloor(x,z)+.008,z])
  }
  function take(list){
    return list.splice(Math.floor(Math.random()*list.length),1)[0]
  }
  const places=[[-1.207,1.467,-3.541],[-.299,1.467,-3.636],[1.967,1.467,-3.569],
    [1.15,1.467,-3.317]]
  const count=kitchenGroups.reduce((n,row)=>n+row[2].length,0)
  // The last sixteen places are on the dining table, filled in by layTable.
  const onTop=16
  while(places.length<count-onTop){
    let [x,,z]=take(points)
    x+=(Math.random()-.5)*.092
    z+=(Math.random()-.5)*.082
    places.push([x,kitchenFloor(x,z)+.008,z])
  }
  for(let n=0;n<onTop;n++)places.push([table.x,tableTop.y+.008,table.z])
  for(const [dest,name,names,r,height] of kitchenGroups){
    types[dest]=[name,name]
    names.forEach((title,i)=>{
      const [x,y,z]=take(places)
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
  shadow(p,0,.008,0,4.9,4.9,.4)
  cyl(p,timber,0,.07,0,.85,.1,.95,32)
  cyl(p,timber,0,.56,0,.2,.9,.27,20)
  cyl(p,oak,0,1.06,0,tableTop.r,.11,tableTop.r,48)
  cyl(p,cream,0,1.125,0,.97,.02,.97,40)
  cyl(p,teal,0,1.27,0,.15,.28,.11,20)
  for(const [x,z,c] of [[0,0,'#f27d86'],[.11,.07,'#ffd45c'],[-.1,.08,'#f7a8c4']]){
    cyl(p,'#4f9a68',x*.7,1.48,z*.7,.014,.2,.014,8)
    ball(p,c,x,1.61,z,.085)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2
    const chair=group(p,Math.sin(a)*1.74,0,Math.cos(a)*1.74)
    // Local +z points away from the table, where the back stands.
    chair.rotation.y=a
    for(const x of [-.27,.27])for(const z of [-.25,.25])box(chair,timber,x,.31,z,.09,.62,.09,.03)
    box(chair,oak,0,.66,0,.72,.11,.68,.05)
    box(chair,mint,0,.73,0,.58,.07,.54,.03)
    for(const x of [-.29,.29])box(chair,timber,x,1.05,.29,.09,.78,.09,.03)
    box(chair,oak,0,1.3,.29,.72,.24,.09,.04)
    box(chair,oak,0,.98,.29,.56,.09,.07,.03)
  }
}
export function buildKitchen(ctx){
  const {scene,items,stain,lighting,props}=ctx
  counters(ctx);fridge(ctx);stove(scene);knifeRack(ctx);dining(scene)
  const lamp=group(scene,-4.831,4.097,3.331)
  const shade=new T.MeshStandardMaterial({color:'#ffb84c',emissive:'#ff9129',emissiveIntensity:.28})
  box(lamp,brass,-.25,.337,0,.492,.082,.095,.034)
  cyl(lamp,shade,0,.074,0,.194,.468,.404)
  ball(lamp,cream,0,-.141,0,.144)
  const light=add(lamp,new T.PointLight(0xffbc62,3,5),0,-.246,0)
  lighting.lamp={p:lamp,name:'Светильник',kind:'lamp',light,shade}
  props.push(lighting.lamp)
  const mat=group(scene,0,0,.38)
  box(mat,'#c75137',0,.026,0,4.22,.05,2.04,.024)
  box(mat,'#f48b52',0,.051,0,4.103,.006,1.91)
  for(let s of [-1,1])for(let d of [.834,.737])
    box(mat,cream,0,.056,s*d,4.069,.004,.045)
  for(const [x,z] of spots)stain(1,scene,x,.012,z,1.069)
  for(const [x,z] of crumbs)stain(3,scene,x,.066,z,.872)
  stain(2,scene,.383,1.468,-3.267,.812)
  scatter(scene,items)
}
