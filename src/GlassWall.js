import * as THREE from 'three'

// Glasvägg/partition med dörr. Byggs längs sin lokala X-axel, centrerad i
// origo, golvet vid y=0. Rotera vid placering om den ska löpa annan väg.
export function createGlassWall({
  width      = 4,
  height     = 3,
  doorWidth  = 1.4,
  frameColor = 0x2b2b2b,
} = {}) {
  const wall = new THREE.Group()

  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor, metalness: 0.3, roughness: 0.6,
  })

  // ── det nya: ett genomskinligt material ──
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad4e5,
    transparent: true,   // slå på genomskinlighet
    opacity: 0.22,       // 0 = osynlig, 1 = helt ogenomskinlig
    roughness: 0.05,
    metalness: 0,
    side: THREE.DoubleSide,
    depthWrite: false,   // låt det som står bakom rita igenom korrekt
  })

  const t     = 0.06   // ramens djup (z-tjocklek)
  const railH = 0.06   // höjd på golv-/taklist
  const postW = 0.06   // bredd på lodposter
  const doorH = 2.2
  const halfW = width / 2
  const halfD = doorWidth / 2

  // hjälpare så vi slipper upprepa oss
  const addBox = (w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), frameMat)
    m.position.set(x, y, 0)
    wall.add(m)
  }
  const addGlass = (w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), glassMat)
    m.position.set(x, y, 0)
    wall.add(m)
  }
  const addPost = (x) => addBox(postW, height, x, height / 2)

  // golv- och taklist över hela bredden
  addBox(width, railH, 0, railH / 2)
  addBox(width, railH, 0, height - railH / 2)

  // ändposter + dörrposter
  addPost(-halfW); addPost(halfW)
  addPost(-halfD); addPost(halfD)

  // glaspartier till vänster och höger om dörren, indelade i rutor (~1,6 m)
  const glassBottom = railH
  const panelH = height - 2 * railH

  const fillSection = (from, to) => {
    const span = to - from
    const panels = Math.max(1, Math.round(span / 1.6))
    const panelW = span / panels
    for (let i = 0; i < panels; i++) {
      const x = from + panelW * (i + 0.5)
      addGlass(panelW - postW, panelH, x, glassBottom + panelH / 2)
      if (i > 0) addPost(from + panelW * i) // mullion mellan rutorna
    }
  }
  fillSection(-halfW, -halfD)
  fillSection(halfD, halfW)

  // glas ovanför dörren (transom) + en list, precis som ett överstycke
  const transomH = (height - railH) - doorH
  if (transomH > 0) addGlass(doorWidth, transomH, 0, doorH + transomH / 2)
  addBox(doorWidth, railH, 0, doorH)

  // ── glasdörr på ett gångjärn, lätt öppen (samma trick som laptopen) ──
  const hinge = new THREE.Group()
  hinge.position.set(-halfD + postW / 2, 0, 0)
  wall.add(hinge)

  const leafW = doorWidth - postW
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, doorH - 0.04, 0.02), glassMat)
  leaf.position.set(leafW / 2, (doorH - 0.04) / 2, 0) // gångjärnskanten i origo
  hinge.add(leaf)

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), frameMat
  )
  handle.position.set(leafW - 0.08, doorH / 2, 0.04)
  hinge.add(handle)

  hinge.rotation.y = -0.5 // öppna dörren en aning

  return wall
}