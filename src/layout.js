// Preserve the first 22 indices for saved rooms. Each entry specifies a model,
// its variant, the floor clearance radius and the height of the grab point.
export const inventory=[
  ['figure',0,.202,.25],['figure',1,.21,.25],['figure',2,.21,.25],
  ['game',0,.593,.13],['game',1,.593,.13],['camera',0,.36,.24],
  ['clock',0,.39,.368],['pillow',0,.55,.18],['pillow',1,.55,.18],
  ['picture',0,.817,.05],['poster',0,.66,.05],
  ['plush',0,.329,.37],['plush',1,.338,.37],['car',0,.398,.19],['car',1,.398,.19],
  ['ball',0,.28,.27],['ball',1,.28,.27],['shirt',0,.51,.07],['shirt',1,.51,.07],
  ['book',0,.47,.08],['book',1,.47,.08],['book',2,.47,.08],
  ['figure',3,.207,.26],['figure',4,.21,.25],['book',3,.47,.08],
  ['game',2,.593,.13],['cap',0,.465,.15],['shorts',0,.456,.07],
  ['pencils',0,.205,.34],['sketch',0,.508,.05],
  ['plush',2,.385,.37],['plush',3,.34,.4],['plush',4,.34,.37],['plush',5,.34,.37],
  ['figure',5,.21,.25],['figure',6,.21,.25],['figure',7,.21,.27],['figure',8,.21,.25],['figure',9,.21,.26],
  ['wear',0,.408,.12],['wear',1,.39,.08],['socks',0,.39,.084],['wear',3,.41,.125],['wear',4,.32,.27],
  ['vehicle',0,.419,.22],['vehicle',1,.41,.24],['vehicle',2,.42,.22],['vehicle',3,.359,.26],
  ['sport',0,.26,.25],['sport',1,.26,.25],['sport',2,.26,.25],
  ['art',0,.354,.08],['art',1,.369,.04],['art',2,.207,.065],
  ['globe',0,.32,.41],['binoculars',0,.363,.141],
  ['jeans',0,.435,.085],['sweater',0,.487,.1],
  ['linen',0,.393,.072],['linen',1,.41,.075],['linen',2,.409,.078],
  ['socks',1,.39,.084],['socks',2,.39,.084],['socks',3,.39,.084]
].map(([key,i,r,height],index)=>({key,i,r,height,index,dest:destinationFor(key)}))

function destinationFor(key){
  return ({camera:'top',clock:'top',binoculars:'top',cap:'shirt',shorts:'shirt',wear:'shirt',
    jeans:'shirt',sweater:'shirt',pencils:'desk',sketch:'desk',art:'desk',vehicle:'car',sport:'ball'})[key]||key
}

export const floorSpots=[[-.957,2.917],[4.466,-2.417],[2.915,3.73],[2.684,.397],[-1.511,-2.545]]
export const crumbs=[[.372,.215],[1.239,1.397],[-1.605,1.792]]
const obstacles=[...floorSpots,...crumbs]
export const floorY=(x,z)=>x>=-2.89&&x<=1.974&&z>=-1.39&&z<=2.492?.057:.003

// The television stands on its drawers by the open side of the room, its screen facing the sofa (-x):
// `w` runs along z, `d` along x.
export const TV={x:4.8,z:.1,w:2.2,d:.78,tall:2}
// Is a thing of radius `r` there inside the stand, or out of sight behind the screen?
export function byTv(x,z,r){
  const back=TV.x-x
  if(Math.abs(back)<TV.d/2+r&&Math.abs(z-TV.z)<TV.w/2+r)return true
  // Behind the screen, is its line of sight blocked by the screen's width?
  return back>0&&back<1.5&&Math.abs(z+1.263*back-TV.z)<TV.w/2+r*.15
}

// Furniture bounds and dirt decals are shared by generation and manual drops.
export function fits(x,z,r){
  if(byTv(x,z,r))return false
  if(x-r< -5.15||x+r>5.21||z-r< -3.05||z+r>4.32)return false
  if(x-r< -3.06&&z-r<2.56)return false
  if(x-r< -3.68&&z+r>2.49)return false
  if(x+r>2.865&&z-r< -2.12)return false
  if(Math.abs(x+1.411)<.745+r&&Math.abs(z-.344)<1.216+r)return false
  return obstacles.every(([a,b])=>(x-a)**2+(z-b)**2>(r+.36)**2)
}

