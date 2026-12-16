import { Html, useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { CHARACTERS, type CharacterId } from '../../data/characters'

export interface AvatarProps {
  position: THREE.Vector3
  rotationY: number
  name: string
  character?: CharacterId | null
  isLocal?: boolean
  targetPosition?: THREE.Vector3
  targetRotationY?: number
  speech?: string | null
  anim?: 'Idle' | 'Walk'
}

function CharacterModel({ id, anim }: { id: CharacterId; anim?: 'Idle' | 'Walk' }) {
  const def = CHARACTERS[id] ?? CHARACTERS.casual_male
  const { scene, animations } = useGLTF(def.model)
  const root = useMemo(() => cloneSkinned(scene) as THREE.Object3D, [scene])
  const group = useRef<THREE.Group>(null)
  const { actions } = useAnimations(animations, group)
  const walking = useRef(false)
  const prev = useRef<THREE.Vector3 | null>(null)

  useLayoutEffect(() => {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.frustumCulled = false
    })
    root.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(root)
    const size = box.getSize(new THREE.Vector3())
    const scale = size.y > 0.001 ? def.height / size.y : 1
    root.scale.setScalar(scale)
    root.updateMatrixWorld(true)
    const fitted = new THREE.Box3().setFromObject(root)
    const center = fitted.getCenter(new THREE.Vector3())
    root.position.set(-center.x, -fitted.min.y, -center.z)
  }, [def.height, root])

  useLayoutEffect(() => {
    const idle = actions.Idle ?? actions.idle
    idle?.reset().fadeIn(0.12).play()
    walking.current = false
    return () => {
      idle?.fadeOut(0.08)
      actions.Walk?.fadeOut(0.08)
    }
  }, [actions])

  useFrame((_, delta) => {
    if (!group.current) return
    const world = new THREE.Vector3()
    group.current.getWorldPosition(world)
    if (!prev.current) {
      prev.current = world.clone()
      return
    }
    const speed = prev.current.distanceTo(world) / Math.max(delta, 1 / 120)
    prev.current.copy(world)
    const nextWalking = anim ? anim === 'Walk' : speed > 0.35
    if (nextWalking === walking.current) return
    walking.current = nextWalking
    const idle = actions.Idle ?? actions.idle
    const walk = actions.Walk ?? actions.walk
    if (nextWalking) {
      idle?.fadeOut(0.12)
      walk?.reset().fadeIn(0.12).play()
    } else {
      walk?.fadeOut(0.12)
      idle?.reset().fadeIn(0.12).play()
    }
  })

  return (
    <group ref={group}>
      <primitive object={root} />
    </group>
  )
}

export function Avatar({
  position,
  rotationY,
  name,
  character = 'casual_male',
  isLocal = false,
  targetPosition,
  targetRotationY,
  speech = null,
  anim,
}: AvatarProps) {
  const group = useRef<THREE.Group>(null)
  const smoothPos = useRef(position.clone())
  const smoothRot = useRef(rotationY)
  const id = character && CHARACTERS[character] ? character : 'casual_male'
  const height = CHARACTERS[id].height

  useFrame((_, delta) => {
    if (!group.current) return
    const damp = 1 - Math.exp(-delta * (isLocal ? 6 : 4))
    const goal = targetPosition ?? position
    const goalRot = targetRotationY ?? rotationY

    smoothPos.current.x = THREE.MathUtils.lerp(smoothPos.current.x, goal.x, damp)
    smoothPos.current.y = THREE.MathUtils.lerp(smoothPos.current.y, goal.y, damp)
    smoothPos.current.z = THREE.MathUtils.lerp(smoothPos.current.z, goal.z, damp)
    smoothRot.current = THREE.MathUtils.lerp(smoothRot.current, goalRot, damp)

    group.current.position.set(smoothPos.current.x, smoothPos.current.y, smoothPos.current.z)
    group.current.rotation.y = smoothRot.current
  })

  return (
    <group ref={group} position={position.toArray()}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#2c2418" transparent opacity={0.16} />
      </mesh>

      <Suspense fallback={null}>
        <CharacterModel key={id} id={id} anim={anim} />
      </Suspense>

      <Html
        position={[0, height + 0.62, 0]}
        center
        distanceFactor={16}
        zIndexRange={[12, 0]}
        style={{ pointerEvents: 'none' }}
      >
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

for (const character of Object.values(CHARACTERS)) {
  useGLTF.preload(character.model)
}
