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
export function createPrinter({ width = 0.5, depth = 0.45, height = 0.35, color = 0x3a3a3d } = {}) {
  const printer = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a })

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), bodyMat)
  body.position.y = height / 2
  printer.add(body)

  // pappersfack som sticker ut framtill
  const tray = new THREE.Mesh(new THREE.BoxGeometry(width * 0.8, 0.03, 0.12), darkMat)
  tray.position.set(0, height * 0.3, depth / 2 + 0.06)
  printer.add(tray)

  // kontrollpanel + statuslampa (emissive, som lampans glödlampa)
  const panel = new THREE.Mesh(new THREE.BoxGeometry(width * 0.3, 0.02, 0.08), darkMat)
  panel.position.set(width * 0.25, height + 0.01, depth * 0.25)
  printer.add(panel)

  const light = new THREE.Mesh(
    new THREE.SphereGeometry(0.01, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x4caf50, emissive: 0x4caf50, emissiveIntensity: 1.5 })
  )
  light.position.set(width * 0.25, height + 0.02, depth * 0.15)
  printer.add(light)

  return shadowify(printer)
}

// ─────────────────────────────────────────────────────────────
// Automat – hög låda med genomskinlig glasfront (samma teknik
// som glasväggen) och antydda produktrader innanför.
// ─────────────────────────────────────────────────────────────
export function createVendingMachine({ width = 0.9, depth = 0.7, height = 1.9, color = 0xb02c2c } = {}) {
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
    ctx.fillText('SNACKS', 128, 34)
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