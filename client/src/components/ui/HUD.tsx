import { getSpotById } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { ArchiveModal } from './ArchiveModal'
import { InteractiveMinimap } from './InteractiveMinimap'
import { PassportPanel } from './PassportPanel'
import { WardrobePanel } from './WardrobePanel'

type ConnectionMode = 'socket' | 'webrtc' | 'local'

interface HUDProps {
  onlineCount?: number
  connectionMode?: ConnectionMode
}

export function HUD({ onlineCount = 1, connectionMode = 'local' }: HUDProps) {
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const openArchive = useGameStore((s) => s.openArchive)
  const togglePassport = useGameStore((s) => s.togglePassport)
  const toggleWardrobe = useGameStore((s) => s.toggleWardrobe)
  const playerName = useGameStore((s) => s.playerName)
  const setPlayerName = useGameStore((s) => s.setPlayerName)
  const unlockedStamps = useGameStore((s) => s.unlockedStamps)
  const near = nearSpotId ? getSpotById(nearSpotId) : undefined
  const onlineLabel =
    connectionMode === 'local'
      ? '단독'
      : onlineCount <= 1
        ? '온라인 1'
        : `온라인 ${onlineCount}`

  return (
    <div data-ui-root className="pointer-events-none fixed inset-0 z-20">
      <header className="pointer-events-auto absolute top-4 left-4 z-30 flex max-w-[min(100%-11rem,28rem)] flex-wrap items-start gap-3">
        <div className="rounded-2xl border border-white/40 bg-white/65 px-4 py-3 shadow-lg backdrop-blur-md">
          <p className="font-serif text-[11px] tracking-[0.35em] text-[#b08d57] uppercase">
            France ✦ Rhine ✦ Germany
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-wide text-[#2c2418] md:text-4xl">
            EUROVERSE
          </h1>
          <p className="mt-1 max-w-sm font-serif text-sm text-[#6b5a3e]">
            콤팩트한 문학 대륙 — 미니맵으로 거점을 찾고 빠르게 이동하세요
          </p>
          <p className="mt-2 font-serif text-xs text-[#6b5a3e]">
            <span
              className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                connectionMode === 'local' ? 'bg-[#9a8b74]' : 'bg-[#5a8f5a]'
              }`}
              aria-hidden
            />
            {onlineLabel}
            {connectionMode === 'webrtc'
              ? ' · P2P'
              : connectionMode === 'socket'
                ? ' · 서버'
                : ''}
          </p>
        </div>
      </header>

      <div className="pointer-events-auto absolute top-4 right-4 z-30 mr-0 flex flex-col items-end gap-2 md:mr-40">
        <div className="flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-white/40 bg-white/65 p-2 shadow-lg backdrop-blur-md">
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            className="w-24 rounded-full border border-white/50 bg-white/50 px-3 py-1.5 font-serif text-sm outline-none"
            aria-label="여행자 이름"
          />
          <button
            type="button"
            onClick={togglePassport}
            className="rounded-full border border-white/50 bg-white/55 px-3 py-1.5 font-serif text-sm text-[#2c2418]"
          >
            여권 {unlockedStamps.length}/8
          </button>
          <button
            type="button"
            onClick={toggleWardrobe}
            className="rounded-full border border-white/50 bg-white/55 px-3 py-1.5 font-serif text-sm text-[#2c2418]"
          >
            변신 도감
          </button>
        </div>
      </div>

      <InteractiveMinimap />

      <div className="pointer-events-none absolute bottom-8 left-1/2 z-30 -translate-x-1/2">
        {near && (
          <button
            type="button"
            data-ui-root
            onClick={() => openArchive(near.id)}
            className="pointer-events-auto rounded-full border border-white/40 bg-white/65 px-5 py-3 font-serif text-base text-[#2c2418] shadow-lg backdrop-blur-md transition hover:bg-white/80"
          >
            〔 작품 아카이브 열기 · {near.workTitle} 〕
          </button>
        )}
      </div>

      <p className="pointer-events-none absolute bottom-4 right-4 hidden max-w-[240px] text-right font-serif text-xs leading-relaxed text-[#6b5a3e]/85 md:block">
        WASD 이동 · 바닥 클릭 이동
        <br />
        드래그로 시야 회전 · 휠 줌
      </p>

      <div className="pointer-events-auto">
        <PassportPanel />
        <WardrobePanel />
        <ArchiveModal />
      </div>
    </div>
  )
}
