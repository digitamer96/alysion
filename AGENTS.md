# AGENTS.md — 알리시온 공략 사이트 작업 안내 (모든 AI 공통)

이 파일은 ChatGPT·Codex·Gemini·Cursor·Copilot·Claude 등 **어떤 AI든** 이 저장소에서 같은 방식으로 일하도록 만든 안내서입니다.
처음 작업하기 전에 이 파일 전체와 `docs/ai-handoff/` 를 읽으세요. (작성 2026-12-18, Claude)

## 1. 무엇을 만드는가

- **DIGIMON ALYSION**(반다이 남코 모바일 디지몬 카드 게임) 랭크전 공략 사이트. 비공식·비상업 팬 도구.
- 공개 주소: https://digitamer96.github.io/alysion/ (일본어 기본) · `en.html` · `ko.html`. GitHub Pages(`main` 브랜치 루트)로 배포.
- 내용: 티어표(S·A·B·C), 덱 31개 레시피·운영법·약점·상성, 덱별 정적 페이지(`deck/`), 패치노트·이벤트, 과금 가이드, 랭크 가이드, 용어집, 대전 연습 시뮬레이터(`sim*.js`), 유저 자작덱 게시판(Supabase).
- 운영자: GitHub `digitamer96`, X `@digitamer96`. 운영자는 한국어로 소통합니다.

## 2. 저장소 구조

```
/ (저장소 맨 위 = 공개 사이트. 전부 빌드 결과물이라 직접 고치지 말 것)
  index.html en.html ko.html  deck/  sim.js sim-en.js sim-ko.js  cards/(카드 이미지 790장)
  pool.json sitemap.xml 404.html og.jpg .nojekyll README.md
src/  (원본. 고칠 곳은 여기)
  board/            한국어 원본 데이터 (3일마다 갱신 대상)
    decks.json        덱 데이터: tier, votes(출처별 평가), eggs/main 레시피, variants(견본), code(덱 코드), 설명 필드
    meta.json         갱신 시각·환경 메모·log(변동 기록)·tierSources·tierBasis·patch(패치노트)·spend(과금)
    glossary.json     용어 사전            kr-official-names.json  카드 번호→한국어판 공식 이름
    card-images.json  카드 번호→Game8 이미지 주소   fetch-images.js  이미지 받기
    verify-decks.js   레시피·문구 자동 검수(빌드 전에 자동 실행, 오류면 빌드 중단)
    sim.js, sim-src/  대전 연습 엔진(규칙 AI)
  public/           공개 사이트 생성기 (3개 국어)
    make-public.js    빌드 본체: board(한국어) + i18n(번역) + site-src(템플릿) → 일·영·한 페이지
    i18n-remap.js     원본 배열이 밀렸을 때 번역 키 재정렬
    i18n/             번역 사전. 형식 { "한국어 원문 또는 경로": ["영어", "일본어"] }  ← 배열 순서 주의 [en, ja]
      decks/*.json      덱 문구(00-02 … 12-28 = 덱 번호 구간)   meta.tr.json  메타·패치·과금
      glossary.tr.json  ui-template.tr.json  cardnames-en.json  swapnames.json  sim/*.json
      ko-fix.json       한국어 문장 다듬기 {경로: [원문, 새 문장]} (원문은 갱신 때마다 바뀌므로 직접 안 고침)
      _base/            마지막 성공 빌드의 원본 사본(재정렬 기준, 빌드가 자동 갱신)
    site-src/         template.html(화면), deck.html(덱 페이지), ui.json(화면 문구 {키:{ja,en,ko}}),
                      extra.json(별칭·공식 덱 코드·커뮤니티 덱 등), matchups.json(상성표), popup.json,
                      sim-matrix.json, tier-history.json, pool.json(카드풀 790장), card-effects.json(대전 연습 자료 db.json 에 없는 카드 438장의 효과 요약 일·영·한. 새 팩 카드도 여기에 추가. 빌드 때 공개용 pool.json 에 붙음), 404.html, og.jpg
    pool-build.js, pool-src/  카드풀 만들기(digimoncard.io API·Game8)
  userdecks/        Supabase 게시판 SQL (관리 토큰 값은 저장소에 없음)
  stats/gc-fetch.py GoatCounter 방문 통계 읽기
  qa/               검수 도구(기능 시험·화면 깨짐·나쁜 조건·다른 브라우저). 쓰는 법: docs/ai-handoff/qa-checklist.md
  research-notes.md 조사 원자료·날짜별 티어 점수표·검수 불일치 기록
  build-site.sh     저장소 안에서 사이트 빌드
  publish.sh, export-src.sh  (Claude 쪽 공유 폴더용 스크립트. 참고만)
  .export-manifest  마지막 내보내기 해시(지우지 말 것, 동기화 기준)
docs/ai-handoff/    자동 갱신 절차·채팅 AI용 지시문·Claude 없이 돌리는 방법
```

