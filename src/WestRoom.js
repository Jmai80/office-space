import * as THREE from 'three'
import { createDesk } from './Desk.js'
import { createLaptop } from './Laptop.js'
import { createChair } from './Chair.js'
import { createLamp, createWallLamp } from './Lamp.js'
import { createPlant } from './Plant.js'
import { createMirror } from './Mirror.js'
import { createInnerWall } from './InnerWall.js'
import { createDoor } from './Door.js'
import {
  createTiledFloor, createTiledWall, 
  createToilet, createSink, 
  createShower, createBathShelf
} from './WhiteGoods.js'
import { createBookshelf } from './BookShelf.js'
import { createBasicPainting } from './Board.js'
import { createLightSwitch } from './Appliance.js'

// Västra rummet. Origo i rummets mitt; placeras med set(-14, 0, 0) i main.js.
// Norra halvan: arbetsplats. HELA södra delen (z 4.4–7.9): badrum bakom
// innervägg med WC-dörr nära rummets ingång.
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

  //golvlampa vid ingången
  const floorLamp = createLamp()
  floorLamp.position.set(5.5, 0, -1)
  room.add(floorLamp)

  // strömbrytare vid ingången
  const lightSwitch = createLightSwitch()
  lightSwitch.position.set(5.87, 1.2, 0.75)
  lightSwitch.rotation.y = -Math.PI / 2
  room.add(lightSwitch)

  // ── koppla brytaren till golvlampan ──
  // Blueprinten vet inget om lampor; rummet, som skapade båda, drar tråden.
  const LAMP_INTENSITY = floorLamp.userData.light.intensity // spara "på"-styrkan

  lightSwitch.userData.label = 'Släck lampan' // startläge: på
  lightSwitch.userData.onInteract = () => {
    const on = !lightSwitch.userData.on
    lightSwitch.userData.on = on
    lightSwitch.userData.hinge.rotation.x = on ? 0.12 : -0.12
    floorLamp.userData.light.intensity = on ? LAMP_INTENSITY : 0
    floorLamp.userData.bulb.material.emissiveIntensity = on ? 1 : 0
    lightSwitch.userData.label = on ? 'Släck lampan' : 'Tänd lampan'
  }

  // bokhylla mot södra väggen (väggens mitt = x 0, z 0)
  const bookcase = createBookshelf({height: 2.0, width: 1.8, depth: 0.3})
  bookcase.position.set(0, 0, 4)
  bookcase.rotation.y = Math.PI
  room.add(bookcase)

  // naivistisk båt-målning på västra väggen
  const kidsPainting = createBasicPainting({height: 1.2, width: 2.4, motif: 'boat'})          // slumpar hus eller båt
  kidsPainting.position.set(-5.85, 1.3, -1)            // mot väggen, nudgad ut
  kidsPainting.rotation.y = Math.PI / 2                          // rotera efter vägg som vanligt
  room.add(kidsPainting)

  // naivistisk hus-målning på norra väggen
  const housePainting = createBasicPainting({height: 1.2, width: 2.4, motif: 'house'})          // slumpar hus eller båt
  housePainting.position.set(0, 1.3, -7.8)            // mot väggen, nudgad ut
  room.add(housePainting)

  // ── badrummet: hela bredden, z 4.4–7.9 ──
  // norrvägg tvärs över rummet, dörröppning förskjuten österut (nära ingången)
  const bathWall = createInnerWall({ length: 12, doorWidth: 0.9, doorOffset: 3.5 })
  bathWall.position.set(0, 0, 4.4) // öppningen hamnar vid x 3.05–3.95
  room.add(bathWall)

  // WC-dörr: gångjärn vid öppningens västra kant, bladet spänner österut.
  // Negativ ajar-vinkel = öppnas IN i badrummet (+z).
  const bathDoor = createDoor({ sign: 'wc', ajar: -0.45 })
  bathDoor.position.set(3.05, 0, 4.4)
  room.add(bathDoor)

  // kaklat golv över hela zonen
  const bathFloor = createTiledFloor({
    width: 11.76, depth: 3.48, tileSize: 0.4,
    colorA: '#dcebe8', colorB: '#b7d6cf',
  })
  bathFloor.position.set(0, 0, 6.14) // y sätts av blueprinten (0.02)
  room.add(bathFloor)

  // kakel golv-till-tak på södra, västra och östra väggen
  const bathTileSouth = createTiledWall({
    width: 11.76, height: 3, colorA: '#dcebe8', colorB: '#b7d6cf',
  })
  bathTileSouth.position.set(0, 1.5, 7.88)
  bathTileSouth.rotation.y = Math.PI
  room.add(bathTileSouth)

  const bathTileWest = createTiledWall({
    width: 3.44, height: 3, colorA: '#dcebe8', colorB: '#b7d6cf',
  })
  bathTileWest.position.set(-5.87, 1.5, 6.16)
  bathTileWest.rotation.y = Math.PI / 2
  room.add(bathTileWest)

  const bathTileEast = createTiledWall({
    width: 3.44, height: 3, colorA: '#dcebe8', colorB: '#b7d6cf',
  })
  bathTileEast.position.set(5.87, 1.5, 6.16)
  bathTileEast.rotation.y = -Math.PI / 2
  room.add(bathTileEast)

  // dusch i sydvästhörnet
  const shower = createShower()
  shower.position.set(-5.3, 0, 7.3)
  shower.rotation.y = Math.PI / 2
  room.add(shower)

  // toalett och handfat med spegel längs södra väggen
  const toilet = createToilet()
  toilet.position.set(-3, 0, 7.45)
  toilet.rotation.y = Math.PI
  room.add(toilet)

  const sink = createSink()
  sink.position.set(-1.2, 0, 7.5)
  sink.rotation.y = Math.PI
  room.add(sink)

  const bathMirror = createMirror(0.7, 0.9)
  bathMirror.position.set(-1.2, 1.55, 7.84)
  bathMirror.rotation.y = Math.PI
  room.add(bathMirror)

  // planta inne i badrummet – de trivs i fukten
  const plant = createPlant()
  plant.position.set(5, 0, 7)
  room.add(plant)

  // lampett ovanför spegeln (spegelns överkant ligger på 2.0)
  const mirrorLamp = createWallLamp()
  mirrorLamp.position.set(-1.2, 2.2, 7.88)
  mirrorLamp.rotation.y = Math.PI
  room.add(mirrorLamp)

  // hylla på västra väggen bredvid duschen (duschen slutar vid z ≈ 6.8)
  const showerShelf = createBathShelf()
  showerShelf.position.set(-5.87, 1.2, 5.9)
  showerShelf.rotation.y = Math.PI / 2
  room.add(showerShelf)

  // solida delar som spelare och kamera ska krocka med
  room.userData.colliders = [bathWall, bathDoor]
  room.userData.interactables = [bathDoor, lightSwitch]

  return room
}