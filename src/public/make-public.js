// 공개용(GitHub Pages) 알리시온 공략집 만들기 — 일본어·영어·한국어 (2026-12-02 개편판)
// 사용법: node make-public.js          (이 폴더에서)  → index.html(일본어) en.html ko.html, sim.js sim-en.js sim-ko.js, cards/, og.jpg
//         node make-public.js --dump   번역이 빠진 문구를 i18n/_missing.txt 로 뽑기(문맥 포함)
// 원본 ../board 는 읽기만 한다(덱·메타·용어·시뮬). 공개 사이트 화면은 site-src/ 의 자체 템플릿과 3개 국어 데이터로 만든다.
//   site-src/template.html   공개 페이지(한국어 없음. 화면 문구는 전부 ui.json)
//   site-src/ui.json         화면 문구 {키: {ja, en, ko}}
//   site-src/extra.json      별칭·공식 덱 코드·커뮤니티 덱·입문 추천·5·6탄 예상 (3개 국어)
//   site-src/matchups.json   상성표(S·A 덱 전부, 5단계·근거·이유)
//   site-src/sim-matrix.json 상성표 시뮬 승률(규칙 AI끼리)
//   site-src/tier-history.json 티어 변동 기록(빌드 때 바뀌었으면 자동으로 덧붙임)
//   site-src/og.jpg          공유 미리보기 이미지
// 원본에 새 한국어 문구가 생기면 번역이 없어서 빌드가 멈춘다 → --dump 로 확인하고 i18n/*.json 에 번역을 더한다.
const fs = require('fs'), p = require('path');
const BOARD = p.join(__dirname, '..', 'board');
const OUT = process.env.PUBLIC_OUT || __dirname;  // 미리보기만 만들 땐 PUBLIC_OUT=preview
const I18N = p.join(__dirname, 'i18n');
const SRC = p.join(__dirname, 'site-src');
const TPLF = process.env.SITE_TPL || 'template.html';  // UI 시안 미리보기용(공개 빌드는 기본값)
const DUMP = process.argv.includes('--dump');
const REMAP = require('./i18n-remap.js'); REMAP(BOARD, I18N);
// 2026-12-15: 빌드 전 자동 검수(레시피 장수·카드풀 + 금지 문구·본문 카드 번호). 오류가 있으면 빌드를 멈춘다(SKIP_VERIFY=1 로만 건너뜀).
if (!DUMP && !process.env.SKIP_VERIFY) {
  const r = require('child_process').spawnSync(process.execPath, [p.join(BOARD, 'verify-decks.js'), BOARD], { encoding: 'utf8' });
  process.stdout.write(r.stdout || ''); if (r.status !== 0) { console.error('verify-decks.js 오류 → 빌드 중단. 문구를 고친 뒤 다시 실행'); process.exit(1); }
}

const X_URL = 'https://x.com/digitamer96';
// 피드백은 X 로 받는다(2026-12-24): 누르면 @digitamer96 를 부르는 글쓰기 창이 열림
const feedbackUrl = U => 'https://x.com/intent/post?text=' + encodeURIComponent('@digitamer96 ' + U.foot_fb_t + ' ');
const SITE_URL = 'https://digitamer96.github.io/alysion/';
const WITH_IMAGES = true;
// 검색 등록 인증(2026-12-14 SEO): Google Search Console·네이버 서치어드바이저가 준 <meta> 태그를 그대로 넣는다(없으면 빈 배열)
const VERIFY_META = ['<meta name="google-site-verification" content="pjl6G0vnBGh8J-KL-5mJe1DsSQAnJvq-fZhk7UsP67A">'];
const OG_LOCALE = { ja: 'ja_JP', en: 'en_US', ko: 'ko_KR' };
// 유저 자작덱 게시판(Supabase, 2026-12-11). publishable 키는 공개해도 되는 키(쓰기는 SQL 함수·RLS로 제한)
const UD = { url: 'https://znjueouphadmucakmaal.supabase.co', key: 'sb_publishable_Elsg5ooPeUE_4pVFAS8G1g_SjyxLPlb' };  // 카드 이미지 포함(2026-12-01 사용자 결정). 권리사 요청 시 false

const LANGS = ['ja', 'en', 'ko'];  // 사용자 규칙: 3개 국어는 항상 일본어 → 영어 → 한국어 순서
const PAGE = { ja: 'index.html', en: 'en.html', ko: 'ko.html' };
const SIMF = { ja: 'sim.js', en: 'sim-en.js', ko: 'sim-ko.js' };
const LABEL = { ja: '日本語', en: 'English', ko: '한국어' };
const LI = { en: 0, ja: 1 };  // i18n/*.json 번역 배열 순서 [영어, 일본어]
const FONTS = {
  ja: ['IBM+Plex+Sans+JP:wght@400;500;600;700', '"IBM Plex Sans JP","Noto Sans JP","Hiragino Sans","Yu Gothic UI",system-ui,sans-serif'],
  en: ['IBM+Plex+Sans:wght@400;500;600;700', '"IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif'],
  ko: ['IBM+Plex+Sans+KR:wght@400;500;600;700', '"IBM Plex Sans KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif'],
};

const r = f => fs.readFileSync(p.join(BOARD, f), 'utf8');
const J = f => JSON.parse(fs.readFileSync(p.join(I18N, f), 'utf8'));
const JS = f => JSON.parse(fs.readFileSync(p.join(SRC, f), 'utf8'));
const jsonSafe = o => JSON.stringify(o).replace(/</g, '\\u003c');  // U+2028/2029 는 ES2019 부터 문자열 안에 써도 됨, data 스크립트는 JSON 이라 무관
const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HANGUL = /[가-힣]/;
function sub(src, from, to, label, all = false) {
  const n = typeof from === 'string' ? src.split(from).length - 1 : (src.match(new RegExp(from.source, from.flags.includes('g') ? from.flags : from.flags + 'g')) || []).length;
  if (n === 0 || (!all && n > 1)) throw new Error(`패치 실패(${label}): ${n}곳 일치`);
  return all ? src.split(from).join(to) : src.replace(from, () => to);
}

/* ---------- 번역 도구 ---------- */
const stripKoComments = s => s
  .replace(/\/\*[\s\S]*?\*\//g, m => HANGUL.test(m) ? '' : m)
  .replace(/^[ \t]*\/\/.*$/gm, m => HANGUL.test(m) ? '' : m)
  .replace(/([;{}),])[ \t]+\/\/ .*$/gm, (m, a) => HANGUL.test(m) ? a : m);
