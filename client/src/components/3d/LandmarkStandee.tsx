import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getTerrainHeight, type LiterarySpot } from '../../data/literarySpots'
import { useTransparentTexture } from '../../hooks/useTransparentTexture'

interface LandmarkStandeeProps {
  spot: LiterarySpot
  highlighted: boolean
  onSelect?: (id: string) => void
}

function PedestalGarden({ radius = 2.6 }: { radius?: number }) {
  const posts = useMemo(() => {
    const items: { x: number; z: number; rot: number }[] = []
    const n = 10
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      items.push({ x: Math.cos(a) * radius, z: Math.sin(a) * radius, rot: a })
    }
    return items
  }, [radius])

  return (
    <group>
      {posts.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation={[0, -p.rot, 0]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.18, 0.7, 0.18]} />
            <meshStandardMaterial color="#9a8b74" roughness={0.9} />
          </mesh>
          <mesh position={[0.55, 0.62, 0]}>
            <boxGeometry args={[1.05, 0.08, 0.08]} />
            <meshStandardMaterial color="#b08d57" metalness={0.35} roughness={0.45} />
          </mesh>
        </group>
      ))}
      {/* Low stone ring */}
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.15, radius + 0.2, 48]} />
        <meshStandardMaterial color="#cfc0a6" roughness={0.95} />
      </mesh>
      {/* Tiny path lamps */}
      {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a, i) => {
        const x = Math.cos(a) * (radius + 0.85)
        const z = Math.sin(a) * (radius + 0.85)
        return (
          <group key={`pl-${i}`} position={[x, 0, z]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.07, 1.1, 8]} />
              <meshStandardMaterial color="#5c5040" metalness={0.2} roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.15, 0]}>
              <sphereGeometry args={[0.11, 8, 8]} />
              <meshStandardMaterial color="#f0d9a0" emissive="#e8c36a" emissiveIntensity={0.7} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export function LandmarkStandee({ spot, highlighted, onSelect }: LandmarkStandeeProps) {
  const { texture, aspect, loading } = useTransparentTexture(spot.image, spot.nameEn)
  const group = useRef<THREE.Group>(null)
  const glow = useRef<THREE.Mesh>(null)
  const halo = useRef<THREE.PointLight>(null)
  const groundY = getTerrainHeight(spot.position[0], spot.position[2])
  const height = 4.2
  const width = height * Math.max(0.55, aspect)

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
    const targetY = groundY + (highlighted ? 0.45 : 0)
    const targetScale = highlighted ? 1.08 : 1
    group.current.position.y = THREE.MathUtils.lerp(
      group.current.position.y,
      targetY + Math.sin(t * 1.3 + spot.position[0]) * 0.05,
      1 - Math.exp(-delta * 3),
    )
    const s = THREE.MathUtils.lerp(group.current.scale.x, targetScale, 1 - Math.exp(-delta * 4))
    group.current.scale.setScalar(s)

    if (glow.current) {
      const mat = glow.current.material as THREE.MeshBasicMaterial
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, highlighted ? 0.55 : 0.12, 1 - Math.exp(-delta * 4))
      glow.current.scale.setScalar(
        THREE.MathUtils.lerp(glow.current.scale.x, highlighted ? 1.45 : 1, 1 - Math.exp(-delta * 3)),
      )
    }
    if (halo.current) {
      halo.current.intensity = THREE.MathUtils.lerp(
        halo.current.intensity,
        highlighted ? 1.6 : 0.15,
        1 - Math.exp(-delta * 3),
      )
    }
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
        <PedestalGarden />

        <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} material={goldMat} receiveShadow>
          <circleGeometry args={[1.2, 48]} />
        </mesh>
        <mesh position={[0, 0.18, 0]} material={goldMat} castShadow>
          <cylinderGeometry args={[0.98, 1.12, 0.18, 48]} />
        </mesh>
        <mesh position={[0, 0.3, 0]} material={goldMat}>
          <torusGeometry args={[0.95, 0.045, 12, 48]} />
        </mesh>

        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.5, 32]} />
          <meshBasicMaterial color="#2c2418" transparent opacity={0.18} />
        </mesh>

        <mesh ref={glow} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.25, 1.7, 48]} />
          <meshBasicMaterial color="#f0d9a0" transparent opacity={0.12} side={THREE.DoubleSide} />
        </mesh>

        <pointLight
          ref={halo}
          position={[0, 3.2, 1.2]}
          color="#f0d9a0"
          intensity={0.15}
          distance={12}
          decay={2}
        />

        {!loading && texture && (
          <mesh position={[0, 0.4 + height / 2, 0]} castShadow>
            <planeGeometry args={[width, height]} />
            <meshStandardMaterial
              map={texture}
              transparent
              alphaTest={0.08}
              roughness={0.65}
              metalness={0.05}
              side={THREE.DoubleSide}
              emissive={highlighted ? '#ffe6b0' : '#000000'}
              emissiveIntensity={highlighted ? 0.25 : 0}
            />
          </mesh>
        )}

        {!loading && texture && (
          <mesh position={[0, 0.4 + height / 2, -0.04]}>
            <planeGeometry args={[width + 0.1, height + 0.1]} />
            <meshStandardMaterial
              color="#b08d57"
              metalness={0.7}
              roughness={0.35}
              transparent
              opacity={0.5}
            />
          </mesh>
        )}

        <Text
          position={[0, 0.4 + height + 0.72, 0]}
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
          position={[0, 0.4 + height + 0.38, 0]}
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
          position={[0, 0.4 + height + 0.1, 0]}
          fontSize={0.15}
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
