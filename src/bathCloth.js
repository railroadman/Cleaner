// Soft things of the bathroom: cloth painted flat, cut along its own outline and laid in creases.
import * as T from 'three'
import {add,cyl,texture,PI} from './models.js'
import {mat} from './real.js'
import {terry,tube as strand} from './bathArt.js'

let seed=7
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Cloth `w` by `d`: `draw` paints it in its own measures, `bend` lays every point of it.
export function sheet(p,w,d,draw,bend,{layers=2,gap=.012,rough=.96}={}){
  const scale=512/Math.max(w,d)
  const map=texture(Math.round(w*scale),Math.round(d*scale),(c,cw,ch)=>{
    c.setTransform(scale,0,0,scale,cw/2,ch/2)
    draw(c)
    // The weave.
    inside(c,()=>{
      for(let i=0;i<2600;i++){
        c.fillStyle=i%2?'#ffffff1c':'#3a26181a'
        c.fillRect((rand()-.5)*w,(rand()-.5)*d,.007,.007)
      }
    })
  })
  const geo=new T.PlaneGeometry(w,d,Math.round(w*56)+2,Math.round(d*56)+2).rotateX(-PI/2),at=geo.attributes.position
  for(let i=0;i<at.count;i++)at.setXYZ(i,...bend(at.getX(i),at.getZ(i)))
  geo.computeVertexNormals()
  // The layers below give the cut edge its thickness.
  for(let k=0;k<layers;k++){
    const m=add(p,new T.Mesh(geo,mat(k?'#cbc0b6':'#ffffff',rough,0,{map,alphaTest:.5,side:T.DoubleSide})),0,-k*gap,0)
    m.castShadow=m.receiveShadow=true
  }
}
// Lying flat with its creases, each [x, z, angle, half length, height].
export function lie(creases=[],base=.032){
  return (x,z)=>{
    let y=base+Math.sin(x*31+z*11)*Math.sin(z*27-x*13)*.005
    for(const [cx,cz,a,len,h] of creases){
      const dx=x-cx,dz=z-cz,along=dx*Math.cos(a)+dz*Math.sin(a),across=dz*Math.cos(a)-dx*Math.sin(a)
      y+=h*Math.exp(-((across/.035)**2)-((along/len)**2))
    }
    return [x,y,z]
  }
}

// Painting. Points are [x, z], or [bend x, bend z, x, z] for a curved side.
function outline(c,points){
  c.beginPath()
  points.forEach((at,i)=>{
    if(!i)c.moveTo(...at)
    else if(at.length===4)c.quadraticCurveTo(...at)
    else c.lineTo(...at)
  })
  c.closePath()
}
// What is painted inside stays within the cloth already there.
export function inside(c,paint){
  c.save()
  c.globalCompositeOperation='source-atop'
  paint()
  c.restore()
}
// A piece of the garment with the shade of its hem.
export function piece(c,color,points){
  outline(c,points)
  c.fillStyle=color;c.fill()
  c.save();c.clip()
  c.strokeStyle='#00000033';c.lineWidth=.028;c.stroke()
  c.restore()
}
export function line(c,color,width,points,dash=[]){
  inside(c,()=>{
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.setLineDash(dash)
    c.beginPath()
    points.forEach((at,i)=>{
      if(!i)c.moveTo(...at)
      else if(at.length===4)c.quadraticCurveTo(...at)
      else c.lineTo(...at)
    })
    c.stroke()
  })
}
export function dot(c,color,x,z,rx,rz=rx,turn=0){
  inside(c,()=>{c.fillStyle=color;c.beginPath();c.ellipse(x,z,rx,rz,turn,0,PI*2);c.fill()})
}
// The light and the shade that make the creases show.
function folds(c,creases){
  inside(c,()=>{
    for(const [x,z,a,len,h] of creases){
      c.save();c.translate(x,z);c.rotate(a);c.scale(len,.03)
      for(const [off,color] of [[.8,'#2a181c'],[-.8,'#ffffff']]){
        const g=c.createRadialGradient(0,off,0,0,off,1)
        g.addColorStop(0,color+(Math.min(.9,h*9)*110|0).toString(16).padStart(2,'0'));g.addColorStop(1,color+'00')
        c.fillStyle=g;c.fillRect(-1,off-1,2,2)
      }
      c.restore()
    }
  })
}
// A spot with soft splashes round it.
export function stain(c,x,z,r,color='#76502e'){
  dot(c,color+'8c',x,z,r,r*.72,x*9)
  dot(c,color+'66',x+r*.4,z-r*.2,r*.7,r*.55,z*7)
  dot(c,color+'99',x-r*.3,z+r*.25,r*.42,r*.34)
  for(let i=0;i<5;i++){const a=i*2.4+x*11;dot(c,color+'aa',x+Math.cos(a)*r*1.35,z+Math.sin(a)*r,r*(.08+i%3*.05))}
}
// One garment on the floor: painted by `draw`, creased along `creases`.
function garment(p,draw,creases,base,options){
  sheet(p,.8,.8,c=>{draw(c);folds(c,creases)},lie(creases,base),options)
}

