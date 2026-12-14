// Serve the unmodified Vite build below a repository path, as on GitHub Pages.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {existsSync, readFileSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'

const root=resolve('dist')
const types={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.css':'text/css','.txt':'text/plain'}
const server=createServer((req,res)=>{
  const local=req.url.match(/^\/after-the-rain\/(.*)$/)
  const file=local&&resolve(root,local[1]||'index.html')
  if(!file || !file.startsWith(root+sep)||!existsSync(file)){
    res.writeHead(404).end()
    return
  }
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'})
  res.end(readFileSync(file))
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({
  executablePath:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
try{
  const errors=[]
  const page=await browser.newPage({viewport:{width:800,height:500}})
  page.setDefaultTimeout(180000)
  page.on('pageerror',err=>errors.push(err))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('response',r=>{console.log(r.status(),r.url());if(!r.ok())errors.push(r.url())})
  await page.goto('http://127.0.0.1:'+server.address().port+'/after-the-rain/',{waitUntil:'commit'})
  await page.waitForSelector('body.ready',{state:'attached'})
  await page.keyboard.press('c')
  await page.waitForSelector('body.tour',{state:'attached'})
  await page.waitForTimeout(1500)
  await page.screenshot({path:tmpdir()+'/after-the-rain-production.jpg',quality:95})
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
