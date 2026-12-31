import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, CylinderGeometry, PlaneGeometry, ShaderMaterial,
  TextureLoader, Vector2, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace,
  PMREMGenerator, DirectionalLight, Color, NeutralToneMapping,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { sig, calm, on, onFrame } from './signals.js'
import { FINISHES, current } from './finish.js'
import { createPanel } from './panel.js'
import { createKeycaps } from './keycaps.js'
import photo from './abdessamad.webp'

const W = 3.1, D = 2.7, U = 0.62, STEP = 0.7 // a server: width, depth, height, and the distance to the next one

// The cutout is a flat, untouched photo. Only the light on its edge changes, it comes from the pointer.
const PH = 3.3, PW = (PH * 1448) / 1500
const vertex = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'
const cutout = (map) => new ShaderMaterial({
  transparent: true,
  uniforms: { map: { value: map }, light: { value: new Color() }, dir: { value: new Vector2(0, 1) }, rim: { value: 0.4 } },
  vertexShader: vertex,
  fragmentShader: `uniform sampler2D map; uniform vec3 light; uniform vec2 dir; uniform float rim; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(map, vUv);
      if (c.a < .01) discard;
      float edge = 0.;
      for (int i = 1; i <= 6; i++) { vec2 p = vUv + dir * float(i) * .0045; edge += p.y > .995 || p.y < .005 ? 0. : 1. - texture2D(map, p).a; }
      gl_FragColor = vec4(c.rgb + light * pow(edge / 6., 1.6) * rim * smoothstep(.03, .3, dot(c.rgb, vec3(.3, .6, .1))), c.a);
      #include <colorspace_fragment>
    }`,
})
const shape = (map) => new ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { map: { value: map }, light: { value: new Color() } },
  vertexShader: vertex,
  fragmentShader: `uniform sampler2D map; uniform vec3 light; varying vec2 vUv;
    void main() { float a = texture2D(map, vUv).a; if (a < .01) discard; gl_FragColor = vec4(light, a);
      #include <colorspace_fragment>
    }`,
})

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

  const rig = new Group(), rack = new Group(), person = new Group()
  rig.add(rack, person); scene.add(rig)
  const units = Array.from({ length: 5 }, () => { const g = new Group(); rack.add(g); return g })
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }
  const box = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 3, r)

  // The cabinet. Its roof is at y = 0, which is where the person stands.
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

  // The person, and three flat silhouettes behind that the pointer throws around
  const plane = new PlaneGeometry(PW, PH)
  plane.translate(PW * 0.035, PH / 2, 0) // stand on the waist, which is a little left of the middle
  person.visible = false
  let you
  const echoes = []
  new TextureLoader().load(photo, (map) => {
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    you = new Mesh(plane, cutout(map))
    you.renderOrder = 5
    person.add(you)
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(plane, shape(map))
      m.position.z = -0.12 * (i + 1); m.renderOrder = 4 - i
      echoes.push(m); person.add(m)
    }
    person.visible = true
    document.documentElement.classList.add('gl')
  })

    const colours = [[body, 'body'], [hot, 'field'], [board, 'deep']]
  const target = new Color()
  colours.forEach(([m, k]) => m.color.set(FINISHES[current.name][k]))

  // Springs. A sharp turn throws the silhouettes that way, they then settle by themselves.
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

  const s = { x: 0, y: 0, k: 1, ex: 0, ry: 0, rz: -0.5, out: [0, 0, 0, 0, 0], drawnAt: 0 }
  let first = true
  const stop = onFrame((t, dt) => {
    const st = stage() // { hidden, mode, explode, active }
    canvas.style.visibility = st.hidden ? 'hidden' : 'visible'
    if (st.hidden) return
    const d = (r) => (first || calm ? 1 : damp(dt, r))
    const viewH = 2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.z, viewW = viewH * cam.aspect
    const narrow = vw < 820
    const e = ease(st.explode)

    // The origin of the rig is the point where the cutout stands. In the first and last scene that is below the screen.
    let hx = 0, hy = -viewH * 0.55, hk = Math.min((viewH * 0.86) / PH, (viewW * (vw < 1000 ? 0.36 : 0.44)) / PW)
    if (narrow) { hy = -viewH * 0.27; hk = Math.min((viewH * 0.6) / PH, (viewW * 0.98) / PW) }
    if (st.mode === 'end') {
      hx = narrow ? 0 : viewW * 0.27
      hy = narrow ? -viewH * 0.09 : -viewH * 0.55
      hk = narrow ? Math.min((viewH * 0.48) / PH, (viewW * 0.9) / PW) : Math.min((viewH * 0.9) / PH, (viewW * 0.42) / PW)
    }
    const ex = narrow ? 0 : viewW * 0.22, ey = viewH * (narrow ? 0.17 : 0.055), ek = Math.min((viewH * (narrow ? 0.062 : 0.104)), (viewW * (narrow ? 0.8 : 0.4)) / PW)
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
    s.ry += (nx - s.ry) * d(7)
    person.rotation.y = s.ry * 0.2
    person.position.x = -s.ry * 0.05 * (1 - s.ex)

    const f = FINISHES[current.name]
    if (you) {
      const u = you.material.uniforms
      const lx = sig.x / vw - 0.5 - s.x / viewW, ly = sig.y / vh - 0.5 + (s.y + PH * 0.55 * s.k) / viewH
      const l = Math.hypot(lx, ly) || 1
      u.dir.value.set(lx / l, -ly / l)
      u.light.value.lerp(target.set(f.field), d(6))
      const near = 1 - 0.55 * s.ex
      ;['band', 'pale', 'deep'].forEach((c, i) => {
        const m = echoes[i], n = i + 1, a = t * 0.011 + i * 2.1
        m.material.uniforms.light.value.lerp(target.set(f[s.ex > 0.5 && c === 'deep' ? 'field' : c]), d(6))
        m.position.x = near * n * (-0.045 - s.ry * 0.05 + fling.x * 0.62 + Math.cos(a) * twirl.a * 0.3)
        m.position.y = Math.max(-0.06, near * n * (0.012 + fling.y * 0.45 + Math.sin(a) * twirl.a * 0.2))
      })
    }

    // The rack comes into view under the person and tips so that its roof shows. The active server slides out.
    rack.visible = s.ex > 0.01
    rack.rotation.set(lerp(-0.35, 0.44 + ny * 0.06, s.ex), s.rz, 0)
    s.rz += (-0.5 + nx * 0.16 - s.rz) * d(7)
    units.forEach((g, i) => {
      s.out[i] += ((st.active === i && s.ex > 0.85 ? 1 : 0) - s.out[i]) * d(6)
      g.position.set(0, -0.16 - U / 2 - 0.05 - i * STEP, s.out[i] * 1.4)
    })
    discs.forEach((c) => { c.rotation.y = t * 0.004 })
    caps.update(t, dt, { viewW, viewH, narrow, show: st.mode === 'end' ? 0 : clamp(1 - st.explode * 1.5), up: (scrollY / vh) * viewH, f, ease: d(6) })

    colours.forEach(([m, k]) => m.color.lerp(target.set(f[k]), d(6)))
    if (rack.visible && t - s.drawnAt > 32) { s.drawnAt = t; panel.draw(t, f, s.ex > 0.85 ? st.active : -1); tex.needsUpdate = true }
    renderer.render(scene, cam)
    if (you) first = false
  })

  return () => { stop(); offs.forEach((o) => o()); caps.dispose(); removeEventListener('resize', size); renderer.dispose(); pm.dispose() }
}
