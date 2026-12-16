import { Clone, ContactShadows, Environment, Sparkles, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getTerrainHeight, literarySpots } from '../../data/literarySpots'

function seeded(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function cloneTiledTexture(tex: THREE.Texture | null, repeatU: number, repeatV: number) {
  if (!tex) return null
  const next = tex.clone()
  next.wrapS = THREE.RepeatWrapping
  next.wrapT = THREE.RepeatWrapping
  next.repeat.set(repeatU, repeatV)
  next.anisotropy = 8
  next.needsUpdate = true
  return next
}

function TerrainHills() {
  const { scene } = useGLTF('/models/floor_material.glb')

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(92, 68, 72, 54)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const river = Math.exp(-(x * x) / (2 * 5.5 * 5.5))
      const y = getTerrainHeight(x, z) * (1 - river * 0.95) - river * 0.28
      pos.setY(i, y)
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
    g.computeTangents()
    return g
  }, [])

  const floorMat = useMemo(() => {
    let source: THREE.MeshStandardMaterial | undefined
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!source && mesh.isMesh) {
        source = mesh.material as THREE.MeshStandardMaterial
      }
    })
    if (!source) {
      return new THREE.MeshStandardMaterial({ color: '#4a463c', roughness: 0.88 })
    }

    // One GLB tile sheet ≈ 4×4 stones; keep stones ~1.3 world units across the map.
    const repeatU = 92 / 5.2
    const repeatV = 68 / 5.2
    const src = source
    const mat = src.clone()
    mat.map = cloneTiledTexture(src.map, repeatU, repeatV)
    mat.normalMap = cloneTiledTexture(src.normalMap, repeatU, repeatV)
    mat.roughnessMap = cloneTiledTexture(src.roughnessMap, repeatU, repeatV)
    mat.metalnessMap = cloneTiledTexture(src.metalnessMap, repeatU, repeatV)
    mat.aoMap = cloneTiledTexture(src.aoMap, repeatU, repeatV)
    mat.side = THREE.FrontSide
    mat.needsUpdate = true
    return mat
  }, [scene])

  return <mesh geometry={geo} material={floorMat} receiveShadow />
}

