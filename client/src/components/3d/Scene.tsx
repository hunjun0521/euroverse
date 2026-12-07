import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import * as THREE from 'three'
import { literarySpots } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { LandmarkStandee } from './LandmarkStandee'
import { PlayerController } from './PlayerController'
import { WorldEnvironment } from './WorldEnvironment'

export function Scene() {
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const openArchive = useGameStore((s) => s.openArchive)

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
        <PlayerController />
      </Suspense>
    </Canvas>
  )
}
