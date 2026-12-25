import './style.css'
import * as THREE from 'three'
import { Player } from './Player.js'
import { createFloorplan } from './Floorplan.js'
import { floorMaterial, corridorFloorMaterial } from './Textures.js'
import { createCeiling, createKeyLights, createReflections, bakeContact, power } from './grafik/Ljuskarta.js'
import { fuse } from './grafik/Geo.js'
import { createPipeline } from './grafik/Bild.js'
import { createNorthRoom } from './NorthRoom.js'
import { createSouthRoom } from './SouthRoom.js'
import { createEastRoom } from './EastRoom.js'
import { createWestRoom } from './WestRoom.js'
import { createCenterRoom } from './CenterRoom.js'
import { createCorridor } from './Corridor.js'
import { createBlackout } from './Stromavbrott.js'

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0b0c0e)
scene.fog = new THREE.FogExp2(0x15191b, 0.011) // långt bort tappar luften kontrast

// kamera
const camera = new THREE.PerspectiveCamera(
  75, window.innerWidth / window.innerHeight, 0.08, 120
)

// spelarens "öron" – allt positionsljud i världen relaterar till denna.
// Måste skapas före rooms-listan, som skickar in den i rummen som behöver den.
const audioListener = new THREE.AudioListener()
camera.add(audioListener)

// ── rumstonen: kontorets ventilation, alltid på ──
// Global THREE.Audio (inte positionell) – tonen ÄR rummet, den kommer
// inte från en punkt. Loopar sömlöst; volymen är vår framtida duckningsratt.
const ambience = new THREE.Audio(audioListener)
new THREE.AudioLoader().load('audio/kontorston.wav', (buffer) => {
  ambience.setBuffer(buffer)
  ambience.setLoop(true)
  ambience.setVolume(0.35)
})

// Regi-ratt: mjuk ramp av rumstonens nivå. Exponeras via lyssnarens
// userData så att rummen (som redan får audioListener) kan ducka tonen
// utan att main.js vet varför – samma dumhet som blueprintsen.
audioListener.userData.ambienceLevel = (target, seconds) => {
  const g = ambience.gain.gain
  const ctx = THREE.AudioContext.getContext()
  g.cancelScheduledValues(ctx.currentTime)
  g.setValueAtTime(g.value, ctx.currentTime)
  g.linearRampToValueAtTime(target, ctx.currentTime + seconds)
}

// Webbläsare vägrar spela ljud före första användargesten. Första
// tangenttrycket duger – lyssnaren är INTE once, för bufferten kan
// vara oladdad vid första trycket; vakten gör senare tryck ofarliga.
window.addEventListener('keydown', () => {
  THREE.AudioContext.getContext().resume()
  if (ambience.buffer && !ambience.isPlaying) ambience.play()
})

// renderaren
// (kantutjämning och tonkurva sköts i grafik/Bild.js, därav antialias: false)
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
document.body.appendChild(renderer.domElement)
scene.environment = createReflections(renderer)
const pipeline = createPipeline(renderer, scene, camera)

// golvet: textilplattor i rummen, linoleum i korridoren. Bitarna ligger
// kant i kant på y = 0, så fläckar och mattor behåller sina höjder.
const addFloor = (x1, z1, x2, z2, material) => {
  const geometry = new THREE.PlaneGeometry(x2 - x1, z2 - z1)
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) { // UV i världsmeter: mönstret löper obrutet
    uv.setXY(i, x1 + uv.getX(i) * (x2 - x1), -z2 + uv.getY(i) * (z2 - z1))
  }
  const floor = new THREE.Mesh(geometry, material)
  floor.receiveShadow = true
  floor.rotation.x = -Math.PI / 2
  floor.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2)
  scene.add(floor)
}
const carpet = floorMaterial()
const vinyl = corridorFloorMaterial()
addFloor(-20, -20, 20, -8, carpet)
addFloor(-20, 8, 20, 20, carpet)
addFloor(-20, -8, -8, 8, carpet)
addFloor(8, -8, 20, 8, carpet)
addFloor(-6, -6, 6, 6, carpet)
addFloor(-8, -8, 8, -6, vinyl)
addFloor(-8, 6, 8, 8, vinyl)
addFloor(-8, -6, -6, 6, vinyl)
addFloor(6, -6, 8, 6, vinyl)

