import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Shape, Path, ExtrudeGeometry, ShapeGeometry,
  CylinderGeometry, TorusGeometry, PlaneGeometry, ShaderMaterial, TextureLoader, Vector2, MeshStandardMaterial, MeshPhysicalMaterial,
  MeshBasicMaterial, CanvasTexture, SRGBColorSpace, PMREMGenerator, DirectionalLight, Color, NeutralToneMapping,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { sig, calm, on, onFrame } from './signals.js'
import { FINISHES, current } from './finish.js'
import { createScreen } from './screen.js'
import photo from './abdessamad.webp'

const W = 2.5, H = 3.0, R = 0.78 // size and corner radius of a layer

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

  const rig = new Group(), pile = new Group(), person = new Group()
  rig.add(pile, person); scene.add(rig)
  const layers = Array.from({ length: 5 }, () => { const g = new Group(); pile.add(g); return g })
  const [glass, logic, data, crates, core] = layers
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m }

  // 1. Interface: the live screen that the cutout stands on
  const screen = createScreen()
  const tex = new CanvasTexture(screen.canvas)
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

  const s = { x: 0, y: 0, k: 1, ex: 0, ry: 0, rz: 0, at: 0, lift: [0, 0, 0, 0, 0], drawnAt: 0 }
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
    let hx = 0, hy = -viewH * 0.55, hk = Math.min((viewH * 0.86) / PH, (viewW * 0.44) / PW)
    if (narrow) { hy = -viewH * 0.27; hk = Math.min((viewH * 0.6) / PH, (viewW * 0.98) / PW) }
    if (st.mode === 'end') {
      hx = narrow ? 0 : viewW * 0.27
      hy = narrow ? -viewH * 0.09 : -viewH * 0.55
      hk = narrow ? Math.min((viewH * 0.48) / PH, (viewW * 0.9) / PW) : Math.min((viewH * 0.9) / PH, (viewW * 0.42) / PW)
    }
    const ex = narrow ? 0 : viewW * 0.22, ey = viewH * (narrow ? 0.17 : 0.02), ek = Math.min((viewH * (narrow ? 0.066 : 0.116)), (viewW * (narrow ? 0.8 : 0.4)) / PW)
    s.x += (lerp(hx, ex, e) - s.x) * d(9)
    s.y += (lerp(hy, ey, e) - s.y) * d(9)
    s.k += (lerp(hk, ek, e) - s.k) * d(9)
    s.ex += (e - s.ex) * d(9)
    s.at += (st.active - s.at) * d(7)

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

    // The pile comes into view under the photo, tips towards the viewer and opens
    pile.visible = s.ex > 0.01
    s.rz += (0.62 + nx * 0.14 - s.rz) * d(7)
    pile.rotation.set(lerp(-1.75, -1.0 + ny * 0.07, s.ex), 0, 0) // edge-on at first, so nothing shows behind the photo
    layers.forEach((g, i) => {
      s.lift[i] = i ? clamp(1 - Math.abs(s.at - i)) * s.ex : 0
      g.rotation.z = s.rz
      g.position.set(0, s.lift[i] * -0.75, lerp(-0.13 * i, -0.84 * i, s.ex) - 0.0625)
      g.scale.setScalar(1 + s.lift[i] * 0.1)
    })
    discs.forEach((c, i) => { c.rotation.y = t * 0.0012 * (i % 2 ? 1 : -1) })

    colours.forEach(([m, k]) => m.color.lerp(target.set(f[k]), d(6)))
    if (pile.visible && t - s.drawnAt > 32) { s.drawnAt = t; screen.draw(t, f, st.active); tex.needsUpdate = true }
    renderer.render(scene, cam)
    if (you) first = false
  })

  return () => { stop(); offs.forEach((o) => o()); removeEventListener('resize', size); renderer.dispose(); pm.dispose() }
}
