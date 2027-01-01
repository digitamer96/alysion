# 올리기 전 검수 목록 (사람·AI·자동 갱신 공통)

운영자 요청(2026-12-23): "일반적인 개발자들이 검수하는 항목은 말하지 않아도 앞으로 다 확인할 것". 계기는 ★로 저장한 '내 덱' 칸이 폰에서 깨진 채 공개된 일입니다. 그때는 첫 화면과 넘침 수치만 보고, **사용 중인 화면을 눈으로 보지 않았습니다.**

## A. 정기 자동 갱신 (3일마다, 내용만 바뀐 날, 5분)
1. 빌드가 "번역 누락 없음"으로 끝났는가.
2. 서버를 켜고 `node src/qa/conditions.js` → 실패 0.
3. `L=ko W=390 SHOT=1 node src/qa/lint.js`, 같은 방법으로 `ja`·`en` → 아래 '무시해도 되는 결과' 말고 새로 나온 것이 없는가.
4. 그날 바뀐 덱·소식 화면을 폰 폭(390) 캡처로 **직접 보고** 이름 줄바꿈과 잘림을 확인.
5. 배포 뒤 공개 주소 세 언어가 열리고 갱신 날짜가 오늘인가.

하나라도 실패하면 고친 뒤 올린다. 못 고치면 올리지 말고 운영자에게 알린다.

## B. 화면·기능을 고친 날 (전부, 고친 뒤 처음부터 2번 더)
- **기능**: `node src/qa/ft.js` (일·영·한 × PC·폰). `ALLVP=1` 은 태블릿·작은 폰 추가, `DARK=1` 은 다크 모드.
- **사용 중 화면**: `lint.js` 가 45가지 상태(내 덱 1개·3개, 필터+내 덱, 검색 0건, 빌더 오류, 게시판 실패, 전적 있음, 팝업, 카드 확대, 대전 중 등)를 연다. `SHOT=1` 로 찍힌 그림(`/tmp/alysion-qa/shots`)을 **눈으로 본다.** 수치만 보고 넘기지 않는다.
- **너비**: 280, 320, 360, 390, 430, 600, 768, 820, 1024, 1280, 1440, 1920. 가로로 눕힌 폰, 확대 200%·400%도.
- **브라우저**: 크롬(Playwright), 파이어폭스, 사파리 계열(WebKitGTK). `src/qa/browsers/`. 실제 아이폰·아이패드 사파리는 시험할 수 없으니 보고할 때 '확인 못 함'이라고 쓴다.
- **나쁜 조건**: `conditions.js` 가 저장소 막힘·깨진 저장값·외부 접속 전부 실패·그림 실패·JS 끔·움직임 줄임·고대비·다른 시간대·이상한 주소·게시글 속 코드 삽입을 확인.
- **키보드·접근성**: Tab 순서와 초점 표시, Esc 닫기, 명암비. `axe-core` 를 받아 `AXE=경로` 로 넘기면 `ft.js` 가 함께 검사.
- **속도**: 느린 폰 조건에서 열 때 아래 내용이 밀리지 않는가(CLS 0.1 이하). 첫 화면 글자는 `make-public.js` 의 `firstPaint()` 가 미리 넣는다. 머리·메뉴·필터의 문구나 순서를 바꾸면 이 함수도 같이 고친다.
- **언어**: 다른 언어가 섞이지 않았는가, 번역투·조사·띄어쓰기, 메뉴 이름만 보고 무엇이 나올지 알 수 있는가.
- **링크**: 메뉴, `#pack`·`#community` 같은 옛 주소, 덱 페이지, 외부 출처.
- **찾기 쉬움**: 메뉴 하나에 화면 하나. 하위 탭을 만들지 않는다. 처음 온 사람이 되어 티어표 → 덱 → 코드 복사, 5탄 덱 찾기, 상대 덱 찾기를 해 본다.

## 쓰는 법
```sh
python3 -m http.server 8100            # 저장소 맨 위에서 켜 둔다
node src/qa/conditions.js
node src/qa/board.js                  # 자작덱 설명·좋아요·정렬, 화면 움직임(약 20초, 진짜 게시판에는 안 보냄)
node src/qa/back.js                   # 뒤로 가기: 카드 확대만 먼저 닫히는지, 기록 칸이 남지 않는지(약 1분)
node src/qa/cells.js                  # 덱 칸 크기가 모두 같은지(화면 15종, 약 8분)
L=ko W=360,390 SHOT=1 node src/qa/lint.js
L=ko.html node src/qa/ft.js            # 언어 하나에 3~8분
L=ko.html SHOT=1 node src/qa/simplay.js  # 대전 연습: 모든 덱을 한 판씩 화면에서 끝까지(약 15초). 대전 연습이나 덱 레시피를 고친 날
node src/board/sim-src/tests/rules.test.js && node src/board/sim-src/tests/bd05.test.js && node src/board/sim-src/tests/stress.js 1 400  # 규칙·카드 효과 시험, 자동 대전
# 파이어폭스·사파리 계열
python3 src/qa/browsers/serve.py       # 8101번, 저장소 맨 위에서
FIREFOX=... GECKODRIVER=... python3 src/qa/browsers/run.py ff ko.html 390,1280 1
WEBKIT_DISABLE_COMPOSITING_MODE=1 xvfb-run -a -s "-screen 0 2048x1400x24" python3 src/qa/browsers/run.py wk ko.html 390,1280 1
FIREFOX=... GECKODRIVER=... python3 src/qa/browsers/back.py ff   # 뒤로 가기(8100번 서버). wk 는 위처럼 xvfb-run 으로
```
Node 쪽은 `playwright`, 파이썬 쪽은 `selenium` 이 필요하다. 시험은 게시판에 글을 올리지 않고 방문 통계도 보내지 않는다.

## 무시해도 되는 결과 (lint.js)
- `빈칸 … div.fcards>div.card`: 옆 카드와 높이를 맞춘 것.
- `빈칸 … div#ud-body>div.panel`: 글을 쓰는 빈 입력 칸.
- `그림겹침 … opp-seen`: 고른 카드 위의 × 단추.
- `빈칸 … com-omegamon-as` 120px 안팎: 짧은 설명 옆의 여백.

## 보고할 때
고친 것, 확인한 환경, **확인하지 못한 것**을 나눠서 쓰고 바뀐 페이지 링크를 붙인다.
