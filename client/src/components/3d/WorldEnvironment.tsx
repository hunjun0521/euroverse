import { ContactShadows, Environment, Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getTerrainHeight, literarySpots, PATH_NODES } from '../../data/literarySpots'

function seeded(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function TerrainHills() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(240, 170, 96, 72)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      // Carve river trench
      const river = Math.exp(-(x * x) / (2 * 9 * 9))
      const y = getTerrainHeight(x, z) * (1 - river * 0.95) - river * 0.35
      pos.setY(i, y)
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
    return g
  }, [])

  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color="#e8dcc8" roughness={0.92} metalness={0.02} />
    </mesh>
  )
}

function RhineRiver() {
  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const meshRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (matRef.current) {
      matRef.current.emissiveIntensity = 0.08 + Math.sin(t * 0.7) * 0.03
    }
    if (meshRef.current) {
      meshRef.current.position.y = -0.22 + Math.sin(t * 0.55) * 0.025
    }
  })

  return (
    <group>
      <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]} receiveShadow>
        <planeGeometry args={[18, 160]} />
        <meshStandardMaterial
          ref={matRef}
          color="#8fb8c9"
          roughness={0.18}
          metalness={0.35}
          transparent
          opacity={0.88}
          emissive="#b7d7e4"
          emissiveIntensity={0.1}
        />
      </mesh>
      {/* Soft banks */}
      {([-10.5, 10.5] as const).map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, 0]}>
          <planeGeometry args={[3.2, 160]} />
          <meshStandardMaterial color="#d5c4a6" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function BorderBridge() {
  return (
    <group position={[0, 0.15, 0]}>
      {/* Deck */}
      <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[22, 0.28, 4.2]} />
        <meshStandardMaterial color="#c4b49a" roughness={0.75} metalness={0.08} />
      </mesh>
      {/* Stone path on bridge */}
      <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[21, 2.4]} />
        <meshStandardMaterial color="#b5a48a" roughness={0.9} />
      </mesh>
      {/* Piers */}
      {([-7, 0, 7] as const).map((x) => (
        <mesh key={`pier-${x}`} castShadow position={[x, -0.35, 0]}>
          <boxGeometry args={[2.4, 1.6, 3]} />
          <meshStandardMaterial color="#8f816c" roughness={0.88} />
        </mesh>
      ))}
      {/* Railings */}
      {([-1.85, 1.85] as const).map((z) => (
        <group key={z}>
          <mesh position={[0, 1.05, z]}>
            <boxGeometry args={[21.5, 0.12, 0.12]} />
            <meshStandardMaterial color="#b08d57" metalness={0.55} roughness={0.35} />
          </mesh>
          {[-8, -4, 0, 4, 8].map((x) => (
            <mesh key={`${z}-${x}`} position={[x, 0.85, z]}>
              <cylinderGeometry args={[0.06, 0.07, 0.55, 8]} />
              <meshStandardMaterial color="#b08d57" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Arch suggestion under bridge */}
      <mesh position={[0, -0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[3.2, 0.35, 10, 24, Math.PI]} />
        <meshStandardMaterial color="#a89880" roughness={0.8} />
      </mesh>
    </group>
  )
}

function StonePaths() {
  const segments = useMemo(() => {
    const out: { mid: [number, number, number]; len: number; rot: number }[] = []
    for (let i = 0; i < PATH_NODES.length - 1; i++) {
      const a = PATH_NODES[i]
      const b = PATH_NODES[i + 1]
      const dx = b[0] - a[0]
      const dz = b[2] - a[2]
      const len = Math.hypot(dx, dz)
      const mx = (a[0] + b[0]) / 2
      const mz = (a[2] + b[2]) / 2
      const my = Math.max(0.08, getTerrainHeight(mx, mz) + 0.08)
      // Keep path on bridge deck across the Rhine
      const bridgeY = Math.abs(mx) < 11 ? 0.74 : my
      out.push({
        mid: [mx, bridgeY, mz],
        len,
        rot: Math.atan2(dx, dz),
      })
    }
    return out
  }, [])

  return (
    <group>
      {segments.map((s, i) => (
        <mesh key={i} position={s.mid} rotation={[-Math.PI / 2, 0, -s.rot]} receiveShadow>
          <planeGeometry args={[1.45, s.len]} />
          <meshStandardMaterial color="#cfc0a6" roughness={0.95} />
        </mesh>
      ))}
      {/* Stepping stones along the path */}
      {PATH_NODES.map((n, i) => (
        <mesh
          key={`step-${i}`}
          position={[
            n[0],
            Math.abs(n[0]) < 11 ? 0.76 : getTerrainHeight(n[0], n[2]) + 0.1,
            n[2],
          ]}
          rotation={[-Math.PI / 2, 0, seeded(i * 4.2) * Math.PI]}
        >
          <circleGeometry args={[0.85, 6]} />
          <meshStandardMaterial color="#b9aa90" roughness={0.92} />
        </mesh>
      ))}
    </group>
  )
}

function InstancedTrees() {
  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const canopyRef = useRef<THREE.InstancedMesh>(null)
  const count = 180

  useLayoutEffect(() => {
    if (!trunkRef.current || !canopyRef.current) return
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    const canopyColors = ['#c47a4a', '#b86b3c', '#d4925c', '#8f5a3a', '#c9a05a', '#6f8f4e']

    let placed = 0
    for (let i = 0; placed < count && i < count * 4; i++) {
      const side = seeded(i * 3.1) > 0.42 ? 1 : -1
      const x = side * (14 + seeded(i * 7.3) * 92)
      const z = (seeded(i * 11.9) - 0.5) * 140
      // Keep clear of river and bridge plaza
      if (Math.abs(x) < 12) continue
      // Soft avoid exact landmark centers
      let tooClose = false
      for (const spot of literarySpots) {
        const d = Math.hypot(x - spot.position[0], z - spot.position[2])
        if (d < 7) {
          tooClose = true
          break
        }
      }
      if (tooClose) continue

      const y = getTerrainHeight(x, z)
      const s = 0.75 + seeded(i * 5.5) * 0.7
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, seeded(i) * Math.PI * 2, 0)
      dummy.scale.set(s, s, s)
      dummy.updateMatrix()
      trunkRef.current.setMatrixAt(placed, dummy.matrix)

      dummy.position.set(x, y + 2.1 * s, z)
      dummy.scale.set(s * 1.15, s * 1.15, s * 1.15)
      dummy.updateMatrix()
      canopyRef.current.setMatrixAt(placed, dummy.matrix)
      color.set(canopyColors[Math.floor(seeded(i * 2.2) * canopyColors.length)])
      canopyRef.current.setColorAt(placed, color)
      placed++
    }
    trunkRef.current.count = placed
    canopyRef.current.count = placed
    trunkRef.current.instanceMatrix.needsUpdate = true
    canopyRef.current.instanceMatrix.needsUpdate = true
    if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true
  }, [])

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, count]} castShadow>
        <cylinderGeometry args={[0.12, 0.22, 2.2, 6]} />
        <meshStandardMaterial color="#6b4f3a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, count]} castShadow>
        <sphereGeometry args={[1.15, 8, 8]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
    </group>
  )
}

function VillageProps() {
  const lampRef = useRef<THREE.InstancedMesh>(null)
  const benchRef = useRef<THREE.InstancedMesh>(null)
  const flowerRef = useRef<THREE.InstancedMesh>(null)

  const lampCount = literarySpots.length * 4
  const benchCount = literarySpots.length * 2
  const flowerCount = literarySpots.length * 10

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()

    if (lampRef.current) {
      let i = 0
      literarySpots.forEach((spot, si) => {
        for (let k = 0; k < 4; k++) {
          const ang = (Math.PI / 2) * k + seeded(si * 10 + k) * 0.2
          const r = 5.5 + seeded(si + k) * 1.5
          const x = spot.position[0] + Math.cos(ang) * r
          const z = spot.position[2] + Math.sin(ang) * r
          dummy.position.set(x, getTerrainHeight(x, z), z)
          dummy.rotation.set(0, ang, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          lampRef.current!.setMatrixAt(i++, dummy.matrix)
        }
      })
      lampRef.current.count = i
      lampRef.current.instanceMatrix.needsUpdate = true
    }

    if (benchRef.current) {
      let i = 0
      literarySpots.forEach((spot, si) => {
        for (let k = 0; k < 2; k++) {
          const ang = Math.PI * k + 0.6 + seeded(si * 3 + k)
          const r = 4.2
          const x = spot.position[0] + Math.cos(ang) * r
          const z = spot.position[2] + Math.sin(ang) * r
          dummy.position.set(x, getTerrainHeight(x, z) + 0.2, z)
          dummy.rotation.set(0, ang + Math.PI / 2, 0)
          dummy.scale.set(1, 1, 1)
          dummy.updateMatrix()
          benchRef.current!.setMatrixAt(i++, dummy.matrix)
        }
      })
      benchRef.current.count = i
      benchRef.current.instanceMatrix.needsUpdate = true
    }

    if (flowerRef.current) {
      const color = new THREE.Color()
      const palette = ['#d97b6c', '#e8c36a', '#d4a0c0', '#f0e6d4', '#9bbf7a']
      let i = 0
      literarySpots.forEach((spot, si) => {
        for (let k = 0; k < 10; k++) {
          const ang = seeded(si * 20 + k) * Math.PI * 2
          const r = 3 + seeded(si * 40 + k) * 5
          const x = spot.position[0] + Math.cos(ang) * r
          const z = spot.position[2] + Math.sin(ang) * r
          dummy.position.set(x, getTerrainHeight(x, z) + 0.08, z)
          dummy.rotation.set(0, ang, 0)
          const s = 0.6 + seeded(k + si) * 0.7
          dummy.scale.set(s, s, s)
          dummy.updateMatrix()
          flowerRef.current!.setMatrixAt(i, dummy.matrix)
          color.set(palette[Math.floor(seeded(si * 5 + k) * palette.length)])
          flowerRef.current!.setColorAt(i, color)
          i++
        }
      })
      flowerRef.current.count = i
      flowerRef.current.instanceMatrix.needsUpdate = true
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true
    }
  }, [])

  return (
    <group>
      <instancedMesh ref={lampRef} args={[undefined, undefined, lampCount]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 2.4, 8]} />
        <meshStandardMaterial color="#5c5040" roughness={0.7} metalness={0.25} />
      </instancedMesh>
      {/* Lamp heads as separate simple glow discs near spots via point lights would be costly;
          decorative gold caps via second instance omitted for perf — posts read as classic lamps. */}
      <instancedMesh ref={benchRef} args={[undefined, undefined, benchCount]} castShadow>
        <boxGeometry args={[1.4, 0.35, 0.45]} />
        <meshStandardMaterial color="#7a6248" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, flowerCount]}>
        <sphereGeometry args={[0.22, 6, 6]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
    </group>
  )
}

