import test from 'node:test'
import assert from 'node:assert/strict'
import { settle, smooth } from '../src/timeline.js'
test('small offsets do not move to another section, deliberate gestures do', () => {
  for (let i = 0; i <= 2; i++) {
    assert.equal(settle(i, i + 0.03), i)
    assert.equal(settle(i, i - 0.03), i)
  }
  assert.equal(settle(0, 0.14), 1)
  assert.equal(settle(1, 0.82), 0)
  assert.equal(settle(1, 1.16), 2)
  assert.equal(settle(2, 1.71), 1)
  assert.equal(settle(0, 1.88), 2)
  assert.equal(settle(2, 0.05), 0)
})
test('animation interpolation reaches its endpoints exactly and works backwards', () => {
  assert.deepEqual(
    [0, 0.5, 0.75, 1, 3].map((v) => smooth(0.5, 1, v)),
    [0, 0, 0.5, 1, 1],
  )
  assert.equal(smooth(1, 0.5, 0.75), 0.5)
})
test('release converges without drifting across different refresh rates', async () => {
  const { integrate } = await import('../src/timeline.js')
  for (const rate of [24, 30, 60, 90, 120, 144]) {
    const spring = { x: -110, v: -480, to: 0 }
    for (let i = 0; i < 2 * rate; i++) integrate(spring, 1 / rate, 182, 21)
    assert.deepEqual(spring, { x: 0, v: 0, to: 0 })
  }
})
test('dragging stays stable across a dropped frame', async () => {
  const { integrate } = await import('../src/timeline.js')
  const spring = { x: 0, v: 0, to: 84 }
  for (let i = 0; i < 12; i++) {
    integrate(spring, 0.044, 680, 48)
    assert.ok(spring.x >= 0 && spring.x < 85)
  }
  assert.ok(spring.x > 83.8)
})
