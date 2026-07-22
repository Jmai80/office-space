import * as THREE from 'three'

// ── delad hjälpare ──
function shadowify(group) {
  group.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })
  return group
}

// ─────────────────────────────────────────────────────────────
// Vattenkylare – kroppen byggd med LatheGeometry (en profil som
// snurras 360° runt Y-axeln, som en svarv).
// ─────────────────────────────────────────────────────────────
export function createWaterCooler({ height = 1.1, color = 0xe8e9eb } = {}) {
  const cooler = new THREE.Group()
  const s = height / 1.1 // skalfaktor: designen är ritad för höjden 1.1

  const bodyMat = new THREE.MeshStandardMaterial({ color })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.7 })
  const bottleMat = new THREE.MeshStandardMaterial({
    color: 0xbfe0ee, transparent: true, opacity: 0.4, roughness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false, // genomskinligt skal ska inte skymma sitt innehåll
  })
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3f9fd8, transparent: true, opacity: 0.6, roughness: 0.05,
  })

  // ── kroppen ──
  const bodyH = height * 0.62
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * s, 0.18 * s, bodyH, 16),
    bodyMat
  )
  body.position.y = bodyH / 2
  cooler.add(body)

  // ── flaskan (se steg 2) ──
  const profile = [
    new THREE.Vector2(0.00 * s, 0.00 * s),
    new THREE.Vector2(0.05 * s, 0.00 * s),
    new THREE.Vector2(0.05 * s, 0.06 * s),
    new THREE.Vector2(0.13 * s, 0.13 * s),
    new THREE.Vector2(0.15 * s, 0.18 * s),
    new THREE.Vector2(0.15 * s, 0.22 * s),
    new THREE.Vector2(0.14 * s, 0.23 * s),
    new THREE.Vector2(0.15 * s, 0.24 * s),
    new THREE.Vector2(0.15 * s, 0.28 * s),
    new THREE.Vector2(0.14 * s, 0.29 * s),
    new THREE.Vector2(0.15 * s, 0.30 * s),
    new THREE.Vector2(0.15 * s, 0.34 * s),
    new THREE.Vector2(0.13 * s, 0.40 * s),
    new THREE.Vector2(0.08 * s, 0.44 * s),
    new THREE.Vector2(0.00 * s, 0.46 * s),
  ]
  const bottle = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), bottleMat)
  bottle.position.y = bodyH - 0.02 * s
  bottle.renderOrder = 1 // rita glaset sist, som yttersta lager
  cooler.add(bottle)

  // ── vattnet (se steg 3) ──
  const waterProfile = [
    new THREE.Vector2(0.00 * s, 0.01 * s),
    new THREE.Vector2(0.04 * s, 0.01 * s),
    new THREE.Vector2(0.04 * s, 0.06 * s),
    new THREE.Vector2(0.12 * s, 0.13 * s),
    new THREE.Vector2(0.14 * s, 0.18 * s),
    new THREE.Vector2(0.14 * s, 0.31 * s),
    new THREE.Vector2(0.00 * s, 0.31 * s), // vattenytan
  ]
  const water = new THREE.Mesh(new THREE.LatheGeometry(waterProfile, 24), waterMat)
  water.position.y = bodyH - 0.02 * s
  cooler.add(water)

  // ── krage där flaskan möter kroppen ──
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 * s, 0.10 * s, 0.07 * s, 16),
    bodyMat
  )
  collar.position.y = bodyH + 0.02 * s
  cooler.add(collar)

  // ── mörk frontpanel – bakgrund som ger kranarna kontrast ──
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(0.18 * s, 0.16 * s, 0.03 * s),
    darkMat
  )
  panel.position.set(0, bodyH * 0.55, 0.165 * s)
  cooler.add(panel)

  // ── kranar: intern hjälpfabrik, upprepning med variation ──
  function makeTap(paddleColor) {
    const tap = new THREE.Group()
    // pip: liten cylinder som pekar framåt (+z), därav rotation.x
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012 * s, 0.012 * s, 0.05 * s, 10),
      darkMat
    )
    pipe.rotation.x = Math.PI / 2
    pipe.position.z = 0.025 * s
    tap.add(pipe)
    // spak/paddel ovanpå – det är den här färgklicken som syns
    const paddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.028 * s, 0.035 * s, 0.018 * s),
      new THREE.MeshStandardMaterial({ color: paddleColor, roughness: 0.4 })
    )
    paddle.position.set(0, 0.028 * s, 0.03 * s)
    tap.add(paddle)
    return tap
  }

  const coldTap = makeTap(0x2f6fd0) // blå = kallt
  coldTap.position.set(-0.05 * s, bodyH * 0.52, 0.18 * s)
  cooler.add(coldTap)

  const hotTap = makeTap(0xd03a2f) // röd = varmt
  hotTap.position.set(0.05 * s, bodyH * 0.52, 0.18 * s)
  cooler.add(hotTap)

  // ── droppbricka under kranarna – bryter siluetten ──
  const tray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06 * s, 0.055 * s, 0.02 * s, 16),
    bodyMat
  )
  tray.position.set(0, bodyH * 0.34, 0.19 * s)
  cooler.add(tray)
  // gallret: mörk skiva en aning ovanför brickans yta
  const grille = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 0.005 * s, 16),
    darkMat
  )
  grille.position.set(0, bodyH * 0.34 + 0.011 * s, 0.19 * s)
  cooler.add(grille)

  // ── ventilationsspringor på baksidan – närhålls-detalj i en loop ──
  for (let i = 0; i < 4; i++) {
    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(0.12 * s, 0.008 * s, 0.01 * s),
      darkMat
    )
    vent.position.set(0, bodyH * 0.12 + i * 0.03 * s, -0.172 * s)
    cooler.add(vent)
  }

  shadowify(cooler)
  bottle.castShadow = false // glas + realtidsskuggor = fult
  return cooler
}

