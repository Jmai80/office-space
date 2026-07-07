import * as THREE from 'three'
import { createDesk } from './Desk.js'
import { createMirror } from './Mirror.js'
import { createCabinet } from './Cabinet.js'
import { createLamp } from './Lamp.js'
import { createPlant } from './Plant.js'
import { createBoard, deStijlFace, modernFace, whiteboardFace } from './Board.js'
import { createGlassWall } from './GlassWall.js'
import { createPrinter, createServerRack,createWallClock, createKeypad } from './Appliance.js'
import { createBookshelf } from './Bookshelf.js'
import { createLaptop } from './Laptop.js'
import { createOfficeChair } from './OfficeChair.js'
import { createRug } from './Rug.js'
import { createWaterCooler } from './Appliance.js'

// Norra rummet. Byggs kring sin egen origo (rummets mitt);
// placeras i världen från main.js med set(0, 0, -14).
export function createNorthRoom() {
  const room = new THREE.Group()

  const desk = createDesk()
  desk.position.set(-4, 0, -1)
  room.add(desk)

  const mirror = createMirror(4.4, 2.2)
  mirror.position.set(0, 1.25, -5.88) // platt mot bortre väggen
  room.add(mirror)

  const cabinet = createCabinet({ width: 1.6, height: 0.85, color: 0x6f4e37 })
  cabinet.position.set(4.5, 0, 5.5)
  cabinet.rotation.y = -Math.PI // framsidan in mot rummet (−z)
  room.add(cabinet)

  const lamp = createLamp()
  lamp.position.set(2, 0, 5.5)
  room.add(lamp)

  // glasvägg utan dörr som skärmar av östra delen
  const glassWall2 = createGlassWall({ width: 8, height: 3, doorWidth: 0 })
  glassWall2.position.set(6, 0, -1.85)
  glassWall2.rotation.y = -Math.PI/2
  room.add(glassWall2)

  // två rader med två skrivbord medlaptop i varje, vända mot norra väggen
  const desk3 = createDesk( {monitor: false} )
  desk3.position.set(9.5, 0, 0)
  room.add(desk3)

  const laptop = createLaptop()
  laptop.position.set(9.5, 0.77, 0)
  room.add(laptop)

  const desk4 = createDesk( {monitor: false} )
  desk4.position.set(12.5, 0, 0)
  room.add(desk4)

  const laptop1 = createLaptop()
  laptop1.position.set(12.5, 0.77, 0)
  room.add(laptop1)

  const desk5 = createDesk( {monitor: false} )
  desk5.position.set(9.5, 0, -3)
  room.add(desk5)

  const laptop2 = createLaptop()
  laptop2.position.set(9.5, 0.77, -3)
  room.add(laptop2)

  const desk6 = createDesk( {monitor: false} )
  desk6.position.set(12.5, 0, -3)
  room.add(desk6)

  const laptop3 = createLaptop()
  laptop3.position.set(12.5, 0.77, -3)
  room.add(laptop3)

  // stolar vid varje skrivbord
  const officeChair1 = createOfficeChair()
  officeChair1.position.set(9.5, 0, 1)
  officeChair1.rotation.y = Math.PI/ -2.06
  room.add(officeChair1)

  const officeChair2 = createOfficeChair()
  officeChair2.position.set(12.5, 0, 1)
  officeChair1.rotation.y = Math.PI/ 1.56
  room.add(officeChair2)

  const officeChair3 = createOfficeChair()
  officeChair3.position.set(9.5, 0, -2)
  officeChair3.rotation.y = Math.PI / 1.16
  room.add(officeChair3)

  const officeChair4 = createOfficeChair()
  officeChair4.position.set(12.5, 0, -2)
  officeChair1.rotation.y = Math.PI/ 1.6
  room.add(officeChair4)

  // whiteboard på norra väggen framför skrivborden
  const whiteboard = createBoard({ width: 2.4, height: 1.2, faceMaterial: whiteboardFace() })
  whiteboard.position.set(10.88, 1.5, -5.88) // strax framför väggen, i ögonhöjd
  room.add(whiteboard)

  // stor målning på östra väggen i norra rummet vänd mot 
  //  rummet, in i  rummet (−x)
  const rightIntoRoomPainting = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  rightIntoRoomPainting.position.set(5.88, 1.2, 0) // strax framför väggen, i ögonhöjd
  rightIntoRoomPainting.rotation.y = -Math.PI / 2
  room.add(rightIntoRoomPainting)

  // matta i sydöstra hörnet av norra rummet
  const rug = createRug({ width: 5, depth: 3, color: 0x8b5e3c })
  rug.position.set(16, 0, 2)
  rug.rotation.z = -Math.PI/1.5
  room.add(rug)

  // litet bord med water cooler längst in i hörnet 
  // där jag skapar en egen grupp
  const waterCoolerStation = new THREE.Group()

  // Skapa möblerna (behåll lokala positioner relativt till gruppen)
  const coolerTable = createDesk({ width: 0.6, depth: 0.6, height: 0.8, color: 0x5b4636 })
  coolerTable.position.set(0, 0, 0) // Centrerad i gruppen

  const waterCooler = createWaterCooler()
  waterCooler.position.set(0, 0.8, 0) // Samma X och Z, men ovanpå bordet (Y = 0.8)

  waterCoolerStation.add(coolerTable)
  waterCoolerStation.add(waterCooler)

  // Positionera hela gruppen i rummet
  waterCoolerStation.position.set(19, 0, 5)
  waterCoolerStation.rotation.y = Math.PI/-1.39
  room.add(waterCoolerStation)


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

  // kodpanel vid ingången till teknikrummet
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