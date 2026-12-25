import * as THREE from 'three'
import { softBox, sharp } from './grafik/Geo.js'
import { lacquerMat } from './grafik/Ytor.js'

// Generisk tavla/skylt: en ram med en platt yta. Byggs i XY-planet,
// ytan vänd mot +z, baksidan vid origo så den sitter platt mot en vägg.
export function createBoard({
  width        = 2.4,
  height       = 1.2,
  depth        = 0.05,
  frameColor   = 0x3a3a3a,
  faceColor    = 0xf6f7f5,
  faceMaterial = null,
  frame        = true,   // sätt false för att slippa ramen
} = {}) {
  const board = new THREE.Group()

  const frameMat = lacquerMat(frameColor)
  const face = faceMaterial
    || new THREE.MeshStandardMaterial({ color: faceColor, roughness: 0.9 })

  const frameT = 0.06 // ramens bredd runt ytan

  // ramkroppen (hela tavlan) – ytan blir lite mindre, så ramen syns runtom
    if (frame) {
        // baksida + fyra lister i stället för en låda: ytan ligger INFÄLLD
        // i ramen, och listerna kastar en tunn skugga in över den
        const backing = new THREE.Mesh(softBox(width - 0.02, height - 0.02, depth), frameMat)
        board.add(backing)
        for (const [w, h, x, y] of [
          [width, frameT, 0, (height - frameT) / 2], [width, frameT, 0, -(height - frameT) / 2],
          [frameT, height, (width - frameT) / 2, 0], [frameT, height, -(width - frameT) / 2, 0],
        ]) {
          const bar = new THREE.Mesh(softBox(w, h, depth + 0.03, 0.008, 2), frameMat)
          bar.position.set(x, y, 0.015)
          bar.castShadow = true
          board.add(bar)
        }
    }

  // själva ytan, strax framför ramens framsida
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(width - frameT * 2, height - frameT * 2),
    face
  )
  panel.position.z = depth / 2 + 0.002
  panel.receiveShadow = true
  board.add(panel)

  return board
}