## 3. 빌드

```sh
# Node.js 18 이상. 저장소 맨 위에서
sh src/build-site.sh
```
- 빌드 전 `verify-decks.js` 가 자동으로 돕니다. 오류가 나면 고친 뒤 다시(`SKIP_VERIFY=1` 은 쓰지 말 것).
- **"번역 없음 N건 → i18n/_missing.txt"** 로 멈추면: `src/public/i18n/_missing.txt` 를 열어 새 한국어 문구의 영어·일본어 번역을 i18n 파일에 기존 형식대로 추가하고 다시 빌드. `ja\tdata\t<경로>` 줄의 3번째 칸이 정확한 경로입니다(meta 키 → `meta.tr.json`, 덱 i → `decks/` 해당 구간 파일). 자세한 요령은 `docs/ai-handoff/build-tips.md`.
- 카드 이름 오류: "영어 카드명 없음" → `cardnames-en.json`, "대체 카드 이름 없음" → `swapnames.json` (`"일본어명": ["영어", "일본어"]`).
- 빌드 1회 약 1~3분. 결과는 저장소 맨 위에 덮어써집니다. 커밋 전 `git diff --stat` 로 확인.

## 4. 운영자 규칙 (반드시 지킬 것)

**문구·언어**
1. 3개 국어를 나열할 때는 항상 **일본어 → 영어 → 한국어** 순서(언어 버튼, 고지, README, X 글 모두).
2. **가독성 최우선**: 일·영·한 모두 압축·띄어쓰기·줄바꿈 등 모든 수단으로 다듬는다. 번역투 금지, 문장은 짧게.
3. 디지몬·카드 이름은 지역 공식명: 일본어 = 원어, 영어 = 공식 영어 카드명(digimoncard.io API), 한국어 = `kr-official-names.json`. 옛 표기(니드호그몬·디아볼로몬·메탈가루루몬·임페리얼드라몬·유키나몬·루비우스드라몬 등)로 되돌리지 않는다. 지어내지 않는다.
4. 다른 사이트 문장은 옮기지 말고 **요약 + 출처 링크**.

**정확성**
5. 올리기 전 철저히 검수: 카드 효과는 원문(일본어)과 하나하나 대조. 원문 출처는 Game8 카드 목록 https://game8.jp/digimonalysion/727885 (790장 효과가 한 페이지에 있음). 과거 실수 예: 「ターンに1回」인데 '何度も攻撃'이라 씀. 숫자·덱 코드·링크·글자 수·이미지 안 글자까지 확인하고 **검수 결과도 함께 보고**.
6. 자주 틀린 사실: 워그레이몬 BT4-048은 턴에 1번(최대 2회 공격), 홀리드라몬 BT2-039 리커버리는 등장 시만, 아르고몬 BT2-047 레스트 효과 없음, 제한 카드 BT2-047·BT3-103(1장).
7. 덱 규칙: 메인 정확히 50장, 디지타마 0~5장, 같은 번호 4장까지. 출처에 없는 카드·수치·덱 코드는 만들지 않는다.

**화면 결정 (되돌리지 말 것)**
8. 티어표의 S/A/B/C 옆 설명 문구('환경 최상위' 등)는 화면에 표시하지 않음(낭독용 `.vh` 만).
9. 티어 머리줄에 덱 수 숫자를 표시하지 않음(S·A·B 글자만).
10. 공식 로고·공식 이미지 사용 금지(카드 이미지는 Game8 이미지, 비상업, 권리사 요청 시 `WITH_IMAGES=false` 로 즉시 삭제). 광고·후원 버튼 없음(보류 결정).
11. 권리 표기·비공식 고지·X 링크·#デジモンアリシオン·X 공유 버튼은 `make-public.js` 가 넣는다. 손대지 않는다.

