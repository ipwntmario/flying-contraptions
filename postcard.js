import qrcode from 'qrcode-generator'
import { properties } from './physics.js'
import { shareURL } from './build-code.js'

// Print a landscape ticket with a detachable-looking QR stub.
export function postcard(canvas, build, model, code) {
  const c = canvas.getContext('2d')
  const ink = '#162f40',
    cream = '#fff2d3',
    gold = '#ffc455'
  const rect = (color, ...args) => {
    c.fillStyle = color
    c.fillRect(...args)
  }
  const label = (text, x, y, size, color, width, mono = false) => {
    c.fillStyle = color
    c.font = mono
      ? '500 ' + size + 'px "IBM Plex Mono", monospace'
      : '700 ' + size + 'px "Barlow Condensed", sans-serif'
    c.fillText(text, x, y, width)
  }
  const shape = (color, path) => {
    c.fillStyle = color
    c.fill(new Path2D(path))
  }
  const sky = c.createLinearGradient(0, 25, 0, 620)
  sky.addColorStop(0, '#4096ba')
  sky.addColorStop(0.66, '#bce1db')
  sky.addColorStop(1, cream)
  rect(cream, 0, 0, 1440, 850)
  rect(sky, 22, 22, 960, 600)
  c.save()
  c.beginPath()
  c.rect(22, 22, 960, 600)
  c.clip()
  c.fillStyle = '#ffe7a2'
  c.beginPath()
  c.arc(842, 148, 80, 0, 2 * Math.PI)
  c.fill()
  for (const [x, y, k] of [
    [-70, 200, 1.15],
    [638, 245, 0.85],
    [34, 407, 0.65],
    [758, 439, 1.25],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    shape('#fff8e4dd', 'M0 0 Q14 -23 62 -21 Q86 -76 142 -54 Q192 -144 250 -52 Q307 -71 334 -18 L455 0 Z')
    c.restore()
  }
  shape('#91bab7', 'M0 464 L97 388 151 431 236 369 386 508 598 435 666 469 847 343 999 480 V630 H0Z')
  shape(
    '#fff3d9',
    'M172 419 L236 369 301 429 234 396 216 414 215 400Z M741 417 L847 343 934 418 854 379 822 394 839 370Z',
  )
  shape('#619798', 'M0 424 L183 508 363 461 493 525 780 459 999 508 V630 H0Z')
  shape('#356974', 'M0 481 Q493 641 1000 439 V630 H0Z')
  for (let i = 0; i < 92; i++) {
    const x = i * 11,
      y = 548 + 42 * Math.sin(i / 23) - i * 0.58,
      h = 16 + 35 * (1 + Math.sin(i * 29.8))
    shape('#244f5b', 'M' + x + ' ' + y + ' l-23 ' + h + ' h46 Z')
  }
  shape('#244f5b', 'M0 577 Q440 680 1000 484 V640 H0Z')
  c.shadowColor = '#13374a40'
  c.shadowBlur = 18
  c.shadowOffsetY = 13
  c.drawImage(model, 22, 22, 960, 600)
  c.restore()

  rect(ink, 22, 622, 1396, 206)
  rect(gold, 22, 622, 1396, 7)
  label(build.name, 64, 748, 104, cream, 1300)
  const { mass, area } = properties(build.parts)
  const n = build.parts.length
  label(
    n +
      (n === 1 ? ' PART' : ' PARTS') +
      '   /   ' +
      mass +
      ' KG   /   ' +
      area.toFixed(1) +
      ' M² WING AREA',
    68,
    798,
    26,
    gold,
    1298,
    true,
  )

  for (let y = 36; y < 617; y += 24) rect('#b89f77', 997, y, 3, 12)
  c.textAlign = 'center'
  const x = 1210
  c.save()
  c.translate(x - 69, 42)
  c.scale(1.64, 1.64)
  const wing = 'M0 9H27L23 15H6ZM7 18H23L22 24H13ZM15 27H22L25 33H20Z'
  shape(ink, wing)
  c.save()
  c.translate(84, 0)
  c.scale(-1, 1)
  shape(ink, wing)
  c.restore()
  c.strokeStyle = ink
  c.lineWidth = 2.6
  c.beginPath()
  c.arc(42, 23, 16.7, 0, 2 * Math.PI)
  c.stroke()
  c.translate(42, 23)
  c.rotate(0.63)
  c.translate(-42, -23)
  shape(ink, 'M41 21Q32 6 42 10Q46 12 43 23Q52 40 42 36Q38 34 41 21')
  c.restore()
  label('FLYING CONTRAPTIONS', x, 161, 42, ink, 360)
  const url = shareURL + code
  const scannable = url.length <= 2300
  const qr = qrcode(0, 'M')
  qr.addData(scannable ? url : shareURL.split('#')[0], 'Byte')
  qr.make()
  const nCells = qr.getModuleCount()
  const step = Math.floor(370 / (nCells + 8))
  const half = Math.floor((nCells * step) / 2)
  rect('#fff', 1025, 178, 370, 370)
  for (let row = 0; row < nCells; row++)
    for (let col = 0; col < nCells; col++)
      if (qr.isDark(row, col)) rect(ink, x - half + col * step, 363 - half + row * step, step, step)
  label(scannable ? 'SCAN TO IMPORT' : 'SCAN TO PLAY', x, 593, 30, ink, 354, true)
  return scannable
}
