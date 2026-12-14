import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CostumeId } from '../data/literarySpots'

export interface ChatMessage {
  id: string
  userId: string
  name: string
  text: string
  ts: number
}

export interface RemotePlayer {
  id: string
  name: string
  x: number
  z: number
  rotY: number
  costume: CostumeId | null
  accessory: CostumeId | null
  hat: CostumeId | null
}

export interface PlayerPose {
  x: number
  z: number
  rotY: number
}

export interface TeleportRequest {
  x: number
  z: number
  id: number
}

interface GameState {
  playerName: string
  unlockedStamps: string[]
  unlockedCostumes: CostumeId[]
  equippedCloak: CostumeId | null
  equippedAccessory: CostumeId | null
  equippedHat: CostumeId | null
  nearSpotId: string | null
  archiveSpotId: string | null
  wardrobeOpen: boolean
  passportOpen: boolean
  minimapExpanded: boolean
  playerPose: PlayerPose
  teleportRequest: TeleportRequest | null
  chatMessages: ChatMessage[]
  remotePlayers: Record<string, RemotePlayer>
  setPlayerName: (name: string) => void
  setNearSpotId: (id: string | null) => void
  openArchive: (id: string) => void
  closeArchive: () => void
  toggleWardrobe: () => void
  togglePassport: () => void
  setMinimapExpanded: (open: boolean) => void
  setPlayerPose: (pose: PlayerPose) => void
  requestTeleport: (x: number, z: number) => void
  clearTeleportRequest: () => void
  unlockSpotRewards: (spotId: string, costumeId: CostumeId) => void
  equipCostume: (id: CostumeId) => void
  unequipSlot: (slot: 'cloak' | 'accessory' | 'hat') => void
  addChatMessage: (msg: ChatMessage) => void
  setRemotePlayers: (players: Record<string, RemotePlayer>) => void
  upsertRemotePlayer: (player: RemotePlayer) => void
  removeRemotePlayer: (id: string) => void
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      playerName: '여행자',
      unlockedStamps: [],
      unlockedCostumes: [],
      equippedCloak: null,
      equippedAccessory: null,
      equippedHat: null,
      nearSpotId: null,
      archiveSpotId: null,
      wardrobeOpen: false,
      passportOpen: false,
      minimapExpanded: false,
      playerPose: { x: -6, z: 6, rotY: 0 },
      teleportRequest: null,
      chatMessages: [],
      remotePlayers: {},
      setPlayerName: (name) => set({ playerName: name.slice(0, 16) || '여행자' }),
      setNearSpotId: (id) => set({ nearSpotId: id }),
      openArchive: (id) => set({ archiveSpotId: id }),
      closeArchive: () => set({ archiveSpotId: null }),
      toggleWardrobe: () => set({ wardrobeOpen: !get().wardrobeOpen, passportOpen: false }),
      togglePassport: () => set({ passportOpen: !get().passportOpen, wardrobeOpen: false }),
      setMinimapExpanded: (open) => set({ minimapExpanded: open }),
      setPlayerPose: (pose) => set({ playerPose: pose }),
      requestTeleport: (x, z) =>
        set({ teleportRequest: { x, z, id: Date.now() }, minimapExpanded: false }),
      clearTeleportRequest: () => set({ teleportRequest: null }),
      unlockSpotRewards: (spotId, costumeId) => {
        const { unlockedStamps, unlockedCostumes } = get()
        const nextStamps = unlockedStamps.includes(spotId)
          ? unlockedStamps
          : [...unlockedStamps, spotId]
        const nextCostumes = unlockedCostumes.includes(costumeId)
          ? unlockedCostumes
          : [...unlockedCostumes, costumeId]

        const equipPatch: Partial<GameState> = {}
        if (
          costumeId.endsWith('_cloak') ||
          costumeId.endsWith('_coat') ||
          costumeId.endsWith('_cape') ||
          costumeId.endsWith('_robe')
        ) {
          equipPatch.equippedCloak = costumeId
        } else if (costumeId.endsWith('_hat') || costumeId.endsWith('_ears')) {
          equipPatch.equippedHat = costumeId
        } else {
          equipPatch.equippedAccessory = costumeId
        }

        set({
          unlockedStamps: nextStamps,
          unlockedCostumes: nextCostumes,
          ...equipPatch,
        })
      },
      equipCostume: (id) => {
        const { unlockedCostumes } = get()
        if (!unlockedCostumes.includes(id)) return
        if (id.endsWith('_cloak') || id.endsWith('_coat') || id.endsWith('_cape') || id.endsWith('_robe')) {
          set({ equippedCloak: id })
        } else if (id.endsWith('_hat') || id.endsWith('_ears')) {
          set({ equippedHat: id })
        } else {
          set({ equippedAccessory: id })
        }
      },
      unequipSlot: (slot) => {
        if (slot === 'cloak') set({ equippedCloak: null })
        if (slot === 'accessory') set({ equippedAccessory: null })
        if (slot === 'hat') set({ equippedHat: null })
      },
      addChatMessage: (msg) =>
        set({ chatMessages: [...get().chatMessages.slice(-40), msg] }),
      setRemotePlayers: (players) => set({ remotePlayers: players }),
      upsertRemotePlayer: (player) =>
        set({ remotePlayers: { ...get().remotePlayers, [player.id]: player } }),
      removeRemotePlayer: (id) => {
        const next = { ...get().remotePlayers }
        delete next[id]
        set({ remotePlayers: next })
      },
    }),
    {
      name: 'euroverse-progress',
      partialize: (s) => ({
        playerName: s.playerName,
        unlockedStamps: s.unlockedStamps,
        unlockedCostumes: s.unlockedCostumes,
        equippedCloak: s.equippedCloak,
        equippedAccessory: s.equippedAccessory,
        equippedHat: s.equippedHat,
      }),
    },
  ),
)
