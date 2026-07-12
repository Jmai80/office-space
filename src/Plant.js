import * as THREE from 'three'

// ── delad hjälpare: kruka + jord, används av både planta och blomma ──
function makePot({ radiusTop = 0.18, radiusBottom = 0.13, height = 0.3, color = 0xb5651d } = {}) {
  const group = new THREE.Group()
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 16),
    new THREE.MeshStandardMaterial({ color })
  )
  pot.position.y = height / 2
  group.add(pot)

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop * 0.89, radiusTop * 0.89, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1a })
  )
  soil.position.y = height
  group.add(soil)

  group.userData.soilY = height + 0.02 // "kontrakt": här börjar det som växer
  return group
}

function shadowify(group) {
  group.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })
  return group
}

// ── kontorsplanta: bladverk på stjälkar ur en kruka ──
// height = växtens höjd över jorden (Flower-konventionen).
// Default ≈ gamla utseendets höjd → befintliga anrop ser likvärdiga ut.
export function createPlant({
  height = 0.75,
  leafCount = 9,
  leafColor = 0x3f7d3a,
  potColor = 0xb5651d,
} = {}) {
  const plant = new THREE.Group()
  const s = height / 0.75 // skalfaktor: kruka och blad följer växtens storlek

  const pot = makePot({
    radiusTop: 0.18 * s, radiusBottom: 0.13 * s, height: 0.3 * s, color: potColor,
  })
  plant.add(pot)
  const baseY = pot.userData.soilY

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2e5c2a, roughness: 0.8 })
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.7 })

  // varje "blad" = pivot vid jorden + lutande stjälk + ellipsoidblad i toppen.
  // Pivoten gör att stjälk och blad lutar SOM EN ENHET ut från mitten.
  for (let i = 0; i < leafCount; i++) {
    const ang = i * 2.4 + Math.random() * 0.3        // 137°-varvet + lite oreda
    const frac = 0.55 + Math.random() * 0.45          // stjälkens längd: 55–100 % av height
    const stemLen = height * frac
    const lean = 0.18 + (1 - frac) * 0.5              // korta stjälkar lutar mer utåt

    const pivot = new THREE.Group()
    pivot.position.y = baseY
    pivot.rotation.y = -ang
    pivot.rotation.z = lean

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006 * s, 0.011 * s, stemLen, 6), stemMat)
    stem.position.y = stemLen / 2
    pivot.add(stem)

    // bladet: ellipsoiden från Flower, men störst och hängande i toppen
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.085 * s, 8, 6), leafMat)
    leaf.scale.set(2.1, 0.25, 0.75)
    leaf.position.set(0.1 * s, stemLen, 0)
    leaf.rotation.z = -0.5 + Math.random() * 0.25 // hänger nedåt, olika mycket
    pivot.add(leaf)

    plant.add(pivot) // ← raden jag tappade: utan den är hela enheten föräldralös
  }

  return shadowify(plant)
}

// ─────────────────────────────────────────────────────────────
// Blomma i kruka. height = stjälkens längd över jorden.
// ─────────────────────────────────────────────────────────────
export function createFlower({
  height = 0.55,
  petalCount = 8,
  petalColor = 0xd85f8c,
  centerColor = 0xf1c40f,
  stemColor = 0x3f7d3a,
  potColor = 0xb5651d,
  leafCount = 2,
} = {}) {
  const flower = new THREE.Group()
  const s = height / 0.55 // skalfaktor: blomhuvud och blad följer stjälkens längd

  const pot = makePot({ radiusTop: 0.12, radiusBottom: 0.09, height: 0.2, color: potColor })
  flower.add(pot)
  const baseY = pot.userData.soilY

  const stemMat = new THREE.MeshStandardMaterial({ color: stemColor, roughness: 0.7 })

  // stjälk – aningen tjockare nertill, som riktiga stjälkar
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008 * s, 0.012 * s, height, 8), stemMat)
  stem.position.y = baseY + height / 2
  flower.add(stem)

  // blad längs stjälken: sfärer som SKALAS till bladform (ellipsoider)
  for (let i = 0; i < leafCount; i++) {
    const frac = 0.3 + (i / Math.max(leafCount - 1, 1)) * 0.3 // 30–60 % upp
    const ang = i * 2.4 // varvar runt stjälken, ~137° isär som riktiga blad
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05 * s, 8, 6), stemMat)
    leaf.scale.set(1.7, 0.3, 0.6) // sfär → platt avlångt blad
    leaf.position.set(
      Math.cos(ang) * 0.07 * s,
      baseY + height * frac,
      Math.sin(ang) * 0.07 * s
    )
    leaf.rotation.y = -ang     // peka ut från stjälken
    leaf.rotation.z = 0.45     // vinklat uppåt
    flower.add(leaf)
  }

  // blomhuvudets mitt: tillplattad sfär
  const headY = baseY + height
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.045 * s, 12, 10),
    new THREE.MeshStandardMaterial({ color: centerColor, roughness: 0.9 })
  )
  center.scale.y = 0.5
  center.position.y = headY
  flower.add(center)

  // kronblad: en pivot-grupp per blad, roterad runt mitten
  const petalMat = new THREE.MeshStandardMaterial({ color: petalColor, roughness: 0.6 })
  for (let i = 0; i < petalCount; i++) {
    const pivot = new THREE.Group()
    pivot.position.y = headY
    pivot.rotation.y = (i / petalCount) * Math.PI * 2

    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055 * s, 8, 6), petalMat)
    petal.scale.set(1.5, 0.22, 0.7)  // ellipsoid → kronblad
    petal.position.x = 0.085 * s     // ut från mitten längs pivotens X-axel
    petal.rotation.z = 0.3           // yttre kanten lyft → skålform
    pivot.add(petal)
    flower.add(pivot)
  }

  return shadowify(flower)
}