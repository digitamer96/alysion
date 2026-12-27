# 3일마다 07:43 (KST) — 원본 공략집 갱신

> **2026-12-27부터 3일에 한 번**(매달 3·6·9…30일) 돕니다(운영자 결정). 간격이 늘어 달라지는 점:
> - '이틀 이상 유지'는 **지난 실행과 이번 실행에서 같은 판이면** 충족으로 봅니다.
> - 디시·공식 뉴스·Game8 소식은 하루치가 아니라 **지난 실행 뒤 전부**를 봅니다.
> - 다음 실행(3~4일 뒤) 전에 시작하거나 끝나는 점검·이벤트·판매는 **날짜와 시각을 글 앞쪽에** 적어, 갱신이 없는 날에 봐도 틀리지 않게 합니다. '오늘'·'내일' 같은 말은 쓰지 않습니다.
> - meta log 문구는 '매일 갱신' 대신 '정기 갱신'이라고 씁니다.

> Claude 예약 작업 "알리시온 공략집 매일 갱신 v9"의 지시문을 그대로 옮긴 것입니다(2026-12-18 기준).
> 경로는 저장소 기준으로 바꿨습니다: 공유 폴더 `alysion/board` = 저장소 `src/board`, `alysion/public` = `src/public`.
>
> **다른 AI가 돌릴 때 달라지는 점**
> - 0단계 추가: `git pull` 후 시작. 끝나면 `src/` 변경을 커밋하고, 이어서 `daily-2-publish.md` 를 실행(같은 작업으로 묶어도 됨).
> - 1단계·7단계의 "Artifact(claude.ai 아티팩트) 읽기·게시"는 Claude 전용입니다. 다른 AI는 건너뛰고 저장소 `src/board` 가 최신본이라고 보면 됩니다.
> - "web-fetch"는 그 AI의 웹 열람 기능, "curl"은 셸 명령입니다. cardnexus.app 은 curl이 막힐 수 있어 웹 열람으로 읽습니다.
> - 이미지 받기(`fetch-images.js`)는 저장소 `cards/` 에 이미 631장이 있어 새 팩이 아니면 필요 없습니다.

---

3일마다 실행: 디지몬 알리시온(DIGIMON ALYSION, 반다이 모바일 디지몬 카드게임) 공략집(랭크 티어 현황판 + 패치노트·이벤트 + 과금 가이드)을 최신으로 갱신하는 작업입니다. 사용자는 한국어·존댓말·간결·직설을 선호하고, 덱마다 운영법과 약점·카운터 설명이 상세히 있는 것, 카드 이미지가 최대한 많이 들어가는 것, 레시피 정확성과 안정성, 꼼꼼한 교차 검수, 한국어판 공식 이름을 중요하게 여깁니다.

원본 파일: src/board/ (decks.json = 덱 데이터(tier, votes 등), glossary.json = 용어 사전, meta.json = 갱신 시각·환경·로그·tierSources(티어 출처 목록)·tierBasis(티어 기준 설명)·krUnverified·patch(패치노트·이벤트)·spend(과금 가이드), template.html = 화면, build.js = 빌드, verify-decks.js = 레시피 자동 검수, fetch-images.js = 카드 이미지 받기, card-images.json = 카드 번호→Game8 이미지 주소, cards/ = 카드 이미지 <번호>.webp, kr-official-names.json = 카드 번호→한국어판 공식 이름, src/public/pool.json = 현재 카드풀(번호·종류 egg/digimon/tamer/option·레벨·일/영/한 이름)). 배경 메모: src/research-notes.md
게시 주소(Claude 전용): https://claude.ai/artifact/HC6FMdPGcL1Zjj1AcTupwz (같은 URL로 갱신, 새 아티팩트 만들지 말 것)

## 절대 규칙
- 기존 덱의 설명 필드(summary, plain, mulligan, early, mid, late, win, keep, mistakes, weak, vs, counter, swaps)를 지우거나 줄이지 않습니다. 고칠 땐 더 정확하고 자세하게만 바꿉니다.
- template.html의 화면 구조는 바꾸지 않습니다.
- 출처에 없는 카드·수치·효과·가격·덱 코드는 지어내지 않습니다. 다른 사이트 문장을 그대로 옮기지 말고 요약하고 출처 링크를 답니다.
- 이름은 한국어판 공식 이름을 씁니다. 카드 번호가 kr-official-names.json에 있으면 그 이름을 그대로 씁니다(예: 니즈헤그몬, 제퍼가몬, 디아블로몬, 황제드라몬, 메탈가루몬, 에이션트가루몬). 옛 표기(니드호그몬, 디아볼로몬, 메탈가루루몬, 임페리얼드라몬 등)로 되돌리지 않습니다. 없는 번호는 https://digimoncard.co.kr/index.php?mid=cardlist 에서 브라우저(Playwright 등)로 찾고, 그래도 없으면 일본어 발음 표기로 쓰고 meta.json krUnverified에 추가합니다.