const SEG = /[^`"'<>{}$\n]*[가-힣][^`"'<>{}$\n]*/g;
const codeSafe = s => s.replace(/'/g, '’').replace(/"([^"]*)"/g, '“$1”').replace(/"/g, '”');
function trCode(src, dict, lang, where, missing) {
  return src.replace(SEG, (m, off) => {
    const k = m.trim(); if (!k) return m;
    const e = dict[k];
    if (!e) { missing.push([where, k, src.slice(Math.max(0, off - 60), off + m.length + 60).replace(/\n/g, ' ')]); return m; }
    return m.match(/^\s*/)[0] + codeSafe(e[LI[lang]]) + m.match(/\s*$/)[0];
  });
}
function setPath(o, path, v) { const ks = path.split('/'); let x = o; for (const k of ks.slice(0, -1)) x = x[k]; x[ks[ks.length - 1]] = v; }
function hangulLeft(o, path, out) {
  if (typeof o === 'string') { if (HANGUL.test(o)) out.push([path, o]); }
  else if (Array.isArray(o)) o.forEach((x, i) => hangulLeft(x, `${path}/${i}`, out));
  else if (o && typeof o === 'object') for (const [k, x] of Object.entries(o)) { if (HANGUL.test(k)) out.push([path + '/' + k, '(key)']); hangulLeft(x, `${path}/${k}`, out); }
  return out;
}
// site-src 데이터의 {ja, en, ko} 객체를 그 언어 문자열로 바꾼다(어디에 있든)
const isTri = o => o && typeof o === 'object' && !Array.isArray(o) && 'ja' in o && 'en' in o && 'ko' in o && Object.keys(o).length === 3;
function pick(o, lang) {
  if (isTri(o)) return o[lang];
  if (Array.isArray(o)) return o.map(x => pick(x, lang));
  if (o && typeof o === 'object') { const r = {}; for (const [k, v] of Object.entries(o)) if (k !== '_note') r[k] = pick(v, lang); return r; }
  return o;
}

/* ---------- 시뮬레이터 원본(한국어) ---------- */
let ui = r('sim-src/ui.js');
ui = sub(ui, 'if (window.claude && window.claude.use) {', 'if (false) {', 'Claude 연결 끄기');
ui = sub(ui, /const conn = sampleFn === undefined[^\n]*\n/, 'const conn = `<div class="stat">상대 덱은 규칙 기반 AI가 둡니다. 대전이 끝나면 기록 버튼으로 전체 흐름을 다시 볼 수 있어요.</div>`;\n', '연결 안내');
ui = sub(ui, /<div class="lab">Claude 생각 깊이<\/div>[^\n]*\n/, '', '생각 깊이 줄');
ui = sub(ui, /<li>Claude는 상대 턴마다[^<]*<\/li>/, '<li>상대는 규칙 기반 AI(정해진 우선순위로 수를 고르는 방식)가 둡니다. 실제 사람보다 단순하게 플레이해요.</li>', '범위 안내');
ui = sub(ui, /const rv = reviewState === "idle" && !claudeOn\(\) \? `[^`]*`\n\s*: `/, 'const rv = !claudeOn() ? `` : `', '복기 안내');
ui = sub(ui, '끝나면 복기</small>', '규칙 기반 AI 상대</small>', '시작 버튼 부제');
ui = sub(ui, 'Claude', 'AI', '이름 바꾸기', true);
const SIM_SRC = { core: r('sim-src/core.js').split('Claude').join('AI'), cards: r('sim-src/cards.js'), ai: r('sim-src/ai.js').split('Claude').join('AI'), ui };
const stripExports = s => s.replace(/if \(typeof module !== "undefined"\) module\.exports = [^;]+;/g, '');

const IMGS = [];
if (!DUMP) {
  fs.rmSync(p.join(OUT, 'cards'), { recursive: true, force: true });
  if (WITH_IMAGES) {
    fs.mkdirSync(p.join(OUT, 'cards'));
    for (const f of fs.readdirSync(p.join(BOARD, 'cards')).filter(f => f.endsWith('.webp')).sort()) { fs.copyFileSync(p.join(BOARD, 'cards', f), p.join(OUT, 'cards', f)); IMGS.push(f.slice(0, -5)); }
    // 유저 자작덱 빌더용: board/cards 에 없는 나머지 카드 이미지(pool-build.js --img 로 받음)
    const PIMG = p.join(__dirname, 'pool-src', 'img');
    if (fs.existsSync(PIMG)) for (const f of fs.readdirSync(PIMG).filter(f => f.endsWith('.webp')).sort()) if (!IMGS.includes(f.slice(0, -5))) { fs.copyFileSync(p.join(PIMG, f), p.join(OUT, 'cards', f)); IMGS.push(f.slice(0, -5)); }
  }
}

/* ---------- 데이터 번역 ---------- */
const DECKS = JSON.parse(r('decks.json')), META = JSON.parse(r('meta.json')), GLOSS = JSON.parse(r('glossary.json'));
const DB = JSON.parse(r('sim-src/db.json'));
const KO_NAMES = JSON.parse(r('kr-official-names.json')), CARD_IMG = JSON.parse(r('card-images.json'));
// 카드 효과 요약(한국어, cards.js 의 k/ki)을 카드 검색에 쓰려고 정의를 읽어 둔다
const DEFS = (() => {
  global.SIM_DB = DB; const X = require(p.join(BOARD, 'sim-src', 'core.js'));
  const D = require(p.join(BOARD, 'sim-src', 'cards.js'))(X); delete global.SIM_DB; return D;
})();
for (const c of Object.values(DB)) { c.eff = ''; c.inh = ''; }  // 카드 효과 원문(일본어) 제거
const TR = Object.assign({}, J('meta.tr.json'), ...fs.readdirSync(p.join(I18N, 'decks')).filter(f => f.endsWith('.json')).sort().map(f => J('decks/' + f)));
// 한국어 문장 다듬기(2026-12-18): 원본(board)은 매일 갱신되므로 건드리지 않고, 원문이 그대로일 때만 고친 문장으로 바꾼다. {경로: [원문, 고친 문장]}
const KOFIX = fs.existsSync(p.join(I18N, 'ko-fix.json')) ? J('ko-fix.json') : {};
const KODECKS = JSON.parse(JSON.stringify(DECKS)), KOMETA = JSON.parse(JSON.stringify(META));
{ let ok = 0, stale = 0;
  for (const [path, [o, n]] of Object.entries(KOFIX)) {
    const [root, ...ks] = path.split('/'); let t = root === 'decks' ? KODECKS : KOMETA; const last = ks.pop();
    for (const k of ks) t = t && t[k];
    if (t && t[last] === o) { t[last] = n; ok++; } else stale++;
  }
  // 경로가 밀렸을 때(덱 끼워 넣기·로그 앞에 추가 등): 원문이 똑같은 문장을 찾아 한 번 더 적용
  if (stale) {
    const byText = new Map();
    for (const [o, n] of Object.values(KOFIX)) { if (o === n) continue; byText.set(o, byText.has(o) && byText.get(o) !== n ? null : n); }
    let moved = 0;
    const walk = o => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { const n = byText.get(v); if (n) { o[k] = n; moved++; } } else walk(v); } };
    walk(KODECKS); walk(KOMETA);
    if (moved) { ok += moved; stale = Math.max(0, stale - moved); }
  }
  if (Object.keys(KOFIX).length) console.log(`한국어 다듬기 ${ok}건 적용` + (stale ? `, 원문이 바뀌어 건너뜀 ${stale}건` : ''));
}
const GTR = J('glossary.tr.json'), SWAP = J('swapnames.json'), EN = J('cardnames-en.json');
const UI_S = Object.assign({}, ...fs.readdirSync(p.join(I18N, 'sim')).filter(f => f.endsWith('.json')).sort().map(f => J('sim/' + f)));
const PRE = {
  ui: [['>진화원 ${ss.length}장<', '>진화원 수: ${ss.length}<']],
  core: [['${who(G, p)} 차례 (메모리', '${who(G, p)}차례 (메모리']],
  cards: [['`진화원 ${n}장(아래부터) 폐기할 상대 디지몬`', '`진화원 폐기(아래부터 ${n}장): 상대 디지몬 선택`']],
};
const UI_F = k => Object.assign({}, UI_S, fs.existsSync(p.join(I18N, 'sim', k + '.json')) ? J('sim/' + k + '.json') : {});

