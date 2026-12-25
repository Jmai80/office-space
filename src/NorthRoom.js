import * as THREE from 'three'
import { solids } from './Kollision.js'
import { createDesk } from './Desk.js'
import { createMirror } from './Mirror.js'
import { createCabinet } from './Cabinet.js'
import { createLamp } from './Lamp.js'
import { createPlant } from './Plant.js'
import { createBoard, deStijlFace, modernFace, whiteboardFace } from './Board.js'
import { createGlassWall } from './GlassWall.js'
import { createPrinter, createServerRack, createWallClock, createKeypad, createWaterCooler, addWaterCoolerSound } from './Appliance.js'
import { createBookshelf } from './BookShelf.js'
import { createLaptop } from './Laptop.js'
import { createOfficeChair } from './OfficeChair.js'
import { createRug } from './Rug.js'
import { createTable } from './Table.js'
import { createWallScribble, 
         createFloorStain, 
         createMugRing,
         createPaperBall,
        createPostIt } from './Spretigheter.js'
import { createMug } from './DrinkingVessel.js'
import { createScreen } from './Appliance.js'
import { createWastebasket } from './WasteBasket.js'
import { createLurker } from './Lurker.js'


// Norra rummet. Byggs kring sin egen origo (rummets mitt);
// placeras i världen från main.js med set(0, 0, -14).
// HUD-koordinater = lokala koordinater med z − 14.
export function createNorthRoom(audioListener) {
  const room = new THREE.Group()

  // skrivbord stol med dator vid tech-ingången
  const desk = createDesk()
  desk.position.set(-4, 0, 1)
  room.add(desk)

  // post-it i skärmens nedre högra hörn – tropen alla känner igen
  const codeNote = createPostIt()
  desk.userData.screen.add(codeNote)
  codeNote.position.set(0.18, 0.13, 0.024)

  // fokus: skärmen går att granska – lappen är läsbar först då.
  // Återbrukar fokuskontraktet rakt av; ingen menuHtml = ren tittscen.
  const guardScreen = desk.userData.screen
  guardScreen.userData.label = 'Titta närmare'
  guardScreen.userData.focus = {
    cameraLocal: new THREE.Vector3(0, 0.2, 0.55),  // en halvmeter framför panelen
    targetLocal: new THREE.Vector3(0.06, 0.17, 0), // blicken dras mot lappens hörn
  }

  const guardChair = createOfficeChair()
  guardChair.position.set(-4, 0, 2.3)
  guardChair.rotation.y = Math.PI / 1.6
  room.add(guardChair)

  const mirror = createMirror({ width: 6, height: 2 })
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

  // två rader med två skrivbord med laptop i varje, vända mot norra väggen
  const desk3 = createDesk( {monitor: false} )
  desk3.position.set(9.5, 0, 0)
  room.add(desk3)

  const mug1 = createMug()
  mug1.position.set(9.8, 0.77, 0.22) // på desk3, bredvid laptopen
  mug1.rotation.y = 0.7              // örat åt det håll någon ställde den
  room.add(mug1)

  const mug2 = createMug({ fillLevel: 0.25, color: 0xc0392b }) // nästan urdrucken, röd
  mug2.position.set(12.15, 0.77, -3.3)
  mug2.rotation.y = -1.9
  room.add(mug2)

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

  // stolar vid varje skrivbord – varje rad rör SIN egen stol
  const officeChair1 = createOfficeChair()
  officeChair1.position.set(9.5, 0, 1)
  officeChair1.rotation.y = Math.PI / -2.06
  room.add(officeChair1)

  const officeChair2 = createOfficeChair()
  officeChair2.position.set(12.5, 0, 1)
  officeChair2.rotation.y = Math.PI / 1.56
  room.add(officeChair2)

  const officeChair3 = createOfficeChair()
  officeChair3.position.set(9.5, 0, -2)
  officeChair3.rotation.y = Math.PI / 1.16
  room.add(officeChair3)

  const officeChair4 = createOfficeChair()
  officeChair4.position.set(12.5, 0, -2)
  officeChair4.rotation.y = Math.PI / 1.6
  room.add(officeChair4)

  // whiteboard på norra väggen framför skrivborden
  const whiteboard = createBoard({ width: 3.1, height: 2.2, faceMaterial: whiteboardFace() })
  whiteboard.position.set(10.88, 1.65, -5.88) // strax framför väggen, i ögonhöjd
  room.add(whiteboard)

  // stor målning på östra väggen, vänd in i rummet (−x)
  const rightIntoRoomPainting = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  rightIntoRoomPainting.position.set(19.88, 1.8, -.5)
  rightIntoRoomPainting.rotation.y = -Math.PI / 2
  room.add(rightIntoRoomPainting)

  // matta i sydöstra hörnet av norra rummet
  const rug = createRug({ width: 5, depth: 3, color: 0x8b5e3c })
  rug.position.set(16, 0, 2)
  rug.rotation.z = -Math.PI/1.5
  room.add(rug)

  // ── vattenkylarstation i sydösthörnet: eget litet bord + kylare ──
  // createTable har riktiga parametrar (createDesk ignorerar dem tyst!)
  const waterCoolerStation = new THREE.Group()

  const coolerTable = createTable({ width: 0.6, depth: 0.6, height: 0.8, color: 0x5b4636 })
  coolerTable.position.set(0, 0, 0)

  const waterCooler = createWaterCooler()
  waterCooler.position.set(0, 0.81, 0) // skivans ovansida (höjd 0.8 + skiva)
  addWaterCoolerSound(waterCooler, audioListener)

  waterCoolerStation.add(coolerTable)
  waterCoolerStation.add(waterCooler)

  waterCoolerStation.position.set(19, 0, 5)
  waterCoolerStation.rotation.y = Math.PI/-1.39
  room.add(waterCoolerStation)


  const plant = createPlant({height: 1.75})
  plant.position.set(18, 0, -4) // nordöstra hörnet
  room.add(plant)

  // två tavlor på västra väggen
  const painting1 = createBoard({ width: 2.4, height: 1.2, faceMaterial: deStijlFace() })
  painting1.position.set(-19.88, 1.8, -2)
  painting1.rotation.y = Math.PI / 2
  room.add(painting1)

  const painting2 = createBoard({ width: 2.4, height: 1.2, faceMaterial: deStijlFace() })
  painting2.position.set(-19.88, 1.8, 2)
  painting2.rotation.y = Math.PI / 2
  painting2.rotation.z = Math.PI
  room.add(painting2)

  // en modernistisk tavla på södra väggen
  const painting3 = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  painting3.position.set(-12, 1.8, 5.88)
  painting3.rotation.y = Math.PI
  room.add(painting3)

// övervakningsmonitor högt i teknikrummets NV-hörn, snett utblickande.
  // Vinklingen gör att plattans ena kant sjunker någon cm in i väggen –
  // det döljs av hörnet och är så riktiga hörnmontage ser ut.
  const cctv = createScreen({ width: 1.45, mount: 'arm', feed: 'cctv' })
  cctv.position.set(-18.9, 2.3, -5.8)
  cctv.rotation.y = 0.5 // vriden ut från norra väggen, in mot teknikrummet
  room.add(cctv)

  // ── monitorn står AVSTÄNGD tills teknikrummet öppnas (TV:ns Av-teknik) ──
  const cctvFace = cctv.userData.face
  cctvFace.material.color.set(0x0a0a0c)
  cctvFace.material.emissiveIntensity = 0

  // ── CCTV:ns ljudspår: knasterloop + fasvakt för pollningen i onFrame ──
  const statics = new THREE.Audio(audioListener)
  new THREE.AudioLoader().load('audio/knaster.wav', (b) => {
    statics.setBuffer(b)
    statics.setLoop(true)
  })
  let cctvLastPhase = 'hidden'
  let cctvQuietDone = false
  let cctvStareSeen = false

  // uppstart: sprak + blinkande tändning, sen stabil bild, sen uppträdandet
  const powerOnCctv = () => {
    const mat = cctvFace.material
    cctv.userData.lurker.boot() // spraket i själva bilden
    let flickers = 6
    const flick = () => {
      const on = mat.emissiveIntensity === 0
      mat.emissiveIntensity = on ? 0.85 : 0
      mat.color.set(on ? 0xffffff : 0x0a0a0c)
      if (--flickers > 0) setTimeout(flick, 60 + Math.random() * 160)
      else {
        mat.emissiveIntensity = 0.85 // stabil –
        mat.color.set(0xffffff)
        setTimeout(() => cctv.userData.lurker.play(), 3000) // – i tre sekunder.
      }
    }
    flick()
  }


  // planta i sydvästra hörnet (createPlant tar inga parametrar ännu)
  const plant2 = createPlant()
  plant2.position.set(-18, 0, 4)
  room.add(plant2)

  // glasvägg som skärmar av västra delen
  const glassWall = createGlassWall({ width: 11.5, height: 3, doorWidth: 1.4, ajar: 0 })
  glassWall.position.set(-7, 0, 0)
  glassWall.rotation.y = Math.PI/2
  room.add(glassWall)

  // kodpanel vid ingången till teknikrummet
  const keypad = createKeypad()
  keypad.position.set(-7, 1.2, -0.9)
  keypad.rotation.y = Math.PI/2
  room.add(keypad)
  // klotter med whiteboardpenna på glaset, strax bortom keypaden –
  // tredje pilen mot koden, skriven av någon som redan var trött på den
  const codeScribble = createWallScribble({ width: 0.5, height: 0.4, text: '1984?' })
  codeScribble.position.set(-6.985, 1.5, -1.7)
  codeScribble.rotation.y = Math.PI / 2 // samma håll som keypaden (+x)
  room.add(codeScribble)

  // ── kodpanelen: dörr med villkor ──
  // Låset bor i RUMMET: dörrens onInteract lindas in i en vakt.
  // GlassWall.js vet fortfarande ingenting om koder.
  const techDoor = glassWall.userData.door
  const doorInteract = techDoor.userData.onInteract
  techDoor.userData.locked = true
  techDoor.userData.label = 'Låst – ange kod på panelen'
  let cctvAwakened = false
  techDoor.userData.onInteract = () => {
    if (techDoor.userData.locked) return // rycker i handtaget: inget händer
    doorInteract()
    if (!cctvAwakened) {
      cctvAwakened = true // spelas EN gång – skräck tål inte repris
      setTimeout(powerOnCctv, 2500) // spelaren hinner kliva in i rummet
      room.userData.onTechDoorOpened?.() // main.js kan haka regi på ögonblicket
      if (mirrorScare === 'armed') mirrorScare = 'done' // spegelns fönster stängs – eskalationen går bara framåt
    }
  }

  const CODE = '1984' // övervakningskontorets självklara val
  let entered = ''
  let padState = 'locked' // 'locked' | 'wrong' | 'open'

  keypad.userData.label = 'Kodpanel'
  keypad.userData.focus = {
    cameraLocal: new THREE.Vector3(0, 0, 0.55), // en halvmeter ut från panelen
    targetLocal: new THREE.Vector3(0, 0, 0),
  }
  keypad.userData.menuHtml = () => {
    const slots = [...Array(CODE.length)].map((_, i) => entered[i] ?? '_').join(' ')
    const status =
      padState === 'open'
        ? '<div style="color:#2ecc71;">● UPPLÅST – dörren kan öppnas</div>'
        : padState === 'wrong'
          ? '<div style="color:#e74c3c;">● FEL KOD – försök igen</div>'
          : '<div style="color:#e74c3c;">● LÅST</div>'
    return `<div style="color:#888; font-size:14px; letter-spacing:2px;">KODPANEL — siffror, ⌫ sudda, I stäng</div>` +
      `<div style="letter-spacing:6px; font-size:26px;">${slots}</div>` + status
  }
  keypad.userData.onFocusKey = (event) => {
    if (padState === 'open') return false // upplåst: panelen är klar med sitt

    if (event.key === 'Backspace' && entered.length > 0) {
      entered = entered.slice(0, -1)
      padState = 'locked'
      return true
    }

    if (/^[0-9]$/.test(event.key)) {
      if (padState === 'wrong') padState = 'locked' // ny inmatning = ny chans
      entered += event.key
      if (entered.length === CODE.length) {
        if (entered === CODE) {
          padState = 'open'
          techDoor.userData.locked = false
          techDoor.userData.label = 'Öppna glasdörren'
          keypad.userData.greenMat.emissiveIntensity = 1.6 // grönt: öppet
          keypad.userData.redMat.emissiveIntensity = 0.08
        } else {
          padState = 'wrong'
          entered = ''
          const red = keypad.userData.redMat
          red.emissiveIntensity = 2.6 // ilsken blink...
          setTimeout(() => { red.emissiveIntensity = 1.4 }, 500) // ...tillbaka till vaktläge
        }
      }
      return true
    }
    return false
  }

  // en skrivare på ett skrivbord på västra sidan av glasväggen
  const desk2 = createDesk({monitor: false})
  desk2.position.set(-15, 0, -5.3)
  room.add(desk2)

  const printer = createPrinter()
  printer.position.set(-15, 0.77, -5.3)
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

  // ── spretigheter ──
  // Golvfläckar: sätt bara x och z (y-lyft + vridning kommer från blueprinten).
  // kind: 'coffee' låser den mörka varianten som alltid syns.

  // kaffespill framför vattenkylarstationen — HUD (17.7, −9.8)
  const stainCooler = createFloorStain({ size: 0.6, kind: 'coffee' })
  stainCooler.position.x = 17.7
  stainCooler.position.z = 4.2
  room.add(stainCooler)

  // fläck i gången mellan skrivborden — HUD (10.9, −12.6)
  const stainDesks = createFloorStain({ size: 0.45, kind: 'coffee' })
  stainDesks.position.x = 10.9
  stainDesks.position.z = 1.4
  room.add(stainDesks)

  // fläck vid skrivarbordet i teknikrummet — HUD (−14.3, −18.2)
  const stainPrinter = createFloorStain({ size: 0.5, kind: 'coffee' })
  stainPrinter.position.x = -14.3
  stainPrinter.position.z = -4.2
  room.add(stainPrinter)

  // äldre fläck vid skåpen, slumpad sort — HUD (2.6, −9.6)
  const stainCabinet = createFloorStain({ size: 0.5 })
  stainCabinet.position.x = 2.6
  stainCabinet.position.z = 4.4
  room.add(stainCabinet)

  // klotter, norra väggen mellan spegel och whiteboard — HUD (7.2, −19.86)
  const scribbleNorth = createWallScribble({ width: 0.7, height: 0.55 })
  scribbleNorth.position.set(7.2, 1.25, -5.86) // väggen vänd mot +z → ingen rotation
  room.add(scribbleNorth)

  // klotter, södra väggen vid matthörnan — HUD (14.2, −8.14)
  const scribbleSouth = createWallScribble({ width: 0.6, height: 0.5 })
  scribbleSouth.position.set(14.2, 1.1, 5.86)
  scribbleSouth.rotation.y = Math.PI // vänd in i rummet (−z)
  room.add(scribbleSouth)

  // klotter i teknikrummet, västra väggen, fritt från tavla och planta — HUD (−19.86, −9.2)
  const scribbleTech = createWallScribble({ width: 0.55, height: 0.45 })
  scribbleTech.position.set(-19.86, 1.2, 4.8)
  scribbleTech.rotation.y = Math.PI / 2 // vänd mot +x
  room.add(scribbleTech)

  const wastebasket = createWastebasket({ height: 0.4 })
  wastebasket.position.set(-14.6, 0, -4.9)
  room.add(wastebasket)

  // missarna på golvet – samma format
  const paper1 = createPaperBall({ size: 0.16 })  
  paper1.position.set(-14.6, 0, -3.9)
  room.add(paper1)

  const paper2 = createPaperBall({ size: 0.13 })  
  paper2.position.set(-15.6, 0, -4.2)
  room.add(paper2)

  // ...och en som faktiskt träffade: vilar i korgens öppning
  const paper3 = createPaperBall({ size: 0.28 })
  paper3.position.set(-14.6, 0.42, -4.9)
  room.add(paper3)

  // ── spegelskrämmen: LÅST SCEN (cinematic) ──
  // Positionstriggad: kameran tar över, buildup.wav (4 s) stiger,
  // gestalten står i spegeln, blicken tänds, suset klipps – borta.
  const lurker = createLurker()
  lurker.position.set(0, 0, 5.6) // dörröppningen, world z ≈ −8.4
  lurker.rotation.y = Math.PI
  lurker.visible = false
  room.add(lurker)

  // regissören: osynlig punkt som äger scenens kameravinkel (fokuskontraktet,
  // precis som radion – men cinematic: kan inte avbrytas med I/Escape)
  const director = new THREE.Group()
  director.position.set(0, 0, 0) // rummets mitt
  director.userData.cinematic = true
  director.userData.focus = {
    cameraLocal: new THREE.Vector3(0, 1.6, 0),      // ögonhöjd mitt i rummet...
    targetLocal: new THREE.Vector3(0, 1.25, -5.88), // ...blicken rakt in i spegeln
  }
  room.add(director)

  // ljudet FÖRLADDAS vid bygget – en synkkritisk scen får inte
  // vänta på nätet (därav inte lazy-hjälparen createOneShotSound)
  const buildup = new THREE.Audio(audioListener)
  new THREE.AudioLoader().load('audio/buildup.wav', (b) => {
    buildup.setBuffer(b)
    buildup.setVolume(0.9)
  })

  let mirrorScare = 'armed' // 'armed' | 'playing' | 'done'
  let sceneTime = 0
  const SCENE_LEN = 4 // = klippets längd

  room.userData.onFrame = (player, delta, cutscene) => {
    // ── CCTV-ljudregi: reagera på tillståndsmaskinens fasbyten ──
    const cctvLurker = cctv.userData.lurker
    cctvLurker?.tick() // fasklockan tickar ovillkorligt, sedd eller ej
    if (cctvLurker && cctvLurker.phase !== cctvLastPhase) {
      cctvLastPhase = cctvLurker.phase
      if (!statics.buffer) { /* filen inte laddad än – hoppa tyst över */ }
      else if (cctvLurker.phase === 'boot') { statics.setVolume(0.5); statics.play() }
      else if (cctvLurker.phase === 'doorway') { statics.setVolume(0.25); statics.play() }
      else if (cctvLurker.phase === 'stare') { cctvStareSeen = true; if (statics.isPlaying) statics.stop() }
      else if (cctvLurker.phase === 'hidden') {
        if (statics.isPlaying) statics.stop()
        audioListener.userData.ambienceLevel?.(0.5, 3) // tonen andas långsamt tillbaka
        if (cctvStareSeen) {
          cctvStareSeen = false
          room.userData.onCctvDone?.()
        }
      }
    }
    // tystnaden: approach är 4 s – vid 3,5 s dör ALLT, så staren landar i vakuum
    if (cctvLurker && cctvLurker.phase === 'approach' && !cctvQuietDone &&
        performance.now() / 1000 - cctvLurker.phaseStart > 3.5) {
      cctvQuietDone = true
      if (statics.isPlaying) statics.stop()
      audioListener.userData.ambienceLevel?.(0, 0.4)
    }
    if (mirrorScare === 'done') return

    if (mirrorScare === 'armed') {
      const p = player.position // triggerzon: mellan dörr och spegel, närmre spegeln
      if (p.z < -15 && p.z > -19 && Math.abs(p.x) < 2.5 && buildup.buffer) {
        mirrorScare = 'playing'
        sceneTime = 0
        cutscene.enter(director)
        buildup.play()
        lurker.visible = true
        lurker.userData.eyeMat.emissiveIntensity = 0 // silhuett först
      }
    } else if (mirrorScare === 'playing') {
      sceneTime += delta
      // närmandet: CCTV-approachens kvantiserade kliv, fast i 3D.
      // 6 hack från dörren (z 5.6) till ~2.5 m bakom spelaren (z ≈ 3.5... nej:)
      // spelaren står vid world z≈−15 → lokalt z≈1; stopp 2.5 m bakom = lokalt ~3.5
      const progress = Math.min(sceneTime / SCENE_LEN, 1)
      const steps = Math.floor(progress * 6) / 6
      lurker.position.z = 5.6 - steps * 3.7 // sex kliv, dörr → tätt bakom ryggen
      lurker.rotation.y = Math.PI + Math.sin(performance.now() / 1000 * 1.1) * 0.06
      if (sceneTime > 2.6) lurker.userData.eyeMat.emissiveIntensity = 1.6 // blicken tänds
      if (sceneTime >= SCENE_LEN) { // suset klipps tvärt – och den är borta
        lurker.visible = false
        cutscene.exit()
        mirrorScare = 'done'
      }
    }
  }

  // möbler stoppar spelaren men ignoreras av kameran
  room.userData.obstacles = [
    glassWall, glassWall2,
    ...solids([desk, desk2, desk3, desk4, desk5, desk6, cabinet, bookshelf, serverRack, waterCoolerStation, wastebasket]),
    ...solids([guardChair, officeChair1, officeChair2, officeChair3, officeChair4], 0.5),
    ...solids([lamp, plant2], 0.36), ...solids([plant], 0.7),
  ]
  room.userData.interactables = [glassWall.userData.door, keypad, waterCooler, guardScreen]

  return room
}