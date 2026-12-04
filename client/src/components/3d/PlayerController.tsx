import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { literarySpots } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { Avatar } from './Avatar'
import { ClickRipple, type Ripple } from './ClickRipple'

const MOVE_SPEED = 5.2
const KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])

interface PlayerControllerProps {
  onMove?: (payload: { x: number; z: number; rotY: number }) => void
}

export function PlayerController({ onMove }: PlayerControllerProps) {
  const { camera, gl } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const target = useRef(new THREE.Vector3(0, 0, 8))
  const pos = useRef(new THREE.Vector3(0, 0, 8))
  const rotY = useRef(0)
  const camTarget = useRef(new THREE.Vector3(0, 4.5, 14))
  const camLook = useRef(new THREE.Vector3(0, 1.2, 8))
  const [ripples, setRipples] = useState<Ripple[]>([])
  const rippleId = useRef(0)
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const floorPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), [])
  const clickPoint = useMemo(() => new THREE.Vector3(), [])

  const setNearSpotId = useGameStore((s) => s.setNearSpotId)
  const playerName = useGameStore((s) => s.playerName)
  const equippedCloak = useGameStore((s) => s.equippedCloak)
  const equippedAccessory = useGameStore((s) => s.equippedAccessory)
  const equippedHat = useGameStore((s) => s.equippedHat)
  const archiveSpotId = useGameStore((s) => s.archiveSpotId)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (KEYS.has(k)) {
        keys.current[k] = true
        e.preventDefault()
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (archiveSpotId) return
      // Ignore UI clicks
      const targetEl = event.target as HTMLElement
      if (targetEl.closest('[data-ui-root]')) return

      const rect = gl.domElement.getBoundingClientRect()
      const ndc = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      if (raycaster.ray.intersectPlane(floorPlane, clickPoint)) {
        const x = THREE.MathUtils.clamp(clickPoint.x, -23, 23)
        const z = THREE.MathUtils.clamp(clickPoint.z, -16, 16)
        target.current.set(x, 0, z)
        const id = ++rippleId.current
        setRipples((r) => [...r, { id, x, z, born: performance.now() }])
      }
    }
    gl.domElement.addEventListener('pointerdown', onPointer)
    return () => gl.domElement.removeEventListener('pointerdown', onPointer)
  }, [archiveSpotId, camera, floorPlane, gl, raycaster, clickPoint])

  useFrame((_, delta) => {
    if (archiveSpotId) return

    const move = new THREE.Vector3()
    if (keys.current.w || keys.current.arrowup) move.z -= 1
    if (keys.current.s || keys.current.arrowdown) move.z += 1
    if (keys.current.a || keys.current.arrowleft) move.x -= 1
    if (keys.current.d || keys.current.arrowright) move.x += 1

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(MOVE_SPEED * delta)
      target.current.add(move)
      target.current.x = THREE.MathUtils.clamp(target.current.x, -23, 23)
      target.current.z = THREE.MathUtils.clamp(target.current.z, -16, 16)
    }

    // Inertia toward click/keyboard target
    const damp = 1 - Math.exp(-delta * 3.2)
    pos.current.x = THREE.MathUtils.lerp(pos.current.x, target.current.x, damp)
    pos.current.z = THREE.MathUtils.lerp(pos.current.z, target.current.z, damp)

    const dx = target.current.x - pos.current.x
    const dz = target.current.z - pos.current.z
    if (Math.hypot(dx, dz) > 0.04) {
      const desired = Math.atan2(dx, dz)
      rotY.current = THREE.MathUtils.lerp(rotY.current, desired, 1 - Math.exp(-delta * 6))
    }

    // Follow camera with heavy damping
    camLook.current.x = THREE.MathUtils.lerp(camLook.current.x, pos.current.x, 1 - Math.exp(-delta * 2.2))
    camLook.current.z = THREE.MathUtils.lerp(camLook.current.z, pos.current.z, 1 - Math.exp(-delta * 2.2))
    camTarget.current.x = THREE.MathUtils.lerp(
      camTarget.current.x,
      pos.current.x,
      1 - Math.exp(-delta * 1.8),
    )
    camTarget.current.z = THREE.MathUtils.lerp(
      camTarget.current.z,
      pos.current.z + 9.5,
      1 - Math.exp(-delta * 1.8),
    )
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, camTarget.current.x, 1 - Math.exp(-delta * 2))
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 5.2, 1 - Math.exp(-delta * 2))
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, camTarget.current.z, 1 - Math.exp(-delta * 2))
    camera.lookAt(camLook.current.x, 1.1, camLook.current.z)

    // Proximity to literary spots
    let nearest: string | null = null
    let best = Infinity
    for (const spot of literarySpots) {
      const d = Math.hypot(pos.current.x - spot.position[0], pos.current.z - spot.position[2])
      if (d < spot.radius && d < best) {
        best = d
        nearest = spot.id
      }
    }
    setNearSpotId(nearest)

    onMove?.({ x: pos.current.x, z: pos.current.z, rotY: rotY.current })
  })

  return (
    <>
      <Avatar
        position={pos.current}
        rotationY={rotY.current}
        targetPosition={pos.current}
        targetRotationY={rotY.current}
        name={playerName}
        cloak={equippedCloak}
        accessory={equippedAccessory}
        hat={equippedHat}
        isLocal
      />
      {ripples.map((r) => (
        <ClickRipple
          key={r.id}
          ripple={r}
          onDone={(id) => setRipples((list) => list.filter((x) => x.id !== id))}
        />
      ))}
    </>
  )
}
