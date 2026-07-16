# 시각 QA 보고서

> 이 문서는 `node scripts/create-pose-contact-sheet.mjs`가 현재 registration과 실제 픽셀을 검증한 뒤 결정론적으로 생성한다.

## 판정

**승인.** canonical 8개는 1625×3106 흰 RGB 캔버스에서 translation만 적용됐다. 회전, 확대·축소, 비균일 scale, 원본 픽셀 crop은 없다. C3를 기준으로 등록된 악기 중심선 최대 잔차는 0.5px이며, 공통 학습 crop은 `focusRect = {"x":0,"y":460,"width":1625,"height":1680}`다.

- 원본 35개 재감사: 통과. 모든 SHA-256이 [원본 자산 감사](./SOURCE_ASSET_AUDIT.md)와 일치한다.
- 정규화 PNG: 통과. 8개 모두 1625×3106 RGB, 알파 없음, 원본 영역 decoded-pixel SHA-256 exact match, padding 순백 확인.
- 정렬: 통과. C3 lower-body axis를 기준으로 no-crop integer translation을 선택했고 최대 중심선 잔차는 0.5px다.
- 공통 crop: 통과. 8개 pixel-derived lateral hand-ink bounds가 모두 같은 focusRect 안에 있다.
- WebP: 통과. near-lossless quality 95, smart subsampling off, Lanczos3. 최대 채널 오차는 1 이하라 선화 단계가 보존된다.
- 배경: 통과. 정규화 padding은 RGB 255/255/255이고 알파가 없어 앱의 흰 카드 배경과 회색 seam을 만들지 않는다.

## 정렬 수치

정렬 anchor는 손과 겹치지 않는 lower-body의 `{"x":450,"y":2350,"width":750,"height":500}`에서 threshold 80 이하인 좌우 악기 edge의 행별 midpoint 중앙값으로 구했다. 출력 폭과 같은 G3를 포함해 어느 원본도 자르지 않는 integer translation의 minimax 해는 target x=840.5다. C3는 x=838.5에서 2px 이동해 target에 정확히 놓인다.

| 버튼 | 음명 | 입력 크기 | offsetX | offsetY | 등록 중심 x | 잔차(px) | focus 포함 |
|---:|---|---:|---:|---:|---:|---:|---|
| 1 | C3 | 1623×3106 | 2 | 0 | 840.5 | 0 | 통과 |
| 2 | D3 | 1623×3106 | 1 | 0 | 840 | 0.5 | 통과 |
| 3 | E3 | 1623×3106 | 0 | 0 | 841 | 0.5 | 통과 |
| 4 | F3 | 1622×3106 | 1 | 0 | 841 | 0.5 | 통과 |
| 5 | G3 | 1625×3106 | 0 | 0 | 840.5 | 0 | 통과 |
| 6 | A3 | 1622×3106 | 2 | 0 | 840 | 0.5 | 통과 |
| 7 | B3 | 1623×3106 | 2 | 0 | 840 | 0.5 | 통과 |
| 8 | C4 | 1622×3106 | 2 | 0 | 840 | 0.5 | 통과 |

## focusRect 근거

- raw pixel evidence union: `{"x":0,"y":510,"width":1625,"height":1590}`.
- detection: 중심선에서 좌우 300px 밖의 손/팔 lateral ink를 y=360..2099 학습 구간에서 찾고, 40px padding 후 20px grid로 바깥쪽 반올림했다.
- 전체 가로폭을 유지한 이유: canonical 자세의 손/팔 선이 좌우 원본 경계까지 닿으므로 가로 crop은 손 윤곽을 자를 수 있다.
- 결과: `{"x":0,"y":460,"width":1625,"height":1680}`. 8개 모두 `focusContainsHandInk: true`.
- 이 crop은 양손과 키 구역을 확대하며 mouthpiece/bell 전체를 보여 주는 화면은 앱의 “전체 보기”에서 제공한다.

![공통 focusRect 실제 crop](../public/generated/qa/canonical-focus-contact-sheet.png)

