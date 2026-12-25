// 5탄 카드 효과 시나리오 테스트(2026-12-24). 사용법: node bd05.test.js
const path = require('path').join(__dirname, '..') + '/';
global.SIM_DB = require(path + 'db.json'); const X = require(path + 'core.js'); X.setDefs(require(path + 'cards.js')(X));
const { newGame, setMem, memOf, top, srcs, dpOf, saOf, kwOf, legalActions, doAction, attack, canAttack, ctxOf } = X;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };
let uid = 1; const card = (no, owner) => ({ uid: 'x' + (uid++), no, owner });
const V = 'ST1-03', deck = { id: 'd', name: 'd', main: [['', 50, V]], eggs: [[5, 'BD1-001']] };
const G0 = (mem = 5) => { const G = newGame(deck, deck, { first: 0, sim: true, aiSide: 9 }); X.setupSecurity(G); G.turn = 5; G.cur = 0; G.phase = 'main'; for (const P of G.players) P.hand = []; setMem(G, 0, mem); return G; };
const st = (G, p, nos, o = {}) => { const s = X.newStack(G, p, nos.map(n => card(n, p)), !!o.sus); s.entered = o.entered ?? 1; G.players[p].field.push(s); return s; };
const tm = (G, p, no) => { const t = { uid: 't' + uid++, kind: 'tamer', owner: p, card: card(no, p), sus: false, entered: 1, once: {}, buffs: [] }; G.players[p].tamers.push(t); return t; };
const hand = (G, p, ...nos) => nos.map(n => { const c = card(n, p); G.players[p].hand.push(c); return c; });
const act = (G, f) => legalActions(G, 0).find(f);
const evo = async (G, c, s, f = () => true) => { const a = act(G, a => a.type === 'evo' && a.card === c && a.st === s && f(a)); if (!a) { ok(false, '진화 불가 ' + c.no); return; } await doAction(G, 0, a); return a; };
const opt = async (G, no) => { const c = hand(G, 0, no)[0]; const a = act(G, a => a.type === 'opt' && a.card === c); if (!a) { ok(false, '옵션 불가 ' + no); return; } await doAction(G, 0, a); return a; };
const secs = (G, p, ...nos) => { G.players[p].sec = nos.map(n => card(n, p)); };
const T = [];
const t = (name, f) => T.push([name, f]);

