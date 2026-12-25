import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { wallSpecs } from '../Floorplan.js'
import { ceilingMat } from './Ytor.js'

// ─────────────────────────────────────────────────────────────
// Takbelysningen. ~45 lysrörsarmaturer som riktiga lampor hade sänkt
// vilken dator som helst, så ljuset BAKAS en gång vid start: för varje
// ruta på 12 cm i huset räknar vi ut hur mycket ljus som når dit, och
// från vilket håll. Väggar stoppar strålen, dörröppningar släpper
// igenom lite. Resultatet är två små bilder av huset sett uppifrån som
// alla material slår i – priset per bildruta är detsamma oavsett om
// huset har fem lampor eller femhundra.
// ─────────────────────────────────────────────────────────────

const HOUSE = 40, N = 320, CEIL = 3

const COOL = [0.84, 0.95, 1.0]
const NEUTRAL = [1.0, 0.97, 0.88]
const WARM = [1.0, 0.89, 0.72]

// [x, z, färg, styrka, grupp?]  styrka 0 = trasigt rör (armaturen finns kvar)
const PANELS = [
  // norr: teknikrum | entré med spegeln | kontorslandskap
  [-17, -17, COOL, 0.75], [-12, -17, COOL, 0.75], [-17, -11, COOL, 0], [-12, -11, COOL, 0.7],
  [-3.6, -16.8, NEUTRAL, 0.9], [3, -16.8, NEUTRAL, 0.9], [-3.6, -11.2, NEUTRAL, 0.8], [3, -11.2, NEUTRAL, 0.5],
  [9.6, -17, NEUTRAL, 1], [13.8, -17, NEUTRAL, 1], [18, -17, NEUTRAL, 0],
  [9.6, -11.4, NEUTRAL, 1], [13.8, -11.4, NEUTRAL, 0.9], [18, -11.4, NEUTRAL, 0.8],
  // söder: mötesrum | hallen | biblioteksdelen med bysten
  [-16.2, 12, COOL, 0.8], [-10, 12, COOL, 0.8], [-16.2, 16.2, COOL, 0.8], [-10, 16.2, COOL, 0],
  [-2.4, 11, NEUTRAL, 0.9], [-2.4, 17, NEUTRAL, 0.9], [3.6, 11, NEUTRAL, 0.9], [3.6, 17, NEUTRAL, 0],
  [9, 11, NEUTRAL, 0.85], [9, 17, NEUTRAL, 0.85], [15, 11.4, WARM, 0.85], [15, 17, WARM, 0.85],
  // öster: fikarum + pentry
  [11, -5, WARM, 0.95], [11, 0, WARM, 0.8], [11, 5, WARM, 0.8],
  [16, -5, WARM, 1], [16.8, 0.4, WARM, 0.85], [18.2, 6, NEUTRAL, 1],
  // väster: arbetsrum (egen grupp – strömbrytaren rår på den) + badrum
  [-17, -5, WARM, 0.6, 'west'], [-11, -5, WARM, 0.6, 'west'],
  [-17, 1, WARM, 0.55, 'west'], [-11, 1, WARM, 0.55, 'west'],
  [-17, 6, COOL, 0.62], [-12.2, 6, COOL, 0.62],
  // mittenrummet
  [-3, -3, NEUTRAL, 0.7], [3, -3, NEUTRAL, 0.7], [-3, 3, NEUTRAL, 0], [3, 3, NEUTRAL, 0.7],
  // korridoren: glest, med mörker mellan öarna
  [-4.2, -7, NEUTRAL, 0.62], [4.2, -7, NEUTRAL, 0.62], [-4.2, 7, NEUTRAL, 0.62], [4.2, 7, NEUTRAL, 0.62],
  [7, 0, NEUTRAL, 0.6], [-7, -3.6, NEUTRAL, 0.4],
]

export const panels = PANELS.map(([x, z, color, power, group]) => ({ x, z, color, power, group }))

// ── bakningen ──
function wallSegments() {
  const specs = [...wallSpecs(),
    { x1: -20, z1: 4.4, x2: -8, z2: 4.4, doors: [{ at: -10.5, width: 0.9 }], leak: 0.12 }] // badrumsväggen
  return specs.map((s) => {
    const h = s.z1 === s.z2
    return { h, c: h ? s.z1 : s.x1, a: Math.min(h ? s.x1 : s.z1, h ? s.x2 : s.z2),
      b: Math.max(h ? s.x1 : s.z1, h ? s.x2 : s.z2), doors: s.doors ?? [], leak: s.leak ?? 0.5 }
  })
}