## 운영법 문장 형식 (2026-12-24 사용자 요청 "초보자가 그대로 따라 할 수 있게, 너무 줄이지 말 것")
- mulligan·early·mid·late 는 `<b>라벨:</b> 문장들` 을 이어 씁니다. 화면이 라벨과 문장 단위로 나눠 보여 주니 형식을 지킵니다. win 은 라벨 없이 두 문장입니다.
- 라벨: 목표 / 할 일 / 주의 / 팁 / 상황별 / 예시, 멀리건은 꼭 킵 / 있으면 좋음 / 급하지 않음 / 다시 뽑을 패. (영: Goal, Do this, Watch out, Tip, By situation, Example, Must keep, Nice to have, Not urgent, Mulligan if. 일: 目標, やること, 注意, コツ, 状況別, 例, 必ずキープ, あると良い, 急がない, 引き直す手札. 일본어 콜론은 '：')
- '할 일'은 한 문장에 한 행동만, 실제로 하는 순서대로 씁니다. 카드가 처음 나오면 (코스트 N)·(진화 코스트 N)을 붙이고, 그 카드가 무엇을 해 주는지 바로 다음 문장에 적습니다. 턴에 1번·등장할 때만 같은 조건을 빼지 않습니다.
- 출처와 옛 레시피 이야기는 맨 끝 괄호나 trustNote 에만 적습니다. '황워그·궁컨' 같은 줄임말은 풀어 씁니다.
- 고칠 때는 한국어(decks.json)만 바꾸고 끝내지 말고 `src/public/i18n/decks/*.json` 의 같은 키도 [영어, 일본어] 로 같이 고칩니다.

## 먼저: 지금 쓰는 티어 규칙
- **2026-12-24에 5탄(BD-05) 환경으로 전환했습니다.** 점수에 넣는 출처와 CardNexus 덱 묶는 법은 `docs/ai-handoff/bd05-switch.md` 0절을 따릅니다. 아래 '티어 결정 규칙'의 네 출처 가운데 5탄 뒤에 갱신되지 않은 곳(지금은 Gamerch·디지몬 카드 가이드)은 갱신될 때까지 점수에서 뺍니다.
- 상성표(`matchups.json`)는 S·A 덱 전부를 담습니다. S·A가 바뀌면 같이 고칩니다.

## 티어 결정 규칙 (2026-12-12 사용자 결정 "사이트 모두 동일하게 참고해서 집계")
- 티어 출처 네 곳을 같은 비중으로 점수 합산합니다.
  1) Game8 JP 티어표 https://game8.jp/digimonalysion/727884 (curl 가능): Tier1=3, Tier2=2, Tier3=1, 없음=0
  2) CardNexus 마스터 달성 덱 집계 https://cardnexus.app/ja/digimon/blog/best-decks-master-rank (웹 열람, curl 차단): 아키타입별 개수 순위 1~4위=3, 5~10위=2, 11위 이하로 따로 집계된 덱=1, 기타·없음=0
  3) Gamerch https://gamerch.com/digimon-alysion/1036536 (curl 가능): T0·T1=3, T2=2, T3=1, 없음=0
  4) 디지몬 카드 가이드(ZUKKY) https://digimon-cg-guide.com/alysion/deck-ranking/ (웹 열람): Tier1=3, Tier2=2, Tier3=1, Tier4=0.5, 없음=0. 매핑: 緑デジバースト=초록 니즈헤그몬, 究極体コントロール=다색 궁극체 컨트롤, 青緑アグロ=청록 어그로, インペリアルドラモン=청록 황제드라몬, 緑バンチョーレオモン=초록 레오몬. 紫オプションコントロール는 대응 덱이 불확실해 매핑하지 않음(덱 페이지로 확인되면 매핑).
  Gamerch 매핑: 赤ラグナロードモン=다색 궁극체 컨트롤, 青インペリアルドラモンDM=청록 황제드라몬, 紫メタルガルルモン=보라 메탈가루몬. 공략집에 없는 덱(빨강 워그레이몬, 흰 오메가몬AS, 초록 세인트가르고몬 등)은 무시.
