import gsap from 'gsap'

/** Shared uniforms + camera state, driven by one 30-second GSAP timeline. */
export const U = {
  uGrow: { value: 0.06 }, uAssemble: { value: 0 }, uBudScale: { value: 0.16 }, uBloom: { value: 0 },
  uLeaf: { value: 0 }, uLeafOpen: { value: 0 }, uSway: { value: 0 }, uDust: { value: 0 },
}
export const cam = { radius: 4.2, az: 32, el: 13, follow: 1, ty: 1.2 }

export function resetState() {
  Object.assign(U.uGrow, { value: 0.06 }); Object.assign(U.uBudScale, { value: 0.16 })
  for (const k of ['uAssemble', 'uBloom', 'uLeaf', 'uLeafOpen', 'uSway', 'uDust']) U[k].value = 0
  Object.assign(cam, { radius: 4.2, az: 32, el: 13, follow: 1, ty: 1.2 })
}

export function buildTimeline(onComplete) {
  resetState()
  const tl = gsap.timeline({ paused: true, onComplete })
  const lin = { ease: 'none' }
  tl.to(U.uDust, { value: 1, duration: 4, ease: 'power1.out' }, 0)
    .to(U.uAssemble, { value: 1, duration: 22, ...lin }, 0.4)
    .to(U.uBudScale, { value: 1, duration: 10, ease: 'power2.inOut' }, 0.4)
    .to(U.uGrow, { value: 1, duration: 13.5, ease: 'power1.inOut' }, 1)
    .to(U.uLeaf, { value: 1, duration: 8.5, ease: 'power1.out' }, 4.5)
    .to(U.uLeafOpen, { value: 1, duration: 7.5, ease: 'power2.inOut' }, 8.5)
    .to(U.uBloom, { value: 1, duration: 13, ease: 'power2.inOut' }, 10)
    .to(U.uSway, { value: 1, duration: 4 }, 22)
  // Camera: close on the bud -> rising with the stem -> orbit the bloom -> low reveal over the mirror
  const keys = [
    [5, { radius: 5.2, az: 70, el: 15, ty: 1.8 }], [10, { radius: 7, az: 120, el: 18, ty: 3 }],
    [16, { radius: 9.5, az: 170, el: 20, ty: 4.6 }], [23, { radius: 12, az: 215, el: 16, ty: 5.2 }],
    [27, { radius: 14, az: 230, el: 12, ty: 4.6 }], [30, { radius: 21, az: 236, el: 5, ty: 0.6 }],
  ]
  let t = 0
  for (const [end, v] of keys) { tl.to(cam, { ...v, duration: end - t, ease: 'sine.inOut' }, t); t = end }
  tl.to(cam, { follow: 0, duration: 10, ease: 'sine.inOut' }, 10)
  return tl
}
