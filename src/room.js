import * as T from 'three'
import {layout,floorSpots,crumbs,TV} from './layout.js'
import {buildKitchen,floorGrime} from './kitchen.js'
import {wood as grain,plaster,painted,linen} from './real.js'
import {buildBathroom} from './bathroom.js'
import {buildGarage,dirtLooks} from './garage.js'
import {buildOutside} from './outside.js'
import {buildStable} from './stable.js'
import {buildPoultry} from './poultry.js'
import {scene as world,group,box,cyl,ball,ring,texture,plane,shadow,label,model,types,itemNames,cream,honey,PI,add} from './models.js'

export let items,slots,jobs,props,doors,plants,lighting
let scene,windowWall
const rooms=new Map()
const wood='#b57647', oak='#f3bd7d', trim='#fff1cd', green='#338759'
const rear=-4.4, left=-5.3
let seed=125
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
// `size` is half the floor of the place.
function building(kind,{x:X,z:Z}){
  const rear=-Z, left=-X, garage=kind==='garage', outside=kind==='outside'
  const underlay=texture(768,640,c=>{
    c.filter='blur(24px)'
    c.fillStyle='#76390f59';c.fillRect(76,69,616,506)
    c.filter='blur(8px)'
    c.fillStyle='#60300f40';c.fillRect(84,69,600,502)
  })
  plane(scene,underlay,0,-.595,.084,2*X+3.214,2*Z+2.93).rotation.x=-PI/2
  box(scene,outside?'#7d5f43':garage?'#8f8b81':'#a35e3b',0,-.30,0,2*X+.39,.51,2*Z+.39,.14)
  box(scene,outside?'#6b8f45':garage?'#c9c6bd':oak,0,-.15,0,2*X+.42,.18,2*Z+.42,.085)
  box(scene,outside?'#78a84c':garage?'#a9a69d':'#b57747',0,-.067,0,2*X+.1,.075,2*Z+.06,.03)
  if(outside){
    // A lawn with darker tufts and worn patches.
    const lawn=texture(1400,1000,c=>{
      c.fillStyle='#8fbf55';c.fillRect(0,0,1400,1000)
      for(let i=0;i<14000;i++){
        c.fillStyle=['#6f9f3c66','#a9d36a66','#5c8a3455','#c9b96a33'][i%4]
        c.fillRect(rand()*1400,rand()*1000,2+rand()*3,5+rand()*8)
      }
    })
    box(scene,new T.MeshStandardMaterial({map:lawn}),0,-.031,0,2*X,.062,2*Z)
  }else if(garage){
    // Light concrete with fine specks and expansion joints.
    const concrete=texture(1400,1000,c=>{
      c.fillStyle='#cfccc4';c.fillRect(0,0,1400,1000)
      for(let i=0;i<9000;i++){
        c.fillStyle=['#ffffff55','#7d786f40','#a39e9355'][i%3]
        c.fillRect(rand()*1400,rand()*1000,2+rand()*3,2+rand()*3)
      }
      c.fillStyle='#8f8b8166'
      for(const x of [466,933])c.fillRect(x,0,5,1000)
      c.fillRect(0,500,1400,5)
    })
    box(scene,new T.MeshStandardMaterial({map:concrete}),0,-.031,0,2*X,.062,2*Z)
  }else if(kind==='kitchen'){
    // Oak boards of uneven length.
    const boards=['#a97a4f','#9c6d45','#b18458','#946540','#a57449'].map(color=>grain(color,'#3b2314',.42))
    for(let i=0;i<22;i++){
      let a=-X,n=i
      while(a<X-.001){
        const b=Math.min(X,a+(a===-X?.9+(i*7%5)*.5:2.9))
        box(scene,boards[n++*3%5],(a+b)/2,-.044,-Z+2*Z/22*(i+.5),b-a-.012,.088,2*Z/22-.012,.006).castShadow=false
        a=b
      }
    }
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
  // Around the house there are no walls: the cottage itself stands on the lawn.
  if(!outside)for(const [x,z,w,angle] of [[0,rear,2*X+.37,0],[left,0,2*Z+.37,PI/2]]){
    const wall=group(scene,x,0,z)
    wall.rotation.y=angle
    box(wall,{kitchen:kind==='kitchen'&&plaster('#dfd5c2'),living:'#92cfc9',garage:'#efe3cb'}[kind],0,2.345,-.135,w,4.77,.27,.045)
    const cook=kind==='kitchen',crown=garage?'#fff1cd':cook?grain('#7a5033'):'#f7d69f'
    const panel=cook&&painted('#56685a')
    box(wall,cook?panel:garage?'#8c9567':'#609c98',0,.66,.01,w,1.35,.07)
    for(let i=.11;i<w;i+=.40)box(wall,cook?panel:garage?'#9aa374':'#83b6aa',i-w/2,.68,.06,.035,1.305,.039,.01)
    box(wall,cook?crown:trim,0,1.38,.055,w,.113,.15,.026)
    box(wall,cook?crown:trim,0,.102,.065,w,.20,.16,.03)
    box(wall,crown,0,4.745,-.127,w+.055,.132,.36,.048)
    box(wall,crown,(w/2-.055)*(angle?-1:1),2.347,-.117,.174,4.752,.35,.041)
  }
  if(!outside)box(scene,trim,left,2.37,rear,.18,4.76,.18,.04)
}

// The same garden out of focus by day and by night.
function garden(night){
  return texture(768,512,(c,W,H)=>{
    let n=41
    const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
    const g=c.createLinearGradient(0,0,0,H)
    g.addColorStop(0,night?'#111a3a':'#a9c8de');g.addColorStop(.62,night?'#47507e':'#eef0e2');g.addColorStop(1,night?'#18231d':'#9aa66f')
    c.fillStyle=g;c.fillRect(0,0,W,H)
    // Sun or moon in one place.
    c.shadowColor=night?'#dfe6ff':'#fff2b8';c.shadowBlur=45
    c.fillStyle=night?'#f2f3ff':'#fff6cf'
    c.beginPath();c.arc(560,112,36,0,PI*2);c.fill()
    c.shadowBlur=0
    for(let i=0;i<60;i++){
      const x=r()*W,y=r()*H*.5,size=1+r()*1.8
      if(night){c.fillStyle='#fff6d8';c.beginPath();c.arc(x,y,size,0,PI*2);c.fill()}
    }
    c.filter='blur(7px)'
    for(let i=0;i<520;i++){
      const x=r()*W,y=H*.5+r()*r()*H*.5+Math.sin(x/90)*44-r()*60
      c.fillStyle=(night?['#152920','#1d3427','#27412e','#10201a','#334a32']:['#4f6b3a','#6d8748','#879c55','#3d5533','#a5b56a'])[i%5]
      c.beginPath();c.arc(x,y,9+r()*24,0,PI*2);c.fill()
    }
    for(let i=0;i<60;i++){
      c.fillStyle=(night?['#8d97bd','#6f516a','#8d7d56']:['#f4ead0','#d98f7c','#e8c25e'])[i%3]
      c.beginPath();c.arc(r()*W,H*.78+r()*H*.2,3+r()*5,0,PI*2);c.fill()
    }
  })
}
// Hills and firs. `window` picks the clear daytime colours; `night` keeps the shapes and darkens them.
function hills(window,night){
  return texture(768,512,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H)
    g.addColorStop(0,night?'#23316b':window?'#78ccf6':'#ffac84');g.addColorStop(1,night?'#8a68a8':'#fff7cd')
    c.fillStyle=g;c.fillRect(0,0,W,H)
    function oval(x,y,w,h,bg){
      c.fillStyle=bg;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill()
    }
    if(night)for(let i=0;i<45;i++)oval((i*197)%W,(i*i*23)%249,i%4?1.7:3,i%4?1.7:3,'#fff4c6')
    oval(535,155,82,82,night?'#f4f2ff':'#fff4b5')
    for(let i of [135,350,710]){
      const y=i===350?90:196,cloud=night?'#5d5f96':'#fffdf2'
      oval(i,y,79,24,cloud);oval(i-7,y-18,38,32,cloud)
    }
    oval(560,549,384,262,night?'#33586a':window?'#8ace8d':'#4ca8a1')
    oval(80,553,450,213,night?'#2a4a5e':window?'#5eba8b':'#22767b')
    for(let i=0;i<7;i++){
      const a=i*144-55
      c.fillStyle=night?'#1e3550':window?'#419e72':'#205961'
      c.beginPath();c.moveTo(a,512);c.lineTo(a+70,270+i%3*52);c.lineTo(a+145,512);c.fill()
    }
  })
}
function landscape(p,x,y,z,w,h,window=false,soft=false){
  const view=night=>soft?garden(night):hills(window,night)
  const frame=soft?grain('#8a5a36'):window?cream:wood
  box(p,frame,x,y,z,w+.18,h+.18,.1,.038)
  box(p,soft?frame:trim,x,y,z+.045,w+.085,h+.085,.032,.012)
  plane(p,view(false),x,y,z+.069,w,h)
  if(window){
    lighting.sky=plane(p,view(true),x,y,z+.07,w,h)
    lighting.sky.renderOrder=1
    lighting.sky.material.opacity=0
  }
}
function decorate(kind){
  const p=windowWall,cook=kind==='kitchen'
  const joinery=cook?grain('#8a5a36'):cream,sill=cook?joinery:trim,brass=cook?grain('#5d3b25'):honey
  landscape(p,0,3.02,.106,4.05,2.18,true,cook)
  for(const x of [-1.98,0,1.98])box(p,joinery,x,3.02,.202,.082,2.24,.098,.018)
  box(p,joinery,0,3.02,.2,4.03,.072,.104,.015)
  box(p,sill,0,1.88,cook?.11:.234,4.48,.13,cook?.2:.44,.035)
  cyl(p,cook?brass:wood,0,4.29,.27,.044,5.08).rotation.z=PI/2
  for(let s of [-1,1]){
    ball(p,brass,2.55*s,4.29,.27,.091)
    for(let i=0;i<5;i++){
      const x=s*(1.69+i*.154)
      const curtain=cook?linen(['#d8ccb2','#c9bc9f'][i%2]):['#ffc75f','#f6ab42'][i%2]
      cyl(p,curtain,x,3.39,.304,.156,1.71,.084).rotation.z=s*.089
      cyl(p,curtain,x+.022*s,2.18,.308,.088,.781,.151).rotation.z=-s*.15
      ring(p,brass,x-.077*s,4.281,.274,.072,.022).rotation.y=PI/2
    }
    box(p,cook?linen('#9d5a42'):'#da6f42',2.08*s,2.556,.368,.84,.115,.167,.05)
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
// A large flat screen on a white stand with three drawers.
function television(){
  const p=group(scene,TV.x,0,TV.z)
  p.rotation.y=-PI/2
  shadow(p,0,.009,0,2.8,1.4,.5)
  const white='#fbf8f1',black='#22272c'
  for(const x of [-.98,.98])for(const z of [-.27,.27])cyl(p,wood,x,.078,z,.048,.156,.032)
  box(p,white,0,.37,0,2.12,.44,.7,.03)
  box(p,white,0,.62,0,2.24,.075,.78,.028)
  for(const x of [-.69,0,.69]){
    box(p,'#cfc6b4',x,.37,.347,.66,.36,.014,.006)
    box(p,'#ffffff',x,.37,.362,.625,.325,.032,.012)
    box(p,'#e6ae3c',x,.46,.388,.22,.032,.026,.01)
  }
  box(p,black,0,.678,-.06,.72,.038,.34,.012)
  box(p,black,0,.77,-.11,.15,.17,.07,.02)
  box(p,black,0,1.45,-.08,2.08,1.21,.08,.03)
  // The dark glass with two slanting reflections.
  const glass=texture(512,292,(c,w,h)=>{
    const dusk=c.createLinearGradient(0,0,w,h)
    dusk.addColorStop(0,'#3d5263');dusk.addColorStop(1,'#141b23')
    c.fillStyle=dusk;c.fillRect(0,0,w,h)
    c.fillStyle='#ffffff1c'
    for(const [x,wide] of [[120,78],[235,26]]){
      c.beginPath();c.moveTo(x,0);c.lineTo(x+wide,0);c.lineTo(x+wide-130,h);c.lineTo(x-130,h);c.fill()
    }
  })
  plane(p,glass,0,1.46,-.037,1.98,1.11,true)
  ball(p,'#e0584a',0,.875,-.035,.012)
  // The camera looks at its back: the housing, the vents, the cable down into the drawers.
  box(p,'#3b444d',0,1.32,-.135,1.5,.74,.045,.02)
  for(let i=0;i<5;i++)box(p,black,0,1.55-i*.065,-.16,.72,.022,.008,.003)
  cyl(p,black,0,.82,-.17,.016,.36)
  box(p,'#e9e3d6',0,.37,-.353,1.98,.34,.012,.004)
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
// `steps` are the tools of a job that takes several; `look` names a drawing of its own.
function stain(tool,p,x,y,z,size,wall=false,{name,steps,look,group:task,tall}={}){
  const map=texture(256,256,c=>{
    if(look)return dirtLooks[look](c,rand)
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
  if(tall)mesh.scale.y=tall
  jobs.push({p:mesh,tool,name:name||(tool===3?'Крошки на ковре':wall?'Стекло':tool===1?'Пятно на полу':'Стол'),size,tall,look,group:task,...(steps&&{steps,step:0})})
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
  // The bathroom, the stable and the poultry house have their own floors and walls.
  if(kind!=='bath'&&kind!=='stable'&&kind!=='poultry')building(kind,kind==='garage'||kind==='outside'?{x:7,z:5}:{x:5.3,z:4.4})
  if(kind==='living'||kind==='kitchen')decorate(kind)
  if(kind==='poultry'){
    buildPoultry({scene,items,slots,jobs,props,doors,lighting,zone,stain,landscape})
  }else if(kind==='stable'){
    buildStable({scene,items,slots,jobs,props,doors,lighting,zone,stain,landscape})
  }else if(kind==='outside'){
    buildOutside({scene,items,slots,jobs,props,doors,plants,lighting,zone,stain})
  }else if(kind==='garage'){
    buildGarage({scene,items,slots,jobs,props,doors,lighting,zone,stain,landscape})
  }else if(kind==='bath'){
    buildBathroom({scene,items,slots,jobs,props,doors,lighting,zone,landscape})
  }else if(kind==='kitchen'){
    buildKitchen({scene,items,slots,jobs,props,doors,lighting,zone,stain})
    for(let [x,y] of [[-.837,3.549],[.795,2.511]])stain(2,windowWall,x,y,.23,.947,true)
    jobs.push(floorGrime(scene))
  }else{
    couch();carpet();furniture()
    zone(scene,'desk',-1.411,.856,.344,1.484,.36,2.35)
    zone(scene,'globe',-2.858,3.934,-3.791,2.1,.855,.97)
    nightstand()
    television()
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