scene.add(createCeiling())

// väggar, korridor, dörrar
const floorplan = createFloorplan(3)
scene.add(floorplan)
scene.add(floorplan.userData.trim)

// rummen – var och en byggd kring sin egen mitt, placerad på sin plats i världen
const rooms = [
  [createNorthRoom(audioListener),   0, -14],
  [createSouthRoom(audioListener),   0,  14],
  [createEastRoom(audioListener), 14, 0],
  [createWestRoom(audioListener),  -14,   0],
  [createCenterRoom(),  0,   0],
  [createCorridor(audioListener),    0, 0],
  [createBlackout(audioListener),    0, 0], // inget rum, utan kapitlet efter mötet
]

for (const [room, x, z] of rooms) {
  fuse(room) // många små delar → få ritorder
  room.position.set(x, 0, z)
  scene.add(room)
}

// TÄTA ytor (väggar, dörrar): stoppar både spelare och kamera.
// HINDER (glas, senare möbler): stoppar bara spelaren – kameran ska
// inte klämmas mot ytor man ser rakt igenom.
const colliders = [floorplan]
const obstacles = []
const frameHooks = [] // rummens puls: körs varje frame, oavsett vad som syns
for (const [room] of rooms) {
  if (room.userData.colliders) colliders.push(...room.userData.colliders)
  if (room.userData.obstacles) obstacles.push(...room.userData.obstacles)
  if (room.userData.onFrame) frameHooks.push(room.userData.onFrame)
}
const playerColliders = [...colliders, ...obstacles]
// ── regi över rumsgränser: teknikdörrens första öppning väcker köket ──
// North vet ÖGONBLICKET, East äger BRYGGAREN – main.js är den enda som
// känner båda, alltså bor kopplingen här. OBS: index i rooms-listan –
// ändras listans ordning måste dessa två rader följa med.
const northRoom = rooms[0][0]
const eastRoom = rooms[2][0]
northRoom.userData.onTechDoorOpened = () => {
  // CCTV-sekvensen tar ~17,5 s från dörröppningen; brygden startar vid
  // 20 s och plingar 14 s senare – när spelaren just börjat andas ut.
  setTimeout(() => eastRoom.userData.startBrew?.(), 20000)
}
// CCTV-sekvensens slut armerar korridorskymten OCH väcker korridor-
// kameran (Moment 4) – samma mönster som ovan: North ropar, korridoren
// erbjuder, main.js knyter. (Index 5 = corridor!)
const corridorRing = rooms[5][0]
northRoom.userData.onCctvDone = () => {
  corridorRing.userData.armGlimpse?.() // skymten armeras...
  corridorRing.userData.awakenCamera?.() // ...och kameran slutar låtsas sova (Moment 4)
}
// Skymtens slut förvandlar West: korridoren ropar, West erbjuder,
// main knyter. (Index 3 = west – samma sköra indexvarning som ovan.)
const westRoom = rooms[3][0]
const southRoom = rooms[1][0] // (Index 1 = south – samma sköra indexvarning som ovan.)
corridorRing.userData.onGlimpseDone = () => westRoom.userData.onFigureVisit?.()
// Vattnet av → fem sekunder tystnad → radion sprakar igång i köket tvärs
// över huset. West ropar, East erbjuder, main knyter – och äger TIDEN,
// precis som med brygden.
westRoom.userData.onWaterOff = () => {
  setTimeout(() => eastRoom.userData.hauntRadio?.(), 5000)
  // ...och i samma stund vänder sig mötet i South mot dörren.
  // Spelaren står vid kranen i West – utom synhåll – och radion
  // drar strax spelaren österut, förbi Souths ingång på vägen.
  southRoom.userData.turnChairs?.()
}

// Alla målade skyltar och tavlor är färgBILDER och ska avkodas som sådana,
// annars blir de urblekta. Fångas här för hela huset på en gång.
scene.traverse((o) => {
  for (const tex of [o.material?.map, o.material?.emissiveMap]) {
    if (!tex || tex.colorSpace === THREE.SRGBColorSpace) continue
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    tex.needsUpdate = true
  }
})

