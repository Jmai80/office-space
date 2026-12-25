import * as THREE from 'three'
import { fabricMat, metalMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

// Kontorsstol → chefsstol via parametrar.
// Hög rygg + armstöd = chefsstol; standard = vanlig kontorsstol.
// Byggs kring sin egen mitt, golvet vid y=0, framsidan mot +z.
export function createOfficeChair({
  seatHeight = 0.48,
  backHeight = 0.55,   // höj för chefsstol
  armrests   = true,
  color      = 0x2e3338,
} = {}) {
  const chair = new THREE.Group()

  const seatMat = fabricMat(color) // stoppning
  const darkMat = new THREE.MeshStandardMaterial({          // bas, gaslift, hjul
    color: 0x1c1c1c, metalness: 0.3, roughness: 0.6,
  })

  // ── stjärnfoten: fem ekrar + hjul, jämnt runt en cirkel ──
  const spokeCount = 5
  const reach = 0.3        // hur långt ut ekrarna når
  const hubY  = 0.05
  const casterR = 0.035

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12), darkMat)
  hub.position.y = hubY
  chair.add(hub)

  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2
    const dx = Math.sin(angle)   // riktning på golvet
    const dz = Math.cos(angle)

    const spoke = new THREE.Mesh(softBox(0.05, 0.04, reach), darkMat)
    spoke.position.set(dx * reach / 2, hubY, dz * reach / 2) // halvvägs ut
    spoke.rotation.y = angle                                 // peka utåt
    chair.add(spoke)

    const caster = new THREE.Mesh(new THREE.SphereGeometry(casterR, 10, 10), darkMat)
    caster.position.set(dx * reach, casterR, dz * reach)     // vid ekerns ände
    chair.add(caster)
  }

  // ── gaslift: pelare från foten upp till sitsen ──
  const seatT = 0.1
  const seatBottom = seatHeight - seatT
  const liftH = seatBottom - hubY
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, liftH, 18), metalMat(0xb4b6ba, { roughness: 0.25 }))
  lift.position.y = hubY + liftH / 2
  chair.add(lift)

  // ── sits ──
  const seat = new THREE.Mesh(softBox(0.5, seatT, 0.5, 0.045, 5), seatMat)
  seat.position.y = seatHeight - seatT / 2 // ovansidan hamnar på seatHeight
  chair.add(seat)

  // ── rygg (höjden är chefsstolens viktigaste ratt) ──
  const back = new THREE.Mesh(softBox(0.47, backHeight, 0.075, 0.036, 5), seatMat)
  back.position.set(0, seatHeight + backHeight / 2 + 0.04, -0.255)
  back.rotation.x = -0.09
  chair.add(back)
  // ryggbåge: stålband från sitsens undersida upp bakom dynan
  const spine = new THREE.Mesh(softBox(0.07, backHeight * 0.75, 0.014, 0.005, 2), darkMat)
  spine.position.set(0, seatHeight + backHeight * 0.3, -0.297)
  spine.rotation.x = -0.09
  chair.add(spine)

  // ── armstöd (valfria) ──
  if (armrests) {
    for (const side of [-1, 1]) {
      const support = new THREE.Mesh(softBox(0.04, 0.22, 0.04), darkMat)
      support.position.set(side * 0.29, seatHeight + 0.11, 0.05)
      chair.add(support)

      const pad = new THREE.Mesh(softBox(0.075, 0.034, 0.3, 0.016, 4), darkMat)
      pad.position.set(side * 0.29, seatHeight + 0.22, 0)
      chair.add(pad)
    }
  }

  // skuggor (du har dem påslagna)
  chair.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })

  return chair
}