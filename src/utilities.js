// Neighborhood feeder, low voltage and telecom lines. Measurements in m.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { plots } from './houses.js'

function surface(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  draw(ctx, width, height)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function concrete(random) {
  return surface(256, 3072, (ctx, w, h) => {
    const data = ctx.createImageData(w, h)
    // Runoff leaves both wide stains and very fine lines.
    const streak = Array.from({ length: w }, () => random()*13)
    const pixels=data.data
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i+=4) {
        const value = 163 + (random() - .5)*38 - random()**20 * 70 - streak[x]
          + 7*Math.sin(x*.12 + .6*Math.sin(y*.02)) - 64*Math.pow(y/h, 22)
        pixels[i]=value
        pixels[i+1]=value-1
        pixels[i+2]=value-4
        pixels[i+3]=255
      }
    }
    ctx.putImageData(data, 0, 0)
    for(let i=0; i<480; i++){
      ctx.fillStyle = 'rgba(45,36,25,0.07)'
      ctx.fillRect(w*random(),h*random(),random()**2 * 10,random()*320)
    }
    for (let y=316; y<h-410; y+=104) {
      ctx.fillStyle='#33332f'
      ctx.beginPath()
      ctx.arc(y%208===108 ? 121 : 170, y, 3, 0, Math.PI*2)
      ctx.fill()
    }
  })
}

function safetySleeve(random) {
  return surface(512,512,(ctx,w,h)=>{
    ctx.fillStyle='#242625'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#e0a737'
    for(let i=-4;i<9;i++){
      ctx.beginPath()
      ctx.moveTo(0, i*128)
      ctx.lineTo(w,i*128-384)
      ctx.lineTo(w,i*128-324)
      ctx.lineTo(0,i*128+60)
      ctx.fill()
    }
    for(let i=0;i<21000;i++){
      ctx.fillStyle=random()>.7?'#b0aca033':'#18151a42'
      ctx.fillRect(random()*w,random()*h,random()*3,random()*7)
    }
    ctx.fillStyle='#1e2223'
    for(let i=0;i<w;i+=32) ctx.fillRect(i,0,4,h)
    ctx.fillRect(0,0,w,18)
    ctx.fillRect(0,h-21,w,21)
  })
}

function enamelSign() {
  return surface(768,512,(ctx,total,h)=>{
    const w=total/3
    ctx.fillStyle='#dfd8c1'
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#14575c'
    ctx.fillRect(6,6,w-12,h-12)
    ctx.textAlign = 'center'
    ctx.fillStyle='#f0ecda'
    ctx.font='bold 40px sans-serif'
    ctx.fillText('住居表示',128,65)
    ctx.font='bold 76px sans-serif'
    Array.from('桜坂町').forEach((c,i)=>ctx.fillText(c,128,158+i*78))
    ctx.fillRect(23,350,210,4)
    for (const y of [24,482]) {
      ctx.fillStyle='#654434'
      ctx.fillRect(18,y,10,11)
      ctx.fillRect(228,y,10,11)
    }
    ctx.font='bold 84px sans-serif'
    ctx.fillStyle='#f0ecda'
    ctx.drawImage(ctx.canvas,0,0,w,h,w,0,w,h)
    ctx.drawImage(ctx.canvas,0,0,w,h,2*w,0,w,h)
    for(const [index,n] of ['3-17','3-19','3-24'].entries()) ctx.fillText(n,128+w*index,451)
  })
}

