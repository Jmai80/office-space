import * as THREE from 'three'
import { createDesk } from './Desk.js'
import { createMirror } from './Mirror.js'
import { createCabinet } from './Cabinet.js'
import { createLamp } from './Lamp.js'
import { createPlant } from './Plant.js'
import { createBoard, deStijlFace, modernFace } from './Board.js'
import { createGlassWall } from './GlassWall.js'
import { createPrinter, createServerRack } from './Appliance.js'
import { createBookshelf } from './Bookshelf.js'
import { createWallClock, createKeypad } from './Appliance.js'

// Norra rummet. Byggs kring sin egen origo (rummets mitt);
// placeras i världen från main.js med set(0, 0, -14).
export function createNorthRoom() {
  const room = new THREE.Group()

  const desk = createDesk()
  desk.position.set(-4, 0, -1)
  room.add(desk)

  const mirror = createMirror(2.4, 2.2)
  mirror.position.set(0, 1.25, -5.88) // platt mot bortre väggen
  room.add(mirror)

  const cabinet = createCabinet({ width: 1.6, height: 0.85, color: 0x6f4e37 })
  cabinet.position.set(4.5, 0, 5.5)
  cabinet.rotation.y = -Math.PI // framsidan in mot rummet (−z)
  room.add(cabinet)

  const lamp = createLamp()
  lamp.position.set(2, 0, 5.5)
  room.add(lamp)

  const plant = createPlant()
  plant.position.set(18, 0, -4) // nordöstra hörnet
  room.add(plant)

  // två tavlor på västra väggen
  const painting1 = createBoard({ width: 2.4, height: 1.2, faceMaterial: deStijlFace() })
  painting1.position.set(-19.88, 1.2, -2)
  painting1.rotation.y = Math.PI / 2
  room.add(painting1)

  const painting2 = createBoard({ width: 2.4, height: 1.2, faceMaterial: deStijlFace() })
  painting2.position.set(-19.88, 1.2, 2)
  painting2.rotation.y = Math.PI / 2
  painting2.rotation.z = Math.PI
  room.add(painting2)

  // en modernistisk tavla på södra väggen
  const painting3 = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  painting3.position.set(-12, 1.2, 5.88)
  painting3.rotation.y = Math.PI
  room.add(painting3)

  // planta i sydvästra hörnet
  const plant2 = createPlant({height: 2})
  plant2.position.set(-18, 0, 4)
  room.add(plant2)

  // glasvägg som skärmar av västra delen
  const glassWall = createGlassWall({ width: 11.5, height: 3, doorWidth: 1.4 })
  glassWall.position.set(-7, 0, 0)
  glassWall.rotation.y = Math.PI/2
  room.add(glassWall)

  // kodepanel vid ingången till teknikrummet
  const keypad = createKeypad()
  keypad.position.set(-7, 1.2, -0.9)
  keypad.rotation.y = Math.PI/2
  room.add(keypad)

  // en skrivare på ett skrivbord på västra sidan av glasväggen
  const desk2 = createDesk({monitor: false})
  desk2.position.set(-15, 0, -5.3)
  room.add(desk2)

  const printer = createPrinter()
  printer.position.set(-15, 0.7, -5.3)
  room.add(printer)

  const serverRack = createServerRack({width: 1.6, depth: 0.6, height: 1.8 })
  serverRack.position.set(-15, 0, 5.3)
  serverRack.rotation.y = Math.PI
  room.add(serverRack)

  // en bokhylla vid norra väggen innanför glasväggen
  const bookshelf = createBookshelf({ width: 1.6, height: 2.2, depth: 0.4 })
  bookshelf.position.set(-10, 0, -5.7)
  room.add(bookshelf)

  // väggklocka till vänster om bokhyllan
  const wallClock = createWallClock( { radius: .7 } )
  wallClock.position.set(-13, 2, -5.7)
  room.add(wallClock)

  return room
}