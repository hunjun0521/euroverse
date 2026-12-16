import { CHARACTERS, STARTER_IDS, charactersForSpot, type CharacterId } from '../../data/characters'
import { literarySpots } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

function CharacterButton({
  id,
  unlocked,
  equipped,
  onEquip,
}: {
  id: CharacterId
  unlocked: boolean
  equipped: boolean
  onEquip: (id: CharacterId) => void
}) {
  const item = CHARACTERS[id]
  return (
    <button
      type="button"
      disabled={!unlocked}
      onClick={() => onEquip(id)}
      className="flex w-full items-center justify-between rounded-xl border border-white/40 px-3 py-2 text-left transition disabled:opacity-40"
      style={{ background: equipped ? 'rgba(176,141,87,0.18)' : 'rgba(255,255,255,0.4)' }}
    >
      <span>
        <span className="block font-serif text-sm text-[#2c2418]">{item.name}</span>
        <span className="block font-serif text-xs text-[#6b5a3e]">
          {unlocked ? item.description : '거점 아카이브 감상 후 해금'}
        </span>
      </span>
      {equipped && <span className="font-serif text-xs text-[#8a6a30]">착용 중</span>}
    </button>
  )
}

export function WardrobePanel() {
  const open = useGameStore((s) => s.wardrobeOpen)
  const toggleWardrobe = useGameStore((s) => s.toggleWardrobe)
  const unlockedCharacters = useGameStore((s) => s.unlockedCharacters)
  const equippedCharacter = useGameStore((s) => s.equippedCharacter)
  const equipCharacter = useGameStore((s) => s.equipCharacter)

  if (!open) return null

  return (
    <div
      data-ui-root
      className="fixed top-24 right-4 z-40 max-h-[70vh] w-[min(92vw,360px)] overflow-y-auto rounded-2xl border border-white/40 bg-white/65 p-4 shadow-lg backdrop-blur-md md:right-44"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-xl text-[#2c2418]">변신 도감</h2>
        <button type="button" onClick={toggleWardrobe} className="font-serif text-sm text-[#6b5a3e]">
          닫기
        </button>
      </div>

      <p className="mb-2 font-serif text-xs tracking-[0.18em] text-[#b08d57] uppercase">기본 여행자</p>
      <div className="mb-4 space-y-2">
        {STARTER_IDS.map((id) => (
          <CharacterButton
            key={id}
            id={id}
            unlocked
            equipped={equippedCharacter === id}
            onEquip={equipCharacter}
          />
        ))}
      </div>

      <div className="space-y-4">
        {literarySpots.map((spot) => {
          const ids = charactersForSpot(spot.id)
          const unlocked = ids.some((id) => unlockedCharacters.includes(id))
          return (
            <section key={spot.id}>
              <p className="mb-2 font-serif text-xs text-[#6b5a3e]">
                {spot.regionNumber}. {spot.name} · {spot.workTitle}
              </p>
              <div className="space-y-2">
                {ids.map((id) => (
                  <CharacterButton
                    key={id}
                    id={id}
                    unlocked={unlocked && unlockedCharacters.includes(id)}
                    equipped={equippedCharacter === id}
                    onEquip={equipCharacter}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
