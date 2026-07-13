import * as THREE from 'three'
import { createScreen } from './Appliance.js'
import { createKeyboard, createMouse } from './Peripherals.js'

// Skrivbord. height = SKIVANS OVANSIDA (arbetshöjden – det mått man
// bryr sig om när saker ska stå på bordet). Defaults = gamla utseendet.
export function createDesk({
  width = 1.6,
  depth = 0.8,
  height = 0.77,
  color = 0x6b4f3a,
  monitor = true,
} = {}) {
  const desk = new THREE.Group()
  const wood  = new THREE.MeshStandardMaterial({ color, roughness: 0.65 })
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.4, roughness: 0.5 })

  const topH = 0.05
  const legH = height - topH // skivans ovansida = legH + topH = height

  const top = new THREE.Mesh(new THREE.BoxGeometry(width, topH, depth), wood)
  top.position.y = legH + topH / 2
  top.castShadow = true
  desk.add(top)

  const legGeo = new THREE.BoxGeometry(0.06, legH, 0.06)
  const inset = 0.08
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, metal)
      leg.position.set(sx * (width / 2 - inset), legH / 2, sz * (depth / 2 - inset))
      leg.castShadow = true
      desk.add(leg)
    }
  }

  // ── arbetsplatsen: skärm + tangentbord + mus ──
  // Fasta storlekar (riktiga prylar växer inte med bordet!),
  // men POSITIONERNA följer skivans mått och höjd.
  if (monitor) {
    const surface = height

    const screen = createScreen({ width: 0.5, mount: 'stand' })
    screen.position.set(0, surface, -depth * 0.15)
    desk.add(screen)
    desk.userData.screen = screen

    const keyboard = createKeyboard({ width: 0.4 })
    keyboard.position.set(0, surface, depth * 0.175)
    desk.add(keyboard)

    const mouse = createMouse()
    mouse.position.set(0.32, surface, depth * 0.2)
    mouse.rotation.y = -0.35
    desk.add(mouse)
  }

  return desk
}