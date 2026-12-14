import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { plots } from './houses.js'

const pi = Math.PI
const yAxis = new T.Vector3(0, 1, 0)
const vec = (...args) => new T.Vector3(...args)
const finish = (color, roughness=.55, metalness=.02, map=null) =>
  new T.MeshStandardMaterial({color, roughness, metalness, map})
const black = finish(0x19191a,.86)
const iron = finish(0x313637,.49,.45)
const steel = finish(0xacb4b7,.31,.62)
const chrome = finish(0xe0dacc,.2,.77)
const orange = finish(0xff8425,.22)
const red = finish(0x990d08,.18)
const white = finish(0xe7e1cc,.4)
const enamel = finish(0x728782,.23,.45)
const glass = finish(0x172228,.095,.49)
const unit = new T.BoxGeometry()
const rod = new T.CylinderGeometry(1,1,1,8)
const disk = new T.CylinderGeometry(1,1,1,28)
const ball = new T.SphereGeometry(1,16,8)
const bead = new T.SphereGeometry(1,8,4)
const plane = new T.PlaneGeometry()

// Merge small parts just once per model. A complete outdoor unit shares the
// same geometry with all the other units installed along the street.
function model(make) {
  const batches = new Map()
  function add(geometry, mat, pos, scale=[1,1,1], rotation=[]) {
    let q = rotation.isQuaternion ? rotation : new T.Quaternion().setFromEuler(new T.Euler(...rotation))
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    g.applyMatrix4(new T.Matrix4().compose(vec(...pos), q, vec(...scale)))
    if (!batches.has(mat)) batches.set(mat,[])
    batches.get(mat).push(g)
  }
  const box = (mat, pos, size, angle) => add(unit,mat,pos,size,angle)
  const round = (mat,pos,size,r,angle) => add(new RoundedBoxGeometry(...size,1,r),mat,pos,undefined,angle)
  const oval = (mat,pos,size,angle) => add(Math.max(...size)<.055?bead:ball,mat,pos,size,angle)
  const line = (mat,r,...points) => {
    for (let i=1;i<points.length;i++) {
      const a=vec(...points[i-1]), b=vec(...points[i]), delta=b.clone().sub(a)
      add(r>.035 ? disk:rod,mat,a.lerp(b,.5).toArray(),[r,delta.length(),r],
        new T.Quaternion().setFromUnitVectors(yAxis,delta.normalize()))
    }
  }
  const hoop = (mat,pos,r,tube,rotation,arc=2*pi) =>
    add(new T.TorusGeometry(r,tube,6,32,arc),mat,pos,undefined,rotation)
  make({box, round, line, oval, hoop, add})
  const result = new T.Group()
  for (const [material, pieces] of batches) {
    const mesh = new T.Mesh(mergeGeometries(pieces),material)
    mesh.castShadow = mesh.receiveShadow = !material.isMeshBasicMaterial
    result.add(mesh)
  }
  return result
}

function paint(w,h,draw) {
  const c=document.createElement('canvas')
  c.width=w
  c.height=h
  draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}

function numberPlate() {
  return finish(0xffffff,.34,.12,paint(512,256,ctx=>{
    ctx.fillStyle='#edb734'
    ctx.fillRect(0,0,512,256)
    ctx.fillStyle='#291e0f'
    ctx.textAlign='center'
    ctx.font='bold 54px sans-serif'
    ctx.fillText('湘南  580',256,68)
    ctx.font='bold 56px sans-serif'
    ctx.fillText('す',50,186)
    ctx.font='bold 152px sans-serif'
    ctx.fillText('12-08',288,218,394)
    for (const x of [87,425]) {
      ctx.beginPath()
      ctx.arc(x,35,9,0,pi*2)
      ctx.fill()
    }
  }))
}

