// Let a wheel/trackpad or touch gesture run freely, then finish the scene
// when it would otherwise stop with two partially visible chapters.
export function settle(previous, position) {
  if (Math.abs(position - previous) < 0.085) return previous
  if (previous === 0 && position < 0.5) return 1
  if (previous === 2 && position > 1.5) return 1
  if (previous === 1 && position < 0.915) return 0
  if (previous === 1 && position > 1.085) return 2
  return Math.round(position)
}
export function smooth(a, b, p) {
  const t = Math.min(1, Math.max(0, (p - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function integrate(m, dt, k, drag) {
  const steps = Math.ceil(dt / 0.008) || 1
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    m.v += ((m.to - m.x) * k - m.v * drag) * h
    m.x += m.v * h
  }
  if (Math.abs(m.x - m.to) < 0.02 && Math.abs(m.v) < 0.05) {
    m.x = m.to
    m.v = 0
    return false
  }
  return true
}
