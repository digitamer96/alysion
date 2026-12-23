#!/bin/sh
# 저장소 안에서 공개 사이트를 다시 만든다(다른 AI·GitHub Actions용, 2026-12-18).
# 사용: sh src/build-site.sh   (저장소 맨 위에서)  → index.html·en.html·ko.html·deck/·sim*.js 등을 저장소 맨 위에 덮어씀
# 필요: Node.js 18 이상. 인터넷 불필요(카드 이미지는 저장소 cards/ 를 씀).
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"; S="$R/src"
# 1) 카드 이미지: 저장소 cards/ → src/board/cards (빌드가 여기서 읽음, git에는 안 올림)
mkdir -p "$S/board/cards" && cp "$R"/cards/*.webp "$S/board/cards/"
# 2) 빌드(빌드 전에 verify-decks.js 자동 검수가 돈다. 오류면 멈춤)
cd "$S/public" && node make-public.js
# 3) 결과를 저장소 맨 위로 (Claude 쪽 publish.sh 와 같은 파일 목록)
cp index.html en.html ko.html sim.js sim-en.js sim-ko.js og.jpg pool.json sitemap.xml "$R/"
cp site-src/404.html site-src/logo.svg site-src/icon.svg site-src/icon-96.png site-src/icon-180.png "$R/" && rm -rf "$R/cards" && cp -r cards "$R/" && rm -rf "$R/deck" && cp -r deck "$R/" && touch "$R/.nojekyll"
echo "완료: 저장소 맨 위 파일이 새로 만들어졌습니다. git diff 로 확인 후 커밋하세요."
