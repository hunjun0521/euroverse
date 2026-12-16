import { useState } from 'react'
import { CHARACTERS, STARTER_IDS, type StarterId } from '../../data/characters'
import { useGameStore } from '../../store/gameStore'

export function StartGate() {
  const started = useGameStore((s) => s.journeyStarted)
  const savedName = useGameStore((s) => s.playerName)
  const savedStarter = useGameStore((s) => s.starterCharacter)
  const beginJourney = useGameStore((s) => s.beginJourney)
  const [name, setName] = useState(savedName)
  const [starter, setStarter] = useState<StarterId>(savedStarter)

  if (started) return null

  return (
    <div
      data-ui-root
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ background: 'rgba(44,36,24,0.42)' }}
    >
      <form
        className="w-full max-w-xl rounded-2xl border border-white/40 bg-white/80 p-5 shadow-xl backdrop-blur-md md:p-7"
        onSubmit={(event) => {
          event.preventDefault()
          beginJourney(name, starter)
        }}
      >
        <p className="font-serif text-xs tracking-[0.28em] text-[#b08d57] uppercase">EUROVERSE</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#2c2418]">여행자를 고르세요</h2>
        <p className="mt-2 font-serif text-sm leading-relaxed text-[#6b5a3e]">
          닉네임과 시작 캐릭터를 정하면 문학 대륙으로 들어갑니다. 거점 작품을 감상하면 그곳의 변신 스킨이 열립니다.
        </p>

        <label className="mt-5 block font-serif text-sm text-[#2c2418]">
          닉네임
          <input
            value={name}
            maxLength={16}
            onChange={(event) => setName(event.target.value)}
            className="mt-1.5 w-full rounded-full border border-white/60 bg-white/70 px-4 py-2 font-serif text-base outline-none"
            aria-label="여행자 닉네임"
          />
        </label>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {STARTER_IDS.map((id) => {
            const item = CHARACTERS[id]
            const selected = starter === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setStarter(id)}
                className="rounded-xl border px-3 py-3 text-left transition"
                style={{
                  borderColor: selected ? 'rgba(176,141,87,0.8)' : 'rgba(255,255,255,0.55)',
                  background: selected ? 'rgba(176,141,87,0.18)' : 'rgba(255,255,255,0.55)',
                }}
              >
                <span className="block font-serif text-sm text-[#2c2418]">{item.name}</span>
                <span className="mt-1 block font-serif text-xs text-[#6b5a3e]">{item.description}</span>
              </button>
            )
          })}
        </div>

        <button
          type="submit"
          className="mt-5 w-full rounded-full border border-[#b08d57]/50 bg-[#b08d57]/20 px-4 py-2.5 font-serif text-base text-[#2c2418] transition hover:bg-[#b08d57]/30"
        >
          문학 대륙으로 들어가기
        </button>
      </form>
    </div>
  )
}
