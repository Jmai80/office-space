import * as THREE from 'three'
import { glassMat as makeGlass, metalMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

// Glasvägg/partition. Byggs längs sin lokala X-axel, centrerad i
// origo, golvet vid y=0. Rotera vid placering om den ska löpa annan väg.
// doorWidth: 0 ger en HEL vägg utan dörr.
// Dörren är INTERAKTIV (Door.js-mönstret): rummet registrerar
// wall.userData.door som interactable.
export function createGlassWall({
  width      = 4,
  height     = 3,
  doorWidth  = 1.4,
  frameColor = 0x2b2b2b,
  ajar       = -0.5, // startvinkel; 0 = stängd
} = {}) {
  const wall = new THREE.Group()

  const frameMat = metalMat(frameColor)

  const glassMat = makeGlass()

  const t     = 0.06   // ramens djup (z-tjocklek)
  const railH = 0.06   // höjd på golv-/taklist
  const postW = 0.06   // bredd på lodposter
  const doorH = 2.2
  const halfW = width / 2
  const halfD = doorWidth / 2

  const addBox = (w, h, x, y) => {
    const m = new THREE.Mesh(softBox(w, h, t), frameMat)
    m.position.set(x, y, 0)
    wall.add(m)
  }
  const addGlass = (w, h, x, y) => {
    const m = new THREE.Mesh(softBox(w, h, 0.012), glassMat)
    m.position.set(x, y, 0)
    wall.add(m)
  }
  const addPost = (x) => addBox(postW, height, x, height / 2)

  // golv- och taklist över hela bredden + ändposter
  addBox(width, railH, 0, railH / 2)
  addBox(width, railH, 0, height - railH / 2)
  addPost(-halfW); addPost(halfW)

  // glaspartier indelade i rutor (~1,6 m)
  const glassBottom = railH
  const panelH = height - 2 * railH

  const fillSection = (from, to) => {
    const span = to - from
    const panels = Math.max(1, Math.round(span / 1.6))
    const panelW = span / panels
    for (let i = 0; i < panels; i++) {
      const x = from + panelW * (i + 0.5)
      addGlass(panelW - postW, panelH, x, glassBottom + panelH / 2)
      if (i > 0) addPost(from + panelW * i)
    }
  }

  if (doorWidth > 0) {
    // dörrposter, glas på var sida, transom och dörrblad
    addPost(-halfD); addPost(halfD)
    fillSection(-halfW, -halfD)
    fillSection(halfD, halfW)

    const transomH = (height - railH) - doorH
    if (transomH > 0) addGlass(doorWidth, transomH, 0, doorH + transomH / 2)
    addBox(doorWidth, railH, 0, doorH)

    const hinge = new THREE.Group()
    hinge.position.set(-halfD + postW / 2, 0, 0)
    wall.add(hinge)

    const leafW = doorWidth - postW
    const leaf = new THREE.Mesh(softBox(leafW, doorH - 0.04, 0.02), glassMat)
    leaf.position.set(leafW / 2, (doorH - 0.04) / 2, 0)
    hinge.add(leaf)

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), frameMat
    )
    handle.position.set(leafW - 0.08, doorH / 2, 0.04)
    hinge.add(handle)
    // gångjärnsbeslag upptill och nedtill håller glaset
    for (const y of [0.05, doorH - 0.09]) {
      const rail = new THREE.Mesh(softBox(leafW, 0.07, 0.03), frameMat)
      rail.position.set(leafW / 2, y, 0)
      hinge.add(rail)
    }

    // ── interaktion: Door.js-mönstret rakt av ──
    // Kontraktet sitter på HINGEN, inte väggen: rummet registrerar
    // wall.userData.door → prompt bara när man siktar på själva dörren.
    const OPEN_ANGLE = -1.9
    let targetAngle = ajar
    hinge.rotation.y = ajar

    hinge.userData = {
      isOpen: ajar !== 0,
      onInteract: () => {
        hinge.userData.isOpen = !hinge.userData.isOpen
        targetAngle = hinge.userData.isOpen ? OPEN_ANGLE : 0
        hinge.userData.label = hinge.userData.isOpen ? 'Stäng glasdörren' : 'Öppna glasdörren'
      },
    }
    hinge.userData.label = hinge.userData.isOpen ? 'Stäng glasdörren' : 'Öppna glasdörren'

    // dämpad rörelse mot målet (samma formel som Door.js/kamerazoomen)
    leaf.onBeforeRender = () => {
      const diff = targetAngle - hinge.rotation.y
      if (Math.abs(diff) > 0.0005) {
        hinge.rotation.y += diff * 0.1
      }
    }

    wall.userData.door = hinge
  } else {
    // ingen dörr: fyll hela spannet med glasrutor
    fillSection(-halfW, halfW)
  }

  return wall
}