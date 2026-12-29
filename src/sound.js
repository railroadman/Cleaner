// A small, self-contained stereo soundscape. Every event uses the audio clock.
const defaults={effects:80,nature:18,rain:23,music:22}
const preferences='cleaner.mix'
const random=(a,b)=>a+(b-a)*Math.random()
// What the garage groups are made of.
const stuff={}
for(const [made,groups] of Object.entries({
  metal:'wrench driver pliers measure saw fastener socket tyrekit',
  wood:'hammer',rubber:'wheel wash',plastic:'supply power bits battery fluid part care scrub',cloth:'cloth wear'
}))for(const group of groups.split(' '))stuff['g-'+group]=made
// The same for the stable, where the things of both horses sound alike.
for(const [made,groups] of Object.entries({
  metal:'strap',wood:'desk',rubber:'ball',plastic:'bucket',cloth:'saddle cloth chest closet board'
}))for(const group of groups.split(' '))for(const end of ['','-leaf','-star'])stuff['s-'+group+end]=made
// And for the bathroom, where every thing is its own kind.
for(const [made,kinds] of Object.entries({
  plastic:'shampoo balm gel foam boat brush-blue brush-pink paste comb clip detergent softener roll-brush paddle curlers face-scrub frog deodorant hairdryer',
  glass:'mask scrub soap-pump rinse cream serum face perfume',
  paper:'powder refill bar-a bar-b tissue wrapper empty-tube bombs rolls cardboard',
  rubber:'duck whale',wood:'hairbrush backbrush pumice',
  cloth:'pads loofah bands hand-towel towel-cream towel-peach towel-blue cloth-white cloth-pink cloth-mint robe stripes slipper-a slipper-b rug sock-a sock-b tee pyjama pad jeans shirt dress shorts sweater apron headband'
}))for(const kind of kinds.split(' '))stuff['b-'+kind]=made