function visibility(walls, x0, z0, x1, z1) {
  let v = 1
  for (const w of walls) {
    const p0 = w.h ? z0 : x0, p1 = w.h ? z1 : x1
    if ((p0 - w.c) * (p1 - w.c) >= 0) continue
    const t = (w.c - p0) / (p1 - p0)
    const s = w.h ? x0 + (x1 - x0) * t : z0 + (z1 - z0) * t
    if (s < w.a || s > w.b) continue
    if (!w.doors.some((d) => Math.abs(s - d.at) < d.width / 2)) return 0
    v *= w.leak // överstycket klipper det mesta av takljuset
  }
  return v
}

function bake() {
  const walls = wallSegments()
  const live = panels.filter((p) => p.power > 0)
  const rgb = new Float32Array(N * N * 4) // a = västra gruppens andel
  const dir = new Float32Array(N * N * 4)
  const solid = new Uint8Array(N * N)
  const world = (i) => ((i + 0.5) / N - 0.5) * HOUSE

  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = world(i), z = world(j), k = (j * N + i) * 4
    for (const w of walls) {
      const p = w.h ? z : x, s = w.h ? x : z
      if (Math.abs(p - w.c) < 0.1 && s > w.a && s < w.b && !w.doors.some((d) => Math.abs(s - d.at) < d.width / 2)) solid[j * N + i] = 1
    }
    let total = 0
    for (const p of live) {
      const dx = p.x - x, dz = p.z - z, r2 = dx * dx + dz * dz
      if (r2 > 110) continue
      // två prov längs röret → skuggkanten blir mjuk
      const v = (visibility(walls, x, z, p.x - 0.4, p.z - 0.15) + visibility(walls, x, z, p.x + 0.4, p.z + 0.15)) / 2
      if (!v) continue
      const h2 = CEIL * CEIL
      const e = p.power * v * Math.pow(h2 / (r2 + h2), 1.6) * (1 - r2 / 110)
      const len = Math.sqrt(r2 + h2)
      if (p.group === 'west') rgb[k + 3] += e
      else for (let c = 0; c < 3; c++) rgb[k + c] += e * p.color[c]
      dir[k] += e * dx / len; dir[k + 1] += e * CEIL / len; dir[k + 2] += e * dz / len
      total += e
    }
    if (total) for (let c = 0; c < 3; c++) dir[k + c] /= total
    else dir[k + 1] = 1
  }

  // studsljus: låt ljuset sippra ut i sidled, men aldrig genom vägg
  let a = Float32Array.from(rgb), b = new Float32Array(rgb.length)
  for (let pass = 0; pass < 70; pass++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const id = j * N + i, k = id * 4
      if (solid[id]) continue
      let n = 0, s0 = 0, s1 = 0, s2 = 0, s3 = 0
      for (const o of [i > 1 ? -2 : 0, i < N - 2 ? 2 : 0, j > 1 ? -2 * N : 0, j < N - 2 ? 2 * N : 0]) {
        const q = id + o
        if (solid[q] || solid[id + o / 2]) continue
        n++; s0 += a[q * 4]; s1 += a[q * 4 + 1]; s2 += a[q * 4 + 2]; s3 += a[q * 4 + 3]
      }
      n = n || 1
      b[k] = s0 / n; b[k + 1] = s1 / n; b[k + 2] = s2 / n; b[k + 3] = s3 / n
    }
    ;[a, b] = [b, a]
  }
  for (let k = 0; k < rgb.length; k++) rgb[k] = rgb[k] * 0.8 + a[k] * 0.4

  // rutor inne i väggarna lånar från närmaste granne, annars mörka lister
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const id = j * N + i
    if (!solid[id]) continue
    for (const o of [-1, 1, -N, N, -2, 2]) {
      const q = id + o
      if (q >= 0 && q < N * N && !solid[q]) {
        for (let c = 0; c < 4; c++) { rgb[id * 4 + c] = rgb[q * 4 + c]; dir[id * 4 + c] = dir[q * 4 + c] }
        break
      }
    }
  }

  const tex = (data) => {
    const half = new Uint16Array(data.length)
    for (let i = 0; i < data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i])
    const t = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType)
    t.magFilter = t.minFilter = THREE.LinearFilter
    t.needsUpdate = true
    return t
  }
  return [tex(rgb), tex(dir)]
}

