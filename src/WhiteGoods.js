import * as THREE from 'three'

function shadowify(group) {
  group.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })
  return group
}

// ── delad hjälpare: kakelmaterial. Ritar MINSTA möjliga enhet
//    (2×2 plattor i schack) och låter GPU:n upprepa den sömlöst. ──
function tileMaterial({
  colorA = '#eceae4', colorB = '#d2d8da', grout = '#9aa0a2',
  repeatX = 1, repeatY = 1,
} = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const t = 64
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB
      ctx.fillRect(c * t, r * t, t, t)
    }
  }
  ctx.strokeStyle = grout
  ctx.lineWidth = 3
  for (let i = 0; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * t, 0); ctx.lineTo(i * t, 128); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i * t); ctx.lineTo(128, i * t); ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })
}

// ─────────────────────────────────────────────────────────────
// Kaklat golv – en LAPP som läggs ovanpå husets golv.
// tileSize = en plattas sida i meter.
// ─────────────────────────────────────────────────────────────
export function createTiledFloor({
  width = 4, depth = 4, tileSize = 0.4,
  colorA = '#eceae4', colorB = '#d2d8da',
} = {}) {
  const mat = tileMaterial({
    colorA, colorB,
    repeatX: width / (tileSize * 2),
    repeatY: depth / (tileSize * 2),
  })
  // decal-fix: bias djupvärdena mot kameran vid djuptestet
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -2 // skalar med ytans lutning mot kameran
  mat.polygonOffsetUnits = -2  // konstant grundknuff

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.02
  floor.receiveShadow = true
  return floor
}

// ─────────────────────────────────────────────────────────────
// Toalett med borste. Front (skålen) mot +z, tanken mot −z.
// ─────────────────────────────────────────────────────────────
export function createToilet({ color = 0xf5f3ee } = {}) {
  const toilet = new THREE.Group()
  const porcelain = new THREE.MeshStandardMaterial({ color, roughness: 0.15 })
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.6, roughness: 0.3 })

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.3, 16), porcelain)
  foot.scale.z = 1.2
  foot.position.y = 0.15
  toilet.add(foot)

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.16, 16), porcelain)
  bowl.scale.z = 1.25
  bowl.position.y = 0.38
  toilet.add(bowl)

  // sitsring: torus – geometrin som föds som en ring
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 12, 28), porcelain)
  seat.rotation.x = Math.PI / 2   // lägg ringen platt
  seat.scale.set(1, 1.25, 0.5)    // oval i djupled, tillplattad på höjden
  seat.position.y = 0.47
  toilet.add(seat)

  // uppfällt lock lutat mot tanken
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.03), porcelain)
  lid.position.set(0, 0.66, -0.14)
  lid.rotation.x = -0.18
  toilet.add(lid)

  // tank med lock och spolknapp
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.16), porcelain)
  tank.position.set(0, 0.62, -0.26)
  toilet.add(tank)
  const tankLid = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.18), porcelain)
  tankLid.position.set(0, 0.845, -0.26)
  toilet.add(tankLid)
  const flush = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.04), steel)
  flush.position.set(0.12, 0.865, -0.26)
  toilet.add(flush)

  // toalettborste bredvid foten
  const holder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.055, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.6 })
  )
  holder.position.set(0.34, 0.07, -0.16)
  toilet.add(holder)
  const brushHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.26, 8), steel)
  brushHandle.position.set(0.34, 0.24, -0.16)
  toilet.add(brushHandle)
  const brushKnob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), steel)
  brushKnob.position.set(0.34, 0.37, -0.16)
  toilet.add(brushKnob)

  return shadowify(toilet)
}

