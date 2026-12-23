// A small, self-contained stereo soundscape. Every event uses the audio clock.
const defaults={effects:80,nature:18,rain:23,music:22}
const preferences='cleaner.mix'
const random=(a,b)=>a+(b-a)*Math.random()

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
    this.place(this.spot)
  }
  place(spot){
    this.spot=spot
    if(!this.yard)return
    const t=this.ctx.currentTime,yard=spot==='yard'
    this.yard.gain.setTargetAtTime(yard?1:0,t,yard?.3:.07)
    this.echoOut.gain.setTargetAtTime(yard?.38:0,t,yard?.2:.05)
    for(const id of ['rain','music'])this.buses[id].gain.setTargetAtTime(yard?0:this.levels[id]/100,t,.3)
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
    if(this.ctx)this.buses[id].gain.setTargetAtTime(level/100,this.ctx.currentTime,.018)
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
  play(name,material='',pan=0){
    if(!this.enabled||!this.ctx||document.hidden||this.levels.effects===0)return
    const t=this.ctx.currentTime+.005
    const v=(kind,hz,level,delay,len,attack=.006,q)=>this.voice('effects',kind,hz,level,t+delay,len,attack,pan,q)
    const note=(hz,gain,delay,len)=>v('sine',[hz],gain,delay,len)
    const noise=(f,gain,delay,len,attack=.015,q)=>v('noise',f,gain,delay,len,attack,q)
    const cloth=['shirt','shorts','cap','wear','plush','pillow','linen','socks','jeans','sweater'].includes(material)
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
      case 'open':
      case 'close':
        noise([610,990],.081,0,.38,.08)
        v('triangle',name==='open'?[265,327,311]:[302,242,176],.031,0,.345,.084)
        v('sine',[218,94],.142,name==='open'?0:.365,.16)
        break
      case 'switch':
        noise([3300,1950],.19,0,.042,.002)
        note(715,.053,.025,.08)
        break
      case 'pillow':noise([1650,540],.196,0,.32,.075);break
      case 'select':v('sine',[520,735],.063,0,.117);break
      case 'return':v('sine',[314,201],.064,0,.19,.021);break
      case 'time':
        note(783.99,.10,0,.45)
        note(523.25,.10,.21,.65)
        break
      case 'win':
        for(const [i,hz] of [392,493.88,587.33,783.99].entries())note(hz,.108,.82+i*.13,.88)
        break
    }
  }
}

