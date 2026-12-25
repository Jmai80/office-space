import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────
// Ytor: alla material i huset kommer härifrån. Varje yta är TRE bilder
// ritade ur samma höjdkarta: färg, normal (hur ytan lutar) och råhet
// (hur blank den är). Det är de två sista som gör skillnaden – färgen
// berättar vad det är, normal + råhet berättar hur det känns.
// Texturerna är gråskala runt vitt och DELAS; materialets color tonar.
// ─────────────────────────────────────────────────────────────

function rng(seed) { // mulberry32: samma frö → samma yta varje laddning
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// kaklingsbart brus 0–1: rutnät av slumptal, mjukt interpolerat, flera lager
function noise(size, px, py, octaves, seed) {
  const out = new Float32Array(size * size)
  const rand = rng(seed)
  let amp = 1, sum = 0
  for (let o = 0; o < octaves; o++) {
    const nx = Math.min(px << o, size), ny = Math.min(py << o, size)
    const lat = new Float32Array(nx * ny).map(() => rand())
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * ny, y0 = Math.floor(fy), y1 = (y0 + 1) % ny
      let ty = fy - y0; ty = ty * ty * (3 - 2 * ty)
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * nx, x0 = Math.floor(fx), x1 = (x0 + 1) % nx
        let tx = fx - x0; tx = tx * tx * (3 - 2 * tx)
        const a = lat[y0 * nx + x0] * (1 - tx) + lat[y0 * nx + x1] * tx
        const b = lat[y1 * nx + x0] * (1 - tx) + lat[y1 * nx + x1] * tx
        out[y * size + x] += (a * (1 - ty) + b * ty) * amp
      }
    }
    sum += amp
    amp *= 0.5
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum
  return out
}

function toTexture(size, fill, srgb) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(size, size)
  fill(img.data)
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8 // skärpa på golv sedda i flack vinkel
  return tex
}

// shade(x, y, i) → { h, c: [r,g,b] 0–1, r: råhet 0–1 }
function buildSurface({ size, meters, bump, shade }) {
  const n = size * size
  const H = new Float32Array(n), C = new Float32Array(n * 3), R = new Float32Array(n)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const s = shade(x, y, i)
    H[i] = s.h; R[i] = s.r
    C[i * 3] = s.c[0]; C[i * 3 + 1] = s.c[1]; C[i * 3 + 2] = s.c[2]
  }
  const map = toTexture(size, (d) => {
    for (let i = 0; i < n; i++) {
      d[i * 4] = C[i * 3] * 255; d[i * 4 + 1] = C[i * 3 + 1] * 255
      d[i * 4 + 2] = C[i * 3 + 2] * 255; d[i * 4 + 3] = 255
    }
  }, true)
  const normalMap = toTexture(size, (d) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x
      const l = H[y * size + ((x + size - 1) % size)], r = H[y * size + ((x + 1) % size)]
      const u = H[((y + size - 1) % size) * size + x], b = H[((y + 1) % size) * size + x]
      const nx = (l - r) * bump, ny = (b - u) * bump
      const len = Math.hypot(nx, ny, 1)
      d[i * 4] = (nx / len * 0.5 + 0.5) * 255
      d[i * 4 + 1] = (ny / len * 0.5 + 0.5) * 255
      d[i * 4 + 2] = (1 / len * 0.5 + 0.5) * 255
      d[i * 4 + 3] = 255
    }
  })
  const roughnessMap = toTexture(size, (d) => {
    for (let i = 0; i < n; i++) {
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = R[i] * 255
      d[i * 4 + 3] = 255
    }
  })
  for (const t of [map, normalMap, roughnessMap]) t.repeat.set(1 / meters[0], 1 / meters[1])
  return { map, normalMap, roughnessMap }
}

const cache = {}
const surface = (name, make) => (cache[name] ??= buildSurface(make()))
const grey = (v) => [v, v, v]
const clamp = (v) => Math.min(1, Math.max(0, v))

const plaster = () => surface('plaster', () => {
  const S = 512, big = noise(S, 3, 3, 4, 11), peel = noise(S, 90, 90, 2, 12)
  return { size: S, meters: [2, 2], bump: 1.5, shade: (x, y, i) => ({
    h: peel[i] + big[i] * 0.6, c: grey(0.93 + big[i] * 0.07), r: 0.78 + peel[i] * 0.18,
  }) }
})