// Whiteboard-yta: en nästan vit canvas med några tuschklotter.
// Returnerar ett material som du skickar in som faceMaterial ovan.
// Whiteboard-yta i två varianter som visar SAMMA projekt:
// 'kanban'  – arbetsrummets sprinttavla (North)
// 'roadmap' – mötesrummets tidsplan (South)
// Gemensamt språk: titel, färgkod (grönt=klart, blått=pågår, rött=risk).
export function whiteboardFace({ variant = 'kanban' } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = sharp(canvas, 2)

  ctx.fillStyle = '#f6f7f5'
  ctx.fillRect(0, 0, 512, 256)

  const blue = '#2b6cb0', red = '#c0392b', green = '#2e7d32', ink = '#444'

  // klottrad textrad (behållen hjälpare – ger handskriftskänsla)
  const scribble = (x, y, len, color, lw = 2) => {
    ctx.strokeStyle = color
    ctx.lineWidth = lw
    ctx.beginPath(); ctx.moveTo(x, y)
    for (let i = 8; i <= len; i += 8) ctx.lineTo(x + i, y + (Math.random() * 4 - 2))
    ctx.stroke()
  }

  const magnet = (x, y, color) => {
    ctx.fillStyle = color
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.beginPath(); ctx.arc(x - 2, y - 2, 2, 0, Math.PI * 2); ctx.fill()
  }

  // post-it med 1–2 textstreck (bulletinFace-tekniken, förenklad)
  const sticky = (x, y, color) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.random() * 0.14 - 0.07)
    ctx.fillStyle = 'rgba(0,0,0,0.13)'
    ctx.fillRect(-24, -17, 52, 40)
    ctx.fillStyle = color
    ctx.fillRect(-26, -20, 52, 40)
    ctx.strokeStyle = '#44403a'
    ctx.lineWidth = 1.5
    for (let r = 0; r < 2; r++) {
      ctx.beginPath()
      ctx.moveTo(-19, -8 + r * 11)
      ctx.lineTo(-19 + 24 + Math.random() * 12, -8 + r * 11 + (Math.random() * 2 - 1))
      ctx.stroke()
    }
    ctx.restore()
  }

  const check = (x, y) => { // grön bock
    ctx.strokeStyle = green
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(x - 6, y); ctx.lineTo(x - 1, y + 6); ctx.lineTo(x + 9, y - 8)
    ctx.stroke()
  }

  // ── gemensamt: projektets titel – tavlorna hör ihop ──
  ctx.font = 'bold 20px sans-serif'
  ctx.fillStyle = ink
  ctx.fillText('PROJEKT 1984', 22, 32)
  scribble(22, 40, 172, ink, 3)

  if (variant === 'kanban') {
    ctx.font = 'bold 11px sans-serif'
    ctx.fillText('SPRINT 14  ·  v.28–29', 366, 30)

    // kolumnavdelare
    ctx.strokeStyle = ink
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(176, 56); ctx.lineTo(174, 244); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(344, 56); ctx.lineTo(346, 244); ctx.stroke()

    // kolumnrubriker
    ctx.font = 'bold 13px sans-serif'
    ctx.fillStyle = ink
    ctx.fillText('ATT GÖRA', 46, 74)
    ctx.fillText('PÅGÅR', 226, 74)
    ctx.fillText('KLART', 398, 74)

    // lapparna: flest kvar att göra, färre pågår, klara till höger
    sticky(88, 112, '#f6e97a')
    sticky(70, 162, '#f2b8c6')
    sticky(112, 208, '#f6e97a')
    sticky(238, 118, '#bcd9f0')
    sticky(282, 176, '#bcd9f0')
    sticky(412, 112, '#c9ecc4'); check(412, 112)
    sticky(452, 168, '#c9ecc4'); check(452, 168)

    // riskmarkering: röd ring runt en pågående lapp – kontorets "OBS"
    ctx.strokeStyle = red
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.ellipse(282, 176, 38, 30, 0.1, 0, Math.PI * 2); ctx.stroke()
    ctx.font = 'bold 12px sans-serif'
    ctx.fillStyle = red
    ctx.fillText('BLOCKERAD?', 240, 224)

    magnet(30, 236, '#c0392b')
    magnet(486, 58, '#2b6cb0')
  } else { // 'roadmap'
    ctx.font = 'bold 11px sans-serif'
    ctx.fillText('TIDSPLAN  ·  BESLUT 9/7', 356, 30)

    // tidslinjen med milstolpar: två avklarade, en kommande, leveransen
    ctx.strokeStyle = ink
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(36, 92); ctx.lineTo(476, 92); ctx.stroke()
    const milestones = [
      { x: 80,  done: true },
      { x: 200, done: true },
      { x: 320, done: false },
      { x: 440, done: false, delivery: true },
    ]
    for (const m of milestones) {
      ctx.beginPath(); ctx.arc(m.x, 92, 8, 0, Math.PI * 2)
      if (m.done) { ctx.fillStyle = green; ctx.fill() }
      else { ctx.strokeStyle = m.delivery ? red : ink; ctx.lineWidth = 3; ctx.stroke() }
    }
    ctx.font = 'bold 11px sans-serif'
    ctx.fillStyle = ink
    ctx.fillText('v.28', 68, 116); ctx.fillText('v.31', 188, 116)
    ctx.fillText('v.34', 308, 116)
    ctx.fillStyle = red
    ctx.font = 'bold 13px sans-serif'
    ctx.fillText('LEVERANS', 406, 68)
    ctx.strokeStyle = red
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.ellipse(440, 92, 17, 15, 0, 0, Math.PI * 2); ctx.stroke()

    // beslutslådor med pil (flödesschemat, återbrukat med mening)
    ctx.strokeStyle = blue
    ctx.lineWidth = 3
    ctx.strokeRect(40, 152, 84, 46)
    ctx.strokeRect(178, 152, 84, 46)
    ctx.beginPath(); ctx.moveTo(124, 175); ctx.lineTo(178, 175); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(170, 170); ctx.lineTo(178, 175); ctx.lineTo(170, 180); ctx.stroke()
    scribble(50, 170, 58, blue); scribble(50, 184, 44, blue)
    scribble(188, 170, 58, blue); scribble(188, 184, 40, blue)

    // åtgärdslista: rutor att bocka av, första avklarad
    ctx.font = 'bold 12px sans-serif'
    ctx.fillStyle = ink
    ctx.fillText('ÅTGÄRDER', 316, 152)
    for (let i = 0; i < 3; i++) {
      const y = 166 + i * 26
      ctx.strokeStyle = ink
      ctx.lineWidth = 2
      ctx.strokeRect(316, y, 13, 13)
      scribble(340, y + 9, 90 + Math.random() * 40, ink)
    }
    check(323, 172)

    magnet(486, 236, '#2e7d32')
    magnet(26, 62, '#c0392b')
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
}