// ── kopplingen: varje MeshStandardMaterial i spelet får ljuskartan ──
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
white.needsUpdate = true
const uniforms = {
  uFieldRGB: { value: null },
  uFieldDir: { value: null },
  uContact: { value: white },
  uWest: { value: 1 },
  uPower: { value: [1, 1, 1, 1, 1, 1] }, // en propp per rum, se ZONES
}

const PARS = /* glsl */`
varying vec3 vHouse;
`
const FRAG_PARS = /* glsl */`
varying vec3 vHouse;
uniform sampler2D uFieldRGB, uFieldDir, uContact;
uniform float uWest;
uniform float uPower[6];
float zonePower(vec2 q) { // vilket rum står punkten i?
  if (q.y < -8.0) return uPower[0];
  if (q.y > 8.0) return uPower[1];
  if (q.x > 8.0) return uPower[2];
  if (q.x < -8.0) return uPower[3];
  return max(abs(q.x), abs(q.y)) < 6.0 ? uPower[4] : uPower[5];
}
vec3 houseLight(vec3 p, vec3 n, out float level) {
  // stå en decimeter UT från ytan: väggar ska läsa sitt eget rum
  vec2 uv = (p.xz + n.xz * 0.24) / 40.0 + 0.5;
  vec4 c = texture2D(uFieldRGB, uv);
  vec3 d = texture2D(uFieldDir, uv).xyz;
  float mains = zonePower(p.xz + n.xz * 0.24);
  vec3 e = (c.rgb + vec3(1.0, 0.87, 0.68) * c.a * uWest) * mains + mix(vec3(0.026, 0.034, 0.046), vec3(0.030, 0.034, 0.040), mains);
  // samma lampa står flackare ju högre upp på väggen man kommer
  vec3 L = normalize(vec3(d.x, d.y * max(3.0 - p.y, 0.15) / 3.0, d.z));
  float direct = max(dot(n, L), 0.0);
  float bounce = mix(0.34, 0.42, n.y * 0.5 + 0.5);
  float ao = 1.0;
  if (n.y > 0.7 && p.y < 0.07) ao = texture2D(uContact, p.xz / 40.0 + 0.5).r; // under möblerna
  level = dot(e, vec3(0.33)) * ao;
  return e * (bounce + direct * 0.68) * ao * 3.1416;
}
`

THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (shader) {
  Object.assign(shader.uniforms, uniforms)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>' + PARS)
    .replace('#include <project_vertex>', '#include <project_vertex>\n vHouse = (modelMatrix * vec4(transformed, 1.0)).xyz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>' + FRAG_PARS)
    .replace('#include <lights_fragment_maps>', /* glsl */`
      #include <lights_fragment_maps>
      float houseLevel;
      irradiance += houseLight(vHouse, inverseTransformDirection(normal, viewMatrix), houseLevel);
      // speglingar dämpas av samma karta: inga blanka golv i mörka rum
      iblIrradiance = vec3(0.0);
      radiance *= houseLevel;
      #ifdef USE_CLEARCOAT
        clearcoatRadiance *= houseLevel;
      #endif
    `)
}

// ── proppskåpet: ström per rum. Samma ordning som rooms i main.js ──
export const ZONES = { north: 0, south: 1, east: 2, west: 3, center: 4, corridor: 5 }
const zoneOf = (x, z) => z < -8 ? 0 : z > 8 ? 1 : x > 8 ? 2 : x < -8 ? 3 : Math.max(Math.abs(x), Math.abs(z)) < 6 ? 4 : 5
export const power = uniforms.uPower.value
const tubes = [] // { mat, zone, west }
let westLevel = 1
function updateTubes() {
  for (const t of tubes) t.mat.emissiveIntensity = 1.9 * power[t.zone] * (t.west ? westLevel : 1)
}
export function setPower(zone, level) {
  power[zone] = level
  updateTubes()
}

// Strömbrytaren i väster: 0 = släckt, 1 = tänt
export function setWestLights(level) {
  uniforms.uWest.value = Math.max(level, 0.09) // släckt är mörkt, men man ska hitta ut
  westLevel = level
  updateTubes()
}

