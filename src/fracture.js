import { smooth } from './timeline.js'

// Crack, quick release and a short settling movement. Every state is
// a function of scroll position, including the reverse journey.
export const burstStart = 0.31
export function pullState(t) {
  const recoil = smooth(0.27, 0.53, t) * (1 - smooth(0.53, 0.9, t))
  const pull = 0.19 * smooth(0, 0.31, t) + 0.81 * smooth(0.22, 0.73, t)
  return { pull, recoil }
}
