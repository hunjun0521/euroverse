import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

export interface Ripple {
  id: number
  x: number
  z: number
  born: number
}

export function ClickRipple({ ripple, onDone }: { ripple: Ripple; onDone: (id: number) => void }) {
  const ring = useRef<THREE.Mesh>(null)
  const start = useRef(performance.now())

  useFrame(() => {
    if (!ring.current) return
    const t = (performance.now() - start.current) / 900
    if (t >= 1) {
      onDone(ripple.id)
      return
    }
    const scale = 0.4 + t * 2.2
    ring.current.scale.set(scale, scale, scale)
    const mat = ring.current.material as THREE.MeshBasicMaterial
    mat.opacity = (1 - t) * 0.7
  })

  return (
    <mesh ref={ring} position={[ripple.x, 0.04, ripple.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.35, 0.5, 48]} />
      <meshBasicMaterial color="#f2d48a" transparent opacity={0.7} side={THREE.DoubleSide} />
    </mesh>
  )
}
