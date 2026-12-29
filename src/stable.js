// The stable: two stalls with a paddock behind them, a tack room and an aisle, seen from the front left.
import * as T from 'three'
import {group,box,cyl,ball,ring,label,shadow,plane,texture,types,add,PI} from './models.js'
import {bake} from './yard.js'
import {createHorse,coats} from './horse.js'
import {stableGroups,stableVisual,stableRing} from './stableItems.js'
import {buildWork,inBarrowWay} from './stableWork.js'
import {buildEnd} from './stableEnd.js'

const red=['#b9563f','#c2614a','#b04f3a','#bb5a44'],oak=['#d9a767','#cf9b5b','#e0b074'],light=['#ecd2a2','#e4c893','#f0d9ae']
const timber='#8a5a36',shade='#6b4128',cut='#f3dcae',iron='#454b50',brass='#e6ae3c',steel='#98a4aa'
const stones=['#a8a29a','#8f8a84','#bbb4a8','#9c968e']
// Half the floor, the walls between the rooms and the middles of the two stalls.
const X=7.8,Z=5.2,TACK=2.6,STALLS=[-5.2,0],LOW=1.2,HIGH=2.5
// Where a horse stands in its stall and in its paddock.
const IN=-2.6,OUT=-6.8
// The meal at the end: where a horse stands for it, how it gets back to the middle without touching anything,
// then its sound, how often it is heard and when it is not.
const MEALS=[
  {at:[-5,-2.547],back:[],act:'eat',sound:'chew',every:1.48,silent:t=>t%5<1.4},
  {at:[-.65,-3.43],back:[[.1,-3.45],[-.226,-2.93]],act:'drink',sound:'drink',every:1.05,silent:t=>t<1.5||t%9>7}
]

let seed=31
const rand=(a=0,b=1)=>{seed=seed*16807%2147483647;return a+(b-a)*seed/2147483647}

// Loose things keep to the aisle and the tack room: clear of the way out, of the furniture and of the floor hidden by the partition.
export const stableFits=(x,z,r)=>x>-6.5+r&&x<6.6-r&&z<3.1-r&&!inBarrowWay(x,z,r)&&
  (z>.3+r||x>TACK+.2+r&&z>-3.9+r&&(x>4+r||z>-1.26*(x-TACK)+r))

// Upright boards along local x, standing on `y`.
function boards(p,colors,x,y,z,length,h,turn=0,d=.1){
  const g=group(p,x,y,z),n=Math.round(length/.34),step=length/n
  g.rotation.y=turn
  box(g,shade,0,h/2,0,length,h-.02,d*.6)
  for(let i=0;i<n;i++)box(g,colors[i*5%colors.length],(i-(n-1)/2)*step,h/2,0,step-.022,h,d,.012)
  return g
}
// A course of rough blocks along local x.
function stonework(p,x,y,z,length,turn,rows=2,h=.25,d=.2){
  const g=group(p,x,y,z)
  g.rotation.y=turn
  for(let r=0;r<rows;r++){
    const n=Math.round(length/.62),step=length/n
    for(let i=0;i<=n;i++){
      const a=Math.max(0,(i-r%2*.5)*step),b=Math.min(length,(i+1-r%2*.5)*step)
      if(b-a>.05)box(g,stones[(i*3+r*2)%4],(a+b)/2-length/2,(r+.5)*h,0,b-a-.025,h-.025,d,.03)
    }
  }
}
// A sawn end: pale wood with year rings, facing local +z.
function sawn(p,x,y,z,size,turn=0){
  const g=group(p,x,y,z)
  g.rotation.y=turn
  box(g,cut,0,0,0,size,size,.03,.01)
  for(const r of [.18,.33])ring(g,'#c99a5e',0,0,.012,size*r,.008)
}

