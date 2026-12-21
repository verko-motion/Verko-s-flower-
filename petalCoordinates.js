import * as THREE from 'three'
import { COMP, rng32, Picker, layLine, lerpColor, pack, v3 } from './typographyPlacement.js'

export const stemCurve = new THREE.CubicBezierCurve3(v3(0, 0, 0), v3(0.75, 2.2, -0.4), v3(-0.6, 4.25, 0.4), v3(0.05, 6, 0.12))
export const HEAD = stemCurve.getPoint(1)
const rad = (d) => (d * Math.PI) / 180, lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const GOLDEN = rad(137.50776)

// Parallel-transport frames along the stem (matches the shader's bez(t))
const SEG = 300, FR = []
{
  let N = v3(1, 0, 0)
  for (let i = 0; i <= SEG; i++) {
    const T = stemCurve.getTangent(i / SEG)
    N = N.sub(T.clone().multiplyScalar(N.dot(T))).normalize()
    FR.push([N.clone(), new THREE.Vector3().crossVectors(T, N)])
  }
}
const stemS = (r) => (a, b) => {
  const c = stemCurve.getPoint(a), [N, B] = FR[Math.round(a * SEG)]
  const R = r * (0.07 * (1 - 0.45 * a) + 0.05 * Math.exp(-a * 25)), th = b * Math.PI * 2, co = Math.cos(th) * R, si = Math.sin(th) * R
  return [c.x + co * N.x + si * B.x, c.y + co * N.y + si * B.y, c.z + co * N.z + si * B.z]
}

/** Generic blade surface (petal / leaf / sepal): bent arc axis, width profile, wrap, cup, ruffle. [closed, open] pairs. */
function blade({ base, az, L, W, e, kap, cup, ruf = [0, 0], wrap = [0, 0], prof }) {
  const ca = Math.cos(az), sa = Math.sin(az)
  return (a, b, pose) => {
    const e0 = rad(lerp(e[0], e[1], pose)), k0 = lerp(kap[0], kap[1], pose), k = (Math.abs(k0) < 1e-3 ? 1e-3 : k0) / L, s = a * L
    const el = e0 - k * s, r = (Math.sin(e0) - Math.sin(el)) / k, y = (Math.cos(el) - Math.cos(e0)) / k
    const u = 2 * b - 1, w = W * prof(a), lat = u * w, lam = lerp(wrap[0], wrap[1], pose)
    const rb = Math.max(0.05, Math.hypot(base[0] - HEAD.x, base[2] - HEAD.z) + r)
    const phi = az + lam * cl(lat / rb, -1.4, 1.4)
    const cup_ = lerp(cup[0], cup[1], pose) * u * u * w, rf = lerp(ruf[0], ruf[1], pose) * Math.sin(a * 11 + az * 3) * Math.abs(u)
    const sinE = Math.sin(el), cosE = Math.cos(el)
    return [
      base[0] + r * Math.cos(phi) + (1 - lam) * lat * -sa + (cup_ + rf) * -sinE * ca,
      base[1] + y + (cup_ + rf) * cosE,
      base[2] + r * Math.sin(phi) + (1 - lam) * lat * ca + (cup_ + rf) * -sinE * sa,
    ]
  }
}
const GREEN = ['#0d3524', '#1d6a45', '#4f9d6e'], LEAF = ['#13492f', '#2f8f5c', '#a8d8b0'], SEPAL = ['#164a31', '#4a9467', '#86c196']
const PET = ['#3f0619', '#7c0f38', '#bf1f5c', '#e4517f', '#f594b1', '#fcd6df'], PET_IN = ['#4a0626', '#a8164f', '#f287ac']
const EDGE = ['#f6a9bf', '#fbc9d3', '#f1cf9f'], TINT = ['#9e0f3e', '#c2187a', '#f7c8d2', '#f2d9bf'], CENTRE = ['#fbedc8', '#ecc58a', '#c9607f']
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))

