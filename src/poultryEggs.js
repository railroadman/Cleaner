// Seven eggs: they lie in three nests, travel in the basket and are sorted into the trays on the table.
import * as T from 'three'
import {group,box,cyl,ball,ring,shadow,add,texture,types,PI} from './models.js'
import {bake} from './yard.js'

const KINDS=['e-sun','e-wave','e-leaf']
const TRAYS=['Лоток «Солнце»','Лоток «Волна»','Лоток «Лист»']
for(const [k,key] of KINDS.entries())types[key]=['Яйцо',TRAYS[k]]
// Half sizes of an egg of each clutch: across and up.
const SIZE=[[.075,.095],[.125,.165],[.09,.115]]
const SHELL=['#c98a4f','#fbf6ea','#f0deb4']
// The trays on the table and the cups in each.
const TRAY={x:[-1.45,0,1.45],y:.937,z:3.42}
const CUPS=[[-.3,0,.3],[0],[-.3,0,.3]]
// The basket stands on a stool to the right of the table.
const BASKET={x:2.74,y:.62,z:3.42}
const IN_BASKET=[[0,0],[.17,.02],[-.17,.02],[.08,.15],[-.08,.15],[.09,-.14],[-.09,-.14]]
// Where each egg lies in its nest. `peek` shows from under the wing, `roll` comes out in the first scene,
// the others are under the bird until it has stepped off.
const NESTS=[
  [{at:[-3.22,.085,-3.6],peek:true},{at:[-3.76,.085,-3.86]},{at:[-4.14,.085,-3.63],from:[-3.85,.16,-3.75],roll:true}],
  [{at:[-1.02,.2,-3.52],from:[-.62,.34,-3.62],roll:true}],
  [{at:[3.68,.09,-3.8]},{at:[3.96,.09,-3.72]},{at:[4.52,.09,-3.52],from:[4.05,.2,-3.66],roll:true}]
]

const speckled=texture(128,128,c=>{
  c.fillStyle=SHELL[2];c.fillRect(0,0,128,128)
  for(let i=0;i<150;i++){
    c.fillStyle=['#9a6b3f','#b98a55','#7d5533'][i%3]
    c.beginPath();c.arc((i*53)%128,(i*89+i*i*7)%128,1+i%3,0,PI*2);c.fill()
  }
})
function shell(k){
  const [r,h]=SIZE[k]
  const skin=new T.MeshStandardMaterial(k===2?{map:speckled,roughness:.45}:{color:SHELL[k],roughness:.42})
  const g=new T.Group(),egg=add(g,new T.Mesh(new T.SphereGeometry(1,24,18),skin),0,h,0)
  egg.scale.set(r,h,r)
  egg.castShadow=egg.receiveShadow=true
  return g
}

function furniture(scene){
  const still=group(scene,0,0,0)
  const stool=group(still,BASKET.x,0,BASKET.z)
  cyl(stool,'#8a5a36',0,BASKET.y-.09,0,.36,.07,.36,24)
  for(const a of [0,2.1,4.2])cyl(stool,'#8a5a36',Math.sin(a)*.22,(BASKET.y-.12)/2,Math.cos(a)*.22,.035,BASKET.y-.12,.05,8)
  const basket=group(still,BASKET.x,BASKET.y,BASKET.z)
  cyl(basket,'#b9813f',0,.01,0,.34,.1,.29,28)
  cyl(basket,'#e7bd55',0,.065,0,.3,.02,.3,28)
  for(const [y,r] of [[.01,.325],[.075,.345]])ring(basket,'#d59f55',0,y,0,r,.028).rotation.x=PI/2
  const handle=add(basket,new T.Mesh(new T.TorusGeometry(.34,.026,8,32,PI),new T.MeshStandardMaterial({color:'#a9702f',roughness:.8})),0,.07,0)
  handle.castShadow=true
  bake(still)
  // A cloth is heaped over the eggs; opened, it lies folded over the rim.
  const linen=new T.MeshStandardMaterial({color:'#e9e1cf',roughness:.9}),red=new T.MeshStandardMaterial({color:'#c9604f',roughness:.9})
  const heap=group(scene,BASKET.x,BASKET.y+.06,BASKET.z)
  const dome=add(heap,new T.Mesh(new T.SphereGeometry(1,28,10,0,PI*2,0,PI/2),linen))
  dome.scale.set(.31,.33,.3)
  dome.castShadow=dome.receiveShadow=true
  for(const x of [-.13,.13]){
    const r=Math.sqrt(1-(x/.31)**2),stripe=add(heap,new T.Mesh(new T.TorusGeometry(1,.06,6,28,PI),red),x,0,0)
    stripe.rotation.y=PI/2
    stripe.scale.set(.303*r,.333*r,.3)
  }
  const folded=group(scene,BASKET.x+.33,BASKET.y+.07,BASKET.z+.06)
  folded.rotation.z=-.7
  box(folded,'#e9e1cf',0,0,0,.18,.06,.36,.025)
  box(folded,'#c9604f',.03,.004,0,.035,.062,.365,.012)
  const hit=box(scene,new T.MeshBasicMaterial({visible:false}),BASKET.x,.8,BASKET.z,.82,.6,.75)
  const table=box(scene,hit.material,0,.93,3.4,4.5,.18,.95)
  for(const m of [hit,table])m.castShadow=m.receiveShadow=false
  return {heap,folded,hits:[hit,table],hit}
}