function underlay(scene){
  const map=texture(768,640,c=>{
    c.filter='blur(24px)';c.fillStyle='#76390f59';c.fillRect(76,69,616,506)
    c.filter='blur(8px)';c.fillStyle='#60300f40';c.fillRect(84,69,600,502)
  })
  plane(scene,map,0,-.595,-1.9,2*X+3.2,2*Z+6.9).rotation.x=-PI/2
}
function floors(scene,still){
  const lit=map=>new T.MeshStandardMaterial({map,roughness:.95})
  // Rough grey tiles of the aisle.
  box(scene,lit(texture(1560,520,(c,w,h)=>{
    c.fillStyle='#8d8a84';c.fillRect(0,0,w,h)
    for(let i=0;i<24;i++)for(let j=0;j<8;j++){
      c.fillStyle=['#b9b5ac','#b1ada5','#c1bdb3','#aca8a1'][(i*3+j*5+(i*j)%3)%4]
      c.beginPath();c.roundRect(i*65+1.5,j*65+1.5,62,62,5);c.fill()
    }
    for(let i=0;i<9000;i++){
      c.fillStyle=['#ffffff30','#5f5a5226','#8b857a30'][i%3]
      c.fillRect(rand(0,w),rand(0,h),rand(1,4),rand(1,3))
    }
  })),0,-.05,Z/2,2*X,.1,Z)
  // Dark rubber mats with ribs and seams.
  const rubber=lit(texture(512,512,(c,w,h)=>{
    c.fillStyle='#5d5a57';c.fillRect(0,0,w,h)
    for(let i=0;i<w;i+=13){c.fillStyle=i%26?'#ffffff0d':'#00000016';c.fillRect(i,0,6,h)}
    for(let i=0;i<1500;i++){c.fillStyle=i%2?'#ffffff12':'#0000001c';c.fillRect(rand(0,w),rand(0,h),3,2)}
    c.fillStyle='#3a3836';c.fillRect(0,254,w,4);c.fillRect(254,0,4,h)
  }))
  for(const x of STALLS)box(scene,rubber,x,-.05,-Z/2,Z,.1,Z).castShadow=false
  // Grass, worn to earth where the horses stand.
  box(scene,lit(texture(1560,400,(c,w,h)=>{
    c.fillStyle='#8fbf55';c.fillRect(0,0,w,h)
    c.filter='blur(16px)'
    for(const x of STALLS){
      c.fillStyle='#b9945f';c.beginPath();c.ellipse((x+X)*100,300,150,130,0,0,PI*2);c.fill()
      c.fillRect((x+X)*100-90,300,180,100)
    }
    c.filter='none'
    for(let i=0;i<9000;i++){
      c.fillStyle=['#6f9f3c55','#a9d36a50','#5c8a3444','#d8b67a30'][i%4]
      c.fillRect(rand(0,w),rand(0,h),rand(2,4),rand(4,11))
    }
  })),0,-.05,-Z-2,2*X,.1,4)
  // Boards of the tack room.
  for(let i=0;i<13;i++)box(still,oak[i*5%3],(TACK+X)/2,-.05,-Z+.2+i*.4,Z,.1,.385,.012)
  box(still,'#7d7770',0,-.33,0,2*X+.1,.46,2*Z+.1)
  box(still,'#7d5f43',0,-.33,-Z-2,2*X+.1,.46,4)
  // The stone foot, seen along the front and the left.
  stonework(still,0,-.57,Z+.1,2*X+.4,0)
  stonework(still,-X-.1,-.57,0,2*Z,PI/2)
}

function walls(still){
  // The right wall and the one behind the tack room are whole.
  const mid=(TACK+X)/2
  box(still,shade,X+.17,2,0,.16,4,2*Z)
  box(still,shade,mid+.12,2,-Z-.17,Z+.24,4,.16)
  boards(still,red,X+.05,.5,0,2*Z,3.45,PI/2)
  boards(still,red,mid,.5,-Z-.05,Z,3.45)
  stonework(still,X+.02,0,0,2*Z,PI/2)
  stonework(still,mid,0,-Z-.02,Z,0)
  box(still,cut,X+.12,3.99,-.1,.3,.09,2*Z+.42,.02)
  box(still,cut,mid+.12,3.99,-Z-.12,Z+.34,.09,.3,.02)
  box(still,cut,X+.12,1.97,Z+.02,.32,3.95,.07,.02)
  box(still,cut,TACK-.02,1.97,-Z-.12,.07,3.95,.32,.02)
  // Those nearest to the camera are cut down to the stone foot, with gaps for the gate and the side way out.
  const foot=(x,z,length,turn)=>{
    stonework(still,x,0,z,length,turn,1,.3,.24)
    const cap=box(still,cut,x,.34,z,length+.06,.08,.3,.02)
    cap.rotation.y=turn
  }
  foot(-6.05,Z,3.5,0);foot(3.6,Z,8.4,0)
  foot(-X,-2.35,5.7,PI/2);foot(-X,4.05,2.3,PI/2)
  for(const [x,z] of [[-4.3,Z],[-.6,Z],[-X,.5],[-X,2.9],[-X,Z]]){
    box(still,timber,x,.32,z,.26,.64,.26,.03)
    box(still,cut,x,.65,z,.22,.03,.22,.01)
  }
  // Worn sills of the two gaps.
  box(still,'#c9c6bd',-2.45,-.1,Z+.3,3.4,.16,.5,.04)
  box(still,'#c9c6bd',-X-.3,-.1,1.7,.5,.16,2.1,.04)

  // The frame: posts, the beam over the back doors and the one across the front of the tack room.
  const post=(x,z,h)=>box(still,timber,x,h/2,z,.24,h,.24,.03)
  for(const x of [-X+.02,-2.6,TACK-.02])post(x,-Z,3.75)
  post(TACK,0,3.75)
  for(const x of [-X,-2.6]){post(x,0,HIGH+.1);box(still,cut,x,HIGH+.12,0,.2,.03,.2,.01)}
  box(still,timber,-2.6,3.86,-Z,2*Z+.5,.24,.26,.03)
  box(still,timber,TACK+Z/2,3.86,0,Z+.3,.24,.26,.03)
  sawn(still,-X-.26,3.86,-Z,.22,-PI/2);sawn(still,TACK-.17,3.86,0,.22,-PI/2)
  const brace=(x,z,s)=>{box(still,timber,x+s*.36,3.42,z,.13,.95,.14,.02).rotation.z=-s*PI/4}
  brace(-X,-Z,1);brace(-2.6,-Z,-1);brace(-2.6,-Z,1);brace(TACK,-Z,-1);brace(TACK,0,1)
}

