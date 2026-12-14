import { literarySpots } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

export function PassportPanel() {
  const open = useGameStore((s) => s.passportOpen)
  const togglePassport = useGameStore((s) => s.togglePassport)
  const unlockedStamps = useGameStore((s) => s.unlockedStamps)

  if (!open) return null

  return (
    <div
      data-ui-root
      className="fixed top-24 right-4 z-40 max-h-[70vh] w-[min(92vw,360px)] overflow-y-auto rounded-2xl border border-white/40 bg-white/65 p-4 shadow-lg backdrop-blur-md md:right-44"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-xl text-[#2c2418]">문학 여권</h2>
        <button type="button" onClick={togglePassport} className="font-serif text-sm text-[#6b5a3e]">
          닫기
        </button>
      </div>
      <p className="mb-4 font-serif text-sm text-[#6b5a3e]">
        {unlockedStamps.length} / {literarySpots.length} 거점 스탬프
      </p>
      <div className="grid grid-cols-2 gap-3">
        {literarySpots.map((spot) => {
          const unlocked = unlockedStamps.includes(spot.id)
          return (
            <div
              key={spot.id}
              className="flex flex-col items-center rounded-xl border border-white/40 bg-white/40 p-3"
            >
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed font-serif text-[10px] tracking-wider"
                style={{
                  borderColor: unlocked ? '#b08d57' : '#cfc3ae',
                  color: unlocked ? '#8a6a30' : '#b7aa96',
                  transform: unlocked ? 'rotate(-8deg)' : 'none',
                  background: unlocked ? 'rgba(176,141,87,0.12)' : 'transparent',
                }}
              >
                {unlocked ? spot.stampLabel : '???'}
              </div>
              <span className="mt-2 font-serif text-xs text-[#2c2418]">{spot.name}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
