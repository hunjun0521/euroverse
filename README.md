# EUROVERSE

프랑스와 독일을 잇는 웹 기반 3D 문학 탐험 메타버스.

## 구성

1. **코어 월드:** floor_material GLB 타일 바닥, water_animation GLB 강, dreamy_bridge GLB 두 개, 거점 주변 18은 비우고 바깥을 더 채운 mango_tree, 가까이 가면 샴페인 골드 고리와 빛, SANSA 톤 fog/Bloom/Vignette/Sparkles
2. **랜드마크 & UI:** 파리 노트르담 GLB · 몽트뢰유 탑과 성문 GLB · 마르세유 성 GLB · 알자스 목조 가옥 GLB · 로렐라이 절벽 GLB · 칼프 중세 가옥 GLB · 라이프치히 선술집 GLB · 브레멘 음악대 동상 GLB, 글래스모피즘 HUD·여권·변신 도감·아카이브(지역 영상/YouTube). 시작 화면에서 여행자 3종을 고르고, 거점 감상 후 남·여 스킨으로 변신
3. **실시간 멀티플레이:** 닉네임과 시작 캐릭터를 고른 뒤 접속합니다. 다른 여행자의 3D 아바타, 닉네임, 스킨, 이동이 보입니다. 소켓 주소는 `VITE_SOCKET_URL`이 있으면 그 값을, 없으면 `window.location.origin`을 씁니다. Socket.io 서버가 응답하면 그 경로를 쓰고, 정적 호스트처럼 소켓이 없으면 y-webrtc로 이어집니다. `server`는 `client/dist`도 함께 제공할 수 있습니다.

## 로컬 실행

```bash
npm install
npm install --prefix client
npm install --prefix server
npm run dev
```

- 클라이언트: `http://127.0.0.1:4521`
- 실시간 서버: `http://127.0.0.1:4522`
- 빌드 후 한 호스트로 실행: `npm run build && npm start` — 서버가 `client/dist`와 Socket.io를 같이 엽니다. 포트는 `PORT`로 바꿀 수 있습니다.

## 조작

WASD 이동 · 바닥 클릭 이동(금빛 링) · 드래그 시야 회전 · 휠 줌

## 랜드마크 모델 · 영상

파리: `client/public/models/notre_dame_de_paris.glb` + `client/public/videos/파리.mp4`  
몽트뢰유쉬르메르: `client/public/models/kickelhahn_tower.glb` + `client/public/models/new_castle_door.glb` · 영상 `client/public/videos/몽트뢰유.mp4`  
마르세유: `client/public/models/castle.glb` + `client/public/videos/마르세유.mp4`  
알자스: `client/public/models/medieval_half_timbered_house.glb` · 영상 `client/public/videos/알자스.mp4`  
로렐라이: `client/public/models/cliff_face_v2.glb` · 영상 `client/public/videos/로렐라이.mp4`  
칼프: `client/public/models/anime_medieval_house.glb` + `client/public/videos/칼프.mp4`  
라이프치히: `client/public/models/low-poly_medieval_tavern.glb` + `client/public/videos/라이프치히.mp4`  
브레멘: `client/public/models/hamburger_stadtmusikanten.glb` + `client/public/videos/브레멘.mp4`  
영상이 없으면 아카이브에 `큐레이션 영상 준비 중입니다`가 표시됩니다.  
캐릭터: `client/public/models/characters/` 시작 여행자 3종과 거점 해금 스킨  
숲: `client/public/models/mango_tree.glb` (거점 중심 18 안과 강·다리 위에는 심지 않고, 그 바깥 빈 땅을 더 촘촘히 채움)  
바닥: `client/public/models/floor_material.glb`  
강: `client/public/models/water_animation.glb`  
다리: `client/public/models/dreamy_bridge.glb` ×2
