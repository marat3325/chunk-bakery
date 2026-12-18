import React, { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { rolling } from './rolling'
import { CookiePhoto, previews } from './CookiePhoto'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// A reversible timeline keeps the cookie on its track if the pointer leaves
// halfway through a roll. The two labels trade places clear of the wheel.
export function CookieButton({ stationary, ...props }) {
  if (stationary)
    return (
      <button className="cta stationary" type="button" onClick={props.onClick}>
        <span>{props.children}</span>
      </button>
    )
  return <RollingButton {...props} />
}
function RollingButton({ children, image = previews[0], disabled, onClick }) {
  const button = useRef(),
    roll = useRef()
  useLayoutEffect(() => {
    const el = button.current
    const area = el.querySelector('.track')
    const anim = gsap
      .timeline({ paused: true })
      .to(area, { xPercent: 100, duration: 0.64, ease: 'power2.inOut' }, 0)
      .to(
        area.firstChild,
        { xPercent: -100, rotation: 360, duration: 0.64, ease: 'power2.inOut' },
        0,
      )
      .to(
        el.querySelector('.beforeRoll'),
        { yPercent: -115, opacity: 0, duration: 0.22, ease: 'power2.in' },
        0.03,
      )
      .fromTo(
        el.querySelector('.afterRoll'),
        { yPercent: 115, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power2.out' },
        0.36,
      )
    roll.current = anim
    return () => anim.kill()
  }, [])
  function show(e) {
    if (calm()) roll.current.pause().progress(1)
    else roll.current.timeScale(1).play()
  }
  function hide() {
    if (calm()) roll.current.pause().progress(0)
    else roll.current.timeScale(1.23).reverse()
  }
  return (
    <button
      type="button"
      className="cta"
      ref={button}
      onClick={onClick}
      disabled={disabled}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') show(e)
      }}
      onPointerLeave={hide}
      onPointerCancel={hide}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible')) show(e)
      }}
      onBlur={hide}
    >
      <span className="buttonFace">
        <span className="beforeRoll" aria-live="polite">
          {children}
        </span>
        <span className="afterRoll" aria-hidden="true">
          {children}
        </span>
        <span className="track" aria-hidden="true">
          <img alt="" src={image} draggable="false" />
        </span>
      </span>
    </button>
  )
}

export function Conveyor({ flavours, flavor, chapter, bind, finish }) {
  const rail = useRef(),
    prev = useRef(flavor),
    motion = useRef()
  useLayoutEffect(() => {
    const layer = rail.current
    const pictures = Array.from(layer.children)
    const active = pictures[flavor],
      last = prev.current
    prev.current = flavor
    const stage = layer.closest('.stage')
    const paper = stage.querySelector('.flavorBg'),
      ink = paper.querySelector('.flavorInk')
    const title = stage.querySelector('.shopText')
    const reset = () => {
      gsap.set(pictures, { visibility: 'hidden', xPercent: 0, rotation: 0 })
      gsap.set(active, { visibility: 'visible' })
      gsap.set(title, { clearProps: 'opacity,visibility,transform' })
      gsap.set(ink, { clearProps: 'transform' })
      paper.style.removeProperty('background-color')
      finish(false)
    }
    if (last === flavor || calm() || chapter !== 2) {
      reset()
      return
    }
    const outgoing = pictures[last]
    const position = { t: 0 }
    const put = [active, outgoing].map((el) => gsap.quickSetter(el, 'css'))
    function draw() {
      const w = stage.clientWidth,
        h = stage.clientHeight
      const d = w <= h ? Math.min(w * 0.63, h * 0.318) : Math.min(w * 0.358, h * 0.531)
      const { incoming, out } = rolling(position.t, w, w * (w <= h ? 0.5 : 0.27), d)
      put[0]({ xPercent: incoming * 100, rotation: (incoming * 360) / Math.PI })
      put[1]({ xPercent: out * 100, rotation: (out * 360) / Math.PI })
    }
    draw()
    active.style.visibility = 'visible'
    paper.style.backgroundColor = flavours[last].color
    const track = gsap.timeline({ onComplete: reset })
    motion.current = track
    track
      .fromTo(ink, { xPercent: -110 }, { xPercent: 0, duration: 1.09, ease: 'power2.inOut' }, 0)
      .to(position, { t: 1, duration: 1.19, ease: 'power2.inOut', onUpdate: draw }, 0)
    if (stage.clientWidth > stage.clientHeight) {
      track.fromTo(
        title,
        { autoAlpha: 0, x: 30 },
        { autoAlpha: 1, x: 0, duration: 0.44, ease: 'power2.out' },
        0.824,
      )
    } else {
      track.fromTo(
        title,
        { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, duration: 0.46, ease: 'power2.out' },
        0.16,
      )
    }
    return () => track.kill()
  }, [flavor])
  useLayoutEffect(() => {
    if (chapter !== 2) motion.current?.progress(1)
  }, [chapter])
  return (
    <div className="presentation" ref={bind('display')}>
      <div className="rail" ref={rail}>
        {flavours.map((_, index) => (
          <div key={index}>
            <CookiePhoto index={index} />
          </div>
        ))}
      </div>
    </div>
  )
}
