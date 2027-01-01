/* 알리시온 대전 시뮬레이터 — 규칙 엔진 (DOM 없음, Node에서도 돌아감)
   카드 수치·효과 원문: Game8 카드 페이지(2026-11-30 수집) → SIM_DB
   카드 효과 구현: cards.js (DEFS) */
"use strict";
const DB = (typeof SIM_DB !== "undefined") ? SIM_DB : require("./db.json");
DB["TOKEN-DIABO"] = { no: "TOKEN-DIABO", jp: "ディアボロモン", kr: "디아블로몬 토큰", type: "digimon", colors: ["white"], lv: 6, cost: 14, dp: 3000, eff: "", inh: "", traits: "究極体｜不明｜種族不明", token: true };

const COLOR_KR = { red: "빨강", blue: "파랑", yellow: "노랑", green: "초록", black: "검정", purple: "보라", white: "하양" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 카드 기본 조회 ---------- */
const C = card => DB[card.no];
const krName = card => (C(card).kr || C(card).jp);
const top = st => st.cards[st.cards.length - 1];
const srcs = st => st.cards.slice(0, -1);
const nameOf = card => C(card).jp || "";
const hasName = (card, s) => nameOf(card).includes(s);
const traitOf = card => C(card).traits || "";
const isType = (card, t) => C(card).type === t;

/* ---------- 게임 생성 ---------- */
function expand(list, idx, owner, G) {
  const out = [];
  for (const row of list) { const n = row[idx - 1], no = row[idx]; for (let i = 0; i < n; i++) out.push({ uid: "c" + (G.uid++), no, owner }); }
  return out;
}
function newGame(deckA, deckB, opt = {}) {
  const G = { uid: 1, turn: 0, cur: 0, mem: 0, phase: "setup", winner: null, endReason: "", log: [], hist: [], players: [], first: 0, hint: null, ui: null, aiSide: opt.aiSide ?? 1, turnLog: [], silent: !!opt.silent, sim: !!opt.sim, events: [] };
  [deckA, deckB].forEach((d, i) => {
    const P = { id: i, deckId: d.id, deckName: d.name, deck: shuffle(expand(d.main.map(c => [c[1], c[2]]), 1, i, G)), eggs: shuffle(expand(d.eggs.map(e => [e[0], e[1]]), 1, i, G)), hand: [], sec: [], trash: [], raise: null, field: [], tamers: [], opts: [], mull: false, eot: [] };
    G.players.push(P);
  });
  G.first = opt.first ?? (Math.random() < 0.5 ? 0 : 1);
  for (const P of G.players) { for (let i = 0; i < 5; i++) P.hand.push(P.deck.shift()); }
  return G;
}
function setupSecurity(G) { for (const P of G.players) { for (let i = 0; i < 5; i++) P.sec.push(P.deck.shift()); } }
function mulligan(G, p) { const P = G.players[p]; P.deck.push(...P.hand); P.hand = []; shuffle(P.deck); for (let i = 0; i < 5; i++) P.hand.push(P.deck.shift()); P.mull = true; }

/* ---------- 유틸 ---------- */
const opp = p => 1 - p;
const memOf = (G, p) => p === 0 ? G.mem : -G.mem;
function setMem(G, p, v) { v = Math.max(-10, Math.min(10, v)); G.mem = p === 0 ? v : -v; }
function log(G, text, kind = "", p = null) {
  if (G.sim) return;
  const e = { t: G.turn, p, text, kind };
  G.log.push(e); G.turnLog.push(e);
  if (G.ui && G.ui.onLog) G.ui.onLog(e);
}
function allStacks(G) { return [...G.players[0].field, ...G.players[1].field]; }
function findStack(G, uid) { for (const P of G.players) { for (const s of P.field) if (s.uid === uid) return s; if (P.raise && P.raise.uid === uid) return P.raise; for (const t of [...P.tamers, ...P.opts]) if (t.uid === uid) return t; } return null; }
function inField(G, st) { return G.players[st.owner].field.includes(st); }
const myTurn = (G, p) => G.cur === p;
const nextOppTurn = (G, p) => G.cur === p ? G.turn + 1 : G.turn + 2; // p 기준 '다음 상대 턴' 번호

/* ---------- 정의(효과) 조회 ---------- */
let DEFS = {};
function setDefs(d) { DEFS = d; }
const D = card => DEFS[card.no] || {};

/* ---------- 정적 계산 ---------- */
function ctxOf(G, st, card) { return { G, p: st.owner, o: opp(st.owner), self: st, card }; }
function liveBuffs(G, st) { return (st.buffs || []).filter(b => b.until >= G.turn); }
function colorsOf(G, st) {
  const t = top(st); const cs = [...C(t).colors];
  const d = D(t); if (d.extraColors) for (const c of d.extraColors(ctxOf(G, st, t))) if (!cs.includes(c)) cs.push(c);
  return cs;
}
function kwOf(G, st) {
  const k = {};
  if (st.kind === "tamer") return k;
  const t = top(st), dt = D(t), c0 = ctxOf(G, st, t);
  Object.assign(k, dt.kw || {}); if (dt.kwf) Object.assign(k, dt.kwf(c0) || {});
  for (const s of srcs(st)) { const ds = D(s); const cs = ctxOf(G, st, s); if (ds.ikw) Object.assign(k, ds.ikw); if (ds.ikwf) Object.assign(k, ds.ikwf(cs) || {}); }
  for (const x of G.players[st.owner].field) if (x !== st) for (const s of srcs(x)) { const ds = D(s); if (ds.kwAura) Object.assign(k, ds.kwAura(ctxOf(G, x, s), st) || {}); } // 크리사리몬 BT5-063
  for (const b of liveBuffs(G, st)) if (b.kw) Object.assign(k, b.kw);
  return k;
}
function dpOf(G, st) {
  if (st.kind === "tamer") return 0;
  const t = top(st); let v = C(t).dp || 0;
  const dt = D(t); if (dt.dp) v += dt.dp(ctxOf(G, st, t)) || 0;
  for (const s of srcs(st)) { const ds = D(s); if (ds.idp) v += ds.idp(ctxOf(G, st, s)) || 0; }
  for (const b of liveBuffs(G, st)) v += b.dp || 0;
  for (const P of G.players) for (const t2 of P.tamers) { const d2 = D(t2.card); if (d2.aura) v += d2.aura({ G, p: t2.owner, o: opp(t2.owner), self: t2, card: t2.card }, st) || 0; }
  return v;
}
function saOf(G, st) {
  const t = top(st); let v = 1;
  const dt = D(t), c0 = ctxOf(G, st, t); if (dt.sa) v += dt.sa(c0) || 0;
  for (const s of srcs(st)) { const ds = D(s); if (ds.isa) v += ds.isa(ctxOf(G, st, s)) || 0; }
  for (const b of liveBuffs(G, st)) v += b.sa || 0;
  for (const t2 of G.players[st.owner].tamers) { const d2 = D(t2.card); if (d2.saAura) v += d2.saAura({ G, p: t2.owner, o: opp(t2.owner), self: t2, card: t2.card }, st) || 0; }
  return Math.max(0, v);
}
function capOf(G, st) { // 알리시온: DP 소멸 효과 상한 보너스
  let v = 0; const t = top(st);
  const dt = D(t); if (dt.cap) v += dt.cap(ctxOf(G, st, t)) || 0;
  for (const s of srcs(st)) { const ds = D(s); if (ds.icap) v += ds.icap(ctxOf(G, st, s)) || 0; }
  for (const t2 of G.players[st.owner].tamers) { const d2 = D(t2.card); if (d2.capAura) v += d2.capAura({ G, p: t2.owner, o: opp(t2.owner), self: t2, card: t2.card }, st) || 0; }
  return v;
}
function levelOf(st) { return C(top(st)).lv || 0; }

/* ---------- 이벤트 ---------- */
// 모든 영구물(배틀/육성/테이머)의 on/ion 핸들러에 알림
async function emit(G, evt, ev) {
  if (G.winner !== null) return;
  for (const p of [G.cur, opp(G.cur)]) {
    const P = G.players[p];
    const list = [...P.field, ...(P.raise ? [P.raise] : []), ...P.tamers];
    for (const st of list) {
      if (st.kind === "tamer") { const d = D(st.card); if (d.on && d.on[evt]) await d.on[evt]({ G, p, o: opp(p), self: st, card: st.card }, ev); continue; }
      if (!P.field.includes(st) && P.raise !== st) continue;
      const t = top(st); const dt = D(t);
      if (dt.on && dt.on[evt] && P.field.includes(st)) await dt.on[evt](ctxOf(G, st, t), ev);
      for (const s of srcs(st)) { const ds = D(s); if (ds.ion && ds.ion[evt] && P.field.includes(st)) await ds.ion[evt](ctxOf(G, st, s), ev); }
      if (G.winner !== null) return;
    }
  }
}
function once(ctx, key) { const k = key + ":" + ctx.card.uid; if (ctx.self.once[k] === ctx.G.turn) return false; ctx.self.once[k] = ctx.G.turn; return true; }
function usedOnce(ctx, key) { return ctx.self.once[key + ":" + ctx.card.uid] === ctx.G.turn; }

/* ---------- 선택 ---------- */
// items: [{label, val, card, score}]  → val | null
async function choose(G, p, o) {
  const items = o.items.filter(Boolean);
  if (!items.length) return o.multi ? [] : null;
  const human = G.ui && !G.sim && p !== G.aiSide;
  if (human) return await G.ui.choose(p, { ...o, items });
  // AI: 힌트 우선, 아니면 점수 최댓값
  if (o.multi) { const max = o.max ?? items.length; const s = [...items].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)); return s.filter(i => (i.score ?? 1) > 0).slice(0, max).map(i => i.val); }
  if (G.hint) { const h = items.find(i => i.val && (i.val.uid === G.hint || (i.val.cards && i.val.cards.some(c => c.uid === G.hint)))); if (h) return h.val; }
  let best = null; for (const i of items) if (!best || (i.score ?? 0) > (best.score ?? 0)) best = i;
  if (o.optional && (best.score ?? 0) <= 0) return null;
  return best.val;
}
async function confirm(G, p, text, aiYes = true) {
  const human = G.ui && !G.sim && p !== G.aiSide;
  if (human) return await G.ui.confirm(p, text);
  return aiYes;
}
// 상대 디지몬 하나 고르기(AI 점수 = 위협도)
function threat(G, st) { return levelOf(st) * 10 + dpOf(G, st) / 1000 + srcs(st).length * 2 + (st.sus ? 0 : 3); }
function stackItem(G, st, score) { const t = top(st); return { label: `${krName(t)} · Lv${C(t).lv} · DP ${dpOf(G, st)}`, val: st, card: t, score: score ?? threat(G, st) }; }
async function pickOpp(ctx, filter = () => true, title = "상대 디지몬 1체를 고르세요", optional = false, scoreFn) {
  const { G } = ctx;
  const list = G.players[ctx.o].field.filter(filter);
  return await choose(G, ctx.p, { title, optional, items: list.map(s => stackItem(G, s, scoreFn ? scoreFn(s) : undefined)) });
}
async function pickOwn(ctx, filter = () => true, title = "내 디지몬 1체를 고르세요", optional = false, scoreFn) {
  const { G } = ctx;
  const list = G.players[ctx.p].field.filter(filter);
  return await choose(G, ctx.p, { title, optional, items: list.map(s => stackItem(G, s, scoreFn ? scoreFn(s) : 5)) });
}

