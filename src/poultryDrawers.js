// Four drawers under the table: each keeps twelve things of one group, four to a page.
import * as T from 'three'
import {group,box,cyl,ball,PI} from './models.js'
import {bake} from './yard.js'
import {emblem,oak,timber,brass,cut} from './poultry.js'

// Two on each side of the niche: the upper one first. `y` is the bottom of a drawer.
const PLACES=[[-1.335,.49],[-1.335,.2],[1.335,.49],[1.335,.2]]
const PAGES=3,WIDE=1.42,HIGH=.26,OUT=1
// The cells of a page: two on a raised step at the back, two in front.
const CELLS=[[-.34,.27,3.2],[.34,.27,3.2],[-.34,.03,3.62],[.34,.03,3.62]]

export function buildDrawers({scene,items},dwellers){
  const unseen=new T.MeshBasicMaterial({visible:false})
  const touch=(p,x,y,z,w,h,d)=>{
    const m=box(p,unseen,x,y,z,w,h,d)
    m.castShadow=m.receiveShadow=false
    return m
  }
  const lit=new T.MeshStandardMaterial({color:'#e6802f',roughness:.6}),pale=new T.MeshStandardMaterial({color:cut,roughness:.8})
  let open=null
  const drawers=PLACES.map(([x,y],k)=>{
    const g=group(scene,x,y,0),body=group(g,0,0,0)
    box(body,timber,0,.015,3.42,WIDE-.08,.03,.86)
    for(const s of [-1,1])box(body,oak[1],s*(WIDE/2-.05),.09,3.42,.04,.18,.86,.008)
    // The step the back row stands on.
    box(body,oak[2],0,.135,3.2,WIDE-.14,.24,.4,.015)
    bake(body)
    // The front is hinged at its lower edge and drops as the drawer comes out, so that nothing hides behind it.
    const front=group(g,0,0,3.88),panel=group(front,0,0,0)
    box(panel,oak[0],0,HIGH/2,-.03,WIDE,HIGH,.06,.015)
    box(panel,brass,0,HIGH/2,.01,.34,.04,.03,.01)
    bake(panel)
    emblem(front,k,-.5,HIGH/2,.01,.22)
    // The page marks are on the inner face, which looks up once the front is down.
    const dots=Array.from({length:PAGES},(_,i)=>{
      const dot=ball(front,cut,-.16+i*.16,HIGH/2,-.062,.045,.045,.02)
      dot.castShadow=false
      return dot
    })
    const hit=touch(front,0,HIGH/2,0,WIDE,HIGH,.1)
    // The open tray stands before the fronts below it: a press on it is not a press on them.
    const floor=touch(g,0,.1,3.42,WIDE,.2,.86)
    // The arrows that turn the pages, at both sides of the open drawer.
    const arrows=[-1,1].map(s=>{
      const arrow=group(scene,x+s*.9,y+.2,4.45)
      cyl(arrow,brass,0,0,0,.14,.06,.14,24).rotation.x=PI/2
      for(const a of [-1,1])box(arrow,timber,0,a*.035,.04,.035,.11,.02,.008).rotation.z=a*s*.8
      arrow.visible=false
      return {s,p:arrow,hit:touch(arrow,0,0,0,.36,.38,.2)}
    })
    return {g,front,hit,floor,arrows,dots,x,y,page:0,progress:0,list:items.filter(it=>it.drawer===k)}
  })

  // Puts the things of drawer `k` where the drawer is now. A thing in the hand is never moved by this:
  // only things of a drawer that stands fully open can be taken.
  function layout(k){
    const d=drawers[k]
    d.g.position.z=d.progress*OUT
    d.front.rotation.x=d.progress*PI/2
    d.dots.forEach((dot,i)=>dot.material=i===d.page?lit:pale)
    for(const a of d.arrows)a.p.visible=open===k&&d.progress===1
    for(const it of d.list){
      if(it.done)continue
      const [x,y,z]=CELLS[it.cell%4],shown=d.progress>0&&Math.floor(it.cell/4)===d.page
      it.scale=Math.min(1,.28/it.r,.17/it.height)
      it.origin.set(d.x+x,d.y+y,z+d.progress*OUT)
      it.p.position.copy(it.origin)
      it.p.rotation.set(0,0,0)
      it.p.scale.setScalar(it.scale)
      it.p.visible=shown
      it.blob.visible=shown
      if(it.blob.parent!==it.p){
        it.blob.position.copy(it.origin)
        it.blob.position.y+=.002
      }
      it.hidden=!(shown&&open===k&&d.progress===1)
    }
  }
  drawers.forEach((_,k)=>layout(k))

  dwellers.drawers={
    get open(){return open},
    // Opens drawer `k`, or shuts it if it is open. Only one stands open.
    toggle(k){
      open=open===k?null:k
      drawers.forEach((_,i)=>layout(i))
    },
    page(k,n){
      drawers[k].page=(n+PAGES)%PAGES
      layout(k)
    },
    // What is under the pointer: a front, or an arrow of the open drawer.
    at(ray){
      if(open!==null){
        const arrow=drawers[open].arrows.find(a=>a.p.visible&&ray.intersectObject(a.hit,false).length)
        if(arrow)return {drawer:open,arrow:arrow.s}
        const d=drawers[open]
        if(ray.intersectObject(d.hit,false).length)return {drawer:open,arrow:0}
        if(d.progress===1&&ray.intersectObject(d.floor,false).length)return null
      }
      const k=drawers.findIndex(d=>ray.intersectObject(d.hit,false).length)
      return k<0?null:{drawer:k,arrow:0}
    },
    // Brings a thing into view: its drawer opens on its page. Tells whether it lives in one.
    reveal(it){
      if(it.drawer===undefined||it.done)return false
      open=it.drawer
      drawers[open].page=Math.floor(it.cell/4)
      drawers.forEach((_,i)=>layout(i))
      return true
    },
    shown:k=>drawers[k].page,
    front:k=>drawers[k].front,
    // The open drawer with its arrows, to look at close up.
    box:k=>new T.Box3(new T.Vector3(drawers[k].x-1.05,.2,3.9),new T.Vector3(drawers[k].x+1.05,1,4.9)),
    tick(dt){
      drawers.forEach((d,k)=>{
        const goal=Number(open===k)
        if(d.progress===goal)return
        d.progress=T.MathUtils.clamp(d.progress+Math.sign(goal-d.progress)*dt/.3,0,1)
        layout(k)
      })
    },
    save:()=>({open,pages:drawers.map(d=>d.page)}),
    load(data){
      open=data?.open??null
      drawers.forEach((d,k)=>{
        d.page=data?.pages?.[k]||0
        d.progress=Number(open===k)
        layout(k)
      })
    }
  }
}