![focusRect와 픽셀 근거 overlay](../public/generated/qa/focus-rect-overlays.png)

## 중심선·anchor overlay

빨강은 target centerline, 파랑은 centerline sample/anchor, 초록은 공통 focusRect다. C3 50% overlay 7장에서도 mouthpiece, lower body와 bell의 이동은 최대 0.5px 잔차 범위에 있다.

![중심선과 anchor](../public/generated/qa/alignment-guides.png)

![C3 50% overlay 모음](../public/generated/qa/c3-overlays-contact-sheet.png)

- [C3 ↔ D3 50% overlay](../public/generated/qa/overlays/c3-vs-d3-50.png)
- [C3 ↔ E3 50% overlay](../public/generated/qa/overlays/c3-vs-e3-50.png)
- [C3 ↔ F3 50% overlay](../public/generated/qa/overlays/c3-vs-f3-50.png)
- [C3 ↔ G3 50% overlay](../public/generated/qa/overlays/c3-vs-g3-50.png)
- [C3 ↔ A3 50% overlay](../public/generated/qa/overlays/c3-vs-a3-50.png)
- [C3 ↔ B3 50% overlay](../public/generated/qa/overlays/c3-vs-b3-50.png)
- [C3 ↔ C4 50% overlay](../public/generated/qa/overlays/c3-vs-c4-50.png)

## 파생 WebP 검증

각 폭의 합계는 8개 canonical 전부의 합이다. 실제 브라우저는 srcset에서 한 폭만 받는다.

| 출력 크기 | 8개 합계 bytes | 최대 평균 채널 오차 | 최대 단일 채널 오차 | 판정 |
|---:|---:|---:|---:|---|
| 640×1223 | 431366 | 0.036876 | 1 | 통과 |
| 960×1835 | 747874 | 0.028521 | 1 | 통과 |
| 1280×2447 | 1078356 | 0.021205 | 1 | 통과 |

## QA 산출물 체크섬

| 이름 | 크기 | bytes | SHA-256 |
|---|---:|---:|---|
| source | 1500×2962 | 936214 | 23a5f2fd48ecfb81a20bb9ca184442592a138aba922771c25cfc0ebc8b50a4d7 |
| canonical | 1560×1472 | 500883 | 52c02514e1ebb0de090f40cd77ca47bf3a8ac6367fb493e544c83f9eb480e731 |
| focus | 1560×1002 | 452074 | aba992f54721205cf829a195ea36c3feb8d9a39d60fb2a67336cc18320302f95 |
| alignment | 1560×1472 | 538410 | 580adeef2765964eb426f2b7371b4110ef8c05c7f5fc26476b631ddb3f4dfa11 |
| focusOverlay | 1560×1472 | 573704 | 53d2d1e3c5014adf0ade8a31fe1ae2817b2e3900ced3e41cbfeff5b77fbefed0 |
| overlaySummary | 1560×1472 | 469269 | 3e2d16210720d3d264526a440662769c03ecf0619789f60b8dea4f26f083fef1 |

## 수동 시각 점검 체크리스트

- [x] 정면 기준 연주자 왼손은 화면 오른쪽 위, 연주자 오른손은 화면 왼쪽 아래에 유지된다.
- [x] full-frame contact sheet에서 악기 축, mouthpiece와 bell이 포즈 전환 사이에 눈에 띄게 점프하지 않는다.
- [x] focus contact sheet에서 8개 모두 손가락/키 윤곽이 보이고 손끝이 crop되지 않는다.
- [x] 50% overlay에서 원본 line art의 blur, 회색 사각 배경 seam, 비균일 scale 증거가 없다.
- [x] PNG 종착 프레임은 decoded source pixels를 정확히 보존한다. WebP는 별도 near-lossless 오차 수치로 검증한다.

![canonical 8 full frames](../public/generated/qa/canonical-contact-sheet.png)

![source 35 poses](../public/generated/qa/source-contact-sheet.png)
