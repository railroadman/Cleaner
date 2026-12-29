import * as T from 'three'
import {tr} from './i18n.js'
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,box,ball,cyl,ring,plane,texture,PI} from './models.js'
import {mat,wood,linen,grainMap,paperLabel} from './real.js'

const leaf='#51a550'
const metal=()=>mat('#c2c6c8',.26,.88),brass=()=>mat('#b8935a',.3,.85),dark=()=>mat('#1e2024',.4,.5)
const glass=()=>mat('#e8f4f2',.04,.1,{transparent:true,opacity:.2,depthWrite:false,envMapIntensity:1.6})
const band=(p,c,y,r,t)=>{ring(p,c,0,y,0,r,t).rotation.x=PI/2}
function cast(p,geometry,material){
  const mesh=new T.Mesh(geometry,material)
  mesh.receiveShadow=mesh.castShadow=!material.transparent
  p.add(mesh)
  return mesh
}
// Revolve a cross-section, keeping each ring available for lobes and colour gradients.
function profile(p,points,material,deform){
  const geometry=new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),40)
  if(deform){
    const pos=geometry.attributes.position
    for(let j=0;j<pos.count;j++){
      const a=Math.floor(j/points.length)*PI/20
      deform(pos,j,a)
    }
    geometry.computeVertexNormals()
  }
  return cast(p,geometry,material)
}
// A flat piece cut to an outline on the ground plane, like a blade or a wedge.
function flat(p,outline,material,y,height,bevel=.006){
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
  const mesh=cast(p,new T.ExtrudeGeometry(shape,{depth:height,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}),material)
  mesh.rotation.x=-PI/2
  mesh.position.y=y
  return mesh
}
function skin(p,points,base,tip,lobes=0,bend=0){
  const colors=[],low=new T.Color(base),high=new T.Color(tip)
  const h=Math.max(...points.map(v=>v[1]))
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.43})
  const obj=profile(p,points,mat,(pos,j,a)=>{
    const y=pos.getY(j)/h
    const groove=lobes?Math.cos(a*lobes):0
    const r=1+groove*(lobes===4?.105:.046)
    pos.setXYZ(j,pos.getX(j)*r+bend*y*y,pos.getY(j),pos.getZ(j)*r)
    colors.push(...low.clone().lerp(high,Math.min(1,y*.86+.11*Math.cos(a-1))).multiplyScalar(1+.14*groove).toArray())
  })
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return obj
}
function stem(p,points,r,c){
  const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  p.add(new T.Mesh(new T.TubeGeometry(path,14,r,8),new T.MeshStandardMaterial({color:c})))
}
function crown(p,y,n,length){
  for(let j=0;j<n;j++){
    const g=group(p,0,y,0)
    g.rotation.y=j*2*PI/n+.53
    const tip=group(g,0,0,0)
    tip.rotation.z=n===1?.41:j%2?-.23:.14
    const blade=profile(tip,[[0,0],[.05,length*.25],[.068,length*.46],[.049,length*.73],[0,length]],
      new T.MeshStandardMaterial({color:j%2?'#318338':'#65ae26'}))
    blade.rotation.z=-PI/2
    blade.scale.x=.26
    if(n===1)box(tip,'#c1dc4c',length*.42,.017,0,length*.74,.009,.01)
  }
}
function sprig(p,y){
  stem(p,[[0,y-.072,0],[.014,y+.055,0],[-.024,y+.129,0]],.021,'#673718')
  crown(p,y+.043,1,.247)
}
function produce(p,key,i){
  if(key==='fruit'){
    if(i===0){
      skin(p,[[0,.03],[.096,.004],[.17,.026],[.239,.154],[.265,.303],[.234,.394],[.158,.441],[.084,.432],[0,.37]],'#a1092d','#ff3927',5)
      sprig(p,.402)
    }else if(i===1){
      const orange=ball(p,new T.MeshStandardMaterial({color:'#ff8300',roughness:.65}),0,.241,0,.26,.239,.26)
      const geo=orange.geometry=orange.geometry.clone(),pos=geo.attributes.position
      const colors=[]
      for(let j=0;j<pos.count;j++)colors.push(1,.84+.29*Math.sin(j*89),.92)
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      orange.material.vertexColors=true
      crown(p,.478,5,.071)
      crown(p,.49,1,.202)
    }else if(i===2){
      skin(p,[[0,.018],[.105,.004],[.195,.054],[.23,.155],[.216,.258],[.141,.378],[.108,.5],[.074,.549],[0,.555]],'#83b72b','#e4e744',0,.037)
      sprig(group(p,.037,0,0),.54)
    }else if(i===3){
      ball(p,'#582395',0,.097,0,.094)
      for(let j=1;j<=3;j++)for(let k=0;k<j+3;k++){
        const a=k*2*PI/(j+3)+j,r=.054+.038*j
        ball(p,['#602496','#9046c2','#7336b5'][(k+j)%3],r*Math.cos(a),.091+j*.112,r*Math.sin(a),.102)
      }
      ball(p,'#8738b6',0,.425,0,.112)
      sprig(p,.495)
      crown(p,.516,3,.184)
    }else if(i===4){
      for(let n=-1;n<=1;n++){
        const b=group(p,.322,.29+n*n*.04,n*.117)
        b.rotation.z=PI/2
        const curve=t=>.79*(t-.5)**2-.198
        const points=[]
        for(let j=0;j<=16;j++){
          const t=j/16
          points.push([.022+.06*Math.sin(PI*t)**.56,t*.64])
        }
        profile(b,points,new T.MeshStandardMaterial({color:n?'#ffce0d':'#ffe548'}),(pos,j)=>{
          const t=pos.getY(j)/.64
          pos.setX(j,pos.getX(j)+curve(t))
          pos.setZ(j,pos.getZ(j)-t*t*n*.076)
        })
        ball(b,'#60381b',0,0,0,.027)
        cyl(b,'#95af2a',.038,.676,-n*.076,.027,.115,.039).rotation.z=-.82
        ball(b,'#63401f',.079,.715,-n*.076,.028)
      }
    }else{
      const g=group(p,.327,.203,0)
      g.rotation.z=PI/2
      skin(g,[[0,0],[.051,.022],[.071,.076],[.156,.141],[.201,.261],[.2,.395],[.152,.515],[.066,.602],[.043,.65],[0,.659]],'#ffb700','#fff328')
      crown(g,.6,1,.167)
    }
    return
  }
  if([0,1,3].includes(i)){
    const g=group(p,.33,i===3?.193:.133,0)
    g.rotation.z=PI/2
    if(i===0){
      skin(g,[[0,0],[.025,.026],[.064,.26],[.114,.48],[.134,.585],[.122,.637],[.08,.67],[0,.68]],'#ef560a','#ff8611')
      for(let j=0;j<5;j++)band(g,'#e05512',.208+j*.084,.054+j*.018,.007)
      for(let j=-2;j<=2;j++){
        const b=group(g,0,.658,0)
        b.rotation.z=j*.35
        cyl(b,'#5b9d21',0,.079,0,.014,.185)
        ball(b,j%2?'#3e9325':'#8abf24',0,.169,0,.049,.102,.048)
      }
    }else if(i===1){
      skin(g,[[0,0],[.084,.017],[.121,.072],[.131,.32],[.122,.582],[.081,.685],[0,.707]],'#155938','#65b224',8,.047)
      for(let j=0;j<26;j++){
        const y=.088+j*.02,a=j*2.4
        ball(g,'#9acc4f',.128*Math.cos(a)+.047*(y/.707)**2,y,.128*Math.sin(a),.013)
      }
    }else{
      skin(g,[[0,0],[.097,.022],[.173,.096],[.194,.21],[.17,.342],[.108,.494],[.085,.617],[0,.684]],'#381364','#9642c8',0,.104)
      const cap=group(g,.092,.593,0)
      ball(cap,'#42851e',0,.024,0,.108,.092,.105)
      stem(cap,[[0,.07,0],[.039,.113,0],[.024,.174,0]],.032,'#659529')
      for(let j=0;j<5;j++)ball(cap,leaf,.077*Math.cos(j*1.257),-.015,.077*Math.sin(j*1.257),.043,.094,.046)
    }
  }else if(i===2){
    cyl(p,'#9cca53',0,.142,0,.092,.284,.074)
    for(let j=0;j<7;j++){
      const g=group(p,0,0,0)
      g.rotation.y=j*2*PI/7
      cyl(g,'#80b941',.084,.235,0,.047,.244).rotation.z=-.76
      ball(g,j%2?'#237735':'#318934',.157,.347,0,.133)
      for(let k=-1;k<=1;k++)ball(g,'#52a936',.19,.436-k*k*.019,k*.073,.058)
    }
    ball(p,'#459d30',0,.444,0,.159,.122,.156)
  }else if(i===4){
    skin(p,[[0,.01],[.137,.019],[.243,.098],[.275,.218],[.228,.33],[.134,.38],[0,.336]],'#dd2710','#ff4920',6)
    crown(p,.384,6,.19)
    cyl(p,'#39822c',0,.411,0,.024,.124).rotation.z=.39
  }else{
    skin(p,[[0,.057],[.111,.004],[.186,.027],[.207,.157],[.239,.354],[.219,.416],[.145,.461],[0,.399]],'#ee8207','#ffda19',4)
    crown(p,.44,4,.111)
    stem(p,[[0,.417,0],[.018,.514,0],[.107,.545,0]],.04,'#35892d')
  }
}
const peels=new Map()
// Real peel is uneven: pores, mottling and colours a shade calmer than paint.
function ripen(p,rough){
  const pores=grainMap('#808080',['#ffffff','#000000','#b0b0b0'],[3,3],1800)
  const mottle=grainMap('#ffffff',['#e6e0d2','#fffdf6','#d5cdbb'],[9,7],260)
  p.traverse(o=>{
    if(!o.isMesh)return
    const key=o.material.uuid+rough
    if(!peels.has(key)){
      const m=o.material.clone()
      m.roughness=.36;m.map=mottle;m.bumpMap=pores;m.bumpScale=rough
      // Vertex colours already carry the hue; only their brightness is eased.
      if(m.vertexColors&&m.color.getHex()===0xffffff)m.color.set('#d6d0cc')
      else m.color.offsetHSL(0,-.1,-.04)
      peels.set(key,m)
    }
    o.material=peels.get(key)
  })
}
function jar(p,r,h){
  profile(p,[[0,.004],[r*.86,.004],[r,.035],[r,h*.8],[r*.86,h*.9],[r*.74,h*.92],[r*.74,h]],glass()).renderOrder=2
}
function contents(p,r,h,map,rough=.7){
  cyl(p,mat('#ffffff',rough,0,{map}),0,h/2+.012,0,r,h,r,40)
}
function preserves(p,i){
  const juice=(color,opacity)=>{cyl(p,mat(color,.1,0,{transparent:true,opacity,depthWrite:false}),0,.2,0,.196,.37).renderOrder=1}
  jar(p,.214,.47)
  if(i===0){
    contents(p,.19,.34,grainMap('#5e0d18',['#8a1426','#3c0710','#b0283a'],[9,7],500),.18)
    const cloth=linen('#d9cdb4','#8e2f2f')
    cyl(p,cloth,0,.485,0,.17,.05,.19)
    cyl(p,cloth,0,.518,0,.15,.022)
    band(p,mat('#b08a5c',.9),.47,.17,.012)
  }else{
    if(i===1){
      juice('#9a9a46',.42)
      for(let j=0;j<9;j++){
        const a=j*2*PI/9
        ball(p,mat(j%2?'#4d6422':'#66782c',.35),.125*Math.cos(a),.19+(j%3)*.022,.125*Math.sin(a),.052,.165,.052).rotation.z=(j%3-1)*.1
      }
      for(let j=0;j<5;j++)ball(p,mat('#d8c87a',.5),.17*Math.cos(j*1.7),.06+j*.01,.17*Math.sin(j*1.7),.024)
    }else if(i===2){
      cyl(p,mat('#c67a0c',.06,.15,{transparent:true,opacity:.9,emissive:'#4a2600',emissiveIntensity:.55}),0,.2,0,.19,.38).renderOrder=1
    }else{
      juice('#b84b1e',.34)
      for(let j=0;j<12;j++){
        const a=j*2.4
        ball(p,mat(j%3?'#a92a16':'#c2431d',.3),.105*Math.cos(a),.08+(j%4)*.092,.105*Math.sin(a),.082)
      }
    }
    const lid=i===2?brass():metal()
    cyl(p,lid,0,.5,0,.172,.07)
    for(const y of [.475,.525])band(p,lid,y,.172,.008)
  }
  paperLabel(p,['Варенье','Огурцы','Мёд','Томаты'][i],.219,.2,.15,'домашнее')
}
function cup(p,i){
  const glaze=mat(['#e8e1d2','#41566b','#a9573a','#6d7452','#33363b'][i],.14)
  const outer=[[0,.008],[.108,.008],[.122,0],[.138,.02],[.166,.09],[.182,.2],[.19,.34],[.194,.355]]
  const inner=[[.182,.36],[.174,.34],[.166,.2],[.148,.09],[.11,.05],[0,.045]]
  profile(p,[...outer,...inner],glaze)
  band(p,mat('#b59a72',.6),.357,.186,.007)
  const grip=cast(p,new T.TorusGeometry(.085,.024,10,28,PI*1.25),glaze)
  grip.position.set(.178,.19,0)
  grip.rotation.z=-PI*.62
  if(i<2)for(const y of [.26,.285])band(p,mat(i?'#d9d2c2':'#3f5878',.2),y,.1865,.004)
}
function plate(p,i){
  profile(p,[[0,.03],[.19,.03],[.215,.006],[.235,.006],[.25,.03],[.356,.09],[.356,.102],[.338,.106],[.262,.058],[.23,.048],[0,.048]],mat('#ece7dc',.12))
  const paint=mat(['#2f4a66','#8c3b2e','#b89a5a','#4f6148','#2b2d31','#7a5a72'][i],.2,i===2?.7:0)
  band(p,paint,.104,.346,.008)
  band(p,paint,.062,.262,.004)
}
function cleaner(p,i){
  if(i<3){
    const cloth=linen(['#c4b598','#6f806a','#9d5a42'][i],['#6b7f8f','#e6dfcd','#e6dfcd'][i])
    box(p,cloth,0,.05,0,.526,.09,.407,.035)
    box(p,cloth,0,.122,-.035,.516,.066,.33,.028)
    box(p,cloth,0,.172,-.064,.5,.044,.25,.02)
  }else{
    const foam=mat('#ffffff',.95,0,{map:grainMap(['#d3ad45','#c4766b','#c9a348'][i-3],['#8a6a22aa','#fff0b066'],[4,4],700)})
    const pad=mat('#ffffff',1,0,{map:grainMap('#33503c',['#1d3226','#5b7a61'],[5,2],1400)})
    box(p,pad,0,.035,0,.47,.062,.33,.02)
    box(p,foam,0,.128,0,.47,.124,.33,.04)
  }
}
function cutlery(p,i){
  const silver=metal()
  flat(p,[[-.39,-.036],[-.35,-.048],[-.22,-.026],[.06,-.017],[.14,-.028],[.14,.028],[.06,.017],[-.22,.026],[-.35,.048],[-.39,.036]],silver,.045,.018,.008)
  if(i<3){
    // Four tines cut out of one plate.
    const head=[[.12,-.028],[.2,-.082]]
    for(let j=0;j<4;j++){
      const z=-.082+j*.047
      head.push([.385,z],[.385,z+.023])
      if(j<3)head.push([.24,z+.023],[.24,z+.047])
    }
    head.push([.2,.082],[.12,.028])
    flat(p,head,silver,.045,.016,.004)
  }else{
    ball(p,silver,.255,.07,0,.135,.042,.092)
    ball(p,mat('#e2e5e6',.12,.95),.262,.096,0,.104,.022,.068)
  }
}
function knife(p,i){
  const silver=metal(),length=[.47,.427,.315][i],w=[.139,.202,.121][i],end=length-.05
  let outline
  if(i===0){
    outline=[[-.05,-w*.34],[end-.03,-w*.34],[end,-w*.1],[end-.02,w*.36]]
    for(let x=end-.05;x>0;x-=.046)outline.push([x,w*.46],[x-.023,w*.34])
    outline.push([-.05,w*.42])
  }else if(i===1)outline=[[-.05,-w*.34],[end*.62,-w*.36],[end,-w*.14],[end*.82,w*.2],[end*.45,w*.42],[-.05,w*.46]]
  else outline=[[-.05,-w*.36],[end*.7,-w*.36],[end,-w*.3],[end*.6,w*.36],[-.05,w*.38]]
  flat(p,outline,silver,.044,.016,.005)
  box(p,silver,-.05,.055,0,.036,.07,.092,.012)
  box(p,wood('#5a3721','#1c0f07',.4),-.235,.055,0,.34,.072,.09,.026)
  for(const x of [-.34,-.235,-.13])cyl(p,brass(),x,.092,0,.017,.008)
}
// Cutting boards of five shapes. All start at x=-.3, so they stand level on the shelf.
function board(p,i){
  const material=wood(['#c79a63','#a8743f','#d9b27c','#8a5a36','#b8844e'][i])
  const around=(cx,rx,rz,from,to)=>Array.from({length:33},(_,n)=>{
    const a=from+(to-from)*n/32
    return [cx+Math.cos(a)*rx,Math.sin(a)*rz]
  })
  const outline=[
    [[-.3,-.21],[.26,-.21],[.26,-.055],[.45,-.055],[.45,.055],[.26,.055],[.26,.21],[-.3,.21]],
    [...around(-.07,.23,.23,.22,PI*2-.22),[.36,-.05],[.36,.05]],
    around(.06,.36,.18,0,PI*2*32/33),
    [[-.3,-.12],[.2,-.12],[.27,-.045],[.5,-.045],[.5,.045],[.27,.045],[.2,.12],[-.3,.12]],
    [[-.3,-.21],[.18,-.21],[.18,.21],[-.3,.21]]
  ][i]
  flat(p,outline,material,0,.045,.008)
  // A hole to hang it by; the square one has a juice groove instead.
  if(i===0)cyl(p,dark(),.4,.052,0,.022,.006)
  if(i===1)cyl(p,dark(),.31,.052,0,.022,.006)
  if(i===3)cyl(p,dark(),.45,.052,0,.022,.006)
  if(i===4)for(const s of [-1,1]){
    box(p,dark(),-.06,.052,.17*s,.4,.006,.016)
    box(p,dark(),-.06+.2*s,.052,0,.016,.006,.34)
  }
}
function pot(p,i){
  const enamel=mat(['#8e2f27','#d3cdbf','#2f4257'][i],.16),steelRim=metal()
  profile(p,[[0,.006],[.235,.006],[.264,.028],[.282,.08],[.29,.3],[.3,.315]],enamel)
  profile(p,[[.3,.315],[.276,.315],[.268,.08],[.235,.045],[0,.045]],mat('#e4e0d6',.25))
  band(p,dark(),.317,.29,.011)
  for(const s of [-1,1]){
    const grip=cast(p,new T.TorusGeometry(.078,.022,8,20,PI),enamel)
    grip.position.set(.283*s,.25,0)
    grip.rotation.set(PI/2,0,-s*PI/2)
  }
  profile(p,[[.292,.322],[.21,.37],[.09,.396],[0,.4]],glass()).renderOrder=2
  band(p,steelRim,.325,.292,.011)
  cyl(p,steelRim,0,.414,0,.028,.04)
  cyl(p,dark(),0,.446,0,.062,.038,.048)
}
const plateWare=(p,r,color='#ece7dc')=>profile(p,[[0,.02],[r*.66,.02],[r*.72,.006],[r,.045],[r*.95,.056],[r*.7,.032],[0,.032]],mat(color,.14))
function bread(p,y,color){
  flat(p,[[-.2,.16],[.2,.16],[-.2,-.18]],mat('#b9793c',.8),y,.05,.01)
  flat(p,[[-.17,.135],[.145,.135],[-.17,-.13]],mat(color,.9),y+.046,.012,.004)
}
function sandwich(p,ham){
  bread(p,.012,'#f0dcae')
  flat(p,[[-.23,.19],[-.1,.15],[.02,.2],[.12,.16],[.23,.18],[.02,-.02],[-.08,-.06],[-.21,-.21]],mat('#6f9a3a',.7),.082,.012,.008)
  flat(p,[[-.19,.15],[.19,.16],[-.19,-.17]],mat(ham?'#d9777a':'#eab23c',.45),.104,.026,.008)
  if(ham)for(const [x,z] of [[-.09,.04],[.04,.09]])cyl(p,mat('#c4301f',.3),x,.142,z,.062,.016)
  else for(const [x,z] of [[-.08,.03],[.05,.09]])cyl(p,mat('#b9d38a',.4),x,.142,z,.055,.016)
  bread(p,.155,'#e9d29c')
}
const link=(p,color,x,y,z,r,length,rough=.3)=>{
  const m=cast(p,new T.CapsuleGeometry(r,length,6,16),mat(color,rough))
  m.position.set(x,y,z)
  m.rotation.z=PI/2
  return m
}
// Meat and cheese are painted on small canvases: patches, veins and crumbs that flat colour cannot give.
const dice=seed=>(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const painting=(base,seed,draw)=>texture(256,256,c=>{c.fillStyle=base;c.fillRect(0,0,256,256);draw(c,dice(seed))})
// Soft round patches: browning, mottling, juice.
function blots(c,r,colors,n,min,max){
  for(let k=0;k<n;k++){
    const x=r(0,256),y=r(0,256),size=r(min,max),color=colors[k%colors.length]
    const g=c.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g;c.beginPath();c.arc(x,y,size,0,PI*2);c.fill()
  }
}
function flecks(c,r,colors,n,min,max,spread=128){
  for(let k=0;k<n;k++){
    const a=r(0,PI*2),d=Math.sqrt(r())*spread
    c.fillStyle=colors[k%colors.length]
    c.beginPath();c.ellipse(128+Math.cos(a)*d,128+Math.sin(a)*d,r(min,max),r(min,max)*.7,r(0,PI),0,PI*2);c.fill()
  }
}
// Wandering lines: fat in meat, fibres in a cut.
function veins(c,r,color,n,width,step){
  c.strokeStyle=color;c.lineCap='round'
  for(let k=0;k<n;k++){
    let x=r(20,236),y=r(20,236)
    c.lineWidth=r(width*.4,width);c.beginPath();c.moveTo(x,y)
    for(let j=0;j<5;j++){x+=r(-step*.4,step);y+=r(-step*.6,step*.6);c.lineTo(x,y)}
    c.stroke()
  }
}
const rimLine=(c,color,width,radius=128)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(128,128,radius-width/2,0,PI*2);c.stroke()}
const surface=(map,roughness,bump=0)=>mat('#ffffff',roughness,0,{map,envMapIntensity:.8,...bump?{bumpMap:map,bumpScale:bump}:{}})
// An irregular rounded piece: a ball with a wavy edge, a flattened top and an uneven skin, painted from above.
function blob(p,material,x,y,z,w,h,d,{wave=.1,rough=.03,flatten=.65,seed=1}={}){
  const r=dice(seed),a0=r(0,6),a1=r(0,6),a2=r(0,6)
  const geometry=new T.SphereGeometry(1,48,32),pos=geometry.attributes.position,uv=geometry.attributes.uv
  for(let j=0;j<pos.count;j++){
    const X=pos.getX(j),Y=pos.getY(j),Z=pos.getZ(j),a=Math.atan2(Z,X)
    const edge=1+wave*(Math.sin(a*2+a0)*.6+Math.sin(a*3+a1)*.4)
    const lump=1+rough*(Math.sin(X*11+a2)*Math.sin(Z*13+Y*7)+.6*Math.sin((X-Z)*23+Y*17+a0))
    pos.setXYZ(j,X*edge*lump*w,Math.sign(Y)*Math.abs(Y)**flatten*lump*h,Z*edge*lump*d)
    uv.setXY(j,.5+X*.5,.5+Z*.5)
  }
  geometry.computeVertexNormals()
  const mesh=cast(p,geometry,material)
  mesh.position.set(x,y,z)
  return mesh
}
// A round cut: the skin on its side, the painted cross-section on both faces.
function disc(p,side,face,x,y,z,r,t){
  const mesh=cast(p,new T.CylinderGeometry(r,r,t,40),[side,face,face])
  mesh.position.set(x,y,z)
  return mesh
}
// A wedge standing on a triangle: corners run counterclockwise as seen from above.
function wedge(p,corners,y,h,material){
  const position=[],uv=[]
  const put=(x,up,z,u,v)=>{position.push(x,up,z);uv.push(u,v)}
  for(const [x,z] of corners)put(x,y+h,z,(x+.3)/.6,(.3-z)/.6)
  corners.forEach(([x,z],k)=>{
    const [nx,nz]=corners[(k+1)%3],length=Math.hypot(nx-x,nz-z)/.6,top=h/.6
    put(x,y,z,0,0);put(nx,y,nz,length,0);put(nx,y+h,nz,length,top)
    put(x,y,z,0,0);put(nx,y+h,nz,length,top);put(x,y+h,z,0,top)
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.computeVertexNormals()
  return cast(p,geometry,material)
}
function cheese(p){
  const map=painting('#ffd04a',5,(c,r)=>{
    blots(c,r,['#ffe58acc','#f2b32e88'],60,14,44)
    // Each eye is a shaded pit: dark where its wall turns from the light.
    for(const [x,y,size] of [[52,196,21],[118,226,13],[170,188,17],[222,232,11],[30,240,9],[96,150,12],
      [158,122,23],[212,150,9],[60,92,15],[128,66,10],[196,70,19],[36,34,12],[104,22,16],[232,24,10],[140,248,8]]){
      c.save();c.beginPath();c.arc(x,y,size,0,PI*2);c.clip()
      c.fillStyle='#b97c0c';c.fillRect(x-size,y-size,size*2,size*2)
      c.fillStyle='#eeb02a';c.beginPath();c.arc(x+size*.22,y+size*.3,size,0,PI*2);c.fill()
      c.restore()
      c.strokeStyle='#ffeaa0';c.lineWidth=2;c.beginPath();c.arc(x,y,size,.1,PI*.9);c.stroke()
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  wedge(p,[[-.28,.02],[.24,.18],[.22,-.18]],.006,.22,surface(map,.4,.6))
  box(p,mat('#c4301f',.28),.248,.116,0,.034,.224,.38,.015).rotation.y=.055
}
// Slices lean on one another like fallen dominoes, their faces up towards the player.
function fan(p,side,face,n,x,y,z,r,step){
  for(let k=0;k<n;k++){
    const slice=disc(p,side,face,x+k*step,y+k*.004,z+k*.004,r,.026)
    slice.rotation.set(.3,-.12,.3)
  }
}
function salami(p){
  const casing=surface(painting('#7c2112',11,(c,r)=>{
    blots(c,r,['#420c05cc','#b4452a99'],90,8,30)
    flecks(c,r,['#e9d8c4aa','#f4e7d677'],340,1,3,182)
  }),.34,.35)
  const face=surface(painting('#9c1520',12,(c,r)=>{
    blots(c,r,['#640812cc','#cc3a3a99'],70,8,26)
    flecks(c,r,['#fbe9dc','#f4d6c6'],95,4,11,106)
    flecks(c,r,['#2a0c0a'],18,2,4,104)
    rimLine(c,'#5c150a',14)
  }),.24)
  const g=group(p,-.04,.128,-.085)
  g.rotation.y=-.45
  const log=disc(g,casing,face,0,0,0,.094,.34)
  log.material=[casing,face,casing]
  log.rotation.z=-PI/2
  ball(g,casing,-.17,0,0,.065,.094,.094)
  link(g,'#d8c39a',-.245,0,0,.015,.032,.8)
  for(const x of [-.222,-.255])ring(g,mat('#d8c39a',.9),x,0,0,.016,.006).rotation.y=PI/2
  fan(p,casing,face,4,-.14,.108,.095,.078,.092)
}
function chops(p){
  const crust=surface(painting('#d98a26',21,(c,r)=>{
    blots(c,r,['#9a4a0dcc','#f4b347bb','#b9651499'],90,10,34)
    flecks(c,r,['#ffd06a','#8a430c','#eea336','#ffe09a'],900,1,5,182)
  }),.34,1.4)
  const meat=surface(painting('#f7d9c2',22,(c,r)=>{
    blots(c,r,['#fff6eacc','#e79d8699'],44,14,42)
    veins(c,r,'#fffaf0cc',40,5,22)
    rimLine(c,'#c9741c',18)
  }),.12)
  blob(p,crust,-.075,.082,-.045,.15,.042,.115,{wave:.13,rough:.07,seed:3})
  // The front one is sliced, to show how juicy it is inside.
  blob(p,crust,-.075,.08,.095,.082,.038,.07,{wave:.12,rough:.07,seed:8})
  const cut=group(p,.012,0,.08)
  cut.rotation.y=-.5
  for(let k=0;k<3;k++){
    const slice=disc(cut,crust,meat,.02+k*.062,.09-k*.008,0,.06,.036)
    slice.scale.set(.78,1,1.42)
    slice.rotation.z=-.62-k*.14
  }
  const lemon=surface(painting('#f9e56a',23,c=>{
    c.strokeStyle='#fffbe0';c.lineWidth=7
    for(let k=0;k<8;k++){c.beginPath();c.moveTo(128,128);c.lineTo(128+Math.cos(k*PI/4)*112,128+Math.sin(k*PI/4)*112);c.stroke()}
    rimLine(c,'#fff8d8',20);rimLine(c,'#f0c21c',10)
  }),.2)
  disc(p,mat('#f0c21c',.4),lemon,.12,.082,-.115,.068,.024).rotation.set(.45,0,-.15)
  for(const [x,z] of [[.04,-.12],[.065,-.09],[.03,-.085]])ball(p,mat('#4f8a2a',.6),x,.07,z,.032,.009,.021).rotation.y=x*60
}
function cutlets(p){
  const seared=surface(painting('#8a4318',31,(c,r)=>{
    blots(c,r,['#3b1605dd','#c5742bbb','#5a2408cc'],80,12,40)
    flecks(c,r,['#d8903f','#2e1004','#a85a22'],420,2,6,182)
  }),.25,1.3)
  for(const [x,z,a,y] of [[-.11,-.075,.3,.085],[.095,-.085,1.1,.085],[-.09,.09,-.5,.085],[.105,.075,.25,.085]])
    blob(p,seared,x,y,z,.11,.046,.082,{wave:.08,rough:.06,flatten:.75,seed:Math.round((a+2)*17)}).rotation.y=a
  for(let k=0;k<12;k++)
    ball(p,mat(k%2?'#3f7a28':'#5d9a36',.7),Math.cos(k*2.4)*(.02+k*.004),.13+(k%3)*.004,Math.sin(k*2.4)*(.02+k*.003),.022,.005,.008).rotation.y=k*1.3
}
function frankfurters(p){
  const skin=surface(painting('#d9603a',41,(c,r)=>{
    blots(c,r,['#f08a5caa','#a8331899'],60,10,34)
    // Stripes left by the grill.
    c.strokeStyle='#5e1c0acc';c.lineWidth=11;c.lineCap='round'
    for(let x=34;x<230;x+=42)for(const y of [30,158]){c.beginPath();c.moveTo(x,y);c.lineTo(x+22,y+66);c.stroke()}
  }),.18,.3)
  for(let k=0;k<4;k++){
    const z=(k-1.5)*.09,x=(k%2)*.025-.012
    const curve=new T.CatmullRomCurve3([[-.155,0,-.018],[0,0,.012],[.155,0,-.018]].map(v=>new T.Vector3(...v)))
    const g=group(p,x,.085,z)
    cast(g,new T.TubeGeometry(curve,24,.043,16),skin)
    for(const s of [-1,1]){
      ball(g,skin,s*.155,0,-.018,.043)
      ball(g,mat('#8f2f16',.35),s*.196,0,-.018,.009)
    }
  }
}
function roast(p){
  const roasted=(base,seed)=>mat('#ffffff',.3,0,{envMapIntensity:.35,map:painting(base,seed,(c,r)=>{
    blots(c,r,['#4a1600ee','#f59a24cc','#7c2c00dd'],80,12,44)
    flecks(c,r,['#3c1200','#ffb648'],200,1,4,182)
    flecks(c,r,['#2f5a1c'],50,2,4,150)
  })})
  const skin=roasted('#b9560a',51),dark=roasted('#8f3a05',52)
  blob(p,skin,-.035,.14,0,.185,.11,.135,{wave:.03,rough:.02,flatten:.9,seed:5})
  blob(p,skin,.07,.14,0,.12,.09,.105,{wave:.04,rough:.02,flatten:.9,seed:6})
  for(const s of [-1,1]){
    // Drumsticks cross over at the tail, wings lie along the sides.
    const leg=group(p,.075,.12,s*.11)
    leg.rotation.y=s*.34
    blob(leg,dark,.045,0,0,.082,.052,.052,{wave:.02,rough:.02,flatten:1,seed:7})
    const shank=cyl(leg,dark,.13,.008,0,.018,.085,.032)
    shank.rotation.z=-PI/2+.1
    cyl(leg,mat('#f4ead6',.35),.185,.015,0,.013,.035).rotation.z=-PI/2
    ball(leg,mat('#f4ead6',.35),.208,.018,0,.022)
    blob(p,dark,-.085,.1,s*.14,.1,.036,.04,{wave:.05,rough:.03,seed:9}).rotation.y=s*.18
  }
  for(const [x,z] of [[-.21,.1],[-.23,-.07],[.2,.02]])
    for(let k=0;k<4;k++)ball(p,mat('#4f8a2a',.6),x+k*.014,.05,z+(k%2)*.022,.026,.009,.012).rotation.y=k
}
function hamRoll(p){
  const rind=surface(painting('#a4542a',61,(c,r)=>{
    blots(c,r,['#6e2e12bb','#cf7d42aa'],70,10,32)
  }),.3,.3)
  const face=surface(painting('#ef9d97',62,(c,r)=>{
    blots(c,r,['#d96a6ccc','#f8bcb4cc'],55,12,42)
    veins(c,r,'#fdeae2cc',14,6,24)
    rimLine(c,'#fbe6da',20);rimLine(c,'#9a4a24',7)
  }),.22)
  const g=group(p,-.035,.148,-.085)
  g.rotation.y=-.45
  const log=disc(g,rind,face,0,0,0,.114,.24)
  log.material=[rind,face,rind]
  log.rotation.z=-PI/2
  log.scale.z=1.08;log.scale.x=.9
  blob(g,rind,-.12,0,0,.065,.102,.122,{wave:0,rough:.01,flatten:1})
  for(const x of [-.065,.02])band(group(g,x,0,0).rotateZ(PI/2),mat('#b89a68',.85),0,.116,.0035)
  fan(p,rind,face,3,-.07,.118,.1,.088,.105)
}
// A smooth body along x: [x, half width, half height] at each station, painted from above.
function loft(p,stations,material,y,[minX,maxX],width){
  const side=32,position=[],uv=[],index=[]
  stations.forEach(([x,w,h],j)=>{
    for(let k=0;k<=side;k++){
      const a=k*2*PI/side
      position.push(x,Math.sin(a)*h,Math.cos(a)*w)
      uv.push((x-minX)/(maxX-minX),.5-Math.cos(a)*w/width*.9+.19*Math.max(0,Math.sin(a)))
      if(j&&k){
        const n=j*(side+1)+k
        index.push(n-1,n,n-side-2,n-side-2,n,n-side-1)
      }
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh=cast(p,geometry,material)
  mesh.position.y=y
  return mesh
}
function fish(p){
  const stations=[[-.285,.002,.002],[-.265,.024,.018],[-.23,.047,.034],[-.18,.068,.047],[-.11,.085,.056],[-.03,.09,.058],
    [.05,.08,.052],[.11,.062,.041],[.16,.038,.028],[.2,.025,.019],[.225,.022,.012]]
  const trout=painting('#c9d4d6',71,(c,r)=>{
    // The top of the picture is the back of the fish, the foot its belly.
    const g=c.createLinearGradient(0,0,0,256)
    for(const [n,color] of [[0,'#1e3122'],[.3,'#4d6a35'],[.44,'#9aa877'],[.54,'#e0607a'],[.66,'#e9a2a8'],[.74,'#e8ecec'],[1,'#fdfdf8']])g.addColorStop(n,color)
    c.fillStyle=g;c.fillRect(0,0,256,256)
    flecks(c,r,['#14200fdd'],150,1.4,3.2,182)
    c.fillStyle='#f4f7f3';c.fillRect(0,196,256,60)
    c.strokeStyle='#ffffff55';c.lineWidth=1.4
    for(let y=40,row=0;y<220;y+=10,row++)for(let x=62+(row%2)*5;x<256;x+=10){c.beginPath();c.arc(x,y,6,-PI/2,PI/2);c.stroke()}
    // The head is bare, closed by the gill cover.
    c.strokeStyle='#2b3a30';c.lineWidth=4;c.beginPath();c.arc(22,128,48,-PI*.42,PI*.42);c.stroke()
    c.lineWidth=3;c.beginPath();c.moveTo(0,142);c.quadraticCurveTo(14,152,30,150);c.stroke()
  })
  const skin=mat('#ffffff',.22,.25,{map:trout,envMapIntensity:.9})
  const fin=mat('#56683a',.35,.1)
  loft(p,stations,skin,.085,[-.285,.225],.19)
  flat(p,[[.2,-.012],[.31,-.1],[.285,-.025],[.27,0],[.285,.025],[.31,.1],[.2,.012]],fin,.072,.014,.003)
  flat(p,[[-.08,-.07],[.01,-.13],[.075,-.118],[.06,-.062]],fin,.08,.008,.003)
  flat(p,[[-.15,.05],[-.08,.118],[-.055,.075]],fin,.055,.007,.002)
  flat(p,[[.07,.05],[.125,.09],[.14,.04]],fin,.055,.007,.002)
  ball(p,mat('#f2c53d',.1),-.222,.11,.036,.022,.018,.022)
  ball(p,dark(),-.223,.122,.04,.012)
  ball(p,mat('#ffffff',.1),-.228,.133,.043,.0035)
}
// A tube whose thickness changes along its curve.
function taper(curve,thickness,steps=44,sides=14){
  const geometry=new T.TubeGeometry(curve,steps,1,sides),pos=geometry.attributes.position,v=new T.Vector3()
  for(let j=0;j<=steps;j++){
    const t=j/steps,centre=curve.getPointAt(t),radius=thickness(t)
    for(let k=0;k<=sides;k++){
      const n=j*(sides+1)+k
      v.fromBufferAttribute(pos,n).sub(centre).multiplyScalar(radius).add(centre)
      pos.setXYZ(n,v.x,v.y,v.z)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}
// Many small things of one shape, drawn together.
function many(p,geometry,material,n,place,tint){
  const mesh=new T.InstancedMesh(geometry,material,n),one=new T.Object3D()
  for(let k=0;k<n;k++){
    one.position.set(0,0,0);one.rotation.set(0,0,0);one.scale.setScalar(1)
    place(one,k)
    one.updateMatrix()
    mesh.setMatrixAt(k,one.matrix)
    if(tint)mesh.setColorAt(k,new T.Color(tint(k)))
  }
  mesh.castShadow=mesh.receiveShadow=true
  p.add(mesh)
  return mesh
}
const bowl=(p,outside,inside,r,h)=>{
  profile(p,[[0,.004],[r*.62,.004],[r*.86,h*.3],[r,h],[r-.016,h]],mat(outside,.12))
  profile(p,[[r-.016,h],[r*.82,h*.34],[r*.56,.022],[0,.022]],mat(inside,.16))
}
// A leaf painted on a card, its stalk at the near end of the card.
function leafCard(draw){
  const map=texture(128,128,draw)
  const geometry=new T.PlaneGeometry(1,1)
  geometry.rotateX(-PI/2);geometry.translate(.5,0,0)
  return [geometry,mat('#ffffff',.55,0,{map,alphaTest:.45,side:T.DoubleSide,envMapIntensity:.4})]
}
const parsley=()=>leafCard(c=>{
  c.strokeStyle='#4d7f28';c.lineWidth=5;c.beginPath();c.moveTo(0,64);c.lineTo(70,64);c.stroke()
  // Three ragged lobes.
  for(const [x,y,angle,size] of [[84,64,0,40],[62,34,-.75,31],[62,94,.75,31]]){
    c.save();c.translate(x,y);c.rotate(angle)
    c.fillStyle='#3f8a26';c.beginPath()
    for(let k=0;k<=18;k++){
      const a=k/18*PI*2,r=size*(k%2?.68:1)
      c[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r*.72)
    }
    c.fill()
    c.strokeStyle='#9fd063';c.lineWidth=2
    for(const t of [-.5,0,.5]){c.beginPath();c.moveTo(-size*.5,0);c.lineTo(size*.7,size*t*.8);c.stroke()}
    c.restore()
  }
})
const dill=()=>leafCard(c=>{
  c.lineCap='round'
  c.strokeStyle='#5f8c34';c.lineWidth=4;c.beginPath();c.moveTo(0,64);c.lineTo(116,64);c.stroke()
  for(let x=14,n=0;x<112;x+=11,n++)for(const s of [-1,1]){
    const length=52-x*.28
    c.strokeStyle=n%2?'#4f8a2c':'#6da63c';c.lineWidth=3
    c.beginPath();c.moveTo(x,64);c.quadraticCurveTo(x+length*.45,64+s*length*.45,x+length*.6,64+s*length);c.stroke()
    c.lineWidth=2
    for(const t of [.45,.75]){
      c.beginPath();c.moveTo(x+length*.5*t,64+s*length*t*.8);c.lineTo(x+length*(.5*t+.45),64+s*length*(t*.8+.08));c.stroke()
    }
  }
})
// Grains of curd heaped in a bowl, with berries on top.
function curd(p){
  bowl(p,'#2c6f93','#f3efe6',.21,.12)
  const r=dice(101),white=surface(painting('#fbf6e8',102,(c,random)=>blots(c,random,['#efe4c4cc','#ffffffcc'],120,6,18)),.5)
  blob(p,white,0,.1,0,.175,.055,.175,{wave:.02,rough:.08,flatten:.9,seed:6})
  many(p,new T.IcosahedronGeometry(1,1),white,230,(one,k)=>{
    const d=Math.sqrt((k+.5)/230),a=k*2.4
    one.position.set(Math.cos(a)*d*.178,.1+.07*(1-d*d)+r(-.004,.012),Math.sin(a)*d*.178)
    one.rotation.set(r(0,6),r(0,6),r(0,6))
    one.scale.set(r(.014,.026),r(.01,.018),r(.012,.022))
  })
  for(const [x,z] of [[-.04,.02],[.05,-.035],[.035,.065]])
    many(p,new T.SphereGeometry(.014,10,8),mat('#d01d3c',.18),22,(one,k)=>{
      const y=1-(k+.5)/22*1.5,ring=Math.sqrt(1-y*y),a=k*2.4
      one.position.set(x+Math.cos(a)*ring*.026,.188+y*.024,z+Math.sin(a)*ring*.026)
    })
  for(const [x,z] of [[-.08,-.035],[.085,.025],[-.015,-.06],[-.05,.075]]){
    ball(p,mat('#2e3a78',.22),x,.172,z,.025)
    ball(p,dark(),x+.006,.196,z+.004,.006)
  }
  const [card,green]=parsley()
  many(p,card,green,3,(one,k)=>{
    one.position.set(.0,.205,.0);one.rotation.set(0,k*2.2+.5,.25);one.scale.set(.085,1,.07)
  })
}
// Boiled dumplings: little ears with pinched edges, under melting butter and dill.
function dumplings(p){
  bowl(p,'#22415f','#3d6488',.215,.085)
  const arc=(radius,from,to,y=0)=>new T.CatmullRomCurve3(Array.from({length:12},(_,n)=>{
    const a=from+(to-from)*n/11
    return new T.Vector3(Math.cos(a)*radius,y,Math.sin(a)*radius)
  }))
  // The filled ring, its frilled edge and the belly in the middle, as one shape.
  const body=taper(arc(.031,.25,PI*2-.25),t=>.022*(.55+.45*Math.sin(t*PI)),28,10)
  const edge=taper(arc(.056,.3,PI*2-.3,-.004),t=>.008*(1+.55*Math.sin(t*PI*22))*(.5+.5*Math.sin(t*PI)),80,8)
  edge.scale(1,.7,1)
  const belly=new T.SphereGeometry(1,16,12)
  belly.scale(.034,.024,.034)
  const shape=mergeGeometries([body,edge,belly])
  const dough=surface(painting('#f4d594',111,(c,random)=>{
    blots(c,random,['#dc9f42cc','#fdebbccc','#c47f2a99'],70,10,34)
  }),.15)
  const r=dice(112)
  const places=[[-.12,-.04],[-.07,.1],[.06,.11],[.125,-.01],[.055,-.11],[-.065,-.115],[0,0],
    [-.075,.02],[.02,.055],[.065,.0],[-.015,-.055],[0,.01]]
  many(p,shape,dough,places.length,(one,k)=>{
    const [x,z]=places[k],top=k>6
    one.position.set(x*.98,top?.1+(k===11?.035:0):.066,z*.98)
    one.rotation.set(r(-.25,.25),r(0,6),r(-.25,.25))
  })
  box(p,mat('#ffd44d',.12),.012,.166,.012,.052,.022,.046,.008).rotation.set(.08,.5,.1)
  blob(p,mat('#fffdf4',.25),-.095,.118,.07,.045,.026,.04,{wave:.15,rough:.08,flatten:1,seed:15})
  const [card,green]=dill()
  many(p,card,green,8,(one,k)=>{
    const [x,z]=[[-.04,.02],[.05,-.03],[.03,.06],[-.07,-.06],[.09,.05],[-.02,.1],[.07,-.08],[-.1,.0]][k]
    one.position.set(x,.135+(k%3)*.008,z);one.rotation.set(r(-.2,.2),r(0,6),r(-.15,.25));one.scale.set(.06,1,.05)
  })
}
// A green salad with slices of tomato and cucumber, onion, olives and white cheese.
function salad(p){
  bowl(p,'#8a5328','#c48a52',.215,.105)
  const r=dice(121)
  const leaf=new T.CircleGeometry(1,28),pos=leaf.attributes.position
  for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),y=pos.getY(j),a=Math.atan2(y,x),d=Math.hypot(x,y)
    // Cupped, with a crinkled rim.
    pos.setXYZ(j,x,d*d*.34+Math.sin(a*9)*.14*d*d,y*.8)
  }
  leaf.computeVertexNormals()
  many(p,leaf,mat('#ffffff',.42,0,{side:T.DoubleSide,envMapIntensity:.4}),22,(one,k)=>{
    const d=k<13?.125:.06,a=k*2.4
    one.position.set(Math.cos(a)*d,.074+(k<13?0:.035)+(k%3)*.006,Math.sin(a)*d)
    one.rotation.set(r(-.45,.45),r(0,6),r(-.45,.45))
    one.scale.setScalar(r(.055,.078))
  },k=>['#4f9e24','#7cc237','#a9d94f','#3a8420'][k%4])
  const tomato=surface(painting('#e8341c',122,(c,random)=>{
    rimLine(c,'#b81c10',20)
    for(let k=0;k<5;k++){
      const a=k*PI*2/5,x=128+Math.cos(a)*62,y=128+Math.sin(a)*62
      c.fillStyle='#ff7a4a';c.beginPath();c.ellipse(x,y,36,26,a+PI/2,0,PI*2);c.fill()
      for(let n=0;n<7;n++){c.fillStyle='#ffe08a';c.beginPath();c.arc(x+random(-20,20),y+random(-14,14),5,0,PI*2);c.fill()}
    }
    blots(c,random,['#ffd0b0cc'],3,20,40)
  }),.14)
  const cucumber=surface(painting('#d8ee9e',123,(c,random)=>{
    rimLine(c,'#2f6b1c',18);rimLine(c,'#eef8c8',20,112)
    for(let k=0;k<30;k++){
      const a=k*PI/5+random(-.2,.2),d=random(22,58)
      c.fillStyle='#f6f7d2';c.beginPath();c.ellipse(128+Math.cos(a)*d,128+Math.sin(a)*d,9,5,a,0,PI*2);c.fill()
    }
  }),.22)
  const piece=(side,face,x,y,z,size,tilt,turn)=>{
    const slice=disc(p,side,face,x,y,z,size,.018)
    slice.rotation.set(tilt,turn,tilt*.6)
  }
  const red=mat('#c42312',.16),skin=mat('#2f6b1c',.3)
  for(const [x,z,t] of [[-.11,.04,.5],[.035,.11,.35],[.1,-.06,-.4],[-.025,-.09,-.3],[.0,.015,.2]])piece(red,tomato,x,.15+(x?0:.02),z,.046,t,x*20)
  for(const [x,z,t] of [[-.055,.095,.4],[.115,.045,-.3],[.04,-.115,.3],[-.115,-.05,-.45],[.055,.02,.55]])piece(skin,cucumber,x,.141,z,.042,t,z*25)
  for(const [x,z] of [[-.04,-.02],[.075,.085],[.02,-.045]]){
    const hoop=ring(p,mat('#8c2a6e',.2),x,.175,z,.034,.005)
    hoop.rotation.set(PI/2+.3,x*9,0)
  }
  for(const [x,z] of [[-.075,-.085],[.13,-.005],[-.01,.075],[-.13,.0]]){
    ball(p,mat('#2a1e26',.15),x,.155,z,.021,.019,.027).rotation.y=x*30
  }
  for(const [x,z] of [[.045,-.005],[-.065,.035],[.085,-.1],[-.02,.12],[.005,-.01]])
    box(p,mat('#fffaf0',.55),x,.166,z,.032,.028,.032,.006).rotation.set(x*5,z*30,z*4)
}
// A bunch of dill and parsley tied with a red band.
function herbs(p){
  const stalk=mat('#6f9c3e',.5),r=dice(131)
  for(let k=0;k<13;k++){
    const z=(k-6)*.02
    const curve=new T.CatmullRomCurve3([[-.27,.02+(k%3)*.012,z*.55],[-.15,.03+(k%3)*.012,z*.22],[-.04,.035+(k%3)*.012,z*.7],[.07,.042+(k%3)*.012,z*1.25]].map(v=>new T.Vector3(...v)))
    cast(p,new T.TubeGeometry(curve,16,.0065,6),stalk)
  }
  for(const [[card,green],side,size] of [[parsley(),-1,.105],[dill(),1,.15]]){
    many(p,card,green,26,(one,k)=>{
      const row=k%4,across=(k%7)/6
      one.position.set(-.05+row*.052+r(-.015,.015),.045+row*.004+r(0,.035),side*(.012+across*(.04+row*.026)))
      one.rotation.set(r(-.35,.35),-side*(across*1.1-.1)+r(-.25,.25),r(.02,.34))
      one.scale.set(size*r(.85,1.1),1,size*r(.75,.95))
    })
  }
  const band=cast(p,new T.TorusGeometry(.05,.012,10,28),mat('#c72a20',.3))
  band.position.set(-.16,.042,0);band.rotation.y=PI/2;band.scale.set(1.35,.75,1)
}
function cold(p,i){
  if(i===0){
    profile(p,[[0,.004],[.13,.004],[.152,.03],[.152,.34],[.12,.42],[.072,.47],[.066,.56],[.076,.575]],glass()).renderOrder=2
    profile(p,[[0,.014],[.14,.014],[.14,.34],[.11,.415],[.062,.465],[0,.466]],mat('#f4f0e6',.3))
    cyl(p,metal(),0,.585,0,.078,.035)
    paperLabel(p,'Молоко',.156,.21,.15,'фермерское')
  }else if(i===1){
    cheese(p)
  }else if(i===2){
    const pulp=mat('#ffffff',1,0,{map:grainMap('#9c8562',['#b7a27e','#7d6a4c','#c9b795'],[5,2],900)})
    box(p,pulp,0,.075,0,.58,.13,.37,.04)
    box(p,pulp,0,.145,0,.55,.02,.025,.008)
    for(const x of [-.091,.091])box(p,pulp,x,.15,0,.034,.075,.34,.014)
    for(let j=-1;j<=1;j++)for(const s of [-1,1])
      ball(p,mat((j+s)%3?'#d3a878':'#e9dcc6',.5),j*.182,.182,s*.092,.074,.098,.074)
  }else if(i===3){
    roast(p)
  }else if(i===4){
    curd(p)
  }else if(i===5){
    dumplings(p)
  }else if(i===6){
    fish(p)
  }else if(i===7||i===8)sandwich(p,i===7)
  else if(i===9){
    chops(p)
  }else if(i===10){
    cutlets(p)
  }else if(i===11){
    salami(p)
  }else if(i===12){
    frankfurters(p)
  }else if(i===13){
    profile(p,[[0,.006],[.15,.006],[.155,.02],[.186,.25],[.196,.262],[.186,.27]],mat('#f4f1e8',.3))
    cyl(p,mat('#c9ced2',.25,.8),0,.265,0,.186,.012)
    cyl(p,mat('#3f6e8c',.3),0,.28,0,.196,.022)
    paperLabel(p,'Сметана',.178,.13,.11)
  }else if(i===14){
    box(p,mat('#d9b65a',.3,.75),0,.072,0,.46,.13,.25,.02)
    box(p,mat('#ece2c4',.85),0,.073,0,.27,.136,.256,.012)
    const sign=plane(p,texture(256,128,c=>{
      c.fillStyle='#3d2a18';c.font='600 56px Georgia, serif';c.textAlign='center';c.textBaseline='middle'
      c.fillText(tr('Масло'),128,64,230)
    }),0,.143,0,.26,.13)
    sign.rotation.x=-PI/2
  }else if(i===15){
    for(const [x,z,c] of [[-.11,.04,'#b8344f'],[.12,-.04,'#c9892a']]){
      profile(group(p,x,0,z),[[0,.004],[.082,.004],[.09,.015],[.108,.19],[.118,.2]],mat('#f4f1e8',.3))
      cyl(p,mat(c,.25,.7),x,.204,z,.118,.012)
      cyl(p,mat(c,.45),x,.105,z,.1,.07,.094)
    }
  }else if(i===16){
    profile(p,[[0,.004],[.13,.004],[.15,.03],[.15,.33],[.115,.41],[.072,.45],[.07,.52]],mat('#eef0e6',.22))
    cyl(p,mat('#3f7a4c',.35),0,.545,0,.078,.05)
    paperLabel(p,'Кефир',.153,.2,.16,'1 %')
  }else if(i===17){
    box(p,mat('#d97a1e',.35),0,.25,0,.26,.49,.21,.022)
    box(p,mat('#efe6d0',.4),0,.505,0,.25,.035,.2,.012)
    cyl(p,mat('#3f7a4c',.4),.06,.54,0,.038,.04)
    const art=plane(p,texture(256,384,c=>{
      c.fillStyle='#f6ecd2';c.beginPath();c.roundRect(10,10,236,364,30);c.fill()
      c.fillStyle='#e8871c';c.beginPath();c.arc(128,220,86,0,PI*2);c.fill()
      c.fillStyle='#3f7a2c';c.beginPath();c.ellipse(170,128,38,20,-.6,0,PI*2);c.fill()
      c.fillStyle='#3d2a18';c.font='700 92px Georgia, serif';c.textAlign='center';c.fillText(tr('Сок'),128,96,230)
    }),0,.25,.108,.2,.3,true)
    art.renderOrder=1
  }else if(i===18){
    const slice=(y,h,color)=>flat(p,[[-.25,0],[.2,-.17],[.22,-.14],[.22,.14],[.2,.17]],mat(color,.7),y,h,.006)
    slice(.012,.06,'#a9672f');slice(.078,.025,'#f6ead2');slice(.108,.06,'#c98d49');slice(.174,.035,'#fbf2e2')
    const berry=cast(p,new T.ConeGeometry(.055,.09,20),mat('#c0172c',.25))
    berry.position.set(.11,.265,0);berry.rotation.x=PI
    for(let k=0;k<4;k++)ball(p,mat('#4f7a2c',.6),.11+Math.cos(k*1.6)*.025,.313,Math.sin(k*1.6)*.025,.028,.008,.012).rotation.y=-k*1.6
  }else if(i===19){
    salad(p)
  }else if(i===20){
    hamRoll(p)
  }else if(i===21){
    shrimp(p)
  }else if(i===22){
    flat(p,[[-.28,0],[.19,-.2],[.23,-.1],[.24,0],[.23,.1],[.19,.2]],mat('#d99a45',.75),.012,.035,.012)
    flat(p,[[-.24,0],[.16,-.165],[.19,0],[.16,.165]],mat('#ffffff',.35,0,{map:grainMap('#e9b83f',['#f7d476','#c9461f','#f0c455'],[16,12],140)}),.052,.012,.006)
    link(p,'#b9772c',.215,.06,0,.035,.3,.7).rotation.set(PI/2,0,0)
    for(const [x,z] of [[-.08,.02],[.06,-.07],[.07,.07]])cyl(p,mat('#a3261a',.35),x,.08,z,.042,.01)
    for(const [x,z] of [[.02,.02],[.11,0],[-.02,-.04]])ball(p,mat('#3f6b28',.7),x,.085,z,.02,.006,.012)
  }else{
    herbs(p)
  }
}
function fryingPan(p,i){
  const r=[.292,.254,.309,.315,.265,.245,.325][i],h=[.131,.122,.062,.233,.201,.085,.114][i]
  p.userData={depth:h,width:r}
  // Cast iron, ridged grill, blue enamel, carbon steel, copper, grey non-stick and polished steel.
  const color=['#1d1e21','#27292d','#2c5d73','#33373c','#b0653a','#7e8388','#c3c6c9'][i]
  const body=mat(color,[.55,.55,.14,.36,.26,.4,.28][i],[.4,.4,.15,.7,.92,.5,.85][i])
  const handle=mat(['#232427','#232427','#7a5334','#6b4a2e','#b8935a','#6b4a2e','#9c2f22'][i],.4,i===4?.85:.15)
  const g=group(p,0,0,i===6?0:-.108)
  if(i===1){
    const plateTop=mat('#1a1b1f',.5,.4)
    box(g,body,0,.028,0,.523,.052,.523,.026)
    box(g,plateTop,0,.059,0,.484,.028,.484,.014)
    for(const s of [-1,1]){
      box(g,body,s*r,.077,0,.033,.092,.53,.015)
      box(g,body,0,.077,s*r,.53,.092,.033,.015)
    }
    for(let j=-3;j<=3;j++)box(g,mat('#4a4c52',.4,.6),j*.063,.08,0,.021,.028,.446,.009)
  }else{
    const b=r*(i===3?.38:i===4?.91:.75)
    const wall=i===3?[[.177,.04],[.252,.105],[.295,.18]]:[[b+.018,.019]]
    profile(g,[[0,.006],[b,.006],...wall,[r,h],[r-.017,h]],body)
    const inner=i===4||i===6?mat('#b6bbc4',.3,.85):mat('#222428',.5,.3)
    profile(g,[[r-.017,h],...wall.reverse().map(([x,y])=>[x-.018,y+.018]),[b-.023,.034],[0,.034]],inner)
    band(g,i===4?brass():i===0?mat('#4a4c52',.45,.6):metal(),h,r-.008,.012)
    if(i===5)for(let j=0;j<3;j++)ring(g,metal(),.111*Math.cos(j*2.094),.053,.111*Math.sin(j*2.094),.091,.014).rotation.x=PI/2
    if(i===2)cyl(g,mat('#d9d2c2',.2),0,.036,0,.062,.005)
    cyl(g,i===0?dark():metal(),0,.005,0,b*.88,.009)
    band(g,body,.002,b*.65,.008)
    band(g,body,.002,b*.34,.006)
  }
  if(i!==6){
    box(g,metal(),0,h*.74,r+.057,.071,.04,.15,.019)
    box(g,handle,0,h*.74+.012,r+.215,.101,.066,.287,.032).rotation.x=-.09
    ring(g,handle,0,h*.74+.023,r+.37,.036,.015).rotation.x=PI/2
  }
  if(i===6||i===0||i===3)for(const s of i===6?[-1,1]:[-1]){
    for(const side of [-1,1])box(g,handle,side*.087,h*.82,s*(r+.028),.038,.04,.112,.016)
    box(g,handle,0,h*.82,s*(r+.082),.211,.048,.048,.022)
  }
}
function grain(p,i){
  const look=[['#e8e2d0',['#fffdf2','#cfc6ae','#f4efdd'],[9,3],1500],['#6e4526',['#8b5a30','#4f2f18','#a4713f'],[7,6],900],
    ['#c6a878',['#e2c99a','#a98a5c','#d6bb89'],[13,8],500],['#c99a2a',['#e8bc44','#a67c18','#f2d46a'],[5,5],1600]][i]
  const lid=wood('#a9774a')
  jar(p,.205,.6)
  contents(p,.19,.45,grainMap(...look))
  cyl(p,lid,0,.63,0,.172,.07)
  cyl(p,lid,0,.685,0,.055,.045,.04)
  paperLabel(p,['Рис','Гречка','Овсянка','Пшено'][i],.21,.27,.17)
}
function spice(p,i){
  const look=[['#9c2a14',['#c2421f','#6f1a0b']],['#c07612',['#e29a22','#93560a']],['#5c6b33',['#7f8f48','#3c4a1e','#a4a86a']],['#7b4a2b',['#9b653c','#553019']],['#8c1e10',['#c93a1c','#5a0f07','#e2a24a']]][i]
  jar(p,.135,.38)
  contents(p,.12,.29,grainMap(...look,[5,4],1400),.85)
  cyl(p,i%2?mat('#b08a5c',.9):dark(),0,.405,0,i%2?.108:.116,.07,i%2?.096:.116)
  paperLabel(p,['Паприка','Карри','Орегано','Корица','Чили'][i],.139,.17,.125)
}
// A thick piece cut to a rounded outline, painted from above with plain sides.
function slab(p,points,top,side,y,h){
  const outline=points.map(([x,z])=>new T.Vector2(x,-z))
  const shape=new T.Shape().moveTo(outline[0].x,outline[0].y).splineThru([...outline.slice(1),outline[0]])
  let geometry=new T.ExtrudeGeometry(shape,{depth:h,curveSegments:48,bevelSize:.012,bevelThickness:.016,bevelSegments:4})
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox,pos=geometry.attributes.position,uv=geometry.attributes.uv
  for(let j=0;j<pos.count;j++)uv.setXY(j,(pos.getX(j)-min.x)/(max.x-min.x),(pos.getY(j)-min.y)/(max.y-min.y))
  geometry=mergeVertices(geometry)
  geometry.computeVertexNormals()
  const mesh=cast(p,geometry,[top,side])
  mesh.rotation.x=-PI/2
  mesh.position.y=y
  return mesh
}
function rosemary(p,x,y,z,turn){
  const g=group(p,x,y,z)
  g.rotation.y=turn
  link(g,'#5f6b34',0,0,0,.006,.17,.8)
  for(let k=0;k<14;k++)for(const s of [-1,1])
    ball(g,mat(k%2?'#2f5a2a':'#44773a',.6),-.085+k*.013,.004,s*.016,.018,.004,.005).rotation.y=-s*.75
}
// Three raw cuts: rib eye, striploin and fillet.
function steak(p,i){
  const map=painting(['#a40f1c','#98101c','#7f0a16'][i],81+i,(c,r)=>{
    blots(c,r,['#5c0410dd','#cd2a30aa','#8a0814cc'],60,14,48)
    // Fine marbling: many thin branching threads and a few seams.
    veins(c,r,'#f6d3cbcc',[46,30,16][i],[3.2,2.8,2.4][i],15)
    veins(c,r,'#fbeade',[7,4,0][i],7,20)
    flecks(c,r,['#f9e0d6bb'],[170,110,60][i],.8,2.4,120)
    if(i===0){
      c.strokeStyle='#f8e6d4';c.lineWidth=11;c.lineCap='round'
      c.beginPath();c.moveTo(70,52);c.bezierCurveTo(140,70,190,110,170,170);c.stroke()
    }
    rimLine(c,'#6e061066',22,150)
  })
  const top=surface(map,.2,.3),side=mat('#8c0d18',.24),cream=mat('#f3e2c4',.3)
  const outline=[
    [[-.25,-.03],[-.21,-.13],[-.09,-.155],[.03,-.12],[.13,-.14],[.19,-.06],[.17,.07],[.06,.14],[-.08,.12],[-.19,.11]],
    [[-.27,-.05],[-.23,-.11],[0,-.135],[.19,-.12],[.22,-.02],[.18,.08],[0,.11],[-.18,.09],[-.26,.04]],
    [[-.14,-.01],[-.11,-.1],[-.01,-.135],[.09,-.1],[.13,.0],[.09,.1],[-.02,.13],[-.12,.09]]
  ][i]
  slab(p,outline.map(([x,z])=>[x-.035,z]),top,side,.062,[.05,.046,.095][i])
  if(i===1){
    // The strip of fat along its back.
    const edge=new T.CatmullRomCurve3([[-.3,-.075],[-.235,-.122],[-.035,-.148],[.16,-.133],[.2,-.08]].map(([x,z])=>new T.Vector3(x,.09,z)))
    cast(p,new T.TubeGeometry(edge,32,.027,12),cream)
  }
  if(i===2){
    const string=ring(p,mat('#e9dcc0',.85),-.038,.11,0,.138,.006)
    string.rotation.x=PI/2
  }
  rosemary(p,.215,.052,-.07,1.35)
  for(const [x,z] of [[.2,.09],[.235,.13],[.175,.14],[-.26,.16],[-.225,.175]])ball(p,mat('#2a1d18',.6),x,.058,z,.014)
  blob(p,mat('#efe6d8',.45),.255,.07,.04,.032,.028,.032,{wave:.12,rough:.04,flatten:1,seed:4})
}
function shrimp(p){
  const shell=surface(painting('#ee6a32',91,(c,r)=>{
    // Bands of the shell, along the body.
    for(let x=22;x<256;x+=30){
      c.fillStyle='#b02c10';c.fillRect(x,0,7,256)
      c.fillStyle='#ffd9bc';c.fillRect(x+9,0,9,256)
    }
    blots(c,r,['#ffb27acc','#d63f16aa'],40,10,30)
  }),.16,.3)
  const tail=mat('#d93c14',.25)
  for(const [x,z,turn] of [[-.115,-.07,.5],[.11,-.085,2.3],[-.085,.11,4.4],[.12,.075,5.6]]){
    const g=group(p,x,.085,z)
    g.rotation.y=turn
    const bend=Array.from({length:9},(_,n)=>{
      const a=n/8*PI*1.35
      return new T.Vector3(Math.cos(a)*.072,0,-Math.sin(a)*.072)
    })
    const curve=new T.CatmullRomCurve3(bend)
    cast(g,taper(curve,t=>.036*(1-.72*t)*(1+.09*Math.abs(Math.sin(t*PI*7)))*Math.min(1,.55+t*6)),shell)
    ball(g,shell,bend[0].x,0,bend[0].z,.022)
    ball(g,dark(),bend[0].x+.012,.016,bend[0].z+.004,.007)
    const end=bend[8],aim=curve.getTangentAt(1),angle=Math.atan2(-aim.z,aim.x)
    for(const s of [-1,0,1]){
      const fin=group(g,end.x,0,end.z)
      fin.rotation.y=angle+s*.55
      ball(fin,tail,.032,0,0,.036,.006,.014)
    }
    // Whiskers.
    for(const s of [-1,1])stem(g,[[bend[0].x,.01,bend[0].z],[bend[0].x+.03,.02,bend[0].z+.04+s*.012],[bend[0].x-.01+s*.015,.008,bend[0].z+.085]],.0025,'#e0622c')
  }
  const lemon=mat('#f7d93a',.3)
  disc(p,lemon,mat('#fff2a0',.2),.005,.07,.005,.048,.022).rotation.set(.3,0,.2)
  for(const [x,z] of [[-.02,-.19],[.02,-.2],[.2,.0],[-.2,.03]])ball(p,mat('#4f8a2a',.6),x,.062,z,.026,.008,.014).rotation.y=x*40
}
// Juicy burgers: a glossy seeded bun over melted cheese, seared beef, tomato and frilled lettuce.
function burger(p,double){
  const bun=surface(painting('#d88a22',95,(c,r)=>{
    blots(c,r,['#8e4708cc','#f6b64acc','#b96a10aa'],50,20,60)
  }),.24)
  const beef=surface(painting('#5a2609',96,(c,r)=>{
    blots(c,r,['#1f0b02ee','#a4531ecc','#3c1503dd'],90,8,28)
    flecks(c,r,['#c77a38','#140602'],500,1,5,182)
  }),.18,1.4)
  const r=.17
  let y=.004
  const layer=(material,w,h,options,x=0,z=0)=>{blob(p,material,x,y+h,z,w,h,w,options);y+=h*1.75}
  layer(bun,r,.028,{wave:.01,rough:.006,flatten:.55,seed:2})
  // Lettuce frills out all round.
  const leaf=blob(p,mat('#5fae2c',.4),0,y+.006,0,r*1.08,.012,r*1.08,{wave:.09,rough:.22,flatten:.8,seed:13})
  leaf.rotation.y=.4;y+=.016
  for(let k=0;k<(double?2:1);k++){
    layer(beef,r*1.04,.031,{wave:.05,rough:.07,flatten:.6,seed:17+k})
    // Cheese lies over the meat and droops from its corners.
    const cheese=cast(p,new T.BoxGeometry(r*1.66,.012,r*1.66,12,1,12),mat('#ffb70f',.2))
    const pos=cheese.geometry.attributes.position
    for(let j=0;j<pos.count;j++){
      const d=Math.hypot(pos.getX(j),pos.getZ(j))/r
      if(d>.78)pos.setY(j,pos.getY(j)-(d-.78)**1.5*.11)
    }
    cheese.geometry.computeVertexNormals()
    cheese.position.y=y+.004
    cheese.rotation.y=PI/4*(k?.35:1.1)
    y+=.012
  }
  if(double){
    // Curls of bacon.
    for(const z of [-.055,.055]){
      const curve=new T.CatmullRomCurve3(Array.from({length:9},(_,n)=>new T.Vector3((n/8-.5)*r*2.3,n%2*.018,z)))
      const strip=cast(p,new T.TubeGeometry(curve,40,.022,8),mat('#a4361c',.24))
      strip.scale.y=.4;strip.position.y=y+.004
    }
    y+=.016
  }else{
    for(const [x,z] of [[-.055,.02],[.065,-.03]]){
      cyl(p,mat('#d5201a',.18),x,y+.011,z,r*.6,.022)
      cyl(p,mat('#ee5a3c',.2),x,y+.023,z,r*.4,.004)
    }
    y+=.024
    for(const [x,z] of [[.02,.04],[-.05,-.05]])ring(p,mat('#e9d8ee',.3),x,y+.004,z,.062,.009).rotation.x=PI/2
    y+=.008
  }
  const h=.07
  blob(p,bun,0,y+h*.55,0,r*1.02,h,r*1.02,{wave:.008,rough:.006,flatten:.8,seed:2})
  const top=y+h*.55
  for(let k=0;k<34;k++){
    const a=k*2.4,d=Math.sqrt((k+.5)/34)*.78
    // Seeds sit on the dome of the bun.
    const seed=ball(p,mat('#fbf0d0',.4),Math.cos(a)*d*r,top+h*Math.pow(1-d*d,.4),Math.sin(a)*d*r,.0095,.0045,.0055)
    seed.rotation.y=k*1.7
  }
}
// A plastic dish with a raised rim; its floor is `floor` above the shelf.
function plasticDish(p,color,floor,w,d){
  const plastic=mat(color,.14,0,{envMapIntensity:1.2})
  const rounded=(path,w,d,r)=>{
    const x=w/2,y=d/2
    path.moveTo(r-x,-y)
    path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,r-y)
    path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y)
    path.lineTo(r-x,y);path.quadraticCurveTo(-x,y,-x,y-r)
    path.lineTo(-x,r-y);path.quadraticCurveTo(-x,-y,r-x,-y)
    return path
  }
  box(p,plastic,0,floor/2,0,w-.02,floor,d-.02,.008)
  const outline=rounded(new T.Shape(),w,d,.065)
  outline.holes.push(rounded(new T.Path(),w-.036,d-.036,.05))
  const rim=cast(p,new T.ExtrudeGeometry(outline,{depth:floor+.022,bevelEnabled:false,curveSegments:8}),plastic)
  rim.rotation.x=-PI/2
}
// Everything in the fridge stands in plastic: black under meat and fish, pale blue under the rest.
function packed(p,i){
  const meat=[3,6,9,10,11,12,20,21].includes(i)||i>=24
  // These are laid out at the height of their dish; the rest start at the shelf and are lifted onto it.
  const laid={3:.032,6:.034,9:.032,10:.032,11:.034,12:.032,20:.034,21:.032,24:.044,25:.044,26:.044}[i]
  const floor=laid??.022
  plasticDish(p,meat?'#2a2e36':'#a9d8ea',floor,...i>26?[.46,.44]:[.62,.44])
  const g=laid?p:group(p,0,floor,0)
  if(i<24)cold(g,i)
  else if(i<27)steak(g,i-24)
  else burger(g,i===28)
}
export function kitchenModel(p,key,i){
  if(key==='fruit'||key==='veg'){
    produce(p,key,i)
    ripen(p,key==='fruit'&&i===1?1:.2)
  }else if(key==='knives')knife(p,i)
  else if(key==='cutlery')cutlery(p,i)
  else if(key==='boards')board(p,i)
  else if(key==='pots')pot(p,i)
  else if(key==='fridge')packed(p,i)
  else if(key==='cups')cup(p,i)
  else if(key==='plates')plate(p,i)
  else if(key==='clean')cleaner(p,i)
  else if(key==='pans')fryingPan(p,i)
  else if(key==='jars')preserves(p,i)
  else if(key==='grains')grain(p,i)
  else if(key==='spices')spice(p,i)
}