// ─────────────────────────────────────────────────────────────
// Handfat på pelare, varm/kall kran och tvål. Front mot +z.
// ─────────────────────────────────────────────────────────────
export function createSink({ color = 0xf5f3ee } = {}) {
  const sink = new THREE.Group()
  const porcelain = new THREE.MeshStandardMaterial({
    color, roughness: 0.15, side: THREE.DoubleSide, // skålens INSIDA ska synas
  })
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.6, roughness: 0.3 })

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.62, 12), porcelain)
  pedestal.position.y = 0.31
  sink.add(pedestal)

  // skålen: en MEDVETET öppen lathe – hålet i toppen ÄR handfatet
  const basinProfile = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.09, 0.01),
    new THREE.Vector2(0.17, 0.07),
    new THREE.Vector2(0.21, 0.13),
    new THREE.Vector2(0.24, 0.14),  // rundad kant som viker ut...
    new THREE.Vector2(0.25, 0.12),  // ...och ner
  ]
  const basin = new THREE.Mesh(new THREE.LatheGeometry(basinProfile, 24), porcelain)
  basin.scale.z = 1.15
  basin.position.y = 0.68
  sink.add(basin)

  const drain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.004, 12),
    new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 0.5 })
  )
  drain.position.y = 0.687
  sink.add(drain)

  // pip: stående rör + framåtböjd arm (två cylindrar, hinge-fritt)
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.14, 10), steel)
  riser.position.set(0, 0.87, -0.2)
  sink.add(riser)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.13, 10), steel)
  arm.rotation.x = Math.PI / 2
  arm.position.set(0, 0.935, -0.14)
  sink.add(arm)
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.03, 10), steel)
  mouth.position.set(0, 0.925, -0.08)
  sink.add(mouth)

  // varm/kall: kranvred med färgade toppar (kylarens kontrast-knep)
  function makeTap(capColor) {
    const tap = new THREE.Group()
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.05, 10), steel)
    stem.position.y = 0.025
    tap.add(stem)
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 10, 8),
      new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.4 })
    )
    cap.position.y = 0.055
    tap.add(cap)
    return tap
  }
  const coldTap = makeTap(0x2f6fd0)
  coldTap.position.set(0.09, 0.8, -0.19)
  sink.add(coldTap)
  const hotTap = makeTap(0xd03a2f)
  hotTap.position.set(-0.09, 0.8, -0.19)
  sink.add(hotTap)

  // tvål: klämd sfär på kanten
  const soap = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xe8a0b4, roughness: 0.35 })
  )
  soap.scale.set(1, 0.45, 0.68)
  soap.position.set(0.19, 0.83, -0.1)
  soap.rotation.y = 0.4
  sink.add(soap)

  return shadowify(sink)
}

// ─────────────────────────────────────────────────────────────
// Duschhörna. Rygg mot −x/−z (ställs i ett rumshörn),
// glas och öppning mot +x/+z.
// ─────────────────────────────────────────────────────────────
export function createShower({ width = 0.95, height = 2.05 } = {}) {
  const shower = new THREE.Group()
  const white = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.2 })
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.6, roughness: 0.3 })
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xcfe8f0, transparent: true, opacity: 0.16, roughness: 0.05,
    depthWrite: false, side: THREE.DoubleSide,
  })

  // duschkar med golvbrunn
  const tray = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, width), white)
  tray.position.y = 0.04
  shower.add(tray)
  const drain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.004, 12),
    new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 0.5 })
  )
  drain.position.y = 0.083
  shower.add(drain)

  // glas: hel sida mot +x, framsida mot +z med dörröppning
  const glassH = height - 0.1
  const sidePane = new THREE.Mesh(new THREE.PlaneGeometry(width, glassH), glassMat)
  sidePane.rotation.y = -Math.PI / 2
  sidePane.position.set(width / 2, 0.08 + glassH / 2, 0)
  sidePane.renderOrder = 1
  shower.add(sidePane)

  const frontW = width * 0.45 // resten är öppningen
  const frontPane = new THREE.Mesh(new THREE.PlaneGeometry(frontW, glassH), glassMat)
  frontPane.position.set(-width / 2 + frontW / 2, 0.08 + glassH / 2, width / 2)
  frontPane.renderOrder = 1
  shower.add(frontPane)

  // stolpar vid glaskanterna
  for (const [px, pz] of [
    [width / 2, -width / 2], [width / 2, width / 2],
    [-width / 2 + frontW, width / 2],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, glassH, 10), steel)
    post.position.set(px, 0.08 + glassH / 2, pz)
    shower.add(post)
  }

  // takdusch: arm från bakre hörnet + huvud med mörk undersida
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.32, 10), steel)
  arm.rotation.x = Math.PI / 2
  arm.position.set(-width * 0.15, height - 0.12, -width / 2 + 0.16)
  shower.add(arm)
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 20), steel)
  head.position.set(-width * 0.15, height - 0.13, -width / 2 + 0.32)
  shower.add(head)
  const headFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.004, 20),
    new THREE.MeshStandardMaterial({ color: 0x33363c })
  )
  headFace.position.set(-width * 0.15, height - 0.141, -width / 2 + 0.32)
  shower.add(headFace)

  // blandare på bakväggen i brösthöjd
  const mixerPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 16), steel)
  mixerPlate.rotation.x = Math.PI / 2
  mixerPlate.position.set(-width * 0.15, 1.1, -width / 2 + 0.012)
  shower.add(mixerPlate)
  const mixerKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.05, 12), steel)
  mixerKnob.rotation.x = Math.PI / 2
  mixerKnob.position.set(-width * 0.15, 1.1, -width / 2 + 0.04)
  shower.add(mixerKnob)

  shadowify(shower)
  sidePane.castShadow = false  // glas kastar inte skugga (GlassWall-regeln)
  frontPane.castShadow = false
  return shower
}

