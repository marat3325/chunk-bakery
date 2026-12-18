import React from 'react'
import whisk from './assets/whisk.webp'
import cocoa from './assets/spoon.webp'
import chunk from './assets/choc.webp'
import { smooth, integrate } from './timeline'

const props = [
  ['whisk', whisk, 'Встряхнуть венчик'],
  ['spoon', cocoa, 'Рассыпать какао'],
  ['shard', chunk, 'Подбросить шоколад'],
  ['piece', chunk, 'Подбросить кусочек'],
]
export function Worktop({ bind }) {
  return (
    <div className="worktop" ref={bind('tools')}>
      <div className="sunlight">
        <div />
      </div>
      <canvas aria-hidden="true" className="sprinkles" />
      <canvas aria-hidden="true" className="studio" />
      {props.map(([id, src, name]) => (
        <button key={id} className={'utensil ' + id} type="button" aria-label={name}>
          <img src={src} alt="" draggable="false" />
        </button>
      ))}
    </div>
  )
}
function spring() {
  return { x: 0, v: 0, to: 0 }
}

const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
const polar = (a, v) => [v * Math.cos(a), v * Math.sin(a)]
const pigment = ['#542108', '#8d4321', '#d7884c', '#371405', '#b36230']
export function workshop(element, reduced, listen, invalidate) {
  const lamp = element.querySelector('.sunlight')
  const surface = element.querySelector('.sprinkles')
  const canvas = element.querySelector('.studio')
  let renderer,
    disposed = false
  const ready = import('./studio')
    .then((m) => m.studio(canvas))
    .then((studio) => {
      if (disposed) {
        studio.dispose()
        return
      }
      renderer = studio
      renderer.resize(w, h)
      invalidate()
    })
    .catch(() => {
      element.removeAttribute('data-models')
    })
  listen(canvas, 'webglcontextlost', () => {
    renderer?.dispose()
    renderer = null
    element.removeAttribute('data-models')
  })
  const ctx = surface.getContext('2d')
  let w,
    h,
    particles = [],
    scattered = [],
    mouse = null,
    active = false
  const actors = Array.from(element.querySelectorAll('button')).map((node, i) => {
    const x = spring(),
      y = spring(),
      rotation = spring(),
      height = spring()
    const actor = { node, x, y, rotation, height, i, drag: null }
    function burst(amount = 20) {
      const rect = node.getBoundingClientRect()
      const startX =
        actor.drag?.lastX ?? rect.left + rect.width * (i === 0 ? 0.76 : i === 1 ? 0.7 : 0.5)
      const startY =
        actor.drag?.lastY ?? rect.top + rect.height * (i === 0 ? 0.66 : i === 1 ? 0.24 : 0.5)
      for (let k = 0; k < amount; k++) {
        const [vx, vy] = polar(Math.random() * Math.PI * 2, 42 + Math.random() * 250)
        particles.push({
          x: startX,
          y: startY,
          vx,
          vy,
          z: 9,
          vz: Math.random() * 65 + 37,
          r: 0.55 + Math.random() ** 3 * 3.2,
          t: 0,
          ink: i === 1 ? pigment[k % 5] : k % 3 ? '#452010' : '#eaa356',
        })
      }
      if (particles.length > 180) particles.splice(0, particles.length - 180)
    }
    function hover(over) {
      if (reduced.matches || actor.drag) return
      height.to = over ? 0.58 : 0
      rotation.to = over ? (i === 1 ? 7 : -7) : 0
      if (over) rotation.v += (i === 1 ? 1 : -1) * 90
      invalidate()
    }
    listen(node, 'pointerenter', (e) => {
      if (e.pointerType === 'mouse') hover(true)
    })
    listen(node, 'pointerleave', () => hover(false))
    function tap() {
      if (reduced.matches) return
      rotation.v += (i % 2 ? 1 : -1) * (i < 2 ? 310 : 840)
      y.v -= i < 2 ? 185 : 360
      height.v = 9
      burst(i === 1 ? 74 : 23)
      invalidate()
    }
    listen(node, 'click', (e) => {
      if (e.detail === 0 || reduced.matches) tap()
    })
    listen(node, 'pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || reduced.matches) return
      node.setPointerCapture(e.pointerId)
      actor.drag = {
        id: e.pointerId,
        x: e.clientX - x.x,
        y: e.clientY - y.x,
        lastX: e.clientX,
        lastY: e.clientY,
        lastTime: e.timeStamp,
        moved: false,
        vx: 0,
        vy: 0,
      }
      height.to = 1
      node.classList.add('held')
      invalidate()
    })
    listen(node, 'pointermove', (e) => {
      const d = actor.drag
      if (d?.id !== e.pointerId) return
      const dt = Math.max(0.012, (e.timeStamp - d.lastTime) / 1000)
      d.vx = clamp((e.clientX - d.lastX) / dt, -1000, 1000)
      d.vy = clamp((e.clientY - d.lastY) / dt, -1000, 1000)
      x.to = e.clientX - d.x
      y.to = e.clientY - d.y
      if (Math.abs(x.to) + Math.abs(y.to) > 6) d.moved = true
      rotation.to = clamp(d.vx * 0.022, -21, 21)
      if (i === 1 && Math.hypot(e.clientX - d.lastX, e.clientY - d.lastY) > 12) burst(3)
      d.lastX = e.clientX
      d.lastY = e.clientY
      d.lastTime = e.timeStamp
      invalidate()
    })
    function release(e) {
      const d = actor.drag
      if (d?.id !== e.pointerId) return
      node.classList.remove('held')
      x.to = y.to = height.to = rotation.to = 0
      if (e.type === 'pointerup') {
        if (d.moved) {
          // A tap-drag-release may occur before the first animation frame.
          if (Math.abs(x.x) + Math.abs(y.x) < 3) {
            x.x = x.to
            y.x = y.to
          }
          x.v = d.vx * 0.6
          y.v = d.vy * 0.6
          rotation.v = d.vx * 0.12
          burst()
        } else tap()
      }
      actor.drag = null
      invalidate()
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      listen(node, type, release)
    return actor
  })
  function resize(width, height) {
    w = width
    h = height
    renderer?.resize(w, h)
    for (const a of actors) {
      const { node } = a
      a.ox = node.offsetLeft + node.offsetWidth * 0.5 - w * 0.5
      a.oy = node.offsetTop + node.offsetHeight * 0.5 - h * 0.5
      a.length = a.i === 1 ? node.offsetHeight : node.offsetWidth
    }
    const ratio = Math.min(1.5, devicePixelRatio)
    surface.width = Math.round(w * ratio)
    surface.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    scattered = []
    let seed = 47
    function rand() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const phone = w <= h
    const add = (cx, cy, n, radius) => {
      for (let i = 0; i < n; i++) {
        const [dx, dy] = polar(rand() * Math.PI * 2, radius * (0.26 + rand() * 0.74))
        const x = cx * w + dx,
          y = cy * h + dy
        scattered.push({
          x,
          y,
          ox: x,
          oy: y,
          r: 0.45 + rand() ** 5 * (phone ? 1.6 : 3.5),
          ink: rand() > 0.88 ? '#ffebc8' : pigment[i % 5],
          angle: rand() * 5,
        })
      }
    }
    if (phone) {
      add(0.08, 0.618, 42, 0.14 * w)
      add(0.93, 0.32, 16, 0.12 * w)
    } else {
      add(0.424, 0.751, 105, 0.096 * w)
      add(0.514, 0.554, 27, 0.047 * w)
      add(0.736, 0.901, 20, 0.058 * w)
      add(0.34, 0.106, 24, 0.05 * w)
    }
    active = true
  }
  listen(element.parentNode, 'pointermove', (e) => {
    if (e.pointerType === 'mouse' && !reduced.matches) {
      mouse = [e.clientX, e.clientY]
      active = true
      invalidate()
    }
  })
  listen(element.parentNode, 'pointerleave', () => {
    mouse = null
    active = true
    invalidate()
  })
  function paint(x, y, r, ink, a, z = 0, alpha = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.globalAlpha = 0.56 * alpha
    ctx.fillStyle = '#170501'
    ctx.fillRect(-r + z * 0.18 + 1, -r * 0.68 + z * 0.4 + 1.6, r * 2, r * 1.4)
    ctx.globalAlpha = alpha
    ctx.fillStyle = ink
    ctx.fillRect(-r, -r * 0.68 - z, r * 2, r * 1.4)
    ctx.globalAlpha = 0.54 * alpha
    ctx.fillStyle = '#ffcc82'
    ctx.fillRect(-r, -r * 0.68 - z, r * 1.5, r * 0.39)
    ctx.restore()
  }
  function draw(dt, p, px, py) {
    const f = smooth(0.025, 0.5, p)
    element.style.opacity = 1 - f
    element.style.visibility = f === 1 ? 'hidden' : 'visible'
    element.inert = p > 0.1
    lamp.style.transform = 'translate3d(' + px * 4 + '%,' + py * 3 + '%,0)'
    let more = false
    dt = Math.min(0.044, dt)
    for (const a of actors) {
      const { node, x, y, height, rotation, i, drag } = a
      if (p > 0.1) {
        height.to = 0
        rotation.to = 0
      }
      for (const m of [x, y, rotation, height]) {
        const changed = integrate(
          m,
          dt,
          drag ? 680 : m === rotation ? 240 : 182,
          drag ? 48 : m === rotation ? 17 : 21,
        )
        more = changed || more
      }
      const scatter = smooth(i * 0.035, 0.44 + i * 0.035, p)
      const xx = x.x + px * (i + 1) * 2 + [-0.26, -0.19, -0.33, 0.25][i] * w * scatter
      const yy =
        y.x -
        height.x * Math.min(a.length * 0.04, 14) +
        py * (i + 1) * 2 +
        [-0.28, 0.4, 0.06, 0.27][i] * h * scatter
      const base = [w <= h ? 144 : 23, w <= h ? 26 : 36, -17, 29][i]
      const r = base + rotation.x + scatter * (i % 2 ? 50 : -38)
      node.style.translate = xx + 'px ' + yy + 'px'
      node.style.rotate = r + 'deg'
      const scale = 1 + 0.077 * height.x + scatter * 0.15
      a.pose = { x: xx, y: yy, r, scale }
      node.style.scale = scale
      node.style.setProperty('--height', height.x)
    }
    if (renderer && f < 1) {
      renderer.draw(actors, px, py)
      element.setAttribute('data-models', '')
    }
    if ((active || particles.length) && f < 1) {
      ctx.clearRect(0, 0, w, h)
      active = false
      for (const speck of scattered) {
        let tx = speck.ox,
          ty = speck.oy
        if (mouse) {
          const dx = tx - mouse[0],
            dy = ty - mouse[1],
            d = Math.hypot(dx, dy)
          const force = Math.max(0, 1 - d / 85) ** 2 * 44
          tx += (dx * force) / (d + 1)
          ty += (dy * force) / (d + 1)
        }
        const e = 1 - Math.exp(-dt * 12)
        speck.x += (tx - speck.x) * e
        speck.y += (ty - speck.y) * e
        if (Math.abs(speck.x - tx) + Math.abs(speck.y - ty) > 0.07) active = true
        paint(speck.x, speck.y, speck.r, speck.ink, speck.angle)
      }
      for (const b of particles) {
        b.t += dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.z += b.vz * dt
        b.vz -= 390 * dt
        if (b.z < 0) {
          b.z = 0
          b.vz *= -0.32
          b.vx *= 0.42
          b.vy *= 0.42
        }
        paint(b.x, b.y, b.r, b.ink, b.z * 0.16, b.z, 1 - smooth(0.6, 1.55, b.t))
      }
      particles = particles.filter((b) => b.t < 1.55)
    }
    if (f >= 1) {
      particles = []
      active = true
      return false
    }
    return more || active || particles.length > 0
  }
  return {
    draw,
    ready,
    resize,
    dispose() {
      disposed = true
      renderer?.dispose()
    },
  }
}
