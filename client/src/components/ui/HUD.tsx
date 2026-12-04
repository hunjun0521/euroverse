import { getSpotById } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

export function HUD() {
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const openArchive = useGameStore((s) => s.openArchive)
  const togglePassport = useGameStore((s) => s.togglePassport)
  const toggleWardrobe = useGameStore((s) => s.toggleWardrobe)
  const playerName = useGameStore((s) => s.playerName)
  const setPlayerName = useGameStore((s) => s.setPlayerName)
  const unlockedStamps = useGameStore((s) => s.unlockedStamps)

  const near = nearSpotId ? getSpotById(nearSpotId) : undefined

  return (
    <div data-ui-root className="pointer-events-none fixed inset-0 z-20">
      <header className="pointer-events-auto absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3">
        <div className="glass-panel rounded-2xl px-4 py-3">
          <p className="font-serif text-[11px] tracking-[0.35em] text-[#b08d57] uppercase">
            France ✦ Germany
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#2c2418] md:text-4xl">
            EUROVERSE
          </h1>
          <p className="mt-1 max-w-xs font-serif text-sm text-[#6b5a3e]">
            문학의 대륙을 가로지르는 시네마틱 3D 탐험
          </p>
        </div>

        <div className="glass-panel flex flex-wrap items-center gap-2 rounded-2xl p-2">
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="w-28 rounded-full border border-white/50 bg-white/50 px-3 py-1.5 font-serif text-sm outline-none"
            aria-label="여행자 이름"
          />
          <button
            type="button"
            onClick={togglePassport}
            className="rounded-full border border-white/50 bg-white/55 px-3 py-1.5 font-serif text-sm"
          >
            여권 {unlockedStamps.length}/8
          </button>
          <button
            type="button"
            onClick={toggleWardrobe}
            className="rounded-full border border-white/50 bg-white/55 px-3 py-1.5 font-serif text-sm"
          >
            옷장
          </button>
        </div>
      </header>

      <div className="pointer-events-none absolute bottom-28 left-1/2 -translate-x-1/2 md:bottom-8">
        {near && (
          <button
            type="button"
            data-ui-root
            onClick={() => openArchive(near.id)}
            className="pointer-events-auto glass-panel animate-[fadeUp_0.45s_ease] rounded-full px-5 py-3 font-serif text-base text-[#2c2418] shadow-lg transition hover:bg-white/75"
          >
            〔 작품 아카이브 열기 · {near.workTitle} 〕
          </button>
        )}
      </div>

      <p className="pointer-events-none absolute bottom-4 right-4 hidden font-serif text-xs text-[#6b5a3e]/80 md:block">
        WASD 이동 · 바닥 클릭으로 이동
      </p>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translate(-50%, 12px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </div>
  )
}