const star=(c,x,z,r,color)=>inside(c,()=>{
  c.fillStyle=color;c.beginPath()
  for(let i=0;i<10;i++){const a=i*PI/5-PI/2,k=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*k,z+Math.sin(a)*k)}
  c.fill()
})

function tee(p){
  const peach='#f6a67f'
  garment(p,c=>{
    piece(c,peach,[[-.17,-.26],[-.08,-.27],[0,-.18,.08,-.27],[.17,-.26],[.31,-.13],[.23,-.03],[.17,-.1],[.14,.08,.19,.27],[0,.31,-.19,.27],[-.14,.08,-.17,-.1],[-.23,-.03],[-.31,-.13]])
    line(c,'#fff4e6',.022,[[-.08,-.265],[0,-.175,.08,-.265]])
    for(const s of [-1,1])line(c,'#c97750',.007,[[s*.29,-.11],[s*.215,-.035]],[.012,.01])
    for(let i=0;i<9;i++){const a=i*PI*2/9;line(c,'#fff0b0',.012,[[Math.cos(a)*.05,Math.sin(a)*.05],[Math.cos(a)*.078,Math.sin(a)*.078]])}
    dot(c,'#ffe27a',0,0,.038)
    stain(c,.07,.15,.055);stain(c,-.09,-.07,.035,'#8a2f2a')
  },[[-.05,.12,.5,.2,.045],[.08,.02,-.9,.16,.035],[-.12,-.1,1.3,.1,.025],[.05,.23,.1,.15,.028]])
  // One sleeve folded back over the chest.
  garment(p,c=>piece(c,'#ee9a72',[[.16,-.26],[.31,-.13],[.11,-.01],[.05,-.11]]),[[.17,-.13,.9,.1,.02]],.07,{layers:1})
}
function pyjama(p){
  const navy='#41528f'
  garment(p,c=>{
    piece(c,navy,[[-.17,-.31],[.17,-.31],[.19,-.1,.24,.08],[.29,.3],[.11,.35],[.08,.12,0,-.04],[-.05,.14,-.12,.21],[-.21,.36],[-.36,.26],[-.24,.07,-.19,-.1]])
    line(c,'#2c3a6b',.055,[[-.18,-.28],[.18,-.28]])
    line(c,'#8fa0d6',.006,[[-.17,-.263],[.17,-.263]],[.012,.01])
    line(c,'#f4e9d0',.012,[[-.01,-.27],[-.06,-.19,-.035,-.13]]);line(c,'#f4e9d0',.012,[[.01,-.27],[.07,-.2,.06,-.12]])
    line(c,'#2c3a6b',.008,[[0,-.25],[.01,-.04]])
    for(const [x,z] of [[-.1,-.17],[.1,-.09],[-.12,.03],[.17,.15],[.2,.26],[-.21,.17],[-.27,.27],[.06,-.19],[.13,.03],[-.17,-.07]])star(c,x,z,.025,'#ffdf6a')
    line(c,'#ffdf6a',.012,[[.11,.31],[.28,.27]]);line(c,'#ffdf6a',.012,[[-.33,.23],[-.19,.32]])
    stain(c,.14,.08,.05);stain(c,-.2,.21,.04)
  },[[-.08,.02,1.1,.2,.045],[.13,.1,1.4,.18,.035],[-.2,.16,-.6,.12,.035],[0,-.14,.2,.18,.025]])
}
function jeans(p){
  garment(p,c=>{
    piece(c,'#4a70a8',[[-.18,-.32],[.18,-.32],[.19,-.12,.22,.03],[.21,.19,.31,.32],[.14,.36],[.04,.14,0,-.05],[-.04,.14,-.07,.36],[-.25,.35],[-.21,.1,-.2,-.1]])
    // Twill, and the faded knees.
    for(let x=-.6;x<.4;x+=.016)line(c,'#ffffff14',.004,[[x,-.4],[x+.3,.4]])
    for(const [x,z] of [[-.13,.14],[.14,.12]])dot(c,'#b9d0ee40',x,z,.045,.09)
    line(c,'#35568a',.045,[[-.19,-.295],[.19,-.295]])
    line(c,'#e6a54a',.005,[[-.19,-.27],[.19,-.27]],[.014,.01])
    for(const x of [-.14,-.07,.07,.14])line(c,'#6b8ec2',.014,[[x,-.32],[x,-.26]])
    for(const s of [-1,1]){
      line(c,'#e6a54a',.005,[[s*.075,-.265],[s*.09,-.17,s*.19,-.15]],[.014,.01])
      line(c,'#35568a',.008,[[s*.075,-.265],[s*.09,-.165,s*.19,-.14]])
    }
    line(c,'#e6a54a',.005,[[.02,-.27],[.03,-.17,0,-.12]],[.014,.01])
    line(c,'#35568a',.008,[[0,-.27],[0,-.05]])
    dot(c,'#d9a852',0,-.295,.016)
    line(c,'#8fb0d8',.026,[[-.25,.315],[-.07,.33]]);line(c,'#8fb0d8',.026,[[.14,.33],[.3,.29]])
    stain(c,.13,.16,.065);stain(c,-.15,.06,.05);stain(c,-.16,.27,.035)
  },[[-.13,.1,.15,.13,.05],[-.15,.19,-.25,.1,.035],[.12,.06,-.5,.14,.045],[.17,.2,.4,.1,.04],[-.02,-.16,.6,.18,.025]])
}
function plaid(c){
  inside(c,()=>{
    for(let x=-.42;x<.42;x+=.095){
      c.fillStyle='#6d182a66';c.fillRect(x,-.4,.036,.8);c.fillRect(-.4,x,.8,.036)
      c.fillStyle='#ffe9d499';c.fillRect(x+.06,-.4,.006,.8);c.fillRect(-.4,x+.06,.8,.006)
    }
  })
}
function shirt(p){
  const red='#d9544a'
  garment(p,c=>{
    piece(c,red,[[-.11,-.29],[0,-.23],[.11,-.29],[.2,-.25],[.3,-.1,.39,.11],[.29,.16],[.23,.02,.17,-.06],[.15,.1,.19,.29],[0,.34,-.19,.29],[-.16,.06,-.19,-.24]])
    plaid(c)
    line(c,'#f4cfc0',.032,[[0,-.22],[0,.32]])
    for(const z of [-.14,-.02,.1,.22])dot(c,'#4a2a32',0,z,.012)
    line(c,'#8f2f3a',.006,[[.06,-.1],[.06,.0],[.14,.0],[.14,-.1],[.06,-.1]])
    line(c,'#8f2f3a',.02,[[.3,.1],[.37,.07]])
    for(const s of [-1,1]){
      piece(c,'#e8786c',[[s*.11,-.3],[0,-.235],[s*.05,-.16],[s*.14,-.22]])
    }
    stain(c,.09,.17,.05);stain(c,-.1,.24,.035)
  },[[-.04,.14,1.2,.17,.04],[.09,.06,-.4,.14,.03],[.26,.03,.9,.1,.035],[-.08,.25,.15,.14,.03]])
  // The other sleeve thrown across.
  garment(p,c=>{
    piece(c,red,[[-.2,-.25],[-.1,-.23],[-.04,-.05,.17,.09],[.11,.17],[-.1,.03,-.22,-.13]])
    plaid(c)
    line(c,'#8f2f3a',.022,[[.165,.075],[.105,.155]])
    dot(c,'#fbe3d6',.12,.115,.01)
  },[[-.09,-.07,-.7,.1,.03],[.04,.06,.9,.08,.025]],.075,{layers:1})
}
function dress(p){
  const teal='#3fa9a4'
  garment(p,c=>{
    piece(c,teal,[[-.1,-.33],[-.05,-.33],[0,-.26,.05,-.33],[.1,-.33],[.21,-.26,.2,-.17],[.13,-.15],[.1,-.06],[.2,.08,.32,.29],[.24,.36,.15,.31],[.08,.37,0,.32],[-.08,.37,-.15,.31],[-.24,.36,-.32,.29],[-.2,.08,-.1,-.06],[-.13,-.15],[-.2,-.17],[-.21,-.26,-.1,-.33]])
    for(let row=0;row<11;row++)for(let col=0;col<10;col++)dot(c,'#f4fbf6',-.36+col*.082+(row%2)*.041,-.32+row*.068,.016)
    for(const x of [-.17,-.06,.06,.17])line(c,'#1f6f6c66',.014,[[x*.35,-.03],[x,.33]])
    line(c,'#f27aa2',.042,[[-.12,-.055],[0,-.04,.12,-.055]])
    for(const s of [-1,1]){
      dot(c,'#f27aa2',s*.035,-.05,.033,.022,s*.5);dot(c,'#d85a85',s*.035,-.05,.012,.008,s*.5)
      line(c,'#f27aa2',.02,[[0,-.045],[s*.02,.02,s*.055,.08]])
    }
    dot(c,'#d85a85',0,-.048,.016)
    line(c,'#fbe3ec',.012,[[-.05,-.325],[0,-.262,.05,-.325]])
    stain(c,-.08,.22,.055,'#8a2f2a');stain(c,.11,.08,.038)
  },[[-.09,.19,1.25,.16,.045],[.03,.22,1.55,.17,.035],[.15,.21,1.95,.15,.045],[0,-.19,.3,.1,.02]])
}
function shorts(p){
  garment(p,c=>{
    piece(c,'#7ba35a',[[-.21,-.23],[.21,-.23],[.23,-.02,.3,.2],[.07,.24],[.04,.08,0,.02],[-.04,.08,-.07,.24],[-.3,.2],[-.23,-.02,-.21,-.23]])
    line(c,'#f1e4c2',.05,[[-.21,-.2],[.21,-.2]])
    line(c,'#587d3e',.007,[[0,-.175],[0,.02]])
    for(const s of [-1,1]){
      piece(c,'#6b9249',[[s*.11,-.01],[s*.23,-.03],[s*.25,.12],[s*.13,.13]])
      line(c,'#4d6e35',.022,[[s*.11,.005],[s*.232,-.017]])
      dot(c,'#e6d9b4',s*.175,.0,.01)
      line(c,'#4d6e35',.006,[[s*.07,.215],[s*.29,.175]],[.014,.01])
    }
    stain(c,.1,-.08,.05);stain(c,-.16,.1,.055)
  },[[-.08,-.07,.9,.14,.04],[.12,.04,-.7,.12,.045],[-.17,.14,.3,.1,.03]])
  for(const s of [-1,1])strand(p,[[s*.015,.06,-.2],[s*.06,.07,-.12],[s*.045,.05,-.04]],.009,mat('#fbf8f2',.9),20)
}
function knit(c){
  inside(c,()=>{
    c.lineWidth=.006;c.lineCap='round'
    for(let x=-.4;x<.4;x+=.026)for(let z=-.4;z<.4;z+=.022){
      c.strokeStyle='#8a5a14'+(Math.round((x+1)*38)%4?'55':'99')
      c.beginPath();c.moveTo(x-.009,z-.01);c.lineTo(x,z+.008);c.lineTo(x+.009,z-.01);c.stroke()
    }
  })
}
function sweater(p){
  const mustard='#e0a83c',rib=(c,width,points)=>{line(c,'#b9831f',width,points);line(c,'#f3c96a',width,points,[.007,.011])}
  garment(p,c=>{
    piece(c,mustard,[[-.12,-.28],[0,-.2,.12,-.28],[.23,-.24],[.34,0,.39,.22],[.29,.27],[.22,.05,.18,-.04],[.2,.28],[-.2,.28],[-.19,-.1,-.22,-.24]])
    knit(c)
    for(let k=0;k<9;k++)line(c,'#fbe7b0',.012,[[-.2+k*.05,.03],[-.175+k*.05,-.005],[-.15+k*.05,.03]])
    rib(c,.05,[[-.2,.265],[.2,.265]]);rib(c,.045,[[.28,.255],[.385,.21]])
    rib(c,.04,[[-.12,-.27],[0,-.19,.12,-.27]])
    stain(c,.08,.15,.06);stain(c,-.1,.18,.035,'#8a2f2a')
  },[[-.08,.1,.7,.16,.045],[.08,.21,.1,.13,.035],[.27,.07,1.1,.1,.04],[.1,-.08,-.8,.12,.025]])
  garment(p,c=>{
    piece(c,mustard,[[-.23,-.24],[-.12,-.23],[-.02,-.07,.14,.05],[.13,.16],[-.11,.04,-.24,-.11]])
    knit(c)
    rib(c,.045,[[.125,.035],[.11,.165]])
  },[[-.1,-.08,-.7,.1,.035]],.075,{layers:1})
}
function apron(p){
  const green=mat('#8faa7f',.9)
  garment(p,c=>{
    piece(c,'#efe5cf',[[-.12,-.3],[.12,-.3],[.11,-.12,.27,-.08],[.25,.12,.23,.32],[0,.37,-.23,.32],[-.25,.12,-.27,-.08],[-.11,-.12,-.12,-.3]])
    for(let x=-.3;x<.3;x+=.02)line(c,'#c9b98e55',.003,[[x,-.35],[x,.4]])
    line(c,'#8faa7f',.028,[[-.12,-.285],[.12,-.285]]);line(c,'#8faa7f',.028,[[-.27,-.07],[0,-.055,.27,-.07]])
    // The gingham pocket.
    piece(c,'#dfe9d4',[[-.13,.06],[.13,.06],[.12,.21],[0,.24,-.12,.21]])
    inside(c,()=>{
      c.save();outline(c,[[-.13,.06],[.13,.06],[.12,.21],[0,.24,-.12,.21]]);c.clip()
      c.fillStyle='#6f9a6288'
      for(let x=-.13;x<.14;x+=.05){c.fillRect(x,.05,.025,.2);c.fillRect(-.14,x+.19,.28,.025)}
      c.restore()
    })
    stain(c,-.08,-.17,.055,'#b0362a');stain(c,.13,.0,.06);stain(c,-.12,.25,.045,'#b0362a');stain(c,.07,.14,.035)
  },[[-.13,.1,1.35,.18,.035],[.11,.22,-1.1,.14,.035],[.02,-.11,.25,.16,.025]])
  strand(p,[[-.11,.04,-.3],[-.13,.03,-.4],[.02,.03,-.43],[.12,.03,-.37],[.11,.04,-.3]],.012,green,30)
  for(const s of [-1,1])strand(p,[[s*.26,.035,-.07],[s*.36,.02,-.01],[s*.31,.02,.07],[s*.37,.02,.14]],.012,green,24)
}
function sock(p,accent){
  const creases=[[-.01,0,.15,.09,.035],[-.02,-.1,-.2,.08,.02],[.1,.13,1.2,.08,.022]]
  // Cut a little off the middle of its canvas, so the sock is centred on its seat.
  sheet(p,.8,.8,c=>{
    c.translate(-.09,0)
    piece(c,'#f6f3ee',[[-.09,-.25],[.08,-.26],[.07,-.02,.09,.04],[.11,.075,.19,.075],[.31,.085,.3,.16],[.29,.245,.17,.23],[-.02,.25,-.08,.18],[-.12,.11,-.09,0]])
    for(let x=-.09;x<.09;x+=.018)line(c,'#c9c2b8',.004,[[x,-.26],[x,-.19]])
    line(c,accent,.026,[[-.12,-.17],[.1,-.175]]);line(c,accent,.026,[[-.12,-.11],[.1,-.115]]);line(c,accent,.026,[[-.12,-.05],[.1,-.055]])
    dot(c,accent,-.085,.19,.065,.06);dot(c,accent,.3,.155,.055,.1)
    line(c,'#c9c2b8',.006,[[-.085,.07],[0,.11,-.01,.23]],[.012,.01])
    stain(c,.1,.17,.055);stain(c,-.02,.05,.028)
    folds(c,creases.map(([x,z,...rest])=>[x+.09,z,...rest]))
  },lie(creases.map(([x,z,...rest])=>[x,z,...rest]),.06),{layers:4,gap:.012})
}