// ─────────────────────────────────────────────────────────────
// Pentry: skåpstomme, bänkskiva, diskho, två kokplattor,
// kylskåpssektion och kaklat stänkskydd. Front mot +z.
// ─────────────────────────────────────────────────────────────
export function createKitchenette({
  width = 2.4, color = 0xeceae5, counterColor = 0x44494f, upperCabinets = true,
} = {}) {
  const kitchen = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.7 })
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.6, roughness: 0.3 })

  // indragen sockel + stomme + bänkskiva som skjuter ut
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.1, 0.52), darkMat)
  plinth.position.set(0, 0.05, -0.02)
  kitchen.add(plinth)
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, 0.75, 0.6), bodyMat)
  body.position.y = 0.475
  kitchen.add(body)
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, 0.04, 0.64),
    new THREE.MeshStandardMaterial({ color: counterColor, roughness: 0.3 })
  )
  counter.position.set(0, 0.87, 0.01)
  kitchen.add(counter)

  // kaklat stänkskydd – fyller hela vägen upp till överskåpen om de finns
  const splashH = upperCabinets ? 0.56 : 0.45
  const splash = new THREE.Mesh(
    new THREE.PlaneGeometry(width, splashH),
    tileMaterial({ repeatX: width / 0.3, repeatY: splashH / 0.3 })
  )
  splash.position.set(0, 0.89 + splashH / 2, -0.29)
  kitchen.add(splash)

  // ── överskåp med luckor och bänkbelysning ──
  if (upperCabinets) {
    const upperH = 0.7
    const upperD = 0.35
    const upperY = 1.45 // underkant
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(width, upperH, upperD), bodyMat)
    upperBody.position.set(0, upperY + upperH / 2, -0.3 + upperD / 2)
    kitchen.add(upperBody)

    const m = Math.round(width / 0.6)
    const uDoorW = width / m - 0.02
    for (let i = 0; i < m; i++) {
      const x = -width / 2 + (i + 0.5) * (width / m)
      const door = new THREE.Mesh(new THREE.BoxGeometry(uDoorW, upperH - 0.04, 0.02), bodyMat)
      door.position.set(x, upperY + upperH / 2, -0.3 + upperD + 0.011)
      kitchen.add(door)
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.013, 0.013), steel)
      handle.position.set(x, upperY + 0.07, -0.3 + upperD + 0.028)
      kitchen.add(handle)
    }

    // ljuslist under skåpen – lyser upp bänkytan (kuliss, inte riktigt ljus)
    const stripLight = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.9, 0.01, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 1.2 })
    )
    stripLight.position.set(0, upperY - 0.005, -0.3 + upperD - 0.05)
    kitchen.add(stripLight)
  }

  // luckor med handtag; sista sektionen är kylskåpet
  const n = Math.round(width / 0.6)
  const doorW = width / n - 0.02
  for (let i = 0; i < n; i++) {
    const x = -width / 2 + (i + 0.5) * (width / n)
    const isFridge = i === n - 1
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, 0.62, 0.02),
      isFridge
        ? new THREE.MeshStandardMaterial({ color: 0xf0f2f4, roughness: 0.35 })
        : bodyMat
    )
    door.position.set(x, 0.47, 0.311)
    kitchen.add(door)

    const handle = new THREE.Mesh(
      isFridge
        ? new THREE.BoxGeometry(0.02, 0.4, 0.02)
        : new THREE.BoxGeometry(0.14, 0.015, 0.015),
      steel
    )
    handle.position.set(
      isFridge ? x - doorW / 2 + 0.04 : x,
      isFridge ? 0.5 : 0.74,
      0.328
    )
    kitchen.add(handle)

    if (isFridge) {
      const canvas = document.createElement('canvas')
      canvas.width = 128; canvas.height = 32
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#f0f2f4'; ctx.fillRect(0, 0, 128, 32)
      ctx.font = 'bold 15px sans-serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = '#7a8088'; ctx.fillText('KYLIG', 64, 17)
      const logo = new THREE.Mesh(
        new THREE.PlaneGeometry(0.09, 0.022),
        new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) })
      )
      logo.position.set(x + 0.02, 0.71, 0.322)
      kitchen.add(logo)
    }
  }

  // diskho + blandare
  const basin = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.32), darkMat)
  basin.rotation.x = -Math.PI / 2
  basin.position.set(-width / 4, 0.891, 0)
  kitchen.add(basin)
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.2, 10), steel)
  riser.position.set(-width / 4, 0.97, -0.2)
  kitchen.add(riser)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.16, 10), steel)
  arm.rotation.x = Math.PI / 2
  arm.position.set(-width / 4, 1.06, -0.12)
  kitchen.add(arm)

  // två kokplattor med glödringar
  const plateMats = []
  for (const dx of [-0.16, 0.16]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 20), darkMat)
    plate.position.set(width / 4 + dx, 0.896, 0)
    kitchen.add(plate)

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x3a1008, emissive: 0xd84315,
      emissiveIntensity: dx < 0 ? 0.9 : 0.05,
    })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.007, 8, 24), ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.set(width / 4 + dx, 0.903, 0)
    kitchen.add(ring)
    plateMats.push(ringMat)
  }

  kitchen.userData = { plateMats }

  return shadowify(kitchen)
}

