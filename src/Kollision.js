import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────
// Kollisionslådor. Spelarens strålar (Player.isBlocked) testar inte
// själva möbeln utan en osynlig låda runt den. Två vinster:
//  • man kan inte glida in mellan bordsbenen, lådan är hel
//  • en låda är 12 trianglar – en full bokhylla är tusentals
// Lådan är BARN till möbeln: snurrar eller rullar stolen följer den med.
// visible = false döljer den för ögat, men strålar träffar den ändå.
// ─────────────────────────────────────────────────────────────
const material = new THREE.MeshBasicMaterial()

// size: egen fyrkant i meter (stolar, växter – där bladen inte ska ta emot).
// Utan size mäts möbeln själv.
export function solid(object, size = null) {
  const box = new THREE.Box3()
  if (size) {
    box.set(new THREE.Vector3(-size / 2, 0, -size / 2), new THREE.Vector3(size / 2, 1.1, size / 2))
  } else {
    object.updateMatrixWorld(true)
    const toLocal = object.matrixWorld.clone().invert()
    const part = new THREE.Box3()
    object.traverse((o) => {
      if (!o.isMesh) return
      o.geometry.computeBoundingBox()
      part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(toLocal)
      box.union(part)
    })
  }
  const dim = box.getSize(new THREE.Vector3())
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(dim.x, dim.y, dim.z), material)
  box.getCenter(proxy.position)
  proxy.visible = false
  object.add(proxy)
  return proxy
}

export const solids = (objects, size) => objects.map((o) => solid(o, size))