/* ---------- 기본 행동 ---------- */
function draw(G, p, n = 1, why = "") {
  const P = G.players[p]; let k = 0;
  for (let i = 0; i < n; i++) { if (!P.deck.length) break; P.hand.push(P.deck.shift()); k++; }
  if (k) log(G, `${who(G, p)} ${k}장 드로우${why ? " (" + why + ")" : ""}`, "draw", p);
  return k;
}
function who(G, p) { return p === G.aiSide ? "Claude" : "나"; }
async function memAdd(G, p, n, srcKind = "") {
  if (n > 0) {
    // 테리어몬·가지몬: 상대는 테이머 효과 외에는 메모리를 플러스할 수 없음
    const block = G.players[opp(p)].field.find(s => top(s).no === "BT3-046" || top(s).no === "BT3-077");
    if (block && srcKind !== "tamer") { log(G, `${krName(top(block))} 효과로 ${who(G, p)} 메모리 +${n} 무효`, "eff", p); return; }
  }
  setMem(G, p, memOf(G, p) + n);
  log(G, `${who(G, p)} 메모리 ${n > 0 ? "+" : ""}${n} → ${memOf(G, p)}`, "mem", p);
}
function memTo3(G, p) { if (memOf(G, p) <= 2) { setMem(G, p, 3); log(G, `${who(G, p)} 테이머 효과로 메모리 3`, "mem", p); } }
function addBuff(G, st, b, untilWhat = "turn") {
  const until = untilWhat === "turn" ? G.turn : G.turn + 1; // "turn" = 이번 턴, "opp" = 다음 상대 턴 끝까지
  st.buffs.push({ ...b, until });
}
async function dpMinus(ctx, st, n) {
  addBuff(ctx.G, st, { dp: -n }, "turn");
  log(ctx.G, `${krName(top(st))} DP -${n} → ${dpOf(ctx.G, st)}`, "eff", ctx.p);
  await checkDP(ctx.G, ctx.p);
}
async function checkDP(G, byP) {
  for (const st of allStacks(G)) {
    if (!inField(G, st)) continue;
    if (dpOf(G, st) <= 0) { log(G, `${krName(top(st))} DP 0 → 소멸`, "del", st.owner); await destroy(G, st, { dp0: true, by: byP }); if (G.winner !== null) return; }
  }
}
function suspend(G, st, why = "") {
  if (st.sus) return false; st.sus = true;
  if (!G.sim) log(G, `${st.kind === "tamer" ? krName(st.card) : krName(top(st))} 레스트${why ? " (" + why + ")" : ""}`, "sus", st.owner);
  return true;
}
async function suspendEff(ctx, st) { if (suspend(ctx.G, st, "효과")) await emit(ctx.G, "suspended", { st }); }
async function activate(G, st, why = "") {
  if (!st.sus) return;
  if ((st.noActive || 0) >= G.turn) { log(G, `${krName(top(st))}는 이번에 액티브가 되지 않음`, "eff", st.owner); return; }
  st.sus = false; log(G, `${krName(top(st))} 액티브${why ? " (" + why + ")" : ""}`, "act", st.owner);
  if (G.phase === "main" && st.owner === G.cur) await emit(G, "activatedMain", { st });
}
function trashCards(G, p, cards) { for (const c of cards) if (!C(c).token) G.players[p].trash.push(c); }
function leaveField(G, st) { const P = G.players[st.owner]; const i = P.field.indexOf(st); if (i >= 0) P.field.splice(i, 1); }
// 오메가몬 BT5-086: 상대 효과로 소멸하거나 패·덱으로 돌아갈 때, 진화원의 Lv6 1장을 폐기하고 필드에 남음
async function stayInPlay(G, st, by) {
  if (by === undefined || by === st.owner || top(st).no !== "BT5-086") return false;
  const lv6 = srcs(st).filter(c => isType(c, "digimon") && C(c).lv === 6); if (!lv6.length) return false;
  const c = await choose(G, st.owner, { title: "폐기할 진화원 Lv6 카드(오메가몬이 필드에 남음)", optional: true, items: lv6.map(c => ({ label: krName(c), val: c, card: c, score: 10 })) });
  if (!c) return false;
  st.cards.splice(st.cards.indexOf(c), 1); trashCards(G, st.owner, [c]);
  log(G, `${krName(top(st))} 효과: ${krName(c)} 폐기, 필드에 남음`, "eff", st.owner); return true;
}
async function bounce(ctx, st) {
  const { G } = ctx; if (await stayInPlay(G, st, ctx.p)) return; leaveField(G, st); const t = top(st);
  trashCards(G, st.owner, srcs(st)); if (!C(t).token) G.players[st.owner].hand.push(t);
  log(G, `${krName(t)} 패로 되돌림 (진화원 ${srcs(st).length}장 폐기)`, "eff", ctx.p);
}
async function toDeckBottom(ctx, st) {
  const { G } = ctx; if (await stayInPlay(G, st, ctx.p)) return; leaveField(G, st); const t = top(st);
  trashCards(G, st.owner, srcs(st)); if (!C(t).token) G.players[st.owner].deck.push(t);
  log(G, `${krName(t)} 덱 아래로 (진화원 폐기)`, "eff", ctx.p);
}
async function trashSrcBottom(ctx, st, n) {
  const { G } = ctx; let k = 0;
  for (let i = 0; i < n; i++) { if (st.cards.length <= 1) break; const c = st.cards.shift(); trashCards(G, st.owner, [c]); k++; }
  if (k) { log(G, `${krName(top(st))} 진화원 ${k}장 폐기`, "eff", ctx.p); await emit(G, "srcTrashed", { st, by: ctx.p, n: k }); }
  return k;
}
async function dedigi(ctx, st, n) {
  const { G } = ctx; let k = 0;
  for (let i = 0; i < n; i++) { if (st.cards.length <= 1 || levelOf(st) <= 3) break; const c = st.cards.pop(); trashCards(G, st.owner, [c]); k++; }
  if (k) { log(G, `${krName(top(st))}(으)로 퇴화 ${k}`, "eff", ctx.p); await emit(G, "srcTrashed", { st, by: ctx.p, n: k }); }
}
function recover(G, p, n) { const P = G.players[p]; let k = 0; for (let i = 0; i < n; i++) { if (!P.deck.length) break; P.sec.unshift(P.deck.shift()); k++; } if (k) log(G, `${who(G, p)} 리커버리 +${k} (시큐리티 ${P.sec.length})`, "sec", p); }
function mill(G, p, n) { const P = G.players[p]; for (let i = 0; i < n; i++) if (P.deck.length) P.trash.push(P.deck.shift()); }
async function discard(G, p, n) {
  const P = G.players[p];
  for (let i = 0; i < n; i++) {
    if (!P.hand.length) return;
    const c = await choose(G, p, { title: `패에서 버릴 카드를 고르세요 (${i + 1}/${n})`, items: P.hand.map(h => ({ label: krName(h), val: h, card: h, score: 20 - (C(h).lv || 3) - (C(h).cost || 0) / 3 - (D(h).aiKeep || 0) })) });
    const k = P.hand.indexOf(c); if (k >= 0) { P.hand.splice(k, 1); P.trash.push(c); log(G, `${who(G, p)} ${krName(c)} 버림`, "eff", p); }
  }
}
// 덱 위 n장 공개 → 조건별로 1장씩 패에 → 나머지 덱 아래
async function revealPick(ctx, n, filters, toTop = false) {
  const { G, p } = ctx; const P = G.players[p];
  const rev = P.deck.splice(0, n); if (!rev.length) return [];
  log(G, `${who(G, p)} 덱 위 ${rev.length}장 공개: ${rev.map(krName).join(", ")}`, "eff", p);
  const got = [];
  for (const f of filters) {
    const cand = rev.filter(c => !got.includes(c) && f.test(c));
    if (!cand.length) continue;
    const c = await choose(G, p, { title: f.title || "패에 넣을 카드를 고르세요", optional: false, items: cand.map(c => ({ label: krName(c), val: c, card: c, score: (C(c).lv || 0) + 1 })) });
    if (c) got.push(c);
  }
  for (const c of got) P.hand.push(c);
  const rest = rev.filter(c => !got.includes(c));
  if (toTop) P.deck.unshift(...rest); else P.deck.push(...rest);
  if (got.length) log(G, `${who(G, p)} ${got.map(krName).join(", ")} 패에 추가`, "eff", p);
  return got;
}

