# Source cross-check notes

검증일: 2026-07-16
범위: 두 보조 개발서, `01 Source`의 v1 canonical 8개 PNG, `02 Source(SVG&PDF&HTML)` 전체

## 결론

- Clarii mini 공식 차트의 `Saxophone fingering (default)` 기본표와 마스터 명세의 C3-C4 자연음 8개 운지 비트는 8/8 일치한다.
- `01 Source`의 canonical PNG 8개도 흰 손가락=누름, 회색 손가락=뗌으로 읽으면 같은 순차 패턴을 8/8 재현한다. 기본 8음에서는 픽셀 자료와 공식 차트 사이에 확인된 충돌이 없다.
- 공식 차트는 음명과 Hold/Release만 제공하고 MIDI 번호나 Hz를 싣지 않는다. 명세의 주파수는 차트가 직접 증명하는 값이 아니라 A4=440 Hz, 12-TET 공식으로 MIDI 값을 계산했을 때 소수 둘째 자리까지 모두 일치하는 파생 검증값이다.
- 숫자 1-8과 한국어 계이름의 연결은 앱의 교육용 제품 매핑이다. 공식 차트에는 숫자 버튼 매핑이 없다.

## `02 Source(SVG&PDF&HTML)` 인벤토리

| 경로 | 형식 | 크기(bytes) | 확인 내용 |
|---|---:|---:|---|
| `output/fingering-charts/clarii-mini-fingering-chart.html` | HTML | 863,799 | Base64 PNG `<img>` 2개, script 0, ARIA 속성 0 |
| `output/fingering-charts/clarii-mini-fingering-chart.svg` | SVG | 862,290 | Base64 PNG `<image>` 2개, script 0, ARIA 속성 0 |
| `output/fingering-charts/clarii-pro-c20-fingering-chart.html` | HTML | 3,733,328 | Base64 PNG `<img>` 4개, script 0, ARIA 속성 0 |
| `output/fingering-charts/clarii-pro-c20-fingering-chart.svg` | SVG | 3,731,719 | Base64 PNG `<image>` 4개, script 0, ARIA 속성 0 |
| `output/pdf/clarii-mini-fingering-chart.pdf` | PDF 1.6 | 826,391 | 2쪽, 매뉴얼 PDF p.25와 p.26 왼쪽 절반 |
| `output/pdf/clarii-pro-c20-fingering-chart.pdf` | PDF 1.7 | 2,881,549 | 4쪽, PRO 매뉴얼 PDF p.34-37 |
| `scripts/build_fingering_charts.py` | Python | 10,382 | 300 dpi 렌더, PNG를 SVG/HTML에 삽입, cropped PDF 생성 |

Mini SVG/HTML은 벡터 운지 DOM이 아니라 고해상도 매뉴얼 이미지 래퍼다. 앱 런타임 리그나 interactive SVG로 재사용하지 않고, PDF와 함께 시각 검증 자료로만 취급한다. PRO 결과물은 별도 기기 자료이며 Mini 데이터나 번들에 섞지 않는다.

## 기본 8음 대조

비트 순서: `L1 L2 L3 | SHARP FLAT | R1 R2 R3 R4`. `1`은 Hold/누름, `0`은 Release/뗌이다.

| 버튼 | 음 | 공식 차트와 명세의 일치 비트 | MIDI | 명세 Hz | 12-TET 계산 | canonical PNG |
|---:|---|---|---:|---:|---:|---|
| 1 | C3 도 | `111|00|1111` | 48 | 130.81 | 130.81 | `계이름 운지(크몽)[작업용]디테일01-20도.png` |
| 2 | D3 레 | `111|00|1110` | 50 | 146.83 | 146.83 | `계이름 운지(크몽)[작업용]디테일01-19레.png` |
| 3 | E3 미 | `111|00|1100` | 52 | 164.81 | 164.81 | `계이름 운지(크몽)[작업용]디테일01-17미.png` |
| 4 | F3 파 | `111|00|1000` | 53 | 174.61 | 174.61 | `계이름 운지(크몽)[작업용]디테일01-16파.png` |
| 5 | G3 솔 | `111|00|0000` | 55 | 196.00 | 196.00 | `계이름 운지(크몽)[작업용]디테일01-11솔.png` |
| 6 | A3 라 | `110|00|0000` | 57 | 220.00 | 220.00 | `계이름 운지(크몽)[작업용]디테일01-6라.png` |
| 7 | B3 시 | `100|00|0000` | 59 | 246.94 | 246.94 | `계이름 운지(크몽)[작업용]디테일01-24시.png` |
| 8 | C4 높은 도 | `010|00|0000` | 60 | 261.63 | 261.63 | `계이름 운지(크몽)[작업용]디테일01-25높은도.png` |

모든 canonical 경로가 현재 존재한다. 공식 차트의 채운 원=Hold, 빈 원=Release 범례와 두 개발서의 8개 표도 위 값에 일치한다.

## 충돌 및 채택 판정

1. 기본표의 C4는 `L2` 단독(`010|00|0000`)이다. 같은 PDF의 Express High 표에는 C4 대체 운지 5개가 따로 있다. 이는 모순이 아니라 별도 express 범위이므로 v1 canonical을 덮어쓰지 않는다.
2. Fable5Ultra 문서의 기본 `재생 옥타브 +1`/`freq * 2` 제안은 마스터 명세와 충돌한다. 앱 데이터와 기본 재생은 표의 C3-C4 Hz를 그대로 사용한다.
3. GPT56Ultra 문서의 `모두 떼기`/초기 rest 제안은 마스터의 초기 C3 정책과 충돌한다. v1 초기 화면은 C3이며 임의의 전부-open hero pose를 만들지 않는다.
4. 반음 보조키를 어느 실제 손가락이 누르는지는 차트가 말하지 않는다. 왼손 소지 binding은 `provisional`이며 실제 기기/연주자 확인 전 확정하지 않는다.
5. 차트 생성 스크립트가 요구하는 다음 입력 매뉴얼 2개는 현재 `02 Source(SVG&PDF&HTML)/01 Source/`에 없다.
   - `Clarii_mini_User_s_Manual_EN.V2.2.pdf`
   - `Clarii_PRO_C20_User_s_Manual_EN_V3.1.pdf`
   따라서 결과물 검토는 가능하지만 현 상태에서 생성 파이프라인의 완전 재실행은 불가능하다.

## `ROADMAP.md`에 옮길 provisional 항목

- 반음 5음과 모든 alternative fingering: 데이터 후보로만 보존하고 v1 UI에서 숨김. 보조키 담당 손가락과 rocker 동작을 실기 검수한 뒤 승격한다.
- Express Low(E2-C#3), Express High(C4-G4): 기본표와 별도 note-set으로 유지하고, 특히 중복 C4 id/canonical 선택 규칙을 명시한 뒤 구현한다.
- PRO C20: 별도 `deviceProfile` 프로젝트로만 검토한다. Mini 키 ID/자산/테스트에 포함하지 않는다.
- `01 Source`의 non-canonical 정면 17개와 사선 10개: 파일 번호로 자동 pairing하지 않고 모두 `provisional`로 유지한다.
- 공식 입력 매뉴얼 PDF 2개의 합법적 보관 위치 또는 재취득 절차를 마련하고, 생성 스크립트가 깨끗한 checkout에서 재현되는지 확인한다.
- 주파수의 provenance를 `chart-confirmed`가 아니라 `midi-derived-a4-440`으로 기록한다. 공식 자료에서 Hz가 추가 확인될 때만 출처 상태를 올린다.
