import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const vertexShader=`varying vec2 coord;
void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }`

const fragmentShader=/* glsl */`
varying vec2 coord;
uniform sampler2D frame, depthMap, reduced;
uniform mat4 reprojection;
uniform vec2 texel;
uniform float tick,quality,exposure;
float eyeDepth(vec2 p){
  return .06/(1.-texture2D(depthMap,p).x*(1.-.06/120.));
}
float noise(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
float occlusion(vec2 uv,float z){
  if(z>22.||quality<.5)return 1.;
  vec2 dir=vec2(1.,0.);
  float occ=0.;
  // Paired depth horizons cancel occlusion from a flat sloping surface.
  for(int i=0;i<6;i++){
    float rad=.029+.039*float(i);
    vec2 delta=dir*texel*rad/(texel.y*z);
    float d1=z-eyeDepth(uv+delta),d2=z-eyeDepth(uv-delta);
    vec2 v=vec2(d1,d2);
    vec2 horizon=v*inversesqrt(v*v+rad*rad);
    occ+=max(0.,dot(horizon,1.-smoothstep(vec2(.24),vec2(.86),abs(v)))-.09);
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return max(.45,1.-occ*.115);
}
void main(){
  vec2 q=coord*2.-1.;
  vec2 uv=.5+.5*q*(.981+.0095*dot(q,q));
  float z=eyeDepth(uv);
  vec3 col=texture2D(frame,uv).rgb;
  if(quality>.5){
    vec4 old=reprojection*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);
    vec2 motion=clamp((old.xy/old.w*.5+.5-uv)*.18,-3.*texel,3.*texel);
    float blur=clamp(abs(1./z-.155)*.53+.16,.31,1.35);
    for(int i=0;i<4;i++){
      float angle=float(i)*1.5708+.55;
      col+=texture2D(frame,uv+texel*blur*vec2(cos(angle),sin(angle))+motion*(float(i)-1.5)*.33).rgb;
    }
    col*=.2;
    col*=occlusion(uv,z);
  }
  vec3 glow=textureLod(reduced,uv,2.).rgb*.52 + textureLod(reduced,uv,4.).rgb*.31 + textureLod(reduced,uv,5.).rgb*.17;
  col+=max(glow-.22,vec3(0.))*.16;
  vec3 key=textureLod(reduced,vec2(.5),10.).rgb;
  float adapt=clamp(pow(.3/(.04+dot(key,vec3(.25,.63,.12))),.24),.76,1.26);
  col*=adapt*exposure*(1.-.145*dot(q,q));
  col=mix(col*vec3(.79,1.,1.23),col, smoothstep(.0,.305,col.g));
  gl_FragColor=vec4(ACESFilmicToneMapping(col),1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(noise(gl_FragCoord.xy+fract(tick*.86)*127.)-.5)*.017;
}`

export function film(renderer,camera) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const frame=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1)})
  const reduced=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const prev=new T.Matrix4(),vp=new T.Matrix4()
  const values={
    frame:frame.texture,reduced:reduced.texture,depthMap:frame.depthTexture,
    texel:new T.Vector2(),reprojection:new T.Matrix4(),quality:1,tick:0,exposure:1
  }
  const uniforms=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
  const down=new FullScreenQuad(new T.ShaderMaterial({uniforms:{frame:uniforms.frame},vertexShader,
    fragmentShader:'uniform sampler2D frame; varying vec2 coord; void main(){gl_FragColor=texture2D(frame,coord);}' }))
  // Three injects the tone mapping functions when using a tone mapped material
  // on the default framebuffer. Offscreen targets retain scene linear light.
  renderer.toneMapping=T.ACESFilmicToneMapping
  const quad=new FullScreenQuad(new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}))
  let first=true
  return {
    resize(w,h,quality){
      frame.setSize(w,h);reduced.setSize(Math.floor(w/2),Math.floor(h/2))
      values.texel.set(1/w,1/h)
      uniforms.quality.value=quality
      first=true
    },
    render(scene,time){
      renderer.setRenderTarget(frame)
      renderer.render(scene,camera)
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      if(first || time-uniforms.tick.value>.072) prev.copy(vp)
      first=false
      values.reprojection.copy(vp).invert().premultiply(prev)
      prev.copy(vp)
      uniforms.tick.value=time
      renderer.setRenderTarget(reduced)
      down.render(renderer)
      renderer.setRenderTarget(null)
      quad.render(renderer)
    }
  }
}
