import * as THREE from 'three'
import { metalMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'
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
    color: 0xb4bcbe,
    textureWidth: 1024,
    textureHeight: 1024,
  })
  reflector.position.z = 0.022 // strax framför ramens framsida
  mirror.add(reflector)

  // En spegel ritar hela huset en gång till. På långt håll (eller genom
  // tre väggar) är det bortkastat – då får glaset behålla sin senaste bild.
  const reflect = reflector.onBeforeRender
  const here = new THREE.Vector3()
  reflector.onBeforeRender = function (renderer, scene, camera) {
    if (here.setFromMatrixPosition(reflector.matrixWorld).distanceTo(camera.position) < 16) {
      reflect.call(this, renderer, scene, camera)
    }
  }

  if (frame) {
    const frameMat = metalMat(frameColor)
    const backing = new THREE.Mesh(softBox(width, height, 0.04), frameMat)
    backing.castShadow = true
    mirror.add(backing)
  }

  return mirror
}