function wagon() {
  const bulb=new T.MeshBasicMaterial({color:new T.Color(24,20,15)})
  const sidelight=new T.MeshBasicMaterial({color:new T.Color(2,.53,.06)})
  const brake=new T.MeshBasicMaterial({color:new T.Color(3,.023,.018)})
  const plate=numberPlate()
  return model(({box,round,oval,line,hoop,add})=>{
    // A gently tapering greenhouse with chrome beltline and ivory roof.
    round(black,[0,.35,0],[1.27,.25,3.01],.08)
    round(enamel,[0,.655,0],[1.432,.635,3.24],.14)
    round(enamel,[0,.836,-.048],[1.449,.294,3.078],.105)
    round(glass,[0,1.2,-.256],[1.34,.516,2.491],.139)
    round(white,[0,1.478,-.301],[1.365,.122,2.516],.057)
    round(glass,[0,1.209,.985],[1.317,.627,.099],.049,[-.44,0,0])
    box(iron,[0,.935,1.139],[1.304,.055,.055])
    round(enamel,[0,.891,1.325],[1.381,.141,.564],.068,[.06,0,0])
    for (const s of [-1,1]) {
      line(white,.035,[s*.655,.938,1.142],[s*.61,1.47,.898])
      line(white,.055,[s*.625,.94,-1.521],[s*.612,1.47,-1.464])
      line(steel,.014,[s*.707,.96,1.168],[s*.707,.96,-1.447])
      line(iron,.012,[s*.077,.957,1.157],[s*.468,1.018,1.125])
      for (const z of [-.977,-.231]) {
        box(iron,[.655*s,1.22,z],[.048,.53,.07])
        box(iron,[.717*s,.698,z],[.006,.475,.006])
        round(chrome,[.726*s,.869,z+.138],[.035,.031,.131],.015)
      }
      line(iron,.021,[s*.67,1.018,.887],[s*.822,1.05,.887])
      round(white,[s*.837,1.099,.886],[.153,.117,.113],.05)
      oval(glass,[s*.837,1.1,.832],[.066,.049,.012])
      box(iron,[s*.698,.3,0],[.04,.082,1.46])
      for (const z of [-1.069,1.069]) {
        hoop(iron,[s*.703,.294,z],.313,.022,[0,pi/2,0],pi)
        line(black,.3,[s*.692,.299,z],[s*.719,.299,z])
        hoop(black,[s*.675,.279,z],.218,.062,[0,pi/2,0])
        line(steel,.171,[s*.708,.279,z],[s*.738,.279,z])
        hoop(chrome,[s*.738,.279,z],.157,.009,[0,pi/2,0])
        oval(chrome,[s*.737,.279,z],[.034,.087,.087])
        for (let i=0;i<12;i++) {
          const a=pi*i/6
          oval(iron,[s*.739,.279+.124*Math.sin(a),z+.124*Math.cos(a)],[.004,.023,.023])
        }
      }
      round(red,[s*.534,.721,-1.611],[.199,.256,.051],.025)
      box(brake,[s*.534,.792,-1.639],[.17,.035,.011])
      box(orange,[s*.534,.68,-1.639],[.17,.052,.011])
      line(chrome,.142,[s*.513,.737,1.552],[s*.513,.737,1.64])
      line(bulb,.116,[s*.513,.737,1.642],[s*.513,.737,1.656])
      hoop(chrome,[s*.513,.737,1.662],.115,.007)
      oval(sidelight,[s*.542,.505,1.635],[.061,.024,.024])
      round(iron,[0,.405,s*1.571],[1.458,.146,.232],.072)
      box(chrome,[0,.439,s*1.685],[1.283,.022,.008])
      add(plane,plate,[0,.483,s*1.699],[.33,.165,1],[0,s>0?0:pi,0])
    }
    round(black,[0,.722,1.621],[.691,.23,.076],.036)
    for(let j=-2;j<=2;j++) box(steel,[0,.722+j*.044,1.661],[.629,.01,.009])
    oval(chrome,[0,.722,1.679],[.065,.043,.016])
  })
}

// Enamel staining accumulates beneath the upper lip and fixings.
function casing() {
  const texture=paint(384,256,ctx=>{
    const wash=ctx.createLinearGradient(0,0,0,256)
    wash.addColorStop(0,'#979383')
    wash.addColorStop(.19,'#e4e1d1')
    wash.addColorStop(.74,'#d5d2bc')
    wash.addColorStop(1,'#999683')
    ctx.fillStyle=wash
    ctx.fillRect(0,0,384,256)
    let seed=93123
    const rng=()=> (seed=seed*16807%2147483647)/2147483647
    for (let n=0;n<6200;n++) {
      const x=rng()*384,y=rng()*256
      ctx.fillStyle='rgba(58,36,16,'+(rng()*.043)+')'
      ctx.fillRect(x,y,1+rng()*2,n%13?1:3+rng()*66)
    }
    for (const x of [15,251,364]) {
      const rust=ctx.createLinearGradient(0,0,0,127)
      rust.addColorStop(0,'rgba(121,54,16,.47)')
      rust.addColorStop(1,'rgba(76,55,30,0)')
      ctx.fillStyle=rust
      ctx.fillRect(x,0,3,95)
      ctx.fillRect(x-3,0,8,61)
    }
  })
  return finish(0xffffff,.48,.18,texture)
}

