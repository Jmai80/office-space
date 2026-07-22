import * as THREE from 'three'
import { createSurveillanceCamera } from './Appliance.js'
import { createBulletinBoard } from './Board.js'
import { createPostIt } from './Spretigheter.js'
import { createLurker, quantizedProgress } from './Lurker.js'

// Korridoren. OBS: origo = VÄRLDENS origo (placeras 0,0,0 i main.js),
// eftersom korridorens väggar redan ligger i världskoordinater.
export function createCorridor(audioListener) {
  const corridor = new THREE.Group()

  // kamera på norra gaveln i östra benet, blickar söderut längs korridoren
  const camera = createSurveillanceCamera()
  camera.position.set(7, 2.55, -7.89) // väggen vänd mot +z → ingen rotation
  corridor.add(camera)
  // väcks utifrån vid CCTV-sekvensens slut – korridoren erbjuder,
  // main.js knyter (samma mönster som armGlimpse)
  let camAwake = false
  let camYaw = 0 // servots nuvarande vridning – dämpningen behöver ett minne
  corridor.userData.awakenCamera = () => { camAwake = true; camera.userData.awake = true }

  // anslagstavla på mittenrummets yttervägg, östra benet – nära spelarstarten
  const board = createBulletinBoard()
  board.position.set(6.11, 1.45, 2.5)
  board.rotation.y = Math.PI / 2 // vänd ut i korridoren (+x)
  corridor.add(board)

  // post-it på tavlan – planterar "1984" redan vid spawn.
  // Rosa, inte gul: två identiska lappar hade sett ut som en bugg.
  const note1984 = createPostIt({ text: 'VARFÖR\n1984?', color: '#f2b8c6' })
  board.add(note1984)
  note1984.position.set(-0.25, 0.12, 0.03)

  // ── skymten: engångsuppträdande i västra benet, armeras utifrån ──
  let glimpse = 'waiting' // 'waiting' | 'armed' | 'playing' | 'done'
  corridor.userData.armGlimpse = () => { if (glimpse === 'waiting') glimpse = 'armed' }

  const walker = createLurker()
  const GLIMPSE_FROM = new THREE.Vector3(-6.6, 0, 2.4)
  const GLIMPSE_TO   = new THREE.Vector3(-7.6, 0, 0.2) // in i västra rumsöppningen
  walker.position.copy(GLIMPSE_FROM)
  // vänd i färdriktningen – yaw:en räknas SJÄLV, inte via lookAt: lookAt
  // lagrar vridningar > 90° som Euler (π, rest, π), och spelgrenens
  // rotation.z-skrivning river då sönder trippeln och välter figuren
  // upp och ner i golvet. (Fotavtrycksbuggen – dyrt lärd.)
  const walkDir = GLIMPSE_TO.clone().sub(GLIMPSE_FROM)
  walker.rotation.set(0, Math.atan2(walkDir.x, walkDir.z), 0)
  walker.visible = false
  corridor.add(walker)
  let glimpseStart = 0
  // hasandet: förladdas som buildup.wav – synkkritiskt ljud får inte vänta på nätet
  const hasSound = new THREE.Audio(audioListener)
  new THREE.AudioLoader().load('/audio/hasande.wav', (b) => {
    hasSound.setBuffer(b)
    hasSound.setVolume(0.7)
  })
  let gazeHeld = 0 // hur länge blicken vilat rätt – skymten kräver en landad blick

  // kallt lysrör i västra rumsöppningen, alltid på, alltid lite sjukt:
  // gestalten ska läsas som SILUETT mot ljus – svart mot svart är ingen skymt
  const doorGlow = new THREE.PointLight(0xcfe0ea, 2.4, 9) // starkare, längre räckvidd: hela fonden
  doorGlow.position.set(-7.5, 2.6, 3.2)
  corridor.add(doorGlow)

  corridor.userData.onFrame = (player, delta) => {
    // lysrörsflimret: jämnt sjukligt darr + enstaka djupa dippar
    doorGlow.intensity = 1.0 + Math.random() * 0.25 - (Math.random() < 0.03 ? 0.8 : 0)

    // ── kameran följer: dämpat servo, aldrig in i egen vägg ──
    // (FÖRE glimpse-returnerna – annars dör blicken när skymten är klar)
    if (camAwake) {
      const d = player.position.clone().sub(camera.position) // korridoren står i världsorigo → lokalt = världen
      const targetYaw = THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -1.15, 1.15)
      camYaw = THREE.MathUtils.damp(camYaw, targetYaw, 2.2, delta)
      camera.userData.pivot.rotation.set(camera.userData.tilt, camYaw, 0) // HELA rotationen, varje frame
    }

    if (glimpse === 'done') return

    if (glimpse === 'armed') {
      const p = player.position
      const inZone = p.x < -5.5 && p.z > -8 && p.z < -4.5 // NV-hörnet/norra västbenet
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion)
      const toWalker = walker.position.clone().sub(p).setY(0).normalize()
      const looking = inZone && forward.dot(toWalker) >= 0.6
      if (!looking) { gazeHeld = 0; return }
      gazeHeld += delta
      if (gazeHeld < 0.4) return // blicken måste LANDA – annars spelar vi för ingen
      glimpse = 'playing'
      glimpseStart = performance.now() / 1000
      walker.visible = true
      player.userData.frozen = true // fötterna lyder inte – blicken är fri
      if (hasSound.buffer) hasSound.play()
    }

    if (glimpse === 'playing') {
      const t = (performance.now() / 1000 - glimpseStart) / 3.2 // långsammare: hinnas ses
      walker.position.lerpVectors(GLIMPSE_FROM, GLIMPSE_TO, quantizedProgress(t, 6))
      walker.rotation.z = Math.sin(performance.now() / 1000 * 1.1) * 0.045 // vaggningen
      if (t >= 1.1) { // ett andetag i ljuset – sedan borta, för alltid
        walker.removeFromParent()
        player.userData.frozen = false // fötterna släpps i samma stund som den är borta
        glimpse = 'done'
        corridor.userData.onGlimpseDone?.() // main.js kan haka regi på ögonblicket
      }
    }
  }

  return corridor
}