// A sliding leaf 1.2 high with crossed braces; `z` is the side the braces are on.
function leaf(p,colors,w,side){
  boards(p,colors,0,.04,0,w,LOW-.06,0,.07)
  for(const y of [.13,LOW-.1])box(p,timber,0,y,side*.05,w,.13,.05,.012)
  for(const s of [-1,1])box(p,timber,s*(w/2-.07),LOW/2,side*.05,.13,LOW-.12,.05,.012)
  box(p,timber,0,LOW/2,side*.045,.11,Math.hypot(w-.2,LOW-.3),.045,.012).rotation.z=Math.atan2(w-.2,LOW-.3)
}
// Dark bars from (x0,z0) to (x1,z1) above the boards.
function bars(p,x0,z0,x1,z1){
  const length=Math.hypot(x1-x0,z1-z0),n=Math.round(length/.21),turn=x0===x1?PI/2:0
  for(const y of [LOW+.04,HIGH])box(p,iron,(x0+x1)/2,y,(z0+z1)/2,length,.07,.07).rotation.y=turn
  for(let i=1;i<n;i++)cyl(p,iron,x0+(x1-x0)*i/n,(LOW+HIGH)/2,z0+(z1-z0)*i/n,.022,HIGH-LOW,.022,6)
}
function star(c,x,y,r){
  c.beginPath()
  for(let i=0;i<10;i++){
    const a=i*PI/5-PI/2,d=i%2?r*.44:r
    c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
  }
  c.closePath();c.fill()
}
function leafSign(c,x,y,r){
  c.save();c.translate(x,y);c.rotate(.6)
  c.beginPath();c.moveTo(0,-r);c.bezierCurveTo(r*.95,-r*.5,r*.8,r*.55,0,r*.8);c.bezierCurveTo(-r*.8,r*.55,-r*.95,-r*.5,0,-r);c.fill()
  c.lineWidth=r*.11;c.lineCap='round';c.strokeStyle='#fff6e0'
  c.beginPath();c.moveTo(0,-r*.6);c.lineTo(0,r*.6);c.stroke()
  c.strokeStyle=c.fillStyle;c.beginPath();c.moveTo(0,r*.75);c.lineTo(0,r*1.15);c.stroke()
  c.restore()
}
// The sign of a horse: a green leaf for the chestnut, a blue star for the grey.
function sign(p,k,x,y,z,size){
  const map=texture(128,128,c=>{
    c.fillStyle='#7a4a2e';c.beginPath();c.roundRect(0,0,128,128,22);c.fill()
    c.fillStyle='#fff6e0';c.beginPath();c.roundRect(8,8,112,112,16);c.fill()
    c.fillStyle=k?'#2f6fb8':'#3f8f45'
    k?star(c,64,68,48):leafSign(c,64,60,42)
  })
  return plane(p,map,x,y,z,size,size,true)
}
// A brass latch: the plate is fixed, the bolt slides along x to the left into the door.
function latch(p,x,y,z){
  const g=group(p,x,y,z),bolt=group(g,0,0,.06)
  box(g,'#b98428',0,0,0,.42,.26,.05,.02)
  for(const s of [-1,1])box(g,brass,s*.13,0,.05,.07,.2,.1,.02)
  cyl(bolt,brass,-.16,0,0,.045,.62,.045,14).rotation.z=PI/2
  ball(bolt,'#f6cf6d',.1,-.02,.07,.065)
  return {p:g,bolt}
}
function stalls(scene,still,k){
  const x=STALLS[k],left=x-Z/2,right=x+Z/2
  const grid=group(scene,0,0,0)
  // The front: boards either side of a sliding door, bars above.
  for(const s of [-1,1]){
    boards(still,oak,x+s*1.75,0,0,1.7,LOW-.06)
    box(still,cut,x+s*1.75,LOW-.03,0,1.7,.06,.16,.015)
  }
  bars(grid,left+.12,0,right-.12,0)
  const door=group(still,x,0,.12)
  leaf(door,oak,1.86,1)
  box(grid,iron,x+.8,HIGH+.02,.12,3.4,.07,.05,.01)
  sign(scene,k,x,.64,.235,.5)
  box(still,brass,x+.72,.98,.235,.2,.11,.05,.015)
  box(still,brass,x+.88,.98,.22,.34,.06,.06,.015)
  // The partition on the right.
  boards(still,oak,right,0,-Z/2,Z-.24,LOW-.06,PI/2)
  box(still,cut,right,LOW-.03,-Z/2,.16,.06,Z-.24,.015)
  // Low boards at the back, so that the paddock is seen over them.
  for(const s of [-1,1]){
    boards(still,light,x+s*1.75,0,-Z,1.7,LOW-.06)
    box(still,cut,x+s*1.75,LOW-.03,-Z,1.7,.06,.16,.015)
  }
  // A hay rack on the partition, a bucket ring and a wire basket for the ball on the boards.
  const rack=group(still,right-.06,0,-2)
  for(const [dx,y] of [[-.04,.78],[-.48,1.42],[-.04,1.42]])box(rack,iron,dx,y,0,.05,.05,1.3)
  for(let i=0;i<=8;i++)cyl(rack,iron,-.26,1.1,(i/8-.5)*1.26,.016,.78,.016,6).rotation.z=.602
  for(const s of [-1,1])box(rack,iron,-.26,1.42,s*.63,.46,.05,.05)
  const holder=group(still,x-1.75,.98,-Z+.37)
  ring(holder,iron,0,0,0,.24,.022).rotation.x=PI/2
  box(holder,iron,0,0,-.28,.3,.2,.04,.01)
  const basket=group(still,x+1.7,1.16,-Z+.4)
  ring(basket,iron,0,-.07,0,.315,.02).rotation.x=PI/2
  ring(basket,iron,0,-.27,0,.16,.018).rotation.x=PI/2
  for(let i=0;i<8;i++){
    const wire=group(basket,0,-.17,0)
    wire.rotation.y=i*PI/4
    cyl(wire,iron,0,0,.238,.014,.25,.014,6).rotation.x=.66
  }
  box(basket,iron,0,-.12,-.33,.3,.2,.04,.01)
  // Whose places these are, on stakes above the boards, behind the sliding door.
  for(const dx of [-1.75,1.7]){
    box(still,timber,x+dx,.95,-Z-.22,.11,1.9,.07,.015)
    sign(scene,k,x+dx,1.76,-Z-.17,.44)
  }
  return grid
}

