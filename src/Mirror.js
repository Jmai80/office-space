import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// Väggspegel med ram. Board-konventionen: byggs i XY-planet, ytan mot +z,
// baksidan vid origo. width/height = YTTERMÅTT inklusive ram.
export function createMirror({
  width = 0.7,
  height = 0.9,
  frameColor = 0x3a3a3a,
  frame = true, // false = naken glasyta (gamla utseendet)
} = {}) {
  const mirror = new THREE.Group()
  const frameT = 0.05 // ramens bredd

  const glassW = frame ? width - frameT * 2 : width
  const glassH = frame ? height - frameT * 2 : height

  const reflector = new Reflector(new THREE.PlaneGeometry(glassW, glassH), {
    color: 0x8a929c,
    textureWidth: 1024,
    textureHeight: 1024,
  })
  reflector.position.z = 0.022 // strax framför ramens framsida
  mirror.add(reflector)

  if (frame) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: frameColor, metalness: 0.3, roughness: 0.5,
    })
    const backing = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.04), frameMat)
    backing.castShadow = true
    mirror.add(backing)
  }

  return mirror
}