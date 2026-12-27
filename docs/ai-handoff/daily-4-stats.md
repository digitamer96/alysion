# 3일마다 09:13 (KST) — 방문 통계

> Claude 예약 작업 "홍보 현황판 사이트 통계 매일 갱신"을 옮긴 것입니다(2026-12-18). AI 판단이 필요 없는 기계적 작업이라 GitHub Actions로 충분합니다. 2026-12-27부터 매달 3·6·9…30일에 돕니다. 매번 12/01부터 전체 기간을 다시 받으므로 빠지는 날은 없습니다.

- 운영자가 2026-12-01에 GoatCounter 공개 대시보드(https://digitamer96.goatcounter.com) 위젯 데이터 읽기를 허락했습니다.
- 실행: `python3 src/stats/gc-fetch.py [시작일] [종료일] > stats.json` (기본 2026-12-01 ~ 오늘 KST). 실패하면 30초 뒤 한 번만 재시도.
- 결과 JSON: `{start,end,fetched,total,pages[{path,label,count}],referrers[{name,count}],locations[{name,count}],days}`.
- Claude 쪽은 이 JSON을 claude.ai "홍보 현황판" 아티팩트(https://claude.ai/artifact/3vG5QFWmanHESZGPk8gv6e)의 db 문서 `stats/site` 에 넣습니다 — **Claude 전용**. 다른 AI는 GoatCounter 대시보드를 직접 보거나, Actions로 `stats.json` 을 저장소(예: `stats/` 폴더)에 갱신 날마다 커밋하면 됩니다.
- 파서 주의: 1,000 넘는 숫자는 공백 구분("1 097"). 위젯은 `daily=false&total=N&offset=0` 매개변수가 있어야 유입·국가 행이 나옵니다.