// ─────────────────────────────────────────────────────────────
// Skrivare/kopiator – låda + pappersfack + kontrollpanel med lampa.
// ─────────────────────────────────────────────────────────────
export function createPrinter({ width = 0.5, depth = 0.45, height = 0.35, color = 0xd8d5ce } = {}) {
  const printer = new THREE.Group()

  const bodyMat  = new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.7 })
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.9 })

  // ── kropp i två våningar: bred bas + smalare topp = skrivarsiluetten ──
  const baseH = height * 0.55
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, baseH, depth), bodyMat)
  base.position.y = baseH / 2
  printer.add(base)

  const topH = height * 0.38
  const top = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, topH, depth * 0.8), bodyMat)
  top.position.set(0, baseH + topH / 2, -depth * 0.06)
  printer.add(top)

  // skarvlinje = "scannerlocket" (billigaste detaljen i hela bygget)
  const seam = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.006, depth * 0.8), darkMat)
  seam.position.set(0, baseH + topH - 0.02, -depth * 0.06)
  printer.add(seam)

  const frontZ = depth / 2

  // ── utskriftstråg: mörk öppning + utstickande tråg med pappersbunt ──
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.7, 0.035, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x0e0e10 })
  )
  slot.position.set(0, baseH - 0.05, frontZ + 0.005)
  printer.add(slot)

  const tray = new THREE.Mesh(new THREE.BoxGeometry(width * 0.6, 0.012, 0.16), darkMat)
  tray.position.set(0, baseH - 0.075, frontZ + 0.08)
  printer.add(tray)

  const paperStack = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.42, 0.008, 0.14), paperMat)
  paperStack.position.set(0, baseH - 0.062, frontZ + 0.085)
  paperStack.rotation.y = 0.04 // buntar ligger aldrig perfekt rakt
  printer.add(paperStack)

  // ── inmatningsficka bak: lutat stöd + papper som sticker upp ──
  const feed = new THREE.Group()
  const support = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, 0.16, 0.012), darkMat)
  support.position.y = 0.08
  feed.add(support)
  const feedPaper = new THREE.Mesh(new THREE.BoxGeometry(width * 0.44, 0.15, 0.002), paperMat)
  feedPaper.position.set(0, 0.1, 0.008)
  feed.add(feedPaper)
  feed.position.set(0, baseH + topH * 0.8, -depth * 0.42)
  feed.rotation.x = 0.35 // hela fickan lutar bakåt (hinge-mönstret)
  printer.add(feed)

  // ── logga: canvas-textur, radioskalans teknik utan glöd ──
  function logoMaterial() {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 32
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#d8d5ce'
    ctx.fillRect(0, 0, 128, 32)
    ctx.font = 'bold 17px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#33343a'
    ctx.fillText('LUMIO 340', 64, 17)
    return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) })
  }
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.032), logoMaterial())
  logo.position.set(-width * 0.28, baseH * 0.45, frontZ + 0.002)
  printer.add(logo)

  // ── kontrollpanel: lutad platta med display, knappar och två lampor ──
  const panel = new THREE.Group()
  const plate = new THREE.Mesh(new THREE.BoxGeometry(width * 0.34, 0.015, 0.11), darkMat)
  panel.add(plate)
  const display = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.2, 0.004, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x14331e, emissive: 0x35c96a, emissiveIntensity: 0.6 })
  )
  display.position.set(-0.02, 0.01, -0.02)
  panel.add(display)
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.006, 10),
      new THREE.MeshStandardMaterial({ color: 0x8a8a90 })
    )
    btn.position.set(-0.045 + i * 0.035, 0.01, 0.035)
    panel.add(btn)
  }

  const powerLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.006, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x2ecc71, emissive: 0x2ecc71, emissiveIntensity: 1.4 })
  )
  powerLed.position.set(0.07, 0.012, -0.03)
  panel.add(powerLed)

  const busyLedMat = new THREE.MeshStandardMaterial({
    color: 0xf0a030, emissive: 0xf0a030, emissiveIntensity: 1.4 })
  const busyLed = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), busyLedMat)
  busyLed.position.set(0.07, 0.012, 0.0)
  panel.add(busyLed)

  panel.position.set(width * 0.24, baseH + 0.01, frontZ - 0.07)
  panel.rotation.x = -0.3 // vinklad mot användaren
  printer.add(panel)

  // gul lampa blinkar långsamt – "jobb pågår" (serverrackets teknik)
  base.onBeforeRender = () => {
    const t = performance.now() / 1000
    busyLedMat.emissiveIntensity = Math.sin(t * 2.5) > 0.4 ? 1.6 : 0.15
  }

  return shadowify(printer)
}

