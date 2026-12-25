import * as THREE from 'three'
import { stoneMat } from './grafik/Ytor.js'

// ── delad hjälpare: kruka + jord, används av både planta och blomma ──
function makePot({ radiusTop = 0.18, radiusBottom = 0.13, height = 0.3, color = 0xb5651d } = {}) {
  const group = new THREE.Group()
  // svarvad kruka: kant upptill, tjocklek i godset, liten fas nedtill
  const t = radiusTop * 0.09
  const pot = new THREE.Mesh(
    new THREE.LatheGeometry([
      [0, 0], [radiusBottom * 0.94, 0], [radiusBottom, height * 0.03], [radiusTop * 0.955, height * 0.8],
      [radiusTop * 1.05, height * 0.81], [radiusTop * 1.07, height * 0.83], [radiusTop * 1.07, height * 1.03],
      [radiusTop * 1.04, height * 1.06], [radiusTop * 1.07 - t, height * 1.06], [radiusTop * 1.05 - t, height * 0.9],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 40),
    stoneMat(color)
  )
  pot.material.side = THREE.DoubleSide
  group.add(pot)

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop * 0.89, radiusTop * 0.89, 0.04, 16),
    stoneMat(0x4a3524)
  )
  soil.position.y = height
  group.add(soil)

  group.userData.soilY = height + 0.02 // "kontrakt": här börjar det som växer
  return group
}

// Ett blad: smal yta som viks längs mittnerven och böjer sig av sin egen
// tyngd. Hörnpunkterna bär färgen: ljusare nerv, mörkare kant.
function leafGeometry(length, width, droop, color) {
  const L = 12, W = 4
  const pos = [], col = [], idx = []
  const c = new THREE.Color()
  let x = 0, y = 0, angle = 0.55 // bladet lämnar stjälken uppåt...
  for (let i = 0; i <= L; i++) {
    const t = i / L
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)), 0.75) * (1 - t * 0.25)
    for (let k = 0; k <= W; k++) {
      const u = (k / W) * 2 - 1
      pos.push(x, y + Math.abs(u) * w * 0.28 + Math.sin(t * 17) * Math.abs(u) * w * 0.05, u * w)
      c.copy(color).multiplyScalar(u === 0 ? 1.45 : 1.02 - Math.abs(u) * 0.22 + t * 0.12)
      col.push(c.r, c.g, c.b)
      if (i < L && k < W) { const a = i * (W + 1) + k, b = a + W + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
    }
    x += Math.cos(angle) * length / L
    y += Math.sin(angle) * length / L
    angle -= droop / L // ...och tyngs ner mot spetsen
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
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
  const leafMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4, side: THREE.DoubleSide })
  const leafTone = new THREE.Color(leafColor)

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

    // ett stort blad i toppen och två mindre längs stjälken
    const blades = [[1, 0.42, 0], [0.72, 0.33, 2.3], [0.48, 0.27, 4.1]]
    for (const [at, len, turn] of blades) {
      const tone = leafTone.clone().offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.05)
      const leaf = new THREE.Mesh(
        leafGeometry(len * s * (0.85 + Math.random() * 0.3), 0.05 * s, 1.5 + Math.random() * 0.7, tone), leafMat)
      leaf.position.y = stemLen * at
      leaf.rotation.y = Math.PI + turn + (Math.random() - 0.5) * 0.7 // utåt, bort från mitten
      pivot.add(leaf)
    }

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