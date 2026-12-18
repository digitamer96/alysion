#!/bin/sh
# 공개본 다시 만들기 → site/ 로 복사 → GitHub(digitamer96/alysion)에 올리기
# 2026-12-18: 다른 AI도 같은 작업을 하도록 원본을 site/src/ 로, 안내 파일(AGENTS.md 등)을 site/ 로 함께 내보냄(export-src.sh)
set -e
A="$(cd "$(dirname "$0")" && pwd)"
cd "$A/public" && node make-public.js
S=../site; mkdir -p $S
cp index.html en.html ko.html sim.js sim-en.js sim-ko.js og.jpg pool.json sitemap.xml README.md $S/ && cp site-src/404.html $S/ && cp -r cards $S/ && rm -rf $S/deck && cp -r deck $S/ && touch $S/.nojekyll
sh "$A/export-src.sh"
