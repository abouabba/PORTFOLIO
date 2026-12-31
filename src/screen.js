import { sig } from './signals.js'

const W = 720, H = 886
const LABELS = ['React', 'Spring', 'Postgres', 'Docker', 'C / C++']

// The top layer is a live screen: it names the open layer, and its rim lights up where the pointer is heading.
export function createScreen() {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const c = canvas.getContext('2d')
  const cx = W / 2, cy = H / 2

  // Distance from the centre to the rounded rim, so the ticks follow the slab and not a circle
  const rim = (a) => {
    const n = 4.2
    return (Math.abs(Math.cos(a) / (cx - 44)) ** n + Math.abs(Math.sin(a) / (cy - 44)) ** n) ** (-1 / n)
  }

  function draw(t, f, active) {
    c.fillStyle = '#080504'
    c.fillRect(0, 0, W, H)
    const since = t - sig.turnAt, spread = 0.35 + 0.6 * Math.min(1, sig.speed / 1.6)
    const heading = sig.heading + 0.62 // the slab is turned, the light should still match the pointer
    c.lineCap = 'round'
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2
      const off = Math.abs(Math.atan2(Math.sin(a - heading), Math.cos(a - heading)))
      const wave = since < 500 ? Math.max(0, 1 - Math.abs(off - since / 130) / 0.4) : 0
      const g = Math.min(1, Math.max(0, 1 - off / spread) + wave), r = rim(a), len = 16 + g * 46
      c.strokeStyle = g > 0.05 ? f.field : '#5a4e45'
      c.lineWidth = 6 + g * 6
      c.beginPath()
      c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      c.lineTo(cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len))
      c.stroke()
    }
    const type = (size) => `800 ${size}px "Anybody Variable", sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = f.field
    c.font = type(130)
    c.font = type(130 * Math.min(1, 480 / c.measureText(LABELS[active]).width))
    c.fillText(LABELS[active], cx, H - 210)
  }
  return { canvas, draw }
}