/* ---------- 등장 ---------- */
function newStack(G, p, cards, sus = false) { return { uid: "s" + (G.uid++), kind: "digi", owner: p, cards, sus, entered: G.turn, buffs: [], once: {} }; }
async function putDigimon(G, p, card, o = {}) {
  const st = newStack(G, p, [card], !!o.sus);
  G.players[p].field.push(st);
  log(G, `${who(G, p)} ${krName(card)} 등장${o.free ? " (코스트 없이)" : ""}${o.sus ? " · 레스트" : ""}`, "play", p);
  if (o.rush) addBuff(G, st, { kw: { rush: true } }, "turn");
  if (!o.noOnPlay) { const d = D(card); if (d.onPlay) await d.onPlay(ctxOf(G, st, card)); }
  await emit(G, "played", { st, fromTrash: !!o.fromTrash, p });
  await checkDP(G, G.cur);
  return st;
}
async function putTamer(G, p, card, o = {}) {
  const t = { uid: "t" + (G.uid++), kind: "tamer", owner: p, card, sus: false, entered: G.turn, once: {}, buffs: [] };
  G.players[p].tamers.push(t);
  log(G, `${who(G, p)} 테이머 ${krName(card)} 등장${o.free ? " (코스트 없이)" : ""}`, "play", p);
  if (!o.noOnPlay) { const d = D(card); if (d.onPlay) await d.onPlay({ G, p, o: opp(p), self: t, card }); }
  return t;
}
function putOption(G, p, card) { // 메모리 부스트: 옵션을 배틀 에어리어에 두고, 다음 턴부터 ≪딜레이≫로 폐기해 효과 사용
  G.players[p].opts.push({ uid: "o" + (G.uid++), kind: "opt", owner: p, card, sus: false, entered: G.turn, once: {}, buffs: [] });
  log(G, `${who(G, p)} ${krName(card)} 배틀 에어리어에 둠`, "eff", p);
}
const inPlayOpt = (G, p, card) => G.players[p].opts.some(t => t.card === card);
async function playFromTrash(ctx, filter, title, o = {}) {
  const { G, p } = ctx; const P = G.players[p];
  const cand = P.trash.filter(c => isType(c, "digimon") && filter(c));
  const c = await choose(G, p, { title, optional: true, items: cand.map(c => ({ label: `${krName(c)} Lv${C(c).lv}`, val: c, card: c, score: (C(c).lv || 0) + (C(c).dp || 0) / 2000 })) });
  if (!c) return null;
  P.trash.splice(P.trash.indexOf(c), 1);
  const rush = P.field.some(s => top(s).no === "BT4-087") && myTurn(G, p); // 아누비스몬
  return await putDigimon(G, p, c, { free: true, fromTrash: true, noOnPlay: o.noOnPlay, sus: o.sus, rush });
}
async function playFromHand(ctx, filter, title, o = {}) {
  const { G, p } = ctx; const P = G.players[p];
  const cand = P.hand.filter(filter);
  const c = await choose(G, p, { title, optional: true, items: cand.map(c => ({ label: `${krName(c)}`, val: c, card: c, score: (C(c).lv || 1) + (C(c).cost || 0) / 3 })) });
  if (!c) return null;
  P.hand.splice(P.hand.indexOf(c), 1);
  if (isType(c, "tamer")) return await putTamer(G, p, c, { free: true, noOnPlay: o.noOnPlay });
  return await putDigimon(G, p, c, { free: true, noOnPlay: o.noOnPlay, sus: o.sus });
}
async function useOptionFree(ctx, filter, title) {
  const { G, p } = ctx; const P = G.players[p];
  const cand = P.hand.filter(c => isType(c, "option") && filter(c) && D(c).use);
  const c = await choose(G, p, { title, optional: true, items: cand.map(c => ({ label: krName(c), val: c, card: c, score: (C(c).cost || 0) + 1 })) });
  if (!c) return;
  P.hand.splice(P.hand.indexOf(c), 1);
  log(G, `${who(G, p)} 옵션 ${krName(c)} 코스트 없이 사용`, "opt", p);
  await D(c).use({ G, p, o: opp(p), self: null, card: c });
  if (!P.hand.includes(c) && !inPlayOpt(G, p, c)) P.trash.push(c);
  await emit(G, "optionUsed", { p });
  await checkDP(G, G.cur);
}

