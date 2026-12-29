// How the dirt travels: the shovel scoops it up, the net fishes it out, the dustpan takes what was swept, and each
// pours its load into the bin, whose lid opens for it and drops shut after.
import * as T from 'three'
import {group,box,cyl,ball,ring,paint,PI} from './models.js'
import {bake} from './yard.js'
import {tween,stop,hideCursor,parkCursor,unparkCursor} from './motion.js'
import {slab,brass} from './poultry.js'

// The handles of what is held point to the right and towards the player.
const YAW=-.55
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// A round rod from one point to another.
export function rod(p,color,from,to,r){
  const a=vec(...from),run=vec(...to).sub(a)
  const m=cyl(p,color,0,0,0,r,run.length(),r,16)
  m.position.copy(a).addScaledVector(run,.5)
  m.quaternion.setFromUnitVectors(vec(0,1,0),run.normalize())
}

// The blade lies round the origin, its lip towards -x.
function shovel(scene){
  const g=group(scene,0,0,0),dark='#66757f'
  slab(g,'#9aabb5',s=>{
    s.moveTo(-.3,-.21);s.quadraticCurveTo(-.4,0,-.3,.21);s.lineTo(.2,.27);s.lineTo(.2,-.27)
  },0,.012,0,.024).rotation.x=-PI/2
  box(g,'#dfe7ea',-.31,.014,0,.045,.014,.34,.006)
  box(g,dark,.2,.06,0,.04,.1,.54,.014)
  for(const s of [-1,1])rod(g,dark,[.2,.085,s*.26],[-.22,.02,s*.21],.02)
  rod(g,dark,[.19,.06,0],[.36,.14,0],.052)
  rod(g,'#c9925a',[.34,.13,0],[.94,.43,0],.036)
  rod(g,brass,[.35,.135,0],[.4,.16,0],.046)
  ring(g,'#c9604f',1.0,.46,0,.078,.024)
  bake(g)
  return g
}

// The hoop lies round the origin, the bag hangs under it.
function net(scene){
  const g=group(scene,0,0,0)
  ring(g,'#2f7fbe',0,0,0,.25,.022).rotation.x=PI/2
  const bag=new T.Mesh(new T.ConeGeometry(.24,.22,18,4,true),
    new T.MeshBasicMaterial({color:'#eef8fb',wireframe:true,transparent:true,opacity:.75,depthWrite:false}))
  bag.rotation.x=PI
  bag.position.y=-.11
  g.add(bag)
  rod(g,'#c9925a',[.25,0,0],[.95,.34,0],.028)
  ball(g,'#2f7fbe',.95,.34,0,.04)
  bake(g)
  return g
}

const pebble=new T.IcosahedronGeometry(1,0),chip=new T.BoxGeometry(1,1,1)
// The bits of a load that pour off the lip at `from` and fall into the bin at `to`, as `t` runs from 0 to 1.
function spill(scene,{colors,sticks},from,to){
  const count=26
  const all=Array.from({length:count},(_,i)=>{
    const straw=i*7%count<sticks*count
    const m=new T.Mesh(straw?chip:pebble,paint(colors[i%colors.length]))
    const r=.024+(i*7%5)*.008
    if(straw)m.scale.set(.15,.016,.022)
    else m.scale.set(r,r*.8,r)
    m.visible=false
    scene.add(m)
    return {m,late:i/count,dx:(i*37%11/11-.5)*.24,dz:(i*53%13/13-.5)*.24}
  })
  return {
    set(t){
      for(const {m,late,dx,dz} of all){
        const u=(t-late*.6)/.4
        m.visible=u>0&&u<1
        if(!m.visible)continue
        m.position.lerpVectors(from,to,u)
        m.position.x+=dx*(1-u*.4)
        m.position.z+=dz*(1-u*.4)
        m.position.y=T.MathUtils.lerp(from.y,to.y-.14,u*u)
        m.rotation.set(u*5+late*9,u*3,u*4)
      }
    },
    remove(){for(const {m} of all)scene.remove(m)}
  }
}

