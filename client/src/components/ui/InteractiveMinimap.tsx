import { useEffect, useMemo, useState } from 'react'
import {
  getSpotById,
  literarySpots,
  PATH_NODES,
  WORLD_BOUNDS,
  worldToMapUV,
  type LiterarySpot,
} from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

function toPct(u: number, v: number) {
  return { left: `${u * 100}%`, top: `${v * 100}%` }
}

function MapCanvas({
  className,
  interactive,
  selectedId,
  onSelect,
}: {
  className?: string
  interactive?: boolean
  selectedId?: string | null
  onSelect?: (spot: LiterarySpot) => void
}) {
  const pose = useGameStore((s) => s.playerPose)
  const unlockedStamps = useGameStore((s) => s.unlockedStamps)
  const playerUV = worldToMapUV(pose.x, pose.z)
  const playerStyle = toPct(playerUV.u, playerUV.v)

  const pathD = useMemo(() => {
    return PATH_NODES.map((n, i) => {
      const { u, v } = worldToMapUV(n[0], n[2])
      const x = u * 100
      const y = v * 100
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
    }).join(' ')
  }, [])

  return (
    <div
      className={`relative overflow-hidden rounded-xl ${className ?? ''}`}
      style={{
        background:
          'linear-gradient(135deg, rgba(232,220,200,0.95) 0%, rgba(244,239,230,0.98) 48%, rgba(214,228,232,0.9) 52%, rgba(226,213,192,0.96) 100%)',
      }}
    >
      {/* France / Germany tint */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-[#e8dcc8]/45" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[#ddd0ba]/35" />
      {/* Rhine */}
      <div className="pointer-events-none absolute inset-y-2 left-1/2 w-[7%] -translate-x-1/2 rounded-full bg-[#8fb8c9]/55" />

      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <path d={pathD} fill="none" stroke="rgba(176,141,87,0.55)" strokeWidth="1.1" />
      </svg>

      <span className="pointer-events-none absolute top-2 left-2 font-serif text-[9px] tracking-[0.2em] text-[#b08d57] uppercase">
        France
      </span>
      <span className="pointer-events-none absolute top-2 right-2 font-serif text-[9px] tracking-[0.2em] text-[#b08d57] uppercase">
        Germany
      </span>

      {literarySpots.map((spot) => {
        const { u, v } = worldToMapUV(spot.position[0], spot.position[2])
        const style = toPct(u, v)
        const unlocked = unlockedStamps.includes(spot.id)
        const selected = selectedId === spot.id
        return (
          <button
            key={spot.id}
            type="button"
            disabled={!interactive}
            onClick={(e) => {
              e.stopPropagation()
              onSelect?.(spot)
            }}
            className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
            style={{ left: style.left, top: style.top }}
            title={spot.name}
          >
            <span
              className={`flex items-center justify-center rounded-full border text-[9px] font-serif transition ${
                interactive ? 'h-5 w-5 hover:scale-110' : 'h-2.5 w-2.5'
              } ${
                unlocked
                  ? 'border-[#c9a45c] bg-[#e8c36a] text-[#5a4418]'
                  : 'border-white/70 bg-[#9a8b74]/80 text-white'
              } ${selected ? 'ring-2 ring-[#b08d57] ring-offset-1' : ''}`}
            >
              {interactive ? (unlocked ? '✓' : '•') : null}
            </span>
          </button>
        )
      })}

      {/* Player pulse + facing */}
      <div
        className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
        style={{ left: playerStyle.left, top: playerStyle.top }}
      >
        <div className="absolute inset-0 -m-2 animate-ping rounded-full bg-[#b08d57]/35" />
        <div
          className="relative h-3 w-3 rounded-full border-2 border-white bg-[#2c2418] shadow"
          style={{ transform: `rotate(${(-pose.rotY * 180) / Math.PI}deg)` }}
        >
          <span className="absolute top-[-5px] left-1/2 h-2 w-0.5 -translate-x-1/2 rounded-full bg-[#b08d57]" />
        </div>
      </div>

      <span className="pointer-events-none absolute right-2 bottom-1 font-serif text-[8px] text-[#6b5a3e]/70">
        {WORLD_BOUNDS.minX}…{WORLD_BOUNDS.maxX}
      </span>
    </div>
  )
}

export function InteractiveMinimap() {
  const expanded = useGameStore((s) => s.minimapExpanded)
  const setMinimapExpanded = useGameStore((s) => s.setMinimapExpanded)
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const requestTeleport = useGameStore((s) => s.requestTeleport)
  const unlockedStamps = useGameStore((s) => s.unlockedStamps)
  const [selected, setSelected] = useState<LiterarySpot | null>(null)

  const near = nearSpotId ? getSpotById(nearSpotId) : undefined
  const locationLabel = near
    ? `현재 위치: ${near.name} 인근`
    : '현재 위치: 문학 대륙 탐험 중'

  useEffect(() => {
    if (!expanded) {
      setSelected(null)
      return
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMinimapExpanded(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expanded, setMinimapExpanded])

  return (
    <>
      {/* Collapsed widget — top right */}
      <div data-ui-root className="pointer-events-auto absolute top-20 right-4 z-40 md:top-4">
        <button
          type="button"
          onClick={() => setMinimapExpanded(true)}
          className="group w-36 overflow-hidden rounded-2xl border border-white/50 bg-white/70 shadow-lg backdrop-blur-md transition hover:bg-white/80"
          aria-label="문학 미니맵 펼치기"
        >
          <MapCanvas className="h-28 w-full" />
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <span className="font-serif text-[11px] text-[#2c2418]">문학 미니맵</span>
            <span className="font-serif text-[10px] text-[#b08d57]">지도 펼치기 ↗</span>
          </div>
        </button>
      </div>

      {/* Expanded overlay */}
      {expanded && (
        <div
          data-ui-root
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(44,36,24,0.38)' }}
          onClick={() => setMinimapExpanded(false)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/50 bg-white/70 shadow-2xl backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/40 px-5 py-4">
              <div>
                <p className="font-serif text-[11px] tracking-[0.28em] text-[#b08d57] uppercase">
                  Literary Atlas
                </p>
                <h2 className="font-serif text-2xl text-[#2c2418]">유럽 문학 탐험 지도</h2>
                <p className="mt-1 font-serif text-sm text-[#6b5a3e]">{locationLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setMinimapExpanded(false)}
                className="rounded-full border border-white/50 bg-white/70 px-3 py-1 font-serif text-sm text-[#2c2418]"
              >
                닫기 ✕
              </button>
            </div>

            <div className="grid gap-0 md:grid-cols-[1.35fr_0.9fr]">
              <div className="p-4 md:p-5">
                <MapCanvas
                  className="aspect-[4/3] w-full"
                  interactive
                  selectedId={selected?.id ?? null}
                  onSelect={setSelected}
                />
                <p className="mt-2 font-serif text-xs text-[#6b5a3e]">
                  거점 핀을 눌러 요약 카드를 열고 빠르게 이동할 수 있습니다. 스탬프 획득 거점은 금색 ✓ 입니다.
                </p>
              </div>

              <aside className="border-t border-white/40 p-4 md:border-t-0 md:border-l md:p-5">
                {selected ? (
                  <div className="flex h-full flex-col">
                    <p className="font-serif text-xs tracking-wide text-[#b08d57] uppercase">
                      {selected.country === 'france' ? 'France' : 'Germany'} · {selected.stampLabel}
                    </p>
                    <h3 className="mt-1 font-serif text-xl text-[#2c2418]">{selected.name}</h3>
                    <p className="mt-0.5 font-serif text-sm italic text-[#6b5a3e]">
                      {selected.workTitle} · {selected.author}
                    </p>
                    <p className="mt-3 font-serif text-sm leading-relaxed text-[#4a3f30]">
                      {selected.summary}
                    </p>
                    <p className="mt-3 font-serif text-xs text-[#6b5a3e]">
                      {unlockedStamps.includes(selected.id)
                        ? '여권 스탬프 획득 완료'
                        : '아직 미방문 — 아카이브를 열어 스탬프를 얻으세요'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        requestTeleport(selected.position[0], selected.position[2])
                      }}
                      className="mt-auto rounded-full border border-[#b08d57]/45 bg-[#b08d57]/15 px-4 py-2.5 font-serif text-sm text-[#2c2418] transition hover:bg-[#b08d57]/25"
                    >
                      이곳으로 이동
                    </button>
                  </div>
                ) : (
                  <div className="flex h-full flex-col justify-center font-serif text-sm text-[#6b5a3e]">
                    <p className="text-[#2c2418]">거점 핀을 선택하세요</p>
                    <p className="mt-2 leading-relaxed">
                      펼친 지도에서 파리부터 브레멘까지 8개 문학 거점과 실시간 아바타 위치를 확인할 수 있습니다.
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs">
                      {literarySpots.map((s) => (
                        <li key={s.id} className="flex items-center justify-between">
                          <button
                            type="button"
                            className="text-left text-[#2c2418] hover:text-[#b08d57]"
                            onClick={() => setSelected(s)}
                          >
                            {s.name}
                          </button>
                          <span>{unlockedStamps.includes(s.id) ? '✓' : '·'}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