export function buildFlower(entries, { seed = 11, density = 1, NP = 72 } = {}) {
  const rand = rng32(seed), picker = new Picker(entries, rng32(seed + 1)), R = [], HW = 0.034 / Math.sqrt(density)
  const lay = (S, line, o) => layLine(R, picker, rand, S, line, o)

  // Stem: two helical layers of sentences
  for (const { n, r, tw, c } of [{ n: 9, r: 1, tw: 1.7, c: 1 }, { n: 7, r: 0.7, tw: -1.25, c: 0.6 }])
    for (let j = 0; j < n; j++)
      lay(stemS(r), (t) => [t, j / n + tw * t], {
        hScale: () => HW * 1.4, minH: 0.01, comp: COMP.STEM, aux: (t) => t, sway: 1,
        color: (t) => lerpColor(GREEN, (0.25 + 0.75 * t) * (0.5 + 0.5 * c) + rand() * 0.15),
      })

  // Leaves (3)
  for (const { t, az, L, e } of [{ t: 0.24, az: 205, L: 2.3, e: [82, 30] }, { t: 0.43, az: 28, L: 2.0, e: [84, 34] }, { t: 0.62, az: 118, L: 1.45, e: [80, 36] }]) {
    const b0 = stemCurve.getPoint(t).toArray(), W = L * 0.17, prof = (a) => Math.sin(Math.PI * Math.pow(a, 0.75)) * (1 - 0.1 * a)
    const S = blade({ base: b0, az: rad(az), L, W, e, kap: [0.1, 1.0], cup: [0.35, 0.25], ruf: [0, 0.03], prof }), nR = Math.max(3, Math.round((2 * W) / (HW * 1.05)))
    for (let r = 0; r < nR; r++) {
      const b = (r + 0.5) / nR, edge = Math.abs(2 * b - 1) > 0.8, mid = Math.abs(2 * b - 1) < 0.1
      lay(S, (u) => [u, b], {
        hScale: (u) => (prof(u) * 2 * W) / nR * 0.92, minH: 0.012, comp: COMP.LEAF, open: 0.05 * t * 3, aux: t, hinge: () => b0,
        color: (u) => lerpColor(LEAF, mid ? 0.2 : edge ? 0.85 : 0.3 + 0.4 * u + rand() * 0.15),
      })
    }
  }

  // Sepals (5)
  for (let i = 0; i < 5; i++) {
    const az = rad(i * 72 + 10), L = 0.95, W = 0.2, base = [HEAD.x, HEAD.y - 0.1, HEAD.z], hinge = base
    const prof = (a) => Math.pow(Math.sin(Math.PI * Math.pow(a, 0.55)), 1.3) * (1 - a * 0.5)
    const S = blade({ base, az, L, W, e: [88, -35], kap: [0.35, 0.6], cup: [0.2, 0.1], wrap: [0.5, 0], prof }), nR = Math.max(3, Math.round((2 * W) / HW))
    for (let r = 0; r < nR; r++) lay(S, (u) => [u, (r + 0.5) / nR], {
      hScale: (u) => (prof(u) * 2 * W) / nR * 0.92, minH: 0.012, comp: COMP.SEPAL, open: 0, aux: (u) => 0.08 * u, hinge: () => hinge,
      color: (u) => lerpColor(SEPAL, u * 0.7 + rand() * 0.2),
    })
  }

  // Petals: golden-angle phyllotaxis, inner -> outer
  for (let i = 0; i < NP; i++) {
    const k = i / (NP - 1), az = i * GOLDEN, L = lerp(0.5, 1.75, Math.pow(k, 0.85)), W = lerp(0.16, 0.78, Math.pow(k, 0.9)), r0 = lerp(0.02, 0.1, k)
    const base = [HEAD.x + Math.cos(az) * r0, HEAD.y - 0.03, HEAD.z + Math.sin(az) * r0], hinge = base
    const prof = (a) => Math.sin(Math.PI * Math.pow(a, 0.7)) * (1 - 0.15 * a)
    const S = blade({ base, az, L, W, e: [lerp(90, 82, k), lerp(80, 6, Math.pow(k, 1.1))], kap: [lerp(-0.3, 0.9, k), lerp(0.5, 2.0, k)],
      cup: [0.5 + 0.9 * (1 - k), 0.3], ruf: [0, 0.05 * k], wrap: [0.9, 0], prof })
    const nR = Math.max(3, Math.round((2 * W) / HW)), tint = col4(TINT, rand), tm = 0.25 * rand()
    for (let r = 0; r < nR; r++) {
      const b = (r + 0.5) / nR, edge = Math.abs(2 * b - 1)
      lay(S, (u) => [u, b], {
        hScale: (u) => (prof(u) * 2 * W) / nR * 0.92, minH: 0.012, comp: COMP.PETAL, open: (1 - k) * 0.45, hinge: () => hinge,
        aux: (u) => 0.1 + 0.7 * (1 - k) + 0.06 * u,
        color: (u) => {
          let c = k < 0.3 ? mix(lerpColor(PET, 0.1 + 0.8 * u), lerpColor(PET_IN, u), 1 - k / 0.3) : lerpColor(PET, 0.15 + 0.8 * u + (rand() - 0.5) * 0.1)
          if (edge > 0.82) c = mix(c, lerpColor(EDGE, u), 0.65 * ((edge - 0.82) / 0.18))
          return mix(c, tint, tm)
        },
      })
    }
  }

  // Spiral centre: two counter-rotating domed spirals
  for (const { Rr, arms, turns, dir } of [{ Rr: 0.27, arms: 5, turns: 3.6, dir: 1 }, { Rr: 0.17, arms: 4, turns: 2.6, dir: -1 }])
    for (let j = 0; j < arms; j++) {
      const off = (j / arms) * Math.PI * 2
      const S = (a, b) => {
        const r = Rr * (1 - a) + (b - 0.5) * 0.03, th = off + dir * turns * Math.PI * 2 * a
        return [HEAD.x + r * Math.cos(th), HEAD.y + 0.04 + 0.5 * Rr * Math.sqrt(Math.max(0, 1 - (r / Rr) ** 2)), HEAD.z + r * Math.sin(th)]
      }
      lay(S, (t) => [t, 0.5], {
        t1: 0.97, hScale: (t) => HW * 0.65 * (0.25 + 0.75 * (1 - t)), minH: 0.006, comp: COMP.CENTRE, open: 0.9, hinge: () => [HEAD.x, HEAD.y, HEAD.z],
        aux: (t) => 0.88 + 0.1 * t, color: (t) => lerpColor(CENTRE, t * 0.9 + rand() * 0.1),
      })
    }
  return pack(R)
}
function col4(stops, rand) { return lerpColor(stops, rand()) }
