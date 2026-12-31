import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Shape, Path, ExtrudeGeometry, ShapeGeometry,
  CylinderGeometry, TorusGeometry, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, MeshPhysicalMaterial,
  MeshBasicMaterial, CanvasTexture, SRGBColorSpace, PMREMGenerator, DirectionalLight, Color, NeutralToneMapping, DoubleSide,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { sig, calm, on, onFrame } from './signals.js'
import { FINISHES, current } from './finish.js'
import { createFace, FACE_W, FACE_H } from './face.js'

const W = 2.5, H = 3.0, R = 0.78 // case size and corner radius

function squircle(w, h, r, target = new Shape()) {
  const x = -w / 2, y = -h / 2, k = r * 0.38
  target.moveTo(x + r, y)
  target.lineTo(x + w - r, y); target.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + r)
  target.lineTo(x + w, y + h - r); target.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h)
  target.lineTo(x + r, y + h); target.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - r)
  target.lineTo(x, y + r); target.bezierCurveTo(x, y + k, x + k, y, x + r, y)
  return target
}

function slab(w, h, r, depth, bevel = 0.03, hole) {
  const s = squircle(w - bevel * 2, h - bevel * 2, r - bevel)
  if (hole) s.holes.push(squircle(hole.w, hole.h, hole.r, new Path()))
  const g = new ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 })
  g.translate(0, 0, -(depth - bevel * 2) / 2)
  return g
}

