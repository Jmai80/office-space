import * as THREE from 'three'

// Mugg med kaffe. Bänkobjekt (som Laptop/Radio): origo i bottens mitt,
// ställs ovanpå möbler manuellt. Designen är ritad med höjden 1.0 som
// referens och skalas med s (skalfaktor-mönstret från WaterCooler/Radio).
export function createMug({
  height = 0.1,          // verklig höjd i meter
  color = 0x9a9a9a,
  coffeeColor = 0x3c2218,
  fillLevel = 0.8,       // hur full muggen är (0.0 till 1.0)
} = {}) {
  const s = height / 1.0
  const mug = new THREE.Group()

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    side: THREE.DoubleSide, // insidorna av de öppna cylindrarna ska synas
  })
  const coffeeMaterial = new THREE.MeshStandardMaterial({
    color: coffeeColor,
    roughness: 0.1,  // lite glansigt som vätska
    metalness: 0.1,
  })

  // designmått × s
  const radiusTop = 0.6 * s
  const radiusBottom = 0.4 * s
  const bodyH = 1.0 * s
  const thickness = 0.05 * s
  const radialSegments = 32

  // --- YTTERVÄGG: öppet rör ---
  const mugBody = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, bodyH, radialSegments, 1, true),
    bodyMaterial
  )
  mugBody.position.y = bodyH / 2
  mug.add(mugBody)

  // --- INNERVÄGG: också ett öppet rör ---
  // OBS: openEnded=false stänger BÅDA ändar – locket över mynningen
  // var därför en bugg. Botten byggs separat i stället.
  const mugInner = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radiusTop - thickness, radiusBottom - thickness,
      bodyH - thickness, radialSegments, 1, true
    ),
    bodyMaterial
  )
  mugInner.position.y = (bodyH / 2) + (thickness / 2) // fysisk botten under
  mug.add(mugInner)

  // --- BOTTEN: liten skiva, vänd uppåt ---
  const bottom = new THREE.Mesh(
    new THREE.CircleGeometry(radiusBottom - thickness, radialSegments),
    bodyMaterial
  )
  bottom.rotation.x = -Math.PI / 2
  bottom.position.y = thickness
  mug.add(bottom)

  // --- KANT: platt ring som täcker glipan mellan väggarna vid mynningen ---
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(radiusTop - thickness, radiusTop, radialSegments),
    bodyMaterial
  )
  rim.rotation.x = -Math.PI / 2
  rim.position.y = bodyH
  mug.add(rim)

  // --- KAFFE: vätskeyta, radie interpolerad mot den lutande innerväggen ---
  const coffeeHeight = (bodyH - thickness) * fillLevel
  const coffeeRadiusTop =
    (radiusBottom - thickness) + ((radiusTop - radiusBottom) * fillLevel)

  const coffeeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      coffeeRadiusTop - 0.01 * s,          // nudge mot innerväggen (z-fighting)
      radiusBottom - thickness - 0.01 * s,
      coffeeHeight,
      radialSegments
    ),
    coffeeMaterial
  )
  coffeeMesh.position.y = thickness + (coffeeHeight / 2) + 0.002 * s // nudge över botten
  mug.add(coffeeMesh)

  // --- HANDTAG: torus i sidled ---
  // (rotation.x = PI ströks – en torus är symmetrisk, halvvarvet syns inte)
  const handleRadius = 0.2 * s
  const handleMesh = new THREE.Mesh(
    new THREE.TorusGeometry(handleRadius, 0.05 * s, 16, 48),
    bodyMaterial
  )
  handleMesh.position.x = radiusTop + handleRadius - 0.15 * s
  handleMesh.position.y = bodyH / 2
  mug.add(handleMesh)

  mug.traverse((obj) => { if (obj.isMesh) obj.castShadow = true })
  return mug
}

export function createWaterGlass() {

}