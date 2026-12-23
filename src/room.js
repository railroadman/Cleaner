import * as T from 'three'
import {layout,floorSpots,crumbs} from './layout.js'
import {buildKitchen} from './kitchen.js'
import {buildBathroom} from './bathroom.js'
import {scene as world,group,box,cyl,ball,ring,texture,plane,shadow,label,model,types,itemNames,cream,honey,PI,add} from './models.js'

export let items,slots,jobs,props,doors,plants,lighting
let scene,windowWall
const rooms=new Map()
const wood='#b57647', oak='#f3bd7d', trim='#fff1cd', green='#338759'
const rear=-4.4, left=-5.3
let seed=125
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function building(kind){
  const underlay=texture(768,640,c=>{
    c.filter='blur(24px)'
    c.fillStyle='#76390f59';c.fillRect(76,69,616,506)
    c.filter='blur(8px)'
    c.fillStyle='#60300f40';c.fillRect(84,69,600,502)
  })
  plane(scene,underlay,0,-.595,.084,13.814,11.73).rotation.x=-PI/2
  box(scene,kind==='bath'?'#f4dfdc':'#a35e3b',0,-.30,0,10.99,.51,9.19,.14)
  box(scene,kind==='bath'?'#fbeeee':oak,0,-.15,0,11.02,.18,9.22,.085)
  box(scene,kind==='bath'?'#e9d3da':'#b57747',0,-.067,0,10.7,.075,8.86,.03)
  if(kind!=='living'){
    const bath=kind==='bath'
    const tile=texture(1200,1000,c=>{
      c.fillStyle=bath?'#eee9fb':'#f3e7cf';c.fillRect(0,0,1200,1000)
      for(let i=0;i<12;i++)for(let j=0;j<10;j++){
        c.fillStyle=(i+j)%2?(bath?'#cfc8f1':'#edd4ae'):(bath?'#f8f5ff':'#fff1d9')
        c.beginPath();c.roundRect(i*100+1,j*100+1,98,98,5);c.fill()
      }
    })
    box(scene,new T.MeshStandardMaterial({map:tile}),0,-.031,0,10.6,.062,8.8)
  }else{
  const plank=texture(512,96,(c,w,h)=>{
    c.fillStyle='white';c.fillRect(0,0,w,h)
    for(let n=0;n<34;n++){
      const x=rand()*w,y=rand()*h
      c.strokeStyle='rgba(178,106,43,.13)';c.lineWidth=rand()*2
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+60,y+rand()*7-3,x+rand()*180,y);c.stroke()
    }
  })
  const boards=['#efb77c','#f3c289','#f5c58b','#efba7d','#f1bd87'].map(color=>new T.MeshStandardMaterial({map:plank,color}))
  for(let i=0;i<16;i++){
    let a=left
    while(a<5.299){
      let b=Math.min(5.3,a+(a===left?1.16+i%3*1.08:3.48))
      if(5.3-b<.6)b=5.3
      box(scene,boards[Math.floor(rand()*5)],(a+b)/2,-.044,rear+.275+i*.55,b-a-.01,.088,.544,.012).castShadow=false
      a=b
    }
  }
  }
  for(const [x,z,w,angle] of [[0,rear,10.97,0],[left,0,9.17,PI/2]]){
    const wall=group(scene,x,0,z)
    wall.rotation.y=angle
    box(wall,{kitchen:'#ffd29a',bath:'#f7dcda',living:'#92cfc9'}[kind],0,2.345,-.135,w,4.77,.27,.045)
    const bathed=kind==='bath'
    box(wall,bathed?'#b9b1e6':'#609c98',0,.66,.01,w,1.35,.07)
    for(let i=.11;i<w;i+=.40)box(wall,bathed?'#d3ccf4':'#83b6aa',i-w/2,.68,.06,.035,1.305,.039,.01)
    box(wall,trim,0,1.38,.055,w,.113,.15,.026)
    box(wall,trim,0,.102,.065,w,.20,.16,.03)
    box(wall,bathed?'#fdf3f2':'#f7d69f',0,4.745,-.127,w+.055,.132,.36,.048)
    box(wall,bathed?'#fdf3f2':'#f7d69f',(w/2-.055)*(angle?-1:1),2.347,-.117,.174,4.752,.35,.041)
  }
  box(scene,trim,left,2.37,rear,.18,4.76,.18,.04)
}

