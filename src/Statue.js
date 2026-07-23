import * as THREE from 'three'

// ── delad hjälpare: sockel (podium) i sten eller trä ──
function makePedestal({ width = 0.25, height = 0.4, depth = 0.25, type = 'stone', color } = {}) {
  const group = new THREE.Group()
  
  // Bestäm standardfärger och materialegenskaper baserat på typ
  let finalColor = color
  let roughness = 0.5
  let metalness = 0.0

  if (!finalColor) {
    if (type === 'wood') {
      finalColor = 0x5c4033 // Mörkbrun mahogny/valnöt
      roughness = 0.6
    } else {
      finalColor = 0x6e7478 // Klassisk grå huggen sten
      roughness = 0.9
    }
  }

  const pedestalMat = new THREE.MeshStandardMaterial({ 
    color: finalColor, 
    roughness: roughness,
    metalness: metalness
  })

  // Huvudblock (foten)
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), pedestalMat)
  base.position.y = height / 2
  group.add(base)

  // En liten dekorativ platta i botten för extra detaljrikedom
  const trimBottom = new THREE.Mesh(new THREE.BoxGeometry(width * 1.12, height * 0.08, depth * 1.12), pedestalMat)
  trimBottom.position.y = (height * 0.08) / 2
  group.add(trimBottom)

  // En liten dekorativ platta i toppen som statyn står på
  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(width * 1.06, height * 0.05, depth * 1.06), pedestalMat)
  trimTop.position.y = height - (height * 0.05) / 2
  group.add(trimTop)

  group.userData.surfaceY = height // "kontrakt": här uppe börjar statyn
  return group
}

function shadowify(group) {
  group.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })
  return group
}

// ── marmorbyst: klassisk skulptur uppbyggd av primitiva former ──
export function createStatue({
  height = 0.85,          // Totalhöjd inklusive sockel
  pedestalType = 'stone', // 'stone' eller 'wood'
  pedestalColor = null,   // Överskriver standardfärg om satt
  marbleColor = 0xf0eedf, // Antikvit/krämig marmor
} = {}) {
  const statue = new THREE.Group()
  
  // Vi baserar skalan på en tänkt standardhöjd
  const s = height / 0.85 

  // 1. Skapa och lägg till sockeln
  const pedHeight = 0.35 * s
  const pedestal = makePedestal({
    width: 0.22 * s,
    height: pedHeight,
    depth: 0.22 * s,
    type: pedestalType,
    color: pedestalColor
  })
  statue.add(pedestal)
  
  const baseY = pedestal.userData.surfaceY

  // 2. Skapa marmormaterialet (lite glansigt men mjukt)
  const marbleMat = new THREE.MeshStandardMaterial({
    color: marbleColor,
    roughness: 0.35,
    metalness: 0.05
  })

  // ── BYSTENS DELAR (Roterade och positionsplacerade i förhållande till baseY) ──

  // Foten på själva bysten (den lilla runda svarvade övergången mellan sockel och bröst)
  const statueBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.06 * s, 0.05 * s, 12), marbleMat)
  statueBase.position.y = baseY + 0.025 * s
  statue.add(statueBase)

  // Bröstkorg / Axlar (en tillplattad och utsträckt sfär)
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 16, 12), marbleMat)
  shoulders.scale.set(1.8, 0.9, 0.8) // Gör den bred, halvhög och lite plattare framifrån
  shoulders.position.y = baseY + 0.1 * s
  statue.add(shoulders)

  // Halsen (en cylinder som lutar ytterst lite framåt för naturlig hållning)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * s, 0.038 * s, 0.08 * s, 12), marbleMat)
  neck.position.set(0, baseY + 0.16 * s, 0.01 * s)
  neck.rotation.x = 0.08 
  statue.add(neck)

  // Huvudet (en äggformad sfär)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.065 * s, 16, 14), marbleMat)
  head.scale.set(1.0, 1.25, 1.05) // Sträck ut vertikalt till ett ansikte
  head.position.set(0, baseY + 0.24 * s, 0.01 * s)
  statue.add(head)

  // Näsan (en liten utdragen box)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.012 * s, 0.03 * s, 0.02 * s), marbleMat)
  nose.position.set(0, baseY + 0.24 * s, 0.075 * s)
  // Liten vinkel på näsan för klassisk profil
  nose.rotation.x = -0.1
  statue.add(nose)

  // Klassiskt hår (en samling små sfärer utspridda över hjässan och sidorna)
  const hairPositions = [
    { pos: [0, 0.29, -0.02], scale: [1.1, 0.6, 1.0] },     // Top/Hjässa
    { pos: [0, 0.27, -0.05], scale: [1.0, 0.8, 0.9] },     // Bakhuvud övre
    { pos: [0, 0.22, -0.06], scale: [0.9, 0.8, 0.8] },     // Bakhuvud nedre
    { pos: [0.05, 0.26, 0.01], scale: [0.4, 0.5, 0.5] },   // Vänster tinning
    { pos: [-0.05, 0.26, 0.01], scale: [0.4, 0.5, 0.5] },  // Höger tinning
    { pos: [0.055, 0.23, -0.02], scale: [0.4, 0.6, 0.5] }, // Vänster lott/öra
    { pos: [-0.055, 0.23, -0.02], scale: [0.4, 0.6, 0.5] } // Höger lott/öra
  ]

  hairPositions.forEach(cfg => {
    const hairNode = new THREE.Mesh(new THREE.SphereGeometry(0.045 * s, 8, 8), marbleMat)
    hairNode.scale.set(cfg.scale[0], cfg.scale[1], cfg.scale[2])
    hairNode.position.set(cfg.pos[0] * s, baseY + cfg.pos[1] * s, cfg.pos[2] * s)
    statue.add(hairNode)
  })

  return shadowify(statue)
}