// ─────────────────────────────────────────────────────────────
// Automat – hög låda med genomskinlig glasfront (samma teknik
// som glasväggen) och antydda produktrader innanför.
// ─────────────────────────────────────────────────────────────
export function createVendingMachine({ width = 0.9, depth = 0.7, height = 1.9, color = 0xb02c2c, label = 'SNACKS' } = {}) {
  const machine = new THREE.Group()

  const bodyMat   = new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
  const darkMat   = new THREE.MeshStandardMaterial({ color: 0x1d1d20, roughness: 0.7 })
  const cavityMat = new THREE.MeshStandardMaterial({ color: 0x101013, roughness: 0.95 })
  const glassMat  = new THREE.MeshStandardMaterial({
    color: 0xcfe8f0, transparent: true, opacity: 0.18, roughness: 0.05,
    depthWrite: false, side: THREE.DoubleSide,
  })

  // ── stomme på fötter ──
  const footH = 0.04
  const bodyH = height - footH
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, bodyH, depth), bodyMat)
  body.position.y = footH + bodyH / 2
  machine.add(body)

  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, footH, 10), darkMat)
    foot.position.set(fx * (width / 2 - 0.06), footH / 2, fz * (depth / 2 - 0.06))
    machine.add(foot)
  }

  const frontZ = depth / 2

  // ── skylt "SNACKS" högst upp: canvas-textur med glöd ──
  function signMaterial() {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#15151a'
    ctx.fillRect(0, 0, 256, 64)
    ctx.font = 'bold 42px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffd75e'
    ctx.fillText(label, 128, 34)
    const tex = new THREE.CanvasTexture(canvas)
    return new THREE.MeshStandardMaterial({
      map: tex, emissive: 0xffffff, emissiveIntensity: 0.7, emissiveMap: tex,
    })
  }
  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.2, 0.015), darkMat)
  signFrame.position.set(0, footH + bodyH - 0.14, frontZ + 0.004)
  machine.add(signFrame)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.88, 0.16), signMaterial())
  sign.position.set(0, footH + bodyH - 0.14, frontZ + 0.013)
  machine.add(sign)

  // ── varufönstret: lager i djupled, bakifrån och fram ──
  const winW = width * 0.60
  const winH = height * 0.48
  const winX = -width * 0.14
  const winY = footH + bodyH * 0.60

  // 1. mörk hålighet längst bak – bakgrunden som får färgerna att lysa
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.01), cavityMat)
  cavity.position.set(winX, winY, frontZ + 0.005)
  machine.add(cavity)

  // 2. hyllrader med varor + LED-list per rad
  const palette = [0xe74c3c, 0xf1c40f, 0x2ecc71, 0x3498db, 0xe67e22, 0x9b59b6, 0xf5f0e6]
  const rows = 4
  const cols = 4
  const rowH = winH / rows
  for (let r = 0; r < rows; r++) {
    const shelfY = winY - winH / 2 + r * rowH

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(winW * 0.96, 0.012, 0.05), darkMat)
    shelf.position.set(winX, shelfY + 0.006, frontZ + 0.03)
    machine.add(shelf)

    // LED-list i "taket" på varje rad – det som säljer "upplyst" på håll
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(winW * 0.9, 0.008, 0.008),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 1.4 })
    )
    strip.position.set(winX, shelfY + rowH - 0.02, frontZ + 0.045)
    machine.add(strip)

    // varorna: slumpad färg, form, höjd och lätt vridning per plats
    for (let c = 0; c < cols; c++) {
      const pColor = palette[Math.floor(Math.random() * palette.length)]
      const pMat = new THREE.MeshStandardMaterial({
        color: pColor, roughness: 0.5,
        emissive: pColor, emissiveIntensity: 0.15, // svag egenglöd = belyst vara
      })
      const pH = rowH * (0.45 + Math.random() * 0.2)
      const isCan = Math.random() < 0.35
      const product = isCan
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, pH, 10), pMat)
        : new THREE.Mesh(new THREE.BoxGeometry(0.07, pH, 0.05), pMat)
      product.position.set(
        winX - winW / 2 + (c + 0.5) * (winW / cols),
        shelfY + 0.012 + pH / 2,
        frontZ + 0.03
      )
      product.rotation.y = (Math.random() - 0.5) * 0.3
      machine.add(product)
    }
  }

  // 3. ram runt fönstret + glaset ytterst
  const ft = 0.03
  for (const [w, h, dx, dy] of [
    [winW + ft * 2, ft, 0,  winH / 2 + ft / 2],
    [winW + ft * 2, ft, 0, -winH / 2 - ft / 2],
    [ft, winH, -winW / 2 - ft / 2, 0],
    [ft, winH,  winW / 2 + ft / 2, 0],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), darkMat)
    bar.position.set(winX + dx, winY + dy, frontZ + 0.05)
    machine.add(bar)
  }

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), glassMat)
  glass.position.set(winX, winY, frontZ + 0.055)
  glass.renderOrder = 1 // yttersta genomskinliga lagret ritas sist
  machine.add(glass)

  // ── betalpanel till höger: display, kortläsare, knappsats, myntinkast ──
  const payX = width * 0.32
  const payZ = frontZ + 0.022
  const panel = new THREE.Mesh(new THREE.BoxGeometry(width * 0.24, height * 0.34, 0.02), darkMat)
  panel.position.set(payX, footH + bodyH * 0.62, frontZ + 0.01)
  machine.add(panel)

  const display = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.16, 0.05, 0.006),
    new THREE.MeshStandardMaterial({ color: 0x143318, emissive: 0x2ecc71, emissiveIntensity: 0.9 })
  )
  display.position.set(payX, footH + bodyH * 0.74, payZ)
  machine.add(display)

  const cardSlot = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.12, 0.012, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x000000 })
  )
  cardSlot.position.set(payX, footH + bodyH * 0.68, payZ)
  machine.add(cardSlot)

  const keyMat = new THREE.MeshStandardMaterial({ color: 0xd8d8dc, roughness: 0.4 })
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.008), keyMat)
      key.position.set(payX + (c - 1) * 0.032, footH + bodyH * 0.61 - r * 0.032, payZ)
      machine.add(key)
    }
  }

  // myntinkast: mässingsplatta med stående springa
  const coinPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12),
    new THREE.MeshStandardMaterial({ color: 0xb08d3e, metalness: 0.6, roughness: 0.3 })
  )
  coinPlate.rotation.x = Math.PI / 2
  coinPlate.position.set(payX, footH + bodyH * 0.48, payZ)
  machine.add(coinPlate)
  const coinSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.005, 0.022, 0.006),
    new THREE.MeshStandardMaterial({ color: 0x000000 })
  )
  coinSlot.position.set(payX, footH + bodyH * 0.48, payZ + 0.005)
  machine.add(coinSlot)

  // ── utmatningslucka nertill ──
  const flap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, height * 0.12, 0.015), darkMat)
  flap.position.set(winX, footH + bodyH * 0.16, frontZ + 0.008)
  machine.add(flap)
  const flapHandle = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.4, 0.02, 0.01),
    new THREE.MeshStandardMaterial({ color: 0x8a8a90, metalness: 0.4, roughness: 0.4 })
  )
  flapHandle.position.set(winX, footH + bodyH * 0.21, frontZ + 0.018)
  machine.add(flapHandle)

  shadowify(machine)
  glass.castShadow = false
  return machine
}

// ─────────────────────────────────────────────────────────────
// Serverskåp – svart låda med ett rutnät av små emissive-lampor.
// ─────────────────────────────────────────────────────────────
export function createServerRack({ width = 0.6, depth = 0.6, height = 1.8 } = {}) {
  const rack = new THREE.Group()

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.6 })
  const unitMat  = new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.5, metalness: 0.3 })
  const ventMat  = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.9 })

  // ── stomme – står på fötter, därav lyftet ──
  const footH = 0.04
  const bodyH = height - footH
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, bodyH, depth), frameMat)
  body.position.y = footH + bodyH / 2
  rack.add(body)

  // fyra fötter i hörnen
  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, footH, 10), ventMat)
    foot.position.set(fx * (width / 2 - 0.06), footH / 2, fz * (depth / 2 - 0.06))
    rack.add(foot)
  }

  // ── serverenheter staplade i fronten (BookShelf-mönstret:
  //    en while-loop fyller utrymmet tills det är slut) ──
  const ledStates = [] // { mat, speed, phase, threshold } för blinket
  const ledColors = [0x2ecc71, 0xf1c40f, 0xe74c3c, 0x3498db]
  const unitW = width * 0.86
  const frontZ = depth / 2
  const areaTop = height - 0.08
  let y = footH + 0.06

  while (y < areaTop - 0.09) {
    const unitH = Math.random() < 0.3 ? 0.17 : 0.08 // ibland en dubbelhög enhet
    if (y + unitH > areaTop) break

    // frontpanel som sticker ut en aning ur stommen
    const unit = new THREE.Mesh(new THREE.BoxGeometry(unitW, unitH, 0.02), unitMat)
    unit.position.set(0, y + unitH / 2, frontZ + 0.01)
    rack.add(unit)

    // "rack-öron" – fästen längst ut på varje enhet
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.02, unitH * 0.7, 0.014), ventMat)
      ear.position.set(sx * (unitW / 2 - 0.025), y + unitH / 2, frontZ + 0.021)
      rack.add(ear)
    }

    // ventilationsgaller på enhetens vänstra del
    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(unitW * 0.42, unitH * 0.55, 0.006),
      ventMat
    )
    vent.position.set(-unitW * 0.2, y + unitH / 2, frontZ + 0.024)
    rack.add(vent)

    // lampor på högra delen – egen kopia av materialet per lampa,
    // annars blinkar alla i takt (material delas annars gärna)
    const ledCount = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < ledCount; i++) {
      const c = ledColors[Math.floor(Math.random() * ledColors.length)]
      const mat = new THREE.MeshStandardMaterial({
        color: c, emissive: c, emissiveIntensity: 1.3,
      })
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.008), mat)
      led.position.set(unitW * 0.1 + i * 0.045, y + unitH / 2, frontZ + 0.025)
      rack.add(led)

      // ~70 % av lamporna blinkar, resten lyser fast
      if (Math.random() < 0.7) {
        ledStates.push({
          mat,
          speed: 2 + Math.random() * 9,               // hur snabbt
          phase: Math.random() * Math.PI * 2,          // förskjutning
          threshold: Math.random() * 0.8 - 0.2,        // hur ojämnt av/på
        })
      }
    }

    y += unitH + 0.015 // glipa till nästa enhet
  }

  // ── ventilationsspringor på sidorna ──
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.008, depth * 0.6), ventMat)
      slot.position.set(sx * (width / 2 + 0.002), height * 0.55 + i * 0.03, 0)
      rack.add(slot)
    }
  }

  // ── blinket: körs automatiskt varje bildruta som racket syns ──
  body.onBeforeRender = () => {
    const t = performance.now() / 1000 // sekunder
    for (const s of ledStates) {
      const on = Math.sin(t * s.speed + s.phase) > s.threshold
      s.mat.emissiveIntensity = on ? 1.5 : 0.12
    }
  }

  return shadowify(rack)
}

