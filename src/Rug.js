import * as THREE from 'three'
import { sharp } from './grafik/Geo.js'
import { weaveNormal } from './grafik/Ytor.js'

// Kontorspalett – delas av alla mattor så de blir olika men enhetliga
const RUG_BASE   = '#6e7d88' // dov blågrå
const RUG_ACCENT = '#c9c2b0' // varm sand
const RUG_DARK   = '#4a545c'

function rugTexture({ ratio, style }) {
  const W = 256
  const H = Math.max(64, Math.round(W * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = sharp(canvas, 4)

  // mattans form: rundad rektangel på TRANSPARENT botten –
  // alfakanalen klipper ut silhuetten ur plangeometrin
  const r = 16
  ctx.beginPath()
  ctx.roundRect(0, 0, W, H, r)
  ctx.fillStyle = RUG_BASE
  ctx.fill()
  ctx.clip() // allt mönster nedan stannar innanför mattkanten

  if (style === 'border') {
    // enkel bård: två ramar i olika ton
    ctx.strokeStyle = RUG_ACCENT
    ctx.lineWidth = 7
    ctx.strokeRect(14, 14, W - 28, H - 28)
    ctx.strokeStyle = RUG_DARK
    ctx.lineWidth = 3
    ctx.strokeRect(26, 26, W - 52, H - 52)
  } else if (style === 'stripes') {
    // ränder på längden, oregelbunden bredd men fast palett
    let x = 0
    let toggle = false
    while (x < W) {
      const w = 14 + Math.random() * 26
      if (toggle) {
        ctx.fillStyle = Math.random() < 0.25 ? RUG_DARK : RUG_ACCENT
        ctx.fillRect(x, 0, w, H)
      }
      toggle = !toggle
      x += w
    }
  } else { // 'blocks': dova rutfält i förskjutet raster
    const cols = 6
    const rows = Math.max(2, Math.round(cols * ratio))
    const cw = W / cols
    const ch = H / rows
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        if ((cx + ry) % 2 === 0) continue
        ctx.fillStyle = Math.random() < 0.2 ? RUG_DARK : RUG_ACCENT
        ctx.globalAlpha = 0.55 // halvt genomsläpplig → smälter mot basen
        ctx.fillRect(cx * cw + 3, ry * ch + 3, cw - 6, ch - 6)
        ctx.globalAlpha = 1
      }
    }
    ctx.strokeStyle = RUG_DARK
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, W - 16, H - 16)
  }

  // luggen: tusentals korta trådar som drar tonen lite åt båda håll
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(20,24,28,0.10)' : 'rgba(255,250,240,0.08)'
    ctx.fillRect(Math.random() * W, Math.random() * H, 0.4, 1.4)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Matta. Platt "decal" på golvet, origo i mitten. Slumpad stil per
// anrop (modernFace-konventionen); lås med style: 'border' |
// 'stripes' | 'blocks'.
export function createRug({ width = 2.2, depth = 1.5, style } = {}) {
  if (!style) {
    const styles = ['border', 'stripes', 'blocks']
    style = styles[Math.floor(Math.random() * styles.length)]
  }

  const mat = new THREE.MeshStandardMaterial({
    map: rugTexture({ ratio: depth / width, style }),
    transparent: true,   // krävs för att alfa-hörnen ska klippa
    roughness: 0.95,     // textil är matt
  })
  mat.normalMap = weaveNormal().clone()
  mat.normalMap.repeat.set(width / 0.12, depth / 0.12)
  // decal-lärdomen från badrumsgolvet: bias djupet, inte bara höjden
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -2
  mat.polygonOffsetUnits = -2

  const rug = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat)
  rug.rotation.x = -Math.PI / 2
  rug.position.y = 0.008
  rug.receiveShadow = true
  return rug
}