import * as THREE from 'three'
import { createSurveillanceCamera } from './Appliance.js'
import { createBulletinBoard } from './Board.js'
import { createPostIt } from './Spretigheter.js'
import { createLurker, quantizedProgress } from './Lurker.js'

// Korridoren. OBS: origo = VÄRLDENS origo (placeras 0,0,0 i main.js),
// eftersom korridorens väggar redan ligger i världskoordinater.
export function createCorridor() {
  const corridor = new THREE.Group()

  // kamera på norra gaveln i östra benet, blickar söderut längs korridoren
  const camera = createSurveillanceCamera()
  camera.position.set(7, 2.55, -7.89) // väggen vänd mot +z → ingen rotation
  corridor.add(camera)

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
  walker.lookAt(GLIMPSE_TO.x, 0, GLIMPSE_TO.z) // vänd i färdriktningen
  walker.visible = false
  corridor.add(walker)
  let glimpseStart = 0

  corridor.userData.onFrame = (player) => {
    if (glimpse === 'done') return

    if (glimpse === 'armed') {
      const p = player.position
      const inZone = p.x < -5.5 && p.z > -8 && p.z < -4.5 // NV-hörnet/norra västbenet
      if (!inZone) return
      // en skymt ingen såg är förbrukad skräck: avfyra BARA när
      // spelarens blick pekar mot gestalten (dot > 0.6 ≈ ±53°)
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(player.quaternion)
      const toWalker = walker.position.clone().sub(p).setY(0).normalize()
      if (forward.dot(toWalker) < 0.6) return
      glimpse = 'playing'
      glimpseStart = performance.now() / 1000
      walker.visible = true
    }

    if (glimpse === 'playing') {
      const t = (performance.now() / 1000 - glimpseStart) / 1.8
      walker.position.lerpVectors(GLIMPSE_FROM, GLIMPSE_TO, quantizedProgress(t, 4))
      walker.rotation.z = Math.sin(performance.now() / 1000 * 1.1) * 0.045 // vaggningen
      if (t >= 1.15) { // ett kort andetag i öppningen – sedan borta, för alltid
        walker.removeFromParent()
        glimpse = 'done'
      }
    }
  }

  return corridor
}