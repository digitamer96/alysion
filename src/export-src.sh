#!/bin/sh
# 다른 AI도 같은 작업을 할 수 있게, 빌드 원본(소스·데이터·번역)을 site/src/ 로 복사한다(2026-12-18).
# publish.sh 가 부른다. 백업(*.backup-*)·이미지·비밀(관리 토큰)·임시 파일은 넣지 않는다.
set -e
A="$(cd "$(dirname "$0")" && pwd)"; S="$A/site/src"
rm -rf "$S"; mkdir -p "$S/board" "$S/public" "$S/userdecks" "$S/stats"
cd "$A/board"
cp build.js card-images.json decks.json fetch-images.js glossary.json kr-official-names.json meta.json template.html verify-decks.js sim.js "$S/board/"
mkdir -p "$S/board/sim-src" && cp -r sim-src/. "$S/board/sim-src/"
cd "$A/public"
cp make-public.js i18n-remap.js pool-build.js names-en.json pool.json "$S/public/"
mkdir -p "$S/public/i18n" "$S/public/site-src" "$S/public/pool-src"
for f in i18n/*.json; do case "$f" in *backup*) ;; *) cp "$f" "$S/public/i18n/";; esac; done
cp -r i18n/decks i18n/sim i18n/_base "$S/public/i18n/"; rm -f "$S"/public/i18n/_base/*backup*
for f in site-src/*; do case "$f" in *backup*) ;; *) cp "$f" "$S/public/site-src/";; esac; done
cp pool-src/*.json "$S/public/pool-src/"
cp "$A/userdecks/supabase-setup.sql" "$S/userdecks/"
# 관리 토큰의 해시 줄은 빼고 올린다(토큰 자체는 절대 올리지 않음)
grep -v "ud_secret values ('mod'" "$A/userdecks/supabase-update-1.sql" > "$S/userdecks/supabase-update-1.sql"
cp "$A/userdecks/supabase-update-2.sql" "$S/userdecks/"
cp "$A/stats/gc-fetch.py" "$S/stats/"
cp -r "$A/repo-tools/." "$S/"
cp "$A/research-notes.md" "$A/publish.sh" "$A/export-src.sh" "$S/"
# 다른 AI용 안내 파일(AGENTS.md 등)은 저장소 맨 위로
# chatgpt/ 는 운영자 개인용(ChatGPT에 올릴 파일)이라 저장소에 넣지 않음
(cd "$A/handoff" && find . -path ./chatgpt -prune -o -type f -print | while read -r f; do mkdir -p "$A/site/$(dirname "$f")"; cp "$f" "$A/site/$f"; done)
rm -rf "$A/site/chatgpt"
echo "export-src: $(find "$S" -type f | wc -l) files"
# 내보낸 파일 목록·해시(다른 AI가 저장소에서 고친 파일을 import-from-repo.py 가 찾아내는 기준)
cd "$S" && find . -type f ! -name '.export-manifest' | sort | xargs sha256sum > .export-manifest
