import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { boundFor, pushOutOfLandmarks } from '../../data/landmarkBounds'
import {
  clampToBridgeDeck,
  getWalkHeight,
  isOnBridge,
  isRiverCrossing,
  literarySpots,
  WORLD_BOUNDS,
} from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { Avatar } from './Avatar'
import { ClickRipple, type Ripple } from './ClickRipple'

const MOVE_SPEED = 9
const KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])

interface PlayerControllerProps {
  onMove?: (payload: { x: number; z: number; rotY: number; anim: 'Idle' | 'Walk' }) => void
  speech?: string | null
}

export function PlayerController({ onMove, speech = null }: PlayerControllerProps) {
  const { camera, gl, scene } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const target = useRef(new THREE.Vector3(-6, 0, 6))
  const pos = useRef(new THREE.Vector3(-6, 0, 6))
  const rotY = useRef(0)
  const lastTeleportId = useRef(0)
  // Orbit camera state
  const yaw = useRef(0.35)
  const pitch = useRef(0.48)
  const dist = useRef(14)
  const orbitSmooth = useRef({ yaw: 0.35, pitch: 0.48, dist: 14 })
  const dragging = useRef(false)
  const lastPtr = useRef({ x: 0, y: 0 })
  const pointerMoved = useRef(false)

  const [ripples, setRipples] = useState<Ripple[]>([])
  const rippleId = useRef(0)
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const floorPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), [])
  const clickPoint = useMemo(() => new THREE.Vector3(), [])
  const camPos = useMemo(() => new THREE.Vector3(), [])
  const lookAt = useMemo(() => new THREE.Vector3(), [])
  const downRay = useMemo(() => new THREE.Raycaster(), [])
  const downDir = useMemo(() => new THREE.Vector3(0, -1, 0), [])
  const rayOrigin = useMemo(() => new THREE.Vector3(), [])

  const setNearSpotId = useGameStore((s) => s.setNearSpotId)
  const setPlayerPose = useGameStore((s) => s.setPlayerPose)
  const teleportRequest = useGameStore((s) => s.teleportRequest)
  const clearTeleportRequest = useGameStore((s) => s.clearTeleportRequest)
  const playerName = useGameStore((s) => s.playerName)
  const equippedCharacter = useGameStore((s) => s.equippedCharacter)
  const archiveSpotId = useGameStore((s) => s.archiveSpotId)
  const journeyStarted = useGameStore((s) => s.journeyStarted)
  const inputLocked = Boolean(archiveSpotId) || !journeyStarted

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
    const el = gl.domElement

    const onDown = (event: PointerEvent) => {
      if (inputLocked) return
      const targetEl = event.target as HTMLElement
      if (targetEl.closest('[data-ui-root]')) return
      dragging.current = true
      pointerMoved.current = false
      lastPtr.current = { x: event.clientX, y: event.clientY }
      el.setPointerCapture(event.pointerId)
    }

    const onMove = (event: PointerEvent) => {
      if (!dragging.current) return
      const dx = event.clientX - lastPtr.current.x
      const dy = event.clientY - lastPtr.current.y
      if (Math.hypot(dx, dy) > 3) pointerMoved.current = true
      lastPtr.current = { x: event.clientX, y: event.clientY }
      // Drag to orbit
      yaw.current -= dx * 0.005
      pitch.current = THREE.MathUtils.clamp(pitch.current + dy * 0.0035, 0.18, 1.15)
    }

    const onUp = (event: PointerEvent) => {
      if (!dragging.current) return
      dragging.current = false
      try {
        el.releasePointerCapture(event.pointerId)
      } catch {
        /* ignore */
      }

      // Treat as click-to-move only if it wasn't a drag
      if (pointerMoved.current || inputLocked) return
      const targetEl = event.target as HTMLElement
      if (targetEl.closest('[data-ui-root]')) return

      const rect = el.getBoundingClientRect()
      const ndc = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      let deckHit: THREE.Intersection | undefined
      try {
        const decks: THREE.Object3D[] = []
        scene.traverse((obj) => {
          if (obj.userData.bridgeDeck) decks.push(obj)
        })
        deckHit = decks.length ? raycaster.intersectObjects(decks, false)[0] : undefined
      } catch {
        deckHit = undefined
      }
      if (deckHit) {
        clickPoint.copy(deckHit.point)
      } else if (!raycaster.ray.intersectPlane(floorPlane, clickPoint)) {
        return
      }
      const x = THREE.MathUtils.clamp(clickPoint.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX)
      const z = THREE.MathUtils.clamp(clickPoint.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ)
      let gx = x
      let gz = z
      if (Math.abs(gx) < 4.5 && !isRiverCrossing(gz)) {
        gx = gx < 0 ? -5.5 : 5.5
      }
      gz = clampToBridgeDeck(gx, gz)
      const clearedClick = pushOutOfLandmarks(gx, gz)
      gx = clearedClick.x
      gz = clearedClick.z
      target.current.set(gx, 0, gz)
      const id = ++rippleId.current
      setRipples((r) => [...r, { id, x: gx, z: gz, born: performance.now() }])
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      dist.current = THREE.MathUtils.clamp(dist.current + event.deltaY * 0.02, 7, 28)
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
    }
  }, [inputLocked, camera, floorPlane, gl, raycaster, clickPoint, scene])

  useFrame((_, delta) => {
    if (teleportRequest && teleportRequest.id !== lastTeleportId.current) {
      lastTeleportId.current = teleportRequest.id
      const tx = THREE.MathUtils.clamp(teleportRequest.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX)
      const tz = THREE.MathUtils.clamp(teleportRequest.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ)
      const cz = clampToBridgeDeck(tx, tz)
      const cleared = pushOutOfLandmarks(tx, cz)
      target.current.set(cleared.x, 0, cleared.z)
      pos.current.set(cleared.x, getWalkHeight(cleared.x, cleared.z), cleared.z)
      clearTeleportRequest()
    }

    if (inputLocked) return

    const forward = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const right = new THREE.Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current))
    const move = new THREE.Vector3()
    if (keys.current.w || keys.current.arrowup) move.add(forward)
    if (keys.current.s || keys.current.arrowdown) move.sub(forward)
    if (keys.current.a || keys.current.arrowleft) move.sub(right)
    if (keys.current.d || keys.current.arrowright) move.add(right)

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(MOVE_SPEED * delta)
      target.current.add(move)
      target.current.x = THREE.MathUtils.clamp(target.current.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX)
      target.current.z = THREE.MathUtils.clamp(target.current.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ)
      if (Math.abs(target.current.x) < 4.5 && !isRiverCrossing(target.current.z)) {
        target.current.x = target.current.x < 0 ? -5.5 : 5.5
      }
      target.current.z = clampToBridgeDeck(target.current.x, target.current.z)
      const clearedTarget = pushOutOfLandmarks(target.current.x, target.current.z)
      target.current.x = clearedTarget.x
      target.current.z = clearedTarget.z
    }

    const damp = 1 - Math.exp(-delta * 3.4)
    pos.current.x = THREE.MathUtils.lerp(pos.current.x, target.current.x, damp)
    pos.current.z = THREE.MathUtils.lerp(pos.current.z, target.current.z, damp)
    pos.current.z = clampToBridgeDeck(pos.current.x, pos.current.z)
    const clearedPos = pushOutOfLandmarks(pos.current.x, pos.current.z)
    pos.current.x = clearedPos.x
    pos.current.z = clearedPos.z

    let walkY = getWalkHeight(pos.current.x, pos.current.z)
    if (isOnBridge(pos.current.x, pos.current.z)) {
      try {
        const decks: THREE.Object3D[] = []
        scene.traverse((obj) => {
          if (obj.userData.bridgeDeck) decks.push(obj)
        })
        rayOrigin.set(pos.current.x, walkY + 4, pos.current.z)
        downRay.set(rayOrigin, downDir)
        downRay.far = 8
        const hit = decks.length ? downRay.intersectObjects(decks, false)[0] : undefined
        if (hit && Number.isFinite(hit.point.y)) walkY = Math.max(walkY, hit.point.y)
      } catch {
        // Keep the sampled arch height if a deck raycast fails.
      }
    }
    pos.current.y = THREE.MathUtils.lerp(pos.current.y, walkY, 1 - Math.exp(-delta * 8))

    const dx = target.current.x - pos.current.x
    const dz = target.current.z - pos.current.z
    const distToTarget = Math.hypot(dx, dz)
    if (distToTarget > 0.05) {
      const desired = Math.atan2(dx, dz)
      rotY.current = THREE.MathUtils.lerp(rotY.current, desired, 1 - Math.exp(-delta * 7))
    }

    const od = 1 - Math.exp(-delta * 5)
    orbitSmooth.current.yaw = THREE.MathUtils.lerp(orbitSmooth.current.yaw, yaw.current, od)
    orbitSmooth.current.pitch = THREE.MathUtils.lerp(orbitSmooth.current.pitch, pitch.current, od)
    orbitSmooth.current.dist = THREE.MathUtils.lerp(orbitSmooth.current.dist, dist.current, od)

    const oy = orbitSmooth.current.yaw
    const op = orbitSmooth.current.pitch
    const odist = orbitSmooth.current.dist
    camPos.set(
      pos.current.x + Math.sin(oy) * Math.cos(op) * odist,
      pos.current.y + 1.2 + Math.sin(op) * odist,
      pos.current.z + Math.cos(oy) * Math.cos(op) * odist,
    )
    lookAt.set(pos.current.x, pos.current.y + 1.35, pos.current.z)

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, camPos.x, 1 - Math.exp(-delta * 3.5))
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, camPos.y, 1 - Math.exp(-delta * 3.5))
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, camPos.z, 1 - Math.exp(-delta * 3.5))
    camera.lookAt(lookAt)

    let nearest: string | null = null
    let best = Infinity
    for (const spot of literarySpots) {
      const bound = boundFor(spot)
      const d = Math.hypot(pos.current.x - bound.x, pos.current.z - bound.z)
      const reach = Math.max(spot.radius, bound.radius + 2.2)
      if (d < reach && d < best) {
        best = d
        nearest = spot.id
      }
    }
    setNearSpotId(nearest)

    setPlayerPose({ x: pos.current.x, z: pos.current.z, rotY: rotY.current })
    const moving = Math.hypot(target.current.x - pos.current.x, target.current.z - pos.current.z) > 0.08
    onMove?.({
      x: pos.current.x,
      z: pos.current.z,
      rotY: rotY.current,
      anim: moving ? 'Walk' : 'Idle',
    })
  })

  return (
    <>
      <Avatar
        position={pos.current}
        rotationY={rotY.current}
        targetPosition={pos.current}
        targetRotationY={rotY.current}
        name={playerName}
        character={equippedCharacter}
        speech={speech}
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
