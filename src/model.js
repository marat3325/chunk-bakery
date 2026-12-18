import * as THREE from 'three'
import { debris } from './crumbs'
import { pullState } from './fracture'
import { smooth } from './timeline'

function texture(image, renderer) {
  const t = new THREE.Texture(image)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  t.needsUpdate = true
  return t
}
const clamp = (v) => Math.min(1, Math.max(0, v))
function random(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function grid(nx, ny, point) {
  const points = [],
    uv = [],
    colors = [],
    indices = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, y, z, u, v, l = 1] = point(i / nx, j / ny)
      points.push(x, y, z)
      uv.push(u, v)
      colors.push(l, l, l)
      const a = (nx + 1) * j + i,
        b = a + nx + 1
      if (i < nx && j < ny) indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const geometry = new THREE.BufferGeometry()
  for (const [key, data, n] of [
    ['position', points, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ]) {
    geometry.setAttribute(key, new THREE.Float32BufferAttribute(data, n))
  }
  geometry.setIndex(indices)
  return geometry
}

function pieces(face, cut) {
  const rand = random(241),
    rows = 310
  // Sample the crumb height from the highlights on the baked crust.
  const sample = document.createElement('canvas')
  sample.width = sample.height = 512
  const ctx = sample.getContext('2d')
  ctx.drawImage(face.image, 0, 0, 512, 512)
  const data = ctx.getImageData(0, 0, 512, 512).data
  const offset = (x, t) => 4 * (Math.round(clamp(t) * 511) * 512 + Math.round(clamp(x) * 511))
  const height = (x, t) => {
    const r2 = 4 * ((x - 0.5) ** 2 + (t - 0.5) ** 2)
    return (
      0.076 -
      0.081 * r2 ** 2 +
      (0.019 * data[offset(x, t)]) / 255 +
      0.005 * Math.sin(62 * x + 35 * t)
    )
  }
  const fissure = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows
    return (
      0.488 +
      0.021 * Math.sin(t * 17) +
      0.005 * Math.cos(t * 49) +
      0.002 * Math.sin(t * 110) +
      0.004 * (rand() - 0.5)
    )
  })
  const seam = (t) => fissure[Math.round(t * rows)]
  const faceMat = new THREE.MeshBasicMaterial({ map: face, side: THREE.DoubleSide, alphaTest: 0.4 })
  const cutMat = new THREE.MeshBasicMaterial({
    map: cut,
    vertexColors: true,
    side: THREE.DoubleSide,
  })
  // Preserve pores at slant angles. Both sheets are high-res, so sample
  // between adjacent mip levels without crushing contrast at desktop scale.
  for (const mat of [cutMat, faceMat])
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor *= texture2D( map, vMapUv, -0.52 );',
      )
    }
  return [-1, 1].map((sign) => {
    const pivot = new THREE.Group()
    const surface = grid(104, rows, (u, t) => {
      const x = seam(t) * (1 - u) + (sign > 0 ? u : 0)
      return [x - 0.5 - sign * 0.23, 0.5 - t, height(x, t), x, 1 - t]
    })
    // Both halves share every point of the fault. A relief mesh curls around
    // the lower crust, with rougher torn crumb toward the soft centre.
    const edge = grid(38, rows, (v, t) => {
      const x = seam(t)
      const taper = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 8))
      const scale = data[offset(x, t) + 3] > 125 ? taper : 0
      const relief =
        Math.sin(Math.PI * v) * (0.003 * Math.sin(53 * t + v * 12) + 0.0035 * (rand() - 0.5))
      const dx = (relief + sign * 0.015 * v ** 5) * scale
      const z =
        height(x, t) - (0.24 + 0.004 * Math.sin(t * 61) + 0.003 * (rand() - 0.5)) * v * scale
      // Orthographic projection onto the exposed plane. The mapping cancels
      // tangential distortion from the irregular edge at the resting yaw.
      const projected = z + sign * (x - 0.488 + dx) * 0.48
      const sheet = sign > 0 ? 0 : 0.5
      const u = sign > 0 ? 0.991 - 0.982 * t : 0.009 + 0.982 * t
      // Leave room for the ridge at both extremes. A hard clamp here
      // produces long parallel streaks on the raised chocolate chunks.
      const uvY = sheet + 0.014 + 0.465 * clamp((projected + 0.194) / 0.316)
      const light = (0.81 + 0.19 * Math.sin(v * Math.PI) - 0.55 * v ** 7) * (0.63 + 0.37 * taper)
      return [x - 0.5 - sign * 0.23 + dx, 0.5 - t, z, u, uvY, light]
    })
    pivot.add(new THREE.Mesh(surface, faceMat), new THREE.Mesh(edge, cutMat))
    return pivot
  })
}
export function model(canvas, photo, inside) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!gl) throw Error('WebGL2 unavailable')
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
  const scene = new THREE.Scene(),
    root = new THREE.Group()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100)
  camera.position.z = 10
  const face = texture(photo, renderer),
    cut = texture(inside, renderer)
  const halves = pieces(face, cut)
  const crumbs = debris(cut)
  root.add(...halves, crumbs.group)
  const lamp = new THREE.DirectionalLight(0xffeddf, 2)
  lamp.position.set(-1, 1.7, 1)
  scene.add(root, new THREE.AmbientLight(0xffffff, 1.56), lamp)
  let width = 0,
    height = 0
  function draw(w, h, x, y, size, angle, t, pan = 0, tilt = 0, opening = true) {
    if (w !== width || h !== height) {
      width = w
      height = h
      // Only the middle portion of the viewport contains 3D content.
      const span = Math.min(w, Math.ceil(h * 1.68))
      canvas.style.width = span + 'px'
      canvas.style.left = (w - span) / 2 + 'px'
      renderer.setPixelRatio(
        Math.min(
          Math.max(devicePixelRatio, 1.28),
          2.4,
          Math.max(1, Math.sqrt(4850000 / (span * h))),
        ),
      )
      renderer.setSize(span, h, false)
    }
    const scale = Math.min(w, Math.ceil(h * 1.68)) / size
    camera.left = -scale / 2
    camera.right = scale / 2
    camera.top = h / size / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    root.position.set((x - w * 0.5) / size, (h * 0.5 - y) / size, 0)
    root.rotation.z = -angle
    const { pull, recoil } = pullState(t)
    const q = opening ? pull : t
    const extra = opening
      ? 0.065 * Math.sin(q * Math.PI) + 0.026 * recoil
      : 0.068 * Math.sin(q * Math.PI)
    halves.forEach((half, i) => {
      const s = i === 0 ? -1 : 1
      half.position.set(s * (0.23 + 0.089 * q + extra), s * 0.059 * q, 0)
      half.rotation.set(
        (-0.055 + tilt * 0.095) * q,
        (s * 1.116 + pan * 0.135) * q,
        s * 0.065 * q,
        'ZXY',
      )
    })
    crumbs.animate(opening ? t : 1, opening ? 1 : smooth(0.32, 0.97, t))
    renderer.render(scene, camera)
  }
  return {
    draw,
    dispose() {
      scene.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose()
          m.material.dispose()
          if (m.isInstancedMesh) m.dispose()
        }
      })
      face.dispose()
      cut.dispose()
      renderer.dispose()
    },
  }
}