// De Stijl-yta: vit grund, svart rutnät, några block i primärfärger.
// Originalkomposition i stilen – inte en kopia av någon specifik tavla.
export function deStijlFace() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = sharp(canvas, 2)

  const white = '#f4f2ea', black = '#1a1a1a'
  const red = '#c8102e', blue = '#16387a', yellow = '#f4c800'

  // vit grund
  ctx.fillStyle = white
  ctx.fillRect(0, 0, 512, 512)

  // färgblock först – svarta linjer läggs ovanpå
  ctx.fillStyle = red;    ctx.fillRect(360, 0, 152, 130)    // uppe till höger
  ctx.fillStyle = blue;   ctx.fillRect(0, 330, 150, 182)    // nere till vänster
  ctx.fillStyle = yellow; ctx.fillRect(360, 330, 152, 182)  // nere till höger

  // svart rutnät (tjocka linjer = ifyllda rektanglar)
  ctx.fillStyle = black
  const lw = 16
  ctx.fillRect(150 - lw / 2, 0, lw, 512)   // lodrät
  ctx.fillRect(360 - lw / 2, 0, lw, 512)   // lodrät
  ctx.fillRect(0, 130 - lw / 2, 512, lw)   // vågrät
  ctx.fillRect(0, 330 - lw / 2, 512, lw)   // vågrät

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })
}

// Modernistisk/geometrisk yta – en lättare slumpad komposition.
// Varje anrop ger en ny variant (som bokhyllan). Vill du låsa en
// bestämd tavla i stället, byt slumpen mot parametrar/seed.
export function modernFace() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = sharp(canvas, 2)

  const rand   = (min, max) => min + Math.random() * (max - min)
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)]

  // dämpad modernistisk palett + ett par grundtoner
  const palette = ['#c8102e', '#16387a', '#f4c800', '#2e7d32', '#e07a1f', '#1a1a1a']
  const grounds = ['#f4f2ea', '#ece7da', '#e8eaec']

  // grund
  ctx.fillStyle = choice(grounds)
  ctx.fillRect(0, 0, 512, 512)

  // 4–7 former: slumpvis rektangel, cirkel eller triangel
  const shapeCount = Math.round(rand(4, 7))
  for (let i = 0; i < shapeCount; i++) {
    ctx.fillStyle = choice(palette)
    const kind = choice(['rect', 'circle', 'triangle'])

    if (kind === 'rect') {
      const w = rand(60, 200), h = rand(60, 200)
      ctx.fillRect(rand(0, 512 - w), rand(0, 512 - h), w, h)
    } else if (kind === 'circle') {
      const r = rand(40, 110)
      ctx.beginPath()
      ctx.arc(rand(r, 512 - r), rand(r, 512 - r), r, 0, Math.PI * 2)
      ctx.fill()
    } else {
      const x = rand(60, 452), y = rand(60, 452), s = rand(70, 160)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + s, y)
      ctx.lineTo(x + rand(0, s), y - s)
      ctx.closePath()
      ctx.fill()
    }
  }

  // ett par tunna svarta linjer som binder ihop kompositionen
  ctx.strokeStyle = '#1a1a1a'
  for (let i = 0; i < Math.round(rand(1, 3)); i++) {
    ctx.lineWidth = rand(3, 9)
    ctx.beginPath()
    ctx.moveTo(rand(0, 512), rand(0, 512))
    ctx.lineTo(rand(0, 512), rand(0, 512))
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })
}

