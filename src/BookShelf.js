import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { woodMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

// ── Blueprint för en bokhylla ─────────────────────────────────────────
// Styrs av parametrar precis som Cabinet.js. Hyllplanen räknas ut från
// height; böckerna slumpas (se det inramade blocket längre ner).
export function createBookshelf({
  width  = 0.9,      // bredd (lokal x)
  height = 0.8,      // total höjd
  depth  = 0.3,      // djup (lokal z) – öppningen pekar mot +z
  color  = 0x6f4e37,
} = {}) {
  const shelf = new THREE.Group()

  const frameMat = woodMat(color)
  const t = 0.03     // tjocklek på sidor, topp, botten och hyllplan

  // ── Stommen ───────────────────────────────────────────────────────
  // två sidor
  const sideGeo = softBox(t, height, depth)
  const left = new THREE.Mesh(sideGeo, frameMat)
  left.position.set(-width / 2 + t / 2, height / 2, 0)
  shelf.add(left)

  const right = new THREE.Mesh(sideGeo, frameMat)
  right.position.set(width / 2 - t / 2, height / 2, 0)
  shelf.add(right)

  // topp och botten
  const plankGeo = softBox(width, t, depth)
  const bottom = new THREE.Mesh(plankGeo, frameMat)
  bottom.position.set(0, t / 2, 0)
  shelf.add(bottom)

  const top = new THREE.Mesh(plankGeo, frameMat)
  top.position.set(0, height - t / 2, 0)
  shelf.add(top)

  // baksida (tunn skiva längst bak)
  const back = new THREE.Mesh(softBox(width, height, t), frameMat)
  back.position.set(0, height / 2, -depth / 2 + t / 2)
  shelf.add(back)

  // ── Hyllplan ──────────────────────────────────────────────────────
  // antal fack härleds ur höjden: ~ett fack per 35 cm, minst två
  const rowCount = Math.max(2, Math.round(height / 0.35))
  const innerBottom = t            // ovansidan av bottenskivan
  const innerTop    = height - t   // undersidan av toppskivan
  const cellH = (innerTop - innerBottom) / rowCount  // höjd per fack

  // ytorna där böcker står (fack 0 vilar på bottenskivan; övriga får ett hyllplan)
  const surfaceY = []
  for (let r = 0; r < rowCount; r++) {
    const y = innerBottom + r * cellH
    surfaceY.push(y)
    if (r > 0) {
      const board = new THREE.Mesh(plankGeo, frameMat)
      board.position.set(0, y - t / 2, 0)  // ovansidan hamnar exakt på y
      shelf.add(board)
    }
  }

  // ╔══════════════════════════════════════════════════════════════════╗
  // ║   RANDOMISERADE BÖCKER   –   lek fritt med värdena här inne       ║
  // ╚══════════════════════════════════════════════════════════════════╝

  const rand = (min, max) => min + Math.random() * (max - min)  // slumptal

  // palett av bokryggsfärger – en plockas slumpvis per bok
  const bookColors = [0x8c3b3b, 0x3b5e8c, 0x4f7d4f, 0xb08a3e, 0x6f4e8c, 0xc46a3a]
  // alla böcker blir EN mesh: färgen bor i hörnpunkterna i stället för i
  // materialet, så en full hylla kostar lika mycket att rita som en låda
  const pages = new THREE.Color(0xd9cfb8)
  const books = []
  const paint = (geo, color) => {
    const c = new Float32Array(geo.attributes.position.count * 3)
    for (let k = 0; k < c.length; k += 3) color.toArray(c, k)
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3))
    return geo
  }

  const innerWidth = width - 2 * t   // bredden böckerna delar på
  const margin = 0.02                // liten lucka in från sidorna

  // fyll varje fack med böcker, vänster → höger
  for (const y of surfaceY) {
    const maxBookH = cellH - t - 0.02            // får inte slå i hyllan ovanför
    let x = -innerWidth / 2 + margin             // börja vid vänsterkanten

    while (x < innerWidth / 2 - margin) {
      // slumpa den här bokens mått och färg
      const bookW = rand(0.025, 0.05)            // ryggens tjocklek
      const bookH = rand(maxBookH * 0.55, maxBookH)  // höjd (skalas med facket)
      const bookD = rand(depth * 0.6, depth * 0.8)   // hur djup boken är
      const color = new THREE.Color(bookColors[Math.floor(Math.random() * bookColors.length)])
      color.offsetHSL(rand(-0.03, 0.03), rand(-0.22, 0), rand(-0.09, 0.03)) // inga två band åldras lika

      if (x + bookW > innerWidth / 2 - margin) break   // får inte plats → klar med facket

      const cx = x + bookW / 2                    // nästa lediga plats i sidled
      const cy = y + bookH / 2                    // står på hyllytan
      const front = depth / 2 - 0.01 - Math.random() * 0.02 // någon står alltid inskjuten
      const lean = Math.random() < 0.07 ? rand(-0.1, -0.05) : 0
      const place = (geo, dy, dz) => {
        geo.translate(0, dy + bookH / 2, dz)
        geo.rotateZ(lean)
        geo.translate(cx, cy - bookH / 2, 0)
        books.push(geo)
      }
      place(paint(softBox(bookW, bookH, bookD, 0.004), color), 0, front - bookD / 2)
      place(paint(softBox(bookW * 0.76, 0.004, bookD * 0.94, 0.001), pages), bookH / 2, front - bookD / 2)
      if (Math.random() < 0.6) { // titelfält och guldlinjer på ryggen
        const ink = Math.random() < 0.5 ? new THREE.Color(0xc2a25a) : new THREE.Color(0xd8d2c2)
        place(paint(softBox(bookW * 0.72, bookH * rand(0.1, 0.26), 0.002, 0.0005), ink), bookH * 0.2, front + 0.0002)
        place(paint(softBox(bookW * 0.8, 0.003, 0.002, 0.0005), ink), -bookH * 0.34, front + 0.0002)
      }

      // gå vidare; ibland en liten lucka (en "saknad" bok)
      x += bookW + (Math.random() < 0.15 ? rand(0.02, 0.05) : 0.004)
    }
  }

  // ╚═════════════════  slut på randomiserade böcker  ══════════════════╝

  shelf.add(new THREE.Mesh(mergeGeometries(books), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })))

  // alla delar kastar skugga (du har ju skuggor påslagna)
  shelf.traverse((obj) => { if (obj.isMesh) obj.castShadow = obj.receiveShadow = true })

  return shelf
}