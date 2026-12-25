import * as THREE from 'three'
import { marbleMat as makeMarble, stoneMat, woodMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

// ─────────────────────────────────────────────────────────────
// Marmorbyst på sockel – porträttbyst i världens naivistiska
// formspråk, men med hantverksdetaljerna som säljer "skulptur":
//  • SNITTET: bysten slutar i en plan avfasning under bröstet
//    (elliptisk avsmalnande cylinder = trunkeringen på köpet),
//    inte i en svävande kula. Snittet är bystens motsvarighet
//    till radions visare.
//  • TREDELAD SOCKEL: plint–skaft–krön i stället för en låda,
//    med graverad mässingsplakett (texten är en ratt: plaqueLines).
//  • headGroup: huvud, ansikte och hår hänger på EN pivot i hals-
//    roten, exponerad som userData.head (kamerapivot-mönstret).
//    Fabriken vet inte varför någon vill vrida ett huvud – det
//    bestämmer rummet. Default en lätt vridning (headTurn):
//    spikraka byster ser döda ut, fem grader ger hållning.
// userData: { head }
// ─────────────────────────────────────────────────────────────

function shadowify(group) {
  group.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })
  return group
}

// ── mässingsplakett: borstad metall + graverad text (canvas) ──
function plaqueMaterial(lines) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')

  // borstad mässing: mörknande gradient + tunna slipränder
  const grad = ctx.createLinearGradient(0, 0, 0, 128)
  grad.addColorStop(0, '#c9a86a')
  grad.addColorStop(0.5, '#b08d4f')
  grad.addColorStop(1, '#8f6f3a')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 128)
  ctx.strokeStyle = 'rgba(255, 240, 210, 0.10)'
  for (let y = 4; y < 128; y += 5) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke()
  }

  // graverad ramlinje
  ctx.strokeStyle = 'rgba(60, 42, 16, 0.8)'
  ctx.lineWidth = 3
  ctx.strokeRect(10, 10, 236, 108)

  // texten: ljus glimt strax under mörk text = intryckt i metallen
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lineH = 36
  const y0 = 64 - ((lines.length - 1) * lineH) / 2
  lines.forEach((line, i) => {
    ctx.font = `${i === 0 ? 'bold 30' : '19'}px Georgia, serif`
    ctx.fillStyle = 'rgba(255, 236, 200, 0.35)'
    ctx.fillText(line, 128, y0 + i * lineH + 2)
    ctx.fillStyle = '#3a2a12'
    ctx.fillText(line, 128, y0 + i * lineH)
  })

  return new THREE.MeshStandardMaterial({
    map: new THREE.CanvasTexture(canvas),
    metalness: 0.7, roughness: 0.35,
  })
}

// ── sockeln: klassisk tredelning – plint, skaft, krön ──
function makePedestal({
  width = 0.25, height = 0.4, depth = 0.25,
  type = 'stone', color = null, plaqueLines = null,
} = {}) {
  const group = new THREE.Group()

  let finalColor = color
  let roughness = 0.5
  if (!finalColor) {
    if (type === 'wood') { finalColor = 0x5c4033; roughness = 0.6 }
    else { finalColor = 0x6e7478; roughness = 0.9 }
  }
  const mat = type === 'wood' ? woodMat(finalColor, { roughness }) : stoneMat(finalColor)

  const plinthH = height * 0.14
  const capH = height * 0.10
  const shaftH = height - plinthH - capH

  const plinth = new THREE.Mesh(softBox(width * 1.25, plinthH, depth * 1.25), mat)
  plinth.position.y = plinthH / 2
  group.add(plinth)

  const shaft = new THREE.Mesh(softBox(width, shaftH, depth), mat)
  shaft.position.y = plinthH + shaftH / 2
  group.add(shaft)

  const cap = new THREE.Mesh(softBox(width * 1.18, capH, depth * 1.18), mat)
  cap.position.y = plinthH + shaftH + capH / 2
  group.add(cap)

  // plaketten på skaftets framsida (+z), i höjd där blicken landar
  if (plaqueLines) {
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.78, width * 0.39),
      plaqueMaterial(plaqueLines)
    )
    plaque.position.set(0, plinthH + shaftH * 0.7, depth / 2 + 0.002)
    group.add(plaque)
  }

  group.userData.surfaceY = height // kontrakt: här uppe börjar bysten
  return group
}

