import { getSpotById } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

export function HUD() {
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const playerName = useGameStore((s) => s.playerName)
  const setPlayerName = useGameStore((s) => s.setPlayerName)
  const near = nearSpotId ? getSpotById(nearSpotId) : undefined

  return (
    <div data-ui-root className="pointer-events-none fixed inset-0 z-20">
      <header className="pointer-events-auto absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3">
        <div className="glass-panel rounded-2xl px-4 py-3">
          <p className="font-serif text-[11px] tracking-[0.35em] text-[#b08d57] uppercase">
            France ✦ Rhine ✦ Germany
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#2c2418] md:text-4xl">
            EUROVERSE
          </h1>
          <p className="mt-1 max-w-sm font-serif text-sm text-[#6b5a3e]">
            1단계 · 문학 대륙 코어 월드 — 구릉과 라인강을 가로지르며 8개 거점을 탐험하세요
          </p>
        </div>

        <div className="glass-panel flex items-center gap-2 rounded-2xl p-2">
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="w-28 rounded-full border border-white/50 bg-white/50 px-3 py-1.5 font-serif text-sm outline-none"
            aria-label="여행자 이름"
          />
        </div>
      </header>

      <div className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2">
        {near && (
          <div className="glass-panel rounded-full px-5 py-3 font-serif text-base text-[#2c2418] shadow-lg">
            〔 {near.name} · {near.workTitle} 〕
            <span className="mt-0.5 block text-center text-xs text-[#6b5a3e]">
              {near.author} · {near.year}
            </span>
          </div>
        )}
      </div>

      <p className="pointer-events-none absolute bottom-4 right-4 hidden max-w-[220px] text-right font-serif text-xs leading-relaxed text-[#6b5a3e]/85 md:block">
        WASD 이동 · 바닥 클릭 이동
        <br />
        드래그로 시야 회전 · 휠 줌
      </p>
    </div>
  )
}
