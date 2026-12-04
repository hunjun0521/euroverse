import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { LiterarySpot } from '../../data/literarySpots'
import { useTransparentTexture } from '../../hooks/useTransparentTexture'

interface LandmarkStandeeProps {
  spot: LiterarySpot
  highlighted: boolean
  onSelect: (id: string) => void
}

export function LandmarkStandee({ spot, highlighted, onSelect }: LandmarkStandeeProps) {
  const { texture, aspect, loading } = useTransparentTexture(spot.image)
  const group = useRef<THREE.Group>(null)
  const glow = useRef<THREE.Mesh>(null)
  const baseY = 0
  const height = 3.4
  const width = height * aspect

  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c9a45c',
        metalness: 0.85,
        roughness: 0.28,
        emissive: '#8a6a30',
        emissiveIntensity: 0.15,
      }),
    [],
  )

  useFrame((state, delta) => {
    if (!group.current) return
    const t = state.clock.elapsedTime
    const targetY = highlighted ? 0.35 : 0
    const targetScale = highlighted ? 1.06 : 1
    group.current.position.y = THREE.MathUtils.lerp(
      group.current.position.y,
      baseY + targetY + Math.sin(t * 1.4 + spot.position[0]) * 0.04,
      1 - Math.exp(-delta * 3),
    )
    const s = THREE.MathUtils.lerp(group.current.scale.x, targetScale, 1 - Math.exp(-delta * 4))
    group.current.scale.setScalar(s)

    if (glow.current) {
      const mat = glow.current.material as THREE.MeshBasicMaterial
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, highlighted ? 0.45 : 0.12, 1 - Math.exp(-delta * 4))
      glow.current.scale.setScalar(
        THREE.MathUtils.lerp(glow.current.scale.x, highlighted ? 1.35 : 1, 1 - Math.exp(-delta * 3)),
      )
    }
  })

  return (
    <group position={spot.position}>
      <group
        ref={group}
        onClick={(e) => {
          e.stopPropagation()
          onSelect(spot.id)
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        {/* Gold pedestal */}
        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} material={goldMat} receiveShadow>
          <circleGeometry args={[0.85, 48]} />
        </mesh>
        <mesh position={[0, 0.14, 0]} material={goldMat} castShadow>
          <cylinderGeometry args={[0.72, 0.82, 0.12, 48]} />
        </mesh>
        <mesh position={[0, 0.22, 0]} material={goldMat}>
          <torusGeometry args={[0.7, 0.035, 12, 48]} />
        </mesh>

        {/* Soft ground shadow disc */}
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.1, 32]} />
          <meshBasicMaterial color="#2c2418" transparent opacity={0.18} />
        </mesh>

        {/* Proximity glow ring */}
        <mesh ref={glow} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.95, 1.25, 48]} />
          <meshBasicMaterial color="#f0d9a0" transparent opacity={0.12} side={THREE.DoubleSide} />
        </mesh>

        {/* Pop-up book standee plane */}
        {!loading && texture && (
          <mesh position={[0, 0.28 + height / 2, 0]} castShadow>
            <planeGeometry args={[width, height]} />
            <meshStandardMaterial
              map={texture}
              transparent
              alphaTest={0.08}
              roughness={0.65}
              metalness={0.05}
              side={THREE.DoubleSide}
              emissive={highlighted ? '#ffe6b0' : '#000000'}
              emissiveIntensity={highlighted ? 0.22 : 0}
            />
          </mesh>
        )}

        {/* Thin gold frame edge behind plane for depth */}
        {!loading && texture && (
          <mesh position={[0, 0.28 + height / 2, -0.02]}>
            <planeGeometry args={[width + 0.06, height + 0.06]} />
            <meshStandardMaterial
              color="#b08d57"
              metalness={0.7}
              roughness={0.35}
              transparent
              opacity={0.55}
            />
          </mesh>
        )}

        <Text
          position={[0, 0.28 + height + 0.35, 0]}
          fontSize={0.22}
          color="#2c2418"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.01}
          outlineColor="#f4efe6"
        >
          {spot.name}
        </Text>
        <Text
          position={[0, 0.28 + height + 0.12, 0]}
          fontSize={0.12}
          color="#7a6848"
          anchorX="center"
          anchorY="middle"
        >
          {spot.workTitle}
        </Text>
      </group>
    </group>
  )
}
