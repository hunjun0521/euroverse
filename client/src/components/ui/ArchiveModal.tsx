import { useEffect, useRef, useState } from 'react'
import { rewardLabel } from '../../data/characters'
import { getSpotById } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

type PlayerMode = 'local' | 'dummy' | 'youtube'

function CurationPlayer({
  title,
  youtubeUrl,
  localVideo,
  progress,
  accent,
  onLocalProgress,
}: {
  title: string
  youtubeUrl?: string
  localVideo?: string
  progress: number
  accent: string
  onLocalProgress?: (pct: number, ended: boolean) => void
}) {
  const hasLocal = Boolean(localVideo)
  const [mode, setMode] = useState<PlayerMode>(hasLocal ? 'local' : 'dummy')
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    setMode(hasLocal ? 'local' : 'dummy')
  }, [localVideo, hasLocal])

  return (
    <div className="overflow-hidden rounded-xl border border-white/40 bg-[#1a1510]">
      <div className="flex flex-wrap gap-2 border-b border-white/10 px-3 py-2">
        {hasLocal && (
          <button
            type="button"
            onClick={() => setMode('local')}
            className="rounded-full px-3 py-1 font-serif text-xs"
            style={{
              background: mode === 'local' ? 'rgba(176,141,87,0.35)' : 'rgba(255,255,255,0.08)',
              color: '#f4efe6',
            }}
          >
            지역 영상
          </button>
        )}
        {!hasLocal && (
          <button
            type="button"
            onClick={() => setMode('dummy')}
            className="rounded-full px-3 py-1 font-serif text-xs"
            style={{
              background: mode === 'dummy' ? 'rgba(176,141,87,0.35)' : 'rgba(255,255,255,0.08)',
              color: '#f4efe6',
            }}
          >
            큐레이션 영상
          </button>
        )}
        {youtubeUrl && (
          <button
            type="button"
            onClick={() => setMode('youtube')}
            className="rounded-full px-3 py-1 font-serif text-xs"
            style={{
              background: mode === 'youtube' ? 'rgba(176,141,87,0.35)' : 'rgba(255,255,255,0.08)',
              color: '#f4efe6',
            }}
          >
            YouTube
          </button>
        )}
      </div>

      <div className="relative aspect-video w-full bg-black">
        {mode === 'local' && localVideo ? (
          <video
            ref={videoRef}
            key={localVideo}
            className="h-full w-full"
            src={localVideo}
            controls
            playsInline
            preload="auto"
            onTimeUpdate={(e) => {
              const el = e.currentTarget
              if (!el.duration || !Number.isFinite(el.duration)) return
              const pct = Math.min(100, Math.round((el.currentTime / el.duration) * 100))
              onLocalProgress?.(pct, false)
            }}
            onEnded={() => onLocalProgress?.(100, true)}
          >
            <track kind="captions" />
          </video>
        ) : mode === 'youtube' && youtubeUrl ? (
          <iframe
            title={`${title} archive`}
            src={youtubeUrl}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div
            className="relative flex h-full w-full items-end justify-start overflow-hidden p-5"
            style={{
              background: `radial-gradient(ellipse at 30% 20%, ${accent}55, transparent 55%), linear-gradient(165deg, #2c2418 0%, #1a1510 55%, #3d3224 100%)`,
            }}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#f0d9a0]/50 bg-black/35 backdrop-blur-sm">
                <div
                  className="ml-1 h-0 w-0 border-y-[8px] border-y-transparent border-l-[14px]"
                  style={{ borderLeftColor: '#f4efe6' }}
                />
              </div>
            </div>
            <div className="relative z-10 w-full">
              <p className="font-serif text-sm text-[#f4efe6]/90">{title} · 3–5분 큐레이션</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-[#d4b896] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function ArchiveModal() {
  const archiveSpotId = useGameStore((s) => s.archiveSpotId)
  const closeArchive = useGameStore((s) => s.closeArchive)
  const unlockSpotRewards = useGameStore((s) => s.unlockSpotRewards)
  const unlockedStamps = useGameStore((s) => s.unlockedStamps)
  const [watched, setWatched] = useState(false)
  const [progress, setProgress] = useState(0)

  const spot = archiveSpotId ? getSpotById(archiveSpotId) : undefined
  const alreadyUnlocked = spot ? unlockedStamps.includes(spot.id) : false
  const hasLocalVideo = Boolean(spot?.localVideo)

  useEffect(() => {
    setWatched(false)
    setProgress(0)
  }, [archiveSpotId])

  // Simulated progress only when there is no local video to watch.
  useEffect(() => {
    if (!spot || watched || alreadyUnlocked || hasLocalVideo) return
    const timer = window.setInterval(() => {
      setProgress((p) => {
        const next = Math.min(100, p + 2)
        if (next >= 100) {
          setWatched(true)
          unlockSpotRewards(spot.id)
        }
        return next
      })
    }, 120)
    return () => window.clearInterval(timer)
  }, [spot, watched, alreadyUnlocked, unlockSpotRewards, hasLocalVideo])

  if (!spot) return null

  return (
    <div
      data-ui-root
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
      style={{ background: 'rgba(44,36,24,0.35)' }}
      onClick={closeArchive}
    >
      <article
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/40 bg-white/65 shadow-xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeArchive}
          className="absolute right-4 top-4 z-10 rounded-full border border-white/50 bg-white/70 px-3 py-1 font-serif text-sm text-[#2c2418]"
        >
          닫기
        </button>

        <div className="grid gap-0 md:grid-cols-[1.1fr_0.9fr]">
          <div className="border-b border-white/30 p-5 md:border-b-0 md:border-r md:p-7">
            <p className="font-serif text-xs tracking-[0.28em] text-[#b08d57] uppercase">
              Literary Archive
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#2c2418] md:text-4xl">
              {spot.workTitle}
            </h2>
            <p className="mt-1 font-serif text-base italic text-[#6b5a3e]">
              {spot.author} · {spot.year}
            </p>

            <div className="mt-5">
              <CurationPlayer
                title={spot.workTitle}
                youtubeUrl={spot.videoUrl}
                localVideo={spot.localVideo}
                progress={alreadyUnlocked || watched ? 100 : progress}
                accent={spot.costumeColor}
                onLocalProgress={(pct, ended) => {
                  if (alreadyUnlocked || watched) return
                  setProgress(pct)
                  if (ended || pct >= 95) {
                    setWatched(true)
                    setProgress(100)
                    unlockSpotRewards(spot.id)
                  }
                }}
              />
            </div>

            {!alreadyUnlocked && !watched && (
              <div className="mt-3">
                <div className="mb-1 flex justify-between font-serif text-xs text-[#6b5a3e]">
                  <span>{hasLocalVideo ? '영상 감상 중…' : '큐레이션 감상 중…'}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/50">
                  <div
                    className="h-full rounded-full bg-[#b08d57] transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {(watched || alreadyUnlocked) && (
              <div className="mt-4 rounded-xl border border-[#b08d57]/35 bg-[#b08d57]/10 px-4 py-3 font-serif text-sm text-[#2c2418]">
                여권 스탬프 <strong>{spot.stampLabel}</strong> 과 변신 스킨{' '}
                <strong>{rewardLabel(spot.id)}</strong> 이 해금되었습니다.
              </div>
            )}
          </div>

          <div className="flex flex-col gap-5 p-5 md:p-7">
            <div
              className="rounded-xl border border-white/40 px-4 py-5"
              style={{
                background: `linear-gradient(145deg, rgba(255,255,255,0.55), ${spot.costumeColor}22)`,
              }}
            >
              <p className="font-serif text-xs tracking-[0.22em] text-[#b08d57] uppercase">
                Region {spot.regionNumber}
              </p>
              <p className="mt-1 font-serif text-xl text-[#2c2418]">{spot.name}</p>
              <p className="mt-1 font-serif text-sm text-[#6b5a3e]">{spot.place}</p>
            </div>

            <section>
              <h3 className="font-serif text-lg font-semibold text-[#2c2418]">장소와 작품</h3>
              <p className="mt-2 font-serif text-[15px] leading-relaxed text-[#4a3f30]">
                {spot.placeRelation}
              </p>
            </section>

            <section>
              <h3 className="font-serif text-lg font-semibold text-[#2c2418]">핵심 줄거리</h3>
              <p className="mt-2 font-serif text-[15px] leading-relaxed text-[#4a3f30]">
                {spot.summary}
              </p>
            </section>

            <button
              type="button"
              onClick={() => {
                unlockSpotRewards(spot.id)
                setWatched(true)
                setProgress(100)
              }}
              className="mt-auto rounded-full border border-[#b08d57]/50 bg-[#b08d57]/15 px-4 py-2.5 font-serif text-sm text-[#2c2418] transition hover:bg-[#b08d57]/25"
            >
              감상 완료 및 보상 받기
            </button>
          </div>
        </div>
      </article>
    </div>
  )
}
