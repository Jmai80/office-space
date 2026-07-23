import * as THREE from 'three'
import { createBookshelf } from './BookShelf.js'
import { createCabinet } from './Cabinet.js'
import { createPlant } from './Plant.js'
import { createGlassWall } from './GlassWall.js'
import { createTable } from './Table.js'
import { createDesk } from './Desk.js'
import { createLaptop } from './Laptop.js'
import { createOfficeChair } from './OfficeChair.js'
import { createBoard, whiteboardFace, deStijlFace, createBulletinBoard } from './Board.js'
import { createScreen } from './Appliance.js'
import { createStatue } from './Statue.js'

// Södra rummet. Origo i rummets mitt; placeras med set(0, 0, 14) i main.js.
export function createSouthRoom() {
  const room = new THREE.Group()

  // ── östra delen: hyllor och skåp längs bortre väggen (−z) ──
  const tallShelf = createBookshelf({ height: 2.5, width: 1.5 })
  tallShelf.position.set(14, 0, 5.7)
  tallShelf.rotation.y = Math.PI
  room.add(tallShelf)

  const shelf2 = createBookshelf({ height: 1.85, width: 1.4, depth: 0.45, color: 0x8a5a2b })
  shelf2.position.set(18, 0, 5.7)
  shelf2.rotation.y = Math.PI
  room.add(shelf2)

  const cabinet = createCabinet({ width: 1.6, height: 0.85, color: 0x6f4e37 })
  cabinet.position.set(16, 0, 5.7)
  cabinet.rotation.y = -Math.PI
  room.add(cabinet)

  const shelf4 = createBookshelf({ height: 1.85, width: 1.4, depth: 0.45, color: 0x8a5a2b })
  shelf4.position.set(2, 0, 5.7)
  shelf4.rotation.y = -Math.PI
  room.add(shelf4)

  const shelf3 = createBookshelf({ height: 1.85, width: 1.4, depth: 0.45, color: 0x8a5a2b })
  shelf3.position.set(19.7, 0, 1.7)
  shelf3.rotation.y = -Math.PI / 2
  room.add(shelf3)

  const plantByShelf = createPlant()
  plantByShelf.position.set(4, 0, 5.7)
  room.add(plantByShelf)

  // staty i östra delen, framför hyllorna (−z) – en klassisk byst på sockel
  const statue = createStatue({ height: 2.85, pedestalType: 'stone', pedestalColor: null, marbleColor: 0xf0eedf })
  statue.position.set(10, 0, 0)
  statue.rotation.y = -Math.PI/2
  room.add(statue)

  // ── västra delen: mötesrum bakom glasvägg ──
  const glassWall = createGlassWall({ width: 12, height: 3, doorWidth: 1.4 })
  glassWall.position.set(-6, 0, 0)
  glassWall.rotation.y = Math.PI / 2
  room.add(glassWall)

  const table = createTable({ width: 4, depth: 2.3, height: 1, color: 0x5b4636 })
  table.position.set(-13, 0, 0)
  room.add(table)

  const cornerPlant = createPlant()
  cornerPlant.position.set(-18, 0, 4)
  room.add(cornerPlant)

  // skrivbordet vid norra väggen
  const desk = createDesk({ monitor: false })
  desk.position.set(4, 0, -5)
  desk.rotation.y = Math.PI
  room.add(desk)

  const laptop = createLaptop()
  laptop.position.set(4, 0.77, -5 + 0.11)
  room.add(laptop)

  // ── stolar runt mötesbordet ──
  const tableX = -13               // bordets mitt (x)
  const halfW = 2, halfD = 1.15    // bordets halva mått (width 4, depth 2.3)
  const gap = 0.5                  // hur långt utanför kanten stolens mitt sitter

  for (const dx of [-1, 0, 1]) {   // tre lägen längs långsidorna
    const north = createOfficeChair()
    north.position.set(tableX + dx, 0, halfD + gap)
    north.rotation.y = Math.PI     // vänd mot −z, in mot bordet
    room.add(north)

    const south = createOfficeChair()
    south.position.set(tableX + dx, 0, -halfD - gap) // default-riktning (+z) räcker
    room.add(south)
  }

  // chefsstol vid västra kortändan, vänd in mot bordet (+x)
  const boss = createOfficeChair({ backHeight: 0.9, armrests: true, color: 0x2a2a2a })
  boss.position.set(tableX - halfW - gap, 0, 0)
  boss.rotation.y = Math.PI / 2
  room.add(boss)

  // ── whiteboard på väggen bakom chefsstolen (västra väggen) ──
  const whiteboard = createBoard({ width: 2.4, height: 1.2, faceMaterial: whiteboardFace() })
  whiteboard.position.set(-19.85, 1.5, 0) // strax framför väggen, i ögonhöjd
  whiteboard.rotation.y = Math.PI / 2      // ytan vänd in mot rummet (+x)
  room.add(whiteboard)

  // platt-TV i mötesrummet i South (västra väggen, ovanför whiteboarden vore trångt – ta norra):
  const meetingTv = createScreen({ width: 1.4, mount: 'wall' })
  meetingTv.position.set(-13, 1.7, -5.86)
  room.add(meetingTv)

  // anslagstavla på norra väggens östra del, nära hörnet
  const bulletinBoard = createBulletinBoard()
  bulletinBoard.position.set(12, 1.5, -5.86)
  room.add(bulletinBoard)

  // ── de Stijl-målning, till höger om ingången (norra väggen) ──
  const painting = createBoard({ width: 1, height: 1, faceMaterial: deStijlFace() })
  painting.position.set(-2.5, 1.6, -5.86) // norra väggens insida, i ögonhöjd
  room.add(painting)                        // ytan vänd mot +z, in i rummet

  room.userData.interactables = [glassWall.userData.door]
  room.userData.obstacles = [glassWall]

  return room
}