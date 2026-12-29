// The washing machine: its door, what turns behind the glass and the load tipped in from the basket.
import * as T from 'three'
import {group,ball,ring,add,PI} from './models.js'
import {mat} from './real.js'
import {tween,stop} from './motion.js'

const OPEN=2.7,TILT=.85,HIGH=1.35   // the door, the tipped basket and its height
const LIFT=800,STEP=200,FLY=700     // milliseconds of the pour
const BACK=700,SPIN=2600
const OUT=.25                        // share of a flight spent leaving the basket

export function createWash(ctx,make){
  const {scene,items,washer,basket}=ctx
  const laundry=items.filter(it=>it.dest==='b-basket')

  // The door hangs on the side away from the basket.
  const hinge=group(washer,.5,.82,.7),door=group(hinge,-.5,0,0)
  ring(door,mat('#c9ced2',.22,.8),0,0,0,.47,.075)
  ring(door,mat('#8d959b',.3,.7),0,0,.01,.37,.04)
  add(door,new T.Mesh(new T.CircleGeometry(.37,40),new T.MeshStandardMaterial({color:'#bfe0f0',transparent:true,opacity:.22,roughness:.05,depthWrite:false})),0,0,.015)
  // What shows in the drum once it is loaded, and the foam while it turns.
  const drum=group(washer,0,.82,.68),foam=group(drum,0,0,.012)
  ;['#f6a67f','#41528f','#f4f2ee','#e8635a','#5b7fb8','#d9a13a','#58a06b'].forEach((c,i)=>{
    const a=i*2.4,r=i?.2:0
    ball(drum,c,Math.cos(a)*r,Math.sin(a)*r,0,.13,.1,.012)
  })
  for(let i=0;i<11;i++){
    const a=i*.7,s=.03+i%3*.012
    ball(foam,'#ffffff',Math.cos(a)*.3,Math.sin(a)*.3,0,s,s,.01)
  }
  drum.visible=false

  const home=basket.position.clone(),away=new T.Vector3(.6,0,-1.75),shade=basket.children[0]
  const porthole=new T.Vector3(2.5,.82,-3.08),mouth=new T.Vector3()
  const axis=new T.Vector3(0,1,0).cross(porthole.clone().sub(away).setY(0).normalize())
  // `t` runs from the basket at home to the basket tipped towards the drum.
  function carry(t){
    const arc=Math.sin(PI*t)
    basket.position.lerpVectors(home,away,t)
    basket.position.y=.36*t*t+arc*1.1
    basket.position.z+=arc*.5
    basket.quaternion.setFromAxisAngle(axis,TILT*T.MathUtils.smoothstep(t,.5,1))
    shade.visible=t<.05
  }

  // The things on their way to the drum, with the seats they left.
  const flying=new Map()
  function send(it,k){
    let seat=flying.get(it)
    if(!seat){
      seat={parent:it.p.parent,at:it.p.position.clone(),turn:it.p.quaternion.clone(),size:it.p.scale.x,blob:it.blob.visible}
      scene.attach(it.p)
      seat.from=it.p.position.clone()
      it.blob.visible=false
      flying.set(it,seat)
    }
    // Out of the basket first, then in a high arc into the drum.
    if(k<OUT)it.p.position.lerpVectors(seat.from,mouth,k/OUT)
    else{
      const t=(k-OUT)/(1-OUT)
      it.p.position.lerpVectors(mouth,porthole,t)
      it.p.position.y+=Math.sin(PI*t)*.55
      it.p.rotateZ(.07)
    }
    it.p.scale.setScalar(seat.size*(1-.65*T.MathUtils.smoothstep(k,.7,1)))
    it.p.visible=k<1
  }
  function putBack(){
    for(const [it,seat] of flying){
      seat.parent.add(it.p)
      it.p.position.copy(seat.at);it.p.quaternion.copy(seat.turn);it.p.scale.setScalar(seat.size)
      it.p.visible=true;it.blob.visible=seat.blob
    }
    flying.clear()
  }

  let open=false,phase=null
  function rest(){
    carry(0)
    washer.position.x=2.5
    hinge.rotation.y=open?OPEN:0
    phase=null
  }
  // The end of it: the load is in the drum and the basket is empty.
  function washed(){
    putBack()
    for(const it of laundry)it.p.visible=false
    drum.visible=true;foam.visible=false
    open=false
    rest()
  }
  const job=make('Поставить стирку',0,null,[[2.5,1.2,-3.0]],{said:'Стирка запущена',wipe:washed,p:group(scene,2.5,.82,-3.0),
    blocked(){
      const it=laundry.find(it=>!it.done)
      return it?{p:it.p,text:'Сначала соберите всё бельё в корзину',tool:0}:null
    }})

  function swing(ui,to){
    const from=hinge.rotation.y
    tween(hinge,420,(_,u)=>{hinge.rotation.y=from+(to-from)*u;ui.draw()})
  }
  function spin(ui){
    phase='spin';open=false
    drum.visible=foam.visible=true
    ui.play('bathFill',washer)
    tween(washer,BACK+SPIN,t=>{
      const ms=t*(BACK+SPIN)
      carry(1-T.MathUtils.smoothstep(ms,0,BACK))
      hinge.rotation.y=OPEN*(1-T.MathUtils.smoothstep(ms,BACK*.6,BACK+200))
      drum.rotation.z=ms*.008
      washer.position.x=2.5+(ms>BACK?Math.sin(ms/18)*.008:0)
      ui.draw()
    },()=>{washed();ui.draw()})
  }
  function pour(ui){
    phase='pour'
    ui.unmark()
    stop(hinge);hinge.rotation.y=OPEN
    // The topmost goes first.
    const order=[...laundry].sort((a,b)=>b.p.position.y-a.p.position.y)
    const total=LIFT+STEP*(order.length-1)+FLY
    let sent=0
    tween(washer,total,t=>{
      const ms=t*total
      carry(T.MathUtils.smoothstep(ms,0,LIFT))
      basket.updateWorldMatrix(true,false)
      basket.localToWorld(mouth.set(0,HIGH,0))
      order.forEach((it,i)=>{
        const k=(ms-LIFT-i*STEP)/FLY
        if(k<=0)return
        if(i>=sent){sent=i+1;ui.play('place',washer)}
        send(it,Math.min(1,k))
      })
      ui.draw()
    },()=>{ui.finish(job);spin(ui)})
  }

  const controls={
    washer(ui){
      if(job.done){ui.say('Бельё уже в стирке');return}
      if(phase)return
      open=!open
      ui.unmark()
      ui.play(open?'open':'close',washer)
      swing(ui,open?OPEN:0)
      ui.say(!open?'Дверца закрыта':job.blocked()?'Сначала соберите всё бельё в корзину':'Теперь нажмите на корзину')
    },
    basket(ui){
      if(job.done||phase)return
      if(!open){ui.refuse({p:job.p,text:'Сначала откройте стиральную машину'});return}
      pour(ui)
    }
  }
  return {
    controls,
    // The basket answers a tap only when it holds all the laundry.
    ready:()=>!job.done&&!job.blocked(),
    // Leaving the room in the middle: the pour is called off, a running wash is left finished.
    pause(){
      stop(washer);stop(hinge)
      if(job.done)washed()
      else{putBack();rest()}
    }
  }
}
