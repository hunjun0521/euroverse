export type StarterId = 'casual_male' | 'casual_female' | 'casual_bald'

export type CharacterId =
  | StarterId
  | 'paris_male'
  | 'paris_female'
  | 'montreuil_male'
  | 'montreuil_female'
  | 'marseille_male'
  | 'marseille_female'
  | 'alsace_male'
  | 'alsace_female'
  | 'lorelei_char'
  | 'calw_male'
  | 'calw_female'
  | 'leipzig_male'
  | 'leipzig_female'
  | 'bremen_char'

export type CharacterGender = 'male' | 'female' | 'neutral'

export interface CharacterDef {
  id: CharacterId
  name: string
  description: string
  model: string
  /** Display height in world units. */
  height: number
  gender: CharacterGender
  spotId: string | null
  starter: boolean
}

export const STARTER_IDS: StarterId[] = ['casual_male', 'casual_female', 'casual_bald']

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  casual_male: {
    id: 'casual_male',
    name: '남성 여행자',
    description: '문학 대륙을 처음 걷는 기본 차림',
    model: '/models/characters/casual_male.glb',
    height: 1.72,
    gender: 'male',
    spotId: null,
    starter: true,
  },
  casual_female: {
    id: 'casual_female',
    name: '여성 여행자',
    description: '문학 대륙을 처음 걷는 기본 차림',
    model: '/models/characters/casual_female.glb',
    height: 1.68,
    gender: 'female',
    spotId: null,
    starter: true,
  },
  casual_bald: {
    id: 'casual_bald',
    name: '민머리 여행자',
    description: '문학 대륙을 처음 걷는 기본 차림',
    model: '/models/characters/casual_bald.glb',
    height: 1.7,
    gender: 'male',
    spotId: null,
    starter: true,
  },
  paris_male: {
    id: 'paris_male',
    name: '황금 기사 · 남',
    description: '파리의 노트르담을 지키던 황금 갑옷',
    model: '/models/characters/paris_male.glb',
    height: 1.78,
    gender: 'male',
    spotId: 'paris',
    starter: false,
  },
  paris_female: {
    id: 'paris_female',
    name: '황금 기사 · 여',
    description: '파리의 노트르담을 지키던 황금 갑옷',
    model: '/models/characters/paris_female.glb',
    height: 1.74,
    gender: 'female',
    spotId: 'paris',
    starter: false,
  },
  montreuil_male: {
    id: 'montreuil_male',
    name: '클래식 정장 · 남',
    description: '마들렌 시장의 품위를 담은 고전 정장',
    model: '/models/characters/montreuil_male.glb',
    height: 1.82,
    gender: 'male',
    spotId: 'montreuil',
    starter: false,
  },
  montreuil_female: {
    id: 'montreuil_female',
    name: '클래식 드레스 · 여',
    description: '몽트뢰유의 고전 드레스와 모자',
    model: '/models/characters/montreuil_female.glb',
    height: 1.8,
    gender: 'female',
    spotId: 'montreuil',
    starter: false,
  },
  marseille_male: {
    id: 'marseille_male',
    name: '지중해 항해사 · 남',
    description: '이프 성과 마르세유 바다를 건넌 항해 차림',
    model: '/models/characters/marseille_male.glb',
    height: 1.8,
    gender: 'male',
    spotId: 'marseille',
    starter: false,
  },
  marseille_female: {
    id: 'marseille_female',
    name: '지중해 항해사 · 여',
    description: '이프 성과 마르세유 바다를 건넌 항해 차림',
    model: '/models/characters/marseille_female.glb',
    height: 1.78,
    gender: 'female',
    spotId: 'marseille',
    starter: false,
  },
  alsace_male: {
    id: 'alsace_male',
    name: '알자스 학생 · 남',
    description: '마지막 수업을 듣던 마을 학교의 학생',
    model: '/models/characters/alsace_male.glb',
    height: 1.68,
    gender: 'male',
    spotId: 'alsace',
    starter: false,
  },
  alsace_female: {
    id: 'alsace_female',
    name: '알자스 학생 · 여',
    description: '마지막 수업을 듣던 마을 학교의 학생',
    model: '/models/characters/alsace_female.glb',
    height: 1.64,
    gender: 'female',
    spotId: 'alsace',
    starter: false,
  },
  lorelei_char: {
    id: 'lorelei_char',
    name: '라인강의 요정',
    description: '로렐라이 절벽에서 노래하던 강의 요정',
    model: '/models/characters/lorelei_char.glb',
    height: 1.76,
    gender: 'neutral',
    spotId: 'lorelei',
    starter: false,
  },
  calw_male: {
    id: 'calw_male',
    name: '신학교 수트 · 남',
    description: '칼프 신학교의 단정한 수트',
    model: '/models/characters/calw_male.glb',
    height: 1.74,
    gender: 'male',
    spotId: 'calw',
    starter: false,
  },
  calw_female: {
    id: 'calw_female',
    name: '신학교 수트 · 여',
    description: '칼프 신학교의 단정한 수트',
    model: '/models/characters/calw_female.glb',
    height: 1.7,
    gender: 'female',
    spotId: 'calw',
    starter: false,
  },
  leipzig_male: {
    id: 'leipzig_male',
    name: '고전 마법학자 · 남',
    description: '아우어바흐 켈러의 학자와 마법 차림',
    model: '/models/characters/leipzig_male.glb',
    height: 1.84,
    gender: 'male',
    spotId: 'leipzig',
    starter: false,
  },
  leipzig_female: {
    id: 'leipzig_female',
    name: '고전 연금술사 · 여',
    description: '아우어바흐 켈러의 연금술 차림',
    model: '/models/characters/leipzig_female.glb',
    height: 1.82,
    gender: 'female',
    spotId: 'leipzig',
    starter: false,
  },
  bremen_char: {
    id: 'bremen_char',
    name: '브레멘 음악대 퍼그',
    description: '브레멘으로 향하던 음악대의 작은 동료',
    model: '/models/characters/bremen_char.glb',
    height: 1.22,
    gender: 'neutral',
    spotId: 'bremen',
    starter: false,
  },
}

export const SPOT_CHARACTERS: Record<string, CharacterId[]> = {
  paris: ['paris_male', 'paris_female'],
  montreuil: ['montreuil_male', 'montreuil_female'],
  marseille: ['marseille_male', 'marseille_female'],
  alsace: ['alsace_male', 'alsace_female'],
  lorelei: ['lorelei_char'],
  calw: ['calw_male', 'calw_female'],
  leipzig: ['leipzig_male', 'leipzig_female'],
  bremen: ['bremen_char'],
}

export function isCharacterId(value: unknown): value is CharacterId {
  return typeof value === 'string' && value in CHARACTERS
}

export function charactersForSpot(spotId: string): CharacterId[] {
  return SPOT_CHARACTERS[spotId] ?? []
}

export function preferredUnlock(spotId: string, starter: StarterId): CharacterId | null {
  const options = charactersForSpot(spotId)
  if (options.length === 0) return null
  if (options.length === 1) return options[0]
  const wantFemale = CHARACTERS[starter].gender === 'female'
  return options.find((id) => CHARACTERS[id].gender === (wantFemale ? 'female' : 'male')) ?? options[0]
}

export function rewardLabel(spotId: string) {
  return charactersForSpot(spotId)
    .map((id) => CHARACTERS[id].name)
    .join(' · ')
}
