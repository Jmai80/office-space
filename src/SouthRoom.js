import * as THREE from 'three'
import { solids } from './Kollision.js'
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
import { createLurker, quantizedProgress } from './Lurker.js'

// Södra rummet. Origo i rummets mitt; placeras med set(0, 0, 14) i main.js.
export function createSouthRoom(audioListener) {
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
  const glassWall = createGlassWall({ width: 12, height: 3, doorWidth: 1.4, ajar: 0 })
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
  const meetingChairs = []         // regi behöver kunna vända dem
  let spinChair = null             // stolen närmast dörren – den som snurrar

  for (const dx of [-1, 0, 1]) {   // tre lägen längs långsidorna
    const north = createOfficeChair()
    north.position.set(tableX + dx, 0, halfD + gap)
    north.rotation.y = Math.PI     // vänd mot −z, in mot bordet
    room.add(north)
    meetingChairs.push(north)
    if (dx === 1) spinChair = north // närmast dörren i norra raden

    const south = createOfficeChair()
    south.position.set(tableX + dx, 0, -halfD - gap) // default-riktning (+z) räcker
    room.add(south)
    meetingChairs.push(south)
  }

  // chefsstol vid västra kortändan, vänd in mot bordet (+x)
  const boss = createOfficeChair({ backHeight: 0.9, armrests: true, color: 0x2a2a2a })
  boss.position.set(tableX - halfW - gap, 0, 0)
  boss.rotation.y = Math.PI / 2
  room.add(boss)
  meetingChairs.push(boss)

  // ── regi-ingång: alla mötesstolar vänder sig mot glasdörren ──
  // Anropas av main.js vid vattnet-av – spelaren står då bevisligen
  // i Wests badrum, förändringen sker utom synhåll (mellan-besök-
  // instrumentet, första användningen). Kontorsstolar snurrar: bara
  // rotation.y, egen yaw via atan2, aldrig lookAt (rotationsläxan).
  // Liten spridning i vinkeln – de har SUTTITS i, inte ställts upp.
  const DOOR_LOCAL = new THREE.Vector3(-6, 0, 0) // glasdörren i rummets koordinater
  room.userData.turnChairs = () => {
    for (const chair of meetingChairs) {
      const dx = DOOR_LOCAL.x - chair.position.x
      const dz = DOOR_LOCAL.z - chair.position.z
      chair.rotation.y = Math.atan2(dx, dz) + (Math.random() - 0.5) * 0.08
    }
    meeting = 'armed' // scenen armeras i samma gest – vänta sedan på besöket
  }

  // ── mötesscenen: tillståndsmaskin (glimpse-mönstret) ──
  // 'waiting' → (turnChairs) → 'armed' → (spelaren innanför glasdörren)
  // → 'spin' → (snurren rullar ut) → 'done'. Snurren är HELT TYST med
  // flit: en kontorsstol som snurrar ljudlöst är fel på rätt sätt.
  // (turnChairs skriver till meeting före deklarationen här nedanför –
  // ofarligt: callbacks kan referera framåt, TDZ-läxan/mirrorScare-mönstret.)
  let meeting = 'waiting'
  let spinVel = 0
  const slideDir = new THREE.Vector3() // stolen rullar bakåt – hjulen säljer resningen

  // ── konfrontationen (steg 3): gestalt + regissör byggs vid start ──
  const figure = createLurker()
  figure.visible = false
  room.add(figure)

  // Regissören står i rummets ORIGO: kamera och blickmål skrivs om i
  // rumslokala mått i samma stund scenen riggas, strax innan enterFocus
  // läser dem – scenen utgår från var spelaren råkar stå, inget kan
  // förberäknas vid bygget (spegelscenens regissör kunde det).
  const director = new THREE.Group()
  director.userData.cinematic = true // låst scen: inga tangenter biter
  director.userData.focus = {
    cameraLocal: new THREE.Vector3(),
    targetLocal: new THREE.Vector3(),
  }
  room.add(director)

  const inMeetingZone = (p) => p.x < -6.4 && p.z > 8.5 && p.z < 19.5 // världsmått, som triggern
  const DOOR_POS = new THREE.Vector3(-6, 0, 0) // gestalten föds i glasdörröppningen
  const APPROACH_START = 1.2 // s: först STÅR den bara – kameran hinner landa på den
  const APPROACH_LEN = 3.2   // s: närmandet, skymtens tempo
  const HOLD_END = 7.2       // s: leendet hinner sitta – sedan (steg 5) sortin
  const BLINKS = [[4.7, 4.85], [5.15, 5.3]] // två blinkningar, sekunder in i scenen
  const SMILE_AT = 5.6       // ...och så leendet
    const figFrom = new THREE.Vector3()
  const figTo = new THREE.Vector3()
  let confrontStart = 0

  // ── sortin (steg 5): hasandet är gestaltens ljudsignatur – ledmotiv,
  // inte trickrepris. Förladdas (synkkritiskt); uppskruvad playbackRate
  // ger "snabbt" gratis utan ny fil.
  const exitSound = new THREE.Audio(audioListener)
  new THREE.AudioLoader().load('audio/hasande.wav', (b) => {
    exitSound.setBuffer(b)
    exitSound.setVolume(0.75)
    exitSound.setPlaybackRate(1.35)
  })
  const EXIT_LEN = 2.6  // s: hela flykten – hastig, men hinner läsas
  const EXIT_STEPS = 12 // kvantiserade kliv: korta, jagade
  // banan i rumslokala mått: startpunkten fylls i vid sortin
  const exitPath = [
    new THREE.Vector3(),          // 0: skrivs över med gestaltens position
    new THREE.Vector3(-6, 0, 0),  // glasdörren
    new THREE.Vector3(0, 0, -6),  // rumsöppningen mot korridoren
    new THREE.Vector3(0, 0, -8),  // ute i korridoren – borta
  ]
  const exitDir = new THREE.Vector3(0, 0, -1)
  let exitTotal = 0
  let exitStart = 0

  room.userData.onFrame = (player, delta, cutscene) => {
    if (meeting === 'armed') {
      // innanför glasdörren – VÄRLDSkoordinater (rummet står på z 14):
      // väster om glasväggen (x < −6.4), inne i rummet (z 8.5–19.5)
      const p = player.position
      if (inMeetingZone(p)) {
        meeting = 'spin'
        spinVel = 11 // rad/s – någon reste sig HASTIGT, alldeles nyss
        // bakåt = motsatt stolens blickriktning (framsidan är +z, vriden yaw)
        slideDir.set(-Math.sin(spinChair.rotation.y), 0, -Math.cos(spinChair.rotation.y))
      }
    }

    if (meeting === 'spin') {
      spinChair.rotation.y += spinVel * delta
      spinChair.position.addScaledVector(slideDir, spinVel * 0.03 * delta)
      spinVel = THREE.MathUtils.damp(spinVel, 0, 1.8, delta) // bildfrekvensoberoende utrullning
      if (spinVel < 0.15) {
        meeting = 'pending' // snurren klar – gestalten väntar in spelaren
      }
    }

    // 'pending': normalt står spelaren redan innanför (triggern satte ju
    // igång snurren där), men hann någon fly under utrullningen väntar
    // scenen tills hen kliver in igen.
    if (meeting === 'pending' && inMeetingZone(player.position)) {
      meeting = 'confront'
      confrontStart = performance.now() / 1000
      // scenen riggas i RUMSlokala mått (rummet är bara flyttat: world z − 14)
      const p = new THREE.Vector3(player.position.x, 0, player.position.z - 14)
      const dir = p.clone().sub(DOOR_POS).setY(0).normalize() // dörr → spelare
      figFrom.copy(DOOR_POS)
      figTo.copy(p).addScaledVector(dir, -1.0) // stannar en meter ifrån
      if (p.distanceTo(DOOR_POS) < 1.6) figTo.copy(DOOR_POS) // står man i dörren är den redan framme
      figure.position.copy(figFrom)
      figure.rotation.set(0, Math.atan2(dir.x, dir.z), 0) // vänd mot spelaren – HELA rotationen
      figure.visible = true
      // over-shoulder: kameran snett bortom spelaren, blicken låst där
      // ansiktet ska STANNA – en fast bild som gestalten växer in i
      const right = new THREE.Vector3(-dir.z, 0, dir.x)
      director.userData.focus.cameraLocal
        .set(p.x, 1.7, p.z)
        .addScaledVector(dir, 0.25)
        .addScaledVector(right, 0.35)
      director.userData.focus.targetLocal.copy(figTo).setY(1.82) // ansiktshöjd
      cutscene.enter(director) // kameran vänder sig om – och där står den
    }

    if (meeting === 'confront') {
      const now = performance.now() / 1000
      const t = now - confrontStart
      figure.rotation.set(0, figure.rotation.y, Math.sin(now * 1.1) * 0.045) // vaggningen – hela rotationen, varje frame
      if (t > APPROACH_START) {
        const prog = (t - APPROACH_START) / APPROACH_LEN
        figure.position.lerpVectors(figFrom, figTo, quantizedProgress(prog, 6))
      }
      // blinkningarna: ren funktion av scenklockan (pensel-tänket).
      // Ögonen är det enda ljusa i gestalten – två korta släckningar LÄSES.
      figure.userData.eyes.scale.y =
        BLINKS.some(([a, b]) => t > a && t < b) ? 0.05 : 1
      // leendet: regelbrottet. Delar material med ögonen, så hela
      // ansiktet ljusnar en aning i samma stund.
      figure.userData.mouth.visible = t > SMILE_AT
      if (t > SMILE_AT) figure.userData.eyeMat.emissiveIntensity = 1.3
        if (t > HOLD_END) {
        meeting = 'exit'
        exitStart = now
        exitPath[0].copy(figure.position)
        exitTotal = 0
        for (let i = 1; i < exitPath.length; i++) {
          exitTotal += exitPath[i - 1].distanceTo(exitPath[i])
        }
        // står glasdörren stängd svänger den upp framför gestalten –
        // dämpningen i onBeforeRender ger glidet gratis (dörren är i bild)
        if (!glassWall.userData.door.userData.isOpen) glassWall.userData.door.userData.onInteract()
        if (exitSound.buffer) exitSound.play()
      }
    }

    if (meeting === 'exit') {
      const now = performance.now() / 1000
      const t = (now - exitStart) / EXIT_LEN
      // kvantiserad DISTANS längs hela banan – klivspråket, fast på en
      // väg med hörn (skymtens raka lerp räcker inte här)
      let dist = quantizedProgress(t, EXIT_STEPS) * exitTotal
      for (let i = 0; i < exitPath.length - 1; i++) {
        const segLen = exitPath[i].distanceTo(exitPath[i + 1])
        if (dist <= segLen || i === exitPath.length - 2) {
          const k = segLen > 0 ? Math.min(dist / segLen, 1) : 1
          figure.position.lerpVectors(exitPath[i], exitPath[i + 1], k)
          exitDir.subVectors(exitPath[i + 1], exitPath[i])
          break
        }
        dist -= segLen
      }
      // vänd i färdriktningen, snabbare vaggning – jagad, inte vandrande
      figure.rotation.set(0, Math.atan2(exitDir.x, exitDir.z), Math.sin(now * 2.2) * 0.06)
      if (t >= 1.05) { // ett andetag efter sista klivet – sedan är den borta
        figure.removeFromParent() // ur huset, ur spelet – skymtens sorti
        // ljudet rampas, klipps inte (klick vid stopp = transient-läxan)
        const g = exitSound.gain.gain
        const ctx = THREE.AudioContext.getContext()
        g.cancelScheduledValues(ctx.currentTime)
        g.setValueAtTime(g.value, ctx.currentTime)
        g.linearRampToValueAtTime(0, ctx.currentTime + 0.3)
        setTimeout(() => { if (exitSound.isPlaying) exitSound.stop() }, 350)
        cutscene.exit() // först NU släpps spelaren – den är utom synhåll
        meeting = 'done'
        room.userData.onMeetingDone?.() // main.js knyter: strömmen går
      }
    }
  }
  // ── whiteboard på väggen bakom chefsstolen (västra väggen) ──
  const whiteboard = createBoard({ width: 2.4, height: 1.2, faceMaterial: whiteboardFace() })
  whiteboard.position.set(-19.85, 1.75, 0) // strax framför väggen, i ögonhöjd
  whiteboard.rotation.y = Math.PI / 2      // ytan vänd in mot rummet (+x)
  room.add(whiteboard)

  // platt-TV i mötesrummet i South (västra väggen, ovanför whiteboarden vore trångt – ta norra):
  const meetingTv = createScreen({ width: 1.4, mount: 'wall' })
  meetingTv.position.set(-13, 1.7, -5.86)
  room.add(meetingTv)

  // anslagstavla på norra väggens östra del, nära hörnet
  const bulletinBoard = createBulletinBoard()
  bulletinBoard.position.set(12, 1.7, -5.86)
  room.add(bulletinBoard)

  // ── de Stijl-målning, till höger om ingången (norra väggen) ──
  const painting = createBoard({ width: 1, height: 1, faceMaterial: deStijlFace() })
  painting.position.set(-2.5, 1.8, -5.86) // norra väggens insida, i ögonhöjd
  room.add(painting)                        // ytan vänd mot +z, in i rummet

  room.userData.meetingTv = meetingTv // strömavbrottet lånar skärmen
  room.userData.interactables = [glassWall.userData.door]
  room.userData.obstacles = [
    glassWall,
    ...solids([statue, table, desk, tallShelf, shelf2, shelf3, shelf4, cabinet]),
    ...solids(meetingChairs, 0.5), // lådan sitter på stolen och följer med när den snurrar
    ...solids([plantByShelf, cornerPlant], 0.36),
  ]

  return room
}