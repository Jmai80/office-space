import * as THREE from 'three'
import { loft, softBox } from './grafik/Geo.js'
import { fabricMat, lacquerMat, metalMat } from './grafik/Ytor.js'

// En led: pivot i origo, kroppsdelen hänger nedåt från den.
function joint(parent, x, y, z) {
  const pivot = new THREE.Group()
  pivot.position.set(x, y, z)
  parent.add(pivot)
  return pivot
}
function part(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

// Kontorsarbetaren. Framåt är −z. Kroppen är loftade tvärsnitt (Geo.js):
// samma höjd och skjortfärg som alltid, men med axlar, leder och skor.
export class Player extends THREE.Group {
  constructor() {
    super()

    const skin  = new THREE.MeshPhysicalMaterial({ color: 0xc99877, roughness: 0.55, sheen: 0.4, sheenColor: 0xff9070, sheenRoughness: 0.5 })
    const shirt = fabricMat(0x5586bd, { side: THREE.DoubleSide })
    const pants = fabricMat(0x3a3f47)
    const hair  = new THREE.MeshStandardMaterial({ color: 0x2c2019, roughness: 0.75 })
    const leather = lacquerMat(0x1d1512, { roughness: 0.5 })
    const dark  = new THREE.MeshStandardMaterial({ color: 0x14100e, roughness: 0.4 })
    const steel = metalMat(0xc8c8c8)

    // ── huvud ──
    const head = joint(this, 0, 1.5, 0)
    part(head, loft([
      [-0.075, 0.045, 0.045, -0.028], [-0.055, 0.062, 0.07, -0.024], [-0.02, 0.075, 0.088, -0.012],
      [0.03, 0.083, 0.099, -0.003], [0.08, 0.084, 0.102, 0.002], [0.125, 0.074, 0.09, 0.005],
      [0.155, 0.052, 0.063, 0.006], [0.17, 0.02, 0.026, 0.006],
    ]), skin, 0, 0.075)
    part(head, loft([ // hår: hätta som går längre ner i nacken än i pannan
      [0.005, 0.062, 0.05, 0.062], [0.045, 0.087, 0.078, 0.034], [0.09, 0.092, 0.1, 0.014],
      [0.13, 0.085, 0.104, 0.004], [0.165, 0.063, 0.078, 0.002], [0.185, 0.026, 0.034, 0.004],
    ]), hair, 0, 0.075)
    part(head, softBox(0.022, 0.045, 0.03, 0.01, 2), skin, 0, 0.1, -0.103)
    for (const sx of [-1, 1]) {
      const ear = part(head, new THREE.SphereGeometry(0.024, 12, 10), skin, sx * 0.086, 0.105, 0.012)
      ear.scale.set(0.4, 1.1, 0.75)
      const eye = part(head, new THREE.SphereGeometry(0.0105, 10, 8), dark, sx * 0.031, 0.122, -0.09)
      eye.scale.z = 0.5
      part(head, softBox(0.034, 0.007, 0.012, 0.003), hair, sx * 0.032, 0.142, -0.093)
    }
    part(head, softBox(0.042, 0.005, 0.01, 0.002), new THREE.MeshStandardMaterial({ color: 0x8d5548, roughness: 0.6 }), 0, 0.056, -0.097)
    part(this, new THREE.CylinderGeometry(0.052, 0.062, 0.12, 18), skin, 0, 1.48, 0.006)

    // ── bål: skjorta instoppad i byxorna ──
    part(this, loft([
      [0.93, 0.158, 0.108, 0, 2.5], [0.98, 0.162, 0.112, 0, 2.5], [1.1, 0.165, 0.112, 0, 2.5],
      [1.24, 0.186, 0.122, 0, 2.6], [1.33, 0.204, 0.118, 0.003, 2.5], [1.385, 0.208, 0.104, 0.006, 2.3],
      [1.425, 0.178, 0.088, 0.008, 2.1], [1.455, 0.118, 0.075, 0.008], [1.485, 0.074, 0.068, 0.006],
    ], 32), shirt)
    const collar = part(this, new THREE.CylinderGeometry(0.062, 0.075, 0.045, 24, 1, true, Math.PI + 0.32, Math.PI * 2 - 0.64), shirt, 0, 1.495, 0.004)
    collar.rotation.x = 0.1
    part(this, loft([ // byxliv
      [0.8, 0.13, 0.1, 0, 2.5], [0.84, 0.165, 0.118, 0, 2.5], [0.9, 0.167, 0.117, 0, 2.5], [0.95, 0.162, 0.113, 0, 2.5],
    ], 32), pants)
    part(this, loft([[0.945, 0.166, 0.117, 0, 2.5], [0.98, 0.166, 0.117, 0, 2.5]], 32), leather)
    part(this, softBox(0.045, 0.036, 0.01, 0.003), steel, 0, 0.962, -0.117)
    // passerkortet: han arbetar ju här
    for (const sx of [-1, 1]) {
      const strap = part(this, softBox(0.011, 0.27, 0.003, 0.001), dark, sx * 0.034, 1.325, -0.121)
      strap.rotation.z = sx * -0.25
      strap.rotation.x = 0.03
    }
    part(this, softBox(0.056, 0.082, 0.004, 0.0015), new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.3 }), 0, 1.165, -0.127)

    // ── armar: axel → armbåge → hand ──
    const makeArm = (sx) => {
      const arm = joint(this, sx * 0.196, 1.372, 0.004)
      part(arm, loft([
        [-0.29, 0.042, 0.045], [-0.2, 0.047, 0.051], [-0.1, 0.053, 0.06], [-0.03, 0.055, 0.064], [0.01, 0.05, 0.06], [0.035, 0.036, 0.046], [0.05, 0.016, 0.022],
      ]), shirt)
      arm.rotation.z = sx * 0.11
      const elbow = joint(arm, 0, -0.27, 0)
      part(elbow, loft([
        [-0.225, 0.031, 0.033], [-0.2, 0.034, 0.036], [-0.1, 0.04, 0.043], [0, 0.044, 0.046], [0.03, 0.036, 0.038],
      ]), shirt)
      part(elbow, loft([[-0.235, 0.034, 0.036], [-0.195, 0.036, 0.038]]), shirt) // manschett
      const hand = part(elbow, loft([
        [-0.17, 0.007, 0.018, -0.012], [-0.13, 0.012, 0.03, -0.008], [-0.08, 0.017, 0.039, -0.003], [-0.03, 0.018, 0.034], [0.01, 0.02, 0.024],
      ], 14), skin, 0, -0.225)
      const thumb = part(hand, new THREE.CapsuleGeometry(0.0095, 0.04, 4, 8), skin, sx * -0.006, -0.058, -0.04)
      thumb.rotation.x = -0.45
      arm.userData.bend = elbow
      return arm
    }
    this.leftArm = makeArm(-1)
    this.rightArm = makeArm(1)

    // ── ben: höft → knä → sko ──
    const makeLeg = (sx) => {
      const leg = joint(this, sx * 0.088, 0.87, 0)
      part(leg, loft([
        [-0.44, 0.056, 0.062], [-0.3, 0.066, 0.073], [-0.12, 0.08, 0.09], [0, 0.082, 0.097], [0.04, 0.06, 0.08],
      ]), pants)
      const knee = joint(leg, 0, -0.42, 0)
      part(knee, loft([
        [-0.4, 0.053, 0.063, 0.004], [-0.36, 0.051, 0.06, 0.004], [-0.2, 0.056, 0.064, 0.008], [-0.06, 0.057, 0.063, 0.002], [0.02, 0.056, 0.062], [0.05, 0.04, 0.045],
      ]), pants)
      part(knee, loft([
        [-0.434, 0.045, 0.128, -0.042, 2.6], [-0.405, 0.046, 0.126, -0.042, 2.6], [-0.38, 0.041, 0.096, -0.018, 2.3], [-0.345, 0.035, 0.044, 0.02],
      ]), leather)
      part(knee, loft([[-0.449, 0.049, 0.134, -0.042, 2.6], [-0.432, 0.049, 0.134, -0.042, 2.6]]), dark)
      leg.userData.bend = knee
      return leg
    }
    this.leftLeg = makeLeg(-1)
    this.rightLeg = makeLeg(1)

    this.moveSpeed = 5
    this.turnSpeed = 2.5
    this.walkTime = 0

    this.raycaster = new THREE.Raycaster()
    this.collisionBuffer = 0.4

    // alla kroppsdelar ska kasta skugga
    // (castShadow gäller per mesh — att sätta det på gruppen gör ingenting)
    this.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = true
    })
  }

