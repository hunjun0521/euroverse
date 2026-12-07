# EUROVERSE

프랑스와 독일을 잇는 웹 기반 3D 문학 탐험 메타버스.

## 1단계 (현재) — 코어 3D 월드

- 넓은 구릉 지형 + 라인강 + 국경 다리 + 돌길
- 8개 문학 거점 팝업북 스탠디 (흰색 배경 자동 투명화)
- InstancedMesh 숲·가로등·벤치·꽃밭
- WASD / 클릭 이동, 드래그 카메라 회전, 휠 줌, lerp 관성
- 싱글플레이 집중 (Socket.io · 아카이브 모달은 다음 단계)

## 스택

- **Client:** React, TypeScript, Vite, Tailwind CSS, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`
- **Server (다음 단계용):** Node.js, Express, `socket.io`

## 로컬 실행

```bash
npm install
npm install --prefix client
npm run dev:client
```

- 클라이언트: `http://127.0.0.1:4521`

## 랜드마크 이미지

`client/public/images/landmarks/` 에 다음 파일을 두면 자동으로 흰색 배경(RGB ≥ 248)이 투명 처리되어 3D 스탠디로 세워집니다.

| 파일 | 거점 |
|------|------|
| `paris.png` | 파리 · 노트르담 |
| `alsace.png` | 알자스 · 마지막 수업 |
| `marseille.png` | 마르세유 · 몬테크리스토 |
| `montreuil.png` | 몽트뢰유쉬르메르 · 레미제라블 |
| `lorelei.png` | 로렐라이 · 하이네 |
| `calw.png` | 칼프 · 헤세 |
| `leipzig.png` | 라이프치히 · 파우스트 |
| `bremen.png` | 브레멘 · 음악대 |

## 조작

- **WASD / 방향키** 이동
- **바닥 클릭** Click-to-Move (빛나는 물결 링)
- 거점 반경 접근 시 **작품 아카이브 열기**
- 감상 완료 시 **여권 스탬프 + 의상** 해금 → 옷장에서 착용