// ─────────────────────────────────────────────────────────────
// Naivistiskt barnmotiv: hus på äng ELLER båt på vatten, med sol
// och fåglar. Slumpat per anrop (modernFace-konventionen), men
// motivet kan låsas: basicPaintingFace({ motif: 'house' | 'boat' }).
// ─────────────────────────────────────────────────────────────
export function basicPaintingFace({ motif } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 384
  const ctx = sharp(canvas, 2)

  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
  if (!motif) motif = pick(['house', 'boat'])

  // himmel
  ctx.fillStyle = '#aee3f5'
  ctx.fillRect(0, 0, 512, 384)

  // sol med strålar (loop + trigonometri, OfficeChair-mönstret i 2D)
  const sunX = rand(390, 450)
  const sunY = rand(58, 95)
  ctx.fillStyle = '#ffd94a'
  ctx.strokeStyle = '#ffd94a'
  ctx.lineWidth = 5
  ctx.beginPath(); ctx.arc(sunX, sunY, 32, 0, Math.PI * 2); ctx.fill()
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rand(-0.06, 0.06) // darrig barnhand
    ctx.beginPath()
    ctx.moveTo(sunX + Math.cos(a) * 40, sunY + Math.sin(a) * 40)
    ctx.lineTo(sunX + Math.cos(a) * (52 + rand(0, 8)), sunY + Math.sin(a) * (52 + rand(0, 8)))
    ctx.stroke()
  }

  // ett moln av tre överlappande cirklar
  const cloudX = rand(80, 200)
  const cloudY = rand(55, 90)
  ctx.fillStyle = '#ffffff'
  for (const [dx, dy, r] of [[-24, 4, 20], [0, -6, 26], [26, 4, 19]]) {
    ctx.beginPath(); ctx.arc(cloudX + dx, cloudY + dy, r, 0, Math.PI * 2); ctx.fill()
  }

  // fåglar: klassiska "måsvingar" – två bågar per fågel
  ctx.strokeStyle = '#3a3a3a'
  ctx.lineWidth = 3
  const birdCount = 2 + Math.floor(rand(0, 3))
  for (let i = 0; i < birdCount; i++) {
    const bx = rand(150, 400)
    const by = rand(60, 150)
    const w = rand(11, 17)
    ctx.beginPath()
    ctx.moveTo(bx - w, by)
    ctx.quadraticCurveTo(bx - w / 2, by - w * 0.9, bx, by)
    ctx.quadraticCurveTo(bx + w / 2, by - w * 0.9, bx + w, by)
    ctx.stroke()
  }

  if (motif === 'house') {
    // äng med vågig kant
    ctx.fillStyle = '#8fce7a'
    ctx.beginPath()
    ctx.moveTo(0, 384); ctx.lineTo(0, 252)
    for (let x = 0; x <= 512; x += 64) {
      ctx.quadraticCurveTo(x + 32, 252 + rand(-12, 12), x + 64, 252)
    }
    ctx.lineTo(512, 384)
    ctx.closePath(); ctx.fill()

    // huset – hela gruppen lätt på sniskan (translate + rotate)
    const hx = rand(140, 240)
    ctx.save()
    ctx.translate(hx, 268)
    ctx.rotate(rand(-0.04, 0.04))
    ctx.fillStyle = pick(['#d1493f', '#e5b13f', '#e8e2d2'])
    ctx.fillRect(-55, -85, 110, 85)                     // kropp
    ctx.fillStyle = '#8a4a33'
    ctx.beginPath()                                      // tak
    ctx.moveTo(-65, -85); ctx.lineTo(0, -140); ctx.lineTo(65, -85)
    ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#5a3a28'
    ctx.fillRect(-14, -42, 28, 42)                       // dörr
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(18, -70, 26, 26)                        // fönster
    ctx.strokeStyle = '#5a3a28'
    ctx.lineWidth = 2
    ctx.strokeRect(18, -70, 26, 26)
    ctx.beginPath()                                      // fönsterkors
    ctx.moveTo(31, -70); ctx.lineTo(31, -44)
    ctx.moveTo(18, -57); ctx.lineTo(44, -57)
    ctx.stroke()
    ctx.restore()

    // blommor på ängen: streck-stjälk + kronprickar
    for (let i = 0; i < 7; i++) {
      const fx = rand(20, 492)
      const fy = rand(300, 368)
      ctx.strokeStyle = '#4c8a3f'
      ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 14); ctx.stroke()
      ctx.fillStyle = pick(['#e56a9a', '#f0f0f0', '#e5b13f'])
      ctx.beginPath(); ctx.arc(fx, fy - 18, 5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffd94a'
      ctx.beginPath(); ctx.arc(fx, fy - 18, 2, 0, Math.PI * 2); ctx.fill()
    }
  } else {
    // hav
    ctx.fillStyle = '#4f9fd8'
    ctx.fillRect(0, 240, 512, 144)

    // båten – skrov, mast, segel, på sniskan förstås
    const bx = rand(170, 300)
    ctx.save()
    ctx.translate(bx, 262)
    ctx.rotate(rand(-0.05, 0.05))
    ctx.fillStyle = '#7a4a2b'
    ctx.beginPath()                                      // skrov (trapets)
    ctx.moveTo(-70, 0); ctx.lineTo(70, 0)
    ctx.lineTo(48, 26); ctx.lineTo(-48, 26)
    ctx.closePath(); ctx.fill()
    ctx.strokeStyle = '#5a3a28'
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -95); ctx.stroke() // mast
    ctx.fillStyle = pick(['#f0f0f0', '#e56a5a', '#ffd94a'])
    ctx.beginPath()                                      // segel
    ctx.moveTo(4, -92); ctx.lineTo(58, -18); ctx.lineTo(4, -14)
    ctx.closePath(); ctx.fill()
    ctx.restore()

    // vågor: vita bågar
    ctx.strokeStyle = '#cfe8f5'
    ctx.lineWidth = 3
    for (let i = 0; i < 6; i++) {
      const wx = rand(20, 460)
      const wy = rand(300, 370)
      ctx.beginPath()
      ctx.arc(wx, wy, rand(10, 18), Math.PI * 0.1, Math.PI * 0.9, true)
      ctx.stroke()
    }
  }

  return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) })
}