const POPUPJ = fs.existsSync(p.join(__dirname, 'site-src', 'popup.json')) ? JS('popup.json') : null;
const UIJ = JS('ui.json'), EXTRA = JS('extra.json'), MUJ = JS('matchups.json'), SIMM = JS('sim-matrix.json');

// X 「오늘의 티어」 공유 문장(모든 언어 페이지에서 같은 일본어 본문)
function xShare() {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(META.updated || ''); const md = m ? `${+m[2]}/${+m[3]}` : '';
  const s = DECKS.filter(d => d.tier === 'S').map(d => d.jp).join('／');
  const text = `【${md} ティア表】\nS：${s}\nDaily tier / 오늘의 티어\nvia @digitamer96\n#デジモンアリシオン #アリシオン攻略ノート`;
  return 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&amp;url=' + encodeURIComponent(SITE_URL);
}

// 메인 3페이지 검색 제목·설명: 갱신 날짜와 S티어 덱 수를 빌드 때 계산(날짜를 못 읽으면 고정 문구)
function seoText(lang, U) {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(META.updated || '');
  if (!m || !U.seo_title || !U.seo_desc) return { title: U.page_title, desc: U.page_desc };
  const d = lang === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1] + ' ' + (+m[3]) : `${+m[2]}/${+m[3]}`;
  const v = { d, n: DECKS.filter(x => x.tier === 'S').length, t: DECKS.length };
  const f = s => s.replace(/\{([dnt])\}/g, (_, k) => v[k]);
  return { title: f(U.seo_title), desc: f(U.seo_desc) };
}

// 카드 이름: ja=일본어판, en=영어판(cardnames-en.json), ko=한국어판 공식명(없으면 시뮬 DB의 한글 이름)
function nameOf(lang, no, jp) {
  if (lang === 'ja') { const n = jp || (DB[no] && DB[no].jp) || (CARD_IMG[no] && CARD_IMG[no].jp); if (!n) throw new Error('일본어 카드명 없음: ' + no); return n; }
  if (lang === 'en') { const n = EN[no] || (JS('pool.json').find(c => c.no === no) || {}).en; if (!n) throw new Error('영어 카드명 없음: ' + no + ' ' + (jp || '')); return n; }
  const n = (DB[no] && DB[no].kr) || KO_NAMES[no]; if (!n) throw new Error('한국어 카드명 없음: ' + no); return n;
}
// 한국어 페이지 문장 부호: 원본에 섞여 들어오는 일본식 낫표를 작은따옴표로(카드 이름 키 jp 는 그대로)
function koMarks(o) {
  if (typeof o === 'string') return HANGUL.test(o) ? o.replace(/[「『]/g, "'").replace(/[」』]/g, "'") : o;
  if (Array.isArray(o)) return o.map(koMarks);
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, koMarks(v)]));
  return o;
}
function data(lang) {
  if (lang === 'ko') return { decks: koMarks(KODECKS), meta: koMarks(KOMETA), gloss: GLOSS, miss: [] };
  const li = LI[lang], miss = [];
  const decks = JSON.parse(JSON.stringify(DECKS)), meta = JSON.parse(JSON.stringify(META));
  for (const [path, v] of Object.entries(TR)) { const [root, ...rest] = path.split('/'); setPath(root === 'decks' ? decks : meta, rest.join('/'), v[li]); }
  const fixCards = d => { d.eggs.forEach(e => e[3] = nameOf(lang, e[1], e[2])); d.main.forEach(c => c[4] = nameOf(lang, c[2], c[3])); };
  for (const d of decks) {
    fixCards(d); (d.variants || []).forEach(fixCards);
    d.swaps.forEach(s => { const jp = s[0].replace(/\s*[A-Z]+\d*-\d+\s*$/, '').trim(); const n = SWAP[jp]; if (!n) throw new Error('대체 카드 이름 없음: ' + s[0]); s[1] = n[li]; });
  }
  meta.krUnverified = [];
  const gloss = {};
  for (const [k, v] of Object.entries(GLOSS)) { const g = GTR[k]; if (!g) { miss.push(['glossary', k]); continue; } gloss[g[lang][0]] = g[lang][1]; }
  hangulLeft(decks, 'decks', miss); hangulLeft(meta, 'meta', miss); hangulLeft(gloss, 'glossary', miss);
  return { decks, meta, gloss, miss };
}

/* ---------- 티어 변동 기록 ---------- */
const HIST_F = p.join(SRC, 'tier-history.json');
const HISTJ = JSON.parse(fs.readFileSync(HIST_F, 'utf8'));
const PER = Object.fromEntries(LANGS.map(l => [l, data(l)]));
// 기록 문장의 줄표(—)를 언어별 문장 부호로: 괄호 밖은 문장을 끊고, 괄호 안은 쉼표류로
function dashFix(lang, s) {
  if (typeof s !== 'string' || s.indexOf('—') < 0) return s;
  let out = '', depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '（') depth++;
    if ((c === ')' || c === '）') && depth) depth--;
    if (c !== '—') { out += c; continue; }
    out = out.replace(/[\s。.]+$/, ''); let j = i + 1; while (s[j] === ' ') j++;
    if (depth) out += lang === 'ja' ? '、' : lang === 'en' ? '; ' : ', ';
    else if (lang === 'ja') out += '。';
    else { out += '. '; if (lang === 'en' && s[j]) { out += s[j].toUpperCase(); j++; } }
    i = j - 1;
  }
  return out;
}
for (const l of LANGS) {
  const m = PER[l].meta;
  (m.log || []).forEach(e => { e[1] = dashFix(l, e[1]); });
}
(function updateHistory() {
  const E = HISTJ.entries, today = (/(\d{4}-\d{2}-\d{2})/.exec(META.updated || '') || [])[1];
  const now = Object.fromEntries(DECKS.map(d => [d.id, d.tier]));
  const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  const last = E[E.length - 1];
  if (today && (!last || !same(last.tiers, now))) {
    if (last && last.date === today) last.tiers = now; else E.push({ date: today, tiers: now });
  }
  // 나중에 덱이 빠져도 이름을 보여 줄 수 있게, 기록된 덱 이름을 3개 국어로 남겨 둔다
  for (const e of E) { e.names = e.names || {}; for (const id of Object.keys(e.tiers)) if (!e.names[id]) { const i = DECKS.findIndex(d => d.id === id); if (i >= 0) e.names[id] = Object.fromEntries(LANGS.map(l => [l, PER[l].decks[i].name])); } }
  if (!DUMP) fs.writeFileSync(HIST_F, JSON.stringify(HISTJ, null, 1) + '\n');
})();

/* ---------- 공개 페이지 데이터 ---------- */
const T0 = fs.readFileSync(p.join(SRC, TPLF), 'utf8');
if (HANGUL.test(T0)) throw new Error('site-src/template.html 에 한국어가 있음(문구는 ui.json 으로): ' + T0.match(/.{20}[가-힣]+.{20}/)[0]);
const NO_EFFECT = '효과 없음';
const KIND = { '예정': 'soon', '진행 중': 'live', '주의': 'warn', '점검 중': 'warn' };

