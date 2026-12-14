// A log-encoded radiance panorama for the sky, a small synchronous copy for
// Three's PMREM convolution. See tools/clouds.cpp for the actual volume bake.
import * as T from 'three'
import panoramaUrl from '../textures/cumulus.jpg'
import probeUrl from '../textures/cumulus.bin?url&inline'

function skyProbe() {
  const source = atob(probeUrl.split(',')[1])
  const w = 256
  const data = new Uint16Array(w * w * 2)
  const half = T.DataUtils.toHalfFloat
  for (let j = 0; j < w / 2; j++) {
    const h = (j + 0.5 - w / 4) * (2 * Math.PI / w)
    for (let i = 0; i < w; i++) {
      // Three maps -Z to U=.25. The cloud baker places -Z at U=.5.
      const u = (i + w / 4) % w
      const a = ((u + 0.5) / w - 0.5) * Math.PI * 2
      const idx = (j * w + i) * 4
      const sample = (Math.min(w / 4 - 1, w / 2 - 1 - j) * w + u) * 3
      // Approximate the alley opening and dim ground bounce. This prevents
      // steep walls from reflecting a completely unobstructed horizon.
      const open = T.MathUtils.smoothstep(h - Math.abs(Math.sin(a)) * .72, -.07, .22)
      const base = .042 + .032 * Math.cos(h)
      for (let channel = 0; channel < 3; channel++) {
        const radiance = (2 ** (source.charCodeAt(sample + channel) * 7 / 255) - 1) / 8
        data[idx + channel] = half(T.MathUtils.lerp(base * (1 + .21 * channel), radiance, open))
      }
      data[idx + 3] = half(1)
    }
  }
  const map = new T.DataTexture(data, w, w / 2, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.colorSpace = T.LinearSRGBColorSpace
  map.needsUpdate = true
  return map
}

export function sky(scene) {
  const uniforms = {
    t: { value: 0 },
    loaded: { value: false },
    clouds: { value: new T.TextureLoader().load(panoramaUrl, () => { uniforms.loaded.value = true }) }
  }
  uniforms.clouds.value.wrapS = T.RepeatWrapping
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vRay;
      void main() {
        vec2 scale = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
        vec2 xy = (position.xy + projectionMatrix[2].xy) / scale;
        vRay = vec3(xy,-1.) * mat3(viewMatrix);
        gl_Position = vec4(position.xy, 1., 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vRay;
      uniform sampler2D clouds;
      uniform float t;
      uniform bool loaded;
      void main() {
        vec3 d = normalize(vRay);
        // Differential drift in azimuth. The sun remains behind the banks.
        float low = smoothstep(0., .19, d.y);
        float wind = low * (.032 * sin(.025 * t) + .015 * sin(.061*t + 1.6*d.y));
        float az = atan(d.x, -d.z) - wind;
        float altitude = asin(clamp(d.y,0.,1.));
        vec2 uv = vec2(.5 + az / 6.2831853, altitude / 1.5707963);
        vec3 sky = (exp2(texture2D(clouds,uv).rgb*7.)-1.)*.125;
        if (!loaded) sky = mix(vec3(1.4,.63,.45),vec3(.08,.16,.36),smoothstep(0.,.52,d.y));
        vec3 haze = vec3(.42,.34,.45);
        gl_FragColor = vec4(mix(haze,sky,smoothstep(-.06,.05,d.y)),1.);
      }
    `
  })
  const dome = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  dome.name = 'Afterglow'
  dome.frustumCulled = false
  dome.renderOrder = 999
  scene.add(dome)
  return {
    environment: skyProbe(),
    update(timeSeconds) { uniforms.t.value = timeSeconds }
  }
}