isBlocked(direction, colliders) {
  // vinkelrät riktning i golvplanet, så strålarna kan utgå från kroppens kanter
  const perp = new THREE.Vector3(-direction.z, 0, direction.x)
  const halfWidth = 0.35
  const offsets = [-halfWidth, 0, halfWidth]

  // tre känselhöjder: knä (0.35) för låga möbler och stolssitsar,
  // skivband (0.75) för bords-/skrivbordsskivor (0.72–0.9),
  // bröst (1.0) för väggar och allt högt
  const heights = [0.35, 0.75, 1.0]

  for (const height of heights) {
    for (const offset of offsets) {
      const origin = this.position.clone()
      origin.y = height
      origin.addScaledVector(perp, offset)
      this.raycaster.set(origin, direction)
      const hits = this.raycaster.intersectObjects(colliders, true)
      if (hits.length > 0 && hits[0].distance < this.collisionBuffer) {
        return true
      }
    }
  }
  return false
}

update(delta, keys, colliders) {
  // svängning
  if (keys['ArrowLeft'])  this.rotation.y += this.turnSpeed * delta
  if (keys['ArrowRight']) this.rotation.y -= this.turnSpeed * delta

  // tänkt förflyttning i världskoordinater
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.quaternion)
  forward.y = 0
  forward.normalize()

  const move = new THREE.Vector3()
  if (keys['ArrowUp'])   move.add(forward)
  if (keys['ArrowDown']) move.sub(forward)

  let moved = false
  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(this.moveSpeed * delta)

    // testa X- och Z-axeln var för sig → glid längs väggar
    if (Math.abs(move.x) > 1e-4 &&
        !this.isBlocked(new THREE.Vector3(Math.sign(move.x), 0, 0), colliders)) {
      this.position.x += move.x
      moved = true
    }
    if (Math.abs(move.z) > 1e-4 &&
        !this.isBlocked(new THREE.Vector3(0, 0, Math.sign(move.z)), colliders)) {
      this.position.z += move.z
      moved = true
    }
  }

  // gång-animation: samma pendel som förut, plus knän och armbågar.
  // Knäet böjs bara när benet är på väg FRAMÅT – det är skillnaden på
  // att gå och att vagga.
  const pose = (limb, angle, bend) => {
    const k = Math.min(1, delta * 14)
    limb.rotation.x += (angle - limb.rotation.x) * k
    limb.userData.bend.rotation.x += (bend - limb.userData.bend.rotation.x) * k
  }
  if (moved) this.walkTime += delta * 8
  const s = moved ? Math.sin(this.walkTime) : 0
  const c = moved ? Math.cos(this.walkTime) : 0
  pose(this.leftLeg, s * 0.5, moved ? -0.12 - Math.max(0, c) * 0.85 : 0)
  pose(this.rightLeg, -s * 0.5, moved ? -0.12 - Math.max(0, -c) * 0.85 : 0)
  pose(this.leftArm, -s * 0.42, moved ? 0.4 : 0.12)
  pose(this.rightArm, s * 0.42, moved ? 0.4 : 0.12)
}
}
