# 클라리미니 운지 배우기

가온 도 C4부터 높은 솔 G5까지의 자연음과 반음을 사진 포즈 또는 공식 운지표 기반 벡터 도식으로 익히는 모바일 우선 학습 앱입니다. 화면 표기는 교육용 C4 기준으로 한 옥타브 올렸지만, 원본 차트의 음명과 자산 근거는 별도로 보존합니다.

## 실행과 검증

- Node.js 22.13 이상
- 자산을 다시 감사하거나 생성하려면 앱 상위 경로에 원본 `01 Source/`가 있어야 합니다.

```bash
npm install
npm run dev
npm run verify
```

주요 명령:

```bash
npm run assets:audit  # 원본 35개 포즈와 SHA-256 확인
npm run typecheck     # TypeScript 검사
npm run lint          # 코드 품질 검사
npm run test:unit     # 단위·컴포넌트 테스트
npm run build         # Vinext 프로덕션 빌드
npx next build        # Vercel과 같은 Next.js 빌드
npm run verify        # 자산·타입·린트·테스트·빌드 전체 검증
```

원본 파일은 읽기만 하며 이동, 이름 변경, 덮어쓰기, 삭제하지 않습니다. 파생 자산은 `public/generated/`에만 둡니다.

## 분류와 단축키

| 분류 | 단축키 | 화면 음역 |
|---|---|---|
| 낮은 계이름 | `Ctrl+1`~`Ctrl+8` | C4, D4, E4, F4, G4, A4, B4, C5 |
| 높은 계이름 | `Shift+1`~`Shift+5` | C5, D5, E5, F5, G5 |
| 반음 | `Alt+1`~`Alt+5` | C♯4/D♭4, D♯4/E♭4, F♯4/G♭4, G♯4/A♭4, A♯4/B♭4 |

기존 숫자 `1`~`8`은 낮은 계이름의 호환 별칭입니다. Shift/Alt 조합은 `event.key`가 아니라 물리 키 위치인 `event.code`로 해석합니다. 복합 modifier, Meta, AltGraph, IME 조합, 자동 반복, 입력란 내부 단축키는 무시합니다.

Chrome·Edge 일반 탭에서는 `Ctrl+1`~`Ctrl+8`이 브라우저 탭 전환에 예약되어 앱까지 전달되지 않을 수 있습니다. 세 분류 탭과 모든 음·대체 운지에 화면 버튼을 제공하므로 터치나 클릭만으로 전체 기능을 사용할 수 있습니다.

## 음높이와 운지 모델

- 17개 `PitchId`와 43개 `FingeringId`를 분리합니다.
- 낮은 자연음 8개, Express High 자유 운지 20개, 반음 대체 운지 15개를 보존합니다.
- `Ctrl+8`과 `Shift+1`은 둘 다 C5·523.25Hz지만 서로 다른 운지입니다.
- 같은 음높이의 variant를 바꿀 때 MIDI·주파수는 유지됩니다.
- 원본 `sourcePitch`와 화면 `displayPitch`를 분리하고, MIDI와 합성 주파수는 화면 표기를 따릅니다.

## 사진과 벡터 도식

- 낮은 C4–C5 자연음은 검증된 기존 canonical 사진 8장을 사용합니다.
- 높은 C5–G5에는 검증된 정면 사진이 없어 공식 Express High 비트를 확대 벡터 무대로 표시합니다.
- 반음 후보 사진 15장은 실기 검증 기록이 없어 모두 `provisional`입니다. 사진명만으로 variant를 확정하지 않으며 현재 UI는 정확한 9접점 벡터 도식을 사용합니다.
- 반음의 `SHARP`와 `FLAT`은 중앙 양방향 rocker의 두 논리 상태이며 동시에 눌리지 않습니다.

소리는 기본 무음입니다. 사용자가 소리를 켠 뒤 포인터나 키보드를 누를 때만 Web Audio가 시작됩니다. 창 blur, 탭 숨김, 입력 취소, 컴포넌트 해제 시 지속음을 정리합니다.

## PWA와 성능

첫 화면은 low C4 사진만 우선 로드하고, 인접 자연음은 idle 시 준비합니다. 고음·반음 도식은 별도 bitmap decode가 필요 없습니다. 서비스 워커는 새 버전의 HTML과 핵심 C4 사진만 선캐시하고, 이후 본 포즈는 제한된 runtime cache에 저장합니다.

## 근거와 QA 문서

- [원본 자산 감사](docs/SOURCE_ASSET_AUDIT.md)
- [C4–C5 표기 이관](docs/PITCH_MIGRATION_C4_C5.md)
- [반음 사진 후보 감사](docs/CHROMATIC_POSE_AUDIT.md)
- [Express High 20개 운지 근거](docs/EXPRESS_HIGH_EVIDENCE.md)
- [확장 구현 QA](docs/EXPANSION_QA.md)
- [모션 명세](docs/MOTION_SPEC.md)
- [시각 QA](docs/VISUAL_QA.md)

반음 사진의 제작자·연주자 확인 전에는 `verified-photo`로 승격하지 않습니다. 이 제한은 기능 누락이 아니라 근거를 정직하게 보존하기 위한 정상 렌더링 정책입니다.
