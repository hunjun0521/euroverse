import * as THREE from 'three'
import { getWalkHeight } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { Avatar } from './Avatar'

export function RemotePlayers({ speechById }: { speechById: Record<string, string> }) {
  const remotePlayers = useGameStore((s) => s.remotePlayers)

  return (
    <>
      {Object.values(remotePlayers).map((player) => {
        const y = getWalkHeight(player.x, player.z)
        const position = new THREE.Vector3(player.x, y, player.z)
        return (
          <Avatar
            key={player.id}
            position={position}
            rotationY={player.rotY}
            targetPosition={position}
            targetRotationY={player.rotY}
            name={player.name}
            character={player.character}
            anim={player.anim}
            speech={speechById[player.id] ?? null}
          />
        )
      })}
    </>
  )
}