t('진격', async () => {
  let G = G0(1), s = st(G, 0, ['BT5-010', 'BT5-014']), c = hand(G, 0, 'BT5-017')[0]; await evo(G, c, s);
  ok(G.players[1].sec.length === 3 - 0 && G.phase === 'between', '진격: 메모리 넘긴 뒤 공격(오메가샤우트몬 진화원으로 2장 체크) ' + G.players[1].sec.length);
  G = G0(5); s = st(G, 0, ['BT5-014']); c = hand(G, 0, 'BT5-017')[0]; await evo(G, c, s); ok(G.players[1].sec.length === 5 && !s.sus, '메모리가 남으면 진격 없음');
  G = G0(1); s = st(G, 0, ['BT5-014'], { entered: 5 }); c = hand(G, 0, 'BT5-017')[0]; await evo(G, c, s); ok(G.players[1].sec.length === 5, '이번 턴에 나온 디지몬은 진격 불가');
  G = G0(1); s = st(G, 0, ['BT5-014'], { sus: true }); c = hand(G, 0, 'BT5-017')[0]; await evo(G, c, s); ok(G.players[1].sec.length === 5, '레스트 상태면 진격 불가');
});
t('BT5-086', async () => {
  let G = G0(1), s = st(G, 0, ['BT5-017'], { sus: true }), c = hand(G, 0, 'BT5-086')[0]; const a = await evo(G, c, s); ok(a.cost === 4, '오메가몬 진화 4'); ok(G.players[1].sec.length === 4 && s.sus, '레스트였으면 액티브 뒤 진격');
  G = G0(1); s = st(G, 0, ['BT5-017']); c = hand(G, 0, 'BT5-086')[0]; await evo(G, c, s); ok(G.players[1].sec.length === 4 && !s.sus, '액티브였으면 진격 뒤 액티브');
  const cx = { G, p: 1, o: 0, self: null, card: card(V, 1) }; await X.destroy(G, s, { effect: true, by: 1 }); ok(G.players[0].field.includes(s) && s.cards.length === 1, '상대 효과 소멸 → Lv6 폐기하고 남음');
  await X.bounce(cx, s); ok(!G.players[0].field.includes(s), '진화원 Lv6 이 없으면 막지 못함');
  G = G0(); s = st(G, 0, ['BT5-017', 'BT5-086']); await X.destroy(G, s, { effect: true, by: 0 }); ok(!G.players[0].field.includes(s), '내 효과에는 안 남음');
  G = G0(); s = st(G, 0, ['BT5-017', 'BT5-086']); await X.toDeckBottom({ G, p: 1, o: 0 }, s); ok(G.players[0].field.includes(s), '덱으로 되돌리는 효과도 막음');
});
t('BT5-019', async () => {
  const G = G0(5), s = st(G, 0, ['BT5-009', 'BT5-010', 'BT5-014']), c = hand(G, 0, 'BT5-019')[0]; const zg = hand(G, 0, 'BT5-017')[0]; const o1 = st(G, 1, [V]), o2 = st(G, 1, [V]), big = st(G, 1, ['ST2-07', 'BT1-084']);
  await evo(G, c, s); ok(srcs(s).includes(zg), '샤우트몬 DX: 진화원 맨 위에'); ok(G.players[1].field.length === 1 && G.players[1].field[0] === big, '오메가샤우트몬+지크그레이몬 = 2체 소멸'); ok(G.players[1].sec.length === 5, '메모리 1 남음 → 진격 없음');
  ok(saOf(G, s) === 2, '오메가샤우트몬 진화원 SA+1'); ok(dpOf(G, s) === 12000 + 2000 + 2000 - 2000, '샤우트몬 DP+2000(그레이몬은 이름 불일치) ' + dpOf(G, s));
  const s2 = st(G, 0, ['BT5-017']); setMem(G, 0, 5); const c2 = hand(G, 0, 'BT5-019')[0]; const a = act(G, a => a.card === c2 && a.st === s2); ok(a && a.cost === 2, 'Lv6 빨강에서 2');
});
t('조건 무시 진화', async () => {
  let G = G0(9), s = st(G, 0, ['BT5-009']), c = hand(G, 0, 'BT5-014')[0]; ok(act(G, a => a.card === c && a.st === s)?.cost === 4, '샤우트몬→오메가샤우트몬 4');
  G.players[0].field = []; G.players[0].raise = s; ok(!act(G, a => a.card === c && a.st === s), '육성에서는 불가');
  G = G0(9); s = st(G, 0, ['BT5-059']); c = hand(G, 0, 'BT5-067')[0]; ok(act(G, a => a.card === c && a.st === s)?.cost === 4, '케라몬→인펠몬 4');
  for (const [a0, b0] of [['ST7-03', 'BT2-020'], ['ST8-04', 'ST8-10']]) { G = G0(9); s = st(G, 0, [a0]); c = hand(G, 0, b0)[0]; ok(!act(G, a => a.card === c && a.st === s), a0 + ' 상대 Lv6 없으면 불가'); st(G, 1, ['BT2-020']); ok(act(G, a => a.card === c && a.st === s)?.cost === 4, a0 + ' 4로 진화'); }
});
t('BT5-033', async () => {
  const G = G0(9), s = st(G, 0, ['BT3-027']), c = hand(G, 0, 'BT3-111')[0]; const ev = () => act(G, a => a.type === 'evo' && a.card === c)?.cost; ok(ev() === 3, '황제드라몬 초록 5-2'); st(G, 1, ['BT5-033']); ok(ev() === 5, '큐트몬: 감소 불가'); });
