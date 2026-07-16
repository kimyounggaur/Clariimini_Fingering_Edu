# 클라리미니 운지 배우기

숫자 1–8을 누르면 C3부터 C4까지의 정확한 클라리미니 운지 자세가 바뀌고, 달라진 손가락을 SVG 운지 도식과 한국어 문장으로 함께 설명하는 모바일 우선 학습 앱입니다.

## 준비

- Node.js 22.13 이상
- 앱 폴더의 상위 경로에 원본 `01 Source/` 폴더가 있어야 자산을 재생성할 수 있습니다.

```bash
npm install
npm run assets:audit
npm run assets:prepare
npm run dev
```

자산 스크립트는 `01 Source`를 읽기만 하며 이름 변경, 이동, 덮어쓰기, 리사이즈를 하지 않습니다. 모든 파생 파일은 `public/generated/` 아래에 생성됩니다.

## 주요 명령

```bash
npm run dev          # 개발 화면
npm run build        # 프로덕션 빌드
npm run typecheck    # TypeScript 검사
npm run lint         # 코드 품질 검사
npm run test:unit    # 단위·컴포넌트 테스트
npm test             # 테스트 + 빌드 + 서버 렌더 검사
npm run verify       # 자산 audit를 포함한 전체 검증
```

## 기본 8음

| 숫자 | 음 | canonical 원본 |
|---:|---|---|
| 1 | 도 C3 | `디테일01-20도.png` |
| 2 | 레 D3 | `디테일01-19레.png` |
| 3 | 미 E3 | `디테일01-17미.png` |
| 4 | 파 F3 | `디테일01-16파.png` |
| 5 | 솔 G3 | `디테일01-11솔.png` |
| 6 | 라 A3 | `디테일01-6라.png` |
| 7 | 시 B3 | `디테일01-24시.png` |
| 8 | 높은 도 C4 | `디테일01-25높은도.png` |

## 입력과 보기

- 터치·마우스·스크린리더의 의미 선택은 native `click` 한 경로로 처리합니다.
- 숫자 키 1–8로 선택하고, 화살표/Home/End로 라디오 버튼 사이를 이동할 수 있습니다.
- 포인터·키 입력의 소리는 마지막 입력이 소유하는 단선율입니다. 기본은 무음이며 사용자의 설정만 기기에 기억합니다.
- 전체 포즈는 240ms crossfade, 느리게는 720ms입니다. 감소된 모션 환경에서는 즉시 교체합니다.
- `전체 보기`는 정렬된 1625×3106 전체 프레임, 기본 `양손 확대`는 공통 `focusRect`를 사용합니다.

## 자산과 QA

- [원본 자산 audit](docs/SOURCE_ASSET_AUDIT.md)
- [공식 표 교차검증](docs/CROSSCHECK_NOTES.md)
- [모션 명세](docs/MOTION_SPEC.md)
- [시각 QA](docs/VISUAL_QA.md)
- [앱 브라우저·접근성·오프라인 QA](docs/APP_QA.md)
- [보류 범위와 로드맵](docs/ROADMAP.md)

Hero는 불투명 평면 PNG의 한계를 숨기지 않고 정렬된 전체 포즈를 중단 가능한 canvas crossfade로 합성합니다. 손가락별 국소 mask는 아직 검증된 pair가 없으므로 비활성화했으며, 정확한 누름/뗌 방향은 동일 운지 데이터로 렌더링한 SVG 도식이 보완합니다.

## PWA

manifest와 service worker를 포함합니다. 첫 설치 뒤 앱 셸과 8음의 640/960/1280 파생 포즈를 캐시해 오프라인 재방문에서도 기본 운지 학습이 동작합니다. 새 service worker는 사용 중인 화면을 강제로 새로고침하지 않습니다.

## 범위

반음, 대체 솔, 사선 포즈, Express/PRO, 퀴즈, 멜로디, 녹음, MIDI, 계정과 서버 저장은 v1 사용자 화면에 포함하지 않습니다. 검증되지 않은 자료는 manifest에 `provisional` 또는 `unmapped-view`로 보존합니다.
