import * as THREE from 'three'
import { softBox, sharp } from './grafik/Geo.js'
import { lacquerMat, metalMat, porcelainMat } from './grafik/Ytor.js'
import { setPower, ZONES } from './grafik/Ljuskarta.js'
import { createLurker } from './Lurker.js'
import { createBoard } from './Board.js'
import { createOneShotSound } from './Appliance.js'

// ─────────────────────────────────────────────────────────────
// SÄKRINGARNA – kapitlet efter mötesrummet.
//
//   'normal' → (mötet slut) → 'dark' → (rätt ordning) → 'restore'
//            → 'finale' → 'done'
//
// Strömmen går i hela huset. Gestalten har tagit de fyra säkringarna ur
// elcentralen i mittrummet och lagt en i varje rum den besökt, med en
// lapp vid var och en. De ska tillbaka i den ordning den VISADE SIG –
// spelaren har redan varit med om svaret. Varje felgissning drar den
// närmare, men man kan aldrig fastna: ledtrådarna blir tydligare.
// Origo = världens origo, som korridoren.
// ─────────────────────────────────────────────────────────────

const SOLUTION = ['blue', 'pink', 'yellow', 'green'] // norr, väster, öster, söder: väggarnas färger
const FUSES = [ // i den ordning de listas i centralen – inte lösningen!
  { id: 'green', name: 'Grön', color: 0x4fae5c, at: [-14.82, 1.0, 14.98], note: 'Efter mig slocknade allt.' },
  { id: 'yellow', name: 'Gul', color: 0xe0a32e, at: [16.38, 0.9, -3.3], note: 'Jag kom när vattnet hade tystnat.' },
  { id: 'blue', name: 'Blå', color: 0x4a86d8, at: [-14.42, 0.77, -19.1], note: 'Här såg du mig, men bara på bild.' },
  { id: 'pink', name: 'Rosa', color: 0xd9729c, at: [-19.05, 0.08, 7.45], note: 'Jag gick före musiken. Du torkade aldrig spegeln.' },
]
const css = (c) => `#${c.toString(16).padStart(6, '0')}`
const HINTS = [
  '',
  'Fel ordning. Något rör sig bakom dig.',
  'Fel. Den är närmare nu. Tänk: var såg du den först?',
]

// En porslinspropp med färgat band. Fönstret i toppen glöder svagt –
// annars vore den omöjlig att hitta i mörkret.
function createFuse(color) {
  const fuse = new THREE.Group()
  const china = porcelainMat(0xf0ece2)
  const steel = metalMat(0xc9c9c4)
  const glow = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.35 })
  const add = (geo, mat, y) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.y = y
    m.castShadow = true
    fuse.add(m)
    return m
  }
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 24), steel, 0.011)
  add(new THREE.CylinderGeometry(0.031, 0.025, 0.05, 28), china, 0.047)
  add(new THREE.CylinderGeometry(0.0325, 0.0325, 0.02, 28), glow, 0.076)
  add(new THREE.CylinderGeometry(0.026, 0.031, 0.012, 28), china, 0.092)
  add(new THREE.SphereGeometry(0.016, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), glow, 0.097)
  fuse.userData.glow = glow
  return fuse
}

