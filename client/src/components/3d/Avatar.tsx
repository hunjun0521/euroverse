import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { COSTUME_CATALOG, type CostumeId } from '../../data/literarySpots'

export interface AvatarProps {
  position: THREE.Vector3
  rotationY: number
  name: string
  cloak?: CostumeId | null
  accessory?: CostumeId | null
  hat?: CostumeId | null
  isLocal?: boolean
  targetPosition?: THREE.Vector3
  targetRotationY?: number
  onLerpUpdate?: (pos: THREE.Vector3, rotY: number) => void
}

export function Avatar({
  position,
  rotationY,
  name,
  cloak,
  accessory,
  hat,
  isLocal = false,
  targetPosition,
  targetRotationY,
  onLerpUpdate,
}: AvatarProps) {
  const group = useRef<THREE.Group>(null)
  const smoothPos = useRef(position.clone())
  const smoothRot = useRef(rotationY)

  const cloakColor = cloak ? COSTUME_CATALOG[cloak]?.color ?? '#4a3728' : null
  const hatColor = hat ? COSTUME_CATALOG[hat]?.color ?? '#2b2b2b' : null
  const accessoryColor = accessory ? COSTUME_CATALOG[accessory]?.color ?? '#c9a227' : null

  const bodyMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f0e2cf', roughness: 0.65, metalness: 0.05 }),
    [],
  )
  const clothMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#8b7355', roughness: 0.75 }),
    [],
  )

  useFrame((_, delta) => {
    if (!group.current) return
    const damp = 1 - Math.exp(-delta * (isLocal ? 5.5 : 4))

    const goal = targetPosition ?? position
    const goalRot = targetRotationY ?? rotationY

    smoothPos.current.x = THREE.MathUtils.lerp(smoothPos.current.x, goal.x, damp)
    smoothPos.current.y = THREE.MathUtils.lerp(smoothPos.current.y, goal.y, damp)
    smoothPos.current.z = THREE.MathUtils.lerp(smoothPos.current.z, goal.z, damp)
    smoothRot.current = THREE.MathUtils.lerp(smoothRot.current, goalRot, damp)

    group.current.position.copy(smoothPos.current)
    group.current.rotation.y = smoothRot.current

    onLerpUpdate?.(smoothPos.current, smoothRot.current)
  })

  return (
    <group ref={group} position={position.toArray()}>
      {/* Body */}
      <mesh position={[0, 0.95, 0]} castShadow material={clothMat}>
        <capsuleGeometry args={[0.28, 0.55, 6, 12]} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow material={bodyMat}>
        <sphereGeometry args={[0.22, 16, 16]} />
      </mesh>

      {/* Cloak / coat / cape / robe */}
      {cloakColor && (
        <mesh position={[0, 1.05, -0.05]} castShadow>
          <coneGeometry args={[0.48, 1.05, 16, 1, true]} />
          <meshStandardMaterial
            color={cloakColor}
            side={THREE.DoubleSide}
            roughness={0.7}
            metalness={cloak?.includes('montecristo') ? 0.35 : 0.1}
          />
        </mesh>
      )}

      {/* Hat / ears */}
      {hatColor && hat === 'bremen_ears' && (
        <group position={[0, 1.78, 0]}>
          <mesh position={[-0.16, 0.08, 0]} rotation={[0, 0, 0.35]}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color={hatColor} />
          </mesh>
          <mesh position={[0.16, 0.08, 0]} rotation={[0, 0, -0.35]}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color={hatColor} />
          </mesh>
        </group>
      )}
      {hatColor && hat === 'valjean_hat' && (
        <group position={[0, 1.78, 0]}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.2, 0.14, 20]} />
            <meshStandardMaterial color={hatColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.3, 24]} />
            <meshStandardMaterial color={hatColor} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Accessories */}
      {accessoryColor && accessory === 'alsace_scarf' && (
        <group position={[0, 1.38, 0.05]}>
          <mesh rotation={[0.55, 0, 0]}>
            <torusGeometry args={[0.26, 0.07, 10, 24]} />
            <meshStandardMaterial color={accessoryColor} roughness={0.7} />
          </mesh>
          <mesh position={[0.12, -0.22, 0.18]} rotation={[0.2, 0.3, 0.4]}>
            <boxGeometry args={[0.12, 0.45, 0.04]} />
            <meshStandardMaterial color="#c45a45" />
          </mesh>
          <mesh position={[-0.05, -0.18, 0.2]} rotation={[0.15, -0.2, -0.25]}>
            <boxGeometry args={[0.1, 0.35, 0.035]} />
            <meshStandardMaterial color="#f2e6d4" />
          </mesh>
        </group>
      )}
      {accessoryColor && accessory === 'lorelei_harp' && (
        <mesh position={[0.42, 1.15, 0.12]} rotation={[0, 0.2, 0.15]} castShadow>
          <torusGeometry args={[0.2, 0.035, 10, 28, Math.PI * 1.45]} />
          <meshStandardMaterial color={accessoryColor} metalness={0.9} roughness={0.2} emissive={accessoryColor} emissiveIntensity={0.2} />
        </mesh>
      )}

      <Html position={[0, 2.05, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
        <div
          className="font-serif whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] tracking-wide"
          style={{
            background: 'rgba(255,255,255,0.7)',
            border: '1px solid rgba(255,255,255,0.45)',
            color: '#2c2418',
            backdropFilter: 'blur(6px)',
          }}
        >
          {name}
        </div>
      </Html>
    </group>
  )
}
