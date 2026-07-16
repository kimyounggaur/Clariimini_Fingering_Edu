# Express High 운지 근거와 variant 결정

## 근거 범위

Express High는 Mini 공식 운지표가 근거를 제공하는 C4–G4만 사용하며, 교육 화면에서는 정확히 한 옥타브 올린 C5–G5로 표시한다.

근거 파일:

- `02 Source(SVG&PDF&HTML)/output/fingering-charts/clarii-mini-fingering-chart.svg`
- `02 Source(SVG&PDF&HTML)/output/fingering-charts/clarii-mini-fingering-chart.html`
- `02 Source(SVG&PDF&HTML)/output/pdf/clarii-mini-fingering-chart.pdf`

PRO C20 자료는 Mini 데이터에 섞지 않는다. A5, B5, C6과 Shift+6~8은 근거 범위 밖이므로 만들지 않는다.

## 포즈 근거

`01 Source`에는 C5–G5 Express High에 대응하는 별도의 검증된 정면 사진이 없다. 따라서 20개 운지는 모두 `poseAvailability: "diagram-only"`, `poseId: null`, `sourceAssetId: null`로 시작한다. 낮은 음 사진 재사용, AI 손 이미지 생성, 사진이 없는 상태를 오류로 표시하는 처리는 금지한다.

Hero는 Mini 세로 악기와 9개 접점을 표현하는 확대 SVG 운지 애니메이션을 사용하고 “공식 운지표 기반 도식”임을 표시한다.

## variant 순서 결정

원문은 허용 왼손 조합을 `없음(000)`, `L3(001)`, `L2(010)`, `L1(100)`, `L2+L3(011)` 순으로 제시하지만 비대표 variant의 v번호를 별도로 명명하지 않는다. 재현 가능한 단일 순서를 만들기 위해 이 나열 순서를 v1부터 적용한다.

- C5, D5, E5: 다섯 조합을 그대로 v1~v5에 배정
- F5: 허용되지 않는 L1을 제거하고 `000, 001, 010, 011`을 v1~v4에 배정
- G5: L3 단독 `001`을 v1에 배정
- v1은 화면 기본값이며 같은 Pitch의 variant 전환은 MIDI·Hz를 바꾸지 않는다.

이 순서는 사진 포즈 판독 결과가 아니라 공식 허용 조합을 안정적으로 식별하기 위한 데이터 결정이다.

## 전체 20개 운지

| FingeringId | 화면/원본 | variant 설명 | 운지 | MIDI/Hz | 기본값 |
|---|---|---|---|---|---|
| `high-c5-express-v1` | C5 / C4 Express | 왼손 없음 | `000\|00\|1111` | 72 / 523.25 | 예 |
| `high-c5-express-v2` | C5 / C4 Express | L3 | `001\|00\|1111` | 72 / 523.25 | 아니오 |
| `high-c5-express-v3` | C5 / C4 Express | L2 | `010\|00\|1111` | 72 / 523.25 | 아니오 |
| `high-c5-express-v4` | C5 / C4 Express | L1 | `100\|00\|1111` | 72 / 523.25 | 아니오 |
| `high-c5-express-v5` | C5 / C4 Express | L2+L3 | `011\|00\|1111` | 72 / 523.25 | 아니오 |
| `high-d5-express-v1` | D5 / D4 Express | 왼손 없음 | `000\|00\|1110` | 74 / 587.33 | 예 |
| `high-d5-express-v2` | D5 / D4 Express | L3 | `001\|00\|1110` | 74 / 587.33 | 아니오 |
| `high-d5-express-v3` | D5 / D4 Express | L2 | `010\|00\|1110` | 74 / 587.33 | 아니오 |
| `high-d5-express-v4` | D5 / D4 Express | L1 | `100\|00\|1110` | 74 / 587.33 | 아니오 |
| `high-d5-express-v5` | D5 / D4 Express | L2+L3 | `011\|00\|1110` | 74 / 587.33 | 아니오 |
| `high-e5-express-v1` | E5 / E4 Express | 왼손 없음 | `000\|00\|1100` | 76 / 659.25 | 예 |
| `high-e5-express-v2` | E5 / E4 Express | L3 | `001\|00\|1100` | 76 / 659.25 | 아니오 |
| `high-e5-express-v3` | E5 / E4 Express | L2 | `010\|00\|1100` | 76 / 659.25 | 아니오 |
| `high-e5-express-v4` | E5 / E4 Express | L1 | `100\|00\|1100` | 76 / 659.25 | 아니오 |
| `high-e5-express-v5` | E5 / E4 Express | L2+L3 | `011\|00\|1100` | 76 / 659.25 | 아니오 |
| `high-f5-express-v1` | F5 / F4 Express | 왼손 없음 | `000\|00\|1000` | 77 / 698.46 | 예 |
| `high-f5-express-v2` | F5 / F4 Express | L3 | `001\|00\|1000` | 77 / 698.46 | 아니오 |
| `high-f5-express-v3` | F5 / F4 Express | L2 | `010\|00\|1000` | 77 / 698.46 | 아니오 |
| `high-f5-express-v4` | F5 / F4 Express | L2+L3 | `011\|00\|1000` | 77 / 698.46 | 아니오 |
| `high-g5-express-v1` | G5 / G4 Express | L3 | `001\|00\|0000` | 79 / 783.99 | 예 |

## 검증 기준

- 정확히 20개의 고유 `FingeringId`가 존재해야 한다.
- C5/D5/E5는 각 5개, F5는 4개, G5는 1개여야 한다.
- 같은 Pitch의 모든 variant는 동일 MIDI·Hz를 공유한다.
- Ctrl+8 `low-c5-default`와 Shift+1 `high-c5-express-v1`은 같은 C5/523.25Hz지만 서로 다른 접점이다.
- Shift+1~5만 대표 운지를 선택하고 Shift+6~8은 무시한다.
- 모든 고음 variant는 사진 decode 없이 diagram-only Hero에서 표시되어야 한다.