**시즌 2 디자인 (2026-12-23, 운영자 요청 '디자인 다 개편')**
- 색은 BD-05 오메가몬에서 딴 검정(`--ink`) + 주황(`--flame`)·파랑(`--ice`). 흰 글씨가 올라가는 바탕은 `-f` 로 끝나는 색(`--s-f`, `--accent-f` 등)만 쓴다(명암비 때문).
- `template.html` 의 CSS는 한 벌이다. 끝에 덮어쓰기 블록을 붙이지 말고 해당 규칙을 고친다. `deck.html` 은 같은 색 변수를 복사해 쓴다.
- 티어표는 카드 그림 표(기본)와 '설명' 보기 두 가지. 메뉴는 7개: 티어표·상성표·입문 추천·자작덱·카드·미래시·소식. **메뉴 하나에 화면 하나이고 하위 탭은 만들지 않는다**(운영자: "예하 탭이 많아서 찾기가 힘들다"). 긴 화면은 위쪽의 바로 가기 링크로 나눈다.
- **미래시**(`#future`) 한 화면에 두 구역이 있다. 위 = 아직 안 나온 팩(`#next`, 지금은 6탄·7탄 예상), 아래 = 이미 나온 최신 팩 정리(`#pack`, 지금은 5탄). 내용은 `extra.json` 의 `pack`·`future`. 옛 주소 `#pack`·`#community` 도 계속 열려야 한다. 관리 방법: `docs/ai-handoff/daily-5-future.md`.
- **로고** 파일은 `site-src/` 의 `logo.svg`(머리글)·`icon.svg`·`icon-96.png`·`icon-180.png`·`og.jpg`. 공식 그림을 쓰지 않고 직접 그린 것만 쓴다.
- 머리·메뉴·필터의 첫 글자는 `make-public.js` 의 `firstPaint()` 가 HTML 에 미리 넣는다(열 때 화면이 밀리지 않게). 문구나 순서를 바꾸면 같이 고친다.
- **대전 도구**(2026-12-23): `#opp` 상대 덱 찾기(본 카드 → 덱 레시피·견본과 비교, 데이터는 decks.json 에서 자동), `#record` 내 전적(브라우저 localStorage `wl`, 내 덱은 `me`), 티어표의 덱·카드 이름 검색(`#tq`). 들어가는 곳은 머리의 단추 3개(대전 연습·상대 덱 찾기·내 전적)와 상성표의 링크. 하위 탭으로 늘리지 않는다.
- **덱 칸은 모두 같은 크기**(2026-12-24, 운영자 요청): 티어표·미래시·검색 결과는 같은 칸 함수 `cell()` 을 쓰고, 높이는 `eqTiles()` 가 맞춘다. 한 티어만 크게 하거나 칸 폭을 따로 주지 않는다. 고친 뒤 `node src/qa/cells.js` 가 0 문제여야 한다. 예상 덱은 칸을 누르면 상세 창(`openFc()`)이 열린다.
- **상성표**는 PC에서도 줄 목록이다(표로 되돌리지 않는다). PC는 왼쪽에서, 폰은 선택 상자에서 내 덱을 고른다.
- **필요 CP**: 출처에 적힌 값이 있으면 `decks.json` 의 `cp`, 없으면 `make-public.js` 의 `cpEst()` 가 카드 등급(C40·U80·R200·SR800·SEC2400, Game8 833673 의 '통상' 합성 값)으로 계산해 '약 N' 으로 보여 준다(2026-12-24). 계산값을 `cp` 에 옮겨 적지 않는다. 덱 목록(`.dlinks`)은 티어표 화면에만 둔다.
- **순서대로 따라하기**는 `stepHtml()` 이 `라벨: 문장` 글을 칸으로 나눈다. 라벨 목표·할 일·주의(Goal / Do this / Watch out, 目標 / やること / 注意)는 색이 다르다. 글을 쓸 때 이 라벨을 바꾸지 않는다.
- **자작덱 게시판**(2026-12-30): 덱 설명은 목록에 두 줄로 미리 보이고, 올린 사람은 같은 브라우저에서 나중에 고칠 수 있다(`ud_edit`). 좋아요는 브라우저당 한 번, 다시 누르면 취소(`ud_like`). DB 에 `src/userdecks/supabase-update-2.sql` 을 실행하기 전에는 하트·정렬·설명 고치기 단추가 저절로 숨는다.
- **움직임**(2026-12-30, 운영자 요청 '부드럽게, 렉 없이'): `template.html` CSS 의 motion 블록 한곳과 `fx()` 만 쓴다. `opacity`·`transform`·`scale`·`translate` 만 움직이고(크기·위치 속성, 그림자, blur 금지), 0.25초를 넘기지 않으며, '움직임 줄이기' 설정이면 모두 끈다. 대전 연습(`.sim`)에는 넣지 않는다.
- **뒤로 가기**(2026-12-30, 운영자 요청): 카드 확대 화면이 열려 있으면 뒤로 가기 한 번은 그림만 닫고, 그다음 한 번이 아래 화면을 닫는다. 사이트는 `openLb()`·`closeLb()`, 대전 연습은 `ui.js` 의 `laySync()` 가 방문 기록을 한 칸씩 쌓고 뺀다. 위에 겹쳐 뜨는 화면을 새로 만들면 같은 방식으로 넣고 `node src/qa/back.js` 로 확인한다.
- **피드백**은 X(@digitamer96) 글쓰기 창으로만 보낸다(`make-public.js` 의 `feedbackUrl()`). 머리의 '시즌 2' 표시는 `RANK_NO` 를 따라 바뀐다.
- 시즌이 바뀌면 `template.html` 의 `RANK_NO`·`RANK_START`·`RANK_END` 를 고친다(머리의 시즌 막대, 랭크 안내가 함께 바뀜).