const POOLJ = JS('pool.json');  // 카드풀 전체(카드 검색 장수 표시)
// 카드 효과 요약(대전 연습 자료에 없는 카드)(site-src/card-effects.json)을 공개용 pool.json 에 붙인다. x = {ja,en,ko:[효과, 진화원 효과]}
function poolOut() {
  const FX = JS('card-effects.json'), left = new Set(Object.keys(FX).filter(k => k !== '_note'));
  const a = POOLJ.map(c => { const f = FX[c.no]; if (!f) return c; left.delete(c.no); return { ...c, cost: f.cost, dp: f.dp, x: { ja: f.ja, en: f.en, ko: f.ko } }; });
  if (left.size) throw new Error('card-effects.json: 카드풀에 없는 번호 ' + [...left].join(', '));
  return a;
}
const POOLNM = Object.fromEntries(POOLJ.map(c => [c.no, c]));
function siteData(lang, D, segMiss) {
  const UI = {}; for (const [k, v] of Object.entries(UIJ)) if (k !== '_note') UI[k] = v[lang];
  const tr = s => lang === 'ko' ? s : JSON.parse(trCode(JSON.stringify(s), UI_F('cards'), lang, 'card-effect', segMiss));
  // 카드 검색 목록: 공략집 덱에 들어간 카드(시뮬 DB) 전부
  const usedBy = {};
  for (const d of DECKS) { for (const e of d.eggs) (usedBy[e[1]] = usedBy[e[1]] || new Set()).add(d.id); for (const c of d.main) (usedBy[c[2]] = usedBy[c[2]] || new Set()).add(d.id); }
  const cards = Object.values(DB).filter(c => !c.no.startsWith('TOKEN')).map(c => {
    const def = DEFS[c.no] || {};
    return { no: c.no, n: nameOf(lang, c.no, c.jp), jp: c.jp, en: nameOf('en', c.no, c.jp), ko: nameOf('ko', c.no, c.jp), c: c.colors || [], t: c.type, lv: c.lv || null, cost: c.cost != null ? c.cost : null, dp: c.dp || null,
      k: def.k ? tr(def.k) : '', ki: def.ki ? tr(def.ki) : '', d: [...(usedBy[c.no] || [])] };
  }).sort((a, b) => a.no.localeCompare(b.no, 'en', { numeric: true }));
  // 추가 데이터: 3개 국어 → 이 언어, 커뮤니티 레시피·키 카드 이름 채우기
  const X = pick(EXTRA, lang);
  // 출처 이름 가운데 기사 제목이 아니라 우리가 붙인 설명은 언어에 맞춘다
  const noticeSrc = { ja: 'DCinside（ゲーム内のお知らせ）', en: 'DCinside (in-game notice, Korean)', ko: '디시 갤러리(게임 내 공지 캡처)' };
  for (const list of [X.pack.src, X.future.src]) (list || []).forEach(e => { if (e[0] === noticeSrc.ja) e[0] = noticeSrc[lang]; });
  X.future.names = Object.fromEntries(Object.entries(EXTRA.future.names).map(([no, a]) => [no, a[{ ja: 0, en: 1, ko: 2 }[lang]]]));
  // 5탄 정리의 예상 덱: 카드 번호만 적힌 리스트에 이 언어 카드 이름을 채운다
  for (const s of X.pack.sets || []) for (const t of s.tiers) for (const d of t.decks) {
    for (const no of d.keys) if (!DB[no]) X.future.names[no] = POOLNM[no][lang];
    for (const l of d.lists || []) for (const k of ['eggs', 'main']) l[k] = l[k].map(([no, n]) => [no, n, POOLNM[no][lang]]);
  }
  for (const c of X.community) {
    for (const no of c.keys || []) if (!DB[no]) X.future.names[no] = nameOf(lang, no);
    if (c.recipe) { const R = c.recipe; R.eggs = R.eggs.map(([no, n]) => [no, n, nameOf(lang, no)]); R.main = R.main.map(([no, n]) => [no, n, nameOf(lang, no)]); }
  }
  // 상성표
  const pairs = {}; for (const [k, v] of Object.entries(MUJ.pairs)) pairs[k] = { r: v.r, ev: v.ev, t: v[lang] };
  // 승률을 계산한 뒤 본 레시피가 바뀐 덱은 숨긴다(다시 계산: node src/board/sim-src/tests/matrix.js 1000 <날짜>)
  const simOk = id => { const d = DECKS.find(x => x.id === id); return !!d && SIMM.sig[id] === deckSig(d); };
  MUJ.decks.filter(id => !simOk(id)).forEach(id => { if (lang === 'ko') console.warn('AI 대전 승률 숨김(레시피가 바뀜, matrix.js 다시 돌리기): ' + id); });
  const sim = {}; for (const a of MUJ.decks) for (const b of MUJ.decks) if (a !== b && simOk(a) && simOk(b) && SIMM.M[a] && SIMM.M[a][b] != null) sim[a + '|' + b] = SIMM.M[a][b];
  const matchups = { decks: MUJ.decks, short: pick(MUJ.short, lang), checked: MUJ.checked, pairs, sim, simN: SIMM.n.toLocaleString('en-US') };
  const history = HISTJ.entries.map(e => ({ date: e.date, tiers: e.tiers, names: Object.fromEntries(Object.entries(e.names || {}).map(([id, n]) => [id, n[lang]])), note: e.note ? e.note[lang] : undefined }));
  const patchKind = {}; (META.patch ? META.patch.now : []).forEach((x, i) => { patchKind[D.meta.patch.now[i][0]] = KIND[x[0]] || 'base'; });
  const footer = `<h2>${UI.foot_h}</h2><p>${UI.foot_p1}</p><p>${UI.foot_p2}</p><p>${UI.foot_p3}</p>` +
    `<div class="fbs"><a class="fb" href="${feedbackUrl(UI)}" target="_blank" rel="noopener">${UI.foot_fb}</a></div>` +
    `<p>${UI.foot_x} <span class="nob" lang="ja">#デジモンアリシオン</span></p><p>${UI.foot_stats}</p><small>${UI.foot_small}</small>`;
  const popup = POPUPJ && POPUPJ.on ? pick(POPUPJ, lang) : null;
  return { ui: UI, lang, ud: UD, extra: X, matchups, history, cards, poolN: POOLJ.length, newSets: EXTRA.pack.codes, footer, patchKind, noEffect: tr(NO_EFFECT), popup };
}

