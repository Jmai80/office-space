import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────
// Spretigheter – dekaler som smutsar ner rummet. En dekal = platt,
// delvis genomskinlig quad med canvas-textur, lagd OVANPÅ en yta.
// Slumpas EN gång vid bygget (fast palett, varierad form).
// ─────────────────────────────────────────────────────────────

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

// Delad kärna: genomskinlig canvas + anroparens ritning → dekalmaterial.
function decalMaterial(px, py, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = px
  canvas.height = py
  const ctx = canvas.getContext('2d')
  // Vi fyller INTE bakgrunden – canvas är genomskinlig från start,
  // så bara strecken syns (alfa-silhuett, som Rug.js).
  draw(ctx, px, py)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace

  return new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,       // släpp igenom de genomskinliga delarna
    depthWrite: false,       // dekaler skriver inte djup (som glaset)
    roughness: 0.9,
    polygonOffset: true,     // knuffa mot kameran i djuptestet...
    polygonOffsetFactor: -2, // ...så ytan under inte blinkar igenom
    polygonOffsetUnits: -2,
  })
}

// GOLVDEKAL: fällt platt, slumpvridet, nudgat strax över golvet.
function floorDecal(width, height, material) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.rotation.z = rand(0, Math.PI * 2) // varje fläck åt sitt håll
  mesh.position.y = 0.006 // strax över bart golv (mattor 0.008, kakel 0.02)
  return mesh
}

// VÄGGDEKAL: stående plan, vänt mot +z. Placeras nudgat + rotation.y.
function wallDecal(width, height, material) {
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
}

// ── väggklotter: darriga pennstreck + ibland en smiley eller spiral ──
export function createWallScribble({ width = 0.6, height = 0.5 } = {}) {
  const inks = ['#1f3a8a', '#222222', '#8a2f2f'] // blå, svart, urblekt röd
  const material = decalMaterial(256, 220, (ctx, w, h) => {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    // 2–4 klottrade "textrader"
    const lines = 2 + Math.floor(rand(0, 3))
    for (let i = 0; i < lines; i++) {
      ctx.strokeStyle = pick(inks)
      ctx.globalAlpha = rand(0.55, 0.85)
      ctx.lineWidth = rand(2, 4)
      const y = 40 + i * rand(28, 42)
      let x = 24
      ctx.beginPath()
      ctx.moveTo(x, y)
      while (x < w - 30) {
        x += rand(14, 26)
        ctx.lineTo(x, y + rand(-8, 8)) // darr = handskrift
      }
      ctx.stroke()
    }

    // en doodle ovanpå: smiley ELLER spiral
    ctx.globalAlpha = rand(0.6, 0.85)
    ctx.strokeStyle = pick(inks)
    ctx.lineWidth = rand(3, 5)
    if (Math.random() < 0.5) {
      const cx = rand(60, w - 60), cy = rand(60, h - 60), r = rand(22, 34)
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(cx - r * 0.4, cy - r * 0.3, 3, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(cx + r * 0.4, cy - r * 0.3, 3, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.1, r * 0.55, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke()
    } else {
      const cx = rand(60, w - 60), cy = rand(60, h - 60)
      ctx.beginPath()
      for (let a = 0; a < Math.PI * 6; a += 0.2) {
        const rr = a * rand(2.2, 3.2)
        const px = cx + Math.cos(a) * rr
        const py = cy + Math.sin(a) * rr
        a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
      }
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })

  return wallDecal(width, height, material)
}

// ── golvfläck: kaffe-ring eller urblekt vattenfläck ──
export function createFloorStain({ size = 0.5 } = {}) {
  const isCoffee = Math.random() < 0.6
  const material = decalMaterial(256, 256, (ctx, w) => {
    const cx = w / 2, cy = w / 2

    // oregelbunden blöt fläck: en darrig fylld kurva
    ctx.fillStyle = isCoffee ? '#5b3a1e' : '#6b7075'
    ctx.globalAlpha = rand(0.18, 0.30)
    const blobR = rand(70, 95)
    ctx.beginPath()
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 9) {
      const rr = blobR * rand(0.75, 1.1)
      const px = cx + Math.cos(a) * rr
      const py = cy + Math.sin(a) * rr
      a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()

    // mörk torkkant – bara kaffe
    if (isCoffee) {
      ctx.globalAlpha = rand(0.35, 0.5)
      ctx.strokeStyle = '#3f2712'
      ctx.lineWidth = rand(4, 7)
      ctx.beginPath()
      ctx.ellipse(cx, cy, blobR * 0.85, blobR * 0.8, rand(0, 1), 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })

  return floorDecal(size, size, material)
}