/* ---------- 소멸 ---------- */
function protectedFromEffect(G, st, by) {
  if (by === undefined || by === st.owner) return false;
  if (!kwOf(G, st).blocker) return false;
  return G.players[st.owner].field.some(s => top(s).no === "BT3-075"); // 크레니엄몬
}
async function destroy(G, st, o = {}) {
  if (!inField(G, st)) return false;
  if (o.effect && protectedFromEffect(G, st, o.by)) { log(G, `크레니엄몬 효과로 ${krName(top(st))}는 소멸하지 않음`, "eff", st.owner); return false; }
  if (o.effect && await stayInPlay(G, st, o.by)) return false;
  const P = G.players[st.owner]; leaveField(G, st);
  const t = top(st), ss = srcs(st), hadSrc = ss.length > 0;
  trashCards(G, st.owner, st.cards);
  if (!o.dp0) log(G, `${who(G, st.owner)}의 ${krName(t)} 소멸`, "del", st.owner);
  const snap = { ...st, cards: [...st.cards], hadSrc };
  // 소멸시 효과
  const dt = D(t); if (dt.onDelete) await dt.onDelete(ctxOf(G, snap, t), o);
  for (const s of ss) { const ds = D(s); if (ds.iOnDelete) await ds.iOnDelete(ctxOf(G, snap, s), o); }
  for (const b of liveBuffs(G, st)) if (b.revive && !C(t).token && P.trash.includes(t) && (hasName(t, "レオモン") || traitOf(t).includes("バンチョー"))) {
    P.trash.splice(P.trash.indexOf(t), 1); log(G, `${krName(t)} 효과로 레스트 상태로 다시 등장`, "eff", st.owner);
    await putDigimon(G, st.owner, t, { free: true, sus: true });
  }
  await emit(G, "deleted", { st: snap, owner: st.owner, dp0: !!o.dp0, battle: !!o.battle, by: o.by });
  return true;
}

/* ---------- 진화 가능 판정 ---------- */
function srcEvoMod(G, st, card) { let v = 0; for (const s of srcs(st)) { const ds = D(s); if (ds.iEvoMod) v += ds.iEvoMod(ctxOf(G, st, s), card) || 0; } return v; } // 진화원 효과로 줄어드는 진화 코스트(볼프몬 P-030)
function evoOptions(G, p, card) {
  const c = C(card); const P = G.players[p]; const out = [];
  if (c.type !== "digimon" || !c.evo) return out;
  const targets = [...P.field, ...(P.raise ? [P.raise] : [])];
  const noCut = G.players[opp(p)].field.some(s => top(s).no === "BT5-033"); // 큐트몬: 상대는 진화 코스트를 줄일 수 없음
  for (const st of targets) {
    const t = top(st); const tc = C(t);
    if (tc.token) continue;
    if (t.no === "BT4-115" && !hasName(card, "ルーチェモン")) continue; // 루체몬
    let best = null;
    for (const e of c.evo) if (tc.lv === e.lv && colorsOf(G, st).includes(e.color)) { if (!best || e.cost < best.cost) best = e; }
    const dc = D(card), dt = D(t), inF = P.field.includes(st);
    // 진화 조건을 무시하는 진화(오메가샤우트몬·인펠몬 / 길몬·브이몬). 육성 에어리어에서는 쓸 수 없음(공식 Q&A)
    const alt = inF ? (dc.altEvo ? dc.altEvo(st) : null) ?? (dt.altEvoTo ? dt.altEvoTo(ctxOf(G, st, t), card) : null) : null;
    if (alt !== null && alt !== undefined && (!best || alt < best.cost)) best = { cost: alt };
    if (!best) continue;
    let mod = 0, fused = false;
    if (dc.evoMod) mod += dc.evoMod({ G, p, card }, st) || 0;
    if (dt.evoFromMod) mod += dt.evoFromMod({ G, p, self: st, card: t }, card) || 0;
    if (inF) mod += srcEvoMod(G, st, card);
    if (inF && P.fusion === G.turn && tc.lv === 6 && c.lv === 7 && !noCut) { mod -= 6; fused = true; } // 궁극합체 디지몬으로 융합!
    if (noCut && mod < 0) mod = 0;
    out.push({ st, cost: Math.max(0, best.cost + mod), fused, noCut });
  }
  // 테이머를 Lv3 디지몬으로 취급하는 진화(아그니몬·볼프몬)
  const dc = D(card); if (dc.fromTamer) for (const tm of P.tamers) if (C(tm.card).colors.includes(dc.fromTamer)) {
    const e = c.evo.find(e => e.lv === 3); if (e) out.push({ st: tm, cost: e.cost, tamer: true, noCut });
  }
  return out;
}
function playCost(G, p, card) { let v = C(card).cost ?? 0; const d = D(card); if (d.costMod) v += d.costMod({ G, p, card }) || 0; return Math.max(0, v); }
function optionColorOK(G, p, card) {
  const P = G.players[p]; const cols = C(card).colors;
  const have = new Set();
  for (const s of P.field) for (const c of colorsOf(G, s)) have.add(c);
  if (P.raise) for (const c of colorsOf(G, P.raise)) have.add(c);
  for (const t of P.tamers) for (const c of C(t.card).colors) have.add(c);
  return cols.every(c => have.has(c));
}
// 공격·블록을 할 수 없는 상태: 라플레시몬 BT5-056의 효과, 헥세블라우몬 BT5-032(진화원 없는 상대 디지몬 전부)
function cantAct(G, st) { return (st.cantAct || 0) >= G.turn || (!srcs(st).length && G.players[opp(st.owner)].field.some(s => top(s).no === "BT5-032")); }
function canAttack(G, st) {
  if (st.kind !== "digi" || st.sus) return false;
  if (G.turn === 1) return false; // 알리시온: 선공 첫 턴은 드로우·공격 모두 불가(Game8 対戦のルール)
  const k = kwOf(G, st);
  if (st.entered === G.turn && !k.rush) return false;
  if (cantAct(G, st)) return false;
  const d = D(top(st)); if (d.cantAttack && d.cantAttack(ctxOf(G, st, top(st)))) return false;
  return true;
}
function attackTargets(G, st, blitz = false) {
  const p = st.owner, O = G.players[opp(p)]; const out = [];
  const k = kwOf(G, st);
  if (blitz && srcs(st).some(s => D(s).blitzActive)) k.attackActive = true; // 지크그레이몬 진화원 효과
  // 반쵸레오몬: 레스트 상태인 동안, 상대의 가장 DP 높은 디지몬은 레스트 디지몬만 공격 가능
  let onlySus = false;
  for (const s of O.field) if (top(s).no === "BD4-006" && s.sus && !myTurn(G, opp(p))) {
    const maxDp = Math.max(...G.players[p].field.map(x => dpOf(G, x)));
    if (dpOf(G, st) >= maxDp) onlySus = true;
  }
  if (!onlySus) out.push("player");
  for (const s of O.field) {
    const dt = D(top(s)); if (dt.untargetable && dt.untargetable(ctxOf(G, s, top(s)))) continue;
    if (s.sus) out.push(s);
    else if (k.attackActive || (k.attackActiveFewer && srcs(s).length < srcs(st).length)) out.push(s);
  }
  return out;
}

