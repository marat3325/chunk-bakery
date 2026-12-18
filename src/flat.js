import { pullState, burstStart } from './fracture'
import { smooth } from './timeline'

// A lighter version for browsers without a usable WebGL 2 context.
export function fallback(ref) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1040
  canvas.style.cssText = 'position:absolute;inset:-15%;width:130%;height:130%;pointer-events:none;'
  ref.pastry.append(canvas)
  const ctx = canvas.getContext('2d')
  ctx.setTransform(800, 0, 0, 800, 520, 520)
  function scatter(t) {
    ctx.clearRect(-0.65, -0.65, 1.3, 1.3)
    if (t <= 0 || t >= 1) return
    if (t <= burstStart) return
    for (let i = 1; i < 86; i++) {
      const life = smooth(burstStart, 1, t)
      const angle = i * 2.4
      const distance = life * (0.22 + 0.35 * Math.sin(17 * i))
      const r = (0.002 + 0.009 * Math.abs(Math.sin(i * 31))) * (1 - life)
      ctx.fillStyle = i % 3 ? '#e49c48' : '#7e3612'
      ctx.fillRect(
        Math.cos(angle) * distance,
        Math.sin(angle) * distance + 0.32 * Math.sin(i * 4) + 0.12 * life * life,
        r,
        r,
      )
    }
  }
  const sides = [-1, 1].map((sign) => {
    const img = ref.cookie.cloneNode()
    if (ref.face.hasAttribute('data-ready')) img.src = ref.face.src
    const end = sign > 0 ? '100%' : '0%'
    img.style.cssText =
      'position:absolute;width:100%;height:100%;object-fit:contain;filter:drop-shadow(4px 6px 5px #14060199);clip-path:polygon(' +
      end +
      ' 0,48% 0,51% 14%,48% 23%,50% 31%,47% 42%,52% 62%,47% 69%,49% 75%,46% 83%,50% 100%,' +
      end +
      ' 100%)'
    ref.pastry.append(img)
    return img
  })
  return {
    flat: true,
    draw(t, opening) {
      const q = opening ? pullState(t).pull : t
      scatter(opening ? t : 1)
      sides.forEach((img, i) => {
        let d = i ? 1 : -1
        img.style.transform =
          'translate(' + d * 9 * q + '%,' + d * 5 * q + '%) rotate(' + -d * q * 8 + 'deg)'
        img.style.display = q > 0 ? 'block' : 'none'
      })
    },
    dispose: () => [canvas, ...sides].forEach((s) => s.remove()),
  }
}
