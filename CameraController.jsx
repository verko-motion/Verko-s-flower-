import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { U, cam } from '../animations/growthTimeline.js'
import { stemCurve } from '../utils/petalCoordinates.js'

const q = new URLSearchParams(location.search)
const view = q.get('view')?.split(',').map(Number)
const tgt = new THREE.Vector3()

export default function CameraController({ free }) {
  const { camera, size } = useThree()
  const controls = useRef()
  useEffect(() => {
    if (free && controls.current) { controls.current.target.copy(tgt); controls.current.update() }
  }, [free])
  useFrame(() => {
    if (free) return
    const c = view && view.length >= 4 ? { radius: view[0], az: view[1], el: view[2], ty: view[3], follow: 0 } : cam
    const aspect = size.width / size.height
    tgt.set(0, c.ty, 0).lerp(stemCurve.getPoint(U.uGrow.value), c.follow)
    const r = c.radius / Math.min(1, aspect * 0.95), az = THREE.MathUtils.degToRad(c.az), el = THREE.MathUtils.degToRad(c.el)
    camera.position.set(tgt.x + r * Math.cos(el) * Math.sin(az), Math.max(0.25, tgt.y + r * Math.sin(el)), tgt.z + r * Math.cos(el) * Math.cos(az))
    camera.lookAt(tgt)
  })
  return free ? (
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.06} autoRotate autoRotateSpeed={0.35}
      minDistance={2.5} maxDistance={30} maxPolarAngle={Math.PI / 2 - 0.04} enablePan={false} />
  ) : null
}
