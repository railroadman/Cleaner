import * as T from 'three'
import {group,box,ball,cyl,ring,label,cream,PI} from './models.js'

const metal='#b1c7d2',ink='#314259',leaf='#51a550'
const palette=['#e55048','#399e96','#ffd455','#577dc0','#bd74ad','#ee8342']
const band=(p,c,y,r,t)=>{ring(p,c,0,y,0,r,t).rotation.x=PI/2}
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
  const mesh=new T.Mesh(geometry,material)
  mesh.receiveShadow=mesh.castShadow=!material.transparent
  p.add(mesh)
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
function preserves(p,i){
  const cap=['#cf373e','#3e8d45','#e8930a','#cf3421'][i]
  const glass=new T.MeshStandardMaterial({color:'#c9f3ff',transparent:true,opacity:.3,roughness:.08,depthWrite:false,side:T.DoubleSide})
  // Wide body, rounded shoulder and a narrow threaded neck: a preserving jar.
  const shell=profile(p,[[0,.006],[.17,.006],[.204,.022],[.216,.06],[.216,.337],[.2,.386],[.143,.43],[.143,.502]],glass)
  shell.renderOrder=2
  for(const [y,r] of [[.022,.204],[.362,.209],[.445,.146],[.47,.146]])band(p,'#e4fbff',y,r,.008)
  const liquid=new T.MeshStandardMaterial({color:['#a90c36','#b7ce4b','#ff9304','#ff7345'][i],transparent:true,opacity:[.8,.28,.82,.28][i],roughness:.2,depthWrite:false})
  cyl(p,liquid,0,.187,0,.194,.31).renderOrder=1
  if(i===1){
    for(let j=0;j<5;j++){
      const g=group(p,0,0,0)
      g.rotation.y=j*2*PI/5
      ball(g,j%2?'#698e13':'#377419',.116,.197,0,.066,.165,.071).rotation.x=.23
      for(let k=-1;k<=1;k++)ball(g,'#a6c644',.18,.19+k*.069,0,.012)
    }
  }else if(i===2){
    for(let j=0;j<8;j++)ball(p,'#ffe765',.17*Math.sin(j),.068+j*.032,.17*Math.cos(j),.022)
  }else{
    for(let j=0;j<10;j++){
      const a=j*PI*.52
      ball(p,i?'#f63210':j%2?'#db1236':'#ff4262',.109*Math.cos(a),.098+j*.023,.109*Math.sin(a),.08)
    }
  }
  // Glints on both sides of the glass keep it readable from any angle.
  for(const a of [.62,-.62,PI+.62]){
    const g=group(p,0,0,0)
    g.rotation.y=a
    for(const [y,h] of [[.235,.19],[.088,.04]])ball(g,'#ffffff',0,y,.217,.014,h/2,.006)
  }
  label(p,['Варенье','Огурцы','Мёд','Томаты'][i],0,.19,.228,.27,.12)
  cyl(p,metal,0,.522,0,.162,.058)
  cyl(p,cap,0,.558,0,.166,.022)
  band(p,metal,.497,.162,.01)
}
function fryingPan(p,i){
  const r=[.292,.254,.309,.315,.265,.245,.325][i],h=[.131,.122,.062,.233,.201,.085,.114][i]
  p.userData={depth:h,width:r}
  const color=['#262934','#ab3125','#168a94','#3b5265','#d8662b','#f1ac30','#d93436'][i]
  const handle=[ink,ink,'#1c666a','#9f5522','#673536','#f0a11e','#ba2418'][i]
  const g=group(p,0,0,i===6?0:-.108)
  if(i===1){
    box(g,color,0,.028,0,.523,.052,.523,.026)
    box(g,'#232632',0,.059,0,.484,.028,.484,.014)
    for(const s of [-1,1]){
      box(g,color,s*r,.077,0,.033,.092,.53,.015)
      box(g,color,0,.077,s*r,.53,.092,.033,.015)
    }
    for(let j=-3;j<=3;j++)box(g,'#575662',j*.063,.08,0,.021,.028,.446,.009)
  }else{
    const b=r*(i===3?.38:i===4?.91:.75)
    const shell=new T.MeshStandardMaterial({color,roughness:.32,metalness:.23})
    const wall=i===3?[[.177,.04],[.252,.105],[.295,.18]]:[[b+.018,.019]]
    profile(g,[[0,.006],[b,.006],...wall,[r,h],[r-.017,h]],shell)
    const inner=new T.MeshStandardMaterial({color:i===4?'#b6bbc4':'#292d39',roughness:.55})
    profile(g,[[r-.017,h],...wall.reverse().map(([x,y])=>[x-.018,y+.018]),[b-.023,.034],[0,.034]],inner)
    band(g,i===0?'#494d55':metal,h,r-.008,.012)
    if(i===5)for(let j=0;j<3;j++)ring(g,metal,.111*Math.cos(j*2.094),.053,.111*Math.sin(j*2.094),.091,.014).rotation.x=PI/2
    if(i===2)cyl(g,'#d74e37',0,.036,0,.062,.005)
    cyl(g,i===0?ink:metal,0,.005,0,b*.88,.009)
    band(g,color,.002,b*.65,.008)
    band(g,color,.002,b*.34,.006)
  }
  if(i!==6){
    box(g,metal,0,h*.74,r+.057,.071,.04,.15,.019)
    box(g,handle,0,h*.74+.012,r+.215,.101,.066,.287,.032).rotation.x=-.09
    ring(g,handle,0,h*.74+.023,r+.37,.036,.015).rotation.x=PI/2
  }
  if(i===6||i===0||i===3)for(const s of i===6?[-1,1]:[-1]){
    for(const side of [-1,1])box(g,handle,side*.087,h*.82,s*(r+.028),.038,.04,.112,.016)
    box(g,handle,0,h*.82,s*(r+.082),.211,.048,.048,.022)
  }
}
function utensils(p,key,i){
  const handle=[ink,'#cf5943','#287981'][i%3]
  const knife=key==='knives'
  box(p,handle,-.221,.054,0,.351,.084,.111,.039)
  for(const x of [-.331,-.16])ball(p,cream,x,.096,0,.015)
  if(knife){
    const length=[.47,.427,.315][i],width=[.139,.202,.121][i]
    box(p,metal,length/2-.053,.052,0,length,.056,width,.019)
    box(p,'#eff8fc',length/2-.048,.064,width/2-.008,length-.012,.038,.028,.012)
    ball(p,metal,length-.066,.052,-.018,.073,.026,width*.38)
  }else{
    box(p,metal,.06,.054,0,.257,.045,.066,.017)
    if(i<3){
      box(p,metal,.195,.057,0,.121,.045,.209,.022)
      for(let j=-1;j<=1;j++)box(p,metal,.321,.057,.085*j,.195,.046,.037,.017)
    }else{
      ball(p,metal,.268,.084,0,.169,.075,.14)
      ball(p,'#deeff5',.252,.133,0,.125,.036,.099)
    }
  }
}
function pot(p,i,c){
    cyl(p,c,0,.166,0,.29,.298,.252)
    for(const s of [-1,1])box(p,ink,.328*s,.25,0,.166,.071,.18,.033)
    band(p,cream,.311,.285,.023)
    cyl(p,['#d24724','#ffd058','#86b43d'][i],0,.316,0,.258,.018)
    for(let j=0;j<7;j++)ball(p,[cream,leaf,'#ff8935'][j%3],.151*Math.cos(j),.334,.151*Math.sin(j),.049,.024,.037)
    const glass=new T.MeshStandardMaterial({color:'#d4fcff',transparent:true,opacity:.34,roughness:.16})
    ball(p,glass,0,.32,0,.28,.087,.28).castShadow=false
    band(p,metal,.33,.278,.019)
    cyl(p,ink,0,.425,0,.073,.061,.046)
  }
