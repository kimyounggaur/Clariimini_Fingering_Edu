# 원본 자산 감사 보고서

> 이 문서는 `node scripts/audit-assets.mjs`가 결정론적으로 생성한다. `01 Source`는 읽기만 하며 이름 변경, 이동, 덮어쓰기, 리사이즈를 하지 않는다.

## 감사 결과

- 운지 포즈: **35개** — 정면 25개 + 사선 10개. 별도 앱 아이콘은 이 수에 포함하지 않았다.
- 포즈 총용량: 5153909 bytes (4.92 MiB).
- 형식 검증: 통과. 정면은 1622–1625×3106 RGB, 사선은 1054–1055×1754–1755 RGB이며 35개 모두 알파가 없는 불투명 PNG다.
- 완전성 검증: 통과. 각 원본 포즈가 manifest에 정확히 한 번 등장한다.
- 중복 검증: 통과. 35개 포즈의 SHA-256은 모두 서로 다르다.
- 기계 판독 원본: [`audit/source-assets.json`](../audit/source-assets.json).

## v1 canonical 8개

| 버튼 | 계이름 | 음명 | 원본 경로 | SHA-256 |
|---:|---|---|---|---|
| 1 | 도 | C3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-20도.png` | f4666bbd63726b425a821209a5cb629cf2fb45f8c48f3b5ecb823e61fdb4f222 |
| 2 | 레 | D3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-19레.png` | b772cf0deaf1aca5f92da11ae7c957882b72087c9a7c5de69d728d7683707b42 |
| 3 | 미 | E3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-17미.png` | 058dd55a913e9d49e2b23a6cf9b054a6f4fcd863dee00a67964328e7535e708c |
| 4 | 파 | F3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-16파.png` | d16f707386a10080b17a06017fa48a31ce6bd301c643e7fd4db10882943b0003 |
| 5 | 솔 | G3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-11솔.png` | 75bb8743f1a3e898a4b15deadfc1c1e29c57cd746e8bfdbf078cabdcb47bc269 |
| 6 | 라 | A3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-6라.png` | c9161787a11c8436d96a35231f52d152af05c55c3f8a7e8f6de9f1a5909edf8d |
| 7 | 시 | B3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-24시.png` | f164407bfde9b32865d1b9be9249f41a841970279f67e89acd933c679e1ad8ef |
| 8 | 높은 도 | C4 | `01 Source/계이름 운지(크몽)[작업용]디테일01-25높은도.png` | 70352111961139ef335521cc0a1906f5c33061e5a260d782593dc954b8731096 |

`솔` 정면 이미지는 3개지만 v1의 G3는 반드시 `디테일01-11솔.png`를 사용한다. `디테일01-1솔.png`과 `디테일01-2솔.png`은 검증 전 대체 포즈다.

## 35개 포즈 manifest

`role`은 화면 사용 정책이고 `status`는 검증 단계다. `canonical` 8개만 v1 Hero에 사용한다. 정면 `alternate`와 사선 `unmapped-view`는 `provisional`로 격리한다.

| asset id | view | role | status | 크기 | 채널 | 알파 | bytes | SHA-256 | 원본 경로 |
|---|---|---|---|---:|---:|---|---:|---|---|
| front-01 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 176973 | 0c43faacf3d6c470dcb8a16fff4d187f60c69072fd265fa2b434830bfee5429a | `01 Source/계이름 운지(크몽)[작업용]디테일01-1솔.png` |
| front-02 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 176393 | 69ba4a1d67280b4b24a48df19a9648d6358ac728943d3b08882a84bd7d29b7e1 | `01 Source/계이름 운지(크몽)[작업용]디테일01-2솔.png` |
| front-03 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 183676 | b5cc02df14b96a8e5f496ae9bbb7f48a5799dd2c8d109f2f39731c7adcedbb05 | `01 Source/계이름 운지(크몽)[작업용]디테일01-3시b.png` |
| front-04 | front | alternate | provisional | 1624×3106 | 3 | 없음 | 180329 | 556f2d4bca81cba45270460aecf24c545654401f0439ab47279de6e2084b0458 | `01 Source/계이름 운지(크몽)[작업용]디테일01-4라b.png` |
| front-05 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 180159 | c4a81311159500c38f1a0126487070fd9c96cc84c1f08fe6b8fd2119f837b8ab | `01 Source/계이름 운지(크몽)[작업용]디테일01-5라#시b.png` |
| front-06 | front | canonical | mvp-canonical | 1622×3106 | 3 | 없음 | 179994 | c9161787a11c8436d96a35231f52d152af05c55c3f8a7e8f6de9f1a5909edf8d | `01 Source/계이름 운지(크몽)[작업용]디테일01-6라.png` |
| front-07 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 180747 | 8d8a0720ceb15fcfdf1ef1f6b35bba379c27a93bb2e62c26ac5e92f1dfd231b7 | `01 Source/계이름 운지(크몽)[작업용]디테일01-7라#시b.png` |
| front-08 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 173882 | b1b1c2621efe4ff691f7cca87d623f266cba07aec30e4492839e8aa1c9295a6f | `01 Source/계이름 운지(크몽)[작업용]디테일01-8솔#라b.png` |
| front-09 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 178020 | 64c68fb0ef6d504dd0af23f88b24a79114406ea7bde53dee9727b676d86a5b07 | `01 Source/계이름 운지(크몽)[작업용]디테일01-9솔#라b.png` |
| front-10 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 180887 | 174da07f227a6d7c23a02ac34969d155b05b604284b2c39353ce21b77cc0a45c | `01 Source/계이름 운지(크몽)[작업용]디테일01-10라#시b.png` |
| front-11 | front | canonical | mvp-canonical | 1625×3106 | 3 | 없음 | 174445 | 75bb8743f1a3e898a4b15deadfc1c1e29c57cd746e8bfdbf078cabdcb47bc269 | `01 Source/계이름 운지(크몽)[작업용]디테일01-11솔.png` |
| front-12 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 171919 | 0c5f1ddc7d450f404ebeaf389a61f2612f58fc8d85ef64feba9633d68c2b05b5 | `01 Source/계이름 운지(크몽)[작업용]디테일01-12파#.png` |
| front-13 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 160087 | 74df18ec326982caff5bd263853fd6dd6d194eac6259c6a8e0094bc55dd950da | `01 Source/계이름 운지(크몽)[작업용]디테일01-13도#.png` |
| front-14 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 172957 | 2f89001a2c28dd615695150687306b0cf5bda01760ab7731830bd46cbb1f0798 | `01 Source/계이름 운지(크몽)[작업용]디테일01-14파#솔b.png` |
| front-15 | front | alternate | provisional | 1622×3106 | 3 | 없음 | 174453 | 54331178dc823bf0d95147eb5de5bb68a623f10e9acb6cc870d8cfb88b75a48d | `01 Source/계이름 운지(크몽)[작업용]디테일01-15솔b.png` |
| front-16 | front | canonical | mvp-canonical | 1622×3106 | 3 | 없음 | 174346 | d16f707386a10080b17a06017fa48a31ce6bd301c643e7fd4db10882943b0003 | `01 Source/계이름 운지(크몽)[작업용]디테일01-16파.png` |
| front-17 | front | canonical | mvp-canonical | 1623×3106 | 3 | 없음 | 170681 | 058dd55a913e9d49e2b23a6cf9b054a6f4fcd863dee00a67964328e7535e708c | `01 Source/계이름 운지(크몽)[작업용]디테일01-17미.png` |
| front-18 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 170099 | 2fa952eca0f035ee75e1930a09e7485a8bcb9fd1481d080defc60978c5d462af | `01 Source/계이름 운지(크몽)[작업용]디테일01-18미b.png` |
| front-19 | front | canonical | mvp-canonical | 1623×3106 | 3 | 없음 | 165895 | b772cf0deaf1aca5f92da11ae7c957882b72087c9a7c5de69d728d7683707b42 | `01 Source/계이름 운지(크몽)[작업용]디테일01-19레.png` |
| front-20 | front | canonical | mvp-canonical | 1623×3106 | 3 | 없음 | 160299 | f4666bbd63726b425a821209a5cb629cf2fb45f8c48f3b5ecb823e61fdb4f222 | `01 Source/계이름 운지(크몽)[작업용]디테일01-20도.png` |
| front-21 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 165117 | 4f13d33f4c4c88767e1ec7bf5538d495d7f7ba3366d6093d010eee6b9858eca3 | `01 Source/계이름 운지(크몽)[작업용]디테일01-21레#.png` |
| front-22 | front | alternate | provisional | 1623×3106 | 3 | 없음 | 165800 | 6958c041a61f2147c6fa9fb028008d216eb9ff9bf6d8542fb6dae7c9c81e7f32 | `01 Source/계이름 운지(크몽)[작업용]디테일01-22레b.png` |
| front-23 | front | alternate | provisional | 1622×3106 | 3 | 없음 | 165719 | a77b89436eb24598981539d1f11d7ced236cc35fec71cbd85ee15bbe0de0d888 | `01 Source/계이름 운지(크몽)[작업용]디테일01-23레#미b.png` |
| front-24 | front | canonical | mvp-canonical | 1623×3106 | 3 | 없음 | 180291 | f164407bfde9b32865d1b9be9249f41a841970279f67e89acd933c679e1ad8ef | `01 Source/계이름 운지(크몽)[작업용]디테일01-24시.png` |
| front-25 | front | canonical | mvp-canonical | 1622×3106 | 3 | 없음 | 184467 | 70352111961139ef335521cc0a1906f5c33061e5a260d782593dc954b8731096 | `01 Source/계이름 운지(크몽)[작업용]디테일01-25높은도.png` |
| angle-01 | angle | unmapped-view | provisional | 1054×1754 | 3 | 없음 | 82336 | 36e958932e8896fa460f3486a0bf28e36cd570ef7dc90d395ae2510a61a534c8 | `01 Source/계이름 운지(크몽)[작업용]디테일04-1.png` |
| angle-02 | angle | unmapped-view | provisional | 1054×1754 | 3 | 없음 | 80850 | 30c82b5f731e38445baae21f24bfeb72a9f000d44752ac1d628b84015257252b | `01 Source/계이름 운지(크몽)[작업용]디테일04-2.png` |
| angle-03 | angle | unmapped-view | provisional | 1055×1754 | 3 | 없음 | 82756 | 2e36b4271222f4da16c308685bb27ec2d5dab5dcb3aed22eea20d0ad850667a2 | `01 Source/계이름 운지(크몽)[작업용]디테일04-3.png` |
| angle-04 | angle | unmapped-view | provisional | 1054×1754 | 3 | 없음 | 83976 | a111cc5a82e7e4643c5650b3b799dec7bc0b9b2aa4bcfe9145a7aafef7352211 | `01 Source/계이름 운지(크몽)[작업용]디테일04-4.png` |
| angle-05 | angle | unmapped-view | provisional | 1054×1754 | 3 | 없음 | 80741 | 16a8bd5db9ed00ad29bdbd117d533447dca2a84612bc499405f7ff8709df8455 | `01 Source/계이름 운지(크몽)[작업용]디테일04-5.png` |
| angle-06 | angle | unmapped-view | provisional | 1054×1754 | 3 | 없음 | 81170 | 4b066b0fe7c26a68a5b6d1ad9475275f0af302876bea1561cb0265f11c30761d | `01 Source/계이름 운지(크몽)[작업용]디테일04-6.png` |
| angle-07 | angle | unmapped-view | provisional | 1054×1755 | 3 | 없음 | 75681 | 3418c4b99db895f786d2b2f4b48d3dca7ee28ea3b9d32c1e37528b49dec33979 | `01 Source/계이름 운지(크몽)[작업용]디테일04-7.png` |
| angle-08 | angle | unmapped-view | provisional | 1054×1754 | 3 | 없음 | 78583 | ac46931d6d0ad1c77021f0cd9a428ff361e3b4da96fae433e5a624205f3e5074 | `01 Source/계이름 운지(크몽)[작업용]디테일04-8.png` |
| angle-09 | angle | unmapped-view | provisional | 1055×1754 | 3 | 없음 | 79109 | d58d7c2db4be7a6c93261ae9e6bd851b4aa523d8ff738af4895833c4ccd03e26 | `01 Source/계이름 운지(크몽)[작업용]디테일04-9.png` |
| angle-10 | angle | unmapped-view | provisional | 1055×1754 | 3 | 없음 | 81072 | dc4731724f6186a61ffd18d34c3a08f2a2d2ef39404d1db9a6c08fa620fcbbaa | `01 Source/계이름 운지(크몽)[작업용]디테일04-10.png` |

