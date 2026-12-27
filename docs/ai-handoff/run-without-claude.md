# Claude 구독 없이(또는 다른 AI로) 자동 갱신 돌리기

## 구독을 해지하면 생기는 일
- **사이트는 그대로 남습니다.** GitHub Pages(`digitamer96/alysion`)에 있으니 구독과 무관합니다.
- Claude 예약 작업 4개(07:43 원본 갱신, 08:27 공개 반영, 08:44 게시판 관리, 09:13 통계)는 **멈춥니다**. 사이트 내용이 그날부터 갱신되지 않습니다.
- claude.ai 아티팩트(원본 현황판, 홍보 현황판, X 운영 가이드)는 Claude 전용이라 다른 AI가 이어받지 못합니다.
- 필요한 원본은 3일마다 08:27 반영 때 저장소 `src/` 로 내보내지므로, 해지 직전 갱신까지의 원본이 저장소에 남습니다.

## 작업별로 필요한 것

| 작업 | AI 필요? | 추천 방법 |
|---|---|---|
| 빌드·배포 (`build-site.sh`) | 번역이 새로 필요할 때만 | GitHub Actions + AI 에이전트 |
| 원본 갱신 (티어 점수·레시피 대조·패치노트) | **예** (웹 조사·판단·한국어 작성) | GitHub Actions + AI 에이전트, 또는 운영자가 직접 AI 앱에서 실행 |
| 게시판 관리 | 예(글 판단) | GitHub Actions + AI, 또는 운영자가 직접 Supabase에서 |
| 방문 통계 | 아니요 | GitHub Actions만(무료) |

GitHub Actions는 **공개 저장소면 무료**입니다. 돈이 드는 건 AI 사용량뿐입니다.

## 선택지

### A. Gemini CLI + GitHub Actions (비용 가장 낮음)
- `google-github-actions/run-gemini-cli` 액션. Google AI Studio에서 API 키를 받아 저장소 Secret `GEMINI_API_KEY` 로 넣습니다. 무료 한도가 있습니다(한도는 Google이 바꿀 수 있음).
- 예시: `examples/daily-update-gemini.yml` → `.github/workflows/` 로 복사하면 켜집니다.
- 주의: Gemini CLI는 `GEMINI.md` 를 읽습니다(이 저장소의 `GEMINI.md` 는 `AGENTS.md` 로 안내).

### B. OpenAI Codex + GitHub Actions
- `openai/codex-action@v1`. Secret `OPENAI_API_KEY` (API 사용량만큼 과금). ChatGPT 유료 요금제에는 Codex 사용량이 포함되지만, Actions에서 쓰려면 보통 API 키가 필요합니다.
- 예시: `examples/daily-update-codex.yml`.

### C. 운영자가 직접 AI 앱에서 3일마다 실행 (설정 가장 쉬움)
- ChatGPT·Gemini 앱에 `chat-prompt.md` 를 붙여 넣고, 3일마다 "daily-1 → daily-2 해 줘"라고 요청. 저장소에 쓸 수 있는 에이전트(Codex 클라우드, Cursor, Gemini CLI 등)여야 합니다.

## 품질 차이 (솔직한 평가)
- 원본 갱신(daily-1)은 웹 15곳 이상 조사, 디시 덱 스크린샷 판독, 카드 50장 단위 대조가 있는 긴 작업입니다. 다른 AI도 할 수 있지만 **처음 며칠은 결과를 꼭 확인**하세요. 특히 카드 이름·효과·덱 코드.
- 안전장치: `verify-decks.js` 가 빌드 전에 레시피 장수·카드 번호·금지 문구를 자동 검사하고, 오류면 빌드가 멈춥니다. 어떤 AI가 고쳐도 이 검사는 그대로 돕니다.
- 처음엔 **PR로 올리게 하고 운영자가 병합**하는 방식이 안전합니다(예시 워크플로가 이 방식).

## Claude와 다른 AI를 같이 쓸 때
- 자동 갱신은 **한쪽만** 돌리세요. 둘 다 돌리면 같은 파일(decks.json·meta.json)을 동시에 고쳐 충돌합니다.
- 다른 AI는 `src/` 만 고쳐 `main` 에 올리면 됩니다. Claude의 다음 정기 갱신이 `import-from-repo.py` 로 먼저 가져옵니다. 양쪽이 같은 파일을 고쳤으면 충돌로 남기고 손대지 않으며, 요약에 적습니다.