function paddock(still){
  const rail=(x0,z0,x1,z1)=>{
    const length=Math.hypot(x1-x0,z1-z0),n=Math.round(length/1.3)
    for(let i=0;i<=n;i++)box(still,light[i%3],x0+(x1-x0)*i/n,.6,z0+(z1-z0)*i/n,.15,1.2,.15,.02)
    for(const y of [.45,.95])box(still,light[1],(x0+x1)/2,y,(z0+z1)/2,length,.13,.06,.012).rotation.y=x0===x1?PI/2:0
  }
  rail(-X+.08,-9.1,TACK,-9.1)
  rail(-X+.08,-9.1,-X+.08,-5.5);rail(-2.6,-9.1,-2.6,-5.5);rail(TACK,-9.1,TACK,-5.5)
  // One trough for both, through the middle fence.
  const trough=group(still,-2.6,0,-8.65)
  box(trough,steel,0,.3,0,2,.5,.62,.06)
  box(trough,'#c3cdd1',0,.55,0,2.06,.05,.68,.02)
  box(trough,'#6fb3cf',0,.575,0,1.86,.02,.48)
  for(let i=0;i<70;i++){
    const x=rand(-X+.2,X-.2),z=i%3?rand(-9.15,-8.9):rand(-9.1,-5.5)
    if(STALLS.some(a=>Math.abs(x-a)<1.9)&&z>-8.8)continue
    ball(still,i%2?'#6fae47':'#a4d65f',x,.03,z,.05,rand(.08,.18),.05)
  }
  // An apple tree beyond the fence.
  const tree=group(still,4,0,-8)
  cyl(tree,timber,0,.9,0,.12,1.8,.18,10)
  for(const [x,y,z,r] of [[0,2.7,0,.85],[-.65,2.35,.1,.6],[.65,2.4,.05,.62],[.1,2.3,.5,.6],[-.2,3.2,-.1,.55]])ball(tree,y>2.5?'#76b257':'#5f9a46',x,y,z,r,r*.86,r)
  for(const [x,y,z] of [[-.75,2.3,.65],[-.2,2.5,1.02],[.4,2.75,.75],[-.55,2.95,.55],[.75,2.35,.6],[0,3.3,.42]])ball(tree,'#d9472f',x,y,z,.09)
}

