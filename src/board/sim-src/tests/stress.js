// 모든 덱 조합 자동 대전(규칙 AI) + 무작위 선택 대전. 사용법: node stress.js [한 조합당 판 수] [무작위 판 수]
const path = require('path').join(__dirname, '..') + '/';
global.SIM_DB = require(path + 'db.json'); const X = require(path + 'core.js'); X.setDefs(require(path + 'cards.js')(X)); const AI = require(path + 'ai.js')(X);
const all = require(path + '../decks.json'), decks = Array.isArray(all) ? all : all.decks;
const N = +(process.argv[2] ?? 1), R = +(process.argv[3] ?? 300); const used = new Set(), err = {}; let games = 0, stuck = 0, turns = 0; const win = {}, played = {};
for (const [no, d] of Object.entries(DEFS())) for (const k of ['onPlay', 'onEvo', 'onAttack', 'onDelete', 'iOnAttack', 'iOnDelete', 'use', 'security', 'onBurstTrash', 'iQuietTurn']) if (typeof d[k] === 'function') { const f = d[k]; d[k] = function (...a) { used.add(no + '.' + k); return f.apply(this, a); }; }
function DEFS() { const o = {}; for (const no of Object.keys(X.DB)) o[no] = X.D({ no }); return o; }
function check(G, size) { for (const P of G.players) { const cs = [...P.deck, ...P.eggs, ...P.hand, ...P.sec, ...P.trash, ...P.tamers.map(t => t.card), ...P.opts.map(t => t.card), ...P.field.flatMap(s => s.cards), ...(P.raise ? P.raise.cards : [])].filter(c => !X.C(c).token); if (cs.length !== size[P.id] || new Set(cs.map(c => c.uid)).size !== cs.length) throw new Error(`카드 수 ${cs.length}/${size[P.id]}`); if (P.field.some(s => !s.cards.length)) throw new Error('빈 디지몬'); if (Math.abs(G.mem) > 10) throw new Error('메모리'); } }
const rnd = a => a[Math.floor(Math.random() * a.length)];
async function play(a, b, random) {
  const G = X.newGame(a, b, { aiSide: random ? 9 : 1, silent: true });
  const size = G.players.map(P => P.deck.length + P.hand.length + P.eggs.length);
  if (random) G.ui = { onLog() { }, flash: async () => { }, confirm: async () => Math.random() < .7, chooseBlock: async (o, x, t, bl) => Math.random() < .4 ? rnd(bl) : null,
    choose: async (p, o) => { if (o.multi) { const l = X.shuffle([...o.items]); return l.slice(0, o.min || Math.floor(Math.random() * (Math.min(o.max ?? 9, l.length) + 1))).map(i => i.val); } return o.optional && Math.random() < .25 ? null : rnd(o.items).val; } };
  X.setupSecurity(G); let p = G.first, last = '';
  try {
    for (let n = 0; n < 120 && G.winner === null; n++) {
      await X.startTurn(G, p); let g = 0;
      while (G.winner === null && G.cur === p && (G.phase === 'breed' || G.phase === 'main')) { let act; if (random) { const l = X.legalActions(G, p); act = g > 40 ? { type: 'end' } : rnd(l.length > 2 ? l.filter(x => x.type !== 'end' || Math.random() < .3) : l) || { type: 'end' }; } else act = g > 60 ? { type: 'end' } : AI.bestAction(G, p); last = act.id || act.type; g++; await X.doAction(G, p, act); check(G, size); }
      p = 1 - p;
    }
  } catch (e) { const k = (e.stack || '').split('\n').slice(0, 3).join(' | '); (err[k] = err[k] || []).push(`${a.id} vs ${b.id} ${last}`); }
  games++; turns += G.turn; if (G.winner === null) stuck++; return G;
}
(async () => {
  for (const a of decks) for (const b of decks) for (let i = 0; i < N; i++) { const G = await play(a, b, false); for (const [d, w] of [[a, 0], [b, 1]]) { played[d.id] = (played[d.id] || 0) + 1; if (G.winner === w) win[d.id] = (win[d.id] || 0) + 1; } }
  const g1 = games, t1 = turns, s1 = stuck; for (let i = 0; i < R; i++) await play(rnd(decks), rnd(decks), true);
  console.log(`AI 대전 ${g1}판(평균 ${(t1 / g1).toFixed(1)}턴, 끝나지 않음 ${s1}) · 무작위 ${games - g1}판(끝나지 않음 ${stuck - s1}) · 오류 ${Object.values(err).reduce((a, x) => a + x.length, 0)}`);
  for (const [k, v] of Object.entries(err)) console.log(v.length, k, v[0]);
  console.log(Object.entries(win).sort((a, b) => b[1] - a[1]).map(([k, w]) => `${k} ${Math.round(w / played[k] * 100)}%`).join(', '));
  const inDecks = new Set(decks.flatMap(d => [...d.eggs.map(e => e[1]), ...d.main.map(c => c[2])]));
  const miss = []; for (const no of inDecks) { const d = X.D({ no }); for (const k of ['onPlay', 'onEvo', 'onAttack', 'onDelete', 'iOnAttack', 'iOnDelete', 'use', 'security', 'onBurstTrash', 'iQuietTurn']) if (d[k] && !used.has(no + '.' + k)) miss.push(no + '.' + k); }
  console.log('한 번도 안 나온 효과:', miss.join(' ') || '없음'); process.exitCode = Object.keys(err).length ? 1 : 0;
})();