function cold(p,i){
  if(i===0){
    box(p,cream,0,.27,0,.337,.531,.33,.018)
    box(p,'#438cce',0,.233,0,.344,.326,.339,.018)
    for(let s of [-1,1])box(p,'#87d2ea',0,.594,s*.082,.338,.204,.043,.01).rotation.x=-s*.91
    box(p,cream,0,.683,0,.325,.061,.049)
    label(p,'Молоко',0,.236,.174,.317,.146)
  }else if(i===1){
    box(p,'#ffb127',0,.13,0,.514,.255,.338,.043)
    box(p,'#ffda4c',0,.25,0,.516,.042,.34,.021)
    for(let j=0;j<3;j++)ball(p,'#dc7b18',.157*(j-1),.145+(j%2)*.029,.171,.046,.046,.01)
  }else{
    box(p,'#6ab299',0,.101,0,.574,.19,.362,.059)
    for(let j=-1;j<=1;j++)for(let s of [-1,1])ball(p,cream,j*.177,.206,s*.089,.083,.138,.083)
  }
}
export function kitchenModel(p,key,i,title){
  const c=palette[i]
  if(key==='fruit'||key==='veg')produce(p,key,i)
  else if(key==='knives'||key==='cutlery')utensils(p,key,i)
  else if(key==='pots')pot(p,i,c)
  else if(key==='fridge')cold(p,i)
  else if(key==='cups'){
    cyl(p,c,0,.181,0,.208,.349,.171)
    ring(p,c,.208,.196,0,.106,.036)
    band(p,cream,.357,.196,.021)
    cyl(p,'#ad9380',0,.358,0,.175,.006)
    band(p,'#e6d1af',.36,.165,.012)
    for(let j=0;j<8;j++)ball(p,cream,.189*Math.cos(j*PI/4),.196,.189*Math.sin(j*PI/4),.032)
  }else if(key==='plates'){
    cyl(p,cream,0,.061,0,.356,.095,.234)
    band(p,c,.108,.33,.021)
    band(p,c,.11,.249,.007)
    for(let j=0;j<12;j++)ball(p,c,.289*Math.cos(j*PI/6),.11,.289*Math.sin(j*PI/6),.014)
  }else if(key==='clean'){
    if(i<3){
      box(p,c,0,.066,0,.526,.116,.407,.048)
      box(p,c,0,.145,-.039,.52,.078,.319,.037)
      for(const x of [-.191,.191])box(p,cream,x,.186,-.039,.031,.007,.287)
    }else{
      box(p,'#23745e',0,.03,0,.481,.054,.335,.022)
      box(p,i===4?'#ff9691':'#ffd349',0,.112,0,.482,.137,.336,.042)
      for(let j=-1;j<=1;j++)ball(p,'#d89237',.12*j,.18,.043*(j===0?-1:1),.03,.01,.029)
    }
  }else if(key==='pans')fryingPan(p,i)
  else if(key==='jars')preserves(p,i)
  else if(key==='grains'){
    const food=['#ffdfb8','#a86639','#ecc283','#ffe082'][i]
    box(p,food,0,.282,0,.397,.549,.306,.042)
    for(const s of [-1,1])box(p,c,0,.581,.066*s,.396,.174,.048,.015).rotation.x=-s*.93
    box(p,c,0,.659,0,.388,.05,.041,.014)
    for(const s of [-1,1])ball(p,'#875b32',s*.04,.167,.154,.031,.061,.007).rotation.z=s*.53
    label(p,title,0,.375,.158,.389,.167)
  }else if(key==='spices'){
    const food=['#ac3017','#e88417','#688732','#603526','#be5f22'][i]
    cyl(p,food,0,.188,0,.135,.376,.135,16)
    for(const y of [.025,.327])band(p,'#fff4da',y,.135,.012)
    cyl(p,ink,0,.394,0,.151,.076)
    label(p,title,0,.199,.139,.267,.157)
    for(let j=-1;j<=1;j++)ball(p,'#ffefc8',j*.057,.431,0,.014,.008,.014)
  }
}