// Mötet slut → strömmen går. South ropar, kapitlet erbjuder, main knyter.
const blackout = rooms[6][0]
blackout.userData.setScreen(southRoom.userData.meetingTv)
southRoom.userData.onMeetingDone = () => blackout.userData.start(5)

// spelaren
const player = new Player()
player.position.set(0, 0, 17)
player.rotation.y = 50
scene.add(player)

// ── DEV-GENVÄG: ?beat=west i URL:en hoppar rakt till duschscenen ──
// Ställer spelaren i västra benet och kör regi-ingången vid första
// tangenttrycket (gestvakten: ljud får inte spelas före en gest, och
// dusch-bufferten hinner ladda). Ingen kodflagga = inget att återställa.
if (new URLSearchParams(location.search).get('beat') === 'west') {
  player.position.set(-9, 0, 0)
  window.addEventListener('keydown', () => westRoom.userData.onFigureVisit?.(), { once: true })
}
// ?beat=radio: kör vattnet-av-ropet direkt – 5 s senare spökstartar radion.
// Spelaren står kvar vid vanliga starten: perfekt lyssningsavstånd till köket.
if (new URLSearchParams(location.search).get('beat') === 'radio') {
  window.addEventListener('keydown', () => westRoom.userData.onWaterOff?.(), { once: true })
}
// ?beat=meeting: stolarna vänds vid första tangenttrycket medan spelaren
// står i korridoren utanför Souths dörr – kliv in och se. OBS billiga-
// varv-varningen: genvägen kör turnChairs direkt, inte vattenkedjan –
// kör riktiga kedjan (?beat=west → kran → radio → South) efter main-ändringar.
if (new URLSearchParams(location.search).get('beat') === 'meeting') {
  player.position.set(0, 0, 7)
  player.rotation.y = Math.PI // vänd mot Souths öppning (+z)
  window.addEventListener('keydown', () => southRoom.userData.turnChairs?.(), { once: true })
}



// ?beat=blackout: strömavbrottet direkt, med teknikdörren upplåst
if (new URLSearchParams(location.search).get('beat') === 'blackout') {
  player.position.set(-4, 0, 14)
  player.rotation.y = -Math.PI / 2
  northRoom.userData.interactables[0].userData.locked = false
  window.addEventListener('keydown', () => blackout.userData.start(0.5), { once: true })
}

// allt som spelaren kan interagera med
const interactables = []
for (const [room] of rooms) {
  if (room.userData.interactables) interactables.push(...room.userData.interactables)
}

// ljuset: takbelysningen är bakad i ljuskartan, och de två armaturer som
// är närmast spelaren får dessutom kasta riktiga skuggor
const updateKeyLights = createKeyLights(scene)
bakeContact(renderer, scene, [player])

// allt som drar ström: lampor och lysande ytor, med rummets propp
const mains = []
rooms.slice(0, 6).forEach(([room], zone) => {
  const seen = new Set()
  const visit = (o) => {
    if (o.userData.eyes) return // gestalten går inte på el
    if (o === southRoom.userData.meetingTv) return // den skärmen har något att säga
    if (o.isLight) mains.push({ on: o, key: 'intensity', zone })
    const m = o.material
    if (m?.emissive && m.emissive.getHex() && !seen.has(m)) {
      seen.add(m)
      mains.push({ on: m, key: 'emissiveIntensity', zone })
    }
    o.children.forEach(visit)
  }
  visit(room)
})

// lampornas skuggor ritas bara om när spelaren är nära nog att störa dem
const lampShadows = []
scene.traverse((o) => {
  if (o.isSpotLight && o.castShadow && o.parent !== scene && !o.userData.ownShadow) lampShadows.push(o)
})
for (const l of lampShadows) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true }
const lampPos = new THREE.Vector3()

// ── debug-HUD: spelarens position. Bara med ?debug i adressen ──
const debug = new URLSearchParams(location.search).has('debug')
const hud = document.createElement('div')
hud.className = 'hud'
hud.hidden = !debug
document.body.appendChild(hud)

// ── interaktionsprompt (DOM-världen, som HUD:en) ──
const prompt = document.createElement('div')
prompt.className = 'prompt'
document.body.appendChild(prompt)

