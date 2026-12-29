// How the things of the poultry house look: loose, and — where it differs — once in their place.
import * as T from 'three'
import {group,box,cyl,ball,ring,add,paint,PI} from './models.js'
import {slab} from './poultry.js'

const STRAW=['#f6d573','#eec24f','#ffe9a0','#d9a336'],HAY=['#cfd27a','#b7bd5c','#e3dd90','#9aa844']
const wood='#cf9b5b',pale='#e6b97c',timber='#8a5a36',dark='#6b4128',brass='#e6ae3c',steel='#98a4aa',bright='#cfd8dc'
const red='#d2523f',deepred='#a93b2e',blue='#2f7fbe',sky='#6cc3e8',green='#5f9a4a',deepgreen='#3f6d34'
const cream='#fbf2df',sack='#d9bd85',glass='#d4eef2',rope='#c9a878',ink='#3b2a22'

let seed=53
const rand=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}
const V=(x,y,z)=>new T.Vector3(x,y,z)

function solid(p,geometry,color,x=0,y=0,z=0){
  const m=add(p,new T.Mesh(geometry,paint(color)),x,y,z)
  m.castShadow=m.receiveShadow=true
  return m
}
// A turned body: its outline as [radius,height] from the bottom up.
const lathe=(p,color,outline,x=0,y=0,z=0,seg=32)=>solid(p,new T.LatheGeometry(outline.map(([r,h])=>new T.Vector2(r,h)),seg),color,x,y,z)
// A round cord through the points.
function cord(p,color,points,r,closed=false){
  const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)),closed)
  return solid(p,new T.TubeGeometry(curve,points.length*6,r,7,closed),color)
}
const hoop=(p,color,y,r,t,x=0,z=0)=>{const m=ring(p,color,x,y,z,r,t);m.rotation.x=PI/2;return m}
// A flat shape lying level, from points [x,z], `h` thick.
function flat(p,color,points,y,h){
  const m=slab(p,color,s=>{
    s.moveTo(points[0][0],-points[0][1])
    for(const [x,z] of points.slice(1))s.lineTo(x,-z)
    s.closePath()
  },0,y,0,h)
  m.rotation.x=-PI/2
  return m
}
// A level plate with round corners.
function plate(p,color,w,d,r,y,h){
  const a=w/2,b=d/2
  const m=slab(p,color,s=>{
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b)
    s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
  },0,y,0,h)
  m.rotation.x=-PI/2
  return m
}
// Points of an oval ring at height `y`, with a ripple for braiding.
const oval=(rx,rz,y,n=16,wave=0,turns=0,phase=0)=>Array.from({length:n},(_,i)=>{
  const a=i/n*PI*2,w=Math.sin(a*turns+phase)*wave
  return [Math.cos(a)*(rx+w),y+Math.cos(a*turns+phase)*wave,Math.sin(a)*(rz+w)]
})
const nail=(p,x,y,z)=>ball(p,'#6d747a',x,y,z,.014,.007,.014)
// A board with grain along x and a nail at each end.
function plank(p,color,x,y,z,w,h,d){
  box(p,color,x,y,z,w,h,d,Math.min(h,d)*.35)
  for(let i=0;i<3;i++)box(p,'#a87438',x+rand(-w*.2,w*.2),y+h/2+.001,z+d*(i-1)*.24,w*rand(.3,.55),.002,.006)
  for(const s of [-1,1])nail(p,x+s*(w/2-.035),y+h/2+.003,z)
}
// One bent stalk.
function stem(p,color,x,y,z,length,turn,bend=.12,r=.008){
  const c=Math.cos(turn),s=Math.sin(turn),half=length/2,side=rand(-bend,bend)*length
  cord(p,color,[[x-c*half,y,z+s*half],[x+s*side,y+rand(0,.02),z+c*side],[x+c*half,y+rand(-.008,.008),z-s*half]],r)
}
// Loose stalks wound round a hollow, from `low` to `high` across.
function nestOf(p,colors,n,low,high){
  for(let i=0;i<n;i++){
    const a=rand(0,PI*2),r=rand(low,high)
    stem(p,colors[i%4],Math.cos(a)*r*1.15,.012+(high-r)*rand(0,.24),Math.sin(a)*r*.85,rand(.14,.27),
      Math.atan2(-Math.cos(a),-Math.sin(a))+rand(-.3,.3),.18)
  }
}
// A bunch of stalks tied with a ribbon and a bow.
function sheafOf(p,colors,tie){
  for(let i=0;i<46;i++){
    const a=rand(0,PI*2),r=Math.sqrt(rand())*.085,y=.095+Math.sin(a)*r*.85,z=Math.cos(a)*r,spread=rand(1.5,2.1),len=rand(.24,.32)
    cord(p,colors[i%4],[[-len,y+(y-.095)*(spread-1),z*spread],[0,.095+(y-.095)*.75,z*.75],[len,y+(y-.095)*(spread-1),z*spread]],.0085)
    if(i%5===0)ball(p,colors[2],len,y+(y-.095)*(spread-1),z*spread,.04,.014,.014)
  }
  cord(p,tie,Array.from({length:12},(_,i)=>{const a=i/12*PI*2;return [0,.095+Math.sin(a)*.085,Math.cos(a)*.085]}),.018,true)
  for(const s of [-1,1]){
    cord(p,tie,[[0,.18,0],[s*.05,.22,.02],[s*.085,.19,.01],[0,.18,0]],.012)
    cord(p,tie,[[0,.18,0],[s*.04,.15,.07],[s*.07,.08,.11]],.01)
  }
}
// A vessel open at the top: rounded wall, rolled rim.
function vessel(p,color,rim,r,h,x=0,z=0){
  lathe(p,color,[[0,.004],[r*.72,.004],[r*.86,h*.12],[r*.95,h*.5],[r,h],[r*.9,h*.98],[r*.84,h*.45],[r*.7,h*.22],[0,h*.2]],x,0,z)
  hoop(p,rim,h,r*.96,r*.075,x,z)
  hoop(p,rim,h*.42,r*.95,r*.028,x,z)
}
// A tied sack with a sewn label.
function bag(p,color,shade,emblem){
  lathe(p,color,[[0,0],[.15,0],[.2,.04],[.212,.13],[.18,.25],[.085,.32],[.062,.35],[.092,.39],[.12,.42],[.07,.405],[0,.39]])
  for(let i=0;i<9;i++){const a=i/9*PI*2;cord(p,shade,[[Math.cos(a)*.064,.35,Math.sin(a)*.064],[Math.cos(a+.2)*.11,.415,Math.sin(a+.2)*.11]],.008)}
  hoop(p,'#a5603a',.342,.072,.016)
  cord(p,'#a5603a',[[0,.34,.075],[.05,.3,.13],[.09,.25,.17]],.009)
  box(p,cream,0,.16,.203,.17,.15,.012,.005).rotation.x=-.06
  for(const s of [-1,1])for(let i=0;i<4;i++)box(p,timber,s*.098,.1+i*.04,.211-i*.002,.016,.006,.004)
  emblem(group(p,0,.16,.214))
}
const wheat=g=>{
  box(g,'#b98a2c',0,-.01,0,.006,.1,.004)
  for(let i=0;i<4;i++)for(const s of [-1,1])ball(g,'#eda51e',s*.018,-.01+i*.02,0,.012,.019,.006).rotation.z=-s*.6
  ball(g,'#eda51e',0,.066,0,.011,.019,.006)
}
const cobMark=g=>{
  ball(g,'#eda51e',0,.008,0,.028,.052,.008)
  for(let i=0;i<9;i++)ball(g,'#ffd35a',(i%3-1)*.016,-.018+Math.floor(i/3)*.026,.009,.007,.009,.003)
  for(const s of [-1,1])ball(g,green,s*.028,-.028,.002,.012,.038,.005).rotation.z=-s*.55
}
const oats=g=>{
  cord(g,deepgreen,[[0,-.055,0],[.004,.01,0],[.02,.055,0]],.004)
  for(const [x,y] of [[-.028,.02],[.035,.035],[-.02,-.015],[.028,-.002],[.014,.06]]){
    cord(g,deepgreen,[[.002,y-.02,0],[x,y,0]],.003)
    ball(g,'#8fa944',x,y-.012,0,.009,.018,.005)
  }
}
// A glass jar of seed or chalk under a cloth cover.
function jar(p,fill,grain,cloth){
  lathe(p,fill,[[0,.01],[.115,.01],[.128,.03],[.128,.2],[.1,.235],[0,.24]])
  for(let i=0;i<46;i++){
    const a=rand(0,PI*2),y=rand(.04,.2)
    ball(p,grain,Math.cos(a)*.127,y,Math.sin(a)*.127,.016,.012,.016)
  }
  for(const y of [.022,.215])hoop(p,glass,y,.127,.012)
  lathe(p,glass,[[.1,.232],[.092,.262],[.1,.272]])
  lathe(p,cloth,[[.128,.248],[.115,.285],[.07,.305],[0,.31]],0,0,0,24)
  hoop(p,rope,.268,.106,.01)
  box(p,cream,0,.11,.129,.1,.07,.006,.003)
  box(p,timber,0,.122,.134,.066,.008,.002);box(p,timber,0,.098,.134,.048,.008,.002)
}
// Ears of millet on their stalks.
function ear(p,base,tip){
  const mid=base.map((v,i)=>(v+tip[i])/2)
  cord(p,'#c9a24a',[base,mid,tip],.008)
  const along=V(...tip).sub(V(...mid)).normalize()
  for(let i=0;i<22;i++){
    const at=V(...tip).addScaledVector(along,-.09+i*.008),a=i*2.4,w=.022*Math.sin(PI*(i+2)/26)
    ball(p,i%3?'#e8a83c':'#d38f2a',at.x+Math.cos(a)*w,at.y+Math.sin(a)*w,at.z+Math.sin(a*1.7)*w,.016)
  }
}
// A clover: stalks, three hearts to a leaf and a few pink heads.
function clover(p){
  for(let i=0;i<10;i++){
    const x=rand(-.12,.12),z=rand(-.09,.09),y=rand(.06,.17)
    cord(p,deepgreen,[[x*.3,0,z*.3],[x*.7,y*.6,z*.7],[x,y,z]],.006)
    for(const a of [0,2.1,4.2]){
      const c=Math.cos(a+i),s=Math.sin(a+i),at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
      flat(p,i%3?'#6fae47':'#8bc85e',[at(0,0),at(.045,-.03),at(.075,-.022),at(.06,0),at(.075,.022),at(.045,.03)],y+i*.001,.008)
    }
    if(i%4===0)for(let k=0;k<12;k++){const a=k*2.4;ball(p,k%2?'#e58ab5':'#f2b4d2',x+Math.cos(a)*.022,y+.035+(k%3)*.008,z+Math.sin(a)*.022,.012,.022,.012)}
  }
}
// A curtain gathered into folds and tied at one side.
function drape(p){
  for(let i=0;i<7;i++){
    const x=-.19+i*.062,side=(x+.17)*.75
    cord(p,i%2?red:deepred,[[x,0,0],[x-side*.55,-.16,.012],[x-side,-.24,.016],[x-side*.8,-.34,.01],[x-side*.55,-.43,0]],.028)
    ring(p,brass,x,.035,0,.022,.006).rotation.y=PI/2
  }
  cord(p,cream,[[-.2,-.22,.04],[-.14,-.245,.055],[-.08,-.22,.03]],.014)
  ball(p,brass,-.2,-.23,.045,.022)
}
// Shavings curled like springs.
function curls(p,n,w,d,y0,y1){
  for(let i=0;i<n;i++){
    const x=rand(-w,w),y=rand(y0,y1),z=rand(-d,d),a=rand(0,PI),r=rand(.018,.032),c=Math.cos(a),s=Math.sin(a)
    cord(p,['#e3ad6c','#c98a48','#f6d9a6'][i%3],Array.from({length:8},(_,k)=>{
      const t=k*1.1,u=k*.012-.04
      return [x+c*u-s*Math.cos(t)*r,y+Math.sin(t)*r,z+s*u+c*Math.cos(t)*r]
    }),.007)
  }
}
function wreath(p,r){
  for(let k=0;k<3;k++)cord(p,STRAW[k],oval(r*1.15,r*.85,.052,36,.028,9,k*PI*2/3),.022,true)
  for(let i=0;i<26;i++){
    const a=rand(0,PI*2)
    stem(p,STRAW[i%4],Math.cos(a)*r*1.15,.07,Math.sin(a)*r*.85,rand(.1,.16),Math.atan2(-Math.cos(a),-Math.sin(a))+rand(-.7,.7),.2)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2+.6,x=Math.cos(a)*r*1.15,z=Math.sin(a)*r*.85
    for(let k=0;k<5;k++)ball(p,cream,x+Math.cos(k*1.26)*.022,.095,z+Math.sin(k*1.26)*.022,.018,.01,.018)
    ball(p,brass,x,.102,z,.013)
  }
}
function cork(p,w,d){
  plate(p,'#c2926a',w,d,.07,.022,.042)
  for(let i=0;i<Math.round(w*90);i++)ball(p,['#96693f','#dcb088','#a9794e'][i%3],rand(-w/2+.04,w/2-.04),.043,rand(-d/2+.04,d/2-.04),rand(.008,.02),.004,rand(.006,.016))
  for(let x=-w/2+.06;x<w/2-.05;x+=.055)for(const s of [-1,1])box(p,cream,x,.046,s*(d/2-.028),.028,.004,.006)
}
// A carton of eggs: a tray of cups under a ridged lid.
function carton(p,y,color){
  plate(p,color,.52,.3,.05,y,.035)
  for(let k=0;k<5;k++){
    lathe(p,color,[[.047,0],[.04,.022],[.022,.032],[0,.034]],-.2+k*.1,y+.012,.065,16)
    lathe(p,color,[[.047,0],[.04,.022],[.022,.032],[0,.034]],-.2+k*.1,y+.012,-.065,16)
  }
}
function boot(p,x){
  lathe(p,'#4f8f7a',[[0,.08],[.072,.08],[.064,.16],[.078,.3],[.082,.35],[.068,.35],[.062,.28],[0,.27]],x,0,-.04)
  hoop(p,brass,.343,.078,.012,x,-.04)
  ball(p,'#4f8f7a',x,.075,-.02,.076,.062,.09)
  ball(p,'#4f8f7a',x,.062,.085,.082,.052,.105)
  plate(group(p,x,0,.03),'#2f5a4c',.18,.29,.08,.018,.03)
  for(let i=0;i<5;i++)box(p,ink,x,.004,-.07+i*.052,.15,.008,.016)
  box(p,'#2f5a4c',x,.26,.035,.035,.075,.012,.005)
  ball(p,cream,x,.23,.04,.014,.014,.008)
}

