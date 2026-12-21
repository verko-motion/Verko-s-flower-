import { useMemo } from 'react'
import * as THREE from 'three'
import { MeshReflectorMaterial } from '@react-three/drei'

function noiseTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d'), d = x.createImageData(128, 128)
  for (let i = 0; i < d.data.length; i += 4) { const v = 110 + Math.random() * 40; d.data.set([v, v, v, 255], i) }
  x.putImageData(d, 0, 0)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); return t
}
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c)
}
export default function ReflectiveFloor() {
  const noise = useMemo(noiseTex, []), shadow = useMemo(glowTex, [])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[400, 400]} />
        <MeshReflectorMaterial resolution={1024} blur={[160, 40]} mixBlur={0.25} mixStrength={62} mixContrast={1.05} mirror={0.97}
          depthScale={0.35} minDepthThreshold={0.35} maxDepthThreshold={1.6} distortion={0.06} distortionMap={noise}
          color="#1a1418" metalness={0} roughness={0.75} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004}><planeGeometry args={[1.6, 1.6]} /><meshBasicMaterial map={shadow} transparent opacity={0.8} depthWrite={false} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.003}><planeGeometry args={[7, 7]} /><meshBasicMaterial map={shadow} transparent opacity={0.45} depthWrite={false} /></mesh>
    </group>
  )
}
