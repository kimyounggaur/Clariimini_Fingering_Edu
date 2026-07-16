# C4–C5 운지 확장 QA 기록

## 문서 상태

이 문서는 확장 구현 전 기준선과 이후 단계의 검증 상태를 분리해 기록한다. 아래 기준선은 2026-07-16 작업 시작 시 알려진 깨끗한 결과이며, 확장 구현·브라우저·배포 검증 결과로 오인하지 않는다.

## 기준선 결과

| 항목 | 결과 | 상세 |
|---|---|---|
| 원본 자산 감사 | 통과 | 포즈 35개: 정면 25 + 사선 10; 별도 아이콘 제외 |
| manifest 완전성 | 통과 | 35개 포즈가 정확히 한 번씩 존재 |
| 형식·중복 감사 | 통과 | 모든 포즈 유효, SHA-256 중복 없음 |
| 기존 verify | 통과 | 기존 테스트 27개 + rendered HTML 테스트 3개 통과 |
| 프로덕션 빌드 | 통과 | 기존 기준선 build 성공 |

자산 상세 근거는 `docs/SOURCE_ASSET_AUDIT.md`와 `audit/source-assets.json`에 있다.

## 문서 감사 결과

- [x] C3/C4 원본 음명과 C4/C5 화면 음명 분리 정책 기록
- [x] 반음 후보 15개를 `2+3+3+3+4`로 그룹화
- [x] 실기 검증 근거 부재 확인
- [x] 반음 `verified-photo` 0개, 15개 모두 provisional/diagram-only로 기록
- [x] Express High 20개 variant와 결정론적 variant 순서 기록
- [x] 고음 검증 사진 부재와 diagram-only 정책 기록
- [x] 기존 문서와 `01 Source` 보존

## 확장 구현 자동 검증 — 통과

- [x] 43개 Fingering과 17개 Pitch 데이터 테스트
- [x] low 8, high 20, chromatic 15 비트 테스트
- [x] sourcePitch→displayPitch +12 semitone 테스트
- [x] shortcut, reducer, component, 접근성 테스트
- [x] lint, typecheck, 전체 테스트, 프로덕션 빌드 재실행
- [x] 서비스 워커·오프라인 회귀 테스트

2026-07-16 최종 실행 결과:

| 게이트 | 결과 |
|---|---|
| 자산 감사 | 35 poses, canonical 8, SHA-256 중복 0, 생성물 변경 0 |
| Vitest | 10 files / 50 tests 통과 |
| rendered·PWA | 5 tests 통과(HTML 3 + cache partition/eviction 2) |
| 접근성 | 초기 화면 axe serious/critical 0 |
| Vinext build | 통과 |
| Next 16.2.6 Turbopack production build | 통과 |
| lint / typecheck / diff whitespace | 통과 |

추가 회귀 테스트는 느린 이전 사진 decode가 최신 포즈를 덮는 경우, 이전 키·포인터 해제가 최신 소리를 빼앗는 경우, runtime pose 정리가 core 오프라인 자산을 삭제하는 경우를 각각 재현한다.

상태: **PASS**

## 실제 브라우저·시각 QA — 통과

- [x] 320×568, 390×844, 768×1024, 1440×900
- [x] 200% 확대 등가 유효 화면(1440×900 → 720×450)과 prefers-reduced-motion
- [x] 일반 숫자 1~8, Shift+1~5, Alt+1~5
- [x] Ctrl+8 C5와 Shift+1 C5의 같은 음높이·다른 운지 비교
- [x] 반음 15 variant와 고음 20 variant 전부 선택
- [x] 빠른 혼합 입력 54회와 로딩 중 재선택
- [x] 포인터 cancel/lostcapture, hidden/blur 지속음 정리
- [x] Chrome/Edge 일반 탭의 Ctrl 예약키 제약 확인·안내
- [x] 서비스워커 제어 상태와 오프라인 앱 셸/C4 재방문
- [x] 정상 네트워크의 새 브라우저 탭에서 콘솔 error 0, HTTP 4xx/5xx resource 0

세부 결과:

- 320px에서 high/chromatic은 3+2 grid이며 샤프·플랫 계이름과 scientific pitch의 `scrollWidth === clientWidth`를 확인했다.
- 네 화면 폭 모두 문서와 조작 요소의 가로 넘침이 0이었다.
- reduced-motion 에뮬레이션에서 media query가 활성화되고 animation/transition이 `0.01ms`로 축소됐다.
- 고음 화면 variant 수는 `5+5+5+4+1=20`, 반음은 `2+3+3+3+4=15`로 실제 버튼을 순회했다.
- 일반 브라우저 탭이 Ctrl+숫자를 예약해 페이지로 전달하지 않는 현상은 명세대로 재현됐다. resolver 합성 이벤트 테스트와 low 화면 버튼 8개를 통과했으며, 지원을 과장하지 않는다.
- 설치형 독립 창 자체는 현재 자동화 환경에서 실행하지 못했지만 manifest, service worker 등록·controller, core/runtime cache 분리, 오프라인 재방문을 확인했다.
- production에서 네트워크를 강제로 끈 뒤 새로고침해도 앱 제목, C4 현재 카드, 사진·도식 앱 셸이 캐시에서 다시 표시됐고 콘솔 error는 0이었다.

상태: **PASS**

## GitHub·Vercel 배포 검증 — 통과

- [x] 의도한 확장 파일만 커밋
- [x] GitHub `main` push
- [x] 연결된 Vercel 자동 배포 완료
- [x] Production HTTP 200
- [x] Production에서 세 분류와 대표 키보드·터치 흐름 확인
- [x] 배포 커밋 SHA와 Production URL 기록

| 항목 | 결과 |
|---|---|
| 구현 커밋 | `ca1eda020de5171f73423bd97b68922b49faf3f5` |
| GitHub | `kimyounggaur/Clariimini_Fingering_Edu`의 `main`에 push |
| Vercel deployment | `dpl_HBXcCQWPsJhrqZmV8hk8g9xpWLyV` |
| Git 연동 대조 | source `github`, ref `main`, SHA가 구현 커밋과 정확히 일치 |
| 상태 | `READY`, `PROMOTED`, production |
| 고유 URL | `https://clarimini-fingering-1724tv96u-kimyounggaurs-projects.vercel.app` |
| Production URL | `https://clarimini-fingering-edu.vercel.app` |
| HTTP | `200` |
| Production 브라우저 | 390×844, 낮은 사진·높은 도식·반음 도식, Shift/Alt/plain 및 터치 전환 통과 |
| 오류·자산 | console error 0, 로드 resource 18개 중 HTTP 4xx/5xx 0 |
| PWA offline | controller 활성, core/runtime 두 cache 확인, 강제 offline 새로고침 통과 |

상태: **PASS**
