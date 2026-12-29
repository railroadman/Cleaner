// What happens in the bathroom: seven jobs, the water, the rug, the towels and the lids.
import * as T from 'three'
import {group,box,cyl,ball,ring,plane,texture,add,PI} from './models.js'
import {mat} from './real.js'
import {tween,stop} from './motion.js'
import {sheet,specks,rubbable} from './bathRub.js'
import {createWash} from './bathWash.js'

// The inside of the tub as radius and height, the same curve as its porcelain.
const INNER=[[.01,.534],[.535,.534],[.71,.63],[.828,.955],[.888,1.44],[.928,1.542]]
const RIM=[[.94,1.552],[.99,1.566],[1.05,1.53]]
const brassy=mat('#c6a36a',.3,.8),oakTrim=mat('#b58656',.5)

let seed=11
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function blots(c,w,h,n,colors,min,max){
  for(let i=0;i<n;i++){
    c.fillStyle=colors[i%colors.length]
    c.beginPath();c.ellipse(rand()*w,rand()*h,min+rand()*(max-min),(min+rand()*(max-min))*.6,rand()*PI,0,PI*2);c.fill()
  }
}
// Keeps what was painted inside a soft ellipse.
function round(c,w,h,soft=.82){
  c.save()
  c.globalCompositeOperation='destination-in'
  c.translate(w/2,h/2);c.scale(w/2,h/2)
  const g=c.createRadialGradient(0,0,soft,0,0,1)
  g.addColorStop(0,'#000');g.addColorStop(1,'#0000')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
  c.restore()
}
// A surface of revolution with the point of the geometry under any texture coordinate.
function turned(profile){
  const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),56)
  const at=(u,v)=>{
    const s=v*(profile.length-1),i=Math.min(profile.length-2,Math.floor(s)),f=s-i
    const r=profile[i][0]+(profile[i+1][0]-profile[i][0])*f,y=profile[i][1]+(profile[i+1][1]-profile[i][1])*f
    return [r*Math.sin(u*PI*2),y,r*Math.cos(u*PI*2)]
  }
  return {geometry,at}
}
const flatSheet=(w,h)=>({geometry:new T.PlaneGeometry(w,h),at:(u,v)=>[(u-.5)*w,(v-.5)*h,0]})

