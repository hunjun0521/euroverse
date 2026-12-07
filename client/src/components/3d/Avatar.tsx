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
  speech?: string | null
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
  speech = null,
}: AvatarProps) {
  const group = useRef<THREE.Group>(null)
  const bob = useRef(0)
  const smoothPos = useRef(position.clone())
  const smoothRot = useRef(rotationY)
  const prev = useRef(position.clone())

  const cloakColor = cloak ? COSTUME_CATALOG[cloak]?.color ?? '#4a3728' : null
  const hatColor = hat ? COSTUME_CATALOG[hat]?.color ?? '#2b2b2b' : null
  const accessoryColor = accessory ? COSTUME_CATALOG[accessory]?.color ?? '#c9a227' : null

  const skin = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#f3e2cf', roughness: 0.55, metalness: 0.04 }),
    [],
  )
  const cloth = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#8b7355', roughness: 0.72 }),
    [],
  )

  useFrame((state, delta) => {
    if (!group.current) return
    const damp = 1 - Math.exp(-delta * (isLocal ? 6 : 4))
    const goal = targetPosition ?? position
    const goalRot = targetRotationY ?? rotationY

    smoothPos.current.x = THREE.MathUtils.lerp(smoothPos.current.x, goal.x, damp)
    smoothPos.current.y = THREE.MathUtils.lerp(smoothPos.current.y, goal.y, damp)
    smoothPos.current.z = THREE.MathUtils.lerp(smoothPos.current.z, goal.z, damp)
    smoothRot.current = THREE.MathUtils.lerp(smoothRot.current, goalRot, damp)

    const moved = prev.current.distanceTo(smoothPos.current) > 0.01
    prev.current.copy(smoothPos.current)
    bob.current = moved
      ? THREE.MathUtils.lerp(bob.current, Math.sin(state.clock.elapsedTime * 8) * 0.06, 0.2)
      : THREE.MathUtils.lerp(bob.current, 0, 0.15)

    group.current.position.set(
      smoothPos.current.x,
      smoothPos.current.y + bob.current,
      smoothPos.current.z,
    )
    group.current.rotation.y = smoothRot.current
  })

  return (
    <group ref={group} position={position.toArray()}>
      {/* Soft ground blob shadow */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.55, 20]} />
        <meshBasicMaterial color="#2c2418" transparent opacity={0.16} />
      </mesh>

      {/* Legs suggestion */}
      <mesh position={[-0.12, 0.28, 0]} castShadow material={cloth}>
        <capsuleGeometry args={[0.09, 0.28, 4, 8]} />
      </mesh>
      <mesh position={[0.12, 0.28, 0]} castShadow material={cloth}>
        <capsuleGeometry args={[0.09, 0.28, 4, 8]} />
      </mesh>

      {/* Body */}
      <mesh position={[0, 0.95, 0]} castShadow material={cloth}>
        <capsuleGeometry args={[0.32, 0.55, 6, 12]} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.58, 0]} castShadow material={skin}>
        <sphereGeometry args={[0.28, 18, 18]} />
      </mesh>
      {/* Blush dots */}
      <mesh position={[-0.16, 1.52, 0.22]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#e8a090" roughness={0.6} />
      </mesh>
      <mesh position={[0.16, 1.52, 0.22]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#e8a090" roughness={0.6} />
      </mesh>

      {/* Cloak / coat / cape / robe */}
      {cloakColor && (
        <mesh position={[0, 1.05, -0.06]} castShadow>
          <coneGeometry args={[0.55, 1.15, 18, 1, true]} />
          <meshStandardMaterial
            color={cloakColor}
            side={THREE.DoubleSide}
            roughness={0.68}
            metalness={cloak?.includes('montecristo') ? 0.35 : 0.08}
          />
        </mesh>
      )}

      {/* Hats */}
      {hatColor && hat === 'bremen_ears' && (
        <group position={[0, 1.86, 0]}>
          <mesh position={[-0.2, 0.1, 0]} rotation={[0, 0, 0.4]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color={hatColor} />
          </mesh>
          <mesh position={[0.2, 0.1, 0]} rotation={[0, 0, -0.4]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color={hatColor} />
          </mesh>
        </group>
      )}
      {hatColor && hat === 'valjean_hat' && (
        <group position={[0, 1.86, 0]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.22, 0.16, 20]} />
            <meshStandardMaterial color={hatColor} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.34, 24]} />
            <meshStandardMaterial color={hatColor} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Accessories */}
      {accessoryColor && accessory === 'alsace_scarf' && (
        <group position={[0, 1.38, 0.05]}>
          <mesh rotation={[0.55, 0, 0]}>
            <torusGeometry args={[0.28, 0.075, 10, 24]} />
            <meshStandardMaterial color={accessoryColor} roughness={0.7} />
          </mesh>
          <mesh position={[0.14, -0.25, 0.2]} rotation={[0.2, 0.3, 0.4]}>
            <boxGeometry args={[0.14, 0.5, 0.045]} />
            <meshStandardMaterial color="#c45a45" />
          </mesh>
        </group>
      )}
      {accessoryColor && accessory === 'lorelei_harp' && (
        <mesh position={[0.48, 1.15, 0.14]} rotation={[0, 0.2, 0.15]} castShadow>
          <torusGeometry args={[0.22, 0.04, 10, 28, Math.PI * 1.45]} />
          <meshStandardMaterial
            color={accessoryColor}
            metalness={0.9}
            roughness={0.2}
            emissive={accessoryColor}
            emissiveIntensity={0.25}
          />
        </mesh>
      )}

      <Html position={[0, 2.2, 0]} center distanceFactor={16} style={{ pointerEvents: 'none' }}>
        <div className="flex flex-col items-center gap-1">
          {speech && (
            <div
              className="font-serif max-w-[160px] rounded-2xl px-3 py-1.5 text-center text-[11px] leading-snug"
              style={{
                background: 'rgba(255,255,255,0.88)',
                border: '1px solid rgba(176,141,87,0.35)',
                color: '#2c2418',
                backdropFilter: 'blur(8px)',
                boxShadow: '0 6px 18px rgba(44,36,24,0.12)',
              }}
            >
              {speech}
            </div>
          )}
          <div
            className="font-serif whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] tracking-wide"
            style={{
              background: 'rgba(255,255,255,0.72)',
              border: '1px solid rgba(255,255,255,0.45)',
              color: '#2c2418',
              backdropFilter: 'blur(6px)',
            }}
          >
            {name}
          </div>
        </div>
      </Html>
    </group>
  )
}
