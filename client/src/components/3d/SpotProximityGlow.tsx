import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { boundFor, subscribeLandmarkBounds } from '../../data/landmarkBounds'
import { getTerrainHeight, literarySpots } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

const OUTER = 14
const INNER = 9
const MOTE_COUNT = 20
const CHAMPAGNE = new THREE.Color('#f6e0b5')
const WARM_WHITE = new THREE.Color('#fff8e7')
const STAMPED = new THREE.Color('#a8dadc')

function proximityTarget(distance: number) {
  if (distance >= OUTER) return 0
  if (distance <= INNER) return 1
  return (OUTER - distance) / (OUTER - INNER)
}

function makeRingTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const gradient = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size * 0.5)
  gradient.addColorStop(0, 'rgba(255,248,231,0)')
  gradient.addColorStop(0.62, 'rgba(246,224,181,0.18)')
  gradient.addColorStop(0.82, 'rgba(255,248,231,0.9)')
  gradient.addColorStop(1, 'rgba(246,224,181,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

function SpotGlow({
  spotId,
  ringMap,
}: {
  spotId: string
  ringMap: THREE.CanvasTexture | null
}) {
  const spot = literarySpots.find((item) => item.id === spotId)!
  const ring = useRef<THREE.Mesh>(null)
  const ringMat = useRef<THREE.MeshBasicMaterial>(null)
  const motes = useRef<THREE.Points>(null)
  const moteMat = useRef<THREE.PointsMaterial>(null)
  const factor = useRef(0)
  const stamped = useGameStore((s) => s.unlockedStamps.includes(spotId))
  const groundY = getTerrainHeight(spot.position[0], spot.position[2])
  const [radius, setRadius] = useState(() => boundFor(spot).radius)

  useEffect(() => subscribeLandmarkBounds(() => setRadius(boundFor(spot).radius)), [spot])

  const moteGeo = useMemo(() => {
    const positions = new Float32Array(MOTE_COUNT * 3)
    for (let i = 0; i < MOTE_COUNT; i++) {
      const angle = (i / MOTE_COUNT) * Math.PI * 2
      const r = Math.max(1.4, boundFor(spot).radius * 0.55) + (i % 5) * 0.22
      positions[i * 3] = Math.cos(angle) * r
      positions[i * 3 + 1] = (i % 7) * 0.18
      positions[i * 3 + 2] = Math.sin(angle) * r
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [radius])

  useFrame((state, delta) => {
    const pose = useGameStore.getState().playerPose
    const distance = Math.hypot(pose.x - spot.position[0], pose.z - spot.position[2])
    const target = proximityTarget(distance)
    factor.current = THREE.MathUtils.lerp(factor.current, target, 1 - Math.exp(-delta * 3.2))
    const glow = factor.current
    const pulse = 0.82 + Math.sin(state.clock.elapsedTime * 1.35) * 0.18
    const color = stamped ? STAMPED : CHAMPAGNE.clone().lerp(WARM_WHITE, glow)

    if (ring.current && ringMat.current) {
      const bound = boundFor(spot)
      ring.current.position.set(bound.x, groundY + 0.03, bound.z)
      ring.current.scale.setScalar(Math.max(2.2, bound.radius + 0.4) / 2.4)
      ringMat.current.color.copy(color)
      ringMat.current.opacity = glow * (0.22 + glow * 0.55) * pulse
      ring.current.visible = glow > 0.01
    }

    if (motes.current && moteMat.current) {
      const positions = motes.current.geometry.attributes.position
      for (let i = 0; i < MOTE_COUNT; i++) {
        let y = positions.getY(i) + delta * (0.35 + (i % 4) * 0.08)
        if (y > 2.4) y = 0.05
        positions.setY(i, y)
      }
      positions.needsUpdate = true
      motes.current.position.set(spot.position[0], groundY + 0.08, spot.position[2])
      moteMat.current.color.copy(color)
      moteMat.current.opacity = glow * 0.9
      motes.current.visible = glow > 0.02
    }
  })

  return (
    <group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[spot.position[0], groundY + 0.03, spot.position[2]]}>
        <ringGeometry args={[2.28, 2.4, 72]} />
        <meshBasicMaterial
          ref={ringMat}
          map={ringMap ?? undefined}
          color={CHAMPAGNE}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      <points ref={motes} geometry={moteGeo} position={[spot.position[0], groundY, spot.position[2]]}>
        <pointsMaterial
          ref={moteMat}
          color={CHAMPAGNE}
          size={0.16}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
    </group>
  )
}

function ActiveSpotLight() {
  const light = useRef<THREE.PointLight>(null)

  useFrame((_, delta) => {
    if (!light.current) return
    const pose = useGameStore.getState().playerPose
    let best: (typeof literarySpots)[number] | null = null
    let bestDist = Infinity
    for (const spot of literarySpots) {
      const d = Math.hypot(pose.x - spot.position[0], pose.z - spot.position[2])
      if (d < bestDist) {
        bestDist = d
        best = spot
      }
    }
    const target = best ? proximityTarget(bestDist) : 0
    const next = THREE.MathUtils.lerp(light.current.intensity / 1.8, target, 1 - Math.exp(-delta * 3.2))
    light.current.intensity = next * 1.8
    if (best && target > 0) {
      const groundY = getTerrainHeight(best.position[0], best.position[2])
      light.current.position.set(best.position[0], groundY + 2.4, best.position[2])
    }
  })

  return <pointLight ref={light} color="#ffdf9e" intensity={0} distance={16} decay={2} />
}

export function SpotProximityGlow() {
  const ringMap = useMemo(() => makeRingTexture(), [])
  return (
    <group>
      {literarySpots.map((spot) => (
        <SpotGlow key={spot.id} spotId={spot.id} ringMap={ringMap} />
      ))}
      <ActiveSpotLight />
    </group>
  )
}