// ─────────────────────────────────────────────────────────────
// Kaklad väggyta – VÄGGOBJEKT: platt plan, origo i mitten,
// vänt mot +z. Placeras som tavlor: nudgat från väggen + rotation.
// ─────────────────────────────────────────────────────────────
export function createTiledWall({
  width = 3, height = 2.4, tileSize = 0.3,
  colorA = '#eceae4', colorB = '#d2d8da',
} = {}) {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    tileMaterial({ colorA, colorB, repeatX: width / (tileSize * 2), repeatY: height / (tileSize * 2) })
  )
  wall.receiveShadow = true
  return wall
}

// ─────────────────────────────────────────────────────────────
// Fristående kylskåp med frysdel. Front mot +z.
// ─────────────────────────────────────────────────────────────
export function createFridge({ width = 0.75, depth = 0.7, height = 1.9, color = 0xf0f2f4 } = {}) {
  const fridge = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35 })
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.6, roughness: 0.3 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.7 })

  // stomme på fötter
  const footH = 0.05
  const bodyH = height - footH
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, bodyH, depth), bodyMat)
  body.position.y = footH + bodyH / 2
  fridge.add(body)

  for (const [fx, fz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, footH, 10), darkMat)
    foot.position.set(fx * (width / 2 - 0.06), footH / 2, fz * (depth / 2 - 0.06))
    fridge.add(foot)
  }

  const frontZ = depth / 2

  // två dörrar: kyl överst (2/3), frys nederst (1/3), med springa emellan
  const gap = 0.012
  const fridgeDoorH = bodyH * 0.64
  const freezerDoorH = bodyH - fridgeDoorH - gap

  const fridgeDoor = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.02, fridgeDoorH, 0.03), bodyMat)
  fridgeDoor.position.set(0, footH + freezerDoorH + gap + fridgeDoorH / 2, frontZ + 0.015)
  fridge.add(fridgeDoor)

  const freezerDoor = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.02, freezerDoorH, 0.03), bodyMat)
  freezerDoor.position.set(0, footH + freezerDoorH / 2, frontZ + 0.015)
  fridge.add(freezerDoor)

  // stående handtag i vänsterkant (gångjärn höger), ett per dörr
  function makeHandle(len) {
    const g = new THREE.Group()
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 10), steel)
    bar.position.z = 0.03
    g.add(bar)
    for (const dy of [-len / 2 + 0.03, len / 2 - 0.03]) {
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), steel)
      mount.rotation.x = Math.PI / 2
      mount.position.set(0, dy, 0.015)
      g.add(mount)
    }
    return g
  }
  const fridgeHandle = makeHandle(fridgeDoorH * 0.6)
  fridgeHandle.position.set(-width / 2 + 0.07,
    footH + freezerDoorH + gap + fridgeDoorH / 2, frontZ + 0.03)
  fridge.add(fridgeHandle)

  const freezerHandle = makeHandle(freezerDoorH * 0.55)
  freezerHandle.position.set(-width / 2 + 0.07,
    footH + freezerDoorH / 2, frontZ + 0.03)
  fridge.add(freezerHandle)

  // vatten/is-dispenser: mörk nisch med glödande display (kulisstricket)
  const niche = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.015), darkMat)
  niche.position.set(0.1, footH + freezerDoorH + gap + fridgeDoorH * 0.55, frontZ + 0.032)
  fridge.add(niche)
  const dispDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.03, 0.005),
    new THREE.MeshStandardMaterial({ color: 0x0e2a3a, emissive: 0x4fc3f7, emissiveIntensity: 0.8 })
  )
  dispDisplay.position.set(0.1, footH + freezerDoorH + gap + fridgeDoorH * 0.55 + 0.1, frontZ + 0.042)
  fridge.add(dispDisplay)
  const spigot = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.03, 8), steel)
  spigot.position.set(0.1, footH + freezerDoorH + gap + fridgeDoorH * 0.55 + 0.03, frontZ + 0.04)
  fridge.add(spigot)

  // KYLIG-logga högst upp – samma märke som pentryts inbyggda kyl
  const canvas = document.createElement('canvas')
  canvas.width = 128; canvas.height = 32
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`
  ctx.fillRect(0, 0, 128, 32)
  ctx.font = 'bold 16px sans-serif'
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#7a8088'; ctx.fillText('KYLIG', 64, 17)
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.025),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) })
  )
  logo.position.set(0, footH + bodyH - 0.08, frontZ + 0.031)
  fridge.add(logo)

  return shadowify(fridge)
}

// ─────────────────────────────────────────────────────────────
// Badrumshylla med flaskor. VÄGGOBJEKT: origo i baksidans mitt
// vid hyllplanets nivå, växer ut i +z.
// ─────────────────────────────────────────────────────────────
export function createBathShelf({ width = 0.6 } = {}) {
  const shelf = new THREE.Group()
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.6, roughness: 0.3 })

  // glashylla (frostad, tjock kant)
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.012, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0xd8ecec, transparent: true, opacity: 0.5, roughness: 0.1,
    })
  )
  plate.position.z = 0.08
  shelf.add(plate)

  // två konsoler
  for (const dx of [-1, 1]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.14), steel)
    bracket.position.set(dx * (width / 2 - 0.06), -0.02, 0.07)
    shelf.add(bracket)
  }

  // flaskor: [xandel, typ, färg, rotation]
  const bottles = [
    [-0.32, 'pump', 0xe8e6df, 0.3],
    [-0.05, 'tall', 0x4a8f6d, -0.2],
    [0.18, 'tall', 0xd08a3e, 0.5],
    [0.36, 'jar', 0xdfd9f0, 0],
  ]
  for (const [fx, type, color, rot] of bottles) {
    const b = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4 })
    if (type === 'pump') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.13, 12), mat)
      body.position.y = 0.065
      b.add(body)
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.03, 8), steel)
      neck.position.y = 0.145
      b.add(neck)
      const spout = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 0.012), steel)
      spout.position.set(0.012, 0.162, 0)
      b.add(spout)
    } else if (type === 'tall') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.16, 12), mat)
      body.scale.z = 0.55 // klämd = platt schampoflaska
      body.position.y = 0.08
      b.add(body)
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.025, 10),
        new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.5 }))
      cap.scale.z = 0.55
      cap.position.y = 0.172
      b.add(cap)
    } else { // jar – burk med lock
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 14), mat)
      body.position.y = 0.03
      b.add(body)
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.014, 14), steel)
      lid.position.y = 0.067
      b.add(lid)
    }
    b.position.set(fx * width, 0.006, 0.08)
    b.rotation.y = rot
    shelf.add(b)
  }

  return shadowify(shelf)
}