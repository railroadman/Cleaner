// The 60 things of the poultry house: what each one is, where it starts and where it belongs.
// Nos. 12, 22 and 37 are not here: they are mended with the hammer. No. 20 is the plug of the pool itself.
import * as T from 'three'
import {group,box,shadow,add,types,PI} from './models.js'
import {bake} from './yard.js'
import {shelveEgg} from './poultryEggs.js'
import {models,placed} from './poultryModels.js'

// The ramp of the pool: its foot and its top over the rim.
export const RAMP={low:[1.8,.03,.92],high:[1.05,.33,.13]}
// Where the boat may float: an oval inside the pool, at the level of its water.
export const FLOAT={x:0,z:-.75,a:1.3,b:.78,y:.22}
// A place along the ramp, near its top.
function onRamp(area){
  const low=new T.Vector3(...RAMP.low),high=new T.Vector3(...RAMP.high)
  area.position.copy(low).add(high).multiplyScalar(.5)
  area.lookAt(area.position.clone().add(high.clone().sub(low)))
  area.translateZ(.42)
  area.translateY(.055)
}
const inNest=k=>d=>d.occupied(k)||d.dirty(k)
const inBowl=d=>d.occupied(1)||d.waits.bowl()
const after=(n,early)=>({after:n,early})

// Number, name, place, reach and half height, where it belongs; then `size` of the reach of that place,
// `turn` to set it at an angle, `after` for the thing under it and `when` for what else it waits for.
const things=[
  // The hen house.
  [1,'Войлочный вкладыш','Дно гнезда',.42,.035,[-3.7,.125,-3.85],{when:inNest(0)}],
  [2,'Пучок золотой соломы','Поверх вкладыша',.34,.09,[-3.7,.17,-3.85],{...after(1,'Сначала уложите вкладыш'),when:inNest(0)}],
  [3,'Зерновая кормушка','Круг у левой стойки калитки',.28,.11,[-5.55,0,.85],{size:[.6,.35,.6]}],
  [4,'Крышка кормушки','Штырь в центре кормушки',.22,.1,[-5.55,.11,.85],{...after(3,'Сначала поставьте кормушку'),size:[.45,.45,.45]}],
  [5,'Красная поилка','Зажимы на левой стене',.2,.16,[-7.3,.62,-2.4],{size:[.45,.5,.45]}],
  [6,'Каплеуловитель','Паз под носиком поилки',.18,.05,[-7.22,.32,-2.4],{...after(5,'Сначала повесьте поилку'),size:[.45,.25,.45]}],
  [7,'Миска для ракушечника','Ниша возле кормушки',.2,.05,[-4.95,0,1],{size:[.45,.3,.45]}],
  [8,'Кассета с проростками','Полка под левым окном',.38,.09,[-3.7,1.36,-4.34],{size:[1,.35,.4]}],
  [9,'Пакет сухого песка','Левая половина песочной ванны',.22,.2,[-6.85,.14,-.03],{size:[.55,.3,.75]}],
  [10,'Брикет золы','Правая половина песочной ванны',.22,.09,[-6.25,.14,-.03],{size:[.55,.3,.75]}],
  [11,'Плетёный козырёк','Колышки над гнездом',.45,.05,[-3.7,.93,-4.34],{size:[1.2,.3,.4]}],
  [13,'Деревянная качель','Петли слева от насеста',.3,.07,[-6.85,.55,-2.95],{size:[.65,.6,.35]}],
  [14,'Кукурузный початок','Крюк с початком',.3,.08,[-7,1.15,-3.75],{size:[.4,.7,.4]}],
  [15,'Керамическая курочка','Столб у входа в курятник',.2,.18,[-7.58,2.06,1.5],{size:[.45,.5,.45]}],
  [16,'Флюгер с петушком','Гнездо на стойке калитки',.36,.04,[-4.34,.98,1.62],{size:[.45,.7,.35]}],
  // The goose house.
  [17,'Плетёный вкладыш','Дно гусиного ящика',.4,.05,[-.4,.22,-3.75],{size:[1.4,.3,1],when:inNest(1)}],
  [18,'Связка мягкого сена','Внутрь вкладыша',.34,.1,[-.4,.26,-3.75],
    {...after(17,'Сначала уложите плетёный вкладыш'),size:[1,.35,.8],when:inNest(1)}],
  [19,'Решётка фильтра','Отверстие в стенке купальни',.2,.035,[-.8,.14,-1.6],{size:[.42,.28,.42],turn:area=>area.rotation.x=PI/2,when:inBowl}],
  [21,'Рифлёный коврик','Верх трапа',.3,.025,[0,0,0],{size:[.6,.3,.42],turn:onRamp,when:d=>d.occupied(1)||d.waits.ramp()}],
  [23,'Латунный носик','Конец трубы',.18,.06,[1.35,.74,-1.25],{size:[.36,.36,.36]}],
  [24,'Поплавок','Направляющая у риски',.18,.09,[.8,.18,-1.56],{size:[.36,.42,.36],when:inBowl}],
  [25,'Длинное корытце','Опоры у левой перегородки',.45,.08,[-2.2,.14,-2],{size:[.45,.35,1.25]}],
  [26,'Перегородка корытца','Пазы внутри корытца',.22,.03,[-2.2,.18,-2],{...after(25,'Сначала поставьте корытце'),size:[.4,.4,.6]}],
  [27,'Питьевой таз','Кольцо на плитке у помоста',.32,.11,[1.25,0,-2.35],{size:[.7,.4,.7]}],
  [28,'Кувшин воды','Перелить в таз',.2,.22,[1.25,.2,-2.35],{...after(27,'Сначала поставьте таз'),size:[.55,.55,.55]}],
  [29,'Сетчатая корзинка','Крючки над корытцем',.22,.1,[-2.34,.72,-2],{size:[.4,.45,.75]}],
  [30,'Пучок клевера','В сетчатую корзинку',.18,.09,[-2.26,.84,-2],{...after(29,'Сначала повесьте корзинку'),size:[.35,.4,.65]}],
  [31,'Деревянный кораблик','На чистую воду купальни',.28,.2,[-.5,.22,-.6],{size:[.6,.4,.6],when:d=>d.waits.filled()}],
  [32,'Резная гусиная голова','Столбик гусиной калитки',.18,.17,[.66,1.02,1.62],{size:[.45,.55,.35]}],
  // The turkey house.
  [33,'Льняной мат','Дно большого ящика',.38,.06,[3.8,.135,-3.75],{size:[1.6,.3,1.15],when:inNest(2)}],
  [34,'Венок из соломы','Вокруг углубления',.36,.06,[3.8,.165,-3.75],
    {...after(33,'Сначала постелите льняной мат'),size:[1,.35,.8],when:inNest(2)}],
  [35,'Тюк стружки','Рамка лежанки',.34,.16,[6.2,.05,-2.8],{size:[1.45,.55,.9],when:d=>d.occupied(2)||d.waits.bed()}],
  [36,'Пробковая накладка','Паз на брусе',.45,.025,[5.9,.655,-1.1],{size:[1.75,.3,.45],when:d=>d.occupied(2)||d.waits.beam()}],
  [38,'Зелёная кормушка','Основание у правой стены',.26,.24,[7.08,0,-1.95],{size:[.55,.55,.5]}],
  [39,'Колпак с ручкой','Верх зелёной кормушки',.22,.06,[7.08,.47,-1.95],{...after(38,'Сначала поставьте кормушку'),size:[.5,.3,.45]}],
  [40,'Двойная поилка','Вырезы у передней ограды',.38,.05,[5.6,0,1.05],{size:[.8,.3,.45]}],
  [41,'Бачок с зелёной ручкой','Крепление за поилкой',.2,.24,[5.6,0,.6],{size:[.45,.6,.4]}],
  [42,'Вилка для зелени','Гнездо на стойке у калитки',.34,.04,[6.95,.97,.85],{size:[.45,.55,.35]}],
  [43,'Кочан капусты','Между зубцами вилки',.2,.16,[6.95,1.2,.85],{...after(42,'Сначала вставьте вилку'),size:[.4,.4,.4]}],
  [44,'Колоски проса','Держатель на правой стене',.32,.05,[7.34,.85,-.4],{size:[.4,.55,.65]}],
  [45,'Минеральный камень','Подставка у кормушки',.2,.05,[7.1,.14,-.4],{size:[.45,.3,.4]}],
  [46,'Треугольная шторка','Карниз над гнездом',.26,.05,[3.2,1.42,-4.34],{size:[.65,.55,.35]}],
  [47,'Шар с зерном','Подвес у лежанки',.18,.15,[7.22,.7,-2.8],{size:[.4,.55,.4]}],
  [48,'Дубовая розетка','Выемка на калитке',.2,.04,[5.66,1.06,1.64],{size:[.45,.45,.3]}],
  // The aisle.
  [49,'Мешок пшеницы','Нижняя полка слева',.25,.2,[-6.9,.22,3.95],{size:[.55,.4,.7]}],
  [50,'Мешок кукурузы','Нижняя полка по центру',.25,.2,[-6.3,.22,3.95],{size:[.55,.4,.7]}],
  [51,'Мешок овса','Нижняя полка справа',.25,.2,[-5.7,.22,3.95],{size:[.55,.4,.7]}],
  [52,'Банка семечек','Средняя полка слева',.18,.15,[-6.9,.7,3.95],{size:[.5,.4,.7]}],
  [53,'Банка кормового мела','Средняя полка по центру',.18,.15,[-6.3,.7,3.95],{size:[.5,.4,.7]}],
  [54,'Коробка сушёных трав','Средняя полка справа',.25,.1,[-5.7,.7,3.95],{size:[.5,.4,.7]}],
  [55,'Запасной тюк соломы','Поддон у стеллажа',.45,.21,[-3.6,.12,3.95],{size:[.9,.6,.65]}],
  [56,'Рулон мешковины','Ось под столом',.28,.11,[-.14,.45,3.82],{size:[.55,.3,.3]}],
  [57,'Моток шпагата','Штырь рядом с рулоном',.16,.1,[.34,.46,3.84],{size:[.3,.3,.3]}],
  [58,'Упаковки для яиц','Ниша под лотками',.32,.11,[0,.18,3.55],{size:[.75,.3,.6]}],
  [59,'Бумажные этикетки','Левое отделение пенала',.15,.05,[-.83,.89,3.42],{size:[.2,.3,.5]}],
  [60,'Штамп с пером','Ячейка рядом с этикетками',.14,.09,[-.62,.89,3.42],{size:[.2,.3,.5]}],
  [61,'Журнал кладок','Подставка на краю стола',.24,.04,[2.12,.97,3.52],{size:[.36,.3,.45],turn:area=>area.rotation.x=.25}],
  [62,'Песочные часы','Круглая подставка над журналом',.15,.17,[2.12,1.18,3.08],{size:[.35,.5,.35]}],
  [63,'Резиновые сапоги','Поддон внизу шкафа',.3,.2,[6.65,.14,3.95],{size:[.6,.45,.6]}],
  [64,'Холщовый фартук','Крючок на дверце шкафа',.28,.05,[5.68,1.08,4.38],{size:[.55,.85,.25],when:d=>d.waits.door()}]
]
// The thirteen that lie about at the start, each group in another one's home: [x,z] on the floor,
// [x,z,y] on the furniture. The rest wait in the four drawers.
const START={
  3:[-2.05,-3.55],5:[-2.15,-1.35],15:[2.25,-.45],
  21:[3.15,-2.15],23:[3.05,-.85],24:[4.3,-1.6],
  38:[-4.15,-1.9],39:[-3.05,-2.75],40:[-3.25,-2.05],
  49:[-6.7,3.95,1.225],50:[-5.9,3.95,1.225],51:[6.65,3.95,1.285],52:[4.9,4.28]
}
const keyOf=n=>'p-'+String(n).padStart(2,'0')

