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

const cursor=document.querySelector('#cursor')
let last=null,working=false
export const toolBusy=()=>working
function syncCursor(){
  cursor.hidden=working||!last||(last.touch&&!cursor.classList.contains('held'))
  if(cursor.hidden)return
  cursor.style.left=last.x+'px'
  // A held item rides higher above a fingertip (see carry), so the hand follows it up.
  cursor.style.top=last.y-(last.touch?19:0)+'px'
}
const transform=(x,y,a=0,s=1)=>'translate('+x+'px,'+y+'px) rotate('+a+'deg) scale('+s+')'
export function pointerTool(tool,held=false){
  cursor.className='implement tool-'+tool+(held?' held':'')
  cursor.innerHTML=held?grip:tools[tool][2]
  if(held)cursor.firstElementChild.animate([
    {transform:'translate(-8px,-10px) scale(1.15)'},
    {transform:'translate(1px,3px) scale(.86)'},
    {transform:'none'}
  ],{duration:240,easing:'ease-out'})
}
export function follow(e){
  last=e?{x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'}:null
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
  else if(tool===3)suction(root,unit)
  else foam(root,unit)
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