// Elcentralen. VÄGGOBJEKT: origo i baksidans mitt, växer ut i +z.
function createFuseBox() {
  const box = new THREE.Group()
  const steel = lacquerMat(0x7d857f, { roughness: 0.55 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: 0.8 })
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = true
    box.add(m)
    return m
  }
  add(softBox(0.62, 0.78, 0.04, 0.008, 2), steel, 0, 0, 0.02)
  for (const [w, h, x, y] of [[0.62, 0.035, 0, 0.3725], [0.62, 0.035, 0, -0.3725], [0.035, 0.78, 0.2925, 0], [0.035, 0.78, -0.2925, 0]]) {
    add(softBox(w, h, 0.13, 0.006, 2), steel, x, y, 0.075)
  }
  add(softBox(0.55, 0.71, 0.01), dark, 0, 0, 0.045)

  // luckan står uppslagen, vänstergångjärn
  const door = new THREE.Group()
  door.position.set(-0.31, 0, 0.14)
  door.rotation.y = -2.0
  box.add(door)
  const leaf = new THREE.Mesh(softBox(0.6, 0.76, 0.016, 0.006, 2), steel)
  leaf.position.x = 0.3
  leaf.castShadow = true
  door.add(leaf)

  // skylten
  const canvas = document.createElement('canvas')
  canvas.width = 256; canvas.height = 64
  const ctx = sharp(canvas)
  ctx.fillStyle = '#e7c22f'; ctx.fillRect(0, 0, 256, 64)
  ctx.fillStyle = '#17181a'
  ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(20, 36); ctx.lineTo(31, 36); ctx.lineTo(26, 56); ctx.lineTo(45, 27); ctx.lineTo(34, 27); ctx.closePath(); ctx.fill()
  ctx.font = 'bold 29px sans-serif'; ctx.textBaseline = 'middle'
  ctx.fillText('ELCENTRAL', 62, 34)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.09), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }))
  sign.position.set(0, 0.25, 0.052)
  box.add(sign)

  // fyra gängade socklar i rad, och en liten lampa över varje
  const sockets = [], lamps = []
  for (let i = 0; i < 4; i++) {
    const x = -0.183 + i * 0.122
    const ring = add(new THREE.TorusGeometry(0.037, 0.009, 12, 32), metalMat(0xb9b6ac), x, 0.02, 0.055)
    ring.castShadow = false
    add(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 28), dark, x, 0.02, 0.052).rotation.x = Math.PI / 2
    const lamp = new THREE.MeshStandardMaterial({ color: 0x3a1512, emissive: 0xff4a30, emissiveIntensity: 0, roughness: 0.3 })
    add(new THREE.SphereGeometry(0.009, 14, 10), lamp, x, 0.1, 0.053)
    sockets.push(new THREE.Vector3(x, 0.02, 0.05))
    lamps.push(lamp)
  }
  // huvudbrytare under
  add(softBox(0.16, 0.12, 0.03, 0.006, 2), lacquerMat(0x2b2d30), 0, -0.2, 0.06)
  const lever = add(softBox(0.03, 0.1, 0.035, 0.008, 3), lacquerMat(0xb3271f), 0, -0.19, 0.09)
  lever.rotation.x = -0.5
  box.userData = { sockets, lamps, lever }
  return box
}

