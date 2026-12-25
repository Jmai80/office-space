import * as THREE from 'three'
import { lacquerMat, metalMat } from './grafik/Ytor.js'
import { softBox } from './grafik/Geo.js'

function wcSignMaterial() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#dfe2e5'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#33343a'
  // herr: huvud, kropp, ben
  ctx.beginPath(); ctx.arc(40, 30, 10, 0, Math.PI * 2); ctx.fill()
  ctx.fillRect(30, 44, 20, 34)
  ctx.fillRect(31, 80, 7, 26)
  ctx.fillRect(42, 80, 7, 26)
  // dam: huvud, klänning (triangel), ben
  ctx.beginPath(); ctx.arc(88, 30, 10, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath()
  ctx.moveTo(88, 44); ctx.lineTo(70, 82); ctx.lineTo(106, 82)
  ctx.closePath(); ctx.fill()
  ctx.fillRect(80, 82, 6, 24)
  ctx.fillRect(92, 82, 6, 24)
  // skiljelinje
  ctx.fillRect(62, 24, 3, 82)
  return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) })
}

// Dörr. Origo = GÅNGJÄRNSLINJEN vid golvet; bladet sträcker sig
// längs lokala +X. Placera gruppen där gångjärnet ska sitta och
// rotera så bladet spänner över öppningen. sign: 'wc' ger toalettskylt.
export function createDoor({
  width = 0.88, height = 2.05, thickness = 0.045,
  color = 0xf0efe9, sign = null, ajar = 0.3,
} = {}) {
  const door = new THREE.Group()

  const hinge = new THREE.Group()
  door.add(hinge)

  const leafMat = lacquerMat(color, { clearcoat: 0.3 })
  const leaf = new THREE.Mesh(softBox(width, height, thickness), leafMat)
  leaf.position.set(width / 2, height / 2, 0)
  hinge.add(leaf)

  // speglar: två infällda fält per sida, ramade av en tunn list
  for (const dz of [1, -1]) for (const [y, h] of [[0.52, 0.72], [1.45, 0.86]]) {
    const w = width * 0.62, z = dz * (thickness / 2)
    for (const [bw, bh, bx, by] of [[w, 0.014, 0, h / 2], [w, 0.014, 0, -h / 2], [0.014, h, w / 2, 0], [0.014, h, -w / 2, 0]]) {
      const bead = new THREE.Mesh(softBox(bw, bh, 0.01, 0.004, 1), leafMat)
      bead.position.set(width / 2 + bx, y + by, z)
      hinge.add(bead)
    }
  }

  const steel = metalMat(0xc4c7cc, { roughness: 0.3 })
  for (const dz of [1, -1]) { // handtag på båda sidor
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8), steel)
    handle.rotation.z = Math.PI / 2
    handle.position.set(width - 0.1, 1.0, dz * (thickness / 2 + 0.02))
    hinge.add(handle)
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), steel)
    mount.rotation.x = Math.PI / 2
    mount.position.set(width - 0.15, 1.0, dz * (thickness / 2 + 0.012))
    hinge.add(mount)
  }

  if (sign === 'wc') {
    const signMat = wcSignMaterial()
    for (const dz of [1, -1]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), signMat)
      plate.position.set(width / 2, 1.6, dz * (thickness / 2 + 0.002))
      plate.rotation.y = dz === 1 ? 0 : Math.PI
      hinge.add(plate)
    }
  }

// ── dörrens tillstånd och rörelse ──
  const OPEN_ANGLE = -1.9 // nästan rakt upp mot väggen (negativ = inåt, som ajar)
  let targetAngle = ajar  // börjar på glänt
  hinge.rotation.y = ajar

  door.userData = {
    hinge,
    isOpen: ajar !== 0,
    label: 'Dörr',
    onInteract: () => {
      door.userData.isOpen = !door.userData.isOpen
      targetAngle = door.userData.isOpen ? OPEN_ANGLE : 0
      door.userData.label = door.userData.isOpen ? 'Stäng dörren' : 'Öppna dörren'
    },
  }
  door.userData.label = door.userData.isOpen ? 'Stäng dörren' : 'Öppna dörren'

  // Regi-ingång: ställ dörren PÅ GLÄNT utifrån. Glänt räknas INTE som öppen –
  // spelarens interaktion växlar bara öppen/stängd, glänten nås aldrig den vägen
  // (trycker man på en gläntad dörr öppnar man den helt).
  // snap=true: hoppa dit direkt – för regi som sker utom synhåll, eftersom
  // dämpningen i onBeforeRender bara kör när dörren renderas.
  // snap=false: glid synligt dit (eget instrument, spara till rätt tillfälle).
  door.userData.setAjar = (angle, { snap = true } = {}) => {
    door.userData.isOpen = false
    door.userData.label = 'Öppna dörren'
    targetAngle = angle
    if (snap) hinge.rotation.y = angle
  }

  // animation: exponentiell dämpning mot målet (kamerazoomens formel)
  leaf.onBeforeRender = () => {
    const diff = targetAngle - hinge.rotation.y
    if (Math.abs(diff) > 0.0005) {
      hinge.rotation.y += diff * 0.1
    }
  }

  door.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })
  return door
}