// Low things along the front; the empty place left of the bin is for the barrow.
function frontRow(scene,still){
  box(still,timber,-7.2,.36,4.6,.85,.72,.8,.03)
  box(still,oak[0],-7.2,.75,4.6,.95,.07,.9,.02)
  cyl(still,steel,-7.35,.88,4.5,.17,.2,.13,16)
  ring(still,'#7a9a4a',-7,.82,4.7,.15,.04).rotation.x=PI/2
  // The bin for scraps.
  cyl(still,'#5f7a52',-4.85,.36,4.6,.3,.72,.24,20)
  ring(still,'#4b6141',-4.85,.72,4.6,.3,.03).rotation.x=PI/2
  cyl(still,'#2f3a2c',-4.85,.7,4.6,.27,.02,.27,20)
  // Straw: three bales bound with string. Loose straw on the floor is always dirt.
  const bale=(x,y,z,turn)=>{
    const g=group(still,x,y,z)
    g.rotation.y=turn
    box(g,'#e2b84f',0,.24,0,1.12,.48,.62,.05)
    for(const s of [-1,1])box(g,'#b5653a',s*.27,.24,0,.025,.495,.635,.01)
    for(let i=0;i<46;i++){
      const straw=box(g,['#f3d57c','#cf9f3c','#f8e29a'][i%3],rand(-.52,.52),i%2?rand(.05,.44):.485,i%2?.312:rand(-.28,.28),rand(.12,.3),.014,.014)
      straw.rotation.set(0,i%2?0:rand(-.5,.5),i%2?rand(-.4,.4):0)
    }
  }
  bale(.05,0,4.6,.05);bale(1.35,0,4.55,-.06);bale(.75,.48,4.6,.16)
  // The water barrel.
  cyl(still,oak[1],3.9,.24,4.55,.54,.48,.46,24);cyl(still,oak[1],3.9,.72,4.55,.46,.48,.54,24)
  for(const [y,r] of [[.2,.52],[.72,.53],[.93,.485]])ring(still,iron,3.9,y,4.55,r,.022).rotation.x=PI/2
  cyl(still,'#6fb3cf',3.9,.955,4.55,.42,.02,.42,24)
  // The feed chest and two sacks.
  box(still,oak[0],6,.38,4.55,1.4,.7,.85,.03)
  box(still,timber,6,.78,4.55,1.5,.1,.95,.03)
  for(const s of [-1,1])box(still,iron,6+s*.45,.4,4.98,.08,.7,.03)
  for(const [x,z,s] of [[7.15,4.75,1],[7.3,4.25,.9]]){
    ball(still,'#e3cfa0',x,.36*s,z,.32*s,.42*s,.28*s)
    ball(still,'#d2b983',x,.78*s,z,.13,.1,.12)
    ring(still,'#a5603a',x,.7*s,z,.1,.02).rotation.x=PI/2
  }
  for(const [x,z,w,d] of [[-7.2,4.6,1.4,1.3],[-4.85,4.6,1,1],[.7,4.6,3.2,1.3],[3.9,4.55,1.6,1.6],[6.4,4.55,3,1.5]])shadow(scene,x,.012,z,w,d,.3)
}

// Empty places for the tack of each horse, a closet, a desk and a board.
function tackRoom(scene,still){
  const back=-Z+.02
  STALLS.forEach((_,k)=>{
    const x=[4.05,6.15][k],g=group(still,x,0,back)
    sign(scene,k,x,3.35,back+.04,.56)
    // A padded arm for the saddle, with a rail for the cloth under it.
    box(g,timber,-.35,2.2,.03,.3,.5,.06,.015)
    cyl(g,oak[1],-.35,2.3,.42,.17,.78,.17,18).rotation.x=PI/2
    cyl(g,cut,-.35,2.3,.815,.15,.02,.15,18).rotation.x=PI/2
    for(const s of [-1,1])box(g,iron,-.35+s*.5,1.5,.2,.04,.05,.42)
    cyl(g,oak[2],-.35,1.5,.4,.035,1.14,.035,12).rotation.z=PI/2
    // Pegs for the straps.
    box(g,oak[0],.62,2.75,.04,.72,.2,.07,.02)
    for(const s of [-1,1])cyl(g,cut,.62+s*.19,2.76,.15,.035,.2,.035,10).rotation.x=PI/2
    // An open chest in the colour of the horse.
    const c=k?'#4f83bd':'#5d9b57',dark=k?'#3b6696':'#467a43'
    box(g,dark,0,.06,.52,1.3,.12,.76,.02)
    for(const s of [-1,1])box(g,c,s*.62,.32,.52,.07,.6,.76,.015)
    box(g,c,0,.32,.87,1.3,.6,.07,.015);box(g,c,0,.32,.17,1.3,.6,.07,.015)
    for(const s of [-1,1])box(g,brass,s*.4,.4,.91,.08,.44,.02,.008)
    shadow(scene,x,.012,back+.6,1.9,1.3,.3)
  })
  // The rider's closet has no doors and faces the room.
  const closet=group(still,X-.02,0,-2.5)
  closet.rotation.y=-PI/2
  box(closet,timber,0,1.45,.05,2.1,2.9,.08)
  for(const s of [-1,1])box(closet,oak[1],s*1.05,1.45,.4,.09,2.9,.76,.02)
  for(const y of [.12,.75,2.25,2.86])box(closet,oak[0],0,y,.4,2.1,.08,.76,.02)
  cyl(closet,steel,0,2.08,.4,.025,2,.025,10).rotation.z=PI/2
  shadow(scene,X-.5,.012,-2.5,1.5,2.7,.3)
  // The desk and the board above it.
  const desk=group(still,X-.02,0,1.95)
  desk.rotation.y=-PI/2
  box(desk,oak[2],0,.95,.5,2.2,.1,.95,.03)
  box(desk,timber,0,.83,.5,2.05,.16,.8,.02)
  for(const a of [-1,1])for(const z of [.12,.86])box(desk,timber,a*.98,.42,z,.12,.84,.12,.02)
  box(desk,timber,0,2.55,.04,1.7,1.05,.07,.02)
  box(desk,'#d9b483',0,2.55,.08,1.52,.87,.04,.01)
  shadow(scene,X-.55,.012,1.95,1.6,2.8,.3)
}

