import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { meterBox } from './grafik/Geo.js'
import { lacquerMat } from './grafik/Ytor.js'

const THICKNESS = 0.2
const DOOR_HEIGHT = 2.1 // dörröppningens höjd; allt däröver blir överstycke

// wallSpecs: lista av { x1, z1, x2, z2, doors?, material? }
// varje vägg är axelriktad: z1===z2 (löper längs x) eller x1===x2 (löper längs z)
// doors: [{ at, width }] där `at` är dörrens mittpunkt längs väggen
export function buildWalls(wallSpecs, height, defaultMaterial) {
  const group = new THREE.Group()
  // Lister och foder samlas i EN mesh vid sidan av väggarna. De är bara för
  // ögat: läggs de bland kollisionerna fastnar man med armbågen i dem.
  const trim = []
  const addTrim = (horizontal, along, h, y, across, len, depth) => {
    const g = horizontal ? new THREE.BoxGeometry(len, h, depth) : new THREE.BoxGeometry(depth, h, len)
    g.translate(horizontal ? along : across, y, horizontal ? across : along)
    trim.push(g)
  }

  for (const spec of wallSpecs) {
    const horizontal = spec.z1 === spec.z2
    const material = spec.material || defaultMaterial
    const from = horizontal ? Math.min(spec.x1, spec.x2) : Math.min(spec.z1, spec.z2)
    const to   = horizontal ? Math.max(spec.x1, spec.x2) : Math.max(spec.z1, spec.z2)

    const doors = (spec.doors || []).slice().sort((a, b) => a.at - b.at)

    // 1) solida segment mellan dörröppningarna – fulla höjden
    let cursor = from
    const segments = []
    for (const door of doors) {
      const gapStart = door.at - door.width / 2
      if (gapStart > cursor) segments.push([cursor, gapStart])
      cursor = door.at + door.width / 2
    }
    if (to > cursor) segments.push([cursor, to])

    for (const [start, end] of segments) {
      const span = end - start
      const mid = (start + end) / 2
      const geometry = horizontal
        ? meterBox(span, height, THICKNESS)
        : meterBox(THICKNESS, height, span)
      const wall = new THREE.Mesh(geometry, material)
      wall.position.set(
        horizontal ? mid : spec.x1,
        height / 2,
        horizontal ? spec.z1 : mid
      )
      group.add(wall)

      // golvlist på båda sidor: två lager ger en liten profil
      const line = horizontal ? spec.z1 : spec.x1
      for (const side of [-1, 1]) {
        addTrim(horizontal, mid, 0.085, 0.0425, line + side * (THICKNESS / 2 + 0.006), span, 0.012)
        addTrim(horizontal, mid, 0.012, 0.088, line + side * (THICKNESS / 2 + 0.003), span, 0.008)
      }
    }

    // dörrfoder: karm genom väggen + foderbräda på var sida
    for (const door of doors) {
      const line = horizontal ? spec.z1 : spec.x1
      const w = door.width
      for (const s of [-1, 1]) {
        addTrim(horizontal, door.at + s * (w / 2 - 0.012), DOOR_HEIGHT, DOOR_HEIGHT / 2, line, 0.024, THICKNESS + 0.03)
        for (const side of [-1, 1]) {
          addTrim(horizontal, door.at + s * (w / 2 + 0.03), DOOR_HEIGHT + 0.07, (DOOR_HEIGHT + 0.07) / 2,
            line + side * (THICKNESS / 2 + 0.01), 0.075, 0.02)
        }
      }
      addTrim(horizontal, door.at, 0.024, DOOR_HEIGHT - 0.012, line, w, THICKNESS + 0.03)
      for (const side of [-1, 1]) {
        addTrim(horizontal, door.at, 0.075, DOOR_HEIGHT + 0.035, line + side * (THICKNESS / 2 + 0.011), w + 0.14, 0.022)
      }
    }

    // 2) överstycke ovanför varje dörr – från DOOR_HEIGHT upp till height
    const lintelHeight = height - DOOR_HEIGHT
    if (lintelHeight > 0) {
      for (const door of doors) {
        const geometry = horizontal
          ? meterBox(door.width, lintelHeight, THICKNESS)
          : meterBox(THICKNESS, lintelHeight, door.width)
        const lintel = new THREE.Mesh(geometry, material)
        lintel.position.set(
          horizontal ? door.at : spec.x1,
          DOOR_HEIGHT + lintelHeight / 2,
          horizontal ? spec.z1 : door.at
        )
        group.add(lintel)
      }
    }
  }

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true
      obj.receiveShadow = true
    }
  })

  const trimMesh = new THREE.Mesh(mergeGeometries(trim), lacquerMat(0xcfc9bc, { clearcoat: 0.25 }))
  trimMesh.receiveShadow = true
  group.userData.trim = trimMesh // main.js lägger den i scenen, inte bland kollisionerna

  return group
}