export class RoomSound{
  constructor(){
    this.levels={...defaults}
    this.enabled=true
    this.spot='yard'
    try{
      const saved=JSON.parse(localStorage.getItem(preferences))
      for(const id in defaults){
        if(Number.isFinite(saved?.[id]))this.levels[id]=Math.min(100,Math.max(0,saved[id]))
      }
    }catch{}
    const unlock=()=>this.start()
    for(const event of ['pointerdown','keydown','touchend','click'])
      window.addEventListener(event,unlock,{capture:true,passive:true})
    document.addEventListener('visibilitychange',()=>{
      if(!this.ctx)return
      if(document.hidden)this.ctx.suspend().catch(()=>{})
      else this.start()
    })
  }
  start(){
    if(!this.enabled||document.hidden||!window.AudioContext)return
    if(!this.ctx){
      try{this.ctx=new AudioContext()}catch{return}
      this.build()
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
  }
  build(){
    const c=this.ctx
    const master=this.master=c.createGain()
    const limiter=c.createDynamicsCompressor()
    limiter.threshold.value=-12
    limiter.knee.value=9
    limiter.ratio.value=5
    limiter.attack.value=.004
    limiter.release.value=.2
    master.connect(limiter).connect(c.destination)
    this.buses={}
    for(const id in defaults){
      const bus=this.buses[id]=c.createGain()
      bus.gain.value=this.levels[id]/100
      bus.connect(master)
    }
    // The same random buffer, read at different offsets, drives wind, cloth and motors.
    this.noise=c.createBuffer(1,c.sampleRate*5,c.sampleRate)
    const samples=this.noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=random(-1,1)
    this.air(-.68,420,.23,.068)
    this.air(.56,710,.154,.092)
    this.air(-.35,2950,.032,.145)
    this.rain()
    this.music().catch(error=>console.warn('Не удалось воспроизвести Meanwhile',error))
    this.nextBird=c.currentTime+1.2
    this.garden()
    this.schedule()
    this.timer=setInterval(()=>this.schedule(),450)
  }
  // The start screen has its own quiet music; rooms keep the rain and Meanwhile.
  garden(){
    const c=this.ctx,out=this.yard=c.createGain()
    const echo=c.createDelay(1),again=c.createGain(),soft=c.createBiquadFilter()
    echo.delayTime.value=.43;again.gain.value=.38
    soft.type='lowpass';soft.frequency.value=2400
    out.connect(this.master)
    out.connect(echo).connect(soft).connect(again).connect(echo)
    again.connect(this.master)
    this.echoOut=again
    this.buses.yard=out
    // Leaves in a breeze and a trickle of water by the pond.
    this.air(-.55,3600,.014,.11,'yard')
    this.air(.5,900,.034,.07,'yard')
    this.nextChime=c.currentTime+.2
    this.nextPad=c.currentTime
    this.nextDrop=c.currentTime+2
    this.chord=0
    // Leaves beyond the garage door: silent elsewhere, on the nature slider.
    const leaves=this.buses.leaves=c.createGain()
    leaves.gain.value=0
    leaves.connect(this.buses.nature)
    this.air(.52,3300,.022,.13,'leaves')
    this.air(.78,4700,.014,.23,'leaves')
    this.nextGust=c.currentTime+.4
    this.nextFar=c.currentTime+2.6
    this.place(this.spot)
  }
  place(spot){
    this.spot=spot
    if(!this.yard)return
    const t=this.ctx.currentTime,yard=spot==='yard',garage=spot==='garage'
    this.yard.gain.setTargetAtTime(yard?1:0,t,yard?.3:.07)
    this.echoOut.gain.setTargetAtTime(yard?.38:0,t,yard?.2:.05)
    this.buses.leaves.gain.setTargetAtTime(garage?1:0,t,garage?.3:.07)
    for(const id of ['rain','music'])this.buses[id].gain.setTargetAtTime(yard||this.dry(id)?0:this.levels[id]/100,t,.3)
  }
  // It does not rain at the garage, wherever the slider stands.
  dry(id){return id==='rain'&&this.spot==='garage'}
  // Gusts in the leaves and birds far off, outside the garage.
  outdoors(t){
    if(this.nextGust<t+.7){
      const at=Math.max(t,this.nextGust)
      this.voice('leaves','noise',[2800,4600,3000],.045,at,random(1.5,2.8),.7,random(.2,.8))
      this.nextGust=at+random(2.5,6)
    }
    if(this.nextFar<t+.7){
      const at=Math.max(t,this.nextFar),pan=random(.25,.85),f=random(2700,3500)
      for(let i=0,n=Math.floor(random(3,6));i<n;i++){
        this.voice('leaves','sine',[f,f*random(1.1,1.25),f*.92],.0055,at+i*.2,.11,.03,pan)
        this.voice('leaves','sine',[f,f*.95],.0018,at+i*.2+.19,.14,.04,pan*.4)
      }
      this.nextFar=at+random(4,9)
    }
  }
  lullaby(t){
    const level=this.levels.music/22
    // C, A minor, F, G: slow warm chords under a wandering music box.
    const chords=[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]]
    const scale=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51]
    if(this.nextPad<t+.7){
      const at=Math.max(t,this.nextPad)
      chords[this.chord++%4].forEach((hz,i)=>this.voice('yard','sine',[hz/2,hz/2],.03*level,at,6.4,2.2,(i-1)*.5))
      this.nextPad=at+5.6
    }
    while(this.nextChime<t+.7){
      const at=Math.max(t,this.nextChime),hz=scale[Math.floor(random(0,scale.length))],pan=random(-.6,.6)
      this.voice('yard','sine',[hz],.055*level,at,1.9,.006,pan)
      this.voice('yard','sine',[hz*3.01],.008*level,at,.35,.003,pan)
      this.nextChime=at+[.55,.55,1.1,1.65][Math.floor(random(0,4))]
    }
    // Close little taps and water drops, the tingly part.
    while(this.nextDrop<t+.7){
      const at=Math.max(t,this.nextDrop),side=random()<.5?-.8:.8
      for(let i=0,n=Math.floor(random(2,6));i<n;i++){
        if(random()<.5)this.voice('yard','noise',[random(2600,5200)],.09*level,at+i*.17,.05,.004,side,5)
        else{const hz=random(600,1100);this.voice('yard','sine',[hz,hz*1.8],.02*level,at+i*.17,.09,.005,side)}
      }
      this.nextDrop=at+random(2.4,5.5)
    }
  }
  enable(on){
    this.enabled=on
    if(on)this.start()
    if(!this.ctx)return
    this.master.gain.setTargetAtTime(on?1:0,this.ctx.currentTime,.012)
  }
  volume(id,level){
    this.levels[id]=level
    this.start()
    if(this.ctx)this.buses[id].gain.setTargetAtTime(this.dry(id)?0:level/100,this.ctx.currentTime,.018)
    try{localStorage.setItem(preferences,JSON.stringify(this.levels))}catch{}
  }
  route(node,bus,pan,level){
    const gain=this.ctx.createGain(),stereo=this.ctx.createStereoPanner()
    gain.gain.value=level
    stereo.pan.value=pan
    node.connect(gain).connect(stereo).connect(this.buses[bus])
    return gain.gain
  }
  async music(){
    const c=this.ctx,score=document.getElementById('score')
    const raw=atob(score.textContent.trim()),bytes=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
    const buffer=await c.decodeAudioData(bytes.buffer)
    // Blend the opening into the tail in place. The next sample after the
    // tail is the next sample of the opening, even with MP3 frame padding.
    const n=Math.round(Number(score.dataset.overlap)*buffer.sampleRate)
    for(let ch=0;ch<buffer.numberOfChannels;ch++){
      const data=buffer.getChannelData(ch),end=data.length-n
      for(let i=0;i<n;i++){
        const angle=i/(n-1)*Math.PI/2
        data[end+i]=Math.cos(angle)*data[end+i]+Math.sin(angle)*data[i]
      }
    }
    const player=c.createBufferSource(),fade=c.createGain()
    player.buffer=buffer
    player.loop=true
    player.loopStart=n/buffer.sampleRate
    player.loopEnd=buffer.duration
    player.connect(fade).connect(this.buses.music)
    fade.gain.setValueAtTime(0,c.currentTime)
    fade.gain.linearRampToValueAtTime(.72,c.currentTime+1.6)
    player.start(0,player.loopStart)
    this.player=player
  }
  rain(){
    // Diffuse rain on the window plus quiet, irregular drops on each side.
    this.air(-.72,1450,.055,.053,'rain')
    this.air(.72,1720,.053,.041,'rain')
    const c=this.ctx
    for(const side of [-1,1]){
      const drops=c.createBuffer(1,Math.round(c.sampleRate*(side<0?11.7:14.3)),c.sampleRate)
      const signal=drops.getChannelData(0)
      for(let t=0;t<drops.duration;t+=random(.013,.092)){
        const start=Math.floor(t*c.sampleRate),hz=random(550,2100)
        const strength=random(.012,.056),decay=random(.006,.022)
        for(let i=0;i<decay*6*c.sampleRate;i++){
          const sec=i/c.sampleRate
          const env=(1-Math.exp(-sec*1200))*Math.exp(-sec/decay)
          signal[(start+i)%signal.length]+=strength*env*(Math.sin(2*Math.PI*hz*sec*(1+sec*2))+random(-.4,.4))
        }
      }
      const src=c.createBufferSource(),soft=c.createBiquadFilter()
      src.buffer=drops;src.loop=true
      soft.type='lowpass';soft.frequency.value=3200
      src.connect(soft)
      this.route(soft,'rain',side*.58,0).setTargetAtTime(.93,c.currentTime,.65)
      src.start()
    }
  }
  air(pan,hz,level,speed,bus='nature'){
    const c=this.ctx,src=c.createBufferSource(),filter=c.createBiquadFilter()
    src.buffer=this.noise;src.loop=true
    src.playbackRate.value=random(.76,1.12)
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.68
    src.connect(filter)
    const gain=this.route(filter,bus,pan,0)
    gain.setTargetAtTime(level,c.currentTime,.65)
    const lfo=c.createOscillator(),depth=c.createGain()
    lfo.frequency.value=speed
    depth.gain.value=level*.32
    lfo.connect(depth).connect(gain)
    lfo.start();src.start(0,random(0,4))
  }
  // f is a list of equally spaced frequency points, in Hz.
  voice(bus,kind,f,level,at,duration,attack=.008,pan=0,q=.85){
    const c=this.ctx
    const src=kind==='noise'?c.createBufferSource():c.createOscillator()
    let out=src
    if(kind==='noise'){
      src.buffer=this.noise;src.loop=true
      out=c.createBiquadFilter()
      out.type='bandpass';out.Q.value=q
      src.connect(out)
    }else src.type=kind
    out.frequency.setValueAtTime(f[0],at)
    for(let i=1;i<f.length;i++)out.frequency.exponentialRampToValueAtTime(f[i],at+duration*i/(f.length-1))
    const env=this.route(out,bus,pan,0)
    env.setValueAtTime(0,at)
    env.linearRampToValueAtTime(level,at+attack)
    if(attack>duration*.15||kind==='noise'){
      env.linearRampToValueAtTime(level*.68,at+duration*.62)
      env.linearRampToValueAtTime(0,at+duration)
    }else env.exponentialRampToValueAtTime(.00001,at+duration)
    if(kind==='noise')src.start(at,random(0,4))
    else src.start(at)
    src.stop(at+duration+.01)
  }
  schedule(){
    const t=this.ctx.currentTime
    if(document.hidden||!this.enabled)return
    if(this.spot==='yard')this.lullaby(t)
    if(this.spot==='garage')this.outdoors(t)
    if(this.nextBird<t+.68){
      const at=Math.max(t,this.nextBird),pan=random(-.85,-.18),f=random(1950,2460)
      for(let i=0,n=Math.floor(random(2,5));i<n;i++){
        const base=f*random(.9,1.08)
        const notes=i%2?[base*1.19,base*1.24,base*.84]:[base*.84,base*1.12,base]
        this.voice('nature','sine',notes,.014,at+i*.166,.135,.031,pan)
        this.voice('nature','sine',notes,.0027,at+i*.166+.137,.14,.035,-pan*.6)
      }
      this.nextBird=at+random(6.7,13.8)
    }
  }
  // A small hall clapping and whistling: the claps swell, hold and thin out.
  applause(at){
    const c=this.ctx,rate=c.sampleRate,seconds=5.5
    const hall=c.createBuffer(2,Math.round(rate*seconds),rate)
    const sides=[hall.getChannelData(0),hall.getChannelData(1)]
    const swell=s=>Math.min(1,s/.5)*Math.min(1,Math.max(0,(seconds-s)/2.2))
    for(let i=0;i<520;i++){
      const when=Math.random()*(seconds-.08),side=Math.random()
      // Each pair of hands rings at its own pitch.
      const turn=2*Math.PI*random(800,2600)/rate,hold=random(.86,.93)
      const strength=random(.05,.16)*swell(when),decay=random(.004,.011)*rate
      const a=2*hold*Math.cos(turn),b=hold*hold,start=Math.floor(when*rate)
      for(let n=0,y1=0,y2=0;n<decay*5;n++){
        const y=random(-1,1)*(1-hold)*Math.exp(-n/decay)+a*y1-b*y2
        y2=y1;y1=y
        sides[0][start+n]+=y*strength*(1-side)*3
        sides[1][start+n]+=y*strength*side*3
      }
    }
    const src=c.createBufferSource()
    src.buffer=hall
    this.route(src,'effects',0,.9)
    src.start(at)
    for(const [delay,pan] of [[.5,-.5],[1.7,.55],[2.6,0]])
      this.voice('effects','sine',[1500,2600,2450,1900],.02,at+delay,.55,.06,pan)
  }
  play(name,material='',pan=0){
    if(!this.enabled||!this.ctx||document.hidden||this.levels.effects===0)return
    const t=this.ctx.currentTime+.005
    const v=(kind,hz,level,delay,len,attack=.006,q)=>this.voice('effects',kind,hz,level,t+delay,len,attack,pan,q)
    const note=(hz,gain,delay,len)=>v('sine',[hz],gain,delay,len)
    const noise=(f,gain,delay,len,attack=.015,q)=>v('noise',f,gain,delay,len,attack,q)
    const cloth=['shirt','shorts','cap','wear','plush','pillow','linen','socks','jeans','sweater'].includes(material)
    const click=(delay,gain=.17)=>{noise([4300,3100],gain,delay,.024,.001,3);note(2150,gain*.22,delay,.045)}
    // Picking up and putting down garage things.
    const handling={
      'pick metal':()=>{noise([5200,3600],.11,0,.06,.002);note(2350,.045,0,.22);note(3730,.024,.006,.16)},
      'place metal':()=>{
        noise([3400,2200],.18,0,.05,.002);v('sine',[190,110],.09,0,.1)
        note(1180,.07,0,.62);note(2710,.038,.002,.46);note(4310,.018,.004,.28)
      },
      'pick wood':()=>{v('triangle',[420,330],.075,0,.09,.004);noise([1100,800],.14,0,.06,.003,1.6)},
      'place wood':()=>{
        v('triangle',[240,185],.16,0,.14,.003);v('sine',[640,560],.07,0,.07,.002)
        noise([1500,700],.17,0,.06,.002,1.2);v('triangle',[225,190],.045,.11,.08,.003)
      },
      'pick rubber':()=>{v('sine',[130,205],.09,0,.14,.02);noise([420,560],.12,0,.13,.03)},
      'place rubber':()=>{
        v('sine',[118,52],.24,0,.24);noise([300,140],.2,0,.15,.006);v('sine',[105,60],.08,.17,.14,.008)
      },
      'pick plastic':()=>{noise([2900,2500],.15,0,.045,.002,2.4);v('triangle',[880,980],.04,.004,.08,.003)},
      'place plastic':()=>{
        v('triangle',[540,410],.1,0,.085,.002);noise([2300,1500],.2,0,.055,.002,1.6)
        v('triangle',[610,500],.045,.075,.06,.002)
      },
      'pick cloth':()=>{noise([900,2300,1300],.17,0,.24,.07,.6);noise([3600,2700],.06,.07,.17,.05)},
      'place cloth':()=>{
        noise([1300,480],.23,0,.26,.04,.55);noise([2900,1700],.07,.06,.2,.06);v('sine',[130,80],.045,.02,.12,.02)
      },
      'pick glass':()=>{noise([5200,4100],.07,0,.035,.002,3);note(2630,.05,0,.2);note(4080,.022,.005,.12)},
      'place glass':()=>{v('sine',[230,150],.08,0,.1);note(1980,.075,0,.34);note(3170,.035,.004,.22);noise([4300,3000],.09,0,.04,.002)},
      'pick paper':()=>{noise([3200,5200,2600],.15,0,.16,.01,.8);noise([4600,3300],.09,.07,.09,.004)},
      'place paper':()=>{v('sine',[170,100],.07,0,.09);noise([2600,1400],.17,0,.14,.006,.7);noise([4800,3600],.06,.05,.08,.004)},
      'pick ratchet':()=>{for(let i=0;i<7;i++)click(i*.048)},
      'place ratchet':()=>{
        v('sine',[200,100],.13,0,.12);note(1400,.04,0,.3)
        for(let i=0;i<4;i++){click(.09+i*.055);click(.4+i*.045,.14)}
      }
    }
    const own=handling[name+' '+(material==='ratchet'?material:stuff[material])]
    if(own){own();return}
    switch(name){
      case 'pick':
        noise([640,1900,960],cloth?.18:.10,0,.21,.06)
        v('sine',[265,485,510],.075,.015,.17,.022)
        break
      case 'place':
        if(cloth){noise([1200,610],.24,0,.22,.03);break}
        v('sine',[213,90],.185,0,.16)
        noise([1100,420],.21,0,.105,.004)
        if(material==='clock'){
          note(1350,.047,0,.48);note(2120,.025,.004,.29)
        }else if(material==='book'||material==='game')noise([3400,1250],.102,.024,.23,.039)
        else if(material==='ball')v('sine',[315,175],.10,.12,.13)
        else note(425,.063,.03,.124)
        break
      case 'mop':
      case 'cloth':
        for(let i=0;i<4;i++){
          const h=name==='mop'?820:1620
          noise(i%2?[h*1.55,h*.8]:[h*.74,h*1.47],.184,i*.222,.246,.085,.68)
          if(name==='mop')v('sine',[610,870],.021,i*.222+.115,.069)
        }
        break
      case 'vacuum':
        noise([530,1250,1340,1270,490],.22,0,.95,.156,.58)
        v('triangle',[93,171,174,168,86],.083,0,.94,.164)
        v('sine',[315,676,685,673,257],.031,0,.92,.158)
        for(let i=0;i<7;i++)noise([3800,1600],.101,.11+i*.09,.039,.003)
        break
      case 'water':
        noise([1850,2940,1420],.083,.18,.85,.24)
        for(let i=0;i<18;i++){
          const hz=random(440,1270),time=.27+i*.042
          v('sine',[hz,hz*1.63],random(.029,.068),time,.126,.004)
          noise([3200,1860],.069,time,.054,.007)
        }
        break
      case 'shopvac':
        noise([240,720,780,760,220],.3,0,.95,.17,.5)
        v('triangle',[58,122,126,120,55],.11,0,.94,.15)
        v('sine',[210,455,462,450,180],.035,0,.92,.15)
        for(let i=0;i<12;i++)noise([random(1400,3400)],.09,.1+i*.065,.035,.002,3)
        break
      case 'sponge':
        for(let i=0;i<4;i++){
          noise(i%2?[1250,620]:[600,1350],.17,i*.22,.25,.08,1.1)
          for(let k=0;k<5;k++){const hz=random(700,1900);v('sine',[hz,hz*1.7],random(.018,.04),i*.22+k*.043,.05,.004)}
        }
        noise([5200,6400],.045,.1,.82,.25)
        break
      case 'solvent':
        for(const time of [0,.24,.48,.72]){
          noise([6800,8200,5600],.16,time,.13,.008)
          for(let k=0;k<4;k++)noise([random(3000,5200)],.03,time+.12+k*.022,.018,.002,5)
        }
        break
      case 'washer':
        noise([1900,4800,5400,5200,2400],.27,0,.96,.05,.55)
        v('triangle',[115,228,234,230,108],.08,0,.94,.09)
        for(let i=0;i<14;i++)noise([random(900,2200)],.07,.08+i*.06,.05,.004,1.4)
        break
      case 'fork':
        for(const time of [.04,.5]){
          noise([2600,4200,2200],.17,time,.3,.05,.7)
          noise([1500,3100],.1,time,.09,.003,3);note(1720,.022,time,.2);note(2590,.012,time,.16)
          for(let i=0;i<6;i++)noise([random(2400,5200)],.06,time+.12+i*.04,.03,.002,3)
        }
        break
      case 'broom':
        for(let i=0;i<4;i++){
          noise(i%2?[1900,3600,2100]:[2300,4300,1700],.2,i*.222,.21,.07,.6)
          for(let k=0;k<4;k++)noise([random(3200,6000)],.04,i*.222+.05+k*.03,.025,.002,3)
        }
        break
      case 'scrub':
        for(let i=0;i<8;i++)noise(i%2?[1500,2700]:[2500,1300],.17,i*.108,.1,.025,1)
        noise([4800,6000],.035,.1,.8,.2)
        break
      // The tub and the taps of the bathroom, a stretch at a time.
      case 'bathFill':
        noise([2100,2700,1900],.09,0,.95,.08)
        for(let i=0;i<7;i++){const hz=random(500,1100);v('sine',[hz,hz*1.5],.022,i*.13,.11,.005)}
        break
      case 'bathDrain':
        noise([520,300,460],.14,0,.95,.09,1.2)
        for(let i=0;i<5;i++){const hz=random(130,300);v('sine',[hz,hz*2.1],.06,i*.18,.14,.01)}
        break
      case 'drip':
        v('sine',[620,1300],.07,.1,.09,.003);v('sine',[520,980],.04,.34,.08,.003)
        break
      case 'open':
      case 'close':
        // The lids of the basket and the bin, and the soft runners of the vanity.
        if(material.endsWith('-lid')){noise([900,600],.1,0,.07,.004);v('triangle',[300,210],.07,0,.09,.003);break}
        if(material==='drawer-top'||material==='drawer-bottom'){
          noise(name==='open'?[300,520]:[520,300],.11,0,.36,.07,.7);v('triangle',[190,130],.06,.33,.11,.004);break
        }
        // A loaded workbench drawer: rollers, a low rumble, the stop and the tools inside.
        if(material.startsWith('drawer-')){
          const out=name==='open'
          noise(out?[240,420,330]:[330,430,230],.22,0,.44,.07,.7)
          noise(out?[1500,2100]:[2100,1400],.035,0,.42,.09,1.4)
          v('sawtooth',out?[62,94,80]:[90,84,55],.022,0,.43,.06)
          for(let i=0;i<5;i++)noise([2600,1900],.05,.05+i*.075,.03,.002,3)
          v('sine',[150,62],out?.15:.23,.41,.2,.004)
          noise([700,260],out?.1:.2,.41,.11,.003)
          for(const [i,hz] of [1650,2480,2050].entries())note(hz,.016,.43+i*.035,.14)
          break
        }
        noise([610,990],.081,0,.38,.08)
        v('triangle',name==='open'?[265,327,311]:[302,242,176],.031,0,.345,.084)
        v('sine',[218,94],.142,name==='open'?0:.365,.16)
        break
      case 'switch':
        noise([3300,1950],.19,0,.042,.002)
        note(715,.053,.025,.08)
        break
      // The stable. A bolt slides and clacks; to shut it waits for the door.
      case 'latch':
      case 'shut':{
        const at=name==='shut'?.5:0
        if(at){noise([420,260],.11,.1,.4,.1,.7);v('sine',[150,70],.11,at-.03,.13,.004)}
        noise([2300,3500],.07,at,.16,.03,1.4)
        noise([3800,2100],.18,at+.15,.045,.002,1.5);v('sine',[230,130],.08,at+.15,.09,.003)
        note(1480,.042,at+.15,.16);note(2350,.018,at+.152,.1)
        break
      }
      case 'hooves':{
        const soft=material==='grass',hz=random(150,185)
        v('sine',[hz,hz*.5],soft?.06:.12,0,.1,.004)
        noise(soft?[520,240]:[1000,380],soft?.05:.08,0,soft?.08:.05,.004,1)
        if(!soft)v('triangle',[430,310],.022,0,.05,.002)
        break
      }
      case 'chew':
        for(const time of [0,.74]){
          noise([1250,650],.07,time,.15,.04,1.1)
          for(let i=0;i<4;i++)noise([random(2200,3800)],.028,time+.02+i*.03,.022,.003,3)
        }
        break
      case 'drink':
        noise([900,1500,800],.03,0,.24,.07,1.2)
        v('sine',[210,430],.05,.03,.1,.012);v('sine',[260,140],.045,.17,.1,.012)
        break
      case 'straw':
        for(let i=0;i<5;i++){
          noise(i%2?[3900,2300]:[2100,3700],.1,i*.13,.2,.06,.8)
          for(let k=0;k<4;k++)noise([random(3600,6400)],.045,i*.13+k*.03,.022,.002,3)
        }
        break
      case 'dung':
        // Two forkfuls: lifted out of the straw, then landing in the barrow.
        for(const time of [.05,.42]){
          noise([1100,2300,1300],.13,time,.22,.05,.8);note(1720,.012,time,.14)
          v('sine',[135,60],.13,time+.5,.16,.008);noise([460,210],.13,time+.5,.13,.01)
        }
        break
      case 'barrow':
        v('sine',[170,90],.09,0,.1);noise([280,430,380,300],.17,0,1.15,.14,.7)
        for(let i=0;i<4;i++)v('sine',[960,1230,1010],.01,.1+i*.27,.13,.035)
        for(let i=0;i<7;i++)noise([760,400],.07,.05+i*.15,.045,.003,1.2)
        break
      case 'snort':
        noise([650,1500,600],.09,0,.36,.05,.7)
        for(let i=0;i<7;i++)noise([random(450,1000)],.08,.05+i*.045,.045,.01,1.1)
        noise([850,480],.05,.44,.28,.07,.7)
        break
      case 'pillow':noise([1650,540],.196,0,.32,.075);break
      // The poultry house.
      case 'cluck':
        for(const [i,hz] of [520,470,680].entries())v('sawtooth',[hz,hz*.72],i<2?.026:.034,i*.13+(i>1?.05:0),i<2?.07:.15,.008)
        break
      case 'honk':
        for(const time of [0,.27]){
          v('sawtooth',[380,330,300],.045,time,.2,.02);v('square',[765,660],.012,time,.18,.02)
          noise([1500,1100],.03,time,.18,.03,3)
        }
        break
      case 'gobble':
        for(let i=0;i<9;i++)v('sawtooth',[430-i*14,300-i*9],.03,i*.055,.05,.006)
        break
      case 'flap':
        for(let i=0;i<4;i++)noise([750,1900,500],.12,i*.11,.09,.035,.8)
        break
      case 'splash':
        noise([1400,3100,900],.08,0,.34,.04,.7)
        for(let i=0;i<6;i++){const hz=random(500,1100);v('sine',[hz,hz*1.7],.03,.06+i*.05,.09,.004)}
        break
      case 'drain':
        noise([900,600,320],.11,0,2.7,.25,1.2)
        for(let i=0;i<26;i++){const hz=random(130,360);v('sine',[hz*1.8,hz],.035,.2+i*.095,.11,.006)}
        break
      case 'fill':
        noise([1900,2600,2200],.09,0,2.8,.2,.8)
        for(let i=0;i<30;i++){const hz=random(380,620)+i*16;v('sine',[hz,hz*1.4],.026,.1+i*.09,.1,.004)}
        break
      case 'scoop':
        noise([2600,3800,1600],.1,0,.16,.01,1.4);v('triangle',[880,760],.018,.02,.11)
        noise([650,260],.19,.5,.16,.008);v('sine',[140,62],.14,.5,.17,.008)
        break
      case 'sweep':
        for(let i=0;i<2;i++){
          noise([2100,4100,2400],.19,i*.27,.24,.08,.6)
          for(let k=0;k<6;k++)noise([random(3400,6600)],.04,i*.27+.04+k*.028,.02,.002,3)
        }
        break
      case 'net':
        noise([1100,2500,800],.1,0,.3,.06,.8)
        for(let i=0;i<7;i++){const hz=random(700,1500);v('sine',[hz,hz*1.5],.022,.2+i*.06,.07,.004)}
        break
      case 'egg':
        v('sine',[950,720],.07,0,.07,.002);v('sine',[1600,1450],.018,0,.05,.002)
        noise([1200,600],.05,.04,.12,.02)
        break
      case 'hammer':
        noise([1800,3200],.15,.36,.05,.001,1.5)
        v('sine',[230,85],.2,.36,.14,.002);v('triangle',[660,520],.05,.36,.1,.002)
        break
      case 'shine':
        for(const [i,hz] of [784,988,1175,1568,1976].entries()){v('sine',[hz,hz],.05,i*.09,.55,.005);v('sine',[hz*2,hz*2],.012,i*.09,.3,.005)}
        break
      case 'creak':
        v('sawtooth',[210,340,190],.016,0,.42,.07);v('sawtooth',[223,352,201],.012,.02,.4,.07)
        break
      case 'select':v('sine',[520,735],.063,0,.117);break
      case 'return':v('sine',[314,201],.064,0,.19,.021);break
      case 'deny':v('square',[196,165],.035,0,.11,.006);v('square',[147,110],.04,.15,.17,.006);break
      case 'time':
        note(783.99,.10,0,.45)
        note(523.25,.10,.21,.65)
        break
      case 'win':
        for(const [i,hz] of [392,493.88,587.33,783.99].entries())note(hz,.108,.82+i*.13,.88)
        this.applause(t+1.2)
        break
    }
  }
}

