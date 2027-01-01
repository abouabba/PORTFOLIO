import { CanvasTexture, Color, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, SRGBColorSpace } from 'three'
import { calm, on, sig } from './signals.js'

// Position in the first screen (fractions of the view), size, colour of the finish, resting tilt
const WIDE = [[-0.4, 0.0, 1, 'body', 0.3], [-0.285, 0.085, 0.72, 'live', -0.35], [-0.31, -0.15, 0.62, 'shade', 0.2], [0.39, 0.02, 1.05, 'live', -0.25], [0.27, 0.075, 0.66, 'body', 0.4], [0.3, -0.11, 0.74, 'shade', -0.15]]
const TALL = [[-0.34, 0.205, 0.8, 'body', 0.3], [-0.2, 0.13, 0.62, 'live', -0.3], [-0.4, 0.085, 0.55, 'shade', 0.2], [0.36, 0.2, 0.85, 'live', -0.25], [0.2, 0.225, 0.55, 'shade', 0.35], [0.4, 0.09, 0.6, 'body', -0.2]]
const LEGENDS = ['{ }', '</>', '$_', 'git', '&&', 'esc']

function capGeometry() {
  const s = new Shape(), a = 0.36, r = 0.12
  s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a)
  s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a)
  const g = new ExtrudeGeometry(s, { depth: 0.34, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 10 })
  // Narrower at the top, as real keycaps are
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const k = 1.18 - 0.26 * ((p.getZ(i) + 0.05) / 0.44); p.setXY(i, p.getX(i) * k, p.getY(i) * k) }
  g.computeVertexNormals()
  return g
}

export function createKeycaps() {
  const group = new Group(), geo = capGeometry(), top = new PlaneGeometry(0.62, 0.62), tint = new Color()
  let next = 0
  const caps = LEGENDS.map((legend, i) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 192
    const tex = new CanvasTexture(canvas); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4
    const mat = new MeshStandardMaterial({ roughness: 0.48 }), g = new Group()
    const label = new Mesh(top, new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }))
    label.position.z = 0.396
    g.add(new Mesh(geo, mat), label)
    group.add(g)
    return { g, mat, tex, canvas, legend, i, shown: '', x: 0, y: 0, vx: 0, vy: 0, press: 0, spin: 0, set: false }
  })

  const paint = (k, ink) => {
    const id = k.legend + ink
    if (id === k.shown) return
    k.shown = id
    const c = k.canvas.getContext('2d')
    c.clearRect(0, 0, 192, 192)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '720 112px "Anybody Variable", sans-serif'
    c.font = `720 ${112 * Math.min(1, 172 / c.measureText(k.legend).width)}px "Anybody Variable", sans-serif`
    c.fillText(k.legend, 96, 100)
    k.tex.needsUpdate = true
  }

  const offs = [
    on('turn', () => { if (!calm) caps.forEach((k) => { const p = 2.2 + Math.min(4, sig.speed * 2); k.vx += Math.cos(sig.heading) * p * (0.6 + (k.i % 3) * 0.3); k.vy -= Math.sin(sig.heading) * p * (0.6 + (k.i % 3) * 0.3) }) }),
    on('shake', () => { if (!calm) caps.forEach((k) => { k.spin += Math.PI * 2 }) }),
    on('press', () => caps.forEach((k) => { k.press = 1 })),
    // The key that is typed lands on one cap after the other
    on('key', () => { const k = caps[next++ % caps.length]; k.legend = sig.key; k.press = 1.6 }),
  ]

  // `show` goes from 1 in the first screen to 0 once the rack is in view
  function update(t, dt, { viewW, viewH, narrow, show, up, f, ease }) {
    group.visible = show > 0.01
    if (!group.visible) return
    const spots = narrow ? TALL : WIDE, unit = narrow ? Math.min(viewW * 0.17, viewH * 0.085) : Math.min(viewH * 0.125, viewW * 0.075)
    const px = (sig.x / innerWidth - 0.5) * viewW, py = (0.5 - sig.y / innerHeight) * viewH
    for (const k of caps) {
      const [sx, sy, size, colour, tilt] = spots[k.i]
      const hx = sx * viewW, hy = sy * viewH + up * (0.9 + size * 0.25)
      if (!calm) {
        // Caps shy away from the pointer
        const dx = hx + k.x - px, dy = hy + k.y - py, far = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - far / (unit * 2.4)) * 34
        k.vx += ((dx / far) * push - k.x * 26 - k.vx * 3.4) * dt
        k.vy += ((dy / far) * push - k.y * 26 - k.vy * 3.4) * dt
        k.x += k.vx * dt; k.y += k.vy * dt
      }
      k.press *= Math.exp(-dt * 7)
      const twist = k.spin * (1 - Math.exp(-dt * 4)); k.spin -= twist; k.turned = (k.turned || 0) + twist
      const bob = calm ? 0 : Math.sin(t * 0.0011 + k.i * 1.9) * viewH * 0.008
      k.g.position.set(hx + k.x, hy + k.y + bob, 0.6 - k.press * 0.5)
      k.g.rotation.set(-0.42 + k.vy * 0.05, tilt * 0.9 + k.vx * 0.06, tilt * 0.6 - k.x * 0.12 + k.turned)
      k.g.scale.setScalar(unit * size * show * (1 - Math.min(0.3, k.press * 0.2)))
      tint.set(f[colour])
      if (colour !== 'body') tint.multiplyScalar(0.6) // the lights wash saturated caps out
      k.mat.color.lerp(tint, k.set ? ease : 1); k.set = true
      paint(k, colour === 'shade' ? f.pale : f.ink)
    }
  }
  return { group, update, dispose: () => offs.forEach((o) => o()) }
}