export function createHauling(scene,bin,dwellers){
  let lifted=false
  const lid=open=>{
    if(open===lifted)return
    lifted=open
    const from=bin.lid.rotation.x
    // It swings up smoothly; shutting, it falls and bounces once.
    tween(bin.lid,open?220:420,(t,u)=>{
      if(open)bin.lid.rotation.x=T.MathUtils.lerp(from,-1.9,u)
      else bin.lid.rotation.x=from*(1-Math.min(1,t/.6)**2)-(t>.6?.2*Math.sin((t-.6)/.4*PI):0)
    })
  }
  // How many pans of each kind are away at the bin, and how many loads are on their way into it.
  const away=new Map()
  let pouring=0
  const shutLid=()=>{if(!pouring)lid(false)}

  // The way of the load `m`: `kind` is 'shovel', 'net' or 'pan', `pan` the dustpan it is swept into.
  return function way(m,kind,pan){
    const home=m.position.clone(),turn=m.rotation.y,{size=0,bits}=m.userData
    // A wide pile is gathered up to fit what carries it.
    const gather=size?Math.min(1,.55/size):1
    const pointer=vec(),from=vec()
    let held=null,u=0,flight=null
    const inParent=at=>m.parent.worldToLocal(at.clone())
    const blot=on=>{if(m.userData.blot)m.userData.blot.visible=on}
    const along=yaw=>vec(Math.cos(yaw),0,-Math.sin(yaw))

    // The tool slides under the load, then takes it up to the pointer.
    function place(){
      if(u<.55){
        const k=1-u/.55
        held.position.copy(from).addScaledVector(along(YAW),.55*k)
        held.rotation.z=.2*k
        m.position.copy(home)
        m.scale.setScalar(1)
        return
      }
      const k=smooth(u,.55,1)
      held.position.lerpVectors(from,pointer,k)
      held.rotation.z=-.08*k
      m.position.copy(inParent(held.position.clone().setY(held.position.y+.04*k)))
      m.scale.setScalar(T.MathUtils.lerp(1,gather,k))
    }

    function hold(point){
      stop(m)
      if(kind==='pan'){
        blot(false)
        m.position.copy(inParent(point))
        return
      }
      pointer.copy(point)
      if(!held){
        m.position.copy(home)
        m.getWorldPosition(from)
        held=(kind==='net'?net:shovel)(scene)
        held.rotation.y=YAW
        held.scale.setScalar(kind==='net'?1:1.15)
        u=0
        blot(false)
        hideCursor(true)
        lid(true)
        dwellers.hear?.(kind==='net'?'net':'scoop',m)
        tween(held,320,t=>{u=t;place()})
      }
      place()
    }

    // Let go short of the bin: the load goes back and the tool is put away.
    function back(){
      const at=m.position.clone(),size=m.scale.x,old=held
      held=null
      hideCursor(false)
      shutLid()
      if(old){
        stop(old)
        const full=old.scale.x
        tween(old,220,(t,k)=>old.scale.setScalar(full*(1-k)+.001),()=>scene.remove(old))
      }
      tween(m,260,(t,k)=>{
        m.position.lerpVectors(at,home,k)
        m.scale.setScalar(T.MathUtils.lerp(size,1,k))
        if(t===1)blot(true)
      })
    }

    // From where the load was let go into the bin.
    function launch(){
      parkCursor()
      blot(false)
      lid(true)
      pouring++
      let carrier=held
      held=null
      if(carrier)stop(carrier)
      else if(kind==='pan'){
        // A copy flies to the bin; the pan by the threshold is out of sight until it is back.
        carrier=pan.clone()
        carrier.visible=true
        scene.add(carrier)
        away.set(pan,(away.get(pan)||0)+1)
        pan.visible=false
      }else{
        carrier=(kind==='net'?net:shovel)(scene)
        carrier.rotation.y=YAW
        m.getWorldPosition(carrier.position)
      }
      const start=carrier.position.clone(),loadStart=m.getWorldPosition(vec())
      const yaw=carrier.rotation.y,lean=carrier.rotation.z,full=carrier.scale.x,wide=m.scale.x
      const tip=kind==='net'?2.4:1.05,mouth=bin.mouth.getWorldPosition(vec())
      // Where it tips, so that the lip hangs over the middle of the bin, and where the lip then is.
      const lipLocal=vec(kind==='net'?-.2:-.32*full,0,0)
      const over=mouth.clone().add(vec(0,.85,0))
      if(kind!=='net')over.addScaledVector(along(yaw),.17*full)
      const lip=lipLocal.applyEuler(new T.Euler(0,yaw,tip)).add(over)
      const crumbs=bits&&spill(scene,bits,lip,mouth)
      const enter=kind==='pan'?.24:0
      const floor=(x=0)=>{
        carrier.updateMatrixWorld(true)
        return carrier.localToWorld(vec(x,.05,0))
      }
      // The load rides on the carrier; one let go before it was scooped up glides on to it.
      const ride=(t,x=0)=>m.position.copy(inParent(loadStart.clone().lerp(floor(x),smooth(t,0,.2))))
      let shut=false
      return t=>{
        const k=smooth(t,enter,.45)
        carrier.position.lerpVectors(start,over,k)
        carrier.position.y+=Math.sin(PI*k)*.4
        // Tipped, shaken, levelled again.
        const tilt=smooth(t,.45,.58)*(1-smooth(t,.83,.92))
        carrier.rotation.z=lean*(1-k)+tip*tilt+(t>.58&&t<.8?.09*Math.sin(t*75):0)
        if(t<enter){
          // The pile slides into the pan.
          const s=t/enter
          m.position.copy(inParent(loadStart.clone().lerp(floor(),s)))
          m.scale.setScalar(T.MathUtils.lerp(wide,gather,s))
        }else if(crumbs){
          // It slides down to the lip and breaks up there.
          const s=smooth(t,.48,.7)
          ride(t,-.26*s)
          m.scale.setScalar(T.MathUtils.lerp(wide,gather,smooth(t,0,.24))*(1-.75*s))
          m.visible=t<.66
        }else{
          // A leaf, a tuft or a twig drops in whole, turning over.
          const s=Math.max(0,(t-.54)/.24)
          if(s){
            m.position.copy(inParent(lip.clone().lerp(mouth,s)))
            m.position.y=m.parent.worldToLocal(vec(0,T.MathUtils.lerp(lip.y,mouth.y-.2,s*s),0)).y
            m.rotation.set(s*4,turn+s*3,s*2)
            m.visible=s<1
          }else ride(t)
        }
        crumbs?.set((t-.48)/.44)
        if(t>.86){
          const s=smooth(t,.86,1)
          if(kind==='pan'){
            carrier.position.lerpVectors(over,start,s)
            carrier.position.y+=Math.sin(PI*s)*.4
          }else{
            carrier.position.addScaledVector(along(yaw),.3*s)
            carrier.position.y+=.25*s
            carrier.scale.setScalar(full*(1-s)+.001)
          }
        }
        if(t>.82&&!shut){
          shut=true
          pouring--
          shutLid()
          dwellers.hear?.('shut',bin.mouth)
        }
        if(t<1)return
        unparkCursor()
        m.visible=false
        crumbs?.remove()
        scene.remove(carrier)
        if(kind==='pan'){
          away.set(pan,away.get(pan)-1)
          pan.visible=!away.get(pan)
        }
      }
    }

    function apply(t){
      if(!flight){
        // A saved game is replayed: the load is simply gone.
        if(t>=1){m.visible=false;return}
        flight=launch()
      }
      flight(t)
    }

    return {hold,back,apply}
  }
}
