import { sig } from './signals.js'
import { LAYERS } from './data.js'

const W = 1024, ROW = 212
const UNITS = LAYERS.map((l) => l.name) // the same words as the headings next to the rack
const COLS = 15, ROWS = 7

// The fronts of the five servers, drawn on one canvas. Each has a name, status lights and a
// matrix of LEDs. The matrix shows an arrow that points where the pointer is heading.
export function createPanel() {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = ROW * UNITS.length
  const c = canvas.getContext('2d')

  function draw(t, f, active) {
    const since = t - sig.turnAt
    const hx = Math.cos(sig.heading), hy = Math.sin(sig.heading)
    UNITS.forEach((name, u) => {
      const y0 = u * ROW, on = u === active
      c.fillStyle = on ? f.field : '#15110e'
      c.fillRect(0, y0, W, ROW)
      c.fillStyle = on ? f.ink : f.pale
      c.textBaseline = 'middle'
      c.font = '760 92px "Anybody Variable", sans-serif'
      c.font = `760 ${92 * Math.min(1, 520 / c.measureText(name).width)}px "Anybody Variable", sans-serif`
      c.fillText(name, 74, y0 + ROW / 2 + 4)

      // Status lights blink at their own pace, like disk and network activity
      for (let i = 0; i < 3; i++) {
        const busy = Math.sin(t * (0.004 + i * 0.0031 + u * 0.0011) + u * 5 + i * 2) > 0.1
        c.fillStyle = busy ? (on ? f.ink : f.field) : on ? 'rgba(0,0,0,.18)' : '#3a312a'
        c.beginPath(); c.arc(650, y0 + 62 + i * 44, 10, 0, 7); c.fill()
      }

      // LED matrix: distance to an arrow head that travels in the heading
      const s = 19, x1 = W - 62 - COLS * s, y1 = y0 + (ROW - ROWS * s) / 2, run = ((t * 0.006 + u * 1.5) % 9) - 4.5
      for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
        const x = i - (COLS - 1) / 2, y = j - (ROWS - 1) / 2
        const along = x * hx + y * hy, side = Math.abs(-x * hy + y * hx)
        const arrow = Math.abs(((along + side - run + 45) % 9) - 4.5) < 0.75 && side < 3.4
        const flash = since < 260
        c.fillStyle = arrow || flash ? (on ? f.ink : f.field) : on ? 'rgba(0,0,0,.14)' : '#2b241f'
        c.beginPath(); c.arc(x1 + (i + 0.5) * s, y1 + (j + 0.5) * s, 6.6, 0, 7); c.fill()
      }
    })
  }
  return { canvas, draw, rows: UNITS.length }
}
