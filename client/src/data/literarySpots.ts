export type CostumeId =
  | 'notredame_cloak'
  | 'alsace_scarf'
  | 'montecristo_coat'
  | 'valjean_hat'
  | 'lorelei_harp'
  | 'abraxas_cape'
  | 'faust_robe'
  | 'bremen_ears'

export type Country = 'france' | 'germany'

export interface LiterarySpot {
  id: string
  name: string
  nameEn: string
  country: Country
  workTitle: string
  author: string
  year: string
  place: string
  /** Optional GLB landmark model in the 3D world. */
  model?: string
  /** Target world height for `model` (meters-ish world units). */
  modelHeight?: number
  /** Local offset so a wide landmark sits behind the arrival point. */
  modelOffset?: [number, number, number]
  /** Extra GLB models that share this landmark, such as a gate beside a tower. */
  companions?: {
    model: string
    modelHeight: number
    modelOffset: [number, number, number]
  }[]
  summary: string
  placeRelation: string
  /** YouTube embed URL (optional secondary player). */
  videoUrl: string
  /** Local MP4 under public/videos. Missing files show the curation placeholder. */
  videoSrc: string
  videoTitle: string
  curatorNote: string
  costumeId: CostumeId
  costumeName: string
  costumeColor: string
  /** World-space position — France west / Germany east across the Rhine */
  position: [number, number, number]
  radius: number
  /** Horizontal radius of the placed landmark, used for clearance and collision. */
  boundRadius: number
  stampLabel: string
  /** Area order number on the literary map (1–8, west→east by region). */
  regionNumber: number
}

/** Two dreamy bridges spanning the Rhine. */
export const RIVER_BRIDGE_ZS = [-12, 12] as const
/** Walkable deck half-width, inside the railings. */
export const BRIDGE_HALF_Z = 0.92
export const BRIDGE_HALF_X = 6.55
/** Peak deck height of the fitted arch. */
export const BRIDGE_WALK_Y = 1.88

/**
 * Deck height sampled from the placed bridge mesh, from the west end toward the crown.
 * Values are mirrored for the east half.
 */
const BRIDGE_DECK_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [-6.6, 0.02],
  [-6.0, 0.05],
  [-5.4, 0.05],
  [-4.8, 0.43],
  [-4.2, 0.99],
  [-3.6, 1.18],
  [-3.0, 1.37],
  [-2.4, 1.53],
  [-1.8, 1.67],
  [-1.2, 1.8],
  [-0.6, 1.84],
  [0, 1.88],
]

export function nearestBridgeZ(z: number) {
  let best: number = RIVER_BRIDGE_ZS[0]
  let bestDist = Infinity
  for (const bz of RIVER_BRIDGE_ZS) {
    const d = Math.abs(z - bz)
    if (d < bestDist) {
      bestDist = d
      best = bz
    }
  }
  return best
}

export function isOnBridge(x: number, z: number) {
  return Math.abs(x) <= BRIDGE_HALF_X && RIVER_BRIDGE_ZS.some((bz) => Math.abs(z - bz) <= BRIDGE_HALF_Z)
}

export function isRiverCrossing(z: number) {
  return RIVER_BRIDGE_ZS.some((bz) => Math.abs(z - bz) < BRIDGE_HALF_Z + 0.2)
}

/** Keep a walker on the deck while the river is underfoot. */
export function clampToBridgeDeck(x: number, z: number) {
  if (Math.abs(x) > BRIDGE_HALF_X + 0.35) return z
  const bz = nearestBridgeZ(z)
  if (Math.abs(z - bz) > BRIDGE_HALF_Z + 0.55) return z
  return Math.min(bz + BRIDGE_HALF_Z, Math.max(bz - BRIDGE_HALF_Z, z))
}

export function getBridgeDeckY(x: number) {
  const ax = Math.min(Math.abs(x), BRIDGE_HALF_X)
  const sampleX = -ax
  for (let i = 1; i < BRIDGE_DECK_PROFILE.length; i++) {
    const [x0, y0] = BRIDGE_DECK_PROFILE[i - 1]
    const [x1, y1] = BRIDGE_DECK_PROFILE[i]
    if (sampleX <= x1) {
      const t = (sampleX - x0) / (x1 - x0)
      return y0 + (y1 - y0) * t
    }
  }
  return BRIDGE_WALK_Y
}

