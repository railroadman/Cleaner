// The 120 things of the garage: one model each, built upright on its own origin and facing +z.
import * as T from 'three'
import {group,box,cyl,ball,ring,PI,cream} from './models.js'

const silver='#c3d0d8',steel='#8fa1ac',dark='#353f49',black='#2b3138',rubber='#3a3f45'
const red='#e05546',yellow='#f2bb35',blue='#3f7fc4',green='#4f9d63',orange='#ee8a38',white='#f7f4ec'
const wood='#b57747',oak='#e3ad6c',brass='#d9a443',mint='#7cc6b4',brown='#8a5a3a'

// key, sign, titles, floor radius, then how a full section is laid out: columns, step across, step down.
export const garageGroups=[
  ['g-wrench','Ключи',['Рожковый ключ 1','Рожковый ключ 2','Рожковый ключ 3','Рожковый ключ 4','Рожковый ключ 5','Накидной ключ 1','Накидной ключ 2','Накидной ключ 3','Накидной ключ 4','Разводной ключ','Трубный ключ'],.24,11,.21,0],
  ['g-driver','Отвёртки',['Крестовая отвёртка малая','Крестовая отвёртка средняя','Крестовая отвёртка большая','Плоская отвёртка малая','Плоская отвёртка средняя','Плоская отвёртка большая','Короткая отвёртка','Длинная отвёртка'],.24,8,.24,0],
  ['g-pliers','Плоскогубцы',['Плоскогубцы','Длинногубцы','Бокорезы','Клещи','Переставные клещи'],.24,5,.33,0],
  ['g-hammer','Молотки',['Слесарный молоток','Молоток с гвоздодёром','Резиновая киянка','Деревянная киянка'],.3,4,.44,0],
  ['g-measure','Измерение',['Рулетка','Металлическая линейка','Строительный уровень','Угольник','Штангенциркуль'],.27,5,.41,0],
  ['g-saw','Пилы и щётки',['Ножовка по дереву','Ножовка по металлу','Напильники','Малярная кисть','Металлическая щётка'],.3,5,.35,0],
  ['g-fastener','Крепёж',['Болты','Гайки','Шайбы','Саморезы','Гвозди','Дюбели','Шурупы','Шплинты'],.2,4,.44,.4],
  ['g-socket','Головки',['Маленькие головки','Средние головки','Большие головки','Самые большие головки','Трещотка','Удлинители','Карданный переходник','Шестигранные ключи'],.21,4,.44,.4],
  ['g-supply','Расходники',['Изолента','Малярный скотч','Армированная лента','Стяжки','Наждачная бумага','Запасные лезвия','Клей'],.22,4,.44,.4],
  ['g-power','Электро\u00adинструменты',['Дрель','Шуруповёрт','Болгарка','Лобзик','Шлифмашинка'],.34,5,.52,0],
  ['g-bits','Свёрла и насадки',['Коробка со свёрлами','Кейс с битами','Коробка с насадками','Чемодан с инструментами'],.29,4,.6,0],
  ['g-fluid','Автожидкости',['Моторное масло','Антифриз','Омыватель','Тормозная жидкость','Универсальная смазка','Силиконовая смазка'],.24,6,.46,0],
  ['g-part','Запчасти',['Воздушный фильтр','Масляный фильтр','Свечи зажигания','Ремень генератора','Лампочки и предохранители'],.29,5,.58,0],
  ['g-battery','Аккумуляторы и провода',['Аккумуляторы','Зарядная станция','Автомобильный аккумулятор','Удлинитель на катушке'],.29,4,.6,0],
  ['g-care','Автокосметика',['Автошампунь','Средство для стёкол','Полироль','Очиститель дисков','Уход за салоном','Автомобильный воск'],.23,6,.42,0],
  ['g-scrub','Губки и щётки',['Жёлтая губка','Синяя губка','Щётка для колёс','Щётка для кузова','Водосгон','Варежка для мойки'],.27,6,.42,0],
  ['g-cloth','Микрофибра',['Голубая микрофибра','Жёлтая микрофибра','Розовая микрофибра','Серая микрофибра'],.27,4,.48,0],
  ['g-wash','Шланг и ведро',['Ведро','Шланг с распылителем'],.38,2,.8,0],
  ['g-wheel','Колёса',['Колесо 1','Колесо 2','Колесо 3','Колесо 4'],.46,2,1.3,1],
  ['g-tyrekit','Помощь в дороге',['Насос с манометром','Баллонный ключ','Противооткатные упоры','Компрессор','Домкрат','Буксировочный трос'],.3,6,.5,0],
  ['g-wear','Одежда',['Комбинезон','Кожаный фартук','Красные перчатки','Жёлтые перчатки','Очки и наушники','Рабочие ботинки','Бейсболка'],.34,7,.3,0]
]
// Shiny finish for bare metal tools.
export const metalGroups=['g-wrench','g-driver','g-pliers','g-hammer','g-measure','g-saw','g-fastener','g-socket']

