import { calm, sig } from './signals.js'
import { current } from './finish.js'

const W = 1440, H = 900, SPLIT = 800
const MONO = '"SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace'

// The laptop screen. On the left a stylesheet whose values are the visitor's own pointer,
// on the right the page that this stylesheet draws.
export function createEditor() {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const c = canvas.getContext('2d')
  const trail = []
  let changed = {}, last = {}

  function draw(t, f) {
    c.fillStyle = '#100c0a'; c.fillRect(0, 0, W, H)

    const x = Math.round(sig.x), y = Math.round(sig.y)
    const values = {
      left: `${x}px`, top: `${y}px`, heading: sig.dir, speed: sig.speed.toFixed(1),
      turns: String(sig.turns), key: sig.key ? `"${sig.key}"` : 'none', finish: current.name,
    }
    for (const k in values) if (values[k] !== last[k]) changed[k] = t
    last = values

    // Code
    c.font = `600 37px ${MONO}`; c.textAlign = 'left'; c.textBaseline = 'middle'
    const line = 74, x0 = 124, y0 = 128
    const rows = [['.visitor {'], ...Object.entries(values), ['}']]
    rows.forEach(([k, v], i) => {
      const ly = y0 + i * line
      c.fillStyle = '#6b5d52'; c.textAlign = 'right'; c.fillText(i + 1, 80, ly); c.textAlign = 'left'
      if (v === undefined) { c.fillStyle = f.pale; c.fillText(k, x0, ly); return }
      const hot = Math.max(0, 1 - (t - (changed[k] ?? -1e9)) / 500)
      const label = `  ${k}: `, lx = x0 + c.measureText(label).width, w = c.measureText(v).width
      if (hot) { c.globalAlpha = hot * 0.3; c.fillStyle = f.field; c.beginPath(); c.roundRect(lx - 10, ly - 29, w + 20, 56, 12); c.fill(); c.globalAlpha = 1 }
      c.fillStyle = '#c9b9ab'; c.fillText(label, x0, ly)
      c.fillStyle = f.field; c.fillText(v, lx, ly)
      c.fillStyle = '#c9b9ab'; c.fillText(';', lx + w, ly)
    })
    if (calm || t % 1000 < 550) { c.fillStyle = f.pale; c.fillRect(x0 + 34, y0 + (rows.length - 1) * line - 24, 5, 48) }

    // Page
    c.fillStyle = f.field; c.beginPath(); c.roundRect(SPLIT, 36, W - SPLIT - 36, H - 72, 30); c.fill()
    c.save(); c.clip()
    const pw = W - SPLIT - 36, ph = H - 72
    const px = SPLIT + (sig.x / innerWidth) * pw, py = 36 + (sig.y / innerHeight) * ph
    c.strokeStyle = f.ink; c.globalAlpha = 0.16; c.lineWidth = 3
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(SPLIT + (pw * i) / 6, 36); c.lineTo(SPLIT + (pw * i) / 6, H - 36); c.stroke() }
    for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(SPLIT, 36 + (ph * i) / 8); c.lineTo(W - 36, 36 + (ph * i) / 8); c.stroke() }
    c.globalAlpha = 1
    c.beginPath(); c.moveTo(px, 36); c.lineTo(px, H - 36); c.moveTo(SPLIT, py); c.lineTo(W - 36, py); c.stroke()

    // The box that is being styled leaves frames behind it
    trail.unshift([px, py]); trail.length = Math.min(trail.length, 22)
    for (let i = trail.length - 1; i > 0; i -= 3) {
      c.globalAlpha = 0.6 * (1 - i / 22); c.lineWidth = 5; c.strokeStyle = f.ink
      c.beginPath(); c.roundRect(trail[i][0] - 62, trail[i][1] - 62, 124, 124, 26); c.stroke()
    }
    c.globalAlpha = 1
    const pop = 1 + 0.35 * Math.max(0, 1 - (t - sig.turnAt) / 260)
    c.translate(px, py); c.scale(pop, pop)
    c.fillStyle = f.ink; c.beginPath(); c.roundRect(-62, -62, 124, 124, 26); c.fill()
    c.rotate(sig.heading)
    c.strokeStyle = f.pale; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'
    c.beginPath(); c.moveTo(-28, 0); c.lineTo(28, 0); c.moveTo(6, -24); c.lineTo(30, 0); c.lineTo(6, 24); c.stroke()
    c.restore()
  }
  return { canvas, draw }
}
