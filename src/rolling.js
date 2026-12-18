// Measure in cookie diameters so the motion stays continuous across a resize.
// The two rims meet before the outgoing biscuit accelerates toward the edge.
export function rolling(t, width, center, diameter) {
  const start = (center + diameter * 0.65) / diameter
  const end = (width - center + diameter * 0.65) / diameter
  const touch = start - 1
  const travel = t * (touch + end)
  const out = Math.max(0, travel - touch)
  const incoming = out === 0 ? travel - start : -(Math.max(0, 1 - out / end) ** end)
  return { incoming, out }
}
