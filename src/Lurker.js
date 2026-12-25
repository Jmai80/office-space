import * as THREE from 'three'
import { loft } from './grafik/Geo.js'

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

  const add = (geometry, parent = lurker) => {
    const mesh = new THREE.Mesh(geometry, voidMat)
    parent.add(mesh)
    return mesh
  }
  const scaled = (rings) => loft(rings.map(([y, x, z, o = 0, k]) => [y * s, x * s, z * s, o * s, k]), 20)

  // ── ben: långa smala pinnar som bara... slutar. Inga fötter. ──
  const legL = 1.05 * s
  for (const sx of [-1, 1]) {
    const leg = add(scaled([
      [0, 0.012, 0.014], [0.12, 0.03, 0.034], [0.5, 0.034, 0.04, 0.01], [0.56, 0.041, 0.046, 0.012], [0.66, 0.036, 0.042], [1.05, 0.052, 0.058], [1.1, 0.04, 0.05],
    ]))
    leg.position.x = sx * 0.07 * s
  }

  // ── bål: smalare än en människas, aningen framåtlutad. Midjan är för
  // smal och axlarna sitter för högt – en rock på en galge. ──
  const torsoH = 0.75 * s
  const torso = add(scaled([
    [-0.42, 0.1, 0.075, 0, 2.4], [-0.3, 0.105, 0.072, 0, 2.4], [-0.12, 0.092, 0.062, 0, 2.3], [0.08, 0.115, 0.075, 0, 2.4],
    [0.22, 0.138, 0.082, 0, 2.5], [0.31, 0.142, 0.074, 0.005, 2.4], [0.355, 0.1, 0.058, 0.01], [0.4, 0.045, 0.045, 0.02],
  ]))
  torso.position.set(0, legL + torsoH / 2 - 0.02 * s, 0)
  torso.rotation.x = 0.06 // knappt märkbar lutning framåt – "på väg mot dig"

  const shoulderY = legL + torsoH - 0.06 * s

  // ── armar: pivot vid axeln (Player-mönstret), men FÖR LÅNGA ──
  // människoarm ≈ 45 % av kroppen; dessa är 58 % och når förbi knäna.
  // Fingrarna räknas in i längden: händerna är det som sticker ut nedtill.
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group()
    pivot.position.set(sx * 0.15 * s, shoulderY, 0)
    pivot.rotation.z = sx * 0.05 // hänger tätt intill kroppen, lite stelt
    add(scaled([
      [-1.08, 0.012, 0.024, 0.02], [-1.0, 0.018, 0.034, 0.014], [-0.93, 0.015, 0.018, 0.01], [-0.6, 0.02, 0.022], [-0.54, 0.026, 0.028, -0.004], [-0.46, 0.022, 0.024], [-0.05, 0.032, 0.036], [0.03, 0.022, 0.026],
    ]), pivot)
    for (let f = 0; f < 4; f++) {
      const finger = add(scaled([[-0.23 + Math.abs(f - 1.4) * 0.025, 0.002, 0.002, 0.012], [-0.11, 0.0055, 0.0055, 0.008], [0.02, 0.007, 0.007]]), pivot)
      finger.position.set(0, -1.06 * s, (0.044 - f * 0.0165) * s)
      finger.rotation.x = (f - 1.5) * 0.07
    }
    lurker.add(pivot)
  }

  // ── huvud: för litet, avlångt, DIREKT på bålen – ingen hals ──
  const head = add(scaled([
    [-0.13, 0.03, 0.034, 0.01], [-0.1, 0.045, 0.052, 0.01], [-0.03, 0.06, 0.068], [0.04, 0.068, 0.074], [0.09, 0.06, 0.066], [0.12, 0.035, 0.042], [0.128, 0.012, 0.015],
  ]))
  head.position.set(0, shoulderY + 0.13 * s, 0.015 * s)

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