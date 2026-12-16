import { useProgress } from '@react-three/drei'

export function LoadOverlay() {
  const { active, progress } = useProgress()
  if (!active && progress >= 100) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 top-24 z-40 flex justify-center px-4">
      <div className="rounded-full border border-white/50 bg-white/75 px-4 py-2 font-serif text-sm text-[#2c2418] shadow-lg backdrop-blur-md">
        문학 대륙을 불러오는 중… {Math.round(progress)}%
      </div>
    </div>
  )
}
