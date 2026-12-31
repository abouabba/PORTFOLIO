// One place that watches the visitor. Everything that moves on the page reads from here.
// `sig` is mutated in place so that animation loops never trigger a React render.
export const sig = {
  x: innerWidth / 2, y: innerHeight / 2, // smoothed position in px
  tx: innerWidth / 2, ty: innerHeight / 2, // raw position in px
  vx: 0, vy: 0, speed: 0, // px per ms, decays to 0
  heading: 0, dir: 'right', // where the pointer is going
  turns: 0, key: '', turnAt: -1e9, shakeAt: -1e9,
  lastMove: performance.now(),
  tone: 'ink',
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const bus = new EventTarget()
export const on = (type, fn) => {
  bus.addEventListener(type, fn)
  return () => bus.removeEventListener(type, fn)
}
const emit = (type) => bus.dispatchEvent(new Event(type))

const DIRS = ['right', 'down', 'left', 'up']
let anchor = null // last point where a heading was measured
let committed = null // heading that a turn is compared with
let flips = []
let lastT = 0

function move(x, y) {
  const t = performance.now()
  const dt = Math.max(8, Math.min(64, t - lastT))
  if (t - lastT < 200) {
    sig.vx += ((x - sig.tx) / dt - sig.vx) * 0.35
    sig.vy += ((y - sig.ty) / dt - sig.vy) * 0.35
  }
  lastT = t
  sig.tx = x
  sig.ty = y
  sig.lastMove = t

  if (!anchor) anchor = { x, y }
  const dx = x - anchor.x, dy = y - anchor.y
  if (Math.hypot(dx, dy) < 22) return // ignore hand jitter
  anchor = { x, y }
  const h = Math.atan2(dy, dx)
  sig.heading = h
  sig.dir = DIRS[(Math.round(h / (Math.PI / 2)) + 4) % 4]
  if (committed === null) { committed = h; return }
  const diff = Math.abs(Math.atan2(Math.sin(h - committed), Math.cos(h - committed)))
  if (diff > 1.35 && t - sig.turnAt > 90) {
    committed = h
    sig.turns++
    sig.turnAt = t
    emit('turn')
    // Five hard reversals inside 1.1 s is a shake.
    if (diff > 2.2) flips = [...flips.filter((f) => t - f < 1100), t]
    if (flips.length >= 5) { flips = []; sig.shakeAt = t; emit('shake') }
  } else if (diff < 0.9) committed = h
}

addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return
  sig.tone = e.target.closest?.('[data-tone]')?.dataset.tone || 'ink'
  move(e.clientX, e.clientY)
}, { passive: true })
// Pointer events stop as soon as a finger scrolls, touch events do not.
addEventListener('touchstart', () => { anchor = null; committed = null }, { passive: true })
addEventListener('touchmove', (e) => {
  sig.tone = e.target.closest?.('[data-tone]')?.dataset.tone || 'ink'
  move(e.touches[0].clientX, e.touches[0].clientY)
}, { passive: true })
addEventListener('pointerdown', () => { emit('press') })

// Only printable keys, and never what is typed into a field
addEventListener('keydown', (e) => {
  if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return
  sig.key = e.key.toUpperCase()
  emit('key')
})

const frames = new Set()
export const onFrame = (fn) => { frames.add(fn); return () => frames.delete(fn) }
let prev = performance.now()
function loop(t) {
  const dt = Math.min(0.05, (t - prev) / 1000)
  prev = t
  const k = 1 - Math.exp(-dt * 12)
  sig.x += (sig.tx - sig.x) * k
  sig.y += (sig.ty - sig.y) * k
  if (t - sig.lastMove > 40) { const d = Math.exp(-dt * 6); sig.vx *= d; sig.vy *= d }
  sig.speed = Math.hypot(sig.vx, sig.vy)
  for (const f of frames) f(t, dt)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
