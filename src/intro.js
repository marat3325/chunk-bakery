// The inline dial is already on screen while the entry module is loading.
export function bake({ cookie, face, table, tools }, reduced) {
  const oven = document.getElementById('oven')
  const root = document.documentElement
  if (!oven) return () => {}
  const start = performance.now(),
    skip = oven.querySelector('button')
  const steps = oven.querySelectorAll('.bite'),
    counter = oven.querySelector('.readout'),
    meter = oven.querySelector('#meter')
  const events = new AbortController()
  let raf,
    closed = false,
    loaded = 0
  // The worktop has its own 2D fallback. Don't gate the menu on its GLB.
  const assets = [table, cookie, face, ...tools.querySelectorAll('img')].map((img) =>
    img.decode().catch(() => null),
  )
  assets.push(document.fonts.ready)
  for (const a of assets) a.then(() => loaded++)
  const open = (instant = false) => {
    if (closed) return
    closed = true
    cancelAnimationFrame(raf)
    events.abort()
    root.removeAttribute('data-baking')
    if (instant || reduced.matches || !oven.animate) {
      oven.remove()
      return
    }
    oven.classList.add('open')
    oven.inert = true
    const exit = oven.animate(
      [
        { clipPath: 'circle(76% at 50% 50%)' },
        { clipPath: 'circle(13% at 50% 50%)', offset: 0.68 },
        { clipPath: 'circle(0% at 50% 50%)' },
      ],
      { duration: 575, easing: 'cubic-bezier(.82,0,.16,1)', fill: 'forwards' },
    )
    exit.onfinish = () => oven.remove()
  }
  function tick(now) {
    const dt = now - start
    const value =
      dt > 2100
        ? 100
        : Math.floor(Math.min(1, dt / 1320, 0.2 + (0.8 * loaded) / assets.length) * 100)
    meter.style.strokeDashoffset = 100 - value
    counter.textContent = value + '%'
    for (let i = 0; i < 3; i++) if (value >= [24, 55, 82][i]) steps[i].classList.add('taken')
    if (value === 100 && dt > 1420) open()
    else raf = requestAnimationFrame(tick)
  }
  const opts = { signal: events.signal }
  skip.addEventListener('click', () => open(true), opts)
  window.addEventListener('keydown', () => open(true), opts)
  window.addEventListener('wheel', () => open(true), { ...opts, passive: true })
  window.addEventListener('touchmove', () => open(true), { ...opts, passive: true })
  if (reduced.matches || scrollY > 4) open(true)
  else raf = requestAnimationFrame(tick)
  return () => open(true)
}
