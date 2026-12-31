import { useEffect, useRef } from 'react'
import { calm, onFrame, sig } from './signals.js'

const LETTERS = [...'ABDESSAMAD']

// Letters near the pointer grow wide and heavy, the others make room. The word always fills the row.
export default function Name() {
  const row = useRef()
  useEffect(() => {
    const el = row.current, spans = [...el.children]
    const w = spans.map(() => 100)
    let lean = 0
    const paint = () => {
      const base = innerWidth < 820 ? 50 : 72 // tall and narrow on a phone
      const box = el.parentElement.clientWidth
      if (scrollY > innerHeight) return
      const px = (sig.x / innerWidth) * LETTERS.length - 0.5
      const near = Math.max(0, 1 - Math.max(0, sig.y - innerHeight * 0.6) / (innerHeight * 0.4))
      spans.forEach((s, i) => {
        const g = calm ? 0 : Math.exp(-((i - px) ** 2) / 3.2) * (0.35 + 0.65 * near)
        w[i] += (base + g * 78 - w[i]) * 0.16
        s.style.fontVariationSettings = `"wdth" ${w[i].toFixed(1)}, "wght" ${(620 + (w[i] - base) * 3.4).toFixed(0)}`
      })
      if (!calm) lean += (Math.max(-12, Math.min(12, -sig.vx * 6)) - lean) * 0.12
      el.style.transform = `scaleX(${box / el.offsetWidth}) skewX(${lean.toFixed(2)}deg)`
    }
    return onFrame(paint)
  }, [])
  return (
    <h1 aria-label="Abdessamad Bouabbadi">
      <span className="row" ref={row} aria-hidden="true">{LETTERS.map((l, i) => <span key={i}>{l}</span>)}</span>
    </h1>
  )
}
