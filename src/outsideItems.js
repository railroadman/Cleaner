// The things lying about the house: one model each, upright on its own origin and facing +z.
import {group,box,cyl,ball,ring,PI,cream} from './models.js'

const silver='#c3d0d8',steel='#8fa1ac',dark='#353f49',black='#2b3138',red='#e05546',yellow='#f2bb35'
const blue='#3f7fc4',green='#4f9d63',leaf='#76b257',orange='#ee8a38',white='#f7f4ec',pink='#e77ea0'
const wood='#b57747',oak='#e3ad6c',clay='#c8774a',straw='#e8c46a',brown='#8a5a3a',card='#c99c66'

// key, sign, titles, floor radius.
export const outsideGroups=[
  ['o-tools','Инвентарь',['Грабли','Лопата','Метла','Секатор','Садовый совок'],.34],
  ['o-hose','Шланг',['Садовый шланг'],.44],
  ['o-glove','Перчатки и фартуки',['Садовые перчатки','Садовый фартук','Соломенная шляпа','Наколенники'],.3],
  ['o-bags','Мешки и садовое',['Мешки для мусора','Удобрение','Пакет грунта','Запасная плитка','Моток верёвки','Колышки'],.3],
  ['o-pots','Горшки и семена',['Большой горшок','Средний горшок','Маленький горшок','Поддоны','Семена ромашек','Семена васильков','Лейка','Опрыскиватель'],.27],
  ['o-toys','Игрушки',['Мяч','Ведёрко','Детский совочек','Грузовичок','Скакалка','Летающая тарелка'],.27],
  ['o-trash','Мусор',['Старая газета','Картонная коробка','Пакет из-под сока','Фантики','Разбитый горшок','Дырявый башмак'],.27],
  ['o-plastic','Пластик и банки',['Бутылка воды','Бутылка лимонада','Банка от газировки','Консервная банка','Стаканчик','Пустая канистра'],.24],
  ['o-compost','Компост',['Сухая ветка','Охапка сорняков','Яблочные огрызки','Кучка листьев'],.34]
]

// A long handle with its working end at the bottom and a loop to hang it by.
function handle(g,h){
  cyl(g,oak,0,h/2+.08,0,.035,h-.16,.035,10)
  ring(g,dark,0,h,0,.05,.012)
}
function pot(g,r,h,color=clay){
  cyl(g,color,0,h/2,0,r,h,r*.72,20)
  ring(g,color,0,h,0,r,.025).rotation.x=PI/2
  cyl(g,'#6f4f34',0,h-.02,0,r*.9,.02,r*.9,20)
}
function packet(g,color,dot){
  box(g,cream,0,.2,0,.28,.4,.06,.02)
  box(g,color,0,.31,.033,.24,.1,.008)
  for(let k=0;k<5;k++)ball(g,dot,Math.cos(k*1.26)*.06,.14+Math.sin(k*1.26)*.06,.04,.035,.035,.012)
  ball(g,yellow,0,.14,.045,.03,.03,.012)
}
function bottle(g,color,cap,h){
  cyl(g,color,0,h*.34,0,.11,h*.68,.11,18)
  cyl(g,color,0,h*.76,0,.045,h*.16,.11,18)
  cyl(g,cap,0,h*.88,0,.052,h*.08,.052,14)
  cyl(g,white,0,h*.38,0,.114,h*.2,.114,18)
}

