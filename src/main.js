import * as T from 'three'
import { houses } from './houses.js'
import { props } from './props.js'
import { utilities } from './utilities.js'
import { plants } from './plants.js'
import { road } from './road.js'
import { sky } from './sky.js'
import { lighting } from './lighting.js'
import { film } from './film.js'
import { controls } from './controls.js'

const center=z=>1.04*(1-Math.cos(z*.149))-.015*z
const canvas=document.querySelector('canvas')
if(!canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})){
  document.querySelector('#loading').textContent='この作品の再生には WebGL 2 が必要です。'
  throw Error('WebGL 2 unavailable')
}
canvas.addEventListener('webglcontextrestored',()=>location.reload())
const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.info.autoReset=false
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(67,1,.06,120)
camera.position.set(-.2,1.54,0)
camera.rotation.order='YXZ'
camera.rotation.set(.055,-.098,0)
scene.fog=new T.FogExp2(new T.Color(.402,.34,.43),.0205)
const atmosphere=sky(scene)
if(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')){
  scene.environment=atmosphere.environment
}else{
  scene.add(new T.HemisphereLight(0xadc4ff,0x958078,.63))
}
scene.environmentIntensity=.63

// End the lane in overlapping low hills with a distant roofline.
function horizon(sign){
  for(let layer=0;layer<3;layer++){
    const p=[],idx=[]
    const d=sign*(sign>0?41+layer*12:70+layer*6)
    for(let i=0;i<=500;i++){
      const x=(i-250)*.3
      const h=4+layer*2+Math.sin(x*.22+layer*5)+Math.sin(x*.063+layer)*2.8+Math.sin(i*32.9)*.26
      p.push(x,-1,d,x,h,d)
      const n=i*2
      if(n)idx.push(n-2,n-1,n,n,n-1,n+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setIndex(idx)
    scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0x47526d,side:T.DoubleSide})))
  }
}
horizon(1);horizon(-1)
houses(scene,center)
const lamps=utilities(scene,center)
const headlights=props(scene,center)
plants(scene,center)
const street=road(scene,center)
const lights=lighting(scene,lamps,headlights,center)

// Batch repeated components in sections, retaining frustum culling along the lane.
function batch(){
  const groups=new Map()
  scene.updateMatrixWorld()
  scene.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.isReflector)return
    const m=o.material
    if(m.transparent||(!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial))return
    const type=o.geometry.type
    if(m.isMeshStandardMaterial){
      o.receiveShadow=true
      if(type==='BoxGeometry'||type==='CylinderGeometry') o.castShadow=true
    }
    // Different hues of the same finish can share one GPU draw.
    const shared=m.isMeshStandardMaterial && !m.emissiveMap && !m.emissive.getHex() &&
      (type==='BoxGeometry'||type==='CylinderGeometry')
    const finish=shared?[m.map?.uuid,m.bumpMap?.uuid,m.roughness,m.metalness,m.customProgramCacheKey()].join('-'):m.id
    const key=[finish,o.geometry.id,Math.floor(o.matrixWorld.elements[14]/16)].join('/')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(o)
  })
  for(const list of groups.values()){
    if(list.length<2)continue
    const first=list[0], mesh=new T.InstancedMesh(first.geometry,first.material,list.length)
    mesh.castShadow=first.castShadow
    mesh.receiveShadow=first.receiveShadow
    const tint=list.some(o=>o.material!==first.material)
    if(tint){
      const m=first.material
      mesh.material=m.clone()
      mesh.material.onBeforeCompile=m.onBeforeCompile
      mesh.material.customProgramCacheKey=m.customProgramCacheKey
      mesh.material.color.set(0xffffff)
    }
    list.forEach((o,i)=>{
      mesh.setMatrixAt(i,o.matrixWorld)
      if(tint)mesh.setColorAt(i,o.material.color)
      o.removeFromParent()
    })
    scene.add(mesh)
  }
}
batch()
// Switch to the solid backing roof at distance by omitting the individual tiles.
// Cull small, nearly subpixel props in the hazy end of the street.
const details=[]
scene.traverse(o=>{
  if(!o.isMesh||o.isReflector||!o.frustumCulled)return
  const tile=o.geometry.name==='kawara'
  if(!tile && o.geometry.attributes.position.count<240)return
  const box=new T.Box3().setFromObject(o)
  if(tile||box.max.z-box.min.z<2.4){
    details.push({o,min:box.min.z,max:box.max.z,tile})
  }
})
const cameraFilm=film(renderer,camera)
let level,scale=1
function resize(){
  const w=innerWidth,h=innerHeight
  const pixelRatio=Math.min(devicePixelRatio*[1,1.16,1.35][level],[1.24,1.5,2][level],Math.sqrt([950000,2500000,5300000][level]/(w*h)))*scale
  const W=Math.max(8,Math.floor(w*pixelRatio)),H=Math.max(8,Math.floor(h*pixelRatio))
  renderer.setSize(W,H,false)
  camera.aspect=w/h
  camera.fov=T.MathUtils.clamp(72+14*(1.5-w/h),65,83)
  camera.updateProjectionMatrix()
  cameraFilm.resize(W,H,level)
  const reflection=[.39,.6,.92][level]
  street.resize(W*reflection,H*reflection)
}
function quality(i){
  level=i; scale=1
  lights.resize([1024,2048,4096][i])
  resize()
}
const walk=controls(camera,center,quality)
addEventListener('resize',resize)
let last=performance.now(),elapsed=0, samples=0,total=0
function draw(now){
  const delta=(now-last)*.001
  const dt=T.MathUtils.clamp(delta,.001,.1)
  last=now;elapsed+=dt
  walk.update(dt)
  for(const item of details){
    const r=(item.tile?[11,19,38]:[14,25,48])[level]
    item.o.visible=camera.position.z>=item.min-r && camera.position.z<=item.max+r
  }
  lights.update(renderer,camera)
  atmosphere.update(elapsed)
  street.update(elapsed)
  renderer.info.reset()
  cameraFilm.render(scene,elapsed)
  if(!document.body.classList.contains('ready')) document.body.classList.add('ready')
  if(elapsed>1 && delta<.5 && !document.hidden){
    samples++;total+=delta
    if(samples>=72){
      const fps=samples/total
      const next=T.MathUtils.clamp(scale+(fps<26?-.12:fps>52?.06:0),.64,1)
      if(next!==scale && level!==2){scale=next;resize()}
      samples=total=0
    }
  }
  if(!import.meta.env.DEV || !location.search.includes('single')) requestAnimationFrame(draw)
}
if(import.meta.env.DEV)window.inspectRain={scene,camera,renderer,walk,draw}
T.DefaultLoadingManager.onLoad=()=>{
  T.DefaultLoadingManager.onLoad=undefined
  requestAnimationFrame(draw)
}