// ── det blanka i världen behöver något att spegla: ett litet låtsasrum ──
export function createReflections(renderer) {
  const s = new THREE.Scene()
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 4, 12),
    new THREE.MeshBasicMaterial({ color: 0x4a4a48, side: THREE.BackSide }))
  room.position.y = 0.8
  s.add(room)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ color: 0x23252a }))
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.19
  s.add(floor)
  const tube = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9, 8.4) })
  for (const x of [-3.4, 0, 3.4]) for (const z of [-3.4, 0, 3.4]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.6), tube)
    p.position.set(x, 2.77, z)
    s.add(p)
  }
  const pm = new THREE.PMREMGenerator(renderer)
  const env = pm.fromScene(s, 0.015).texture
  pm.dispose()
  return env
}

// ── kontaktskuggor: fotografera möblerna UNDERIFRÅN en gång, sudda ──
// Mörkret under ett skrivbord är det som ställer det på golvet.
export function bakeContact(renderer, scene, hidden = []) {
  const S = 1024
  const cam = new THREE.OrthographicCamera(-20, 20, 20, -20, 0, 0.95)
  cam.position.y = 0.03           // ovanför mattorna – de är platta och ska inte skugga
  cam.up.set(0, 0, 1)
  cam.lookAt(0, 1, 0)
  cam.updateMatrixWorld()
  const rt = new THREE.WebGLRenderTarget(S, S)
  const depth = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'varying float y; void main(){ vec4 w = modelMatrix * vec4(position,1.); y = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying float y; void main(){ gl_FragColor = vec4(vec3(1.0 - clamp(y, 0., .95) * .8), 1.); }',
  })
  const was = hidden.map((o) => o.visible)
  hidden.forEach((o) => { o.visible = false })
  // Reflektorer och animationer ska inte väckas av en fotografering
  const hooks = []
  scene.traverse((o) => { if (o.isMesh && Object.hasOwn(o, 'onBeforeRender')) { hooks.push([o, o.onBeforeRender]); o.onBeforeRender = () => {} } })
  const bg = scene.background
  scene.background = null
  scene.overrideMaterial = depth
  renderer.setRenderTarget(rt)
  renderer.setClearColor(0x000000, 1)
  renderer.clear()
  renderer.render(scene, cam)
  scene.overrideMaterial = null
  scene.background = bg
  hooks.forEach(([o, f]) => { o.onBeforeRender = f })
  hidden.forEach((o, i) => { o.visible = was[i] })
  const px = new Uint8Array(S * S * 4)
  renderer.readRenderTargetPixels(rt, 0, 0, S, S, px)
  renderer.setRenderTarget(null)
  rt.dispose()

  const src = new Float32Array(S * S)
  for (let i = 0; i < src.length; i++) src[i] = px[i * 4] / 255
  // kameran tittar uppåt, så bilden kan vara spegelvänd mot husets karta
  const probe = new THREE.Vector3(10, 0.5, 5).project(cam) // vart hamnar +x, +z?
  const flipX = probe.x < 0, flipZ = probe.y < 0
  const map = new Float32Array(S * S)
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    map[j * S + i] = src[(flipZ ? S - 1 - j : j) * S + (flipX ? S - 1 - i : i)]
  }
  const blur = (input, r) => {
    let a = input
    for (const [sx, sy] of [[1, S], [S, 1], [1, S], [S, 1]]) { // två varv lådsudd ≈ gauss
      const o = new Float32Array(S * S)
      for (let line = 0; line < S; line++) {
        const base = line * sy
        let sum = 0
        for (let i = -r; i <= r; i++) sum += a[base + Math.min(S - 1, Math.max(0, i)) * sx]
        for (let i = 0; i < S; i++) {
          o[base + i * sx] = sum / (2 * r + 1)
          sum += a[base + Math.min(S - 1, i + r + 1) * sx] - a[base + Math.max(0, i - r) * sx]
        }
      }
      a = o
    }
    return a
  }
  const tight = blur(map, 2), wide = blur(map, 8)
  const out = new Uint8Array(S * S)
  for (let i = 0; i < out.length; i++) out[i] = 255 * (1 - Math.min(0.86, tight[i] * 0.55 + wide[i] * 0.85))
  const tex = new THREE.DataTexture(out, S, S, THREE.RedFormat)
  tex.magFilter = tex.minFilter = THREE.LinearFilter
  tex.needsUpdate = true
  uniforms.uContact.value = tex
}

