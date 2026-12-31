import { sig, calm } from './signals.js'

export const FACE_W = 720, FACE_H = 886
const LABELS = ['React', 'Spring', 'Postgres', 'Docker', 'C / C++']
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Casablanca' })
const mix = (a, b, t) => a + (b - a) * t

// The watch face. It has eyes, and a rim of ticks that lights up where the pointer is heading.
export function createFace() {
  const canvas = document.createElement('canvas')
  canvas.width = FACE_W; canvas.height = FACE_H
  const c = canvas.getContext('2d')
  const e = { lx: 0, ly: 0, open: 1, nextBlink: 2500, blinkAt: -1e9 }
  const cx = FACE_W / 2, cy = FACE_H / 2

  // Distance from the centre to the rounded rim, so the ticks follow the case and not a circle
  const rim = (a) => {
    const n = 4.2
    return (Math.abs(Math.cos(a) / (cx - 44)) ** n + Math.abs(Math.sin(a) / (cy - 44)) ** n) ** (-1 / n)
  }

  function draw(t, f, st, at) {
    c.fillStyle = '#080504'
    c.fillRect(0, 0, FACE_W, FACE_H)
    const idle = t - sig.lastMove > 6000 && t - sig.keyAt > 2500
    const since = t - sig.turnAt
    const dizzy = !calm && t - sig.shakeAt < 1400

    // Rim
    const energy = Math.min(1, sig.speed / 1.6)
    c.lineCap = 'round'
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2
      const off = Math.abs(Math.atan2(Math.sin(a - sig.heading), Math.cos(a - sig.heading)))
      const glow = Math.max(0, 1 - off / mix(0.35, 0.95, energy)) * (idle ? 0 : 1)
      const wave = Math.max(0, 1 - Math.abs(off - since / 130) / 0.4) * (since < 500 ? 1 : 0)
      const g = Math.min(1, glow + wave), r = rim(a), len = 16 + g * 46
      c.strokeStyle = g > 0.05 ? f.field : '#4a4038'
      c.lineWidth = 6 + g * 6
      c.beginPath()
      c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r)
      c.lineTo(cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len))
      c.stroke()
    }

    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const type = (size, w = 700) => `${w} ${size}px "Anybody Variable", sans-serif`

    if (st.explode > 0.5) {
      c.fillStyle = f.field
      const label = LABELS[st.active] || ''
      c.font = type(120, 800)
      const k = Math.min(1, 470 / c.measureText(label).width)
      c.font = type(120 * k, 800)
      c.fillText(label, cx, cy)
      return
    }

    // Eyes
    const dx = sig.x - (0.5 + at.x) * innerWidth, dy = sig.y - (0.5 + at.y) * innerHeight
    const dist = Math.hypot(dx, dy) || 1, pull = Math.min(1, dist / 260)
    const k = calm ? 1 : 0.22
    e.lx += ((dx / dist) * pull * 92 - e.lx) * k
    e.ly += ((dy / dist) * pull * 110 - e.ly) * k
    if (t > e.nextBlink) { e.blinkAt = t; e.nextBlink = t + 1800 + Math.random() * 3800 }
    const blink = !calm && t - e.blinkAt < 130 ? 0.08 : 1
    const surprise = since < 260 ? 1.18 : 1
    const press = t - sig.pressAt < 160 ? 0.25 : 1
    e.open += ((idle ? 0.12 : 1) * blink * surprise * press - e.open) * 0.45
    const typed = t - sig.keyAt < 900
    const eyeY = cy - 40
    c.fillStyle = f.field
    if (typed) {
      c.font = type(400, 900)
      c.fillText(sig.key, cx, eyeY + 20)
    } else {
      for (const side of [-1, 1]) {
        const x = cx + side * 104 + e.lx, y = eyeY + e.ly
        // The eye on the far side gets narrower, as on a turned head
        const w = 104 * (1 + side * (e.lx / 92) * 0.16), h = Math.max(16, 216 * e.open)
        c.save()
        c.translate(x, y)
        if (dizzy) {
          c.rotate(t * 0.012 * side)
          c.strokeStyle = f.field; c.lineWidth = 20; c.beginPath()
          for (let q = 0; q < 26; q++) c.lineTo(Math.cos(q * 0.5) * q * 3.2, Math.sin(q * 0.5) * q * 3.2)
          c.stroke()
        } else {
          c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) / 2); c.fill()
        }
        c.restore()
      }
    }

    c.fillStyle = '#fff6ec'
    c.font = type(58, 600)
    const word = dizzy ? 'dizzy' : idle || !sig.turns || Math.abs(e.ly) > 200 ? clock.format(new Date()) : since < 1600 ? sig.dir : clock.format(new Date())
    c.fillText(word, cx, FACE_H - 168)
  }
  return { canvas, draw }
}