let seed=91
const rand=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
function visual(build){
  const g=new T.Group()
  build(g)
  bake(g)
  return g
}

// A thing waits for the state of its place and for what lies under it.
function slot(scene,slots,items,[n,,,,,to,{size,turn,when,after:under,early}],dwellers){
  const area=group(scene,...to),[w,h,d]=size||[.95,.3,.75]
  turn?.(area)
  const hit=box(area,new T.MeshBasicMaterial({visible:false}),0,.08,0,w,h,d)
  const glow=box(area,new T.MeshBasicMaterial({transparent:true,opacity:.49,color:'#6bffd1',depthWrite:false}),0,.02,0,w*.86,.03,d*.78,.012)
  glow.visible=false
  hit.castShadow=hit.receiveShadow=glow.castShadow=glow.receiveShadow=false
  const blocked=()=>{
    const need=when?.(dwellers)
    if(need)return need
    const base=under&&items.find(it=>it.n===under)
    // `item` is what to show first.
    return base&&!base.done?{p:dwellers.where(base),height:.2,text:early,item:base}:null
  }
  slots.push({p:area,key:keyOf(n),glow,hit,w,h,blocked})
}

export function buildItems({scene,items,slots},dwellers){
  // How many each drawer holds so far.
  const held=[0,0,0,0]
  for(const row of things){
    const [n,title,place,r,height]=row,key=keyOf(n),section=Math.floor((n-1)/16),start=START[n]
    const [x,z,y=.008]=start||[0,0]
    types[key]=[title,place]
    const p=group(scene,x,y,z),angle=start?rand(-.3,.3):0
    p.rotation.y=angle
    const art=add(p,visual(models[n]))
    const blob=shadow(p,0,.002,0,r*2.4,r*1.9,.4)
    blob.raycast=()=>{}
    const it={p,visual:art,blob,key,dest:key,i:0,n,section,title,origin:p.position.clone(),
      angle,r,height,top:height*2,place:start?'floor':'drawer',scale:1}
    if(!start)Object.assign(it,{drawer:section,cell:held[section]++})
    items.push(it)
    slot(scene,slots,items,row,dwellers)
    if(n===31)afloat(it,slots.at(-1),dwellers)
  }
}

