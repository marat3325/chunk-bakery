export const names = ['Тёмный шоколад', 'Фисташка', 'Солёная карамель']
export const key = 'chunk.box.v1'
export const count = (box) => box.reduce((a, b) => a + b, 0)
export const clean = (value) =>
  names.map((_, i) => (Number.isInteger(value?.[i]) ? Math.max(0, Math.min(99, value[i])) : 0))
export function change(box, position, amount) {
  return clean(box.map((n, i) => (i === position ? n + amount : n)))
}
export function restore() {
  try {
    return clean(JSON.parse(localStorage.getItem(key)))
  } catch {
    return clean()
  }
}
export function list(box) {
  return [
    'CHUNK  /  Моя коробка',
    '',
    ...names.flatMap((name, i) => (box[i] ? [name + ' × ' + box[i]] : [])),
    '',
    'Всего ' + count(box) + ' шт. · ' + count(box) * 120 + ' г',
  ].join('\r\n')
}
export function save(box) {
  const href = URL.createObjectURL(
    new Blob(['\uFEFF', list(box)], { type: 'text/plain;charset=utf-8' }),
  )
  const a = document.createElement('a')
  a.href = href
  a.download = 'CHUNK — моя коробка.txt'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 10000)
}
