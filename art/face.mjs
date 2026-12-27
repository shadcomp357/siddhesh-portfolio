// Draws the guide's face: three frames side by side, eyes open, half closed and closed. node art/face.mjs
import sharp from 'sharp'
const HAIR = '#1d1a22', LINE = '#2a1b1d', SHADE = '#c98560', DEEP = '#a9643f'
const mirror = (s) => `${s}<g transform="translate(1000 0) scale(-1 1)">${s}</g>`

// One eye, on the viewer's left. The nose is towards the right.
const eye = (open) => {
  if (open === 0) return `<path d="M226 552 Q262 588 326 590 Q382 588 418 556 Q386 612 324 616 Q252 612 226 552Z" fill="${LINE}" stroke="${LINE}" stroke-width="6" stroke-linejoin="round"/><path d="M244 578 l-20 13 M268 594 l-14 17" stroke="${LINE}" stroke-width="8" stroke-linecap="round"/><path d="M270 508 Q328 490 384 512" stroke="${DEEP}" stroke-width="6" fill="none" stroke-linecap="round"/>`
  const k = open === 2 ? 0 : 38, id = `w${open}`
  return `
  <clipPath id="${id}"><path d="M240 ${520 + k * 0.6} Q262 ${470 + k} 330 ${462 + k} Q392 ${462 + k} 414 ${524 + k * 0.4} Q416 566 396 588 Q340 606 284 594 Q250 570 240 ${520 + k * 0.6}Z"/></clipPath>
  <g clip-path="url(#${id})">
    <rect x="210" y="430" width="230" height="200" fill="#fffefa"/>
    <ellipse cx="336" cy="530" rx="51" ry="66" fill="#2e1a16"/>
    <ellipse cx="336" cy="552" rx="42" ry="42" fill="#6d3b23"/>
    <path d="M296 562 Q336 540 376 562 Q366 594 336 595 Q306 594 296 562Z" fill="#c07a3c"/>
    <ellipse cx="336" cy="528" rx="23" ry="31" fill="#140b0c"/>
    <path d="M210 430 h230 v${86 + k} Q330 ${462 + k * 1.2} 210 ${530 + k * 0.6}Z" fill="#4a3558" opacity=".34"/>
    <ellipse cx="314" cy="${503 + k * 0.6}" rx="17" ry="21" fill="#fff"/><ellipse cx="361" cy="563" rx="8" ry="9.5" fill="#fff"/>
  </g>
  <path d="M214 ${536 + k * 0.4} L236 ${512 + k * 0.7} Q262 ${458 + k} 330 ${449 + k} Q398 ${448 + k} 424 ${528 + k * 0.5} L420 ${550 + k * 0.2} Q396 ${478 + k} 330 ${473 + k} Q276 ${476 + k} 254 ${528 + k * 0.5} L246 ${560 + k * 0.2} L240 ${534 + k * 0.5}Z" fill="${LINE}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M276 598 Q330 612 390 592" stroke="${LINE}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".75"/>
  <path d="M262 ${440 + k * 0.6} Q326 ${418 + k * 0.6} 392 ${440 + k * 0.6}" stroke="${DEEP}" stroke-width="6" fill="none" stroke-linecap="round"/>`
}
const brow = (drop) => `<path d="M204 ${396 + drop} Q256 ${334 + drop} 330 ${332 + drop} L426 ${360 + drop} Q434 ${388 + drop} 420 ${400 + drop} Q360 ${376 + drop} 312 ${374 + drop} Q256 ${374 + drop} 204 ${396 + drop}Z" fill="${HAIR}" stroke="${HAIR}" stroke-width="4" stroke-linejoin="round"/>`

