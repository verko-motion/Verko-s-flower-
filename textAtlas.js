import * as THREE from 'three'
const W = 4096, FONT_PX = 84, CELL = 128, PAD = 16
const OPT = { latin: 1.18, greek: 1.06, urdu: 0.78, jp: 0.95, kr: 0.95, sc: 0.95, tc: 0.95, arabic: 1.1, hebrew: 1.05 }

export function buildAtlas(langs, stack) {
  const mc = document.createElement('canvas').getContext('2d')
  const meas = langs.map((p) => {
    let px = FONT_PX * (OPT[p.font] || 1), r
    for (let k = 0; k < 6; k++) {
      mc.font = `600 ${px}px ${stack(p.font)}`
      mc.direction = p.rtl ? 'rtl' : 'ltr'
      const t = mc.measureText(p.text)
      const asc = t.actualBoundingBoxAscent, h = asc + t.actualBoundingBoxDescent
      r = { px, l: t.actualBoundingBoxLeft, w: Math.ceil(t.actualBoundingBoxLeft + t.actualBoundingBoxRight), h, asc }
      if (h <= CELL - PAD * 1.5) break
      px *= 0.9
    }
    return r
  })
  let x = 0, y = 0
  const cells = meas.map((r) => {
    const cw = Math.min(W, r.w + PAD * 2)
    if (x + cw > W) { x = 0; y += CELL }
    const c = [x, y, cw]; x += cw; return c
  })
  const H = 2 ** Math.ceil(Math.log2(y + CELL))
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
  const entries = langs.map((p, i) => {
    const r = meas[i], [cx, cy, cw] = cells[i]
    ctx.font = `600 ${r.px}px ${stack(p.font)}`
    ctx.direction = p.rtl ? 'rtl' : 'ltr'
    ctx.fillText(p.text, cx + (cw - r.w) / 2 + r.l, cy + (CELL - r.h) / 2 + r.asc)
    return { id: i, lang: p.lang, text: p.text, aspect: cw / CELL, uv: [cx / W, 1 - (cy + CELL) / H, (cx + cw) / W, 1 - cy / H] }
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 8
  texture.needsUpdate = true
  return { texture, entries, canvas, size: [W, H] }
}
