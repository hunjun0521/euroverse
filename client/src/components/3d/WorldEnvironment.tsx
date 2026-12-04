import { ContactShadows, Environment, Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'

function WaterPlane() {
  const ref = useRef<THREE.Mesh>(null)
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#d9e4ea',
        metalness: 0.05,
        roughness: 0.15,
        transmission: 0.35,
        thickness: 0.6,
        transparent: true,
        opacity: 0.85,
      }),
    [],
  )

  useFrame((state) => {
    if (!ref.current) return
    ref.current.position.y = -0.08 + Math.sin(state.clock.elapsedTime * 0.4) * 0.015
  })

  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow material={material}>
      <planeGeometry args={[70, 42]} />
    </mesh>
  )
}

function LiteraryMapFloor() {
  return (
    <group>
      {/* Parchment continent plate */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[26, 64]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.9} metalness={0.02} />
      </mesh>

      {/* France / Germany tint bands */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-9, 0.01, 0]}>
        <planeGeometry args={[18, 20]} />
        <meshStandardMaterial color="#e8dcc8" transparent opacity={0.55} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, 0.01, 0]}>
        <planeGeometry args={[18, 20]} />
        <meshStandardMaterial color="#e2d5c0" transparent opacity={0.55} roughness={1} />
      </mesh>

      {/* Border meridian */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, 0.02, 0]}>
        <planeGeometry args={[0.08, 18]} />
        <meshBasicMaterial color="#b08d57" transparent opacity={0.35} />
      </mesh>

      {/* Soft path ribbons */}
      {[
        [[-18, 0.025, 4], [-14, 0.025, -6]],
        [[-14, 0.025, -6], [-10, 0.025, 8]],
        [[-10, 0.025, 8], [-3, 0.025, 0]],
        [[-3, 0.025, 0], [4, 0.025, -5]],
        [[4, 0.025, -5], [10, 0.025, 5]],
        [[10, 0.025, 5], [16, 0.025, -3]],
        [[16, 0.025, -3], [20, 0.025, 6]],
      ].map((pair, i) => {
        const [a, b] = pair as [[number, number, number], [number, number, number]]
        const mid: [number, number, number] = [(a[0] + b[0]) / 2, 0.025, (a[2] + b[2]) / 2]
        const dx = b[0] - a[0]
        const dz = b[2] - a[2]
        const len = Math.hypot(dx, dz)
        const rot = Math.atan2(dx, dz)
        return (
          <mesh key={i} position={mid} rotation={[-Math.PI / 2, 0, -rot]}>
            <planeGeometry args={[0.35, len]} />
            <meshStandardMaterial color="#d4c3a5" transparent opacity={0.7} roughness={1} />
          </mesh>
        )
      })}
    </group>
  )
}

export function WorldEnvironment() {
  return (
    <>
      <color attach="background" args={['#f4efe6']} />
      <fogExp2 attach="fog" args={['#f4efe6', 0.016]} />

      <ambientLight intensity={0.55} color="#fff6e8" />
      <directionalLight
        position={[8, 14, 6]}
        intensity={1.35}
        color="#ffe2b8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={60}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <hemisphereLight args={['#fff0d8', '#c9b89a', 0.35]} />

      <Environment preset="sunset" environmentIntensity={0.55} />

      <WaterPlane />
      <LiteraryMapFloor />

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.35}
        scale={50}
        blur={2.8}
        far={12}
        color="#6b5a3e"
      />

      <Sparkles
        count={120}
        scale={[48, 10, 32]}
        size={3}
        speed={0.25}
        opacity={0.55}
        color="#e8c87a"
        position={[0, 3, 0]}
      />
      <Sparkles
        count={60}
        scale={[36, 6, 24]}
        size={1.5}
        speed={0.15}
        opacity={0.35}
        color="#fff4d6"
        position={[0, 2, 0]}
      />

      <EffectComposer multisampling={4}>
        <Bloom intensity={0.28} luminanceThreshold={0.82} luminanceSmoothing={0.35} mipmapBlur />
        <Vignette eskil={false} offset={0.18} darkness={0.42} />
      </EffectComposer>
    </>
  )
}