// ─────────────────────────────────────────────────────────────
// Klassisk radio – träkabinett, tygklädd högtalare, bakgrundsbelyst
// frekvensskala med flyttbar visare, två vred och teleskopantenn.
// Fristående objekt (som Laptop): ställs ovanpå möbler manuellt.
// ─────────────────────────────────────────────────────────────
export function createRadio({ width = 0.5, color = 0x6b4426 } = {}) {
  const radio = new THREE.Group()
  const s = width / 0.5 // skalfaktor: designen är ritad för bredden 0.5
  const height = 0.3 * s
  const depth = 0.18 * s

  const woodMat  = new THREE.MeshStandardMaterial({ color, roughness: 0.35 })
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xd9c9a3, roughness: 0.55 })
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x30261c, roughness: 0.95 })
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb08d3e, roughness: 0.3, metalness: 0.6 })

  // ── kabinettet, stående på små fötter ──
  const footH = 0.02 * s
  const bodyH = height - footH
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, bodyH, depth), woodMat)
  body.position.y = footH + bodyH / 2
  radio.add(body)

  for (const fx of [-1, 1]) {
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012 * s, 0.016 * s, footH, 10), brassMat)
    foot.position.set(fx * (width / 2 - 0.05 * s), footH / 2, 0)
    radio.add(foot)
  }

  // ── krämfärgad frontpanel som ger fasaden djup ──
  const frontZ = depth / 2
  const face = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.92, bodyH * 0.82, 0.012 * s), creamMat)
  face.position.set(0, footH + bodyH / 2, frontZ + 0.006 * s)
  radio.add(face)

  // ── högtalarparti till vänster: mörkt tyg bakom träribbor ──
  const spkX = -width * 0.22
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.38, bodyH * 0.6, 0.006 * s), clothMat)
  cloth.position.set(spkX, footH + bodyH / 2, frontZ + 0.013 * s)
  radio.add(cloth)

  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.016 * s, bodyH * 0.6, 0.008 * s), woodMat)
    slat.position.set(spkX - width * 0.152 + i * width * 0.076,
      footH + bodyH / 2, frontZ + 0.016 * s)
    radio.add(slat)
  }

  // ── frekvensskalan: canvas-textur (Board-face-tekniken i miniatyr) ──
  function dialMaterial() {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 96
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#f3e6c2'
    ctx.fillRect(0, 0, 256, 96)
    ctx.strokeStyle = '#3a2f22'
    ctx.fillStyle = '#3a2f22'
    ctx.lineWidth = 2
    ctx.font = '18px serif'
    ctx.textAlign = 'center'
    const labels = ['55', '70', '90', '110', '140', '160']
    for (let i = 0; i < 21; i++) {
      const x = 14 + i * (228 / 20)
      const long = i % 4 === 0 // var fjärde streck är långt och får en siffra
      ctx.beginPath()
      ctx.moveTo(x, 96)
      ctx.lineTo(x, long ? 58 : 74)
      ctx.stroke()
      if (long) ctx.fillText(labels[i / 4], x, 40)
    }
    ctx.font = '14px serif'
    ctx.fillText('kHz', 128, 18)
    const tex = new THREE.CanvasTexture(canvas)
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffc97a, emissiveIntensity: 0.35, emissiveMap: tex,
    })
  }

  const dialW = width * 0.34
  const dialH = bodyH * 0.26
  const dialX = width * 0.24
  const dialY = footH + bodyH * 0.66
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(dialW, dialH), dialMaterial())
  dial.position.set(dialX, dialY, frontZ + 0.014 * s)
  radio.add(dial)

  const dialFrame = new THREE.Mesh(
    new THREE.BoxGeometry(dialW + 0.02 * s, dialH + 0.02 * s, 0.006 * s), brassMat)
  dialFrame.position.set(dialX, dialY, frontZ + 0.01 * s)
  radio.add(dialFrame)

  // ── visaren: EGEN mesh, inte målad – den ska flyttas vid stationsbyte ──
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.004 * s, dialH * 0.9, 0.003 * s),
    new THREE.MeshStandardMaterial({ color: 0xc0392b })
  )
  const stationOffsets = [-dialW * 0.32, dialW * 0.05, dialW * 0.36]
  needle.position.set(dialX + stationOffsets[0], dialY, frontZ + 0.017 * s)
  radio.add(needle)

  // ── två vred under skalan; grupp per vred så de kan snurras senare ──
  function makeKnob() {
    const knob = new THREE.Group()
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028 * s, 0.03 * s, 0.02 * s, 16), brassMat)
    disc.rotation.x = Math.PI / 2 // fäll cylindern så den pekar ut ur fronten
    knob.add(disc)
    const marker = new THREE.Mesh( // liten urtagslinje – gör rotation SYNLIG
      new THREE.BoxGeometry(0.004 * s, 0.018 * s, 0.004 * s),
      new THREE.MeshStandardMaterial({ color: 0x2b2118 }))
    marker.position.set(0, 0.007 * s, 0.011 * s)
    knob.add(marker)
    return knob
  }

  const tuningKnob = makeKnob()
  tuningKnob.position.set(dialX - width * 0.09, footH + bodyH * 0.26, frontZ + 0.02 * s)
  radio.add(tuningKnob)

  const volumeKnob = makeKnob()
  volumeKnob.position.set(dialX + width * 0.09, footH + bodyH * 0.26, frontZ + 0.02 * s)
  radio.add(volumeKnob)

  // ── teleskopantenn: pivot-grupp (hinge-mönstret) + avsmalnande segment ──
  const antenna = new THREE.Group()
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcccfd4, roughness: 0.25, metalness: 0.8 })
  const segments = [[0.005, 0.15], [0.0035, 0.14], [0.0022, 0.13]] // [radie, längd]
  let yAcc = 0
  for (const [r, len] of segments) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * s, r * s, len * s, 8), chromeMat)
    seg.position.y = yAcc + (len * s) / 2
    antenna.add(seg)
    yAcc += len * s * 0.9 // 10 % överlapp – segmenten "sitter i" varandra
  }
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.006 * s, 8, 8), chromeMat)
  tip.position.y = yAcc + 0.06 * s
  antenna.add(tip)

  antenna.position.set(-width / 2 + 0.04 * s, height - 0.01 * s, -depth / 2 + 0.03 * s)
  antenna.rotation.z = 0.45  // lutad åt sidan...
  antenna.rotation.x = -0.25 // ...och lätt bakåt
  radio.add(antenna)

  // ── kontrakt för kommande interaktion ──
  radio.userData = { needle, tuningKnob, volumeKnob, dialX, stationOffsets, station: 0 }

  return shadowify(radio)
}

