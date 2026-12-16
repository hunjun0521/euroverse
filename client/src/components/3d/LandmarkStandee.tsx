import { Text, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getTerrainHeight, type LiterarySpot } from '../../data/literarySpots'

interface LandmarkStandeeProps {
  spot: LiterarySpot
  highlighted: boolean
  onSelect?: (id: string) => void
}

function LandmarkLabels({
  spot,
  contentTop,
}: {
  spot: LiterarySpot
  contentTop: number
}) {
  return (
    <>
      <Text
        position={[0, contentTop + 0.72, 0]}
        fontSize={0.42}
        color="#b08d57"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.014}
        outlineColor="#f4efe6"
      >
        {String(spot.regionNumber)}
      </Text>
      <Text
        position={[0, contentTop + 0.38, 0]}
        fontSize={0.3}
        color="#2c2418"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.012}
        outlineColor="#f4efe6"
      >
        {spot.name}
      </Text>
      <Text
        position={[0, contentTop + 0.1, 0]}
        fontSize={0.15}
        color="#7a6848"
        anchorX="center"
        anchorY="middle"
      >
        {spot.workTitle}
      </Text>
    </>
  )
}

/** Bounds in the parent group's space, so landmark placement stays on the spot. */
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

function LandmarkModelVisual({ url, targetHeight }: { url: string; targetHeight: number }) {
  const { scene } = useGLTF(url)
  const prepared = useMemo(() => {
    const root = scene.clone(true)
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    return root
  }, [scene])

  useLayoutEffect(() => {
    prepared.position.set(0, 0, 0)
    prepared.rotation.set(0, 0, 0)
    prepared.scale.setScalar(1)
    prepared.updateMatrixWorld(true)

    const box = boundsInParent(prepared)
    const size = box.getSize(new THREE.Vector3())
    const height = Math.max(size.y, 0.001)
    const scale = targetHeight / height
    prepared.scale.setScalar(scale)
    prepared.updateMatrixWorld(true)

    const fitted = boundsInParent(prepared)
    const center = fitted.getCenter(new THREE.Vector3())
    prepared.position.x -= center.x
    prepared.position.z -= center.z
    prepared.position.y += -fitted.min.y
  }, [prepared, targetHeight])

  return <primitive object={prepared} />
}

/** Stone marker for regions that have no building model. */
function RegionStele({
  accent,
  highlighted,
}: {
  accent: string
  highlighted: boolean
}) {
  return (
    <group>
      <mesh position={[0, 1.35, 0]} castShadow>
        <boxGeometry args={[0.85, 2.7, 0.28]} />
        <meshStandardMaterial
          color="#d9c7a3"
          roughness={0.72}
          metalness={0.08}
          emissive={highlighted ? '#ffe6b0' : '#000000'}
          emissiveIntensity={highlighted ? 0.18 : 0}
        />
      </mesh>
      <mesh position={[0, 2.85, 0]} castShadow>
        <boxGeometry args={[1.05, 0.18, 0.36]} />
        <meshStandardMaterial color="#cfc0a6" metalness={0.08} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.55, 0.16]}>
        <boxGeometry args={[0.42, 0.42, 0.04]} />
        <meshStandardMaterial
          color={accent}
          metalness={0.2}
          roughness={0.5}
          emissive={accent}
          emissiveIntensity={highlighted ? 0.35 : 0.12}
        />
      </mesh>
    </group>
  )
}

export function LandmarkStandee({ spot, highlighted, onSelect }: LandmarkStandeeProps) {
  const group = useRef<THREE.Group>(null)
  const groundY = getTerrainHeight(spot.position[0], spot.position[2])
  const companions = spot.companions ?? []
  const hasModel = Boolean(spot.model) || companions.length > 0
  const modelHeight = Math.max(
    spot.model ? (spot.modelHeight ?? 7.5) : 0,
    ...companions.map((item) => item.modelHeight),
    hasModel ? 0 : 7.5,
  )
  const contentTop = hasModel ? modelHeight : 3.05

  useFrame((_, delta) => {
    if (!group.current) return
    const targetScale = highlighted ? 1.04 : 1
    const s = THREE.MathUtils.lerp(group.current.scale.x, targetScale, 1 - Math.exp(-delta * 4))
    group.current.scale.setScalar(s)
    group.current.position.y = groundY
  })

  return (
    <group position={[spot.position[0], 0, spot.position[2]]}>
      <group
        ref={group}
        position={[0, groundY, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onSelect?.(spot.id)
        }}
        onPointerOver={() => {
          if (onSelect) document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        {hasModel ? (
          <>
            {spot.model ? (
              <Suspense fallback={null}>
                <group position={spot.modelOffset ?? [0, 0, 0]}>
                  <LandmarkModelVisual url={spot.model} targetHeight={spot.modelHeight ?? 7.5} />
                </group>
              </Suspense>
            ) : null}
            {companions.map((item) => (
              <Suspense key={item.model} fallback={null}>
                <group position={item.modelOffset}>
                  <LandmarkModelVisual url={item.model} targetHeight={item.modelHeight} />
                </group>
              </Suspense>
            ))}
          </>
        ) : (
          <RegionStele accent={spot.costumeColor} highlighted={highlighted} />
        )}

        <LandmarkLabels spot={spot} contentTop={contentTop} />
      </group>
    </group>
  )
}

useGLTF.preload('/models/notre_dame_de_paris.glb')
useGLTF.preload('/models/anime_medieval_house.glb')
useGLTF.preload('/models/cliff_face_v2.glb')
useGLTF.preload('/models/low-poly_medieval_tavern.glb')
useGLTF.preload('/models/hamburger_stadtmusikanten.glb')
useGLTF.preload('/models/castle.glb')
useGLTF.preload('/models/medieval_half_timbered_house.glb')
useGLTF.preload('/models/kickelhahn_tower.glb')
useGLTF.preload('/models/new_castle_door.glb')