// A spread towel, a band woven near each short end.
export function towel(p,color,w,d,edge){
  const creases=[[w*.06,-d*.12,1.2,d*.35,.016],[w*.22,d*.2,.25,w*.2,.012],[-w*.12,d*.14,-.6,d*.2,.011]]
  sheet(p,w+.03,d+.03,c=>{
    const x=w/2,z=d/2
    piece(c,color,[[-x,-z+.03],[-x,-z,-x+.03,-z],[0,-z-.012,x-.03,-z],[x,-z,x,-z+.03],[x+.012,0,x,z-.03],[x,z,x-.03,z],[0,z+.012,-x+.03,z],[-x,z,-x,z-.03],[-x-.012,0,-x,-z+.03]])
    // Towelling loops.
    inside(c,()=>{
      for(let i=0;i<1500;i++){
        c.fillStyle=i%2?'#ffffff44':'#7a4a2a22'
        c.beginPath();c.arc((rand()-.5)*w,(rand()-.5)*d,.005+rand()*.005,0,PI*2);c.fill()
      }
    })
    for(const s of [-1,1]){
      line(c,edge,.05,[[s*(x-.09),-z],[s*(x-.09),z]])
      line(c,edge,.008,[[s*(x-.135),-z],[s*(x-.135),z]])
    }
    folds(c,creases)
  },lie(creases,.052),{layers:4,gap:.011})
}