// ─────────────────────────────────────────────────────────────
// Kaffebryggare – bänkobjekt (ställs ovanpå möbler, som radion).
// ─────────────────────────────────────────────────────────────
export function createCoffeeMaker({ width = 0.3, color = 0x2e2e33 } = {}) {
  const maker = new THREE.Group()
  const s = width / 0.3
  const depth = 0.26 * s
  const height = 0.38 * s

  const bodyMat  = new THREE.MeshStandardMaterial({ color, roughness: 0.4 })
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9a9aa0, metalness: 0.6, roughness: 0.3 })
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd8ecf2, transparent: true, opacity: 0.25, roughness: 0.05,
    side: THREE.DoubleSide, depthWrite: false,
  })
  const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x2f1a0d, roughness: 0.3 })

  // bottenplatta med varmhållningsplatta
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05 * s, depth), bodyMat)
  base.position.y = 0.025 * s
  maker.add(base)

  const hotplate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085 * s, 0.085 * s, 0.008 * s, 20),
    new THREE.MeshStandardMaterial({
      color: 0x1a1a1c, emissive: 0x8a2f10, emissiveIntensity: 0.35, // varm glöd
    })
  )
  hotplate.position.set(0, 0.054 * s, depth * 0.14)
  maker.add(hotplate)

  // ryggpelare + bryggöverhäng
  const column = new THREE.Mesh(
    new THREE.BoxGeometry(width, height - 0.05 * s, 0.09 * s), bodyMat)
  column.position.set(0, 0.05 * s + (height - 0.05 * s) / 2, -depth / 2 + 0.045 * s)
  maker.add(column)

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.92, 0.09 * s, depth * 0.75), bodyMat)
  head.position.set(0, height - 0.045 * s, -depth * 0.1)
  maker.add(head)

  // munstycke under huvudet
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012 * s, 0.008 * s, 0.03 * s, 10), steelMat)
  nozzle.position.set(0, height - 0.1 * s, depth * 0.14)
  maker.add(nozzle)

  // kannan: glas ytterst, kaffe innerst (flask-lärdomen), handtag + lock
  const carafe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 * s, 0.075 * s, 0.14 * s, 16), glassMat)
  carafe.position.set(0, 0.058 * s + 0.07 * s, depth * 0.14)
  carafe.renderOrder = 1
  maker.add(carafe)

 // kaffet: origo i BOTTEN (geometry.translate), så scale.y växer uppåt
  // som stigande kaffe – centrum-origo hade lyft botten vid skalning
  const coffeeGeo = new THREE.CylinderGeometry(0.064 * s, 0.069 * s, 0.07 * s, 16)
  coffeeGeo.translate(0, 0.035 * s, 0) // halva höjden upp → origo vid botten
  const coffee = new THREE.Mesh(coffeeGeo, coffeeMat)
  coffee.position.set(0, 0.058 * s, depth * 0.14) // position = kannans BOTTEN nu
  maker.add(coffee)

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072 * s, 0.072 * s, 0.015 * s, 16), bodyMat)
  lid.position.set(0, 0.058 * s + 0.147 * s, depth * 0.14)
  maker.add(lid)

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.015 * s, 0.1 * s, 0.03 * s), bodyMat)
  handle.position.set(0.095 * s, 0.058 * s + 0.07 * s, depth * 0.14)
  maker.add(handle)

  // logga + display + knapp på huvudets front
  function logoMaterial(text, bg, fg) {
    const canvas = document.createElement('canvas')
    canvas.width = 128; canvas.height = 32
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 128, 32)
    ctx.font = 'bold 16px sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillStyle = fg; ctx.fillText(text, 64, 17)
    return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) })
  }
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1 * s, 0.025 * s), logoMaterial('BRYGGO 60', '#2e2e33', '#c8c8cc'))
  logo.position.set(0, height - 0.045 * s, -depth * 0.1 + depth * 0.375 + 0.002)
  maker.add(logo)

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.006 * s, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe74c3c, emissive: 0xe74c3c, emissiveIntensity: 1.4 })
  )
  led.position.set(width * 0.32, height - 0.045 * s, -depth * 0.1 + depth * 0.375 + 0.004)
  maker.add(led)

  maker.userData = { hotplate, led, coffee } // för framtida brygg-interaktion
  return shadowify(maker)
}

// ─────────────────────────────────────────────────────────────
// Väggklocka – VÄGGOBJEKT: origo i baksidans mitt, växer ut i +z.
// Visarna går i realtid via onBeforeRender.
// ─────────────────────────────────────────────────────────────
export function createWallClock({ radius = 0.22 } = {}) {
  const clock = new THREE.Group()

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.035, 32),
    new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.4 })
  )
  rim.rotation.x = Math.PI / 2 // fäll cylindern så den ligger mot väggen
  rim.position.z = 0.0175
  clock.add(rim)

  // urtavla: canvas med streck och siffror
  const canvas = document.createElement('canvas')
  canvas.width = 256; canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f2ecdd'
  ctx.beginPath(); ctx.arc(128, 128, 128, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#333'; ctx.fillStyle = '#333'
  ctx.font = 'bold 26px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const long = i % 5 === 0
    ctx.lineWidth = long ? 3 : 1
    ctx.beginPath()
    ctx.moveTo(128 + Math.sin(a) * 118, 128 - Math.cos(a) * 118)
    ctx.lineTo(128 + Math.sin(a) * (long ? 100 : 110), 128 - Math.cos(a) * (long ? 100 : 110))
    ctx.stroke()
    if (long) {
      const n = i / 5 === 0 ? 12 : i / 5
      ctx.fillText(String(n), 128 + Math.sin(a) * 82, 128 - Math.cos(a) * 82)
    }
  }
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 32),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) })
  )
  face.position.z = 0.036
  clock.add(face)

  // visare: en mesh per pivot, förskjuten så pivoten sitter i visarens ÄNDE
  function makeHand(len, w, color, z) {
    const pivot = new THREE.Group()
    const hand = new THREE.Mesh(
      new THREE.BoxGeometry(w, len, 0.004),
      new THREE.MeshStandardMaterial({ color })
    )
    hand.position.y = len / 2 - w // sticker ut lite bakom centrum, som riktiga visare
    pivot.add(hand)
    pivot.position.z = z
    return pivot
  }
  const hourHand   = makeHand(radius * 0.5,  0.014, 0x222222, 0.040)
  const minuteHand = makeHand(radius * 0.72, 0.010, 0x222222, 0.044)
  const secondHand = makeHand(radius * 0.78, 0.004, 0xc0392b, 0.048)
  clock.add(hourHand, minuteHand, secondHand)

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12),
    new THREE.MeshStandardMaterial({ color: 0xc0392b })
  )
  hub.rotation.x = Math.PI / 2
  hub.position.z = 0.05
  clock.add(hub)

  // realtid: negativ rotation = medurs sett framifrån (+z)
  face.onBeforeRender = () => {
    const t = new Date()
    const sec = t.getSeconds() + t.getMilliseconds() / 1000
    const min = t.getMinutes() + sec / 60
    const hr  = (t.getHours() % 12) + min / 60
    secondHand.rotation.z = -(sec / 60) * Math.PI * 2
    minuteHand.rotation.z = -(min / 60) * Math.PI * 2
    hourHand.rotation.z   = -(hr / 12) * Math.PI * 2
  }

  clock.userData = { hourHand, minuteHand, secondHand }
  return shadowify(clock)
}

