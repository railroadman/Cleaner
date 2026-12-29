// Kitchen materials: painted canvas maps and soft reflections instead of flat toy colours.
import * as T from 'three'
import {tr} from './i18n.js'
import {texture,plane,PI} from './models.js'

let seed=7
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const cache=new Map()
function memo(key,build){
  if(!cache.has(key))cache.set(key,build())
  return cache.get(key)
}

// What glossy things reflect: a warm room with a few bright windows.
const env=texture(512,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  for(const [n,col] of [[0,'#fffaf0'],[.45,'#b9ab98'],[.55,'#6d5a49'],[1,'#33261d']])g.addColorStop(n,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.filter='blur(6px)';c.fillStyle='#ffffff'
  c.fillRect(70,40,70,60);c.fillRect(330,55,40,45);c.fillRect(440,30,30,20)
})
env.mapping=T.EquirectangularReflectionMapping

export function mat(color,roughness=.6,metalness=0,extra={}){
  const build=()=>new T.MeshStandardMaterial({color,roughness,metalness,envMap:env,envMapIntensity:.55,...extra})
  // Maps have no readable key, so only plain materials are shared.
  if(extra.map||extra.bumpMap)return build()
  return memo(JSON.stringify([color,roughness,metalness,extra]),build)
}
// Projects the map from world space, so grain and tiles keep one scale on every box.
function world(m,scale){
  m.onBeforeCompile=s=>{
    s.uniforms.tri={value:scale}
    s.vertexShader='varying vec3 vW;varying vec3 vN;\n'+s.vertexShader.replace('#include <fog_vertex>',
      '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vN=normalize(mat3(modelMatrix)*objectNormal);')
    s.fragmentShader='varying vec3 vW;varying vec3 vN;uniform float tri;\n'+s.fragmentShader.replace('#include <map_fragment>',
      'vec3 an=abs(vN);vec2 tuv=an.y>.6?vW.xz:an.x>.6?vW.zy:vW.xy;diffuseColor*=texture2D(map,tuv*tri);')
  }
  return m
}
function repeat(map){map.wrapS=map.wrapT=T.RepeatWrapping;return map}
export function speckle(c,w,h,n,colors,min,max){
  for(let i=0;i<n;i++){
    c.fillStyle=colors[i%colors.length]
    const s=min+rand()*(max-min)
    c.fillRect(rand()*w,rand()*h,s,s)
  }
}
export const wood=(base,line='#3b2314',roughness=.55)=>memo('wood'+base+line+roughness,()=>{
  const map=repeat(texture(1024,1024,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    for(let n=0;n<520;n++){
      const y=rand()*h,a=rand()*9-4.5
      c.strokeStyle=(n%3?line:'#ffe6c0')+(n%3?'30':'22')
      c.lineWidth=.6+rand()*3.4
      c.beginPath();c.moveTo(0,y)
      c.bezierCurveTo(w*.3,y+a*3,w*.6,y-a*3,w,y+a);c.stroke()
    }
    speckle(c,w,h,2400,[line+'40'],1,3)
  }))
  return world(mat('#ffffff',roughness,0,{map}),.62)
})
export const painted=(color,roughness=.5)=>memo('paint'+color+roughness,()=>{
  const map=repeat(texture(256,256,(c,w,h)=>{
    c.fillStyle=color;c.fillRect(0,0,w,h)
    speckle(c,w,h,2600,['#ffffff0d','#00000012'],1,3)
  }))
  return world(mat('#ffffff',roughness,0,{map}),1)
})
export const stone=()=>memo('stone',()=>{
  const map=repeat(texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#d8d1c3';c.fillRect(0,0,w,h)
    speckle(c,w,h,9000,['#8d867855','#f7f2e688','#5d554a44','#b3a48c66'],2,6)
    for(let n=0;n<26;n++){
      let x=rand()*w,y=rand()*h
      c.strokeStyle='#8f877726';c.lineWidth=1+rand()*3
      c.beginPath();c.moveTo(x,y)
      for(let k=0;k<6;k++){x+=rand()*90-30;y+=rand()*60-30;c.lineTo(x,y)}
      c.stroke()
    }
  }))
  return world(mat('#ffffff',.28,0,{map}),.7)
})
export const plaster=color=>memo('plaster'+color,()=>{
  const map=repeat(texture(512,512,(c,w,h)=>{
    c.fillStyle=color;c.fillRect(0,0,w,h)
    speckle(c,w,h,5200,['#ffffff16','#6b5a4012'],2,9)
  }))
  return world(mat('#ffffff',.93,0,{map,envMapIntensity:.15}),.5)
})
export const steel=()=>memo('steel',()=>{
  const map=repeat(texture(512,512,(c,w,h)=>{
    c.fillStyle='#c3c5c4';c.fillRect(0,0,w,h)
    for(let n=0;n<700;n++){
      c.fillStyle=n%2?'#ffffff14':'#3f444610'
      c.fillRect(0,rand()*h,w,1+rand()*2)
    }
  }))
  return world(mat('#ffffff',.33,.75,{map,envMapIntensity:1}),.8)
})
// Woven cloth: crossing threads and optional stripes along one side.
export const linen=(base,stripe='')=>memo('linen'+base+stripe,()=>{
  const map=repeat(texture(256,256,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    if(stripe){c.fillStyle=stripe;c.fillRect(30,0,22,h);c.fillRect(62,0,8,h)}
    for(let i=0;i<w;i+=4){
      c.fillStyle=rand()<.5?'#ffffff22':'#00000018'
      c.fillRect(i,0,2,h)
      c.fillStyle=rand()<.5?'#ffffff1c':'#00000014'
      c.fillRect(0,i,w,2)
    }
  }))
  return mat('#ffffff',.94,0,{map,envMapIntensity:.15})
})
// A repeating map with blobs of several colours: grain, jam, cork, sponge.
export const grainMap=(base,colors,size,n)=>memo('grain'+base+colors+size+n,()=>
  repeat(texture(512,256,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    for(let i=0;i<n;i++){
      c.fillStyle=colors[i%colors.length]
      c.beginPath()
      c.ellipse(rand()*w,rand()*h,size[0],size[1],rand()*PI,0,PI*2)
      c.fill()
    }
  })))
