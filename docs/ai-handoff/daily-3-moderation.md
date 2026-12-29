# 3일마다 08:44 (KST) — 유저 자작덱 게시판 1차 관리

> Claude 예약 작업 "알리시온 유저 자작덱 게시판 매일 1차 관리"를 옮긴 것입니다(2026-12-18).
> **관리 토큰은 저장소에 없습니다.** 운영자에게 받아 그 AI의 비밀 저장소(예: GitHub Actions secret `UD_MOD_TOKEN`)에만 두고, 요약·글·커밋 어디에도 적지 마세요.

역할(운영자와 정함, 2026-12-11): AI는 3일마다(2026-12-27부터, 매달 3·6·9…30일) 지난 점검 뒤 올라온 새 글을 보고 욕설·광고·장난 글 등 문제 글을 **숨기기까지만** 합니다. 최종 삭제는 운영자가 합니다. AI는 절대 삭제하지 않습니다. Supabase secret 키는 요구·사용하지 않습니다.

준비: 진행 위치. Claude 쪽은 공유 폴더 `userdecks/moderation-state.json` 의 last_id(마지막으로 본 글 번호)를 씁니다. 저장할 곳이 없는 AI(Codex 등)는 `p_after: 0` 으로 전부 받고 `created_at` 이 최근 26시간 안인 글만 새 글로 봅니다.
API 주소 https://znjueouphadmucakmaal.supabase.co , 헤더 `apikey: sb_publishable_Elsg5ooPeUE_4pVFAS8G1g_SjyxLPlb` (공개 키), `Content-Type: application/json`.

1. 새 글 읽기(숨긴 글 포함): `POST /rest/v1/rpc/ud_mod_list` 본문 `{"p_token":"<토큰>","p_after":<last_id>}` → id, created_at, nick, title, body, tier, code, eggs, main, colors, lang, report_count, hidden, mod_reason. 막히거나 denied 면 그 사실만 요약에 적고 끝.
   - 2026-12-30(`supabase-update-2.sql`)부터 올린 사람이 설명을 나중에 고칠 수 있어, 최근 5일 안에 고친 옛 글(id 가 last_id 이하)도 함께 옵니다. 새 글과 똑같이 판단하고, last_id 는 받은 글 중 가장 큰 번호와 지금 값 중 큰 쪽으로 저장합니다.
2. hidden=false 인 글마다 판단. 숨길 것: 욕설·비방·성적인 내용, 광고·홍보(링크·연락처), 개인정보 노출, 의미 없는 장난·도배(같은 닉네임 반복 포함), 덱과 무관한 글. 애매하면 숨기지 말고 '확인 부탁'에만. 덱 내용이 이상한 것(디지몬이 거의 없음 등)은 숨기지 않고 '확인 부탁'. 카드 정보는 `src/public/site-src/pool.json`(no, t, c, lv, ja, en, ko).
3. 숨기기: `POST /rest/v1/rpc/ud_mod_hide` 본문 `{"p_token":"<토큰>","p_id":<글번호>,"p_hidden":true,"p_reason":"짧은 이유"}` → true 면 성공. 잘못 숨겼으면 `"p_hidden":false` 로 되돌림.
4. (저장할 곳이 있으면) last_id 와 확인 시각(KST) 저장.
5. 운영자에게 짧은 한국어 요약:
   - 문제 없으면 "유저 자작덱 점검: 새 글 N개, 문제 없음" 한 줄.
   - 숨긴 글: 글 번호·제목·이유 한 줄씩. 그 아래 한 번만: "지우시려면 supabase.com → 프로젝트 → 왼쪽 Table Editor → ud_decks → 그 번호(id) 줄 왼쪽 체크 → Delete. 숨긴 게 잘못이면 말씀해 주시면 되돌릴게요."
   - 확인 부탁 글: 번호·제목·이유, 보기 링크 https://digitamer96.github.io/alysion/ko.html#ud-글번호
   - 신고 5건으로 자동 숨김(mod_reason='reports')된 글이 새로 있으면 알림.
   - id 1 "[시험] 노랑 워그레이몬"은 Claude가 만든 시험 글. 남아 있으면 숨기고 운영자에게 지워 달라고 한 줄.

DB 구조: `src/userdecks/supabase-setup.sql`, `supabase-update-1.sql`, `supabase-update-2.sql` (관리 토큰 해시 줄은 빼고 올림).
