import * as THREE from 'three'
import { createPlant, createFlower } from './Plant.js'
import { createBoard, modernFace, deStijlFace } from './Board.js'
import { createChair } from './Chair.js'
import { createCabinet } from './Cabinet.js'
import { createTable } from './Table.js'
import { createWaterCooler, createRadio, createVendingMachine } from './Appliance.js'

// Östra rummet. Origo i rummets mitt; placeras med set(14, 0, 0) i main.js.
export function createEastRoom() {
  const room = new THREE.Group()

  // planta i nordöstra hörnet
  const plant = createPlant()
  plant.position.set(4.5, 0, -6.5) 
  room.add(plant)

  // planta i sydöstra hörnet
  const plant2 = createPlant()
  plant2.position.set(4.5, 0, 6.5)
  room.add(plant2)

  // modern målning på bortre väggen (−z), vänd in i rummet (+z)
  const modernPainting = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  modernPainting.position.set(0, 1.2, -7.85)
  room.add(modernPainting)

  // modern målning på östra väggen, mellan stolarna, vänd in mot rummet (−x)
  const modernPainting2 = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  modernPainting2.position.set(5.88, 1.2, 0)
  modernPainting2.rotation.y = -Math.PI / 2
  room.add(modernPainting2)

  // två stolar på var sida av tavlan, vända mot rummet
  const chair1 = createChair()
  chair1.position.set(5.5, 0, 2)
  chair1.rotation.y = -Math.PI / 2
  room.add(chair1)

  const chair2 = createChair()
  chair2.position.set(5.5, 0, -2)
  chair2.rotation.y = -Math.PI / 2
  room.add(chair2)

  // byrå vid södra väggen
  const cabinet = createCabinet({ width: 2.6, height: 1.4, depth: 0.8 })
  cabinet.position.set(0, 0, 7.5)
  cabinet.rotation.y = Math.PI
  room.add(cabinet)

  // bord med stolar i nordöstra hörnet, radio på bordet
  const table2 = createTable({ width: 2.5, depth: 1.4, height: 0.9 })
  table2.position.set(2, 0, -4)
  table2.rotation.y = Math.PI / 2
  room.add(table2)

  const chair3 = createChair({height: 1.4})
  chair3.position.set(table2.position.x + 0.65, 0, table2.position.z - 0.65)
  chair3.rotation.y = -Math.PI / 2
  room.add(chair3)

  const chair4 = createChair({height: 1.4})
  chair4.position.set(table2.position.x + 0.65, 0, table2.position.z + 0.65)
  chair4.rotation.y = -Math.PI / 2
  room.add(chair4)

  const chair5 = createChair({height: 1.4})
  chair5.position.set(table2.position.x - 0.65, 0, table2.position.z + 0.65)
  chair5.rotation.y = Math.PI / 1.6
  room.add(chair5)

  const chair6 = createChair({height: 1.4})
  chair6.position.set(table2.position.x - 0.65, 0, table2.position.z - 0.65)
  chair6.rotation.y = Math.PI / 2.3
  room.add(chair6)

  const radio = createRadio()
  radio.position.set(table2.position.x - 0.45, 0.91, table2.position.z + 1)
  radio.rotation.y = Math.PI / 0.26
  room.add(radio)

  // liten blomma på bordet, bakom radion
  const tableFlower = createFlower({
    height: 0.35, petalCount: 6, petalColor: 0xd85f8c,
  })
  tableFlower.position.set(table2.position.x + 0.1, 0.91, table2.position.z)
  room.add(tableFlower)

  // bord vid västra väggen
  const table = createTable({ width: 2.5, depth: 1.4, height: 0.9 })
  table.position.set(-4, 0, 4)
  table.rotation.y = Math.PI / 2
  room.add(table)

  // de Stijl-tavla liggande på bordet (naket plan – ram behövs inte plant)
  const deStijlPainting = createBoard({ width: 1.0, height: 0.6, frame: false, faceMaterial: deStijlFace() })
  deStijlPainting.position.set(-4, 0.91, 4)
  deStijlPainting.rotation.x = -Math.PI / 2 // platt på bordet
  deStijlPainting.rotation.z = Math.PI / 7  // vänd mot rummet
  room.add(deStijlPainting)

  // vattenkylare vid västra väggen vänd mot rummets mitt
  const waterCooler = createWaterCooler({ height: 1.5 })
  waterCooler.position.set(-4.5, 0, -6.5)
  waterCooler.rotation.y = Math.PI / 3.9
  room.add(waterCooler)

  // vending machine till vänster om ingången, vänd mot rummet
  const vendingMachine = createVendingMachine({ width: 1.2, height: 2.2, depth: 0.6 })
  vendingMachine.position.set(-4.5, 0, -2)
  vendingMachine.rotation.y = Math.PI / 2
  room.add(vendingMachine)

  return room
}