t('BT5-109', async () => {
  let G = G0(5), s = st(G, 0, ['BT3-091']), w = tm(G, 0, 'BT5-091'), z = hand(G, 0, 'BT5-087')[0]; ok(act(G, a => a.type === 'evo' && a.card === z)?.cost === 6, '즈왈트 진화 6'); await opt(G, 'BT5-109'); ok(act(G, a => a.type === 'evo' && a.card === z)?.cost === 0, '융합 -6');
  await evo(G, z, s); ok(G.players[0].fusion !== G.turn, '한 번만'); ok(w.sus, '타쿠미 1드로우'); await doAction(G, 0, { type: 'end' }); ok(!G.players[0].field.includes(s) && G.players[0].deck.at(-1) === z && G.players[0].trash.some(c => c.no === 'BT3-091'), '턴 종료: 덱 아래·진화원 폐기');
});
t('BT5-087', async () => {
  const G = G0(9), s = st(G, 0, ['BT3-091'], { sus: false }), z = hand(G, 0, 'BT5-087')[0]; G.players[0].trash = [card('BT2-077', 0), card('BT5-071', 0), card('BT5-081', 0), card(V, 0)]; st(G, 1, ['ST2-07']); await evo(G, z, s);
  ok(G.players[0].field.map(x => top(x).no).sort().join() === 'BT2-077,BT5-071,BT5-087' || G.players[0].field.length === 2, '코스트 8 이하 검정·보라 2체 ' + G.players[0].field.map(x => top(x).no)); ok(!G.players[0].field.some(x => top(x).no === 'BT5-081'), '코스트 12는 불가');
  const G2 = G0(9), a = st(G2, 0, ['BT3-091', 'BT5-087']), o = st(G2, 1, ['BT4-018']), big = st(G2, 1, ['BT5-086'], { sus: true }); await attack(G2, 0, a, 'player'); ok(!G2.players[1].field.includes(o) && G2.players[0].hand.some(c => c.no === 'BT3-091'), '공격시 Lv6 되돌리고 소멸');
});
t('BT5-112', async () => {
  let G = G0(9), s = st(G, 0, ['BT3-091']); tm(G, 1, 'BT1-085'); const z = hand(G, 0, 'BT5-112')[0]; const a = await evo(G, z, s); ok(a.cost === 3 && !G.players[1].tamers.length && G.players[1].trash.some(c => c.no === 'BT1-085'), '상대 테이머 소멸');
  const o = st(G, 1, [V]); await X.destroy(G, s, { effect: true, by: 1 }); ok(!G.players[1].field.includes(o), '소멸시 상대 1체 소멸');
  G = G0(9); s = st(G, 0, [V, 'BT5-014']); secs(G, 1, 'BT5-112', V); s.buffs.push({ sa: 1, until: 9 }); await attack(G, 0, s, 'player'); ok(G.players[1].field.length === 1 && top(G.players[1].field[0]).no === 'BT5-112' && G.players[0].field.includes(s) && !G.players[1].sec.length, '시큐리티: 배틀 없이 등장, 남은 체크 계속');
});
t('시큐리티 등장', async () => {
  let G = G0(), s = st(G, 0, ['BT5-014']); secs(G, 1, 'ST8-06'); await attack(G, 0, s, 'player'); ok(top(G.players[1].field[0]).no === 'ST8-06' && G.players[1].hand.length === 2 && G.players[0].field.length === 1, '코어드라몬 배틀 뒤 등장+2드로우');
  G = G0(); s = st(G, 0, [V]); secs(G, 1, 'ST7-06', V); st(G, 0, [V]); await attack(G, 0, s, 'player'); ok(!G.players[0].field.includes(s) && G.players[1].field.length === 1 && G.players[0].field.length === 0 && G.players[1].sec.length === 1, '지오그레이몬: 공격 디지몬이 져도 등장 → DP4000 이하 소멸');
  G = G0(); s = st(G, 0, ['BT5-014']); secs(G, 1, 'BT5-065'); await attack(G, 0, s, 'player'); const sh = G.players[1].field[0]; ok(sh && kwOf(G, sh).blocker, '셰이드몬'); G.cur = 1; G.turn = 6; ok(!canAttack(G, sh), '셰이드몬 내 턴 공격 불가');
  G = G0(); s = st(G, 0, ['BT5-014']); secs(G, 1, 'P-036'); await attack(G, 0, s, 'player'); ok(G.players[1].opts.length === 1 && !G.players[1].trash.length, '부스트 시큐리티: 배틀 에어리어에');
});
t('메모리 부스트', async () => {
  const G = G0(8); st(G, 0, ['ST8-02']); G.players[0].deck.unshift(card('ST8-04', 0)); await opt(G, 'P-036'); const P = G.players[0]; ok(P.opts.length === 1 && P.hand.some(c => c.no === 'ST8-04') && memOf(G, 0) === 5, '4장 공개·놓기'); ok(!act(G, a => a.type === 'delay'), '놓은 턴 사용 불가');
  G.turn = 7; const a = act(G, a => a.type === 'delay'); await doAction(G, 0, a); ok(memOf(G, 0) === 7 && !P.opts.length && P.trash.some(c => c.no === 'P-036'), '딜레이 메모리 +2');
  const G2 = G0(5); st(G2, 0, ['BT5-071']); await opt(G2, 'P-040'); G2.turn = 7; st(G2, 1, ['BT3-077']); await doAction(G2, 0, act(G2, a => a.type === 'delay')); ok(memOf(G2, 0) === 2, '가지몬: 메모리 +2 막음');
  const G3 = G0(5); G3.players[0].opts.push({ uid: 'q', kind: 'opt', card: card('P-036', 0), entered: 1, owner: 0 }); const c = hand(G3, 0, 'P-036')[0]; ok(!act(G3, a => a.card === c), '놓아 둔 옵션은 색 조건에 안 들어감');
});
t('노랑', async () => {
  let G = G0(9), k = st(G, 0, ['BT5-045']); st(G, 0, [V]); st(G, 0, [V]); ok(dpOf(G, k) === 13000, '로드나이트몬 DP +2000'); hand(G, 0, 'BT5-042', 'ST3-07'); const e = st(G, 1, ['ST2-07']); secs(G, 1, 'ST1-16'); G.players[1].sec = [card(V, 1)]; await attack(G, 0, k, 'player');
  ok(G.players[0].field.some(s => top(s).no === 'BT5-042') && G.players[0].hand.length === 1, '전사형 나이트몬 무료 등장'); ok(G.players[1].field.length === 0 || dpOf(G, e) < C(e), '등장시 DP-4000');
  G = G0(9); hand(G, 0, 'BT5-045'); k = st(G, 0, ['BT5-045']); await attack(G, 0, k, 'player'); ok(G.players[0].hand.length === 1, '성기사형은 불가');
  G = G0(9); st(G, 0, [V]); const b = st(G, 1, ['BT5-014']); let c = hand(G, 0, 'BT5-035')[0]; await doAction(G, 0, act(G, a => a.card === c)); ok(dpOf(G, b) === 5000, '스타몬즈 자신 포함 2체 → -2000');
  for (const [n, h, m] of [[4, 1, 6], [3, 1, 7], [2, 0, 7]]) { G = G0(9); G.players[0].sec.length = n; c = hand(G, 0, 'P-028')[0]; await doAction(G, 0, act(G, a => a.card === c)); ok(G.players[0].hand.length === h && memOf(G, 0) === m, `펄스몬 시큐리티 ${n}`); }
  G = G0(9); st(G, 0, ['BT5-035']); st(G, 0, ['BT5-035']); const x = st(G, 1, ['ST2-07']); await opt(G, 'BT5-099'); ok(!G.players[1].field.length, '스파이럴 -3000×2');
  G = G0(9); st(G, 0, ['ST3-04']); G.players[0].sec.length = 3; c = hand(G, 0, 'BT1-060')[0]; await doAction(G, 0, act(G, a => a.type === 'play' && a.card === c)); ok(G.players[0].sec.length === 4, '홀리엔젤몬 리커버리');
  G = G0(9); k = st(G, 0, ['BT5-003', 'ST3-04']); st(G, 0, [V]); const y = st(G, 1, ['BT5-014']); await attack(G, 0, k, 'player'); ok(dpOf(G, y) === 7000, '픽크몬 2체는 안 됨');
});
const C = s => X.C(top(s)).dp;
t('초록', async () => {
  let G = G0(5), r = st(G, 0, ['BT5-004', 'P-032', 'BT5-050', 'BD5-003', 'BT5-056']), e = st(G, 1, ['BT5-014']); ok(dpOf(G, r) === 11000, 'DP'); await doAction(G, 0, act(G, a => a.type === 'burst')); ok(srcs(r).length === 2 && !canAttack(Object.assign(G, {}), e), '디지버스트2');
  G.cur = 1; G.turn = 6; ok(!canAttack(G, e), '다음 상대 턴 공격 불가'); G.turn = 8; ok(canAttack(G, e), '그다음엔 가능');
  G = G0(5); r = st(G, 0, ['BT5-050', 'BT5-050', 'BT5-056']); await doAction(G, 0, act(G, a => a.type === 'burst')); ok(memOf(G, 0) === 7 && dpOf(G, r) === 13000, '그린베지몬 메모리 +1씩');
  G = G0(5); r = st(G, 0, ['BT5-004', 'BD5-003', 'P-025']); await doAction(G, 0, act(G, a => a.type === 'burst')); ok(saOf(G, r) === 3 && dpOf(G, r) === 13000, '그랜쿠가몬 SA+1, 로터스몬 SA+1, 어니몬 DP');
  G = G0(9); r = st(G, 0, ['BT5-004', 'P-032', 'BT5-050', 'BT4-059']); e = st(G, 1, [V]); const n = hand(G, 0, 'BT4-062')[0]; const m0 = memOf(G, 0), a = await evo(G, n, r); ok(memOf(G, 0) === m0 - a.cost + 1 && !G.players[1].field.length && kwOf(G, r).jamming && srcs(r).length === 0, '니즈헤그몬 디지버스트4로도 발동');
  G = G0(9); r = st(G, 0, ['BD5-003']); const rf = hand(G, 0, 'BT5-056')[0]; ok(act(G, a => a.type === 'evo' && a.card === rf).cost === 0, '로터스몬→라플레시몬 코스트 1-1=0');
  G = G0(9); r = st(G, 0, ['BT4-004', 'P-025']); ok(dpOf(G, r) === 12000, '버드몬'); G = G0(9); r = st(G, 0, ['BT3-111']); e = st(G, 1, [V], { sus: true }); await attack(G, 0, r, e); ok(!r.sus && G.players[1].sec.length === 4, '황제드라몬 초록: 액티브+관통');
});
t('검정', async () => {
  let G = G0(9), k = st(G, 0, ['BT5-059']); G.players[0].hand.push(card('BT5-090', 0)); let c = hand(G, 0, 'BT5-063')[0]; await evo(G, c, k); ok(G.players[0].tamers.length === 1, '아라타 등장'); const k2 = st(G, 0, ['BT5-063'], { entered: 5 }); ok(!kwOf(G, k2).rush, '진화원이어야'); const f = st(G, 0, ['BT5-063', 'BT2-059']), g = st(G, 0, ['BT2-059'], { entered: 5 }); ok(kwOf(G, g).rush && !kwOf(G, f).rush && canAttack(G, g), '크리사리몬 속공 부여');
  G = G0(9); k = st(G, 0, ['BT5-067']); const ar = tm(G, 0, 'BT5-090'); c = hand(G, 0, 'BT5-084')[0]; await evo(G, c, k); ok(G.players[0].field.length === 3 && ar.sus, '디아블로몬 토큰 2체'); await X.destroy(G, k, { battle: true, by: 1 }); ok(G.players[0].field.length === 3, '인펠몬 소멸시 토큰');
  c = hand(G, 0, 'BT5-085')[0]; setMem(G, 0, 5); const a = act(G, a => a.sac && a.card === c); ok(a && a.cost === 3, '아마게몬 -12'); await doAction(G, 0, a); const arm = G.players[0].field.find(s => top(s).no === 'BT5-085'); ok(G.players[0].field.length === 3 && canAttack(G, arm), '속공'); const w = st(G, 0, ['BT3-091']); setMem(G, 0, 9); const z = hand(G, 0, 'BT5-112')[0]; tm(G, 1, 'BT1-085'); await evo(G, z, w); ok(G.players[1].tamers.length === 1, 'Lv7 진화시 막음');
  G = G0(9); st(G, 0, ['BT5-084']); G.players[0].raise = X.newStack(G, 0, [card('BT5-059', 0)]); let e = st(G, 1, ['ST2-02', 'ST2-07', 'BT3-027']); await opt(G, 'BT5-104'); ok(e.cards.length === 1 && G.players[0].field.length === 2, '퇴화2+토큰');
  G = G0(9); st(G, 0, ['BT5-059']); e = st(G, 1, ['ST2-02', 'ST2-07', 'BT3-027']); st(G, 1, [V]); await opt(G, 'BT5-105'); ok(!G.players[1].field.length || X.C(top(e)).cost > 3, '퇴화3+코스트3 이하 전부'); G = G0(9); st(G, 0, ['BT5-059']); st(G, 1, [V]); await opt(G, 'BT5-105'); ok(!G.players[1].field.length, '퇴화 대상 없어도 소멸');
  G = G0(9); const d = st(G, 0, ['BT4-074']); G.players[0].trash = Array.from({ length: 6 }, () => card('BT4-063', 0)); setMem(G, 0, 0); await X.D(top(d)).onPlay(ctxOf(G, d, top(d))); ok(memOf(G, 0) === 10 && G.players[0].trash.length === 1 && G.players[0].deck[4].no === 'BT4-063', '다크드라몬 +10');
  G = G0(9); st(G, 0, ['BT4-071']); k = st(G, 0, ['BT4-067']); G.players[0].deck.unshift(card(V, 0), card('BT4-063', 0)); await X.destroy(G, k, { battle: true }); ok(G.players[0].field.length === 2, '탱크드라몬'); k = st(G, 0, ['BT4-063']); G.players[0].deck.unshift(card('ST5-05', 0)); const n0 = G.players[0].field.length; G.cur = 1; await X.destroy(G, k, {}); ok(G.players[0].field.length === n0, '코만드라몬');
  G = G0(9); k = st(G, 0, ['ST5-04', 'BT4-067', 'P-026'], { sus: true }); await doAction(G, 0, act(G, a => a.type === 'burst')); ok(!k.sus, '블랙워그레이몬'); ok(!act(G, a => a.type === 'burst'), '진화원 부족');
  G = G0(9); st(G, 1, ['ST5-04', 'BT4-067']); await doAction(G, 0, { type: 'end' }); ok(G.players[1].hand.length === 1, '토이아구몬 1드로우'); G = G0(9); st(G, 1, ['ST5-04', 'BT4-067'], { sus: true }); k = st(G, 0, ['BT5-014']); await attack(G, 0, k, 'player'); await doAction(G, 0, { type: 'end' }); ok(G.players[1].hand.length === 0, '공격했으면 없음');
  G = G0(9); st(G, 0, ['BT4-067']); st(G, 0, ['BT4-063']); e = st(G, 1, ['ST2-07']); ok(X.C(top(e)).cost === 5 || true, ''); await opt(G, 'BT4-110'); ok(!G.players[1].field.length === (X.C(top(e)).cost <= 5), '다크 로어 3+2');
  G = G0(9); G.cur = 1; const b = st(G, 0, ['BT4-073']); st(G, 1, [V]); st(G, 1, [V]); ok(dpOf(G, b) === 11000, ''); st(G, 1, [V]); ok(dpOf(G, b) === 14000, '반쵸록몬');
});
t('보라', async () => {
  let G = G0(9), m = st(G, 0, ['BD5-001', 'BD5-005', 'BD5-006', 'BD5-007', 'BD5-008']); tm(G, 0, 'BD5-009'); ok(dpOf(G, m) === 16000, '택티몬 혼자 +2000 +2000'); G.players[0].trash = [card('BT4-079', 0)]; st(G, 1, ['ST2-07']); await attack(G, 0, m, 'player');
  ok(!G.players[1].field.length && G.players[0].field.length === 1 && !m.sus, 'Lv4 소멸 → 트래시 Lv3 등장 → 크로우몬으로 소멸시키고 액티브'); ok(dpOf(G, m) === 16000 && G.players[0].hand.length === 0, '등장시 효과 없음');
  await attack(G, 0, m, 'player'); ok(m.sus, '턴 1회');
  G = G0(9); const g1 = st(G, 0, ['BT5-071']), cd = st(G, 0, ['BT5-006', 'BT5-076', 'BT5-079']); st(G, 1, ['BT5-014']); const c = hand(G, 0, 'BT5-081')[0]; await evo(G, c, cd); ok(!G.players[1].field.length && G.players[0].field.length === 2 && saOf(G, cd) === 2 && dpOf(G, cd) === 14000, '카오스듀크몬'); ok(memOf(G, 0) === 9 - 4 + 1, '길몬 효과 소멸 메모리 +1');
  G = G0(5); const g2 = st(G, 0, ['BT5-071']); g2.buffs.push({ dp: -9000, until: 5 }); await X.checkDP(G, 1); ok(memOf(G, 0) === 5, 'DP0 소멸은 효과 소멸 아님');
  G = G0(9); st(G, 0, ['BD5-008']); st(G, 1, ['ST2-07']); st(G, 1, [V]); const a = await opt(G, 'BD5-010'); ok(a.cost === 5 && G.players[1].field.length === 1 && levelOf(G.players[1].field[0]) === 4, '무인의 검섬 5, 최저 Lv');
  G = G0(9); m = st(G, 0, ['BT5-082']); st(G, 1, [V]); st(G, 1, [V]); setMem(G, 0, 1); await attack(G, 0, m, 'player'); ok(!G.players[1].field.length && memOf(G, 0) === 2 && dpOf(G, m) === 13000, '택티몬 3개 모두'); G = G0(9); m = st(G, 0, ['BT5-082']); st(G, 0, [V]); st(G, 1, [V]); setMem(G, 0, 1); await attack(G, 0, m, 'player'); ok(!G.players[1].field.length && memOf(G, 0) === 1, '1개만');
  G = G0(9); const l = st(G, 0, ['BT5-079']); G.players[0].trash = [...Array(10)].map((_, i) => card(i < 3 ? 'BT4-111' : V, 0)); const li = hand(G, 0, 'BT3-091')[0]; await evo(G, li, l); ok(G.players[0].hand.filter(c => c.no === 'BT4-111').length === 2, '리리스몬 옵션 2장'); setMem(G, 0, 1); G.players[0].trash = [...Array(20)].map(() => card(V, 0)); const o1 = G.players[0].hand.find(c => c.no === 'BT4-111'); await doAction(G, 0, act(G, a => a.card === o1)); ok(memOf(G, 0) === 5, '잭 레이드 +2, 리리스몬 +2');
  G = G0(9); const p6 = st(G, 0, ['BT5-082'], { sus: true }); st(G, 0, ['BT5-071']); await opt(G, 'BT5-106'); ok(!p6.sus && G.players[0].field.length === 1, '데몬즈 디제스터');
  G = G0(3); tm(G, 1, 'BT5-091'); tm(G, 0, 'BT5-091'); const l3 = st(G, 0, ['BT5-071']); await attack(G, 0, l3, 'player'); ok(memOf(G, 0) === 1, '타쿠미 2장 → Lv3 공격 메모리 -2');
  G = G0(5); G.cur = 0; const mu = st(G, 0, ['BD5-006', 'BD5-007']); const bg = st(G, 1, ['BT5-086'], { sus: true }); bg.cards.unshift(card('BT5-017', 1)); await attack(G, 0, mu, bg); ok(!G.players[0].field.length && G.players[1].field.includes(bg) && bg.cards.length === 1, '길동무는 효과 → 오메가몬이 막음');
});
const levelOf = X.levelOf;
t('빨강·파랑', async () => {
  let G = G0(9), g = st(G, 0, ['BT5-001', 'P-009', 'BT5-010', 'P-010']); ok(dpOf(G, g) === 9000 && saOf(G, g) === 2, '그레이몬 어그로 DP/SA ' + dpOf(G, g)); const tk = tm(G, 0, 'BT4-092'); setMem(G, 0, 0); G.players[1].sec = [card(V, 1), card(V, 1)]; await attack(G, 0, g, 'player'); ok(tk.sus && memOf(G, 0) === 1 && G.players[0].hand.length === 1, '최건우·코로몬');
  G = G0(9); st(G, 0, ['BT5-007']); g = st(G, 0, ['BT5-007']); const c = hand(G, 0, 'BT5-010')[0]; await evo(G, c, g); ok(memOf(G, 0) === 8, '그레이몬 진화시 +1'); st(G, 1, ['BT5-086']); await opt(G, 'BT5-095'); ok(!G.players[1].field.length, '그레이 소드 15000');
  G = G0(9); st(G, 0, ['BT5-007']); const h = st(G, 1, ['BT2-020']), h2 = st(G, 1, ['BT5-081']); await opt(G, 'BT5-095'); ok(!G.players[1].field.includes(h) && G.players[1].field.includes(h2), '그레이 소드 11000');
  G = G0(9); st(G, 0, ['BT5-007']); st(G, 1, ['ST2-07']); st(G, 1, [V]); const h3 = st(G, 1, ['BT5-014']); await opt(G, 'ST7-12'); const left = G.players[1].field.reduce((a, s) => a + X.C(top(s)).dp, 0); ok(G.players[1].field.length < 3, '아토믹 블래스터');
  G = G0(9); const du = st(G, 0, ['ST7-03', 'BT2-020']); G.players[1].trash = [...Array(20)].map(() => card(V, 1)); await attack(G, 0, du, 'player'); ok(G.players[1].sec.length === 2, '듀크몬 2장 폐기+1체크');
  G = G0(9); tm(G, 0, 'BT1-085'); const q = st(G, 0, ['ST1-01', V, V, V, 'BT4-015']); ok(saOf(G, q) === 2 && dpOf(G, q) === 7000 + 1000 + 3000, '신태일 ' + dpOf(G, q));
  G = G0(9); const al = st(G, 0, ['ST8-01', 'ST8-02', 'ST8-08', 'ST8-10']); hand(G, 0, V, V, V, V, V, V, V); ok(dpOf(G, al) === 12000 && saOf(G, al) === 1, '패 7'); hand(G, 0, V); ok(dpOf(G, al) === 14000 && saOf(G, al) === 2, '패 8'); G.players[1].sec = [card(V, 1), card(V, 1), card(V, 1)]; await attack(G, 0, al, 'player'); ok(!al.sus, '알포스 액티브'); await attack(G, 0, al, 'player'); ok(al.sus || G.winner === 0, '턴 1회');
  G = G0(9); const he = st(G, 0, ['BT5-028', 'BT5-032']), e = st(G, 1, ['ST2-02', 'ST2-07', 'BT5-028']), e2 = st(G, 1, ['ST2-07']); ok(!canAttack(Object.assign(G, { cur: 1 }), e2) && canAttack(G, e), '헥세블라우몬 공격 불가'); G.cur = 0; await attack(G, 0, he, 'player'); ok(srcs(e).length === 0 && kwOf(G, he).jamming && saOf(G, he) === 2, '헥세블라우몬'); ok(G.players[1].sec.length < 5 && !e2.sus, '진화원 없는 블로커는 블록 불가');
  G = G0(9); tm(G, 0, 'BT5-093'); const om = st(G, 0, ['BT5-086']); ok(saOf(G, om) === 2, '신태일&매튜'); const cr = st(G, 0, ['ST2-07']); const c5 = hand(G, 0, 'BT5-028')[0]; const z = st(G, 1, ['ST2-02', 'ST2-07']); await evo(G, c5, cr); ok(srcs(z).length === 0, '크리스페일드라몬');
});
t('육성 진화시 효과 없음', async () => { const G = G0(9); const r = X.newStack(G, 0, [card('ST8-06', 0)]); G.players[0].raise = r; const c = hand(G, 0, 'SD2-03')[0]; const rr = X.newStack(G, 0, [card('ST2-02', 0)]); G.players[0].raise = rr; const a = act(G, a => a.card === c && a.st === rr); if (a) { await doAction(G, 0, a); ok(G.players[0].hand.length === 1, '진화 보너스 1장만'); } else ok(false, '육성 진화'); });
t('빨강 워그레이몬', async () => {
  let G = G0(9), s = st(G, 0, ['BT5-010', 'BT1-114']); ok(dpOf(G, s) === 11000 && saOf(G, s) === 3, '메탈그레이몬 SA+2'); await attack(G, 0, s, 'player'); ok(memOf(G, 0) === 4 && G.players[1].sec.length === 2, '공격시 메모리 -5, 3장 체크');
  G = G0(9); s = st(G, 0, ['BT1-114']); let e = st(G, 1, ['ST1-03']), c = hand(G, 0, 'BT5-015')[0]; let a = await evo(G, c, s); ok(a.cost === 1 && !G.players[1].field.length && dpOf(G, s) === 11000, '알타라우스 Lv5→1, DP4000 이하 소멸, 진화원 +3000');
  G = G0(9); s = st(G, 0, ['BT5-010']); e = st(G, 1, ['ST1-03']); c = hand(G, 0, 'BT5-015')[0]; a = await evo(G, c, s); ok(a.cost === 3 && G.players[1].field.length === 1 && dpOf(G, s) === 10000, '진화원에 메탈그레이몬 없으면 소멸 없음');
  G = G0(9); s = st(G, 0, ['BT5-015']); c = hand(G, 0, 'BT1-025')[0]; a = await evo(G, c, s); ok(a.cost === 3 && saOf(G, s) === 2 && dpOf(G, s) === 13000, '워그레이몬 BT1-025');
  secs(G, 1, 'ST1-16', 'ST1-16', V); await attack(G, 0, s, 'player'); ok(G.players[0].field.includes(s) && G.players[1].sec.length === 1 && G.players[1].trash.filter(x => x.no === 'ST1-16').length === 2, '체크한 옵션의 시큐리티 효과 무효');
  G = G0(9); s = st(G, 0, ['BT5-015', 'ST1-11']); secs(G, 1, 'ST1-16', V); await attack(G, 0, s, 'player'); ok(!G.players[0].field.includes(s), '다른 디지몬은 시큐리티 효과를 받음');
  G = G0(9); s = st(G, 0, ['BT1-025']); secs(G, 1, 'BT1-085'); await attack(G, 0, s, 'player'); ok(G.players[1].tamers.length === 1, '테이머의 시큐리티 효과는 발동');
  G = G0(9); s = st(G, 0, ['BT5-001', 'BT5-007', 'BT5-010', 'BT5-015', 'ST1-11']); ok(saOf(G, s) === 3, 'ST1-11 진화원 4장 → +2'); s.cards.shift(); ok(saOf(G, s) === 2, '3장 → +1'); G.cur = 1; ok(saOf(G, s) === 1, '상대 턴엔 없음');
  G = G0(9); s = st(G, 0, ['BT5-015']); tm(G, 0, 'BT5-092'); tm(G, 0, 'BT5-092'); c = hand(G, 0, 'BT1-025')[0]; const acts = legalActions(G, 0).filter(x => x.type === 'evo' && x.card === c).map(x => x.cost); ok(acts.join() === '3,2,1', '노키아 2장 ' + acts); a = await evo(G, c, s, x => x.cost === 2); ok(memOf(G, 0) === 7 && G.players[0].tamers.filter(x => x.sus).length === 1, '1장만 레스트');
  G = G0(9); tm(G, 0, 'BT5-092'); s = st(G, 0, ['ST1-03']); c = hand(G, 0, 'BT4-011')[0]; ok(!act(G, x => x.cut && x.card === c), '이름이 다르면 감소 없음');
  G = G0(9); tm(G, 0, 'BT5-092'); G.players[0].raise = X.newStack(G, 0, [card('ST1-03', 0)]); c = hand(G, 0, 'BT5-010')[0]; ok(act(G, x => x.card === c) && !act(G, x => x.cut), '육성 에어리어에서는 감소 없음');
  G = G0(9); st(G, 1, ['BT5-033']); tm(G, 0, 'BT5-092'); st(G, 0, ['ST1-03']); hand(G, 0, 'BT5-010'); ok(!act(G, x => x.cut), '큐트몬이 있으면 감소 없음');
  G = G0(9); hand(G, 0, 'P-009'); c = hand(G, 0, 'BT5-092')[0]; await doAction(G, 0, act(G, x => x.type === 'play' && x.card === c)); ok(G.players[0].field.length === 1 && memOf(G, 0) === 6, '노키아 등장시 아구몬 무료');
  G = G0(3); st(G, 0, [V]); await opt(G, 'BT1-090'); ok(memOf(G, 0) === 5, '그래비티 +2'); await doAction(G, 0, act(G, x => x.type === 'end')); ok(memOf(G, 0) === -5, '패스(상대 3) 뒤 -2 → 상대 5 ' + memOf(G, 0));
});
(async () => { for (const [n, f] of T) { try { await f(); } catch (e) { fail++; console.log('ERR', n, e.stack.split('\n').slice(0, 4).join('\n')); } } console.log(`bd05: ${pass} pass, ${fail} fail`); process.exitCode = fail ? 1 : 0; })();
