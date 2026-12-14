import { COSTUME_CATALOG } from '../../data/literarySpots'
import { useGameStore } from '../../store/gameStore'

export function WardrobePanel() {
  const open = useGameStore((s) => s.wardrobeOpen)
  const toggleWardrobe = useGameStore((s) => s.toggleWardrobe)
  const unlockedCostumes = useGameStore((s) => s.unlockedCostumes)
  const equipCostume = useGameStore((s) => s.equipCostume)
  const unequipSlot = useGameStore((s) => s.unequipSlot)
  const equippedCloak = useGameStore((s) => s.equippedCloak)
  const equippedAccessory = useGameStore((s) => s.equippedAccessory)
  const equippedHat = useGameStore((s) => s.equippedHat)

  if (!open) return null

  const items = Object.values(COSTUME_CATALOG)

  return (
    <div
      data-ui-root
      className="fixed top-24 right-4 z-40 max-h-[70vh] w-[min(92vw,360px)] overflow-y-auto rounded-2xl border border-white/40 bg-white/65 p-4 shadow-lg backdrop-blur-md md:right-44"
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-serif text-xl text-[#2c2418]">아바타 옷장</h2>
        <button type="button" onClick={toggleWardrobe} className="font-serif text-sm text-[#6b5a3e]">
          닫기
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => unequipSlot('cloak')}
          className="rounded-full border border-white/50 bg-white/50 px-3 py-1 font-serif text-xs"
        >
          망토 해제
        </button>
        <button
          type="button"
          onClick={() => unequipSlot('hat')}
          className="rounded-full border border-white/50 bg-white/50 px-3 py-1 font-serif text-xs"
        >
          모자 해제
        </button>
        <button
          type="button"
          onClick={() => unequipSlot('accessory')}
          className="rounded-full border border-white/50 bg-white/50 px-3 py-1 font-serif text-xs"
        >
          악세서리 해제
        </button>
      </div>

      <ul className="space-y-2">
        {items.map((item) => {
          const unlocked = unlockedCostumes.includes(item.id)
          const equipped =
            equippedCloak === item.id ||
            equippedAccessory === item.id ||
            equippedHat === item.id
          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => equipCostume(item.id)}
                className="flex w-full items-center gap-3 rounded-xl border border-white/40 px-3 py-2 text-left transition disabled:opacity-40"
                style={{
                  background: equipped ? 'rgba(176,141,87,0.18)' : 'rgba(255,255,255,0.4)',
                }}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-full border border-white/60"
                  style={{ background: item.color }}
                />
                <span className="min-w-0">
                  <span className="block font-serif text-sm text-[#2c2418]">{item.name}</span>
                  <span className="block truncate font-serif text-xs text-[#6b5a3e]">
                    {unlocked ? item.description : '거점 아카이브 감상 후 해금'}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