// Compare projected centres as well as footprints. A tall toy in the foreground
// can hide a smaller one even if they are well separated on the floor.
function project(x,z,height){
  return [.784*x-.621*z,.306*x+.386*z-.87*height]
}
const marks=obstacles.map(([x,z])=>project(x,z,floorY(x,z)))
// Loose items have their own ledges and seat positions, separate from the
// permanent display positions. A player can tidy the room in any order.
const surfaces=[]
function perch(place,forbid,x,y,z,r,high=1){
  surfaces.push({place,forbid,x,y:y+.006,z,clearance:r,high})
}
for(const z of [-1.29,-.35,.57,1.48])perch('sofa','pillow',-3.69,.971,z,.41)
for(const x of [-1.81,-1.037])perch('table','desk',x,.856,1.223,.273)
perch('table','desk',-1.013,.856,-.399,.27)
for(let j=0;j<4;j++)perch('library','book',-2.397,.282+j*.793,-3.645,.277,.54)
perch('library','globe',-2.879,3.564,-3.84,.263)
for(const y of [.276,.973,1.706,2.432,3.159])perch('wardrobe','shirt',3.93,y,-3.506,.239,.556)
for(const x of [3.417,4.428])perch('crown','shirt',x,3.942,-3.745,.407)
for(const [j,key] of ['plush','car','ball'].entries())perch('cubby',key,.488+(j-1)*1.362,.278,-3.234,.214,.57)
perch('nightstand','linen',-4.315,1.669,3.814,.281)
perch('shelf','top',1.347,2.574,-3.847,.226)
function distribute(random){
  const left=[...inventory],placed=[]
  for(const spot of [...surfaces].sort((a,b)=>a.clearance-b.clearance)){
    const options=left.filter(it=>it.dest!==spot.forbid&&it.r<=spot.clearance*1.56&&
      (spot.place!=='nightstand'||it.key!=='socks')&&
      (spot.place!=='cubby'||it.height>.17)&&
      it.height*2*Math.min(1,spot.clearance/it.r)<=spot.high)
    if(!options.length)return null
    // Reserve floor space for the two paintings by filling each ledge with a good fit.
    const largest=Math.max(...options.map(o=>o.r))
    const pool=options.filter(o=>o.r>=.74*largest)
    const item=pool[Math.floor(random()*pool.length)]
    left.splice(left.indexOf(item),1)
    const angle=.22+random()*.78
    placed.push({...item,...spot,angle,scale:Math.min(1,spot.clearance/item.r)})
  }
  return {left:left.sort((a,b)=>b.r-a.r),furniture:placed}
}
export function layout(random=Math.random){
  for(let pass=0;pass<8;pass++){
    if(pass===7){
      // Known-good fallback for a pathological random sequence.
      let seed=1
      random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    }
    const result=distribute(random)
    if(!result)continue
    const placed=[]
    const ledges=result.furniture.filter(o=>o.place==='cubby').map(o=>project(o.x,o.z,o.y+o.height*o.scale))
    for(const it of result.left){
      const {r,height,key}=it
      let best=null,score=-1
      for(let attempt=0;attempt<500;attempt++){
        const x=random()*10.36-5.15,z=random()*7.37-3.05
        if(!fits(x,z,r))continue
        const [u,v]=project(x,z,height+floorY(x,z))
        // Keep the table, nightstand and low shelves readable from the default camera.
        if(Math.abs(u+1.32)<1.37&&Math.abs(v+.995)<.77)continue
        if(Math.hypot(u+1.04,v+1.69)<r+.34)continue
        if(u< -4.63&&v<.55)continue
        if(ledges.some(([a,b])=>Math.hypot(u-a,v-b)<.39+r*.38))continue
        let gap=2
        for(const other of placed){
          if((other.x-x)**2+(other.z-z)**2<(other.r+r+.035)**2){gap=-1;break}
          gap=Math.min(gap,Math.hypot(u-other.u,v-other.v)-.4*(r+other.r))
        }
        if(gap<.175)continue
        for(const [a,b] of marks)gap=Math.min(gap,Math.hypot(u-a,v-b)-.39*r)
        if(gap<.25)continue
        const rank=gap+random()*.24
        if(rank>score){score=rank;best={...it,x,z,u,v}}
      }
      if(!best)break
      const upright=['figure','plush','camera','clock','cap','vehicle','binoculars'].includes(key)
      best.angle=upright?.67+(random()-.5)*1.12:(random()-.5)*1.38
      placed.push({...best,place:'floor',y:floorY(best.x,best.z)+.008,scale:1})
    }
    if(placed.length===result.left.length)return [...placed,...result.furniture].sort((a,b)=>a.index-b.index)
  }
  throw Error('No available room layout')
}