// A round bar between two points of the front plane.
function rod(p,c,x1,y1,x2,y2,r,z=0,n=12){
  const dx=x2-x1,dy=y2-y1,m=cyl(p,c,(x1+x2)/2,(y1+y2)/2,z,r,Math.hypot(dx,dy),r,n)
  m.rotation.z=-Math.atan2(dx,dy)
  return m
}
const see=new Map()
function glassy(color,opacity=.6){
  const id=color+opacity
  if(!see.has(id))see.set(id,new T.MeshStandardMaterial({color,roughness:.25,transparent:true,opacity}))
  return see.get(id)
}
// Small parts heaped together.
function heap(count,put){
  for(let k=0;k<count;k++){
    const a=k*2.4,r=.13*Math.sqrt((k+.5)/count)
    put(Math.cos(a)*r,Math.sin(a)*r,k,a)
  }
}
function canister(p,body,cap,w=.3,h=.46){
  box(p,body,0,h/2,0,w,h,.17,.05)
  box(p,body,-w*.18,h+.04,0,w*.45,.1,.12,.03)
  cyl(p,cap,w*.25,h+.07,0,.055,.09,.055,14)
  box(p,white,0,h*.45,.09,w*.7,h*.34,.01,.004)
}
function spray(p,body,cap,r=.11,h=.34){
  cyl(p,body,0,h/2,0,r,h,r,18)
  cyl(p,white,0,h*.45,0,r*1.03,h*.35,r*1.03,18)
  cyl(p,cap,0,h+.04,0,.045,.08,.07,12)
  box(p,cap,.02,h+.12,0,.13,.08,.07,.02)
  box(p,cap,.075,h+.05,0,.025,.09,.03,.006)
}
function bristles(p,c,x,y,z,w,h,d,n){
  for(let k=0;k<n;k++)box(p,c,x-w/2+w*(k+.5)/n,y,z,w/n*.62,h,d,.004)
}
function glove(p,c,x){
  box(p,c,x,.2,0,.14,.24,.06,.03)
  for(let k=0;k<4;k++)box(p,c,x-.051+k*.034,.37,0,.031,.14,.05,.014)
  box(p,c,x+(x<0?-.085:.085),.22,0,.04,.15,.05,.018).rotation.z=x<0?.5:-.5
  box(p,dark,x,.07,0,.15,.09,.07,.02)
}
// A dropped piece of cloth: a few flat folds lying over each other.
function crumple(p,c,shade,size){
  ball(p,c,0,.07*size,0,.28*size,.07*size,.2*size)
  ball(p,shade,-.1*size,.1*size,.06*size,.17*size,.055*size,.13*size).rotation.y=.7
  ball(p,c,.13*size,.11*size,-.04*size,.15*size,.06*size,.14*size).rotation.y=-.5
  box(p,c,.05*size,.03,.14*size,.3*size,.04,.16*size,.015).rotation.y=.35
}

