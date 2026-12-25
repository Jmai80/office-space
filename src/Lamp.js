import * as THREE from 'three'
import { metalMat, fabricMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

export function createLamp({ height = 1.75, color = 0x3b2a1a, intensity = 12 } = {}) {
  const lamp = new THREE.Group()
  const frameMat = metalMat(color, { metalness: 0.7 })

  const baseH  = 0.04
  const shadeH = 0.22
  const bulbR  = 0.07

  const shadeBottom = height - shadeH
  const bulbY       = shadeBottom + 0.04
  const stemBottom  = baseH
  const stemTop     = bulbY
  const stemH       = stemTop - stemBottom

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, baseH, 40), frameMat)
  base.position.y = baseH / 2
  lamp.add(base)

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, stemH, 16), frameMat)
  stem.position.y = stemBottom + stemH / 2
  lamp.add(stem)

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(bulbR, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: new THREE.Color(0xffd9a0).multiplyScalar(5), emissiveIntensity: 1 })
  )
  bulb.position.y = bulbY
  lamp.add(bulb)

  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.20, shadeH, 40, 1, true),
    // tygskärm: ljuset lyser IGENOM väven, därför glöder den lite själv
    fabricMat(0xb79a72, { side: THREE.DoubleSide, emissive: 0xffa95c })
  )
  shade.onBeforeRender = () => { // släcks glödtråden slocknar skärmen
    shade.material.emissiveIntensity = bulb.material.emissiveIntensity * 0.42
  }
  shade.position.y = shadeBottom + shadeH / 2
  lamp.add(shade)

  // SpotLight: en ljuskon som pekar rakt ner, och som kastar skugga
  // (color, intensity, distance, angle, penumbra, decay)
  const light = new THREE.SpotLight(0xffe0b0, intensity, 6, Math.PI / 4, 0.4, 2)
  light.position.y = bulbY
  light.target.position.y = 0      // riktas mot golvet → lyser nedåt
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024) // skärpa på skuggan
  light.shadow.bias = -0.0005          // motar bort "skugg-akne" (flimrande ränder)
  light.shadow.normalBias = 0.05       // och dess kusin: flimret på ytor i skuggkartans utkant
  lamp.add(light)
  lamp.add(light.target)           // målet måste också ligga i scenen

  // userData-kontraktet: exponera det rummet behöver kunna styra.
  // light = själva ljuskällan, bulb = den glödande sfären (så att
  // "glödtråden" kan slockna visuellt när ljuset släcks).
  lamp.userData = { light, bulb }

  return lamp
}

// ─────────────────────────────────────────────────────────────
// Vägglampett. VÄGGOBJEKT: origo i baksidans mitt, växer ut i +z.
// Skärmen är en öppen halvöppen kon; ljuset är skugglöst (billigt).
// ─────────────────────────────────────────────────────────────
export function createWallLamp({ color = 0x2b2b30, intensity = 5 } = {}) {
  const lamp = new THREE.Group()
  const metal = metalMat(color)

  const plate = new THREE.Mesh(softBox(0.1, 0.16, 0.02), metal)
  plate.position.z = 0.01
  lamp.add(plate)

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8), metal)
  arm.rotation.x = Math.PI / 2
  arm.position.z = 0.09
  lamp.add(arm)

  // skärm: öppen kon (openEnded) med mynningen nedåt
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.08, 0.1, 32, 1, true),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide })
  )
  shade.position.set(0, -0.02, 0.17)
  lamp.add(shade)

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 20, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfff6e0, emissive: new THREE.Color(0xffe0a8).multiplyScalar(5), emissiveIntensity: 1 })
  )
  bulb.position.set(0, -0.05, 0.17)
  lamp.add(bulb)

  // riktigt ljus – men UTAN skuggor (ljusbudget-regeln)
  const light = new THREE.SpotLight(0xffe9c8, intensity, 5, Math.PI / 3, 0.6, 1.5)
  light.position.set(0, -0.04, 0.17)
  light.castShadow = false
  lamp.add(light)
  const target = new THREE.Object3D()
  target.position.set(0, -1.5, 0.5) // nedåt och lätt ut från väggen (mot handfatet)
  lamp.add(target)
  light.target = target

  lamp.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })

  // userData-kontraktet: exponera det rummet behöver kunna styra.
  // light = själva ljuskällan, bulb = den glödande sfären (så att
  // "glödtråden" kan slockna visuellt när ljuset släcks).
  lamp.userData = { light, bulb }

  return lamp
}