// Personalfotot som hänger i mittrummet när ljuset är tillbaka
function photoFace() {
  const canvas = document.createElement('canvas')
  canvas.width = 320; canvas.height = 240
  const ctx = sharp(canvas, 3)
  const g = ctx.createLinearGradient(0, 0, 0, 200)
  g.addColorStop(0, '#8d7a5c'); g.addColorStop(1, '#5d4d38')
  ctx.fillStyle = '#e9e0cb'; ctx.fillRect(0, 0, 320, 240)
  ctx.save()
  ctx.beginPath(); ctx.rect(14, 14, 292, 180); ctx.clip()
  ctx.fillStyle = g; ctx.fillRect(14, 14, 292, 180)
  ctx.fillStyle = '#4a3d2c'; ctx.fillRect(14, 160, 292, 40)
  // girland
  ctx.strokeStyle = '#3f4a30'; ctx.lineWidth = 4
  for (let x = 14; x < 306; x += 73) { ctx.beginPath(); ctx.moveTo(x, 24); ctx.quadraticCurveTo(x + 36, 48, x + 73, 24); ctx.stroke() }
  const person = (x, h, shirt, skin = '#c7a884') => {
    ctx.fillStyle = shirt
    ctx.beginPath(); ctx.moveTo(x - 21, 200); ctx.lineTo(x - 19, 200 - h * 0.62); ctx.quadraticCurveTo(x, 200 - h * 0.76, x + 19, 200 - h * 0.62); ctx.lineTo(x + 21, 200); ctx.fill()
    ctx.fillStyle = skin
    ctx.beginPath(); ctx.ellipse(x, 200 - h * 0.86, 10.5, 13.5, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#33271b'
    ctx.beginPath(); ctx.ellipse(x, 200 - h * 0.92, 11.5, 8.5, 0, Math.PI, 0); ctx.fill()
    ctx.fillRect(x - 5.5, 200 - h * 0.87, 2.4, 2.4); ctx.fillRect(x + 3, 200 - h * 0.87, 2.4, 2.4)
  }
  person(56, 118, '#7a5a48'); person(106, 126, '#6a6a55'); person(262, 116, '#7c6f58')
  // du: samma blå skjorta, samma passerkort
  person(160, 124, '#4a6d92')
  ctx.strokeStyle = '#17181a'; ctx.lineWidth = 1.4
  ctx.beginPath(); ctx.moveTo(153, 118); ctx.lineTo(160, 145); ctx.lineTo(167, 118); ctx.stroke()
  ctx.fillStyle = '#eee7d6'; ctx.fillRect(155, 145, 10, 14)
  // och bredvid dig, med handen på din axel
  ctx.fillStyle = '#0b0a09'
  ctx.beginPath(); ctx.moveTo(196, 200); ctx.lineTo(199, 78); ctx.quadraticCurveTo(211, 64, 223, 78); ctx.lineTo(226, 200); ctx.fill()
  ctx.beginPath(); ctx.ellipse(211, 53, 8.5, 16, 0, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#0b0a09'; ctx.lineWidth = 5; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(201, 82); ctx.quadraticCurveTo(190, 104, 178, 121); ctx.stroke()
  ctx.lineWidth = 1.6
  for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(179, 120); ctx.lineTo(169 + f * 2.5, 130 + f * 1.5); ctx.stroke() }
  ctx.fillStyle = '#e9e6dd'
  ctx.beginPath(); ctx.arc(207.6, 51, 1.8, 0, 7); ctx.arc(214.4, 51, 1.8, 0, 7); ctx.fill()
  // blekt och fläckigt av fyrtio år
  for (let i = 0; i < 900; i++) { ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,240,205,0.07)' : 'rgba(30,18,6,0.07)'; ctx.fillRect(Math.random() * 320, Math.random() * 200, 1.5, 1.5) }
  ctx.restore()
  ctx.fillStyle = '#3a3226'
  ctx.textAlign = 'center'
  ctx.font = 'italic 17px Georgia, serif'
  ctx.fillText('Julfesten 1984', 160, 213)
  ctx.font = 'italic 12px Georgia, serif'
  ctx.fillText('I mitten: vår nya nattvakt.', 160, 230)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })
}

