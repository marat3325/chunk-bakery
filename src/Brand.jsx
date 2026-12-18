import React from 'react'

export function Word({ className }) {
  return (
    <svg viewBox="0 0 582 126" fill="currentColor" className={className} aria-hidden="true">
      <path d="M114 55H69C68 41 66 35 58 35C48 35 47 46 47 63S48 91 58 91C66 91 68 85 69 71H114C112 105 94 125 57 125 20 125 1 103 1 63S21 1 58 1C93 1 112 20 114 55Z" />
      <path d="M117 4H162V45H181V4H226V122H181V80H162V122H117Z" />
      <path d="M230 4H275V78Q275 90 285 90T295 78V4H340V77Q340 125 285 125T230 77Z" />
      <path d="M344 4H387L413 57L411 4H453V122H411L384 70L386 122H344Z" />
      <path d="M457 4H501V47L523 4H571L537 59L573 122H523L504 84L501 89V122H457Z" />
    </svg>
  )
}
export function Logo() {
  return (
    <svg viewBox="0 0 74 68" fill="currentColor" aria-hidden="true">
      <g transform="rotate(-14 35 35)">
        <path d="M40 5C36 13 42 20 49 19C46 26 55 32 62 29C68 50 50 67 29 64C10 62-1 42 6 23C12 9 26 2 40 5Z" />
        <g className="ink">
          <g className="eyes">
            <ellipse cx="25" cy="28" rx="3.4" ry="7.3" />
            <ellipse cx="38" cy="28" rx="3.4" ry="7.3" />
          </g>
          <path d="M16 38Q31 49 50 37C47 55 23 60 16 38Z" />
          <path
            fill="none"
            stroke="var(--ink)"
            strokeLinecap="round"
            strokeWidth="2.3"
            d="M14 41Q14 37 19 36M47 35Q52 35 53 40"
          />
          <circle cx="14" cy="27" r="2.2" />
          <path d="m24 14 5-2 2 4-4 2zm28 33 4-4 2 5-4 3zm-30 6 5 3-3 3-4-3z" />
        </g>
        <path d="M24 48C27 45 34 44 36 49Q31 52 24 48Z" />
        <path d="m51 5 6 2-2 6-6-2zM61 19l4-5 5 4-4 5Z" />
      </g>
    </svg>
  )
}
const points = Array.from({ length: 48 }, (_, i) => {
  const r = i % 2 ? 69 : 75
  const a = (i * Math.PI) / 24
  return [76 + Math.cos(a) * r, 76 + Math.sin(a) * r].join(' ')
}).join(' ')
export function Stamp() {
  return (
    <svg aria-hidden="true" className="seal" viewBox="0 0 152 152">
      <polygon points={points} fill="var(--orange)" />
      <path id="sealTop" d="M26 76a50 50 0 0 1 100 0" fill="none" />
      <path id="sealBase" d="M16 76a60 60 0 0 0 120 0" fill="none" />
      <g
        fill="currentColor"
        textAnchor="middle"
        fontSize="13.7"
        fontWeight="900"
        letterSpacing="1.15"
      >
        <text>
          <textPath href="#sealTop" startOffset="50%">
            FRESHLY BAKED
          </textPath>
        </text>
        <text>
          <textPath href="#sealBase" startOffset="50%">
            CHUNK COOKIES
          </textPath>
        </text>
      </g>
      <g
        stroke="currentColor"
        strokeWidth="3.8"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M43 78C45 115 102 119 109 77M39 81L47 76M105 75L113 79" />
      </g>
      <g fill="currentColor">
        <ellipse cx="65" cy="65" rx="5" ry="14" />
        <ellipse cx="88" cy="65" rx="5" ry="14" />
        <path d="M21 70l2 5 5 1-5 2-2 5-2-5-5-2 5-1zm110 0 2 5 5 1-5 2-2 5-2-5-5-2 5-1z" />
      </g>
    </svg>
  )
}
export function Markup() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 140 136"
      className="note"
      stroke="currentColor"
      strokeWidth="3.1"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(-10 60 36)">
        <path d="M11 25 24 16Q17 42 17 51M34 23C48 5 63 17 48 33L30 50Q39 46 55 47M75 18C63 13 51 55 68 49C81 45 88 11 73 18M92 47L99 26 116 26" />
        <path strokeWidth="2.5" d="M13 62Q55 54 104 58" />
      </g>
      <path strokeWidth="2.5" d="M35 83C65 108 98 69 126 121M99 112 127 123 132 96" />
    </svg>
  )
}
export function Icon({ name, size = 22 }) {
  const paths = {
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    bag: 'M4 7h16l1 14H3L4 7Zm4 2V6a4 4 0 1 1 8 0v3',
    close: 'm5 5 14 14M5 19 19 5',
    plus: 'M5 12h14M12 5v14',
    minus: 'M5 12h14',
    menu: 'M2 9H22M2 15H22',
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      strokeWidth="1.8"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
