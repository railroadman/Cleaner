// Dirty dishes are stacked in a tub by the sink, washed one by one under the tap
// and stacked again, clean, on a tray, from which they are put away.
import * as T from 'three'
import {ball,cyl} from './models.js'

export const isDish=it=>['plates','pans','pots','cutlery','knives','boards'].includes(it.dest)
const upright=it=>['cutlery','knives'].includes(it.dest)
// Cutlery and knives stand in glasses; the rest lies flat.
export const tubPose=it=>upright(it)?1:0

// Two stacks side by side, so that neither grows into a tower.
const STACKS=[-4.79,-4.45], STACK={y:1.5,z:-1.93}, BOWL={x:-4.46,y:1.36,z:-.434}
// The clean tray: a column for each flat kind.
const READY={plates:[-4.68,-2.76],pans:[-4.68,-3.31],pots:[-4.68,-3.86],boards:[-4.25,-3.45]}
// A glass for knives, one for forks and one for spoons: in the tub and on the tray.
const glassOf=it=>it.dest==='knives'?0:it.title==='Вилка'?1:2
export const GLASSES={tub:[-1.62,-1.88,-2.14].map(z=>({x:-4.14,y:1.52,z})),ready:[-2.56,-2.82,-3.08].map(z=>({x:-4.14,y:1.52,z}))}
// The mouth of the tap.
const SPOUT={x:-4.59,y:1.83}
// Three places round a glass.
const SECONDS=3.5, OPACITY=.85, STEP=Math.PI*2/3

// Brown spots lying on the model itself, seen from above and from below.
function soil(it){
  const material=new T.MeshStandardMaterial({color:'#5a3a18',roughness:.9,transparent:true,opacity:OPACITY,depthWrite:false})
  it.p.updateWorldMatrix(true,true)
  const bounds=new T.Box3().setFromObject(it.visual,true)
  const middle=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
  it.tall=size.y
  const r=T.MathUtils.clamp(Math.min(size.x,size.z)*.16,.022,.06)
  const ray=new T.Raycaster(),spots=[]
  for(const side of [1,-1]){
    const found=[]
    for(let n=0;n<80&&found.length<4;n++){
      const a=n*2.4,d=.1+.36*((n*7)%11)/11
      const from=new T.Vector3(middle.x+Math.cos(a)*size.x*d,middle.y+side*(size.y+1),middle.z+Math.sin(a)*size.z*d)
      ray.set(from,new T.Vector3(0,-side,0))
      const hit=ray.intersectObject(it.visual,true)[0]
      if(hit&&!found.some(o=>o.distanceTo(hit.point)<r*1.6))found.push(hit.point)
    }
    spots.push(...found)
  }
  it.spots=spots.map((point,n)=>{
    const at=it.visual.worldToLocal(point.clone())
    const spot=ball(it.visual,material,at.x,at.y,at.z,r*(1+n%3*.25),.006,r*(.6+n%2*.3))
    spot.castShadow=false
    return spot
  })
  it.grime=material
}

// A washed thing is turned about its middle, so that every side of it comes under the tap,
// and it ends as it began.
function roll(it,share){
  const turn=share*Math.PI*2,middle=new T.Vector3(0,it.height*it.scale,0)
  it.p.rotation.set(turn,it.angle+turn,Math.sin(turn*2)*.45)
  it.p.position.copy(it.origin).add(middle).sub(middle.applyEuler(it.p.rotation))
  it.p.position.y+=Math.sin(share*Math.PI)*.2
}