const wood = () => surface('wood', () => {
  const S = 512
  const grain = noise(S, 3, 70, 3, 21), wave = noise(S, 2, 7, 3, 22), pores = noise(S, 14, 250, 1, 23)
  return { size: S, meters: [1.3, 0.55], bump: 1.1, shade: (x, y, i) => {
    const rings = 0.5 + 0.5 * Math.sin((y / S) * Math.PI * 2 * 9 + wave[i] * 14) // årsringar som vandrar
    const v = 0.74 + rings * 0.13 + grain[i] * 0.2 - (pores[i] > 0.78 ? 0.12 : 0)
    return { h: grain[i] * 0.6 + rings * 0.15 - (pores[i] > 0.78 ? 0.4 : 0),
      c: [clamp(v * 1.02), clamp(v), clamp(v * 0.96)], r: 0.62 + grain[i] * 0.3 }
  } }
})

const fabric = () => surface('fabric', () => {
  const S = 256, fuzz = noise(S, 64, 64, 2, 31), big = noise(S, 3, 3, 3, 32)
  return { size: S, meters: [0.16, 0.16], bump: 2.4, shade: (x, y, i) => {
    const k = Math.PI * 2 * 32 / S
    const over = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 // väv: över, under, över
    const h = over ? Math.abs(Math.sin(x * k / 2)) : Math.abs(Math.sin(y * k / 2))
    return { h: h * 0.8 + fuzz[i] * 0.4, c: grey(0.72 + h * 0.16 + big[i] * 0.12), r: 0.96 }
  } }
})

const brushed = () => surface('brushed', () => {
  const S = 256, lines = noise(S, 2, 128, 2, 41)
  return { size: S, meters: [0.5, 0.5], bump: 0.25, shade: (x, y, i) => ({
    h: lines[i], c: grey(0.93 + lines[i] * 0.07), r: 0.7 + lines[i] * 0.3 }) }
})

const stone = () => surface('stone', () => {
  const S = 512, big = noise(S, 4, 4, 5, 51), fine = noise(S, 120, 120, 2, 52)
  return { size: S, meters: [1, 1], bump: 1.8, shade: (x, y, i) => ({
    h: fine[i] + big[i], c: grey(0.68 + big[i] * 0.24 + fine[i] * 0.08), r: 0.75 + fine[i] * 0.2 }) }
})

const marble = () => surface('marble', () => {
  const S = 512, a = noise(S, 3, 3, 5, 61), b = noise(S, 5, 5, 4, 62)
  return { size: S, meters: [1, 1], bump: 0.15, shade: (x, y, i) => {
    const vein = Math.pow(1 - Math.abs(a[i] - 0.5) * 2, 14) * 0.24 * b[i] * 1.6
    return { h: a[i], c: [0.97 - vein, 0.97 - vein, 0.98 - vein * 0.85], r: 0.9 }
  } }
})

const carpet = () => surface('carpet', () => {
  // textilplattor 50 × 50 cm, varannan lagd på tvären – som på riktiga kontor
  const S = 1024, T = S / 4, R = rng(70)
  const tone = Array.from({ length: 16 }, () => R())
  const a = noise(S, 400, 130, 2, 71), b = noise(S, 130, 400, 2, 72)
  const fuzz = noise(S, 512, 512, 1, 73), wear = noise(S, 3, 3, 4, 74)
  return { size: S, meters: [2, 2], bump: 2.2, shade: (x, y, i) => {
    const tx = Math.floor(x / T), ty = Math.floor(y / T)
    const loop = (tx + ty) % 2 ? a[i] : b[i]
    const ex = Math.min(x % T, T - 1 - (x % T)), ey = Math.min(y % T, T - 1 - (y % T))
    const seam = Math.min(ex, ey) < 1.5 ? 1 : 0
    const v = 0.62 + loop * 0.17 + fuzz[i] * 0.13 + (tone[ty * 4 + tx] - 0.5) * 0.05
      + ((tx + ty) % 2 ? 0.02 : 0) + (wear[i] - 0.5) * 0.12 - seam * 0.14
    return { h: loop * 0.7 + fuzz[i] * 0.7 - seam * 1.2, c: [clamp(v), clamp(v * 1.01), clamp(v * 1.03)], r: 0.97 }
  } }
})