useGLTF.preload('/models/floor_material.glb')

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
        <planeGeometry args={[11, 62]} />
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
      {([-6.4, 6.4] as const).map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, 0]}>
          <planeGeometry args={[2.2, 62]} />
          <meshStandardMaterial color="#d5c4a6" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function BorderBridge() {
  return (
    <group position={[0, 0.15, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[14, 0.28, 3.4]} />
        <meshStandardMaterial color="#c4b49a" roughness={0.75} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13.5, 2]} />
        <meshStandardMaterial color="#b5a48a" roughness={0.9} />
      </mesh>
      {([-4.5, 0, 4.5] as const).map((x) => (
        <mesh key={`pier-${x}`} castShadow position={[x, -0.35, 0]}>
          <boxGeometry args={[1.8, 1.6, 2.6]} />
          <meshStandardMaterial color="#8f816c" roughness={0.88} />
        </mesh>
      ))}
      {([-1.5, 1.5] as const).map((z) => (
        <group key={z}>
          <mesh position={[0, 1.05, z]}>
            <boxGeometry args={[13.8, 0.12, 0.12]} />
            <meshStandardMaterial color="#b08d57" metalness={0.55} roughness={0.35} />
          </mesh>
          {[-5, -2.5, 0, 2.5, 5].map((x) => (
            <mesh key={`${z}-${x}`} position={[x, 0.85, z]}>
              <cylinderGeometry args={[0.06, 0.07, 0.55, 8]} />
              <meshStandardMaterial color="#b08d57" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, -0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[2.4, 0.28, 10, 24, Math.PI]} />
        <meshStandardMaterial color="#a89880" roughness={0.8} />
      </mesh>
    </group>
  )
}

function MangoTrees() {
  const { scene } = useGLTF('/models/mango_tree.glb')
  const count = 72

  const prepared = useMemo(() => {
    const root = scene.clone(true)
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    root.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(root)
    const size = box.getSize(new THREE.Vector3())
    const height = Math.max(size.y, 0.001)
    // Normalize so base unit height ≈ 4.2 world units before per-tree scale.
    const normalize = 4.2 / height
    root.scale.setScalar(normalize)
    root.updateMatrixWorld(true)
    const fitted = new THREE.Box3().setFromObject(root)
    root.position.y -= fitted.min.y
    root.position.x -= (fitted.min.x + fitted.max.x) * 0.5
    root.position.z -= (fitted.min.z + fitted.max.z) * 0.5
    return root
  }, [scene])

  const placements = useMemo(() => {
    const items: { x: number; y: number; z: number; rot: number; s: number }[] = []
    for (let i = 0; items.length < count && i < count * 6; i++) {
      const side = seeded(i * 3.1) > 0.42 ? 1 : -1
      const x = side * (8 + seeded(i * 7.3) * 30)
      const z = (seeded(i * 11.9) - 0.5) * 56
      if (Math.abs(x) < 7) continue
      let tooClose = false
      for (const spot of literarySpots) {
        const d = Math.hypot(x - spot.position[0], z - spot.position[2])
        if (d < 5) {
          tooClose = true
          break
        }
      }
      if (tooClose) continue
      items.push({
        x,
        y: getTerrainHeight(x, z),
        z,
        rot: seeded(i) * Math.PI * 2,
        s: 0.75 + seeded(i * 5.5) * 0.45,
      })
    }
    return items
  }, [])

  return (
    <group>
      {placements.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} rotation={[0, p.rot, 0]} scale={p.s}>
          <Clone object={prepared} />
        </group>
      ))}
    </group>
  )
}

useGLTF.preload('/models/mango_tree.glb')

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
          const r = 3.4 + seeded(si + k) * 0.9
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
          const r = 2.6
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
          const r = 1.8 + seeded(si * 40 + k) * 2.8
          const x = spot.position[0] + Math.cos(ang) * r
          const z = spot.position[2] + Math.sin(ang) * r
          dummy.position.set(x, getTerrainHeight(x, z) + 0.08, z)
          dummy.rotation.set(0, ang, 0)
          const s = 0.55 + seeded(k + si) * 0.55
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
          const r = 3.4 + seeded(si + k) * 0.9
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
      <mesh position={[-22, 0.08, -26]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 0.9]} />
        <meshBasicMaterial color="#b08d57" transparent opacity={0.22} />
      </mesh>
      <mesh position={[22, 0.08, -26]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 0.9]} />
        <meshBasicMaterial color="#b08d57" transparent opacity={0.22} />
      </mesh>
    </group>
  )
}

export function WorldEnvironment() {
  return (
    <>
      <color attach="background" args={['#f4efe6']} />
      <fogExp2 attach="fog" args={['#f4efe6', 0.018]} />

      <ambientLight intensity={0.5} color="#fff6e8" />
      <directionalLight
        position={[18, 28, 12]}
        intensity={1.25}
        color="#ffe2b8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={120}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
      />
      <hemisphereLight args={['#fff0d8', '#c9b89a', 0.4]} />

      <Environment preset="sunset" environmentIntensity={0.5} />

      <TerrainHills />
      <RhineRiver />
      <BorderBridge />
      <MangoTrees />
      <VillageProps />
      <LampCaps />
      <RegionLabels />

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.28}
        scale={110}
        blur={2.4}
        far={14}
        color="#6b5a3e"
      />

      <Sparkles
        count={120}
        scale={[88, 12, 64]}
        size={3}
        speed={0.22}
        opacity={0.5}
        color="#e8c87a"
        position={[0, 4, 0]}
      />
      <Sparkles
        count={60}
        scale={[70, 8, 50]}
        size={1.5}
        speed={0.14}
        opacity={0.32}
        color="#fff4d6"
        position={[0, 2.5, 0]}
      />

      <EffectComposer multisampling={4}>
        <Bloom intensity={0.26} luminanceThreshold={0.82} luminanceSmoothing={0.35} mipmapBlur />
        <Vignette eskil={false} offset={0.16} darkness={0.4} />
      </EffectComposer>
    </>
  )
}
