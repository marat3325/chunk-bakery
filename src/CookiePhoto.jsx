import React from 'react'
import classic from './assets/web/cookie.webp'
import pistachio from './assets/web/pistachio.webp'
import double from './assets/web/double.webp'
import classicPreview from './assets/web/cookie-small.webp?inline'
import pistachioPreview from './assets/web/pistachio-small.webp?inline'
import doublePreview from './assets/web/double-small.webp?inline'

// Every flavour travels with the UI. The conveyor can start even when
// a high-resolution request is slow or has failed entirely.
export const previews = [classicPreview, pistachioPreview, doublePreview]
const originals = [classic, pistachio, double]

async function reveal(event) {
  const img = event.currentTarget
  try {
    await img.decode()
    img.dataset.ready = ''
  } catch {
    // Leave the inline picture in place if decoding fails.
  }
}

export function CookiePhoto({ index, bind }) {
  return (
    <>
      <img src={previews[index]} ref={bind?.('cookie')} alt="" draggable="false" />
      <img
        className="fullPhoto"
        ref={bind?.('face')}
        src={originals[index]}
        fetchPriority={index === 0 ? 'high' : 'auto'}
        decoding="async"
        onLoad={reveal}
        draggable="false"
        alt=""
      />
    </>
  )
}
