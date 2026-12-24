// 규칙 단위 시나리오 테스트
const path = require('path').join(__dirname, '..') + '/';
global.SIM_DB = require(path + 'db.json'); const X = require(path + 'core.js'); X.setDefs(require(path + 'cards.js')(X));
const { newGame, setupSecurity, startTurn, doAction, legalActions, memOf, setMem, top, dpOf } = X;
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };
const deck = (no, n = 50) => ({ id: 'd' + no, name: no, main: [['', n, no]], eggs: [[5, 'BD1-001']] });
let uid = 90000;
const card = (no, owner) => ({ uid: 'x' + (uid++), no, owner });
const stack = (G, p, nos, o = {}) => { const st = X.newStack(G, p, nos.map(n => card(n, p)), !!o.sus); st.entered = o.entered ?? -5; G.players[p].field.push(st); return st; };
function game(first = 0, a = 'ST1-03', b = 'ST1-03') { const G = newGame(deck(a), deck(b), { first, sim: true, aiSide: 9 }); setupSecurity(G); return G; }
(async () => {
  // 1. 선공 첫 턴: 드로우 없음, 공격 불가(속공 포함)
  { const G = game(0); const h = G.players[0].hand.length; await startTurn(G, 0); ok(G.players[0].hand.length === h, '선공 1턴 드로우 없음');
    const s = stack(G, 0, ['ST1-03'], { entered: 1 }); s.buffs.push({ kw: { rush: true }, until: 99 }); const s2 = stack(G, 0, ['ST1-03']);
    ok(!legalActions(G, 0).some(a => a.type === 'atk'), '선공 1턴 공격 불가');
    await doAction(G, 0, { type: 'end' }); ok(memOf(G, 1) === 3, '패스하면 상대 메모리 3');
    const h1 = G.players[1].hand.length; await startTurn(G, 1); ok(G.players[1].hand.length === h1 + 1, '후공 1턴 드로우');
    stack(G, 1, ['ST1-03']); ok(legalActions(G, 1).some(a => a.type === 'atk'), '후공 1턴 공격 가능(이전에 나온 디지몬)'); }
  // 2. 메모리 넘김 → 턴 종료, 0이면 계속
  { const G = game(0); await startTurn(G, 0); G.turn = 3; setMem(G, 0, 3); const c = G.players[0].hand[0];
    await doAction(G, 0, { type: 'play', card: c, cost: 3 }); ok(G.cur === 0 && G.phase === 'main' && memOf(G, 0) === 0, '메모리 0이면 턴 계속');
    const c2 = G.players[0].hand[0]; await doAction(G, 0, { type: 'play', card: c2, cost: 3 }); ok(G.phase === 'between' && memOf(G, 1) === 3, '상대 쪽 3으로 넘어가면 턴 종료'); }
  // 3. 등장한 턴 공격 불가, 진화는 가능
  { const G = game(1); await startTurn(G, 1); G.turn = 4; setMem(G, 1, 5); const c = G.players[1].hand[0]; await doAction(G, 1, { type: 'play', card: c, cost: 3 });
    ok(!legalActions(G, 1).some(a => a.type === 'atk'), '등장한 턴 공격 불가'); }
  // 4. 시큐리티: DP 같거나 낮으면 공격 디지몬 소멸, 재밍은 생존, 체크 +1
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 5);
    G.players[1].sec = [card('ST1-03', 1), card('ST1-03', 1)]; const a = stack(G, 0, ['ST1-03']); // DP 2000+1000(내 턴 진화원? 아니 본체) → 2000
    const dpa = dpOf(G, a); await doAction(G, 0, { type: 'atk', st: a, target: 'player' });
    ok(!G.players[0].field.includes(a) === (dpa <= 2000), `시큐리티 배틀 DP ${dpa} vs 2000 처리`);
    ok(G.players[1].sec.length === 1, '시큐리티 1장 감소'); }
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 5);
    G.players[1].sec = [card('BT1-026', 1), card('ST1-03', 1), card('ST1-03', 1)]; const a = stack(G, 0, ['BT1-032']);
    await doAction(G, 0, { type: 'atk', st: a, target: 'player' }); ok(G.players[0].field.includes(a), '재밍은 시큐리티 배틀에서 생존'); }
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 5);
    G.players[1].sec = [card('ST2-13', 1), card('ST2-13', 1), card('ST2-13', 1)]; const a = stack(G, 0, ['ST1-07', 'ST1-03']); // 그레이몬 위 아구몬? 진화원 그레이몬 SA+1
    const b = stack(G, 0, ['ST1-07', 'BT1-026']); // 진화원에 그레이몬 → SA+1
    await doAction(G, 0, { type: 'atk', st: b, target: 'player' }); ok(G.players[1].sec.length === 1, '시큐리티 어택 +1이면 2장 체크'); }
  // 5. 다이렉트 어택 승리는 시큐리티 0일 때만
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 5); G.players[1].sec = []; const a = stack(G, 0, ['ST1-03']);
    await doAction(G, 0, { type: 'atk', st: a, target: 'player' }); ok(G.winner === 0, '시큐리티 0에서 공격이 통하면 승리'); }
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 5); G.players[1].sec = [card('ST2-13', 1)]; const b = stack(G, 0, ['ST1-07', 'BT1-026']);
    await doAction(G, 0, { type: 'atk', st: b, target: 'player' }); ok(G.winner === null && G.players[1].sec.length === 0, '체크가 남아도 시큐리티가 떨어지면 그 공격으로는 승리 아님'); }
  // 6. 블로커: 블록하면 배틀, 관통은 블로커를 이기면 시큐리티 체크
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 5); G.players[1].sec = [card('ST2-13', 1), card('ST2-13', 1)];
    const a = stack(G, 0, ['BT1-026']); const bl = stack(G, 1, ['ST1-06']);
    await doAction(G, 0, { type: 'atk', st: a, target: 'player' });
    ok(!G.players[1].field.includes(bl), 'AI 블로커가 막고 소멸(11000 vs 6000)'); ok(G.players[1].sec.length === 1, '관통: 블로커를 이기면 시큐리티 체크'); }
  // 7. 길동무
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 5); const a = stack(G, 0, ['BT1-026']); const d = stack(G, 1, ['BT2-074'], { sus: true });
    await doAction(G, 0, { type: 'atk', st: a, target: d }); ok(!G.players[0].field.includes(a) && !G.players[1].field.includes(d), '길동무: 배틀로 질 때 상대도 소멸'); }
  // 8. 같은 DP는 둘 다 소멸
  { const G = game(0); G.turn = 5; G.cur = 1; G.phase = 'main'; setMem(G, 1, 5); const a = stack(G, 1, ['ST1-06']); const d = stack(G, 0, ['ST1-06'], { sus: true });
    await doAction(G, 1, { type: 'atk', st: a, target: d }); ok(!G.players[1].field.includes(a) && !G.players[0].field.includes(d), 'DP 같으면 둘 다 소멸'); }
  // 9. 육성: Lv2는 이동 불가, 부화는 비었을 때만, 육성 진화도 드로우
  { const G = game(1); await startTurn(G, 1); G.turn = 2; let acts = legalActions(G, 1); ok(acts.some(a => a.type === 'hatch') && !acts.some(a => a.type === 'move'), '빈 육성: 부화만');
    await doAction(G, 1, { type: 'hatch' }); ok(G.phase === 'main', '부화 후 메인'); ok(!legalActions(G, 1).some(a => a.type === 'hatch' || a.type === 'move'), '육성 행동은 턴에 1번');
    setMem(G, 1, 5); const h = G.players[1].hand.length; const ev = legalActions(G, 1).find(a => a.type === 'evo' && a.st === G.players[1].raise);
    ok(!!ev, '육성의 Lv2에서 Lv3 진화 가능'); if (ev) { await doAction(G, 1, ev); ok(G.players[1].hand.length === h, '진화: 패 1장 쓰고 1장 드로우'); } }
  // 10. 옵션 색 조건
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 9); G.players[0].hand = [card('ST2-13', 0)]; ok(!legalActions(G, 0).some(a => a.type === 'opt'), '파랑 카드 없으면 파랑 옵션 불가');
    stack(G, 0, ['BT1-029']); ok(legalActions(G, 0).some(a => a.type === 'opt'), '파랑 디지몬 있으면 사용 가능'); G.players[0].field = []; G.players[0].raise = X.newStack(G, 0, [card('BT1-003', 0)]); ok(legalActions(G, 0).some(a => a.type === 'opt'), '육성의 파랑 디지타마도 색 조건 충족'); }
  // 11. 덱 아웃: 드로우 단계에 못 뽑으면 패배
  { const G = game(0); G.turn = 3; G.players[1].deck = []; await startTurn(G, 1); ok(G.winner === 0, '덱 0장이면 드로우 단계에서 패배'); }
  // 12. 재기동: 상대 턴 시작에 액티브
  { const G = game(0); G.turn = 3; const r = stack(G, 1, ['BT2-058', 'ST1-07'], { sus: true }); // 진화원에 가드로몬(재기동)
    await startTurn(G, 0); ok(!r.sus, '재기동: 상대 액티브 페이즈에 액티브'); }
  // 13. 테이머는 공격·블록 불가
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; G.players[0].tamers.push({ uid: 't1', kind: 'tamer', owner: 0, card: card('BT1-086', 0), sus: false, entered: 1, once: {}, buffs: [] });
    ok(!legalActions(G, 0).some(a => a.type === 'atk'), '테이머는 공격 불가'); }
  // 14. 레스트 상태만 공격 대상
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; const a = stack(G, 0, ['BT1-026']); const d1 = stack(G, 1, ['ST1-03']); const d2 = stack(G, 1, ['ST1-03'], { sus: true });
    const t = legalActions(G, 0).filter(x => x.type === 'atk').map(x => x.target); ok(t.includes(d2) && !t.includes(d1) && t.includes('player'), '액티브 디지몬은 공격 대상 아님'); }
  // 15. 메모리 상한 10
  { const G = game(0); G.turn = 5; G.cur = 0; G.phase = 'main'; setMem(G, 0, 2); G.players[0].hand = [card('BT1-026', 0)]; await doAction(G, 0, { type: 'play', card: G.players[0].hand[0], cost: 12 }); ok(memOf(G, 1) === 10, '메모리는 최대 10까지 넘어감'); }
  console.log(`rules: ${pass} pass, ${fail} fail`);
})();