**일하는 방식**
12. 운영자가 "적용해"라고 하면 다음 자동 갱신을 기다리지 말고 **바로 병합·배포**까지 한다.
13. 공개하면 **확인할 페이지 주소(바뀐 페이지 링크)** 를 항상 같이 알려 준다. 예: https://digitamer96.github.io/alysion/ko.html#tier
14. 운영자에게는 한국어 존댓말, 핵심 먼저 짧게, 문제는 직설적으로 + 대안. 작업 요청엔 예상 소요 시간을 짧게(과대 추정 금지). "얼마나 남았어"엔 진행률 %·남은 시간·남은 단계.
15. 승인이 필요한 것(되돌릴 수 없는 작업, 외부 게시)은 먼저 묻는다. 질문은 한 번에 하나, 보기와 추천안을 함께.

## 5. 비밀 정보

- 저장소는 **공개**입니다. 비밀 키·토큰·개인 정보를 커밋하지 마세요.
- 공개해도 되는 것: Supabase 주소와 publishable 키(`make-public.js` 의 `UD`), Google 인증 meta 태그.
- 저장소에 없는 것(운영자에게 따로 받을 것): 게시판 관리 토큰(`mod-token.txt`), Supabase secret 키(받지 않는 것이 원칙), X·레딧 계정.

## 6. 자동 갱신: 3일마다 (현재 Claude 예약 작업이 수행)

2026-12-27 운영자 결정으로 매일에서 **3일에 한 번**으로 바꿨습니다. 매달 3·6·9…27·30일에 아래 순서대로 돕니다(월말에서 다음 달 3일까지만 간격이 3~4일). 아래 다섯 작업 모두 같습니다. 문서 파일 이름의 `daily-` 는 링크가 끊기지 않게 그대로 둡니다.

| 시각(KST) | 작업 | 자세한 절차 |
|---|---|---|
| 07:43 | 원본 갱신: 티어 점수 계산(5탄 뒤 갱신된 출처만, `bd05-switch.md` 0절), 레시피 교차 검수, 패치노트·과금, 덱 코드 | `docs/ai-handoff/daily-1-board-update.md` |
| 08:06 | 미래시 확인: 새 팩 소식, 예상 덱, 나온 팩을 '정리'로 옮기기 | `docs/ai-handoff/daily-5-future.md` |
| 08:27 | 공개 사이트 반영: 번역 추가 → 빌드 → `main` 푸시 → Pages 배포 확인 | `docs/ai-handoff/daily-2-publish.md` |
| 08:44 | 유저 자작덱 게시판 1차 관리(문제 글 숨기기만, 삭제는 운영자) | `docs/ai-handoff/daily-3-moderation.md` |
| 09:13 | 방문 통계(GoatCounter) 수집 | `docs/ai-handoff/daily-4-stats.md` |

- **충돌 주의**: 지금은 Claude 쪽 공유 폴더가 원본이고, 갱신하는 날 08:27에 저장소를 그 내용으로 맞춥니다. 다른 AI가 `src/` 를 고쳐 `main` 에 올리면, 다음 갱신 날 07:43·08:27 작업이 `import-from-repo.py` 로 먼저 가져옵니다(양쪽 다 바뀐 파일은 충돌로 남기고 손대지 않음). 그러니 **같은 날 같은 파일(특히 decks.json·meta.json)을 양쪽에서 고치지 마세요.** 다른 AI는 `src/` 만 고치고, 맨 위 빌드 결과물은 빌드로만 바꾸세요.
- 자동 갱신을 다른 AI로 옮기는 방법·비용: `docs/ai-handoff/run-without-claude.md`.

## 7. 작업 순서 체크리스트

1. `git pull` → 이 파일과 관련 docs 읽기.
2. `src/` 에서 수정 (한국어 원본 → 번역 사전 → 템플릿 순으로 생각).
3. `sh src/build-site.sh` → 오류·번역 누락 0건.
4. **`docs/ai-handoff/qa-checklist.md` 의 검수 목록을 따른다**(내용만 바뀐 날은 A, 화면·기능을 고친 날은 B). 검수 도구는 `src/qa/`. 적어도 브라우저로 `index.html`·`en.html`·`ko.html`·바뀐 `deck/` 페이지를 데스크톱·폰 폭(390px)에서 확인: 콘솔 오류, 깨진 이미지, 가로 스크롤, 한국어가 일·영 페이지에 남았는지.
5. 검수(규칙 5~7) 두 번 → 커밋(작성자 `digitamer96 <363517865+digitamer96@users.noreply.github.com>`) → PR 또는 운영자가 허락하면 `main` 푸시.
6. 1~2분 뒤 Actions의 "pages build and deployment" 성공 확인 → 운영자에게 바뀐 페이지 링크 + 검수 결과 보고.