function condenser(wallMounted, shell) {
  const mids=finish(0x7b8279,.55,.36)
  const label=finish(0x2a5c6b)
  return model(({box,round,oval,line,hoop})=>{
    round(shell,[0,.381,.202],[.824,.56,.322],.019)
    round(white,[0,.666,.201],[.842,.022,.334],.007)
    box(iron,[.197,.381,.364],[.006,.544,.003])
    box(label,[.306,.589,.366],[.129,.034,.006])
    box(white,[.301,.589,.37],[.089,.007,.004])
    box(white,[.308,.227,.366],[.107,.06,.006])
    for(let k=0;k<5;k++)
      box(mids,[.306,.207+k*.01,.37],[.08,.003,.002])
    for(let k=0;k<10;k++)
      box(iron,[-.414,.378,.08+k*.026],[.004,.452,.01])
    // Recessed fan, twisted vanes and safety cage.
    const x=-.102, y=.382
    line(black,.239,[x,y,.361],[x,y,.366])
    for(let k=0;k<3;k++) {
      const a=2*pi*k/3
      oval(iron,[x+.118*Math.cos(a),y+.118*Math.sin(a),.368],[.109,.059,.019],[0,.18,a+.31])
    }
    hoop(white,[x,y,.37],.24,.009)
    for(let k=1;k<8;k++)
      hoop(mids,[x,y,.39],k*.029,.0029)
    for(let k=0;k<18;k++) {
      const a=pi*k/9
      line(mids,.0028,[x,y,.396],[x+.24*Math.cos(a),y+.24*Math.sin(a),.382])
    }
    line(mids,.051,[x,y,.373],[x,y,.401])
    line(steel,.039,[x,y,.401],[x,y,.405])
    for(const s of [-1,1]) {
      for(const h of [.126,.627]) line(iron,.007,[s*.373,h,.361],[s*.373,h,.37])
      const u=s*.269
      box(iron,[u,.097,.209],[.068,.029,.29])
      if (wallMounted) {
        box(mids,[u,.236,.006],[.051,.884,.045])
        box(mids,[u,.064,.184],[.047,.04,.373])
        line(steel,.021,[u,-.176,.012],[u,.05,.324])
      } else box(mids,[u,.044,.2],[.095,.088,.362])
    }
    round(shell,[.43,.289,.149],[.088,.239,.146],.023)
    line(mids,.017,[.431,.19,.153],[.433,.115,.166],[.52,.098,.13],[.536,.097,-.155])
    const h=wallMounted?1.03:1.24
    line(white,.028,[.432,.361,.119],[.526,.436,.078],[.531,.513,.029],[.531,h-.052,.028],[.531,h,-.155])
    for(const v of [.552,h-.15]) box(mids,[.531,v,.027],[.068,.025,.065])
  })
}

function bicycle(color) {
  const frame=finish(color,.28,.38)
  const leather=finish(0x472c1a,.58)
  return model(({line,hoop,oval,box,round})=>{
    for(const x of [-.539,.539]) {
      const rear=x<0
      hoop(black,[x,.326,0],.303,.023)
      hoop(steel,[x,.326,0],.279,.009)
      hoop(white,[x,.326,0],.283,.005)
      hoop(steel,[x,.326,0],.349,.021,[0,0,rear?-.128:.91],rear?3.54:2.36)
      line(iron,.025,[x,.326,-.066],[x,.326,.066])
      for(let j=0;j<24;j++) {
        const a=pi*j/12
        line(steel,.0015,[x,.326,j%2?.037:-.037],[x+.276*Math.cos(a),.326+.276*Math.sin(a),0])
      }
      for (const s of [-1,1]) {
        const axle=[x,.326,s*.049]
        const crown=rear?[-.209,.734,0]:[.431,.71,0]
        line(frame,.011,axle,crown)
        if(rear) {
          line(frame,.011,axle,[-.07,.287,s*.043])
          line(steel,.005,axle,[-.732,.715,s*.067],[-.312,.715,s*.067],[-.223,.722,0])
        } else {
          line(iron,.006,axle,[x+.109,.732,s*.074])
        }
      }
    }
    line(frame,.019,[-.07,.287,0],[-.214,.748,0])
    line(frame,.018,[-.098,.39,0],[.096,.421,0],[.39,.809,0])
    line(frame,.014,[-.069,.287,0],[.144,.387,0],[.43,.707,0])
    line(frame,.024,[.429,.702,0],[.367,.863,0])
    line(steel,.014,[.367,.853,0],[.326,.949,0],[.331,1.022,0])
    line(steel,.014,[-.212,.747,0],[-.246,.825,0])
    oval(leather,[-.209,.847,0],[.13,.044,.089],[0,0,-.084])
    round(iron,[-.287,.318,.043],[.595,.157,.042],.043,[0,0,-.047])
    hoop(chrome,[-.074,.288,.072],.087,.008)
    for(const s of [-1,1]) {
      line(steel,.012,[.332,1.018,0],[.302,1.066,s*.143],[.208,1.066,s*.215])
      line(leather,.02,[.208,1.066,s*.215],[.087,1.059,s*.24])
      line(steel,.011,[-.07,.287,s*.08],[-.07+s*.088,.287+s*.123,s*.08])
      box(black,[-.07+s*.088,.287+s*.123,s*.132],[.082,.028,.103])
      line(iron,.005,[-.72,.715,s*.067],[-.72,.715,-s*.067])
    }
    oval(red,[-.889,.403,0],[.019,.044,.021])
    oval(chrome,[.539,.644,.073],[.059,.031,.034])
    line(iron,.009,[-.535,.326,.058],[-.615,.01,.232],[-.673,.01,.232])
    // Flared wire shopping basket.
    for(let i=0;i<6;i++) {
      const y=.74+i*.046, w=.105+i*.008,d=.118+i*.011
      line(iron,.003,[.646-w,y,-d],[.646+w,y,-d],[.646+w,y,d],[.646-w,y,d],[.646-w,y,-d])
    }
    for(const s of [-1,1]) {
      for(let i=-6;i<=6;i++) {
        line(iron,.002,[.646+i*.017,.74,.118*s],[.646+i*.024,.97,.173*s])
        line(iron,.002,[.646+.105*s,.74,i*.019],[.646+.145*s,.97,i*.028])
      }
    }
    box(iron,[.646,.737,0],[.21,.008,.236])
  })
}

