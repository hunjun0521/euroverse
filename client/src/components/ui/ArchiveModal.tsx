import { useEffect, useRef, useState } from 'react'
import { preferredUnlock, rewardLabel } from '../../data/characters'
import { getSpotById } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'
import { CuratedVideoPlayer, type CuratedVideoHandle } from './CuratedVideoPlayer'

export function ArchiveModal() {
  const archiveSpotId = useGameStore((s) => s.archiveSpotId)
  const nearSpotId = useGameStore((s) => s.nearSpotId)
  const closeArchive = useGameStore((s) => s.closeArchive)
  const unlockSpotRewards = useGameStore((s) => s.unlockSpotRewards)
  const equipCharacter = useGameStore((s) => s.equipCharacter)
  const unlockedStamps = useGameStore((s) => s.unlockedStamps)
  const starterCharacter = useGameStore((s) => s.starterCharacter)
  const playerRef = useRef<CuratedVideoHandle>(null)
  const [watched, setWatched] = useState(false)

  const spot = archiveSpotId ? getSpotById(archiveSpotId) : undefined
  const alreadyUnlocked = spot ? unlockedStamps.includes(spot.id) : false
  const rewarded = Boolean(spot && (alreadyUnlocked || watched))

  const pauseVideo = () => {
    playerRef.current?.pauseAndReset()
  }

  const close = () => {
    pauseVideo()
    closeArchive()
  }

  const grantRewards = () => {
    if (!spot) return
    unlockSpotRewards(spot.id)
    setWatched(true)
  }

  const transformToReward = () => {
    if (!spot) return
    const reward = preferredUnlock(spot.id, starterCharacter)
    if (reward) equipCharacter(reward)
  }

  useEffect(() => {
    setWatched(false)
  }, [archiveSpotId])

  useEffect(() => {
    if (!archiveSpotId) return
    if (nearSpotId && nearSpotId !== archiveSpotId) pauseVideo()
  }, [archiveSpotId, nearSpotId])

  useEffect(() => {
    return () => pauseVideo()
  }, [archiveSpotId])

  if (!spot) return null

  return (
    <div
      data-ui-root
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
      style={{ background: 'rgba(44,36,24,0.35)' }}
      onClick={close}
    >
      <article
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/40 bg-white/65 shadow-xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={close}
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
              <CuratedVideoPlayer
                ref={playerRef}
                src={spot.videoSrc}
                title={spot.videoTitle}
                note={spot.curatorNote}
                onEnded={grantRewards}
              />
            </div>

            {rewarded && (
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

            {!rewarded ? (
              <button
                type="button"
                onClick={grantRewards}
                className="mt-auto rounded-full border border-[#b08d57]/50 bg-[#b08d57]/15 px-4 py-2.5 font-serif text-sm text-[#2c2418] transition hover:bg-[#b08d57]/25"
              >
                감상 완료 및 스탬프 받기
              </button>
            ) : (
              <button
                type="button"
                onClick={transformToReward}
                className="mt-auto rounded-full border border-[#b08d57]/50 bg-[#b08d57]/15 px-4 py-2.5 font-serif text-sm text-[#2c2418] transition hover:bg-[#b08d57]/25"
              >
                보상 캐릭터로 변신하기
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  )
}
