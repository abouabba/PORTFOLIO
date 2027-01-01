import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, CylinderGeometry, PlaneGeometry,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace,
  PMREMGenerator, DirectionalLight, Color, NeutralToneMapping,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { sig, calm, on, onFrame } from './signals.js'
import { FINISHES, current } from './finish.js'
import { createPanel } from './panel.js'
import { createKeycaps } from './keycaps.js'
import { createEditor } from './editor.js'

const W = 3.1, D = 2.7, U = 0.62, STEP = 0.7 // a server: width, depth, height, and the distance to the next one

const LW = 3.2, LD = 2.15, LH = 2.1 // the laptop: width, depth, height of the lid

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

export function mountScene(canvas, stage) {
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
  const hot = new MeshStandardMaterial({ roughness: 0.38, metalness: 0.1 }) // the colour of the finish
  const board = new MeshStandardMaterial({ roughness: 0.6 })
  const chip = new MeshStandardMaterial({ color: '#17130f', roughness: 0.35, metalness: 0.3 })
  const steel = new MeshStandardMaterial({ color: '#d9d4cc', roughness: 0.24, metalness: 1 })
  const dark = new MeshStandardMaterial({ color: '#0d0a08', roughness: 0.4, metalness: 0.4 })

  const rig = new Group(), rack = new Group(), laptop = new Group()
  rig.add(rack, laptop); scene.add(rig)
  const units = Array.from({ length: 5 }, () => { const g = new Group(); rack.add(g); return g })
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }
  const box = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 3, r)

  // The cabinet. Its roof is at y = 0, which is where the laptop stands.
  const tall = STEP * 5 + 0.1
  add(rack, box(W + 0.5, 0.16, D + 0.3, 0.06), body, 0, -0.08, 0)
  add(rack, box(W + 0.5, 0.24, D + 0.3, 0.06), body, 0, -tall - 0.26, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(rack, box(0.17, tall, 0.17, 0.04), body, x * (W / 2 + 0.14), -tall / 2 - 0.15, z * (D / 2 - 0.02))
  rack.add(grid(box(0.045, 0.07, 0.02, 0.008), dark, Array.from({ length: 40 }, (_, i) => [(i % 2 ? 1 : -1) * (W / 2 + 0.14), -0.3 - Math.floor(i / 2) * (tall / 20.5), D / 2 + 0.07])))
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(rack, new CylinderGeometry(0.12, 0.12, 0.14, 24), dark, x * (W / 2), -tall - 0.44, z * (D / 2 - 0.2))

  // Five servers: an open tray with a live front panel
  const panel = createPanel()
  const tex = new CanvasTexture(panel.canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  const front = new MeshBasicMaterial({ map: tex, toneMapped: false })
  units.forEach((g, i) => {
    add(g, box(W, 0.05, D, 0.02), board, 0, -U / 2 + 0.03, 0)
    for (const x of [-1, 1]) add(g, box(0.05, U - 0.12, D, 0.02), steel, x * (W / 2 - 0.03), -0.04, 0)
    add(g, box(W, U - 0.12, 0.05, 0.02), steel, 0, -0.04, -D / 2 + 0.03)
    add(g, box(W, U, 0.1, 0.03), dark, 0, 0, D / 2)
    const plate = new PlaneGeometry(W - 0.06, U - 0.05), uv = plate.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / panel.rows)
    add(g, plate, front, 0, 0, D / 2 + 0.056)
    for (const x of [-1, 1]) add(g, box(0.06, U - 0.16, 0.1, 0.025), steel, x * (W / 2 - 0.06), 0, D / 2 + 0.11)
  })
  const [ui, api, data, crates, core] = units
  const floor = -U / 2 + 0.06

  // 1. Interface: a graphics card and memory
  add(ui, box(2.3, 0.3, 0.8), chip, 0, floor + 0.16, 0.45)
  for (const x of [-0.7, 0, 0.7]) add(ui, new CylinderGeometry(0.3, 0.3, 0.04, 36), hot, x, floor + 0.33, 0.45)
  ui.add(grid(box(1.9, 0.3, 0.06, 0.015), body, [0, 1, 2, 3].map((i) => [0, floor + 0.16, -0.25 - i * 0.2])))

  // 2. Services: two processors with coolers, ports in between
  for (const x of [-0.8, 0.8]) {
    add(api, box(1.0, 0.1, 1.0), chip, x, floor + 0.05, 0.1)
    api.add(grid(box(0.86, 0.28, 0.045, 0.01), steel, Array.from({ length: 9 }, (_, i) => [x, floor + 0.23, -0.26 + i * 0.09])))
  }
  add(api, box(0.36, 0.24, 1.6), hot, 0, floor + 0.13, 0.1)
  api.add(grid(box(0.3, 0.1, 0.18, 0.02), dark, Array.from({ length: 8 }, (_, i) => [-1.2 + i * 0.34, floor + 0.06, -0.95])))

  // 3. Data: disks
  const discs = []
  for (const [x, z] of [[-0.95, 0.5], [0, 0.5], [0.95, 0.5], [-0.95, -0.55], [0, -0.55], [0.95, -0.55]]) {
    for (let i = 0; i < 3; i++) discs.push(add(data, new CylinderGeometry(0.42, 0.42, 0.055, 48), i === 1 ? hot : steel, x, floor + 0.06 + i * 0.09, z))
    add(data, new CylinderGeometry(0.1, 0.1, 0.32, 24), dark, x, floor + 0.16, z)
  }

  // 4. Containers: shipping containers
  const cells = [], hotCells = []
  for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) (((x + z * 2) % 4 === 1) ? hotCells : cells).push([(x - 1.5) * 0.71, floor + 0.17, (z - 1) * 0.78])
  const crate = box(0.64, 0.32, 0.7, 0.02)
  crates.add(grid(crate, body, cells), grid(crate, hot, hotCells))
  crates.add(grid(box(0.03, 0.02, 0.6, 0.006), dark, [...cells, ...hotCells].flatMap(([x, y, z]) => [-0.2, -0.07, 0.07, 0.2].map((o) => [x + o, y + 0.16, z]))))

  // 5. Core: one bare processor on its board, with traces
  add(core, box(1.25, 0.12, 1.25), chip, 0, floor + 0.07, 0)
  add(core, box(0.78, 0.08, 0.78), hot, 0, floor + 0.16, 0)
  core.add(grid(box(0.05, 0.03, 0.5, 0.01), steel, Array.from({ length: 20 }, (_, i) => [-0.52 + (i % 10) * 0.115, floor + 0.02, i < 10 ? 0.92 : -0.92])))
  core.add(grid(box(0.62, 0.03, 0.05, 0.01), steel, Array.from({ length: 20 }, (_, i) => [i < 10 ? 1.0 : -1.0, floor + 0.02, -0.52 + (i % 10) * 0.115])))

  const caps = createKeycaps()
  scene.add(caps.group)

  // The laptop: a base with keys, and a lid with a live screen
  add(laptop, box(LW, 0.13, LD, 0.06), body, 0, 0.075, 0)
  add(laptop, box(LW - 0.4, 0.02, 0.92, 0.01), dark, 0, 0.136, -0.28)
  const keys = []
  for (let z = 0; z < 5; z++) for (let x = 0; x < 13; x++) keys.push([(x - 6) * 0.212, 0.16, -0.64 + z * 0.178])
  const spare = keys.splice(56, 5) // room for the space bar
  laptop.add(grid(box(0.18, 0.04, 0.145, 0.015), chip, keys))
  add(laptop, box(1.03, 0.04, 0.145, 0.015), hot, spare[2][0], 0.16, spare[2][2])
  add(laptop, box(1.15, 0.012, 0.58, 0.005), steel, 0, 0.138, 0.62)
  const lid = new Group()
  lid.position.set(0, 0.13, -LD / 2 + 0.04)
  lid.rotation.x = -0.2
  laptop.add(lid)
  add(lid, box(LW, LH, 0.09, 0.04), body, 0, LH / 2, 0)
  add(lid, box(LW - 0.1, LH - 0.1, 0.02, 0.01), dark, 0, LH / 2, 0.045)
  const editor = createEditor()
  const code = new CanvasTexture(editor.canvas)
  code.colorSpace = SRGBColorSpace
  code.anisotropy = 8
  add(lid, new PlaneGeometry(LW - 0.2, LH - 0.2), new MeshBasicMaterial({ map: code, toneMapped: false }), 0, LH / 2, 0.057)

  // Three flat plates behind the lid that the pointer throws around
  const plates = ['pale', 'field', 'shade']
  const echoes = plates.map((c, i) => {
    const m = add(lid, box(LW, LH, 0.02, 0.01), new MeshBasicMaterial({ toneMapped: false }), 0, LH / 2, -0.14 * (i + 1))
    m.material.color.set(FINISHES[current.name][c])
    return m
  })

  const colours = [[body, 'body'], [hot, 'field'], [board, 'deep']]
  const target = new Color()
  colours.forEach(([m, k]) => m.color.set(FINISHES[current.name][k]))

  // Springs. A sharp turn throws the plates that way, they then settle by themselves.
  const fling = { x: 0, y: 0, vx: 0, vy: 0 }, twirl = { a: 0 }
  const offs = [
    on('turn', () => { if (!calm) { const p = 2.6 + Math.min(4, sig.speed * 2); fling.vx += Math.cos(sig.heading) * p; fling.vy -= Math.sin(sig.heading) * p } }),
    on('shake', () => { if (!calm) twirl.a = 1 }),
    on('press', () => { if (!calm) fling.vy += 3 }),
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

  const s = { x: 0, y: 0, k: 1, ex: 0, rx: 0.3, ry: -0.25, out: [0, 0, 0, 0, 0], drawnAt: 0 }
  let first = true
  const stop = onFrame((t, dt) => {
    const st = stage() // { hidden, mode, explode, active }
    canvas.style.visibility = st.hidden ? 'hidden' : 'visible'
    if (st.hidden) return
    const d = (r) => (first || calm ? 1 : damp(dt, r))
    const viewH = 2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.z, viewW = viewH * cam.aspect
    const narrow = vw < 820
    const e = ease(st.explode)

    // The origin of the rig is the point where the laptop stands
    let hx = 0, hy = -viewH * (vw < 1000 ? 0.18 : 0.25), hk = Math.min((viewH * 0.47) / (LH + 0.4), (viewW * 0.35) / LW)
    if (narrow) { hy = -viewH * 0.17; hk = Math.min((viewH * 0.34) / (LH + 0.4), (viewW * 0.8) / LW) }
    if (st.mode === 'end') {
      hx = narrow ? 0 : viewW * 0.3
      hy = viewH * (narrow ? 0.08 : -0.24)
      hk = narrow ? Math.min((viewH * 0.27) / LH, (viewW * 0.72) / LW) : Math.min((viewH * 0.5) / LH, (viewW * 0.27) / LW)
    }
    const ex = narrow ? 0 : viewW * 0.22, ey = viewH * (narrow ? 0.245 : 0.09), ek = Math.min(viewH * (narrow ? 0.068 : 0.11), (viewW * (narrow ? 0.72 : 0.4)) / W)
    s.x += (lerp(hx, ex, e) - s.x) * d(9)
    s.y += (lerp(hy, ey, e) - s.y) * d(9)
    s.k += (lerp(hk, ek, e) - s.k) * d(9)
    s.ex += (e - s.ex) * d(9)

    const nx = calm ? 0 : clamp((sig.x / vw) * 2 - 1, -1, 1), ny = calm ? 0 : clamp((sig.y / vh) * 2 - 1, -1, 1)
    for (const [a, v] of [['x', 'vx'], ['y', 'vy']]) {
      fling[v] += (-fling[a] * 70 - fling[v] * 7) * dt
      fling[a] += fling[v] * dt
    }
    twirl.a *= calm ? 0 : Math.exp(-dt * 2.2)

    rig.position.set(s.x, s.y, 0)
    rig.scale.setScalar(s.k)
    s.ry += (lerp(nx * 0.42 - 0.22, -0.5 + nx * 0.16, e) - s.ry) * d(7)
    s.rx += (lerp(0.24 + ny * 0.16, 0.44 + ny * 0.06, e) - s.rx) * d(7)
    laptop.rotation.set(s.rx - fling.y * 0.1, s.ry + fling.x * 0.14, 0)

    const f = FINISHES[current.name]
    echoes.forEach((m, i) => {
      const n = i + 1, a = t * 0.011 + i * 2.1, near = 1 - 0.45 * s.ex, c = plates[i]
      m.material.color.lerp(target.set(f[st.mode === 'end' && c === 'field' ? 'deep' : c]), d(6))
      m.position.x = near * n * (-0.06 - nx * 0.05 + fling.x * 0.55 + Math.cos(a) * twirl.a * 0.3)
      m.position.y = LH / 2 + Math.max(-0.04, near * n * (0.055 + fling.y * 0.4 + Math.sin(a) * twirl.a * 0.2))
    })

    // The rack rises until the laptop stands on it. The active server slides out.
    rack.visible = s.ex > 0.01
    rack.position.y = -7 * (1 - s.ex) ** 1.5
    rack.rotation.set(s.rx, s.ry, 0)
    units.forEach((g, i) => {
      s.out[i] += ((st.active === i && s.ex > 0.85 ? 1 : 0) - s.out[i]) * d(6)
      g.position.set(0, -0.16 - U / 2 - 0.05 - i * STEP, s.out[i] * 1.4)
    })
    discs.forEach((c) => { c.rotation.y = t * 0.004 })
    caps.update(t, dt, { viewW, viewH, narrow, show: st.mode === 'end' ? 0 : clamp(1 - st.explode * 1.5), up: (scrollY / vh) * viewH, f, ease: d(6) })

    colours.forEach(([m, k]) => m.color.lerp(target.set(f[k]), d(6)))
    if (t - s.drawnAt > 32) {
      s.drawnAt = t
      editor.draw(t, f); code.needsUpdate = true
      if (rack.visible) { panel.draw(t, f, s.ex > 0.85 ? st.active : -1); tex.needsUpdate = true }
    }
    renderer.render(scene, cam)
    first = false
  })

  return () => { stop(); offs.forEach((o) => o()); caps.dispose(); removeEventListener('resize', size); renderer.dispose(); pm.dispose() }
}