export function props(scene,center) {
  const car=wagon()
  car.position.set(center(-30)+.45,0,-30)
  car.rotation.y=Math.atan(center(-29.5)-center(-30.5))
  scene.add(car)

  // Local contact shadows stay visible in the shade of the buildings.
  const falloff=paint(64,64,ctx=>{
    const mask=ctx.createRadialGradient(32,32,0,32,32,32)
    for(const [r,a] of [[0,.81],[.51,.61],[.76,.29],[1,0]])
      mask.addColorStop(r,'rgba(0,0,0,'+a+')')
    ctx.fillStyle=mask
    ctx.fillRect(0,0,64,64)
  })
  const contact=new T.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false})
  function shade(group,x,z,w,d) {
    const patch=new T.Mesh(plane,contact)
    patch.rotation.x=-pi/2
    patch.position.set(x,.004,z)
    patch.scale.set(w,d,1)
    group.add(patch)
  }
  shade(car,0,0,2.26,4.83)
  for(const s of [-1,1]) for(const t of [-1,1])
    shade(car,s*.667,t*1.069,.37,.62)
  const patina=casing()
  const onGround=condenser(false,patina)
  const onBracket=condenser(true,patina)
  const properties=plots(center)
  function install(object,p,x,y,z,angle=0) {
    object.position.set(x,y,z).applyAxisAngle(yAxis,p.yaw)
    object.position.add(vec(p.x,0,p.z))
    object.rotation.y=p.yaw+angle
    scene.add(object)
  }
  // Align roadside props with the wall even where its chord cuts across a bend.
  function roadside(object,side,z,depth,angle=0) {
    const p=properties.find(p=>p.side===side && Math.abs(z-p.z)<p.length/2)
    const x=(p.z-z+Math.cos(p.yaw)*depth)/Math.sin(p.yaw)
    install(object,p,x,0,depth,angle)
  }
  const rust=bicycle(0x943421), navy=bicycle(0x35515b)
  for(const bike of [rust,navy])
    for(const s of [-1,1]) shade(bike,s*.539,0,.39,.109)
  shade(onGround,0,.168,1.34,.74)
  roadside(rust,1,-2.05,-2.075,.086)
  roadside(navy,-1,-20.07,-2.129,-.056)
  roadside(onGround.clone(),-1,-6.8,-2.434)
  roadside(onGround.clone(),1,-21.66,-2.434)
  for (const [i,p] of properties.entries()) {
    // The side return between the front corner and the bathroom window
    // is clear of the entrance canopy, tile awning, and balcony hardware.
    if ([1,6,12,15].includes(i)) {
      const side=-Math.sign(p.gate)
      install(onBracket.clone(),p,side*p.width/2,1.86,-p.front-.476,side*pi/2)
    }
    if ([3,11].includes(i)) install(onGround.clone(),p,-p.gate,.124,-p.front)
  }
  return [-1,1].map(s=>car.localToWorld(vec(.513*s,.737,1.691)))
}
