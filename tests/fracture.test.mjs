import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as THREE from 'three'
import { pullState, burstStart } from '../src/fracture.js'
import { debris } from '../src/crumbs.js'
import { rolling } from '../src/rolling.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

test('the two halves open continuously and settle without a gap on rewind', () => {
  let last = 0
  for (let step = 0; step <= 100; step++) {
    const { pull } = pullState(step / 100)
    assert.ok(pull >= last && pull <= 1)
    last = pull
  }
  assert.deepEqual(pullState(0), { pull: 0, recoil: 0 })
  assert.deepEqual(pullState(1), { pull: 1, recoil: 0 })
})
test('three batches of dry crumbs rewind to their original positions', () => {
  const { group, animate } = debris(new THREE.Texture())
  assert.equal(group.children.length, 3)
  const counts = () => group.children.map((o) => o.count)
  animate(burstStart)
  assert.deepEqual(counts(), [0, 0, 0])
  animate(0.51)
  assert.deepEqual(counts(), [102, 59, 27])
  const snapshot = () => group.children.map((m) => m.instanceMatrix.array.slice())
  const forward = snapshot()
  animate(0.9)
  animate(0.51)
  assert.deepEqual(snapshot(), forward)
  animate(0)
  assert.deepEqual(counts(), [0, 0, 0])
})
test('the Blender asset contains four independent 3D props and nine whisk loops', async () => {
  const file = await readFile(new URL('../src/assets/worktop.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
    '',
  )
  for (const name of ['Whisk', 'Spoon', 'Shard', 'Square']) {
    const part = scene.getObjectByName(name)
    const box = new THREE.Box3().setFromObject(part)
    const dimensions = box.getSize(new THREE.Vector3())
    assert.ok(Math.min(...dimensions.toArray()) > 0.4)
  }
  assert.equal(
    scene.getObjectByName('Whisk').children.filter((c) => c.name.includes('Balloon')).length,
    9,
  )
})
for (const [width, center, diameter] of [
  [1920, 518.4, 510],
  [1280, 345.6, 382],
  [390, 195, 246],
  [320, 160, 181],
]) {
  test('full-width roll at ' + width + 'px keeps both rims apart until the hand-off', () => {
    let prev = rolling(0, width, center, diameter)
    assert.ok(center + diameter * (prev.incoming + 0.5) < 0)
    assert.equal(prev.out, 0)
    for (let i = 1; i <= 100; i++) {
      const p = rolling(i / 100, width, center, diameter)
      assert.ok(p.out >= prev.out && p.incoming >= prev.incoming)
      assert.ok(p.out - p.incoming >= 0.999)
      prev = p
    }
    assert.ok(Math.abs(prev.incoming) < 0.00001)
    assert.ok(center + diameter * (prev.out - 0.5) > width)
  })
}