const models={
  'o-tools':[
    g=>{
      handle(g,1.5)
      box(g,dark,0,.11,0,.56,.07,.07,.02)
      for(let k=-3;k<=3;k++)cyl(g,dark,k*.084,.04,.03,.006,.11,.018,6)
    },
    g=>{handle(g,1.45);box(g,steel,0,.2,0,.32,.4,.05,.08);box(g,dark,0,.42,0,.09,.1,.07,.02)},
    g=>{
      handle(g,1.45)
      box(g,red,0,.34,0,.42,.1,.1,.03)
      for(let k=-5;k<=5;k++)box(g,straw,k*.038,.15,(k%2)*.02,.03,.3,.03).rotation.z=k*.025
    },
    g=>{
      for(const s of [-1,1]){
        box(g,red,s*.07,.2,0,.06,.38,.05,.02).rotation.z=s*.22
        box(g,silver,-s*.04,.5,0,.05,.26,.025,.01).rotation.z=s*.3
      }
      ball(g,dark,0,.39,.02,.035)
      ring(g,dark,0,.66,0,.04,.01)
    },
    g=>{
      cyl(g,green,0,.42,0,.045,.24,.05,12)
      cyl(g,steel,0,.27,0,.022,.08,.022,8)
      box(g,silver,0,.13,0,.18,.26,.04,.07)
      ring(g,dark,0,.57,0,.035,.01)
    }
  ],
  'o-hose':[g=>{
    for(let k=0;k<4;k++)ring(g,green,0,.05+k*.05,0,.34-k*.025,.042).rotation.x=PI/2
    cyl(g,orange,.34,.08,.12,.05,.2,.035,12).rotation.x=PI/2
  }],
  'o-glove':[
    g=>{
      for(const s of [-1,1]){
        box(g,leaf,s*.11,.2,0,.17,.3,.08,.04)
        box(g,yellow,s*.11,.03,0,.18,.08,.09,.02)
        for(let k=-1;k<=1;k++)box(g,leaf,s*.11+k*.05,.38,0,.045,.12,.06,.02)
      }
    },
    g=>{
      box(g,'#5f8f9c',0,.34,0,.46,.6,.05,.04)
      box(g,'#5f8f9c',0,.72,0,.24,.22,.05,.03)
      box(g,cream,0,.26,.03,.3,.18,.02,.01)
      ring(g,brown,0,.86,0,.07,.014)
    },
    g=>{
      cyl(g,straw,0,.05,0,.34,.035,.34,28)
      cyl(g,straw,0,.15,0,.15,.18,.19,24)
      cyl(g,red,0,.1,0,.195,.05,.195,24)
    },
    g=>{for(const s of [-1,1]){box(g,dark,s*.13,.14,0,.2,.28,.1,.07);box(g,orange,s*.13,.14,.06,.11,.17,.04,.02)}}
  ],
  'o-bags':[
    g=>{cyl(g,black,0,.13,0,.13,.42,.13,20).rotation.z=PI/2;cyl(g,yellow,0,.13,0,.134,.14,.134,20).rotation.z=PI/2},
    g=>{box(g,green,0,.24,0,.42,.48,.2,.07);box(g,cream,0,.25,.102,.3,.2,.008);ball(g,leaf,0,.25,.112,.07,.05,.01)},
    g=>{box(g,brown,0,.22,0,.46,.44,.24,.09);box(g,cream,0,.23,.122,.34,.16,.008);box(g,'#6f4f34',0,.23,.128,.2,.07,.006)},
    g=>{for(let k=0;k<3;k++)box(g,['#c9bfae','#bdb3a2','#d3cabb'][k],k*.015,.04+k*.075,-k*.012,.44,.07,.44,.015)},
    g=>{for(let k=0;k<4;k++)ring(g,straw,0,.05+k*.04,0,.17,.035).rotation.x=PI/2;cyl(g,wood,0,.11,0,.05,.22,.05,10)},
    g=>{for(let k=-2;k<=2;k++){box(g,oak,k*.08,.2,0,.05,.4,.05,.01);cyl(g,oak,k*.08,.02,0,.035,.04,.004,8)};box(g,red,0,.24,0,.44,.05,.07,.01)}
  ],
  'o-pots':[
    g=>pot(g,.22,.34),
    g=>pot(g,.17,.27,'#b96a42'),
    g=>pot(g,.12,.2,'#d68a5c'),
    g=>{for(let k=0;k<3;k++){cyl(g,clay,0,.03+k*.05,0,.2-k*.015,.035,.17-k*.015,22);ring(g,'#b96a42',0,.048+k*.05,0,.19-k*.015,.014).rotation.x=PI/2}},
    g=>packet(g,green,white),
    g=>packet(g,brown,blue),
    g=>{
      cyl(g,'#5aa9b8',0,.2,0,.17,.36,.17,22)
      cyl(g,'#5aa9b8',.25,.26,0,.028,.3,.045,10).rotation.z=-.95
      ball(g,yellow,.37,.35,0,.06,.06,.06)
      ring(g,dark,-.16,.25,0,.12,.022)
    },
    g=>{
      cyl(g,white,0,.17,0,.12,.34,.13,20)
      cyl(g,red,0,.38,0,.05,.09,.06,12)
      box(g,red,.05,.45,0,.18,.06,.06,.02)
      box(g,red,0,.38,0,.03,.14,.03,.01)
    }
  ],
  'o-toys':[
    g=>{ball(g,red,0,.2,0,.2);ring(g,white,0,.2,0,.198,.022);ring(g,yellow,0,.2,0,.198,.022).rotation.y=PI/2},
    g=>{cyl(g,blue,0,.16,0,.19,.32,.13,22);ring(g,yellow,0,.32,0,.19,.018).rotation.x=PI/2;ring(g,yellow,0,.33,0,.18,.012)},
    g=>{cyl(g,pink,0,.3,0,.035,.26,.035,10);box(g,pink,0,.09,0,.18,.18,.04,.06);box(g,pink,0,.45,0,.12,.05,.05,.02)},
    g=>{
      box(g,yellow,-.07,.2,0,.3,.17,.24,.03)
      box(g,red,.17,.23,0,.17,.24,.25,.04)
      box(g,'#bfe4f2',.262,.27,0,.012,.09,.18)
      for(const x of [-.15,.15])for(const z of [-.13,.13])cyl(g,black,x,.08,z,.08,.06,.08,14).rotation.x=PI/2
    },
    g=>{
      for(let k=0;k<3;k++)ring(g,orange,0,.04+k*.035,0,.17,.02).rotation.x=PI/2
      for(const s of [-1,1])cyl(g,blue,s*.17,.1,.08,.035,.2,.035,10).rotation.x=PI/2
    },
    g=>{cyl(g,'#8f7ad6',0,.05,0,.2,.07,.24,26);ring(g,cream,0,.09,0,.12,.016).rotation.x=PI/2}
  ],
  'o-trash':[
    g=>{for(let k=0;k<3;k++)box(g,k?'#d8d5cc':white,k*.02,.02+k*.025,-k*.015,.42,.022,.3,.004).rotation.y=k*.12;box(g,dark,0,.083,-.07,.28,.004,.05)},
    g=>{box(g,card,0,.16,0,.42,.32,.32,.02);box(g,'#a87f4f',0,.325,0,.1,.012,.33);box(g,card,.14,.36,0,.22,.02,.3).rotation.z=.5},
    g=>{box(g,orange,0,.18,0,.18,.36,.18,.02);box(g,white,0,.38,0,.18,.07,.1,.02);cyl(g,red,.04,.45,0,.014,.12,.014,8).rotation.z=-.4},
    g=>{for(let k=0;k<6;k++){const x=Math.cos(k*2.2)*.14,z=Math.sin(k*3.1)*.12;ball(g,[pink,blue,yellow,silver][k%4],x,.035,z,.065,.035,.05)}},
    g=>{for(let k=0;k<5;k++){const b=box(g,clay,Math.cos(k*1.4)*.13,.05,Math.sin(k*1.4)*.13,.16,.035,.13,.01);b.rotation.set(Math.sin(k)*.5,k,Math.cos(k)*.4)};cyl(g,clay,0,.07,0,.08,.12,.06,14)},
    g=>{box(g,brown,-.03,.08,0,.34,.14,.18,.06);box(g,brown,-.11,.2,0,.17,.2,.17,.06);box(g,dark,-.02,.018,0,.38,.035,.2,.015);ball(g,black,.09,.155,.02,.035,.008,.03)}
  ],
  'o-plastic':[
    g=>bottle(g,'#bfe4f2',blue,.55),
    g=>bottle(g,'#8fd06a',yellow,.6),
    g=>{cyl(g,red,0,.14,0,.1,.28,.1,20);cyl(g,silver,0,.285,0,.085,.014,.085,20);ball(g,white,0,.14,.1,.05,.07,.012)},
    g=>{cyl(g,silver,0,.13,0,.12,.26,.12,20);cyl(g,green,0,.13,0,.123,.15,.123,20);box(g,silver,.06,.29,0,.13,.012,.12,.004).rotation.z=.5},
    g=>{cyl(g,white,0,.14,0,.11,.28,.075,18);ring(g,red,0,.28,0,.11,.012).rotation.x=PI/2;cyl(g,pink,.03,.34,0,.012,.2,.012,8).rotation.z=-.3},
    g=>{box(g,'#f0d9a0',0,.2,0,.3,.4,.2,.05);cyl(g,red,.08,.43,0,.045,.07,.045,12);ring(g,'#d9c084',-.05,.43,0,.06,.018)}
  ],
  'o-compost':[
    g=>{
      cyl(g,brown,0,.05,0,.04,.66,.025,8).rotation.z=PI/2
      for(const [x,a] of [[-.14,.8],[.06,-.9],[.2,.6]])cyl(g,brown,x,.09,a*.05,.012,.2,.02,6).rotation.set(a,0,.7)
    },
    g=>{for(let k=0;k<16;k++){const a=k*2.4,r=.03+.1*(k%3)/2;cyl(g,k%2?leaf:green,Math.cos(a)*r,.13,Math.sin(a)*r,.004,.28,.022,5).rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6)}},
    g=>{for(let k=0;k<3;k++){const x=(k-1)*.15,z=Math.sin(k*2)*.08;cyl(g,cream,x,.09,z,.035,.1,.035,10);for(const y of [.035,.145])ball(g,k%2?leaf:red,x,y,z,.065,.035,.065)}},
    g=>{for(let k=0;k<22;k++){const a=k*2.39,r=.02+.011*k;ball(g,['#d98a2b','#b9552f','#c9a93a','#7d9b3f'][k%4],Math.cos(a)*r,.03+.16*(1-k/22),Math.sin(a)*r,.09,.018,.06).rotation.y=a}}
  ]
}
export function outsideModel(g,key,i){
  models[key][i](g)
}
