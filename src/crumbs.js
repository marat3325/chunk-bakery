import * as THREE from 'three'
import shards from './assets/crumbs.json' with { type: 'json' }
import { smooth } from './timeline.js'
import { burstStart } from './fracture.js'
const { sin, cos, PI } = Math
function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function crumbShape(source, index) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(source.positions, 3))
  geometry.setIndex(source.indices)
  const uv = []
  const coords = geometry.attributes.position
  for (let i = 0; i < coords.count; i++) {
    const x = coords.getX(i),
      y = coords.getY(i)
    uv.push(
      index === 2 ? 0.318 + x * 0.052 : 0.481 + x * 0.06,
      index === 2 ? 0.767 + y * 0.055 : 0.581 + y * 0.048,
    )
  }
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}
export function debris(cut) {
  const rng = random(64),
    dummy = new THREE.Object3D()
  const group = new THREE.Group()
  const base = new THREE.MeshStandardMaterial({
    map: cut,
    roughness: 0.76,
    emissive: 0x210b01,
    emissiveIntensity: 0.62,
  })
  const batches = shards.map(crumbShape).map((shape, i) => {
    const n = [102, 59, 27][i]
    const mesh = new THREE.InstancedMesh(shape, base, n)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const seeds = Array.from({ length: n }, (_, j) => {
      const when = burstStart + rng() * 0.083
      const theta = rng() * PI * 2
      const rate = 0.18 + rng() * 0.86
      const scale = 0.002 + rng() ** 3 * (i === 2 ? 0.0195 : 0.0145)
      const distance = rng()
      const sign = rng() > 0.5 ? 1 : -1
      return {
        x: sign * (0.057 + rng() * 0.049),
        y: (rng() - 0.5) * 0.86,
        vx: cos(theta) * rate,
        vy: sin(theta) * rate,
        scale,
        when,
        theta,
        distance,
        spin: rng() * 9 - 4.5,
        linger: j % 4 === 0,
      }
    })
    return { mesh, seeds }
  })
  function animate(t, visibility = 1) {
    for (const { mesh, seeds } of batches) {
      let count = 0
      for (const b of seeds) {
        if (t <= b.when) continue
        const v = (t - b.when) / (1 - b.when)
        const time = 1 - (1 - v) ** 1.45
        const life = b.linger ? 1 - smooth(0.52, 1, v) * 0.28 : 1 - smooth(0.66, 1, v)
        if (life < 0.002) continue
        const size = b.scale * life * smooth(0, 0.075, v) * visibility
        const g = (0.13 + 0.24 * b.distance) * time * time
        dummy.position.set(
          b.x + b.vx * time - 0.32 * g,
          b.y + b.vy * time - g,
          0.18 + time * 0.47 * b.distance,
        )
        dummy.rotation.set(b.spin * time, b.theta, b.theta + b.spin * time)
        dummy.scale.set(size, size, size * 0.93)
        dummy.updateMatrix()
        mesh.setMatrixAt(count++, dummy.matrix)
      }
      mesh.count = count
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { group, animate }
}