// The boat goes wherever on the water it is let go: its place moves to the pointer and stays there.
function afloat(it,own,dwellers){
  const water=new T.Plane(new T.Vector3(0,1,0),-FLOAT.y),at=new T.Vector3()
  // The glow that shows where to drop covers the whole oval.
  own.glow.geometry=new T.CircleGeometry(1,48).rotateX(-PI/2)
  own.glow.scale.set(FLOAT.a,1,FLOAT.b)
  const moor=()=>own.glow.position.set(-own.p.position.x,.04,-own.p.position.z).add(new T.Vector3(FLOAT.x,0,FLOAT.z))
  moor()
  it.land=ray=>{
    if(!ray.ray.intersectPlane(water,at)||Math.hypot((at.x-FLOAT.x)/FLOAT.a,(at.z-FLOAT.z)/FLOAT.b)>1)return false
    own.p.position.set(at.x,FLOAT.y,at.z)
    moor()
    return true
  }
  dwellers.boat={
    it,
    save:()=>[own.p.position.x,own.p.position.z],
    load(data){
      if(!data)return
      own.p.position.set(data[0],FLOAT.y,data[1])
      moor()
    }
  }
}

export function poultryShelve(it){
  if(it.egg){shelveEgg(it);return}
  if(placed[it.n]){
    it.visual.clear()
    it.visual.add(...visual(placed[it.n]).children)
  }
  it.p.visible=true
  it.p.position.set(0,0,0)
  it.p.rotation.set(0,0,0)
  it.p.scale.setScalar(1)
}
export const poultryPose=()=>0
