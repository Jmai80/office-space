import * as THREE from 'three'

// Enkel stol (mat-/besöksstol). height = TOTALHÖJD golv→ryggstödets topp.
// Default 0.95 = gamla utseendet. Sitsen hamnar på ~47 % av totalen.
export function createChair({
  height = 0.95,
  color = 0x6b4f3a,      // stommen (trä)
  seatColor = 0x2e3338,  // sits/rygg (dyna)
} = {}) {
  const chair = new THREE.Group()
  const s = height / 0.95

  const wood = new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
  const pad  = new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.9 })

  const seatH = 0.45 * s
  const seatW = 0.45 * s
  const seatT = 0.05 * s

  // sits + smalare framkantsfas (avfasningen: liten låda under framkanten)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(seatW, seatT, seatW), pad)
  seat.position.y = seatH
  chair.add(seat)
  const lip = new THREE.Mesh(new THREE.BoxGeometry(seatW * 0.92, seatT * 0.6, 0.04 * s), wood)
  lip.position.set(0, seatH - seatT * 0.7, seatW / 2 - 0.02 * s)
  chair.add(lip)

  // ryggstöd: LUTAR bakåt några grader – pivotgreppet i miniatyr
  const backH = height - seatH
  const back = new THREE.Mesh(new THREE.BoxGeometry(seatW, backH, 0.05 * s), pad)
  back.position.set(0, seatH + backH / 2, -seatW / 2 + 0.025 * s)
  back.rotation.x = -0.08 // små bakåtlutningen som gör "stol" av "låda"
  chair.add(back)

  // ben, lätt utställda nedtill (rotation), + tvärslåar
  const legGeo = new THREE.BoxGeometry(0.05 * s, seatH, 0.05 * s)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, wood)
      leg.position.set(sx * 0.185 * s, seatH / 2, sz * 0.185 * s)
      leg.rotation.z = sx * -0.04
      leg.rotation.x = sz * 0.04
      chair.add(leg)
    }
  }
  for (const sz of [-1, 1]) { // tvärslåar mellan benparen
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.03 * s, 0.03 * s), wood)
    rail.position.set(0, seatH * 0.35, sz * 0.185 * s)
    chair.add(rail)
  }

  chair.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return chair
}