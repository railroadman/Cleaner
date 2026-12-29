import {tools,grip} from './icons.js'

// Each object owns its animation so a new gesture can interrupt just that object.
const active=new Map()
export function stop(key){
  cancelAnimationFrame(active.get(key))
  active.delete(key)
}
export function tween(key,ms,step,finish){
  stop(key)
  const start=performance.now()
  function frame(now){
    const t=Math.max(0,Math.min(1,(now-start)/ms))
    step(t, t*t*(3-2*t))
    if(t<1)active.set(key,requestAnimationFrame(frame))
    else{active.delete(key);finish?.()}
  }
  frame(start)
}

// The hand on the pointer; the garage swaps in work gloves.
export const hands={open:tools[0][2],closed:grip}
const cursor=document.querySelector('#cursor')
let last=null,working=false,carrying=false,parked=null
export const toolBusy=()=>working
// A tool shown in the scene itself takes the place of the one on the pointer.
export function hideCursor(on){carrying=on;parked=null;syncCursor()}
// Over the bin the pointer stays out of the way until it moves off or the load is in.
export function parkCursor(){carrying=true;parked=last;syncCursor()}
export function unparkCursor(){if(parked)hideCursor(false)}
function syncCursor(){
  cursor.hidden=working||carrying||!last||(last.touch&&!cursor.classList.contains('held'))
  if(cursor.hidden)return
  cursor.style.left=last.x+'px'
  // A held item rides higher above a fingertip (see carry), so the hand follows it up.
  cursor.style.top=last.y-(last.touch?19:0)+'px'
}
const transform=(x,y,a=0,s=1)=>'translate('+x+'px,'+y+'px) rotate('+a+'deg) scale('+s+')'
export function pointerTool(tool,held=false){
  cursor.className='implement tool-'+tool+(held?' held':'')
  cursor.innerHTML=held?hands.closed:tool?tools[tool][2]:hands.open
  if(held)cursor.firstElementChild.animate([
    {transform:'translate(-8px,-10px) scale(1.15)'},
    {transform:'translate(1px,3px) scale(.86)'},
    {transform:'none'}
  ],{duration:240,easing:'ease-out'})
}
export function follow(e){
  last=e?{x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'}:null
  if(parked&&last&&Math.hypot(last.x-parked.x,last.y-parked.y)>70)carrying=!!(parked=null)
  syncCursor()
}
export function releasePointer(tool,e){
  pointerTool(tool)
  if(e)follow(e)
  else syncCursor()
}

function particle(parent,kind,frames,delay,duration,size){
  const el=document.createElement('b')
  el.className=kind
  el.style.width=size+'px'
  el.style.height=(kind==='drop'?size*1.65:size)+'px'
  parent.append(el)
  el.animate(frames,{duration,delay,fill:'both'}).onfinish=()=>el.remove()
}
function foam(root,unit){
  for(let i=0;i<14;i++){
    const x=Math.sin(i*2.42)*unit*.32,y=Math.cos(i*4)*unit*.135
    particle(root,'foam',[
      {opacity:0,transform:transform(x,y,0,.3)},
      {opacity:.98,transform:transform(x,y-7),offset:.45},
      {opacity:0,transform:transform(x*1.3,y-28,0,1.2)}
    ],80+i*40,390,unit*(.055+(i%3)*.036))
  }
}
function suction(root,unit){
  for(let i=0;i<14;i++){
    const a=i*2.4,x=Math.cos(a)*unit*.31,y=Math.sin(a)*unit*.185
    particle(root,'crumb',[
      {opacity:0,transform:transform(x,y)},
      {opacity:1,transform:transform(x,y,i*17),offset:.2},
      {opacity:1,transform:transform(x*.63,y*.55,i*36),offset:.68},
      {opacity:0,transform:transform(0,0,280,.14)}
    ],i*29,390,4+i%4)
  }
}
function pour(root,unit){
  for(let i=0;i<24;i++){
    const spread=(i%5-2)*unit*.064
    particle(root,'drop',[
      {transform:transform(0,-.52*unit,-21,.4),opacity:0},
      {transform:transform(spread*.45,-.42*unit,0),opacity:1,offset:.38},
      {transform:transform(spread,-.035*unit,12),opacity:.96,offset:.9},
      {transform:transform(spread,0,0,.4),opacity:0}
    ],185+i*22,340,unit*.049)
  }
}

// Solvent mist or a water jet, from the nozzle at (x,y) onto the dirt.
function spray(root,unit,kind,count,x,y,spread,size){
  for(let i=0;i<count;i++){
    const a=i*2.4,dx=Math.cos(a)*unit*spread,dy=Math.sin(a)*unit*spread*.5
    particle(root,kind,[
      {opacity:0,transform:transform(x*unit,y*unit,35,.4)},
      {opacity:1,transform:transform(dx*.5,dy*.5,35),offset:.55},
      {opacity:0,transform:transform(dx*1.5,dy*1.5-unit*.08,35,1.3)}
    ],i*18,300,unit*size*(1+i%3*.35))
  }
}

// A few bubbles or drops where the car is being rubbed.
export function splash(tool,x,y){
  const root=document.createElement('div')
  root.className='action-effect'
  root.style.left=x+'px';root.style.top=y+'px'
  document.querySelector('#burst').append(root)
  for(let i=0;i<3;i++){
    const a=Math.random()*Math.PI*2,r=14+Math.random()*16,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.6
    particle(root,tool===8?'drop':'foam',[
      {opacity:0,transform:transform(dx*.3,dy*.3,0,.4)},
      {opacity:.95,transform:transform(dx,dy),offset:.5},
      {opacity:0,transform:transform(dx*1.4,dy*1.4+(tool===8?14:-12))}
    ],i*40,380,6+Math.random()*7)
  }
  setTimeout(()=>root.remove(),520)
}

// Pivots coincide with the mop head, cloth edge, vacuum inlet and watering spout.
export function useTool(tool,at,duration,step,finish){
  const root=document.createElement('div')
  root.className='action-effect'
  const art=document.createElement('div')
  art.className='implement tool-'+tool
  art.innerHTML=tools[tool][2]
  root.append(art)
  document.querySelector('#burst').append(root)
  const unit=art.getBoundingClientRect().width
  const pos=at()
  root.style.left=pos.x+'px';root.style.top=pos.y+'px'
  working=true
  syncCursor()
  if(tool===4)pour(root,unit)
  else if(tool===3||tool===5)suction(root,unit)
  else if(tool===7)spray(root,unit,'mist',30,.3,-.24,.2,.07)
  else if(tool===8)spray(root,unit,'drop',44,.16,-.25,.24,.045)
  else if(tool===9||tool===10)spray(root,unit,'crumb',30,0,0,.3,.045)
  // The hammer needs nothing flying round it.
  else if(tool!==15)foam(root,unit)
  tween(root,duration,t=>{
    step(t)
    const pt=at()
    root.style.left=pt.x+'px';root.style.top=pt.y+'px'
    const arc=Math.sin(Math.PI*t)
    const sweep=Math.sin(Math.PI*4*t)*Math.min(1,arc*3)
    let x=0,y=0,angle=0
    if(tool===1){x=.29*sweep;y=-.085*sweep;angle=-sweep*3}
    if(tool===2){x=.24*sweep;y=.15*Math.sin(6*Math.PI*t);angle=20*sweep}
    if(tool===3){x=.127*sweep;y=.075*sweep;angle=9*sweep}
    if(tool===5){x=.16*sweep;y=.08*sweep;angle=8*sweep}
    if(tool===6){
      const turn=Math.PI*6*t
      x=.17*Math.cos(turn)*arc;y=.12*Math.sin(turn)*arc;angle=8*sweep
    }
    if(tool===7){x=.1*sweep;y=.03*sweep;angle=6*Math.sin(Math.PI*10*t)*arc}
    if(tool===8){x=.26*sweep;y=.05*sweep;angle=-9*sweep}
    // The fork digs in and lifts, twice; the broom sweeps aside; the brush scrubs in short strokes.
    if(tool===9){
      const dig=Math.sin(Math.PI*(t*2%1))
      x=.12*dig;y=-.34*dig;angle=-24*dig
    }
    if(tool===10){x=.36*sweep;y=-.05*Math.abs(sweep);angle=-17*sweep}
    // The hammer rises, strikes and bounces once.
    if(tool===15){
      const lift=t<.24?Math.sin(t/.24*Math.PI/2):t<.38?1-((t-.24)/.14)**2:t<.58?.28*Math.sin((t-.38)/.2*Math.PI):0
      x=.22*lift;y=-.3*lift;angle=42*lift
    }
    if(tool===11){x=.2*Math.sin(Math.PI*9*t)*Math.min(1,arc*3);y=.07*sweep;angle=4*sweep}
    if(tool===4){
      const tilt=Math.min(1,t*5,(1-t)*5)
      angle=-50*tilt;y=-.52*tilt
    }
    art.firstElementChild.style.transform=transform(x*unit,y*unit,angle,1+.045*arc)
    root.style.opacity=Math.min(1,(1-t)*7)
  },()=>{
    root.remove()
    working=false
    syncCursor()
    finish()
  })
}
