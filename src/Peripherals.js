import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────
// Skrivbordstillbehör: tangentbord och mus.
// Bänkobjekt (origo i botten, ställs ovanpå möbler).
// Tangentbordet "skrivs" i −z-riktning: kablarna/bakkanten åt +z? Nej –
// framkanten (mellanslag) åt +z, mot användaren, som laptopen.
// ─────────────────────────────────────────────────────────────

export function createKeyboard({ width = 0.42, color = 0x2e2e33 } = {}) {
  const keyboard = new THREE.Group()
  const s = width / 0.42 // skalfaktor: designen är ritad för bredden 0.42

  const depth = 0.15 * s
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
  const keyMat  = new THREE.MeshStandardMaterial({ color: 0x4a4a52, roughness: 0.45 })
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x3a3a42, roughness: 0.45 })

  // ── basplattan: tunn kil – bakkanten aningen högre än framkanten ──
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.014 * s, depth), bodyMat)
  base.position.y = 0.007 * s
  base.rotation.x = 0.06 // liten lutning mot användaren, som riktiga bord-tangentbord
  keyboard.add(base)

  // ── tangenterna: rad för rad, med RADSPECIFIKA bredder ──
  // Varje rad är en lista av relativa bredder; 1 = standardtangent.
  // Det är variationen (Tab 1.5, Caps 1.75, Shift 2.25, mellanslag 6)
  // som gör att ögat läser "tangentbord" och inte "rutnät".
  const rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],          // sifferraden + backspace
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],      // Tab-raden
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],        // Caps + Enter
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],           // Shift-raden
    [1.25, 1.25, 1.25, 6, 1.25, 1.25, 1.25],           // Ctrl/Alt + MELLANSLAG
  ]

  const unit = width / 14.6   // grundtangentens bredd (14.6 enheter ryms på plattan)
  const gap = unit * 0.12     // luft mellan tangenterna
  const keyD = depth / 5.9    // tangentdjup så 5 rader + marginal ryms
  const keyH = 0.008 * s

  for (let r = 0; r < rows.length; r++) {
    const widths = rows[r]
    // radens totala bredd → centrera raden på plattan
    const totalUnits = widths.reduce((a, b) => a + b, 0)
    let cursor = -(totalUnits * unit) / 2

    for (let k = 0; k < widths.length; k++) {
      const w = widths[k] * unit
      const isModifier = widths[k] !== 1 // bredare tangent = mörkare (accent)
      const key = new THREE.Mesh(
        new THREE.BoxGeometry(w - gap, keyH, keyD - gap),
        isModifier ? accentMat : keyMat
      )
      key.position.set(
        cursor + w / 2,
        0.014 * s + keyH / 2 + (2 - r) * 0.0035 * s, // bakre rader lite högre (kilen)
        -depth / 2 + keyD * (r + 0.7)
      )
      key.rotation.x = 0.06 // följ plattans lutning
      keyboard.add(key)
      cursor += w
    }
  }

  keyboard.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return keyboard
}

export function createMouse({ length = 0.11, color = 0x2e2e33 } = {}) {
  const mouse = new THREE.Group()
  const s = length / 0.11

  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.7 })

  // ── kroppen: svarvad kupol (LatheGeometry, som muggen/kylaren)... ──
  const profile = [
    new THREE.Vector2(0.000, 0.000),
    new THREE.Vector2(0.030 * s, 0.000),
    new THREE.Vector2(0.031 * s, 0.008 * s),
    new THREE.Vector2(0.028 * s, 0.020 * s),
    new THREE.Vector2(0.018 * s, 0.030 * s),
    new THREE.Vector2(0.000, 0.034 * s),
  ]
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 20), bodyMat)
  // ...men en mus är AVLÅNG: skala kupolen i z-led. Nytt grepp –
  // non-uniform skalning gör en rund form till en droppe.
  body.scale.z = 1.7
  mouse.add(body)

  // ── skarven mellan knapparna: tunn mörk linje längs framhalvan ──
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(0.0015 * s, 0.002 * s, 0.028 * s), darkMat)
  seam.position.set(0, 0.0335 * s, 0.032 * s)
  seam.rotation.x = 0.24 // följ kupolens fall mot framkanten
  mouse.add(seam)

  // ── scrollhjulet: liten mörk cylinder, halvt nedsänkt ──
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006 * s, 0.006 * s, 0.004 * s, 12), darkMat)
  wheel.rotation.z = Math.PI / 2 // fäll cylindern så hjulet rullar i z-led
  wheel.position.set(0, 0.033 * s, 0.018 * s)
  mouse.add(wheel)

  mouse.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return mouse
}