// ─────────────────────────────────────────────────────────────
// Strömbrytare – VÄGGOBJEKT. Vippan sitter på en hinge-grupp;
// framtida interaktion vinklar bara hinge.rotation.x.
// ─────────────────────────────────────────────────────────────
export function createLightSwitch({ color = 0xe6e3dc } = {}) {
  const sw = new THREE.Group()
  const plateMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 })

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.012), plateMat)
  plate.position.z = 0.006
  sw.add(plate)

  const hinge = new THREE.Group() // gångjärn i vippans mitt
  hinge.position.z = 0.012
  const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.012), plateMat)
  rocker.position.z = 0.006
  hinge.add(rocker)
  hinge.rotation.x = 0.12 // "på"-läge: överkanten intryckt
  sw.add(hinge)

  sw.userData = { hinge, on: true } // interaktion: hinge.rotation.x = ±0.12
  return shadowify(sw)
}

// ─────────────────────────────────────────────────────────────
// Kodpanel/larmdosa – VÄGGOBJEKT. Display + knappsats + status-LED.
// ─────────────────────────────────────────────────────────────
export function createKeypad({ color = 0x3a3a40 } = {}) {
  const pad = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  const keyMat  = new THREE.MeshStandardMaterial({ color: 0xd8d8dc, roughness: 0.4 })

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.15, 0.018), bodyMat)
  plate.position.z = 0.009
  pad.add(plate)

  const display = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.02, 0.004),
    new THREE.MeshStandardMaterial({ color: 0x14331e, emissive: 0x35c96a, emissiveIntensity: 0.8 })
  )
  display.position.set(0, 0.05, 0.019)
  pad.add(display)

  // status-lampor: röd (larmat) lyser, grön väntar på rätt kod
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xe74c3c, emissive: 0xe74c3c, emissiveIntensity: 1.4 })
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x2ecc71, emissive: 0x2ecc71, emissiveIntensity: 0.1 })
  const redLed = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), redMat)
  redLed.position.set(-0.015, 0.068, 0.019)
  pad.add(redLed)
  const greenLed = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), greenMat)
  greenLed.position.set(0.015, 0.068, 0.019)
  pad.add(greenLed)

  // knappsats 3×4
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.006), keyMat)
      key.position.set((c - 1) * 0.024, 0.028 - r * 0.021, 0.021)
      pad.add(key)
    }
  }

  pad.userData = { redMat, greenMat, display } // larm av/på = byt intensitet
  return shadowify(pad)
}

