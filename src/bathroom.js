// The bathroom: seventy things that belong on shelves, hooks, racks and the bath.
import * as T from 'three'
import {group,box,cyl,ball,ring,label,shadow,dial,types,PI,add,cream} from './models.js'

const teal='#4aa9b5',white='#fbf8fb',steel='#a9c2ca',ink='#33424f'
// Soft pastels for the room itself.
const lilac='#c3bbec',lavender='#a99fdc',blush='#f3cdc4',birch='#f2d3bd',rose='#d8937f',sage='#8cc7a6'
// key, sign, titles, floor radius, half height, then how a full shelf is laid out:
// columns, step across, step down.
export const bathGroups=[
  ['shampoo','Шампуни',['Яблочный шампунь','Медовый шампунь','Детский шампунь','Мятный шампунь','Кокосовый шампунь','Бальзам для волос'],.22,.26,6,.33,0],
  ['gel','Гели',['Гель для душа «Океан»','Гель для душа «Лаванда»','Гель для душа «Манго»','Пена для ванны','Гель для умывания','Жидкое мыло'],.22,.23,6,.33,0],
  ['sponge','Мочалки',['Жёлтая мочалка','Розовая мочалка','Голубая мочалка','Зелёная мочалка','Сиреневая мочалка'],.22,.14,5,.39,0],
  ['spray','Лаки для волос',['Лак сильной фиксации','Лак для объёма','Мусс для волос','Спрей-термозащита'],.2,.27,4,.42,0],
  ['soap','Мыло',['Лимонное мыло','Клубничное мыло','Оливковое мыло','Детское мыло','Лавандовое мыло'],.19,.08,5,.39,0],
  ['bubbles','Мыльные пузыри',['Красные пузыри','Жёлтые пузыри','Зелёные пузыри','Синие пузыри'],.19,.22,4,.36,0],
  ['brush','Зубные щётки',['Папина щётка','Мамина щётка','Щётка дочки','Щётка сына','Бабушкина щётка','Дедушкина щётка'],.2,.25,6,.25,0],
  ['paste','Зубная паста',['Мятная паста','Детская паста','Отбеливающая паста'],.22,.1,3,.56,0],
  ['cream','Зеркальный шкафчик',['Крем для лица','Крем для рук','Детский крем','Крем от солнца','Ночная маска'],.19,.11,3,.54,.62],
  ['device','Приборы для ухода',['Фен','Расчёска','Щётка для волос','Электробритва','Плойка','Зеркальце','Триммер'],.25,.13,4,.46,.66],
  ['towel','Полотенца',['Стопка белых полотенец','Свёрнутое голубое полотенце','Полотенце с бахромой','Вафельное полотенце','Салфетки для лица','Пляжное полотенце','Полотенце с ушками','Большие банные рулоны'],.3,.13,4,.76,.78],
  ['robe','Халаты',['Папин халат','Мамин халат','Халат дочки','Халат сына','Бабушкин халат'],.3,.55,5,.63,0],
  ['slippers','Тапочки',['Папины тапочки','Мамины тапочки','Тапочки дочки','Тапочки сына','Бабушкины тапочки','Дедушкины тапочки'],.27,.08,3,.48,.5]
]
const spots=[[-2.3,-1.4],[1.9,-1.6],[2.4,3.3],[-2.2,3.3],[.2,1.9]]
const hair=[[-.9,.2],[.5,-.2],[1.4,.9]]
export const bathFloor=(x,z)=>Math.abs(x)<1.7&&Math.abs(z-.4)<1.1?.055:0
export const bathFits=(x,z,r)=>x>-3.3+r&&x<4.9-r&&z>-2.65+r&&z<4.4-r&&!(x+r>4&&z+r>3.4)

const hues=['#e8635a','#f2b134','#58b76b','#4d8fd6','#a574c9','#ef8fb0','#3fb3b0','#ef8a3c']
const family=['#3f6fb5','#e5709a','#f6c443','#59b36a','#9a78c4','#c97b4a']

