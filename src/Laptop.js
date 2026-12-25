import * as THREE from 'three'
import { metalMat, lacquerMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

export function createLaptop() {
  const laptop = new THREE.Group()
  const body    = metalMat(0xa9abae, { metalness: 0.7 })
  const display = lacquerMat(0x07090c, { roughness: 0.12, clearcoat: 1 })

  // underdel (tangentbord)
  const base = new THREE.Mesh(softBox(0.32, 0.016, 0.22, 0.006, 3), body)
  base.position.y = 0.01
  laptop.add(base)

  // tangenter och styrplatta
  const c = document.createElement('canvas')
  c.width = 512; c.height = 300
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#8e9093'; ctx.fillRect(0, 0, 512, 300)
  ctx.fillStyle = '#17181a'
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) {
    if (r === 4 && k > 4 && k < 9) continue
    ctx.beginPath(); ctx.roundRect(20 + k * 34, 14 + r * 33, 30, 28, 4); ctx.fill()
  }
  ctx.beginPath(); ctx.roundRect(190, 146, 132, 28, 4); ctx.fill()
  ctx.fillStyle = '#7f8184'; ctx.beginPath(); ctx.roundRect(166, 194, 180, 94, 7); ctx.fill()
  const deckTex = new THREE.CanvasTexture(c)
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.176),
    new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.5, metalness: 0.3 }))
  deck.rotation.x = -Math.PI / 2
  deck.position.set(0, 0.0186, 0.008)
  laptop.add(deck)

  // skärm på ett gångjärn vid bakkanten
  const hinge = new THREE.Group()
  hinge.position.set(0, 0.02, -0.11)
  laptop.add(hinge)

  const screen = new THREE.Mesh(softBox(0.32, 0.21, 0.008, 0.0035, 3), body)
  screen.position.y = 0.1
  hinge.add(screen)

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.306, 0.194), display)
  glass.position.set(0, 0.1, 0.007)
  hinge.add(glass)

  hinge.rotation.x = -0.4 // lutar skärmen bakåt = öppen

  laptop.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true })
  return laptop
}