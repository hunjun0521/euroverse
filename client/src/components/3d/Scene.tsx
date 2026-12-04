import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { literarySpots } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { Avatar } from './Avatar'
import { LandmarkStandee } from './LandmarkStandee'
import { PlayerController } from './PlayerController'
import { WorldEnvironment } from './WorldEnvironment'
import * as THREE from 'three'

interface SceneProps {
  onMove?: (payload: { x: number; z: number; rotY: number }) => void
}

export function Scene({ onMove }: SceneProps) {
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const openArchive = useGameStore((s) => s.openArchive)
  const remotePlayers = useGameStore((s) => s.remotePlayers)

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [0, 5.2, 17.5], fov: 42, near: 0.1, far: 120 }}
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
        <PlayerController onMove={onMove} />
        {Object.values(remotePlayers).map((p) => (
          <Avatar
            key={p.id}
            position={new THREE.Vector3(p.x, 0, p.z)}
            rotationY={p.rotY}
            targetPosition={new THREE.Vector3(p.x, 0, p.z)}
            targetRotationY={p.rotY}
            name={p.name}
            cloak={p.costume}
            accessory={p.accessory}
            hat={p.hat}
          />
        ))}
      </Suspense>
    </Canvas>
  )
}