// ── kort besked när grafiknivån byts med G ──
const toast = document.createElement('div')
toast.className = 'toast'
document.body.appendChild(toast)
let toastTimer = 0
window.addEventListener('keydown', (event) => {
  if ((event.key !== 'g' && event.key !== 'G') || event.repeat) return
  pipeline.cycle()
  toast.textContent = `Grafik: ${pipeline.name}`
  toast.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('on'), 1600)
})

// ── fokusmenyn: generisk ruta – varje fokusobjekt ritar sitt eget innehåll ──
const focusMenu = document.createElement('div')
focusMenu.className = 'focus-menu'
document.body.appendChild(focusMenu)

function renderFocusMenu() {
  if (focusMode && focusMode.userData.menuHtml) {
    focusMenu.innerHTML = focusMode.userData.menuHtml()
  }
}

// ── siktet: stråle från kameran genom skärmens mitt ──
const aimRay = new THREE.Raycaster()
const INTERACT_RANGE = 2.8
const NEAR_RANGE = 1.3 // närhetsfallback: "stå intill"-avstånd
const objWorldPos = new THREE.Vector3() // återanvänds varje frame
const playerForward = new THREE.Vector3()
const toObj = new THREE.Vector3()
let aimed = null
let promptText = ''

function updateAim() {
  // 1) precisionssiktet: strålen genom skärmens mitt (som förut)
  aimRay.setFromCamera({ x: 0, y: 0 }, camera)
  aimed = null
  const hits = aimRay.intersectObjects(interactables, true)
  if (hits.length > 0 && hits[0].point.distanceTo(player.position) < INTERACT_RANGE) {
    // strålen träffar en mesh djupt i gruppen – vandra upp till roten
    let obj = hits[0].object
    while (obj && !interactables.includes(obj)) obj = obj.parent
    aimed = (obj && !obj.userData.disabled) ? obj : null // vilande objekt syns inte för siktet
  }

  // 2) närhetsfallback: missar strålen, ta närmaste objektet framför spelaren
  if (!aimed) {
    playerForward.set(0, 0, -1).applyQuaternion(player.quaternion)
    playerForward.y = 0
    playerForward.normalize()

    let best = NEAR_RANGE
    for (const obj of interactables) {
      if (obj.userData.disabled) continue // vilande – väcks av regi
      obj.getWorldPosition(objWorldPos)
      toObj.subVectors(objWorldPos, player.position)
      toObj.y = 0                     // jämför i golvplanet
      const dist = toObj.length()
      if (dist > best) continue       // för långt bort (eller sämre än tidigare fynd)
      toObj.normalize()
      if (toObj.dot(playerForward) < 0.5) continue // mer än ~60° åt sidan
      best = dist                     // nytt närmaste – ribban sänks
      aimed = obj
    }
  }

  if (aimed) {
    const text = aimed.userData.hint ?? aimed.userData.label ?? 'Objekt'
    if (text !== promptText) { // tangenten ritas som en tangent
      promptText = text
      const key = document.createElement('kbd')
      key.textContent = 'I'
      prompt.replaceChildren(key, text)
    }
    prompt.style.display = 'flex'
  } else {
    prompt.style.display = 'none'
  }
}


// ── fokusläget: kameran glider in mot objektet, menyn tar över input ──
let focusMode = null   // objektet i fokus, eller null
let focusBlend = 0     // 0 = spring-arm, 1 = närbild, glider däremellan
const focusCamPos = new THREE.Vector3()
const focusTargetPos = new THREE.Vector3()

function enterFocus(obj) {
  focusMode = obj
  obj.updateWorldMatrix(true, false) // säkra färsk världsmatris
  focusCamPos.copy(obj.userData.focus.cameraLocal)
  obj.localToWorld(focusCamPos)
  focusTargetPos.copy(obj.userData.focus.targetLocal)
  obj.localToWorld(focusTargetPos)
  renderFocusMenu()
  focusMenu.style.display = obj.userData.menuHtml ? 'block' : 'none' // cinematics har ingen meny
  prompt.style.display = 'none'
}

function exitFocus() {
  focusMode = null
  focusMenu.style.display = 'none'
}

const cutscene = { enter: enterFocus, exit: exitFocus, refresh: renderFocusMenu, active: () => !!focusMode } // regi-API till rummen

