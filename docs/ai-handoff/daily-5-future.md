# 3일마다 08:06 (KST): 미래시 탭 확인

2026-12-27부터 매달 3·6·9…30일에 돕니다. 다음 실행(3~4일 뒤) 전에 지날 날짜가 있으면 그 날짜를 문구에 분명히 적습니다.

공개 사이트의 '미래시' 탭(`#future`)을 최신으로 유지합니다. 아직 나오지 않은 팩의 덱을 미리 알려 주는 탭입니다(2026-12-23 운영자 요청).
고치는 파일은 `src/public/site-src/extra.json` 의 `future` 와 `pack` 뿐입니다(Claude 공유 폴더에서는 `alysion/public/site-src/extra.json`).

## 데이터 모양 (문구는 모두 `{ja, en, ko}`)
- `future.checked`: 확인한 날 `MM/DD`
- `future.line`: 출시 순서. `{out: true(나온 팩만), name, when}`
- `future.items`: 앞으로의 일정. `{sure: true=확정 / false=추정, t}`. 공식 발표나 게임 내 공지로 확인된 것만 `sure: true`
- `future.sets`: 팩별 예상 덱. `{label, lead, tiers:[{tier, decks:[{colors, name, keys:[카드 번호], why}]}]}`
- `future.names`: `{카드 번호: [일본어, 영어, 한국어]}`. `keys` 에 쓴 번호는 모두 있어야 함
- `future.src`: `[이름, 주소, 날짜]`
- `pack`: 이미 나온 최신 팩 정리. `codes` 는 카드 검색의 '새 카드' 단추가 쓰는 번호 앞글자(예: `BD5`, `BT5`)
  - `pack.sets`: 나온 팩의 **예상 티어 덱**(실전 표본이 쌓이기 전까지만). `#pack` 구역의 설명 아래에 나옴. `future.sets` 와 같은 모양에 `note`(세트 아래 작은 글), `src`(출처 줄), 덱마다 `ev`(근거 한 줄, `｜` 로 나누면 줄바꿈), `lists:[{k:'aly'(알리시온 레시피)|'paper'(종이판 리스트), src:[이름, 주소, 날짜], code?, note?, eggs:[[번호, 장수]], main:[[번호, 장수]]}]` 를 더 쓸 수 있음. 카드 이름은 빌드가 `pool.json` 에서 채움. 메인 50장·디지타마 5장 이하·같은 번호 4장 이하를 직접 세어 확인
  - 5탄 예상 티어는 12/24에 메인 티어표로 옮기고 비웠습니다(`sets: []`). 지금 화면은 위가 `future`(6탄·7탄 예상, `#next`), 아래가 `pack`(5탄 정리, `#pack`)입니다.

## 순서
1. 새 팩·시즌·금지 제한 소식을 확인합니다: Game8 신팩 안내 https://game8.jp/digimonalysion/857749 , 첫 화면 https://game8.jp/digimonalysion , 디시 갤러리 첫 목록(게임 내 공지 캡처), 공식 뉴스 https://digimon-alysion.com/jp/news/ .
2. 새 소식이 없으면 `future.checked` 만 오늘로 바꾸고 끝냅니다.
3. 새 소식이 있으면 `line`·`items` 를 고칩니다. 날짜가 지난 항목은 지웁니다. 추정이 확정되면 `sure` 를 `true` 로 바꿉니다.
4. 새 팩이 **실제로 나오면**: 그 팩을 `future.sets` 에서 빼서 `pack` 을 새 팩 내용으로 바꾸고(`codes`·`title`·`basis`·`now`·`sets`·`src`), `line` 에서 `out` 을 옮기고, 다음 팩을 `future.sets` 끝에 하나 더합니다(언제나 앞으로 나올 팩 2개 유지). `ui.json` 의 `nav_pack`, `cf_new` 문구의 팩 번호도 바꿉니다.
   - 다음 팩 예상 출처: 유유테이 환경 정리(6탄 content/16770·17140, 7탄 content/17587). 8탄 후보: https://note.com/gatto_dejika/n/n2f418d10f4e8
5. 카드 이름은 지어내지 않습니다. 영어 = digimoncard.io API, 한국어 = `kr-official-names.json`, 일본어 = 원문. 확인되지 않은 유출 글은 쓰지 않습니다.
6. 고친 뒤 JSON이 열리는지, `keys` 의 번호가 모두 `names` 나 카드풀에 있는지 확인합니다. 빌드·배포는 08:27 작업이 합니다.

올리기 전에 `qa-checklist.md` 의 A 검수를 하고, 미래시 화면을 폰·PC 폭 캡처로 직접 본다.
