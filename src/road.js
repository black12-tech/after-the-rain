import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// One continuous ribbon. Local +Y points down the lane, local +Z faces skyward.
function surface(center) {
  const mesh = new THREE.BufferGeometry()
  const coords = [], lateral = [], faces = []
  for (let i = 0; i <= 344; ++i) {
    const z = 17 - i * .25
    for (const x of [-3, 3]) {
      coords.push(center(z) + x, -z, 0)
      lateral.push(x)
    }
    const a = i * 2
    if (a) faces.push(a - 2, a - 1, a, a, a - 1, a + 1)
  }
  mesh.setIndex(faces)
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3))
  mesh.setAttribute('crossStreet', new THREE.Float32BufferAttribute(lateral, 1))
  mesh.computeVertexNormals()
  return mesh
}

// Cast-iron covers: alternating courses of lugs, key slots and a plum blossom relief.
function coverTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.translate(256, 256)
  function circle(x, y, radius, fill, stroke = '#161518', width = 3) {
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
  circle(0, 0, 256, '#282526')
  circle(0, 0, 249, '#7f7876')
  circle(0, 0, 238, '#544e4d', '#131215', 9)
  circle(0, 0, 226, '#373436', '#7a706d')
  for (let i = 0; i < 6; i++) {
    const count = 20 + i * 6
    ctx.rotate(i*.13)
    for (let j = 0; j < count; j++) {
      ctx.rotate(2*Math.PI/count)
      ctx.fillStyle = j%3 ? '#827e7b' : '#797677'
      ctx.fillRect(82+i*25, -8, 14, 16)
    }
  }
  ctx.resetTransform()
  ctx.translate(256, 256)
  for (const sign of [-1, 1]) {
    circle(sign * 193, 0, 21, '#8e8582')
    ctx.fillStyle = '#110e10'
    ctx.fillRect(sign * 193 - 12, -6, 24, 12)
  }
  circle(0, 0, 77, '#7e7876')
  circle(0, 0, 68, '#423c40')
  for (let i = 0; i < 5; i++) {
    ctx.rotate(Math.PI * .4)
    circle(0, -34, 22, '#8e8987')
  }
  circle(0, 0, 17, '#85817e')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function hardware(scene, center) {
  const grate = new THREE.MeshStandardMaterial({color:0x646065, roughness:.46, metalness:.46})
  const recess = new THREE.MeshStandardMaterial({color:0x07090b})
  const casting = coverTexture()
  const lid = new THREE.MeshStandardMaterial({map:casting, bumpMap:casting, bumpScale:.003, roughness:.47, metalness:.44})
  const box = new THREE.BoxGeometry()
  const disc = new THREE.CircleGeometry(.322, 64)
  function block(parent, material, x, z, w, d, y) {
    const b = new THREE.Mesh(box, material)
    b.scale.set(w, .002, d)
    b.position.set(x,y,z)
    b.receiveShadow = true
    parent.add(b)
  }
  for (const [x,z] of [[.68, 6],[-.64,-3.63],[.49,-16.47],[-.58,-27.1],[.62,-41.6],[-.5,-55.8]]) {
    const cap = new THREE.Mesh(disc, lid)
    cap.position.set(center(z)+x,.003,z)
    cap.rotation.set(-Math.PI/2,0,z)
    cap.receiveShadow = true
    scene.add(cap)
  }
  for (const side of [-1, 1]) {
    for (let z = side < 0 ? 14.4 : 12; z > -66; z -= 7.2) {
      const g = new THREE.Group()
      g.position.set(center(z) + side * 2.185,0,z)
      g.rotation.y = Math.atan(center(z+.5)-center(z-.5))
      scene.add(g)
      block(g,recess,0,0,.298,.59,.002)
      for (const s of [-1,1]) {
        block(g,grate,s*.14,0,.018,.59,.005)
        block(g,grate,0,s*.285,.28,.02,.005)
      }
      for (let i = -5; i<=5; i++) block(g,grate,i*.024,0,.011,.55,.0048)
      for (let i = -2; i<=2; i++) block(g,grate,0,i*.105,.26,.008,.0044)
    }
  }
}

function loadTexture(url) {
  const map = new THREE.TextureLoader().load(url)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 4
  return map
}

// Sloped aggregate at millimetre scale, road repairs at metre scale, and
// a separate slowly varying elevation field for puddles. All maps are data.
const pavement = /* glsl */`
  vec2 p = lane.xy;
  float x = lane.z;
  float edge = abs(x);
  vec3 basin = texture2D(basins,p*.17).rgb;
  vec3 wear = texture2D(basins,vec2(x*.29,p.y*.061)+.331).rgb;
  vec3 grit = texture2D(asphalt,p/5.73 + .022*wear.r).rgb;
  vec3 sand = texture2D(asphalt,p.yx/2.47).rgb;
  float relief = .73*grit.b+.27*sand.b;
  vec2 slope = grit.rg + .45*sand.gr - vec2(.725);

  float track = 1.-smoothstep(.07,.48,abs(edge-.76+wear.g*.29-.145));
  float trough = smoothstep(1.47,1.98,edge);
  float h = basin.r*.76 + wear.r*.24 + track*.089 + trough*.045 + .117*(1.-smoothstep(.13,.88,edge));
  h += (basin.g-.5)*.097 - (relief-.47)*.19;
  float water = smoothstep(.544,.579,h);
  float damp = smoothstep(.24,.55,h);

  // Cut edges of utility repairs with tar sealing the margins.
  float d = abs(x+.42+(.5-relief)*.072+(.5-basin.g)*.117)-.32;
  d = max(d,abs(mod(p.y+5.6,16.)-7.35)-4.57+(.5-relief)*.12);
  float repair = 1.-smoothstep(.0,.011,d);
  float tar = 1.-smoothstep(.012,.039,abs(d));
  water *= 1.-repair*.67;
  float gutter = smoothstep(2.018,2.035,edge + .039*(relief-.5));
  water *= 1.-gutter*.9;

  float gravel = .086 + .156*(relief-.47) + .053*(basin.b-.5) + .04*(wear.g-.5);
  vec3 stone = vec3(1.,.985,1.01)*max(.011,gravel);
  // Alligator cracking where the substrate has failed near the edge.
  float fatigue = (1.-smoothstep(.19,.415,basin.b))*smoothstep(.78,1.63,edge+wear.r*.45);
  stone *= 1. - .59*fatigue;
  stone *= 1. - .45*repair - .19*tar;
  // Surviving portions of an old shoulder stripe along one stretch.
  float stripe = 1.-smoothstep(.032,.045+fwidth(x)*.4,abs(x-1.78+.018*(relief-.5)));
  stripe *= smoothstep(11.,11.17,-p.y)*smoothstep(-44.,-43.94,p.y);
  stripe *= smoothstep(.51,.72,.38*basin.r+.34*wear.g+.3*relief);
  stone += vec3(.22,.216,.193)*stripe;
  stone *= 1. - .52*damp - .25*water;
  float shadowEdge = 1.-.69*smoothstep(1.80,2.51,edge);

  // Cast U-drain panels on either side: open slots, mortar and edge spalling.
  float panel = abs(fract((p.y+.3)/.6)-.5)*.6;
  float joint = min(min(abs(edge-2.027),abs(edge-2.346)),.30-panel);
  float mortar = smoothstep(.001,.01+fwidth(joint)*.45,joint-.004*(basin.b-.5));
  float slot = length(vec2(max(0.,abs(edge-2.184)-.029),panel));
  mortar *= mix(1.,smoothstep(.008,.017,slot),1.-step(2.35,edge));
  vec3 concrete = vec3(.153,.15,.144)*(.64+basin.b*.49+.84*(relief-.47)+.33*(wear.r-.5));
  concrete *= mix(.09,1.,mortar)*(1.-.35*damp);
  stone = mix(stone,concrete,gutter);
  diffuseColor.rgb = stone * shadowEdge;

  // Occasional drops falling from overhead lines and eaves.
  vec2 cell = floor(p*.85);
  vec2 seed = fract(sin(vec2(dot(cell,vec2(41.,117.)),dot(cell,vec2(163.,51.))))*1951.);
  vec2 toDrop = fract(p*.85)-(.28+.44*seed);
  float age = fract(seconds*.37+seed.x*.67+seed.y);
  float radius = length(toDrop);
  float ripple = sin(radius*204.-age*69.)*(1.-smoothstep(.0,.078,abs(radius-age*.34)));
  ripple *= (1.-smoothstep(.13,.68,age))*smoothstep(.0,.022,radius)*water;
  vec2 ring = toDrop*ripple/(radius+.0001);

  roughnessFactor = mix(.74,.34,damp) - .14*water + .23*gutter + .13*(relief-.5);
  vec2 bump = slope*(.69-.63*water)+.022*ring;
  normal = normalize(mat3(viewMatrix)*vec3(bump.x,1.,bump.y));
`

const reflection = /* glsl */`
  vec2 mirrorUV = projection.xy / projection.w;
  float cosView = clamp(cameraPosition.y/length(vViewPosition),0.,1.);
  float fresnel = .089+.86*pow(1.-cosView,3.5);
  vec2 turn = normalize(vec2(viewMatrix[2].x,viewMatrix[0].x)+.00001);
  mat2 distort = mat2(turn.y,turn.x,-turn.x,turn.y);
  vec2 perturb = (slope*.147 + (basin.gb-.5)*.053)*(1.-.981*water) + .005*ring;
  vec2 uvR = mirrorUV + (distort*perturb)*vec2(.38,1.)*(.54+.46*cosView);
  float spread = (1.-water)*(.78+.35*basin.b)+.016;
  float lod = max(0.,log2(mapHeight*(.001+spread*.011)));
  vec2 streak = vec2(0.,spread*.021);
  vec3 reflected = textureLod(mirrorColor,uvR,lod).rgb*.50
       + textureLod(mirrorColor,uvR+streak,lod+.3).rgb*.25
       + textureLod(mirrorColor,uvR-streak,lod+.3).rgb*.25;
  // Integrate the brightest reflected emitters over a narrow lobe. Grazing
  // incidence turns the microfacets of the asphalt into a broken light trail.
  float stepUV = .013 + .009*cosView;
  float flareLod = max(0.,log2(mapHeight*.009));
  vec2 jitter = vec2(slope.x*.009, (relief-.5)*stepUV*2.);
  vec3 flares = vec3(0.);
  for (int i=1;i<=4;i++) {
    vec2 delta = vec2(0.,float(i)*stepUV);
    vec3 a = textureLod(mirrorColor,mirrorUV+jitter+delta,flareLod).rgb;
    vec3 b = textureLod(mirrorColor,mirrorUV+jitter-delta,flareLod).rgb;
    flares += (max(vec3(0.),a-.86) + max(vec3(0.),b-.86))*(1.-float(i)*.17);
  }
  reflected += flares*(.17+.13*relief);
  float visibility = (.064+damp*.44+.496*water)*(1.-.83*gutter)*(1.-.51*fatigue);
  float glint = saturate(fresnel*visibility);
  vec3 body = totalDiffuse + reflectedLight.directSpecular*.74
              + reflectedLight.indirectSpecular*.13;
  outgoingLight = mix(body,reflected*1.21,glint)*mix(.95,1.,mortar*gutter);
`

export function road(scene, center) {
  hardware(scene, center)
  const street = new Reflector(surface(center), { multisample: 0 })
  const target = street.getRenderTarget()
  const uniforms = {
    mirrorColor: {value: target.texture},
    mirrorMatrix: street.material.uniforms.textureMatrix,
    mapHeight: {value: target.height},
    seconds: {value: 0},
    asphalt: {value: loadTexture(new URL('../textures/asphalt.jpg', import.meta.url).href)},
    basins: {value: loadTexture(new URL('../textures/basins.jpg', import.meta.url).href)}
  }
  target.texture.generateMipmaps = true
  target.texture.minFilter = THREE.LinearMipmapLinearFilter
  const drawMirror = street.onBeforeRender.bind(street)
  let lastReflection = -Infinity
  const lastCamera = new THREE.Matrix4()
  const lastLens = new THREE.Matrix4()
  let configured = false
  street.onBeforeRender = (renderer, scene, camera) => {
    if (!configured) {
      if (!renderer.extensions.has('EXT_color_buffer_float') &&
          !renderer.extensions.has('EXT_color_buffer_half_float')) {
        target.texture.type = THREE.UnsignedByteType
      }
      configured = true
    }
    // Only the slowly drifting clouds and foliage change when standing still.
    // Ripples are shaded on the pavement itself every frame.
    const t = uniforms.seconds.value
    if (t - lastReflection < .18 && lastCamera.equals(camera.matrixWorld)
        && lastLens.equals(camera.projectionMatrix)) return
    lastCamera.copy(camera.matrixWorld)
    lastLens.copy(camera.projectionMatrix)
    lastReflection = t
    drawMirror(renderer, scene, camera)
  }
  street.material.dispose()
  const material = new THREE.MeshStandardMaterial()
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = /* glsl */`
      uniform mat4 mirrorMatrix;
      attribute float crossStreet;
      varying vec3 lane;
      varying vec4 projection;
    ` + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */`
      #include <begin_vertex>
      lane = vec3(position.x,-position.y,crossStreet);
      projection = mirrorMatrix * vec4(position,1.);
    `)
    shader.fragmentShader = /* glsl */`
      uniform sampler2D mirrorColor, asphalt, basins;
      uniform float mapHeight, seconds;
      varying vec3 lane;
      varying vec4 projection;
    ` + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', pavement)
      .replace('#include <opaque_fragment>', reflection + '\n#include <opaque_fragment>')
  }
  street.material = material
  street.receiveShadow = true
  street.rotation.x = -Math.PI / 2
  scene.add(street)
  return {
    update(seconds) {
      uniforms.seconds.value = seconds
    },
    resize(width, height) {
      lastReflection = -Infinity
      target.setSize(Math.max(1, Math.round(width)), Math.max(1, Math.round(height)))
      uniforms.mapHeight.value = target.height
    }
  }
}
