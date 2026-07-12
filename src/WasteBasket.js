import * as THREE from 'three'

// Papperskorg – muggens ihålighets-recept i kontorsformat:
// öppna rör ytter+inner, cirkelbotten, ringkant över glipan.
// Konisk (vidare upptill) för att läsas som korg, inte hink.
export function createWastebasket({ height = 0.35, color = 0x3a3d42 } = {}) {
  const basket = new THREE.Group()
  const s = height / 0.35

  const rTop = 0.17 * s, rBot = 0.125 * s // kontorsformat: öppning ~34 cm
  const wall = 0.008 * s
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.5, metalness: 0.3,
    side: THREE.DoubleSide, // öppna rör ses från BÅDA håll – som muggen
  })

  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, height, 20, 1, true), mat)
  outer.position.y = height / 2
  basket.add(outer)

  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop - wall, rBot - wall, height, 20, 1, true), mat)
  inner.position.y = height / 2 + 0.01 * s // botten lite upphöjd invändigt
  basket.add(inner)

  const bottom = new THREE.Mesh(new THREE.CircleGeometry(rBot - wall, 20), mat)
  bottom.rotation.x = -Math.PI / 2
  bottom.position.y = 0.02 * s
  basket.add(bottom)

  const rim = new THREE.Mesh(new THREE.RingGeometry(rTop - wall, rTop, 20), mat)
  rim.rotation.x = -Math.PI / 2
  rim.position.y = height
  basket.add(rim)

  basket.traverse((o) => { if (o.isMesh) o.castShadow = true })
  return basket
}