/* ---------- 덱별 정적 페이지(2026-12-15 일본 검색 유입): deck/<id>.html(일), deck/<id>-en.html, deck/<id>-ko.html ---------- */
// 첫 화면 글자를 미리 넣어 둔다. 스크립트가 늦게 돌아도 아래 내용이 밀리지 않게(화면 밀림 방지). 스크립트가 같은 자리를 다시 그린다.
// 머리글 이름 옆 시즌 표시. 시즌 번호·기간은 template.html 의 RANK_NO·RANK_START·RANK_END
const cstT = k => (new RegExp('\\b' + k + '="?([^",;]+)').exec(T0) || [])[1];
const seasonOn = Date.now() >= Date.parse(cstT('RANK_START')) && Date.now() < Date.parse(cstT('RANK_END'));
const brandTxt = U => `<span class="brt"><span>ALYSION GUIDE</span>${seasonOn ? `<span class="ssn">${escH(U.brand_season.replace('{n}', cstT('RANK_NO')))}</span>` : ''}</span>`;
// 운영법 단계 나누기: template.html 의 STEPFN 구역을 그대로 쓴다(한 벌만 관리)
const stepHtml = new Function(/\/\*STEPFN\*\/([\s\S]*?)\/\*END STEPFN\*\//.exec(T0)[1] + ';return stepHtml;')();
function firstPaint(U, SD) {
  const fill = (k, o) => escH(U[k]).replace(/\{(\w+)\}/g, (m, x) => x in o ? o[x] : m);
  const cst = k => (new RegExp('\\b' + k + '="([^"]+)"').exec(T0) || [])[1];
  const now = Date.now(), inSeason = now >= Date.parse(cst('RANK_START')) && now < Date.parse(cst('RANK_END'));
  const no = (/\bRANK_NO=(\d+)/.exec(T0) || [])[1], pu = SD.popup;
  const nav = [['tier', 'nav_tier'], ['matchup', 'nav_mu'], ['start', 'nav_start'], ['ud', 'nav_decks'], ['cards', 'nav_card'], ['future', 'nav_fut'], ['info', 'nav_news']];
  return {
    __SSUB__: escH(U.subtitle),
    __SSTATS__: [fill('stat_upd', { d: `<b>${escH(String(META.updated).replace(/ KST$/, ''))}</b>` }), fill('stat_decks', { n: `<b>${DECKS.length}</b>` }), fill('stat_cards', { n: `<b>${SD.poolN}</b>` })].map(x => `<span>${x}</span>`).join(''),
    __SCTA__: `<button type="button" class="pri">${escH(U.cta_sim)}</button><a href="#opp">${escH(U.nav_opp)}</a><a href="#record">${escH(U.nav_wl)}</a>`,
    __SSEASON__: inSeason ? `><b>SEASON ${no}</b><span>${escH(U.season_span)}</span><em>&nbsp;</em><div class="sg" aria-hidden="true"><i></i></div>` : ' hidden>',
    __SNAV__: nav.map(([id, k]) => `<a href="#${id}"><span>${escH(U[k])}</span></a>`).join(''),
    __SNBAR__: pu && pu.title && !(pu.until && now > Date.parse(pu.until + 'T23:59:59+09:00')) ? `>${pu.badge ? `<span class="nb-b">${escH(pu.badge)}</span>` : ''}<span class="nb-t">${escH(pu.title)}</span><button type="button" class="nb-m">${escH(U.nb_more)} ›</button>` : ' hidden>',
    __STIER__: escH(U.sec_tier), __SBASIS__: escH(U.tier_basis_h),
    __SFILTERS__: `<button class="chip" type="button" aria-pressed="true">${escH(U.all)} ${DECKS.length}</button>`,
  };
}
const DTPL = fs.readFileSync(p.join(SRC, 'deck.html'), 'utf8');
if (HANGUL.test(DTPL)) throw new Error('site-src/deck.html 에 한국어가 있음');
const TIER_ORDER = { S: 0, A: 1, B: 2, C: 3 };
const DECK_IDS = DECKS.map(d => d.id).sort((a, b) => TIER_ORDER[DECKS.find(d => d.id === a).tier] - TIER_ORDER[DECKS.find(d => d.id === b).tier]);
const deckFile = (id, l) => `deck/${id}${l === 'ja' ? '' : '-' + l}.html`;
const deckUrl = (id, l) => SITE_URL + deckFile(id, l);
const homeOf = l => PAGE[l] === 'index.html' ? './' : PAGE[l];
const stripT = s => String(s || '').replace(/\{\{|\}\}/g, '');
const textOnly = s => stripT(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const fillT = (s, v) => { for (const [a, b] of Object.entries(v)) s = s.split('{' + a + '}').join(b); return s; };
function deckLinks(lang, D, prefix, cur) {  // prefix: 메인 페이지 'deck/', 덱 페이지 ''
  return DECK_IDS.filter(id => id !== cur).map(id => { const d = D.decks.find(x => x.id === id);
    return `<li><a href="${prefix}${p.basename(deckFile(id, lang))}" style="--tc:var(--${d.tier.toLowerCase()})"><b>${d.tier}</b>${escH(d.name)}</a></li>`; }).join('');
}
// 덱·카드 이름은 뜻이 나뉘는 곳에서만 줄을 바꾼다(라이즈|그레이몬, メタル|グレイモン, Metal|Greymon). 괄호·하이픈으로 묶인 말은 한 줄로
// 머리글 로고(직접 그린 로고 그림). 원본: site-src/logo.svg, 탭 아이콘: icon.svg·icon-96.png·icon-180.png
const LOGO = fs.readFileSync(p.join(SRC, 'logo.svg'), 'utf8').trim().replace(/<metadata>[\s\S]*?<\/metadata>/g, '').replace(/ xmlns:c2pa="[^"]*"/, '').replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg aria-hidden="true" focusable="false"');
const NAME_BR = {
  ja: '([一-龥ァ-ヶー]{2})(グレイモン|ガルルモン|ドラモン|カブテリモン|エンジェモン|エンジェウーモン|ヘッグモン|レオモン|コントロール|ブリガード|ラッシュ|フォース|ヘブンズ|エスパーダ|ジャベリン|モン)',
  ko: '([가-힣]{2})(그레이몬|가루몬|드라몬|캅테리몬|엔젤몬|엔젤우몬|레오몬)',
  en: '([a-z]{2})([A-Z][a-z]{3,})',
};
const nbH = (lang, s) => '<span class="nb">' + escH(s).split(/([(（][^()（）]{1,14}[)）])/).map((x, i) => i % 2 ? `<wbr><span class="nob">${x.replace('ルーキー', 'ルーキー<wbr>')}</span>`
  : x.replace(new RegExp(NAME_BR[lang], 'g'), '$1<wbr>$2').replace(/[A-Za-z]+-[A-Z][a-z]+/g, '<span class="nob">$&</span>').replace(/([A-Za-z][a-z]{5,})(mon)\b/g, '$1&shy;$2')).join('') + '</span>';
// 메인 티어표 미리 그리기(2026-12-21 검색 유입): JS 가 그리기 전에도 덱 이름·요약·덱 페이지 링크가 HTML 에 있음. JS 의 renderTiers() 가 곧바로 덮어씀
const nameH = (lang, n) => { const m = /^(.*?)(\s*[(（][^()（）]*[)）])$/.exec(n); return m ? nbH(lang, m[1]) + `<span class="px">${nbH(lang, m[2])}</span>` : nbH(lang, n); };
function tierStatic(lang, D) {
  const IMGSET = new Set(IMGS);
  return ['S', 'A', 'B', 'C'].map(t => { const ds = DECK_IDS.map(id => D.decks.find(x => x.id === id)).filter(d => d.tier === t); if (!ds.length) return '';
    return `<div class="tier"><div class="tl ${t}">${t}</div><div class="tiles">` + ds.map(d => `<a class="tile" href="deck/${p.basename(deckFile(d.id, lang))}">` +
      `<span class="art">${IMGSET.has(d.key) ? `<img src="cards/${d.key}.webp" alt="" loading="lazy" decoding="async">` : ''}<span class="dots">${d.colors.map(c => `<span class="dot" style="background:var(--${c})"></span>`).join('')}</span></span>` +
      `<span class="bd"><span class="nm">${nameH(lang, d.name)}</span><span class="sub">${escH(d.type)}</span><span class="sum">${escH(textOnly(d.summary))}</span></span></a>`).join('') + `</div></div>`; }).join('');
}
function buildDeckPages(lang, D, SD) {
  const U = SD.ui, X = SD.extra, IMGSET = new Set(IMGS), out = [];
  const T = (k, v) => { const s = U[k]; if (s == null) throw new Error('ui.json 키 없음: ' + k); return v ? fillT(s, v) : s; };
  const nav = id => LANGS.map(l => `<a href="${p.basename(deckFile(id, l))}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="page"' : ''}>${LABEL[l]}</a>`).join('');
  const fonts = `https://fonts.googleapis.com/css2?family=${FONTS[lang][0]}&family=Chakra+Petch:wght@600;700&display=swap`;
  const cimg = (no, name, n) => IMGSET.has(no)
    ? `<li><img src="../cards/${no}.webp" alt="${escH(name)}" width="250" height="350" loading="lazy" decoding="async"><span class="n">×${n}</span><span class="nm">${nbH(lang, name)}</span><span class="no">${no}</span></li>`
    : `<li class="noimg"><span class="n">×${n}</span><span class="nm">${nbH(lang, name)}</span><span class="no">${no}</span></li>`;
  const cards = (eggs, main) => {
    const groups = [[T('g_egg'), eggs.map(e => [e[0], e[1], e[3]])]];
    ['d', 't', 'o'].forEach(k => { const g = main.filter(c => c[0] === k).map(c => [c[1], c[2], c[4]]); if (g.length) groups.push([T('type_' + k), g]); });
    return groups.map(([g, cs]) => `<div class="grp"><h3><span>${escH(g)}</span><span>${cs.reduce((a, c) => a + c[0], 0)}</span></h3><ul class="cgrid">${cs.map(c => cimg(c[1], c[2], c[0])).join('')}</ul></div>`).join('');
  };
  const codeRow = (code, note) => `<div class="code"><b>${escH(code)}</b><button type="button" class="btn" data-code="${escH(code)}" data-ok="${escH(T('dp_copied'))}">${escH(T('copy_code'))}</button></div><p class="hint">${escH(note)}</p>`;
  for (const id of DECK_IDS) {
    const d = D.decks.find(x => x.id === id);
    const name = d.name, url = deckUrl(id, lang);
    const mT = d.main.reduce((a, c) => a + c[1], 0), eT = d.eggs.reduce((a, c) => a + c[0], 0);
    const vc = (d.variants || []).filter(v => v.code), offc = X.codes[id] || [];
    const title = T('dp_title', { n: name }), h1 = T('dp_h1', { n: name });
    const desc = clip(T('dp_desc', { n: name, t: d.tier, s: textOnly(d.summary) }), lang === 'en' ? 200 : 120);
    const L = (k, body) => body ? `<h3>${escH(T(k))}</h3>${body}` : '';
    const steps = [['st_mull', d.mulligan], ['st_early', d.early], ['st_mid', d.mid], ['st_late', d.late], ['st_win', d.win]].filter(x => x[1]);
    let body = `<p class="summary">${stripT(d.summary)}</p>`;
    // 레시피·덱 코드 먼저
    body += `<section id="recipe"><h2>${escH(T('s_recipe'))}</h2><div class="codebox"><p class="k">${escH(T('deck_code'))}</p>` +
      (d.code ? codeRow(d.code, T('code_this')) : `<p class="hint">${escH(T(vc.length ? 'code_none_main' : 'code_none'))}</p>`) +
      vc.map(v => codeRow(v.code, T('code_var', { n: v.name }))).join('') +
      (offc.length ? `<h3>${escH(T('code_off_h'))}</h3>` + offc.map(c => codeRow(c.code, c.label)).join('') : '') +
      `<p class="hint">${escH(T('code_how'))}</p></div>` +
      `<p class="total">${T('recipe_total', { m: `<b>${mT}</b>`, e: `<b>${eT}</b>`, cp: escH(/\d/.test(d.cp || '') ? d.cp : d.cpEst ? T('cp_about', { n: d.cpEst.toLocaleString('en-US') }) : '—') })}${d.recipeDate ? ' · ' + escH(T('recipe_date', { d: d.recipeDate })) : ''}</p>` +
      cards(d.eggs, d.main) +
      ((d.variants || []).length ? `<h3>${escH(T('variants', { n: d.variants.length }))}</h3>` + d.variants.map(v => {
        const m = v.main.reduce((a, c) => a + c[1], 0), e = v.eggs.reduce((a, c) => a + c[0], 0);
        return `<details><summary>${escH(v.name)} <small>(${escH(v.src[2])} · ${escH(T('me_short', { m, e }))})</small></summary>${cards(v.eggs, v.main)}<p class="hint">${escH(T('src_label'))} <a href="${escH(v.src[1])}" rel="noopener">${escH(v.src[0])}</a></p></details>`; }).join('') : '') +
      `</section>`;
    body += `<a class="open" href="../${homeOf(lang)}#${id}">${escH(T('dp_open'))}</a>`;
    { const st = T('dp_share_text', { n: name, t: d.tier }) + '\n#デジモンアリシオン';
      body += `<div class="share" role="group" aria-label="${escH(T('share_h'))}"><a class="sbtn x" href="https://x.com/intent/post?text=${encodeURIComponent(st)}&amp;url=${encodeURIComponent(url)}&amp;via=digitamer96" target="_blank" rel="noopener">${escH(T('share_x'))}</a>` +
        (lang === 'ja' ? `<a class="sbtn line" href="https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}" target="_blank" rel="noopener">${escH(T('share_line'))}</a>` : '') +
        `<button type="button" class="sbtn" data-code="${escH(url)}" data-ok="${escH(T('share_copied'))}">${escH(T('share_copy'))}</button>` +
        `<button type="button" class="sbtn more" data-share="${escH(url)}" data-title="${escH(title)}" hidden>${escH(T('share_more'))}</button></div>`; }
    body += `<section id="play"><h2>${escH(T('s_play'))}</h2>` + L('plain', d.plain ? `<p>${stripT(d.plain)}</p>` : '') +
      `<h3>${escH(T('steps'))}</h3><ol class="stp">${steps.map(([k, v], i) => `<li><div class="stp-h"><span class="no" aria-hidden="true">${i + 1}</span><div><b>${escH(T(k))}</b><small>${escH(T(k + '_s'))}</small></div></div><div class="stp-b">${stepHtml(v, stripT)}</div></li>`).join('')}</ol>` +
      (d.keep ? `<div class="callout"><h3>${escH(T('keep'))}</h3><p>${stripT(d.keep)}</p></div>` : '') +
      (d.mistakes && d.mistakes.length ? `<div class="callout bad"><h3>${escH(T('mistakes'))}</h3><ul>${d.mistakes.map(m => `<li>${stripT(m)}</li>`).join('')}</ul></div>` : '') + `</section>`;
    body += `<section id="counter"><h2>${escH(T('s_counter'))}</h2>` + L('weak', `<ul>${d.weak.map(w => `<li>${stripT(w)}</li>`).join('')}</ul>`) +
      (d.vs && d.vs.length ? L('vs_moments', `<dl class="vs">${d.vs.map(v => `<dt>${escH(T('situation'))}: ${stripT(v[0])}</dt><dd>${stripT(v[1])}</dd>`).join('')}</dl>`) : '') +
      L('counter_sum', `<ul>${d.counter.map(w => `<li>${stripT(w)}</li>`).join('')}</ul>`) + `</section>`;
    body += `<section id="swap"><h2>${escH(T('s_swap'))}</h2>` + (d.swaps && d.swaps.length ? `<ul>${d.swaps.map(s => `<li><b>${escH(s[1])}</b> <small>${escH(s[0])}</small><br>${escH(stripT(s[2]))}</li>`).join('')}</ul>` : `<p class="hint">${escH(T('no_swaps'))}</p>`) + `</section>`;
    body += `<section id="src"><h2>${escH(T('src_h'))}</h2><ul>${d.src.map(([n, u, dt]) => `<li><a href="${escH(u)}" rel="noopener">${escH(n)}</a> (${escH(dt)})</li>`).join('')}</ul><p class="hint">${escH(T('upd_at', { d: D.meta.updated }))}</p></section>`;
    body += `<section id="others"><h2>${escH(T('dp_others'))}</h2><ul class="others">${deckLinks(lang, D, '', id)}</ul></section>`;
    const crumb = `<li><a href="../${homeOf(lang)}">${escH(U.title)}</a></li><li><a href="../${homeOf(lang)}#tier">${escH(T('dp_crumb'))}</a></li><li aria-current="page">${escH(name)}</li>`;
    const chips = `<span class="chip t" style="--tf:var(--${d.tier.toLowerCase()}-f)">${escH(T('tier_badge', { t: d.tier }))}</span>` + d.colors.map(c => `<span class="dot" style="background:var(--${c})" title="${escH(T('c_' + c))}"></span>`).join('') + `<span class="chip">${escH(d.type)}</span>`;
    const al = (X.aliases[id] || []);
    const alt = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${deckUrl(id, l)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${deckUrl(id, 'ja')}">\n<link rel="canonical" href="${url}">`;
    const home = SITE_URL + (PAGE[lang] === 'index.html' ? '' : PAGE[lang]);
    const ld = [{ '@context': 'https://schema.org', '@type': 'Article', headline: h1, description: desc, inLanguage: lang, url, mainEntityOfPage: url,
      dateModified: (/(\d{4}-\d{2}-\d{2})/.exec(D.meta.updated || META.updated || '') || [])[1], image: IMGSET.has(d.key) ? SITE_URL + 'cards/' + d.key + '.webp' : SITE_URL + 'og.jpg',
      author: { '@type': 'Person', name: 'digitamer96', url: X_URL }, about: { '@type': 'VideoGame', name: 'DIGIMON ALYSION' } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: U.title, item: home }, { '@type': 'ListItem', position: 2, name: T('dp_crumb'), item: home + '#tier' }, { '@type': 'ListItem', position: 3, name, item: url }] }];
    const foot = `<p>${U.foot_p1}</p><p>${escH(T('img_credit'))}</p><p><a href="${feedbackUrl(U)}" target="_blank" rel="noopener">${escH(U.foot_fb)}</a></p>`;
    const rep = { __LANG__: lang, __TITLE__: escH(title), __DESC__: escH(desc), __URL__: url, __OGIMG__: SITE_URL + 'og.jpg', __OGLOCALE__: OG_LOCALE[lang], __SITENAME__: escH(U.title),
      __HREFLANG__: alt, __JSONLD__: jsonSafe(ld), __FONTS__: fonts.replace(/&/g, '&amp;'), __FBODY__: FONTS[lang][1], __LOGO__: LOGO, __BRANDTXT__: brandTxt(U), __HOME__: '../' + homeOf(lang), __LANGNAV__: nav(id),
      __CRUMB__: crumb, __KEYIMG__: IMGSET.has(d.key) ? `<img src="../cards/${d.key}.webp" alt="" width="250" height="350">` : '<span></span>', __EYEBROW__: escH(T('dp_eyebrow')), __HEADING__: escH(h1).replace(/([a-z]{4,})([A-Z])/g, '$1<wbr>$2'), __CHIPS__: chips,
      __AKA__: al.length ? `<p class="aka">${escH(T('dp_aka'))}${escH(al.join(' / '))}</p>` : '', __BODY__: body, __FOOT__: foot };
    const html = DTPL.replace(/__[A-Z]+__/g, m => { if (!(m in rep)) throw new Error('덱 페이지 자리 표시 값 없음: ' + m); return rep[m]; });
    if (lang !== 'ko') { const left = html.replace(/<nav class="langs"[\s\S]*?<\/nav>/, '').match(/.{0,30}[가-힣]+.{0,30}/g) || []; allMissing.push(...left.map(x => [lang, 'deck-page-left', x])); }
    out.push([deckFile(id, lang), html]);
  }
  return out;
}

/* ---------- 빌드 ---------- */
const allMissing = [];
/* 필요 CP 계산값: 공략 사이트에 표기가 없는 덱만. 등급별 합성 CP × 장수(Game8 표기가 있는 14덱과 7% 안쪽으로 맞음, 2026-12-24 확인).
   등급은 pool-src(digimoncard.io). 알리시온 번호(BD)는 등급 자료가 없어 200으로, 프로모(P)·스토리(SD)와 스타트 덱(ST)의 C·U는 0으로 센다. */
const RARITY = Object.assign({}, ...fs.readdirSync(p.join(__dirname, 'pool-src')).filter(f => /^(BT|ST)\d+\.json$/.test(f)).map(f => Object.fromEntries(JSON.parse(fs.readFileSync(p.join(__dirname, 'pool-src', f), 'utf8')).map(c => [c.id, String(c.rarity || '').toLowerCase()]))));
/* 레시피 지문: sim-matrix.json 의 sig 와 비교(matrix.js 의 sig 와 같은 식) */
const deckSig = d => [...d.eggs.map(e => e[1] + 'x' + e[0]), ...d.main.map(c => c[2] + 'x' + c[1])].sort().join(' ');
const CRAFT = { c: 40, u: 80, r: 200, sr: 800, sec: 2400 };
function cpEst(d) {
  let t = 0;
  for (const [no, n] of [...d.main.map(c => [c[2], c[1]]), ...d.eggs.map(c => [c[1], c[0]])]) {
    if (/^(P|SD)/.test(no)) continue;
    if (no.startsWith('BD')) { t += 200 * n; continue; }
    const v = CRAFT[RARITY[no]]; if (!v) return 0;   // 등급을 모르는 새 카드가 있으면 계산하지 않음
    if (no.startsWith('ST') && v < 200) continue;
    t += v * n;
  }
  return Math.round(t / 100) * 100;
}
/* 한국어: ')'·'!' 뒤에서 조사만 다음 줄로 떨어지지 않게 한다(U+2060) */
const glue = o => { for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') o[k] = v.replace(/([)\]!%])(?=[가-힣])/g, '$1\u2060'); else if (v && typeof v === 'object') glue(v); } };
for (const lang of LANGS) {
  const D = PER[lang]; allMissing.push(...D.miss.map(m => [lang, 'data', ...m]));
  // 시뮬레이터
  const db = JSON.parse(JSON.stringify(DB));
  if (lang !== 'ko') for (const [no, c] of Object.entries(db)) c.kr = no.startsWith('TOKEN') ? c.kr : nameOf(lang, no, c.jp);
  const segMiss = [];
  const SS = {};
  for (const [k, src0] of Object.entries(SIM_SRC)) {
    let src = src0;
    if (lang !== 'ko') for (const [a, b] of PRE[k] || []) src = sub(src, a, b, '번역 전 어순 정리');
    SS[k] = lang === 'ko' ? src : trCode(stripKoComments(src), UI_F(k), lang, 'sim/' + k, segMiss);
  }
  let sim = `/* DIGIMON ALYSION battle simulator · public build (generated by make-public.js) */\n(function(){\nconst SIM_DB=${jsonSafe(db)};\n${stripExports(SS.core)}\nconst SIM_CORE=CORE;\n${stripExports(SS.cards)}\nconst SIM_MAKE_DEFS=makeDefs;\n${stripExports(SS.ai)}\nconst SIM_MAKE_AI=makeAI;\n${stripExports(SS.ui)}\n})();\n`;
  if (lang !== 'ko') sim = trCode(sim, UI_S, lang, 'sim/db', segMiss);
  D.decks.forEach((d, i) => { if (!/\d/.test(DECKS[i].cp || '')) d.cpEst = cpEst(DECKS[i]); });
  const SD = siteData(lang, D, segMiss);
  if (lang === 'ko') { glue(D.meta); glue(D.decks); glue(SD.extra); glue(SD.matchups.pairs); }
  if (lang !== 'ko') {  // 한국어가 남으면 안 됨(카드 검색용 한국어 이름 c.ko 만 예외)
    const chk = JSON.parse(JSON.stringify(SD)); chk.cards.forEach(c => delete c.ko);
    hangulLeft(chk, 'site', []).forEach(m => segMiss.push(['site-data', ...m]));
  }
  allMissing.push(...segMiss.map(m => [lang, ...m]));
  if (DUMP) continue;
  const U = SD.ui;
  const href = l => PAGE[l] === 'index.html' ? './' : PAGE[l];
  const nav = LANGS.map(l => `<a href="${href(l)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="page"' : ''}>${LABEL[l]}</a>`).join('');
  const alt = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}${PAGE[l] === 'index.html' ? '' : PAGE[l]}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${SITE_URL}">\n<link rel="canonical" href="${SITE_URL}${PAGE[lang] === 'index.html' ? '' : PAGE[lang]}">`;
  const fonts = `https://fonts.googleapis.com/css2?family=${FONTS[lang][0]}&family=Chakra+Petch:wght@600;700&display=swap`;
  const SEO = seoText(lang, U);
  const rep = {
    __LANG__: lang, __TITLE__: escH(SEO.title), __DESC__: escH(SEO.desc), __URL__: SITE_URL + (PAGE[lang] === 'index.html' ? '' : PAGE[lang]), __SITE__: SITE_URL,
    __HREFLANG__: alt, __FONTS__: fonts.replace(/&/g, '&amp;'), __FBODY__: FONTS[lang][1], __LANGNAV__: nav, __XSHARE__: xShare(), __SIMF__: SIMF[lang],
    __HEADING__: escH(U.h1), __SITENAME__: escH(U.title), __SKIP__: escH(U.skip), __OGLOCALE__: OG_LOCALE[lang], __VERIFY__: VERIFY_META.map(m => m + '\n').join(''),
    __JSONLD__: jsonSafe({ '@context': 'https://schema.org', '@type': 'WebSite', name: U.page_title, alternateName: [U.title, 'DIGIMON ALYSION'], url: SITE_URL + (PAGE[lang] === 'index.html' ? '' : PAGE[lang]), inLanguage: lang, description: U.page_desc,
      dateModified: (/(\d{4}-\d{2}-\d{2})/.exec(META.updated || '') || [])[1], author: { '@type': 'Person', name: 'digitamer96', url: X_URL }, about: { '@type': 'VideoGame', name: 'DIGIMON ALYSION' } }),
    __LOGO__: LOGO, __BRANDTXT__: brandTxt(U), __NAMEBR__: `new RegExp(${JSON.stringify(NAME_BR[lang])},"g")`,
    __TIERSTATIC__: tierStatic(lang, D), ...firstPaint(U, SD),
    __DECKLINKS__: `<details><summary><h2 id="dl-h">${escH(U.dp_index_h)}</h2></summary><ul class="dlist">${deckLinks(lang, D, 'deck/', null)}</ul></details>`,
    __META__: jsonSafe(D.meta), __DECKS__: jsonSafe(D.decks), __GLOSS__: jsonSafe(D.gloss), __IMGS__: JSON.stringify(IMGS), __SITEDATA__: jsonSafe(SD),
  };
  const out = T0.replace(/__[A-Z]+__/g, m => { if (!(m in rep)) throw new Error('템플릿 자리 표시 값 없음: ' + m); return rep[m]; });
  if (lang !== 'ko') {
    const page = out.replace(/<nav class="langs"[\s\S]*?<\/nav>/, '').replace(/<script type="application\/json" id="data-site">[\s\S]*?<\/script>/, '');
    const left = page.match(/.{0,30}[가-힣]+.{0,30}/g) || [];
    const simLeft = sim.match(/.{0,30}[가-힣]+.{0,30}/g) || [];
    allMissing.push(...left.map(x => [lang, 'page-left', x]), ...simLeft.map(x => [lang, 'sim-left', x]));
  }
  fs.writeFileSync(p.join(OUT, PAGE[lang]), out);
  fs.writeFileSync(p.join(OUT, SIMF[lang]), sim);
  if (lang === LANGS[0]) { fs.rmSync(p.join(OUT, 'deck'), { recursive: true, force: true }); fs.mkdirSync(p.join(OUT, 'deck')); }
  const DP = buildDeckPages(lang, D, SD); for (const [f, h] of DP) fs.writeFileSync(p.join(OUT, f), h);
  console.log(lang, 'deck pages', DP.length);
  console.log(lang, PAGE[lang], out.length, 'bytes ·', SIMF[lang], sim.length, 'bytes');
}
if (!DUMP) {  // sitemap.xml(3개 국어 대체 주소 포함, lastmod = 원본 갱신일)
  const lm = (/(\d{4}-\d{2}-\d{2})/.exec(META.updated || '') || [])[1] || new Date().toISOString().slice(0, 10);
  const U2 = l => SITE_URL + (PAGE[l] === 'index.html' ? '' : PAGE[l]);
  const altL = LANGS.map(l => `    <xhtml:link rel="alternate" hreflang="${l}" href="${U2(l)}"/>`).join('\n') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}"/>`;
  fs.writeFileSync(p.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    LANGS.map(l => `  <url>\n    <loc>${U2(l)}</loc>\n    <lastmod>${lm}</lastmod>\n    <changefreq>daily</changefreq>\n${altL}\n  </url>`).join('\n') + '\n' +
    DECK_IDS.flatMap(id => LANGS.map(l => `  <url>\n    <loc>${deckUrl(id, l)}</loc>\n    <lastmod>${lm}</lastmod>\n    <changefreq>daily</changefreq>\n` + LANGS.map(k => `    <xhtml:link rel="alternate" hreflang="${k}" href="${deckUrl(id, k)}"/>`).join('\n') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${deckUrl(id, 'ja')}"/>\n  </url>`)).join('\n') + `\n</urlset>\n`);
}
if (!DUMP) { fs.copyFileSync(p.join(SRC, 'og.jpg'), p.join(OUT, 'og.jpg')); fs.writeFileSync(p.join(OUT, 'pool.json'), JSON.stringify(poolOut())); fs.writeFileSync(p.join(OUT, '.nojekyll'), ''); }
if (allMissing.length) {
  const uniq = [...new Map(allMissing.map(m => [m.slice(0, 3).join('|'), m])).values()];
  fs.writeFileSync(p.join(I18N, '_missing.txt'), uniq.map(m => m.join('\t')).join('\n') + '\n');
  console.error(`번역 없음 ${uniq.length}건 → i18n/_missing.txt`);
  if (!DUMP) process.exit(1);
} else { try { fs.unlinkSync(p.join(I18N, '_missing.txt')); } catch (_) { } console.log('번역 누락 없음'); REMAP.saveBase(BOARD, I18N); }
