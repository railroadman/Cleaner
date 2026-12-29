// The forty-eight loose things of the bathroom: what they look like and how they sit when put away.
import * as T from 'three'
import {add,group,box,cyl,ball,ring,shadow,texture,types,PI} from './models.js'
import {mat} from './real.js'
import {label,decal,printed,terry,striped,wicker,tube as strand} from './bathArt.js'

const white='#fbf8f2',ink='#3a3f4b',gold='#d8b25a'
const glass=(color,opacity=.72)=>mat(color,.08,0,{transparent:true,opacity})

// Number, key, name, place, seat in that place and where it lies at the start.
export const bathThings=[
  [1,'shampoo','Голубой шампунь','b-p1','tubFar'],[2,'balm','Жёлтый бальзам','b-p1','sillRight'],[3,'mask','Маска для волос','b-p1','counterLeft'],
  [4,'gel','Розовый гель','b-p2','waterEdge'],[5,'foam','Пена для ванны','b-p2','benchTop1'],[6,'scrub','Лавандовый скраб','b-p2','sillPlant'],
  [7,'duck','Жёлтая утка','b-net','water1'],[8,'whale','Голубой кит','b-net','water2'],[9,'boat','Красный кораблик','b-net','tubRim'],
  [10,'loofah','Розовая мочалка','b-loofah','tubLeft'],
  [11,'brush-blue','Голубая зубная щётка','b-cup','basinRim'],[12,'brush-pink','Розовая зубная щётка','b-cup','byMirror'],[13,'paste','Зубная паста','b-cup','counterFront'],
  [14,'soap-pump','Жидкое мыло','b-tray','washerLeft'],[15,'rinse','Ополаскиватель','b-tray','sillLeft'],
  [16,'hairbrush','Щётка для волос','b-d1','benchTop2'],[17,'comb','Гребень','b-d1','counterRight'],[18,'clip','Заколка-крабик','b-d1','mirrorFoot'],[19,'bands','Резинки для волос','b-d1','counterCorner'],
  [20,'cream','Крем','b-d2','tapLeft'],[21,'serum','Сыворотка','b-d2','tapRight'],[22,'face','Пенка для умывания','b-d2','tubByTap'],
  [23,'hand-towel','Полотенце с веточкой','b-ring','counterHang'],
  [24,'towel-cream','Кремовое полотенце','b-p3','washerTop1'],[25,'towel-peach','Персиковое полотенце','b-p3','washerTop2'],[26,'towel-blue','Голубое полотенце','b-p3','benchTop3'],
  [27,'cloth-white','Лимонное полотенце','b-p4','cabinetTop'],[28,'cloth-pink','Розовое полотенце','b-p4','sillMid'],[29,'cloth-mint','Васильковое полотенце','b-p4','washerTop3'],
  [30,'robe','Вафельный халат','b-robe','benchEdge'],[31,'stripes','Полосатое полотенце','b-wet','tubNear'],
  [32,'slipper-a','Тапочек-опоссум','b-bench','floorDoor'],[33,'slipper-b','Второй тапочек','b-bench','floorWasher'],
  [34,'rug','Зелёный коврик','b-rug','rugCrumpled'],
  [35,'bar-a','Мыло в обёртке','b-p5','cabinetSide'],[36,'bar-b','Лавандовое мыло','b-p5','sillFar'],[37,'refill','Пакет жидкого мыла','b-p5','floorCabinet'],
  [38,'detergent','Гель для стирки','b-p6','floorBetween'],[39,'softener','Кондиционер для белья','b-p6','floorBasket'],[40,'powder','Стиральный порошок','b-p6','floorBenchLeg'],
  [41,'sock-a','Полосатый носок','b-basket','floorRug'],[42,'sock-b','Второй носок','b-basket','floorEntry'],[43,'tee','Персиковая футболка','b-basket','floorFrontWasher'],
  [44,'pyjama','Пижамные штаны','b-basket','floorBench'],
  [45,'tissue','Смятая салфетка','b-bin','floorBin'],[46,'pad','Ватный диск','b-bin','inBasin'],[47,'empty-tube','Пустой тюбик','b-bin','floorTubLeg'],[48,'wrapper','Обёртка','b-bin','floorExit'],
  [49,'roll-brush','Круглая расчёска','b-d1','floorRoll'],[50,'paddle','Массажная расчёска','b-d1','floorPaddle'],[51,'curlers','Бигуди','b-d1','floorCurlers'],
  [52,'pads','Ватные диски','b-d2','floorPads'],[53,'face-scrub','Скраб для лица','b-d2','floorScrub']
].map(([id,key,title,dest,spot],i,all)=>({id,key:'b-'+key,title,dest,spot,seat:all.slice(0,i).filter(row=>row[3]===dest).length}))

export const bathSorting=items=>[['Вещи: ванна',[1,10]],['Вещи: раковина',[11,23],[49,53]],['Вещи: текстиль',[24,34]],['Вещи: стирка',[35,44]],['Мусор',[45,48]]]
  .map(([name,...ranges])=>[name,items.filter(it=>ranges.some(([from,to])=>it.id>=from&&it.id<=to)),0])

const places={'b-p1':'Полка для волос','b-p2':'Средства для ванны','b-p3':'Большие полотенца','b-p4':'Маленькие полотенца','b-p5':'Полка для мыла','b-p6':'Полка для стирки',
  'b-d1':'Расчёски и заколки','b-d2':'Уход за лицом','b-net':'Сетка на ванне','b-loofah':'Крючок для мочалки','b-robe':'Крючок для халата','b-wet':'Крючок для полотенца',
  'b-cup':'Стакан','b-tray':'Поднос','b-ring':'Кольцо','b-basket':'Корзина для белья','b-bin':'Ведро','b-bench':'Под скамейкой','b-rug':'Место коврика'}

