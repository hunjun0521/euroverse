import { Canvas } from '@react-three/fiber'
import { Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { getTerrainHeight, literarySpots } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { Avatar } from './Avatar'
import { LandmarkStandee } from './LandmarkStandee'
import { PlayerController } from './PlayerController'
import { WorldEnvironment } from './WorldEnvironment'

interface SceneProps {
  onMove?: (payload: { x: number; z: number; rotY: number }) => void
}

export function Scene({ onMove }: SceneProps) {
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const openArchive = useGameStore((s) => s.openArchive)
  const remotePlayers = useGameStore((s) => s.remotePlayers)
  const playerName = useGameStore((s) => s.playerName)
  const messages = useGameStore((s) => s.chatMessages)

  const { byUserId, localSpeech } = useMemo(() => {
    const now = Date.now()
    const byUserId: Record<string, string> = {}
    let localSpeech: string | null = null
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]
      if (now - m.ts > 4500) continue
      if (!byUserId[m.userId]) byUserId[m.userId] = m.text
      if (!localSpeech && m.name === playerName) localSpeech = m.text
    }
    return { byUserId, localSpeech }
  }, [messages, playerName])

  return (
    <Canvas
      shadows
      dpr={[1, 1.6]}
      camera={{ position: [6, 14, 24], fov: 42, near: 0.1, far: 320 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ width: '100vw', height: '100vh', touchAction: 'none' }}
    >
      <Suspense fallback={null}>
        <WorldEnvironment />
        {literarySpots.map((spot) => (
          <LandmarkStandee
            key={spot.id}
            spot={spot}
            highlighted={nearSpotId === spot.id}
            onSelect={(id) => openArchive(id)}
          />
        ))}
        <PlayerController onMove={onMove} speech={localSpeech} />
        {Object.values(remotePlayers).map((p) => {
          const onBridge = Math.abs(p.x) < 11 && Math.abs(p.z) < 2.4
          const y = onBridge ? 0.72 : Math.max(0, getTerrainHeight(p.x, p.z))
          const pos = new THREE.Vector3(p.x, y, p.z)
          return (
            <Avatar
              key={p.id}
              position={pos}
              rotationY={p.rotY}
              targetPosition={pos}
              targetRotationY={p.rotY}
              name={p.name}
              cloak={p.costume}
              accessory={p.accessory}
              hat={p.hat}
              speech={byUserId[p.id] ?? null}
            />
          )
        })}
      </Suspense>
    </Canvas>
  )
}
