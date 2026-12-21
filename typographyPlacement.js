import * as THREE from 'three'
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const COMP = { STEM: 0, LEAF: 1, CENTRE: 2, PETAL: 3, SEPAL: 4 }
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** Mulberry32 */
export function rng32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const _cache = new Map()
const col = (h) => { let c = _cache.get(h); if (!c) _cache.set(h, (c = new THREE.Color(h))); return c }
const _t = new THREE.Color()
export function lerpColor(stops, t) {
  const f = cl(t) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f))
  _t.copy(col(stops[i])).lerp(col(stops[i + 1]), f - i)
  return [_t.r, _t.g, _t.b]
}

/** Shuffled rotation bag: every language appears evenly everywhere. */
export class Picker {
  constructor(entries, rand) { this.e = entries; this.r = rand; this.bag = [] }
  next(maxAspect = 1e9) {
    if (!this.bag.length) {
      this.bag = this.e.map((_, i) => i)
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]] }
    }
    for (let k = this.bag.length - 1; k >= 0; k--) {
      const e = this.e[this.bag[k]]
      if (e.aspect <= maxAspect) { this.bag.splice(k, 1); return e }
    }
    return this.e.reduce((a, b) => (a.aspect < b.aspect ? a : b))
  }
}

const sub = (a, b) => v3(a[0] - b[0], a[1] - b[1], a[2] - b[2])
function tangent(S, line, t0, t1, pose) {
  const T = sub(S(...line(t1), pose), S(...line(t0), pose))
  return T.lengthSq() > 1e-12 ? T.normalize() : v3(1, 0, 0)
}

function pushWord(R, S, line, ta, tb, h, len, e, o, rand) {
  const tm = (ta + tb) / 2, [am, bm] = line(tm), d = (tb - ta) * 0.15
  const w = { uv: e.uv, p: [], t: [], n: [], cx: 0 }
  for (const pose of [0, 1]) {
    const T = tangent(S, line, ta, tb, pose)
    const Y = sub(S(am, bm + 0.02, pose), S(am, bm - 0.02, pose))
    Y.sub(T.clone().multiplyScalar(Y.dot(T)))
    if (Y.lengthSq() < 1e-12) Y.set(0, 1, 0).sub(T.clone().multiplyScalar(T.y))
    Y.normalize()
    const N = new THREE.Vector3().crossVectors(T, Y)
    const Ta = tangent(S, line, ta, ta + d, pose), Tb = tangent(S, line, tb - d, tb, pose)
    w.cx += Tb.sub(Ta).dot(N) / (len * 0.85) / 2
    w.p.push(S(am, bm, pose)); w.t.push(T); w.n.push(N)
  }
  const aux = typeof o.aux === 'function' ? o.aux(tm) : o.aux
  const open = typeof o.open === 'function' ? o.open(tm) : o.open || 0
  const ang = rand() * Math.PI * 2, rr = 4 + rand() * 5
  w.hinge = o.hinge ? o.hinge(tm) : w.p[0]
  w.shape = [len, h, cl(w.cx, -6, 6), 0]
  w.from = [Math.cos(ang) * rr, rand() * 5 - 1, Math.sin(ang) * rr, rand()]
  w.color = [...o.color(tm), rand()]
  w.meta = [o.comp, open, o.sway ?? 1, aux]
  R.push(w)
}

/** Lay sentences end-to-end along line(t)->[a,b] on guide surface S(a,b,pose). */
export function layLine(R, picker, rand, S, line, o) {
  const { t0 = 0, t1 = 1, minH = 0.02, hScale, N = 240 } = o
  const ts = [], ss = [0]
  for (let i = 0; i <= N; i++) ts.push(t0 + ((t1 - t0) * i) / N)
  let prev = S(...line(ts[0]), 0.5)
  for (let i = 1; i <= N; i++) {
    const p = S(...line(ts[i]), 0.5)
    ss.push(ss[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2])); prev = p
  }
  const L = ss[N]
  const tAt = (s) => {
    let lo = 0, hi = N
    while (hi - lo > 1) { const m = (lo + hi) >> 1; ss[m] <= s ? (lo = m) : (hi = m) }
    return ts[lo] + (ts[hi] - ts[lo]) * cl((s - ss[lo]) / (ss[hi] - ss[lo] || 1))
  }
  let s = 0
  while (s < L) {
    let h = hScale(tAt(s))
    if (h < minH) { s += minH * 0.5; continue }
    const e = picker.next((L - s) / h)
    let len = e.aspect * h
    if (len > L - s + 1e-6) break
    h = Math.min(h, hScale(tAt(s + len)))
    if (h < minH) { s += minH * 0.5; continue }
    len = e.aspect * h
    pushWord(R, S, o.line || line, tAt(s), tAt(s + len), h, len, e, o, rand)
    s += len + (o.gap ?? h * 0.5)
  }
}

/** Flatten records into the 12 instanced attributes. */
export function pack(R) {
  const n = R.length, f = (k) => new Float32Array(n * k)
  const A = { iPos0: f(3), iPos1: f(3), iTan0: f(3), iTan1: f(3), iNrm0: f(3), iNrm1: f(3), iHinge: f(3), iUV: f(4), iShape: f(4), iFrom: f(4), iColor: f(4), iMeta: f(4) }
  R.forEach((w, i) => {
    A.iPos0.set(w.p[0], i * 3); A.iPos1.set(w.p[1], i * 3)
    w.t[0].toArray(A.iTan0, i * 3); w.t[1].toArray(A.iTan1, i * 3)
    w.n[0].toArray(A.iNrm0, i * 3); w.n[1].toArray(A.iNrm1, i * 3)
    A.iHinge.set(w.hinge, i * 3)
    A.iUV.set(w.uv, i * 4); A.iShape.set(w.shape, i * 4); A.iFrom.set(w.from, i * 4)
    A.iColor.set(w.color, i * 4); A.iMeta.set(w.meta, i * 4)
  })
  return { attrs: A, count: n }
}