window.addEventListener('keydown', (event) => {
  if (focusMode) {
    if (focusMode.userData.cinematic) return // låst scen: inga tangenter biter
    if (event.key === 'i' || event.key === 'I' || event.key === 'Escape') {
      exitFocus()
      return
    }
    // objektet får tangenten; konsumerades den ritas menyn om
    const handled = focusMode.userData.onFocusKey?.(event)
    if (handled) {
      event.preventDefault()
      renderFocusMenu()
    }
    return
  }
  if ((event.key === 'i' || event.key === 'I') && aimed) {
    if (aimed.userData.focus) {
      enterFocus(aimed)              // fokusobjekt: zoom + meny
    } else {
      aimed.userData.onInteract?.()  // direktobjekt: utför på stället
    }
  }
})


// input
const clock = new THREE.Clock()
const keys = {}
const noKeys = {} // skickas till spelaren i fokusläget – fryser rörelsen
window.addEventListener('keydown', (event) => { keys[event.key] = true })
window.addEventListener('keyup', (event) => { keys[event.key] = false })

// kamera-config
const cameraOffset = new THREE.Vector3(0, 1.9, 2.8) // bakom + ovanför
const cameraRay = new THREE.Raycaster()
const desiredCameraPos = new THREE.Vector3()
const cameraTarget = new THREE.Vector3()
const finalCamPos = new THREE.Vector3()
const finalLookAt = new THREE.Vector3()

// renderloop
function animate() {
  requestAnimationFrame(animate)

  const delta = clock.getDelta()
  // steget får aldrig bli längre än kollisionsstrålen (0,4 m): hackar bilden
  // till går man hellre lite kortare än rakt igenom väggen
  player.update(Math.min(delta, 1 / 15), (focusMode || player.userData.frozen) ? noKeys : keys, playerColliders)

  for (const hook of frameHooks) hook(player, delta, cutscene)

  if (debug) hud.textContent = `x: ${player.position.x.toFixed(2)}\n`
                + `z: ${player.position.z.toFixed(2)}\n`
                + `rot: ${player.rotation.y.toFixed(2)}`

  // spring-armens önskeläge (som förut)
  desiredCameraPos.copy(cameraOffset)
  player.localToWorld(desiredCameraPos)

  cameraTarget.set(player.position.x, player.position.y + 1.4, player.position.z)

  const toCamera = desiredCameraPos.clone().sub(cameraTarget)
  const desiredDist = toCamera.length()
  toCamera.normalize()
  cameraRay.set(cameraTarget, toCamera)
  const camHits = cameraRay.intersectObjects(colliders, true)

  let camDist = desiredDist
  if (camHits.length > 0 && camHits[0].distance < desiredDist) {
    camDist = camHits[0].distance - 0.15
  }
  camDist = Math.max(camDist, 0.3)

  // blenda mellan spring-arm och närbild med en enda parameter
  const targetBlend = focusMode ? 1 : 0
  focusBlend += (targetBlend - focusBlend) * (1 - Math.exp(-6 * delta))

  finalCamPos.copy(cameraTarget).addScaledVector(toCamera, camDist)
  finalCamPos.lerp(focusCamPos, focusBlend)
  finalLookAt.copy(cameraTarget).lerp(focusTargetPos, focusBlend)

  camera.position.copy(finalCamPos)
  camera.lookAt(finalLookAt)

  // närbild på en pryl: gå ur vägen om kameran hamnar i figurens huvud
  player.visible = !(focusMode && !focusMode.userData.cinematic && camera.position.distanceTo(cameraTarget) < 0.7)

  if (!focusMode) updateAim()

  updateKeyLights(player.position)
  for (const l of lampShadows) {
    if (l.getWorldPosition(lampPos).distanceTo(player.position) < 7) l.shadow.needsUpdate = true
  }
  pipeline.measure(delta)
  // Strömlösa lampor: skruva ner, rita, skruva tillbaka. Då kan rummen
  // fortsätta styra sina egna lampor utan att veta att proppen har gått.
  const dimmed = power.some((p) => p < 1) ? mains.filter((m) => power[m.zone] < 1) : []
  for (const m of dimmed) { m.was = m.on[m.key]; m.on[m.key] = m.was * power[m.zone] }
  pipeline.render(clock.elapsedTime)
  for (const m of dimmed) m.on[m.key] = m.was
}

animate()

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  pipeline.resize()
})