const frame = (open, happy = false) => `
  <!-- shade from the hair -->
  <path d="M60 560 L108 520 Q130 380 200 322 L250 350 Q300 286 376 262 L420 300 Q520 250 620 262 L640 306 Q720 280 770 330 Q850 400 892 520 L940 560 L940 60 L60 60Z" fill="${SHADE}" opacity=".8"/>
  <!-- light stubble along the jaw -->
  <path d="M120 640 Q180 700 236 790 Q300 726 368 716 Q430 684 500 688 Q570 684 632 716 Q700 726 764 790 Q820 700 880 640 L880 1010 L120 1010Z" fill="#96604a" opacity=".17"/>
  ${mirror(eye(open) + brow(open === 0 ? 12 : 0))}
  <!-- nose -->
  <path d="M526 560 Q530 624 544 652 Q540 672 506 674 Q524 640 526 560Z" fill="${SHADE}"/>
  <path d="M478 668 Q490 680 506 676 Q528 680 542 664" stroke="${DEEP}" stroke-width="8" fill="none" stroke-linecap="round"/>
  <!-- mouth: a small friendly smile, or a wide open one -->
  ${happy ? `<path d="M400 768 Q500 798 600 760 Q590 842 502 848 Q412 842 400 768Z" fill="#8d3338" stroke="${LINE}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M414 777 Q500 801 587 770 Q584 786 578 793 Q500 812 423 798 Q416 789 414 777Z" fill="#fffdf8"/><path d="M448 836 Q500 806 554 833 Q530 847 502 848 Q470 846 448 836Z" fill="#ea8a7d"/><path d="M388 752 Q394 762 402 768 M610 744 Q606 754 598 761" stroke="${LINE}" stroke-width="8" stroke-linecap="round" fill="none"/>` : `<path d="M428 790 Q500 826 580 784 Q556 832 500 834 Q452 832 428 790Z" fill="#c9705c"/>
  <path d="M388 758 Q408 786 440 793 Q500 808 560 791 Q596 780 614 748" stroke="${LINE}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`}
  <!-- moustache, brushed out to both sides -->
  <path d="M490 726 Q452 714 418 730 Q380 748 364 782 L388 770 L390 782 Q424 756 492 750 Q498 740 490 726Z M510 726 Q548 714 582 730 Q620 748 636 782 L612 770 L610 782 Q576 756 508 750 Q502 740 510 726Z" fill="#33262b" stroke="#33262b" stroke-width="3" stroke-linejoin="round" opacity=".8"/>
  <!-- short chin beard -->
  <g transform="translate(0 ${happy ? 16 : 0})">  <path d="M474 850 Q500 842 526 850 L520 880 L556 892 L578 874 L596 892 L618 862 Q632 910 604 952 Q560 1000 500 1002 Q440 1000 396 952 Q368 910 382 862 L404 892 L422 874 L444 892 L480 880Z" fill="#33262b" stroke="#33262b" stroke-width="3" stroke-linejoin="round" opacity=".5"/></g>`

const svg = (body, w = 1000) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 1000" width="${w}" height="1000">${body}</svg>`
const row = (happy) => [2, 1, 0].map((o, i) => `<svg x="${i * 1000}" y="${happy ? 1000 : 0}" width="1000" height="1000" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="#e6a77c"/>${frame(o, happy).replaceAll('id="w', `id="w${happy}`).replaceAll('#w', `#w${happy}`)}</svg>`).join('')
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3000 2000" width="3000" height="2000">${row(false)}${row(true)}</svg>`)).resize(1920, 1280).png({ palette: true, colours: 160, compressionLevel: 9 }).toFile('public/media/face.png')
if (process.argv[2]) {
  const skin = (o) => `<rect width="1000" height="1100" fill="#dfe9f2"/><path d="M130 440 Q124 690 200 800 Q300 930 420 1000 Q500 1030 580 1000 Q700 930 800 800 Q876 690 870 440 Q860 60 500 60 Q140 60 130 440Z" fill="#e6a77c" stroke="${LINE}" stroke-width="9"/>${frame(o, o === 2)}
  ${mirror(`<path d="M192 452 Q330 430 456 456 Q474 470 466 520 Q456 640 330 640 Q206 640 188 530 Q176 462 192 452Z" fill="#fff" fill-opacity=".07" stroke="#15161c" stroke-width="15"/><path d="M192 480 L128 470" stroke="#15161c" stroke-width="18"/>`)}<path d="M468 496 Q500 480 532 496" stroke="#15161c" stroke-width="15" fill="none"/>`
  await sharp(Buffer.from(svg([2, 1, 0].map((o, i) => `<svg x="${i * 1000}" width="1000" height="1100" viewBox="0 0 1000 1100">${skin(o)}</svg>`).join(''), 3000).replace('0 0 3000 1000', '0 0 3000 1100').replace('height="1000"', 'height="1100"'))).resize(1800).png().toFile(process.argv[2])
}
