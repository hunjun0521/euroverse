# EUROVERSE

프랑스와 독일을 잇는 웹 기반 3D 문학 탐험 메타버스.

## 1–2단계 구성

- **넓은 입체 월드:** 구릉 지형, 라인강, 국경 다리, 돌길, InstancedMesh 숲/가로등/벤치/꽃밭
- **조작:** WASD · 바닥 클릭 이동(금빛 링) · 마우스 드래그 카메라 · 휠 줌 · lerp 관성
- **랜드마크 스탠디:** 흰색 배경 자동 누끼 + 실패 시 크림/골드 플레이스홀더
- **글래스 UI:** 여권 스탬프 도감, 아바타 옷장(localStorage), 아카이브 모달(큐레이션/YouTube)

## 로컬 실행

```bash
npm install
npm install --prefix client
npm run dev:client
```

클라이언트: `http://127.0.0.1:4521`

## 랜드마크 이미지

`client/public/images/landmarks/{paris,alsace,marseille,montreuil,lorelei,calw,leipzig,bremen}.png`  
RGB ≥ 248 흰색 배경은 자동 투명 처리됩니다. 파일이 없으면 고급 실루엣 플레이스홀더가 대체합니다.
