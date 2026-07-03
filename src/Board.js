import * as THREE from 'three'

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

  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor, metalness: 0.2, roughness: 0.6,
  })
  const face = faceMaterial
    || new THREE.MeshStandardMaterial({ color: faceColor, roughness: 0.9 })

  const frameT = 0.06 // ramens bredd runt ytan

  // ramkroppen (hela tavlan) – ytan blir lite mindre, så ramen syns runtom
    if (frame) {
        const backing = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), frameMat)
        backing.castShadow = true
        board.add(backing)
    }

  // själva ytan, strax framför ramens framsida
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(width - frameT * 2, height - frameT * 2),
    face
  )
  panel.position.z = depth / 2 + 0.002
  board.add(panel)

  return board
}

// Whiteboard-yta: en nästan vit canvas med några tuschklotter.
// Returnerar ett material som du skickar in som faceMaterial ovan.
export function whiteboardFace() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#f6f7f5' // nästan vit yta
  ctx.fillRect(0, 0, 512, 256)

  const blue = '#2b6cb0', red = '#c0392b', green = '#2e7d32', ink = '#444'

  // "rubrik" med understrykning
  ctx.strokeStyle = ink
  ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(30, 38); ctx.lineTo(168, 38); ctx.stroke()
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(30, 48); ctx.lineTo(174, 48); ctx.stroke()

  // ett par klottrade "textrader" (lite slump = handskriftskänsla)
  const scribble = (x, y, len, color) => {
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x, y)
    for (let i = 8; i <= len; i += 8) ctx.lineTo(x + i, y + (Math.random() * 5 - 2.5))
    ctx.stroke()
  }
  scribble(30, 78, 150, ink)
  scribble(30, 98, 118, ink)
  scribble(30, 118, 140, ink)

  // två rutor med en pil emellan (flödesschema)
  ctx.strokeStyle = blue
  ctx.lineWidth = 3
  ctx.strokeRect(300, 58, 70, 44)
  ctx.strokeRect(300, 150, 70, 44)
  ctx.beginPath(); ctx.moveTo(335, 102); ctx.lineTo(335, 150); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(330, 142); ctx.lineTo(335, 150); ctx.lineTo(340, 142); ctx.stroke()

  // en liten uppåttrend
  ctx.strokeStyle = green
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(408, 200); ctx.lineTo(438, 178); ctx.lineTo(464, 188); ctx.lineTo(490, 148)
  ctx.stroke()

  // röd ring runt något "viktigt"
  ctx.strokeStyle = red
  ctx.lineWidth = 3
  ctx.beginPath(); ctx.ellipse(335, 80, 48, 30, 0, 0, Math.PI * 2); ctx.stroke()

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
  const ctx = canvas.getContext('2d')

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
  const ctx = canvas.getContext('2d')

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