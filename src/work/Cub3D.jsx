import { useEffect, useRef, useState } from 'react'
import { LINKS } from '../data.js'
import { calm, onFrame } from '../signals.js'
import { FINISHES, current } from '../finish.js'

const MAP = [
  '111111111111111111111111',
  '100000000000000000000001',
  '101011100110011101110001',
  '101010000001000000010001',
  '101011100110011100100001',
  '100000100001000100100001',
  '101011100110011100100001',
  '100000000000000000000001',
  '100110000100001000011001',
  '100000000000000000000001',
  '111111111111111111111111',
]
const wall = (x, y) => MAP[Math.floor(y)]?.[Math.floor(x)] !== '0'
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const shade = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`

// DDA, the same algorithm that the C project uses
function cast(px, py, a) {
  const dx = Math.cos(a) || 1e-9, dy = Math.sin(a) || 1e-9
  let mx = Math.floor(px), my = Math.floor(py), side = 0
  const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy), sx = Math.sign(dx), sy = Math.sign(dy)
  let tx = (dx < 0 ? px - mx : mx + 1 - px) * ddx, ty = (dy < 0 ? py - my : my + 1 - py) * ddy
  for (let i = 0; i < 64; i++) {
    if (tx < ty) { tx += ddx; mx += sx; side = 0 } else { ty += ddy; my += sy; side = 1 }
    if (wall(mx + 0.5, my + 0.5)) break
  }
  const d = side ? ty - ddy : tx - ddx
  const hit = side ? px + d * dx : py + d * dy
  return { d, side, u: hit - Math.floor(hit) }
}

export default function Cub3D() {
  const ref = useRef(), [walked, setWalked] = useState(false)
  useEffect(() => {
    const el = ref.current, c = el.getContext('2d', { alpha: false })
    const p = { x: 2.5, y: 9.4, a: -0.25 }, keys = new Set()
    let seen = false, look = 0, press = false, touched = false, w = 0, h = 0
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    io.observe(el)
    const ro = new ResizeObserver(() => { const r = Math.min(1.5, devicePixelRatio); w = el.width = el.clientWidth * r; h = el.height = el.clientHeight * r })
    ro.observe(el)
    const MOVE = { ArrowUp: 'f', w: 'f', z: 'f', ArrowDown: 'b', s: 'b', ArrowLeft: 'l', a: 'l', q: 'l', ArrowRight: 'r', d: 'r' }
    const kd = (e) => { const m = MOVE[e.key]; if (m) { keys.add(m); touched = true; setWalked(true); e.preventDefault() } }
    const ku = (e) => keys.delete(MOVE[e.key])
    const pm = (e) => { const r = el.getBoundingClientRect(); look = ((e.clientX - r.left) / r.width) * 2 - 1 }
    const pd = (e) => { pm(e); press = true; touched = true; setWalked(true) }
    const up = () => { press = false; keys.clear() }
    const leave = () => { look = 0 }
    const evs = [['keydown', kd], ['keyup', ku], ['pointermove', pm], ['pointerdown', pd], ['pointerleave', leave], ['blur', up]]
    evs.forEach(([n, f]) => el.addEventListener(n, f))
    addEventListener('pointerup', up); addEventListener('pointercancel', up)

    const step = (dist) => {
      const nx = p.x + Math.cos(p.a) * dist, ny = p.y + Math.sin(p.a) * dist, m = 0.22 * Math.sign(dist)
      if (!wall(nx + Math.cos(p.a) * m, p.y)) p.x = nx
      if (!wall(p.x, ny + Math.sin(p.a) * m)) p.y = ny
    }
    const stop = onFrame((t, dt) => {
      if (!seen || !w) return
      const dead = Math.abs(look) < 0.12 ? 0 : look
      p.a += (dead * 1.5 + (keys.has('r') ? 2 : 0) - (keys.has('l') ? 2 : 0)) * dt
      if (press || keys.has('f')) step(2.6 * dt)
      if (keys.has('b')) step(-2 * dt)
      if (!touched && !calm) p.a += Math.sin(t / 2600) * 0.12 * dt

      const f = FINISHES[current.name], field = rgb(f.field), deep = rgb(f.deep), pale = rgb(f.pale)
      const sky = c.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, f.pale); sky.addColorStop(0.5, f.field); sky.addColorStop(0.5, shade(deep, field, 0.12)); sky.addColorStop(1, shade(deep, field, 0.5))
      c.fillStyle = sky; c.fillRect(0, 0, w, h)
      const fov = w > h ? 1.15 : 0.8, plane = Math.tan(fov / 2), col = Math.max(2, Math.round(w / 480))
      for (let x = 0; x < w; x += col) {
        const cam = (x / w) * 2 - 1, r = cast(p.x, p.y, p.a + Math.atan(cam * plane))
        const d = Math.max(0.05, r.d * Math.cos(Math.atan(cam * plane)))
        const wh = Math.min(h * 6, (h * 0.92) / d), y = (h - wh) / 2, fog = Math.min(0.88, d / 13)
        const groove = r.u < 0.03 || r.u > 0.97 || Math.abs(r.u - 0.5) < 0.015
        c.fillStyle = shade(shade2(r.side ? deep : pale, field, r.side ? 0.28 : 0.12, groove ? deep : null), field, fog * 0.9)
        c.fillRect(x, y, col, wh)
        c.fillStyle = shade(r.side ? field : deep, field, fog)
        c.fillRect(x, y + wh * 0.46, col, wh * 0.08)
      }
      // Minimap
      const s = Math.max(4, Math.min(w / 110, 11)), ox = w - MAP[0].length * s - s * 3, oy = el.clientWidth < 820 ? h * 0.2 : h - MAP.length * s - s * 3
      c.fillStyle = f.deep; c.fillRect(ox - s, oy - s, (MAP[0].length + 2) * s, (MAP.length + 2) * s)
      c.fillStyle = f.field
      MAP.forEach((row, y) => [...row].forEach((v, x) => v === '1' && c.fillRect(ox + x * s, oy + y * s, s - 1, s - 1)))
      c.fillStyle = '#fff'
      c.beginPath(); c.moveTo(ox + p.x * s, oy + p.y * s); c.arc(ox + p.x * s, oy + p.y * s, s * 4, p.a - 0.5, p.a + 0.5); c.fill()
    })
    return () => { stop(); io.disconnect(); ro.disconnect(); evs.forEach(([n, f]) => el.removeEventListener(n, f)); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [])
  return (
    <section className="cub">
      <canvas ref={ref} tabIndex={0} role="img" aria-label="A small first-person maze. Move the pointer to look, hold to walk, or use the arrow keys." />
      <div className="card">
        <h2>Cub3D</h2>
        <p>A first-person engine in C: no 3D library, one ray per column of pixels. This one is the same idea rewritten for your browser.</p>
        <p>Built with one teammate in 2025. <a href={LINKS.cub3d}>Read the C code</a></p>
      </div>
      <p className={'hint' + (walked ? ' gone' : '')}>Move to look, hold to walk</p>
    </section>
  )
}
function shade2(a, b, t, over) {
  const m = a.map((v, i) => v + (b[i] - v) * t)
  return over ? m.map((v, i) => v + (over[i] - v) * 0.45) : m
}
