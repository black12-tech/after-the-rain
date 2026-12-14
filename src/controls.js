import { MathUtils, Vector2 } from 'three'

export function controls(camera,center,quality){
  const $=id=>document.getElementById(id)
  const body=document.body,canvas=document.querySelector('canvas')
  const {clamp,damp}=MathUtils
  const held=new Set(),stick=new Vector2(),speed=new Vector2()
  let x=camera.position.x,z=camera.position.z,yaw=camera.rotation.y,pitch=camera.rotation.x
  let stride=0,swing=0,auto=false,direction=1,phase=0,tourSpeed=0
  let pointer=null,joystick=null
  const coarse=matchMedia('(pointer:coarse)').matches
  function clean(){
    body.classList.toggle('clean')
    document.querySelector('main').inert=body.classList.contains('clean')
    $('choices').hidden=true
    $('quality').setAttribute('aria-expanded','false')
  }
  $('hide').onclick=clean
  const full=$('full')
  if(!document.fullscreenEnabled)full.hidden=true
  full.onclick=async()=>{
    if(!document.fullscreenEnabled)return
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.addEventListener('fullscreenchange',()=>{
    full.title=document.fullscreenElement?'全画面を終了 (F)':'全画面 (F)'
    full.querySelector('path').setAttribute('d',document.fullscreenElement?
      'M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
  })
  const choices=$('choices')
  function menu(open){
    choices.hidden=!open
    $('quality').setAttribute('aria-expanded',open)
  }
  $('quality').onclick=()=>menu(choices.hidden)
  function choose(i){
    quality(i)
    Array.from(choices.children).forEach((b,k)=>b.setAttribute('aria-pressed',2-k===i))
    $('quality').querySelector('span').textContent=choices.children[2-i].textContent
    menu(false)
  }
  Array.from(choices.children).forEach((el,i)=>el.onclick=()=>choose(2-i))
  choose(coarse?0:1)

  function tour(on){
    if(on===auto)return
    auto=on
    body.classList.toggle('tour',auto)
    const button=$('cinema')
    button.setAttribute('aria-pressed',auto)
    button.querySelector('path').setAttribute('d',auto?'M6 5h4v14H6zM14 5h4v14h-4z':'M7 4.8 19 12 7 19.2Z')
    button.querySelector('span').textContent=auto?'Pause':'Cinematic'
    yaw=camera.rotation.y;pitch=camera.rotation.x
    speed.set(0,0);tourSpeed=0
    if(auto){
      if(z<-21)direction=-1
      if(z>1)direction=1
      yaw=MathUtils.euclideanModulo(yaw+Math.PI,Math.PI*2)-Math.PI
      camera.rotation.y=yaw
      releaseStick()
    }
  }
  $('cinema').onclick=()=>tour(!auto)
  const movement=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
    held.add(e.code)
    if(movement.includes(e.code)){tour(false);e.preventDefault()}
    if(e.code==='KeyH')clean()
    if(e.code==='KeyC')tour(!auto)
    if(e.code==='KeyF')full.click()
    if(e.code==='Escape'){
      menu(false)
      if(body.classList.contains('clean'))clean()
      tour(false)
    }
  })
  addEventListener('keyup',e=>held.delete(e.code))
  addEventListener('blur',()=>{held.clear();pointer=null;releaseStick()})
  canvas.onpointerdown=e=>{
    menu(false)
    if(pointer||e.button!==0)return
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==pointer?.id)return
    const dx=e.clientX-pointer.x, dy=e.clientY-pointer.y
    pointer.x=e.clientX;pointer.y=e.clientY
    pointer.travel+=Math.abs(dx)+Math.abs(dy)
    if(pointer.travel>3){
      tour(false)
      const sensitivity=1.75/Math.max(innerHeight,450)
      yaw-=dx*sensitivity
      pitch=clamp(pitch-dy*sensitivity,-1.36,1.36)
    }
  }
  canvas.onpointerup=canvas.onpointercancel=e=>{
    if(e.pointerId!==pointer?.id)return
    if(pointer.travel<=3&&body.classList.contains('clean'))clean()
    pointer=null
  }
  const pad=$('stick')
  function padMove(e){
    if(e.pointerId!==joystick)return
    const b=pad.getBoundingClientRect()
    stick.set(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2).divideScalar(37).clampLength(0,1)
    pad.firstChild.style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)'
  }
  function releaseStick(){
    stick.set(0,0);joystick=null;pad.firstChild.style.transform=''
  }
  pad.onpointerdown=e=>{
    if(joystick!==null)return
    pad.setPointerCapture(e.pointerId)
    joystick=e.pointerId
    padMove(e)
  }
  pad.onpointermove=padMove
  pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId===joystick)releaseStick()}
  const key=(a,b)=>Number(held.has(a)||held.has(b))
  const motion=new Vector2()
  function update(dt){
    if(auto){
      phase+=dt
      // Slow dolly, with pauses near the bend, returning along the same track.
      if(z<-24.1)direction=-1
      if(z>3.8)direction=1
      tourSpeed=damp(tourSpeed,direction*.85,1.1,dt)
      z-=dt*tourSpeed
      x=damp(x,center(z)+Math.sin(.36*phase)*.49,1.05,dt)
      yaw=Math.atan2(x-center(z-9),9)+.21*Math.sin(phase*.27)
      pitch=.03+.125*Math.sin(.33*phase)+.032*Math.sin(phase*.81)
      swing=damp(swing,0,5,dt)
    }else{
      const pace=key('ShiftLeft','ShiftRight')?2.95:1.58
      const angle=camera.rotation.y
      motion.set(key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+stick.x,
        key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+stick.y)
        .clampLength(0,1).multiplyScalar(pace).rotateAround(origin,-angle)
      speed.lerp(motion,1-Math.exp(-10*dt))
      z=clamp(z+speed.y*dt,-27.45,6)
      // A continuous swept corridor leaves clearance for plants, bikes and poles.
      const edge=1.56-.17*Math.exp(-((z+2)**2))
      x=clamp(x+speed.x*dt,center(z)-edge,center(z)+edge)
      stride+=dt*speed.length()*5.8
      swing=damp(swing,Math.min(1,speed.length()*.68),9,dt)
    }
    const r=camera.rotation, response=auto?1.6:19
    r.y=damp(r.y,yaw,response,dt)
    r.x=damp(r.x,pitch,response,dt)
    r.z=Math.sin(stride*.5)*swing*.003
    camera.position.set(x+Math.sin(stride*.5)*swing*.016,1.54+Math.sin(stride)*swing*.022,z)
  }
  const origin=new Vector2()
  return {update}
}