/* ---------- 행동 목록 ---------- */
function legalActions(G, p) {
  const P = G.players[p], acts = [];
  if (G.winner !== null || G.cur !== p || (G.phase !== "breed" && G.phase !== "main")) return acts;
  const m = memOf(G, p);
  if (G.phase === "breed") {
    if (!P.raise && P.eggs.length) acts.push({ id: "hatch", type: "hatch", label: "디지타마 부화" });
    if (P.raise && levelOf(P.raise) >= 3) acts.push({ id: "move", type: "move", label: `${krName(top(P.raise))} 배틀 에어리어로 이동` });
    acts.push({ id: "skipbreed", type: "skipbreed", label: "육성 단계 넘기기" });
  }
  for (const c of P.hand) {
    const cc = C(c);
    if (cc.type === "digimon" || cc.type === "tamer") { const cost = playCost(G, p, c); acts.push({ id: "play:" + c.uid, type: "play", card: c, cost, label: `${krName(c)} 등장 (코스트 ${cost} → 메모리 ${m - cost})` });
      const sp = D(c).sacPlay; if (sp && P.field.some(s => nameOf(top(s)) === sp.jp)) { const cs = Math.max(0, cost - sp.minus); acts.push({ id: "playS:" + c.uid, type: "play", sac: sp, card: c, cost: cs, label: `${krName(c)} 등장 (${sp.kr} 1체 소멸, 코스트 ${cs} → 메모리 ${m - cs})` }); } }
    if (cc.type === "option" && D(c).use && optionColorOK(G, p, c)) { const cost = playCost(G, p, c); acts.push({ id: "opt:" + c.uid, type: "opt", card: c, cost, label: `옵션 ${krName(c)} 사용 (코스트 ${cost} → 메모리 ${m - cost})` }); }
    for (const e of evoOptions(G, p, c)) {
      const where = P.raise === e.st ? "육성" : (e.tamer ? "테이머" : "배틀");
      const fromName = e.tamer ? krName(e.st.card) : krName(top(e.st));
      acts.push({ id: `evo:${c.uid}>${e.st.uid}`, type: "evo", card: c, st: e.st, cost: e.cost, fused: e.fused, tamer: !!e.tamer, label: `${fromName}(${where}) → ${krName(c)} 진화 (코스트 ${e.cost} → 메모리 ${m - e.cost})` });
      // 노키아: 배틀 에어리어의 디지몬이 진화할 때 테이머를 레스트해 코스트를 1씩 줄임
      const cut = !e.tamer && !e.noCut && P.field.includes(e.st) ? P.tamers.filter(t => !t.sus && D(t.card).evoCut && D(t.card).evoCut(c)) : [];
      for (let n = 1; n <= cut.length && n <= e.cost; n++) acts.push({ id: `evoC${n}:${c.uid}>${e.st.uid}`, type: "evo", cut: cut.slice(0, n), card: c, st: e.st, cost: e.cost - n, fused: e.fused, label: `${fromName}(${where}) → ${krName(c)} 진화 (${krName(cut[0].card)}${n > 1 ? " ×" + n : ""} 레스트, 코스트 ${e.cost - n} → 메모리 ${m - e.cost + n})` });
      const dc = D(c);
      const others = P.field.filter(s => s !== e.st && !s.sus);
      if (dc.absorb && !e.noCut && others.length && e.cost > 0) { const cost = Math.max(0, e.cost - dc.absorb); acts.push({ id: `evoA:${c.uid}>${e.st.uid}`, type: "evo", absorb: dc.absorb, card: c, st: e.st, cost, label: `${fromName} → ${krName(c)} 흡수 진화 (디지몬 1체 레스트, 코스트 ${cost})` }); }
      if (P.hidden === G.turn && !e.noCut && cc.colors.includes("green") && others.length && e.cost > 0) { const cost = Math.max(0, e.cost - 5); acts.push({ id: `evoH:${c.uid}>${e.st.uid}`, type: "evo", hidden: true, card: c, st: e.st, cost, label: `${fromName} → ${krName(c)} 진화 (숨겨진 힘: 디지몬 1체 레스트, 코스트 ${cost})` }); }
    }
  }
  for (const st of P.field) {
    if (canAttack(G, st)) for (const t of attackTargets(G, st)) {
      if (t === "player") acts.push({ id: `atk:${st.uid}>player`, type: "atk", st, target: "player", label: `${krName(top(st))}(DP ${dpOf(G, st)}) → 상대 시큐리티 공격 (체크 ${saOf(G, st)})` });
      else acts.push({ id: `atk:${st.uid}>${t.uid}`, type: "atk", st, target: t, label: `${krName(top(st))}(DP ${dpOf(G, st)}) → ${krName(top(t))}(DP ${dpOf(G, t)}) 공격` });
    }
    const t = top(st), dt = D(t);
    if (dt.burst && srcs(st).length >= dt.burst.n && !(dt.burst.once && usedOnce(ctxOf(G, st, t), "burst")) && !(dt.burst.cond && !dt.burst.cond(ctxOf(G, st, t))))
      acts.push({ id: `burst:${st.uid}`, type: "burst", st, label: `${krName(t)} 디지버스트${dt.burst.n} (${dt.burst.label})` });
    if (dt.mainAct && dt.mainAct.cond(ctxOf(G, st, t))) acts.push({ id: `main:${st.uid}`, type: "main", st, label: `${krName(t)} ${dt.mainAct.label}` });
  }
  for (const tm of P.tamers) { const d = D(tm.card); if (d.mainAct && !tm.sus && d.mainAct.cond({ G, p, o: opp(p), self: tm, card: tm.card })) acts.push({ id: `main:${tm.uid}`, type: "main", st: tm, label: `${krName(tm.card)} ${d.mainAct.label}` }); }
  for (const op of P.opts) if (op.entered !== G.turn && D(op.card).delay) acts.push({ id: `delay:${op.uid}`, type: "delay", st: op, label: `${krName(op.card)} ≪딜레이≫ (${D(op.card).delay.label})` });
  acts.push({ id: "end", type: "end", label: "턴 종료 (패스: 상대 메모리 3에서 시작)" });
  return acts;
}

