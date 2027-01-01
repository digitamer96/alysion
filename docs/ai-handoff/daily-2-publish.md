# 3일마다 08:27 (KST) — 공개 사이트 반영 (번역 → 빌드 → 배포)

> Claude 예약 작업 "알리시온 공개 사이트 매일 반영 (GitHub Pages)"을 저장소 기준으로 옮긴 것입니다(2026-12-18). 2026-12-27부터 매달 3·6·9…30일에 돕니다.
> Claude 쪽은 공유 폴더에서 빌드한 뒤 저장소를 통째로 맞추지만, 다른 AI는 **저장소 안에서** 아래대로 하면 결과가 같습니다.

## 순서 (다른 AI)
1. `git pull`. `src/board/meta.json` 의 `updated` 가 오늘(KST)인지 확인. 아니면 진행하되 요약에 "원본이 오늘 갱신되지 않음".
2. `sh src/build-site.sh`
   - "번역 없음 N건"으로 멈추면 `src/public/i18n/_missing.txt` 를 보고 새 한국어 문구의 영어·일본어 번역을 i18n 사전에 기존 형식대로 추가 → 다시 빌드. "번역 누락 없음"이 나올 때까지 반복.
     - 덱 문구 `i18n/decks/`, 메타·패치·과금 `meta.tr.json`, 용어 `glossary.tr.json`, 화면 `ui-template.tr.json`, 대전 연습 `i18n/sim/*.json`, 카드 영어명 `cardnames-en.json`, 대체 카드 `swapnames.json`.
     - 형식: 한 줄에 `"키": ["영어", "일본어"]` (순서 주의).
     - 디지몬·카드 이름은 지역 공식명. 지어내지 않음. 오타·띄어쓰기·괄호 짝을 두 번 검수.
   - 빌드가 'AI 대전 승률 숨김'이라고 알리면 그 덱의 본 레시피가 바뀐 것이다. `matrix.js` 로 승률을 다시 계산한다(`build-tips.md` 마지막 절).
   - 자세한 요령: `build-tips.md`.
   - **올리기 전 검수**: `qa-checklist.md` 의 A(갱신 날 5분)를 한다. 실패가 있으면 고친 뒤 올린다.
3. `git status` 에 변경이 있을 때만 작성자 `digitamer96 <363517865+digitamer96@users.noreply.github.com>` 로 "Daily update YYYY-MM-DD" 커밋 → `git push origin main` (네트워크 오류 시 최대 4번 재시도). 변경 없으면 커밋 안 함.
4. 1~2분 뒤 `gh api "repos/digitamer96/alysion/actions/runs?per_page=1"` 로 "pages build and deployment" 가 success 인지 확인.
5. 공개 문구의 3개 국어는 일본어 → 영어 → 한국어 순서. 권리 표기·비공식 고지·X 링크·해시태그·X 공유 버튼은 make-public.js 가 넣으니 손대지 않음.
6. 결과 한두 줄 요약: 반영 여부(푸시·배포 성공/변경 없음/실패 이유), 새로 번역한 문구 수, 확인 못 한 것, 확인 링크 https://digitamer96.github.io/alysion/ko.html

## Claude 쪽 원래 순서 (참고)
make-public.js (공유 폴더) → `publish.sh` 가 `site/` 로 복사(이때 `export-src.sh` 가 원본을 `site/src/` 로 내보냄) → `site/` 에서 서버를 켜고 `qa-checklist.md` A 검수(도구는 공유 폴더 `repo-tools/qa/`) → 저장소 클론에서 `git rm -rq . && cp -r site/. .` → 커밋·푸시.
2026-12-18부터 이 작업은 시작할 때 `python3 import-from-repo.py <클론>` 으로 다른 AI가 `src/` 에 올린 변경을 먼저 가져옵니다.