export function createBathWork(ctx,surfaces,anchors,spots){
  const {scene,items,slots,jobs,props,lighting}=ctx
  const thing=id=>items.find(it=>it.id===id)
  const slot=key=>slots.find(s=>s.key===key)
  const {x,z,a,b}=anchors.tub,tub=surfaces.tubShape.group

  // The mirror in its oak frame, showing the window across the room.
  const [mx,my,mz]=anchors.mirror
  const reflection=texture(256,340,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,h)
    g.addColorStop(0,'#cfe6ee');g.addColorStop(.5,'#eef4ee');g.addColorStop(1,'#d9cdb8')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#fbf8f2';c.fillRect(28,62,108,150)
    c.fillStyle='#a9cf8a';c.fillRect(36,70,92,134)
    for(let i=0;i<60;i++){c.fillStyle=['#7fae5c','#c8e09a','#5f9148'][i%3];c.beginPath();c.arc(40+rand()*84,74+rand()*126,4+rand()*8,0,PI*2);c.fill()}
    c.fillStyle='#fbf8f2';c.fillRect(79,70,6,134);c.fillRect(36,134,92,6)
    c.fillStyle='#ffffff55';c.beginPath();c.moveTo(170,0);c.lineTo(215,0);c.lineTo(95,h);c.lineTo(60,h);c.fill()
  })
  const glass=add(scene,new T.Mesh(new T.CircleGeometry(1,56),new T.MeshBasicMaterial({map:reflection})),mx,my,mz)
  glass.scale.set(.66,.9,1)
  const frame=ring(scene,oakTrim,mx,my,mz+.03,1,.11)
  frame.scale.set(.72,.97,1)
  const bead=ring(scene,mat('#d9a86a',.45),mx,my,mz+.11,1,.035)
  bead.scale.set(.66,.9,1)

  // Water in the tub and the two running taps.
  const water=add(scene,new T.Mesh(new T.CircleGeometry(1,56),new T.MeshStandardMaterial({color:'#8fd4ec',transparent:true,opacity:.62,roughness:.1,depthWrite:false})),x,1,z)
  water.rotation.x=-PI/2
  water.raycast=()=>{}
  const flow=new T.MeshBasicMaterial({color:'#bfeaff',transparent:true,opacity:.75,depthWrite:false})
  const [tx,,tz]=anchors.tapBath
  const bathStream=cyl(scene,flow,tx,1.5,tz+.36,.026,.82,.038,10)
  const [sx,,sz]=anchors.tapSink
  const sinkStream=cyl(scene,flow,sx,2.09,sz+.21,.022,.26,.028,10)
  bathStream.castShadow=sinkStream.castShadow=false
  bathStream.visible=sinkStream.visible=false
  let level=1,draining=false,filling=false
  const radiusAt=y=>{
    for(let i=1;i<INNER.length;i++){
      const [r0,y0]=INNER[i-1],[r1,y1]=INNER[i]
      if(y<=y1)return r0+(r1-r0)*Math.max(0,(y-y0)/(y1-y0||1))
    }
    return INNER.at(-1)[0]
  }
  function setLevel(value){
    level=value
    const [low,high]=anchors.tub.water,y=low+(high-low)*value,r=radiusAt(y)*.99
    water.visible=value>.015
    water.position.y=y
    water.scale.set(a*r,b*r,1)
    // The stream falls from the spout to the water.
    const fall=1.91-Math.max(.9,y)
    bathStream.scale.y=fall/.82
    bathStream.position.y=1.91-fall/2
  }
  setLevel(1)

  // The plug on its chain.
  const plug=group(scene,...anchors.plug)
  for(let i=0;i<9;i++)ball(plug,brassy,.02*i,-i*.07,0,.022)
  const stopper=cyl(plug,brassy,.2,-.66,0,.09,.06,.09,16)
  ring(plug,brassy,0,.07,0,.055,.015)

  // Six cleaning jobs and the wash.
  const sparks=list=>list.map(at=>group(scene,...at))
  const make=(name,tool,rub,points,more={})=>{
    const job={name,group:name,tool,own:true,done:false,said:name,p:rub?.p,sparks:sparks(points),sweep(){},blocked:()=>null,
      ...(rub&&{near:rub.near,wash:rub.wash,share:rub.share,clean:rub.clean,save:rub.save,load:rub.load,wipe:rub.wipe,spots:rub.spots,aim:rub.aim}),...more}
    jobs.push(job)
    return job
  }
  const drain=make('Спустить воду',0,null,[[x,1.3,z]],{p:group(scene,...anchors.plug),wipe(){setLevel(0)}})

  const inner=turned(INNER),rim=turned(RIM)
  const scum=(c,w,h)=>{
    c.fillStyle='#b59a6a66';c.fillRect(0,0,w,h)
    blots(c,w,h,230,['#8a6f4488','#c9b38a77','#6f5a3a66'],3,20)
    // The line the water left.
    c.fillStyle='#7a603c99';c.fillRect(0,h*.2,w,6)
  }
  const tubRub=rubbable(scene,[inner,rim].map((shape,k)=>{
    const part=sheet(tub,{...shape,px:[1024,k?64:256],paint:scum,nu:k?36:26,nv:k?1:7})
    part.mesh.scale.set(a,1,b)
    return part
  }),{radius:.52})
  const tubJob=make('Вымыть ванну',11,tubRub,[[x,1.2,z-1],[x,1.2,z+1],[x+.5,1.6,z],[x-.6,1.6,z+.4]],
    {blocked:()=>level>0?{p:drain.p,text:'Сначала спустите воду',tool:0}:null})

  const fog=sheet(scene,{geometry:new T.CircleGeometry(1,56),at:(u,v)=>[2*u-1,2*v-1,0],px:[256,340],nu:8,nv:11,
    mask:(u,v)=>Math.hypot(2*u-1,2*v-1)<.98,paint(c,w,h){
      c.fillStyle='#eef4f7b0';c.fillRect(0,0,w,h)
      blots(c,w,h,90,['#ffffffaa','#c3d2d899'],3,14)
      c.strokeStyle='#9fb0b8aa';c.lineWidth=7;c.lineCap='round'
      for(let i=0;i<9;i++){const px=rand()*w,py=rand()*h;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+30,py-20,px+55,py+25);c.stroke()}
      // Fingerprints.
      c.lineWidth=2;c.strokeStyle='#6f828c'
      for(const [px,py] of [[70,250],[190,110]])for(let r=4;r<22;r+=4){c.beginPath();c.ellipse(px,py,r*.7,r,.5,0,PI*2);c.stroke()}
    }})
  fog.mesh.position.set(mx,my,mz+.012)
  fog.mesh.scale.set(.66,.9,1)
  make('Протереть зеркало',2,rubbable(scene,[fog],{radius:.3}),[[mx-.3,my+.4,mz+.1],[mx+.25,my,mz+.1],[mx-.1,my-.5,mz+.1]])

  const [bx,by,bz]=anchors.basin
  const soap=sheet(scene,{...flatSheet(1.2,.68),px:[384,224],nu:9,nv:5,paint(c,w,h){
    c.fillStyle='#d9d3bd55';c.fillRect(0,0,w,h)
    blots(c,w,h,70,['#6fc3a0cc','#ffffffcc','#b7a98a99'],4,20)
    round(c,w,h,.75)
  }})
  soap.mesh.rotation.x=-PI/2
  soap.mesh.position.set(bx,by,bz)
  const covering=(it,cx,cz,r,y)=>it&&!it.done&&Math.hypot(it.origin.x-cx,it.origin.z-cz)<r&&it.origin.y>y
  make('Вымыть раковину',2,rubbable(scene,[soap],{radius:.3}),[[bx-.3,by+.1,bz],[bx+.3,by+.1,bz]],{blocked(){
    const it=[11,46].map(thing).find(it=>covering(it,bx,bz,.75,1.8))
    return it?{p:it.p,text:'Сначала уберите: '+it.title,tool:0}:null
  }})

  const lime=mat('#e9e6da',.95)
  const onSink=specks(scene,[[sx,2.05,sz-.12],[sx,2.22,sz-.13],[sx,2.38,sz-.04],[sx,2.37,sz+.12],[sx,2.23,sz+.22],[sx-.23,2.18,sz-.13],[sx+.23,2.18,sz-.13],[sx-.23,2.0,sz-.11],[sx+.23,2.0,sz-.11]],lime,.036)
  const onBath=specks(scene,[[tx-.2,1.84,tz+.05],[tx+.2,1.84,tz+.05],[tx-.2,1.68,tz+.05],[tx+.2,1.68,tz+.05],[tx,1.98,tz+.09],[tx,2.02,tz+.22],[tx,1.93,tz+.37],[tx,2.11,tz+.06]],lime,.034)
  make('Отполировать смесители',2,rubbable(scene,[onSink,onBath],{radius:.28,speed:2}),[[sx,2.28,sz+.05],[tx,1.95,tz+.15]])

  const wet=(prints)=>(c,w,h)=>{
    c.fillStyle='#5a9fc47a'
    for(let i=0;i<9;i++){c.beginPath();c.ellipse(w/2+(rand()-.5)*w*.45,h/2+(rand()-.5)*h*.45,w*(.14+rand()*.16),h*(.13+rand()*.15),rand()*PI,0,PI*2);c.fill()}
    blots(c,w,h,16,['#ffffff88'],3,12)
    round(c,w,h,.8)
    if(prints){
      c.fillStyle='#43708c99'
      for(let i=0;i<4;i++){
        const px=w*(.2+i*.2),py=h*(.38+i%2*.28)
        c.beginPath();c.ellipse(px,py,10,18,1.3,0,PI*2);c.ellipse(px+24,py-4,8,8,0,0,PI*2);c.fill()
      }
    }
  }
  const puddles=anchors.puddles.map(([px,pz,w,d],i)=>{
    const part=sheet(scene,{...flatSheet(w,d),px:[256,208],nu:6,nv:5,paint:wet(i===4),
      mask:(u,v)=>Math.hypot(2*u-1,2*v-1)<1.1})
    part.mesh.rotation.x=-PI/2
    part.mesh.position.set(px,i?.014:.012,pz)
    return part
  })
  const floorRub=rubbable(scene,puddles,{radius:.45,speed:2.8})
  const floor=make('Высушить пол',1,floorRub,anchors.puddles.map(([px,pz])=>[px,.2,pz]))
  for(const job of jobs)job.aim?.()
  const wash=createWash(ctx,make)

  // The rug: crumpled over a puddle, rolled up on the dry side, then laid out again.
  const rug=thing(34)
  function rollRug(){
    const [rx,ry,rz]=spots.rugRolled
    rug.look('rolled');rug.r=.45;rug.height=.22
    rug.place='rest';rug.angle=0
    rug.origin.set(rx,ry+.008,rz)
  }
  slot('b-rug').blocked=()=>floor.done?null:{p:floor.p,text:'Сначала высушите пол',tool:1}

  // Towels start spread out and are accepted only folded.
  const towels=items.filter(it=>it.id>=24&&it.id<=29)
  for(const it of towels)it.unfolded=true
  const span=it=>it.id<27?.4:.28
  const arrow=group(scene,0,0,0)
  const amber=new T.MeshBasicMaterial({color:'#eda51e',depthTest:false,transparent:true})
  const shaft=box(arrow,amber,0,0,0,1,.02,.04),head=cyl(arrow,amber,0,0,0,0,.16,.09,3)
  head.rotation.z=-PI/2
  shaft.renderOrder=head.renderOrder=4
  arrow.visible=false
  arrow.traverse(o=>o.raycast=()=>{})
  function guide(it){
    arrow.visible=!!it?.unfolded
    if(!arrow.visible)return
    const w=span(it)*2
    arrow.position.copy(it.p.position);arrow.position.y+=.16
    arrow.rotation.y=it.p.rotation.y
    shaft.scale.x=w-.1
    head.position.x=w/2
  }
  // `t` runs from the spread towel to the half folded one.
  function folding(it,t){
    const {loose}=it.looks
    loose.scale.x=1-.5*t
    loose.position.x=span(it)*.5*t
  }
  function fold(it,animate=true){
    it.unfolded=false
    folding(it,0)
    it.look('stored')
    it.height=it.id<27?.19:.1
    it.r=it.id<27?.3:.25
    arrow.visible=false
    if(!animate)return
    const {stored}=it.looks
    tween(stored,320,(t,u)=>{stored.scale.set(1+.35*(1-u),.25+.75*u,1+.1*(1-u))})
  }
  // The two ends of the guide in world space: from the marked edge to the far one.
  const edges=it=>{
    it.p.updateWorldMatrix(true,false)
    return [-1,1].map(s=>it.p.localToWorld(new T.Vector3(s*(span(it)-.02),.07,0)))
  }

  // Taps and the plug are worked by the bare hand.
  const hits=[['plug',anchors.plug[0]+.05,anchors.plug[1]-.2,anchors.plug[2],.45,.75,.4],
    ['tapBath',tx,1.95,tz+.1,.75,.85,.55],['tapSink',sx,2.15,sz+.1,.8,.5,.55],
    ['washer',2.5,.82,-3.02,1.1,1.1,.2],['basket',4.3,.75,-3.7,1.15,1.5,1.15]].map(([name,px,py,pz,w,h,d])=>{
    const mesh=box(scene,new T.MeshBasicMaterial({visible:false}),px,py,pz,w,h,d)
    mesh.castShadow=mesh.receiveShadow=false
    mesh.userData.control=name
    return mesh
  })
  const wave=ring(scene,flow,x,1.2,z,.25,.015)
  wave.rotation.x=PI/2
  wave.visible=false
  wave.raycast=()=>{}
  function ripple(at,draw){
    wave.visible=true
    tween(wave,700,t=>{
      wave.position.set(at.x,water.position.y+.02,at.z)
      wave.scale.setScalar(.4+2*t)
      flow.opacity=.75*(1-t)
      draw()
    },()=>{wave.visible=false;flow.opacity=.75;draw()})
  }
  function halt(){
    stop(water)
    draining=filling=false
    bathStream.visible=false
  }
  // Running water is heard in short stretches, so it falls silent as soon as it stops.
  const gurgle=(ui,name,at)=>{
    const now=performance.now()
    if(now<heard)return
    heard=now+800
    ui.play(name,at)
  }
  let heard=0
  // `ui` carries what only the game can do: draw, sound, say, refuse, finish a job and save.
  const controls={
    ...wash.controls,
    plug(ui){
      if(draining)return
      const wet=items.filter(it=>!it.done&&it.place==='water')
      if(wet.length){
        for(const it of wet)ripple(it.origin,ui.draw)
        ui.refuse({p:wet[0].p,text:'Сначала достаньте вещи из воды'})
        return
      }
      if(level<=0){ui.say('Ванна уже пуста');return}
      halt()
      draining=true
      stopper.position.y=-.42
      ui.save()
      const from=level
      heard=0
      tween(water,Math.max(300,2600*from),t=>{setLevel(from*(1-t));gurgle(ui,'bathDrain',plug);ui.draw()},()=>{
        draining=false
        ui.play('drip',plug)
        if(drain.done){ui.say('Вода спущена');ui.save()}
        else ui.finish(drain)
      })
    },
    tapBath(ui){
      if(filling){halt();ui.say('Вода выключена');ui.save();ui.draw();return}
      if(level>=1){ui.say('Ванна полная');return}
      halt()
      filling=true
      bathStream.visible=true
      stopper.position.y=-.66
      ui.say('Вода набирается')
      const from=level
      heard=0
      tween(water,7000*(1-from),t=>{setLevel(from+(1-from)*t);gurgle(ui,'bathFill',plug);ui.draw()},()=>{halt();ui.save();ui.draw()})
    },
    tapSink(ui){
      sinkStream.visible=!sinkStream.visible
      if(sinkStream.visible)ui.play('bathFill',sinkStream)
      ui.say(sinkStream.visible?'Вода течёт':'Вода выключена')
      ui.draw()
    }
  }

  const inWork=()=>jobs.filter(job=>job.wash&&!job.done)
  lighting.bath={
    anchors,
    // Rubbing with a tool: the job under the pointer, or what stands in its way.
    wash(ray,tool,seconds,covered){
      const job=inWork().find(job=>job.tool===tool&&job.near(ray))
      if(!job)return null
      const need=job.blocked()
      if(need)return {need}
      const touched=job.wash(ray,seconds,job===floor?covered:undefined)
      return {job,touched,share:job.share(),done:job.clean()}
    },
    jobAt:(ray,tool)=>inWork().find(job=>(tool===undefined||job.tool===tool)&&job.near(ray))||null,
    control(ray){
      const hit=ray.intersectObjects(hits,false).find(h=>h.object.userData.control!=='basket'||wash.ready())
      return hit?{name:hit.object.userData.control,press:controls[hit.object.userData.control]}:null
    },
    // Where a thing may be put down for a while: the bench or the top of the vanity.
    rest(ray){
      for(const [x0,x1,z0,z1,y] of anchors.rests){
        const at=ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3())
        if(at&&at.x>x0&&at.x<x1&&at.z>z0&&at.z<z1)return at
      }
      return null
    },
    lid:it=>props.find(prop=>prop.p&&prop.kind.endsWith('-lid')&&prop.slot.key===it.dest),
    lids:()=>props.filter(prop=>prop.kind?.endsWith('-lid')),
    drawers:()=>props.filter(prop=>prop.kind?.startsWith('drawer-')),
    rug,rollRug,guide,fold,folding,edges,
    level:()=>level,
    pause(){halt();wash.pause()},
    save:()=>({water:level,folded:towels.filter(it=>!it.unfolded).map(it=>it.id),
      tub:tubJob.save(),mirror:jobs[2].save(),sink:jobs[3].save(),taps:jobs[4].save(),floor:floor.save()}),
    load(data){
      if(!data)return
      setLevel(data.water??1)
      stopper.position.y=level>0?-.66:-.42
      for(const [key,job] of [['tub',tubJob],['mirror',jobs[2]],['sink',jobs[3]],['taps',jobs[4]],['floor',floor]])if(!job.done)job.load(data[key])
      for(const it of towels)if(data.folded?.includes(it.id))fold(it,false)
      const [rx,,rz]=spots.rugRolled
      if(!rug.done&&Math.hypot(rug.origin.x-rx,rug.origin.z-rz)<.2)rollRug()
    },
    // Screen points of everything that can be touched, for the tests.
    places(project){
      const at=(object,lift=0)=>project(object.localToWorld(new T.Vector3(0,lift,0)))
      return {
        items:Object.fromEntries(items.filter(it=>!it.done).map(it=>[it.id,at(it.p,it.height)])),
        slots:Object.fromEntries(slots.map(s=>[s.key,at(s.p)])),
        controls:Object.fromEntries(hits.map(hit=>[hit.userData.control,at(hit)])),
        drawers:Object.fromEntries(props.filter(p=>p.kind?.startsWith('drawer-')).map(p=>[p.slot.key,at(p.front,0)])),
        edges:Object.fromEntries(towels.filter(it=>it.unfolded&&!it.done).map(it=>[it.id,edges(it).map(project)])),
        rests:anchors.rests.map(([x0,x1,z0,z1,y])=>project(new T.Vector3((x0+x1)/2,y,(z0+z1)/2))),
        jobs:Object.fromEntries(jobs.slice(1,6).map((job,i)=>[['tub','mirror','sink','taps','floor'][i],job.done?[]:job.spots().map(project)]))
      }
    }
  }
}
