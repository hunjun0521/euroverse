import { Clone, ContactShadows, Sparkles, useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getTerrainHeight, literarySpots, RIVER_BRIDGE_ZS } from '../../data/literarySpots'

const FOLIAGE_COLORS = ['#2d6a4f', '#386641', '#40916c'] as const
const TRUNK_COLOR = '#5c4033'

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
    try {
      g.computeTangents()
    } catch {
      // Tangents are optional; a failure must not blank the world.
    }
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

function makeWaterNoise() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n =
        Math.sin(x * 0.21 + y * 0.07) * 0.5 +
        Math.sin(x * 0.05 - y * 0.18) * 0.35 +
        Math.sin((x + y) * 0.11) * 0.15
      const v = Math.floor(118 + n * 110)
      const i = (y * size + x) * 4
      image.data[i] = v
      image.data[i + 1] = v
      image.data[i + 2] = v
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3.5, 9)
  tex.needsUpdate = true
  return tex
}

function RhineRiver() {
  const wrap = useRef<THREE.Group>(null)
  const { scene, animations } = useGLTF('/models/water_animation.glb')
  const waveMap = useMemo(() => makeWaterNoise(), [])
  const cloned = useMemo(() => {
    const root = scene.clone(true)
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.receiveShadow = true
      mesh.material = new THREE.MeshStandardMaterial({
        color: '#3882a6',
        emissive: '#1e5f7d',
        emissiveIntensity: 0.22,
        metalness: 0.15,
        roughness: 0.25,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        side: THREE.DoubleSide,
        roughnessMap: waveMap,
        emissiveMap: waveMap,
      })
    })
    return root
  }, [scene, waveMap])
  const { actions, names } = useAnimations(animations, wrap)

  useEffect(() => {
    const clip = names[0] ? actions[names[0]] : undefined
    clip?.reset().fadeIn(0.25).play()
    return () => {
      clip?.fadeOut(0.15)
    }
  }, [actions, names])

  useFrame((_, delta) => {
    if (!waveMap) return
    waveMap.offset.x = (waveMap.offset.x + delta * 0.035) % 1
    waveMap.offset.y = (waveMap.offset.y + delta * 0.02) % 1
  })

  useLayoutEffect(() => {
    if (!wrap.current) return
    // Measure the unscaled mesh. A parent scale from a previous fit must not
    // shrink this box, or a second layout pass would leave the river at full size.
    wrap.current.scale.set(1, 1, 1)
    wrap.current.position.set(0, 0, 0)
    cloned.position.set(0, 0, 0)
    cloned.rotation.set(0, 0, 0)
    cloned.scale.setScalar(1)
    wrap.current.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(cloned)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    cloned.position.set(-center.x, -box.min.y, -center.z)

    const sx = 12.4 / Math.max(size.x, 0.001)
    const sz = 64 / Math.max(size.z, 0.001)
    const sy = Math.min(0.55, Math.max(0.18, Math.min(sx, sz) * 0.42))
    wrap.current.scale.set(sx, sy, sz)
    wrap.current.position.set(0, -0.28, 0)
  }, [cloned])

  return (
    <group>
      <group ref={wrap}>
        <primitive object={cloned} />
      </group>
      {([-6.4, 6.4] as const).map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, 0]}>
          <planeGeometry args={[2.2, 62]} />
          <meshStandardMaterial color="#d5c4a6" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function boundsInParent(object: THREE.Object3D) {
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object)
  const parent = object.parent
  if (parent) {
    parent.updateMatrixWorld(true)
    box.applyMatrix4(parent.matrixWorld.clone().invert())
  }
  return box
}

function DreamyBridge({ z }: { z: number }) {
  const { scene } = useGLTF('/models/dreamy_bridge.glb')
  const prepared = useMemo(() => {
    const root = scene.clone(true)
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      const isDeck = mats.some((mat) => (mat?.name ?? '').includes('13_'))
      mesh.userData.bridgeDeck = isDeck
    })
    return root
  }, [scene])

  useLayoutEffect(() => {
    prepared.position.set(0, 0, 0)
    prepared.rotation.set(0, 0, 0)
    prepared.scale.setScalar(1)
    prepared.updateMatrixWorld(true)

    let box = boundsInParent(prepared)
    let size = box.getSize(new THREE.Vector3())
    if (size.z > size.x) prepared.rotation.y = Math.PI / 2
    prepared.updateMatrixWorld(true)

    box = boundsInParent(prepared)
    size = box.getSize(new THREE.Vector3())
    const span = 15.2
    prepared.scale.setScalar(span / Math.max(size.x, 0.001))
    prepared.updateMatrixWorld(true)

    box = boundsInParent(prepared)
    size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    prepared.position.x -= center.x
    prepared.position.z -= center.z
    // Seat piers in the water and keep the deck near walking height.
    prepared.position.y += -0.38 - box.min.y
    prepared.updateMatrixWorld(true)
    box = boundsInParent(prepared)
    const deckGuess = box.min.y + box.getSize(new THREE.Vector3()).y * 0.42
    prepared.position.y += 0.72 - deckGuess
  }, [prepared])

  return (
    <group position={[0, 0, z]}>
      <primitive object={prepared} />
    </group>
  )
}