// A small towel over the edge of the vanity: a short end on top, the rest hanging in waves.
export function hungHandTowel(p,color){
  sheet(p,.38,.86,c=>{
    piece(c,color,[[-.17,-.42],[0,-.43,.17,-.42],[.18,0,.17,.41],[0,.43,-.17,.41],[-.18,0,-.17,-.42]])
    inside(c,()=>{
      for(let i=0;i<1100;i++){
        c.fillStyle=i%2?'#ffffff44':'#2a4a7a22'
        c.beginPath();c.arc((rand()-.5)*.36,(rand()-.5)*.86,.005+rand()*.004,0,PI*2);c.fill()
      }
    })
    line(c,'#fbf4e2',.03,[[-.2,.33],[.2,.33]]);line(c,'#fbf4e2',.008,[[-.2,.37],[.2,.37]])
    line(c,'#fbf8f2',.008,[[0,.25],[.01,.17,0,.08]])
    for(let i=0;i<4;i++)for(const s of [-1,1])dot(c,'#fbf8f2',s*.028,.11+i*.038,.028,.011,s*-.7)
  },(x,s)=>{
    if(s<-.22)return [x,.65,s+.22]
    const fall=s+.22,low=Math.min(1,fall/.3)
    return [x*(1+.12*low*(fall/.65)),Math.max(.012,.65-fall),Math.min(.05,fall)+Math.sin(x*30)*.022*low]
  },{layers:2,gap:.008})
}