export function createDishes(scene,items,slot){
  let stack=[],sink=null,ready=[]
  items.filter(isDish).forEach(soil)
  const water=cyl(scene,new T.MeshStandardMaterial({color:'#9fdcff',roughness:.1,transparent:true,opacity:.6,depthWrite:false}),
    SPOUT.x,(SPOUT.y+BOWL.y)/2,BOWL.z,.022,SPOUT.y-BOWL.y)
  water.castShadow=water.receiveShadow=false
  water.raycast=()=>{}
  water.visible=false
  // The tap runs over a dirty thing.
  const flow=()=>{water.visible=!!sink&&!sink.clean}
  flow()
  function finish(it){
    it.clean=true
    for(const spot of it.spots)spot.visible=false
  }
  // Where a thing now stands; the game moves it there.
  function seat(it,place,x,y,z,scale){
    it.place=place;it.scale=scale;it.angle=0
    it.origin.set(x,y,z)
    it.blob.visible=false
  }
  // Plates and pans nest a little into each other; a lidded pot does not.
  const rise=(h,o)=>h+o.tall*o.scale*(o.dest==='pots'?1:.8)
  // The first free place in the glass of its kind.
  function cup(it,place,others){
    const at=GLASSES[place][glassOf(it)]
    for(let k=0;;k++){
      const x=at.x+Math.cos(k*STEP)*.04,z=at.z+Math.sin(k*STEP)*.04
      if(k<2&&others.some(o=>Math.hypot(o.origin.x-x,o.origin.z-z)<.01))continue
      return seat(it,place,x,at.y,z,.6)
    }
  }
  return {
    slot,
    get stack(){return stack},
    get sink(){return sink},
    at(ray){
      const hit=ray.intersectObjects([slot.hit,slot.tag],false).length||ray.intersectObjects(stack.map(it=>it.p),true).length
      return hit?slot:null
    },
    add(it){
      if(upright(it))cup(it,'tub',stack.filter(upright))
      else{
        const height=x=>stack.filter(o=>!upright(o)&&Math.abs(o.origin.x-x)<.01).reduce(rise,STACK.y)
        const x=height(STACKS[0])<=height(STACKS[1])?STACKS[0]:STACKS[1]
        seat(it,'tub',x,height(x),STACK.z,.5)
      }
      stack.push(it)
      flow()
    },
    next(){
      if(sink||!stack.length)return null
      sink=stack.pop()
      seat(sink,'sink',BOWL.x,BOWL.y,BOWL.z,.9)
      flow()
      return sink
    },
    // The washed thing moves from the sink to the clean tray.
    stow(){
      const it=sink
      if(upright(it))cup(it,'ready',ready.filter(upright))
      else seat(it,'ready',READY[it.dest][0],ready.filter(o=>o.dest===it.dest).reduce(rise,STACK.y),READY[it.dest][1],.55)
      ready.push(it)
      sink=null
      flow()
      return it
    },
    // Only the top of a clean column can be taken; any of a glass can.
    top:it=>upright(it)||!ready.some(o=>o!==it&&o.dest===it.dest&&o.origin.y>it.origin.y),
    take(it){
      ready=ready.filter(o=>o!==it)
      if(it===sink)sink=null
      flow()
    },
    rub(it,seconds){
      it.rubbed=(it.rubbed||0)+seconds
      const share=Math.min(1,it.rubbed/SECONDS)
      it.grime.opacity=OPACITY*(1-share)
      roll(it,share)
      if(share===1){finish(it);flow()}
      return share
    },
    save:()=>({tub:stack.map(it=>items.indexOf(it)),sink:sink?items.indexOf(sink):-1,clean:!!sink?.clean,
      ready:ready.map(it=>items.indexOf(it))}),
    // Places and poses come with the things themselves; here only the order and the dirt.
    load(data){
      for(const it of items)if(isDish(it)&&it.done)finish(it)
      stack=(data?.tub||[]).map(i=>items[i]).filter(it=>it&&!it.done)
      sink=items[data?.sink]||null
      if(sink&&data.clean)finish(sink)
      ready=(data?.ready||[]).map(i=>items[i]).filter(it=>it&&!it.done)
      ready.forEach(finish)
      for(const it of [...stack,sink,...ready])if(it)it.blob.visible=false
      // Older saves stood the cutlery elsewhere: it goes into its glass.
      for(const [place,list] of [['tub',stack],['ready',ready]]){
        const standing=[]
        for(const it of list.filter(upright)){
          cup(it,place,standing);standing.push(it)
          it.p.position.copy(it.origin)
        }
      }
      flow()
    }
  }
}