// Bekvämlighetsfabrik: färdig inramad tavla i ett anrop.
export function createBasicPainting({
  width = 1.2, height = 0.9, motif, frameColor = 0x6b4426,
} = {}) {
  return createBoard({ width, height, frameColor, faceMaterial: basicPaintingFace({ motif }) })
}

// ─────────────────────────────────────────────────────────────
// Anslagstavla: korkyta med slumpade lappar (post-its, ett foto,
// nålar). Slumpas per anrop – varje tavla blir unik.
// ─────────────────────────────────────────────────────────────
export function bulletinFace() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 384
  const ctx = sharp(canvas, 2)
  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

  // kork: varm grundton + tusentals småprickar (floorMaterial-tekniken)
  ctx.fillStyle = '#b98d5f'
  ctx.fillRect(0, 0, 512, 384)
  for (let i = 0; i < 2600; i++) {
    const shade = Math.random() < 0.5 ? '#8a6540' : '#cfa877'
    ctx.fillStyle = shade
    ctx.globalAlpha = rand(0.15, 0.4)
    ctx.fillRect(rand(0, 512), rand(0, 384), rand(1, 3), rand(1, 3))
  }
  ctx.globalAlpha = 1

  // en lapp: papper + textstreck + nål, allt i eget koordinatsystem
  const paperColors = ['#f6e97a', '#f2b8c6', '#bcd9f0', '#f5f2e8', '#c9ecc4']
  const drawNote = (x, y, w, h) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rand(-0.12, 0.12)) // lappar hänger aldrig rakt
    // diskret slagskugga gör att lappen "lyfter" från korken
    ctx.fillStyle = 'rgba(0,0,0,0.18)'
    ctx.fillRect(-w / 2 + 3, -h / 2 + 4, w, h)
    ctx.fillStyle = pick(paperColors)
    ctx.fillRect(-w / 2, -h / 2, w, h)
    // klottrade textrader (whiteboardFace-tekniken)
    ctx.strokeStyle = '#44403a'
    ctx.lineWidth = 1.5
    const rows = 2 + Math.floor(rand(0, 3))
    for (let r = 0; r < rows; r++) {
      const ry = -h / 2 + 14 + r * 11
      ctx.beginPath()
      ctx.moveTo(-w / 2 + 7, ry)
      ctx.lineTo(-w / 2 + 7 + rand(w * 0.4, w * 0.75), ry + rand(-1.5, 1.5))
      ctx.stroke()
    }
    // nålen: färgad knopp med ljusglimt
    ctx.fillStyle = pick(['#c0392b', '#2b6cb0', '#2e7d32', '#b8860b'])
    ctx.beginPath(); ctx.arc(0, -h / 2 + 5, 4.5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath(); ctx.arc(-1.4, -h / 2 + 3.6, 1.5, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }

  // ett "foto" – gråblå ram med himmel/mark-antydan
  const drawPhoto = (x, y) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rand(-0.1, 0.1))
    ctx.fillStyle = 'rgba(0,0,0,0.18)'
    ctx.fillRect(-37, -27, 78, 58)
    ctx.fillStyle = '#f0ede4'
    ctx.fillRect(-40, -30, 78, 58)
    ctx.fillStyle = '#9fc4dd'
    ctx.fillRect(-34, -24, 66, 30)
    ctx.fillStyle = '#7f9472'
    ctx.fillRect(-34, 6, 66, 16)
    ctx.fillStyle = '#c0392b'
    ctx.beginPath(); ctx.arc(-1, -26, 4.5, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }

  // 5–7 lappar + ett foto, i två luftiga rader (kluster, inte rutnät)
  const count = 5 + Math.floor(rand(0, 3))
  for (let i = 0; i < count; i++) {
    drawNote(rand(70, 442), rand(70, 314), rand(58, 86), rand(52, 80))
  }
  drawPhoto(rand(120, 392), rand(100, 284))

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })
}

// Bekvämlighetsfabrik: färdig inramad anslagstavla i ett anrop.
export function createBulletinBoard({ width = 1.2, height = 0.9, frameColor = 0x8a6a42 } = {}) {
  return createBoard({ width, height, frameColor, faceMaterial: bulletinFace() })
}