import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { U } from '../animations/growthTimeline.js'

const vs = `attribute vec4 aS; uniform float uTime,uDust,uPx; varying float vA; varying float vC;
void main(){ float y=mod(aS.y+uTime*aS.w,7.5); vec3 p=vec3(aS.x*cos(aS.z+uTime*.05*aS.w),y,aS.x*sin(aS.z+uTime*.05*aS.w));
 vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uPx*(.8+aS.w*3.)*(2./-mv.z);
 vA=uDust*(.35+.65*sin(uTime*(1.+aS.w*4.)+aS.z*9.))*smoothstep(0.,.6,y)*smoothstep(7.5,5.,y); vC=fract(aS.z*3.1); }`
const fs = `varying float vA; varying float vC; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard;
 gl_FragColor=vec4(mix(vec3(1.,.55,.7),vec3(1.,.88,.7),vC),smoothstep(.5,0.,d)*max(vA,0.)*.7); }`

export default function ParticleSystem() {
  const { geo, mat } = useMemo(() => {
    const n = 700, a = new Float32Array(n * 4)
    for (let i = 0; i < n; i++) a.set([0.4 + Math.random() * 3.1, Math.random() * 7.5, Math.random() * 6.283, 0.04 + Math.random() * 0.1], i * 4)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('aS', new THREE.BufferAttribute(a, 4))
    const mat = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uDust: U.uDust, uPx: { value: 14 } } })
    return { geo, mat }
  }, [])
  useFrame((s) => { mat.uniforms.uTime.value = s.clock.elapsedTime })
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={3} />
}
