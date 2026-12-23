#!/bin/sh
# 공개본 다시 만들기 → site/ 로 복사 → GitHub(digitamer96/alysion)에 올리기
# 2026-12-18: 다른 AI도 같은 작업을 하도록 원본을 site/src/ 로, 안내 파일(AGENTS.md 등)을 site/ 로 함께 내보냄(export-src.sh)
set -e
A="$(cd "$(dirname "$0")" && pwd)"
cd "$A/public" && node make-public.js
S=../site; mkdir -p $S
cp index.html en.html ko.html sim.js sim-en.js sim-ko.js og.jpg pool.json sitemap.xml README.md $S/ && cp site-src/404.html site-src/logo.svg site-src/icon.svg site-src/icon-96.png site-src/icon-180.png $S/ && cp -r cards $S/ && rm -rf $S/deck && cp -r deck $S/ && touch $S/.nojekyll
sh "$A/export-src.sh"
echo "올리기 전 검수(운영자 규칙): site/ 에서 python3 -m http.server 8100 을 켜고 node src/qa/conditions.js, L=ko|ja|en W=390 SHOT=1 node src/qa/lint.js 를 돌린다. 실패가 있으면 고친 뒤 푸시. 자세히: docs/ai-handoff/qa-checklist.md"