// Skärmen i mötesrummet: det enda som lyser när allt annat är svart
function messageTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256; canvas.height = 144
  const ctx = sharp(canvas, 4)
  ctx.fillStyle = '#08090a'; ctx.fillRect(0, 0, 256, 144)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#c8cfd6'
  ctx.font = 'bold 17px monospace'
  ctx.fillText('JAG VAR I FYRA RUM.', 128, 60)
  ctx.fillText('MINNS DU ORDNINGEN?', 128, 86)
  ctx.fillStyle = '#7b8288'
  ctx.font = '10px monospace'
  ctx.fillText('SÄKRINGAR SAKNAS: 4   ELCENTRAL: MITTRUMMET', 128, 126)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createBlackout(audioListener) {
  const act = new THREE.Group()

  // ── rekvisitan ──
  const box = createFuseBox()
  box.position.set(0, 1.45, 5.9) // mittrummets södra vägg, rakt fram från dörren
  box.rotation.y = Math.PI
  act.add(box)
  const { sockets, lamps, lever } = box.userData

  const fuses = FUSES.map((spec) => {
    const pickup = createFuse(spec.color)
    pickup.position.set(...spec.at)
    pickup.rotation.y = Math.random() * 6
    pickup.scale.setScalar(1.5) // lite större än i verkligheten: den ska hittas i mörkret
    pickup.visible = false
    pickup.userData.disabled = true
    pickup.userData.label = `Plocka upp säkringen (${spec.name.toLowerCase()})`
    act.add(pickup)

    const placed = createFuse(spec.color) // tvillingen som sitter i centralen
    placed.rotation.x = Math.PI / 2
    placed.visible = false
    box.add(placed)
    return { ...spec, pickup, placed, found: false }
  })
  const byId = (id) => fuses.find((f) => f.id === id)

  // före strömavbrottet sitter alla fyra på plats – i rätt ordning, för
  // den som råkar titta efter redan då
  SOLUTION.forEach((id, i) => {
    byId(id).placed.position.copy(sockets[i])
    byId(id).placed.visible = true
  })

  const photo = createBoard({ width: 0.72, height: 0.56, frameColor: 0x4a3222, faceMaterial: photoFace() })
  photo.position.set(-1.35, 1.6, -5.86) // bredvid dörren: det sista man passerar ut
  photo.visible = false
  photo.userData.disabled = true
  photo.userData.label = 'Titta närmare'
  photo.userData.focus = { cameraLocal: new THREE.Vector3(0, 0, 0.62), targetLocal: new THREE.Vector3(0, 0, 0) }
  act.add(photo)

  const figure = createLurker()
  figure.visible = false
  act.add(figure)
  const eyes = (level) => { figure.userData.eyeMat.emissiveIntensity = level }

  // mobilens lampa. Finns från start med styrka 0: att lägga till en lampa
  // mitt i spelet hade tvingat alla material att kompileras om.
  const torch = new THREE.SpotLight(0xe8f0ff, 0, 26, 0.72, 1, 0.85)
  torch.castShadow = true
  torch.userData.ownShadow = true
  torch.shadow.mapSize.set(1024, 1024)
  torch.shadow.camera.near = 0.15
  torch.shadow.bias = -0.0008
  torch.shadow.normalBias = 0.03
  torch.shadow.autoUpdate = false
  torch.shadow.needsUpdate = true
  act.add(torch, torch.target)

  const director = new THREE.Group()
  director.userData.cinematic = true
  director.userData.focus = {
    cameraLocal: new THREE.Vector3(0.95, 1.78, 5.45),
    targetLocal: new THREE.Vector3(-0.1, 1.42, -2),
  }
  act.add(director)

  // ── ljud: bara filer som redan finns ──
  const drag = createOneShotSound(act, audioListener, 'audio/hasande.wav', 0.55)
  const load = (url, setup) => {
    const a = new THREE.Audio(audioListener)
    new THREE.AudioLoader().load(url, (b) => { a.setBuffer(b); setup(a) })
    return a
  }
  const crackle = load('audio/knaster.wav', (a) => a.setVolume(0.6))
  const buildup = load('audio/buildup.wav', (a) => a.setVolume(0.95))
  // en bit av knastret på låg fart låter som ett relä som slår
  const clunk = (rate = 0.45, length = 0.3) => {
    if (!crackle.buffer) return
    if (crackle.isPlaying) crackle.stop()
    crackle.duration = length
    crackle.setPlaybackRate(rate)
    crackle.play()
  }
  const ambience = (level, seconds) => audioListener.userData.ambienceLevel?.(level, seconds)

  // ── texten på skärmen: en rad i taget, plus säkringsräknaren ──
  const line = document.createElement('div')
  line.className = 'line'
  const pocket = document.createElement('div')
  pocket.className = 'pocket'
  document.body.append(line, pocket)
  let lineLeft = 0
  const say = (text, seconds = 6) => {
    line.textContent = text
    line.classList.add('on')
    lineLeft = seconds
  }
  const showPocket = () => {
    pocket.classList.toggle('on', phase === 'dark')
    pocket.innerHTML = fuses.map((f) =>
      `<i style="background:${f.found ? css(f.color) : 'transparent'};border-color:${f.found ? css(f.color) : '#77736a'}"></i>`).join('') +
      `<span>${fuses.filter((f) => f.found).length} av 4 säkringar</span>`
  }

  // ── tillståndet ──
  let phase = 'normal' // 'normal' | 'waiting' | 'dark' | 'restore' | 'finale' | 'done'
  let clock = 0        // sekunder i nuvarande fas
  let screen = null
  let slots = []       // id:n i den ordning de satts in
  let strikes = 0
  let verdict = ''
  let ejectAt = 0      // när fel ordning slår ut proppen
  let stage = 0        // var i återställningen vi är
  let watcher = null   // gestalten i mörkret: { seen, until }
  let stumble = 0      // lampans glapp
  let api = null       // cutscene-API:t, sparas från onFrame
  const mains = Object.values(ZONES)

  const enter = (next) => { phase = next; clock = 0; showPocket() }
  act.userData.setScreen = (tv) => { screen = tv }
  act.userData.start = (delay = 0) => {
    if (phase !== 'normal') return
    enter('waiting')
    clock = -delay
  }

  function cutPower() {
    for (const z of mains) setPower(z, 0)
    clunk(0.35, 0.9)
    ambience(0, 0.15)
    for (const f of fuses) {
      f.placed.visible = false
      f.pickup.visible = true
      f.pickup.userData.disabled = false
    }
    if (screen) {
      const m = screen.userData.face.material
      m.map = m.emissiveMap = messageTexture()
      m.needsUpdate = true
    }
    enter('dark')
    say('Strömmen gick. Mobilens lampa får duga. Elcentralen sitter i mittrummet.', 9)
  }

  // ── gestalten som väntar i dörröppningen när man vänder sig om ──
  const DOORWAYS = { blue: [0, -7.4, Math.PI], green: [0, 7.4, 0], yellow: [7.4, 0, Math.PI / 2], pink: [-7.4, 0, -Math.PI / 2] }
  function waitInDoorway(id) {
    const [x, z, yaw] = DOORWAYS[id]
    figure.position.set(x, 0, z)
    figure.rotation.set(0, yaw, 0)
    figure.userData.mouth.visible = false
    figure.visible = true
    eyes(0.15)
    watcher = { seen: 0, reach: 8.5 }
  }
  function stepCloser() { // felgissning: från dörren mot spelarens rygg
    // lite åt sidan: rakt bakom hade den dolts av spelarens egen rygg
    figure.position.set(strikes === 1 ? 1.5 : -1.1, 0, strikes === 1 ? -4.6 : -0.4)
    figure.rotation.set(0, 0, 0)
    figure.userData.mouth.visible = false
    figure.visible = true
    eyes(0.9)
    watcher = { seen: 0, reach: 14 }
  }
  function vanish() {
    figure.visible = false
    watcher = null
    stumble = 0.7
    clunk(0.8, 0.25)
  }

  for (const f of fuses) {
    f.pickup.userData.onInteract = () => {
      f.found = true
      f.pickup.visible = false
      f.pickup.userData.disabled = true
      const count = fuses.filter((x) => x.found).length
      clunk(1.3, 0.12)
      showPocket()
      say(`Lappen under den ${{ green: 'gröna', yellow: 'gula', blue: 'blå', pink: 'rosa' }[f.id]} säkringen: ”${f.note}”`, 9)
      if (count === 2) drag()              // hörs, syns inte
      if (count === 3) waitInDoorway(f.id) // står i vägen ut
      if (count === 4) setTimeout(() => { if (phase === 'dark') say('Det var alla fyra. Tillbaka till elcentralen i mittrummet.', 7) }, 9500)
    }
  }

  // ── elcentralens meny ──
  box.userData.label = 'Elcentral'
  box.userData.focus = {
    cameraLocal: new THREE.Vector3(0, 0.02, 1.0),
    targetLocal: new THREE.Vector3(0, -0.13, 0),
  }
  const row = (html, color = '#cfcabd') => `<div style="color:${color}">${html}</div>`
  const small = (html) => `<div style="color:#8f8b80;font-size:13px;letter-spacing:1px">${html}</div>`
  box.userData.menuHtml = () => {
    if (phase !== 'dark') return small('ELCENTRAL, I STÄNGER') + row('Alla säkringar hela.')
    const seats = [0, 1, 2, 3].map((i) => {
      const f = slots[i] && byId(slots[i])
      return `<span style="display:inline-block;width:20px;height:20px;border-radius:50%;margin-right:12px;vertical-align:-3px;` +
        `border:2px solid ${f ? css(f.color) : '#6b675e'};background:${f ? css(f.color) : 'transparent'}"></span>`
    }).join('')
    const list = fuses.map((f, i) => f.found
      ? `<div style="color:${slots.includes(f.id) ? '#6b675e' : '#e9e6dd'};font-size:16px;line-height:1.65">${i + 1}. ` +
        `<b style="color:${css(f.color)}">${f.name}</b> ”${f.note}”</div>`
      : `<div style="color:#6b675e;font-size:16px;line-height:1.65">${i + 1}. Saknas</div>`).join('')
    return small('ELCENTRAL: 1–4 SÄTTER I, ⌫ TAR UR, I STÄNGER') +
      `<div style="margin:8px 0 6px">${seats}</div>` + list +
      (verdict ? `<div style="color:#e8705c;font-size:15px;margin-top:6px;max-width:470px">${verdict}</div>`
        : small('I DEN ORDNING JAG VISADE MIG'))
  }
  function seat() { // visa det spelaren satt i
    for (const f of fuses) {
      const i = slots.indexOf(f.id)
      f.placed.visible = i >= 0
      if (i >= 0) f.placed.position.copy(sockets[i])
    }
  }
  box.userData.onFocusKey = (event) => {
    if (phase !== 'dark' || ejectAt) return false
    if (event.key === 'Backspace') {
      if (!slots.length) return true
      slots.pop(); seat(); clunk(1, 0.12)
      return true
    }
    const f = /^[1-4]$/.test(event.key) && fuses[+event.key - 1]
    if (!f || !f.found || slots.includes(f.id)) return false
    slots.push(f.id)
    verdict = ''
    seat()
    clunk(0.9, 0.16)
    if (slots.length === 4) {
      if (slots.every((id, i) => id === SOLUTION[i])) enter('restore')
      else ejectAt = clock + 0.55 // proppen hinner nästan hålla
    }
    return true
  }

  function eject() {
    ejectAt = 0
    slots = []
    seat()
    strikes++
    stumble = 1
    clunk(0.4, 0.6)
    if (strikes < 3) {
      verdict = HINTS[strikes]
      drag()
      stepCloser()
      api.refresh()
    } else { // tredje gången är den framme
      strikes = 0
      api.exit()
      figure.position.set(0.75, 0, 2.7)
      figure.rotation.set(0, 0, 0)
      figure.userData.mouth.visible = true
      figure.visible = true
      eyes(1.6)
      watcher = { seen: 0, reach: 20, left: 2.2 }
      verdict = 'Den blå först: på skärmen i teknikrummet. Den gröna sist: i mötesrummet.'
      say('Den stod precis bakom dig. Försök igen: blå först, grön sist.', 8)
      drag()
    }
  }

  // ── strömmen tillbaka, rum för rum ──
  const RESTORE = [[0.5, ZONES.north], [1.3, ZONES.west], [2.1, ZONES.east], [2.9, ZONES.south], [3.9, ZONES.corridor]]
  // finalen: korta blixtar av takljus, och varje gång har den flyttat sig
  const FLASHES = [ // [från, till, z, leende]
    [0.9, 1.08, -5.3], [1.7, 1.86, -2.9], [2.35, 2.5, -0.6], [2.95, 3.12, 1.3], [3.42, 3.95, 3.0, true],
  ]
  const FINALE = 4

  const forward = new THREE.Vector3(), to = new THREE.Vector3()
  act.userData.onFrame = (player, delta, cutscene) => {
    api = cutscene
    if (lineLeft > 0 && (lineLeft -= delta) <= 0) line.classList.remove('on')
    if (phase === 'normal' || phase === 'done') return
    delta = Math.min(delta, 0.1)
    clock += delta

    if (phase === 'waiting') {
      if (clock >= 0) cutPower()
      return
    }

    // lampan i handen: sitter i bröstfickan, pekar dit man är vänd
    const lit = phase === 'dark' || phase === 'restore' || (phase === 'finale' && clock < FINALE)
    forward.set(0, 0, -1).applyQuaternion(player.quaternion)
    torch.position.copy(player.position).addScaledVector(forward, 0.28).setY(1.38)
    torch.target.position.copy(player.position).addScaledVector(forward, 6).setY(0.7)
    stumble = Math.max(0, stumble - delta)
    const glitch = stumble > 0 && Math.random() < 0.55 ? 0.05 : 1
    torch.intensity = lit ? (phase === 'finale' ? 0 : 17 * glitch) : 0
    torch.shadow.autoUpdate = lit

    // säkringarna pulserar långsamt, som något som andas
    for (const f of fuses) f.pickup.userData.glow.emissiveIntensity = 0.75 + Math.sin(clock * 1.7) * 0.5
    lamps.forEach((l, i) => { l.emissiveIntensity = phase === 'dark' && !slots[i] ? 1.2 + Math.sin(clock * 4) * 0.8 : 0 })

    if (phase === 'dark') {
      if (ejectAt && clock > ejectAt) eject()
      if (watcher) {
        figure.rotation.z = Math.sin(clock * 1.1) * 0.045 // vaggningen
        to.subVectors(figure.position, player.position).setY(0)
        const dist = to.length()
        to.normalize()
        const looking = !cutscene.active() && forward.dot(to) > 0.88 && dist < watcher.reach
        if (looking) {
          watcher.seen += delta
          eyes(1.3) // blicken tänds när din ljuskägla träffar
        }
        if (watcher.left && (watcher.left -= delta) <= 0) vanish()
        else if (watcher.seen > 0.9 || (dist < 1.7 && !cutscene.active())) vanish()
      }
      return
    }

    if (phase === 'restore') {
      while (stage < RESTORE.length && clock > RESTORE[stage][0]) {
        setPower(RESTORE[stage][1], 1)
        clunk(0.5 - stage * 0.03, 0.35)
        stage++
      }
      lever.rotation.x = THREE.MathUtils.damp(lever.rotation.x, 0.5, 5, delta)
      if (clock > 5 && (buildup.buffer || clock > 8)) { // alla rum utom det du står i
        enter('finale')
        watcher = null
        player.position.set(0, 0, 4.1)
        player.rotation.y = 0 // du vänder dig om
        figure.rotation.set(0, 0, 0)
        figure.userData.mouth.visible = false
        eyes(0)
        cutscene.exit()
        cutscene.enter(director)
        ambience(0, 0.2)
        if (buildup.buffer) buildup.play()
      }
      return
    }

    if (phase === 'finale') {
      const flash = FLASHES.find(([a, b]) => clock > a && clock < b)
      const next = FLASHES.find(([, b]) => clock < b) ?? FLASHES[FLASHES.length - 1]
      setPower(ZONES.center, flash ? 1 : 0)
      figure.visible = clock > 0.5
      figure.position.set(next[3] ? 0.3 : 0.12, 0, next[2])
      figure.rotation.z = flash ? Math.sin(clock * 40) * 0.02 : 0
      const smile = !!next[3] && clock > next[0]
      figure.userData.mouth.visible = smile
      eyes(smile ? 1.7 : 0.35)
      if (clock >= FINALE) {
        figure.visible = false
        for (const z of mains) setPower(z, 1)
        if (screen) screen.userData.face.material.emissiveIntensity = 0.5
        photo.visible = true
        photo.userData.disabled = false
        torch.intensity = 0
        torch.shadow.autoUpdate = false
        lamps.forEach((l) => { l.emissiveIntensity = 0 })
        cutscene.exit()
        ambience(0.35, 6)
        enter('done')
        say('Ljuset är tillbaka. Det hängde ingen tavla vid dörren förut.', 9)
      }
    }
  }

  act.userData.interactables = [box, photo, ...fuses.map((f) => f.pickup)]
  return act
}