export const models={
  // A stitched felt liner with two buttons.
  1(p){
    plate(p,'#a96f66',.82,.58,.16,.028,.05)
    plate(p,'#c98f82',.66,.42,.13,.056,.016)
    for(let i=0;i<28;i++){const a=i/28*PI*2;box(p,cream,Math.cos(a)*.36,.056,Math.sin(a)*.24,.03,.006,.009).rotation.y=-Math.atan2(Math.cos(a)*.24,-Math.sin(a)*.36)}
    for(const x of [-.14,.14]){lathe(p,cream,[[0,0],[.034,0],[.03,.014],[0,.018]],x,.062,0,18);for(const s of [-1,1])ball(p,timber,x+s*.009,.079,0,.005)}
  },
  2:p=>sheafOf(p,STRAW,'#d2483d'),
  // The round grain feeder with a peg in its middle.
  3(p){
    vessel(p,red,cream,.27,.12)
    lathe(p,'#e0ac3c',[[0,.075],[.06,.072],[.19,.045],[.2,.03]])
    for(let i=0;i<130;i++){const a=rand(0,PI*2),r=rand(.02,.21);ball(p,STRAW[i%4],Math.cos(a)*r,.082-r*.2,Math.sin(a)*r,.018,.012,.012).rotation.y=rand(0,PI)}
    lathe(p,timber,[[0,0],[.03,0],[.024,.21],[.036,.23],[0,.245]],0,.04,0,14)
  },
  4(p){
    lathe(p,red,[[.2,0],[.212,.022],[.185,.04],[.13,.1],[.055,.155],[.032,.172],[0,.175]])
    hoop(p,cream,.028,.196,.016)
    for(let i=0;i<8;i++){const a=i*PI/4,m=box(p,deepred,Math.cos(a)*.115,.108,Math.sin(a)*.115,.07,.012,.016);m.rotation.set(0,-a,-.66)}
    lathe(p,brass,[[0,0],[.022,0],[.018,.022],[.036,.04],[.028,.062],[0,.07]],0,.17,0,18)
  },
  // The red nipple drinker with its two hangers.
  5(p){
    lathe(p,red,[[0,.075],[.1,.075],[.13,.1],[.133,.24],[.112,.275],[0,.28]])
    lathe(p,cream,[[0,.272],[.1,.275],[.09,.308],[.035,.325],[0,.325]])
    ball(p,brass,0,.335,0,.02)
    hoop(p,cream,.105,.132,.012)
    box(p,sky,0,.18,.131,.035,.12,.008,.003)
    for(let i=0;i<3;i++)box(p,cream,.028,.14+i*.04,.133,.018,.006,.003)
    for(const s of [-1,1])cord(p,steel,[[s*.09,.27,-.07],[s*.11,.34,-.09],[s*.09,.36,-.13]],.012)
    lathe(p,brass,[[0,0],[.018,0],[.028,.03],[.042,.05],[0,.055]],0,.025,.055,14)
    ball(p,sky,0,.014,.055,.016,.02,.016)
  },
  // A drip catcher with a clip.
  6(p){
    vessel(p,cream,red,.15,.07)
    box(p,red,0,.055,-.155,.12,.075,.04,.016)
    for(const s of [-1,1])nail(p,s*.035,.096,-.155)
    ball(p,sky,.02,.03,.01,.045,.014,.035)
  },
  7(p){
    vessel(p,'#7ea7b8',cream,.19,.095)
    for(let i=0;i<24;i++){
      const a=rand(0,PI*2),r=rand(0,.125),x=Math.cos(a)*r,z=Math.sin(a)*r,t=rand(0,PI*2),c=['#fff6ea','#f0d9c4','#e3c3a4'][i%3]
      // A scallop: a fan of ridges from one hinge.
      for(let k=-2;k<=2;k++){
        const m=ball(p,c,x+Math.cos(t+k*.35)*.02,.05+rand(0,.028),z+Math.sin(t+k*.35)*.02,.026,.007,.008)
        m.rotation.y=-t-k*.35
      }
    }
  },
  8(p){
    box(p,dark,0,.02,0,.72,.04,.3,.012)
    for(const s of [-1,1]){plank(p,wood,0,.06,s*.145,.74,.09,.028);box(p,wood,s*.36,.06,0,.03,.09,.3,.01)}
    box(p,'#5a3c28',0,.07,0,.68,.06,.25,.02)
    for(let i=0;i<64;i++){
      const x=rand(-.31,.31),z=rand(-.1,.1),h=rand(.07,.14),lean=rand(-.025,.025)
      cord(p,'#a5d46c',[[x,.09,z],[x+lean,.09+h*.6,z],[x+lean*2.2,.09+h,z]],.006)
      for(const s of [-1,1])ball(p,i%3?'#6fbf3f':'#8ed24f',x+lean*2.2+s*.018,.095+h,z,.02,.008,.012).rotation.z=s*.5
    }
  },
  // A paper bag of dry sand.
  9(p){
    lathe(p,'#d4ae72',[[0,0],[.165,0],[.19,.035],[.195,.2],[.17,.31],[.13,.36],[0,.37]],0,0,0,4).rotation.y=PI/4
    box(p,'#b8915a',0,.385,0,.21,.055,.045,.012)
    cord(p,red,[[-.115,.385,.028],[0,.372,.035],[.115,.385,.028]],.01)
    box(p,cream,0,.18,.137,.16,.16,.008,.003)
    for(const [y,c] of [[.15,'#e8b54a'],[.178,'#d99a3a']])cord(p,c,[[-.065,y,.144],[-.02,y+.028,.145],[.02,y+.006,.145],[.065,y+.02,.144]],.008)
    ball(p,'#f2a92f',.035,.226,.141,.022,.022,.006)
  },
  10(p){
    box(p,'#a9a49c',0,.095,0,.36,.18,.24,.045)
    for(let i=0;i<40;i++)ball(p,['#c3beb6','#8f8a82'][i%2],rand(-.14,.14),.183,rand(-.09,.09),rand(.01,.022),.005,rand(.008,.018))
    for(const s of [-1,1])box(p,red,s*.09,.095,0,.026,.19,.25,.008)
    cord(p,red,[[-.02,.19,0],[0,.22,.01],[.02,.19,0]],.009)
    for(const s of [-1,1])cord(p,red,[[0,.19,0],[s*.05,.195,.05],[s*.065,.188,.1]],.008)
  },
  // A woven awning on two rods with tassels.
  11(p){
    for(let i=0;i<6;i++)cord(p,i%2?'#c29256':'#dcb275',Array.from({length:15},(_,k)=>[-.49+k*.07,.04+((k+i)%2?.016:-.008),-.145+i*.058]),.022)
    for(let k=0;k<14;k++)box(p,'#a87438',-.455+k*.07,.028,0,.016,.016,.33,.006)
    for(const x of [-.5,.5]){cyl(p,timber,x,.045,0,.026,.37,.026,12).rotation.x=PI/2;for(const s of [-1,1])ball(p,brass,x,.045,s*.19,.03)}
    for(const x of [-.5,.5]){cord(p,red,[[x,.045,.2],[x+.02,.03,.24],[x+.01,.012,.27]],.008);ball(p,red,x+.01,.02,.285,.022,.018,.035)}
  },
  13(p){
    plank(p,pale,0,.045,0,.52,.06,.15)
    for(const x of [-.21,.21]){
      hoop(p,brass,.08,.028,.009,x)
      cord(p,rope,oval(.075,.06,.012,10).map(([a,b,c])=>[x+a,b,c+.13]),.012,true)
      cord(p,rope,oval(.05,.04,.03,10).map(([a,b,c])=>[x+a,b,c+.13]),.012,true)
      cord(p,rope,[[x,.08,0],[x+.04,.03,.07],[x+.07,.015,.12]],.012)
    }
  },
  14(p){
    ball(p,'#f4c95c',0,.085,0,.19,.062,.062)
    for(let i=0;i<13;i++)for(let k=0;k<11;k++){
      const x=-.165+i*.028,a=k/11*PI*2+i*.3,w=.066*Math.sqrt(Math.max(.1,1-(x/.2)**2))
      ball(p,(i+k)%5?'#ffc13b':'#eda51e',x,.085+Math.sin(a)*w,Math.cos(a)*w,.017,.019,.019)
    }
    for(const s of [-1,1]){
      flat(p,'#8fb955',[[-.23,s*.01],[-.11,s*.075],[.04,s*.11],[-.04,s*.05],[-.17,s*.015]],.035,.016)
      cord(p,'#6f9a3f',[[-.22,.045,s*.012],[-.1,.048,s*.06],[.02,.045,s*.102]],.005)
    }
    cord(p,rope,[[.19,.085,0],[.25,.06,.02],[.29,.02,0],[.25,.015,-.04],[.2,.05,-.01]],.009)
  },
  // A glazed ceramic hen on a saucer.
  15(p){
    lathe(p,blue,[[0,0],[.13,0],[.15,.022],[.12,.04],[0,.044]])
    hoop(p,cream,.028,.138,.008)
    lathe(p,'#fbf5e8',[[0,.035],[.08,.045],[.135,.1],[.13,.16],[.08,.21],[0,.22]])
    ball(p,'#fbf5e8',.075,.2,0,.075,.09,.07)
    ball(p,'#fbf5e8',.105,.27,0,.066)
    for(const [x,y,s] of [[.075,.335,.022],[.11,.348,.027],[.145,.33,.021]])ball(p,red,x,y,0,s,s,s*.65)
    cyl(p,brass,.19,.265,0,0,.065,.026,12).rotation.z=-PI/2
    ball(p,red,.17,.225,0,.016,.032,.016)
    for(const s of [-1,1]){
      ball(p,ink,.14,.288,s*.052,.012)
      ball(p,'#ffffff',.147,.293,s*.059,.004)
      for(let k=0;k<3;k++)ball(p,['#e8842b','#d2483d','#eda51e'][k],-.02-k*.035,.15-k*.012,s*(.128-k*.01),.055-k*.008,.028,.012).rotation.z=.25
    }
    for(let k=0;k<3;k++){const m=ball(p,['#2f7fbe','#d2483d','#eda51e'][k],-.14,.21+k*.028,(k-1)*.035,.028,.085,.02);m.rotation.z=.75-k*.12}
  },
  // The weathervane lies on its side until it is put up.
  16(p){
    const lying=group(p,-.2,.03,0)
    lying.rotation.x=-PI/2
    lying.scale.setScalar(1.15)
    cock(group(lying,.19,-.55,0))
    cyl(p,timber,-.19,.024,0,.02,.36,.024,12).rotation.z=PI/2
    cyl(p,brass,-.14,.03,0,.01,.3,.01,8).rotation.x=PI/2
    for(const s of [-1,1])ball(p,brass,-.14,.03,s*.15,.024)
    ball(p,brass,-.38,.024,0,.03)
  },
  17(p){weaving(p,.72,.54)},
  18(p){
    sheafOf(p,HAY,'#3f8fd0')
    for(let i=0;i<9;i++)ball(p,i%3?'#f4f1ea':'#eda51e',rand(-.24,.24),.17+rand(0,.03),rand(-.07,.07),.018,.012,.018)
  },
  // A round brass grate with its screws.
  19(p){
    hoop(p,brass,.03,.17,.032)
    hoop(p,'#b98a2c',.02,.19,.012)
    for(let i=-2;i<=2;i++)cyl(p,bright,i*.062,.032,0,.012,2*Math.sqrt(.028-(i*.062)**2),.012,10).rotation.x=PI/2
    cyl(p,steel,0,.024,0,.01,.3,.01,8).rotation.z=PI/2
    for(const a of [PI/4,3*PI/4,5*PI/4,7*PI/4]){ball(p,steel,Math.cos(a)*.17,.064,Math.sin(a)*.17,.02,.01,.02);box(p,ink,Math.cos(a)*.17,.074,Math.sin(a)*.17,.022,.002,.005)}
  },
  21(p){
    plate(p,'#3f7a6c',.54,.36,.06,.015,.028)
    for(let i=-4;i<=4;i++){
      cyl(p,'#7fc0ab',i*.055,.031,0,.016,.29,.016,10).rotation.x=PI/2
      for(const s of [-1,1])ball(p,'#7fc0ab',i*.055,.031,s*.145,.016)
    }
  },
  // A brass spout with its flange and nut.
  23(p){
    cyl(p,'#b98a2c',0,.075,-.1,.07,.025,.07,24).rotation.x=PI/2
    for(const a of [PI/4,3*PI/4,5*PI/4,7*PI/4])ball(p,steel,Math.cos(a)*.052,.075+Math.sin(a)*.052,-.084,.011,.011,.006)
    cord(p,brass,[[0,.075,-.09],[0,.078,.02],[0,.07,.07],[0,.035,.09]],.042)
    cyl(p,'#f6cf6d',0,.076,-.045,.056,.04,.056,6).rotation.x=PI/2
    hoop(p,'#f6cf6d',.035,.042,.012,0,.09)
    ball(p,sky,0,.012,.092,.022,.016,.022)
  },
  // A striped float with an eye on top.
  24(p){
    lathe(p,cream,[[0,0],[.06,.012],[.103,.05],[.118,.1]])
    lathe(p,red,[[.118,.1],[.103,.15],[.06,.19],[.022,.203],[0,.205]])
    hoop(p,blue,.1,.118,.016)
    for(let i=0;i<6;i++){const a=i*PI/3;ball(p,cream,Math.cos(a)*.092,.158,Math.sin(a)*.092,.016,.02,.016)}
    lathe(p,brass,[[0,0],[.02,0],[.012,.02],[.01,.065],[0,.065]],0,.2,0,12)
    ring(p,brass,0,.29,0,.028,.008)
    lathe(p,brass,[[.03,0],[.026,-.022],[0,-.03]],0,.012,0,14)
  },
  // A long hollowed trough bound with iron.
  25(p){
    slab(p,wood,s=>{
      s.moveTo(-.16,.17);s.lineTo(-.14,.07);s.quadraticCurveTo(-.11,0,0,0);s.quadraticCurveTo(.11,0,.14,.07);s.lineTo(.16,.17)
      s.lineTo(.12,.17);s.quadraticCurveTo(.1,.05,0,.045);s.quadraticCurveTo(-.1,.05,-.12,.17)
    },0,0,0,1.08)
    for(const z of [-.555,.555])slab(p,timber,s=>{
      s.moveTo(-.17,.18);s.lineTo(-.15,.06);s.quadraticCurveTo(-.11,-.005,0,-.005);s.quadraticCurveTo(.11,-.005,.15,.06);s.lineTo(.17,.18)
    },0,0,z,.045)
    for(const z of [-.34,.34])cord(p,'#6d747a',[[-.165,.172,z],[-.146,.07,z],[-.09,.012,z],[0,-.002,z],[.09,.012,z],[.146,.07,z],[.165,.172,z]],.013)
    for(const s of [-1,1])cyl(p,pale,s*.14,.172,0,.022,1.1,.022,10).rotation.x=PI/2
  },
  26(p){
    cord(p,steel,[[-.15,.022,-.15],[.15,.022,-.15],[.155,.022,0],[.15,.022,.15],[-.15,.022,.15],[-.155,.022,0]],.016,true)
    for(let i=0;i<5;i++)cyl(p,bright,-.1+i*.05,.022,0,.009,.3,.009,8).rotation.x=PI/2
    cyl(p,bright,0,.022,0,.009,.3,.009,8).rotation.z=PI/2
  },
  // An enamel basin with a blue rim.
  27(p){
    vessel(p,'#e8f1f3',blue,.3,.2)
    for(let i=0;i<8;i++){const a=i*PI/4;for(let k=0;k<5;k++){const b=a+Math.cos(k*1.26)*.055,y=.115+Math.sin(k*1.26)*.017;ball(p,blue,Math.cos(b)*.288,y,Math.sin(b)*.288,.014)}}
  },
  // A glazed jug full of water.
  28(p){
    lathe(p,'#e8f1f3',[[0,0],[.095,0],[.135,.06],[.15,.16],[.115,.26],[.082,.31],[.09,.4],[.104,.42],[.086,.41],[.072,.33],[0,.32]])
    lathe(p,sky,[[0,.36],[.074,.36]])
    for(const y of [.055,.265])hoop(p,blue,y,y<.1?.135:.116,.012)
    hoop(p,blue,.42,.094,.01)
    cord(p,blue,[[.085,.37,0],[.17,.35,0],[.2,.25,0],[.14,.13,0]],.022)
    flat(p,'#e8f1f3',[[-.08,-.035],[-.155,0],[-.08,.035]],.412,.018)
    for(let k=0;k<6;k++)ball(p,blue,Math.cos(k*PI/3)*.03,.165+Math.sin(k*PI/3)*.03,.148,.017,.017,.006)
    ball(p,brass,0,.165,.152,.014,.014,.008)
  },
  // A wire basket with two hooks.
  29(p){
    hoop(p,brass,.2,.19,.016)
    hoop(p,steel,.105,.178,.008)
    hoop(p,steel,.012,.13,.011)
    for(let i=0;i<14;i++){const a=i/14*PI*2,c=Math.cos(a),s=Math.sin(a);cord(p,bright,[[c*.19,.2,s*.19],[c*.18,.1,s*.18],[c*.13,.012,s*.13],[0,.008,0]],.007)}
    for(const s of [-1,1])cord(p,brass,[[s*.19,.2,0],[s*.19,.27,0],[s*.16,.29,0],[s*.14,.26,0]],.012)
  },
  30:clover,
  // A toy sailing boat: a red hull with a white strake, a deck, two sails and a pennant.
  31(p){
    const hull=(k,back)=>[[.28*k,0],[.18*k,.085*k],[.05,.11*k],[-back,.095*k],[-back,-.095*k],[.05,-.11*k],[.18*k,-.085*k]]
    flat(p,deepred,hull(.72,.15),.02,.04)
    flat(p,red,hull(.9,.18),.058,.042)
    flat(p,cream,hull(1,.2),.092,.028)
    flat(p,pale,hull(.86,.17),.11,.012)
    for(let i=-3;i<=3;i++)box(p,timber,.02,.117,i*.024,.3,.002,.004)
    for(const x of [-.09,0,.09])for(const s of [-1,1]){ring(p,brass,x,.062,s*.096,.017,.006);ball(p,sky,x,.062,s*.094,.012,.012,.006)}
    cyl(p,timber,.02,.27,0,.009,.33,.013,10)
    cyl(p,timber,-.07,.155,0,.007,.19,.007,8).rotation.z=PI/2
    slab(p,cream,s=>{s.moveTo(.008,.165);s.quadraticCurveTo(-.02,.31,.005,.42);s.quadraticCurveTo(-.09,.29,-.16,.17);s.quadraticCurveTo(-.08,.15,.008,.165)},0,0,0,.014)
    slab(p,'#ffd35a',s=>{s.moveTo(.035,.16);s.lineTo(.033,.37);s.quadraticCurveTo(.13,.25,.23,.145);s.quadraticCurveTo(.12,.175,.035,.16)},0,0,0,.012)
    cord(p,rope,[[.02,.43,0],[.14,.27,0],[.27,.11,0]],.003)
    slab(p,red,s=>{s.moveTo(.025,.445);s.lineTo(-.085,.425);s.lineTo(.025,.4)},0,0,0,.01)
    ball(p,brass,.02,.447,0,.016)
    box(p,pale,-.13,.135,0,.07,.04,.08,.012)
    box(p,timber,-.215,.055,0,.03,.09,.016,.006)
  },
  // A carved goose head on a short neck.
  32(p){
    lathe(p,pale,[[0,0],[.095,0],[.095,.03],[.062,.05],[.05,.13],[.055,.21],[.04,.24],[0,.245]])
    hoop(p,timber,.038,.082,.015)
    ball(p,pale,.03,.255,0,.1,.085,.075)
    flat(p,'#e8842b',[[.09,-.05],[.2,-.022],[.215,0],[.2,.022],[.09,.05]],.232,.036)
    flat(p,'#c96a1c',[[.095,-.035],[.19,-.012],[.19,.012],[.095,.035]],.208,.012)
    for(const s of [-1,1]){
      ball(p,cream,.072,.278,s*.062,.019,.019,.008)
      ball(p,ink,.077,.278,s*.069,.011)
      ball(p,'#a95416',.14,.252,s*.018,.01,.005,.006)
      for(let k=0;k<3;k++)cord(p,timber,[[-.02-k*.02,.29-k*.02,s*.068],[.01-k*.02,.24-k*.02,s*.074]],.004)
    }
    for(let i=0;i<10;i++){const a=i*PI/5;box(p,timber,Math.cos(a)*.056,.09,Math.sin(a)*.056,.006,.06,.006)}
  },
  // Folded until it is laid.
  33(p){
    plate(p,'#eadfc6',.64,.46,.04,.028,.05)
    plate(group(p,.02,0,-.02),cream,.56,.4,.04,.07,.036)
    for(const z of [-.12,.1])box(p,'#8fa977',.02,.09,z,.54,.006,.035)
    for(const x of [-.17,.2])box(p,'#c96a5a',x,.091,-.02,.02,.006,.39)
    for(let i=0;i<14;i++)cord(p,'#eadfc6',[[-.32,.028,-.2+i*.031],[-.37,.008,-.2+i*.031+rand(-.01,.01)]],.006)
  },
  34:p=>wreath(p,.27),
  // Shavings pressed into a paper-bound block.
  35(p){
    box(p,'#e8bd80',0,.16,0,.54,.3,.4,.07)
    for(const s of [-1,1]){box(p,'#c9a878',s*.14,.16,0,.035,.315,.415,.012);cord(p,timber,[[s*.14,.32,.02],[s*.165,.345,.06],[s*.19,.325,.11]],.007)}
    box(p,cream,0,.17,.203,.18,.13,.008,.003)
    for(let i=0;i<3;i++)ring(p,'#c98a48',-.04+i*.04,.17,.21,.02,.006)
    curls(p,34,.23,.16,.31,.345)
  },
  36:p=>cork(p,.95,.24),
  // A tall green hopper with a window on the grain and a trough at its foot.
  38(p){
    box(p,green,0,.27,-.03,.34,.4,.25,.05)
    box(p,deepgreen,0,.475,-.03,.37,.025,.28,.01)
    plate(p,deepgreen,.46,.42,.08,.025,.048)
    for(const s of [-1,1])box(p,deepgreen,s*.215,.08,.06,.035,.08,.24,.012)
    box(p,deepgreen,0,.075,.195,.44,.07,.035,.012)
    for(let i=0;i<60;i++)ball(p,STRAW[i%4],rand(-.18,.18),.06+rand(0,.018),rand(.11,.17),.017,.011,.013)
    box(p,brass,0,.3,.095,.17,.17,.012,.02)
    box(p,'#5a3c28',0,.3,.102,.135,.135,.004,.015)
    for(let i=0;i<46;i++)ball(p,STRAW[i%4],rand(-.055,.055),rand(.24,.32),.106,.013,.011,.006)
    for(const x of [-.14,.14])for(const y of [.12,.43])ball(p,bright,x,y,.097,.012)
  },
  39(p){
    plate(p,deepgreen,.4,.32,.07,.035,.055)
    plate(p,green,.3,.22,.06,.076,.034)
    for(const x of [-.07,.07])lathe(p,brass,[[0,0],[.016,0],[.012,.04],[0,.04]],x,.09,0,12)
    cord(p,brass,[[-.075,.125,0],[-.04,.155,0],[.04,.155,0],[.075,.125,0]],.018)
  },
  40(p){
    for(const x of [-.2,.2]){
      vessel(p,'#7ea7b8',cream,.175,.095,x)
      lathe(p,sky,[[0,.064],[.152,.064]],x)
      for(const r of [.05,.095])hoop(p,'#a5ddf0',.066,r,.004,x+.02,.01)
    }
    box(p,steel,0,.055,0,.09,.045,.08,.016)
    cord(p,brass,[[-.04,.075,0],[-.02,.135,0],[.02,.135,0],[.04,.075,0]],.012)
  },
  41(p){
    lathe(p,'#eef2f4',[[0,0],[.155,0],[.178,.035],[.178,.36],[.15,.405],[0,.41]])
    for(const y of [.075,.34])hoop(p,steel,y,.18,.013)
    lathe(p,green,[[0,.4],[.13,.4],[.125,.445],[.05,.47],[0,.47]])
    cord(p,green,[[-.07,.45,0],[-.045,.515,0],[.045,.515,0],[.07,.45,0]],.018)
    box(p,sky,.03,.22,.177,.028,.19,.006,.003)
    for(let i=0;i<4;i++)box(p,steel,.062,.15+i*.045,.171,.022,.006,.004)
    cyl(p,brass,-.06,.08,.19,.022,.06,.022,12).rotation.x=PI/2
    box(p,red,-.06,.112,.21,.06,.016,.02,.006)
  },
  // A two-pronged fork on a short shaft, lying flat.
  42(p){
    cyl(p,timber,-.19,.035,0,.03,.34,.03,14).rotation.z=PI/2
    for(const x of [-.32,-.29,-.26])ring(p,dark,x,.035,0,.031,.006).rotation.y=PI/2
    ball(p,brass,-.365,.035,0,.036)
    cyl(p,brass,-.015,.035,0,.038,.05,.038,14).rotation.z=PI/2
    for(const s of [-1,1])cord(p,bright,[[0,.035,0],[.05,.035,s*.11],[.14,.035,s*.15],[.33,.035,s*.14]],.018)
  },
  // A head of cabbage in its loose outer leaves, each with a pale rib and a frilled rim.
  43(p){
    ball(p,'#c9e29a',0,.17,0,.135,.14,.135)
    for(let i=0;i<4;i++){
      const a=i*PI/2+.4
      solid(p,new T.SphereGeometry(.146,14,10,a,1.5,PI*.2,PI*.66),i%2?'#aed581':'#bfe093',0,.172,0)
    }
    for(let i=0;i<5;i++){
      const leaf=group(p,0,.03,0)
      leaf.rotation.y=i*PI*2/5
      const blade=group(leaf,0,0,.07)
      blade.rotation.x=.72
      ball(blade,i%2?'#6fa648':'#82b957',0,.13,.02,.135,.15,.028)
      cord(blade,'#dcefb4',[[0,0,.05],[0,.12,.052],[0,.25,.04]],.008)
      for(const s of [-1,1])cord(blade,'#dcefb4',[[0,.09,.05],[s*.06,.15,.046],[s*.095,.21,.03]],.004)
      cord(blade,'#94c768',Array.from({length:13},(_,k)=>{const b=k/12*PI;return [Math.cos(b)*.138,.13+Math.sin(b)*.152,.02+(k%2)*.022]}),.011)
    }
  },
  44(p){
    for(let i=0;i<9;i++){const z=(i-4)*.022;ear(p,[-.27,.035+rand(0,.03),z*.4],[.24+rand(-.03,.04),.04+rand(0,.05),z*1.6])}
    cord(p,red,Array.from({length:10},(_,i)=>{const a=i/10*PI*2;return [-.14,.055+Math.sin(a)*.04,Math.cos(a)*.065]}),.012,true)
  },
  // A lick stone on a cord.
  45(p){
    const rock=solid(p,new T.DodecahedronGeometry(1,0),'#d3c0cd',0,.07,0)
    rock.scale.set(.18,.09,.14)
    for(const [x,z,s,c] of [[.1,.06,.05,'#e8dbe4'],[-.11,-.05,.045,'#b59cae'],[.04,-.09,.035,'#e8dbe4']])solid(p,new T.DodecahedronGeometry(s,0),c,x,.04,z)
    for(let i=0;i<12;i++)ball(p,'#fbf4f8',rand(-.1,.1),.14+rand(0,.015),rand(-.07,.07),.01,.006,.01)
    cord(p,rope,[[-.03,.15,0],[-.12,.19,.04],[-.2,.08,.08],[-.22,.012,.02]],.01)
  },
  // Folded cloth until it hangs.
  46(p){
    plate(p,red,.46,.23,.04,.032,.055)
    for(let i=0;i<4;i++)box(p,cream,-.15+i*.1,.062,0,.035,.006,.22)
    plate(group(p,.02,0,0),deepred,.42,.19,.03,.078,.034)
    for(let i=0;i<5;i++)ring(p,brass,-.14+i*.07,.103,-.06,.024,.007).rotation.x=PI/2
  },
  // A wire ball packed with seed, on its hook.
  47(p){
    ball(p,'#c98a2c',0,.14,0,.105)
    for(let i=0;i<90;i++){
      const y=1-2*(i+.5)/90,r=Math.sqrt(1-y*y),a=i*2.4
      ball(p,['#e8b54a','#f6d573','#5a4a3a'][i%3],Math.cos(a)*r*.108,.14+y*.108,Math.sin(a)*r*.108,.02)
    }
    for(const [a,b] of [[0,0],[PI/2,0],[0,PI/2],[PI/4,0],[-PI/4,0]])ring(p,steel,0,.14,0,.132,.008).rotation.set(b,a,0)
    cord(p,steel,[[0,.27,0],[0,.31,0],[.03,.34,0],[.055,.31,0]],.009)
    ball(p,brass,0,.275,0,.022,.016,.022)
  },
  48(p){
    lathe(p,wood,[[0,0],[.17,0],[.178,.022],[.16,.048],[.14,.038],[.125,.052],[0,.052]])
    hoop(p,timber,.048,.152,.008)
    const half=[[0,-.11],[.03,-.075],[.022,-.055],[.07,-.035],[.048,-.012],[.085,.018],[.045,.035],[.055,.068],[.018,.07],[0,.1]]
    flat(p,green,[...half,...half.slice(1,-1).reverse().map(([x,z])=>[-x,z])],.062,.018)
    cord(p,'#dcefb4',[[0,.074,-.1],[0,.074,.11]],.005)
    for(const s of [-1,1]){ball(p,brass,s*.085,.068,.075,.022,.018,.03);ball(p,timber,s*.085,.075,.052,.025,.016,.014)}
  },
  49:p=>bag(p,sack,'#b8955c',wheat),
  50:p=>bag(p,'#d2ac6e','#ab8550',cobMark),
  51:p=>bag(p,'#e3d3a4','#bfae7e',oats),
  52:p=>jar(p,'#6b5846','#2f2a26','#d2523f'),
  53:p=>jar(p,'#f4f1ea','#d9d4c8','#6cc3e8'),
  // A slatted box of dried herbs.
  54(p){
    box(p,dark,0,.02,0,.4,.04,.28,.012)
    for(const x of [-.19,.19])for(const z of [-.13,.13])box(p,timber,x,.085,z,.035,.17,.035,.008)
    for(const y of [.06,.135]){
      for(const s of [-1,1]){plank(p,wood,0,y,s*.14,.42,.05,.018);box(p,wood,s*.2,y,0,.018,.05,.26,.006)}
    }
    for(const [x,c,tip] of [[-.12,'#6f8f4a','#b08ac4'],[0,'#8fa85c','#e8b54a'],[.12,'#9a8a52','#f4f1ea']]){
      for(let i=0;i<12;i++){
        const dx=rand(-.045,.045),end=[x+dx,.19+rand(0,.05),-.1+rand(-.03,.03)]
        cord(p,c,[[x+dx*.2,.08,.1],[x+dx*.5,.15,.02],end],.007)
        ball(p,tip,...end,.016,.014,.022)
      }
      cord(p,red,[[x-.04,.15,.05],[x,.185,.045],[x+.04,.15,.05]],.008)
    }
  },
  55(p){
    box(p,'#d9a93f',0,.21,0,.82,.41,.5,.07)
    for(let i=0;i<70;i++)stem(p,STRAW[i%4],rand(-.34,.34),.42+rand(0,.008),rand(-.21,.21),rand(.12,.22),rand(-.3,.3),.15)
    for(let i=0;i<50;i++)stem(p,STRAW[i%4],rand(-.34,.34),rand(.04,.38),.252,rand(.12,.2),rand(-.12,.12),.02)
    for(const s of [-1,1])box(p,'#b5653a',s*.2,.21,0,.028,.445,.53,.01)
  },
  // A roll of sacking with its loose end.
  56(p){
    cyl(p,'#c2a472',0,.11,0,.11,.46,.11,28).rotation.z=PI/2
    for(const s of [-1,1])cord(p,'#8a7248',Array.from({length:30},(_,i)=>{
      const a=i*.62,r=.012+i*.0033
      return [s*.234,.11+Math.sin(a)*r,Math.cos(a)*r]
    }),.008)
    for(const x of [-.12,.12])ring(p,'#a5603a',x,.11,0,.114,.011).rotation.y=PI/2
    plate(group(p,0,0,.13),'#c2a472',.44,.1,.02,.012,.016)
    box(p,'#a98a58',.03,.217,.015,.11,.006,.08,.002)
    for(let i=0;i<4;i++)for(const z of [-.03,.06])box(p,cream,-.012+i*.028,.222,z,.014,.003,.004)
  },
  57(p){
    ball(p,rope,0,.1,0,.098,.09,.098)
    for(let i=0;i<16;i++)ring(p,i%2?'#d9bd8c':'#a98457',0,.1,0,.098,.009).rotation.set(rand(0,PI),rand(0,PI),0)
    cord(p,'#d9bd8c',[[.08,.06,.05],[.16,.015,.06],[.19,.012,-.02],[.14,.012,-.09]],.009)
    cyl(p,timber,0,.195,0,.02,.04,.02,10)
  },
  58(p){
    for(let i=0;i<4;i++)carton(p,.022+i*.058,i%2?'#b9b3a4':'#cfc9b8')
    box(p,'#eda51e',0,.245,0,.14,.006,.1,.003)
    ball(p,cream,0,.25,0,.028,.006,.036)
  },
  59(p){
    for(let i=0;i<5;i++){
      const g=group(p,rand(-.014,.014),i*.015,rand(-.014,.014))
      g.rotation.y=rand(-.15,.15)
      flat(g,i%2?'#f6ead0':cream,[[-.075,-.07],[-.04,-.11],[.04,-.11],[.075,-.07],[.075,.11],[-.075,.11]],.008,.012)
      hoop(g,brass,.016,.013,.004,0,-.075)
    }
    for(let i=0;i<3;i++)box(p,i?timber:blue,0,.077,-.025+i*.042,i?.1:.12,.002,i?.008:.018)
    cord(p,red,[[0,.078,-.075],[.06,.085,-.13],[.11,.02,-.1],[.1,.012,-.02]],.007)
  },
  // A stamp with a turned handle and a feather cut on its face.
  60(p){
    box(p,ink,0,.008,0,.14,.016,.14,.004)
    box(p,timber,0,.042,0,.15,.055,.15,.018)
    lathe(p,wood,[[0,0],[.055,0],[.028,.035],[.026,.07],[.052,.105],[.05,.13],[0,.145]],0,.068,0,22)
    hoop(p,brass,.074,.05,.01)
    box(p,cream,0,.042,.077,.09,.035,.004,.002)
    cord(p,blue,[[-.025,.034,.081],[.028,.052,.081]],.004)
    for(let i=0;i<5;i++)box(p,blue,-.016+i*.011,.043+i*.0033,.081,.016,.004,.002).rotation.z=1.15
  },
  // A record book with brass corners and a ribbon.
  61(p){
    for(const y of [.009,.064])plate(p,'#7a4a6a',.31,.41,.02,y,.016)
    box(p,cream,.008,.036,0,.285,.042,.39,.004)
    for(let i=0;i<4;i++)box(p,'#d9cfb4',.151,.022+i*.01,0,.002,.002,.38)
    cyl(p,'#66395a',-.152,.036,0,.036,.41,.036,16).rotation.x=PI/2
    for(const z of [-.14,.14])ring(p,brass,-.152,.036,z,.037,.006)
    for(const x of [-.12,.12])for(const z of [-.17,.17])box(p,brass,x,.074,z,.045,.006,.045,.002)
    lathe(p,cream,[[0,0],[.05,0],[.042,.008],[0,.012]],.005,.072,0,20).scale.z=1.35
    hoop(p,brass,.076,.062,.007,.005).scale.y=1.3
    cord(p,red,[[.04,.05,.19],[.055,.012,.23],[.05,.008,.28]],.011)
  },
  // Sand in a glass between two turned boards.
  62(p){
    for(const y of [0,.305])lathe(p,timber,[[0,0],[.108,0],[.12,.018],[.108,.038],[0,.038]],0,y,0,24)
    lathe(p,glass,[[.075,.04],[.082,.08],[.07,.115],[.012,.165]])
    lathe(p,glass,[[.012,.178],[.07,.228],[.082,.263],[.075,.305]])
    lathe(p,'#e8b54a',[[0,.04],[.079,.045],[.083,.075],[.05,.095],[0,.11]])
    lathe(p,'#e8b54a',[[0,.178],[.02,.186],[.05,.212],[0,.212]])
    hoop(p,brass,.172,.016,.009)
    cyl(p,'#e8b54a',0,.14,0,.004,.07,.004,6)
    for(const a of [.5,2.6,4.7]){
      const x=Math.cos(a)*.096,z=Math.sin(a)*.096
      lathe(p,wood,[[.012,0],[.018,.03],[.009,.07],[.009,.2],[.018,.24],[.012,.27]],x,.038,z,10)
    }
  },
  63(p){
    for(const x of [-.11,.11])boot(p,x)
  },
  // The apron lies folded, its pocket up and its straps across.
  64(p){
    plate(p,'#d3bd92',.42,.34,.05,.035,.06)
    plate(group(p,0,0,.04),'#b89c6e',.24,.17,.035,.072,.018)
    for(let i=0;i<8;i++)box(p,cream,-.09+i*.026,.083,-.028,.014,.003,.004)
    for(const s of [-1,1])cord(p,timber,[[s*.14,.07,-.14],[s*.1,.085,-.08],[s*.02,.075,-.1],[s*.06,.07,-.155]],.012)
    cyl(p,wood,.04,.095,.03,.012,.15,.012,8).rotation.z=PI/2-.4
  }
}

