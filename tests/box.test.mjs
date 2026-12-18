import test from 'node:test'
import assert from 'node:assert/strict'
import { clean, change, count, list, restore } from '../src/box.js'

test('an unavailable storage provider does not block the page', () => {
  assert.deepEqual(restore(), [0, 0, 0])
})
test('a corrupted saved selection cannot create a negative or unknown quantity', () => {
  assert.deepEqual(clean([345, -6, '1', 'abc']), [99, 0, 0])
  assert.deepEqual(clean(null), [0, 0, 0])
})
test('add, increment, remove and change flavours independently', () => {
  const empty = clean()
  const two = change(change(empty, 1, 1), 2, 1)
  assert.equal(count(two), 2)
  const three = change(two, 1, 1)
  assert.equal(count(three), 3)
  assert.equal(
    list(three),
    'CHUNK  /  Моя коробка\r\n\r\nФисташка × 2\r\nСолёная карамель × 1\r\n\r\nВсего 3 шт. · 360 г',
  )
  assert.deepEqual(change(three, 1, -2), [0, 0, 1])
  assert.equal(count(empty), 0)
})
