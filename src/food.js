import * as T from 'three'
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
  const soup=[['#7c1526',['#a8283c','#d46a3c','#4f0a16']],['#c48d2c',['#e8b84a','#d9601f','#6f8a34']],['#6a4420',['#8a5a28','#b9822f','#46601f']]][i]
  cyl(p,mat('#ffffff',.25,0,{map:grainMap(soup[0],soup[1],[16,13],220)}),0,.268,0,.272,.02)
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
function cold(p,i){
  if(i===0){
    profile(p,[[0,.004],[.13,.004],[.152,.03],[.152,.34],[.12,.42],[.072,.47],[.066,.56],[.076,.575]],glass()).renderOrder=2
    profile(p,[[0,.014],[.14,.014],[.14,.34],[.11,.415],[.062,.465],[0,.466]],mat('#f4f0e6',.3))
    cyl(p,metal(),0,.585,0,.078,.035)
    paperLabel(p,'Молоко',.156,.21,.15,'фермерское')
  }else if(i===1){
    const cheese=mat('#ffffff',.45,0,{map:grainMap('#e3ae42',['#eec05a','#d49a30','#f4cd70'],[14,11],200)})
    flat(p,[[-.27,.01],[.24,-.18],[.25,-.17],[.25,.17],[.24,.18]],cheese,.014,.21,.014)
    box(p,mat('#b4671f',.5),.262,.119,0,.03,.24,.37,.012)
    for(const [x,z,r] of [[.14,.05,.042],[.02,-.02,.028],[.16,-.09,.022],[-.1,.015,.018]])
      ball(p,mat('#b9801f',.6),x,.237,z,r,.008,r)
  }else if(i===2){
    const pulp=mat('#ffffff',1,0,{map:grainMap('#9c8562',['#b7a27e','#7d6a4c','#c9b795'],[5,2],900)})
    box(p,pulp,0,.075,0,.58,.13,.37,.04)
    box(p,pulp,0,.145,0,.55,.02,.025,.008)
    for(const x of [-.091,.091])box(p,pulp,x,.15,0,.034,.075,.34,.014)
    for(let j=-1;j<=1;j++)for(const s of [-1,1])
      ball(p,mat((j+s)%3?'#d3a878':'#e9dcc6',.5),j*.182,.182,s*.092,.074,.098,.074)
  }else if(i===3){
    // A whole chicken on a tray.
    box(p,mat('#e4e7e4',.3),0,.025,0,.56,.045,.4,.02)
    const skin=mat('#e8b98f',.38)
    ball(p,skin,-.03,.15,0,.2,.125,.15)
    ball(p,skin,.09,.15,0,.13,.1,.12)
    for(const s of [-1,1]){
      const leg=group(p,.12,.13,s*.11)
      leg.rotation.y=-s*.5
      link(leg,'#e3ac80',.06,0,0,.055,.07)
      cyl(leg,mat('#f1e6d2',.4),.16,0,0,.02,.07).rotation.z=PI/2
      ball(leg,mat('#f1e6d2',.4),.205,0,0,.03)
      ball(p,skin,-.07,.11,s*.15,.11,.055,.05)
    }
  }else if(i===4){
    profile(p,[[0,.006],[.14,.006],[.2,.05],[.245,.17],[.256,.2],[.232,.2],[.2,.1],[.13,.05],[0,.05]],mat('#41566b',.14))
    const curd=mat('#f8f4e8',.75)
    for(let k=0;k<60;k++){
      const a=k*2.4,d=.19*Math.sqrt(k/60)
      ball(p,curd,Math.cos(a)*d,.2-d*.25+(k%3)*.012,Math.sin(a)*d,.035,.028,.035)
    }
  }else if(i===5){
    box(p,wood('#b7885a'),0,.022,0,.54,.04,.38,.014)
    const dough=mat('#f3e6c8',.6)
    for(let k=0;k<6;k++){
      const x=(k%3-1)*.165,z=k<3?-.085:.085
      ball(p,dough,x,.08,z,.062,.045,.052)
      const rim=ring(p,dough,x,.062,z,.064,.017)
      rim.rotation.x=PI/2;rim.scale.set(1.05,.85,1)
      ball(p,mat('#ead7ac',.7),x,.122,z,.022,.012,.018)
    }
    dust(p)
  }else if(i===6){
    const silver=mat('#8fa3ad',.24,.75),back=mat('#4d6672',.3,.6)
    ball(p,silver,-.02,.07,0,.23,.058,.105)
    ball(p,back,-.02,.092,-.026,.2,.042,.062)
    flat(p,[[.19,0],[.31,-.11],[.285,0],[.31,.11]],back,.05,.02)
    flat(p,[[-.06,-.09],[.07,-.14],[.09,-.08]],back,.05,.012)
    ball(p,mat('#f2f4ee',.2),-.17,.105,.03,.026,.018,.026)
    ball(p,dark(),-.172,.12,.032,.013)
    band(p,silver,.07,.075,.006)
    p.children.at(-1).position.x=-.11
    p.children.at(-1).rotation.set(0,PI/2,0)
  }else if(i===7||i===8)sandwich(p,i===7)
  else if(i===9){
    plateWare(p,.29)
    const crumb=mat('#ffffff',.7,0,{map:grainMap('#b9772c',['#d99b45','#8f5418','#e8b766'],[6,5],900)})
    flat(p,[[-.2,-.06],[-.12,-.15],[.02,-.13],[.05,-.02],[-.05,.05],[-.17,.04]],crumb,.045,.038,.022)
    flat(p,[[-.04,.05],[.09,-.01],[.18,.06],[.14,.16],[.01,.17]],crumb,.06,.038,.022)
    cyl(p,mat('#f0d452',.35),.13,.07,-.11,.07,.02)
    cyl(p,mat('#fbf0b4',.3),.13,.082,-.11,.052,.006)
  }else if(i===10){
    plateWare(p,.29,'#d9d2c2')
    const meat=mat('#ffffff',.65,0,{map:grainMap('#6e3c1c',['#8a5128','#4c250f','#a56a37'],[7,5],700)})
    for(const [x,z,a] of [[-.12,-.08,.3],[.07,-.11,1.1],[-.09,.09,-.5],[.11,.07,.2]])
      ball(p,meat,x,.095,z,.105,.058,.072).rotation.y=a
    for(let k=0;k<14;k++)ball(p,mat('#4f7a2c',.8),Math.cos(k*2.4)*k*.012,.158,Math.sin(k*2.4)*k*.012,.014,.007,.014)
  }else if(i===11){
    link(p,'#7c2a20',0,.1,0,.095,.33,.34)
    for(const s of [-1,1]){
      ball(p,mat('#e9dcc0',.8),s*.268,.1,0,.02)
      cyl(p,mat('#e9dcc0',.8),s*.245,.1,0,.028,.035).rotation.z=PI/2
    }
    cyl(p,mat('#ffffff',.5,0,{map:grainMap('#a63c33',['#f1e3d6','#e8cfc0'],[9,8],90)}),-.02,.1,.16,.092,.035).rotation.x=PI/2
  }else if(i===12){
    plateWare(p,.27)
    for(let k=0;k<4;k++)link(p,'#c96a58',(k%2)*.02,.08,(k-1.5)*.088,.042,.28,.28).rotation.y=(k-1.5)*.05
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
      c.fillText('Масло',128,64)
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
      c.fillStyle='#3d2a18';c.font='700 92px Georgia, serif';c.textAlign='center';c.fillText('Сок',128,96)
    }),0,.25,.108,.2,.3,true)
    art.renderOrder=1
  }else if(i===18){
    const slice=(y,h,color)=>flat(p,[[-.25,0],[.2,-.17],[.22,-.14],[.22,.14],[.2,.17]],mat(color,.7),y,h,.006)
    slice(.012,.06,'#a9672f');slice(.078,.025,'#f6ead2');slice(.108,.06,'#c98d49');slice(.174,.035,'#fbf2e2')
    const berry=cast(p,new T.ConeGeometry(.055,.09,20),mat('#c0172c',.25))
    berry.position.set(.11,.265,0);berry.rotation.x=PI
    for(let k=0;k<4;k++)ball(p,mat('#4f7a2c',.6),.11+Math.cos(k*1.6)*.025,.313,Math.sin(k*1.6)*.025,.028,.008,.012).rotation.y=-k*1.6
  }else if(i===19){
    const bits=['#d98a2b','#7ea03f','#f3ecd6','#e0a6a0','#c9d38a','#e8cf72']
    for(let k=0;k<70;k++){
      const a=k*2.4,d=.2*Math.sqrt(k/70)
      box(p,mat(bits[k%6],.5),Math.cos(a)*d,.09+(.2-d)*.32+(k%3)*.014,Math.sin(a)*d,.048,.048,.048,.008).rotation.set(a,a*2,0)
    }
    profile(p,[[0,.008],[.13,.008],[.21,.06],[.262,.18],[.272,.19]],glass()).renderOrder=2
    band(p,glass(),.19,.268,.01)
  }else if(i===20){
    const g=group(p,0,.13,0)
    g.rotation.z=PI/2
    cyl(g,mat('#d98b86',.42),0,0,0,.125,.34)
    cyl(g,mat('#f2dccb',.5),0,-.02,0,.129,.05)
    cyl(g,mat('#ffffff',.45,0,{map:grainMap('#d67d79',['#eba9a2','#c4625f','#f4d4c8'],[13,9],60)}),0,-.175,0,.122,.012)
    for(const y of [.06,.12])band(g,mat('#e9dcc0',.8),y,.128,.006)
  }else if(i===21){
    plateWare(p,.28,'#2f4257')
    const coral=mat('#e8855c',.28),pale=mat('#f4b695',.3)
    for(const [x,z,a] of [[-.11,-.06,.4],[.1,-.09,2.2],[-.06,.11,4.1],[.12,.07,5.3]]){
      const g=group(p,x,.07,z)
      g.rotation.y=a
      const body=cast(g,new T.TorusGeometry(.066,.032,10,20,PI*1.45),coral)
      body.rotation.x=-PI/2
      for(let k=0;k<4;k++){
        const t=.4+k*1
        ball(g,pale,Math.cos(t)*.066,.02,-Math.sin(t)*.066,.016,.016,.016)
      }
      ball(g,coral,.066,0,.022,.045,.012,.02)
    }
  }else if(i===22){
    flat(p,[[-.28,0],[.19,-.2],[.23,-.1],[.24,0],[.23,.1],[.19,.2]],mat('#d99a45',.75),.012,.035,.012)
    flat(p,[[-.24,0],[.16,-.165],[.19,0],[.16,.165]],mat('#ffffff',.35,0,{map:grainMap('#e9b83f',['#f7d476','#c9461f','#f0c455'],[16,12],140)}),.052,.012,.006)
    link(p,'#b9772c',.215,.06,0,.035,.3,.7).rotation.set(PI/2,0,0)
    for(const [x,z] of [[-.08,.02],[.06,-.07],[.07,.07]])cyl(p,mat('#a3261a',.35),x,.08,z,.042,.01)
    for(const [x,z] of [[.02,.02],[.11,0],[-.02,-.04]])ball(p,mat('#3f6b28',.7),x,.085,z,.02,.006,.012)
  }else{
    // A tied bunch of dill and parsley.
    const stalk=mat('#5d8434',.7)
    for(let k=0;k<13;k++){
      const z=(k-6)*.019
      const s=cyl(p,stalk,-.04,.05+(k%3)*.018,z*.7,.008,.34,.008,6)
      s.rotation.set(0,-z*1.8,PI/2)
      for(let j=0;j<7;j++)
        ball(p,mat(['#3f6b28','#55822f','#6c9a3c'][(j+k)%3],.75),.12+(j%4)*.042,.055+(j%3)*.025,z*(1.6+j%4*.45)+(j%2)*.02,.03,.014,.026)
    }
    const tie=ring(p,mat('#c9a86a',.9),-.11,.065,0,.055,.012)
    tie.rotation.y=PI/2;tie.scale.set(1.5,.75,1)
  }
}
// Flour dusted over the dumpling board.
function dust(p){
  const flour=mat('#fbf6ea',.9)
  for(let k=0;k<30;k++)ball(p,flour,Math.cos(k*2.4)*(.06+k%7*.03),.044,Math.sin(k*2.4)*(.04+k%5*.028),.008,.003,.008)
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
export function kitchenModel(p,key,i){
  if(key==='fruit'||key==='veg'){
    produce(p,key,i)
    ripen(p,key==='fruit'&&i===1?1:.2)
  }else if(key==='knives')knife(p,i)
  else if(key==='cutlery')cutlery(p,i)
  else if(key==='pots')pot(p,i)
  else if(key==='fridge')cold(p,i)
  else if(key==='cups')cup(p,i)
  else if(key==='plates')plate(p,i)
  else if(key==='clean')cleaner(p,i)
  else if(key==='pans')fryingPan(p,i)
  else if(key==='jars')preserves(p,i)
  else if(key==='grains')grain(p,i)
  else if(key==='spices')spice(p,i)
}
