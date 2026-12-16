import { Text, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { setLandmarkBound } from '../../data/landmarkBounds'
import { getTerrainHeight, type LiterarySpot } from '../../data/literarySpots'

const FOOTPRINT_LIMIT = 15

interface LandmarkStandeeProps {
  spot: LiterarySpot
  highlighted: boolean
  onSelect?: (id: string) => void
}

function LandmarkLabels({
  spot,
  labelY,
}: {
  spot: LiterarySpot
  labelY: number
}) {
  return (
    <>
      <Text
        position={[0, labelY + 0.38, 0]}
        fontSize={0.48}
        color="#b08d57"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.03}
        outlineColor="#f4efe6"
      >
        {String(spot.regionNumber)}
      </Text>
      <Text
        position={[0, labelY, 0]}
        fontSize={0.36}
        color="#2c2418"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.028}
        outlineColor="#f4efe6"
      >
        {spot.name}
      </Text>
      <Text
        position={[0, labelY - 0.32, 0]}
        fontSize={0.18}
        color="#7a6848"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.016}
        outlineColor="#f4efe6"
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

function LandmarkModelVisual({
  url,
  targetHeight,
  onFitted,
}: {
  url: string
  targetHeight: number
  onFitted?: (fit: { height: number; radius: number }) => void
}) {
  const { scene } = useGLTF(url)
  const fittedCb = useRef(onFitted)
  fittedCb.current = onFitted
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
    prepared.scale.setScalar(targetHeight / height)
    prepared.updateMatrixWorld(true)

    const fitted = boundsInParent(prepared)
    const fittedSize = fitted.getSize(new THREE.Vector3())
    const footprint = Math.max(fittedSize.x, fittedSize.z)
    if (footprint > FOOTPRINT_LIMIT) {
      prepared.scale.multiplyScalar(FOOTPRINT_LIMIT / footprint)
      prepared.updateMatrixWorld(true)
    }

    const grounded = boundsInParent(prepared)
    const center = grounded.getCenter(new THREE.Vector3())
    prepared.position.x -= center.x
    prepared.position.z -= center.z
    prepared.position.y += -grounded.min.y
    prepared.updateMatrixWorld(true)
    const placed = boundsInParent(prepared)
    const placedSize = placed.getSize(new THREE.Vector3())
    fittedCb.current?.({
      height: placed.max.y,
      radius: Math.hypot(placedSize.x, placedSize.z) * 0.5,
    })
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
  const models = useRef<THREE.Group>(null)
  const groundY = getTerrainHeight(spot.position[0], spot.position[2])
  const companions = spot.companions ?? []
  const hasModel = Boolean(spot.model) || companions.length > 0
  const [labelY, setLabelY] = useState((spot.modelHeight ?? 4) + 1.5)
  const fits = useRef<Record<string, { height: number; radius: number }>>({})

  const publishFits = () => {
    const values = Object.values(fits.current)
    if (!values.length) return
    const top = Math.max(...values.map((item) => item.height))
    const radius = Math.max(...values.map((item) => item.radius), spot.boundRadius)
    setLabelY(top + 1.5)
    setLandmarkBound(spot.id, {
      x: spot.position[0],
      z: spot.position[2],
      radius,
      top,
    })
  }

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
        <group ref={models}>
          {hasModel ? (
            <>
              {spot.model ? (
                <Suspense fallback={null}>
                  <group position={spot.modelOffset ?? [0, 0, 0]}>
                    <LandmarkModelVisual
                      url={spot.model}
                      targetHeight={spot.modelHeight ?? 7.5}
                      onFitted={(fit) => {
                        const offset = spot.modelOffset ?? [0, 0, 0]
                        fits.current[spot.model!] = {
                          height: fit.height + offset[1],
                          radius: fit.radius + Math.hypot(offset[0], offset[2]),
                        }
                        publishFits()
                      }}
                    />
                  </group>
                </Suspense>
              ) : null}
              {companions.map((item) => (
                <Suspense key={item.model} fallback={null}>
                  <group position={item.modelOffset}>
                    <LandmarkModelVisual
                      url={item.model}
                      targetHeight={item.modelHeight}
                      onFitted={(fit) => {
                        fits.current[item.model] = {
                          height: fit.height + item.modelOffset[1],
                          radius: fit.radius + Math.hypot(item.modelOffset[0], item.modelOffset[2]),
                        }
                        publishFits()
                      }}
                    />
                  </group>
                </Suspense>
              ))}
            </>
          ) : (
            <RegionStele accent={spot.costumeColor} highlighted={highlighted} />
          )}
        </group>

        <LandmarkLabels spot={spot} labelY={labelY} />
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