/* ---------- 행동 실행 ---------- */
async function startMain(G, p) {
  if (G.phase !== "breed") return;
  G.phase = "main";
  for (const tm of [...G.players[p].tamers]) { const d = D(tm.card); if (d.startMain) await d.startMain({ G, p, o: opp(p), self: tm, card: tm.card }); }
}
/* ---------- 디지버스트 ---------- */
async function payBurst(ctx, n) { // 진화원 n장을 골라 폐기
  const { G, p, self: st } = ctx, P = G.players[p], ss = srcs(st);
  const picked = await choose(G, p, { title: `디지버스트: 폐기할 진화원 ${n}장`, multi: true, max: n, min: n, items: ss.map((c, i) => ({ label: `${krName(c)} Lv${C(c).lv ?? "-"}`, val: c, card: c, score: 10 - i + (D(c).burstBack ? 20 : 0) + (D(c).onBurstTrash ? 15 : 0) })) });
  const ch = (picked && picked.length === n) ? picked : ss.slice(0, n);
  for (const c of ch) { st.cards.splice(st.cards.indexOf(c), 1); if (D(c).burstBack && myTurn(G, p)) { P.hand.push(c); log(G, `${krName(c)} 패로 돌아옴`, "eff", p); } else P.trash.push(c); }
  log(G, `${who(G, p)} ${krName(top(st))} 디지버스트${n}`, "eff", p);
  return ch;
}
async function burstDone(ctx, ch) { // 디지버스트 효과를 처리한 뒤: 폐기된 카드의 효과 → '디지버스트를 발휘했을 때' 효과
  const { G, p } = ctx;
  for (const c of ch) { const d = D(c); if (d.onBurstTrash) await d.onBurstTrash({ ...ctx, card: c }); }
  await emit(G, "burst", { st: ctx.self, p });
}
/* ---------- 진격: 메모리가 상대 쪽 1 이상이면 이 디지몬으로 공격할 수 있음 ---------- */
async function blitz(ctx) {
  const { G, p, self: st } = ctx;
  if (G.winner !== null || memOf(G, p) > -1 || !inField(G, st) || !canAttack(G, st)) return;
  const O = G.players[opp(p)], dp = dpOf(G, st);
  const score = t => { if (t === "player") return !O.sec.length ? 1000 : 18 + saOf(G, st) * 6 - (dp < 5000 ? 8 : 0); const d = dpOf(G, t); return dp > d ? 20 + threat(G, t) / 2 : -5; };
  const t = await choose(G, p, { title: `진격: ${krName(top(st))}(으)로 공격할 대상`, optional: true, items: attackTargets(G, st, true).map(t => t === "player" ? { label: `상대 시큐리티 공격 (체크 ${saOf(G, st)})`, val: t, score: score(t) } : stackItem(G, t, score(t))) });
  if (t) { log(G, `${krName(top(st))} 진격`, "eff", p); await attack(G, p, st, t); }
}
/* ---------- 진화한 뒤: 1장 드로우 → [진화시] 효과 ---------- */
async function evolvedInto(G, p, st, c, fused = false) {
  const P = G.players[p];
  draw(G, p, 1, "진화 보너스");
  if (fused) { P.fusion = -1; P.eot.push(async () => { if (P.field.includes(st) && top(st) === c) await toDeckBottom(ctxOf(G, st, c), st); }); }
  // 육성 에어리어의 디지몬은 효과를 발휘하지 않음(종합 규칙 3-4-7-3). 진화 보너스 드로우만 함
  if (P.field.includes(st)) {
    const d = D(c), arma = C(c).lv === 7 && allStacks(G).some(s => top(s).no === "BT5-085"); // 아마게몬: Lv7의 [진화시] 효과 없음
    if (d.onEvo && arma) log(G, `아마게몬 효과로 ${krName(c)}의 [진화시] 효과는 발동하지 않음`, "eff", p);
    else if (d.onEvo) await d.onEvo(ctxOf(G, st, c));
    if (P.field.includes(st)) await emit(G, "evolved", { st, p, card: c });
  }
}
// 효과로 패의 카드로 진화(볼프몬 P-030). 진화 조건을 무시하고 정해진 코스트를 냄
async function evolveByEffect(ctx, card, cost) {
  const { G, p, self: st } = ctx, P = G.players[p];
  const noCut = G.players[opp(p)].field.some(s => top(s).no === "BT5-033");
  const pay = Math.max(0, cost + (noCut ? 0 : srcEvoMod(G, st, card)));
  P.hand.splice(P.hand.indexOf(card), 1); setMem(G, p, memOf(G, p) - pay); st.cards.push(card);
  log(G, `${who(G, p)} ${krName(st.cards[st.cards.length - 2])} → ${krName(card)} 진화 (메모리 ${memOf(G, p)})`, "evo", p);
  await evolvedInto(G, p, st, card);
}
async function doAction(G, p, act, hint = null) {
  if (G.winner !== null) return;
  const P = G.players[p];
  G.hint = hint || null;
  if (act.type === "hatch") { const e = P.eggs.shift(); P.raise = newStack(G, p, [e]); log(G, `${who(G, p)} ${krName(e)} 부화`, "breed", p); await startMain(G, p); return finishAction(G, p); }
  if (act.type === "move") { const st = P.raise; P.raise = null; P.field.push(st); log(G, `${who(G, p)} ${krName(top(st))} 배틀 에어리어로 이동`, "breed", p); await startMain(G, p); return finishAction(G, p); }
  if (act.type === "skipbreed") { await startMain(G, p); return finishAction(G, p); }
  await startMain(G, p);
  if (act.type === "end") { log(G, `${who(G, p)} 턴 종료(패스)`, "turn", p); if (memOf(G, p) > -3) setMem(G, opp(p), 3); return await endTurn(G); }
  if (act.type === "play") {
    const c = act.card;
    if (act.sac) {
      const r = await choose(G, p, { title: "코스트를 줄이려고 소멸시킬 내 디지몬", items: P.field.filter(s => nameOf(top(s)) === act.sac.jp).map(s => stackItem(G, s, 200 - threat(G, s))) });
      if (!r || !(await destroy(G, r, { effect: true, by: p }))) return finishAction(G, p);
    }
    P.hand.splice(P.hand.indexOf(c), 1); setMem(G, p, memOf(G, p) - act.cost);
    if (isType(c, "tamer")) await putTamer(G, p, c); else await putDigimon(G, p, c);
  } else if (act.type === "opt") {
    const c = act.card; P.hand.splice(P.hand.indexOf(c), 1); setMem(G, p, memOf(G, p) - act.cost);
    log(G, `${who(G, p)} 옵션 ${krName(c)} 사용 (메모리 ${memOf(G, p)})`, "opt", p);
    await D(c).use({ G, p, o: opp(p), self: null, card: c });
    if (!P.hand.includes(c) && !inPlayOpt(G, p, c)) P.trash.push(c);
    await emit(G, "optionUsed", { p });
  } else if (act.type === "evo") {
    const c = act.card; let st = act.st;
    if (act.absorb || act.hidden) {
      const others = P.field.filter(s => s !== st && !s.sus);
      const r = await choose(G, p, { title: "레스트할 내 디지몬을 고르세요(코스트 감소)", items: others.map(s => stackItem(G, s, 20 - threat(G, s))) });
      if (r) { suspend(G, r, act.hidden ? "숨겨진 힘" : "흡수 진화"); await emit(G, "suspended", { st: r }); }
      if (act.hidden) P.hidden = -1;
    }
    for (const tm of act.cut || []) suspend(G, tm, "진화 코스트 -1");
    P.hand.splice(P.hand.indexOf(c), 1); setMem(G, p, memOf(G, p) - act.cost);
    if (act.tamer) { // 테이머 → 디지몬
      P.tamers.splice(P.tamers.indexOf(st), 1);
      const ns = newStack(G, p, [st.card, c], st.sus); ns.entered = st.entered; P.field.push(ns); st = ns;
      log(G, `${who(G, p)} 테이머 ${krName(ns.cards[0])}를 ${krName(c)}(으)로 진화`, "evo", p);
    } else { st.cards.push(c); log(G, `${who(G, p)} ${krName(st.cards[st.cards.length - 2])} → ${krName(c)} 진화 (메모리 ${memOf(G, p)})`, "evo", p); }
    await evolvedInto(G, p, st, c, act.fused);
  } else if (act.type === "atk") {
    await attack(G, p, act.st, act.target);
  } else if (act.type === "burst") {
    const st = act.st, t = top(st), d = D(t), n = d.burst.n;
    const ctx = ctxOf(G, st, t); if (d.burst.once) once(ctx, "burst");
    const ch = await payBurst(ctx, n);
    await d.burst.run(ctx);
    await burstDone(ctx, ch);
  } else if (act.type === "delay") {
    const op = act.st; P.opts.splice(P.opts.indexOf(op), 1); P.trash.push(op.card);
    log(G, `${who(G, p)} ${krName(op.card)} ≪딜레이≫ 사용`, "opt", p);
    await D(op.card).delay.run({ G, p, o: opp(p), self: null, card: op.card });
  } else if (act.type === "main") {
    const st = act.st; const card = st.kind === "tamer" ? st.card : top(st);
    await D(card).mainAct.run({ G, p, o: opp(p), self: st, card });
  }
  await checkDP(G, p);
  return finishAction(G, p);
}
async function finishAction(G, p) {
  if (G.winner !== null) return;
  if (G.cur === p && memOf(G, p) < 0 && (G.phase === "main" || G.phase === "breed")) { log(G, `메모리가 상대 쪽(${-memOf(G, p)})으로 넘어가 턴 종료`, "turn", p); await endTurn(G); }
}