// Engraved brass shelf plate.
export function plate(p,text,x,y,z,w){
  const map=texture(512,128,c=>{
    const g=c.createLinearGradient(0,0,0,128)
    g.addColorStop(0,'#e2c58a');g.addColorStop(.5,'#b8945a');g.addColorStop(1,'#8d6c3b')
    c.fillStyle=g;c.beginPath();c.roundRect(2,14,508,100,10);c.fill()
    c.strokeStyle='#4a361b';c.lineWidth=4;c.beginPath();c.roundRect(12,24,488,80,6);c.stroke()
    c.fillStyle='#33230f';c.font='600 56px Georgia, serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(tr(text),256,66,440)
  })
  const sign=plane(p,map,x,y,z,w,w/4)
  sign.userData.text=text
  return sign
}
// A paper label wrapped around the front of a jar.
export function paperLabel(p,title,r,y,h,sub=''){
  const material=memo('label'+title+sub,()=>{
    const map=texture(512,256,(c,w,H)=>{
      c.fillStyle='#e9dcc0';c.fillRect(0,0,w,H)
      speckle(c,w,H,1500,['#7a5c3322','#ffffff30'],1,4)
      c.strokeStyle='#6b4b2b';c.lineWidth=5;c.strokeRect(16,16,w-32,H-32)
      c.lineWidth=2;c.strokeRect(28,28,w-56,H-56)
      c.fillStyle='#3d2a18';c.textAlign='center';c.textBaseline='middle'
      c.font='600 82px Georgia, serif';c.fillText(tr(title),256,sub?108:128,420)
      if(sub){c.font='italic 40px Georgia, serif';c.fillText(tr(sub),256,188,420)}
    })
    return mat('#ffffff',.8,0,{map})
  })
  const m=new T.Mesh(new T.CylinderGeometry(r,r,h,40,1,true,-1.25,2.5),material)
  m.position.y=y
  m.receiveShadow=true
  p.add(m)
  return m
}