function bottle(p,color,cap,r,h){
  cyl(p,color,0,h/2,0,r,h,r,20)
  ball(p,color,0,h,0,r,r*.4,r)
  cyl(p,cap,0,h+r*.55,0,r*.45,r*.7,r*.5,16)
  cyl(p,white,0,h*.45,0,r*1.02,h*.34,r*1.02,20)
}
const models={
  shampoo:(p,i)=>bottle(p,hues[i],i%2?white:ink,.13,.36),
  gel:(p,i)=>{
    box(p,hues[(i+3)%8],0,.19,0,.25,.38,.15,.07)
    box(p,white,0,.2,.078,.17,.16,.012)
    cyl(p,ink,0,.41,0,.055,.07,.065,14)
    if(i>3){box(p,ink,.05,.46,0,.14,.035,.05,.012);cyl(p,steel,0,.45,0,.018,.06,.018,8)}
  },
  sponge:(p,i)=>{
    const c=hues[[1,5,3,2,4][i]]
    ball(p,c,0,.13,0,.17,.12,.17)
    for(let k=0;k<14;k++){
      const a=k*2.4,h=(k%5-2)*.04
      ball(p,c,Math.cos(a)*.13,.13+h,Math.sin(a)*.13,.065)
    }
    ring(p,white,0,.27,0,.06,.013)
  },
  spray:(p,i)=>{
    const c=['#c23f6c','#7a5bc2','#2f9e9a','#d97b29'][i]
    cyl(p,c,0,.21,0,.11,.42,.11,22)
    cyl(p,steel,0,.44,0,.09,.04,.11,22)
    cyl(p,white,0,.5,0,.06,.08,.07,16)
    box(p,ink,.05,.53,0,.07,.03,.04,.01)
    box(p,cream,0,.22,.108,.13,.2,.012)
  },
  soap:(p,i)=>{
    const c=['#ffd84d','#f0647a','#9bbf4d','#bfe4f5','#b79be0'][i]
    box(p,c,0,.07,0,.32,.13,.21,.06)
    box(p,white,0,.138,0,.16,.008,.09,.004)
    for(const [x,z,r] of [[-.11,.08,.035],[-.06,.11,.022],[.13,-.07,.028]])ball(p,white,x,.14,z,r)
  },
  bubbles:(p,i)=>{
    const c=hues[[0,1,2,3][i]]
    cyl(p,c,0,.14,0,.1,.28,.11,20)
    cyl(p,white,0,.31,0,.075,.07,.075,18)
    ring(p,c,0,.43,0,.062,.014)
    for(const [x,y,r] of [[.13,.4,.05],[.17,.52,.032],[.07,.55,.022]])ball(p,'#d8f4ff',x,y,0,r)
  },
  brush:(p,i)=>{
    const c=family[i]
    cyl(p,c,0,.19,0,.028,.38,.036,10)
    box(p,c,0,.43,0,.07,.13,.04,.02)
    box(p,white,0,.44,.04,.055,.11,.05,.008)
    cyl(p,white,0,.14,0,.034,.07,.035,10)
  },
  paste:(p,i)=>{
    const c=['#3fb3b0','#ef8fb0','#4d8fd6'][i]
    box(p,white,0,.075,0,.36,.13,.14,.06)
    box(p,c,.01,.142,0,.24,.012,.1,.005)
    box(p,steel,-.2,.075,0,.05,.05,.16,.01)
    cyl(p,c,.22,.075,0,.05,.08,.06,12).rotation.z=PI/2
  },
  cream:(p,i)=>{
    const c=['#f6a5b8','#a8d8a0','#ffe08a','#f59a53','#8b86cf'][i]
    cyl(p,c,0,.08,0,.14,.15,.13,24)
    cyl(p,white,0,.19,0,.15,.07,.15,24)
    cyl(p,c,0,.228,0,.075,.012,.075,20)
  },
  device:(p,i)=>{
    if(i===0){ // hair dryer
      cyl(p,'#e8635a',.02,.19,0,.11,.32,.09,20).rotation.z=PI/2
      cyl(p,ink,.2,.19,0,.075,.07,.075,18).rotation.z=PI/2
      box(p,ink,-.05,.07,0,.085,.19,.08,.035).rotation.z=.2
    }else if(i===1){ // comb
      box(p,'#3fb3b0',0,.16,0,.44,.07,.045,.015)
      for(let k=0;k<13;k++)box(p,'#3fb3b0',-.19+k*.032,.08,0,.014,.11,.035,.004)
    }else if(i===2){ // hair brush
      ball(p,'#b5794a',0,.27,0,.12,.15,.06)
      for(let k=0;k<12;k++)ball(p,ink,(k%3-1)*.055,.2+Math.floor(k/3)*.047,.064,.016)
      cyl(p,'#b5794a',0,.07,0,.035,.16,.042,12)
    }else if(i===3){ // shaver
      box(p,'#47586b',0,.14,0,.17,.28,.11,.055)
      for(const x of [-.045,.045])cyl(p,steel,x,.3,0,.048,.05,.048,14)
      box(p,teal,0,.13,.058,.05,.09,.012)
    }else if(i===4){ // curling iron
      cyl(p,'#9a78c4',0,.11,0,.052,.22,.058,16)
      cyl(p,steel,0,.34,0,.038,.24,.04,16)
      cyl(p,ink,0,.48,0,.02,.05,.035,10)
      box(p,steel,.05,.34,0,.018,.22,.045,.006)
    }else if(i===5){ // hand mirror
      cyl(p,'#f2b134',0,.33,0,.15,.05,.15,28).rotation.x=PI/2
      cyl(p,'#cfeefa',0,.33,.028,.12,.012,.12,28).rotation.x=PI/2
      cyl(p,'#f2b134',0,.09,0,.028,.19,.036,12)
    }else{ // trimmer
      box(p,'#2f9e9a',0,.13,0,.11,.25,.085,.04)
      box(p,steel,0,.28,0,.1,.06,.035,.006)
      ball(p,white,0,.14,.048,.025)
    }
  },
  // Eight towels, each folded and finished its own way.
  towel:(p,i)=>{
    const c=['#fbfbf6','#7cc4e8','#f5a3bd','#ffd765','#9fdcc0','#ff9a7a','#bfa6e6','#4fa8b8'][i]
    const fold=(y,w,h,d,color=c)=>box(p,color,0,y,0,w,h,d,h*.45)
    if(i===0){ // a neat hotel stack with a band round it
      for(let k=0;k<3;k++)fold(.047+k*.086,.52-k*.02,.082,.36)
      box(p,'#d8b25a',0,.136,0,.1,.27,.38,.012)
    }else if(i===1){ // rolled up, showing the spiral
      cyl(p,c,0,.13,0,.13,.5,.13,28).rotation.z=PI/2
      for(const s of [-1,1])for(const r of [.09,.045])ring(p,white,s*.253,.13,0,r,.012).rotation.y=PI/2
      for(const x of [-.12,.12])ring(p,white,x,.13,0,.131,.012).rotation.y=PI/2
    }else if(i===2){ // folded in half with a fringe at both ends
      fold(.06,.46,.11,.34)
      fold(.155,.46,.08,.33)
      for(const s of [-1,1])for(let k=0;k<9;k++)box(p,white,s*.26,.03,-.14+k*.035,.075,.018,.016,.004)
    }else if(i===3){ // waffle weave
      fold(.07,.5,.13,.38)
      for(let x=0;x<7;x++)for(let z=0;z<5;z++)box(p,'#f0b93a',-.18+x*.06,.14,-.12+z*.06,.038,.016,.038,.006)
    }else if(i===4){ // a little pile of face cloths, each turned a bit
      for(let k=0;k<4;k++){
        const cloth=box(p,k%2?white:c,(k%2)*.02,.032+k*.058,0,.3,.056,.3,.022)
        cloth.rotation.y=(k-1.5)*.16
      }
    }else if(i===5){ // beach towel, broad stripes
      for(let k=0;k<5;k++)box(p,k%2?white:c,-.2+k*.1,.085,0,.1,.16,.36,.025)
    }else if(i===6){ // hooded baby towel with bunny ears
      fold(.06,.46,.11,.38)
      ball(p,c,0,.17,-.04,.15,.09,.14)
      for(const s of [-1,1]){
        ball(p,c,s*.075,.2,-.17,.045,.035,.13).rotation.y=s*.3
        ball(p,'#f7c6d8',s*.075,.228,-.17,.022,.012,.085).rotation.y=s*.3
        ball(p,ink,s*.05,.235,.055,.016)
      }
      ball(p,'#f08aa8',0,.215,.095,.022,.016,.016)
    }else{ // a large bath towel, rolled into two logs
      for(const z of [-.1,.1]){
        cyl(p,c,0,.1,z,.1,.54,.1,22).rotation.z=PI/2
        for(const s of [-1,1])ring(p,white,s*.273,.1,z,.055,.012).rotation.y=PI/2
      }
      box(p,cream,0,.11,0,.08,.23,.43,.02)
    }
  },
  robe:(p,i)=>{
    const c=family[i],s=i===2||i===3?.86:1,g=group(p,0,0,0)
    g.scale.set(s,s,1)
    cyl(g,c,0,.4,0,.19,.8,.3,18).scale.z=.45
    box(g,c,0,.86,0,.4,.2,.15,.07)
    for(const x of [-1,1]){
      cyl(g,c,x*.25,.68,0,.065,.5,.08,12).rotation.z=x*.24
      box(g,white,x*.055,.82,.082,.055,.34,.02,.008).rotation.z=x*.3
      box(g,white,x*.11,.3,.125,.11,.1,.012,.004)
    }
    box(g,white,0,.55,.1,.34,.07,.06,.02)
    ring(g,steel,0,1.04,0,.055,.012)
  },
  slippers:(p,i)=>{
    const c=family[i],s=i===2||i===3?.82:1,g=group(p,0,0,0)
    g.scale.setScalar(s)
    for(const x of [-.11,.11]){
      box(g,c,x,.035,0,.18,.07,.4,.07)
      box(g,white,x,.075,-.02,.14,.012,.3,.006)
      ball(g,c,x,.09,.09,.095,.065,.1)
      ball(g,white,x,.155,.09,.028)
    }
  }
}