export function getWalkHeight(x: number, z: number) {
  const ground = Math.max(0, getTerrainHeight(x, z))
  if (!isOnBridge(x, z)) return ground
  return Math.max(ground, getBridgeDeckY(x))
}

/** Compact literary continent (~80 × 60). */
export const WORLD_BOUNDS = {
  minX: -40,
  maxX: 40,
  minZ: -30,
  maxZ: 30,
} as const

export const MAP_SIZE = {
  width: WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX,
  depth: WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ,
} as const

export const COSTUME_CATALOG: Record<
  CostumeId,
  { id: CostumeId; name: string; description: string; color: string; slot: 'cloak' | 'accessory' | 'hat' }
> = {
  notredame_cloak: {
    id: 'notredame_cloak',
    name: '성당 종지기 후드 망토',
    description: '노트르담의 종을 지키는 어둠 속의 망토',
    color: '#4a3728',
    slot: 'cloak',
  },
  alsace_scarf: {
    id: 'alsace_scarf',
    name: '알자스 전통 체크 스카프',
    description: '모국어의 온기를 품은 빨간 체크 스카프',
    color: '#a33a2d',
    slot: 'accessory',
  },
  montecristo_coat: {
    id: 'montecristo_coat',
    name: '백작의 금장 롱코트',
    description: '복수와 용서를 가로지르는 금빛 단추의 코트',
    color: '#1f2a44',
    slot: 'cloak',
  },
  valjean_hat: {
    id: 'valjean_hat',
    name: '19세기 프랑스 시장 중절모',
    description: '마들렌 시장의 품위를 담은 중절모',
    color: '#2b2b2b',
    slot: 'hat',
  },
  lorelei_harp: {
    id: 'lorelei_harp',
    name: '황금빛 로렐라이 하프',
    description: '라인강 절벽의 선율을 머금은 하프',
    color: '#c9a227',
    slot: 'accessory',
  },
  abraxas_cape: {
    id: 'abraxas_cape',
    name: '아브락사스 새 문양 망토',
    description: '알을 깨고 날아오르는 자아의 문양',
    color: '#5c3d6e',
    slot: 'cloak',
  },
  faust_robe: {
    id: 'faust_robe',
    name: '고전 학자 벨벳 가운',
    description: '욕망과 구원 사이에서 흔들리는 학자의 가운',
    color: '#3d1f4a',
    slot: 'cloak',
  },
  bremen_ears: {
    id: 'bremen_ears',
    name: '브레멘 음악대 동물 귀 머리띠',
    description: '네 친구가 함께 떠나는 자유의 머리띠',
    color: '#6b4f3a',
    slot: 'hat',
  },
}

/**
 * Compact literary continent (~80 × 60).
 * Negative X = France, X≈0 = Rhine + border bridge, Positive X = Germany.
 */
