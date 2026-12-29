// Dirt that is rubbed away in any position: painted sheets over a surface, or specks stuck on a fitting.
import * as T from 'three'
import {group,texture,add} from './models.js'

// A painted sheet. `at(u,v)` is the local point of the geometry under those texture coordinates.
export function sheet(parent,{geometry,at,px,paint,nu,nv,mask}){
  const map=texture(px[0],px[1],paint)
  const mesh=add(parent,new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})))
  mesh.renderOrder=2
  mesh.raycast=()=>{}
  const ctx=map.image.getContext('2d'),[w,h]=px
  function erase(u,v,strength){
    const x=u*w,y=(1-v)*h,rx=w/nu*1.15,ry=h/nv*1.15
    ctx.save()
    ctx.translate(x,y);ctx.scale(rx,ry)
    const brush=ctx.createRadialGradient(0,0,.45,0,0,1)
    brush.addColorStop(0,'rgba(0,0,0,'+strength+')');brush.addColorStop(1,'rgba(0,0,0,0)')
    ctx.globalCompositeOperation='destination-out'
    ctx.fillStyle=brush;ctx.fillRect(-1,-1,2,2)
    ctx.restore()
    map.needsUpdate=true
  }
  const cells=[]
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const u=(i+.5)/nu,v=(j+.5)/nv
    if(mask&&!mask(u,v))continue
    cells.push({mesh,local:new T.Vector3(...at(u,v)),v:0,show:strength=>erase(u,v,strength)})
  }
  return {mesh,cells,clear(){ctx.clearRect(0,0,w,h);map.needsUpdate=true}}
}
// Small spots on a fitting: each shrinks away under the cloth.
export function specks(parent,list,material,size=.035){
  const geometry=new T.SphereGeometry(size,10,8)
  const cells=list.map(([x,y,z],i)=>{
    const mesh=add(parent,new T.Mesh(geometry,material),x,y,z)
    mesh.scale.set(1+i%3*.3,.8+i%2*.3,1)
    mesh.raycast=()=>{}
    const full=mesh.scale.clone(),cell={mesh,local:new T.Vector3(),v:0}
    cell.show=()=>{mesh.scale.copy(full).multiplyScalar(1-Math.min(1,cell.v));mesh.visible=cell.v<1}
    return cell
  })
  return {cells,clear(){for(const {mesh} of cells)mesh.visible=false}}
}
// A job made of parts; each part is finished once nine tenths of it are rubbed.
export function rubbable(scene,parts,{radius=.4,speed=2.4}={}){
  const places=new WeakMap()
  function world(cell){
    let at=places.get(cell)
    if(!at){
      cell.mesh.updateWorldMatrix(true,false)
      places.set(cell,at=cell.mesh.localToWorld(cell.local.clone()))
    }
    return at
  }
  const finish=part=>{
    for(const cell of part.cells)cell.v=1
    part.clear()
  }
  const left=()=>parts.flatMap(part=>part.cells.filter(cell=>cell.v<1))
  const marker=group(scene,0,0,0)
  // The label of this job points at what is still dirty.
  function aim(){
    const cells=left()
    if(cells.length)marker.position.copy(world(cells[cells.length>>1]))
  }
  return {p:marker,aim,
    near:ray=>parts.some(part=>part.cells.some(cell=>cell.v<1&&ray.distanceToPoint(world(cell))<radius)),
    wash(ray,seconds,covered){
      let touched=false
      for(const part of parts){
        for(const cell of part.cells){
          if(cell.v>=1)continue
          const at=world(cell),d=ray.distanceToPoint(at)
          if(d>radius||covered?.(at))continue
          touched=true
          cell.v=Math.min(1,cell.v+seconds*speed*Math.min(1,1.4-d/radius))
          cell.show(cell.v>=1?1:Math.min(1,seconds*speed))
        }
        const clean=part.cells.filter(cell=>cell.v>=1).length
        if(clean<part.cells.length&&clean>=part.cells.length*.9)finish(part)
      }
      if(touched)aim()
      return touched
    },
    clean:()=>parts.every(part=>part.cells.every(cell=>cell.v>=1)),
    share:()=>1-left().length/parts.reduce((n,part)=>n+part.cells.length,0),
    save:()=>parts.map(part=>part.cells.map(cell=>cell.v>=1?1:0).join('')),
    load(bits){
      parts.forEach((part,k)=>{
        part.cells.forEach((cell,i)=>{if(bits?.[k]?.[i]==='1'){cell.v=1;cell.show(1)}})
        if(part.cells.every(cell=>cell.v>=1))part.clear()
      })
      aim()
    },
    wipe(){for(const part of parts)finish(part)},
    spots:()=>left().map(cell=>world(cell).clone())
  }
}
