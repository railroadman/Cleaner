"""Measure the actual output of the Web Audio graph in a clean Chrome profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright

def check(browser):
    page=browser.new_page(locale='ru-RU',viewport={"width":1360,"height":852})
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""
        window.tracks=[]
        const start=AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start=function(...args){
          if(this.loop && this.loopStart>0) window.tracks.push(this)
          return start.apply(this,args)
        }
        const connect=AudioNode.prototype.connect
        AudioNode.prototype.connect=function(dest,...args){
          if(dest===this.context.destination && this instanceof DynamicsCompressorNode){
            const a=window.audioProbe=this.context.createAnalyser()
            a.fftSize=4096
            connect.call(this,a)
            window.output=()=>{
              const data=new Float32Array(a.fftSize); a.getFloatTimeDomainData(data)
              return Math.sqrt(data.reduce((total,v)=>total+v*v,0)/data.length)
            }
          }
          return connect.call(this,dest,...args)
        }
    """)
    page.goto(Path("index.html").resolve().as_uri())
    assert page.evaluate("!window.audioProbe")
    page.locator("#house").click()
    page.locator("#living").click()
    page.wait_for_selector(".tool")
    help_button=page.locator("#actions button").first
    mute=page.locator("#actions button").nth(1)
    def level(name):
        page.wait_for_timeout(360)
        value=page.evaluate("output()")
        print(name, round(value,6))
        return value
    def volume(channel,value):
        page.locator('[data-channel="'+channel+'"]').evaluate("""(el,v)=>{
          el.value=v
          el.dispatchEvent(new Event('input'))
        }""",value)
    help_button.click()
    page.locator('.mix summary').click()
    page.wait_for_function("window.tracks.length===1",timeout=12000)
    assert 'Scott Buckley' in page.locator('.music-credit').text_content()
    duration,channels,seam=page.evaluate("""() => {
        const t=tracks[0], b=t.buffer, start=Math.round(t.loopStart*b.sampleRate)
        const v=b.getChannelData(0)
        return [t.loopEnd-t.loopStart,b.numberOfChannels,Math.abs(v[start]-v[v.length-1])]
    }""")
    print('Music loop',duration,'s, channels',channels,'seam',seam)
    assert 57<duration<60 and channels==2 and seam<.02
    assert level("combined")>.00005
    volume("music",0)
    volume("rain",0)
    assert level("nature")>.00005
    volume("nature",0)
    assert level("quiet")<.00001
    volume("rain",39)
    assert level("rain")>.00005
    volume("rain",0)
    volume("music",52)
    assert level("music")>.00005
    page.click("#ok")
    mute.click()
    assert level("muted")<.00001
    mute.click()
    assert level("restored")>.00005
    page.click('#rooms')
    page.click('#kitchen')
    assert page.evaluate("tracks.length===1 && tracks[0].context.state==='running'")
    assert level('kitchen')>.00005
    page.reload()
    page.locator("#house").click()
    page.locator("#living").click()
    help_button.click()
    page.locator('.mix summary').click()
    assert page.locator('[data-channel="music"]').input_value()=="52"
    assert page.locator('[data-channel="nature"]').input_value()=="0"
    assert page.locator('[data-channel="rain"]').input_value()=="0"
    volume("music",0)
    page.click("#ok")
    page.wait_for_timeout(360)
    for i,point in [(1,(520,532)),(2,(402,226)),(3,(689,489)),(4,(351,359))]:
        page.locator(".tool").nth(i).click()
        page.mouse.click(*point)
        assert level("effect "+str(i))>.0001
        page.wait_for_selector(".action-effect",state="detached")
    assert not errors,errors
    print("Audio levels, mute, settings persistence and four tool effects passed.")

if __name__ == '__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel="chrome",args=["--enable-unsafe-swiftshader"])
        check(b)
        b.close()