function plant(p,x,y,z,s,pot){
  const g=group(p,x,y,z)
  g.scale.setScalar(s)
  cyl(g,pot,0,.18,0,.24,.36,.18,18)
  for(let i=0;i<7;i++){
    const a=i*2.4,leaf=ball(g,i%2?sage:'#6fb394',Math.cos(a)*.14,.52+(i%3)*.11,Math.sin(a)*.14,.1,.25,.13)
    leaf.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6)
  }
}
function furniture(ctx){
  const {scene,zone,slots,doors,lighting,stain}=ctx
  const rows=Object.fromEntries(bathGroups.map(row=>[row[0],row]))
  const sign=['#fff7f4','#6d5a96']
  // A drop zone with its sign along the lower edge. Things stand on the zone's floor.
  function bay(p,key,x,y,z,w,h,d=.4){
    zone(p,key,x,y+h/2,z,w,h,d)
    const name=rows[key][1]
    slots.at(-1).tag=label(p,name,x,y-.12,z+d/2+.07,Math.min(w-.05,.55+name.length*.095),.25,...sign)
  }
  const rear=group(scene,0,0,-4.4)
  // Open shelving: a back panel, two sides and a board for each row.
  function rack(p,x,width,levels,top,depth=.72){
    box(p,lilac,x,top/2,.06,width,top,.09,.03)
    for(const s of [-1,1])box(p,white,x+s*(width/2-.05),top/2,depth/2,.1,top,depth,.045)
    for(const y of [...levels,top])box(p,birch,x,y-.05,depth/2+.02,width,.1,depth+.06,.045)
    shadow(p,x,.008,depth*.8,width*1.2,depth*2.1)
  }
  rack(rear,-3.92,2.34,[.42,1.46,2.5],3.56)
  bay(rear,'shampoo',-3.92,2.5,.5,2.14,.72)
  bay(rear,'gel',-3.92,1.46,.5,2.14,.72)
  bay(rear,'sponge',-3.92,.42,.5,2.14,.72)

  // Vanity: an open shelf for toothbrushes below, a wide deep basin on top.
  box(rear,birch,-1.35,.66,.27,2.3,1.24,.54,.08)
  for(const s of [-1,1])box(rear,birch,-1.35+s*1.08,.66,.66,.14,1.24,.5,.05)
  box(rear,blush,-1.35,.17,.66,2.2,.1,.54,.035)
  box(rear,white,-1.35,1.34,.5,2.5,.16,1.1,.07)
  box(rear,white,-1.35,1.56,.56,1.66,.3,.92,.14)
  box(rear,'#cfd9fb',-1.35,1.7,.57,1.42,.05,.7,.025)
  cyl(rear,rose,-1.35,1.73,.57,.07,.02,.07,18)
  cyl(rear,rose,-1.35,1.72,.08,.05,.62,.065,14)
  box(rear,rose,-1.35,2.0,.24,.1,.09,.4,.035)
  cyl(rear,rose,-1.35,1.94,.42,.045,.08,.05,12)
  for(const s of [-1,1]){
    cyl(rear,rose,-1.35+s*.36,1.54,.08,.055,.24,.07,12)
    box(rear,rose,-1.35+s*.36,1.69,.08,.2,.045,.055,.018)
  }
  shadow(rear,-1.35,.008,.75,2.8,1.8)
  bay(rear,'brush',-1.35,.22,.74,1.94,.82,.24)
  // Toothpaste sits on a little ledge under the mirror.
  box(rear,birch,-1.35,2.08,.2,2.0,.08,.34,.035)
  bay(rear,'paste',-1.35,2.12,.22,1.86,.22,.3)

  // The big mirror is the door of the cabinet behind it.
  box(rear,lilac,-1.35,3.28,.07,2.28,1.84,.1,.05)
  for(const s of [-1,1])box(rear,white,-1.35+s*1.1,3.28,.22,.1,1.84,.42,.04)
  for(const y of [2.4,3.27,4.2])box(rear,birch,-1.35,y,.24,2.3,.08,.46,.03)
  zone(rear,'cream',-1.35,3.3,.4,2.04,1.68,.2)
  lighting.wardrobeLabel=slots.at(-1).tag=label(rear,'Крема за зеркалом',-1.35,4.46,.5,1.86,.28,...sign)
  const door=group(rear,-2.51,3.3,.52)
  box(door,birch,1.16,0,0,2.32,1.86,.09,.1)
  box(door,'#cfe6f8',1.16,0,.055,2.08,1.62,.02,.008)
  for(const [x,h] of [[.55,1.05],[.8,.6]])box(door,white,x,.18,.07,.07,h,.006,.003).rotation.z=-.6
  ball(door,rose,2.2,-.1,.11,.065)
  doors.push({p:door,s:-1,width:2.32,height:1.86})
  stain(2,door,.66,.22,.085,.62,true)
  stain(2,door,1.66,-.32,.085,.62,true)

  rack(rear,1.14,2.16,[.42,1.46,2.5],3.3)
  bay(rear,'spray',1.14,2.5,.5,1.94,.66)
  bay(rear,'soap',1.14,1.46,.5,1.94,.62)
  bay(rear,'bubbles',1.14,.42,.5,1.94,.66)

  rack(rear,3.8,2.5,[.5,1.16,2.3],3.3)
  bay(rear,'device',3.8,1.16,.5,2.3,1.02)

  // Left wall, turned to face the room. Local x runs toward the back of the room.
  const side=group(scene,-5.3,0,0)
  side.rotation.y=PI/2
  rack(side,2.6,3.0,[.34,1.12],1.9,.62)
  bay(side,'towel',2.6,.34,.46,2.9,1.46,.5)
  // Robes hang from hooks above the towels.
  box(side,birch,2.6,3.55,.08,3.1,.16,.1,.04)
  for(let i=0;i<5;i++)ball(side,rose,2.6+(i-2)*.6,3.5,.2,.055)
  zone(side,'robe',2.6,2.86,.3,3.06,1.3,.3)
  slots.at(-1).tag=label(side,'Халаты',2.6,2.12,.55,1.1,.25,...sign)
  rack(side,-3.58,1.62,[.2,.72],1.3,.66)
  bay(side,'slippers',-3.58,.2,.5,1.56,1.02,.5)

  decorations(rear,side)
}
function decorations(rear,side){
  // Little frames and a clock along the top of the walls.
  for(const [x,y,w,h] of [[-4.55,4.12,.5,.42],[-3.85,4.2,.62,.55],[-3.1,4.06,.42,.42],[.55,4.05,.6,.46],[1.4,4.14,.44,.6]]){
    box(rear,lavender,x,y,.04,w,h,.09,.035)
    box(rear,white,x,y,.095,w-.16,h-.16,.02,.008)
  }
  // A working clock that shows the player's own time.
  dial(group(rear,3.3,4.02,.1),lavender,.4)
  // Rolled towels, a bottle and pots on top of the shelves.
  for(const x of [3.0,3.45])cyl(rear,white,x,3.5,.4,.2,.55,.2,20).rotation.x=PI/2
  plant(rear,4.55,3.3,.4,.75,lilac)
  plant(rear,.55,3.3,.38,.6,blush)
  // Potted plants in the front corner.
  plant(side.parent,4.85,0,4.0,1.05,white)
  plant(side.parent,4.4,0,4.12,.7,lilac)
}
// The bath along the left wall, with a shower, a curtain, a duck and foam.
function bath(scene){
  const p=group(scene,-4.37,0,.98)
  shadow(p,.1,.008,0,2.8,4.4,.42)
  // Wall tiles behind the bath.
  for(let i=0;i<8;i++)for(let j=0;j<5;j++)
    box(p,(i+j)%3?lilac:'#d4cdf5',-.9,1.02+j*.42,-1.47+i*.42,.05,.39,.39,.02)
  for(const x of [-.55,.55])for(const z of [-1.3,1.3])ball(p,rose,x,.14,z,.14,.17,.14)
  box(p,white,0,.56,0,1.66,.66,3.3,.32)
  box(p,white,0,.91,0,1.8,.14,3.44,.07)
  box(p,'#b9c4f2',0,.95,0,1.38,.07,3.02,.035)
  for(let i=0;i<30;i++){
    const a=i*2.4,r=Math.sqrt(i/30)
    ball(p,white,Math.cos(a)*r*.5,1.01+(1-r)*.12,-.85+Math.sin(a)*r*.55,.1+(i%4)*.035)
  }
  for(const [x,z,r] of [[-.3,.3,.09],[.25,.1,.06],[.05,1.2,.07]])ball(p,'#dff1ff',x,1.02,z,r)
  ball(p,'#ffd43b',.2,1.09,.75,.2,.15,.25)
  ball(p,'#ffd43b',.2,1.29,.9,.13)
  ball(p,'#f08a2c',.2,1.27,1.03,.07,.035,.07)
  for(const s of [-1,1])ball(p,ink,.2+s*.07,1.33,.99,.022)
  // Taps on the wall.
  for(const z of [.55,1.05]){
    cyl(p,rose,-.78,1.35,z,.05,.2,.06,12).rotation.z=PI/2
    box(p,rose,-.66,1.35,z,.04,.2,.05,.015)
    box(p,rose,-.66,1.35,z,.04,.05,.2,.015)
  }
  cyl(p,rose,-.68,1.15,.8,.05,.4,.06,12).rotation.z=PI/2
  // Shower: a riser, an arm and the head with a few drops.
  cyl(p,rose,-.84,2.35,-.45,.04,2.4,.04,12)
  cyl(p,rose,-.55,3.55,-.45,.035,.6,.035,12).rotation.z=PI/2
  cyl(p,rose,-.24,3.47,-.45,.24,.1,.14,24)
  for(let i=0;i<14;i++)ball(p,'#bfe3ff',-.24+Math.cos(i*2.4)*.15,3.28-(i%5)*.19,-.45+Math.sin(i*2.4)*.15,.022,.05,.022)
  // Curtain rail round the bath, with the curtain drawn back to the far end.
  cyl(p,rose,.86,3.8,0,.035,3.4,.035,10).rotation.x=PI/2
  for(const z of [-1.7,1.7])cyl(p,rose,-.02,3.8,z,.035,1.78,.035,10).rotation.z=PI/2
  for(let i=0;i<9;i++){
    // Bunched against the wall, so it does not hide the shelves behind.
    const x=-.82+i*.085,z=-1.7,c=i%2?'#f6c9d3':'#fde3e8'
    cyl(p,c,x,2.4,z+(i%2)*.07,.075,2.75,.13,12)
    ring(p,rose,x,3.8,z,.055,.012).rotation.y=PI/2
  }
}