function RiverBridges() {
  return (
    <group>
      {RIVER_BRIDGE_ZS.map((z) => (
        <DreamyBridge key={z} z={z} />
      ))}
    </group>
  )
}

function MangoTrees() {
  const { scene } = useGLTF('/models/mango_tree.glb')

  const variants = useMemo(() => {
    return FOLIAGE_COLORS.map((foliage) => {
      const root = scene.clone(true)
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.castShadow = true
        mesh.receiveShadow = true
        const label = `${mesh.name} ${obj.parent?.name ?? ''}`.toLowerCase()
        const isLeaf = /leaf|leaves|foliage|crown/.test(label)
        mesh.material = new THREE.MeshStandardMaterial({
          color: isLeaf ? foliage : TRUNK_COLOR,
          roughness: 0.85,
          metalness: 0.05,
        })
      })
      root.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(root)
      const size = box.getSize(new THREE.Vector3())
      const height = Math.max(size.y, 0.001)
      const normalize = 4.2 / height
      root.scale.setScalar(normalize)
      root.updateMatrixWorld(true)
      const fitted = new THREE.Box3().setFromObject(root)
      root.position.y -= fitted.min.y
      root.position.x -= (fitted.min.x + fitted.max.x) * 0.5
      root.position.z -= (fitted.min.z + fitted.max.z) * 0.5
      return root
    })
  }, [scene])

  const placements = useMemo(() => {
    const items: { x: number; y: number; z: number; rot: number; s: number }[] = []
    literarySpots.forEach((spot, si) => {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + seeded(si * 17 + k) * 0.35
        const r = 6.6 + seeded(si * 9 + k * 2.4) * 2.1
        let x = spot.position[0] + Math.cos(a) * r
        let z = spot.position[2] + Math.sin(a) * r
        if (Math.abs(x) < 7.4) {
          x = spot.position[0] < 0 ? Math.min(x, -8.2) : Math.max(x, 8.2)
        }
        x = THREE.MathUtils.clamp(x, -38, 38)
        z = THREE.MathUtils.clamp(z, -28, 28)
        items.push({
          x,
          y: getTerrainHeight(x, z),
          z,
          rot: seeded(si * 3 + k) * Math.PI * 2,
          s: 0.78 + seeded(si + k * 4.2) * 0.38,
        })
      }
    })
    return items
  }, [])

  return (
    <group>
      {placements.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} rotation={[0, p.rot, 0]} scale={p.s}>
          <Clone object={variants[i % variants.length]} />
        </group>
      ))}
    </group>
  )
}

useGLTF.preload('/models/mango_tree.glb')
useGLTF.preload('/models/water_animation.glb')
useGLTF.preload('/models/dreamy_bridge.glb')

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
      <fogExp2 attach="fog" args={['#e7f0f4', 0.007]} />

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

      {/* Immediate ground so the canvas is never an empty cream void while GLBs load. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[92, 68]} />
        <meshStandardMaterial color="#c4b496" roughness={0.96} />
      </mesh>

      <Suspense fallback={null}>
        <TerrainHills />
      </Suspense>
      <Suspense
        fallback={
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
            <planeGeometry args={[11, 62]} />
            <meshStandardMaterial
              color="#3882a6"
              emissive="#1e5f7d"
              emissiveIntensity={0.22}
              roughness={0.25}
              metalness={0.15}
            />
          </mesh>
        }
      >
        <RhineRiver />
      </Suspense>
      <Suspense fallback={null}>
        <RiverBridges />
      </Suspense>
      <Suspense fallback={null}>
        <MangoTrees />
      </Suspense>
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

      <EffectComposer multisampling={0}>
        <Bloom intensity={0.12} luminanceThreshold={0.92} luminanceSmoothing={0.4} mipmapBlur />
        <Vignette eskil={false} offset={0.16} darkness={0.32} />
      </EffectComposer>
    </>
  )
}