// Where each thing belongs. The parents stand where the furniture does: its own groups are baked away.
function sections({scene,zone,slots,lighting}){
  function bay(p,key,x,y,z,w,h,d){
    zone(p,key,x,y,z,w,h,d)
    const name=stableGroups.find(row=>row[0]===key)[1],slot=slots.at(-1)
    slot.tag=label(p,name,x,y-h/2,z+d/2+.05,w,.2)
    return slot
  }
  ;['leaf','star'].forEach((name,k)=>{
    const tack=group(scene,[4.05,6.15][k],0,-Z+.02),stall=group(scene,STALLS[k],0,-Z)
    bay(tack,'s-saddle-'+name,-.35,2.3,.45,.8,.75,.8)
    bay(tack,'s-cloth-'+name,-.35,1.28,.4,1.1,.7,.4)
    bay(tack,'s-strap-'+name,.62,2.35,.25,.9,1.25,.4)
    bay(tack,'s-chest-'+name,0,.55,.55,1.3,.85,.85)
    // Nothing goes into a stall while its horse is there.
    for(const slot of [bay(stall,'s-bucket-'+name,-1.75,.85,.42,.8,.9,.75),bay(stall,'s-ball-'+name,1.7,1.15,.42,.95,1,.8)])
      slot.blocked=()=>lighting.stable.occupied(k)
  })
  const closet=group(scene,X-.02,0,-2.5),desk=group(scene,X-.02,0,1.95)
  closet.rotation.y=desk.rotation.y=-PI/2
  bay(closet,'s-closet',0,1.5,.42,2,2.8,.76)
  bay(desk,'s-desk',0,1.2,.5,2.15,.5,.95)
  bay(desk,'s-board',0,2.55,.2,1.65,1,.2)
}
// Everything lies on the floor, spread as the camera sees it.
function scatter({scene,items}){
  const all=stableGroups.flatMap(([key,name,titles,r])=>{
    types[key]=[name,name]
    return titles.map((title,i)=>({key,i,title,r}))
  })
  const placed=[],random=(a,b)=>a+(b-a)*Math.random()
  // The biggest take their room first; of many free places the one farthest from the others wins.
  for(const thing of [...all].sort((a,b)=>b.r-a.r)){
    let best=-Infinity
    for(let n=0;n<250||best===-Infinity;n++){
      const x=random(-6.5,6.6),z=random(-3.9,3.1)
      // Behind the bars a thing could be reached, but hardly noticed.
      if(!stableFits(x,z,thing.r)||x>TACK&&z<thing.r-1.26*(x-TACK))continue
      let gap=9
      for(const o of placed){
        const dx=x-o.x,dz=z-o.z,near=thing.r+o.r
        gap=Math.min(gap,Math.hypot(dx,dz)-near,Math.hypot(.784*dx+.621*dz,.306*dx-.386*dz)-near*.6)
      }
      if(gap>best){best=gap;Object.assign(thing,{x,z})}
    }
    placed.push(thing)
  }
  for(const {key,i,title,r,x,z} of all){
    const p=group(scene,x,.008,z)
    // The signs of a saddle are on its sides.
    const angle=(key.startsWith('s-saddle')?.35:-.67)+random(-.5,.5)
    p.rotation.y=angle
    const {g:visual,top}=stableVisual(key,i)
    p.add(visual)
    const blob=shadow(p,0,.002,0,r*2.4,r*2,.38)
    blob.raycast=()=>{}
    items.push({p,visual,blob,key,dest:key,i,title,origin:p.position.clone(),angle,r,height:top/2,top,place:'floor',scale:1})
  }
}

function lantern({scene,lighting,props}){
  const p=group(scene,4.3,3.05,0)
  const glow=new T.MeshStandardMaterial({color:'#ffe2a0',emissive:'#ffb347',emissiveIntensity:.28})
  cyl(p,iron,0,.5,0,.012,.46,.012,8)
  cyl(p,iron,0,.27,0,.05,.1,.2,16);cyl(p,iron,0,-.2,0,.17,.06,.17,16)
  cyl(p,glow,0,.03,0,.13,.38,.13,16)
  for(let i=0;i<4;i++)cyl(p,iron,Math.cos(i*PI/2)*.155,.03,Math.sin(i*PI/2)*.155,.012,.42,.012,6)
  const light=add(p,new T.PointLight(0xffbc62,3,7),0,-.35,.2)
  lighting.lamp={p,name:'Фонарь',kind:'lamp',light,shade:glow}
  props.push(lighting.lamp)
}