export function shelveBath(it){
  const row=bathGroups.find(r=>r[0]===it.dest),[,,titles,,,columns,dx,dy]=row,slot=it.slot
  const line=Math.floor(it.i/columns),lines=Math.ceil(titles.length/columns)
  const inLine=line<lines-1?columns:titles.length-columns*(lines-1)
  const x=(it.i%columns-(inLine-1)/2)*dx
  // Upper lines sit at the back of a stepped shelf.
  const y=-slot.h/2+(lines-1-line)*dy+.01
  it.p.position.set(x,y,it.dest==='robe'?-.03:-.08)
  it.p.rotation.set(0,it.dest==='device'?0:.12,0)
  it.p.scale.setScalar(it.dest==='robe'?.98:it.dest==='towel'?.95:1)
}
// Loose things lie the way they would have fallen.
export function bathPose(it){
  if(it.key==='robe')return 3
  if(['towel','soap','slippers','sponge','paste','cream'].includes(it.key))return 0
  if(it.key==='device'||it.key==='brush')return 3
  return Math.random()<.5?3:0
}
function scatter(scene,items){
  const points=[]
  for(let i=0;i<11;i++)for(let j=0;j<11;j++){
    const x=-3.05+i*.73,z=-2.42+j*.655
    if([...spots,...hair].some(([a,b])=>Math.hypot(x-a,z-b)<.56)||x>3.7&&z>3.1)continue
    points.push([x,z])
  }
  for(const [dest,name,titles,r,height] of bathGroups){
    types[dest]=[name,name]
    titles.forEach((title,i)=>{
      let [x,z]=points.splice(Math.floor(Math.random()*points.length),1)[0]
      x+=(Math.random()-.5)*.09
      z+=(Math.random()-.5)*.08
      const p=group(scene,x,bathFloor(x,z)+.008,z)
      const angle=p.rotation.y=.67+(Math.random()-.5)*1.6
      const visual=group(p,0,0,0)
      models[dest](visual,i)
      const blob=shadow(p,0,.002,0,r*2.5,r*2.1,.4)
      blob.raycast=()=>{}
      items.push({p,visual,blob,key:dest,dest,i,title,origin:p.position.clone(),angle,r,height,place:'floor',scale:1})
    })
  }
}
// Some things start on the wrong shelf, standing at its front edge.
const openShelves=['shampoo','gel','sponge','spray','soap','bubbles','device','towel']
const small=['shampoo','gel','sponge','spray','soap','bubbles','brush','paste','device']
function misplace(items,slots){
  const pool=items.filter(it=>small.includes(it.dest))
  for(const slot of slots.filter(s=>openShelves.includes(s.key))){
    slot.p.updateWorldMatrix(true,false)
    for(const side of [-1,1]){
      const choices=pool.filter(it=>it.dest!==slot.key)
      const it=choices[Math.floor(Math.random()*choices.length)]
      pool.splice(pool.indexOf(it),1)
      it.place='shelf:'+slot.key
      it.scale=.86
      it.angle=.2+Math.random()*.5
      it.origin.set(side*slot.w*(.22+Math.random()*.12),-slot.h/2+.012,.12)
      slot.p.localToWorld(it.origin)
      it.p.position.copy(it.origin)
      it.p.rotation.y=it.angle
      it.p.scale.setScalar(it.scale)
    }
  }
}
export function buildBathroom(ctx){
  const {scene,items,stain,lighting,props}=ctx
  furniture(ctx);bath(scene)
  // No window here, so there is no evening sky to fade in.
  lighting.sky={material:{opacity:0}}
  const lamp=group(scene,-5.1,3.9,3.35)
  const shade=new T.MeshStandardMaterial({color:'#ffe2a0',emissive:'#ffb347',emissiveIntensity:.28})
  box(lamp,steel,-.12,0,0,.16,.4,.3,.05)
  ball(lamp,shade,.12,0,0,.27)
  const light=add(lamp,new T.PointLight(0xffbc62,3,5),.3,-.2,0)
  lighting.lamp={p:lamp,name:'Светильник',kind:'lamp',light,shade}
  props.push(lighting.lamp)
  const mat=group(scene,0,0,.4)
  box(mat,lavender,0,.026,0,3.4,.05,2.2,.024)
  box(mat,'#d9d3f7',0,.051,0,3.26,.006,2.06)
  for(const d of [.86,.7])for(const s of [-1,1])box(mat,cream,0,.056,s*d,3.2,.004,.05)
  for(const [x,z] of spots)stain(1,scene,x,.012,z,.98)
  for(const [x,z] of hair)stain(3,scene,x,.066,z,.8)
  stain(2,scene,-1.35,1.732,-3.83,.6)
  scatter(scene,items)
  misplace(items,ctx.slots)
}