const vinyl = () => surface('vinyl', () => {
  // korridorens linoleum: små flingor i dova toner, halvblank och sliten
  const S = 1024, base = noise(S, 4, 4, 4, 81), wear = noise(S, 6, 6, 5, 82)
  const chip = noise(S, 150, 150, 1, 83), chip2 = noise(S, 110, 110, 1, 84)
  return { size: S, meters: [2.4, 2.4], bump: 0.25, shade: (x, y, i) => {
    let v = 0.8 + base[i] * 0.1
    if (chip[i] > 0.72) v -= 0.17
    if (chip2[i] > 0.75) v += 0.1
    const seam = x < 2 || y < 2 ? 0.25 : 0
    return { h: base[i] - seam * 6, c: [clamp(v - seam), clamp(v * 0.985 - seam), clamp(v * 0.95 - seam)],
      r: 0.42 + wear[i] * 0.55 }
  } }
})

const acoustic = () => surface('acoustic', () => {
  // undertak: 60 cm mineralullsplattor i T-profil, nålhål och sprickor
  const S = 512, T = S / 2, pit = noise(S, 128, 128, 1, 91), big = noise(S, 4, 4, 4, 92)
  const R = rng(93), tone = Array.from({ length: 4 }, () => R())
  return { size: S, meters: [1.2, 1.2], bump: 1.6, shade: (x, y, i) => {
    const e = Math.min(x % T, T - 1 - (x % T), y % T, T - 1 - (y % T))
    if (e < 5) return { h: 1.1, c: grey(0.9), r: 0.5 }          // profilen
    if (e < 8) return { h: 0.2, c: grey(0.42), r: 1 }           // skuggfogen
    const hole = pit[i] > 0.8 ? 1 : 0
    const v = 0.86 + big[i] * 0.09 - hole * 0.3 + tone[Math.floor(y / T) * 2 + Math.floor(x / T)] * 0.035
    return { h: 0.8 - hole * 0.6, c: [v, v * 0.99, v * 0.96], r: 1 }
  } }
})

// ── materialfabrikerna ──
const mat = (set, color, extra, normal = 1) => new THREE.MeshStandardMaterial({
  ...set, color, normalScale: new THREE.Vector2(normal, normal), ...extra })

export const plasterMat = (color) => mat(plaster(), color, { roughness: 1 }, 0.16)
export const woodMat = (color, extra) => mat(wood(), color, { roughness: 0.72, ...extra }, 0.5)
export const fabricMat = (color, extra) => mat(fabric(), color, { roughness: 1, ...extra }, 0.8)
export const metalMat = (color, extra) => mat(brushed(), color, { metalness: 0.6, roughness: 0.42, ...extra }, 0.5)
export const stoneMat = (color, extra) => mat(stone(), color, { roughness: 1, ...extra }, 0.8)
export const marbleMat = (color, extra) => mat(marble(), color, { roughness: 0.34, ...extra }, 0.4)
export const carpetMat = (color) => mat(carpet(), color, { roughness: 1 }, 0.9)
export const vinylMat = (color) => mat(vinyl(), color, { roughness: 0.55 }, 0.6)
export const ceilingMat = (color) => mat(acoustic(), color, { roughness: 1 }, 0.8)
// lackerad plåt / plast: slät, med ett lager klarlack ovanpå
export const lacquerMat = (color, extra) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.18, ...extra })
export const porcelainMat = (color, extra) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05, ...extra })
export const glassMat = (color = 0x26302f, extra) => new THREE.MeshStandardMaterial({
  color, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0,
  envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false, ...extra })

// textilens normaler på en yta som redan har egen färgbild (mattor)
export const weaveNormal = () => fabric().normalMap

// Kakel: 2 × 2 plattor, rundade kanter ner mot fogen, liten tonskillnad
const tileCache = {}
export function tileSurface(colorA, colorB, grout) {
  return (tileCache[colorA + colorB + grout] ??= (() => {
    const lin = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }
    const A = lin(colorA), B = lin(colorB), G = lin(grout)
    const S = 512, T = S / 2, glaze = noise(S, 5, 5, 3, 101)
    return buildSurface({ size: S, meters: [1, 1], bump: 3, shade: (x, y, i) => {
      const e = Math.min(x % T, T - 1 - (x % T), y % T, T - 1 - (y % T))
      if (e < 4) return { h: 0, c: G.map((v) => v * 0.8), r: 1 }
      const c = (Math.floor(x / T) + Math.floor(y / T)) % 2 ? B : A
      const v = 0.95 + glaze[i] * 0.08
      return { h: Math.min(1, (e - 4) / 9) + glaze[i] * 0.35, c: c.map((k) => clamp(k * v)), r: 0.25 + glaze[i] * 0.15 }
    } })
  })())
}
