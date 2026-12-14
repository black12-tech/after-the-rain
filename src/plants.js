import * as T from 'three'
import { plots } from './houses.js'

const vec = (x,y,z) => new T.Vector3(x,y,z)
const TAU = Math.PI*2
const radial = (a,r,y=0) => vec(Math.cos(a)*r,y,Math.sin(a)*r)
const up = vec(0,1,0)
const tint = (hex, exposure=1) => new T.Color(hex).multiplyScalar(exposure)

// Neutral, self-shaded atlas. Pigment and canopy occlusion vary per shoot.
function foliageAtlas(rand) {
  const size=384, c=document.createElement('canvas')
  c.width=size*4
  c.height=size*3
  const g=c.getContext('2d')
  function leaf(x,y,a,l,w,shade,lobes=0) {
    g.save()
    g.translate(x,y)
    g.rotate(a)
    g.scale(w,-l)
    const value = (n) => {
      const v=Math.min(255,Math.floor(shade*n))
      return 'rgb('+v+','+v+','+Math.floor(v*.95)+')'
    }
    const grad=g.createLinearGradient(-.45,.08,.35,.75)
    for (const [p,n] of [[0,128],[.42,203],[.53,226],[.54,179],[1,241]]) grad.addColorStop(p,value(n))
    g.fillStyle=grad
    g.beginPath()
    g.moveTo(0,0)
    if(lobes){
      for(let i=0;i<=lobes*2;i++){
        const a=i/lobes*1.24-1.24, h=(1.04-.25*a*a)*(i%2?.39: .95)
        g.lineTo(Math.sin(a)*h*.62,Math.cos(a)*h)
      }
    } else {
      g.bezierCurveTo(-.41,.1,-.73,.39,0,1)
      g.bezierCurveTo(.47,.63,.65,.25,0,0)
    }
    g.fill()
    g.clip()
    g.lineWidth=.012
    g.strokeStyle='rgba(255,255,210,.38)'
    g.beginPath()
    g.moveTo(0,0)
    g.lineTo(0,1)
    g.stroke()
    if(l>75){
      g.lineWidth=.004
      g.beginPath()
      for(let i=0;i<15;i++){
        const t=.1+i*.05
        g.moveTo(0,t)
        g.quadraticCurveTo(.32,t+.1,.5,t+.31)
        g.moveTo(0,t)
        g.quadraticCurveTo(-.25,t+.09,-.5,t+.23)
      }
      g.stroke()
    }
    g.restore()
  }
  for(let id=0;id<12;id++){
    g.save()
    g.translate(size*(id%4),size*(id>>2))
    g.beginPath()
    g.rect(3,3,size-6,size-6)
    g.clip()
    if (id<8) {
      const pine=id>=5
      const stem=(x,y,a,len,n)=>{
        const dx=Math.sin(a)*len, dy=-Math.cos(a)*len
        g.lineWidth=1+n*1.2
        g.strokeStyle=n>0?'#625341':'#888264'
        g.beginPath()
        g.moveTo(x,y)
        g.lineTo(x+dx,y+dy)
        g.stroke()
        if(n>0){
          for(let j=0;j<4;j++){
            const f=(j+1)*.25
            stem(x+dx*f,y+dy*f,a+(j%2?1:-1)*rand(.28,1.05)*(1.3-f*.65),len*rand(.44,.75),n-1)
          }
        } else {
          const count=pine?42:8
          for(let j=0;j<count;j++){
            const f=(j+1)/count
            leaf(x+dx*f,y+dy*f,a+(j%2?1:-1)*rand(.12,1.35),rand(25,55),pine?rand(2,5):rand(17,34),rand(.53,1.15),id===4?6:0)
          }
        }
      }
      stem(size*.5,size-4,rand(-.2,.2),134,2)
    } else {
      leaf(size*.5,size-9,0,size-18,size*(id===9?.85:1),1,id===10?6:id===11?4:0)
    }
    g.restore()
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

// Each street section shares indexed buffers, allowing independent culling.
function batch() {
  const xyz=[], normal=[], uv=[], rgb=[], index=[]
  function add(p,n,c,u=0,v=0) {
    xyz.push(p.x,p.y,p.z)
    normal.push(n.x,n.y,n.z)
    rgb.push(c.r,c.g,c.b)
    uv.push(u,v)
    return xyz.length/3-1
  }
  function face(a,b,c,d){ index.push(a,b,c,a,c,d) }
  function finish(group,material,name,cast=true) {
    if(!index.length) return
    const geo=new T.BufferGeometry()
    for(const [key,data,dim] of [['position',xyz,3],['normal',normal,3],['color',rgb,3],['uv',uv,2]]) {
      geo.setAttribute(key,new T.Float32BufferAttribute(data,dim))
    }
    geo.setIndex(index)
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    mesh.castShadow=cast
    mesh.receiveShadow=cast
    group.add(mesh)
  }
  return {add,face,finish}
}

function ceramicMap(random) {
  const c=document.createElement('canvas')
  c.width=512
  c.height=256
  const ctx=c.getContext('2d'), data=ctx.createImageData(c.width,c.height)
  const stain=Array.from({length:512},()=>random(0,1))
  for(let y=0;y<c.height;y++){
    const ring=random(0,7)
    for(let x=0;x<c.width;x++){
      const i=(x+y*c.width)*4
      const n=ring+random(0,19)+stain[x]*8+Math.sin(x*.091+y*.014)*6+Math.cos(x*.19)*3
      data.data.set([249-n,251-n,242-n,255],i)
    }
  }
  ctx.putImageData(data,0,0)
  const map=new T.CanvasTexture(c)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function plants(scene,center) {
  let seed=18133
  const random=(a=0,b=1)=>{
    seed=Math.imul(1664525,seed)+1013904223 >>> 0
    return a+(b-a)*seed/4294967296
  }
  const pick=a=>a[Math.floor(random()*a.length)]
  const group=new T.Group()
  group.name='庭木と鉢植え'
  scene.add(group)
  const map=ceramicMap(random)
  const clay=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.0006,side:T.DoubleSide,roughness:.72})
  const leafMaterial=new T.MeshStandardMaterial({
    map:foliageAtlas(random),alphaTest:.39,vertexColors:true,roughness:.54,side:T.DoubleSide
  })
  // Diffuse sky transmission on thin leaves, also on the underside.
  leafMaterial.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  const shadowCanvas=document.createElement('canvas')
  shadowCanvas.width=shadowCanvas.height=64
  const ctx=shadowCanvas.getContext('2d')
  const shade=ctx.createRadialGradient(32,32,2,32,32,32)
  shade.addColorStop(0,'rgba(0,0,0,.92)')
  shade.addColorStop(.5,'rgba(0,0,0,.54)')
  shade.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=shade
  ctx.fillRect(0,0,64,64)
  const occlusion=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false})
  let solid,foliage
  const shadows=batch()
  function contact(p,r) {
    const ring=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>
      shadows.add(p.clone().add(vec(r*x,.006,r*z)),up,tint(0x000000),(x+1)/2,(z+1)/2))
    shadows.face(...ring)
  }
  // Foliage cards follow individual branch tips. Bent blades use a midrib.
  function shoot(p,axis,w,a,c,id,bend=0) {
    const across=radial(a,w*.5)
    const n=axis.clone().cross(across).normalize()
    if(n.y<0) n.negate()
    n.y+=.68
    n.normalize()
    const left=(id%4)*.25, bottom=(2-(id>>2))/3
    const count=bend?3:1
    let last
    for(let i=0;i<=count;i++){
      const t=i/count
      const q=p.clone().addScaledVector(axis,t)
      q.y+=bend*4*t*(1-t)
      const shade=c.clone().multiplyScalar(.57+.58*t)
      const v=bottom+t/3
      const j=foliage.add(q.clone().sub(across),n,shade,left,v)
      foliage.add(q.clone().add(across),n,shade,left+.25,v)
      if(i) foliage.face(last,last+1,j+1,j)
      last=j
    }
  }
  function wood(p,q,r0,r1,color) {
    const axis=q.clone().sub(p).normalize()
    const u=axis.clone().cross(Math.abs(axis.y)>.9 ? vec(1,0,0):up).normalize()
    const v=axis.clone().cross(u)
    const sides=r0>.065?9:r0>.022?6:4
    let last
    for(let i=0;i<=sides;i++){
      const a=TAU*i/sides
      const n=u.clone().multiplyScalar(Math.sin(a)).addScaledVector(v,Math.cos(a))
      const c=tint(color,random(.72,1.19))
      const j=solid.add(p.clone().addScaledVector(axis,-.6*r0).addScaledVector(n,r0),n,c,i/sides,0)
      solid.add(q.clone().addScaledVector(axis,.43*r1).addScaledVector(n,r1),n,c,i/sides,1)
      if(i) solid.face(last,last+1,j+1,j)
      last=j
    }
  }

  function tree(base,side,height,pine) {
    const color=pine?pick([0x547348,0x44694a]):pick([0x63813e,0x82a342,0x607e49,0x5e863a,0x789745])
    const bark=pick([0x4d4136,0x5a5243,0x625448,0x655b4e])
    const branch=(p,direction,len,r,depth)=>{
      const q=p.clone().addScaledVector(direction,len)
      wood(p,q,r,r*(depth===0?.25:.74),bark)
      if(depth>0) {
        const angle=random(0,TAU)
        const count=depth===1?3:2
        for(let k=0;k<count;k++){
          const d=direction.clone().multiplyScalar(.65)
          d.add(radial(angle+k*TAU/count,random(.38,.93),random(-.27,.64)))
          d.y*=pine?.54:.83
          if(Math.abs(q.x-center(q.z))>3.3) d.x=-side*Math.abs(d.x)
          if(side*(q.x-center(q.z))<.88)d.x=side*Math.abs(d.x)
          branch(q,d.normalize(),len*random(.54,.81),r*.61,depth-1)
        }
      } else {
        const gloss=random(.75,1.28)
        for(let k=0;k<8;k++){
          const az=k*2.4+random(-.6,.6)
          const d=radial(az,random(.37,.76),pine?random(-.17,.37):random(-.38,.62))
          const width=random(.68,1.05)
          shoot(q,d,width,az+random(1,2.1),tint(color,gloss*(.9+d.y)),pine?pick([5,6,7]):pick([0,1,2,3,4]))
        }
      }
    }
    let p=base
    const count=pine?10:8
    const radius=height*.019
    for(let j=0;j<count;j++){
      const k=j/count
      const q=p.clone().add(vec(-side*random(-.09,.21),height/count,random(-.23,.23)))
      wood(p,q,radius*(1-k),radius*(1-(j+.88)/count),bark)
      if(j>1){
        const d=radial(j*2.4+random(-.5,.5),1,pine?random(-.13,.42):random(.25,1.08))
        d.x=-side*Math.max(.01,Math.abs(d.x)-.24)
        branch(q,d.normalize(),random(.62,1.19)*(1.3-k*.64),radius*.41*(1.56-k),3)
      }
      p=q
    }
  }

  function shrub(p,scale,color,flower=false,wall=0) {
    // Keep the low branches in the garden until they clear the coping.
    const start=p.clone()
    if(wall){
      start.y=wall-.26
      wood(p,start,.052,.036,0x584840)
    }
    for(let j=0;j<11;j++){
      const a=j*2.4
      const d=radial(a,scale*random(.11,.46),scale*random(.35,.76))
      if(wall){
        d.y=.33+d.y*.47
        d.x*=.77
      }
      const tip=start.clone().add(d)
      wood(start,tip,.011*scale,.004*scale,0x504932)
      for(let i=0;i<6;i++){
        const az=a+i*2.4
        const length=random(.25,.54)*scale*(wall?.81:1)
        shoot(tip,radial(az,length,random(-.19,.39)*scale*(wall?.75:1)),length,az+1.57,tint(color,random(.63,1.46)),pick([0,1,3,4]))
      }
      if(flower&&random()>.46){
        const center=tip.clone().add(vec(0,.1*scale,0))
        const hue=pick([0xc59cc3,0x8292ca,0x909ddf])
        for(let i=0;i<28;i++){
          const az=2.4*i
          const f=i/28
          const bud=center.clone().add(radial(az,Math.sqrt(1-f*f)*.084*scale,.087*f*scale))
          shoot(bud,radial(az,.022*scale,.019*scale),.035*scale,az+1.57,tint(hue,.7+f*.7),8)
        }
      }
    }
  }

  function rosette(base,scale,kind) {
    const shade=pick([0x90ad4d,0x7c9c51,0x648543,0x41723f,0x597f38])
    for(let i=0;i<22;i++){
      const angle=i*2.4
      const s=scale*random(.68,1.08)
      const f=i/22
      shoot(base,radial(angle,s*(1-.82*f),s*(f-.31)),s*(kind===0?.18:.42),angle+1.57,
        tint(shade,random(.65,1.4)),kind===0?9:8,s*.29)
    }
  }

  // A turned cross-section gives each pot a foot, rolled lip, inset and soil.
  function pot(p,r,kind){
    const h=r*random(1.18,1.94)
    const foot=random(.54,.83)
    const hex=pick([0xac5939,0x9b4a31,0xcc724b,0x856440,0xd4caac,0x658884,0x5c6064,0x735144])
    const profile=[
      [foot-.02,0,.29],[foot,.04,.63],[foot,.11,.68],[foot+.04,.12,.79],
      [.935,.71,.85],[.93,.77,.55],[.99,.78,.6],[1,.81,1.1],[1,.97,1.16],
      [.97,1,1.26],[.88,1,1.2],[.85,.97,.77],[.85,.84,.38],[0,.84,.18]
    ]
    const sides=20
    for(let i=1;i<profile.length;i++){
      const [r0,y0,c0]=profile[i-1], [r1,y1,c1]=profile[i]
      const soil=i===profile.length-1
      const c=soil?0x403120:hex
      for(let j=0;j<=sides;j++){
        const a=j/sides*TAU
        const n=radial(a,(y1-y0)*h,(r0-r1)*r).normalize()
        const index=solid.add(p.clone().add(radial(a,r*r0,h*y0)),n,tint(c,soil?.4:c0),j/sides,y0)
        solid.add(p.clone().add(radial(a,r*r1,h*y1)),n,tint(c,soil?1:c1),j/sides,soil?.55:y1)
        if(j) solid.face(index-2,index-1,index+1,index)
      }
    }
    contact(p,r*1.57)
    const sprout=p.clone().add(vec(0,.85*h,0))
    if(kind===2) shrub(sprout,r*3.22,pick([0x628139,0x628a56,0x577144]),true)
    else if(kind===3) {
      for(let i=0;i<4;i++){
        const tip=sprout.clone().add(radial(i*2.4,r*1.03,r*random(1.9,5)))
        wood(sprout,tip,.009,.004,0x645536)
        for(let j=0;j<16;j++){
          const a=j*2.4, f=.41+.59*(j/16)
          const branch=sprout.clone().lerp(tip,f)
          shoot(branch,radial(a,r*(1.8-f),r*random(-.3,.95)),r*.61,a+1.57,tint(0x7c9e46,random(.81,1.36)),8,.17*r)
        }
      }
    } else rosette(sprout,r*random(1.31,1.91),kind)
  }
  function litter(z,offset){
    const a=random(0,TAU)
    const s=random(.049,.126)
    const p=vec(center(z)+offset,.007,z)
    shoot(p,radial(a,s,.003),s*random(.43,.96),a+1.57,
      tint(pick([0xba7333,0xb6a142,0xaf722e,0xa04b21,0x664026,0x857330,0x7d882b])),pick([8,9,10]),.006)
  }
  // Ivy coming over the back of selected garden walls. Follow the actual
  // coping height and let each tendril drift down at a different angle.
  function ivy(at,along,wallHeight,yaw) {
    const color=pick([0x678732,0x4d7440,0x799143])
    for(let i=0;i<17;i++){
      let u=along+random(-.64,.64)
      const len=Math.floor(random(5,20))
      const drift=random(-.022,.022)
      let h=wallHeight+.13
      let last=at(u,2.68)
      last.y=h
      for(let j=0;j<len;j++){
        const p=at(u,2.432+random(-.032,.02))
        p.y=h
        wood(last,p,.004,.003,0x556035)
        for(const sign of [-1,1]){
          const d=vec(sign*random(.02,.103),random(-.096,.018),random(.008,.081)).applyAxisAngle(up,yaw)
          shoot(p,d,random(.084,.126),-yaw+random(-.37,.37),tint(color,random(.6,1.32)),pick([8,11]))
        }
        last=p
        h-=random(.031,.061)
        u+=drift+random(-.047,.047)
      }
    }
  }
  const reservations={
    '-1':[[4,.45],[-16.4,.45],[-34,.45],[-52.8,.45],[-6.79,.92],[-20.04,1.44]],
    '1':[[12,.45],[-7.21,.45],[-23,.45],[-40,.45],[-59,.45],[-2.05,1.42],[-21.75,.98]]
  }
  const gardens=plots(center)
  // Break up the rhythm of the eaves with alternating tall and low gardens.
  const heights=[[4.8,0,6.9,0,5.7,4.1,0,6.3,5.7,0],[0,0,5.1,6.2,0,5.4,6.9,0,4.4]]
  for(const side of [-1,1]){
    const row=gardens.filter(o=>o.side===side)
    for(let k=0;k<row.length;k++){
      if(k%3===0) {
        solid=batch()
        foliage=batch()
      }
      const {x,z,length,yaw,gate,wallHeight=1.6}=row[k]
      const at=(along,out)=>vec(along,0,-out).applyAxisAngle(up,yaw).add(vec(x,0,z))
      const height=heights[(side+1)/2][k]
      const behind=-Math.sign(gate)
      if(height)tree(at(behind*random(.35,1.43),3.15),side,height,height>6)
      const count=height?2:3
      for(let i=0;i<count;i++){
        const along=behind*(i*1.08+random(-.24,.38))
        const root=at(along,3.19)
        shrub(root,random(1.16,1.68),pick([0x486931,0x4b7736,0x69843a]),false,wallHeight)
      }
      if(random()<.74||k<3){
        let next=gate+behind*1.36
        const count=pick([2,3,4,5,6])
        for(let i=0;i<count;i++){
          const r=random(.096,.204)
          next+=behind*r
          const p=at(next,2.45-r-random(.012,.11))
          const busy=reservations[side].some(([z,r])=>Math.abs(p.z-z)<r)
          const grate=Math.abs((p.z-(side<0?14.4:12))/7.2-Math.round((p.z-(side<0?14.4:12))/7.2))<.07
          if(!busy&&!grate)pot(p,r,(k+i)%4)
          next+=behind*(r+random(.026,.17))
        }
      }
      for(let i=0;i<19;i++){
        const along=random(-.5,.5)*length
        const edge=at(along,random(2.36,2.48))
        if(Math.abs(along-gate)>.88){
          const size=random(.041,.18)
          for(let j=0;j<12;j++){
            const a=j*2.4
            shoot(edge,radial(a,size*random(.12,.76),size*random(.12,1.21)),size*random(.045,.175),a+1.57,
              tint(pick([0x78903f,0x617529,0x7b9835,0x58793a])),9,size*.13)
          }
        }
        const offset=random()<.89?random(1.63,2.33):random(0,1.62)
        litter(edge.z,side*offset)
        if(i<4){
          for(let j=0;j<5;j++)litter(edge.z+random(-.22,.22),side*random(1.96,2.37))
        }
      }
      // Keep the detail pass independent of tree and planter placement.
      const savedSeed=seed
      if((side<0?[2,4,8]:[0,3,6]).includes(k)){
        ivy(at,behind*random(.35,1.2),wallHeight,yaw)
      }
      seed=savedSeed
      if(k%3===2||k===row.length-1){
        solid.finish(group,clay,'樹皮・素焼き')
        foliage.finish(group,leafMaterial,'松・庭木・草花')
      }
    }
  }
  shadows.finish(group,occlusion,'鉢底の陰',false)
}
