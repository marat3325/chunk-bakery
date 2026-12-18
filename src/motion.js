import { bake } from './intro'
import { workshop } from './Worktop'
import { settle, smooth } from './timeline'
import { fallback } from './flat'

const clamp = (t) => Math.min(1, Math.max(0, t))
const mix = (a, b, t) => a + (b - a) * t
const opacity = (node, a) => {
  node.style.opacity = a
  node.style.visibility = a === 0 ? 'hidden' : 'visible'
}
export function mount(ref, logo, setChapter, step, setZoomed) {
  const {
    stage,
    pastry,
    table,
    shade,
    whole,
    shadow,
    hero,
    story,
    shop,
    canvas,
    detail,
    paper,
    progress,
  } = ref
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let phone, w, h, initial, storySize, shopSize, scrollRange
  let target = 0,
    pos = 0,
    px = 0,
    py = 0,
    tx = 0,
    ty = 0,
    frame = 0,
    time = 0,
    chapter = -1,
    flight = null,
    renderer = null
  let lastStop = 0,
    settleTimer,
    touching = false,
    ready = false
  let done = false,
    touch = null,
    renderKey = ''
  const controller = new AbortController()
  const listen = (el, event, cb) =>
    el.addEventListener(event, cb, { signal: controller.signal, passive: true })
  const bench = workshop(ref.tools, reduced, listen, invalidate)
  const stopIntro = bake(ref, reduced)
  const letters = Array.from(hero.querySelectorAll('h1 path'))
  const [lineOne, lineTwo] = story.children
  const chrome = Array.from(
    stage.querySelectorAll('header .logo,.wideNav button,.boxButton,.hamburger,.progress'),
  )
  let chromePositions = []
  const flyOut = hero.querySelector('p'),
    action = hero.querySelector('.cta')
  const zoom = { current: 0, target: 0 }
  const press = { current: 0, target: 0 }
  function magnify(on) {
    if (zoom.target === Number(on)) return
    zoom.target = Number(on)
    setZoomed(on)
    stage.toggleAttribute('data-zoom', on)
    invalidate()
  }
  listen(ref.hit, 'pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      press.target = 1
      invalidate()
    }
  })
  listen(ref.hit, 'pointerleave', () => {
    press.target = 0
    invalidate()
  })
  listen(window, 'keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) magnify(false)
  })
  // Sample the entry point once. The actual button and its contents stay still.
  listen(document, 'pointerover', (e) => {
    const button = e.target.closest?.('.boxButton,.round,.drawer button,.cta')
    if (!button || button.contains(e.relatedTarget) || e.pointerType === 'touch') return
    const b = button.getBoundingClientRect()
    const x = e.clientX - b.left,
      y = e.clientY - b.top
    button.style.setProperty('--hit-x', x + 'px')
    button.style.setProperty('--hit-y', y + 'px')
    const radius = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y))
    button.style.setProperty('--flood', 2 * radius + 6 + 'px')
  })
  function finishScroll() {
    clearTimeout(settleTimer)
    if (touching || flight || done) return
    settleTimer = setTimeout(() => {
      if (flight || touching || done) return
      const point = settle(lastStop, target)
      if (Math.abs(point - target) > 0.003) go(point)
      else lastStop = point
    }, 205)
  }
  function measure() {
    const oldTarget = target
    w = stage.clientWidth
    h = stage.clientHeight
    phone = w <= h
    bench.resize(w, h)
    chromePositions = chrome.map((el) => {
      const box = el.getBoundingClientRect()
      return (box.x + box.width / 2) / w
    })
    scrollRange = Math.max(1, ref.main.offsetHeight - window.innerHeight)
    initial = phone ? Math.min(w * 0.727, h * 0.382) : Math.min(w * 0.386, h * 0.651)
    storySize = phone ? Math.min(w * 0.78, h * 0.384) : Math.min(w * 0.421, h * 0.688)
    shopSize = phone ? Math.min(w * 0.63, h * 0.318) : Math.min(w * 0.358, h * 0.531)
    stage.style.setProperty('--d', initial + 'px')
    stage.style.setProperty('--shopD', shopSize + 'px')
    if (ready) {
      window.scrollTo(0, oldTarget * scrollRange * 0.5)
    } else {
      target = clamp(window.scrollY / scrollRange) * 2
      ready = true
      lastStop = Math.round(target)
    }
    pos = target
    finishScroll()
    renderKey = ''
    invalidate()
  }
  function go(point, allowReplay = false) {
    const replay = allowReplay && point === 1 && Math.abs(pos - 1) < 0.045 && !reduced.matches
    magnify(false)
    clearTimeout(settleTimer)
    if (reduced.matches) {
      window.scrollTo(0, point * scrollRange * 0.5)
      lastStop = pos = target = point
    } else {
      flight = {
        start: performance.now(),
        from: pos,
        to: point,
        duration: replay
          ? 2010
          : Math.min(2950, 390 + Math.abs(pos - point) * (pos < 1 && point === 1 ? 1660 : 1280)),
        replay,
      }
    }
    invalidate()
  }
  function cancel() {
    flight = null
    finishScroll()
  }
  function invalidate() {
    if (!frame && !done) frame = requestAnimationFrame(tick)
  }
  function tick(now) {
    frame = 0
    const dt = Math.min(0.05, clamp((now - time) * 0.001))
    time = now
    if (flight) {
      const { from, to, start, duration, replay } = flight
      const s = clamp((now - start) / duration)
      const t = to === 1 && from < 1 ? mix(s, smooth(0, 1, s), 0.14) : mix(s, smooth(0, 1, s), 0.52)
      target = replay
        ? s < 0.255
          ? mix(from, 0.305, smooth(0, 0.255, s))
          : mix(0.305, 1, mix((s - 0.255) / 0.745, smooth(0.255, 1, s), 0.28))
        : mix(from, to, t)
      window.scrollTo(0, target * scrollRange * 0.5)
      if (s === 1) {
        lastStop = flight.to
        flight = null
      }
    }
    const nextPos = phase(pos, target, reduced.matches || !!flight ? 1 : 1 - Math.exp(-13 * dt))
    // A single large wheel impulse still exposes the pull. Fine movements stay direct.
    pos =
      !reduced.matches &&
      !flight &&
      pos < 0.966 &&
      target <= 1.12 &&
      nextPos > 0.31 &&
      nextPos > pos
        ? Math.min(pos + dt * 0.57, nextPos)
        : nextPos
    px = phase(px, tx, 1 - Math.exp(-5.8 * dt))
    py = phase(py, ty, 1 - Math.exp(-5.8 * dt))
    const p = reduced.matches ? Math.round(pos) : pos
    const next = p < 0.48 ? 0 : p < 1.55 ? 1 : 2
    if (Math.abs(p - 1) > 0.085) magnify(false)
    zoom.current = phase(zoom.current, zoom.target, reduced.matches ? 1 : 1 - Math.exp(-9.2 * dt))
    press.current = phase(press.current, press.target, reduced.matches ? 1 : 1 - Math.exp(-11 * dt))
    const inspect = zoom.current
    if (next !== chapter) {
      chapter = next
      setChapter(next)
      if ([hero, story, shop].some((s) => s.contains(document.activeElement))) {
        const menuButton = stage.querySelector('.wideNav').children[next]
        const focus = phone ? stage.querySelector('.hamburger') : menuButton
        focus.focus({ preventScroll: true })
      }
    }
    const lift = smooth(0.025, 0.45, p)
    const liftOff = smooth(0.008, 0.355, p)
    const lower = smooth(1.29, 1.94, p)
    const opening = clamp((p - 0.398) / 0.556)
    const crack = opening * (1 - smooth(1.16, 1.57, p))
    const tableLight = 1 - smooth(0.04, 0.45, p)
    const final = smooth(1.411, 1.86, p)
    stage.toggleAttribute('data-paper', final > 0.88)
    const moving = phone || reduced.matches ? 0 : 1
    const dx = moving * px,
      dy = moving * py
    const workMoving = bench.draw(dt, p, dx, dy)
    const hover = press.current * (1 - lift) * (reduced.matches ? 0 : 1)
    const cx =
      mix(mix(phone ? 0.5 : 0.728, 0.5, lift), phone ? 0.5 : 0.27, lower) * w +
      dx * (7 + inspect * 22) * (1 - lower)
    const cy =
      mix(mix(phone ? 0.453 : 0.511, phone ? 0.467 : 0.5, lift), phone ? 0.31 : 0.45, lower) * h +
      dy * (7 + inspect * 24) * (1 - lower)
    // Push through the crust as it splits. Pull back before type comes in.
    const closeUp = smooth(0.15, 0.46, p) * (1 - smooth(0.68, 0.982, p))
    stage.style.setProperty('--close-light', Math.max(inspect, smooth(0.16, 0.61, closeUp)))
    const size =
      mix(mix(initial, storySize, lift), shopSize, lower) *
      (1 +
        closeUp * (phone ? 0.41 : 0.65) +
        Math.sin(lower * Math.PI) * 0.13 +
        hover * 0.042 +
        inspect * (phone ? 0.33 : 0.65))
    const angle =
      mix(mix(0.035 * dx + hover * 0.069, 0.19 + 0.19 * smooth(0.61, 0.99, p), lift), 0, lower) +
      Math.sin(lower * Math.PI) * 0.61 -
      inspect * 0.17
    const hot = ref.hit
    const hitSize = mix(initial, storySize, lift)
    hot.style.width = hitSize + 'px'
    hot.style.height = hitSize + 'px'
    hot.style.translate = cx - hitSize / 2 + 'px ' + (cy - hitSize / 2) + 'px'
    opacity(hot, p > 1.3 ? 0 : 1)
    pastry.style.transform =
      'translate3d(' +
      (cx - initial / 2) +
      'px,' +
      (cy - initial / 2) +
      'px,0) scale(' +
      size / initial +
      ') rotate(' +
      angle +
      'rad)'
    opacity(table, tableLight)
    opacity(shade, tableLight)
    table.style.transform =
      'translate3d(' +
      -dx * 6 +
      'px,' +
      -dy * 5 +
      'px,0) rotate(' +
      -lift * 3 +
      'deg) scale(' +
      (1.025 + lift * 0.19) +
      ')'
    opacity(detail, 1 - liftOff)
    detail.style.transform =
      'translate3d(' + dx * 5 + 'px,' + dy * 5 + 'px,0) rotate(' + -liftOff * 0.27 + 'rad)'
    opacity(shadow, (1 - lift) * (1 - lift) + lower * 0.71 * (1 - smooth(1.58, 1.81, p)))
    shadow.style.translate =
      lift * (1 - lower) * 30 + hover * 7 + 'px ' + (lift * (1 - lower) * 75 + hover * 15) + 'px'
    opacity(logo, smooth(0.22, 0.56, p))
    opacity(hero, 1 - smooth(0.16, 0.41, p))
    for (const [i, letter] of letters.entries()) {
      const u = smooth(i * 0.024, 0.27 + i * 0.024, p)
      letter.style.transform = 'translateY(' + -u * 116 + '%) rotate(' + -u * 11 + 'deg)'
    }
    flyOut.style.translate = '0 ' + -liftOff * 48 + 'px'
    action.style.translate = '0 ' + liftOff * 36 + 'px'
    opacity(action, 1 - liftOff)
    opacity(flyOut, 1 - liftOff)
    const enter = smooth(0.834, 0.988, p),
      leave = smooth(1.13, 1.39, p)
    opacity(story, enter * (1 - leave) * (1 - smooth(0.02, 0.48, inspect)))
    const offset = 1 - enter + leave + inspect
    lineOne.style.transform =
      'translate3d(' + -offset * 35 + '%, ' + -offset * 12 + '%,0) rotate(' + -offset * 6 + 'deg)'
    lineTwo.style.transform = 'translate3d(' + offset * 42 + '%, ' + offset * 17 + '%,0)'
    // All three papers cross in sequence. The selected flavour lands last.
    const band = smooth(1.235, 1.706, p)
    const middle = smooth(1.323, 1.783, p)
    const crossing = band > 0 && final < 1
    stage.toggleAttribute('data-crossing', crossing)
    if (crossing)
      chrome.forEach((el, i) =>
        el.toggleAttribute('data-ink', 1.16 * band - 0.14 > chromePositions[i]),
      )
    ref.band.style.translate = (band - 1) * 116 + '% 0'
    ref.middle.style.translate = (middle - 1) * 116 + '% 0'
    opacity(ref.middle, middle > 0 && final < 1 ? 1 : 0)
    paper.style.translate = (final - 1) * 116 + '% 0'
    opacity(ref.band, band > 0 && final < 1 ? 1 : 0)
    opacity(paper, final === 0 ? 0 : 1)
    const ready = smooth(1.57, 1.92, p)
    opacity(shop, ready)
    shop.style.transform =
      'translate3d(' + (1 - ready) * 9 + '%,0,0) rotate(' + -4 * (1 - ready) + 'deg)'
    progress.style.transform = 'scaleX(' + (1 + p) / 3 + ')'
    // An early scroll can beat both the 3D module and the cut texture.
    if (crack > 0 && !renderer) renderer = fallback(ref)
    const hasModel = crack > 0
    opacity(canvas, hasModel && !renderer.flat ? 1 : 0)
    const display = smooth(1.58, 1.81, p)
    opacity(ref.display, display)
    opacity(whole, hasModel ? 0 : 1 - smooth(0.55, 1, display))
    if (renderer?.flat) renderer.draw(crack, p <= 1)
    else if (hasModel) {
      const key = [
        cx.toFixed(2),
        cy.toFixed(2),
        angle.toFixed(4),
        crack.toFixed(4),
        p <= 1,
        size.toFixed(2),
        dx.toFixed(3),
        dy.toFixed(3),
      ].join(':')
      if (renderKey !== key) {
        renderer.draw(
          w,
          h,
          cx,
          cy,
          size,
          angle,
          crack,
          dx * (0.51 + inspect),
          dy * (0.46 + inspect),
          p <= 1,
        )
        renderKey = key
      }
    }
    if (
      workMoving ||
      zoom.current !== zoom.target ||
      press.current !== press.target ||
      flight ||
      pos !== target ||
      px !== tx ||
      py !== ty
    )
      invalidate()
  }
  function phase(from, to, ease) {
    return Math.abs(from - to) < 0.00045 ? to : mix(from, to, ease)
  }
  function toss(src) {
    if (reduced.matches) return
    const dest = stage.querySelector('.counter').getBoundingClientRect()
    const img = new Image()
    img.src = src
    const s = Math.min(108, shopSize * 0.3)
    const x = (phone ? 0.5 : 0.27) * w - s / 2,
      y = (phone ? 0.31 : 0.45) * h - s / 2
    img.style.cssText =
      'position:fixed;pointer-events:none;z-index:9;left:' +
      x +
      'px;top:' +
      y +
      'px;width:' +
      s +
      'px;'
    img.alt = ''
    document.body.append(img)
    const dx = dest.x - s / 2 + dest.width / 2 - x,
      dy = dest.y - s / 2 + dest.height / 2 - y
    const path = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24,
        arc = 4 * t * (1 - t)
      const sx = t * dx - arc * (phone ? 32 : 8)
      const sy = t * dy - arc * Math.min(h * 0.19, 138)
      return {
        transform:
          'translate(' +
          sx +
          'px,' +
          sy +
          'px) scale(' +
          mix(1.24, 0.15, t) +
          ') rotate(' +
          225 * t +
          'deg)',
      }
    })
    img.animate(path, { duration: 640, easing: 'cubic-bezier(.22,.52,.38,1)' }).onfinish = () => {
      img.remove()
      stage.querySelector('.counter').animate([{ scale: '1.38' }, { scale: '1' }], {
        duration: 320,
        easing: 'cubic-bezier(.16,1,.3,1)',
      })
    }
  }
  measure()
  listen(window, 'resize', measure)
  listen(reduced, 'change', measure)
  listen(window, 'scroll', () => {
    if (!flight) {
      target = clamp(window.scrollY / scrollRange) * 2
      finishScroll()
      invalidate()
    }
  })
  listen(window, 'wheel', cancel)
  listen(window, 'keydown', (e) => {
    if (['Home', 'End', 'PageDown', 'PageUp', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code))
      cancel()
  })
  listen(stage, 'touchstart', (e) => {
    touching = true
    cancel()
    touch = e.touches[0]
  })
  listen(stage, 'touchcancel', () => {
    touching = false
    touch = null
    finishScroll()
  })
  listen(stage, 'touchend', (e) => {
    touching = false
    finishScroll()
    if (!touch || chapter !== 2) return
    const dx = e.changedTouches[0].clientX - touch.clientX,
      dy = e.changedTouches[0].clientY - touch.clientY
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.7) step(dx > 0 ? 1 : -1)
    touch = null
  })
  listen(stage, 'pointermove', (e) => {
    if (phone || e.pointerType !== 'mouse' || reduced.matches) return
    tx = (e.clientX / w) * 2 - 1
    ty = (e.clientY / h) * 2 - 1
    invalidate()
  })
  listen(stage, 'pointerleave', () => {
    tx = ty = 0
    invalidate()
  })
  listen(canvas, 'webglcontextlost', () => {
    renderer?.dispose()
    renderer = null
    invalidate()
  })
  Promise.all([import('./model'), ref.face.decode(), ref.inside.decode()])
    .then(([module]) => {
      if (done) return
      const model = module.model(canvas, ref.face, ref.inside)
      model.draw(w, h, w / 2, h / 2, initial, 0, 0)
      renderer?.dispose()
      renderer = model
      renderKey = ''
      invalidate()
    })
    .catch(() => {
      // The inline split remains usable offline or without WebGL.
      if (!done) invalidate()
    })
  return {
    go,
    toss,
    zoom: () => magnify(!zoom.target),
    destroy() {
      done = true
      stopIntro()
      bench.dispose()
      clearTimeout(settleTimer)
      controller.abort()
      renderer?.dispose()
      cancelAnimationFrame(frame)
    },
  }
}