/* ---------- 공격 ---------- */
async function attack(G, p, st, target) {
  const o = opp(p), O = G.players[o];
  suspend(G, st);
  log(G, `${who(G, p)} ${krName(top(st))}(DP ${dpOf(G, st)})로 ${target === "player" ? "시큐리티" : krName(top(target)) + "(DP " + dpOf(G, target) + ")"} 공격`, "atk", p);
  G.atkTurn = G.turn;
  await emit(G, "suspended", { st });
  if (levelOf(st) === 3) for (const Q of G.players) for (const tm of Q.tamers) if (tm.card.no === "BT5-091") await memAdd(G, p, -1); // 아이바 타쿠미
  await emit(G, "attacks", { st, p, target });
  // 공격시 효과
  const t = top(st); const dt = D(t);
  const ctx = ctxOf(G, st, t); ctx.target = target;
  if (dt.onAttack && inField(G, st)) await dt.onAttack(ctx);
  for (const s of srcs(st)) { const ds = D(s); if (ds.iOnAttack && inField(G, st)) { const c2 = ctxOf(G, st, s); c2.target = target; await ds.iOnAttack(c2); } }
  await checkDP(G, p);
  if (G.winner !== null || !inField(G, st)) return;
  if (target !== "player" && !inField(G, target)) { log(G, "공격 대상이 사라져 공격 종료", "atk", p); return; }
  if (await endAttackByX(G, p, st, target)) { await checkDP(G, p); return; }
  // 블록
  const k = kwOf(G, st);
  const blockers = k.unblockable ? [] : O.field.filter(b => b !== target && !b.sus && !cantAct(G, b) && kwOf(G, b).blocker);
  if (blockers.length) {
    const b = await chooseBlock(G, o, st, target, blockers);
    if (b) {
      suspend(G, b); log(G, `${who(G, o)} ${krName(top(b))}(DP ${dpOf(G, b)})로 블록!`, "block", o);
      await emit(G, "suspended", { st: b });
      if (G.ui && G.ui.flash) await G.ui.flash({ kind: "block", card: top(b), p: o });
      target = b;
      if (!inField(G, target) || !inField(G, st)) return;
    }
  }
  if (target === "player") await securityCheck(G, p, st, saOf(G, st));
  else await battle(G, p, st, target);
  await checkDP(G, p);
}
// 오메가몬 X항체 BT5-111: 상대 디지몬이 공격했을 때 진화원 2장을 골라 폐기하면 그 공격이 끝남
async function endAttackByX(G, p, st, target) {
  const o = opp(p), O = G.players[o];
  for (const x of [...O.field]) {
    if (top(x).no !== "BT5-111" || srcs(x).length < 2) continue;
    const ai = target === "player" ? O.sec.length <= saOf(G, st) + 1 : dpOf(G, st) >= dpOf(G, target); // 규칙 AI: 위험한 공격만 막음
    if (!(await confirm(G, o, `${krName(top(st))} (DP ${dpOf(G, st)}) → ${target === "player" ? "시큐리티" : krName(top(target))} · 오메가몬 X항체의 진화원 2장을 폐기해 이 공격을 끝낼까요?`, ai))) continue;
    const ss = srcs(x), picked = await choose(G, o, { title: "폐기할 진화원 2장", multi: true, max: 2, min: 2, items: ss.map((c, i) => ({ label: `${krName(c)} Lv${C(c).lv ?? "-"}`, val: c, card: c, score: 10 - i })) });
    for (const c of (picked && picked.length === 2) ? picked : ss.slice(0, 2)) { x.cards.splice(x.cards.indexOf(c), 1); trashCards(G, o, [c]); }
    log(G, `${krName(top(x))} 효과: 진화원 2장 폐기, 공격 종료`, "eff", o);
    return true;
  }
  return false;
}
async function chooseBlock(G, o, atk, target, blockers) {
  const human = G.ui && !G.sim && o !== G.aiSide;
  if (human) return await G.ui.chooseBlock(o, atk, target, blockers);
  // AI: 공격을 막을 가치가 있으면 블록
  const adp = dpOf(G, atk), O = G.players[o];
  const scored = blockers.map(b => { const bdp = dpOf(G, b); const win = bdp > adp, tie = bdp === adp; return { b, win, tie, bdp }; });
  const winners = scored.filter(x => x.win).sort((a, b) => a.bdp - b.bdp);
  if (winners.length) return winners[0].b;
  if (target === "player") {
    const danger = O.sec.length <= saOf(G, atk) || O.sec.length <= 2;
    if (danger) return scored.sort((a, b) => b.bdp - a.bdp)[0].b;
    const cheap = scored.filter(x => levelOf(x.b) <= 4 && (x.tie || levelOf(atk) >= 6)).sort((a, b) => a.bdp - b.bdp);
    if (cheap.length && levelOf(atk) >= 5 && O.sec.length <= 3) return cheap[0].b;
  } else if (threat(G, target) > 45) { const t2 = scored.find(x => x.tie); if (t2) return t2.b; }
  return null;
}
function battleCompare(G, a, b) {
  // 설녀몬: DP 대신 진화원 장수 비교
  const useSrc = st => { const t = top(st); return (t.no === "BD2-005") || (t.no === "SD2-05" && myTurn(G, st.owner)); };
  if (useSrc(a) || useSrc(b)) return { a: srcs(a).length, b: srcs(b).length, mode: "진화원 장수" };
  return { a: dpOf(G, a), b: dpOf(G, b), mode: "DP" };
}
async function battle(G, p, atk, def) {
  const r = battleCompare(G, atk, def);
  log(G, `배틀: ${krName(top(atk))} ${r.a} vs ${krName(top(def))} ${r.b} (${r.mode})`, "battle", p);
  const atkDies = r.a <= r.b, defDies = r.b <= r.a;
  const kA = kwOf(G, atk), kD = kwOf(G, def);
  let atkGone = false, defGone = false;
  if (defDies) defGone = await destroy(G, def, { battle: true, by: p });
  if (atkDies) atkGone = await battleDestroy(G, atk, p);
  if (G.winner !== null) return;
  // 길동무
  if (defGone && !atkDies && kD.retaliation && inField(G, atk)) { log(G, `${krName(top(def))} 길동무 발동`, "eff", def.owner); atkGone = await destroy(G, atk, { effect: true, by: def.owner }); }
  if (atkGone && !defDies && kA.retaliation && inField(G, def)) { log(G, `${krName(top(atk))} 길동무 발동`, "eff", p); await destroy(G, def, { effect: true, by: p }); }
  if (atkGone && !defGone && !defDies && inField(G, def)) await emit(G, "battleKO", { winner: def, p: def.owner }); // 막은 쪽이 이긴 경우(메카노몬)
  if (defGone && !atkGone && inField(G, atk)) {
    await emit(G, "battleKO", { winner: atk, p });
    if (kA.pierce && G.winner === null && inField(G, atk)) { log(G, `${krName(top(atk))} 관통! 시큐리티 체크`, "eff", p); await securityCheck(G, p, atk, saOf(G, atk)); }
  }
}
async function battleDestroy(G, st, byP) {
  // 디아블로몬 BT2-082: 다른 디아블로몬을 대신 소멸
  if (top(st).no === "BT2-082") {
    const alt = G.players[st.owner].field.filter(s => s !== st && hasName(top(s), "ディアボロモン"));
    if (alt.length) {
      const a = await choose(G, st.owner, { title: "대신 소멸시킬 디아블로몬", optional: true, items: alt.map(s => stackItem(G, s, 50 - threat(G, s))) });
      if (a) { log(G, `디아블로몬 효과: ${krName(top(a))}를 대신 소멸`, "eff", st.owner); await destroy(G, a, { effect: true, by: st.owner }); return false; }
    }
  }
  return await destroy(G, st, { battle: true, by: byP });
}
async function securityCheck(G, p, st, n) {
  const o = opp(p), O = G.players[o];
  if (!O.sec.length) { G.winner = p; G.endReason = `${who(G, p)}의 ${krName(top(st))} 다이렉트 어택`; log(G, `${G.endReason}! ${who(G, p)} 승리`, "win", p); return; }
  for (let i = 0; i < n; i++) {
    if (!O.sec.length || !inField(G, st) || G.winner !== null) break;
    const c = O.sec.shift(); const cc = C(c);
    log(G, `시큐리티 체크 ${i + 1}/${n}: ${krName(c)}${cc.type === "digimon" ? " (DP " + cc.dp + ")" : ""}`, "sec", p);
    if (G.ui && G.ui.flash) await G.ui.flash({ kind: "sec", card: c, p });
    if (cc.type === "digimon" && D(c).secNoBattle) { // 오메가몬 즈왈트 DEFEAT: 배틀 없이 등장
      log(G, `${krName(c)} 시큐리티 효과 발동`, "eff", o); await putDigimon(G, o, c, { free: true });
    } else if (cc.type === "digimon") {
      const after = !!D(c).secAfterBattle; // 배틀이 끝나면 등장(코어드라몬·지오그레이몬·셰이드몬)
      let sdp = cc.dp;
      // 야옹몬: 상대 턴, 레스트 상태인 동안 내 시큐리티 디지몬 DP+1000
      for (const s of O.field) for (const x of srcs(s)) if (x.no === "BT2-003" && s.sus && !myTurn(G, o)) sdp += 1000;
      const adp = dpOf(G, st);
      log(G, `시큐리티 배틀: ${krName(top(st))} ${adp} vs ${krName(c)} ${sdp}`, "battle", p);
      if (!after) O.trash.push(c);
      let dead = false;
      if (adp <= sdp) {
        if (kwOf(G, st).jamming) log(G, `${krName(top(st))} 재밍으로 살아남음`, "eff", p);
        else { await destroy(G, st, { battle: true, by: o, security: true }); dead = true; }
      }
      if (after) { log(G, `${krName(c)} 시큐리티 효과 발동`, "eff", o); await putDigimon(G, o, c, { free: true }); }
      if (dead) break;
    } else {
      const d = D(c), mute = cc.type === "option" && myTurn(G, p) && inField(G, st) && (!!D(top(st)).noOptSec || !!kwOf(G, st).noOptSec); // 워그레이몬 BT1-025, 치밀한 전술 BT3-097
      if (mute) { log(G, `${krName(top(st))} 효과로 ${krName(c)}의 [시큐리티] 효과는 발동하지 않음`, "eff", p); O.trash.push(c); }
      else if (d.security) { log(G, `${krName(c)} 시큐리티 효과 발동`, "eff", o); await d.security({ G, p: o, o: p, self: null, card: c, sec: true }); }
      else O.trash.push(c);
      if (cc.type === "option" && !O.hand.includes(c) && !O.trash.includes(c) && !inPlayOpt(G, o, c)) O.trash.push(c);
      if (cc.type === "tamer" && !O.tamers.some(t => t.card === c) && !O.trash.includes(c) && !O.hand.includes(c)) O.trash.push(c);
      await checkDP(G, G.cur);
    }
  }
}