- 그 덱이 처음 나오기 전에 만들어진 티어표(출처의 마지막 갱신일 < 덱 첫 등장일)는 그 덱 평가에서 뺍니다(예: 리리스몬·알포스브이드라몬 12/05, D브리가드 12/08, 시큐컨 12/09 등장 → Gamerch 12/03·ZUKKY 11/30 제외). 덱 첫 등장일은 research-notes.md·meta log 기준.
- 남은 출처 점수의 평균이 2.5 이상 S, 1.5 이상 A, 0.75 이상 B, 그 아래 C. 실행할 때마다 다시 계산해 그대로 적용합니다(이틀 대기 없음). 계산표(덱·출처별 점수·평균·티어)를 research-notes.md에 날짜별로 남기고, 티어가 바뀐 덱은 meta log에 평균 점수와 함께 적습니다.
- 각 출처의 날짜가 바뀌면 meta.tierSources 날짜와 meta.tierBasis 안의 날짜를 갱신합니다. 기준 문구 자체는 바꾸지 않습니다.
- 새 티어 사이트를 네 곳에 더할지는 사용자 결정 사항입니다. 마지막으로 찾아본 지 7일이 넘었으면 일·영·한으로 새 공략·통계 사이트를 검색하고(찾아본 날짜를 research-notes.md에 적음), 후보가 있으면 결과 요약에 적기만 합니다.
- 참고만(점수에 안 넣음, votes에만): 디시 디지몬 TCG 마이너 갤러리 마스터 인증 글(https://gall.dcinside.com/mgallery/board/lists/?id=digimontcg), Gachago, note 데지아리 덱랩, elpisoul, MetaAlysion, stashgg 대회 결과(https://stashgg.com/digimon-alysion/tournaments/).
- 제외: simbozz.gg, digimoncard.io 티어(AI 시뮬레이션), digimonalysion.com·digimonalysiondecks.com·alysiontierlist.com·digimonalysionwiki 류(카드풀에 없는 덱 섞임·SEO), game-tier.com.
- 덱마다 votes에 네 출처 항목을 출처별 최신 1개로 유지합니다(같은 출처 항목을 쌓지 말고 날짜·평가를 교체). 이름: "Game8", "CardNexus 마스터 집계"(예: "마스터 덱 312개 중 55개(1위)"), "Gamerch", "디지몬 카드 가이드".

## 레시피 안정 규칙 (2026-12-04 사용자 결정)
- 본 레시피(main·eggs)는 한 사이트만 바뀌었을 때 교체하지 않습니다. 그 사이트의 새 판은 variants(견본: {name, src:[이름,URL,MM/DD], cp, eggs, main, code(있을 때만)}, 메인 50장 필수)에 넣거나 기존 같은 출처 견본을 새 판으로 바꿉니다.
- 본 레시피 교체는 (a) 두 곳 이상(Game8·Gamerch·CardNexus 마스터 덱·디시 마스터 달성 글·note·elpisoul 등)이 같은 방향으로 바뀌었거나, (b) 한 사이트의 새 판이 이틀 이상 유지되고 다른 출처와도 어긋나지 않을 때만 합니다. 교체하면 이전 본 레시피는 견본으로 옮기고, recipeDate(MM/DD)를 그날로 바꾸고, trustNote와 meta log에 무엇을 왜 바꿨는지 적습니다.
- 마스터 달성 덱(디시 마스터 인증 글, CardNexus 마스터 덱, 공식 X 추천)은 공략 사이트 견본보다 무겁게 봅니다. 본 레시피와 다르면 견본으로 넣습니다. 같은 출처 견본은 덱마다 1개(최신판)만 둡니다.

## 교차 검수 규칙 (2026-12-11 사용자 요청 "더 꼼꼼하게 검사")
- 매 실행마다 덱별로 본 레시피를 Game8 + 최소 한 곳 더(CardNexus 마스터 덱, Gamerch, 디시 판독 덱 중 있는 것)와 카드 번호별 장수까지 비교하고, 차이를 research-notes.md에 날짜별 '검수 불일치' 목록으로 적습니다. 두 번째 출처가 없는 덱은 trust를 high로 올리지 않습니다.
- CardNexus 덱 페이지(https://cardnexus.app/ja/digimon/decks/... , 덱 코드 목록 https://cardnexus.app/ja/digimon/deck-codes)는 디지타마를 메인과 섞어 55장으로 보일 때가 있으니 pool.json 종류(egg)로 분리하고, 50+타마가 안 맞으면 견본으로 쓰지 않습니다.
- 레시피의 일본어 이름이 pool.json·Game8 카드 목록(https://game8.jp/digimonalysion/727885 , alt="번호 이름")과 같아야 하고, 다르면 Game8 기준으로 바로잡습니다. pool.json에 없는 번호(새 팩)는 Game8 카드 목록과 digimoncard.io API(curl -sL "https://digimoncard.io/api-public/search.php?card=번호")로 종류·레벨·색을 확인해 src/public/pool.json과 src/public/site-src/pool.json 둘 다에 추가합니다.
- 빌드 전에 반드시 `cd src/board && node verify-decks.js .` 를 돌립니다. 오류가 있으면 고친 뒤 다시 돌리고, 오류가 남으면 게시하지 말고 결과 요약 맨 앞에 적습니다. 경고는 확인해 고치거나 log에 이유를 적습니다. 공식 금지·제한 발표가 나오면 verify-decks.js의 RESTRICTED와 meta envNote를 같이 고칩니다.
- 게시 직전, 빌드 결과의 data-decks를 다시 파싱해 덱 수·각 덱 메인 장수·티어가 decks.json과 같은지 한 번 더 확인합니다(두 번 검수).

## 덱 코드 규칙 (2026-12-06)
- Game8 덱 페이지마다 레시피 표 바로 뒤에 'デッキコード'(<input class="a-clipboard__textInput" value=" 100151258">, 9자리)가 있습니다. 코드는 그 Game8 레시피와 카드 번호별 장수(디지타마 포함)가 완전히 같은 레시피에만 문자열 필드 code로 넣고, 구성이 달라지면 옛 code를 지웁니다.
- 디시·CardNexus 덱의 코드는 카드 단위로 확인해 견본으로 넣었을 때만 그 견본의 code로 넣습니다(CardNexus는 작성자가 덱을 고치면 코드가 바뀜 → 날짜 기록). 판독 보류한 덱의 코드는 log에만 적습니다.
- 공식 X 추천 덱 코드는 공개 사이트 extra.json 소관이라 건드리지 않습니다.

## 순서
1. (Claude 전용) 게시본 아티팩트와 원본 비교. 다른 AI: `git pull` 후 시작. 시작 전에 decks.json·meta.json을 decks.backup-MMDD.json·meta.backup-MMDD.json으로 백업합니다(저장소에는 커밋하지 않음. git 이력이 백업 역할).
2. 네 티어 출처와 참고 출처를 조사하고, 새 팩(BD-05 등)·밸런스 패치·금지·제한·대회 결과를 날짜와 함께 확인합니다. game8.jp·gamerch.com·gall.dcinside.com·dcimg1~8.dcinside.co.kr·image.dcinside.com은 curl(-A "Mozilla/5.0", 디시 이미지는 -e "https://gall.dcinside.com/")로, 나머지(cardnexus.app, digimon-cg-guide.com 등)는 웹 열람으로 읽습니다. 그다음 '티어 결정 규칙'대로 점수를 계산해 decks.json tier와 votes를 갱신합니다. 공략집에 없는 덱이 Game8 Tier1~3 또는 CardNexus 상위 10위에 있으면 레시피·설명을 기존 덱과 같은 수준으로 전부 작성해 추가하고 같은 규칙으로 티어를 매깁니다(레시피가 50장으로 확인되지 않으면 추가 보류하고 요약에 적음).
   - 2-0. 디시 갤러리: 지난 갱신 이후 '마스터 달성/등반' 또는 덱 공유 글의 덱 스크린샷(본문 dcimg…viewimage.php, 첨부 image.dcinside.com/download.php)을 읽습니다. 번호는 Game8 카드 목록과 digimoncard.io API로 확정하고, 같은 이름 카드·패럴렐은 번호별로 합산합니다. 메인 50·타마 합계가 맞고 모든 번호가 확실할 때만 견본으로 넣고, 아니면 '판독 보류'로 적습니다. (요령: 본문 이미지는 850px라 번호가 안 보임 → 첨부 원본 2000px를 받아 이름줄을 3배 확대. 덱 코드는 본문 끝에 있는 경우가 많음.)
   - 2-1. 패치노트·이벤트(meta.patch): (빠른 곳: 점검 종료·보상은 Game8 첫 화면 「の最新情報」, 점검 예고·게임 내 공지 캡처는 디시 갤러리 첫 목록. 공식 X 일본 @DIGIMON_ALY_JP·한국 @DIGIMON_ALY_KR. 공식 원문 미확인 내용은 그렇게 표시) 공식 뉴스 https://digimon-alysion.com/jp/news/ , 공식 X 공지(검색 결과 제목), Game8 이벤트 일람 https://game8.jp/digimonalysion/840189 , Game8 첫 화면 https://game8.jp/digimonalysion 확인. patch.now에는 지금 유효한 점검 예정·진행 중 이벤트·기간 한정 보상만 남기고, 끝난 것은 patch.log 맨 앞으로([MM/DD, 제목, 내용, 출처]). 끝난 점검은 변경 내용과 보상 수량을 적습니다. 시각은 한국 시각. patch.checked 갱신.
   - 2-2. 과금 가이드(meta.spend): 점검·새 팩·새 상품·배틀패스·가격 변경이 있을 때 고칩니다(없으면 spend.checked만). 확인처: https://game8.jp/digimonalysion/833837 , https://game8.jp/digimonalysion/840221 , https://game8.jp/digimonalysion/727889 , 공식 뉴스 등. 단가·할인율은 직접 다시 계산해 검수합니다.
3. 레시피 대조: 덱마다 src의 Game8 덱 페이지를 curl로 받아 레시피 표를 파싱합니다('デッキレシピ</' 다음 구간의 <template …>…</template>을 지우고 '<td width'로 잘라 img alt="번호 이름" 뒤의 "×n"을 읽음, 디지타마는 pool.json 종류로 분리). 본 레시피·같은 출처 견본과 카드별 장수를 비교하고, Gamerch·CardNexus 마스터 덱과도 비교합니다(교차 검수 규칙). Gamerch 덱 페이지는 '메인デッキ … 이름 ×n' 다음 팝업 안의 カード番号로 번호를 읽습니다(일괄 개정이 있으니 갱신일 확인). 디시 덱 화면은 같은 이름 카드가 번호별로, 패럴렐도 따로 칸을 차지하니 번호별로 합산합니다. 달라졌으면 '레시피 안정 규칙'대로 처리합니다.
   - 3-1. 덱 코드 대조: 같은 Game8 페이지에서 레시피마다 덱 코드를 읽어 '덱 코드 규칙'대로 확인·갱신합니다. 모든 code가 지금 레시피와 일치하는지 매번 다시 확인합니다.
4. trust는 high(두 출처 이상 카드 단위 교차 확인)/mid(단일 출처)/low(장수 오류)로 정직하게 답니다. 새 용어는 glossary.json에 추가합니다.
5. meta.json updated를 지금 한국 시각으로 바꾸고 log 맨 앞에 [날짜, 바뀐 내용 한 줄]을 추가합니다(티어 변동과 평균 점수, 견본·덱 코드 변경, 디시·CardNexus 판독 결과, 교차 검수 불일치 건수, verify-decks 결과, 점검·이벤트·과금 변경). 바뀐 게 없으면 '변동 없음 확인(교차 검수 N덱, 자동 검사 통과)'처럼 적습니다. envNote의 점검 문구도 patch와 맞춥니다.
6. `cd src/board && node verify-decks.js .` (오류 0 확인). 새 카드가 있으면 `node fetch-images.js` 로 이미지를 받고 저장소 `cards/` 에도 복사. '이미지 없는 카드' 경고가 나오면 Game8 카드 페이지에서 alt="번호 이름" data-src 주소를 찾아 card-images.json에 넣고 다시 받습니다.
7. (Claude 전용) 아티팩트 게시. 다른 AI: `src/` 변경을 커밋("Board update YYYY-MM-DD")하고 `daily-2-publish.md` 로 넘어갑니다.
8. 결과를 한두 줄로 요약해 끝냅니다: 티어 변동(평균 점수 포함)·새 팩·밸런스 패치·본 레시피 변경·점검 보상·검사 오류를 맨 앞에, 그다음 견본·덱 코드·교차 검수 결과(비교한 덱 수·불일치 건수)·디시·CardNexus 판독·확인 못 한 것.
