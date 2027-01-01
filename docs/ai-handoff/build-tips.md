# 빌드·번역 요령 (지금까지 쌓인 노하우)

- 번역 누락 위치: `_missing.txt` 의 `ja\tdata\t<경로>` 줄 3번째 칸이 정확한 경로 → `cut -f3,4 _missing.txt` 로 목록화. `page-left` 줄은 잘린 조각이라 경로를 모름 → decks.json·meta.json 에서 한글이 있고 번역 사전에 없는 경로를 직접 찾기(카드명 `eggs/*/3`·`main/*/4`·`swaps/*/1` 제외).
- 덱 i 의 번역 파일: `i18n/decks/00-02 · 03-05 · 06-08 · 09-11 · 12-28`. meta 키는 `meta.tr.json`.
- 숫자만 바뀐 문구(마스터 집계 303→323덱, 날짜)는 어제 공개본(`en.html`·`index.html`)에서 같은 문장을 찾아 숫자만 고치면 빠름. 형식: "N of 323 Master-rank decks (#R)" / "マスター到達デッキ323個中N個（R位）", 공동 = tied #R / 同率R位.
- 원문 끝에 문장이 덧붙으면 기존 번역 키가 사라짐 → 어제 공개본에서 그 문장 번역을 가져와 뒤에 새 번역만 이어 붙이기.
- 한국어 문구를 직접 고칠 땐 `board/decks.json` 과 `public/i18n/_base/decks.json` 을 같이 고치고, `i18n/decks/*.json` 의 같은 키 `[en, ja]` 도 바꿔야 번역 키가 안 날아감. 갱신 때마다 바뀌는 원문 다듬기는 `i18n/ko-fix.json` 사용.
- 빌드가 실패해도 `site-src/tier-history.json` 에 새 덱 이름이 한국어로 ja/en 에 저장될 수 있음 → 번역 후 그 names 항목을 지우고 다시 빌드.
- 원본 배열(덱·log)에 항목이 끼어들면 번호 키 번역이 밀림 → `i18n-remap.js` 가 `_base` 와 비교해 자동 재정렬. 이상하면 어제 공개본의 data-meta/data-decks 에서 번역을 다시 뽑아 복원.
- 문구 자동 검사: `board/verify-decks.js` 의 BANNED(금지 문구), 본문 '이름(번호)' 일치, 레시피 밖 카드 경고. 새 오기 유형을 찾으면 BANNED에 추가.
- 미리보기 빌드: `PUBLIC_OUT=/tmp/prev node make-public.js` (공개 파일을 덮지 않음).
- 화면 수정 위치: `site-src/template.html`(CSS 블록 이름 "Readability v2 (2026-12-18)", "Mobile polish (2026-12-17)", "Package 2026-12-17" 등), 덱 페이지 `deck.html`, 문구 `ui.json`(일본어 콜론은 전각 "："). 랭크 시즌 종료 `RANK_END` 상수(2026-12-23T13:59+09:00) — 시즌 2 발표 시 `ui.json` rank_* 와 같이 수정.

## 이름 표기 메모
- 한국 더빙명 주의: 리키 = 高石タケル(T.K. Takaishi), 신태일 = 八神太一(Tai Kamiya), 장한솔 = 泉光子郎(Izzy Izumi).
- 슬레이프몬 BT3-043 영어 카드명 = Kentaurosmon. SD2-07 白魔 = Pale Death. BT1-102 = Blade of the True, BT2-093 = Shield of the Just, BT3-090 JP = マスティモン, 토우몬 = シャッコウモン(Shakkoumon).
- 적 알리시온 = Red Ali / 赤アリシオン, 루비우스드라몬 = Rubeusdramon / ルビウスドラモン, 젬몬 = ジェムモン, 메가로그라우몬 = WarGrowlmon, 라이즈그레이몬 = RiseGreymon, BD4-010 = Dark Retribution / 暗闇の冥罰(Game8 덱 표기는 暗黒の冥罰).
- 영어 카드명 확인: `curl -sL "https://digimoncard.io/api-public/search.php?card=번호"`. 알리시온 신규(BD) 카드는 https://game8.co/games/Digimon-Alysion/archives/638381 (List of New Cards).
- 표기 통일: ja DCinside·"N件中M件"·Lv5(점 없음), ko "디지타마"·"급하지 않음", en suspend(rest 아님).
- `대체 카드 이름 없음: <일본어명> <번호>` 로 빌드가 멈추면: `public/pool.json` 에서 그 번호의 en 이름을 찾아 `i18n/swapnames.json` 에 `"일본어명": ["English", "日本語"]` 를 추가(카드풀 표기 기준, 예: 暗闇の冥罰 = Dark Retribution). 일본어 덱 문구의 카드명도 카드풀 표기와 맞출 것.

## 대전 연습에 새 카드 효과 넣기 (2026-12-24)
덱 레시피에 `src/board/sim-src/db.json` 에 없는 카드가 들어가면 그 덱은 '이전 레시피'로 나오거나 고를 수 없게 됩니다.
1. `db.json` 에 카드를 넣습니다(코스트·DP·진화 조건은 카드 그림으로 확인. Game8 에는 두 번째 진화 조건이 빠진 카드가 있음. 예: BT5-056).
2. `cards.js` 에 효과(`D["번호"]`)와 효과 글(`TX`)을 넣습니다. 비슷한 효과의 카드를 찾아 같은 함수를 씁니다. 육성 에어리어에서는 [진화시] 효과가 발동하지 않습니다.
3. `site-src/card-effects.json` 에서 그 카드를 빼고, 그 안의 일·영 글은 `i18n/sim/cards.json` 으로 옮깁니다.
4. `ui.js` 규칙 도움말의 '카드 N장' 숫자와 번역을 고칩니다.
5. 시험(`qa-checklist.md` 의 rules·bd05·stress·simplay) → `node src/board/sim-src/build-sim.js` → 빌드.

## 상성표의 'AI 대전 승률' 다시 계산하기 (2027-01-01)
본 레시피, 카드 효과(`cards.js`·`db.json`), 규칙 AI(`ai.js`)가 바뀌면 다시 계산합니다. 4개 코어로 5~10분 걸립니다.
```sh
node src/board/sim-src/tests/matrix.js 1000 2027-01-01   # 조합당 판 수, 오늘 날짜 → site-src/sim-matrix.json 에 저장
```
- 계산한 뒤 본 레시피가 바뀐 덱은 빌드가 승률을 화면에서 빼고 'AI 대전 승률 숨김'이라고 알려 줍니다. 카드 효과나 AI 만 바뀐 경우는 알아채지 못하니 직접 다시 돌리세요.
- 규칙 AI 는 속공 덱을 강하게, 콤보 덱을 약하게 냅니다. 이 승률로 티어나 상성 판정을 고치지 않습니다.
