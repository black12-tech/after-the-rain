import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const output=process.env.CAPTURES||tmpdir()+'/after-the-rain'
mkdirSync(output,{recursive:true})
const browser=await chromium.launch({
  executablePath:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
try{
  const errors=[]
  const page=await browser.newPage({viewport:process.env.CAPTURES?{width:1440,height:900}:{width:800,height:500}})
  page.setDefaultTimeout(180000)
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text());console.log(e.text().slice(0,1000))})
  page.on('pageerror',err=>{errors.push(err);console.error(err)})
  page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())})
  await page.routeWebSocket('**/*',()=>{})
  await page.goto('http://localhost:3000/?single',{waitUntil:'commit'})
  await page.waitForSelector('.ready',{state:'attached'})
  async function shoot(name){
    await page.waitForTimeout(850)
    await page.screenshot({path:output+'/'+name+'.jpg',quality:97})
    console.log(name,await page.evaluate(()=>{const {camera,renderer}=window.inspectRain;return [camera.position.toArray(),renderer.info.render.calls,renderer.info.render.triangles]}))
  }
  async function step(n=1,render=true){
    return page.evaluate(({n,render})=>{
      const {walk,draw,camera}=window.inspectRain
      for(let i=0;i<n;i++)walk.update(1/60)
      if(render)draw(performance.now())
      return camera.position.toArray()
    },{n,render})
  }
  async function resize(width,height){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  }
  await shoot('arrival')
  await page.click('#quality')
  await page.getByText('Ultra',{exact:true}).click()
  await page.keyboard.press('h')
  await step()
  await shoot('after-the-rain')
  await page.keyboard.down('w')
  const moved=await step(355,false)
  assert(moved[2]<-8)
  await page.keyboard.up('w')
  await page.mouse.move(540,300)
  await page.mouse.down()
  await page.mouse.move(process.env.CAPTURES?472:502,294)
  await page.mouse.up()
  await step(40)
  await shoot('lane')
  await page.keyboard.down('ArrowUp')
  await step(410,false)
  await page.keyboard.up('ArrowUp')
  await page.mouse.move(440,300)
  await page.mouse.down()
  await page.mouse.move(process.env.CAPTURES?580:518,316)
  await page.mouse.up()
  await step(40)
  await shoot('bend')
  await page.keyboard.press('h')
  await page.click('#cinema')
  const cam=await step(150,false)
  assert(cam[2]<-21)
  await page.click('#cinema')
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
  await resize(390,844)
  await page.click('#quality')
  await page.getByText('Mobile',{exact:true}).click()
  await step()
  await shoot('portrait')
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const box=await page.locator('#stick').boundingBox()
  const a={x:box.x+51,y:box.y+51,id:0},b={x:282,y:345,id:1}
  const yaw=await page.evaluate(()=>window.inspectRain.camera.rotation.y)
  await touch('touchStart',a,b)
  await touch('touchMove',{...a,y:a.y+36},{...b,x:b.x+56})
  const result=await step(80,false)
  await touch('touchEnd')
  assert(result[2]>cam[2]+1,'touch move')
  const after=await page.evaluate(()=>window.inspectRain.camera.rotation.y)
  console.log('touch yaw',yaw,after)
  assert(after<yaw-.085,'touch look')
  await resize(844,390)
  await step(30)
  await shoot('landscape')
  await page.mouse.move(10,170)
  await page.mouse.down()
  await page.mouse.move(810,170)
  await page.mouse.up()
  await step(45,false)
  await page.keyboard.down('ArrowUp')
  assert.equal((await step(1800,false))[2],6)
  await page.keyboard.up('ArrowUp')
  await step(50)
  await shoot('return')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