## 별도 아이콘

아이콘은 포즈 35개에서 제외했다. PNG 메타데이터에는 RGBA 4채널과 알파 채널이 기록되어 있지만 모든 알파 샘플이 255라서 시각적으로는 완전 불투명하다.

| 원본 경로 | 크기 | 채널 | hasAlpha | isOpaque | bytes | SHA-256 |
|---|---:|---:|---|---|---:|---|
| `01 Source/Clariimini(클라리미니) 아이콘.png` | 149×1713 | 4 | true | true | 310513 | cf2de484fe7391f67f332bb273cdc3fd747527aeb756a2ee2640d34c3ff44414 |

PWA 설치 아이콘에는 이 원본 로고를 재가공하지 않고 숫자 1–8 기반의 중립 아이콘을 별도로 생성한다.

## 해석과 사용 제한

- 정면 자세에서 연주자 왼손은 화면 오른쪽 위, 연주자 오른손은 화면 왼쪽 아래에서 들어온다.
- 흰 손가락이 접촉/누름, 회색 손가락이 해제/들림이라는 해석은 현재 **가설**이다. 공식 운지표 및 제작자 확인 전 반음 포즈에 확정 적용하지 않는다.
- `angle-01`부터 `angle-10`은 모두 `pairedPoseId: null`이다. 파일명 숫자로 정면 자세와 자동 연결하지 않는다.
- 특히 `디테일04-7~10`은 같은 번호의 정면 포즈와 손가락 상태가 다르므로 번호 매칭을 금지한다.
- 원본은 RGB 평면 합성 PNG라 관절 레이어가 없다. canonical 최종 자세는 원본 파생 이미지로 보존하고, 실제로 존재하지 않는 손 관절 리그를 주장하지 않는다.

## 재현 방법

`node scripts/audit-assets.mjs`를 다시 실행하면 모든 경로, 크기, 채널, 알파, 바이트 수와 SHA-256을 재검사한다. 포즈가 정확히 35개가 아니거나 canonical 8개가 누락되거나 번호/메타데이터/체크섬 완전성 검증이 실패하면 0이 아닌 종료 코드로 끝난다.