// ─────────────────────────────────────────────────────────────
// Skärm/TV/monitor. mount väljer upphängning:
//   'stand' – fot, BÄNKOBJEKT (ställs ovanpå möbler, origo i botten)
//   'wall'  – platt VÄGGOBJEKT (origo i baksidan, växer ut i +z)
//   'arm'   – ledad arm, VÄGGOBJEKT (övervakningsmonitor-stil)
// video: '/video/klipp.mp4' ger rörlig bild (VideoTexture).
// feed (utan video): 'bars' = testbild, 'cctv' = övervakningsbild
// med REALTIDSKLOCKA och blinkande REC (väggklockans teknik, i textur).
// ─────────────────────────────────────────────────────────────
export function createScreen({
  width = 0.55,
  mount = 'stand',
  video = null,
  feed = 'bars',
  color = 0x1c1c1e,
} = {}) {
  const screen = new THREE.Group()
  const h = width * 9 / 16 // 16:9
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  const armMat = new THREE.MeshStandardMaterial({
    color: 0x8f939a, metalness: 0.5, roughness: 0.35, // LJUS metall – ska synas mot väggen
  })

  // ── bildytan ──
  let faceMap
  let videoEl = null
  let updateFeed = null // sätts av cctv-läget
  let lurkerRef = null  // sätts av cctv-läget – cctv-skärmar kan hemsökas

  if (video) {
    videoEl = document.createElement('video')
    videoEl.src = video
    videoEl.muted = true       // KRAV: webbläsare autospelar bara tyst video
    videoEl.loop = true
    videoEl.playsInline = true
    videoEl.play()
    faceMap = new THREE.VideoTexture(videoEl)
  } else if (feed === 'cctv') {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 144
    const ctx = canvas.getContext('2d')
    const tex = new THREE.CanvasTexture(canvas)

    // Lurkern: regisseras UTIFRÅN via userData-kontraktet (som lås-dekoratorn –
    // skärmen vet inget om varför eller när). visible flippas av världen.
    // Lurkern: tillståndsmaskin med faser i stället för en boolesk.
    // phase: 'hidden' | 'doorway' (vaggar i dörren) | 'approach' (kommer
    // närmare i hackiga steg) | 'gone'. Regisseras utifrån via play().
    const lurker = {
      phase: 'hidden',
      phaseStart: 0,
      play() { // hela sekvensen: dörr 5 s → närmande 4 s → borta
        lurker.phase = 'doorway'
        lurker.phaseStart = performance.now() / 1000
      },
      boot() { // uppstartssprak utan gestalt – används när skärmen slås på
        lurker.phase = 'boot'
        lurker.phaseStart = performance.now() / 1000
      },
      tick() { // fasklockan: pulsas från RUMMETS onFrame, aldrig från
               // onBeforeRender – den fryser när skärmen inte renderas,
               // och tid som fryser när man tittar bort är en bugg (jfr
               // bryggaren), inte en skräckeffekt.
        const t = performance.now() / 1000
        const inPhase = t - lurker.phaseStart
        if (lurker.phase === 'boot' && inPhase > 1.2) lurker.phase = 'hidden'
        else if (lurker.phase === 'doorway' && inPhase > 5) {
          lurker.phase = 'approach'
          lurker.phaseStart = t
        } else if (lurker.phase === 'approach' && inPhase > 4) {
          lurker.phase = 'stare' // framme. och den tittar rakt in i kameran.
          lurker.phaseStart = t
        } else if (lurker.phase === 'stare' && inPhase > 1.5) {
          lurker.phase = 'hidden'
        }
      },
    }
    lurkerRef = lurker

    const drawLurker = () => {
      const t = performance.now() / 1000
      const inPhase = t - lurker.phaseStart

      if (lurker.phase === 'boot') {
        if (inPhase > 1.2) lurker.phase = 'hidden'
        return // bara sprak, ingen gestalt
      }

      // fasövergångar: tiden driver, som kaffebryggaren
     if (lurker.phase === 'doorway' && inPhase > 5) {
        lurker.phase = 'approach'
        lurker.phaseStart = t
      } else if (lurker.phase === 'approach' && inPhase > 4) {
        lurker.phase = 'stare' // framme. och den tittar rakt in i kameran.
        lurker.phaseStart = t
      } else if (lurker.phase === 'stare' && inPhase > 1.5) {
        lurker.phase = 'hidden'
        return
      }

      // närhet 0–1: 0 = i dörren, 1 = obehagligt nära kameran
      let close = 0
      let sway = 0
      if (lurker.phase === 'doorway') {
        sway = Math.sin(t * 1.1) * 1.5 // långsam vaggning – DET ögat fångar
      } else if (lurker.phase === 'approach') {
        close = Math.min(inPhase / 3.5, 1) * 0.55 // närmandet slutar där staren tar vid
        close = Math.floor(close * 4) / 4 // KVANTISERAT: fyra hackiga kliv, ingen glidning
      } else if (lurker.phase === 'stare') {
        close = 0.55 // nära nog att dominera bilden – men hela huvudet i bild
      }

      // perspektiv: närmare = större och lägre i bild
      const scale = 1 + close * 5           // upp till 6× dörrstorleken
      const cx = 128 + sway
      const footY = 83 + close * 58          // fötterna vandrar ner mot bildkanten
      const bodyW = 6 * scale, bodyH = 22 * scale

      ctx.fillStyle = close > 0.5 ? '#08090b' : '#0d0f12' // mörknar när den närmar sig
      ctx.fillRect(cx - bodyW / 2, footY - bodyH, bodyW, bodyH)          // kropp
      ctx.beginPath()                                                     // huvud
      ctx.ellipse(cx, footY - bodyH - 3 * scale, 2.5 * scale, 4 * scale, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(cx - bodyW / 2 - 2 * scale, footY - bodyH * 0.85,      // armar:
        2 * scale, bodyH * 0.62)                                          // för långa,
      ctx.fillRect(cx + bodyW / 2, footY - bodyH * 0.85,
        2 * scale, bodyH * 0.62)
      // blicken: två svagt lysande punkter – det enda ljusa i gestalten.
      // Bara i stare-fasen. Den vet att du tittar.
      if (lurker.phase === 'stare') {
        const headY = footY - bodyH - 3 * scale
        const eyeGap = 1.1 * scale
        ctx.fillStyle = '#c8cfd6' // kallt gråvitt – reflekterande, inte självlysande
        ctx.beginPath()
        ctx.ellipse(cx - eyeGap, headY - 0.5 * scale, 0.55 * scale, 0.8 * scale, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(cx + eyeGap, headY - 0.5 * scale, 0.55 * scale, 0.8 * scale, 0, 0, Math.PI * 2)
        ctx.fill()
      }                                            // stilla
    }

    let lastSec = -1
    const draw = () => {
      // gråskale-korridor: golv, flyktlinjer, en dörr långt bort
      ctx.fillStyle = '#252a30'
      ctx.fillRect(0, 0, 256, 144)
      ctx.fillStyle = '#3a4048'
      ctx.beginPath()
      ctx.moveTo(0, 144); ctx.lineTo(96, 82); ctx.lineTo(160, 82); ctx.lineTo(256, 144)
      ctx.closePath(); ctx.fill()
      ctx.strokeStyle = '#4c545e'
      for (const x of [30, 226]) {
        ctx.beginPath(); ctx.moveTo(x, 144)
        ctx.lineTo(x < 128 ? 106 : 150, 84); ctx.stroke()
      }
      ctx.fillStyle = '#1a1e23'
      ctx.fillRect(112, 46, 32, 38) // dörren i fonden
      if (lurker.phase !== 'hidden') drawLurker()
      // lite sensorbrus
      ctx.fillStyle = 'rgba(255,255,255,0.06)'
      for (let i = 0; i < 40; i++) {
        ctx.fillRect(Math.random() * 256, Math.random() * 144, 1, 1)
      }
      // overlay: kamera-ID, REALTID, REC-prick som blinkar sekundvis
      const t = new Date()
      ctx.font = 'bold 11px monospace'
      ctx.textAlign = 'left'
      ctx.fillStyle = '#cfd4da'
      ctx.fillText('CAM 03  KORRIDOR N', 8, 16)
      ctx.fillText(t.toLocaleTimeString('sv-SE'), 8, 136)
      if (t.getSeconds() % 2 === 0) {
        ctx.fillStyle = '#e74c3c'
        ctx.beginPath(); ctx.arc(236, 12, 5, 0, Math.PI * 2); ctx.fill()
        ctx.fillText('REC', 204, 16)
      }
      // ── störningar: signalen mår dåligt när den är nära ──
      if (lurker.phase !== 'hidden' && lurker.phase !== 'doorway') {
        const severity = lurker.phase === 'approach' ? 0.4 : 1
        // ryckande ränder: rader klipps ut och skjuts i sidled (klassisk glitch)
        for (let i = 0; i < 5 * severity; i++) {
          const y = Math.floor(Math.random() * 140)
          const band = ctx.getImageData(0, y, 256, 2 + Math.random() * 3)
          ctx.putImageData(band, (Math.random() - 0.5) * 22 * severity, y)
        }
        // brusexplosion ovanpå
        ctx.fillStyle = `rgba(255,255,255,${0.04 + 0.08 * severity})`
        for (let i = 0; i < 120 * severity; i++) {
          ctx.fillRect(Math.random() * 256, Math.random() * 144, 2, 1)
        }
        // vit blixt i exakt ögonblicket blicken tänds – den perifera signalen
        if (lurker.phase === 'stare' &&
            performance.now() / 1000 - lurker.phaseStart < 0.1) {
          ctx.fillStyle = 'rgba(230,235,240,0.75)'
          ctx.fillRect(0, 0, 256, 144)
        }
      }
      tex.needsUpdate = true // ladda upp den nya bilden till GPU:n
    }
    draw()

    // väggklockans realtidsteknik, fast på en TEXTUR: rita om vid nytt sekundslag
    updateFeed = () => {
      const sec = new Date().getSeconds()
      if (sec !== lastSec || lurker.phase !== 'hidden') { lastSec = sec; draw() }
    }
    faceMap = tex
  } else {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 144
    const ctx = canvas.getContext('2d')
    const bars = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000',
                  '#c000c0', '#c00000', '#0000c0']
    const bw = 256 / bars.length
    bars.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(i * bw, 0, bw + 1, 100) })
    ctx.fillStyle = '#111'
    ctx.fillRect(0, 100, 256, 44)
    ctx.font = 'bold 13px monospace'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ddd'
    ctx.fillText('LUMIO • INGEN SIGNAL', 128, 126)
    faceMap = new THREE.CanvasTexture(canvas)
  }
  faceMap.colorSpace = THREE.SRGBColorSpace

  // ── panelen: ram + bildyta + standby-LED ──
  const panel = new THREE.Group()
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(width, h, 0.035), bodyMat)
  panel.add(bezel)

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.94, h * 0.9),
    new THREE.MeshStandardMaterial({
      map: faceMap, roughness: 0.2,
      emissive: 0xffffff, emissiveIntensity: 0.85, emissiveMap: faceMap,
    })
  )
  face.position.z = 0.019
  if (updateFeed) face.onBeforeRender = updateFeed // klockan tickar bara när skärmen syns
  panel.add(face)

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.005, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x2ecc71, emissive: 0x2ecc71, emissiveIntensity: 1.3 })
  )
  led.position.set(width * 0.42, -h / 2 + 0.015, 0.019)
  panel.add(led)

  // ── upphängningen ──
  if (mount === 'stand') {
    const footH = 0.02
    const neckH = 0.06
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(width * 0.16, width * 0.2, footH, 16), bodyMat)
    foot.position.y = footH / 2
    screen.add(foot)
    const neck = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, neckH + 0.02, 0.025), bodyMat)
    neck.position.y = footH + neckH / 2
    screen.add(neck)
    panel.position.y = footH + neckH + h / 2
  } else if (mount === 'wall') {
    panel.position.z = 0.02
  } else { // 'arm' – rejäl tvåledad arm som SYNS
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.025), armMat)
    plate.position.z = 0.012
    screen.add(plate)
    for (const dy of [-0.06, 0.06]) { // två skruvskallar på plattan
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8), bodyMat)
      bolt.rotation.x = Math.PI / 2
      bolt.position.set(0, dy, 0.028)
      screen.add(bolt)
    }
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 12), armMat)
    seg1.rotation.x = Math.PI / 2
    seg1.position.z = 0.14
    screen.add(seg1)
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), bodyMat) // MÖRK led = kontrast
    elbow.position.z = 0.27
    screen.add(elbow)
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 12), armMat)
    seg2.rotation.x = Math.PI / 2 + 0.45 // viker tydligt nedåt
    seg2.position.set(0, -0.045, 0.35)
    screen.add(seg2)
    panel.position.set(0, -0.1, 0.44)
    panel.rotation.x = 0.3 // tittar ner mot betraktaren, CCTV-stil
  }
  screen.add(panel)

  screen.userData = { video: videoEl, face }
  screen.userData.lurker = lurkerRef // null för icke-cctv-skärmar
  return shadowify(screen)
}

