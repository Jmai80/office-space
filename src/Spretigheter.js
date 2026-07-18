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
export function createWallScribble({ width = 0.6, height = 0.5, text } = {}) {
  const inks = ['#1f3a8a', '#222222', '#8a2f2f'] // blå, svart, urblekt röd
  const material = decalMaterial(256, 220, (ctx, w, h) => {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    // ── textläge: klottrad LÄSBAR text istället för abstrakta rader ──
    // Varje tecken ritas för sig med eget darr och egen lutning –
    // fillText på hela strängen ser ut som print, inte som en hand.
    if (text) {
      const ink = pick(inks)
      ctx.fillStyle = ink
      ctx.strokeStyle = ink
      ctx.globalAlpha = rand(0.7, 0.9)
      ctx.font = 'bold 64px "Segoe Print", "Comic Sans MS", cursive'
      ctx.textBaseline = 'middle'
      const chars = [...text]
      const widths = chars.map((c) => ctx.measureText(c).width)
      const total = widths.reduce((a, b) => a + b, 0)
      let x = (w - total) / 2
      for (let i = 0; i < chars.length; i++) {
        ctx.save()
        ctx.translate(x + widths[i] / 2, h / 2 + rand(-5, 5))
        ctx.rotate(rand(-0.09, 0.09))
        ctx.fillText(chars[i], -widths[i] / 2, 0)
        ctx.restore()
        x += widths[i]
      }
      // darrigt dubbelstreck under (muggringens kontrastknep i strecktappning)
      ctx.lineWidth = rand(3, 5)
      for (const dy of [0, 5]) {
        ctx.beginPath()
        let ux = (w - total) / 2 - 8
        ctx.moveTo(ux, h / 2 + 42 + dy + rand(-3, 3))
        while (ux < (w + total) / 2 + 8) {
          ux += rand(18, 30)
          ctx.lineTo(ux, h / 2 + 42 + dy + rand(-4, 4))
        }
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      return // ← textläget slutar HÄR; abstrakt-koden nedanför rör inte detta läge
    }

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
export function createFloorStain({ size = 0.5, kind } = {}) {
  const isCoffee = kind ? kind === 'coffee' : Math.random() < 0.6 // utelämnad kind = slump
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

// ── muggring: kaffekoppens avtryck på en bordsskiva ──
// GOLVDEKAL-typ men läggs på MÖBLER: sätt position.y = skivans ovansida
// + ~0.004 efteråt (floorDecals inbyggda 0.006 gäller bart golv).
export function createMugRing({ size = 0.12 } = {}) {
  const material = decalMaterial(128, 128, (ctx, w) => {
    const cx = w / 2, cy = w / 2, r = w * 0.3
    ctx.lineCap = 'round'

    // huvudringen: darrig cirkel, ibland med en LUCKA (koppen lyftes snett)
    ctx.strokeStyle = '#4a2f18'
    ctx.globalAlpha = rand(0.3, 0.45)
    ctx.lineWidth = rand(4, 7)
    const gap = Math.random() < 0.4 ? rand(0.5, 1.2) : 0
    const start = rand(0, Math.PI * 2)
    ctx.beginPath()
    for (let a = start + gap; a <= start + Math.PI * 2; a += Math.PI / 14) {
      const rr = r * rand(0.95, 1.05)
      const px = cx + Math.cos(a) * rr
      const py = cy + Math.sin(a) * rr
      a === start + gap ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
    }
    ctx.stroke()

    // ibland en andra, blekare ring förskjuten – koppen ställdes ner två gånger
    if (Math.random() < 0.5) {
      ctx.globalAlpha = rand(0.12, 0.2)
      ctx.beginPath()
      ctx.arc(cx + rand(-14, 14), cy + rand(-14, 14), r * rand(0.9, 1.0), 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  })
  return floorDecal(size, size, material)
}

// ── tejprester: fyra gulnade hörnbitar där en affisch har suttit ──
// Berättarprincipen som negativ: det som SAKNAS berättar. VÄGGOBJEKT.
export function createTapeResidue({ width = 0.45, height = 0.6 } = {}) {
  const material = decalMaterial(180, 240, (ctx, w, h) => {
    const corners = [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]
    for (const [x, y] of corners) {
      if (Math.random() < 0.2) continue // någon bit är helt bortriven
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.PI / 4 + rand(-0.25, 0.25)) // tejp sätts diagonalt över hörn
      ctx.fillStyle = '#d8cfa8' // gulnad genomskinlig kontorstejp
      ctx.globalAlpha = rand(0.3, 0.5)
      ctx.fillRect(-20, -6, 40, 12)
      ctx.clearRect(rand(8, 16), -6, 6, rand(4, 9)) // riven flik i ena änden
      ctx.restore()
    }
    ctx.globalAlpha = 1
  })
  return wallDecal(width, height, material)
}

// ── papperstuss: ihopknycklad ikosaeder ──
// Tre grepp bort från "boll": (1) skarpa veck via grov, polariserad knuff,
// (2) 2–3 slumpade TRYCKRIKTNINGAR ger asymmetriska buktar (handen som
// knycklade), (3) tillplattning via non-uniform skalning (musknepet).
// Hörnkopiorna delar fortfarande knuff via positions-Map:en – annars hål.
export function createPaperBall({ size = 0.06 } = {}) {
  const geo = new THREE.IcosahedronGeometry(size / 2, 1)
  const pos = geo.attributes.position
  const v = new THREE.Vector3()
  const moved = new Map()

  // handens tryck: 2–3 riktningar som knycklar in sina omgivningar extra
  const presses = []
  for (let i = 0; i < 2 + Math.floor(rand(0, 2)); i++) {
    presses.push(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize())
  }

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const key = `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`
    if (!moved.has(key)) {
      const dir = v.clone().normalize()
      // polariserad grundknuff: mest inknycklat eller utstickande, sällan mitt emellan
      let f = Math.random() < 0.6 ? rand(0.55, 0.8) : rand(1.1, 1.45)
      // tryckriktningarna packar ihop sin sida av tussen
      for (const p of presses) {
        const align = dir.dot(p) // 1 = rakt mot trycket, −1 = motsatt sida
        if (align > 0.3) f *= 1 - align * rand(0.25, 0.45)
      }
      moved.set(key, v.clone().multiplyScalar(f))
    }
    const nv = moved.get(key)
    pos.setXYZ(i, nv.x, nv.y, nv.z)
  }
  geo.computeVertexNormals()

  const ball = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0xf2efe6,
    roughness: 0.95,
    flatShading: true,
  }))
  // tillplattad och olikformig – ett ark blir aldrig en sfär
  ball.scale.set(rand(0.9, 1.15), rand(0.55, 0.7), rand(0.9, 1.15))
  ball.position.y = size * 0.3 // lägre tyngdpunkt nu när den är platt
  ball.rotation.y = rand(0, Math.PI * 2) // BARA y – plattheten ska ligga MOT golvet
  ball.castShadow = true
  return ball
}

// ── post-it: gul lapp med handskriven text – fastklistrad, lite snett ──
// Till skillnad från dekalerna är lappen OGENOMSKINLIG (papper, inte bläck):
// vanligt material, ingen polygonOffset – den sitter 2 mm FRAMFÖR ytan.
export function createPostIt({ size = 0.076, text = 'BYT\nKODEN!!', color = '#f2d75c' } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  // papperet: fyll HELA ytan (canvas städar aldrig sig själv)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 256, 256)
  // svag skugga nertill – lappen buktar ut från ytan
  const shade = ctx.createLinearGradient(0, 190, 0, 256)
  shade.addColorStop(0, 'rgba(0,0,0,0)')
  shade.addColorStop(1, 'rgba(0,0,0,0.12)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 190, 256, 66)

  // handskriften: cursive-fallback + lätt lutning = penna, inte print
  ctx.translate(128, 128)
  ctx.rotate(-0.04)
  ctx.fillStyle = '#2a2a33'
  ctx.font = 'bold 44px "Segoe Print", "Comic Sans MS", cursive'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * 52, 220)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace

  const note = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })
  )
  note.rotation.z = rand(-0.14, 0.14) // ingen människa klistrar rakt
  return note
}