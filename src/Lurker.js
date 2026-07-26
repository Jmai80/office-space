import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────
// Lurkern. Player-figurens byggstenar med brutna proportioner:
// för lång, för smal, armar förbi knäna, litet avlångt huvud
// utan hals, inga fötter. Ögonen är det enda ljusa (CCTV-språket).
// userData: { eyes } – regi kan tända/släcka blicken.
// ─────────────────────────────────────────────────────────────
export function createLurker({ height = 2.2 } = {}) {
  const lurker = new THREE.Group()
  const s = height / 2.2

  // nästan-svart och HELT matt – den ska sluka ljus, inte fånga det
  const voidMat = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 1.0 })
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xc8cfd6, emissive: 0xc8cfd6, emissiveIntensity: 0.5, // svag glans, inte lampa
  })

  // ── ben: långa smala pinnar som bara... slutar. Inga fötter. ──
  const legL = 1.05 * s
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035 * s, 0.045 * s, legL, 8), voidMat)
    leg.position.set(sx * 0.07 * s, legL / 2, 0)
    lurker.add(leg)
  }

  // ── bål: smalare än en människas, aningen framåtlutad ──
  const torsoH = 0.75 * s
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.26 * s, torsoH, 0.14 * s), voidMat)
  torso.position.set(0, legL + torsoH / 2 - 0.02 * s, 0)
  torso.rotation.x = 0.06 // knappt märkbar lutning framåt – "på väg mot dig"
  lurker.add(torso)

  const shoulderY = legL + torsoH - 0.06 * s

  // ── armar: pivot vid axeln (Player-mönstret), men FÖR LÅNGA ──
  // människoarm ≈ 45 % av kroppen; dessa är 58 % och når förbi knäna
  const armL = 1.28 * s
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(sx * 0.15 * s, shoulderY, 0)
    pivot.rotation.z = sx * 0.05 // hänger tätt intill kroppen, lite stelt
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028 * s, 0.02 * s, armL, 8), voidMat)
    arm.position.y = -armL / 2
    pivot.add(arm)
    lurker.add(pivot)
  }

  // ── huvud: för litet, avlångt, DIREKT på bålen – ingen hals ──
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085 * s, 12, 10), voidMat)
  head.scale.set(0.8, 1.45, 0.85)
  head.position.set(0, shoulderY + 0.13 * s, 0.015 * s)
  lurker.add(head)

  // ── ögonen: två gråvita punkter, vända mot +z (dit den "tittar") ──
  const eyes = new THREE.Group()
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013 * s, 8, 8), eyeMat)
    eye.position.set(sx * 0.032 * s, 0, 0)
    eyes.add(eye)
  }
  eyes.position.set(0, shoulderY + 0.15 * s, 0.075 * s)
  lurker.add(eyes)

  // ── munnen: ett leende som inte ska kunna finnas ──
  // Ansiktet har inga drag – det är dess regel. Munnen bryter TVÅ regler
  // på en gång: gestaltens första anletsdrag, och dess enda färg.
  // Djupröda läppar med våt glans – inte signalrött, ur clownfällan –
  // kring en rad vassa tänder i ögonens gråvita. Dold som default.
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0x9c1626, emissive: 0x5a0a12, emissiveIntensity: 1.0,
    roughness: 0.3, // våt glans – läppar, inte målarfärg
  })
  const mouth = new THREE.Group()
  const lips = new THREE.Mesh(
    new THREE.TorusGeometry(0.038 * s, 0.007 * s, 8, 16, Math.PI), lipMat)
  lips.rotation.z = Math.PI // halvbågen vänds till ett U – mungiporna uppåt
  mouth.add(lips)
  // tänderna: hänger från mungipslinjen ner i gapet, spetsarna nedåt.
  // Delar ögonens material – när leendet tänds glöder de som blicken.
  // Mellan tandspetsar och underläpp: en strimma av gestaltens svärta.
  for (let i = 0; i < 6; i++) {
    const tooth = new THREE.Mesh(
      new THREE.ConeGeometry(0.0052 * s, 0.016 * s, 6), eyeMat)
    tooth.rotation.x = Math.PI // spetsen nedåt
    tooth.position.set((-0.026 + (i / 5) * 0.052) * s, -0.007 * s, 0.002 * s)
    mouth.add(tooth)
  }
  mouth.position.set(0, shoulderY + 0.115 * s, 0.084 * s)
  mouth.visible = false
  lurker.add(mouth)

  // ingen castShadow – en skugga från något som "inte finns" avslöjar
  // den för tidigt, och skuggor kräver ändå ljus den aldrig ska stå i
lurker.userData = { eyes, eyeMat, mouth } // regi: eyeMat.emissiveIntensity = 0/0.5/1.6, mouth.visible = leendet
  
  return lurker
}

// ─────────────────────────────────────────────────────────────
// Delat rörelsespråk: kvantiserad progress – N hela kliv, inget
// däremellan. Tredje användningen (CCTV-ritningen, spegelscenen,
// korridorskymten) – därför bor den nu HÄR och inte i tre kopior.
// ─────────────────────────────────────────────────────────────
export function quantizedProgress(t, steps) {
  return Math.floor(Math.min(Math.max(t, 0), 1) * steps) / steps
}