export const literarySpots: LiterarySpot[] = [
  {
    id: 'paris',
    name: '파리',
    nameEn: 'Paris',
    country: 'france',
    workTitle: '파리의 노트르담',
    author: '빅토르 위고',
    year: '1831',
    place: '시테섬 노트르담 대성당',
    model: '/models/notre_dame_de_paris.glb',
    modelHeight: 8.2,
    summary:
      '철거 위기의 대성당을 지키기 위해 집필된 작품으로, 15세기 파리를 배경으로 종지기 콰지모도가 집시 여인 에스메랄다를 지키기 위해 비극적 운명에 맞서는 이야기.',
    placeRelation:
      '위고는 중세 고딕 건축의 상징인 노트르담을 소설의 주인공처럼 다루며, 시테섬의 돌과 종소리가 곧 파리의 기억임을 일깨웠다.',
    videoUrl: 'https://www.youtube.com/embed/9bZkp7q19f0',
    videoSrc: '/videos/파리.mp4',
    videoTitle: '노트르담이 품은 파리',
    curatorNote: '위고가 대성당을 지키려 쓴 이야기를, 시테섬의 돌과 종소리로 다시 걸어 봅니다.',
    costumeId: 'notredame_cloak',
    costumeName: COSTUME_CATALOG.notredame_cloak.name,
    costumeColor: COSTUME_CATALOG.notredame_cloak.color,
    position: [-32.1, 0, 10],
    radius: 9.5,
    boundRadius: 6.9,
    stampLabel: 'PARIS',
    regionNumber: 1,
  },
  {
    id: 'montreuil',
    name: '몽트뢰유쉬르메르',
    nameEn: 'Montreuil-sur-Mer',
    country: 'france',
    workTitle: '레미제라블',
    author: '빅토르 위고',
    year: '1862',
    place: '시타델 성곽과 구시가지',
    model: '/models/kickelhahn_tower.glb',
    modelHeight: 7.2,
    modelOffset: [-2.2, 0, -0.4],
    companions: [
      {
        model: '/models/new_castle_door.glb',
        modelHeight: 4.3,
        modelOffset: [2.2, 0, 0.4],
      },
    ],
    summary:
      "미리엘 주교의 자비로 회심한 장 발장이 '마들렌 시장'으로 신분을 숨기고 가난한 마을을 일으키며, 자베르의 추격과 혁명 속에서도 사랑과 인간 구원을 실천하는 이야기.",
    placeRelation:
      '소설 속 마들렌 시장의 도시는 몽트뢰유쉬르메르를 모델로 했으며, 시타델과 구시가지의 돌길이 장 발장의 두 번째 삶을 떠받친다.',
    videoUrl: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
    videoSrc: '/videos/몽트뢰유.mp4',
    videoTitle: '마들렌 시장의 도시',
    curatorNote: '장 발장이 이름을 숨기고 다시 일어선 몽트뢰유의 성곽과 골목을 따라갑니다.',
    costumeId: 'valjean_hat',
    costumeName: COSTUME_CATALOG.valjean_hat.name,
    costumeColor: COSTUME_CATALOG.valjean_hat.color,
    position: [-30, 0, -21],
    radius: 8.1,
    boundRadius: 5.5,
    stampLabel: 'MONTREUIL',
    regionNumber: 2,
  },
  {
    id: 'marseille',
    name: '마르세유',
    nameEn: 'Marseille',
    country: 'france',
    workTitle: '몬테크리스토 백작',
    author: '알렉상드르 뒤마',
    year: '1844~1846',
    place: '이프 성 & 마르세유 구항구',
    model: '/models/castle.glb',
    modelHeight: 6.2,
    summary:
      '억울한 누명으로 섬 감옥 이프 성에 14년간 갇혔던 선원 에드몽 당테스가 탈옥 후 몬테크리스토 백작이 되어 복수를 실행하고 끝내 용서와 희망의 의미를 깨닫는 서사.',
    placeRelation:
      '구항구에서 출항한 당테스의 운명은 바다 위 이프 성에서 꺾였고, 다시 그 바다를 건너 마르세유로 돌아와 복수와 화해를 완성한다.',
    videoUrl: 'https://www.youtube.com/embed/LXb3EKWsInQ',
    videoSrc: '/videos/마르세유.mp4',
    videoTitle: '이프 성과 마르세유의 바다',
    curatorNote: '당테스가 갇혔던 섬과, 복수 뒤에 돌아온 항구의 바람을 함께 봅니다.',
    costumeId: 'montecristo_coat',
    costumeName: COSTUME_CATALOG.montecristo_coat.name,
    costumeColor: COSTUME_CATALOG.montecristo_coat.color,
    position: [-18.6, 0, 25.4],
    radius: 6,
    boundRadius: 3.4,
    stampLabel: 'MARSEILLE',
    regionNumber: 3,
  },
  {
    id: 'alsace',
    name: '알자스',
    nameEn: 'Alsace',
    country: 'france',
    workTitle: '마지막 수업',
    author: '알퐁스 도데',
    year: '1873',
    place: '스트라스부르 인근 시골 마을 학교',
    model: '/models/medieval_half_timbered_house.glb',
    modelHeight: 5.2,
    summary:
      '보불전쟁 패배로 독일령이 된 마을 학교에서 아멜 선생님이 마지막 프랑스어 수업을 진행하며 소년 프란츠에게 모국어와 자유의 소중함을 일깨워주는 이야기.',
    placeRelation:
      '알자스는 프랑스와 독일이 맞닿는 국경의 심장이다. 마을의 학교는 언어가 곧 조국임을 가르친 마지막 교실로 남았다.',
    videoUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4',
    videoSrc: '/videos/알자스.mp4',
    videoTitle: '마지막 프랑스어 수업',
    curatorNote: '국경 마을 학교에서 언어가 곧 기억이 되는 마지막 수업을 듣습니다.',
    costumeId: 'alsace_scarf',
    costumeName: COSTUME_CATALOG.alsace_scarf.name,
    costumeColor: COSTUME_CATALOG.alsace_scarf.color,
    position: [-18.6, 0, -5.6],
    radius: 6,
    boundRadius: 3.3,
    stampLabel: 'ALSACE',
    regionNumber: 4,
  },
  {
    id: 'lorelei',
    name: '로렐라이 언덕',
    nameEn: 'Rhein / Lorelei',
    country: 'germany',
    workTitle: '로렐라이',
    author: '하인리히 하이네',
    year: '1827',
    place: '라인강 협곡 절벽',
    model: '/models/cliff_face_v2.glb',
    modelHeight: 5.4,
    summary:
      '물살이 거센 라인강 132m 절벽 위에서 황금 머릿결을 빗으며 노래하는 요정 로렐라이의 선율에 뱃사공이 홀려 암초에 난파되는 비극적 낭만주의 서정시.',
    placeRelation:
      '《노래의 책》에 실린 로렐라이는 라인 협곡의 실제 절벽을 무대로 삼아, 풍경과 신화가 하나로 물결치는 독일 낭만주의의 관문이다.',
    videoUrl: 'https://www.youtube.com/embed/jNQXAC9IVRw',
    videoSrc: '/videos/로렐라이.mp4',
    videoTitle: '라인 절벽의 노래',
    curatorNote: '하이네의 시가 머문 로렐라이 절벽과 라인의 물살을 바라봅니다.',
    costumeId: 'lorelei_harp',
    costumeName: COSTUME_CATALOG.lorelei_harp.name,
    costumeColor: COSTUME_CATALOG.lorelei_harp.color,
    position: [18.8, 0, -5.7],
    radius: 10.5,
    boundRadius: 7.9,
    stampLabel: 'LORELEI',
    regionNumber: 5,
  },
  {
    id: 'calw',
    name: '칼프',
    nameEn: 'Calw',
    country: 'germany',
    workTitle: '수레바퀴 아래서 & 데미안',
    author: '헤르만 헤세',
    year: '1906 / 1919',
    place: '칼프 헤세 생가 & 나골트강 다리',
    summary:
      '억압적 교육 시스템에 짓눌린 소년 한스의 비극과 기존 관습이라는 알을 깨고 진정한 자아를 찾아가는 싱클레어의 성장을 다룸.',
    placeRelation:
      '나골트강이 흐르는 칼프와 인근 신학교는 헤세 문학의 원형이다. 다리 위의 풍경은 억압에서 자아로 건너가는 통로처럼 읽힌다.',
    videoUrl: 'https://www.youtube.com/embed/M7lc1UVf-VE',
    videoSrc: '/videos/칼프.mp4',
    videoTitle: '칼프의 다리와 헤세의 길',
    curatorNote: '나골트강 다리 위에서 억압과 자아 사이를 건너는 헤세의 풍경을 읽습니다.',
    model: '/models/anime_medieval_house.glb',
    modelHeight: 5.2,
    costumeId: 'abraxas_cape',
    costumeName: COSTUME_CATALOG.abraxas_cape.name,
    costumeColor: COSTUME_CATALOG.abraxas_cape.color,
    position: [19, 0, 20.4],
    radius: 10.6,
    boundRadius: 8,
    stampLabel: 'CALW',
    regionNumber: 6,
  },
  {
    id: 'leipzig',
    name: '라이프치히',
    nameEn: 'Leipzig',
    country: 'germany',
    workTitle: '파우스트. 비극 제1부',
    author: '요한 볼프강 폰 괴테',
    year: '1808',
    place: '라이프치히 아우어바흐 켈러',
    model: '/models/low-poly_medieval_tavern.glb',
    modelHeight: 5,
    summary:
      '지하 술집 아우어바흐 켈러를 배경으로, 학문에 한계를 느낀 파우스트 박사가 악마 메피스토펠레스와 계약을 맺고 욕망과 구원 사이에서 갈등하는 비극.',
    placeRelation:
      '아우어바흐 켈러는 괴테가 학생 시절 드나들던 실재 장소이자, 파우스트가 메피스토와 함께 들어서는 소설 속 지하 무대이다.',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    videoSrc: '/videos/라이프치히.mp4',
    videoTitle: '아우어바흐 켈러의 파우스트',
    curatorNote: '괴테가 드나들던 지하 술집에서 파우스트와 메피스토의 계약을 따라갑니다.',
    costumeId: 'faust_robe',
    costumeName: COSTUME_CATALOG.faust_robe.name,
    costumeColor: COSTUME_CATALOG.faust_robe.color,
    position: [33, 0, -22.2],
    radius: 6,
    boundRadius: 3.2,
    stampLabel: 'LEIPZIG',
    regionNumber: 7,
  },
  {
    id: 'bremen',
    name: '브레멘',
    nameEn: 'Bremen',
    country: 'germany',
    workTitle: '브레멘 음악대',
    author: '그림 형제',
    year: '1819',
    place: '브레멘 시청 옆 음악대 동상',
    model: '/models/hamburger_stadtmusikanten.glb',
    modelHeight: 4.4,
    summary:
      '버림받을 위기에 처한 당나귀, 개, 고양이, 수탉이 자유로운 음악가를 꿈꾸며 길을 떠났다가 힘을 합쳐 도둑들을 쫓아내는 희망의 우화.',
    placeRelation:
      '시청 앞 동상은 동화가 도시 한복판에 서 있는 증거다. 브레멘으로 향하던 네 동물의 여정은 연대와 새 삶의 상징이 되었다.',
    videoUrl: 'https://www.youtube.com/embed/kJQP7kiw5Fk',
    videoSrc: '/videos/브레멘.mp4',
    videoTitle: '브레멘 음악대의 동상',
    curatorNote: '시청 앞 동상 앞에서 네 동물이 함께 길을 떠난 우화를 다시 만납니다.',
    costumeId: 'bremen_ears',
    costumeName: COSTUME_CATALOG.bremen_ears.name,
    costumeColor: COSTUME_CATALOG.bremen_ears.color,
    position: [37, 0, 11.2],
    radius: 5.5,
    boundRadius: 2,
    stampLabel: 'BREMEN',
    regionNumber: 8,
  },
]

export function getSpotById(id: string) {
  return literarySpots.find((s) => s.id === id)
}

export function getTerrainHeight(x: number, z: number): number {
  const hills =
    Math.sin(x * 0.055) * Math.cos(z * 0.045) * 1.35 +
    Math.sin(x * 0.02 + 1.7) * 0.85 +
    Math.cos(z * 0.03 - 0.4) * 0.7
  const nearRiver = Math.max(0, 1 - Math.abs(x) / 8)
  const riverCut = nearRiver * nearRiver * hills
  return Math.max(0, hills - riverCut) * 0.5
}

/** Convert world XZ into 0–1 map UV (top-left origin for UI). */
export function worldToMapUV(x: number, z: number) {
  const u = (x - WORLD_BOUNDS.minX) / MAP_SIZE.width
  const v = (z - WORLD_BOUNDS.minZ) / MAP_SIZE.depth
  return { u: Math.min(1, Math.max(0, u)), v: Math.min(1, Math.max(0, v)) }
}