/* ---------- 턴 진행 ---------- */
async function startTurn(G, p) {
  G.turn++; G.cur = p; G.phase = "unsus"; G.turnLog = [];
  const P = G.players[p], O = G.players[opp(p)];
  log(G, `── 턴 ${G.turn} · ${who(G, p)} 차례 (메모리 ${memOf(G, p)}) ──`, "turnstart", p);
  G.hist.push(snapshot(G));
  // 액티브 페이즈
  for (const st of [...P.field, ...P.tamers]) {
    if (!st.sus) continue;
    if ((st.noActive || 0) >= G.turn || (st.frozenNext && st.frozenNext >= G.turn)) { log(G, `${st.kind === "tamer" ? krName(st.card) : krName(top(st))}는 액티브가 되지 않음`, "eff", p); continue; }
    st.sus = false;
    if (st.kind === "digi") await emit(G, "unsusPhase", { st });
  }
  for (const st of O.field) if (st.sus && kwOf(G, st).reboot) { st.sus = false; log(G, `${krName(top(st))} 재기동으로 액티브`, "act", opp(p)); }
  // 턴 시작시
  for (const tm of [...P.tamers]) { const d = D(tm.card); if (d.startTurn) await d.startTurn({ G, p, o: opp(p), self: tm, card: tm.card }); }
  // 드로우
  if (!(G.turn === 1)) {
    if (!P.deck.length) { G.winner = opp(p); G.endReason = `${who(G, p)}의 덱이 바닥남`; log(G, G.endReason, "win", p); return; }
    draw(G, p, 1);
  }
  G.phase = "breed";
}
async function endTurn(G) {
  if (G.winner !== null) return;
  const p = G.cur, P = G.players[p];
  G.phase = "end";
  for (const tm of [...P.tamers]) { const d = D(tm.card); if (d.endTurn) await d.endTurn({ G, p, o: opp(p), self: tm, card: tm.card }); }
  if (G.atkTurn !== G.turn) for (const st of [...G.players[opp(p)].field]) for (const s of srcs(st)) { const ds = D(s); if (ds.iQuietTurn) await ds.iQuietTurn(ctxOf(G, st, s)); } // 토이아구몬: 상대가 공격하지 않은 턴
  for (const f of P.eot.splice(0)) await f();
  await checkDP(G, p);
  // 버프 만료
  for (const st of [...allStacks(G), ...G.players[0].tamers, ...G.players[1].tamers]) st.buffs = (st.buffs || []).filter(b => b.until > G.turn);
  if (G.winner !== null) return;
  G.phase = "between";
}
function snapshot(G) {
  const s = p => { const P = G.players[p]; return { sec: P.sec.length, hand: P.hand.map(krName), deck: P.deck.length, trash: P.trash.length, raise: P.raise ? `${krName(top(P.raise))} Lv${levelOf(P.raise)}` : "", field: P.field.map(x => `${krName(top(x))}(Lv${levelOf(x)} DP${dpOf(G, x)}${x.sus ? " 레스트" : ""} 진화원${srcs(x).length})`), tamers: [...P.tamers, ...P.opts].map(t => krName(t.card) + (t.sus ? "(레스트)" : "")) }; };
  return { turn: G.turn, cur: G.cur, mem: memOf(G, G.cur), me: s(0), ai: s(1) };
}

/* ---------- 내보내기 ---------- */
const CORE = { DB, C, D, krName, top, srcs, nameOf, hasName, traitOf, isType, newGame, setupSecurity, mulligan, opp, memOf, setMem, log, allStacks, findStack, inField, myTurn, setDefs, colorsOf, kwOf, dpOf, saOf, capOf, levelOf, emit, once, usedOnce, choose, confirm, threat, stackItem, pickOpp, pickOwn, draw, who, memAdd, memTo3, addBuff, dpMinus, checkDP, suspend, suspendEff, activate, trashCards, bounce, toDeckBottom, trashSrcBottom, dedigi, recover, mill, discard, revealPick, putDigimon, putTamer, playFromTrash, playFromHand, useOptionFree, destroy, evoOptions, playCost, optionColorOK, canAttack, attackTargets, legalActions, doAction, attack, battle, securityCheck, startTurn, endTurn, snapshot, cantAct, putOption, payBurst, burstDone, blitz, evolveByEffect, nextOppTurn, sleep, shuffle, COLOR_KR, ctxOf, newStack };
if (typeof module !== "undefined") module.exports = CORE;
