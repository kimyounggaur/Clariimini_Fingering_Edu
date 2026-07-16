# 로드맵과 보류 범위

## v1에 포함

- C3–C4 자연음 8개 canonical 정면 자세
- 숫자/터치/마우스/키보드 선택
- 중단 가능한 전체 포즈 crossfade와 데이터 기반 SVG 도식
- 다시 보기, 느리게, 확대/전체 보기
- owner-safe 단선율 Web Audio, 기본 무음
- PWA manifest와 오프라인 재방문 캐시

## provisional

- 반음 정면 15개와 대체 솔 2개: 공식 표와 실제 조작 손가락의 추가 실기 확인 전 UI에 노출하지 않는다.
- 사선 10개: 정면과 번호로 연결하지 않는다. 특히 7–10은 같은 번호 정면 자세와 상태가 다르다.
- Express Low/High와 PRO 운지: 기본 Mini 자연음 범위를 통과한 뒤 별도 데이터 집합으로 추가한다.
- 손가락 국소 mask: pose+finger별 source/target mask가 seam·halo·유령상 검수를 통과한 pair만 활성화한다.

## 외부 근거의 남은 제약

`02 Source`의 SVG/HTML은 base64 PNG 래퍼이며, 생성기가 기대하는 원본 매뉴얼 PDF는 현재 자료 묶음에 없다. 현재 Mini 기본표는 PDF 렌더 결과로 교차 확인했지만, 해당 생성 파이프라인의 완전 재현은 원본 매뉴얼이 확보된 뒤 수행한다.
