import * as THREE from 'three'
import { meterBox } from './grafik/Geo.js'
import { plasterMat } from './grafik/Ytor.js'

// Innervägg. Byggs längs sin lokala X-axel, centrerad i origo, golv y=0.
// doorWidth: 0 ger en hel vägg. doorOffset flyttar öppningen längs väggen.
export function createInnerWall({
  length = 4, height = 3, thickness = 0.15,
  doorWidth = 0.9, doorHeight = 2.1, doorOffset = 0,
  color = 0xdedbd2,
} = {}) {
  const wall = new THREE.Group()
  const mat = plasterMat(color)

  const addSegment = (w, h, x, y) => {
    const m = new THREE.Mesh(meterBox(w, h, thickness), mat)
    m.position.set(x, y, 0)
    wall.add(m)
  }

  if (doorWidth > 0) {
    const doorL = doorOffset - doorWidth / 2 // öppningens vänsterkant
    const doorR = doorOffset + doorWidth / 2

    const leftW = doorL - (-length / 2)
    if (leftW > 0.01) addSegment(leftW, height, -length / 2 + leftW / 2, height / 2)

    const rightW = length / 2 - doorR
    if (rightW > 0.01) addSegment(rightW, height, doorR + rightW / 2, height / 2)

    // överstycke (lintel) som fyller från dörrhöjd upp till tak
    const lintelH = height - doorHeight
    if (lintelH > 0.01) addSegment(doorWidth, lintelH, doorOffset, doorHeight + lintelH / 2)
  } else {
    addSegment(length, height, 0, height / 2)
  }

  // WallBuilder-lärdomen, inbyggd från start
  wall.traverse((obj) => {
    if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true }
  })
  return wall
}