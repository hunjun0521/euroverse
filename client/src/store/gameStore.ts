import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  CHARACTERS,
  STARTER_IDS,
  charactersForSpot,
  isCharacterId,
  preferredUnlock,
  type CharacterId,
  type StarterId,
} from '../data/characters'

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
  character: CharacterId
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
  starterCharacter: StarterId
  equippedCharacter: CharacterId
  unlockedCharacters: CharacterId[]
  journeyStarted: boolean
  unlockedStamps: string[]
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
  setStarterCharacter: (id: StarterId) => void
  beginJourney: (name: string, starter: StarterId) => void
  setNearSpotId: (id: string | null) => void
  openArchive: (id: string) => void
  closeArchive: () => void
  toggleWardrobe: () => void
  togglePassport: () => void
  setMinimapExpanded: (open: boolean) => void
  setPlayerPose: (pose: PlayerPose) => void
  requestTeleport: (x: number, z: number) => void
  clearTeleportRequest: () => void
  unlockSpotRewards: (spotId: string) => void
  equipCharacter: (id: CharacterId) => void
  addChatMessage: (msg: ChatMessage) => void
  setRemotePlayers: (players: Record<string, RemotePlayer>) => void
  upsertRemotePlayer: (player: RemotePlayer) => void
  removeRemotePlayer: (id: string) => void
}

function uniqueCharacters(ids: CharacterId[]) {
  return [...new Set(ids)]
}

function allowedCharacter(id: CharacterId, unlocked: CharacterId[], starter: StarterId) {
  if (STARTER_IDS.includes(id as StarterId)) return true
  if (unlocked.includes(id)) return true
  return id === starter
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      playerName: '여행자',
      starterCharacter: 'casual_male',
      equippedCharacter: 'casual_male',
      unlockedCharacters: [...STARTER_IDS],
      journeyStarted: false,
      unlockedStamps: [],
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
      setStarterCharacter: (id) => set({ starterCharacter: id }),
      beginJourney: (name, starter) => {
        const { starterCharacter, equippedCharacter, unlockedCharacters, unlockedStamps } = get()
        const unlocked = uniqueCharacters([
          ...STARTER_IDS,
          ...unlockedCharacters.filter(isCharacterId),
          ...unlockedStamps.flatMap((spotId) => charactersForSpot(spotId)),
        ])
        const starterChanged = starter !== starterCharacter
        const nextEquipped =
          !starterChanged && allowedCharacter(equippedCharacter, unlocked, starter)
            ? equippedCharacter
            : starter
        set({
          playerName: name.slice(0, 16) || '여행자',
          starterCharacter: starter,
          equippedCharacter: nextEquipped,
          unlockedCharacters: unlocked,
          journeyStarted: true,
        })
      },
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
      unlockSpotRewards: (spotId) => {
        const { unlockedStamps, unlockedCharacters, starterCharacter } = get()
        const rewards = charactersForSpot(spotId)
        const nextStamps = unlockedStamps.includes(spotId)
          ? unlockedStamps
          : [...unlockedStamps, spotId]
        const nextCharacters = uniqueCharacters([...unlockedCharacters, ...STARTER_IDS, ...rewards])
        const preferred = preferredUnlock(spotId, starterCharacter)
        set({
          unlockedStamps: nextStamps,
          unlockedCharacters: nextCharacters,
          equippedCharacter: preferred ?? get().equippedCharacter,
        })
      },
      equipCharacter: (id) => {
        const { unlockedCharacters, starterCharacter } = get()
        if (!allowedCharacter(id, unlockedCharacters, starterCharacter)) return
        if (!CHARACTERS[id]) return
        set({ equippedCharacter: id })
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
      version: 2,
      partialize: (s) => ({
        playerName: s.playerName,
        starterCharacter: s.starterCharacter,
        equippedCharacter: s.equippedCharacter,
        unlockedCharacters: s.unlockedCharacters,
        unlockedStamps: s.unlockedStamps,
      }),
      migrate: (persisted, version) => {
        const raw = (persisted ?? {}) as Record<string, unknown>
        const stamps = Array.isArray(raw.unlockedStamps)
          ? raw.unlockedStamps.filter((id): id is string => typeof id === 'string')
          : []
        if (version < 2) {
          return {
            playerName: typeof raw.playerName === 'string' ? raw.playerName : '여행자',
            starterCharacter: 'casual_male',
            equippedCharacter: 'casual_male',
            unlockedCharacters: uniqueCharacters([
              ...STARTER_IDS,
              ...stamps.flatMap((spotId) => charactersForSpot(spotId)),
            ]),
            unlockedStamps: stamps,
          }
        }
        const starter = STARTER_IDS.includes(raw.starterCharacter as StarterId)
          ? (raw.starterCharacter as StarterId)
          : 'casual_male'
        const unlocked = uniqueCharacters([
          ...STARTER_IDS,
          ...(Array.isArray(raw.unlockedCharacters)
            ? raw.unlockedCharacters.filter(isCharacterId)
            : []),
          ...stamps.flatMap((spotId) => charactersForSpot(spotId)),
        ])
        const equipped = isCharacterId(raw.equippedCharacter) ? raw.equippedCharacter : starter
        return {
          playerName: typeof raw.playerName === 'string' ? raw.playerName : '여행자',
          starterCharacter: starter,
          equippedCharacter: allowedCharacter(equipped, unlocked, starter) ? equipped : starter,
          unlockedCharacters: unlocked,
          unlockedStamps: stamps,
        }
      },
    },
  ),
)
