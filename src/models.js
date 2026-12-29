import * as T from 'three'
import {tr} from './i18n.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const scene=new T.Scene(), PI=Math.PI, cream='#fff3d6', honey='#d69156', dark='#503836', mint='#36ada4'
const geometries=new Map(), paints=new Map()
function geometry(key,build){
  if(!geometries.has(key))geometries.set(key,build())
  return geometries.get(key)
}
export function add(parent,child,x=0,y=0,z=0){
  parent.add(child)
  child.position.set(x,y,z)
  return child
}
export const group=(p,x,y,z)=>add(p,new T.Group(),x,y,z)
export function paint(color){
  if(color.isMaterial)return color
  if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,roughness:.82}))
  return paints.get(color)
}
function mesh(p,g,c,x,y,z){
  const m=add(p,new T.Mesh(g,paint(c)),x,y,z)
  m.castShadow=m.receiveShadow=true
  return m
}
export function box(p,c,x,y,z,w,h,d,r=0){
  const geo=geometry([w,h,d,r].join(','),()=>r?new RoundedBoxGeometry(w,h,d,r>.1?3:1,r):new T.BoxGeometry(w,h,d))
  return mesh(p,geo,c,x,y,z)
}
export function ball(p,c,x,y,z,w,h=w,d=w){
  const m=mesh(p,geometry('sphere',()=>new T.SphereGeometry(1,24,16)),c,x,y,z)
  m.scale.set(w,h,d)
  return m
}
export function cyl(p,c,x,y,z,r,h,b=r,n=32){
  return mesh(p,geometry('c'+[r,h,b,n],()=>new T.CylinderGeometry(r,b,h,n)),c,x,y,z)
}
export function ring(p,c,x,y,z,r,t){
  return mesh(p,geometry('t'+[r,t],()=>new T.TorusGeometry(r,t,8,36)),c,x,y,z)
}
export function texture(w,h,draw){
  const cv=document.createElement('canvas')
  cv.width=w; cv.height=h
  draw(cv.getContext('2d'),w,h)
  const map=new T.CanvasTexture(cv)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function plane(p,map,x,y,z,w,h,lit=false){
  const Mat=lit?T.MeshLambertMaterial:T.MeshBasicMaterial
  const m=mesh(p,geometry('plane',()=>new T.PlaneGeometry()),new Mat({map,transparent:true,depthWrite:false}),x,y,z)
  m.scale.set(w,h,1)
  m.castShadow=false;m.receiveShadow=lit
  return m
}
const shade=texture(128,128,c=>{
  const grad=c.createRadialGradient(64,64,3,64,64,64)
  grad.addColorStop(0,'#4a241c');grad.addColorStop(.52,'#52281c99');grad.addColorStop(1,'#67361900')
  c.fillStyle=grad;c.fillRect(0,0,128,128)
})
export function shadow(p,x,y,z,w,d,opacity=.35){
  const m=plane(p,shade,x,y,z,w,d)
  m.rotation.x=-PI/2;m.material.opacity=opacity
  return m
}
export function label(p,text,x,y,z,w,h,bg='#ffefcb',ink=dark){
  const map=texture(384,128,c=>{
    c.fillStyle=bg;c.beginPath();c.roundRect(0,0,384,128,48);c.fill()
    c.fillStyle=ink;c.font='bold 75px Segoe UI, sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(tr(text),192,60,354)
  })
  const sign=plane(p,map,x,y,z,w,h)
  sign.userData.text=text
  return sign
}

export const types={
  socks:['Носки','Носки','#39bdaa','#e75666','#9670d2','#3770c5'],
  linen:['Бельё','Бельё','#f17b95','#faf4de','#628bdf'],
  jeans:['Джинсы','Одежда','#406fa5'],
  sweater:['Свитер','Одежда','#e09a31'],
  figure:['Фигурка','Ящик для фигурок','#589e72','#f48843','#725ac2','#fff5d9','#2572a5','#fff8e8','#81b84b','#6846bb','#38beba','#8094bc'],
  game:['Настольная игра','Игры','#506ec0','#d9504c','#248f72'],
  pillow:['Подушка','Диван','#ffcc4f','#51bcac'],
  picture:['Пейзаж','Крючок над полками'],
  poster:['Картина','Крючок у окна'],
  camera:['Фотоаппарат','Верхняя полка','#43566d'],
  clock:['Часы','Верхняя полка','#ed5856'],
  plush:['Мягкая игрушка','Мягкие игрушки','#c6844c','#334668','#91b5d6','#fff2d8','#f2a450','#fffae9'],
  vehicle:['Транспорт','Транспорт','#3663b5','#e7b02e','#df433b','#3695b1'],
  sport:['Мяч','Мячи','#f18836','#fff6db','#b8d93d'],
  wear:['Одежда','Одежда','#f68349','#f35a63','#51c0b0','#3678b3','#914eab'],
  art:['Для рисования','Стол','#3194cf','#ffd24b','#e56b94'],
  globe:['Глобус','На книжный шкаф','#34aee4'],
  binoculars:['Бинокль','Верхняя полка','#385278'],
  car:['Машинка','Транспорт','#ef5744','#389ed9'],
  ball:['Мяч','Мячи','#ffb035','#60b39e'],
  book:['Книга','Книги','#ef6252','#3296bc','#f1ae36','#9865bd'],
  cap:['Кепка','Одежда','#eb583e'],
  shorts:['Шорты','Одежда','#3578b8'],
  pencils:['Карандаши','Стол','#ffba3d'],
  sketch:['Альбом','Стол','#db6079'],
  shirt:['Футболка','Одежда','#51aece','#f48891']
}
export const itemNames={
  socks:['Бирюзовые носки','Красные носки','Сиреневые носки','Синие носки'],
  linen:['Трусики','Майка','Боксеры'],
  plush:['Мишка','Пингвин','Слонёнок','Зайчик','Котёнок','Панда'],
  figure:['Солдатик','Лисёнок','Супергерой','Кролик','Пират','Космонавт','Динозавр','Волшебник','Робот','Рыцарь'],
  vehicle:['Паровоз','Вертолёт','Пожарная машина','Парусник'],
  car:['Гоночная машинка','Полицейская машинка'],
  wear:['Шарф','Варежки',null,'Кроссовки','Рюкзак'],
  sport:['Баскетбольный мяч','Футбольный мяч','Теннисный мяч'],
  ball:['Пляжный мяч','Мяч с узором'],
  art:['Краски','Линейка','Ластик'],
  book:['Красная книга','Синяя книга','Жёлтая книга','Фиолетовая книга'],
  game:['Лото','Квест','Домино'],
  shirt:['Голубая футболка','Розовая футболка'],
  pillow:['Жёлтая подушка','Бирюзовая подушка']
}
const hands=[]
export function setTime(now){
  const s=now.getSeconds(),m=now.getMinutes()+s/60,h=now.getHours()%12+m/60
  const turns=[h/12,m/60,s/60]
  hands.forEach((hand,i)=>hand.rotation.z=-2*PI*turns[i%3])
}
export function dial(p,color,r){
  cyl(p,color,0,0,0,r,.105).rotation.x=PI/2
  cyl(p,cream,0,0,.056,r*.84,.018).rotation.x=PI/2
  for(let i=0;i<12;i++){
    const a=i*PI/6
    ball(p,dark,r*.69*Math.sin(a),r*.69*Math.cos(a),.069,r*.04)
  }
  for(const [len,width,ink] of [[.45,.108,dark],[.61,.072,dark],[.72,.039,'#f03828']]){
    const g=group(p,0,0,.083+.012*(hands.length%3))
    hands.push(g)
    box(g,ink,0,r*len/2,0,width*r,r*len,.01,.004).castShadow=false
  }
  ball(p,'#e86a45',0,0,.116,r*.09)
  setTime(new Date())
}
function figurine(p,color,i){
  p.scale.setScalar(.62)
  const fur='#ffefce',gold='#ffca4f',ink='#393048'
  cyl(p,ink,0,.036,0,.224,.071)
  cyl(p,gold,0,.07,0,.21,.018)
  if(i===6){
    ball(p,color,0,.31,0,.187,.238,.168)
    ball(p,fur,0,.29,.12,.114,.174,.051)
    ball(p,color,0,.615,.023,.231,.191,.19)
    ball(p,color,0,.56,.186,.179,.106,.109)
    for(const s of [-1,1]){
      ball(p,ink,.093*s,.684,.174,.027)
      ball(p,color,.119*s,.144,.097,.084,.076,.11)
      ball(p,color,.18*s,.357,.103,.072)
    }
    for(let j=-1;j<=1;j++)cyl(p,'#ff8352',j*.124,.814-.038*Math.abs(j),0,0,.157,.085,5)
    return
  }
  if(i===3){
    ball(p,color,0,.278,0,.177,.216,.157)
    ball(p,color,0,.515,0,.218,.188,.183)
    for(const s of [-1,1]){
      ball(p,color,s*.108,.764,0,.074,.179,.059).rotation.z=-s*.195
      ball(p,'#f19599',s*.108,.768,.045,.04,.136,.028).rotation.z=-s*.195
      ball(p,ink,s*.087,.532,.164,.025)
      ball(p,color,s*.098,.141,.089,.084,.069,.098)
      ball(p,'#52ad9c',s*.06,.327,.158,.075,.052,.035)
    }
    ball(p,'#ed807e',0,.477,.182,.029,.022,.02)
    return
  }
  if(i===1){
    // A sitting fox with pointed ears, a cream bib and a curled tail.
    ball(p,color,0,.254,0,.166,.191,.139)
    ball(p,fur,0,.24,.107,.093,.128,.052)
    ball(p,color,.174,.221,-.044,.081,.196,.083).rotation.z=-.52
    ball(p,fur,.254,.357,-.044,.063,.079,.066)
    for(const s of [-1,1]){
      cyl(p,color,s*.156,.607,0,.009,.27,.117,4).rotation.z=-s*.2
      ball(p,ink,s*.096,.103,.112,.068,.046,.074)
    }
    ball(p,color,0,.47,0,.232,.189,.17)
    for(const s of [-1,1]){
      ball(p,fur,s*.085,.412,.125,.118,.081,.055)
      ball(p,ink,s*.091,.499,.161,.026)
    }
    ball(p,ink,0,.439,.184,.041,.025,.024)
    return
  }
  const hero=i===2
  if(hero)box(p,'#fc684b',0,.328,-.121,.4,.426,.051,.024).rotation.x=.34
  for(const s of [-1,1]){
    cyl(p,color,s*.078,.208,0,.062,.23)
    box(p,ink,s*.078,.136,.018,.13,.113,.166,.035)
    const raised=hero&&s===1
    cyl(p,color,s*.174,raised?.471:.337,0,.052,.204).rotation.z=s*(raised?-.62:.34)
    ball(p,gold,s*(raised?.243:.201),raised?.57:.228,.016,.068)
  }
  box(p,color,0,.363,0,.269,.245,.186,.056)
  box(p,ink,0,.269,0,.266,.053,.19,.013)
  box(p,gold,0,.384,.101,.096,.096,.02,.009).rotation.z=PI/4
  ball(p,'#ffbf89',0,.589,0,.184,.178,.156)
  if(i===5){
    ball(p,color,0,.615,0,.249,.248,.212)
    ball(p,'#23385d',0,.618,.109,.217,.159,.123)
    ball(p,'#80eaff',.07,.686,.22,.071,.023,.012)
    for(const s of [-1,1])box(p,'#ef7844',s*.238,.611,0,.046,.147,.088,.019)
  }else if(i===7){
    ball(p,fur,0,.455,.16,.14,.14,.055)
    cyl(p,color,0,.697,0,.272,.05)
    cyl(p,color,0,.844,0,.011,.342,.178).rotation.z=-.19
    ball(p,gold,.032,.838,.121,.048)
  }else if(i===8){
    box(p,color,0,.604,0,.427,.342,.318,.063)
    box(p,ink,0,.617,.16,.365,.158,.045,.021)
    cyl(p,ink,0,.82,0,.017,.135)
    ball(p,'#fb564a',0,.897,0,.052)
    for(const s of [-1,1])ball(p,'#a4ffff',s*.078,.623,.186,.035)
    return
  }else if(i===9){
    ball(p,color,0,.621,0,.221,.217,.184)
    ball(p,'#ee534b',0,.854,-.059,.055,.127,.082).rotation.x=-.74
    box(p,ink,0,.637,.17,.362,.064,.036,.02)
    for(let j=-1;j<=1;j++)box(p,ink,j*.057,.544,.175,.024,.066,.026)
    cyl(p,'#c6373c',.18,.324,.14,.161,.044,.161,6).rotation.x=PI/2
    box(p,gold,.18,.324,.175,.132,.132,.022).rotation.z=PI/4
    return
  }else if(hero){
    ball(p,color,0,.648,-.023,.199,.155,.171)
    box(p,ink,0,.608,.136,.32,.103,.04,.019)
  }else if(i===4){
    cyl(p,'#ef524b',0,.688,0,.19,.066)
    ball(p,ink,0,.748,0,.257,.119,.164)
    box(p,ink,0,.704,0,.53,.058,.328,.028)
    box(p,cream,0,.756,.159,.13,.035,.026,.009).rotation.z=.55
    box(p,cream,0,.756,.159,.13,.035,.026,.009).rotation.z=-.55
    ball(p,ink,.076,.606,.142,.065,.057,.025)
    ring(p,gold,-.177,.544,.055,.041,.012)
  }else{
    ball(p,color,0,.702,0,.2,.127,.184)
    cyl(p,color,0,.663,0,.219,.055)
    box(p,gold,0,.713,.18,.061,.061,.015,.006)
  }
  for(const s of [-1,1])ball(p,hero?fur:ink,s*.072,.603,.157,.026,.033,.016)
}
function boardGame(p,color,i){
  const title=['ЛОТО','КВЕСТ','ДОМИНО'][i]
  box(p,cream,0,.093,0,.935,.181,.647,.034)
  box(p,color,0,.159,0,.967,.184,.672,.031)
  const cover=texture(512,352,(c,w,h)=>{
    c.fillStyle=color;c.fillRect(0,0,w,h)
    c.strokeStyle=cream;c.lineWidth=10;c.strokeRect(12,12,488,328)
    c.font='900 80px Segoe UI';c.fillStyle=cream;c.textAlign='center'
    c.fillText(tr(title),256,107,449)
    for(let n=0;n<3;n++){
      c.save();c.translate(116+n*140,221);c.rotate(n*.34-.32)
      c.fillStyle=n===1?'#ffcb4c':cream;c.beginPath()
      c.roundRect(-58,-58,116,116,i?18:57);c.fill()
      c.fillStyle='#263c60'
      if(i===2){
        c.fillRect(-55,-3,110,6)
        for(const s of [-1,1])for(let k=0;k<=n;k++){
          c.beginPath();c.arc((k-n/2)*27,30*s,9,0,PI*2);c.fill()
        }
      }else if(i){
        for(const [x,y] of [[0,0],[-30,-30],[30,30],[30,-30],[-30,30]].slice(0,1+n*2)){
          c.beginPath();c.arc(x,y,11,0,PI*2);c.fill()
        }
      }else c.fillText([7,3,9][n],0,27)
      c.restore()
    }
  })
  plane(p,cover,0,.253,0,.942,.647).rotation.x=-PI/2
  label(p,title,0,.151,.338,.59,.148,cream,color)
}
function softToy(p,color,i){
  const black='#302745',rose='#ed8e9e',yellow='#fcb335',white='#fffaea'
  const penguin=i===1,elephant=i===2,bunny=i===3,cat=i===4,panda=i===5
  ball(p,color,0,.269,0,.212,.236,.172)
  ball(p,panda?black:color,0,.522,0,.254,.224,.204)
  ball(p,white,0,.254,.116,.146,.182,.08)
  if(panda)ball(p,white,0,.53,.013,.257,.221,.209)
  for(const s of [-1,1]){
    const limb=panda?black:color
    ball(p,limb,s*.197,.292,.013,.077,.151,.081).rotation.z=s*.41
    ball(p,penguin?yellow:limb,s*.123,.088,.093,.115,.086,.13)
    if(penguin)ball(p,white,s*.087,.52,.14,.124,.139,.064)
    if(panda){
      ball(p,black,s*.182,.682,0,.099,.098,.078)
      ball(p,black,s*.103,.561,.193,.071,.074,.041).rotation.z=s*.4
    }
    if(elephant){
      ball(p,color,s*.235,.554,0,.142,.181,.065)
      ball(p,'#dfabc6',s*.259,.558,.048,.095,.134,.036)
    }
    if(bunny){
      ball(p,color,s*.106,.808,0,.076,.199,.063).rotation.z=-s*.22
      ball(p,rose,s*.111,.824,.048,.039,.134,.022).rotation.z=-s*.22
    }
    if(cat){
      cyl(p,color,s*.165,.713,0,.008,.216,.12,4).rotation.z=-s*.19
      for(let j=0;j<2;j++)box(p,black,s*.184,.479-j*.044,.166,.122,.011,.01).rotation.z=s*(.16-j*.36)
    }
    const z=panda?.233:.197
    ball(p,black,s*.096,.565,z,.025,.033,.02)
    ball(p,white,s*.096+.006,.579,z+.017,.009)
  }
  if(elephant){
    ball(p,color,0,.414,.223,.073,.159,.067).rotation.x=-.31
    ball(p,color,0,.293,.275,.075,.061,.085)
  }else if(penguin){
    ball(p,yellow,0,.49,.207,.081,.044,.067)
    cyl(p,'#ef5353',0,.372,0,.227,.065)
    box(p,'#ef5353',.09,.307,.2,.094,.18,.033,.015)
  }else{
    ball(p,white,0,.478,.177,.102,.078,.062)
    ball(p,panda?black:rose,0,.504,.235,.041,.029,.017)
    if(bunny)for(const s of [-1,1])ball(p,'#53c5bc',s*.05,.339,.17,.065,.044,.026)
    if(cat)for(const x of [-.06,0,.06])box(p,'#b55727',x,.677,.141,.029,.092,.038,.01)
  }
}

function transport(p,c,i){
  const ink='#273452',red='#ee5344',glass='#b0edff'
  if(i===1){
    ball(p,c,.054,.256,0,.238,.154,.149)
    ball(p,glass,.158,.272,.032,.146,.116,.132)
    box(p,c,-.203,.271,0,.315,.073,.069,.028).rotation.z=-.21
    box(p,red,-.325,.356,0,.082,.168,.054,.018)
    cyl(p,ink,.027,.422,0,.023,.128)
    box(p,ink,.027,.476,0,.656,.025,.055,.011).rotation.y=.2
    for(const s of [-1,1]){
      box(p,ink,.048,.035,s*.119,.406,.034,.049,.016)
      box(p,ink,.048,.103,s*.119,.039,.138,.038)
    }
  }else if(i===3){
    box(p,c,0,.099,0,.634,.187,.309,.088)
    box(p,cream,0,.175,0,.617,.048,.297,.021)
    cyl(p,ink,0,.409,0,.018,.452)
    for(const s of [-1,1]){
      const points=[0,.214,0,s*.249,.214,0,0,s>0?.617:.478,0]
      const triangle=new T.BufferGeometry()
      triangle.setAttribute('position',new T.Float32BufferAttribute(points,3))
      triangle.computeVertexNormals()
      mesh(p,triangle,new T.MeshStandardMaterial({color:s>0?cream:red,side:T.DoubleSide}),0,0,0)
    }
  }else{
    box(p,c,0,.185,0,.719,.201,.324,.05)
    box(p,c,-.183,.319,0,.29,.28,.313,.033)
    box(p,glass,-.183,.36,0,.193,.125,.328,.022)
    if(i===0){
      box(p,red,-.18,.477,0,.34,.066,.354,.022)
      cyl(p,ink,.198,.314,0,.068,.175,.047)
      cyl(p,'#ffc845',.356,.217,0,.081,.048).rotation.z=PI/2
    }else{
      ball(p,'#47bcf5',-.206,.479,0,.063,.052,.063)
      for(const s of [-1,1])box(p,cream,.161,.389,s*.102,.379,.039,.039)
      for(let j=0;j<4;j++)box(p,cream,.012+.099*j,.389,0,.027,.029,.23)
    }
    for(const x of [-.235,0,.235])for(const s of [-1,1]){
      cyl(p,ink,x,.087,s*.15,.087,.062).rotation.x=PI/2
      cyl(p,i===0?red:cream,x,.087,s*.187,.046,.022).rotation.x=PI/2
    }
  }
}

function clothing(p,c,i){
  if(i===0){
    box(p,c,0,.118,0,.655,.212,.318,.087)
    for(let j=-1;j<=1;j++)box(p,cream,j*.179,.222,0,.052,.008,.268)
    for(let j=0;j<6;j++)box(p,c,.342,.081,j*.052-.132,.114,.054,.031)
  }else if(i===1||i===3){
    for(const s of [-1,1]){
      const g=group(p,s*.16,0,0)
      g.rotation.y=s*.18
      if(i===3){
        box(g,cream,0,.057,0,.223,.106,.519,.045)
        box(g,c,0,.152,-.034,.214,.168,.429,.076)
        ball(g,cream,0,.236,-.114,.074,.014,.085)
        for(let j=0;j<3;j++)box(g,cream,0,.231,.013+.047*j,.148,.019,.022)
      }else{
        box(g,c,0,.083,0,.195,.151,.417,.071)
        ball(g,c,s*.087,.085,.011,.072,.068,.099)
        box(g,cream,0,.087,-.178,.195,.152,.101,.032)
        box(g,cream,0,.155,.042,.084,.011,.087).rotation.y=PI/4
      }
    }
  }else{
    box(p,c,0,.278,0,.482,.551,.292,.129)
    box(p,'#f6b445',0,.17,.136,.38,.221,.123,.056)
    box(p,cream,0,.23,.199,.273,.024,.01)
    ring(p,c,0,.533,0,.077,.025)
    for(const s of [-1,1])box(p,'#573b7d',s*.113,.287,-.144,.061,.366,.064,.028)
  }
}
export function model(type,color,i){
  const p=new T.Group()
  const gold='#ffbf3e', white='#fffae9'
  switch(type){
    case 'socks':{
      const accent=['#fbcc47','#ffdfbe','#ffb7dc','#91dcff'][i]
      for(const side of [-1,1]){
        const g=group(p,side*.133,0,0)
        g.rotation.y=side*.12
        box(g,color,0,.082,-.039,.151,.149,.44,.063)
        box(g,color,side*.065,.076,.149,.264,.138,.147,.064)
        ball(g,accent,side*.171,.076,.149,.061,.066,.073)
        box(g,white,0,.085,-.216,.157,.156,.082,.027)
        for(let k=0;k<=i%2;k++)box(g,accent,0,.153,-.129+k*.068,.121,.012,.032)
      }
      break
    }
    case 'linen':
      if(i===0){
        const outline=new T.Shape()
        outline.moveTo(-.313,.17);outline.lineTo(.313,.17);outline.lineTo(.302,.025)
        outline.quadraticCurveTo(.114,.012,.083,-.209);outline.lineTo(-.083,-.209)
        outline.quadraticCurveTo(-.114,.012,-.302,.025);outline.closePath()
        const geo=new T.ExtrudeGeometry(outline,{depth:.094,bevelThickness:.013,bevelSize:.012,bevelSegments:2})
        mesh(p,geo,color,0,.016,0).rotation.x=-PI/2
        box(p,white,0,.07,-.147,.648,.136,.077,.032)
        for(const s of [-1,1])ball(p,'#b93254',s*.044,.134,-.068,.049,.017,.029)
      }else if(i===1){
        box(p,color,0,.068,.074,.456,.132,.429,.041)
        for(const s of [-1,1]){
          box(p,color,s*.155,.068,-.184,.099,.132,.227,.03)
          box(p,'#51ada9',s*.119,.13,-.214,.028,.015,.139,.006)
        }
        box(p,'#51ada9',0,.136,-.128,.252,.016,.032,.006)
        ball(p,'#ffb347',0,.136,.039,.071,.014,.071)
      }else{
        for(const s of [-1,1]){
          box(p,color,s*.149,.068,.062,.269,.132,.358,.046)
          box(p,'#bfdffb',s*.149,.134,.165,.235,.01,.031)
        }
        box(p,color,0,.07,-.094,.57,.138,.173,.033)
        box(p,white,0,.075,-.17,.58,.15,.093,.024)
        box(p,'#244d91',0,.152,-.169,.099,.014,.063,.006)
      }
      break
    case 'jeans':
      for(const side of [-1,1]){
        box(p,color,side*.133,.078,.066,.243,.148,.575,.038)
        box(p,'#74a8d3',side*.133,.077,.318,.247,.153,.094,.019)
        box(p,'#efbd75',side*.229,.153,.109,.012,.009,.317)
      }
      box(p,color,0,.091,-.186,.515,.171,.289,.047)
      box(p,'#294a75',0,.118,-.28,.516,.148,.082,.024)
      cyl(p,gold,0,.198,-.269,.03,.013)
      break
    case 'sweater':
      box(p,color,0,.096,0,.515,.187,.566,.063)
      for(const s of [-1,1]){
        box(p,color,s*.303,.093,-.035,.152,.18,.507,.063).rotation.y=s*.326
        box(p,cream,s*.368,.088,.175,.168,.171,.092,.033).rotation.y=s*.326
      }
      box(p,cream,0,.089,.249,.501,.178,.081,.023)
      for(const x of [-.147,0,.147])box(p,cream,x,.191,-.035,.097,.011,.097).rotation.y=PI/4
      ball(p,cream,0,.177,-.222,.15,.052,.088)
      ball(p,'#ac592b',0,.205,-.223,.095,.027,.057)
      break
    case 'vehicle':transport(p,color,i);break
    case 'wear':clothing(p,color,i);break
    case 'art':
      if(i===0){
        box(p,color,0,.044,0,.578,.087,.389,.037)
        box(p,white,0,.091,0,.524,.028,.349,.013)
        for(const [n,c] of ['#eb6353','#f7bb3b','#48be84','#309be5','#925dc4','#ed81a6'].entries())
          cyl(p,c,(n%3-1)*.163,.116,n<3?.08:-.08,.063,.024)
      }else if(i===1){
        box(p,color,0,.026,0,.728,.052,.133,.018)
        for(let n=-6;n<=6;n++)box(p,dark,n*.05,.053,-.029,.009,.005,n%2?.041:.072)
      }else{
        box(p,color,0,.066,0,.323,.126,.219,.036)
        box(p,white,0,.066,0,.173,.131,.223,.02)
        box(p,'#6cacdf',0,.133,0,.123,.012,.071)
      }
      break
    case 'globe':
      cyl(p,honey,0,.047,0,.229,.087)
      cyl(p,dark,0,.152,0,.027,.18)
      ball(p,color,0,.444,0,.268)
      ring(p,honey,0,.444,0,.293,.023).rotation.y=.27
      for(let n=0;n<7;n++){
        const g=group(p,0,.444,0)
        g.rotation.set(.7*Math.sin(n*4),n*1.21,n*.55)
        ball(g,'#78c675',0,0,.239,.099,.147,.036)
      }
      break
    case 'binoculars':
      box(p,dark,0,.132,0,.405,.132,.202,.051)
      for(const s of [-1,1]){
        cyl(p,color,s*.137,.139,0,.133,.349,.089).rotation.x=PI/2
        for(const [z,r,c] of [[.174,.135,dark],[.191,.103,'#498abc'],[-.213,.078,dark]])
          cyl(p,c,s*.137,.139,z,r,.055).rotation.x=PI/2
        ball(p,cream,s*.137+.029,.174,.221,.026)
      }
      break
    case 'sport':
      ball(p,color,0,.252,0,.252)
      if(i===1){
        for(let n=0;n<12;n++){
          const face=group(p,0,.252,0)
          face.rotation.set(Math.asin(1-(n+.5)/6),2.4*n,0,'YXZ')
          cyl(face,dark,0,0,.244,.083,.014,.083,5).rotation.x=PI/2
        }
      }else for(let j=0;j<3;j++){
        const seam=ring(p,i===2?white:dark,0,.252,0,.251,.011)
        seam.rotation.set(.5,j*PI/3,.1)
      }
      break
    case 'cap':
      ball(p,color,0,.085,0,.299,.229,.295)
      cyl(p,color,0,.063,0,.301,.115)
      ball(p,'#a93234',0,.061,.269,.275,.036,.215)
      ball(p,cream,0,.317,0,.04,.022,.04)
      ball(p,cream,0,.164,.277,.081,.075,.021)
      box(p,color,0,.169,.298,.072,.064,.01).rotation.z=PI/4
      break
    case 'shorts':
      box(p,color,0,.061,-.123,.649,.114,.318,.046)
      box(p,'#285589',0,.077,-.24,.657,.112,.115,.035)
      box(p,gold,0,.129,-.23,.058,.015,.065)
      for(const s of [-1,1]){
        box(p,color,s*.178,.061,.135,.318,.114,.326,.044).rotation.y=s*.087
        box(p,'#92c4dd',s*.189,.078,.255,.327,.094,.072,.025).rotation.y=s*.087
        box(p,'#5795d1',s*.188,.124,-.082,.145,.015,.123,.006)
      }
      break
    case 'pencils':
      cyl(p,color,0,.172,0,.168,.336,.147)
      ring(p,white,0,.335,0,.161,.017).rotation.x=PI/2
      cyl(p,dark,0,.341,0,.143,.012)
      for(const [n,ink] of ['#ee5856','#268da4','#74b855','#8251ba','#ff8d30'].entries()){
        const pen=group(p,0,.145,0)
        pen.rotation.set(.21*Math.sin(n*2.4),0,.29*Math.cos(n*2.4))
        const height=.455+n*.031
        cyl(pen,ink,0,height/2,0,.032,height,.032,6)
        cyl(pen,cream,0,height+.035,0,.008,.071,.032,6)
        cyl(pen,ink,0,height+.079,0,.001,.029,.012,6)
      }
      break
    case 'sketch':
      box(p,color,0,.044,0,.828,.087,.57,.031)
      box(p,white,0,.093,0,.78,.015,.513,.006)
      for(let n=-3;n<=3;n++)ring(p,dark,n*.101,.087,-.244,.043,.011).rotation.y=PI/2
      for(let n=0;n<5;n++){
        const flower=group(p,0,.106,.021)
        flower.rotation.y=2*PI*n/5
        ball(flower,color,.113,0,0,.095,.006,.054)
      }
      ball(p,gold,0,.115,.021,.073,.01,.073)
      break
    case 'figure':
      figurine(p,color,i)
      break
    case 'game':
      boardGame(p,color,i)
      break
    case 'pillow':
      box(p,color,0,.18,0,.831,.356,.801,.168)
      if(i)ring(p,white,0,.36,0,.177,.027).rotation.x=PI/2
      else for(let j=-1;j<=1;j++)box(p,cream,j*.198,.36,0,.123,.009,.123).rotation.y=PI/4
      break
    case 'camera':
      box(p,color,0,.2,0,.57,.39,.25,.065)
      box(p,'#f0e5cc',0,.335,0,.58,.11,.264,.025)
      box(p,dark,0,.42,0,.21,.1,.16,.022)
      cyl(p,'#e04939',-.19,.415,0,.05,.05)
      for(const [r,z,c] of [[.16,.14,dark],[.13,.18,white],[.112,.19,'#243048'],[.075,.196,'#446592']])
        cyl(p,c,0,.18,z,r,.055).rotation.x=PI/2
      ball(p,white,.033,.215,.225,.025)
      break
    case 'clock':
      p.scale.setScalar(1.28)
      dial(group(p,0,.285,0),color,.237)
      for(const s of [-1,1]){
        ball(p,color,s*.175,.5,0,.116,.077,.09).rotation.z=-s*.6
        box(p,dark,s*.12,.06,0,.048,.13,.065,.02).rotation.z=s*.32
      }
      cyl(p,gold,0,.55,0,.036,.08)
      break
    case 'car':
      box(p,color,0,.17,0,.65,.22,.36,.085)
      box(p,color,0,.28,0,.39,.21,.32,.075)
      if(i)box(p,'#f54535',0,.407,0,.148,.062,.096,.025)
      for(const s of [-1,1]){
        box(p,'#b7e1eb',s*.085,.301,.155,.141,.112,.02,.01)
        for(const f of [-1,1]){
          cyl(p,'#393440',s*.203,.103,f*.18,.101,.078).rotation.x=PI/2
          cyl(p,cream,s*.203,.103,f*.224,.047,.02).rotation.x=PI/2
        }
        ball(p,gold,.318,.195,.085*s,.036)
      }
      break
    case 'plush':
      if(i){softToy(p,color,i);break}
      ball(p,color,0,.255,0,.184,.205,.153)
      ball(p,color,0,.514,0,.241,.215,.179)
      ball(p,cream,0,.468,.145,.119,.087,.058)
      ball(p,dark,0,.492,.199,.042,.028,.021)
      for(const s of [-1,1]){
        ball(p,color,s*.179,.659,0,.104,.106,.069)
        ball(p,'#e68776',s*.179,.659,.048,.063,.062,.026)
        ball(p,dark,s*.091,.552,.16,.025)
        ball(p,color,s*.191,.267,0,.074,.136,.085).rotation.z=s*.51
        ball(p,color,s*.129,.102,.074,.112,.103,.119)
        ball(p,cream,s*.129,.102,.164,.065,.059,.042)
        ball(p,'#e94c41',s*.052,.326,.147,.061,.04,.035).rotation.z=s*.31
      }
      break
    case 'ball':
      ball(p,white,0,.27,0,.27)
      if(i){
        for(let j=0;j<5;j++){
          const g=group(p,0,.27,0)
          g.rotation.y=j*PI/2.5
          cyl(g,color,0,0,.257,.096,.034,.096,5).rotation.x=PI/2
        }
        cyl(p,color,0,.533,0,.112,.021,.112,5)
        break
      }
      for(let i=0;i<3;i++){
        const g=geometry('beach',()=>new T.SphereGeometry(.273,12,22,0,PI/3))
        mesh(p,g,[color,'#ed6253','#368ec7'][i],0,.27,0).rotation.set(.54,i*2*PI/3,.0,'XYZ')
      }
      ball(p,gold,0,.50,.139,.062,.033,.046)
      break
    case 'book':
      box(p,cream,0,.086,0,.51,.115,.703,.012)
      for(const y of [.015,.157])box(p,color,0,y,0,.553,.032,.746,.015)
      box(p,color,-.263,.087,0,.045,.168,.746,.019)
      for(const z of [-.245,.245])box(p,gold,-.265,.087,z,.052,.174,.037,.009)
      box(p,white,.016,.176,-.145,.32,.01,.096)
      if(i===0)ball(p,gold,.016,.179,.081,.095,.009,.097)
      if(i===1)box(p,white,.016,.18,.087,.165,.013,.165).rotation.y=.75
      if(i===2)for(const s of [-1,1])ball(p,'#419571',s*.057,.179,.081,.052,.012,.132).rotation.y=-s*.47
      if(i===3){
        ball(p,white,0,.18,.088,.093,.01,.093)
        ring(p,gold,0,.19,.088,.142,.011).rotation.x=PI/2
      }
      break
    case 'shirt':
      box(p,color,0,.072,0,.56,.13,.68,.061)
      for(const s of [-1,1])box(p,color,s*.316,.072,-.187,.235,.135,.26,.055).rotation.y=s*.48
      ball(p,white,0,.138,-.303,.13,.012,.083)
      ball(p,color,0,.142,-.316,.095,.01,.061)
      if(i)box(p,white,0,.138,.042,.205,.009,.205).rotation.y=PI/4
      else for(const z of [.058,.165])box(p,white,0,.138,z,.544,.009,.049)
      break
  }
  return p
}