// Containers.
const brass=mat('#d2a95c',.28,.85)
function bottle(p,color,r,h,cap=white,art=null){
  cyl(p,color,0,h/2,0,r,h,r,24)
  ball(p,color,0,h,0,r,r*.42,r)
  cyl(p,cap,0,h+r*.6,0,r*.44,r*.6,r*.48,18)
  if(art)label(p,art,h*.5,r,h*.78)
}
function pump(p,color,r,h,top=ink,art=null){
  bottle(p,color,r,h,top,art)
  cyl(p,top,0,h+r*1.1,0,.022,.1,.022,8)
  box(p,top,.05,h+r*1.55,0,.16,.045,.06,.014)
}
function jar(p,color,lid,r,h,art=null){
  cyl(p,color,0,h/2,0,r,h,r*.92,28)
  cyl(p,lid,0,h+.045,0,r*1.06,.09,r*1.06,28)
  ring(p,lid,0,h+.005,0,r*1.02,.014).rotation.x=PI/2
  if(art)label(p,art,h*.52,r,h*.92)
}
// A tube standing on its cap.
function tube(p,color,cap,art=null){
  cyl(p,cap,0,.055,0,.095,.11,.095,20)
  cyl(p,color,0,.3,0,.14,.38,.095,24).scale.z=.62
  box(p,color,0,.51,0,.3,.07,.03,.012)
  if(art)label(p,art,.3,.118,.27,.66)
}
const dot=(p,c,x,y,z,r)=>ball(p,c,x,y,z,r)

// Textiles. A rolled or folded towel is its stored look, the spread one its loose look.
function rolled(p,c){
  const cloth=terry(c,3,2)
  cyl(p,cloth,0,.23,0,.215,.62,.215,32).rotation.x=PI/2
  // The end of the roll shows its turns.
  const turns=[]
  for(let a=0;a<PI*6.2;a+=.35){const r=.025+a*.0095;turns.push([Math.cos(a)*r,.23+Math.sin(a)*r,.312])}
  strand(p,turns,.014,mat('#fff3df',.95),110)
}
function spread(p,c,w,d,edge=white){
  box(p,c,0,.035,0,w,.06,d,.025)
  for(const s of [-1,1])box(p,edge,s*(w/2-.09),.068,0,.06,.01,d*.96,.003)
  // The amber tab marks the edge a fold starts from.
  box(p,'#eda51e',-w/2+.02,.075,0,.07,.03,.2,.012)
}
function folded(p,c){
  const cloth=terry(c,2,1)
  box(p,cloth,0,.035,0,.84,.07,.56,.033);box(p,cloth,0,.092,-.01,.83,.06,.53,.028)
  box(p,cloth,0,.07,.25,.84,.13,.11,.055)
  box(p,'#fff1d8',0,.07,.307,.74,.012,.008,.003)
}
// Cloth hanging in pleats: `top` and `bottom` wide, its foot on the floor of the seat.
function drape(p,material,top,bottom,h,z,pleat){
  const geo=new T.BoxGeometry(1,h,.04,30,24,1),at=geo.attributes.position
  for(let i=0;i<at.count;i++){
    const u=at.getX(i),up=Math.max(0,at.getY(i)/h+.5),wide=bottom+(top-bottom)*up**1.6
    at.setXYZ(i,u*wide,at.getY(i)+Math.sin(u*14)*.012*(1-up),at.getZ(i)+Math.cos(u*PI*5)*pleat*(.4+.6*(1-Math.abs(up-.4))))
  }
  geo.computeVertexNormals()
  const m=add(p,new T.Mesh(geo,material),0,h/2,z)
  m.castShadow=m.receiveShadow=true
  return m
}
function fringes(p,w,z){
  for(let k=0;k<13;k++)box(p,white,-w/2+w*(k+.5)/13,-.035,z+Math.cos((k+.5)/13*PI*5-PI*2.5)*.02,.022,.09,.022,.008).rotation.z=(k%3-1)*.09
}
// The bathrobe on its hook: collar, sleeves with cuffs and a knotted belt.
function hungRobe(p,cloth){
  const trim=terry('#efd9ad',1,2),m=(shape,depth,bevel,z,material=cloth)=>{
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:16})
    const part=add(p,new T.Mesh(geo,material),0,0,z)
    part.castShadow=part.receiveShadow=true
    return part
  }
  // Shoulders, waist and a skirt that flares out.
  const body=new T.Shape()
  body.moveTo(-.3,.06)
  body.quadraticCurveTo(0,.02,.3,.06)
  body.bezierCurveTo(.25,.4,.17,.6,.19,.75)
  body.bezierCurveTo(.23,.95,.27,1.06,.25,1.16)
  body.quadraticCurveTo(.16,1.28,.05,1.29)
  body.lineTo(-.05,1.29)
  body.quadraticCurveTo(-.16,1.28,-.25,1.16)
  body.bezierCurveTo(-.27,1.06,-.23,.95,-.19,.75)
  body.bezierCurveTo(-.17,.6,-.25,.4,-.3,.06)
  m(body,.11,.055,-.055)
  // Hood lying behind the neck and the loop to the hook.
  ball(p,cloth,0,1.3,-.03,.17,.14,.1)
  ring(p,white,0,1.47,.02,.05,.011)
  for(const s of [-1,1]){
    strand(p,[[s*.2,1.16,.02],[s*.33,.9,.05],[s*.36,.62,.08]],.085,cloth)
    ball(p,cloth,s*.2,1.16,.02,.1)
    cyl(p,trim,s*.362,.59,.083,.098,.12,.098,20).rotation.z=s*.08
    const lapel=new T.Shape()
    lapel.moveTo(s*.035,1.28);lapel.lineTo(s*.14,1.22);lapel.lineTo(s*.02,.77);lapel.lineTo(-s*.04,.77)
    m(lapel,.025,.022,.105,trim)
  }
  box(p,trim,0,.74,.02,.43,.1,.27,.045)
  ball(p,trim,.04,.73,.17,.075,.065,.05)
  for(const [x,s] of [[0,-1],[.09,1]])strand(p,[[.04,.71,.19],[x,.55,.21],[x+s*.015,.34,.19]],.032,trim,12)
}
// A slipper with an opossum's face.
function slipper(p){
  const fur=terry('#a9a5aa',1,1),face=terry('#f6f2ec',1,1),dark='#4a4248',pink='#eea0a6'
  ball(p,fur,0,.15,-.05,.25,.16,.29)
  ball(p,face,0,.15,.14,.19,.14,.18)
  // The snout tapers to a pink nose.
  cyl(p,face,0,.125,.33,.045,.2,.13,20).rotation.x=PI/2
  ball(p,pink,0,.125,.435,.05,.043,.04)
  for(const s of [-1,1]){
    ball(p,fur,s*.1,.22,.17,.075,.06,.1)
    ball(p,ink,s*.095,.2,.29,.033,.038,.028)
    ball(p,white,s*.085,.215,.313,.009)
    ball(p,dark,s*.15,.31,.04,.085,.09,.035).rotation.z=-s*.35
    ball(p,pink,s*.15,.31,.068,.055,.06,.018).rotation.z=-s*.35
    for(const k of [0,1])box(p,'#d8d2cc',s*.09,.11-k*.022,.38,.09,.004,.004).rotation.z=s*(.08-k*.2)
  }
}
function sock(p,c,stripe){
  box(p,c,0,.05,-.08,.15,.09,.36,.04)
  box(p,c,.09,.05,.12,.3,.09,.14,.04)
  for(const z of [-.2,-.12,-.04])box(p,stripe,0,.097,z,.152,.008,.035,.003)
}
function garment(p,c,legs){
  if(legs){
    box(p,c,0,.05,-.14,.42,.09,.2,.035)
    for(const s of [-1,1])box(p,c,s*.12,.05,.14,.17,.085,.48,.035).rotation.y=s*.16
    for(const [x,z] of [[-.1,-.14],[.12,.02],[-.13,.22],[.15,.28],[.05,-.16]])dot(p,'#ffe27a',x,.1,z,.025)
  }else{
    box(p,c,0,.05,0,.44,.09,.46,.04)
    for(const s of [-1,1])box(p,c,s*.27,.05,-.13,.2,.08,.17,.03).rotation.y=s*.5
    cyl(p,white,0,.096,-.2,.085,.012,.085,18)
  }
}
function looks(p,names){
  return Object.fromEntries(names.map(name=>[name,group(p,0,0,0)]))
}

