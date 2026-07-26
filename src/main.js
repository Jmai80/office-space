import './style.css'
import * as THREE from 'three'
import { Player } from './Player.js'
import { createFloorplan } from './Floorplan.js'
import { floorMaterial } from './Textures.js'
import { createNorthRoom } from './NorthRoom.js'
import { createSouthRoom } from './SouthRoom.js'
import { createEastRoom } from './EastRoom.js'
import { createWestRoom } from './WestRoom.js'
import { createCenterRoom } from './CenterRoom.js'
import { createCorridor } from './Corridor.js'

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x1e1e24)

// kamera
const camera = new THREE.PerspectiveCamera(
  75, window.innerWidth / window.innerHeight, 0.1, 1000
)

// spelarens "öron" – allt positionsljud i världen relaterar till denna.
// Måste skapas före rooms-listan, som skickar in den i rummen som behöver den.
const audioListener = new THREE.AudioListener()
camera.add(audioListener)

// ── rumstonen: kontorets ventilation, alltid på ──
// Global THREE.Audio (inte positionell) – tonen ÄR rummet, den kommer
// inte från en punkt. Loopar sömlöst; volymen är vår framtida duckningsratt.
const ambience = new THREE.Audio(audioListener)
new THREE.AudioLoader().load('/audio/kontorston.wav', (buffer) => {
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
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(window.devicePixelRatio)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap // mjukare skuggkanter
document.body.appendChild(renderer.domElement)

// golvet
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorMaterial())
floor.receiveShadow = true
floor.rotation.x = -Math.PI / 2
scene.add(floor)

// väggar, korridor, dörrar
const floorplan = createFloorplan(3)
scene.add(floorplan)

// rummen – var och en byggd kring sin egen mitt, placerad på sin plats i världen
const rooms = [
  [createNorthRoom(audioListener),   0, -14],
  [createSouthRoom(audioListener),   0,  14],
  [createEastRoom(audioListener), 14, 0],
  [createWestRoom(audioListener),  -14,   0],
  [createCenterRoom(),  0,   0],
  [createCorridor(audioListener),    0, 0],
]

for (const [room, x, z] of rooms) {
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



// allt som spelaren kan interagera med
const interactables = []
for (const [room] of rooms) {
  if (room.userData.interactables) interactables.push(...room.userData.interactables)
}

// ljuset
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 1)
directionalLight.position.set(5, 10, 7)
scene.add(directionalLight)

// ── debug-HUD: spelarens position ──
const hud = document.createElement('div')
hud.style.cssText = `
  position: fixed; top: 10px; left: 10px; z-index: 10;
  font: 13px/1.5 monospace; color: #9fe8a0;
  background: rgba(0, 0, 0, 0.55); padding: 6px 10px;
  border-radius: 6px; pointer-events: none; white-space: pre;
`
document.body.appendChild(hud)

// ── interaktionsprompt (DOM-världen, som HUD:en) ──
const prompt = document.createElement('div')
prompt.style.cssText = `
  position: fixed; bottom: 14%; left: 50%; transform: translateX(-50%);
  font: 15px monospace; color: #fff; background: rgba(0, 0, 0, 0.6);
  padding: 8px 14px; border-radius: 8px; pointer-events: none;
  display: none; white-space: pre;
`
document.body.appendChild(prompt)

// ── fokusmenyn: generisk ruta – varje fokusobjekt ritar sitt eget innehåll ──
const focusMenu = document.createElement('div')
focusMenu.style.cssText = `
  position: fixed; bottom: 16%; left: 50%; transform: translateX(-50%);
  font: 20px/1.7 monospace; color: #ddd; background: rgba(10, 10, 14, 0.75);
  padding: 14px 26px; border-radius: 10px; pointer-events: none;
  display: none; text-align: left; min-width: 220px;
`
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
    prompt.textContent = aimed.userData.hint
      ?? `${aimed.userData.label ?? 'Objekt'} – tryck I för att använda`
    prompt.style.display = 'block'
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

const cutscene = { enter: enterFocus, exit: exitFocus } // regi-API till rummen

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
  player.update(delta, (focusMode || player.userData.frozen) ? noKeys : keys, playerColliders)

  for (const hook of frameHooks) hook(player, delta, cutscene)

  hud.textContent = `x: ${player.position.x.toFixed(2)}\n`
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

  if (!focusMode) updateAim()

  renderer.render(scene, camera)
}

animate()

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})