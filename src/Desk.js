import * as THREE from 'three'
import { createScreen } from './Appliance.js'
import { createKeyboard, createMouse } from './Peripherals.js'

export function createDesk({ monitor = true } = {}) {
  const desk = new THREE.Group()
  const wood  = new THREE.MeshStandardMaterial({ color: 0x6b4f3a })
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3a3a })

  const topW = 1.6, topD = 0.8, topH = 0.05, legH = 0.72

  // bordsskiva
  const top = new THREE.Mesh(new THREE.BoxGeometry(topW, topH, topD), wood)
  top.position.y = legH + topH / 2
  top.castShadow = true
  desk.add(top)

  // fyra ben
  const legGeo = new THREE.BoxGeometry(0.06, legH, 0.06)
  const inset = 0.08
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, metal)
      leg.position.set(sx * (topW / 2 - inset), legH / 2, sz * (topD / 2 - inset))
      desk.add(leg)
    }
  }

  // ── arbetsplatsen: skärm + tangentbord + mus ──
  // Återanvänder createScreen (radio-nivå, samma som på byrån i East)
  // i stället för en egen grå låda. Skivans ovansida = legH + topH.
  if (monitor) {
    const surface = legH + topH

    const screen = createScreen({ width: 0.5, mount: 'stand' })
    screen.position.set(0, surface, -0.12) // en bit in på skivan
    desk.add(screen)
    desk.userData.screen = screen // framtida av/på-interaktion (userData.video/face)

    const keyboard = createKeyboard({ width: 0.4 })
    keyboard.position.set(0, surface, 0.14) // framför skärmen, mot användaren
    desk.add(keyboard)

    const mouse = createMouse()
    mouse.position.set(0.32, surface, 0.16) // till höger om tangentbordet
    mouse.rotation.y = -0.35 // ingen lägger ifrån sig musen spikrakt
    desk.add(mouse)
  }

  return desk
}