// The bathrobe thrown over the edge of the bench, a sleeve and the belt hanging down.
export function droppedRobe(p){
  const cream='#f8e8c6',trim='#e6cb97',cloth=terry('#f4e2bc',2,2)
  sheet(p,.7,1.02,c=>{
    piece(c,cream,[[-.29,-.48],[-.1,-.43,0,-.5],[.14,-.44,.31,-.47],[.27,-.1,.34,.2],[.36,.4,.27,.49],[.08,.45,-.02,.5],[-.14,.44,-.3,.47],[-.34,.1,-.27,-.12]])
    // The waffle weave.
    for(let k=-.5;k<.52;k+=.035){line(c,'#c9a96a55',.006,[[-.36,k],[.36,k]]);if(k<.36)line(c,'#c9a96a55',.006,[[k,-.52],[k,.52]])}
    line(c,trim,.075,[[-.17,-.5],[-.1,-.22,.05,-.02]]);line(c,trim,.075,[[.17,-.5],[.12,-.2,-.04,.01]])
    line(c,'#c9a96a',.006,[[-.13,-.48],[-.06,-.22,.07,-.05]],[.014,.01])
    line(c,trim,.06,[[-.34,.08],[.02,.12,.34,.06]])
    line(c,'#b9985c',.006,[[.09,.22],[.24,.21],[.24,.36],[.1,.37],[.09,.22]],[.014,.01])
    folds(c,[[-.12,-.2,1.1,.22,.09],[.1,-.1,-.8,.2,.08],[0,.22,.1,.25,.05]])
  },(x,s)=>{
    const creases=lie([[-.12,-.2,1.1,.22,.09],[.1,-.1,-.8,.2,.07],[.02,-.34,.2,.2,.06]],.745)
    if(s<.13)return [x,creases(x,s)[1],s+.17]
    const fall=s-.13
    return [x*(1+fall*.25),.745-fall*.93,.3+Math.min(.085,fall*1.4)+Math.sin(x*21+1)*.03*Math.min(1,fall/.2)]
  },{layers:3,gap:.012})
  strand(p,[[-.2,.8,-.02],[-.36,.79,.17],[-.39,.64,.33],[-.36,.45,.4]],.066,cloth,30)
  cyl(p,mat('#e6cb97',.95),-.36,.4,.41,.078,.1,.082,18).rotation.z=.15
  strand(p,[[.06,.78,.22],[.17,.74,.38],[.14,.5,.43],[.2,.3,.42],[.16,.14,.44]],.026,mat('#e6cb97',.95),40)
}

export const garments={
  'b-tee':tee,'b-pyjama':pyjama,'b-jeans':jeans,'b-shirt':shirt,'b-dress':dress,'b-shorts':shorts,'b-sweater':sweater,'b-apron':apron,
  'b-sock-a':p=>sock(p,'#e8635a'),'b-sock-b':p=>sock(p,'#3fb3b0')
}