function LampCaps() {
  // Small emissive spheres atop lamp posts around spots
  return (
    <group>
      {literarySpots.flatMap((spot, si) =>
        [0, 1, 2, 3].map((k) => {
          const ang = (Math.PI / 2) * k + seeded(si * 10 + k) * 0.2
          const r = 5.5 + seeded(si + k) * 1.5
          const x = spot.position[0] + Math.cos(ang) * r
          const z = spot.position[2] + Math.sin(ang) * r
          const y = getTerrainHeight(x, z) + 1.35
          return (
            <mesh key={`${spot.id}-lamp-${k}`} position={[x, y, z]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshStandardMaterial
                color="#f0d9a0"
                emissive="#e8c36a"
                emissiveIntensity={0.65}
                roughness={0.4}
              />
            </mesh>
          )
        }),
      )}
    </group>
  )
}

function RegionLabels() {
  return (
    <group>
      <mesh position={[-55, 0.08, -68]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 1.2]} />
        <meshBasicMaterial color="#b08d57" transparent opacity={0.22} />
      </mesh>
      <mesh position={[55, 0.08, -68]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 1.2]} />
        <meshBasicMaterial color="#b08d57" transparent opacity={0.22} />
      </mesh>
    </group>
  )
}

export function WorldEnvironment() {
  return (
    <>
      <color attach="background" args={['#f4efe6']} />
      <fogExp2 attach="fog" args={['#f4efe6', 0.011]} />

      <ambientLight intensity={0.5} color="#fff6e8" />
      <directionalLight
        position={[28, 42, 18]}
        intensity={1.25}
        color="#ffe2b8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={220}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />
      <hemisphereLight args={['#fff0d8', '#c9b89a', 0.4]} />

      <Environment preset="sunset" environmentIntensity={0.5} />

      <TerrainHills />
      <RhineRiver />
      <BorderBridge />
      <StonePaths />
      <InstancedTrees />
      <VillageProps />
      <LampCaps />
      <RegionLabels />

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.28}
        scale={220}
        blur={2.6}
        far={18}
        color="#6b5a3e"
      />

      <Sparkles
        count={160}
        scale={[200, 18, 140]}
        size={3.5}
        speed={0.22}
        opacity={0.5}
        color="#e8c87a"
        position={[0, 5, 0]}
      />
      <Sparkles
        count={80}
        scale={[140, 10, 100]}
        size={1.6}
        speed={0.14}
        opacity={0.32}
        color="#fff4d6"
        position={[0, 3, 0]}
      />

      <EffectComposer multisampling={4}>
        <Bloom intensity={0.26} luminanceThreshold={0.82} luminanceSmoothing={0.35} mipmapBlur />
        <Vignette eskil={false} offset={0.16} darkness={0.4} />
      </EffectComposer>
    </>
  )
}