// The cock of the weathervane: his outline from the side, comb, beak and eyes.
function cock(p){
  slab(p,red,o=>{
    o.moveTo(-.06,.45);o.quadraticCurveTo(-.2,.46,-.19,.62);o.quadraticCurveTo(-.14,.54,-.1,.57);o.quadraticCurveTo(-.13,.64,-.08,.66)
    o.quadraticCurveTo(-.06,.56,.02,.55);o.quadraticCurveTo(.05,.62,.07,.64);o.quadraticCurveTo(.14,.66,.13,.59);o.lineTo(.17,.57)
    o.lineTo(.12,.54);o.quadraticCurveTo(.14,.46,.04,.45)
  },0,0,0,.035)
  for(const [x,y] of [[.075,.652],[.1,.665],[.125,.655]])ball(p,deepred,x,y,0,.018)
  ball(p,brass,.165,.573,0,.032,.014,.02)
  for(const s of [-1,1])ball(p,ink,.1,.6,s*.024,.01)
  for(let i=0;i<3;i++)cord(p,cream,[[-.02-i*.03,.49+i*.018,.022],[-.09-i*.03,.52+i*.022,.022]],.006)
}

// A woven oval mat with a braided edge.
function weaving(p,w,d){
  plate(p,'#b98648',w*.9,d*.9,Math.min(w,d)*.32,.014,.022)
  for(let k=0;k<5;k++){
    const s=.82-k*.17
    cord(p,k%2?'#dcb275':'#c29256',oval(w/2*s,d/2*s,.03,40,.008,13,k),.019,true)
  }
  for(let i=0;i<8;i++){const a=i*PI/8;cord(p,'#a87438',[[-Math.cos(a)*w*.44,.036,-Math.sin(a)*d*.44],[0,.044,0],[Math.cos(a)*w*.44,.036,Math.sin(a)*d*.44]],.008)}
  for(const phase of [0,PI])cord(p,'#a87438',oval(w/2*.98,d/2*.98,.04,56,.016,19,phase),.018,true)
}

