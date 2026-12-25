import * as THREE from 'three'
import { woodMat, metalMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

// Stort bord (t.ex. mötesbord). Byggs kring sin egen mitt, golvet vid y=0.
export function createTable({
  width  = 2.4,
  depth  = 1.2,
  height = 0.74,
  color  = 0x5b4636,
} = {}) {
  const table = new THREE.Group()
  const wood  = woodMat(color, { roughness: 0.55 })
  const metal = metalMat(0x55565a)

  const topH = 0.05
  const top = new THREE.Mesh(softBox(width, topH, depth), wood)
  top.position.y = height - topH / 2
  top.castShadow = true
  table.add(top)

  const legH = height - topH
  const legGeo = softBox(0.08, legH, 0.08)
  const inset = 0.2
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, metal)
      leg.position.set(sx * (width / 2 - inset), legH / 2, sz * (depth / 2 - inset))
      leg.castShadow = true
      table.add(leg)
    }
  }

  table.traverse((o) => { if (o.isMesh) o.receiveShadow = true })
  return table
}