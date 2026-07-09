import * as THREE from 'three'
import { createSurveillanceCamera } from './Appliance.js'
import { createBulletinBoard } from './Board.js'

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

  return corridor
}