// ─────────────────────────────────────────────────────────────
// Övervakningskamera – VÄGGOBJEKT: origo i baksidans mitt, växer
// ut i +z. Huset hänger på en pivot (tilt-param = blick nedåt).
// Röd diod blinkar långsamt (printerns onBeforeRender-teknik).
// ─────────────────────────────────────────────────────────────
export function createSurveillanceCamera({ color = 0xe8e9eb, tilt = 0.5 } = {}) {
  const cam = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d1d20, roughness: 0.6 })

  // väggplatta + kort arm
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.02), bodyMat)
  plate.position.z = 0.01
  cam.add(plate)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 10), bodyMat)
  arm.rotation.x = Math.PI / 2
  arm.position.z = 0.07
  cam.add(arm)

  // pivot: allt som "tittar" hänger här – tilt vinklar blicken nedåt
  const pivot = new THREE.Group()
  pivot.position.z = 0.12
  pivot.rotation.x = tilt
  cam.add(pivot)

  // avlångt hus med solskärm över nosen
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.2), bodyMat)
  body.position.z = 0.08
  pivot.add(body)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.1), bodyMat)
  hood.position.set(0, 0.042, 0.14)
  pivot.add(hood)

  // lins: mörk ring + blank glasyta längst fram
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.03, 14), darkMat)
  ring.rotation.x = Math.PI / 2
  ring.position.z = 0.19
  pivot.add(ring)
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.02, 14),
    new THREE.MeshStandardMaterial({ color: 0x0a1420, roughness: 0.05, metalness: 0.4 })
  )
  lens.position.z = 0.206
  pivot.add(lens)

  // REC-diod ovanpå huset, blinkar sekundlångsamt
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xe74c3c, emissive: 0xe74c3c, emissiveIntensity: 1.4 })
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), ledMat)
  led.position.set(0, 0.042, 0.02)
  pivot.add(led)

  body.onBeforeRender = () => {
    if (cam.userData.awake) { ledMat.emissiveIntensity = 1.8; return } // fast sken: någon tittar NU
    const t = performance.now() / 1000
    ledMat.emissiveIntensity = Math.sin(t * 3) > 0.5 ? 1.6 : 0.1 // blink: bara en kamera på timer
  }

  // exponeras för rummet: pivoten är kamerans nacke, awake dess tillstånd.
  // Fabriken förblir dum – VAD blicken följer bestämmer rummet.
  cam.userData.pivot = pivot
  cam.userData.tilt = tilt
  cam.userData.awake = false
  return shadowify(cam)
}

// ─────────────────────────────────────────────────────────────
// Generell engångsljudshjälpare: returnerar en play-funktion.
// Buffer-vakt + omstart vid snabbtryck, som vattenkylaren.
// ─────────────────────────────────────────────────────────────
export function createOneShotSound(object, listener, url, volume = 0.7) {
  const sound = new THREE.Audio(listener)
  sound.setLoop(false)
  sound.setVolume(volume)
  object.add(sound)
  const loader = new THREE.AudioLoader()
  let buffer = null
  return () => {
    if (sound.isPlaying) sound.stop()
    if (buffer) { sound.setBuffer(buffer); sound.play() }
    else loader.load(url, (b) => { buffer = b; sound.setBuffer(b); sound.play() })
  }
}

// ─────────────────────────────────────────────────────────────
// Vattenkylare = engångsljud + interaktion. All buffer-logik
// bor numera i createOneShotSound; detta är bara wiring.
// ─────────────────────────────────────────────────────────────
export function addWaterCoolerSound(cooler, listener) {
  const play = createOneShotSound(cooler, listener, '/audio/drink.mp3', 0.6)
  cooler.userData.label = 'Drick vatten'
  cooler.userData.onInteract = play
}