import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// ─────────────────────────────────────────────────────────────
// Geometrihjälpare. Inget i verkligheten har knivskarpa kanter: en fas
// på några millimeter fångar en ljusstrimma, och den strimman är det
// ögat läser som "riktigt föremål" i stället för "låda".
// ─────────────────────────────────────────────────────────────

// UV i METER i stället för 0–1 per sida. Då får ett bord och en vägg
// samma täthet på ådring/puts, och texturen styr själv sin skala.
// u läggs längs lådans längsta håll → träets ådring följer plankan.
export function meterUV(geo, w, h, d) {
  const pos = geo.attributes.position
  const nor = geo.attributes.normal
  const uv = geo.attributes.uv
  const ou = Math.random() * 7, ov = Math.random() * 7 // egen bit av brädan
  const size = [w, h, d]
  for (let i = 0; i < pos.count; i++) {
    const n = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))]
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)]
    const skip = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2
    let [a, b] = [0, 1, 2].filter((k) => k !== skip)
    if (size[b] > size[a]) [a, b] = [b, a]
    uv.setXY(i, p[a] + ou, p[b] + ov)
  }
  return geo
}

// Ersätter BoxGeometry i möblerna: samma mått, men fasade kanter.
export function softBox(w, h, d, radius, segments = 1) {
  const min = Math.min(w, h, d)
  const r = Math.min(radius ?? Math.min(min * 0.22, 0.009), min * 0.49)
  return meterUV(new RoundedBoxGeometry(w, h, d, segments, r), w, h, d)
}

// Skarp låda med meter-UV – väggar, där hörnen ändå möts.
export function meterBox(w, h, d) {
  return meterUV(new THREE.BoxGeometry(w, h, d), w, h, d)
}

// Kropp av tvärsnitt: en lista ovaler på olika höjd som kläs med hud.
// ring = [y, halvbredd x, halvdjup z, förskjutning z?, kantighet?]
// kantighet 2 = ellips, 3–4 = rundad fyrkant (bröstkorg, sko)
export function loft(rings, segments = 28) {
  const pos = [], uv = [], idx = []
  // mellan de angivna ovalerna läggs två till på en mjuk kurva (Catmull-Rom)
  const key = rings.map(([y, x, z, o = 0, k = 2]) => [y, x, z, o, k])
  rings = []
  key.forEach((b, i) => {
    rings.push(b)
    const c = key[i + 1]
    if (!c) return
    const a = key[i - 1] ?? b, d = key[i + 2] ?? c
    for (const t of [1 / 3, 2 / 3]) {
      rings.push(b.map((v, j) => {
        const smooth = 0.5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t + (3 * v - a[j] - 3 * c[j] + d[j]) * t ** 3)
        return Math.min(Math.max(smooth, Math.min(v, c[j]) - 0.004), Math.max(v, c[j]) + 0.004)
      }))
    }
  })
  const first = rings[0], last = rings[rings.length - 1]
  const all = [[first[0], 0.0001, 0.0001, first[3]], ...rings, [last[0], 0.0001, 0.0001, last[3]]]
  all.forEach(([y, rx, rz, oz = 0, k = 2], r) => {
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      pos.push(Math.sign(c) * Math.abs(c) ** (2 / k) * rx, y, Math.sign(s) * Math.abs(s) ** (2 / k) * rz + oz)
      uv.push((i / segments) * Math.PI * (rx + rz), y)
      if (r < all.length - 1 && i < segments) {
        const p = r * (segments + 1) + i, q = p + segments + 1
        idx.push(p, q, p + 1, q, q + 1, p + 1)
      }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(first[0] < last[0] ? idx : idx.reverse())
  g.computeVertexNormals()
  // sömmen: första och sista kolumnen är samma punkt och ska dela normal
  const n = g.attributes.normal
  for (let r = 0; r < all.length; r++) {
    const a = r * (segments + 1), b = a + segments
    const v = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize()
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z)
  }
  return g
}

// Ritduk med högre upplösning: samma koordinater som förut, k gånger
// fler pixlar. Skyltar och tavlor tål att man går nära.
export function sharp(canvas, k = 3) {
  canvas.width *= k
  canvas.height *= k
  const ctx = canvas.getContext('2d')
  ctx.scale(k, k)
  return ctx
}

// Smält ihop syskon som delar material till EN mesh. Ett tangentbord är
// 65 tangenter men behöver inte vara 65 ritorder. Allt som någon håller i
// lämnas ifred: delar i userData, delar med egen onBeforeRender, delar med barn.
export function fuse(root) {
  const held = new Set()
  root.traverse((o) => { for (const v of Object.values(o.userData)) if (v?.isObject3D) held.add(v) })
  const parents = []
  root.traverse((o) => { if (o.children.length > 1) parents.push(o) })
  for (const parent of parents) {
    const sets = new Map()
    for (const o of parent.children) {
      if (!o.isMesh || o.type !== 'Mesh' || o.children.length || !o.visible || held.has(o)) continue
      if (Object.hasOwn(o, 'onBeforeRender') || Array.isArray(o.material) || o.material.transparent) continue
      const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, Object.keys(o.geometry.attributes).sort()].join()
      if (!sets.has(key)) sets.set(key, [])
      sets.get(key).push(o)
    }
    for (const list of sets.values()) {
      if (list.length < 2) continue
      const mesh = new THREE.Mesh(mergeGeometries(list.map((o) => {
        o.updateMatrix()
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        return g.applyMatrix4(o.matrix)
      })), list[0].material)
      mesh.castShadow = list[0].castShadow
      mesh.receiveShadow = list[0].receiveShadow
      mesh.renderOrder = list[0].renderOrder
      for (const o of list) { o.removeFromParent(); o.geometry.dispose() }
      parent.add(mesh)
    }
  }
}