// Each model draws one thing standing on its own origin; some have a loose and a stored look.
const models={
  'b-shampoo':p=>pump(p,mat('#8fb4de',.3),.14,.42,mat('#2f3c52',.4),'sprig'),
  'b-balm':p=>tube(p,mat('#f7d65f',.35),mat('#fbf6e6',.4),'olive'),
  'b-mask':p=>jar(p,mat('#f4ab83',.3),brass,.18,.22,'blossoms'),
  'b-gel':p=>{bottle(p,glass('#f49aa6',.9),.14,.4,brass,'daisies');cyl(p,brass,0,.4,0,.09,.03,.09,18)},
  'b-foam':p=>pump(p,glass('#f4c332',.88),.14,.38,mat('#fbf8f2',.35),'daisies'),
  'b-scrub':p=>tube(p,mat('#b79ae0',.38),mat('#6d548f',.4),'lavender'),
  'b-duck':p=>{
    ball(p,'#ffd43b',0,.16,0,.2,.15,.24);ball(p,'#ffd43b',0,.36,.1,.13)
    ball(p,'#f08a2c',0,.33,.23,.075,.035,.075)
    for(const s of [-1,1]){dot(p,ink,s*.07,.4,.2,.022);ball(p,'#f5c518',s*.18,.17,-.02,.04,.08,.14)}
  },
  'b-whale':p=>{
    ball(p,'#4f9fd6',0,.16,.02,.2,.16,.26);ball(p,'#dcefff',0,.11,.08,.17,.1,.2)
    cyl(p,'#4f9fd6',0,.2,-.27,.035,.16,.08,10).rotation.x=-PI/2.4
    for(const s of [-1,1]){ball(p,'#4f9fd6',s*.09,.26,-.36,.11,.03,.06);dot(p,ink,s*.14,.2,.21,.022)}
    for(let i=0;i<3;i++)dot(p,'#bfe3ff',(i-1)*.05,.38+(i%2)*.04,.04,.025)
  },
  'b-boat':toyBoat,
  'b-loofah':pouf,
  'b-brush-blue':p=>toothbrush(p,'#4d8fd6'),
  'b-brush-pink':p=>toothbrush(p,'#ef7fa6'),
  'b-paste':p=>{
    cyl(p,'#2f7fc4',0,.05,0,.045,.1,.045,14)
    box(p,white,0,.28,0,.14,.36,.08,.035);box(p,'#2f7fc4',0,.24,.042,.142,.1,.008,.003)
    box(p,'#e0565a',0,.34,.042,.142,.05,.008,.003);box(p,white,0,.48,0,.16,.05,.02,.006)
  },
  'b-soap-pump':p=>pump(p,glass('#f4d35e',.88),.13,.3,brass,'daisies'),
  'b-rinse':p=>{bottle(p,glass('#4fc3e6',.72),.12,.4,white);cyl(p,white,0,.2,0,.123,.12,.123,24);cyl(p,white,0,.53,0,.065,.05,.065,16)},
  'b-hairbrush':p=>{
    ball(p,'#b5794a',0,.07,-.14,.14,.055,.19);box(p,'#b5794a',0,.05,.16,.09,.07,.3,.03)
    for(let k=0;k<15;k++)cyl(p,ink,(k%3-1)*.055,.14,-.27+Math.floor(k/3)*.065,.008,.05,.008,6)
  },
  'b-comb':p=>{
    box(p,'#3fb3b0',0,.045,-.07,.56,.06,.09,.02)
    for(let k=0;k<10;k++)box(p,'#3fb3b0',-.25+k*.055,.035,.06,.026,.04,.17,.008)
  },
  'b-clip':p=>{
    for(const s of [-1,1]){
      box(p,'#f27aa2',s*.055,.09,0,.06,.07,.3,.028).rotation.z=s*.5
      for(let k=0;k<4;k++)box(p,'#d85a85',s*.025,.035,-.1+k*.065,.045,.06,.022,.006)
    }
    ball(p,'#d85a85',0,.13,0,.05,.035,.07)
  },
  'b-bands':p=>{
    ['#e8635a','#f2b134','#58b76b','#4d8fd6','#a574c9'].forEach((c,i)=>{
      const band=ring(p,c,(i-2)*.035,.035+i*.014,(i%2)*.04-.02,.11,.02)
      band.rotation.x=PI/2+(i-2)*.1
    })
  },
  'b-cream':p=>jar(p,white,brass,.15,.15,'bluesprig'),
  'b-serum':p=>{
    bottle(p,glass('#c8791f',.85),.09,.24,ink)
    cyl(p,'#f4ead0',0,.12,0,.093,.09,.093,20)
    cyl(p,ink,0,.34,0,.035,.05,.035,10);ball(p,ink,0,.39,0,.038,.055,.038)
  },
  'b-face':p=>pump(p,mat('#9fd089',.35),.11,.3,white,'sprig'),
  'b-roll-brush':p=>{
    const rose=mat('#e2a98c',.3,.7),pink=mat('#f29bb4',.35)
    cyl(p,rose,0,.085,-.14,.062,.3,.062,20).rotation.x=PI/2
    for(let row=0;row<7;row++)for(let k=0;k<10;k++){
      const a=k*PI/5+row*.3
      cyl(p,'#4a3f48',Math.cos(a)*.085,.085+Math.sin(a)*.085,-.27+row*.043,.005,.05,.008,5).rotation.z=a-PI/2
    }
    ball(p,pink,0,.085,-.3,.062,.062,.035);ball(p,pink,0,.085,.02,.062,.062,.035)
    cyl(p,pink,0,.075,.17,.032,.26,.045,14).rotation.x=PI/2
    ring(p,rose,0,.075,.31,.028,.01)
  },
  'b-paddle':p=>{
    const lilac=mat('#b9a0e0',.3),gold=mat('#d2a95c',.28,.85)
    ball(p,lilac,0,.05,-.13,.155,.05,.2);ball(p,'#f7c6d4',0,.085,-.13,.12,.028,.16)
    ring(p,gold,0,.082,-.13,.14,.011).rotation.x=PI/2
    p.children.at(-1).scale.set(1,1.3,1)
    for(let row=-3;row<=3;row++)for(let col=-2;col<=2;col++){
      if(Math.abs(row)+Math.abs(col)>4)continue
      cyl(p,'#4a3f48',col*.042,.125,-.13+row*.042,.004,.045,.004,5);ball(p,white,col*.042,.15,-.13+row*.042,.009)
    }
    box(p,lilac,0,.045,.17,.075,.06,.28,.028);box(p,gold,0,.045,.07,.08,.065,.035,.012)
    paw(p,.079,0)
    p.children.slice(-5).forEach(dot=>{dot.position.set(dot.position.x*.45,.079,.2+(dot.position.y-.079)*-.45);dot.rotation.x=-PI/2;dot.scale.multiplyScalar(.45)})
  },
  'b-curlers':p=>{
    const roller=(color,x,y,z,turn)=>{
      const g=group(p,x,y,z)
      g.rotation.y=turn
      cyl(g,mat(color,.4),0,0,0,.062,.27,.062,20).rotation.x=PI/2
      for(let i=-3;i<=3;i++)ring(g,mat(color,.6),0,0,i*.037,.067,.008)
      for(const s of [-1,1]){ring(g,white,0,0,s*.137,.05,.012);ball(g,'#6a5a66',0,0,s*.132,.04,.04,.008)}
    }
    roller('#f59ab2',-.14,.068,0,.05);roller('#9fdcc4',0,.068,.01,-.08);roller('#c3a8ea',.14,.068,-.01,.1)
    roller('#f9d66e',-.03,.18,0,1.2)
  },
  'b-pads':p=>{
    for(let i=0;i<6;i++){const d=cyl(p,white,(i%2)*.008,.03+i*.033,0,.105,.028,.105,24);ring(p,'#e6e1d8',d.position.x,.03+i*.033+.015,0,.08,.005).rotation.x=PI/2}
    const clear=cyl(p,glass('#dff1f6',.3),0,.12,0,.128,.24,.128,28)
    clear.material.depthWrite=false;clear.castShadow=false
    cyl(p,mat('#f4a6bd',.4),0,.265,0,.134,.045,.134,28);ball(p,mat('#d2a95c',.28,.85),0,.305,0,.032)
  },
  'b-face-scrub':p=>{
    tube(p,mat('#ffc3a4',.38),mat('#d2825a',.4),'blossoms')
    for(let i=0;i<7;i++)ball(p,white,Math.sin(i*2.4)*.07,.15+i*.045,.075-Math.abs(Math.sin(i*2.4))*.02,.011)
  },
  'b-hand-towel':p=>{
    const blue='#8fb8e8',{loose,stored}=looks(p,['loose','stored'])
    box(loose,terry(blue,1,2),0,.3,0,.36,.6,.06,.025);box(loose,terry(blue,1,1),0,.62,-.08,.36,.05,.2,.02)
    decal(loose,'sprig',0,.2,.033,.22)
    const cloth=terry(blue,1,2)
    drape(stored,cloth,.34,.42,.74,.03,.035)
    box(stored,cloth,0,.74,-.02,.34,.08,.1,.035)
    for(const y of [.08,.13])box(stored,'#c4dbf4',0,y,.058,.42,.018,.008,.003)
    decal(stored,'sprig',.01,.32,.068,.27)
    return {loose,stored}
  },
  'b-towel-cream':p=>bigTowel(p,'#f7d678'),
  'b-towel-peach':p=>bigTowel(p,'#f6998c'),
  'b-towel-blue':p=>bigTowel(p,'#93b8ea'),
  'b-cloth-white':p=>smallTowel(p,'#f8dc7a'),
  'b-cloth-pink':p=>smallTowel(p,'#f59e98'),
  'b-cloth-mint':p=>smallTowel(p,'#98b9e8'),
  'b-robe':p=>{
    const {loose,stored}=looks(p,['loose','stored']),cloth=terry('#f8e8c6',2,2)
    // Thrown over the edge of the bench.
    box(loose,cloth,0,.82,.02,.6,.2,.56,.09);box(loose,cloth,0,.58,.32,.54,.5,.14,.06)
    box(loose,terry('#ecd5a6',2,1),.14,.38,.4,.09,.75,.05,.022);ball(loose,cloth,-.16,.9,-.05,.17,.11,.2)
    hungRobe(stored,cloth)
    stored.scale.setScalar(1.14)
    return {loose,stored}
  },
  'b-stripes':p=>{
    const {loose,stored}=looks(p,['loose','stored']),cloth=striped()
    drape(loose,cloth,.5,.56,.78,.012,.02);box(loose,cloth,0,.8,-.1,.5,.07,.24,.025)
    fringes(loose,.56,.02)
    // Gathered on the hook, spreading towards the fringe.
    drape(stored,cloth,.13,.62,1.34,.015,.055)
    drape(stored,cloth,.1,.4,1.3,.075,.03).position.x=.05
    ball(stored,cloth,0,1.33,.04,.09,.08,.08)
    fringes(stored,.62,.02)
    return {loose,stored}
  },
  'b-slipper-a':slipper,
  'b-slipper-b':slipper,
  'b-rug':rug,
  'b-bar-a':p=>soapBar(p,'#d5ebd9','olive'),
  'b-bar-b':p=>soapBar(p,'#e2d5f2','lavender'),
  'b-refill':p=>{
    box(p,'#f8f4ea',0,.25,0,.4,.5,.18,.085)
    cyl(p,white,.11,.54,0,.05,.09,.05,14).rotation.z=-.4
    cyl(p,'#dfe8ee',.14,.6,0,.058,.05,.058,14).rotation.z=-.4
    printed(p,(c,w,h)=>{
      c.fillStyle='#8fc6e4';c.beginPath();c.moveTo(0,h*.74)
      c.bezierCurveTo(w*.3,h*.62,w*.6,h*.88,w,h*.72);c.lineTo(w,h);c.lineTo(0,h);c.fill()
      c.fillStyle='#ffffffaa';for(const [x,y,r] of [[60,218,9],[150,232,13],[205,212,6]]){c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
    },.34,.4,0,.23,.093)
    decal(p,'olive',0,.32,.096,.24)
  },
  'b-detergent':p=>{
    const yellow=mat('#f7ca45',.35)
    box(p,yellow,0,.29,0,.44,.58,.28,.12);ball(p,yellow,-.04,.56,0,.19,.09,.13)
    cyl(p,mat('#9fc9b4',.4),-.09,.68,0,.095,.13,.095,20)
    ring(p,yellow,.13,.57,0,.11,.042)
    decal(p,'daisies',0,.29,.145,.38)
  },
  'b-softener':p=>{
    const rose=mat('#f59ab2',.32)
    cyl(p,rose,0,.27,0,.17,.54,.18,28).scale.z=.75;ball(p,rose,0,.54,0,.17,.08,.128)
    cyl(p,white,0,.64,0,.11,.15,.11,22)
    label(p,'daisies',.29,.176,.42,.75)
  },
  'b-powder':p=>{
    box(p,'#5aa0dc',0,.27,0,.5,.54,.24,.02);box(p,'#8fc4ee',0,.545,0,.5,.02,.24,.008)
    printed(p,(c,w,h)=>{
      for(const [y,color] of [[150,'#8fc4ee'],[190,'#f4faff']]){
        c.fillStyle=color;c.beginPath();c.moveTo(0,y)
        for(let x=0;x<=w;x+=16)c.lineTo(x,y+Math.sin(x/34+y)*16)
        c.lineTo(w,h);c.lineTo(0,h);c.fill()
      }
      for(const [x,y,r] of [[60,80,30],[140,52,19],[196,108,25],[104,128,11],[215,44,9]]){
        c.strokeStyle='#ffffff';c.lineWidth=5;c.fillStyle='#ffffff55';c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();c.stroke()
      }
    },.49,.52,0,.27,.122)
  },
  'b-sock-a':p=>sock(p,'#f4f2ee','#e8635a'),
  'b-sock-b':p=>sock(p,'#f4f2ee','#3fb3b0'),
  'b-tee':p=>garment(p,'#f6a67f',false),
  'b-pyjama':p=>garment(p,'#41528f',true),
  'b-tissue':p=>{
    for(const [x,y,z,r] of [[0,.1,0,.13],[.08,.08,.05,.09],[-.09,.07,-.03,.09],[.01,.16,-.06,.07]])ball(p,white,x,y,z,r,r*.75,r)
  },
  'b-pad':p=>{
    cyl(p,white,0,.035,0,.16,.06,.16,24);ball(p,'#e6b9a4',.04,.066,.02,.07,.008,.055)
    ring(p,'#e4e0d8',0,.066,0,.12,.007).rotation.x=PI/2
  },
  'b-empty-tube':p=>{
    box(p,'#dfe5e8',0,.05,0,.34,.055,.13,.02).rotation.y=.2
    cyl(p,white,.19,.05,-.04,.035,.07,.045,10).rotation.z=PI/2
    ring(p,'#c5ced3',-.19,.07,.04,.055,.022).rotation.y=1.1
  },
  'b-wrapper':p=>{
    box(p,'#e85fa0',0,.05,0,.26,.035,.2,.012).rotation.set(.2,.5,.1)
    box(p,'#ffd04a',.08,.085,.02,.18,.025,.11,.008).rotation.set(-.3,-.2,.2)
    box(p,'#5ec4d6',-.09,.075,-.04,.13,.025,.12,.008).rotation.set(.1,1,-.3)
  }
}
// A shape in the XY plane given thickness: the hull and the sails of the boat.
function slab(p,color,points,depth,bevel=0){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3})
  const m=add(p,new T.Mesh(geo,mat(color,.45)))
  m.castShadow=m.receiveShadow=true
  return m
}
// The deck outline seen from above, the bow towards +z.
const hull=[[-.11,-.27],[.11,-.27],[.15,-.1],[.14,.08],[.09,.2],[0,.31],[-.09,.2],[-.14,.08],[-.15,-.1]]
function toyBoat(p){
  const red='#d9443c',timber='#c98f55'
  const level=(color,y,depth,size,bevel)=>{
    const m=slab(p,color,hull.map(([x,z])=>[x*size,z*size]),depth,bevel)
    m.rotation.x=PI/2;m.position.y=y+depth
  }
  level(red,.03,.09,.94,.03)
  level(white,.14,.025,1.04)
  level(timber,.165,.015,.86)
  cyl(p,timber,0,.45,.03,.014,.56,.018,8)
  cyl(p,timber,0,.23,-.09,.01,.25,.01,8).rotation.x=PI/2
  // Both sails are let out to one side, so they are not seen edge on.
  const sail=(color,points)=>{slab(p,color,points,.012).rotation.y=-PI/2-.8}
  sail(white,[[.01,.25],[-.22,.25],[.01,.69]])
  sail('#ffd86b',[[.06,.22],[.28,.19],[.06,.6]])
  box(p,red,0,.71,-.02,.008,.06,.1,.003)
}
// A bath pouf: frills of fine net, darker inside and pale at the rim, on a white cord.
const frill=(()=>{
  const geo=new T.CircleGeometry(.082,20),at=geo.attributes.position,shade=[]
  for(let i=0;i<at.count;i++){
    const x=at.getX(i),y=at.getY(i),far=Math.hypot(x,y)/.082
    at.setZ(i,Math.sin(Math.atan2(y,x)*5)*.032*far)
    const c=new T.Color('#d8457a').lerp(new T.Color('#ffbdd0'),far*far)
    shade.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  geo.computeVertexNormals()
  return geo
})()
function pouf(p){
  const net=mat('#ffffff',.9,0,{vertexColors:true,side:T.DoubleSide}),out=new T.Vector3()
  ball(p,'#ee85a4',0,.19,0,.11)
  for(let i=0,n=64;i<n;i++){
    const y=1-2*(i+.5)/n,flat=Math.sqrt(1-y*y),turn=i*2.4
    out.set(Math.cos(turn)*flat,y,Math.sin(turn)*flat)
    const m=add(p,new T.Mesh(frill,net),out.x*.125,.19+out.y*.125,out.z*.125)
    // Tipped over, so that the wavy edge is what shows.
    m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),out)
    m.rotateX((i%2?1:-1)*.9);m.rotateZ(i)
    m.castShadow=m.receiveShadow=true
  }
  ring(p,white,0,.44,0,.085,.012)
  ball(p,white,0,.355,0,.028)
}
// The bath mat: a knitted sage cloth with a thick cream fringe at both ends.
const sage='#93a873',pale='#f1e4c2'
const knit=(w,h)=>texture(w,h,c=>{
  c.fillStyle=sage;c.fillRect(0,0,w,h)
  c.lineWidth=2.6;c.lineCap='round'
  // Rows of little stitches, each a shade of its own.
  for(let row=0;row*7<h+7;row++)for(let col=0;col*8<w+8;col++){
    const x=col*8+(row%2)*4,y=row*7
    c.strokeStyle=['#a9bd86','#7f9560','#b8c995','#889d69'][(col*7+row*3+(col*row)%5)%4]
    c.beginPath();c.moveTo(x-3,y-3);c.lineTo(x,y+2);c.lineTo(x+3,y-3);c.stroke()
  }
  c.strokeStyle='#6f855366';c.lineWidth=12;c.strokeRect(0,0,w,h)
})
const face=knit(256,704),wrap=knit(256,256)
const spiral=texture(128,128,c=>{
  c.fillStyle=sage;c.fillRect(0,0,128,128)
  c.strokeStyle='#5f7446';c.lineWidth=5;c.beginPath()
  for(let a=0;a<PI*7;a+=.2)c.lineTo(64+Math.cos(a)*(5+a*2.6),64+Math.sin(a)*(5+a*2.6))
  c.stroke()
})
// A slab of the mat bent to `shape`, which moves a point of the flat cloth to where it lies.
function cloth(p,w,d,shape,map=face){
  const geo=new T.BoxGeometry(w,.05,d,28,1,48),at=geo.attributes.position
  for(let i=0;i<at.count;i++){
    const [x,y,z]=shape(at.getX(i),at.getZ(i))
    at.setXYZ(i,x,at.getY(i)+y,z)
  }
  geo.computeVertexNormals()
  const edge=mat(sage,.95),top=mat('#ffffff',.95,0,{map})
  const m=add(p,new T.Mesh(geo,[edge,edge,top,edge,edge,edge]))
  m.castShadow=m.receiveShadow=true
}
// Tassels along one end of the cloth, `side` is -1 or 1.
function fringe(p,w,d,side,shape){
  for(let k=0,n=Math.round(w/.085);k<n;k++){
    const [x,y,z]=shape(-w/2+w*(k+.5)/n,side*d/2),turn=(k%3-1)*.2
    box(p,pale,x,y-.003,z+side*.075,.045,.032,.16,.015).rotation.y=turn
    ball(p,pale,x+Math.sin(turn)*side*.08,y-.003,z+side*.165,.03,.02,.038)
  }
}
function rug(p){
  const {crumpled,rolled:coil,flat}=looks(p,['crumpled','rolled','flat'])
  const level=(x,z)=>[x,.028,z]
  cloth(flat,1.2,3.3,level)
  for(const s of [-1,1])fringe(flat,1.2,3.3,s,level)
  // Kicked into a heap: two ridges, a wavy outline and a corner turned up.
  const heap=(x,z)=>{
    const ridge=(at,width,height)=>height*Math.exp(-((at/width)**2))
    const y=.035+ridge(z+.22*Math.sin(x*3)+.18,.13,.24)+ridge(z-x*.5-.34,.1,.17)+ridge(Math.hypot(x-.55,z-.85),.32,.22)
    return [x*(1-.1*Math.cos(z*4))+.09*Math.sin(z*5),y,z*(1-.06*Math.cos(x*5))+.07*Math.sin(x*4)]
  }
  cloth(crumpled,1.15,1.7,heap)
  for(const s of [-1,1])fringe(crumpled,1.15,1.7,s,heap)
  const side=mat('#ffffff',.95,0,{map:wrap}),end=mat('#ffffff',.95,0,{map:spiral})
  const roll=add(coil,new T.Mesh(new T.CylinderGeometry(.22,.22,1.2,36),[side,end,end]),0,.22,0)
  roll.rotation.z=PI/2
  roll.castShadow=roll.receiveShadow=true
  // The last turn lies loose on the floor with its tassels.
  const tail=(x,z)=>[x,.028,z+.2]
  cloth(coil,1.2,.26,tail,wrap)
  fringe(coil,1.2,.26,1,tail)
  return {crumpled,rolled:coil,flat}
}
function toothbrush(p,c){
  cyl(p,c,0,.22,0,.026,.44,.034,10)
  box(p,c,0,.5,0,.07,.14,.045,.02)
  box(p,white,0,.51,.045,.056,.12,.06,.008)
}
function paw(p,y,z){
  ball(p,white,0,y,z,.055,.045,.008)
  for(const x of [-.065,-.022,.022,.065])ball(p,white,x,y+.075-Math.abs(x)*.4,z,.022,.026,.008)
}
// A bar in its paper, a leaf or a flower printed on it.
function soapBar(p,paper,art){
  box(p,paper,0,.11,0,.32,.2,.22,.035)
  box(p,'#fbf7ec',0,.11,0,.14,.208,.228,.012)
  decal(p,art,0,.11,.117,.17)
  decal(p,art,0,.215,0,.17).rotation.x=-PI/2
}
function bigTowel(p,c){
  const {loose,stored}=looks(p,['loose','stored'])
  spread(loose,c,.8,.52);rolled(stored,c)
  return {loose,stored}
}
function smallTowel(p,c){
  const {loose,stored}=looks(p,['loose','stored'])
  spread(loose,c,.56,.5,'#d9c9a0');folded(stored,c)
  return {loose,stored}
}

