import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import TypographyFlower from './TypographyFlower.jsx'
import CameraController from './CameraController.jsx'
import ReflectiveFloor from './ReflectiveFloor.jsx'
import ParticleSystem from './ParticleSystem.jsx'
import { loadFonts } from '../utils/fonts.js'
import { buildAtlas } from '../utils/textAtlas.js'
import languages from '../utils/languageData.json'

export default function Experience() {
  const [atlas, setAtlas] = useState(null)
  const [free, setFree] = useState(false)
  useEffect(() => {
    let live = true
    ;(async () => {
      const stack = await loadFonts()
      await document.fonts.ready
      if (live) setAtlas(buildAtlas(languages, stack))
    })()
    return () => { live = false }
  }, [])
  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: false, powerPreference: 'high-performance' }} camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}>
      <color attach="background" args={['#070306']} />
      <fogExp2 attach="fog" args={['#070306', 0.03]} />
      <ambientLight color="#ffe6ee" intensity={1} />
      <pointLight position={[3, 8, 5]} color="#ffb3c8" intensity={40} distance={30} />
      <spotLight position={[-6, 10, -4]} color="#ffe2b8" angle={0.5} penumbra={1} intensity={60} />
      {atlas && <><TypographyFlower atlas={atlas} onDone={setFree} /><CameraController free={free} /></>}
      <ReflectiveFloor />
      <ParticleSystem />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur luminanceThreshold={0.86} luminanceSmoothing={0.2} intensity={0.35} radius={0.6} />
        <Vignette eskil={false} offset={0.3} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  )
}
