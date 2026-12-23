// 유저 자작덱 빌더용 전체 카드 목록 만들기(한 번만, 새 팩이 나오면 다시) — 2026-12-11
// 사용법: node pool-build.js [--img]   (public 폴더에서)
//  입력: ../board/card-images.json(번호·일본어명·Game8 이미지), pool-src/*.json(digimoncard.io API: 종류·색·레벨·영어명),
//        pool-src/game8-new.json(BD/SD 알리시온 신규 카드 종류·영어명), ../board/sim-src/db.json, ../board/kr-official-names.json, i18n/cardnames-en.json
//  출력: site-src/pool.json  [{no,t,c,lv,ja,en,ko}]   --img 면 board/cards 에 없는 카드 이미지를 pool-src/img/ 로 받음
const fs = require('fs'), p = require('path'), { execFileSync } = require('child_process');
const B = p.join(__dirname, '..', 'board'), PS = p.join(__dirname, 'pool-src');
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const IMG = J(p.join(B, 'card-images.json')), DB = J(p.join(B, 'sim-src', 'db.json')), KO = J(p.join(B, 'kr-official-names.json'));
const EN = J(p.join(__dirname, 'i18n', 'cardnames-en.json')), G8 = J(p.join(PS, 'game8-new.json'));
const API = {}; for (const f of fs.readdirSync(PS).filter(f => /^(BT|ST|P)\w*\.json$/.test(f))) for (const c of J(p.join(PS, f))) API[c.id] = c;
const TY = { 'Digi-Egg': 'egg', Digimon: 'digimon', Tamer: 'tamer', Option: 'option' };
const col = s => s ? s.toLowerCase() : null;
// 한국 공식명 목록에 번호가 없는 알리시온 신규 카드: 같은 디지몬의 한국 공식명(kr-official-names 에서 확인한 것만)
const KO_FIX = { 'BD1-004': '그레이몬', 'BD1-007': '미케몬', 'BD1-008': '홀리엔젤몬', 'BD1-010': '혼도우 카나타', 'BD2-007': '묘티스몬', 'BD4-002': '가루다몬', 'SD1-01': '토코몬', 'SD2-01': '포코몬' };
// 2026-12-17: 카드 그림(이름 띠·테두리 색)으로 확인한 보정. 일본어명은 Game8 표기 오류(赤爵→赤錆, 暗黒→暗闇) 수정.
// 한국어명은 한국어판 미확인 → 공략집(board decks.json)과 같은 번역을 쓰거나 직역.
Object.assign(KO_FIX, { 'BD2-009': '붉은 녹의 거영', 'BD3-002': '메탈그레이몬: 알타라우스 모드', 'BD3-009': '흑풍의 갑옷', 'BD3-010': '불멸의 흡혈귀', 'BD4-007': '디지타몬', 'BD4-010': '짙은 어둠의 명벌', 'SD2-07': '백마' });
// 2026-12-23: BD-05 알리시온 번호 카드(색·레벨은 Game8 카드 목록과 카드 그림으로 확인). BD5-010 한국어명은 게임 화면 미확인 → 직역.
Object.assign(KO_FIX, { 'BD5-001': '카프리몬', 'BD5-002': '샤우트몬 킹 Ver.', 'BD5-003': '로터스몬', 'BD5-004': '파피몬', 'BD5-005': '코테몬', 'BD5-006': '무사몬', 'BD5-007': '크로우몬', 'BD5-008': '택티몬', 'BD5-009': '카스카베 무쿠로', 'BD5-010': '무인의 검섬' });
const JA_FIX = { 'BD2-009': '赤錆の巨影', 'BD4-010': '暗闇の冥罰' };
const COLOR_FIX = { 'BD1-004': ['red'], 'BD1-007': ['blue'], 'BD1-008': ['yellow'], 'BD1-010': ['red'], 'BD2-007': ['purple'], 'BD2-009': ['green'], 'BD3-002': ['red'], 'BD3-009': ['black'], 'BD3-010': ['purple'], 'BD4-002': ['yellow'], 'BD4-007': ['purple'], 'BD4-010': ['purple'], 'SD1-01': ['red'], 'SD2-01': ['blue'], 'SD2-07': ['blue'] };
Object.assign(COLOR_FIX, { 'BD5-001': ['purple'], 'BD5-002': ['red'], 'BD5-003': ['green'], 'BD5-004': ['black'], 'BD5-005': ['purple'], 'BD5-006': ['purple'], 'BD5-007': ['purple'], 'BD5-008': ['purple'], 'BD5-009': ['purple'], 'BD5-010': ['purple'] });
const LV_FIX = { 'BD1-004': 4, 'BD1-007': 4, 'BD1-008': 5, 'BD2-007': 5, 'BD3-002': 5, 'BD4-002': 5, 'BD4-007': 5, 'BD5-002': 4, 'BD5-003': 6, 'BD5-004': 3, 'BD5-005': 3, 'BD5-006': 4, 'BD5-007': 5, 'BD5-008': 6 };
const out = [], miss = [];
for (const [no, im] of Object.entries(IMG)) {
  const a = API[no], d = DB[no], g = G8[no];
  const t = (d && d.type) || (a && TY[a.type]) || (g && g.t);
  if (!t) { miss.push(no + ' type'); continue; }
  let c = (d && d.colors) || (a ? [col(a.color), col(a.color2)].filter(Boolean) : []);
  if (!c.length && COLOR_FIX[no]) c = COLOR_FIX[no];
  const lv = (d && d.lv) || (a && a.level) || LV_FIX[no] || null;
  const en = EN[no] || (a && a.name) || (g && g.en);
  if (!en) miss.push(no + ' en');
  const ko = (d && d.kr) || KO[no] || KO_FIX[no] || '';
  out.push({ no, t, c, lv: t === 'egg' ? 2 : (t === 'digimon' ? lv : null), ja: JA_FIX[no] || im.jp, en: en || im.jp, ko: ko || JA_FIX[no] || im.jp });
}
const sk = n => { const m = /^([A-Z]+)(\d*)-(\d+)$/.exec(n); return m ? [({ BD: 0, SD: 1, BT: 2, ST: 3, P: 4 })[m[1]] ?? 9, +(m[2] || 0), +m[3]] : [9, 0, 0]; };
out.sort((a, b) => { const x = sk(a.no), y = sk(b.no); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
fs.writeFileSync(p.join(__dirname, 'site-src', 'pool.json'), JSON.stringify(out));
console.log('pool', out.length, 'cards; no ko name:', out.filter(c => c.ko === c.ja).map(c => c.no).join(' ') || '-');
if (miss.length) console.log('missing', miss.join(', '));
if (process.argv.includes('--img')) {
  const dir = p.join(PS, 'img'); fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const c of out) {
    if (fs.existsSync(p.join(B, 'cards', c.no + '.webp')) || fs.existsSync(p.join(dir, c.no + '.webp'))) continue;
    const raw = '/tmp/_pool_raw.webp', o = p.join(dir, c.no + '.webp');
    try { execFileSync('curl', ['-sfL', '-m', '40', '-A', 'Mozilla/5.0', '-o', raw, IMG[c.no].url + '/show']);
      execFileSync('python3', ['-c', `from PIL import Image;im=Image.open('${raw}').convert('RGB');w=min(392,im.width);im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS);im.save('${o}','WEBP',quality=80)`]); n++; } catch (e) { console.log('img fail', c.no); }
  }
  console.log('downloaded', n);
}