// ── bysten ──
export function createStatue({
  height = 0.85,          // totalhöjd inklusive sockel (som förut)
  pedestalType = 'stone', // 'stone' | 'wood'
  pedestalColor = null,   // överskriver typens standardfärg
  marbleColor = 0xf0eedf, // antikvit marmor
  headTurn = 0.09,        // ≈ 5° hållning; 0 = stirrar spikrakt fram
  plaqueLines = ['A. LUMIO', 'GRUNDARE'], // null = ingen plakett
} = {}) {
  const statue = new THREE.Group()
  const s = height / 0.85

  const pedestal = makePedestal({
    width: 0.24 * s, height: 0.35 * s, depth: 0.24 * s,
    type: pedestalType, color: pedestalColor, plaqueLines,
  })
  statue.add(pedestal)
  const baseY = pedestal.userData.surfaceY

  const marbleMat = makeMarble(marbleColor)

  // svarvad fot: övergången sockel → snitt
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048 * s, 0.068 * s, 0.05 * s, 36), marbleMat)
  foot.position.y = baseY + 0.025 * s
  statue.add(foot)

  // SNITTET + bröstet: elliptisk cylinder som smalnar nedåt – den
  // plana undersidan och de inåtlutande sidorna ÄR trunkeringen
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085 * s, 0.052 * s, 0.09 * s, 48), marbleMat)
  chest.scale.set(1.7, 1, 0.75)
  chest.position.y = baseY + 0.095 * s
  statue.add(chest)

  // axlarna: halvsfärisk kupol ovanpå snittet, samma ellips
  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry(0.085 * s, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), marbleMat)
  shoulders.scale.set(1.7, 1.0, 0.75)
  shoulders.position.y = baseY + 0.14 * s
  statue.add(shoulders)

  // halsen: lutar knappt märkbart framåt – hållning, inte givakt
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034 * s, 0.044 * s, 0.1 * s, 36), marbleMat)
  neck.position.set(0, baseY + 0.21 * s, 0.008 * s)
  neck.rotation.x = 0.08
  statue.add(neck)

  // ── headGroup: ALLT ovanför halsen på en pivot i halsroten ──
  const headGroup = new THREE.Group()
  headGroup.position.set(0, baseY + 0.255 * s, 0.012 * s)
  headGroup.rotation.y = headTurn
  statue.add(headGroup)

  // huvudet: äggform
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.065 * s, 36, 28), marbleMat)
  head.scale.set(1.0, 1.24, 1.05)
  head.position.y = 0.04 * s
  headGroup.add(head)

  // näsan: klassisk profil, lätt vinklad
  const nose = new THREE.Mesh(
    softBox(0.013 * s, 0.034 * s, 0.024 * s, 0.005 * s, 3), marbleMat)
  nose.position.set(0, 0.032 * s, 0.07 * s)
  nose.rotation.x = -0.12
  headGroup.add(nose)

  // öron: små tillplattade sfärer i näshöjd
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.018 * s, 18, 14), marbleMat)
    ear.scale.set(0.45, 1, 0.7)
    ear.position.set(sx * 0.064 * s, 0.032 * s, 0.002 * s)
    headGroup.add(ear)
  }

  // håret: nodkluster över hjässa, bakhuvud och tinningar
  const hairNodes = [
    { pos: [0, 0.098, -0.014], scale: [1.15, 0.6, 1.05] },   // hjässan
    { pos: [0, 0.078, -0.046], scale: [1.0, 0.75, 0.9] },    // bakhuvud övre
    { pos: [0, 0.048, -0.058], scale: [0.9, 0.8, 0.75] },    // bakhuvud nedre
    { pos: [0.05, 0.068, 0.01], scale: [0.4, 0.5, 0.5] },    // tinningar
    { pos: [-0.05, 0.068, 0.01], scale: [0.4, 0.5, 0.5] },
    { pos: [0.056, 0.04, -0.018], scale: [0.4, 0.6, 0.5] },  // lockar vid öronen
    { pos: [-0.056, 0.04, -0.018], scale: [0.4, 0.6, 0.5] },
  ]
  for (const cfg of hairNodes) {
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.045 * s, 20, 16), marbleMat)
    node.scale.set(...cfg.scale)
    node.position.set(cfg.pos[0] * s, cfg.pos[1] * s, cfg.pos[2] * s)
    headGroup.add(node)
  }

  // regi-ingång: rummet får vrida på huvudet – mellan besök, aldrig i synhåll
  statue.userData.head = headGroup

  return shadowify(statue)
}