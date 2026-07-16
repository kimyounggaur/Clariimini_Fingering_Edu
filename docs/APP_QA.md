# 앱 브라우저 QA

검증일: 2026-07-16
대상: `npm run build` 결과를 Cloudflare Worker 로컬 프로덕션 서버로 실행한 화면

## 판정

**v1 코어와 구현된 enhancement를 승인한다.** 8개 음의 카드, Hero canvas, SVG 도식이 같은 음으로 전환됐고, 프로덕션 오프라인 재방문에서도 8개 음을 모두 선택할 수 있었다. 브라우저 콘솔의 error/warn과 unhandled rejection은 0건이었다.

## 반응형 화면

| viewport | 가로 스크롤 | app 폭 | Hero 폭 | 판정 |
|---:|---:|---:|---:|---|
| 320×568 | 없음 | 320px | 300px | 통과 |
| 360×640 | 없음 | 345px | 325px | 통과 |
| 390×844 | 없음 | 375px | 349px | 통과 |
| 430×932 | 없음 | 415px | 389px | 통과 |
| 844×390 landscape | 없음 | 829px | 456px | 통과 |

320×568에서 숫자 버튼은 모두 69×58px, 간격은 8px였다. 하단 패널의 기본 bottom padding은 12px이고 `env(safe-area-inset-bottom)`을 더한다. 텍스트만 200%로 키운 320×568 시뮬레이션에서도 가로 넘침 없이 숫자 패드를 선택해 C3 Hero·카드·SVG를 함께 갱신했다.

![320px, 200% 텍스트 확대](../audit/text-zoom-200-320x568.jpg)

## 입력·모션

- 화면 버튼 1–8을 실제 브라우저에서 순차 선택: 8개 모두 해당 음의 canvas 종착 프레임과 figcaption 확인.
- 물리 숫자 키 1–8: 선택 상태와 현재 음이 함께 갱신됨.
- 빠른 `1 → 8 → 3`: 최종 카드, SVG, Hero, aria-live가 모두 미(E3).
- 로빙 포커스: 8번에서 `ArrowLeft`는 7번, 이어 `Home`은 1번으로 선택과 포커스를 함께 이동.
- 다시 보기, 느리게/보통 속도, 확대/전체 보기, 소리 켬/끔: 실제 브라우저에서 상태와 라벨을 확인.
- `prefers-reduced-motion: reduce`: media query가 활성화되고 CSS transition은 0.01ms, 선택 음은 즉시 같은 데이터로 교체됨.
- pointer cancel과 오래된 pointer owner 정리: 컴포넌트/오디오 단위 테스트로 검증.

## 접근성

- 초기 화면 axe-core 검사: serious/critical 위반 0건. jsdom에서 계산할 수 없는 `color-contrast` 규칙만 자동 검사에서 제외했다.
- 실제 CSS 토큰 대비: 본문/카드 16.53:1, 보조문구/카드 5.27:1, accent/soft 6.53:1, 8개 음 버튼은 7.60:1–12.17:1.
- radiogroup, 8개 radio, 고정 accessible name, `aria-checked`, polite live region, 키보드 포커스 ring을 브라우저 접근성 트리에서 확인했다.
- 색 외에 굵은 외곽선과 점 표식으로 선택 상태를 중복 표현한다.

## 프로덕션·PWA

- build 산출물의 JavaScript, CSS, canonical pose 응답을 Worker assets binding에서 확인했다.
- service worker: `activated`, 현재 페이지 `controller: true`.
- 네트워크를 완전히 끈 뒤 새로고침: 앱 셸과 8개 버튼 렌더링 성공.
- 오프라인 상태에서 1–8 순차 선택: 8개 모두 `canvasReady: true`, 선택 radio와 figcaption이 정확히 일치.
- 새 service worker가 현재 화면을 강제 새로고침하지 않는다.

개발 서버의 HMR 모듈은 오프라인 합격 대상으로 삼지 않았다. 오프라인 판정은 설계서대로 빌드 후 Worker 프로덕션 서버에서 수행했다.

## 8개 실제 화면 증거

- [1 도 C3](../audit/ui-canonical/01-C3.jpg)
- [2 레 D3](../audit/ui-canonical/02-D3.jpg)
- [3 미 E3](../audit/ui-canonical/03-E3.jpg)
- [4 파 F3](../audit/ui-canonical/04-F3.jpg)
- [5 솔 G3](../audit/ui-canonical/05-G3.jpg)
- [6 라 A3](../audit/ui-canonical/06-A3.jpg)
- [7 시 B3](../audit/ui-canonical/07-B3.jpg)
- [8 높은 도 C4](../audit/ui-canonical/08-C4.jpg)
- [프로덕션 390×844 대표 화면](../audit/production-390x844.jpg)
