import * as THREE from 'three'
import { solids } from './Kollision.js'
import { setWestLights } from './grafik/Ljuskarta.js'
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
export function createWestRoom(audioListener) {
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

  // ── lampetter: två per vägg (norr, väster, badrumsväggen) ──
  // Östra väggen hoppas över med flit: spillrisken genom rumsöppningen
  // (akneläxans ursprung). Accentnivå, inte rumsbelysning – ljusöar.
  const wallLamps = []
  const sconceSpots = [
    { x: -2.2,  z: -7.85, ry: 0 },            // norr, flankerar husmålningen
    { x:  2.2,  z: -7.85, ry: 0 },
    { x: -5.87, z: -3.2,  ry: Math.PI / 2 },  // väster, flankerar båtmålningen
    { x: -5.87, z:  1.2,  ry: Math.PI / 2 },
    { x: -2.5,  z:  4.32, ry: Math.PI },      // badrumsväggen (dörröppning 3.05–3.95)
    { x:  2.0,  z:  4.32, ry: Math.PI },
  ]
  for (const { x, z, ry } of sconceSpots) {
    const sconce = createWallLamp({ intensity: 2.8 })
    sconce.userData.light.distance = 3.5 // kort räckvidd = pöl, inte flöde
    sconce.position.set(x, 2.2, z)
    sconce.rotation.y = ry
    room.add(sconce)
    wallLamps.push(sconce)
  }

  // ── kretsen: brytaren styr ALLT kontorsljus i rummet ──
  // Golvlampa och lampetter delar userData-kontrakt ({ light, bulb }),
  // så kretsen behandlar dem lika. Varje lampas egen "på"-styrka
  // fångas vid start (golvlampan 12, lampetterna 2.8).
  // Badrummets spegellampett står MEDVETET utanför – egen regi senare.
  const circuit = [floorLamp, ...wallLamps].map(l => ({
    lamp: l, onIntensity: l.userData.light.intensity,
  }))
  const setLampsOn = (on) => {
    lightSwitch.userData.on = on
    lightSwitch.userData.hinge.rotation.x = on ? 0.12 : -0.12
    for (const { lamp, onIntensity } of circuit) {
      lamp.userData.light.intensity = on ? onIntensity : 0
      lamp.userData.bulb.material.emissiveIntensity = on ? 1 : 0
    }
    setWestLights(on ? 1 : 0) // takarmaturerna sitter på samma krets
    lightSwitch.userData.label = on ? 'Släck lamporna' : 'Tänd lamporna'
  }
  lightSwitch.userData.label = 'Släck lamporna' // startläge: på
  lightSwitch.userData.onInteract = () => setLampsOn(!lightSwitch.userData.on)

  // bokhylla mot södra väggen (väggens mitt = x 0, z 0)
  const bookcase = createBookshelf({height: 2.0, width: 1.8, depth: 0.3})
  bookcase.position.set(0, 0, 4)
  bookcase.rotation.y = Math.PI
  room.add(bookcase)

  // naivistisk båt-målning på västra väggen
  const kidsPainting = createBasicPainting({height: 1.2, width: 2.4, motif: 'boat'})          // slumpar hus eller båt
  kidsPainting.position.set(-5.85, 1.8, -1)            // mot väggen, nudgad ut
  kidsPainting.rotation.y = Math.PI / 2                          // rotera efter vägg som vanligt
  room.add(kidsPainting)

  // naivistisk hus-målning på norra väggen
  const housePainting = createBasicPainting({height: 1.2, width: 2.4, motif: 'house'})          // slumpar hus eller båt
  housePainting.position.set(0, 1.8, -7.8)            // mot väggen, nudgad ut
  room.add(housePainting)

  // ── badrummet: hela bredden, z 4.4–7.9 ──
  // norrvägg tvärs över rummet, dörröppning förskjuten österut (nära ingången)
  const bathWall = createInnerWall({ length: 12, doorWidth: 0.9, doorOffset: 3.5 })
  bathWall.position.set(0, 0, 4.4) // öppningen hamnar vid x 3.05–3.95
  room.add(bathWall)

  // WC-dörr: gångjärn vid öppningens västra kant, bladet spänner österut.
  // NORMALLÄGE STÄNGD (ajar: 0). På glänt är reserverat för regi:
  // bathDoor.userData.setAjar(-0.45) – negativ vinkel = in i badrummet (+z).
  const bathDoor = createDoor({ sign: 'wc', ajar: 0 })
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

  // ── duschens vatten: positionellt kontinuum vid duschhuvudet ──
  // Laddas vid start, spelas först vid regi (onFigureVisit). Kranen är en
  // VILANDE interactable (userData.disabled) tills vattnet rinner.
  const showerSound = new THREE.PositionalAudio(audioListener)
  // HRTF (default) interpolerar öronfilter per frame → sprakar vid rörelse
  // (radions gamla åkomma – som då "botades" med att slopa positionalitet).
  // equalpower: enkel panorering, behåller riktning + avstånd, artefaktfri.
  showerSound.panner.panningModel = 'equalpower'
  showerSound.position.set(0, 1.9, 0) // vid huvudet, inte i golvbrunnen
  new THREE.AudioLoader().load('audio/dusch.wav', (buffer) => {
    showerSound.setBuffer(buffer)
    showerSound.setLoop(true)
    showerSound.setRefDistance(1.2)   // nära = fullt
    showerSound.setRolloffFactor(2.2) // faller snabbt – ljudet BOR i badrummet
    showerSound.setVolume(0.7)
  })
  shower.add(showerSound)

  // ── vattenstrålen: rullande strimtextur på en öppen kon ──
  // Huvudet sitter (ur createShower, width 0.95) på lokala (-0.1425, ~1.90, -0.155);
  // karets ovansida på y 0.08. Strålen spänner däremellan och vidgas nedåt.
  const waterCanvas = document.createElement('canvas')
  waterCanvas.width = 64
  waterCanvas.height = 256
  const wctx = waterCanvas.getContext('2d')
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 64
    const y = Math.random() * 256
    const len = 20 + Math.random() * 70
    wctx.strokeStyle = `rgba(235, 245, 250, ${0.25 + Math.random() * 0.4})`
    wctx.lineWidth = 1 + Math.random() * 1.5
    // varje strimma ritas ÄVEN ett varv upp – annars skvallrar wrap-kanten
    // om loopvarvet som en söm (samma tanke som ljudloopens korsfade)
    wctx.beginPath(); wctx.moveTo(x, y); wctx.lineTo(x, y + len); wctx.stroke()
    wctx.beginPath(); wctx.moveTo(x, y - 256); wctx.lineTo(x, y - 256 + len); wctx.stroke()
  }
  const waterTex = new THREE.CanvasTexture(waterCanvas)
  waterTex.wrapS = THREE.RepeatWrapping
  waterTex.wrapT = THREE.RepeatWrapping
  waterTex.repeat.set(2, 1)

  const waterGroup = new THREE.Group()
  const stream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.10, 1.82, 12, 1, true), // öppen: bara manteln
    new THREE.MeshBasicMaterial({
      map: waterTex, transparent: true, opacity: 0.55,
      depthWrite: false, side: THREE.DoubleSide,
    })
  )
  stream.position.set(-0.1425, 0.99, -0.155) // mitt mellan huvud och kar
  waterGroup.add(stream)

  // stänkskiva där strålen träffar karet – säljer nedslaget för en polygon
  const splash = new THREE.Mesh(
    new THREE.CircleGeometry(0.13, 16),
    new THREE.MeshBasicMaterial({ color: 0xeef6f8, transparent: true, opacity: 0.3, depthWrite: false })
  )
  splash.rotation.x = -Math.PI / 2
  splash.position.set(-0.1425, 0.086, -0.155)
  waterGroup.add(splash)

  waterGroup.visible = false // vattnet står av tills regin vrider på
  shower.add(waterGroup)

  // PENSEL, inte klocka: ren funktion av väggklockan – fryser ofarligt vid cull.
  stream.onBeforeRender = () => {
    waterTex.offset.y = (performance.now() / 1000 * 1.7) % 1
  }

  shower.userData.label = 'Stäng av vattnet'
  shower.userData.disabled = true
  shower.userData.onInteract = () => {
    // Klippa brus mitt i = ett klick, alltså en transient – precis det vi
    // aldrig syntetiserar, insmuget via stop(). Därför: gain-ramp till noll
    // (ambienceLevel-mönstret), stoppa först när rampen är nere.
    if (showerSound.isPlaying) {
      const g = showerSound.gain.gain
      const ctx = THREE.AudioContext.getContext()
      g.cancelScheduledValues(ctx.currentTime)
      g.setValueAtTime(g.value, ctx.currentTime)
      g.linearRampToValueAtTime(0, ctx.currentTime + 0.5)
      setTimeout(() => showerSound.stop(), 550)
      setTimeout(() => { waterGroup.visible = false }, 350) // strålen hinner falla klart medan ljudet rampar
    }
    shower.userData.disabled = true // kranen somnar om – engångsgest
    room.userData.onWaterOff?.() // West ropar: vattnet är av – main hakar regi här
  }

  // toalett och handfat med spegel längs södra väggen
  const toilet = createToilet()
  toilet.position.set(-3, 0, 7.45)
  toilet.rotation.y = Math.PI
  room.add(toilet)

  const sink = createSink()
  sink.position.set(-1.2, 0, 7.5)
  sink.rotation.y = Math.PI
  room.add(sink)

  const bathMirror = createMirror({ width: 0.7, height: 0.9 })
  bathMirror.position.set(-1.2, 1.55, 7.84)
  bathMirror.rotation.y = Math.PI
  room.add(bathMirror)

  // ── imman: kondensfilm 2 mm framför spegelglaset ──
  // OMVÄND scribble: vi målar inte skrift, vi RADERAR dis (destination-out).
  // I hålen speglar Reflectorn sig – blanka fingerdrag i matt film.
  const FOG_TEXT = 'DU SÅG MIG' // ratt: budskapet
  const fogCanvas = document.createElement('canvas')
  fogCanvas.width = 384  // samma proportion som glaset (0.6 × 0.8)
  fogCanvas.height = 512
  const fctx = fogCanvas.getContext('2d')

  // grundslöjan + ojämnhet (kondens är aldrig jämn)
  fctx.fillStyle = 'rgba(214, 223, 227, 0.6)'
  fctx.fillRect(0, 0, 384, 512)
  for (let i = 0; i < 120; i++) {
    fctx.fillStyle = `rgba(255, 255, 255, ${0.02 + Math.random() * 0.05})`
    fctx.beginPath()
    fctx.arc(Math.random() * 384, Math.random() * 512, 8 + Math.random() * 30, 0, Math.PI * 2)
    fctx.fill()
  }

  // härifrån RADERAR allt vi ritar
  fctx.globalCompositeOperation = 'destination-out'

  // rinnspår: kondensen har börjat rinna – vingliga klara strimmor
  for (let i = 0; i < 7; i++) {
    let x = Math.random() * 384
    const y0 = Math.random() * 180
    fctx.strokeStyle = 'rgba(0, 0, 0, 0.8)'
    fctx.lineWidth = 2 + Math.random() * 2
    fctx.beginPath()
    fctx.moveTo(x, y0)
    for (let y = y0; y < y0 + 120 + Math.random() * 160; y += 14) {
      x += (Math.random() - 0.5) * 6
      fctx.lineTo(x, y)
    }
    fctx.stroke()
  }

  // skriften: fingerdrag = hål. Scribble-grenens darr, per tecken.
  // Alpha 0.92, inte 1.0 – fingret lämnar en hinna kvar.
  fctx.textBaseline = 'middle'
  let totalW = Infinity
  for (let size = 58; totalW > 335; size--) { // krymp tills texten ryms på glaset
    fctx.font = `bold ${size}px sans-serif`
    totalW = 0
    for (const ch of FOG_TEXT) totalW += fctx.measureText(ch).width + 4
  }
  let penX = (384 - totalW) / 2
  for (const ch of FOG_TEXT) {
    const w = fctx.measureText(ch).width
    fctx.save()
    fctx.translate(penX + w / 2, 210 + (Math.random() - 0.5) * 10)
    fctx.rotate((Math.random() - 0.5) * 0.14)
    fctx.fillStyle = 'rgba(0, 0, 0, 0.92)'
    fctx.fillText(ch, -w / 2, 0)
    fctx.restore()
    penX += w + 4
  }
  fctx.globalCompositeOperation = 'source-over' // städa efter sig

  const mirrorFog = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.8),
    new THREE.MeshBasicMaterial({ color: 0x7d868a, map: new THREE.CanvasTexture(fogCanvas), transparent: true, depthWrite: false })
  )
  mirrorFog.position.z = 0.024 // 2 mm framför reflectorn (post-it-konventionen)
  mirrorFog.renderOrder = 2
  mirrorFog.visible = false // dis finns bara efter besöket
  bathMirror.add(mirrorFog)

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

  // ── regi-ingång: figuren har precis varit här ──
  // Armeras av main.js när korridorskymten spelat klart. Spåren:
  // släckt rum (brytaren i av-läge – någon släckte), gläntad badrumsdörr
  // (någon stängde inte efter sig) och duschen som står och rinner.
  // Fördröjningen på ljuset: figuren försvinner in – ett par steg – och
  // ljuset dör. Brytaren sitter ju precis innanför öppningen; DEN släckte.
room.userData.onFigureVisit = () => {
    setTimeout(() => setLampsOn(false), 1200)
    bathDoor.userData.setAjar(-0.45) // snäpper direkt – dörren är utom synhåll
    if (showerSound.buffer) showerSound.play() // vattnet står redan på när spelaren kommer
    waterGroup.visible = true // ...och syns
    mirrorFog.visible = true // ...och spegeln är immig – med besked
    shower.userData.disabled = false // kranen väcks
  }

  // solida delar som spelare och kamera ska krocka med
  room.userData.colliders = [bathWall, bathDoor]
  room.userData.obstacles = [
    ...solids([desk, bookcase, shower, toilet, sink]),
    ...solids([chair], 0.46), ...solids([floorLamp, plant], 0.36),
  ]
  room.userData.interactables = [bathDoor, lightSwitch, shower]

  return room
}