// A tray is one section: its eggs take the cups in turn.
function traySlot(scene,slots,k){
  const w=1.02,d=.55
  const area=group(scene,TRAY.x[k],TRAY.y+.08,TRAY.z)
  const unseen=new T.MeshBasicMaterial({visible:false})
  const hit=box(area,unseen,0,.05,0,w+.08,.36,d+.1)
  const glow=box(area,new T.MeshBasicMaterial({transparent:true,opacity:.49,color:'#6bffd1',depthWrite:false}),0,-.06,0,w,.03,d,.012)
  glow.visible=false
  for(const m of [hit,glow])m.castShadow=m.receiveShadow=false
  slots.push({p:area,key:KINDS[k],glow,hit,w,h:.5})
}

export function buildEggs({scene,items,slots,jobs},dwellers){
  const {heap,folded,hits,hit}=furniture(scene)
  const nestHit=new T.MeshBasicMaterial({visible:false})
  const nests=[[-3.7,-3.85,1.5,1.2],[-.4,-3.75,2,1.55],[3.8,-3.75,2.1,1.7]].map(([x,z,w,d])=>{
    const m=box(scene,nestHit,x,.45,z,w,.9,d)
    m.castShadow=m.receiveShadow=false
    return m
  })
  // `seen[k]`: the last egg of nest `k` has rolled out. `opened`: the cloth is off the basket.
  const seen=[false,false,false],rolls=[]
  let opened=false,n=0
  const eggs=[]
  NESTS.forEach((clutch,k)=>{
    traySlot(scene,slots,k)
    clutch.forEach((spot,i)=>{
      const [r,h]=SIZE[k]
      const p=group(scene,...spot.at),visual=add(p,shell(k))
      const blob=shadow(p,0,.002,0,r*2.6,r*2.6,.34)
      blob.raycast=()=>{}
      const egg={p,visual,blob,key:KINDS[k],dest:KINDS[k],i,title:k===1?'Белое яйцо':k?'Крапчатое яйцо':'Карамельное яйцо',
        origin:p.position.clone(),angle:0,r:r*1.3,height:h,place:'nest',scale:1,egg:true,hidden:true,top:h*2}
      items.push(egg)
      const basket=new T.Vector3(BASKET.x+IN_BASKET[n][0],BASKET.y+.07,BASKET.z+IN_BASKET[n][1])
      n++
      const job={p,tool:12,name:'Яйцо в корзину',group:'Яйца',thanks:'Яйцо в корзине!',sound:'egg',height:h*2}
      const one={egg,job,k,spot,basket,flying:false}
      job.blocked=()=>reachable(one)?null:seen[k]||!spot.roll
        ?{p:dwellers.latch(k),height:.2,text:'Яйцо под птицей: сначала выпустите её на траву'}
        :{p:dwellers.sign(k),text:'Загляните в гнездо: нажмите на знак'}
      // From the nest to the basket in an arc.
      job.apply=t=>{
        if(egg.done)return
        const from=new T.Vector3(...spot.at)
        egg.origin.copy(basket)
        egg.p.position.lerpVectors(from,basket,T.MathUtils.smoothstep(t,0,1))
        egg.p.position.y+=Math.sin(PI*t)*1.1
        egg.p.visible=true
        one.flying=t<1
      }
      jobs.push(job)
      eggs.push(one)
    })
  })

  // Can the basket take it from the nest now?
  function reachable(one){
    const {spot,k}=one
    if(spot.roll&&(!seen[k]||rolls.some(r=>r.one===one)))return false
    return !!spot.peek||!!spot.roll||dwellers.away(k)
  }
  // The first look into a nest: the bird raises itself and its last egg rolls out.
  function play(k){
    if(seen[k])return
    seen[k]=true
    const one=eggs.find(e=>e.k===k&&e.spot.roll)
    if(one.job.done)return
    rolls.push({one,t:-.45})
    dwellers.stir(k)
  }
  function update(){
    let waiting=false
    for(const one of eggs){
      const {egg,job,spot,k}=one
      if(egg.done){egg.p.visible=true;continue}
      if(job.done){
        egg.hidden=!opened
        waiting||=!opened
        egg.p.visible=true
        continue
      }
      egg.hidden=true
      egg.p.visible=!!spot.peek||(spot.roll?seen[k]:dwellers.away(k))
    }
    heap.visible=waiting
    folded.visible=!waiting
  }
  update()

  dwellers.eggs={
    tick(dt){
      for(let k=0;k<3;k++)
        if(!seen[k]&&(dwellers.focused===k||dwellers.busy(k)||dwellers.away(k)))play(k)
      for(let i=rolls.length-1;i>=0;i--){
        const r=rolls[i],{one}=r,{egg,spot}=one
        r.t+=dt/.9
        const t=T.MathUtils.clamp(r.t,0,1),at=new T.Vector3(...spot.from).lerp(new T.Vector3(...spot.at),T.MathUtils.smoothstep(t,0,1))
        if(!one.job.done){
          egg.p.position.copy(at)
          egg.p.position.y+=Math.sin(PI*t)*.08
          egg.visual.rotation.z=(1-t)*PI*2
        }
        if(t===1){egg.visual.rotation.z=0;rolls.splice(i,1)}
      }
      update()
    },
    // The basket tool pressed on a nest counts as a first look into it.
    approach(ray){
      nests.forEach((m,k)=>{if(ray.intersectObject(m,false).length)play(k)})
    },
    // Is the press on the covered basket or on the table it serves?
    covered:ray=>eggs.some(({egg,job})=>job.done&&!egg.done&&egg.hidden)&&ray.intersectObjects(hits,false).length>0,
    open(){opened=true;update()},
    basket:hit,
    // An egg still in nest `k`, or null.
    left:k=>eggs.find(e=>e.k===k&&!e.job.done)?.egg.p||null,
    // What clutch `k` still lacks: its eggs are to lie in their tray.
    missing(k){
      const one=eggs.find(e=>e.k===k&&!e.egg.done)
      if(!one)return null
      return one.job.done?{p:hit,height:0,text:'Разложите яйца по лоткам'}:{p:one.egg.p,height:.2,tool:12,text:'Соберите яйца корзиной'}
    },
    save:()=>({seen,opened}),
    load(data){
      data?.seen?.forEach((v,k)=>seen[k]=!!v)
      opened=!!data?.opened
      rolls.length=0
      for(const {egg,job,spot,basket} of eggs){
        if(egg.done)continue
        egg.origin.copy(job.done?basket:new T.Vector3(...spot.at))
        egg.p.position.copy(egg.origin)
      }
      update()
    }
  }
}

// Into the cup of its tray.
export function shelveEgg(it){
  const k=KINDS.indexOf(it.dest)
  it.p.position.set(CUPS[k][it.i],-.082,0)
  it.p.scale.setScalar(1)
  it.p.visible=true
}