// Half the height and the floor radius, where they differ from the usual small bottle.
const sizes={'b-mask':[.14,.2],'b-scrub':[.15,.2],'b-duck':[.23,.25],'b-whale':[.2,.27],'b-boat':[.36,.3],'b-loofah':[.21,.23],
  'b-comb':[.05,.3],'b-roll-brush':[.09,.26],'b-paddle':[.08,.3],'b-curlers':[.11,.27],'b-pads':[.16,.2],'b-clip':[.08,.2],'b-bands':[.06,.2],'b-hairbrush':[.08,.3],'b-cream':[.11,.2],'b-hand-towel':[.32,.22],
  'b-towel-cream':[.08,.42],'b-towel-peach':[.08,.42],'b-towel-blue':[.08,.42],'b-cloth-white':[.06,.32],'b-cloth-pink':[.06,.32],'b-cloth-mint':[.06,.32],
  'b-robe':[.45,.36],'b-stripes':[.4,.3],'b-slipper-a':[.17,.32],'b-slipper-b':[.17,.32],'b-rug':[.16,.75],
  'b-bar-a':[.11,.22],'b-bar-b':[.11,.22],'b-sock-a':[.06,.25],'b-sock-b':[.06,.25],'b-tee':[.06,.34],'b-pyjama':[.06,.34],
  'b-tissue':[.1,.2],'b-pad':[.05,.2],'b-empty-tube':[.05,.22],'b-wrapper':[.06,.2],'b-detergent':[.36,.26],'b-powder':[.28,.26]}

