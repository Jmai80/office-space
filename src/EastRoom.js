import * as THREE from 'three'
import { solids } from './Kollision.js'
import { createPlant, createFlower } from './Plant.js'
import { createBoard, 
  modernFace, 
  deStijlFace,
  createBulletinBoard } from './Board.js'
import { createChair } from './Chair.js'
import { createCabinet } from './Cabinet.js'
import { createTable } from './Table.js'
import { createWaterCooler, 
  createRadio, 
  createVendingMachine, 
  createCoffeeMaker,
  createWallClock,
  createLightSwitch,
  createScreen,
  addWaterCoolerSound,
  createOneShotSound
 } from './Appliance.js'

import { createKitchenette, createTiledWall, createFridge } from './WhiteGoods.js'
import { createGlassWall } from './GlassWall.js'
import { createRug } from './Rug.js'
import { createFloorStain, createTapeResidue, createMugRing } from './Spretigheter.js'
import { createMug } from './DrinkingVessel.js'

// Östra rummet. Origo i rummets mitt; placeras med set(14, 0, 0) i main.js.
export function createEastRoom(audioListener) {
  const room = new THREE.Group()

  // planta i nordöstra hörnet
  const plant = createPlant()
  plant.position.set(4.5, 0, -6.5)
  room.add(plant)

  // modern målning på bortre väggen (−z), vänd in i rummet (+z)
  const modernPainting = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  modernPainting.position.set(2, 1.8, -7.85)
  room.add(modernPainting)

  // litet bord med kaffebryggare till vänster om tavlan, norra väggen
  const table1 = createTable({ width: 1.2, depth: 0.6, height: 0.9 })
  table1.position.set(-2, 0, -7.5)
  room.add(table1)

  const coffeeMaker = createCoffeeMaker({width: 0.5})
  coffeeMaker.position.set(table1.position.x, 0.91, table1.position.z)
  room.add(coffeeMaker)

  // ── bryggcykeln: tillståndsmaskin driven av klockan ──
  // 'idle' → (I-tryck) → 'brewing' → (BREW_TIME har gått) → 'idle' + pling.
  // Nivån är en FUNKTION av starttiden, inte en ackumulator – brygden
  // fortsätter i världstid även när ingen tittar.
  const { hotplate, led, coffee } = coffeeMaker.userData
  const BREW_TIME = 14 // sekunder
  const brew = { state: 'idle', start: 0 }
  const playPling = createOneShotSound(coffeeMaker, audioListener, 'audio/pling.mp3')

  coffeeMaker.userData.label = 'Kaffebryggare'
  coffeeMaker.userData.onInteract = () => {
    if (brew.state === 'brewing') return // tålamod – en brygd i taget
    brew.state = 'brewing'
    brew.start = performance.now() / 1000
    coffee.scale.y = 0.06                          // kannan töms – ny brygd
    hotplate.material.emissiveIntensity = 1.3      // plattan glöder upp
    led.material.emissiveIntensity = 2.6           // lampan bränner: ARBETAR
    coffeeMaker.userData.label = 'Brygger…'        // prompten berättar live
  }

  // Fjärrstart: världen kan brygga utan spelare i rummet.
  // Återanvänder onInteract rakt av – fjärrstart och I-tryck ÄR samma sak.
  room.userData.startBrew = () => coffeeMaker.userData.onInteract()

// onFrame, INTE onBeforeRender: pulsen måste slå även när ingen ser
  // kannan – annars fryser progresskollen när meshen cullas och plinget
  // avfyras först när spelaren råkar titta hit. (Handoffens gamla läxa.)
  // Radions hörbarhet bor också här: varje frame, oavsett vad som syns.
  const RADIO_BASE = 0.6  // full musikvolym intill radion
  const SPRAK_BASE = 0.8
  const RADIO_NEAR = 2    // hitom: fullt
  const RADIO_FAR = 45    // bortom: tyst
  const radioPos = new THREE.Vector3()
  room.userData.onFrame = (player) => {
    // ── radions volym: avstånd in, gain ut – kvadrerad kurva faller naturligare.
    //    setVolume är internt utslätad (setTargetAtTime) – stegen KAN inte knastra.
    radio.getWorldPosition(radioPos)
    const d = radioPos.distanceTo(player.position)
    const near = THREE.MathUtils.clamp(1 - (d - RADIO_NEAR) / (RADIO_FAR - RADIO_NEAR), 0, 1)
    speaker.setVolume(RADIO_BASE * near * near)
    sprak.setVolume(SPRAK_BASE * near * near)

    // ── bryggpulsen (oförändrad) ──
    if (brew.state !== 'brewing') return
    const elapsed = performance.now() / 1000 - brew.start
    const progress = Math.min(elapsed / BREW_TIME, 1)
    coffee.scale.y = 0.06 + 0.94 * progress // botten-origo: växer uppåt
    if (progress >= 1) {
      brew.state = 'idle'
      hotplate.material.emissiveIntensity = 0.35 // tillbaka till varmhållning
      led.material.emissiveIntensity = 1.4
      coffeeMaker.userData.label = 'Kaffebryggare'
      playPling()
    }
  }

  // tomma kaffemuggar bredvid kaffebryggaren
  const mug1 = createMug({ fillLevel: 0 })
  mug1.position.set(table1.position.x - 0.4, 0.91, table1.position.z)
  room.add(mug1)

  const mug2 = createMug({ fillLevel: 0 })
  mug2.position.set(table1.position.x - 0.4, 0.91, table1.position.z - 0.2)
  room.add(mug2)

  const mug3 = createMug({ fillLevel: 0 })
  mug3.position.set(table1.position.x - 0.4, 0.99, table1.position.z - 0.2)
  mug3.rotation.z = 0.45
  room.add(mug3)

  // kaffefläckar vid maskinen
  const coffeStain = createFloorStain({ size: 0.4, kind: 'coffee' })
  coffeStain.position.set(table1.position.x + 0.2, 0.01, table1.position.z + 1)
  room.add(coffeStain)

  const coffeStain2 = createFloorStain({ size: 0.7, kind: 'coffee' })
  coffeStain2.position.set(table1.position.x - 0.2, 0.01, table1.position.z + 0.8)
  room.add(coffeStain2)

  // anslagstavla på västra väggen, söder om strömbrytaren
  const bulletinBoard = createBulletinBoard()
  bulletinBoard.position.set(-5.85, 1.7, 2.8)
  bulletinBoard.rotation.y = Math.PI / 2 // vänd in i rummet (+x)
  room.add(bulletinBoard)

  // tejprester bredvid anslagstavlan
  const tapeResidue = createTapeResidue()
  tapeResidue.position.set(-5.86, 1.7, 3.9) // strax söder om anslagstavlan
  tapeResidue.rotation.y = Math.PI / 2
  room.add(tapeResidue)

  // modern målning på östra väggen, mellan stolarna, vänd in mot rummet (−x)
  const modernPainting2 = createBoard({ width: 2.4, height: 1.2, faceMaterial: modernFace() })
  modernPainting2.position.set(5.88, 1.8, 0)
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

  // på byrån i East (byråns ovansida = 1.4):
  const tv = createScreen({ width: 0.9, mount: 'stand' })
  tv.position.set(0, 1.4, 7.5)
  tv.rotation.y = Math.PI
  room.add(tv)

  // ── TV:n: kanalbyte (steg 1 – hårdkodad växling med I) ──
  const tvFace = tv.userData.face

  // ── Lumio Nytt: animerat ankare + rullande börsticker ──
  // CCTV-tekniken (canvas + needsUpdate i onBeforeRender), men varje frame
  // i stället för varje sekund – munnar och tickers rör sig kontinuerligt.
  const newsCanvas = document.createElement('canvas')
  newsCanvas.width = 256
  newsCanvas.height = 144
  const nctx = newsCanvas.getContext('2d')
  const newsTex = new THREE.CanvasTexture(newsCanvas)
  newsTex.colorSpace = THREE.SRGBColorSpace

  const tickerText = 'LUMIO +2,4 %  •  KAFFE −8,1 %  •  GLASRUTOR AB +0,7 %  •  ' +
    'VATTENKYLARE INTL +1,2 %  •  KORRIDOR & SON −0,3 %  •  '
  nctx.font = 'bold 10px monospace'
  const tickerWidth = nctx.measureText(tickerText).width // mät EN gång, vid bygget

  const drawNews = () => {
    const t = performance.now() / 1000

    // studiofond + ankarpult
    nctx.fillStyle = '#10263c'; nctx.fillRect(0, 0, 256, 144)
    nctx.fillStyle = '#0b1d2e'; nctx.fillRect(0, 96, 256, 16)

    // kavaj, skjorta, slips
    nctx.fillStyle = '#232f3b'
    nctx.beginPath()
    nctx.moveTo(96, 112); nctx.lineTo(104, 82)
    nctx.lineTo(152, 82); nctx.lineTo(160, 112)
    nctx.closePath(); nctx.fill()
    nctx.fillStyle = '#d8d3c8'; nctx.fillRect(122, 82, 12, 14)
    nctx.fillStyle = '#8e2f2f'; nctx.fillRect(126, 82, 4, 22)

    // huvud + hår
    nctx.fillStyle = '#d9a878'
    nctx.beginPath(); nctx.ellipse(128, 58, 17, 20, 0, 0, Math.PI * 2); nctx.fill()
    nctx.fillStyle = '#3a2e24'
    nctx.beginPath(); nctx.ellipse(128, 47, 17, 11, 0, Math.PI, 0); nctx.fill()

    // ögon – blinkar ett kort slag var ~4:e sekund
    if ((t % 4.3) < 0.15) {
      nctx.fillStyle = '#222'
      nctx.fillRect(118, 56, 7, 1.5); nctx.fillRect(131, 56, 7, 1.5)
    } else {
      nctx.fillStyle = '#fff'
      nctx.beginPath(); nctx.ellipse(122, 56, 3.2, 2.4, 0, 0, Math.PI * 2); nctx.fill()
      nctx.beginPath(); nctx.ellipse(134, 56, 3.2, 2.4, 0, 0, Math.PI * 2); nctx.fill()
      nctx.fillStyle = '#222'
      nctx.beginPath(); nctx.arc(122, 56, 1.4, 0, Math.PI * 2); nctx.fill()
      nctx.beginPath(); nctx.arc(134, 56, 1.4, 0, Math.PI * 2); nctx.fill()
    }

    // munnen: två otaktade sinusvågor = tal, inte metronom
    const open = Math.max(0.15, Math.abs(Math.sin(t * 8.7)) * Math.abs(Math.sin(t * 2.1)))
    nctx.fillStyle = '#6e2f2a'
    nctx.beginPath(); nctx.ellipse(128, 70, 5, 1 + open * 4, 0, 0, Math.PI * 2); nctx.fill()

    // topplist + DIREKT-prick (CCTV:ns REC-blink, återbrukad)
    nctx.fillStyle = '#1d4d78'; nctx.fillRect(0, 0, 256, 22)
    nctx.font = 'bold 13px monospace'
    nctx.textAlign = 'left'
    nctx.fillStyle = '#fff'
    nctx.fillText('LUMIO NYTT', 8, 16)
    if (Math.floor(t) % 2 === 0) {
      nctx.fillStyle = '#e74c3c'
      nctx.beginPath(); nctx.arc(196, 11, 4, 0, Math.PI * 2); nctx.fill()
      nctx.font = 'bold 10px monospace'
      nctx.fillText('DIREKT', 206, 15)
    }

    // tickern: texten TVÅ gånger, förskjutna en textbredd → sömlös loop
    nctx.fillStyle = '#b52f2f'; nctx.fillRect(0, 112, 256, 20)
    nctx.font = 'bold 10px monospace'
    nctx.fillStyle = '#fff'
    const x = -((t * 40) % tickerWidth) // 40 px/s
    nctx.fillText(tickerText, x, 125)
    nctx.fillText(tickerText, x + tickerWidth, 125)
  }

  // rita bara när nyhetskanalen faktiskt är på – annars no-op
  tvFace.onBeforeRender = () => {
    if (channels[channel].tex === newsTex) {
      drawNews()
      newsTex.needsUpdate = true
    }
  }


  // kanal 0 = testbilden som REDAN sitter i materialet – återbrukad, inte ombyggd
  const channels = [
    { name: 'Av', tex: null },
    { name: 'Testbild', tex: tvFace.material.map }, // återbrukad, som förut
    { name: 'Lumio Nytt', tex: newsTex },
  ]
  let channel = 1 // skärmen visar redan testbilden när världen byggs

  function setChannel(i) {
    channel = (i + channels.length) % channels.length
    const tex = channels[channel].tex
    tvFace.material.map = tex
    tvFace.material.emissiveMap = tex
    if (tex) {
      tvFace.material.color.set(0xffffff)   // texturen filtrerar vitt ljus – som designat
      tvFace.material.emissiveIntensity = 0.85
    } else {
      tvFace.material.color.set(0x0a0a0c)   // "Av": släck båda lamporna,
      tvFace.material.emissiveIntensity = 0 // annars lyser rutan VIT
    }
    tvFace.material.needsUpdate = true // null↔textur byter shader – nu är flaggan på riktigt
  }

  tv.userData.label = 'TV'
  tv.userData.focus = {
    cameraLocal: new THREE.Vector3(0, 0.3, 1.15), // en dryg meter ut, i panelhöjd
    targetLocal: new THREE.Vector3(0, 0.3, 0),
  }
  tv.userData.menuHtml = () => {
    const rows = channels.map((c, i) =>
      `<div style="color:${i === channel ? '#2ecc71' : '#aaa'};">` +
      `${i === channel ? '▶ ' : '&nbsp;&nbsp; '}${i}. ${c.name}</div>`
    ).join('')
    return `<div style="color:#888; font-size:14px; letter-spacing:2px;">` +
      `TV — ↑/↓ byt kanal, siffra väljer, I stäng</div>` + rows
  }
  tv.userData.onFocusKey = (event) => {
    if (event.key === 'ArrowUp')   { setChannel(channel - 1); return true }
    if (event.key === 'ArrowDown') { setChannel(channel + 1); return true }
    if (/^[0-9]$/.test(event.key) && Number(event.key) < channels.length) {
      setChannel(Number(event.key))
      return true
    }
    return false
  }

  // ── inglasad kökshörna i sydöst ──
  // kakel golv-till-tak på BÅDA väggarna, från glaset ända in i hörnet
  const tiledWallSouth = createTiledWall({ width: 3.48, height: 3 })
  tiledWallSouth.position.set(4.14, 1.5, 7.88) // spänner x 2.4–5.88
  tiledWallSouth.rotation.y = Math.PI
  room.add(tiledWallSouth)

  const tiledWallEast = createTiledWall({ width: 3.44, height: 3 })
  tiledWallEast.position.set(5.87, 1.5, 6.16) // spänner z 4.44–7.88
  tiledWallEast.rotation.y = -Math.PI / 2
  room.add(tiledWallEast)

  // pentry längs södra väggen
  const kitchenette = createKitchenette({ width: 2.4 })
  kitchenette.position.set(4.2, 0, 7.55)
  kitchenette.rotation.y = Math.PI
  room.add(kitchenette)

  // kylskåp på östra väggen inne i köksdelen
  const fridge = createFridge()
  fridge.position.set(5.5, 0, 5.6)
  fridge.rotation.y = -Math.PI / 2
  room.add(fridge)

  // glasvägg med dörr, tvärs över rummet framför pentryt (löper i x-led)
  const kitchenGlassFront = createGlassWall({ width: 3.5, doorWidth: 1.4 })
  kitchenGlassFront.position.set(4.15, 0, 4.4) // spänner x 2.4–5.9
  room.add(kitchenGlassFront)

  // hel glasvägg utan dörr som stänger långsidan (löper i z-led)
  const kitchenGlassSide = createGlassWall({ width: 3.44, doorWidth: 0 })
  kitchenGlassSide.position.set(2.4, 0, 6.16) // spänner z 4.44–7.88
  kitchenGlassSide.rotation.y = Math.PI / 2
  room.add(kitchenGlassSide)

  // bord med stolar i nordöstra hörnet, radio på bordet
  const table2 = createTable({ width: 2.5, depth: 1.4, height: 0.9 })
  table2.position.set(2, 0, -4)
  table2.rotation.y = Math.PI / 2
  room.add(table2)

  const chair3 = createChair({height: 1.1})
  chair3.position.set(table2.position.x + 0.65, 0, table2.position.z - 0.65)
  chair3.rotation.y = -Math.PI / 2
  room.add(chair3)

  const chair4 = createChair({height: 1.1})
  chair4.position.set(table2.position.x + 0.65, 0, table2.position.z + 0.65)
  chair4.rotation.y = -Math.PI / 2
  room.add(chair4)

  const chair5 = createChair({height: 1.1})
  chair5.position.set(table2.position.x - 0.65, 0, table2.position.z + 0.65)
  chair5.rotation.y = Math.PI / 1.6
  room.add(chair5)

  const chair6 = createChair({height: 1.1})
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

  // fläckar från muggar på bordet
  const mugRing = createMugRing()
  mugRing.position.set(table2.position.x - 0.15, 0.904, table2.position.z + 0.15)
  room.add(mugRing)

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

  // klocka ovanför dörren, på västra väggen
  const wallClock = createWallClock({radius: 0.37})
  wallClock.position.set(-5.8, 2.5, 0)
  wallClock.rotation.y = Math.PI / 2
  room.add(wallClock)

  // strömbrytare på västra väggen, vid dörren
  const lightSwitch = createLightSwitch()
  lightSwitch.position.set(-5.9, 1.3, 1)
  lightSwitch.rotation.y = Math.PI / 2
  room.add(lightSwitch)

  // vattenkylare vid västra väggen vänd mot rummets mitt
  const waterCooler = createWaterCooler({ height: 1.5 })
  waterCooler.position.set(-4.5, 0, -6.5)
  waterCooler.rotation.y = Math.PI / 3.9
  room.add(waterCooler)

  addWaterCoolerSound(waterCooler, audioListener)

  // vending machines vid västra väggen: snacks + dryck sida vid sida
  const vendingMachine = createVendingMachine({ width: 1.2, height: 2.2, depth: 0.6 })
  vendingMachine.position.set(-5.5, 0, -3)
  vendingMachine.rotation.y = Math.PI / 2
  room.add(vendingMachine)

  const drinkMachine = createVendingMachine({
    width: 1.0, height: 2.0, depth: 0.6, color: 0x2456a8, label: 'DRYCK',
  })
  drinkMachine.position.set(-5.5, 0, -1.5)
  drinkMachine.rotation.y = Math.PI / 2
  room.add(drinkMachine)

  // ── mattor ──
  // stor matta under radiobordet med stolarna
  const rug1 = createRug({ width: 3.8, depth: 3.6, style: 'border' })
  rug1.position.set(2, 0.008, -4)
  room.add(rug1)

  // avlång matta från automaterna till köket
  const rug2 = createRug({ width: 1.6, depth: 6.9, style: 'stripes' })
  rug2.position.set(-1.3, 0.008, -0.9)
  rug2.rotation.z = Math.PI / 4
  room.add(rug2)

  // matta under bordet vid västra väggen
  const rug3 = createRug({ width: 2.6, depth: 3.0, style: 'blocks' })
  rug3.position.set(-4, 0.008, 4)
  room.add(rug3)

 // ── radions interaktion: cykla Av → Jazz → Klassiskt → Hiss → Av ──
  const stations = [
    { name: 'Av', file: null },
    { name: 'Jazz FM', file: 'audio/jazz.mp3' },
    { name: 'Klassiskt', file: 'audio/classic.mp3' },
    { name: 'Hisskanalen', file: 'audio/hissmusik.mp3' },
  ]

// Manuell avståndsvolym (slägga 2.0): webbläsarens panner stegar sina
  // gain-omräkningar vid rörelse – duschens BRUS dränker stegen, radions
  // TONER avslöjar dem som knaster. Så vi tar själva kontrollen över det
  // enda vi behöver: volym efter avstånd, räknad i rummets onFrame.
  // Ingen panorering = inget som kan spraka utom det vi själva skriver.
  const speaker = new THREE.Audio(audioListener)
  radio.add(speaker)

  // spraket: radions födsloljud – förladdat (synkkritiskt)
  const sprak = new THREE.Audio(audioListener)
  new THREE.AudioLoader().load('audio/radiosprak.wav', (b) => {
    sprak.setBuffer(b)
  })
  radio.add(sprak)

  const audioLoader = new THREE.AudioLoader()
  const buffers = {} // cache: fil → avkodat ljud, laddas först vid behov

  function playStation(file) {
    if (speaker.isPlaying) speaker.stop()
    if (!file) return
    const start = (buffer) => {
    speaker.setBuffer(buffer)
      speaker.setLoop(true)
      speaker.play() // volymen ägs av onFrame – sätts varje frame efter avstånd
    }
    if (buffers[file]) start(buffers[file])
    else audioLoader.load(file, (buffer) => { buffers[file] = buffer; start(buffer) })
  }

  const { needle, tuningKnob, dialX, stationOffsets } = radio.userData
  radio.userData.station = 0
  radio.userData.stationNames = stations.map((s) => s.name)
  radio.userData.label = 'Radio'

  // sätter station s: ljud + visare + ratt (anropas av menyn i main.js)
  radio.userData.setStation = (s) => {
    radio.userData.station = s
    playStation(stations[s].file)
    const offset = s === 0 ? -0.4 * 0.34 : stationOffsets[s - 1]
    needle.position.x = dialX + offset
    tuningKnob.rotation.z -= Math.PI / 3
  }

  // ── Moment 2b: radion spökstartar – East erbjuder, main knyter ──
  // Vägrar om spelaren redan satt på den själv (station ≠ 0):
  // spökeriet finns bara på en tyst radio. setStation ger spåret gratis:
  // visaren flyttad, ratten vriden – någon har SUTTIT här och rattat.
  room.userData.hauntRadio = () => {
    if (radio.userData.station !== 0) return
    if (sprak.buffer) sprak.play()
    setTimeout(() => radio.userData.setStation(3), 900) // Hisskanalen föds ur spraket
  }

  // närbildsläget, uttryckt i radions LOKALA koordinater:
  // kameran 1 m framför och strax över, blicken på urtavlan
  radio.userData.focus = {
    cameraLocal: new THREE.Vector3(0, 0.5, 1.0),
    targetLocal: new THREE.Vector3(0, 0.18, 0),
  }

  // fokuskontraktet: radion äger sin egen meny och sina egna tangenter
  const stepStation = (dir) => {
    const n = stations.length
    radio.userData.setStation((radio.userData.station + dir + n) % n)
  }
  radio.userData.menuHtml = () => {
    const cur = radio.userData.station
    return `<div style="color:#888; font-size:14px; letter-spacing:2px;">RADIO — ▲▼ byt, I stäng</div>` +
      stations.map((s, i) =>
        `<div style="${i === cur ? 'color:#ffd75e;' : 'color:#999;'}">` +
        `${i === cur ? '▶ ' : '&nbsp;&nbsp;'}${s.name}</div>`).join('')
  }
  radio.userData.onFocusKey = (event) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') { stepStation(-1); return true }
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') { stepStation(1); return true }
    return false
  }

  room.userData.interactables = [radio, kitchenGlassFront.userData.door, waterCooler, tv, coffeeMaker]
  room.userData.obstacles = [
    kitchenGlassFront, kitchenGlassSide,
    ...solids([table, table1, table2, cabinet, vendingMachine, drinkMachine, waterCooler, kitchenette, fridge]),
    ...solids([chair1, chair2, chair3, chair4, chair5, chair6], 0.46),
    ...solids([plant], 0.36),
  ]

  return room
}