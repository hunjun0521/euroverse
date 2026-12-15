# EUROVERSE

프랑스와 독일을 잇는 웹 기반 3D 문학 탐험 메타버스.

## 구성

1. **코어 월드:** 반경 ~100 구릉 지형, 라인강·국경 다리, 돌길, InstancedMesh 숲(180+)·가로등·벤치·꽃밭, SANSA 톤 fog/Bloom/Vignette/Sparkles
2. **랜드마크 & UI:** 흰색 배경 자동 누끼 스탠디, 글래스모피즘 HUD·여권·옷장·아카이브(큐레이션/YouTube), 보상 즉시 착용
3. **실시간 멀티플레이:** 아바타 위치·의상·근접 채팅 동기화. 로컬/전용 서버는 Express + socket.io, 퍼블리시된 정적 앱은 y-webrtc(P2P)로 동시 접속 지원. `VITE_SOCKET_URL`이 있으면 소켓 우선.

## 로컬 실행

```bash
npm install
npm install --prefix client
npm install --prefix server
npm run dev
```

- 클라이언트: `http://127.0.0.1:4521`
- 실시간 서버: `http://127.0.0.1:4522`

## 조작

WASD 이동 · 바닥 클릭 이동(금빛 링) · 드래그 시야 회전 · 휠 줌

## 랜드마크 이미지

`client/public/images/landmarks/{paris,alsace,marseille,montreuil,lorelei,calw,leipzig,bremen}.png`  
RGB ≥ 248 흰색 배경은 자동 투명 처리됩니다. 파일이 없으면 크림/골드 실루엣 플레이스홀더가 대체합니다.
