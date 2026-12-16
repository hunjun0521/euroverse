import { Canvas } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { BRIDGE_WALK_Y, getTerrainHeight, isOnBridge, literarySpots } from '../../data/literarySpots'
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
      dpr={[1, 1.5]}
      camera={{ position: [4, 10, 16], fov: 42, near: 0.1, far: 180 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      onCreated={({ gl }) => {
        gl.setClearColor('#f4efe6', 1)
      }}
      fallback={
        <div className="flex h-full w-full items-center justify-center bg-[#f4efe6] px-6 text-center">
          <p className="font-serif text-base text-[#2c2418]">
            이 브라우저는 3D(WebGL)를 지원하지 않습니다. Chrome 또는 Safari에서 다시 열어 주세요.
          </p>
        </div>
      }
      style={{ width: '100vw', height: '100vh', touchAction: 'none' }}
    >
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
        const y = isOnBridge(p.x, p.z) ? BRIDGE_WALK_Y : Math.max(0, getTerrainHeight(p.x, p.z))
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
    </Canvas>
  )
}
