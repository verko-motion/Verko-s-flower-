import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildFlower, HEAD } from '../utils/petalCoordinates.js'
import { vert, solidFrag, glowFrag } from '../shaders/wordShaders.js'
import { U, buildTimeline } from '../animations/growthTimeline.js'

const q = new URLSearchParams(location.search)

export default function TypographyFlower({ atlas, onDone }) {
  const { geometry, count, solid, glow } = useMemo(() => {
    const density = Math.min(innerWidth, innerHeight) < 700 ? 0.6 : 1
    const { attrs, count } = buildFlower(atlas.entries, { seed: 11, density })
    const g = new THREE.InstancedBufferGeometry()
    const base = new THREE.PlaneGeometry(1, 1, 8, 1)
    g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv
    const sizes = { iUV: 4, iShape: 4, iFrom: 4, iColor: 4, iMeta: 4 }
    for (const [k, a] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, sizes[k] || 3))
    g.instanceCount = count
    const uniforms = { ...U, uTime: { value: 0 }, uMap: { value: atlas.texture }, uAtlas: { value: new THREE.Vector2(...atlas.size) }, uHeadBase: { value: HEAD } }
    const solid = new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: solidFrag, side: THREE.DoubleSide, alphaToCoverage: true })
    const glow = new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: glowFrag, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    return { geometry: g, count, solid, glow }
  }, [atlas])

  useEffect(() => {
    const tl = buildTimeline(() => onDone(true))
    const seek = parseFloat(q.get('seek'))
    if (!isNaN(seek)) tl.seek(seek)
    if (q.has('pause')) tl.pause(); else tl.play()
    const onKey = (e) => { if (e.key === 'r' || e.key === 'R') { onDone(false); tl.restart() } }
    addEventListener('keydown', onKey)
    window.__flowerCount = count
    return () => { removeEventListener('keydown', onKey); tl.kill() }
  }, [count, onDone])

  useFrame((s) => { solid.uniforms.uTime.value = s.clock.elapsedTime })
  return (
    <>
      <mesh geometry={geometry} material={solid} renderOrder={1} frustumCulled={false} />
      <mesh geometry={geometry} material={glow} renderOrder={2} frustumCulled={false} />
    </>
  )
}
