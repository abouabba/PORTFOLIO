import { useEffect, useRef } from 'react'
import { calm, on, onFrame, sig } from './signals.js'
import { FINISHES, current } from './finish.js'

// Every sharp turn throws a fan of strokes in the new direction, anywhere on the page.
export default function Wake() {
  const ref = useRef()
  useEffect(() => {
    if (calm) return
    const el = ref.current, c = el.getContext('2d')
    let bursts = [], dirty = false
    const size = () => {
      const r = Math.min(2, devicePixelRatio)
      el.width = innerWidth * r; el.height = innerHeight * r
      c.setTransform(r, 0, 0, r, 0, 0)
    }
    size()
    addEventListener('resize', size)
    const off = on('turn', () => {
      bursts.push({ x: sig.tx, y: sig.ty, a: sig.heading, t: performance.now(), p: Math.min(1, 0.45 + sig.speed / 3), tone: sig.tone })
      if (bursts.length > 8) bursts.shift()
    })
    const stop = onFrame((t) => {
      if (!bursts.length && !dirty) return
      c.clearRect(0, 0, innerWidth, innerHeight)
      bursts = bursts.filter((b) => t - b.t < 620)
      dirty = bursts.length > 0
      c.lineCap = 'round'
      for (const b of bursts) {
        const q = Math.max(0, (t - b.t) / 620), o = 1 - (1 - q) ** 3
        const f = FINISHES[current.name]
        c.strokeStyle = document.documentElement.dataset.ground === 'deep' && b.tone === 'field' ? f.field : f[b.tone]
        for (let i = -3; i <= 3; i++) {
          const a = b.a + i * 0.3, far = (1 - Math.abs(i) * 0.13) * b.p
          const r1 = 18 + o * 120 * far, r0 = 18 + Math.max(0, o * 1.5 - 0.5) * 120 * far
          c.lineWidth = 7 * (1 - q) * far + 0.5
          c.beginPath()
          c.moveTo(b.x + Math.cos(a) * r0, b.y + Math.sin(a) * r0)
          c.lineTo(b.x + Math.cos(a) * r1, b.y + Math.sin(a) * r1)
          c.stroke()
        }
      }
    })
    return () => { off(); stop(); removeEventListener('resize', size) }
  }, [])
  return <canvas ref={ref} className="wake" aria-hidden="true" />
}
