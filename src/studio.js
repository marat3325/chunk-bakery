import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import worktop from './assets/worktop.glb?url'

// A dark wooden room with long strip lights. The wires reflect different
// parts of the same room while they roll along the whisk's long axis.
function kitchen() {
  const w = 256,
    h = 128,
    data = new Float32Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w,
        v = (j + 0.5) / h
      const band = (a, b, du, dv) => Math.exp(-(((u - a) / du) ** 8 + ((v - b) / dv) ** 8))
      const top = band(0.806, 0.63, 0.082, 0.17) * 4.6
      const front = band(0.645, 0.69, 0.036, 0.068) * 2.9
      const rim = band(0.444, 0.42, 0.016, 0.21) * 4.6 + band(0.095, 0.66, 0.028, 0.28) * 3.8
      const bounce = band(0.731, 0.187, 0.23, 0.036) * 1.45
      const floor = 0.038 + 0.38 * (1 - v) ** 2
      data.set(
        [
          floor + top + front + rim + bounce,
          floor * 0.49 + top * 0.81 + front * 0.95 + rim * 0.85 + bounce * 0.51,
          floor * 0.22 + top * 0.62 + front + rim * 0.66 + bounce * 0.19,
          1,
        ],
        4 * (j * w + i),
      )
    }
  const map = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType)
  map.mapping = THREE.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}

function finish(m) {
  const wood = m.name === 'Walnut',
    powder = ['Cocoa', 'Roast', 'Dust'].includes(m.name)
  const snap = m.name === 'Snap'
  const metal = m.metalness > 0.75
  if (powder) m.color.multiplyScalar(0.78)
  if (m.name === 'Cacao') m.color.multiplyScalar(0.77)
  if (metal) m.envMapIntensity = 1.21
  m.customProgramCacheKey = () => m.name
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vLocal;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLocal = position;',
      )
    s.fragmentShader =
      `
    varying vec3 vLocal;
    float hash(vec3 p) {
      p = fract(p * .1031);
      p += dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float grain(vec3 p) {
      vec3 a=floor(p), b=fract(p);
      b=b*b*(3.-2.*b);
      return mix(mix(mix(hash(a),hash(a+vec3(1,0,0)),b.x),
         mix(hash(a+vec3(0,1,0)),hash(a+vec3(1,1,0)),b.x),b.y),
         mix(mix(hash(a+vec3(0,0,1)),hash(a+vec3(1,0,1)),b.x),
         mix(hash(a+vec3(0,1,1)),hash(a+vec3(1,1,1)),b.x),b.y),b.z);
    }
   ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec3 coord=vLocal;
    float fleck=grain(coord*74.)-.5;
    float tone=grain(coord*18.)-.5;
    ${
      wood
        ? `diffuseColor.rgb *= .58 + .8*grain(coord*vec3(1.35,34.,27.))+.31*tone;`
        : powder
          ? `diffuseColor.rgb *= max(.28, .89+1.43*fleck+tone*.85+.66*(grain(coord*5.)-.5));`
          : metal
            ? `diffuseColor.rgb *= 1.+fleck*.087;`
            : `diffuseColor.rgb *= 1.+fleck*.21+tone*.12;`
    }
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
     #include <normal_fragment_maps>
     normal=normalize(normal+vec3(fleck,tone,grain(coord*42.)-.5)*${powder || snap ? '0.72' : metal ? '0.024' : '0.085'});
    `,
        )
  }
}
export async function studio(canvas) {
  const { scene } = await new GLTFLoader().loadAsync(worktop)
  const props = ['Whisk', 'Spoon', 'Shard', 'Square'].map((name) => scene.getObjectByName(name))
  if (props.some((p) => !p)) throw Error('Missing prop')
  const render = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const camera = new THREE.OrthographicCamera()
  camera.position.set(0, 0, 1400)
  camera.far = 2800
  render.shadowMap.enabled = true
  render.shadowMap.type = THREE.PCFShadowMap
  const env = kitchen()
  scene.environment = env
  const materials = new Set()
  for (const prop of props)
    prop.traverse((m) => {
      if (!m.isMesh) return
      if (!materials.has(m.material)) {
        finish(m.material)
        materials.add(m.material)
      }
      m.castShadow = true
      m.receiveShadow = true
    })
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShadowMaterial({ opacity: 0.39 }),
  )
  plane.receiveShadow = true
  const key = new THREE.DirectionalLight(0xffebcb, 2.32)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.bias = -0.00014
  key.shadow.normalBias = 0.44
  key.shadow.radius = 5
  key.position.set(-385, 602, 1950)
  const fill = new THREE.DirectionalLight(0xffe9d6, 0.91)
  fill.position.set(300, 150, 600)
  scene.add(plane, key, fill, new THREE.HemisphereLight(0xfff2e6, 0xb37746, 0.54))
  let previous = ''
  function resize(w, h) {
    render.setPixelRatio(
      Math.min(Math.max(devicePixelRatio, 1.15), 2, Math.sqrt(3400000 / (w * h))),
    )
    render.setSize(w, h, false)
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    camera.updateProjectionMatrix()
    const span = 0.63 * Math.max(w, h)
    Object.assign(key.shadow.camera, {
      left: -span,
      right: span,
      top: span,
      bottom: -span,
      far: 4000,
    })
    key.shadow.camera.updateProjectionMatrix()
    plane.scale.set(w * 1.5, h * 1.5, 1)
    previous = ''
  }
  function draw(actors, px, py) {
    const signature =
      actors
        .map((a) =>
          [a.pose.x, a.pose.y, a.pose.r, a.pose.scale, a.height.x].map((v) => v.toFixed(3)),
        )
        .join('/') +
      px.toFixed(3) +
      py.toFixed(3)
    if (previous === signature) return
    previous = signature
    props.forEach((prop, i) => {
      const { pose, ox, oy, length, height } = actors[i]
      const rise = height.x,
        scale = (length * pose.scale) / (i < 2 ? 10 : 2)
      prop.scale.setScalar(scale)
      const pitch =
        [-0.05, -0.204, -0.23, -0.25][i] + py * 0.066 + rise * [1.07, 0.87, 0.97, 0.92][i]
      const roll = [0.012, 0.1, -0.28, 0.14][i] - px * 0.048 + rise * [0.12, -0.39, 0.53, 0.56][i]
      prop.rotation.set(pitch, roll, (-pose.r * Math.PI) / 180, 'ZXY')
      prop.position.set(
        ox + pose.x,
        -oy - pose.y,
        scale * [1.59, 0.88, 0.8, 0.83][i] + rise * length * 0.16 + 1.5,
      )
    })
    render.render(scene, camera)
  }
  return {
    resize,
    draw,
    dispose() {
      scene.traverse((o) => {
        if (o.isMesh) o.geometry.dispose()
      })
      for (const mat of materials) mat.dispose()
      plane.material.dispose()
      key.shadow.dispose()
      env.dispose()
      render.dispose()
    },
  }
}