// The strap: a rounded cross-section swept along an ellipse behind the case.
function strap() {
  const pos = [], idx = [], N = 72, M = 20
  const a0 = 0.62, a1 = Math.PI * 2 - 0.62 // the gap at the front is where the case sits
  for (let i = 0; i <= N; i++) {
    const a = a0 + ((a1 - a0) * i) / N
    // a = 0 looks at the viewer, a = PI is the far side of the wrist
    const cy = Math.sin(a) * 1.92, cz = Math.cos(a) * 1.75 - 1.5
    const ny = Math.sin(a) / 1.92, nz = Math.cos(a) / 1.75, nl = Math.hypot(ny, nz)
    const hw = 0.86 + 0.12 * Math.cos(a)
    for (let j = 0; j < M; j++) {
      const b = (j / M) * Math.PI * 2, c = Math.cos(b), s = Math.sin(b)
      const px = Math.sign(c) * Math.abs(c) ** 0.35 * hw, pn = Math.sign(s) * Math.abs(s) ** 0.7 * 0.1
      pos.push(px, cy + (ny / nl) * pn, cz + (nz / nl) * pn)
      if (i < N) {
        const p = i * M + j, q = i * M + ((j + 1) % M)
        idx.push(p, p + M, q, q, p + M, q + M)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function grid(geo, mat, cells) {
  const m = new InstancedMesh(geo, mat, cells.length)
  const o = new Object3D()
  cells.forEach(([x, y, z = 0, sx = 1, sy = 1, sz = 1], i) => {
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
  })
  return m
}

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t) => t * t * (3 - 2 * t)
const damp = (dt, r) => 1 - Math.exp(-dt * r)

export function mountDevice(canvas, stage) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 0.92
  const scene = new Scene()
  const pm = new PMREMGenerator(renderer)
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture
  scene.environmentIntensity = 0.75
  const cam = new PerspectiveCamera(28, 1, 0.1, 60)
  cam.position.z = 14
  const key = new DirectionalLight('#fff', 2.2); key.position.set(-4, 6, 8); scene.add(key)
  const rim = new DirectionalLight('#fff', 1.4); rim.position.set(6, -2, 3); scene.add(rim)

  const body = new MeshPhysicalMaterial({ roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.18 })
  const band = new MeshStandardMaterial({ roughness: 0.62, side: DoubleSide, transparent: true })
  const hot = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.1 }) // the colour of the finish
  const board = new MeshStandardMaterial({ roughness: 0.6 })
  const chip = new MeshStandardMaterial({ color: '#17130f', roughness: 0.35, metalness: 0.3 })
  const steel = new MeshStandardMaterial({ color: '#d9d4cc', roughness: 0.24, metalness: 1 })
  const dark = new MeshStandardMaterial({ color: '#0d0a08', roughness: 0.4, metalness: 0.4 })

  const rig = new Group(), watch = new Group()
  rig.add(watch); scene.add(rig)
  const layers = Array.from({ length: 5 }, () => { const g = new Group(); watch.add(g); return g })
  const [glass, logic, data, crates, core] = layers
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }

  // 1. Interface: the live screen
  const face = createFace()
  const tex = new CanvasTexture(face.canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  add(glass, slab(W - 0.2, H - 0.2, R - 0.1, 0.12, 0.05), new MeshPhysicalMaterial({ color: '#050403', roughness: 0.08, clearcoat: 1 }))
  const sw = W - 0.34, sh = H - 0.34
  const screenGeo = new ShapeGeometry(squircle(sw, sh, R - 0.17), 24)
  const p = screenGeo.attributes.position, uv = screenGeo.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sw + 0.5, p.getY(i) / sh + 0.5)
  add(glass, screenGeo, new MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0, 0.0625)

  // 2. Services: a logic board
  add(logic, slab(W - 0.3, H - 0.3, R - 0.15, 0.07, 0.015), board)
  add(logic, new RoundedBoxGeometry(1.0, 1.0, 0.12, 3, 0.04), chip, -0.25, 0.35, 0.08)
  add(logic, new RoundedBoxGeometry(0.62, 0.62, 0.04, 3, 0.02), hot, -0.25, 0.35, 0.155)
  logic.add(grid(new RoundedBoxGeometry(0.34, 0.24, 0.1, 2, 0.02), chip, [[0.72, 0.8, 0.07], [0.72, 0.48, 0.07], [0.72, 0.16, 0.07], [-0.7, -0.62, 0.07], [-0.28, -0.62, 0.07]]))
  logic.add(grid(new RoundedBoxGeometry(0.09, 0.05, 0.05, 1, 0.01), steel, Array.from({ length: 33 }, (_, i) => [0.2 + (i % 6) * 0.14, -0.45 - Math.floor(i / 6) * 0.13, 0.055])))

  // 3. Data: platters
  add(data, slab(W - 0.3, H - 0.3, R - 0.15, 0.07, 0.015), dark)
  const discs = []
  for (const [x, y, r] of [[-0.42, 0.55, 0.52], [0.52, -0.2, 0.42], [-0.42, -0.72, 0.36]]) {
    for (let i = 0; i < 3; i++) {
      const d = add(data, new CylinderGeometry(r, r, 0.05, 48), i === 1 ? hot : steel, x, y, 0.07 + i * 0.075)
      d.rotation.x = Math.PI / 2
      discs.push(d)
    }
  }

  // 4. Containers: crates on a tray
  add(crates, slab(W - 0.3, H - 0.3, R - 0.15, 0.07, 0.015), board)
  const cells = [], hotCells = []
  for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) {
    if ((x === 0 || x === 3) && (y === 0 || y === 4)) continue
    ;((x + y * 2) % 5 === 0 ? hotCells : cells).push([(x - 1.5) * 0.48, (y - 2) * 0.48, 0.13])
  }
  const crate = new RoundedBoxGeometry(0.42, 0.42, 0.2, 2, 0.03)
  crates.add(grid(crate, body, cells), grid(crate, hot, hotCells))
  crates.add(grid(new RoundedBoxGeometry(0.02, 0.32, 0.02, 1, 0.005), dark, [...cells, ...hotCells].flatMap(([x, y]) => [-0.1, 0, 0.1].map((o) => [x + o, y, 0.235]))))

  // 5. Core: case, back and coil
  add(core, slab(W, H, R, 0.62, 0.12, { w: W - 0.42, h: H - 0.42, r: R - 0.18 }), body, 0, 0, 0.18)
  add(core, slab(W - 0.16, H - 0.16, R - 0.08, 0.08, 0.02), dark, 0, 0, -0.05)
  for (let i = 0; i < 7; i++) add(core, new TorusGeometry(0.3 + i * 0.085, 0.024, 8, 72), i % 3 === 2 ? hot : steel, 0, 0, 0.03)
  const crown = add(core, new CylinderGeometry(0.2, 0.2, 0.16, 40), hot, W / 2 + 0.05, 0.55, 0.18)
  crown.rotation.z = Math.PI / 2
  for (let i = 0; i < 20; i++) {
    const m = new Mesh(new RoundedBoxGeometry(0.025, 0.14, 0.02, 1, 0.005), dark)
    const a = (i / 20) * Math.PI * 2
    m.position.set(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); m.rotation.y = -a
    crown.add(m)
  }
  add(core, new RoundedBoxGeometry(0.07, 0.6, 0.2, 3, 0.03), body, W / 2 + 0.01, -0.35, 0.18)
  const loop = add(core, strap(), band)

  const packed = [0.46, 0.33, 0.2, 0.08, 0] // z of each layer when the watch is closed
  const colours = [[body, 'body'], [band, 'band'], [hot, 'field'], [board, 'deep']]
  const target = new Color()
  colours.forEach(([m, k]) => m.color.set(FINISHES[current.name][k]))

  // Springs. A sharp turn kicks the watch, it then settles by itself.
  const kick = { x: 0, y: 0, vx: 0, vy: 0, spin: 0 }
  const offs = [
    on('turn', () => { if (!calm) { kick.vy += Math.cos(sig.heading) * 3.2; kick.vx += Math.sin(sig.heading) * 3.2 } }),
    on('shake', () => { if (!calm) kick.spin += Math.PI * 2 }),
    on('press', () => { if (!calm) kick.vx += 1.6 }),
  ]

  let vw = 0, vh = 0
  const size = () => {
    vw = innerWidth; vh = canvas.clientHeight || innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, vw < 700 ? 1.75 : 2))
    renderer.setSize(vw, vh, false)
    cam.aspect = vw / vh
    cam.updateProjectionMatrix()
  }
  size()
  addEventListener('resize', size)

  const s = { x: 0, y: 0, k: 1, ex: 0, rx: 0, ry: 0, rz: 0, at: 0, lift: [0, 0, 0, 0, 0], faceAt: 0 }
  let first = true
  const stop = onFrame((t, dt) => {
    const st = stage() // { hidden, mode, explode, active, scroll }
    canvas.style.visibility = st.hidden ? 'hidden' : 'visible'
    if (st.hidden) return
    const d = (r) => (first || calm ? 1 : damp(dt, r))
    const viewH = 2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.z, viewW = viewH * cam.aspect
    const narrow = vw < 820
    const e = ease(st.explode)

    // Where the watch stands in each scene
    let hx = 0, hy = narrow ? viewH * 0.045 : -viewH * 0.12, hk = Math.min((viewH * (narrow ? 0.36 : 0.56)) / H, (viewW * 0.62) / W)
    if (st.mode === 'end') { hx = narrow ? 0 : viewW * 0.27; hy = narrow ? viewH * 0.24 : 0; hk = Math.min((viewH * (narrow ? 0.32 : 0.56)) / H, (viewW * (narrow ? 0.5 : 0.3)) / W) }
    const ex = narrow ? 0 : viewW * 0.2, ey = narrow ? viewH * 0.135 : 0, ek = Math.min(narrow ? (viewW * 0.54) / W : (viewW * 0.27) / W, (viewH * (narrow ? 0.25 : 0.46)) / H)
    s.x += (lerp(hx, ex, e) - s.x) * d(9)
    s.y += (lerp(hy, ey, e) - s.y) * d(9)
    s.k += (lerp(hk, ek, e) - s.k) * d(9)
    s.ex += (e - s.ex) * d(9)
    s.at += (st.active - s.at) * d(7)

    const nx = calm ? 0 : clamp((sig.x / vw) * 2 - 1, -1, 1), ny = calm ? 0 : clamp((sig.y / vh) * 2 - 1, -1, 1)
    for (const [a, v] of [['x', 'vx'], ['y', 'vy']]) {
      kick[v] += (-kick[a] * 90 - kick[v] * 9) * dt
      kick[a] += kick[v] * dt
    }
    const spin = kick.spin * damp(dt, 5); kick.spin -= spin
    watch.rotation.z = lerp(0, 0, e)
    rig.position.set(s.x, s.y, 0)
    rig.scale.setScalar(s.k)
    s.rx += (lerp(ny * 0.42 + 0.06, -0.98 + ny * 0.14, e) - s.rx) * d(7)
    s.ry += (lerp(nx * 0.62 - 0.12, nx * 0.2, e) - s.ry) * d(7)
    s.rz += (lerp(-0.05 - nx * 0.05, 0.62 + nx * 0.12, e) - s.rz) * d(7)
    rig.rotation.set(s.rx + kick.x, s.ry + kick.y, 0)
    watch.rotation.z = s.rz + (watch.userData.spin = (watch.userData.spin || 0) + spin)

    layers.forEach((g, i) => {
      const near = clamp(1 - Math.abs(s.at - i))
      s.lift[i] = near * s.ex
      const gap = 1.02
      g.position.z = lerp(packed[i], (2 - i) * gap, s.ex)
      // The active layer slides out of the pile towards the viewer
      g.position.x = s.lift[i] * -0.55
      g.position.y = s.lift[i] * -0.55
      g.scale.setScalar(1 + s.lift[i] * 0.1)
    })
    loop.position.z = -s.ex * 7
    band.opacity = clamp(1 - s.ex * 2.2)
    loop.visible = band.opacity > 0.01
    crown.rotation.x = st.scroll * 0.012
    discs.forEach((c, i) => { c.rotation.y = t * 0.0012 * (i % 2 ? 1 : -1) })

    const f = FINISHES[current.name]
    colours.forEach(([m, k]) => m.color.lerp(target.set(f[k]), d(6)))
    if (t - s.faceAt > 32) { s.faceAt = t; face.draw(t, f, st, { x: s.x / viewW, y: -s.y / viewH }); tex.needsUpdate = true }
    renderer.render(scene, cam)
    first = false
  })

  return () => { stop(); offs.forEach((o) => o()); removeEventListener('resize', size); renderer.dispose(); pm.dispose() }
}
export { FACE_W, FACE_H }