const models={
  'g-wrench'(p,i){
    if(i<5){ // open ended, growing
      const h=.5+i*.07,w=.1+i*.016
      box(p,silver,0,h*.44,0,.045+i*.006,h*.72,.035,.012)
      for(const s of [-1,1]){
        const y=s<0?.07:h-.07
        box(p,silver,0,y,0,w,.08,.042,.02)
        for(const t of [-1,1])box(p,silver,t*w*.34,y+s*.065,0,w*.3,.07,.042,.012)
      }
    }else if(i<9){ // ring ends, growing
      const k=i-5,h=.55+k*.08,r=.045+k*.008
      box(p,silver,0,h/2,0,.04+k*.005,h-r*4,.032,.012)
      ring(p,silver,0,r+.022,0,r,.022)
      ring(p,silver,0,h-r-.022,0,r,.022)
    }else if(i===9){ // adjustable
      box(p,red,0,.24,0,.085,.48,.055,.03)
      box(p,silver,0,.55,0,.075,.18,.045,.012)
      box(p,silver,-.045,.72,0,.07,.17,.048,.016)
      box(p,silver,.058,.69,0,.05,.12,.048,.016)
      cyl(p,steel,0,.6,0,.038,.065,.038,12).rotation.z=PI/2
    }else{ // pipe wrench with teeth
      box(p,red,0,.33,0,.1,.66,.065,.03)
      box(p,red,.01,.74,0,.15,.2,.075,.025)
      box(p,steel,-.035,.9,0,.07,.2,.055,.008)
      box(p,steel,.02,.985,0,.17,.05,.055,.008)
      for(let k=0;k<4;k++)box(p,dark,-.005,.83+k*.04,0,.02,.02,.06)
      cyl(p,brass,0,.62,0,.055,.07,.055,14)
    }
  },
  'g-driver'(p,i){
    const long=[.2,.32,.44,.2,.32,.44,.1,.56][i]
    const grip=i<3?red:i<6?yellow:i===6?orange:blue
    const r=i===6?.085:[.045,.055,.065][i%3]
    const top=long+.3
    cyl(p,silver,0,long/2+.02,0,.018+(i%3)*.004,long,.018+(i%3)*.004,10)
    if(i<3)for(const a of [0,PI/2])box(p,steel,0,.035,0,.055,.07,.012).rotation.y=a
    else box(p,steel,0,.03,0,.05,.06,.014)
    cyl(p,dark,0,long+.05,0,r*.75,.06,r*.55,14)
    cyl(p,grip,0,top-.11,0,r,.24,r*.85,14)
    cyl(p,dark,0,top-.06,0,r*1.04,.05,r*1.04,14)
    ball(p,grip,0,top+.01,0,r,r*.6,r)
  },
  'g-pliers'(p,i){
    const c=[red,blue,yellow,steel,blue][i]
    const long=[.62,.66,.5,.58,.82][i],pivot=long*(i===4?.66:.62)
    for(const s of [-1,1]){
      rod(p,c,s*.085,.04,s*.02,pivot-.06,.03)
      rod(p,steel,s*.02,pivot-.06,-s*.025,pivot+.02,.028)
      if(i===0)box(p,silver,-s*.035,pivot+.13,0,.055,.2,.045,.01)
      else if(i===1)rod(p,silver,-s*.045,pivot+.02,-s*.012,long+.04,.018)
      else if(i===2)box(p,silver,-s*.04,pivot+.08,0,.06,.1,.048,.022).rotation.z=s*.35
      else if(i===3){
        rod(p,steel,-s*.03,pivot+.02,-s*.09,pivot+.11,.022)
        rod(p,steel,-s*.09,pivot+.11,-s*.01,long+.03,.022)
      }else rod(p,silver,-s*.035,pivot+.02,-s*.02+.07,long,.03)
    }
    cyl(p,dark,0,pivot,.03,.033,.02,.033,14).rotation.x=PI/2
    if(i===4)for(let k=0;k<3;k++)ball(p,dark,0,pivot-.045*k,.045,.012)
  },
  'g-hammer'(p,i){
    const handle=[wood,red,oak,wood][i]
    cyl(p,handle,0,.38,0,.04,.76,.052,14)
    cyl(p,i===1?dark:brown,0,.11,0,.055,.2,.058,14)
    if(i===0){
      box(p,dark,.03,.8,0,.26,.13,.11,.02)
      box(p,silver,.19,.8,0,.06,.11,.1,.012)
    }else if(i===1){
      box(p,steel,.05,.81,0,.2,.11,.09,.02)
      for(const z of [-.028,.028])rod(p,steel,-.04,.82,-.17,.7,.022,z)
    }else if(i===2){
      cyl(p,black,0,.82,0,.11,.34,.11,22).rotation.z=PI/2
    }else{
      box(p,oak,0,.83,0,.34,.2,.17,.035)
      for(const x of [-.155,.155])box(p,brown,x,.83,0,.035,.205,.175,.01)
    }
  },
  'g-measure'(p,i){
    if(i===0){ // tape measure
      box(p,yellow,0,.16,0,.3,.3,.12,.07)
      cyl(p,dark,0,.16,.065,.085,.02,.085,20).rotation.x=PI/2
      cyl(p,silver,0,.16,.078,.035,.02,.035,16).rotation.x=PI/2
      box(p,silver,.17,.03,0,.09,.025,.07)
    }else if(i===1){ // steel ruler
      box(p,silver,0,.45,0,.11,.9,.02,.005)
      for(let k=0;k<17;k++)box(p,dark,-.055+(k%4?.018:.028),.06+k*.048,.012,k%4?.036:.056,.008,.004)
    }else if(i===2){ // spirit level
      box(p,yellow,0,.46,0,.15,.92,.09,.02)
      for(const y of [.15,.46,.77]){
        box(p,dark,0,y,.048,.1,.11,.006)
        cyl(p,'#9be05c',0,y,.052,.028,.08,.028,10).rotation.z=y===.46?PI/2:0
      }
      for(const y of [.012,.908])box(p,dark,0,y,0,.155,.025,.095)
    }else if(i===3){ // try square
      box(p,brown,-.11,.32,0,.1,.64,.07,.015)
      box(p,silver,.04,.6,0,.34,.075,.022,.004)
    }else{ // caliper
      box(p,silver,0,.42,0,.075,.84,.025,.006)
      for(const [y,w] of [[.8,.22],[.52,.22]]){
        box(p,steel,-.07,y,0,w,.06,.03,.006)
        box(p,steel,-.16,y-.06,0,.045,.14,.03,.01)
      }
      box(p,dark,0,.49,.022,.12,.13,.02,.01)
    }
  },
  'g-saw'(p,i){
    if(i===0){ // wood saw
      const shape=new T.Shape()
      shape.moveTo(-.11,0);shape.lineTo(.02,0);shape.lineTo(.11,.66);shape.lineTo(-.11,.66)
      const blade=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.016,bevelEnabled:false}),new T.MeshStandardMaterial({color:silver,roughness:.4}))
      p.add(blade)
      for(let k=0;k<13;k++)box(p,steel,-.115,.04+k*.048,.008,.03,.03,.016).rotation.z=PI/4
      box(p,wood,0,.79,0,.27,.27,.075,.06)
      box(p,brown,0,.79,.042,.12,.1,.01,.004)
    }else if(i===1){ // hacksaw with a blue frame
      box(p,blue,.1,.45,0,.055,.66,.04,.015)
      for(const y of [.1,.76])box(p,blue,0,y,0,.24,.055,.04,.015)
      box(p,silver,-.1,.43,0,.035,.66,.012)
      box(p,dark,.03,.86,0,.09,.2,.06,.03)
    }else if(i===2){ // two files
      for(const [x,round] of [[-.06,false],[.07,true]]){
        if(round)cyl(p,steel,x,.3,0,.016,.56,.026,10)
        else box(p,steel,x,.3,0,.07,.56,.022,.008)
        cyl(p,red,x,.67,0,.042,.2,.032,12)
      }
    }else if(i===3){ // paint brush
      box(p,'#e8cf9a',0,.12,0,.24,.22,.055,.02)
      bristles(p,cream,0,.02,0,.22,.07,.05,9)
      box(p,silver,0,.27,0,.25,.09,.065,.008)
      cyl(p,red,0,.53,0,.035,.44,.06,12)
    }else{ // wire brush
      box(p,oak,0,.36,0,.09,.72,.05,.025)
      for(let k=0;k<9;k++)for(const x of [-.028,.028])box(p,steel,x,.4+k*.035,.048,.02,.018,.05)
    }
  },
  'g-fastener'(p,i){
    heap(i===4?11:14,(x,z,k,a)=>{
      if(i===0){ // bolts
        cyl(p,silver,x,.035+k%3*.012,z,.014,.13,.014,8).rotation.z=PI/2
        cyl(p,steel,x+.075,.035+k%3*.012,z,.032,.03,.032,6).rotation.z=PI/2
      }else if(i===1){ // nuts
        cyl(p,steel,x,.025+k%3*.02,z,.038,.03,.038,6)
        cyl(p,dark,x,.043+k%3*.02,z,.016,.008,.016,10)
      }else if(i===2)ring(p,silver,x,.015+k%4*.014,z,.033,.01).rotation.x=PI/2
      else if(i===3){ // black screws
        rod(p,black,x-.05,.03+k%3*.012,x+.05,.03+k%3*.012,.01,z,6)
        cyl(p,black,x+.055,.03+k%3*.012,z,.024,.014,.012,10).rotation.z=-PI/2
      }else if(i===4){ // long nails
        const y=.015+k*.008
        cyl(p,silver,x*.5,y,z,.008,.3,.008,6).rotation.set(0,a*.15,PI/2)
        cyl(p,silver,x*.5+.15,y,z,.022,.01,.022,10).rotation.z=PI/2
      }else if(i===5){ // wall plugs
        cyl(p,k%2?red:orange,x,.028+k%3*.016,z,.022,.13,.03,10).rotation.set(0,a,PI/2)
      }else if(i===6){ // golden screws
        cyl(p,brass,x,.028+k%3*.014,z,.005,.11,.018,8).rotation.set(0,a,PI/2)
        ball(p,brass,x+Math.cos(a)*-.055,.028+k%3*.014,z+Math.sin(a)*.055,.02)
      }else{ // cotter pins
        const g=group(p,x,.012+k%4*.012,z)
        g.rotation.y=a
        for(const s of [-.012,.012])box(g,steel,0,0,s,.11,.01,.008)
        ring(g,steel,.07,0,0,.022,.006).rotation.x=PI/2
      }
    })
  },
  'g-socket'(p,i){
    if(i<4){ // pairs of sockets, clearly of four sizes
      const r=.04+i*.02,h=.09+i*.035
      for(const s of [-1,1]){
        cyl(p,silver,s*(r+.012),h/2,0,r,h,r,18)
        cyl(p,dark,s*(r+.012),h+.003,0,r*.55,.008,r*.55,6)
        cyl(p,steel,s*(r+.012),h*.45,0,r*1.04,h*.14,r*1.04,18)
      }
    }else if(i===4){ // ratchet
      box(p,red,0,.16,0,.085,.3,.055,.03)
      box(p,silver,0,.39,0,.05,.18,.035,.012)
      cyl(p,silver,0,.52,0,.085,.05,.085,20).rotation.x=PI/2
      box(p,dark,0,.52,.04,.045,.045,.035,.006)
    }else if(i===5){ // short and long extensions
      for(const [x,h] of [[-.07,.22],[.07,.44]]){
        cyl(p,silver,x,h/2,0,.022,h,.022,12)
        cyl(p,steel,x,.035,0,.038,.07,.038,12)
        box(p,steel,x,h+.02,0,.038,.05,.038,.006)
      }
    }else if(i===6){ // universal joint
      cyl(p,silver,0,.06,0,.055,.12,.055,16)
      ball(p,dark,0,.15,0,.04)
      for(const s of [-1,1])box(p,silver,s*.038,.16,0,.02,.09,.05,.008)
      cyl(p,silver,0,.24,0,.048,.1,.048,16)
      box(p,steel,0,.31,0,.038,.05,.038,.006)
    }else{ // hex keys
      for(let k=0;k<6;k++){
        const x=-.13+k*.052,h=.22+k*.04
        // Bright steel, to show on the black foam.
        box(p,silver,x,h/2,0,.018,h,.018,.004)
        box(p,silver,x+.024,h,0,.065,.018,.018,.004)
      }
    }
  },
  'g-supply'(p,i){
    if(i===0)for(const [k,c] of [black,blue,red].entries()){
      ring(p,c,(k-1)*.03,.04+k*.07,(k-1)*.02,.095,.034).rotation.x=PI/2
    }else if(i===1||i===2){
      const c=i===1?'#e8d9a0':'#9aa4ad',r=i===1?.11:.12,t=i===1?.04:.055
      ring(p,c,0,r+t,0,r,t)
      ring(p,brown,0,r+t,0,r-t,.012)
    }else if(i===3){ // zip ties
      for(let k=0;k<7;k++){
        const x=-.09+k*.03
        box(p,white,x,.015+(k%2)*.012,0,.018,.012,.36)
        box(p,white,x,.02+(k%2)*.012,.18,.034,.03,.036,.006)
      }
      box(p,red,0,.035,-.04,.23,.035,.05,.008)
    }else if(i===4){ // sandpaper
      for(let k=0;k<4;k++)box(p,k%2?'#b98552':'#c99b6b',k*.012-.018,.012+k*.018,k*.008,.3,.014,.24).rotation.y=k*.06
      box(p,blue,0,.082,0,.1,.006,.25)
    }else if(i===5){ // boxed blades
      box(p,yellow,0,.06,0,.27,.11,.16,.012)
      box(p,black,0,.117,0,.2,.008,.09)
      for(const x of [-.06,0,.06])box(p,silver,x,.124,0,.04,.006,.07).rotation.y=.3
    }else{ // glue
      cyl(p,white,0,.13,0,.07,.26,.075,16)
      cyl(p,green,0,.15,0,.077,.1,.077,16)
      cyl(p,orange,0,.3,0,.018,.09,.055,12)
    }
  },
  'g-power'(p,i){
    const c=[green,yellow,blue,orange,'#3d9c9a'][i]
    if(i<2){ // drill and screwdriver
      cyl(p,c,0,.38,0,.11-i*.01,.34,.1-i*.01,20).rotation.z=PI/2
      cyl(p,black,-.19,.38,0,.085,.07,.085,18).rotation.z=PI/2
      cyl(p,silver,.23,.38,0,.05,.12,.07,16).rotation.z=-PI/2
      cyl(p,steel,.33,.38,0,.016,.1,.016,8).rotation.z=PI/2
      box(p,c,-.05,.22,0,.1,.24,.09,.035).rotation.z=.2
      box(p,black,-.085,.19,0,.075,.18,.095,.03).rotation.z=.2
      box(p,black,-.09,.06,0,.2,.12,.15,.03)
      box(p,red,.02,.27,0,.035,.07,.04,.01)
      for(let k=0;k<3;k++)box(p,black,-.1+k*.05,.42,.095,.02,.09,.03,.006)
    }else if(i===2){ // angle grinder
      cyl(p,c,-.06,.15,0,.09,.4,.09,20).rotation.z=PI/2
      cyl(p,black,-.29,.15,0,.072,.09,.072,18).rotation.z=PI/2
      box(p,steel,.18,.15,0,.13,.17,.17,.04)
      cyl(p,dark,.18,.035,0,.17,.025,.17,28)
      cyl(p,silver,.18,.015,0,.045,.03,.045,14)
      cyl(p,black,.18,.29,0,.03,.14,.03,12)
      for(let k=0;k<3;k++)box(p,black,-.14+k*.05,.15,.088,.02,.09,.012)
    }else if(i===3){ // jigsaw
      box(p,c,0,.23,0,.38,.17,.13,.065)
      box(p,c,.11,.13,0,.14,.15,.12,.035)
      ring(p,black,-.07,.34,0,.09,.026)
      box(p,silver,.03,.035,0,.46,.03,.19,.008)
      box(p,steel,.19,-.0,0,.025,.09,.012)
      box(p,red,-.09,.34,0,.04,.05,.045,.01)
    }else{ // sander
      box(p,c,0,.17,0,.32,.15,.24,.06)
      cyl(p,black,0,.29,0,.085,.1,.085,18)
      ball(p,black,0,.35,0,.095,.04,.095)
      box(p,black,0,.055,0,.36,.07,.27,.02)
      box(p,'#e8cf9a',0,.012,0,.37,.022,.28,.006)
      cyl(p,white,-.19,.19,0,.035,.1,.035,12).rotation.z=PI/2
    }
  },
  'g-bits'(p,i){
    if(i===0){ // drill bits in a box
      box(p,red,0,.05,0,.4,.1,.19,.02)
      for(let k=0;k<8;k++){
        const x=-.155+k*.044,h=.09+k*.022
        cyl(p,k%2?silver:dark,x,.1+h/2,0,.008+k*.0012,h,.008+k*.0012,8)
      }
    }else if(i===1){ // a clear case of screwdriver bits
      box(p,dark,0,.025,0,.34,.05,.22,.01)
      for(let k=0;k<12;k++)cyl(p,k%3?silver:brass,-.12+(k%6)*.048,.085,k<6?-.05:.05,.015,.08,.015,6)
      box(p,glassy('#bfe3ff',.35),0,.095,0,.34,.1,.22,.015)
    }else if(i===2){ // box of attachments
      box(p,blue,0,.08,0,.36,.15,.24,.025)
      box(p,yellow,0,.16,0,.38,.025,.26,.008)
      box(p,silver,0,.08,.123,.08,.05,.01)
      cyl(p,silver,-.08,.2,0,.045,.06,.045,14)
      cyl(p,dark,.07,.2,0,.06,.05,.06,18)
    }else{ // tool case
      box(p,blue,0,.17,0,.52,.32,.2,.04)
      box(p,dark,0,.2,.103,.53,.025,.01)
      for(const x of [-.16,.16])box(p,silver,x,.2,.11,.06,.09,.02,.006)
      ring(p,black,0,.33,0,.075,.022)
    }
  },
  'g-battery'(p,i){
    if(i===0)for(const s of [-1,1]){
      box(p,black,s*.11,.1,0,.18,.19,.2,.03)
      box(p,green,s*.11,.23,0,.13,.08,.14,.02)
      box(p,brass,s*.11,.28,0,.06,.025,.08,.006)
      box(p,green,s*.11,.1,.103,.1,.06,.008)
    }else if(i===1){ // charger
      box(p,black,0,.07,0,.4,.13,.24,.035)
      box(p,green,-.07,.17,0,.17,.09,.16,.025)
      ball(p,'#7dff8a',.12,.14,.06,.018)
      ball(p,red,.12,.14,0,.018)
      rod(p,black,.19,.06,.26,.02,.012)
    }else if(i===2){ // car battery
      box(p,dark,0,.17,0,.44,.32,.24,.03)
      box(p,black,0,.34,0,.45,.04,.25,.01)
      for(const [x,c] of [[-.14,red],[.14,blue]]){
        cyl(p,steel,x,.39,0,.03,.06,.03,12)
        box(p,c,x,.365,.065,.075,.015,.06)
      }
      box(p,yellow,0,.16,.123,.28,.14,.008)
    }else{ // cable reel
      for(const z of [-.09,.09])cyl(p,dark,0,.2,z,.2,.025,.2,28).rotation.x=PI/2
      cyl(p,orange,0,.2,0,.15,.15,.15,28).rotation.x=PI/2
      for(const z of [-.04,0,.04])ring(p,'#d06a20',0,.2,z,.15,.012)
      box(p,black,0,.425,0,.14,.04,.05,.015)
      cyl(p,white,0,.2,.11,.06,.02,.06,16).rotation.x=PI/2
    }
  },
  'g-fluid'(p,i){
    if(i===0)canister(p,brass,black)
    else if(i===1){
      canister(p,glassy('#f08aa8',.72),red,.32,.4)
      box(p,'#e76b90',0,.11,0,.27,.18,.13,.03)
    }else if(i===2){
      cyl(p,glassy('#8fd4f5',.62),0,.2,0,.13,.4,.14,20)
      cyl(p,glassy('#4fb4ea',.9),0,.11,0,.12,.2,.13,20)
      cyl(p,blue,0,.45,0,.05,.09,.07,14)
      box(p,white,0,.24,.135,.17,.13,.01,.004)
    }else if(i===3){
      box(p,white,0,.14,0,.18,.27,.11,.035)
      cyl(p,yellow,0,.31,0,.035,.07,.04,12)
      box(p,red,0,.14,.058,.12,.09,.008)
    }else{ // aerosol cans
      const c=i===4?blue:silver
      cyl(p,c,0,.2,0,.09,.4,.09,20)
      cyl(p,i===4?yellow:dark,0,.22,0,.093,.13,.093,20)
      cyl(p,steel,0,.42,0,.05,.04,.085,16)
      cyl(p,red,0,.46,0,.025,.05,.025,10)
      if(i===4)rod(p,red,.02,.47,.17,.47,.008)
    }
  },
  'g-part'(p,i){
    if(i===0){
      box(p,orange,0,.06,0,.46,.1,.3,.015)
      for(let k=0;k<13;k++)box(p,k%2?'#f3e3b3':'#e2cd93',-.18+k*.03,.125,0,.022,.04,.25,.005)
    }else if(i===1){
      cyl(p,dark,0,.13,0,.12,.25,.12,24)
      cyl(p,orange,0,.11,0,.124,.11,.124,24)
      cyl(p,silver,0,.27,0,.09,.03,.12,24)
      ring(p,black,0,.29,0,.055,.012).rotation.x=PI/2
    }else if(i===2){ // spark plugs in their box
      box(p,red,0,.055,0,.4,.11,.22,.015)
      for(let k=0;k<4;k++){
        const x=-.135+k*.09
        cyl(p,white,x,.18,0,.022,.11,.028,10)
        cyl(p,silver,x,.12,0,.032,.04,.032,6)
        cyl(p,steel,x,.25,0,.01,.05,.01,8)
      }
    }else if(i===3){ // alternator belt
      const loop=ring(p,black,0,.21,0,.19,.022)
      loop.scale.set(1.15,1,1.4)
      box(p,white,0,.21,.03,.12,.1,.01,.004)
    }else{ // bulbs and fuses
      box(p,'#e8ecef',0,.03,0,.36,.06,.24,.012)
      for(const x of [-.1,0,.1]){
        ball(p,glassy('#fff2b0',.75),x,.13,-.05,.035,.045,.035)
        cyl(p,silver,x,.08,-.05,.024,.05,.024,10)
      }
      for(const [k,c] of [red,blue,yellow,green,orange].entries())box(p,c,-.12+k*.06,.09,.06,.035,.06,.055,.008)
    }
  },
  'g-care'(p,i){
    if(i===0){ // shampoo, a big jug
      box(p,'#3f9fd8',0,.22,0,.27,.43,.18,.085)
      cyl(p,yellow,0,.48,0,.06,.09,.07,14)
      box(p,white,0,.2,.095,.19,.19,.01,.004)
    }else if(i===1)spray(p,glassy('#8fe0d0',.75),blue,.1,.34)
    else if(i===2){ // polish, a flat squeeze bottle
      box(p,'#8d5fc0',0,.2,0,.24,.38,.11,.055)
      cyl(p,white,0,.43,0,.028,.09,.075,14)
      box(p,yellow,0,.19,.06,.18,.12,.01,.004)
    }else if(i===3)spray(p,dark,red,.115,.3)
    else if(i===4){ // interior care, short and wide
      cyl(p,green,0,.12,0,.14,.23,.14,24)
      cyl(p,white,0,.12,0,.143,.09,.143,24)
      cyl(p,dark,0,.26,0,.1,.05,.11,20)
    }else{ // wax tin
      cyl(p,'#c9433a',0,.075,0,.17,.14,.17,28)
      cyl(p,brass,0,.155,0,.178,.03,.178,28)
      cyl(p,cream,0,.173,0,.09,.008,.09,24)
    }
  },
  'g-scrub'(p,i){
    if(i<2){ // sponges, the yellow one large and porous
      const c=i?'#4f9fe0':'#ffd447',w=i?.3:.38,h=i?.13:.17
      box(p,c,0,h/2,0,w,h,w*.6,.05)
      for(let k=0;k<12;k++)ball(p,i?'#3a7fc0':'#e0ab20',-w*.4+(k%4)*w*.27,h,-w*.18+Math.floor(k/4)*w*.18,.018,.006,.018)
    }else if(i===2){ // wheel brush, long handle
      // Short enough to stand under the shelf above.
      cyl(p,blue,0,.16,0,.03,.3,.035,12)
      cyl(p,dark,0,.42,0,.025,.24,.025,10)
      for(let k=0;k<18;k++){
        const a=k*2.4,y=.36+(k%9)*.022
        ball(p,black,Math.cos(a)*.055,y,Math.sin(a)*.055,.028,.016,.028)
      }
    }else if(i===3){ // body brush
      box(p,oak,0,.14,0,.36,.075,.13,.035)
      bristles(p,cream,0,.055,0,.34,.11,.11,11)
      box(p,brown,0,.2,0,.2,.05,.07,.025)
    }else if(i===4){ // squeegee
      box(p,black,0,.015,0,.38,.035,.03,.006)
      box(p,silver,0,.052,0,.36,.045,.055,.01)
      cyl(p,green,0,.3,0,.028,.44,.03,12)
      ball(p,green,0,.52,0,.04)
    }else{ // wash mitt
      box(p,'#e76b90',0,.19,0,.24,.3,.11,.09)
      box(p,'#e76b90',-.14,.17,0,.07,.16,.08,.035).rotation.z=.6
      for(let k=0;k<16;k++)ball(p,'#f49ab4',-.08+(k%4)*.053,.12+Math.floor(k/4)*.062,.055,.028)
      box(p,white,0,.04,0,.23,.08,.12,.025)
    }
  },
  'g-cloth'(p,i,hung){
    const c=['#63bdea','#ffd447','#f58fb0','#a9b3bb'][i],shade=['#4aa3d0','#e8b72c','#de7698','#8d98a1'][i]
    if(!hung){crumple(p,c,shade,.95);return}
    box(p,c,0,.24,0,.36,.48,.035,.015)
    box(p,shade,0,.475,.012,.37,.06,.06,.018)
    for(const x of [-.09,.08])box(p,shade,x,.21,.022,.03,.4,.012,.004)
  },
  'g-wash'(p,i){
    if(i===0){ // bucket
      cyl(p,'#4f9fd0',0,.2,0,.24,.4,.18,28)
      cyl(p,dark,0,.402,0,.215,.012,.215,28)
      ring(p,'#3b87b8',0,.4,0,.24,.022).rotation.x=PI/2
      ring(p,silver,0,.4,0,.25,.012)
    }else{ // coiled hose with a nozzle
      for(let k=0;k<4;k++)ring(p,k%2?green:'#3f8752',0,.28,(k-1.5)*.04,.24-k*.012,.028)
      rod(p,green,.22,.24,.3,.06,.028)
      cyl(p,orange,.31,.04,0,.05,.09,.038,12)
      box(p,dark,.36,.09,0,.08,.05,.05,.012)
    }
  },
  'g-wheel'(p){
    ring(p,rubber,0,.43,0,.32,.11)
    for(let k=0;k<22;k++){
      const a=k*PI/11
      box(p,black,Math.cos(a)*.42,.43+Math.sin(a)*.42,0,.04,.075,.17,.008).rotation.z=a
    }
    cyl(p,silver,0,.43,0,.23,.1,.23,32).rotation.x=PI/2
    for(let k=0;k<5;k++){
      const a=k*PI*.4+.3
      ball(p,dark,Math.cos(a)*.13,.43+Math.sin(a)*.13,.052,.045,.045,.012)
    }
    cyl(p,steel,0,.43,.06,.06,.03,.07,16).rotation.x=PI/2
  },
  'g-tyrekit'(p,i){
    if(i===0){ // pump with a gauge
      box(p,dark,0,.02,0,.34,.04,.15,.012)
      cyl(p,red,-.04,.28,0,.06,.48,.06,18)
      cyl(p,silver,-.04,.56,0,.016,.1,.016,8)
      cyl(p,black,-.04,.62,0,.026,.24,.026,10).rotation.z=PI/2
      cyl(p,silver,.08,.15,0,.075,.045,.075,20).rotation.x=PI/2
      cyl(p,white,.08,.15,.025,.058,.008,.058,20).rotation.x=PI/2
      box(p,red,.08,.165,.032,.008,.06,.004).rotation.z=-.6
      rod(p,black,.02,.06,.17,.3,.014)
    }else if(i===1){ // cross wheel wrench
      rod(p,silver,-.25,.29,.25,.29,.028)
      rod(p,silver,0,.03,0,.55,.028)
      for(const [x,y] of [[-.25,.29],[.25,.29],[0,.04],[0,.54]])ball(p,steel,x,y,0,.05)
    }else if(i===2)for(const s of [-1,1]){ // wheel chocks
      const shape=new T.Shape()
      shape.moveTo(0,0);shape.lineTo(.22,0);shape.lineTo(.04,.18);shape.lineTo(0,.18)
      const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:false}),new T.MeshStandardMaterial({color:yellow,roughness:.8}))
      // Turned round, not mirrored: baking a mirrored mesh shows it inside out.
      m.position.set(s*.03,0,-s*.09)
      if(s<0)m.rotation.y=PI
      p.add(m)
    }else if(i===3){ // compressor
      cyl(p,black,0,.15,0,.13,.4,.13,24).rotation.z=PI/2
      box(p,black,-.06,.33,0,.2,.14,.19,.035)
      for(let k=0;k<4;k++)box(p,steel,-.12+k*.04,.42,0,.015,.05,.17)
      cyl(p,silver,.14,.33,0,.065,.04,.065,20).rotation.x=PI/2
      cyl(p,white,.14,.33,.023,.05,.008,.05,20).rotation.x=PI/2
      for(const x of [-.15,.15])box(p,red,x,.025,0,.07,.05,.24,.012)
    }else if(i===4){ // jack
      box(p,dark,0,.025,0,.42,.05,.22,.012)
      rod(p,red,-.17,.05,0,.19,.028,0)
      rod(p,red,.17,.05,0,.19,.028,0)
      rod(p,red,-.14,.32,0,.19,.028,0)
      rod(p,red,.14,.32,0,.19,.028,0)
      box(p,red,0,.34,0,.3,.05,.18,.012)
      cyl(p,silver,.03,.19,0,.016,.46,.016,8).rotation.z=PI/2
      ring(p,silver,.29,.19,0,.04,.01)
    }else{ // tow rope
      for(let k=0;k<4;k++)ring(p,k%2?yellow:'#e0a520',0,.04+k*.045,0,.19-k*.008,.024).rotation.x=PI/2
      for(const s of [-1,1]){
        ring(p,silver,s*.2,.21,s*.04,.06,.016)
        box(p,red,s*.15,.19,s*.04,.07,.05,.05,.012)
      }
    }
  },
  'g-wear'(p,i,hung){
    if(i===0){ // overalls
      if(!hung){
        crumple(p,'#4273b4','#365f97',1.2)
        for(const s of [-1,1])box(p,'#4273b4',s*.14,.04,-.18,.12,.05,.34,.02).rotation.y=s*.5
        return
      }
      box(p,'#4273b4',0,.82,0,.27,.5,.09,.04)
      for(const s of [-1,1]){
        box(p,'#4273b4',s*.07,.31,0,.115,.6,.08,.035)
        box(p,black,s*.07,.035,0,.12,.07,.085,.02)
        box(p,'#365f97',s*.165,.83,0,.065,.46,.07,.03).rotation.z=s*.17
      }
      box(p,silver,0,.85,.05,.012,.38,.008)
      box(p,brown,0,.6,.01,.28,.055,.095,.012)
      box(p,'#365f97',-.06,.92,.05,.08,.08,.008)
    }else if(i===1){ // leather apron
      if(!hung){
        crumple(p,brown,'#6f4429',1)
        ring(p,'#6f4429',.14,.14,-.1,.1,.016).rotation.x=PI/2
        return
      }
      box(p,brown,0,.3,0,.32,.6,.045,.02)
      box(p,brown,0,.71,0,.21,.24,.042,.02)
      ring(p,'#6f4429',0,.86,0,.085,.014)
      box(p,'#6f4429',0,.34,.028,.24,.17,.012,.004)
    }else if(i<4){ // two pairs of gloves
      const c=i===2?red:yellow
      for(const x of [-.09,.09])glove(p,c,x)
    }else if(i===4){ // goggles and earmuffs
      ring(p,yellow,0,.27,0,.13,.022)
      for(const s of [-1,1]){
        cyl(p,red,s*.135,.21,0,.075,.07,.075,18).rotation.z=PI/2
        cyl(p,black,s*.098,.21,0,.06,.02,.06,18).rotation.z=PI/2
        box(p,glassy('#bfe6ff',.55),s*.058,.07,.02,.1,.08,.03,.012)
        box(p,dark,s*.058,.115,.02,.115,.018,.04,.006)
      }
      box(p,dark,0,.085,.02,.022,.022,.03)
    }else if(i===5){ // work boots
      for(const x of [-.1,.1]){
        box(p,dark,x,.028,.04,.16,.055,.32,.02)
        box(p,'#c98a3f',x,.1,.06,.15,.11,.27,.05)
        box(p,'#c98a3f',x,.22,-.03,.145,.22,.15,.045)
        box(p,brown,x,.335,-.03,.155,.04,.16,.012)
        for(const y of [.14,.19,.24])box(p,cream,x,y,.052,.09,.014,.012)
      }
    }else{ // cap
      ball(p,'#3d9c9a',0,.09,0,.19,.14,.19)
      cyl(p,'#3d9c9a',0,.055,0,.19,.09,.19,24)
      box(p,'#2f807e',0,.025,.21,.26,.03,.17,.015)
      ball(p,cream,0,.235,0,.026,.016,.026)
      cyl(p,cream,0,.11,.182,.055,.012,.055,18).rotation.x=PI/2
    }
  }
}
// Crumpled when loose, straight once hung up.
export const folds=(key,i)=>key==='g-cloth'||key==='g-wear'&&i<2
export function garageModel(p,key,i,hung=false){
  models[key](p,i,hung)
}
