import * as THREE from 'three'
import { createDesk } from './Desk.js'
import { createLaptop } from './Laptop.js'
import { createChair } from './Chair.js'
import { createLamp } from './Lamp.js'
import { createPlant } from './Plant.js'
import { createMirror } from './Mirror.js'
import { createInnerWall } from './InnerWall.js'
import { createDoor } from './Door.js'
import {
  createTiledFloor, createTiledWall, createToilet, createSink, createShower,
} from './WhiteGoods.js'

// Västra rummet. Origo i rummets mitt; placeras med set(-14, 0, 0) i main.js.
// Norra halvan: arbetsplats. Sydväst: badrum bakom riktig innervägg med
// WC-dörr. Sydöst: litet förrum.
export function createWestRoom() {
  const room = new THREE.Group()

  // ── arbetsplatsen (oförändrad) ──
  const desk = createDesk({ monitor: false })
  desk.position.set(0, 0, -4)
  room.add(desk)

  const laptop = createLaptop()
  laptop.position.set(0, 0.77, -3.9)
  room.add(laptop)

  const chair = createChair()
  chair.position.set(0, 0, -2.9)
  chair.rotation.y = Math.PI
  room.add(chair)

  const deskLamp = createLamp({ height: 0.7 })
  deskLamp.position.set(-0.5, 0.75, -4)
  room.add(deskLamp)

  const floorLamp = createLamp()
  floorLamp.position.set(5.5, 0, -1)
  room.add(floorLamp)

  // plantan i förrummet framför badrumsdörren
  const plant = createPlant()
  plant.position.set(5, 0, 7)
  room.add(plant)

  // ── badrummet: x −6…−1, z 4.4…7.9 ──
  // norrvägg: hel innervägg (ingen dörr)
  const bathWallNorth = createInnerWall({ length: 5.0, doorWidth: 0 })
  bathWallNorth.position.set(-3.5, 0, 4.4) // spänner x −6…−1
  room.add(bathWallNorth)

  // östervägg: innervägg med dörröppning i mitten
  const bathWallEast = createInnerWall({ length: 3.5, doorWidth: 0.9 })
  bathWallEast.position.set(-1, 0, 6.15) // spänner z 4.4…7.9
  bathWallEast.rotation.y = Math.PI / 2
  room.add(bathWallEast)

  // WC-dörr i öppningen: gångjärn vid öppningens norra kant (z 5.7),
  // bladet spänner mot söder (öppningen är z 5.7–6.6)
  const bathDoor = createDoor({ sign: 'wc' })
  bathDoor.position.set(-1, 0, 5.7)
  bathDoor.rotation.y = -Math.PI / 2
  room.add(bathDoor)

  // kaklat golv över zonen
  const bathFloor = createTiledFloor({
    width: 4.88, depth: 3.48, tileSize: 0.4,
    colorA: '#dcebe8', colorB: '#b7d6cf',
  })
  bathFloor.position.set(-3.44, 0, 6.14)
  room.add(bathFloor)

  // kakel golv-till-tak på södra och västra väggen
  const bathTileSouth = createTiledWall({
    width: 4.88, height: 3, colorA: '#dcebe8', colorB: '#b7d6cf',
  })
  bathTileSouth.position.set(-3.44, 1.5, 7.88)
  bathTileSouth.rotation.y = Math.PI
  room.add(bathTileSouth)

  const bathTileWest = createTiledWall({
    width: 3.44, height: 3, colorA: '#dcebe8', colorB: '#b7d6cf',
  })
  bathTileWest.position.set(-5.87, 1.5, 6.16)
  bathTileWest.rotation.y = Math.PI / 2
  room.add(bathTileWest)

  // dusch i sydvästhörnet, toalett och handfat längs södra väggen
  const shower = createShower()
  shower.position.set(-5.3, 0, 7.3)
  shower.rotation.y = Math.PI / 2
  room.add(shower)

  const toilet = createToilet()
  toilet.position.set(-3.7, 0, 7.45)
  toilet.rotation.y = Math.PI
  room.add(toilet)

  const sink = createSink()
  sink.position.set(-2.5, 0, 7.5)
  sink.rotation.y = Math.PI
  room.add(sink)

  const bathMirror = createMirror(0.7, 0.9)
  bathMirror.position.set(-2.5, 1.55, 7.84)
  bathMirror.rotation.y = Math.PI
  room.add(bathMirror)

  return room
}