function landscape(p,x,y,z,w,h,window=false){
  const map=texture(768,512,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H)
    g.addColorStop(0,window?'#78ccf6':'#ffac84');g.addColorStop(1,'#fff7cd')
    c.fillStyle=g;c.fillRect(0,0,W,H)
    function oval(x,y,w,h,bg){
      c.fillStyle=bg;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill()
    }
    oval(535,155,82,82,'#fff4b5')
    for(let i of [135,350,710]){
      const y=i===350?90:196
      oval(i,y,79,24,'#fffdf2');oval(i-7,y-18,38,32,'#fffdf2')
    }
    oval(560,549,384,262,window?'#8ace8d':'#4ca8a1')
    oval(80,553,450,213,window?'#5eba8b':'#22767b')
    for(let i=0;i<7;i++){
      const a=i*144-55
      c.fillStyle=window?'#419e72':'#205961'
      c.beginPath();c.moveTo(a,512);c.lineTo(a+70,270+i%3*52);c.lineTo(a+145,512);c.fill()
    }
  })
  box(p,window?cream:wood,x,y,z,w+.18,h+.18,.1,.038)
  box(p,trim,x,y,z+.045,w+.085,h+.085,.032,.012)
  plane(p,map,x,y,z+.069,w,h)
  if(window){
    const evening=texture(768,512,(c,W,H)=>{
      const g=c.createLinearGradient(0,0,0,H)
      for(const [n,color] of [[0,'#23316b'],[.39,'#78569e'],[.78,'#ff9966'],[1,'#ffce82']])g.addColorStop(n,color)
      c.fillStyle=g;c.fillRect(0,0,W,H)
      c.fillStyle='#fff4c6'
      for(let i=0;i<45;i++){
        const r=i%4===0?3:1.7
        c.beginPath();c.arc((i*197)%W,(i*i*23)%249,r,0,PI*2);c.fill()
      }
      c.shadowColor='#ffe8aa';c.shadowBlur=30
      c.beginPath();c.arc(534,145,58,0,2*PI);c.fill();c.shadowBlur=0
      c.fillStyle='#625487';c.beginPath();c.ellipse(170,551,497,245,0,0,PI*2);c.fill()
      for(let i=0;i<11;i++){
        const x=80*i-57
        c.fillStyle=i%2?'#274560':'#353865'
        c.beginPath();c.moveTo(x,H);c.lineTo(x+60,269+(i*37)%112);c.lineTo(x+116,H);c.fill()
      }
    })
    lighting.sky=plane(p,evening,x,y,z+.07,w,h)
    lighting.sky.renderOrder=1
    lighting.sky.material.opacity=0
  }
}
function decorate(kind){
  if(kind==='bath')return
  const p=windowWall
  landscape(p,0,3.02,.106,4.05,2.18,true)
  for(const x of [-1.98,0,1.98])box(p,cream,x,3.02,.202,.082,2.24,.098,.018)
  box(p,cream,0,3.02,.2,4.03,.072,.104,.015)
  box(p,trim,0,1.88,.234,4.48,.13,.44,.035)
  cyl(p,wood,0,4.29,.27,.044,5.08).rotation.z=PI/2
  for(let s of [-1,1]){
    ball(p,honey,2.55*s,4.29,.27,.091)
    for(let i=0;i<5;i++){
      const x=s*(1.69+i*.154)
      const curtain={kitchen:['#ff8261','#dc5545'],living:['#ffc75f','#f6ab42']}[kind][i%2]
      cyl(p,curtain,x,3.39,.304,.156,1.71,.084).rotation.z=s*.089
      cyl(p,curtain,x+.022*s,2.18,.308,.088,.781,.151).rotation.z=-s*.15
      ring(p,honey,x-.077*s,4.281,.274,.072,.022).rotation.y=PI/2
    }
    box(p,'#da6f42',2.08*s,2.556,.368,.84,.115,.167,.05)
  }
  if(kind!=='living')return
  hook(scene,'picture',.18,3.88,rear+.089,1.98,1.242)
  hook(p,'poster',-3.34,2.887,.092,1.14,1.51)
}
function hook(parent,key,x,y,z,w,h){
  const hook=group(parent,x,y,z)
  for(let side of [-1,1]){
    const arm=box(hook,'#956849',side*.205,h*.42,0,.032,.545,.03)
    arm.rotation.z=side*.873
  }
  ball(hook,wood,0,h*.42+.179,.005,.062)
  ball(hook,'#ffcf63',0,h*.42+.19,.041,.046)
  zone(parent,key,x,y,z+.071,w+.22,h+.34)
}
function painting(key){
  const poster=new T.Group()
  poster.rotation.x=-PI/2
  poster.position.y=.05
  if(key==='picture'){
    landscape(poster,0,0,0,1.8,1.062)
    return poster
  }
  box(poster,wood,0,0,0,1.14,1.51,.105,.037)
  box(poster,cream,0,0,.057,1.009,1.385,.029)
  ball(poster,'#ffbb48',.135,.266,.08,.252,.252,.01)
  for(let i=0;i<4;i++)ball(poster,i%2?'#29968b':'#68b789',-.17+i*.112,-.16-i*.056,.094,.124,.321,.014).rotation.z=.71-i*.47
  return poster
}
function plant(x,y,z,s,pot){
  const p=group(scene,x,y,z)
  p.scale.setScalar(s)
  shadow(p,0,.009,0,1.25,1.25)
  cyl(p,pot,0,.336,0,.425,.638,.307)
  cyl(p,pot,0,.622,0,.469,.15,.455)
  cyl(p,'#654236',0,.705,0,.414,.04)
  ring(p,cream,0,.457,0,.397,.028).rotation.x=PI/2
  const leaves=group(p,0,.69,0)
  for(let i=0;i<12;i++){
    const leaf=group(leaves,0,0,0)
    leaf.rotation.y=i*2.4
    const tall=i%3===0
    const h=tall?1.49:.72+rand()*.54
    cyl(leaf,green,.161,h*.324,0,.023,h*.806).rotation.z=-.39
    ball(leaf,['#389357','#83bd4f','#269567','#57ae4c'][i%4],tall?.316:.523,h*.726,0,.125,h*.39,.228).rotation.z=tall?-.39:-1.09
  }
  plants.push({p,leaves})
  return p
}
function couch(){
  const p=group(scene,-4.12,0,.09)
  p.rotation.y=PI/2
  for(let x of [-1.51,0,1.51])shadow(p,x,.009,.084,3.77,3.15,.52)
  for(const x of [-1.95,1.95])for(const z of [-.69,.69])cyl(p,wood,x,.165,z,.103,.33,.074)
  box(p,'#cd583c',0,.43,0,4.71,.51,1.864,.186)
  box(p,'#e96c4d',0,.976,-.726,4.67,1.292,.454,.206)
  for(const s of [-1,1]){
    box(p,'#f57d54',s*2.153,.813,0,.482,.907,1.995,.211)
    box(p,'#ff9768',s*.955,.769,.163,1.9,.402,1.518,.156)
    box(p,'#fc8a60',s*.955,1.249,-.475,1.893,.982,.427,.192).rotation.x=-.142
  }
  zone(p,'pillow',0,1.22,.082,4.696,1.515,1.85)
  const lamp=group(scene,-4.69,0,-2.935)
  shadow(lamp,0,.008,0,1.44,1.45)
  cyl(lamp,wood,0,.074,0,.389,.138)
  cyl(lamp,'#a46935',0,1.366,0,.045,2.64)
  const shade=new T.MeshStandardMaterial({color:'#ffcf73',emissive:'#ff9f30',emissiveIntensity:.28})
  cyl(lamp,shade,0,2.641,0,.311,.762,.503)
  ring(lamp,cream,0,2.262,0,.495,.025).rotation.x=PI/2
  const light=add(lamp,new T.PointLight(0xffbc62,3,4),0,2.16,0)
  lighting.lamp={p:lamp,name:'Торшер',kind:'lamp',light,shade}
  props.push(lighting.lamp)
}
function carpet(){
  const p=group(scene,-.457,0,.55)
  shadow(p,0,.004,0,7.286,6.185,.31)
  box(p,'#338e8b',0,.027,0,4.76,.05,3.789,.025)
  const map=texture(1024,800,(c,w,h)=>{
    c.fillStyle='#3da69f';c.fillRect(0,0,w,h)
    c.strokeStyle='#fae8ba'
    for(const d of [25,44,111]){
      c.lineWidth=d===44?4:10
      c.strokeRect(d,d,w-d*2,h-d*2)
    }
    for(let i=0;i<19;i++)for(let j=0;j<15;j++){
      const edge=i===0||i===18||j===0||j===14
      if(!edge&&(i%3!==0||j%3!==1))continue
      c.fillStyle=edge?'#ffe6ba':'#70c8b3'
      c.save();c.translate(79+48*i,78+46*j);c.rotate(PI/4)
      c.fillRect(-12,-12,24,24);c.restore()
    }
    for(let i=0;i<22000;i++){
      c.fillStyle=rand()>.5?'#ffffff16':'#25332619';c.fillRect(rand()*w,rand()*h,2,3)
    }
  })
  plane(p,map,0,.054,0,4.756,3.784,true).rotation.x=-PI/2
  for(let i=0;i<33;i++)for(let s of [-1,1])
    box(p,'#ffebc2',s*2.44,.027,-1.79+.112*i,.176,.038,.051,.018).castShadow=false

  const table=group(scene,-1.411,.055,.344)
  shadow(table,0,.012,0,2.547,3.134)
  for(let s of [-1,1])for(let f of [-1,1])
    cyl(table,wood,s*.445,.351,f*.716,.078,.679,.056).rotation.z=s*.123
  box(table,wood,0,.65,0,1.375,.146,2.272,.072)
  box(table,'#ffda99',0,.727,0,1.459,.134,2.352,.064)
  plant(-1.598,.856,-.385,.363,'#fff4df')
}
function cabinet(x,w,h,depth,c,back){
  const p=group(scene,x,0,rear+.132)
  for(let x of [-w*.31,0,w*.31])shadow(p,x,.007,depth*.814,w*.95,depth*1.96,.53)
  box(p,back,0,h/2,.054,w-.085,h-.24,.092)
  for(let s of [-1,1]){
    box(p,c,s*(w/2-.068),h/2,depth/2,.136,h-.08,depth,.029)
    for(let z of [.159,depth-.164])cyl(p,wood,s*(w/2-.197),.101,z,.098,.198,.073)
  }
  box(p,c,0,.198,depth/2,w,.155,depth,.027)
  box(p,oak,0,h,depth/2,w+.125,.155,depth+.084,.046)
  return p
}
function zone(p,key,x,y,z,w,h,d=.24){
  const area=group(p,x,y,z)
  const hit=box(area,new T.MeshBasicMaterial({visible:false}),0,0,0,w,h,d)
  hit.castShadow=hit.receiveShadow=false
  const glow=box(area,new T.MeshBasicMaterial({transparent:true,opacity:.49,color:'#6bffd1',depthWrite:false}),0,0,.132,w,h,.028,.013)
  const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(w,h,.01)),new T.LineBasicMaterial({color:'#107b60'}))
  glow.add(outline)
  glow.visible=false;glow.castShadow=glow.receiveShadow=false
  slots.push({p:area,key,glow,hit,w,h})
}
function furniture(){
  const lib=cabinet(-2.943,2.06,3.485,.854,honey,'#965937')
  for(let i=0;i<4;i++){
    const y=.282+i*.793
    if(i!==0)box(lib,oak,0,y-.051,.442,2,.102,.865,.024)
    const n=[4,2,2,4][i]
    let x=-.881
    for(let j=0;j<n;j++){
      const w=.16+.078*rand(),h=.428+.221*rand()
      const c=['#df6952','#327e82','#ffd271','#4d7398','#f4deba','#8fc97d'][Math.floor(rand()*6)]
      const g=group(lib,x+w/2,y,.518)
      box(g,c,0,h/2,0,w,h,.487,.016)
      for(let f of [.178,.79])box(g,cream,0,f*h,.245,w*.82,.028,.01)
      x+=w+.012
    }
    if(i===1||i===2){
      zone(lib,'book',0,y+.337,.883,2.093,.79)
      slots.at(-1).tag=label(lib,'Книги',-.504,y+.058,.906,.791,.259)
    }
  }
  plant(-3.459,3.565,-3.871,.473,'#e77f55')
  const shelves=cabinet(.488,4.326,2.495,.942,trim,'#b87c4b')
  box(shelves,trim,.681,1.328,.471,.105,2.196,.942,.021)
  box(shelves,trim,-.681,.808,.471,.105,1.082,.942,.021)
  box(shelves,trim,0,1.353,.47,4.104,.124,.961,.025)
  const bin=group(shelves,-.681,1.421,.686)
  box(bin,'#497f84',0,.046,0,2.45,.092,.97,.04)
  for(const s of [-1,1]){
    box(bin,'#3a9e9e',1.182*s,.175,0,.089,.34,.97,.031)
    box(bin,'#5cbeb2',0,.17,s*.453,2.437,.337,.085,.033)
    box(bin,'#308582',0,.333,s*.453,2.464,.068,.101,.024)
  }
  const figures=label(bin,'Фигурки',0,.168,.502,1.13,.249)
  zone(shelves,'figure',-.681,1.94,1.071,2.65,1.148,.83)
  slots.at(-1).tag=figures
  const keys=[null,null,'game','plush','car','ball']
  box(shelves,trim,0,.211,.623,4.3,.136,1.296,.033)
  for(let i=2;i<6;i++){
    const x=(i%3-1)*1.362,y=i<3?1.421:.279,key=keys[i]
    box(shelves,'#e5af77',x,y+.481,.132,1.254,.975,.083,.019)
    zone(shelves,key,x,y+.493,i<3?.959:1.056,1.356,1.109,i<3?.24:.56)
    if(i>=3)box(shelves,honey,x,.35,.303,1.231,.154,.387,.019)
    slots.at(-1).tag=label(shelves,types[key][1],x,i<3?y+.045:.205,i<3?.997:1.286,1.25,.29,['#ffe9bc','#d0eef2','#ffd0b8','#ffdbab','#d4ecca','#c7efea'][i])
  }
  plant(-1.082,2.579,-3.763,.442,'#f5e4c2')
  zone(shelves,'top',.431,2.896,.536,3.369,.938,1.076)
  slots.at(-1).tag=label(shelves,'Оптика и часы',.431,2.506,1.003,1.676,.256)
  const closet=cabinet(3.955,2.137,3.864,1.042,honey,'#965939')
  for(let y of [.91,1.643,2.369,3.096])box(closet,oak,0,y,.545,1.957,.124,1,.02)
  for(let s of [-1,1]){
    const door=group(closet,s*.984,2.037,1.053)
    const x=-s*.486
    box(door,'#f3b276',x,0,0,.967,3.539,.115,.048)
    box(door,'#ffcc91',x,0,.057,.809,3.353,.076,.038)
    ball(door,'#895032',-s*.836,-.097,.162,.079)
    doors.push({p:door,s})
  }
  zone(closet,'shirt',0,2.018,1.14,2.124,3.811)
  lighting.wardrobeLabel=slots.at(-1).tag=label(closet,'Одежда',0,3.865,1.126,1.212,.29)
}
function nightstand(){
  const p=group(scene,-5.014,0,3.443)
  p.rotation.y=PI/2
  shadow(p,0,.009,.623,2.4,1.89,.55)
  const paint='#449c96',edge='#6ac6b4'
  for(const side of [-1,1]){
    for(const z of [.18,1.03])cyl(p,wood,side*.676,.123,z,.088,.222,.065)
    box(p,paint,side*.805,.897,.59,.114,1.403,1.18,.032)
  }
  box(p,'#276568',0,.86,.057,1.608,1.35,.105,.027)
  box(p,oak,0,1.579,.594,1.819,.152,1.302,.047)
  box(p,trim,0,1.656,.594,1.731,.018,1.217,.009)
  for(const [key,y] of [['linen',.901],['socks',.247]]){
    box(p,edge,0,y-.067,.61,1.684,.134,1.237,.026)
    box(p,'#f4cc90',0,y-.029,.625,1.516,.058,1.181,.018)
    zone(p,key,0,y+.31,1.227,1.752,.648,.154)
    slots.at(-1).tag=label(p,types[key][1],0,y-.048,1.259,1.083,.238,'#fff2cf')
  }
  plant(-4.469,1.67,3.03,.43,'#f8e4b8')
}
function scatter(){
  for(const {key,i,x,y,z,angle,r,height,scale,place,dest} of layout()){
    const p=group(scene,x,y,z)
    p.rotation.y=angle
    p.scale.setScalar(scale)
    const art=key==='picture'||key==='poster'
    const visual=add(p,art?painting(key):model(key,types[key][i+2],i))
    if(art)visual.scale.setScalar(.695)
    const blob=shadow(p,0,.002,0,r*2.75,r*2.17,.44)
    blob.raycast=()=>{}
    const title=itemNames[key]?.[i]||types[key][0]
    items.push({p,visual,blob,key,dest,i,title,origin:p.position.clone(),angle,r,height,place,scale})
  }
}
function stain(tool,p,x,y,z,size,wall=false){
  const map=texture(256,256,c=>{
    for(let i=0;i<24;i++){
      const a=rand()*PI*2,r=rand()*101,big=tool!==3&&i<7
      c.fillStyle=tool===3?(i%2?'#ffcd68':'#9c4a29'):wall?'#80533454':'#86452470'
      c.beginPath();c.ellipse(128+Math.cos(a)*(big?r*.42:r),128+Math.sin(a)*(big?r*.27:r*.74),
        big?38+rand()*36:4+rand()*10,big?23+rand()*24:4+rand()*9,rand()-.5,0,PI*2);c.fill()
    }
  })
  const mesh=plane(p,map,x,y,z,size,size)
  if(!wall)mesh.rotation.x=-PI/2
  mesh.renderOrder=2
  jobs.push({p:mesh,tool,name:tool===3?'Крошки на ковре':wall?'Стекло':tool===1?'Пятно на полу':'Стол',size})
}
export function createRoom(kind){
  if(rooms.has(kind)){
    ;({scene,items,slots,jobs,props,doors,plants,lighting}=rooms.get(kind))
    scene.visible=true
    return scene
  }
  seed=125
  scene=group(world,0,0,0)
  items=[];slots=[];jobs=[];props=[];doors=[];plants=[];lighting={}
  windowWall=group(scene,left,0,.05)
  windowWall.rotation.y=PI/2
  building(kind);decorate(kind)
  if(kind==='bath'){
    buildBathroom({scene,items,slots,props,doors,lighting,zone,stain})
  }else if(kind==='kitchen'){
    buildKitchen({scene,items,slots,props,doors,lighting,zone,stain})
    for(let [x,y] of [[-.837,3.549],[.795,2.511]])stain(2,windowWall,x,y,.23,.947,true)
  }else{
    couch();carpet();furniture()
    zone(scene,'desk',-1.411,.856,.344,1.484,.36,2.35)
    zone(scene,'globe',-2.858,3.934,-3.791,2.1,.855,.97)
    nightstand()
    scatter()
    for(let [x,z] of floorSpots)
      stain(1,scene,x,.011,z,1.003)
    for(let [x,z] of crumbs)stain(3,scene,x,.068,z,.765)
    for(let [x,y] of [[-.837,3.549],[.795,2.511]])stain(2,windowWall,x,y,.23,.947,true)
    stain(2,scene,-1.352,.861,.768,.878)
  }
  rooms.set(kind,{scene,items,slots,jobs,props,doors,plants,lighting})
  // Shelf signs appear only under the pointer.
  for(const slot of slots)if(slot.tag)slot.tag.visible=false
  return scene
}