// ── innertaket med armaturerna ──
export function createCeiling() {
  ;[uniforms.uFieldRGB.value, uniforms.uFieldDir.value] = bake()

  const ceiling = new THREE.Group()
  const plane = new THREE.PlaneGeometry(HOUSE, HOUSE)
  const uv = plane.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * HOUSE, uv.getY(i) * HOUSE)
  const tiles = new THREE.Mesh(plane, ceilingMat('#d8d6cd'))
  tiles.rotation.x = Math.PI / 2
  tiles.position.y = CEIL
  ceiling.add(tiles)

  // bländskyddet: prismaplast med två rör som anas bakom
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#c4c4c0'; ctx.fillRect(0, 0, 256, 128)
  for (const y of [38, 90]) {
    const g = ctx.createLinearGradient(0, y - 26, 0, y + 26)
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g; ctx.fillRect(6, y - 26, 244, 52)
  }
  ctx.fillStyle = 'rgba(90,90,85,0.10)'
  for (let x = 0; x < 256; x += 4) ctx.fillRect(x, 0, 1, 128)
  for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 256, 1)
  const prism = new THREE.CanvasTexture(c)
  prism.colorSpace = THREE.SRGBColorSpace

  const glow = (color, power) => new THREE.MeshStandardMaterial({
    map: prism, color: 0x777777, roughness: 0.4,
    emissive: new THREE.Color(...color), emissiveMap: prism, emissiveIntensity: 1.9 * power })
  const groups = new Map()
  const frames = []
  for (const p of panels) {
    const g = new THREE.PlaneGeometry(1.14, 0.54)
    g.rotateX(Math.PI / 2); g.translate(p.x, CEIL - 0.012, p.z)
    const zone = zoneOf(p.x, p.z)
    const key = p.power ? [zone, p.group, p.color].join() : 'dead'
    if (!groups.has(key)) {
      const mat = glow(p.color, p.power ? 1 : 0)
      groups.set(key, { geos: [], mat })
      if (p.power) tubes.push({ mat, zone, west: p.group === 'west' })
    }
    groups.get(key).geos.push(g)
    for (const [w, d, dx, dz] of [[1.2, 0.03, 0, 0.285], [1.2, 0.03, 0, -0.285], [0.03, 0.6, 0.585, 0], [0.03, 0.6, -0.585, 0]]) {
      const f = new THREE.BoxGeometry(w, 0.02, d)
      f.translate(p.x + dx, CEIL - 0.01, p.z + dz)
      frames.push(f)
    }
  }
  for (const { geos, mat } of groups.values()) {
    ceiling.add(new THREE.Mesh(mergeGeometries(geos), mat))
  }
  ceiling.add(new THREE.Mesh(mergeGeometries(frames), new THREE.MeshStandardMaterial({ color: 0xe4e3dc, roughness: 0.5 })))
  return ceiling
}

// ── de två närmaste armaturerna får vara RIKTIGA lampor med skugga ──
// Styrkan tonas mot tredje närmaste: när en lampa byts ut är den redan
// nere på noll, så bytet syns aldrig.
export function createKeyLights(scene) {
  const lights = [0, 1].map(() => {
    const l = new THREE.SpotLight(0xffffff, 0, 9, 1.12, 0.9, 1.6)
    l.castShadow = true
    l.shadow.mapSize.set(1024, 1024)
    l.shadow.camera.near = 0.2
    l.shadow.bias = -0.0006
    l.shadow.normalBias = 0.03
    l.shadow.radius = 5
    scene.add(l, l.target)
    return l
  })
  const slots = [null, null]
  return (pos) => {
    const lit = panels.filter((p) => p.power > 0 && power[zoneOf(p.x, p.z)] > 0.5
      && (p.group !== 'west' || uniforms.uWest.value > 0.5))
    for (const p of lit) p.d = Math.hypot(p.x - pos.x, p.z - pos.z)
    lit.sort((a, b) => a.d - b.d)
    const near = lit.slice(0, 2)
    for (let i = 0; i < 2; i++) if (!near.includes(slots[i])) slots[i] = null
    for (const p of near) if (!slots.includes(p)) slots[slots.indexOf(null)] = p
    for (let i = 0; i < 2; i++) {
      const p = slots[i]
      if (!p) { lights[i].intensity = 0; continue } // strömlöst
      const w = THREE.MathUtils.smoothstep((lit[2]?.d ?? 99) - p.d, 0, 1.6) * THREE.MathUtils.smoothstep(8 - p.d, 0, 2)
      lights[i].position.set(p.x, CEIL - 0.06, p.z)
      lights[i].target.position.set(p.x, 0, p.z)
      lights[i].target.updateMatrixWorld()
      lights[i].color.setRGB(...p.color)
      lights[i].intensity = 21 * p.power * w
    }
  }
}
