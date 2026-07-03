import * as THREE from 'three'

// Stort bord (t.ex. mötesbord). Byggs kring sin egen mitt, golvet vid y=0.
export function createTable({
  width  = 2.4,
  depth  = 1.2,
  height = 0.74,
  color  = 0x5b4636,
} = {}) {
  const table = new THREE.Group()
  const wood  = new THREE.MeshStandardMaterial({ color })
  const metal = new THREE.MeshStandardMaterial({ color: 0x2f2f2f, metalness: 0.4, roughness: 0.5 })

  const topH = 0.05
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, topH, depth), wood)
  top.position.y = height - topH / 2
  top.castShadow = true
  table.add(top)

  const legH = height - topH
  const legGeo = new THREE.BoxGeometry(0.08, legH, 0.08)
  const inset = 0.2
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, metal)
      leg.position.set(sx * (width / 2 - inset), legH / 2, sz * (depth / 2 - inset))
      leg.castShadow = true
      table.add(leg)
    }
  }

  return table
}