export function utilities(scene, center) {
  let seed = 281
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 2**32
  const concreteMap = concrete(random)
  const metal = new T.MeshStandardMaterial({metalness:.43, roughness:.58, vertexColors:true})
  const cement = new T.MeshStandardMaterial({map:concreteMap,bumpMap:concreteMap,bumpScale:.028,roughness:.85,vertexColors:true})
  const plastic = new T.MeshStandardMaterial({map:safetySleeve(random), roughness:.53})
  const plate = new T.MeshStandardMaterial({map:enamelSign(), roughness:.33})
  const cable = new T.MeshStandardMaterial({color:0x17191d, roughness:.57})
  const milk = new T.MeshBasicMaterial({color:new T.Color(18,8,3)})
  const batches = new Map()
  const lights = []
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const up = V(0,1,0)
  function add(geo, mat, tint, position) {
    if(position) geo.translate(...position.toArray())
    if(mat.vertexColors){
      const color = new T.Color(tint).multiplyScalar(.79 + random()*.36)
      const arr = new Float32Array(geo.attributes.position.count * 3)
      for(let k=0;k<arr.length;k+=3) color.toArray(arr,k)
      geo.setAttribute('color',new T.BufferAttribute(arr,3))
    }
    if(!batches.has(mat)) batches.set(mat,[])
    batches.get(mat).push(geo)
  }
  function body(p,r,h,color,base=r,n=9,mat=metal) {
    add(new T.CylinderGeometry(r,base,h,n),mat,color,p)
  }
  function rod(a,b,r,color,mat=metal,n=6) {
    const d = b.clone().sub(a)
    const geom = new T.CylinderGeometry(r,r,d.length(),n)
    geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()))
    add(geom,mat,color,a.clone().lerp(b,.5))
  }
  function box(p,dx,dy,dz,color){
    add(new T.BoxGeometry(dx,dy,dz),metal,color,p)
  }
  function hose(pts, r=.018, color, steps=10){
    const path = new T.CatmullRomCurve3(pts)
    add(new T.TubeGeometry(path,steps,r,5,false),color?metal:cable,color)
  }
  const steel=0x646663, dark=0x353738, oxide=0x66432f, tin=0x878983
  function lamp(p, height, reach, bell){
    const brass = 0x514734
    const q=(x,y,z=0)=>p(x+reach,y+height,z)
    // Twin straps, curved outriggers and triangular brace
    hose([p(.11,height-.03),p(.27,height+.10),q(-.24,.39),q(-.05,.35),q(0,.23)],.035,steel)
    rod(p(.12,height-.51),q(-.35,.34),.022,steel)
    box(p(.158,height-.2),.052,.83,.095,dark)
    for(const y of [height-.5,height+.06]) body(p(0,y),.177,.043,steel,.177,16)
    hose([p(0,height+.82,.16),p(.09,height+.33,.16),p(.21,height+.18,.08),q(-.19,.45),q(0,.24)],.014)
    for(const [y,r,h,b,c] of [
      [.233,.057,.11,.083,brass],[.157,.092,.077,.106,dark],
      [.125,.125,.022,.125,brass],[.077,.118,.086,.277,brass],
      [.031,.283,.024,.283,dark],[-.004,.256,.036,.16,0xa97946],
      [-.145,.081,.021,.067,brass]
    ]) {
      if(bell && y>.04) continue
      body(q(0,y),r,h,c,b,24)
    }
    if(bell){
      body(q(0,.185),.118,.298,dark,.247,20)
      body(q(0,.062),.257,.055,brass,.279,20)
      body(q(0,.297),.109,.045,steel,.162,20)
    }
    add(new T.SphereGeometry(.162,18,9).scale(1,.89,1),milk,null,q(0,-.009))
    for(let j=0;j<4;j++){
      const x=Math.sin(j*1.57), z=Math.cos(j*1.57)
      hose([q(x*.17,.034,z*.17),q(x*.15,-.083,z*.15),q(x*.06,-.143,z*.06)],.006,dark,4)
    }
    lights.push(q(0,0))
  }
  function transformer(p, offset, y) {
    const q=(x,dy,z=0)=>p(offset+x,y+dy,z)
    for(const dy of [-.21,.21]){
      box(q(-Math.sign(offset)*.17,dy),Math.abs(offset),.084,.09,steel)
      body(p(0,y+dy),.157,.052,dark,.157,12)
    }
    body(q(0,0),.286,.796,tin,.286,16)
    for(const dy of [-.375,.318,.398]) body(q(0,dy),.305,.04,steel,.305,16)
    for(let j=0; j<9; j++){
      const a = (j-4)*.42
      const rib = new T.BoxGeometry(.075,.49,.021).rotateY(a)
      add(rib,metal,tin,q(Math.cos(a)*.298,-.026,-Math.sin(a)*.298))
    }
    for(const dz of [-.16,.16]){
      body(q(0,.5,dz),.043,.194,dark)
      for(const dy of [.46,.505,.55]) body(q(0,dy,dz),.033,.039,0x948d81,.069)
      hose([q(0,.58,dz),q(.09,.79,dz),p(0,y+.78,dz*1.65),p(0,y+1.06,dz)],.016)
    }
    box(q(0,0,.291),.18,.126,.006,0x414445)
    for(const dz of [.15,-.15]) hose([q(.2,-.21,dz),q(.32,-.6,dz),p(.2,y-.88,dz),p(0,6.51,dz)])
  }

  const right = [12,-7.21,-23,-40,-59]
  const left = [4,-16.4,-34,-52.8]
  function anchor(s,z){
    return (x,y,d=0) => V(center(z)+s*(2.06-x),y,z+d)
  }
  const power=[-.85,.31,1.14]
  const comms=[[.24,6.42,.023],[.65,6.29,.017],[-.29,6.31,.017],
    [.33,5.83,.033],[.4,5.67,.018],[.28,5.42,.016]]
  function pole(s,z,i) {
    const p=anchor(s,z)
    const major = s===1
    const h=major?10.7:7.22
    body(p(0,h/2),.113,h,0xe2dfd3,.19,18,cement)
    body(p(0,.067),.2,.137,0x44423c,.238,16)
    body(p(0,h+.003),.126,.062,steel,.126,12)
    for(let j=0;j<12;j++){
      const y=2.81+j*.376, sign=j%2?1:-1
      rod(p(0,y,0),p(0,y,.31*sign),.014,steel)
      rod(p(0,y,.286*sign),p(0,y+.036,.299*sign),.016,dark)
    }
    // Clamped grounding conduit on the back half of each pole.
    rod(p(-.145,0,-.133),p(-.145,5.4,-.116),.032,steel)
    for(const y of [.31,1.29,2.36,3.69,5.31,5.69,6.27,6.83]){
      body(p(0,y),.20-.007*y,.041,steel,.20-.007*y,16)
      box(p(.16,y,.076),.052,.058,.061,oxide)
    }
    if(i%2 || z===4) {
      const wrap = new T.CylinderGeometry(.19,.2,.867,18,1,true)
      add(wrap,plastic,null,p(0,.766))
    }
    if(z===-7.21 || z===-34 || z===4){
      const angle = -s * .97
      const g=new T.PlaneGeometry(.191,.395).rotateY(angle)
      const n = z===4 ? 0 : z===-7.21 ? 1 : 2
      const uv=g.attributes.uv
      for(let j=0;j<uv.count;j++) uv.setX(j,(uv.getX(j)+n)/3)
      add(g,plate,null,p(.158,1.619,.108))
    }
    for(const y of [6.32,5.74]){
      box(p(.14,y-.05),1.16,.068,.075,steel)
      rod(p(0,y-.42),p(.58,y-.054),.021,steel)
    }
    for(const [x,y] of comms) {
      box(p(x,y),.074,.115,.11,dark)
      if(y===5.42) box(p(x,y+.073),.036,.21,.049,steel)
    }
    // Bundled cable slack, splice canister, drop connections
    rod(p(.325,5.82,.23),p(.325,5.82,.81),.085,dark,metal,10)
    for(const dz of [.26,.35,.733,.784]) rod(p(.325,5.82,dz),p(.325,5.82,dz+.02),.092,steel)
    add(new T.TorusGeometry(.269,.029,5,21).rotateY(.75),cable,null,p(.193,5.2,.246))
    hose([p(.3,5.46,.2),p(.31,5.97,.32),p(.33,6.24,.27),p(.231,6.42,.02)])
    if(major){
      for(const y of [9.93,8.79]){
        box(p(.147,y),2.39,.105,.101,steel)
        body(p(0,y),.15,.16,dark,.15,12)
        for(const end of [-.83,1.08]) rod(p(0,y-.57),p(end,y),.024,steel)
        for(const x of power){
          body(p(x,y+.147),.039,.285,steel)
          for(const dy of [.098,.149,.2]){
            body(p(x,y+dy),.046,.051,0xb1afa5,.091)
          }
          body(p(x,y+.263),.056,.046,dark)
        }
      }
      if(i%2){
        transformer(p,.557,7.43)
        transformer(p,-.512,7.43)
      }
      for(const x of power){
        hose([p(x,9.93+.26),p(x,9.86,.44),p(x*.66,9.20,.56),p(x,9.05)],.014)
      }
    }
    if((major && [1,3,4].includes(i)) || (!major && i!==3)){
      lamp(p,z===-7.21?4.36:4.24+random()*.52,z===-7.21?1.12:.88+random()*.25,!major && i!==1)
    }
  }
  // Short spans have almost parabolic sag. The bundled lines share anchor
  // points, but have different tensions and an occasional loose service loop.
  function span(a,b,drop,radius,breeze=0) {
    const pts=[]
    for(let i=0;i<=8;i++){
      const t=i/8
      const point=a.clone().lerp(b,t)
      point.y-=4*t*(1-t)*drop
      point.x+=Math.sin(Math.PI*t)*breeze
      pts.push(point)
    }
    hose(pts,radius,undefined,16)
    return pts
  }
  for(const [side,positions] of [[1,right],[-1,left]]) {
    positions.forEach((z,i)=>pole(side,z,i))
    const line=[positions[0]+17,...positions,positions.at(-1)-18]
    for(let i=1; i<line.length; i++){
      const a=anchor(side,line[i-1]), b=anchor(side,line[i])
      if(side===1) {
        for(const x of power){
          for(const y of [10.19,9.05]) span(a(x,y),b(x,y),.47+random()*.23,.015,.04)
        }
      }
      const wires = side===1 ? comms : [comms[0],comms[3],comms[4]]
      for(const [x,y,r] of wires){
        const drop=.44+random()*.47
        const pts=span(a(x,y),b(x,y),drop,r,.06)
        if(y===5.83){
          span(a(x+.03,y),b(x+.03,y),drop-.134,.012,.06)
          for(let k=1;k<8;k++){
            const f=k/8, pt=pts[k]
            const end=pt.clone().add(V(.03,4*f*(1-f)*.134,0))
            rod(pt,end,.013,dark)
          }
        }
      }
    }
    positions.forEach((z,j)=>{
      const p=anchor(side,z)
      const opposite=(side===1?left:right)[j]
      if(opposite!==undefined){
        const b=anchor(-side,opposite)
        for(const [x,y] of [[.4,5.67],[.65,6.29]]){
          span(p(x,y),b(x,y),random()*.38+.28,.014)
        }
      }
    })
  }

  // Every service line terminates at a clamp, even on a recessed upper floor.
  plots(center).forEach(({x,z,yaw,side,width,front,offset,tall,eaves},i)=>{
    const corner = (width*.5-.18) * (i%2?1:-1)
    const at=(u,y,d=0)=> V(u+corner,y,d-front-(tall?offset:0))
      .applyAxisAngle(up,yaw).add(V(x,0,z))
    const height=tall?4.73+random()*.28:2.66
    const end=at(0,height,.37)
    const sameSide=i%4!==1
    const from = sameSide?side:-side
    const nearPole = (from===1?right:left).reduce((a,b)=>
      Math.abs(a-end.z)<Math.abs(b-end.z)?a:b)
    const p=anchor(from,nearPole)
    rod(at(0,height,-.035),end,.034,steel)
    body(end,.058,.138,dark)
    span(p(.33,5.83),end,.21+random()*.36,.013)
    hose([end,at(0,height-.31,.32),at(0,height-.16,.08),at(0,height-.21,-.02)],.015)
    if (!sameSide) span(p(.4,5.67),at(0,height+.045,.37),.38,.012)

    if(i%3===2 || !tall){
      // VHF/UHF roof aerial, ridge mast and diagonal stabilizers.
      const y=eaves+2.56+random()*.82
      const mast = at(-.65*Math.sign(corner),y,-1.08)
      const randomBearing = .27 * random()
      const q=(u,dy=0,d=0)=>V(u,dy,d).applyAxisAngle(up,.5+randomBearing).add(mast)
      rod(mast,q(0,-3.47),.024,tin)
      rod(q(-.58),q(.8),.021,tin)
      rod(q(0,-.96),q(.71,-3.26,.45),.011,steel)
      rod(q(0,-.96),q(-.68,-3.26,-.45),.011,steel)
      for(let k=0;k<9;k++){
        const length=k===0?.58:.29-k*.012
        const along=-.55+.16*k
        rod(q(along,0,-length),q(along,0,length),.011,tin)
      }
      hose([q(-.41),q(-.34,-.41),q(0,-.76),q(.03,-3.46)],.012)
    }
  })
  const group = new T.Group()
  group.name = 'Distribution lines and street lighting'
  for(const [mat,parts] of batches){
    const mesh = new T.Mesh(mergeGeometries(parts),mat)
    mesh.castShadow = mat!==milk && mat!==cable && mat!==plate
    mesh.receiveShadow = mat!==milk && mat!==cable
    group.add(mesh)
  }
  scene.add(group)
  return lights
}