export function bathItems(scene,items,spots){
  for(const {id,key,title,dest,seat,spot} of bathThings){
    const [x,y,z,angle,place]=spots[spot]
    types[key]=[title,places[dest]]
    const p=group(scene,x,y+.008,z)
    p.rotation.y=angle
    p.userData.thing=true
    const visual=group(p,0,0,0)
    const view=models[key](visual)
    const [height,r]=sizes[key]||[.26,.2]
    const blob=shadow(p,0,.002,0,r*2.4,r*2,.36)
    blob.raycast=()=>{}
    blob.visible=place!=='water'
    const it={p,visual,blob,key,dest,id,i:seat,seat,title,origin:p.position.clone(),angle,r,height,place,scale:1,looks:view}
    it.look=name=>{for(const k in it.looks)it.looks[k].visible=k===name}
    if(view)it.look(key==='b-rug'?'crumpled':'loose')
    items.push(it)
  }
}

// Seats as x, y above the floor of the place, z and a turn.
const seats={
  'b-p1':[[0,0,0],[.46,0,0],[-.46,0,0]],
  'b-p2':[[-.46,0,0],[0,0,0],[.46,0,0]],
  'b-p3':[[-.46,0,.02],[0,0,.05],[.46,0,.02]],
  // The small ones lie in one pile.
  'b-p4':[[0,0,0],[0,.14,0],[0,.28,0]],
  'b-p5':[[-.65,.08,0],[-.25,.08,0],[.55,0,0]],
  'b-p6':[[-.65,0,0],[0,0,0],[.65,0,0]],
  'b-net':[[0,.47,.14],[-.18,.12,.14],[.18,.1,.14]],
  'b-loofah':[[0,.1,0]],
  'b-robe':[[0,0,0]],
  'b-wet':[[0,.2,0]],
  'b-ring':[[0,.05,0]],
  'b-cup':[[-.09,.06,0],[.02,.06,-.04],[.08,.06,.05]],
  'b-tray':[[-.16,.04,0],[.16,.04,0]],
  'b-d1':[[-1.04,0,0],[-.05,0,0,1.57],[.32,0,-.2],[.32,0,.24],[-.71,0,0],[-.37,0,.02],[.83,0,0]],
  'b-d2':[[-.95,0,0],[-.48,0,0],[0,0,0],[.48,0,0],[.95,0,0]],
  'b-bench':[[-.4,0,0,-.15],[.4,0,0,.15]],
  'b-basket':[[-.14,.1,-.08,.4],[.16,.2,.05,-.6],[-.05,.34,.08,1.2],[.02,.46,-.06,.1]],
  'b-bin':[[-.08,0,0],[.08,.06,.05],[-.02,.14,-.06],[.03,.24,.02]],
  'b-rug':[[0,0,0]]
}
// In these places things take their seats in the order they arrive.
const byArrival=['b-p3','b-p4','b-bench','b-basket','b-bin']
export function bathShelve(it){
  const {slot,p}=it
  const here=slot.p.children.filter(child=>child.userData.thing).length-1
  const list=seats[slot.key]
  const [x,y,z,turn=0]=list[byArrival.includes(slot.key)?Math.min(here,list.length-1):it.seat]
  // Flat places are drawer bottoms and the floor; the others are measured from their middle.
  const flat=slot.key==='b-d1'||slot.key==='b-d2'||slot.key==='b-rug'
  const floor=flat?.02:-slot.h/2+.01
  p.position.set(x,floor+y,z)
  p.rotation.set(0,turn,0)
  p.scale.setScalar(slot.key==='b-basket'?.8:1)
  if(it.looks)it.look(it.key==='b-rug'?'flat':'stored')
}
export const bathPose=()=>0