// Everything alive: the horses, their back doors and the bars that fade before an empty stall.
function dwellers({scene,jobs,items},grids,ring,end){
  const names=['рыжей','серой'],whom=['рыжую','серую'],who=['рыжая','серая'],heading=[-1.94,.6],outside=[1.1,1.1]
  // What a horse still needs in its stall before it comes back.
  function missing(k){
    // Its own work first, in the order of the list: nothing in a stall can be done once the horse is back.
    const job=jobs.find(j=>j.stall===k&&!j.done)
    if(!job)return lacks('s-ball',k)
    return job.blocked?.()||{p:job.p,height:job.height??.35,text:job.want,say:job.say,tool:job.tool,job}
  }
  // A thing that is not yet in the stall.
  function lacks(kind,k){
    const it=items.find(it=>!it.done&&it.key===kind+['-leaf','-star'][k])
    return it?{p:it.p,height:it.height*2,text:it.title+' → в денник',say:kind==='s-ball'?'Верните мяч':'Повесьте ведро',item:it}:null
  }
  const homes=STALLS.map((x,k)=>{
    const horse=createHorse(k?coats.grey:coats.chestnut)
    scene.add(horse.root)
    // The horse moves on every frame: a soft blot stands in for its shadow.
    horse.root.traverse(m=>{m.castShadow=false})
    const blot=shadow(horse.root,0,.015,.05,1.5,3,.42)
    const hidden=new T.MeshBasicMaterial({visible:false})
    const hits=[box(horse.root,hidden,0,1.05,-.1,.95,2.1,2.2),box(horse.root,hidden,0,2.15,1.15,.7,1.6,1.4),
      // The latch of the front door answers too.
      box(scene,hidden,x+.82,.98,.25,.6,.4,.2)]
    const door=group(scene,x,0,-Z-.13)
    leaf(door,light,1.86,1)
    bake(door).traverse(m=>{m.castShadow=false})
    const {p,bolt}=latch(scene,x+1.05,.95,-Z+.13)
    return {x,horse,blot,hits,door,bolt,bars:grids[k].children[0].material,here:true,out:false,busy:false,wait:0,open:0,want:0,start:null,meal:null,heard:0}
  })
  // The last two points of a path set where the horse looks in the end.
  function path(k,out){
    const {x}=homes[k],z=out?OUT:IN,turn=(out?outside:heading)[k]
    return [[x,-Z],[x-Math.sin(turn)*.4,z-Math.cos(turn)*.4],[x,z]]
  }
  function fade(home,opacity){
    home.bars.opacity=opacity
    home.bars.depthWrite=opacity>.9
  }
  function settle(k,out){
    const home=homes[k]
    home.out=out;home.here=!out
    home.horse.place(home.x,out?OUT:IN,(out?outside:heading)[k])
    home.start=home.meal=null
    fade(home,out?.15:1)
  }
  // When all is done the chestnut goes to its hay and the grey to its water; then both live on in the middle.
  function dine(k){
    const home=homes[k],{horse}=home,{at,back,act}=MEALS[k]
    home.wait=[.8,1.5][k]
    home.start=()=>horse.walk([at],()=>{
      horse.act(act)
      home.meal=0
      home.wait=[20,17][k]
      home.start=()=>{
        home.meal=null
        horse.walk([...back,[home.x,IN]])
      }
    })
  }
  homes.forEach((home,k)=>{
    settle(k,false)
    const job={p:home.bolt.parent,tool:0,name:'Засов '+names[k],group:'Лошади',sound:'shut',steps:[0,0],step:0}
    job.blocked=()=>job.step?missing(k):null
    // Tells whether it has started: a horse on its way is not called again.
    job.walk=done=>{
      if(home.busy)return false
      home.busy=home.here=true
      home.want=1
      home.bolt.position.x=.3
      // On the way out the horse first answers the click of the latch.
      home.wait=home.out?.5:[1,1.4][k]
      // On the way back it lifts its head.
      home.horse.act(home.out?'listen':'greet')
      home.start=()=>home.horse.walk(path(k,!home.out),()=>{
        home.out=!home.out
        home.here=!home.out
        home.busy=false
        home.want=0
        done()
      })
      return true
    }
    // The bolt goes home once the door has shut.
    job.apply=t=>{home.bolt.position.x=.3*(1-T.MathUtils.smoothstep(t,.8,1))}
    job.onStep=(reached,animate)=>{if(!animate)settle(k,reached===1)}
    home.job=job
    jobs.push(job)
  })
  let time=0,ended=false
  homes.forEach((home,k)=>{
    const {horse}=home,{root}=horse
    horse.tell=what=>{
      const hoof=what==='hooves'
      // Only a walk and the steps that end it are heard, and not every snort.
      if(horse.moving)home.heard=time+1.2
      if(hoof?time<home.heard:Math.random()<.5)stable.hear?.(what,root,hoof&&root.position.z<-Z?'grass':'')
    }
  })
  const stable={
    // `hear(name,p,material)` is set by the game and plays a sound at `p`.
    hear:null,
    // The player comes in; `eye` is where the view is from. The horses look at it and at each other.
    enter(eye){
      homes.forEach(({horse},k)=>{horse.sights=[homes[1-k].horse.root.position,eye]})
      ended=end.over()
      if(ended)homes.forEach((_,k)=>settle(k,false))
      end.enter()
    },
    // `calm` keeps the ring round a place still, `held` is the thing in the hand, `unit` the size of a pixel.
    tick(dt,calm,held,unit){
      // Time in a hidden tab does not count.
      dt=Math.min(dt,.1)
      time+=dt
      ring(held,calm?1:Math.sin(time*4.5),unit)
      for(const home of homes){
        home.open=T.MathUtils.clamp(home.open+Math.sign(home.want-home.open)*dt/.6,0,1)
        home.door.position.x=home.x-1.68*T.MathUtils.smoothstep(home.open,0,1)
        const {opacity}=home.bars,goal=home.here?1:.15
        if(opacity!==goal)fade(home,goal>opacity?Math.min(goal,opacity+dt*2):Math.max(goal,opacity-dt*2))
        if(home.start&&(home.wait-=dt)<=0){
          const start=home.start
          home.start=null
          start()
        }
        if(home.meal!==null){
          const {sound,every,silent}=MEALS[homes.indexOf(home)],t=home.meal
          home.meal+=dt
          if(Math.floor(t/every)<Math.floor(home.meal/every)&&!silent(t))this.hear?.(sound,home.horse.root)
        }
        home.horse.grass=home.out
        home.horse.update(dt)
        // Back in its stall it stands on deep straw.
        home.blot.position.y=home.job.step&&home.horse.root.position.z>-Z?.17:.015
      }
      this.barrow.tick(dt)
      end.tick(dt)
      if(!ended&&end.over()){
        ended=true
        homes.forEach((_,k)=>dine(k))
      }
    },
    inside:k=>homes[k].here,
    // Why nothing can be done in a stall yet: the latch is to be opened first.
    occupied(k){
      const {here,busy,out,bolt}=homes[k]
      return here?{p:bolt.parent,height:.2,text:busy?'Подождите, '+who[k]+(out?' возвращается':' выходит'):'Сначала выпустите '+whom[k]+': нажмите на засов'}:null
    },
    missing,lacks,
    // What the horse asks for in the bubble over its head; nothing on its way.
    // Over an empty stall the bubble advises what to do next, unless the work waits for the barrow.
    calls:homes.map(({x,horse,job},k)=>()=>{
      if(job.done||homes[k].busy)return null
      const need=job.step?missing(k):null
      if(need)return need.say?{advice:need,text:need.say,name:need.say+' в деннике '+names[k],at:new T.Vector3(x-.6,4.05,-Z)}:null
      const text=job.step?'Вернуть в денник':'Выпустить'
      return {job,text,name:text+' '+whom[k],at:horse.root.localToWorld(new T.Vector3(0,2.75,1.7))}
    }),
    // The unfinished task under the pointer: that of a horse, or a rack or ring in front of it that can be used now.
    handAt(ray){
      const all=[...homes,...jobs.filter(j=>j.hits&&!j.done&&!j.blocked()).map(job=>({hits:job.hits,job}))]
      const near=all.map(({hits,job})=>[ray.intersectObjects(hits,false)[0]?.distance,job]).filter(([d])=>d).sort((a,b)=>a[0]-b[0])[0]
      return near&&!near[1].done?near[1]:null
    }
  }
  return stable
}

export function buildStable(ctx){
  const {scene,lighting,landscape}=ctx,still=group(scene,0,0,0)
  underlay(scene)
  floors(scene,still)
  walls(still)
  const grids=STALLS.map((_,k)=>stalls(scene,still,k))
  // Each partition is in the way of the stall on its right or of the tack room.
  bars(grids[1],-2.6,-Z+.12,-2.6,-.12)
  bars(grids[1],TACK,-Z+.12,TACK,-.12)
  paddock(still)
  frontRow(scene,still)
  tackRoom(scene,still)
  sections(ctx)
  lantern(ctx)
  const wall=group(scene,X,0,0)
  wall.rotation.y=-PI/2
  landscape(wall,4.35,2.55,.06,1.15,1.3,true)
  box(still,cut,X-.13,2.55,4.35,.05,1.3,.06);box(still,cut,X-.13,2.55,4.35,.05,.06,1.15)
  bake(still)
  for(const grid of grids)bake(grid,new T.MeshStandardMaterial({vertexColors:true,roughness:.6,transparent:true}))
  scatter(ctx)
  lighting.stable=dwellers(ctx,grids,stableRing(scene,ctx.items,ctx.slots),buildEnd(ctx))
  buildWork(ctx,lighting.stable)
}
