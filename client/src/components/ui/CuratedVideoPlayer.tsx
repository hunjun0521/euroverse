import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'

export interface CuratedVideoHandle {
  pauseAndReset: () => void
}

interface CuratedVideoPlayerProps {
  src: string
  title: string
  note: string
  onEnded?: () => void
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const whole = Math.floor(seconds)
  const m = Math.floor(whole / 60)
  const s = whole % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export const CuratedVideoPlayer = forwardRef<CuratedVideoHandle, CuratedVideoPlayerProps>(
  function CuratedVideoPlayer({ src, title, note, onEnded }, ref) {
    const videoRef = useRef<HTMLVideoElement>(null)
    const shellRef = useRef<HTMLDivElement>(null)
    const [missing, setMissing] = useState(false)
    const [playing, setPlaying] = useState(false)
    const [muted, setMuted] = useState(false)
    const [volume, setVolume] = useState(1)
    const [current, setCurrent] = useState(0)
    const [duration, setDuration] = useState(0)

    const pauseAndReset = () => {
      const video = videoRef.current
      if (!video) return
      video.pause()
      video.currentTime = 0
      setPlaying(false)
      setCurrent(0)
    }

    useImperativeHandle(ref, () => ({ pauseAndReset }))

    useEffect(() => {
      setMissing(false)
      setPlaying(false)
      setCurrent(0)
      setDuration(0)
      return () => {
        const video = videoRef.current
        if (!video) return
        video.pause()
        video.currentTime = 0
      }
    }, [src])

    useEffect(() => {
      const video = videoRef.current
      if (!video || missing) return
      let cancelled = false

      const syncMuted = () => {
        if (!cancelled) setMuted(video.muted)
      }
      video.addEventListener('volumechange', syncMuted)

      const start = async () => {
        try {
          await video.play()
        } catch (error) {
          if (cancelled) return
          const blocked = error instanceof DOMException && error.name === 'NotAllowedError'
          if (!blocked) {
            setPlaying(false)
            return
          }
          video.muted = true
          setMuted(true)
          try {
            await video.play()
          } catch {
            if (!cancelled) setPlaying(false)
          }
        }
        if (!cancelled) setMuted(video.muted)
      }
      void start()

      return () => {
        cancelled = true
        video.removeEventListener('volumechange', syncMuted)
      }
    }, [src, missing])

    const togglePlay = () => {
      const video = videoRef.current
      if (!video || missing) return
      if (video.paused) {
        void video.play().catch(() => setPlaying(false))
      } else {
        video.pause()
      }
    }

    const seek = (value: number) => {
      const video = videoRef.current
      if (!video || !Number.isFinite(value)) return
      video.currentTime = value
      setCurrent(value)
    }

    const changeVolume = (value: number) => {
      const video = videoRef.current
      const next = Math.min(1, Math.max(0, value))
      setVolume(next)
      setMuted(next === 0)
      if (!video) return
      video.volume = next
      video.muted = next === 0
    }

    const toggleMute = () => {
      const video = videoRef.current
      if (!video) return
      const next = !video.muted
      video.muted = next
      setMuted(next)
    }

    const toggleFullscreen = () => {
      const shell = shellRef.current
      if (!shell) return
      if (document.fullscreenElement) {
        void document.exitFullscreen()
        return
      }
      void shell.requestFullscreen()
    }

    return (
      <div
        ref={shellRef}
        className="overflow-hidden rounded-2xl border border-stone-200/70 bg-[#1a1510] shadow-md"
      >
        <div className="border-b border-white/10 px-4 py-3">
          <p className="font-serif text-sm text-[#f4efe6]">{title}</p>
          <p className="mt-1 font-serif text-xs leading-relaxed text-[#f4efe6]/75">{note}</p>
        </div>

        <div className="relative aspect-video w-full bg-black">
          {missing ? (
            <div className="flex h-full w-full items-center justify-center px-6 text-center">
              <p className="font-serif text-base text-[#f4efe6]">큐레이션 영상 준비 중입니다</p>
            </div>
          ) : (
            <video
              ref={videoRef}
              key={src}
              className="h-full w-full"
              src={src}
              autoPlay
              playsInline
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
              onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
              onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
              onEnded={() => {
                setPlaying(false)
                onEnded?.()
              }}
              onError={() => {
                setMissing(true)
                setPlaying(false)
              }}
            >
              <track kind="captions" />
            </video>
          )}
        </div>

        {!missing && (
          <div className="flex flex-col gap-2 px-3 py-3">
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={Math.min(current, duration || 0)}
              onChange={(event) => seek(Number(event.target.value))}
              aria-label="영상 위치"
              className="w-full accent-[#d4b896]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-serif text-xs text-[#f4efe6]"
              >
                {playing ? '일시정지' : '재생'}
              </button>
              <span className="font-serif text-xs text-[#f4efe6]/80">
                {formatTime(current)} / {formatTime(duration)}
              </span>
              <button
                type="button"
                onClick={toggleMute}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-serif text-xs text-[#f4efe6]"
              >
                {muted || volume === 0 ? '소리 켜기' : '음소거'}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(event) => changeVolume(Number(event.target.value))}
                aria-label="음량"
                className="w-24 accent-[#d4b896]"
              />
              <button
                type="button"
                onClick={toggleFullscreen}
                className="ml-auto rounded-full border border-white/20 bg-white/10 px-3 py-1 font-serif text-xs text-[#f4efe6]"
              >
                전체화면
              </button>
            </div>
          </div>
        )}
      </div>
    )
  },
)
