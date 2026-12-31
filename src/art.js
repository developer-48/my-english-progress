const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
export const brand = `<svg viewBox="0 0 46 46" width="43" height="43" aria-hidden="true">
<defs><linearGradient id="lg" x2=".8" y2="1"><stop stop-color="#6396ff"/><stop offset="1" stop-color="#344cf0"/></linearGradient></defs>
<path fill="url(#lg)" d="M22 2C8 2 2 9 2 21c0 6 2 11 7 15l-1 6q0 3 3 2l8-4q25 2 25-19C44 8 36 2 22 2Z"/>
<path stroke="white" stroke-width="4" stroke-linecap="round" d="M13 20v4m7-11v17m7-14v11m7-8v4"/></svg>`
// Day and night share the same buildings. Window light, sky and reflections follow the theme.
export function london(small = false) {
  const sky = small ? 'mini' : 'hero'
  const paint = (s) => 'url(#' + sky + s + ')'
  const grad = (s, colors, x = 0) =>
    `<linearGradient id="${sky + s}" x2="${x}" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const tree = (x, y, k, color) =>
    `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0c-46 5-59-35-32-53-4-15 9-44 32-44s36 25 32 44c27 18 14 58-32 53" fill="${color}"/><path d="M0 20V-61m0 40-15-15M0-34l12-12" fill="none" stroke="#154f77" stroke-width="4" stroke-linecap="round"/></g>`
  const cloud = (x, y, k) =>
    `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0q1-16 20-16c4-26 41-30 47-4q18-8 22 8Q104-14 106 0" fill="var(--cloud)"/>`
  const lamp = (x, y, k) =>
    `<g transform="translate(${x} ${y}) scale(${k})" fill="#21375b"><rect x="-3" y="-96" width="6" height="96" rx="3"/><rect x="-6" y="-31" width="12" height="31" rx="5"/><path d="M-9-120H9L6-94H-6Z" fill="#ffe59e" stroke="#21375b" stroke-width="4"/><path d="M-14-120q14-24 28 0zm12-12v-6h4v6"/><rect x="-11" y="-93" width="22" height="4" rx="2"/></g>`
  return `<svg class="london" viewBox="0 0 620 485" fill="none" aria-hidden="true">
 <defs>
 ${grad('sky', ['var(--sky1)', 'var(--sky2)', 'var(--sky3)'])}
 ${grad('water', ['var(--water1)', 'var(--water2)'])}
 ${grad('red', ['#ff7862', '#f73137', '#d61636'], 0.26)}
 ${grad('glass', ['#1a2d54', '#334d75', '#627b9a'], 0.54)}
 ${grad('gold', ['#ffe08c', '#ec9950'], 0.7)}
 ${grad('leaf', ['#2fc4a5', '#157691'], 0.8)}
 ${grad('road', ['#7e94be', '#485f8d'], 0.2)}
 <clipPath id="${sky}cut"><path d="M67 298C7 217 98 133 152 122C209 14 399-6 472 97C562 114 594 199 552 287Q642 431 328 459Q-11 466 67 298"/></clipPath>
 </defs>
 <g clip-path="${paint('cut')}">
 <path fill="${paint('sky')}" d="M0 0H620V480H0z"/>
 <g class="daylight"><circle cx="345" cy="145" r="61" fill="#fff3ba" opacity=".37"/><circle cx="345" cy="145" r="46" fill="#ffe282"/><circle cx="345" cy="145" r="38" fill="#ffdb6c"/></g>
 <g class="night"><path d="M348 93a43 43 0 1 0 39 61q-57 8-39-61" fill="#fff0b0"/>
 ${repeat(30, (i) => `<circle cx="${((257 * i) % 540) + 50}" cy="${((i * 43) % 182) + 35}" r="${(i % 3) * 0.55 + 1}" fill="white" opacity=".8"/>`)}</g>
 ${cloud(266, 183, 0.8)}${cloud(95, 209, 1.1)}${cloud(450, 165, 1.2)}
 <g fill="var(--city)">${repeat(24, (i) => `<rect x="${25 * i}" y="${238 + Math.cos(i * 4.8) * 20}" width="${24 + (i % 5) * 3}" height="100"/>`)}
 <path d="M246 299 270 170l9 129m17 0q8-179 39 0M78 256v-36h6v36"/></g>
 <g stroke="var(--wheel)" transform="translate(168 269)">
 ${repeat(16, (i) => `<path d="M0 0V-90" transform="rotate(${i * 22.5})" opacity=".66"/>`)}
 <circle r="88" stroke-width="4"/><circle r="82" stroke-width="1.7"/>
 ${repeat(16, (i) => `<rect x="-6" y="-95" rx="4" width="12" height="8" fill="var(--wheel)" transform="rotate(${i * 22.5})"/>`)}
 <path d="M-28 60 0 0l32 60" stroke-width="7"/><circle r="7" fill="var(--wheel)"/></g>
 <g fill="var(--houses)">${repeat(16, (i) => `<path d="M${26 * i} 323v-${46 + (i % 4) * 4}l13-14 13 14v65"/>`)}</g>
 <g transform="translate(295 260)">
 <path fill="#c47b53" d="M0 3h235v69H0z"/><path fill="#ffba68" d="M0 10h235v5H0zM0 53h235v7H0z"/>
 ${repeat(20, (i) => `<rect x="${i * 12}" y="22" width="6" height="26" fill="var(--window)" rx="3"/><path d="M${i * 12 - 3} 5v-15l6-12 6 12V5" fill="#e69a54"/>`)}
 </g>
 </g><g transform="translate(425 0)">
 <path fill="#bd7745" d="M-30 310V132L0 68l39 65v180z"/>
 <path fill="${paint('gold')}" d="M-30 317V135h53v182z"/>
 <path fill="#ffcb64" d="M0 95V28" stroke="#ad7142" stroke-width="3"/><circle cx="0" cy="41" r="4" fill="#ffc564"/>
 <path d="M-21 115 0 45l27 70" fill="#2a4d75"/><path d="M0 45 9 115h18" fill="#1e355c"/>
 <path d="M-22 115h49v18h-49" fill="#f3a955"/><path d="M-29 122H33l9 33H-36Z" fill="#284c75"/>
 <path d="M24 122h9l9 33H24Z" fill="#132f54"/><path d="M-36 154h78v6h-78M-33 213h72v7h-72" fill="#ffca63"/>
 ${repeat(5, (i) => `<path d="M${-23 + i * 10} 227v80" stroke="#925647" stroke-width="4"/><rect x="${-23 + i * 10}" y="109" width="5" height="10" rx="2" fill="#ffd46a"/>`)}
 <g transform="translate(-3 186)">
 <circle r="24" fill="#253b5b"/><circle r="20" fill="#fff2bb"/>
 ${repeat(12, (i) => `<path transform="rotate(${i * 30})" d="M0-16v3" stroke="#976647" stroke-width="2"/>`)}
 <path d="M-9-7 0 0l6-11" stroke="#253b5b" stroke-width="3" stroke-linecap="round"/></g>
 <path d="M-36 139v-38l5-12 4 12v26m54 2v-28l5-12 5 12v38" fill="#e9a559"/>
 </g>
 <g clip-path="${paint('cut')}"><path fill="${paint('water')}" d="M0 305h620v180H0z"/>
 ${repeat(45, (i) => `<rect x="${((352 * i) % 540) + 9}" y="${((i * 33) % 120) + 309}" width="${14 + (i % 6) * 7}" height="${(i % 4) + 1}" rx="2" fill="${i % 3 ? '#edfaff' : '#ffd585'}" opacity=".46"/>`)}
 ${tree(510, 310, 0.73, paint('leaf'))}${tree(560, 305, 1.1, '#237492')}${tree(94, 321, 1.03, paint('leaf'))}
 </g>
 ${tree(541, 338, 0.76, paint('leaf'))}${tree(66, 345, 0.72, '#319c97')}
 <path d="M51 372Q240 356 554 331L522 407Q488 404 475 426Q450 437 417 443Q384 402 313 456Q279 457 242 455Q202 415 149 444Q128 440 111 434Z" fill="#334870"/>
 <path d="M56 373Q232 362 560 333L535 372Q217 432 107 423Z" fill="${paint('road')}"/>
 <path d="M57 371Q254 369 565 331L566 343Q357 375 56 380" fill="#a5bbd5"/>
 <path d="M64 388Q250 382 561 351" stroke="#e9efff" stroke-width="4" stroke-dasharray="31 20"/>
 ${lamp(516, 345, 0.98)}${lamp(94, 373, 0.68)}
 <path d="M52 401Q357 413 574 354" stroke="#33466a" stroke-width="16" stroke-linecap="round"/>
 <path d="M52 396Q357 408 574 349" stroke="#bccde2" stroke-width="6" stroke-linecap="round"/>
 <ellipse cx="300" cy="384" rx="151" ry="12" fill="#112648" opacity=".36" transform="rotate(-4 300 384)"/>
 <g transform="translate(142 221) rotate(-4 144 81)">
 <path d="M20 156V30Q20 4 42 3L218 0Q244 0 263 18L282 36Q291 43 291 65V157Z" fill="#b01d3c"/>
 <path d="M9 151V21Q9 0 33 0H217Q234 0 240 14L246 158H21Q9 158 9 151" fill="${paint('red')}"/>
 <path d="M12 24Q10 1 35 1h180q19 0 23 14L224 9H37Q20 9 12 24" fill="#ff9482"/>
 <g fill="${paint('glass')}">${repeat(5, (i) => `<rect x="${21 + i * 36}" y="22" width="30" height="43" rx="5"/><path d="M${24 + i * 36} 60V29Q${24 + i * 36} 25 ${30 + i * 36} 25h17Z" fill="#c3e8fa" opacity=".38"/><path d="M${24 + i * 36} 58v-7q3-4 9-3t9 5v5" fill="#1d335b" opacity=".75"/>`)}
 ${repeat(4, (i) => `<rect x="${20 + i * 37}" y="92" width="31" height="31" rx="4"/><path d="M${23 + i * 37} 118V96h18Z" fill="#bdd8ea" opacity=".36"/>`)}
 <rect x="169" y="91" width="33" height="61" rx="3"/>
 </g>
 <path d="M185 92v60" stroke="#f14e43" stroke-width="3"/>
 <path d="M14 78H208" stroke="#ffdda1" stroke-width="11"/>
 <path d="M210 155V26q0-12 14-12h34q32 1 32 38v101q0 8-9 8h-62q-9 0-9-6" fill="${paint('red')}"/>
 <rect x="216" y="26" width="67" height="42" rx="8" fill="${paint('glass')}"/>
 <path d="M220 61V36q0-6 6-6h28l-29 31z" fill="#a5d7ed" opacity=".56"/>
 <rect x="218" y="72" width="64" height="15" rx="4" fill="#182845"/>
 <text x="250" y="83" text-anchor="middle" fill="#ffefc5" font-size="10" font-family="Arial" font-weight="800" letter-spacing="1">LONDON</text>
 <rect x="217" y="91" width="66" height="36" rx="5" fill="${paint('glass')}"/>
 <path d="M222 95h26l-24 28h-2Z" fill="#baddef" opacity=".47"/>
 <path d="M249 92v36" stroke="#e63537" stroke-width="3"/>
 <rect x="205" y="150" width="90" height="10" rx="4" fill="#24334b"/>
 <rect x="234" y="150" width="32" height="7" rx="2" fill="#ffc64c"/>
 <circle cx="220" cy="140" r="6" fill="#fff2bd"/><circle cx="280" cy="140" r="6" fill="#fff2bd"/>
 <rect x="240" y="134" width="21" height="10" rx="2" fill="#a62138"/>
 ${[54, 151, 257].map((x, i) => `<g transform="translate(${x} 155) scale(${i === 2 ? 0.8 : 1} 1)"><circle r="22" fill="#182649"/><circle r="13" fill="#c2d3e2"/><circle r="7" fill="#405273"/></g>`).join('')}
 <path d="M211 93h-7v14m83-14h8v14" stroke="#24304b" stroke-width="5" stroke-linecap="round"/>
 </g>
 ${
   small
     ? ''
     : `<g transform="translate(104 66) rotate(-8 80 38)">
 <path d="M32 0h116a32 32 0 0 1 32 32v14a32 32 0 0 1-32 32h-12l7 20-37-20H32A32 32 0 0 1 0 46V32A32 32 0 0 1 32 0" fill="#455df5"/>
 <text x="90" y="54" text-anchor="middle" fill="white" font-size="44" font-weight="800" letter-spacing="-2">Hello!</text>
 <path d="M-15 22l-14-5M-5 5l-10-12m27-1-3-13" stroke="#5d86ff" stroke-width="6" stroke-linecap="round"/></g>`
 }
 <g fill="none" stroke="var(--bird)" stroke-width="3.2" stroke-linecap="round"><path d="M276 205q9-2 12 6 1-9 9-11M483 104q8-2 11 4 3-10 12-10M498 121q6-2 10 5 2-8 11-8"/></g>
 </svg>`
}