// What a thing turns into once it is in place.
export const placed={
  // Untied and spread, with a round hollow in the middle.
  2:p=>nestOf(p,STRAW,190,.2,.46),
  // Poured out.
  9(p){
    ball(p,'#f0dfb0',0,0,0,.24,.07,.3)
    for(let i=0;i<70;i++)ball(p,['#e4d3a8','#d9c492','#f6e8c0'][i%3],rand(-.25,.25),.03+rand(0,.025),rand(-.32,.32),.022,.014,.022)
    for(const r of [.08,.14])hoop(p,'#e4d3a8',.066-r*.12,r,.008,.02,.03)
  },
  // Crumbled.
  10(p){
    for(let i=0;i<80;i++){
      const s=solid(p,new T.DodecahedronGeometry(rand(.022,.045),0),['#a9a49c','#bdb8b0','#8f8a82'][i%3],rand(-.24,.24),rand(.01,.06),rand(-.3,.3))
      s.rotation.set(rand(0,PI),rand(0,PI),0)
    }
  },
  // Hung on its two ropes.
  13(p){
    plank(p,pale,0,0,0,.52,.06,.17)
    for(const x of [-.21,.21]){
      cord(p,rope,[[x,.03,0],[x*1.04,.33,0],[x,.62,0]],.015)
      for(const y of [.045,.64])hoop(p,brass,y,.03,.009,x)
      ball(p,rope,x,-.045,0,.028)
    }
  },
  14(p){
    cord(p,rope,[[0,.01,0],[.01,-.1,0],[0,-.2,0]],.011)
    ball(p,'#f4c95c',0,-.37,0,.062,.18,.062)
    for(let i=0;i<13;i++)for(let k=0;k<11;k++){
      const y=-.53+i*.027,a=k/11*PI*2+i*.3,w=.066*Math.sqrt(Math.max(.1,1-((y+.37)/.19)**2))
      ball(p,(i+k)%5?'#ffc13b':'#eda51e',Math.sin(a)*w,y,Math.cos(a)*w,.019,.017,.019)
    }
    for(const s of [-1,1]){
      slab(p,'#8fb955',o=>{o.moveTo(0,-.19);o.quadraticCurveTo(s*.13,-.25,s*.11,-.42);o.quadraticCurveTo(s*.05,-.3,0,-.23)},0,0,0,.02)
    }
  },
  // Upright on its pole: the arrows of the wind under a crowing cock.
  16(p){
    cyl(p,timber,0,.18,0,.02,.44,.026,12)
    for(const [x,z] of [[1,0],[0,1]]){
      cyl(p,brass,0,.3,0,.01,.34,.01,8).rotation.set(z?PI/2:0,0,x?PI/2:0)
      for(const s of [-1,1])ball(p,brass,x*s*.17,.3,z*s*.17,.022)
    }
    cyl(p,brass,0,.4,0,.012,.1,.012,8)
    cock(p)
  },
  17:p=>weaving(p,1.3,.92),
  18:p=>nestOf(p,HAY,200,.22,.5),
  28(p){
    cyl(p,'#5cc4e6',0,-.075,0,.25,.012,.25,32)
    for(const r of [.09,.17])hoop(p,'#a5ddf0',-.066,r,.005,-.02,.02)
    // The empty jug goes into its holder.
    const jug=group(p,.55,-.2,.12)
    lathe(jug,'#e8f1f3',[[0,0],[.095,0],[.135,.06],[.15,.16],[.115,.26],[.082,.31],[.09,.4],[.104,.42],[.086,.41]])
    hoop(jug,blue,.055,.135,.012);hoop(jug,blue,.265,.116,.012)
    cord(jug,blue,[[.085,.37,0],[.17,.35,0],[.2,.25,0],[.14,.13,0]],.022)
  },
  // Hung, open to the front, with its back on the partition.
  29(p){
    for(const x of [-.06,.07])cyl(p,brass,x,.06,0,.014,.6,.014,10).rotation.x=PI/2
    for(const z of [-.29,.29])cyl(p,brass,0,.06,z,.014,.14,.014,10).rotation.z=PI/2
    for(let i=0;i<9;i++){const z=-.28+i*.07;cord(p,bright,[[.07,.06,z],[.085,-.06,z],[.05,-.15,z],[-.06,-.165,z]],.008)}
    for(const x of [-.06,.02])cyl(p,steel,x,-.165,0,.008,.6,.008,8).rotation.x=PI/2
    for(const z of [-.25,.25])cord(p,brass,[[-.06,.06,z],[-.1,.11,z],[-.14,.08,z]],.012)
  },
  30(p){
    clover(group(p,.01,-.14,-.12))
    clover(group(p,.01,-.14,.12))
  },
  33(p){
    plate(p,'#eadfc6',1.55,1.1,.1,.012,.026)
    for(const s of [-1,1]){
      box(p,'#8fa977',0,.027,s*.45,1.45,.006,.05)
      box(p,'#8fa977',s*.66,.027,0,.05,.006,.98)
      box(p,'#c96a5a',0,.028,s*.39,1.32,.006,.018)
    }
    for(let i=0;i<30;i++)for(const s of [-1,1])cord(p,'#eadfc6',[[s*.77,.012,-.48+i*.033],[s*.83,.006,-.48+i*.033+rand(-.012,.012)]],.007)
  },
  34:p=>wreath(p,.4),
  // Shavings let loose in the frame.
  35(p){curls(p,150,.64,.35,.015,.085)},
  36:p=>cork(p,1.7,.36),
  // Upright in its socket, prongs up.
  42(p){
    lathe(p,timber,[[0,0],[.028,0],[.032,.26],[.028,.28]],0,0,0,14)
    cyl(p,brass,0,.285,0,.038,.05,.038,14)
    for(const s of [-1,1])cord(p,bright,[[0,.29,0],[s*.11,.33,0],[s*.15,.43,0],[s*.14,.62,0]],.018)
  },
  // The ears fan out of their holder on the wall.
  44(p){
    for(let i=0;i<9;i++){const t=i/8-.5;ear(p,[-.08,0,t*.1],[-.14-rand(0,.04),.4+rand(-.04,.04),t*.48])}
    cord(p,red,[[-.09,.09,-.07],[-.12,.095,0],[-.09,.09,.07]],.016)
  },
  46(p){drape(group(p,0,0,0))},
  47(p){
    ball(p,'#c98a2c',0,0,0,.105)
    for(let i=0;i<90;i++){
      const y=1-2*(i+.5)/90,r=Math.sqrt(1-y*y),a=i*2.4
      ball(p,['#e8b54a','#f6d573','#5a4a3a'][i%3],Math.cos(a)*r*.108,y*.108,Math.sin(a)*r*.108,.02)
    }
    for(const [a,b] of [[0,0],[PI/2,0],[0,PI/2],[PI/4,0],[-PI/4,0]])ring(p,steel,0,0,0,.132,.008).rotation.set(b,a,0)
    for(let i=0;i<4;i++)ring(p,steel,0,.155+i*.028,0,.018,.005).rotation.y=i%2*PI/2
  },
  // Facing the yard.
  48(p){
    const face=group(p,0,0,0)
    face.rotation.x=PI/2
    models[48](face)
  },
  // Hung by its neck strap.
  64(p){
    for(const s of [-1,1])cord(p,timber,[[0,.005,0],[s*.06,-.08,.005],[s*.105,-.2,.008]],.011)
    slab(p,'#d3bd92',o=>{
      o.moveTo(-.12,-.18);o.lineTo(.12,-.18);o.quadraticCurveTo(.12,-.36,.22,-.39);o.lineTo(.22,-.74)
      o.quadraticCurveTo(0,-.8,-.22,-.74);o.lineTo(-.22,-.39);o.quadraticCurveTo(-.12,-.36,-.12,-.18)
    },0,0,0,.024)
    box(p,timber,0,-.39,.016,.34,.028,.01,.004)
    for(const s of [-1,1])cord(p,timber,[[s*.17,-.39,.01],[s*.25,-.46,.02],[s*.27,-.57,.01]],.011)
    slab(p,'#b89c6e',o=>{o.moveTo(-.13,-.52);o.lineTo(.13,-.52);o.lineTo(.13,-.65);o.quadraticCurveTo(0,-.7,-.13,-.65)},0,0,.022,.012)
    for(let i=0;i<9;i++)box(p,cream,-.108+i*.027,-.535,.031,.015,.004,.002)
    box(p,pale,.04,-.5,.03,.022,.09,.012,.006).rotation.z=-.25
  }
}
