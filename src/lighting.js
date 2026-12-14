import * as T from 'three'

// Diffuse light volume, 25 cm cells. Rasterise the large solid parts of the
// buildings, then propagate emission through air and across tinted surfaces.
// RGB stores indirect irradiance. Alpha records local visibility of sky.
function bake(scene, lamps, headlights) {
  const X=80,Y=36,Z=352, XY=X*Y, N=XY*Z
  const index=(x,y,z)=> x+X*y+XY*z
  const solid=new Uint8Array(N)
  const albedo=new Uint8Array(N*3)
  const radiance=new Float32Array(N*3)
  const seed=(x,y,z,r,g,b)=>{
    const i=index(Math.floor((x+10)*4),Math.floor(y*4),Math.floor((z+70)*4))*3
    radiance[i]+=r; radiance[i+1]+=g; radiance[i+2]+=b
  }
  const bounds=new T.Box3()
  scene.updateMatrixWorld()
  scene.traverse(o=>{
    if(!o.isMesh||o.geometry.type!=="BoxGeometry"||!o.material.color)return
    const {color,emissive}=o.material
    const {x,y,z}=o.scale
    const lit=emissive && emissive.r>.3
    if(!lit && (x*y<.055||x*z<.025)) return
    bounds.setFromObject(o)
    const a=bounds.min,b=bounds.max
    for(let k=Math.max(0,Math.floor((a.z+70)*4));k<Math.min(Z,(b.z+70)*4);k++)
      for(let j=Math.max(0,Math.floor(a.y*4));j<Math.min(Y,b.y*4);j++)
        for(let i=Math.max(0,Math.floor((a.x+10)*4));i<Math.min(X,(b.x+10)*4);i++){
          const q=index(i,j,k)
          solid[q]=1
          albedo[3*q]=color.r*170; albedo[3*q+1]=color.g*170; albedo[3*q+2]=color.b*170
          if(lit) {
            radiance[3*q]=emissive.r*1.8; radiance[3*q+1]=emissive.g*1.8; radiance[3*q+2]=emissive.b*1.8
          }
        }
  })
  for(const p of scene.userData.lanterns){
    seed(p.x,p.y,p.z,42,14,3)
  }
  for(const p of lamps) {
    seed(p.x,p.y-.15,p.z,55,23,6)
    for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
      const k=.17*Math.exp(-.13*(u*u+v*v))
      seed(p.x+u/4,.1,p.z+v/4,k,k*.45,k*.16)
    }
  }
  for(const p of headlights) seed(p.x,p.y,p.z+.1,18,14,9)
  const data=new Uint8Array(N*4)
  let prev=radiance.slice(),next=new Float32Array(3*N)
  // Jacobi iterations with diffuse absorption at solid cells
  const row=3*X,plane=3*XY
  for(let step=0;step<14;step++){
    for(let q=XY;q<N-XY;q++){
      if(q%XY<X || q%XY>=XY-X)continue
      const wall=solid[q]
      for(let i=3*q;i<3*q+3;i++){
        const sum=prev[i-3]+prev[i+3]+prev[i-row]+prev[i+row]+prev[i-plane]+prev[i+plane]
        next[i]=radiance[i]+sum*(wall?.022+albedo[i]*.00048:.158)
      }
    }
    ;[next,prev]=[prev,next]
  }
  for(let k=0;k<Z;k++)for(let i=0;i<X;i++){
    let sky=1
    for(let j=Y-1;j>=0;j--){
      const q=index(i,j,k)
      if(solid[q])sky=.22
      else sky+=.07*(1-sky)
      data[q*4+3]=255*sky
      for(let c=0;c<3;c++)data[q*4+c]=255*Math.min(1,Math.sqrt(prev[q*3+c]*.35))
    }
  }
  const volume=new T.Data3DTexture(data,X,Y,Z)
  volume.minFilter=volume.magFilter=T.LinearFilter
  volume.needsUpdate=true
  return volume
}

export function lighting(scene,lamps,headlights,center) {
  const volume=bake(scene,lamps,headlights)
  const materials=new Set()
  scene.traverse(o=>{
    if(o.material?.isMeshStandardMaterial)materials.add(o.material)
  })
  for(const mat of materials){
    const original=mat.onBeforeCompile, key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-volume'
    mat.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer)
      shader.uniforms.lightVolume={value:volume}
      shader.fragmentShader='uniform highp sampler3D lightVolume;\n'+shader.fragmentShader.replace('#include <lights_fragment_maps>', /* glsl */`
        #include <lights_fragment_maps>
        vec3 wsNormal = inverseTransformDirection(normal,viewMatrix);
        vec3 wsPos = cameraPosition - (vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 uvw = (wsPos + wsNormal*.24 + vec3(10.,.025,70.)) / vec3(20.,9.,88.);
        vec4 probe = texture(lightVolume,uvw);
        float occ = mix(.48,1.,probe.a);
        irradiance *= occ;
        iblIrradiance *= occ;
        radiance *= mix(.64,1.,probe.a);
        irradiance += probe.rgb*probe.rgb*3.9;
      `)
    }
  }
  const sun=new T.DirectionalLight(0xffb072,2.15)
  scene.add(new T.HemisphereLight(0x8fbaff,0x987f84,.92),sun,sun.target)
  sun.castShadow=true
  const shadow=sun.shadow
  Object.assign(shadow.camera,{left:-15,right:15,bottom:-14,top:14,near:.1,far:72})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias=.023;shadow.bias=-.00018;shadow.radius=2.5
  const spots=Array.from({length:4},()=>new T.PointLight(0xffa253,0,11))
  scene.add(...spots)
  for(const p of headlights){
    const l=new T.SpotLight(0xffeed3,34,16,.45,.85)
    l.position.copy(p);l.position.z+=.09
    l.target.position.copy(p).add(new T.Vector3(0,-.8,5.5))
    scene.add(l,l.target)
  }
  const halo=document.createElement('canvas')
  halo.width=halo.height=128
  const ctx=halo.getContext('2d'), g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [s,a] of [[0,1],[.06,.56],[.14,.23],[.34,.07],[.64,.018],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  const flare=new T.CanvasTexture(halo)
  function mist(p,color,size,dz=0){
    const sprite=new T.Sprite(new T.SpriteMaterial({color,map:flare,blending:T.AdditiveBlending,depthWrite:false}))
    sprite.position.copy(p);sprite.position.z+=dz
    sprite.scale.setScalar(size);scene.add(sprite)
  }
  lamps.forEach(p=>mist(p,new T.Color(3,1.2,.32),2.6,.08))
  headlights.forEach(p=>mist(p,new T.Color(4.1,3.2,2.1),1.65,.06))
  scene.userData.lanterns.forEach(p=>mist(p,new T.Color(1.3,.45,.11),1.15,.06))
  let zone
  return {
    resize(size){
      shadow.mapSize.set(size,size)
      shadow.map?.dispose()
      shadow.map=null
      zone=null
    },
    update(renderer,camera){
      const z=camera.position.z, section=Math.round(z/8)*8
      if(section!==zone){
        zone=section
        sun.target.position.set(center(section),0,section-5)
        sun.position.copy(sun.target.position).add(new T.Vector3(-8,12,-28))
        renderer.shadowMap.needsUpdate=true
      }
      lamps.sort((a,b)=>Math.abs(a.z-z)-Math.abs(b.z-z))
      spots.forEach((l,i)=>{
        l.position.copy(lamps[i]);l.position.y-=.17
        l.intensity=36*(1-T.MathUtils.smoothstep(Math.abs(l.position.z-z),19,30))
      })
    }
  }
}
