// 상성표의 'AI 대전 승률'을 지금 레시피로 다시 계산한다(규칙 AI끼리, 선공·후공 반반).
// 사용법: 저장소 맨 위에서 node src/board/sim-src/tests/matrix.js [조합당 판 수=1000] [저장할 날짜 YYYY-MM-DD]
//   날짜를 주면 src/public/site-src/sim-matrix.json 에 저장하고, 안 주면 화면에만 보여 준다. 4개 코어로 약 4분.
// 덱 레시피·카드 효과·규칙 AI(ai.js)가 바뀌면 다시 돌린다. 저장할 때 레시피 지문(sig)도 적어, 나중에 레시피가 바뀐 덱의 승률은 빌드가 화면에서 뺀다.
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const path = require('path'), fs = require('fs'), base = path.join(__dirname, '..') + '/';
const all = require(base + '../decks.json'), decks = Array.isArray(all) ? all : all.decks;
// make-public.js 의 deckSig 와 같은 식이어야 한다
const sig = d => [...d.eggs.map(e => e[1] + 'x' + e[0]), ...d.main.map(c => c[2] + 'x' + c[1])].sort().join(' ');
if (!isMainThread) {
  global.SIM_DB = require(base + 'db.json'); const X = require(base + 'core.js'); X.setDefs(require(base + 'cards.js')(X)); const AI = require(base + 'ai.js')(X);
  const by = Object.fromEntries(decks.map(d => [d.id, d]));
  const play = async (a, b, first) => {
    const G = X.newGame(a, b, { aiSide: 1, silent: true, first });
    for (const p of [0, 1]) if (AI.wantsMulligan(G, p)) X.mulligan(G, p);
    X.setupSecurity(G); let p = G.first;
    for (let n = 0; n < 120 && G.winner === null; n++) { await X.startTurn(G, p); await AI.heuristicTurn(G, p); p = 1 - p; }
    return G.winner;
  };
  (async () => {
    for (const [a, b] of workerData.pairs) {
      let w = 0, done = 0;
      for (let i = 0; i < workerData.N; i++) { const sw = (i >> 1) % 2, r = sw ? await play(by[b], by[a], i % 2) : await play(by[a], by[b], i % 2); if (r === null) continue; done++; if (r === (sw ? 1 : 0)) w++; }
      parentPort.postMessage([a, b, w, done]);
    }
  })();
} else {
  const N = +(process.argv[2] || 1000), date = process.argv[3], ids = decks.map(d => d.id), pairs = [], W = Math.min(4, require('os').cpus().length);
  ids.forEach((a, i) => ids.slice(i + 1).forEach(b => pairs.push([a, b])));
  const M = Object.fromEntries(ids.map(a => [a, {}])); let left = W, draw = 0;
  for (let k = 0; k < W; k++) {
    const w = new Worker(__filename, { workerData: { N, pairs: pairs.filter((_, i) => i % W === k) } });
    w.on('message', ([a, b, x, n]) => { draw += N - n; M[a][b] = +(x / n).toFixed(3); M[b][a] = +(1 - x / n).toFixed(3); });
    w.on('error', e => { console.error(e); process.exit(1); });
    w.on('exit', () => { if (--left) return;
      const avg = ids.map(a => [a, Object.values(M[a]).reduce((s, v) => s + v, 0) / (ids.length - 1)]).sort((x, y) => y[1] - x[1]);
      console.log(`${ids.length}덱 ${pairs.length}조합 × ${N}판, 승부 안 난 판 ${draw}\n` + avg.map(([a, v]) => `${a} ${Math.round(v * 100)}%`).join(', '));
      fs.writeFileSync('/tmp/matrix.json', JSON.stringify(M));
      if (date) fs.writeFileSync(base + '../../public/site-src/sim-matrix.json', JSON.stringify({ _note: "상성표의 'AI 대전 승률'. src/board/sim-src/tests/matrix.js 로 계산(규칙 AI끼리, 조합마다 n판, 선공·후공 반반). sig = 계산할 때의 레시피. 레시피가 달라진 덱의 승률은 빌드가 화면에서 뺀다.", date, n: N, sig: Object.fromEntries(decks.map(d => [d.id, sig(d)])), M }) + '\n');
    });
  }
}
