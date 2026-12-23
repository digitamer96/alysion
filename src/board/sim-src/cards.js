/* 카드 효과 구현 + 한국어 효과 문구
   k: 한국어 효과(본문), ki: 한국어 진화원 효과. 원문은 SIM_DB(eff/inh, 일본어). */
"use strict";
function makeDefs(X) {
  const { C, top, srcs, hasName, traitOf, isType, opp, memOf, setMem, log, dpOf, saOf, capOf, levelOf, once, choose, confirm, pickOpp, pickOwn, draw, who, memAdd, memTo3, addBuff, dpMinus, checkDP, suspend, suspendEff, activate, bounce, toDeckBottom, trashSrcBottom, dedigi, recover, mill, discard, revealPick, putDigimon, putTamer, playFromTrash, playFromHand, useOptionFree, destroy, kwOf, krName, myTurn, nextOppTurn, threat, stackItem, emit } = X;
  const D = {};
  const oppField = ctx => ctx.G.players[ctx.o].field;
  const myField = ctx => ctx.G.players[ctx.p].field;
  const P = ctx => ctx.G.players[ctx.p];
  const alys = card => traitOf(card).includes("アリシオン");
  const alysSt = st => alys(top(st));
  const leoLike = card => hasName(card, "レオモン") || traitOf(card).includes("バンチョー");
  const isHybrid = card => traitOf(card).includes("ハイブリッド体");
  const tamerCount = (ctx, color) => P(ctx).tamers.filter(t => !color || C(t.card).colors.includes(color)).length;
  const secN = ctx => P(ctx).sec.length;
  const T = (ctx) => myTurn(ctx.G, ctx.p);

  // 공통 효과 조각
  const delOpp = async (ctx, filter, title) => { const t = await pickOpp(ctx, filter, title); if (t) await destroy(ctx.G, t, { effect: true, by: ctx.p }); return t; };
  const delDP = (n) => async ctx => { const lim = n + capOf(ctx.G, ctx.self); await delOpp(ctx, s => dpOf(ctx.G, s) <= lim, `DP ${lim} 이하 상대 디지몬 1체 소멸`); };
  const minus = async (ctx, n) => { const t = await pickOpp(ctx, () => true, `상대 디지몬 1체 DP -${n}`, false, s => (dpOf(ctx.G, s) <= n ? 100 : 0) + threat(ctx.G, s)); if (t) await dpMinus(ctx, t, n); };
  const restOpp = async (ctx, filter = () => true, title = "레스트시킬 상대 디지몬") => { const t = await pickOpp(ctx, s => !s.sus && filter(s), title); if (t) await suspendEff(ctx, t); return t; };
  const trashSrc1 = async (ctx, n = 1, filter = s => srcs(s).length > 0) => { const t = await pickOpp(ctx, filter, `진화원 ${n}장(아래부터) 폐기할 상대 디지몬`, false, s => srcs(s).length * 5 + threat(ctx.G, s)); if (t) await trashSrcBottom(ctx, t, n); };
  const bounceOpp = async (ctx, filter, title) => { const t = await pickOpp(ctx, filter, title); if (t) await bounce(ctx, t); return t; };
  const blockerMemMinus = { kw: { blocker: true }, onAttack: async ctx => memAdd(ctx.G, ctx.p, -2) };
  const memTamer = { startTurn: async ctx => memTo3(ctx.G, ctx.p) };
  const secPlay = { security: async ctx => { await putTamer(ctx.G, ctx.p, ctx.card, { free: true }); } };
  const secToHand = { security: async ctx => { P(ctx).hand.push(ctx.card); log(ctx.G, `${krName(ctx.card)} 패에 추가`, "eff", ctx.p); } };
  const restTamer = ctx => { if (ctx.self.sus) return false; suspend(ctx.G, ctx.self, "테이머 효과"); return true; };

  /* ===== 빨강 ===== */
  D["BD1-001"] = { ki: "[내 턴] 특징 「알리시온」을 가진 이 디지몬의 DP 소멸 효과 상한 +1000.", icap: ctx => T(ctx) && alysSt(ctx.self) ? 1000 : 0 };
  D["BD1-002"] = { ki: "[내 턴] 특징 「알리시온」을 가진 이 디지몬의 DP 소멸 효과 상한 +1000.", icap: ctx => T(ctx) && alysSt(ctx.self) ? 1000 : 0 };
  D["BD1-003"] = { k: "[진화시] DP 2000 이하 상대 디지몬 1체를 소멸.", onEvo: delDP(2000) };
  D["BD1-005"] = { ki: "[내 턴][턴 1회] 상대 디지몬이 소멸했을 때, 턴 종료까지 이 디지몬은 시큐리티 어택 +1.", ion: { deleted: async (ctx, ev) => { if (T(ctx) && ev.owner === ctx.o && once(ctx, "rep")) { addBuff(ctx.G, ctx.self, { sa: 1 }); log(ctx.G, `${krName(top(ctx.self))} 시큐리티 어택 +1`, "eff", ctx.p); } } } };
  D["BD1-006"] = { k: "[시큐리티 어택 +1] [공격시][턴 1회] DP 4000 이하 상대 디지몬 1체를 소멸.", sa: () => 1, onAttack: async ctx => { if (once(ctx, "atk")) await delDP(4000)(ctx); } };
  D["BT1-019"] = { k: "효과 없음" };
  D["BT1-020"] = { k: "효과 없음" };
  D["BT1-023"] = { k: "[등장시] ≪블로커≫를 가진 상대 디지몬 1체를 소멸.", onPlay: async ctx => { await delOpp(ctx, s => kwOf(ctx.G, s).blocker, "블로커 상대 디지몬 1체 소멸"); } };
  D["BT1-026"] = { k: "≪관통≫", kw: { pierce: true } };
  D["BT2-001"] = { ki: "[내 턴] 상대 트래시가 5장 이상인 동안 DP +1000.", idp: ctx => T(ctx) && ctx.G.players[ctx.o].trash.length >= 5 ? 1000 : 0 };
  D["BT2-009"] = { ki: "[내 턴] 상대 트래시가 5장 이상인 동안 DP +1000.", idp: ctx => T(ctx) && ctx.G.players[ctx.o].trash.length >= 5 ? 1000 : 0 };
  D["BT2-010"] = { k: "[소멸시] 내 턴이면 메모리 +1.", onDelete: async ctx => { if (T(ctx)) await memAdd(ctx.G, ctx.p, 1); } };
  D["BT2-016"] = { k: "효과 없음" };
  D["BT2-018"] = { k: "[시큐리티 어택 +1] [등장시] DP 4000 이하 상대 디지몬 전부 소멸.", sa: () => 1, onPlay: async ctx => { for (const s of [...oppField(ctx)]) if (dpOf(ctx.G, s) <= 4000) await destroy(ctx.G, s, { effect: true, by: ctx.p }); } };
  D["BT4-007"] = { k: "효과 없음" };
  D["BT4-009"] = { k: "[등장시] 덱 위 3장 공개 → 특징 「하이브리드체」 디지몬 1장과 빨강 테이머 1장을 패에. 나머지는 덱 아래.", onPlay: async ctx => { await revealPick(ctx, 3, [{ test: c => isType(c, "digimon") && isHybrid(c), title: "하이브리드체 디지몬" }, { test: c => isType(c, "tamer") && C(c).colors.includes("red"), title: "빨강 테이머" }]); } };
  D["BT4-011"] = { k: "패의 이 카드는 내 빨강 테이머를 빨강 Lv3 디지몬으로 취급해 진화할 수 있음.", fromTamer: "red" };
  D["BT4-017"] = { k: "[내 턴] 이 디지몬의 색은 노랑으로도 취급. [메인] ≪디지버스트2≫: 패에서 빨강 또는 노랑 등장 코스트 4 이하 테이머 1장을 코스트 없이 등장.", ki: "[공격시] 내 테이머가 있으면 이번 턴 상대 디지몬 1체 DP -2000.",
    extraColors: ctx => T(ctx) ? ["yellow"] : [], burst: { n: 2, label: "테이머 무료 등장", run: async ctx => { await playFromHand(ctx, c => isType(c, "tamer") && (C(c).colors.includes("red") || C(c).colors.includes("yellow")) && (C(c).cost ?? 0) <= 4, "코스트 없이 등장시킬 테이머"); } },
    iOnAttack: async ctx => { if (tamerCount(ctx) > 0) await minus(ctx, 2000); } };
  D["BT1-009"] = { k: "효과 없음" };
  D["SD1-02"] = { k: "[등장시] 덱 위 5장 공개 → 특징 「알리시온」 빨강 카드 1장을 패에. 나머지는 덱 아래.", ki: "[내 턴] DP +1000.", onPlay: async ctx => { await revealPick(ctx, 5, [{ test: c => alys(c) && C(c).colors.includes("red"), title: "알리시온 빨강 카드" }]); }, idp: ctx => T(ctx) ? 1000 : 0 };
  D["SD1-03"] = { k: "[진화시] 턴 종료까지 이 디지몬 DP +2000.", ki: "[내 턴] 특징 「알리시온」을 가진 이 디지몬의 DP 소멸 효과 상한 +1000.", onEvo: async ctx => { addBuff(ctx.G, ctx.self, { dp: 2000 }); }, icap: ctx => T(ctx) && alysSt(ctx.self) ? 1000 : 0 };
  D["SD1-04"] = { k: "[공격시] DP 4000 이하 상대 디지몬 1체를 소멸.", ki: "[내 턴] 특징 「알리시온」을 가진 이 디지몬은 시큐리티 어택 +1.", onAttack: delDP(4000), isa: ctx => T(ctx) && alysSt(ctx.self) ? 1 : 0 };
  D["SD1-05"] = { k: "[진화시] DP 6000 이하 상대 디지몬 1체를 소멸.", onEvo: delDP(6000) };
  D["SD1-06"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [내 턴] 특징 「알리시온」 내 디지몬의 DP 소멸 효과 상한 +2000. [시큐리티] 코스트 없이 등장.", ...memTamer, ...secPlay, capAura: (ctx, st) => T(ctx) && alysSt(st) ? 2000 : 0 };
  D["SD1-07"] = { k: "[메인] 턴 종료까지 특징 「알리시온」 내 디지몬 1체는 액티브 상태 상대 디지몬도 공격 가능. [시큐리티] 이 카드를 패에.", ...secToHand,
    use: async ctx => { const t = await pickOwn(ctx, s => alysSt(s), "액티브 디지몬도 공격할 수 있게 할 내 디지몬", false, s => dpOf(ctx.G, s) / 1000); if (t) { addBuff(ctx.G, t, { kw: { attackActive: true } }); log(ctx.G, `${krName(top(t))} 액티브 디지몬 공격 가능`, "eff", ctx.p); } } };
  D["ST1-02"] = { k: "효과 없음" };
  D["ST1-03"] = { ki: "[내 턴] DP +1000.", idp: ctx => T(ctx) ? 1000 : 0 };
  D["ST1-06"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };
  D["ST1-07"] = { ki: "≪시큐리티 어택 +1≫", isa: () => 1 };
  D["ST1-10"] = { k: "효과 없음" };
  D["ST1-16"] = { k: "[메인] 상대 디지몬 1체를 소멸. [시큐리티] 이 카드의 [메인] 효과 발휘.", use: async ctx => { await delOpp(ctx, () => true, "소멸시킬 상대 디지몬"); }, security: async ctx => { await delOpp(ctx, () => true, "소멸시킬 상대 디지몬"); } };

  /* ===== 파랑 ===== */
  D["BD2-001"] = { ki: "[서로의 턴][턴 1회] 상대 디지몬의 진화원이 효과로 폐기되었을 때, 이 디지몬이 특징 「알리시온」을 가지면 1드로우.", ion: { srcTrashed: async (ctx, ev) => { if (ev.st.owner === ctx.o && alysSt(ctx.self) && once(ctx, "poko")) draw(ctx.G, ctx.p, 1, "포코몬"); } } };
  D["BD2-002"] = { k: "[등장시] 덱 위 5장 공개 → 특징 「알리시온」 파랑 카드 1장을 패에. 나머지는 덱 아래.", onPlay: async ctx => { await revealPick(ctx, 5, [{ test: c => alys(c) && C(c).colors.includes("blue"), title: "알리시온 파랑 카드" }]); } };
  D["BD2-003"] = { ki: "[공격시][턴 1회] 상대 디지몬 1체의 진화원을 아래에서 1장 폐기.", iOnAttack: async ctx => { if (once(ctx, "tenko")) await trashSrc1(ctx, 1); } };
  D["BD2-004"] = { ki: "[공격시][턴 1회] 진화원을 가진 상대 디지몬이 없으면 이 디지몬을 액티브로.", iOnAttack: async ctx => { if (!oppField(ctx).some(s => srcs(s).length) && once(ctx, "sekka")) await activate(ctx.G, ctx.self, "눈꽃몬"); } };
  D["BD2-005"] = { k: "[진화시] 상대 디지몬 1체의 진화원을 아래에서 3장 폐기. 그 후 상대 턴 종료까지 이 디지몬은 ≪블로커≫. [서로의 턴] 시큐리티 디지몬 이외와의 배틀에서는 DP 대신 진화원 장수를 비교.",
    onEvo: async ctx => { await trashSrc1(ctx, 3); addBuff(ctx.G, ctx.self, { kw: { blocker: true } }, "opp"); } };
  D["BD2-008"] = { k: "[내 메인 페이즈 시작시] 특징 「알리시온」 내 디지몬이 있으면 메모리 +1. [메인] 이 테이머를 레스트 → 턴 종료까지 「알리시온」 파랑 내 디지몬 1체에 ≪관통≫. [시큐리티] 코스트 없이 등장.", ...secPlay,
    startMain: async ctx => { if (myField(ctx).some(alysSt)) await memAdd(ctx.G, ctx.p, 1, "tamer"); },
    mainAct: { label: "효과: 레스트하고 관통 부여", cond: ctx => !ctx.self.sus && myField(ctx).some(s => alysSt(s) && C(top(s)).colors.includes("blue")), run: async ctx => { restTamer(ctx); const t = await pickOwn(ctx, s => alysSt(s) && C(top(s)).colors.includes("blue"), "관통을 줄 내 디지몬", false, s => dpOf(ctx.G, s)); if (t) addBuff(ctx.G, t, { kw: { pierce: true } }); } } };
  D["SD2-02"] = { k: "[등장시] 상대 디지몬 1체의 진화원을 아래에서 1장 폐기.", ki: "[공격시][턴 1회] 상대 디지몬 1체의 진화원을 아래에서 1장 폐기.", onPlay: async ctx => trashSrc1(ctx, 1), iOnAttack: async ctx => { if (once(ctx, "rena")) await trashSrc1(ctx, 1); } };
  D["SD2-03"] = { k: "[진화시] 1드로우.", ki: "[내 턴] DP +1000.", onEvo: async ctx => { draw(ctx.G, ctx.p, 1); }, idp: ctx => T(ctx) ? 1000 : 0 };
  D["SD2-04"] = { k: "[진화시] 상대 디지몬 1체의 진화원을 아래에서 2장 폐기.", ki: "[공격시][턴 1회] 이 디지몬이 특징 「알리시온」을 가지면 상대 디지몬 1체의 진화원을 아래에서 1장 폐기.", onEvo: async ctx => trashSrc1(ctx, 2), iOnAttack: async ctx => { if (alysSt(ctx.self) && once(ctx, "sekka2")) await trashSrc1(ctx, 1); } };
  D["SD2-05"] = { k: "[내 턴] 진화원 장수가 이 디지몬보다 적은 액티브 상태 상대 디지몬도 공격 가능. [내 턴] 시큐리티 디지몬 이외와의 배틀에서는 DP 대신 진화원 장수를 비교.", kwf: ctx => T(ctx) ? { attackActiveFewer: true } : {} };
  D["SD2-06"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [메인] 특징 「알리시온」 내 디지몬이 있으면 이 테이머를 레스트 → 상대 디지몬 1체의 진화원 1장 폐기. [시큐리티] 코스트 없이 등장.", ...memTamer, ...secPlay,
    mainAct: { label: "효과: 레스트하고 진화원 1장 폐기", cond: ctx => !ctx.self.sus && myField(ctx).some(alysSt) && oppField(ctx).some(s => srcs(s).length), run: async ctx => { restTamer(ctx); await trashSrc1(ctx, 1); } } };
  D["BT1-003"] = { ki: "[공격시][턴 1회] 진화원이 없는 상대 디지몬이 있으면 1드로우.", iOnAttack: async ctx => { if (oppField(ctx).some(s => !srcs(s).length) && once(ctx, "upa")) draw(ctx.G, ctx.p, 1, "우파몬"); } };
  D["BT1-028"] = { k: "효과 없음" };
  D["BT1-029"] = { k: "[등장시] 1드로우.", onPlay: async ctx => { draw(ctx.G, ctx.p, 1); } };
  D["BT1-032"] = { k: "≪재밍≫(시큐리티 디지몬과의 배틀에서 소멸하지 않음)", kw: { jamming: true } };
  D["BT1-037"] = { k: "효과 없음" };
  D["BT1-038"] = { k: "효과 없음" };
  D["BT1-040"] = { k: "[공격시] 메모리 +3. 이번 턴 종료시 메모리 -3.", onAttack: async ctx => { await memAdd(ctx.G, ctx.p, 3); P(ctx).eot.push(async () => { await memAdd(ctx.G, ctx.p, -3); }); } };
  D["BT1-044"] = { k: "[공격시] 이 디지몬의 진화원 중 Lv4 이하 디지몬 카드 1장을 코스트 없이 별도 디지몬으로 등장.",
    onAttack: async ctx => { const ss = srcs(ctx.self).filter(c => isType(c, "digimon") && (C(c).lv || 0) <= 4 && (C(c).lv || 0) >= 3); const c = await choose(ctx.G, ctx.p, { title: "진화원에서 등장시킬 디지몬", optional: true, items: ss.map(c => ({ label: krName(c), val: c, card: c, score: (C(c).dp || 0) / 1000 })) }); if (c) { ctx.self.cards.splice(ctx.self.cards.indexOf(c), 1); await putDigimon(ctx.G, ctx.p, c, { free: true }); } } };
  D["BT1-084"] = { k: "[진화시] 상대 디지몬 1체를 고르고, 같은 이름의 상대 디지몬 전부 소멸. [공격시] 진화원의 Lv6 디지몬 카드 1장을 패로 되돌리면 이 디지몬을 액티브로.",
    onEvo: async ctx => { const t = await pickOpp(ctx, () => true, "고른 디지몬과 같은 이름은 전부 소멸", false, s => oppField(ctx).filter(x => C(top(x)).jp === C(top(s)).jp).reduce((a, x) => a + threat(ctx.G, x), 0)); if (t) { const nm = C(top(t)).jp; for (const s of [...oppField(ctx)]) if (C(top(s)).jp === nm) await destroy(ctx.G, s, { effect: true, by: ctx.p }); } },
    onAttack: async ctx => { const ss = srcs(ctx.self).filter(c => C(c).lv === 6); if (!ss.length) return; if (!(await confirm(ctx.G, ctx.p, "진화원의 Lv6 카드 1장을 패로 되돌려 오메가몬을 액티브로 할까요?"))) return; const c = ss[ss.length - 1]; ctx.self.cards.splice(ctx.self.cards.indexOf(c), 1); P(ctx).hand.push(c); log(ctx.G, `${krName(c)} 패로 되돌림`, "eff", ctx.p); await activateAfter(ctx); } };
  D["BT1-086"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [내 턴] 파랑 내 디지몬이 등장했을 때, 이 테이머를 레스트 → 상대 디지몬 1체의 진화원을 아래에서 1장 폐기. [시큐리티] 코스트 없이 등장.", ...memTamer, ...secPlay,
    on: { played: async (ctx, ev) => { if (T(ctx) && ev.p === ctx.p && C(top(ev.st)).colors.includes("blue") && !ctx.self.sus && oppField(ctx).some(s => srcs(s).length) && (await confirm(ctx.G, ctx.p, "매튜를 레스트해서 상대 진화원 1장을 폐기할까요?"))) { restTamer(ctx); await trashSrc1(ctx, 1); } } } };
  D["BT1-115"] = { k: "[공격시][턴 1회] 내 테이머가 있으면 이 디지몬을 액티브로.", ki: "[서로의 턴] 파랑 내 테이머가 있는 동안 DP +1000.", onAttack: async ctx => { if (tamerCount(ctx) && once(ctx, "vd")) await activateAfter(ctx); }, idp: ctx => tamerCount(ctx, "blue") ? 1000 : 0 };
  D["BT2-002"] = { ki: "[내 턴][턴 1회] 이 디지몬이 메인 페이즈에 액티브가 되었을 때 이번 턴 DP +1000.", ion: { activatedMain: async (ctx, ev) => { if (ev.st === ctx.self && once(ctx, "chibi")) addBuff(ctx.G, ctx.self, { dp: 1000 }); } } };
  D["BT2-021"] = { ki: "[내 턴][턴 1회] 이 디지몬이 메인 페이즈에 액티브가 되었을 때 1드로우.", ion: { activatedMain: async (ctx, ev) => { if (ev.st === ctx.self && once(ctx, "vmon")) draw(ctx.G, ctx.p, 1, "브이몬"); } } };
  D["BT2-095"] = { k: "[메인] Lv3 상대 디지몬 최대 3체를 패로 되돌림(진화원 폐기).", use: async ctx => { const list = oppField(ctx).filter(s => levelOf(s) === 3); const ch = await choose(ctx.G, ctx.p, { title: "패로 되돌릴 Lv3 상대 디지몬(최대 3)", multi: true, max: 3, items: list.map(s => stackItem(ctx.G, s)) }); for (const s of (ch || [])) await bounce(ctx, s); } };
  D["BT2-096"] = { k: "[메인] Lv5 이하 상대 디지몬 1체를 패로 되돌림(진화원 폐기). 그 후 파랑 내 테이머가 있으면 내 디지몬 1체를 액티브로.", use: async ctx => { await bounceOpp(ctx, s => levelOf(s) <= 5, "패로 되돌릴 Lv5 이하 상대 디지몬"); if (tamerCount(ctx, "blue")) { const t = await pickOwn(ctx, s => s.sus, "액티브로 할 내 디지몬", true, s => dpOf(ctx.G, s) / 1000); if (t) await activate(ctx.G, t, "샤이닝 V 포스"); } } };
  D["BT3-002"] = { ki: "[공격시][턴 1회] 이 디지몬이 ≪재밍≫을 가지면 1드로우.", iOnAttack: async ctx => { if (kwOf(ctx.G, ctx.self).jamming && once(ctx, "chibi3")) draw(ctx.G, ctx.p, 1, "꼬마몬"); } };
  D["BT3-021"] = { k: "≪재밍≫", kw: { jamming: true } };
  D["BT3-025"] = { k: "[진화시] Lv4 이하 내 디지몬 1체를 액티브로.", onEvo: async ctx => { const t = await pickOwn(ctx, s => s.sus && levelOf(s) <= 4, "액티브로 할 Lv4 이하 내 디지몬", true, s => 5 + dpOf(ctx.G, s) / 1000); if (t) await activate(ctx.G, t, "엑스브이몬"); } };
  D["BT3-027"] = { k: "≪재밍≫", ki: "[공격시][턴 1회] 이 디지몬 이름에 「황제드라몬」이 들어가면 이 디지몬을 액티브로.", kw: { jamming: true }, iOnAttack: async ctx => { if (hasName(top(ctx.self), "インペリアルドラモン") && once(ctx, "pail")) await activateAfter(ctx); } };
  D["BT3-031"] = { k: "내 「파일드라몬」「다이노몬」이 이 카드로 진화할 때 진화 코스트 -2. ≪재밍≫ [진화시] ≪재밍≫을 가진 내 디지몬 전부 액티브로.", kw: { jamming: true },
    evoMod: (c, st) => (st.cards && (hasName(top(st), "パイルドラモン") || hasName(top(st), "ディノビーモン"))) ? -2 : 0,
    onEvo: async ctx => { for (const s of myField(ctx)) if (kwOf(ctx.G, s).jamming) await activate(ctx.G, s, "황제드라몬"); } };
  D["BT3-093"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [등장시] 덱 위 3장 공개 → 파랑 디지몬 1장과 초록 디지몬 1장을 패에. 나머지는 덱 아래. [시큐리티] 코스트 없이 등장.", ...memTamer, ...secPlay,
    onPlay: async ctx => { await revealPick(ctx, 3, [{ test: c => isType(c, "digimon") && C(c).colors.includes("blue"), title: "파랑 디지몬" }, { test: c => isType(c, "digimon") && C(c).colors.includes("green"), title: "초록 디지몬" }]); } };
  D["BT4-002"] = { ki: "[공격시] Lv4 이하 상대 디지몬 1체의 진화원을 아래에서 1장 폐기.", iOnAttack: async ctx => trashSrc1(ctx, 1, s => levelOf(s) <= 4 && srcs(s).length > 0) };
  D["BT4-021"] = { ki: "[내 턴] 이 디지몬의 디지버스트로 이 카드가 폐기되면 패로 되돌림.", burstBack: true };
  D["BT4-023"] = { k: "[등장시] 덱 위 3장 공개 → 특징 「하이브리드체」 디지몬 1장과 파랑 테이머 1장을 패에. 나머지는 덱 아래.", onPlay: async ctx => { await revealPick(ctx, 3, [{ test: c => isType(c, "digimon") && isHybrid(c), title: "하이브리드체 디지몬" }, { test: c => isType(c, "tamer") && C(c).colors.includes("blue"), title: "파랑 테이머" }]); } };
  D["BT4-025"] = { k: "패의 이 카드는 내 파랑 테이머를 파랑 Lv3 디지몬으로 취급해 진화할 수 있음.", fromTamer: "blue" };
  D["BT4-030"] = { k: "≪재밍≫ [상대 턴] 진화원에 하이브리드체 디지몬 카드나 파랑 테이머 카드가 있는 동안 이 디지몬은 공격받지 않음.", kw: { jamming: true }, untargetable: ctx => !T(ctx) && srcs(ctx.self).some(c => (isType(c, "digimon") && isHybrid(c)) || (isType(c, "tamer") && C(c).colors.includes("blue"))) };
  D["BT4-032"] = { k: "[메인] ≪디지버스트2≫: Lv4 이하 상대 디지몬 1체를 패로(진화원 폐기).", ki: "[내 턴] 내 테이머가 있는 동안 DP +2000.", burst: { n: 2, label: "Lv4 이하 바운스", cond: ctx => oppField(ctx).some(s => levelOf(s) <= 4), run: async ctx => { await bounceOpp(ctx, s => levelOf(s) <= 4, "패로 되돌릴 Lv4 이하 상대 디지몬"); } }, idp: ctx => T(ctx) && tamerCount(ctx) ? 2000 : 0 };
  D["BT4-033"] = { k: "[진화시] ≪디지버스트2≫: Lv5 이하 상대 디지몬 1체를 패로(진화원 폐기).", onEvo: async ctx => { if (srcs(ctx.self).length >= 2 && oppField(ctx).some(s => levelOf(s) <= 5) && (await confirm(ctx.G, ctx.p, "디지버스트2를 써서 Lv5 이하 상대 디지몬을 패로 되돌릴까요?"))) { await burstTrash(ctx, 2); await bounceOpp(ctx, s => levelOf(s) <= 5, "패로 되돌릴 Lv5 이하 상대 디지몬"); } } };
  D["BT4-102"] = { k: "[메인] 내 디지몬 1체를 패로 되돌리면, Lv4 이하 상대 디지몬 최대 2체를 패로(진화원 폐기).", use: async ctx => { const mine = await pickOwn(ctx, () => true, "패로 되돌릴 내 디지몬(대가)", true, s => 20 - threat(ctx.G, s)); if (!mine) return; await bounce(ctx, mine); const list = oppField(ctx).filter(s => levelOf(s) <= 4); const ch = await choose(ctx.G, ctx.p, { title: "패로 되돌릴 Lv4 이하 상대 디지몬(최대 2)", multi: true, max: 2, items: list.map(s => stackItem(ctx.G, s)) }); for (const s of (ch || [])) await bounce(ctx, s); } };
  D["BT4-114"] = { k: "[공격시][턴 1회] 이름에 「가루몬」이 들어가거나 하이브리드체인 내 디지몬 최대 2체를 액티브로. [소멸시] 패에서 하이브리드체 파랑 Lv4 이하 디지몬 1장을 코스트 없이 등장.",
    onAttack: async ctx => { if (!once(ctx, "ancient")) return; const list = myField(ctx).filter(s => s.sus && (hasName(top(s), "ガルルモン") || isHybrid(top(s)))); const ch = await choose(ctx.G, ctx.p, { title: "액티브로 할 내 디지몬(최대 2)", multi: true, max: 2, items: list.map(s => stackItem(ctx.G, s, s === ctx.self ? 50 : threat(ctx.G, s))) }); for (const s of (ch || [])) { if (s === ctx.self) await activateAfter(ctx); else await activate(ctx.G, s, "에이션트가루몬"); } },
    onDelete: async ctx => { await playFromHand(ctx, c => isType(c, "digimon") && isHybrid(c) && C(c).colors.includes("blue") && (C(c).lv || 9) <= 4, "등장시킬 하이브리드체 디지몬"); } };
  D["P-004"] = { ki: "[내 턴][턴 1회] 상대 디지몬의 진화원을 폐기했을 때 메모리 +1.", ion: { srcTrashed: async (ctx, ev) => { if (T(ctx) && ev.st.owner === ctx.o && ev.by === ctx.p && once(ctx, "goma")) await memAdd(ctx.G, ctx.p, 1); } } };
  D["P-007"] = { ki: "[공격시] 이 디지몬 이름에 「가루몬」이 들어가면 1드로우.", iOnAttack: async ctx => { if (hasName(top(ctx.self), "ガルルモン")) draw(ctx.G, ctx.p, 1, "가루몬"); } };
  D["P-008"] = { k: "[공격시][턴 1회] 진화원에 「가루몬」이 있으면 이 디지몬을 액티브로.", ki: "[내 턴] 내 패가 8장 이상인 동안 시큐리티 어택 +1.", onAttack: async ctx => { if (srcs(ctx.self).some(c => C(c).jp === "ガルルモン") && once(ctx, "wg")) await activateAfter(ctx); }, isa: ctx => T(ctx) && P(ctx).hand.length >= 8 ? 1 : 0 };
  D["ST2-02"] = { k: "효과 없음" };
  D["ST2-07"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };
  D["ST2-13"] = { k: "[메인] 메모리 +1. [시큐리티] 메모리 +2.", use: async ctx => memAdd(ctx.G, ctx.p, 1), security: async ctx => { await memAdd(ctx.G, ctx.p, 2); P(ctx).trash.push(ctx.card); } };
  D["ST2-16"] = { k: "[메인] 상대 디지몬 1체를 패로(진화원 폐기). [시큐리티] 이 카드의 [메인] 효과 발휘.", use: async ctx => { await bounceOpp(ctx, () => true, "패로 되돌릴 상대 디지몬"); }, security: async ctx => { await bounceOpp(ctx, () => true, "패로 되돌릴 상대 디지몬"); P(ctx).trash.push(ctx.card); } };

  /* ===== 노랑 ===== */
  D["BT1-045"] = { k: "효과 없음" };
  D["BT1-049"] = { ki: "[내 턴] 상대 디지몬이 DP 0이 되어 소멸했을 때 1드로우.", ion: { deleted: async (ctx, ev) => { if (T(ctx) && ev.owner === ctx.o && ev.dp0) draw(ctx.G, ctx.p, 1, "래브라몬"); } } };
  D["BT1-051"] = { k: "효과 없음" };
  D["BT1-057"] = { k: "효과 없음" };
  D["BT1-062"] = { k: "[진화시] 이번 턴 상대 디지몬 1체 DP -8000.", onEvo: async ctx => minus(ctx, 8000) };
  D["BT1-087"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [등장시] 내 시큐리티를 전부 확인해 1장을 패에. 그 카드가 노랑이면 리커버리 +1(덱). 그 후 시큐리티를 섞음. [시큐리티] 코스트 없이 등장.", ...memTamer, ...secPlay,
    onPlay: async ctx => { const S = P(ctx).sec; if (!S.length) return; const c = await choose(ctx.G, ctx.p, { title: "시큐리티에서 패에 넣을 카드", items: S.map(c => ({ label: krName(c), val: c, card: c, score: (C(c).colors.includes("yellow") ? 10 : 0) + (C(c).lv || 2) })) }); if (!c) return; S.splice(S.indexOf(c), 1); P(ctx).hand.push(c); log(ctx.G, `${who(ctx.G, ctx.p)} 시큐리티 1장을 패에`, "eff", ctx.p); if (C(c).colors.includes("yellow")) recover(ctx.G, ctx.p, 1); X.shuffle(S); } };
  D["BT2-003"] = { ki: "[상대 턴] 이 디지몬이 레스트 상태인 동안 내 시큐리티 디지몬 DP +1000." };
  D["BT2-033"] = { k: "효과 없음" };
  D["ST3-04"] = { ki: "[내 턴][턴 1회] 상대 디지몬이 DP 0이 되어 소멸했을 때 메모리 +1.", ion: { deleted: async (ctx, ev) => { if (T(ctx) && ev.owner === ctx.o && ev.dp0 && once(ctx, "dp0mem")) await memAdd(ctx.G, ctx.p, 1); } } };
  D["BT4-038"] = { k: "≪속공≫", kw: { rush: true } };
  D["BT2-034"] = { k: "[소멸시] 내 시큐리티가 3장 이하면 리커버리 +1(덱).", onDelete: async ctx => { if (secN(ctx) <= 3) recover(ctx.G, ctx.p, 1); } };
  D["BT2-035"] = { ki: "[공격시] 노랑 내 테이머가 3체 이상이면 1드로우.", iOnAttack: async ctx => { if (tamerCount(ctx, "yellow") >= 3) draw(ctx.G, ctx.p, 1, "지오그레이몬"); } };
  D["BT2-038"] = { k: "[진화시] 패에서 노랑 테이머 1장을 코스트 없이 등장(그 테이머의 등장시 효과는 발휘 안 함).", ki: "[내 턴] 노랑 내 테이머가 3체 이상인 동안 시큐리티 어택 +1.", onEvo: async ctx => { await playFromHand(ctx, c => isType(c, "tamer") && C(c).colors.includes("yellow"), "코스트 없이 등장시킬 노랑 테이머", { noOnPlay: true }); }, isa: ctx => T(ctx) && tamerCount(ctx, "yellow") >= 3 ? 1 : 0 };
  D["BT2-041"] = { k: "[진화시] 노랑 내 테이머를 전부 레스트. 레스트시킨 1체마다 이번 턴 상대 디지몬 1체 DP -4000. [내 턴] 내 테이머 1체마다 DP +1000.",
    onEvo: async ctx => { let n = 0; for (const t of P(ctx).tamers) if (C(t.card).colors.includes("yellow") && suspend(ctx.G, t, "샤인그레이몬")) n++; for (let i = 0; i < n; i++) { if (!oppField(ctx).length) break; await minus(ctx, 4000); } }, dp: ctx => T(ctx) ? tamerCount(ctx) * 1000 : 0 };
  D["BT2-087"] = { k: "[내 턴 시작시] 내 시큐리티가 3장 이하면 메모리 +1.", startTurn: async ctx => { if (secN(ctx) <= 3) await memAdd(ctx.G, ctx.p, 1, "tamer"); } };
  D["BT2-099"] = { k: "노랑 내 테이머 1체마다 패의 이 카드 코스트 -1. [메인] 이번 턴 상대 디지몬 1체 DP -12000.", costMod: ctx => -ctx.G.players[ctx.p].tamers.filter(t => C(t.card).colors.includes("yellow")).length, use: async ctx => minus(ctx, 12000) };
  D["BT3-003"] = { ki: "[공격시][턴 1회] 내 시큐리티가 3장 이하면 1드로우.", iOnAttack: async ctx => { if (secN(ctx) <= 3 && once(ctx, "upa3")) draw(ctx.G, ctx.p, 1, "우파몬"); } };
  D["BT3-033"] = { ki: "[공격시] 이번 턴 상대 디지몬 1체 DP -1000.", iOnAttack: async ctx => minus(ctx, 1000) };
  D["BT3-034"] = { k: "[등장시] 내 시큐리티 맨 위 1장을 확인. 그 카드를 패에 넣으면 1드로우.", onPlay: async ctx => { const S = P(ctx).sec; if (!S.length) return; if (S.length <= 2) return; if (await confirm(ctx.G, ctx.p, `시큐리티 맨 위(${krName(S[0])})를 패에 넣고 1드로우할까요? (시큐리티 -1)`, S.length >= 4)) { P(ctx).hand.push(S.shift()); log(ctx.G, `${who(ctx.G, ctx.p)} 시큐리티 1장을 패에 넣음`, "eff", ctx.p); draw(ctx.G, ctx.p, 1); } } };
  D["BT3-037"] = { k: "효과 없음" };
  D["BT3-039"] = { k: "[진화시] 다음 상대 턴 종료까지 상대 디지몬 1체에 시큐리티 어택 -2.", ki: "[공격시] 내 시큐리티가 3장 이하면 패에서 노랑 Lv3 디지몬 1장을 코스트 없이 등장.",
    onEvo: async ctx => { const t = await pickOpp(ctx, () => true, "시큐리티 어택 -2를 줄 상대 디지몬"); if (t) { t.buffs.push({ sa: -2, until: nextOppTurn(ctx.G, ctx.p) }); log(ctx.G, `${krName(top(t))} 시큐리티 어택 -2`, "eff", ctx.p); } },
    iOnAttack: async ctx => { if (secN(ctx) <= 3) await playFromHand(ctx, c => isType(c, "digimon") && C(c).colors.includes("yellow") && C(c).lv === 3, "등장시킬 노랑 Lv3 디지몬"); } };
  D["BT4-003"] = { ki: "[공격시][턴 1회] 내 시큐리티가 3장 이하면 이번 턴 상대 디지몬 1체 DP -1000.", iOnAttack: async ctx => { if (secN(ctx) <= 3 && once(ctx, "koro")) await minus(ctx, 1000); } };
  D["BT4-036"] = { k: "효과 없음" };
  D["BT4-042"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };
  D["BT4-046"] = { k: "[메인] ≪디지버스트2≫: 이번 턴 상대 디지몬 1체 DP -4000.", ki: "[내 턴] 내 시큐리티가 3장 이하인 동안 DP +1000.", burst: { n: 2, label: "DP -4000", cond: ctx => oppField(ctx).length > 0, run: async ctx => minus(ctx, 4000) }, idp: ctx => T(ctx) && secN(ctx) <= 3 ? 1000 : 0 };
  D["BT4-048"] = { k: "[공격시][턴 1회] 내 시큐리티 맨 위 1장을 패에 넣으면 이 디지몬을 액티브로 하고 이번 턴 상대 디지몬 1체 DP -6000.",
    onAttack: async ctx => { if (!P(ctx).sec.length || !once(ctx, "wg")) return; const ai = P(ctx).sec.length >= 3 || oppField(ctx).length > 0; if (!(await confirm(ctx.G, ctx.p, "시큐리티 1장을 패에 넣고 워그레이몬을 액티브로 + 상대 DP -6000 할까요?", ai))) return; P(ctx).hand.push(P(ctx).sec.shift()); log(ctx.G, `${who(ctx.G, ctx.p)} 시큐리티 1장을 패에 (남은 ${P(ctx).sec.length})`, "eff", ctx.p); await activateAfter(ctx); if (oppField(ctx).length) await minus(ctx, 6000); } };
  D["BT4-094"] = { k: "[내 턴] 내 시큐리티가 3장 이하인 동안 내 디지몬 전부 DP +1000. [내 턴] 상대 디지몬이 DP 0이 되어 소멸했을 때 이 테이머를 레스트 → 메모리 +1.",
    aura: (ctx, st) => T(ctx) && st.owner === ctx.p && secN(ctx) <= 3 ? 1000 : 0,
    on: { deleted: async (ctx, ev) => { if (T(ctx) && ev.owner === ctx.o && ev.dp0 && !ctx.self.sus) { restTamer(ctx); await memAdd(ctx.G, ctx.p, 1, "tamer"); } } } };
  D["BT4-104"] = { k: "[메인] 내 시큐리티 맨 위 1장을 폐기. 그 후 메모리 +2.", use: async ctx => { if (P(ctx).sec.length) { P(ctx).trash.push(P(ctx).sec.shift()); log(ctx.G, `${who(ctx.G, ctx.p)} 시큐리티 1장 폐기`, "eff", ctx.p); } await memAdd(ctx.G, ctx.p, 2); } };
  D["BT4-115"] = { k: "내 트래시가 10장 이상인 동안 등장 코스트 -8. [등장시] 리커버리 +1(덱). [서로의 턴] 이름에 「루체몬」이 들어간 디지몬으로만 진화 가능.", costMod: ctx => ctx.G.players[ctx.p].trash.length >= 10 ? -8 : 0, onPlay: async ctx => recover(ctx.G, ctx.p, 1) };
  D["ST3-02"] = { k: "효과 없음" };
  D["ST3-07"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };
  D["ST3-09"] = { k: "[진화시] 내 시큐리티가 3장 이하면 리커버리 +1(덱).", onEvo: async ctx => { if (secN(ctx) <= 3) recover(ctx.G, ctx.p, 1); } };

  /* ===== 초록 ===== */
  D["BD1-009"] = { k: "[진화시] 상대 턴 종료까지 상대 디지몬 1체는 액티브가 되지 않음.", ki: "[서로의 턴] 레스트 상태 상대 디지몬이 2체 이상인 동안 DP +2000.",
    onEvo: async ctx => { const t = await pickOpp(ctx, () => true, "액티브가 되지 않게 할 상대 디지몬", false, s => (s.sus ? 10 : 0) + threat(ctx.G, s)); if (t) { t.noActive = ctx.G.turn + 1; log(ctx.G, `${krName(top(t))}는 다음 상대 턴 종료까지 액티브 불가`, "eff", ctx.p); } },
    idp: ctx => oppField(ctx).filter(s => s.sus).length >= 2 ? 2000 : 0 };
  D["BD4-001"] = { ki: "[소멸시] 이 디지몬 이름에 「레오몬」이 들어가거나 특징 「반쵸」를 가졌으면 메모리 +1.", iOnDelete: async ctx => { if (leoLike(top(ctx.self))) await memAdd(ctx.G, ctx.p, 1); } };
  D["BD4-003"] = { k: "[등장시] 덱 위 4장 공개 → 「사키가케 시시코」 1장과, 이름에 「레오몬」이 들어가거나 특징 「반쵸」인 디지몬 1장을 패에. 나머지는 덱 아래.", onPlay: async ctx => { await revealPick(ctx, 4, [{ test: c => C(c).jp === "魁シシコ", title: "사키가케 시시코" }, { test: c => isType(c, "digimon") && leoLike(c), title: "레오몬/반쵸 디지몬" }]); } };
  D["BD4-004"] = { ki: "[소멸시] 다음 상대 액티브 페이즈에 상대 디지몬 1체는 액티브가 되지 않음.", iOnDelete: async ctx => { const t = await pickOpp(ctx, () => true, "다음 액티브 페이즈에 액티브가 안 될 상대 디지몬", false, s => (s.sus ? 20 : 0) + threat(ctx.G, s)); if (t) { t.frozenNext = nextOppTurn(ctx.G, ctx.p); log(ctx.G, `${krName(top(t))}는 다음 액티브 페이즈에 액티브 불가`, "eff", ctx.p); } } };
  D["BD4-005"] = { k: "[진화시] 상대 턴 종료까지 이 디지몬은 「[소멸시] 레오몬/반쵸였다면 이 카드를 코스트 없이 레스트 상태로 등장」 효과를 얻음.", ki: "[내 턴] 이름에 「레오몬」이 들어가거나 특징 「반쵸」인 이 디지몬은 시큐리티 어택 +1.", onEvo: async ctx => { addBuff(ctx.G, ctx.self, { revive: true }, "opp"); }, isa: ctx => T(ctx) && leoLike(top(ctx.self)) ? 1 : 0 };
  D["BD4-006"] = { k: "[진화시][소멸시] 상대 디지몬 1체를 레스트. 그 후 DP 5000 이하 레스트 상태 상대 디지몬 1체를 덱 아래로. [상대 턴] 이 디지몬이 레스트 상태인 동안, DP가 가장 높은 상대 디지몬은 레스트 디지몬만 공격 가능.",
    onEvo: async ctx => banchoEff(ctx), onDelete: async ctx => banchoEff(ctx) };
  async function banchoEff(ctx) { await restOpp(ctx); const t = await pickOpp(ctx, s => s.sus && dpOf(ctx.G, s) <= 5000, "덱 아래로 보낼 DP 5000 이하 레스트 상대 디지몬"); if (t) await toDeckBottom(ctx, t); }
  D["BD4-008"] = { k: "[내 메인 페이즈 시작시] 레오몬/반쵸 내 디지몬이 있으면 메모리 +1. [서로의 턴] 레오몬/반쵸 내 디지몬이 소멸했을 때 이 테이머를 레스트 → 메모리 +1. [시큐리티] 코스트 없이 등장.", ...secPlay,
    startMain: async ctx => { if (myField(ctx).some(s => leoLike(top(s)))) await memAdd(ctx.G, ctx.p, 1, "tamer"); },
    on: { deleted: async (ctx, ev) => { if (ev.owner === ctx.p && leoLike(top(ev.st)) && !ctx.self.sus) { restTamer(ctx); await memAdd(ctx.G, ctx.p, 1, "tamer"); } } } };
  D["BD4-009"] = { k: "[메인] 상대 턴 종료까지 내 디지몬 1체에 「[소멸시] 레오몬/반쵸였다면 그 카드를 코스트 없이 레스트 상태로 등장」 효과 부여. [시큐리티] 상대 디지몬 1체를 레스트. 그 후 이 카드를 패에.",
    use: async ctx => { const t = await pickOwn(ctx, s => leoLike(top(s)), "효과를 줄 내 디지몬", false, s => levelOf(s)); if (t) { addBuff(ctx.G, t, { revive: true }, "opp"); log(ctx.G, `${krName(top(t))}에 부활 효과 부여`, "eff", ctx.p); } },
    security: async ctx => { await restOpp(ctx); P(ctx).hand.push(ctx.card); } };
  D["BT1-064"] = { k: "효과 없음" };
  D["BT1-071"] = { k: "효과 없음" };
  D["BT1-074"] = { k: "[진화시] 덱 위 3장 공개 → Lv5 이상 디지몬 1장을 패에. 나머지는 덱 아래.", onEvo: async ctx => { await revealPick(ctx, 3, [{ test: c => isType(c, "digimon") && (C(c).lv || 0) >= 5, title: "Lv5 이상 디지몬" }]); } };
  D["BT1-076"] = { ki: "[공격시] 레스트 상태 상대 디지몬이 2체 이상이면 메모리 +1.", iOnAttack: async ctx => { if (oppField(ctx).filter(s => s.sus).length >= 2) await memAdd(ctx.G, ctx.p, 1); } };
  D["BT1-077"] = { ki: "[내 턴] 이 디지몬이 배틀에서 상대 디지몬만 소멸시켰을 때 메모리 +1.", ion: { battleKO: async (ctx, ev) => { if (T(ctx) && ev.winner === ctx.self) await memAdd(ctx.G, ctx.p, 1); } } };
  D["BT1-089"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [메인] 초록 Lv5 이상 내 디지몬이 있으면 이 테이머를 레스트 → 빈 육성 에어리어에 디지타마 부화, 또는 육성의 Lv3 이상 디지몬을 배틀 에어리어로 이동. [시큐리티] 코스트 없이 등장.", ...memTamer, ...secPlay,
    mainAct: { label: "효과: 레스트하고 부화/이동", cond: ctx => !ctx.self.sus && myField(ctx).some(s => levelOf(s) >= 5 && C(top(s)).colors.includes("green")) && ((!P(ctx).raise && P(ctx).eggs.length) || (P(ctx).raise && levelOf(P(ctx).raise) >= 3)),
      run: async ctx => { restTamer(ctx); const Pl = P(ctx); if (Pl.raise && levelOf(Pl.raise) >= 3) { const st = Pl.raise; Pl.raise = null; Pl.field.push(st); log(ctx.G, `${krName(top(st))} 배틀 에어리어로 이동 (이미나)`, "breed", ctx.p); } else if (!Pl.raise && Pl.eggs.length) { const e = Pl.eggs.shift(); Pl.raise = X.newStack(ctx.G, ctx.p, [e]); log(ctx.G, `${krName(e)} 부화 (이미나)`, "breed", ctx.p); } } } };
  D["BT2-004"] = { ki: "[내 턴] 이 디지몬이 액티브 페이즈에 액티브가 되었을 때 메모리 +1.", ion: { unsusPhase: async (ctx, ev) => { if (ev.st === ctx.self) await memAdd(ctx.G, ctx.p, 1); } } };
  D["BT2-042"] = { k: "효과 없음" };
  D["BT2-047"] = { k: "≪흡수 진화 -3≫(진화할 때 내 디지몬 1체를 레스트하면 진화 코스트 -3)", ki: "[공격시] 패에서 초록 Lv3 디지몬 1장을 코스트 없이 레스트 상태로 등장.", absorb: 3, iOnAttack: async ctx => { await playFromHand(ctx, c => isType(c, "digimon") && C(c).colors.includes("green") && C(c).lv === 3, "레스트 상태로 등장시킬 초록 Lv3", { sus: true }); } };
  D["BT2-048"] = { k: "≪블로커≫", kw: { blocker: true } };
  D["BT2-049"] = { k: "[등장시] 상대 디지몬 1체를 레스트. 다음 상대 액티브 페이즈에 상대 디지몬 전부 액티브가 되지 않음. [공격시] 메모리 +1.",
    onPlay: async ctx => { await restOpp(ctx); for (const s of oppField(ctx)) s.frozenNext = nextOppTurn(ctx.G, ctx.p); log(ctx.G, "다음 상대 액티브 페이즈에 상대 디지몬 전부 액티브 불가", "eff", ctx.p); }, onAttack: async ctx => memAdd(ctx.G, ctx.p, 1) };
  D["BT3-004"] = { ki: "[공격시] 상대 디지몬을 공격했을 때 이번 턴 DP +1000.", iOnAttack: async ctx => { if (ctx.target !== "player") addBuff(ctx.G, ctx.self, { dp: 1000 }); } };
  D["BT3-044"] = { k: "효과 없음" };
  D["BT3-046"] = { k: "[서로의 턴] 상대는 테이머 효과 외에는 메모리를 플러스할 수 없음." };
  D["BT3-048"] = { ki: "[내 턴] 레스트 상태 상대 디지몬 1체마다 DP +1000.", idp: ctx => T(ctx) ? oppField(ctx).filter(s => s.sus).length * 1000 : 0 };
  D["BT3-050"] = { ki: "[내 턴][턴 1회] 이 디지몬이 배틀에서 상대 디지몬만 소멸시켰을 때 메모리 +1.", ion: { battleKO: async (ctx, ev) => { if (T(ctx) && ev.winner === ctx.self && once(ctx, "sting")) await memAdd(ctx.G, ctx.p, 1); } } };
  D["BT3-054"] = { k: "≪흡수 진화 -3≫", absorb: 3 };
  D["BT3-055"] = { k: "≪관통≫ ≪재밍≫", kw: { pierce: true, jamming: true } };
  D["BT3-057"] = { k: "[진화시] 상대 디지몬 1체를 레스트. 다음 상대 액티브 페이즈에 그 디지몬은 액티브가 되지 않음. [내 턴] 레스트 상태 상대 디지몬이 있는 동안 시큐리티 어택 +1.",
    onEvo: async ctx => { const t = await restOpp(ctx); if (t) t.frozenNext = nextOppTurn(ctx.G, ctx.p); }, sa: ctx => T(ctx) && oppField(ctx).some(s => s.sus) ? 1 : 0 };
  D["BT3-058"] = { k: "≪관통≫ [공격시] DP 12000 이상 상대 디지몬을 공격했을 때 이번 턴 DP +7000, 시큐리티 어택 +2.", kw: { pierce: true }, onAttack: async ctx => { if (ctx.target !== "player" && dpOf(ctx.G, ctx.target) >= 12000) { addBuff(ctx.G, ctx.self, { dp: 7000, sa: 2 }); log(ctx.G, "반쵸스팅몬 DP +7000, 시큐리티 어택 +2", "eff", ctx.p); } } };
  D["BT3-103"] = { k: "[메인] 이번 턴, 다음에 초록 내 디지몬이 진화할 때 내 디지몬 1체를 레스트하면 진화 코스트 -5. [시큐리티] 이 카드를 패에.", ...secToHand, use: async ctx => { P(ctx).hidden = ctx.G.turn; log(ctx.G, "이번 턴 다음 초록 진화 코스트 -5 가능", "eff", ctx.p); } };
  D["BT4-050"] = { k: "효과 없음" };
  D["BT4-052"] = { ki: "[내 턴] 이 디지몬의 디지버스트로 이 카드가 폐기되면 패로 되돌림.", burstBack: true };
  D["BT4-053"] = { k: "효과 없음" };
  D["BT4-055"] = { k: "[진화시] DP 3000 이하 상대 디지몬 1체를 레스트.", onEvo: async ctx => { await restOpp(ctx, s => dpOf(ctx.G, s) <= 3000, "레스트시킬 DP 3000 이하 상대 디지몬"); } };
  D["BT4-057"] = { k: "[공격시] 메모리 +1.", onAttack: async ctx => memAdd(ctx.G, ctx.p, 1) };
  D["BT4-059"] = { k: "[메인] ≪디지버스트2≫: 상대 디지몬 1체를 레스트.", ki: "[공격시] 내 테이머가 있으면 상대 디지몬 1체를 레스트.", burst: { n: 2, label: "상대 1체 레스트", cond: ctx => oppField(ctx).some(s => !s.sus), run: async ctx => { await restOpp(ctx); } }, iOnAttack: async ctx => { if (tamerCount(ctx)) await restOpp(ctx); } };
  D["BT4-062"] = { k: "[진화시] ≪디지버스트4≫: DP 5000 이하 상대 디지몬 전부 레스트. 그 후 레스트 상태 상대 디지몬 전부 덱 아래로(진화원 폐기).",
    onEvo: async ctx => { if (srcs(ctx.self).length < 4 || !oppField(ctx).length) return; if (!(await confirm(ctx.G, ctx.p, "디지버스트4: 진화원 4장을 버리고 상대 레스트 디지몬을 전부 덱 아래로 보낼까요?"))) return; await burstTrash(ctx, 4); for (const s of oppField(ctx)) if (dpOf(ctx.G, s) <= 5000) await suspendEff(ctx, s); for (const s of [...oppField(ctx)]) if (s.sus) await toDeckBottom(ctx, s); } };
  D["BT4-090"] = { k: "≪관통≫ [진화시] 이 디지몬을 액티브로. 그 후 이 디지몬은 상대 디지몬을 공격할 수 있음(액티브 상태 디지몬도 가능).", kw: { pierce: true },
    onEvo: async ctx => { await activate(ctx.G, ctx.self, "카오스몬"); const list = oppField(ctx); if (!list.length || ctx.self.sus) return; const t = await pickOpp(ctx, () => true, "카오스몬이 공격할 상대 디지몬", true, s => dpOf(ctx.G, s) < dpOf(ctx.G, ctx.self) ? threat(ctx.G, s) : -1); if (t) await X.attack(ctx.G, ctx.p, ctx.self, t); } };
  D["BT4-091"] = { k: "[진화시] 다음을 2번 발휘: 이번 턴 상대 디지몬 1체 DP -7000. [소멸시] 메모리 +3.", onEvo: async ctx => { for (let i = 0; i < 2; i++) { if (!oppField(ctx).length) break; await minus(ctx, 7000); } }, onDelete: async ctx => memAdd(ctx.G, ctx.p, 3) };
  D["ST4-03"] = { k: "[등장시] 덱 위 1장 공개 → 초록 디지몬이면 패에, 아니면 덱 아래.", onPlay: async ctx => { await revealPick(ctx, 1, [{ test: c => isType(c, "digimon") && C(c).colors.includes("green"), title: "초록 디지몬" }]); } };
  D["ST4-04"] = { ki: "[공격시] 상대 디지몬을 공격했을 때 이번 턴 DP +2000.", iOnAttack: async ctx => { if (ctx.target !== "player") addBuff(ctx.G, ctx.self, { dp: 2000 }); } };
  D["ST4-08"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };
  D["ST4-11"] = { ki: "[내 턴][턴 1회] 이 디지몬이 배틀에서 상대 디지몬만 소멸시켰을 때 상대 시큐리티 맨 위 1장 폐기.", ion: { battleKO: async (ctx, ev) => { if (T(ctx) && ev.winner === ctx.self && once(ctx, "atlur")) { const O = ctx.G.players[ctx.o]; if (O.sec.length) { O.trash.push(O.sec.shift()); log(ctx.G, `상대 시큐리티 1장 폐기 (남은 ${O.sec.length})`, "eff", ctx.p); } } } } };
  D["ST4-13"] = { k: "≪관통≫ [메인] ≪디지버스트2≫: 상대 디지몬 1체를 레스트.", kw: { pierce: true }, burst: { n: 2, label: "상대 1체 레스트", cond: ctx => oppField(ctx).some(s => !s.sus), run: async ctx => { await restOpp(ctx); } } };
  D["ST4-15"] = { k: "[메인] 상대 디지몬 1체를 레스트. [시큐리티] 이 카드의 [메인] 효과 발휘 후 이 카드를 패에.", use: async ctx => { await restOpp(ctx); }, security: async ctx => { await restOpp(ctx); P(ctx).hand.push(ctx.card); } };

  /* ===== 검정 ===== */
  D["BD2-006"] = { k: "[진화시] 등장 코스트 4 이하 상대 디지몬 1체를 소멸.", ki: "[서로의 턴] DP +1000.", onEvo: async ctx => { await delOpp(ctx, s => (C(top(s)).cost ?? 99) <= 4, "등장 코스트 4 이하 상대 디지몬 소멸"); }, idp: () => 1000 };
  D["BD2-010"] = { k: "[메인] 디아블로몬 토큰(Lv6·DP3000) 2체를 코스트 없이 등장. 그 후 상대 턴 종료까지 내 「디아블로몬」 전부 ≪블로커≫. [시큐리티] 토큰 1체 등장 후 같은 효과.",
    use: async ctx => { for (let i = 0; i < 2; i++) await putDigimon(ctx.G, ctx.p, { uid: "k" + (ctx.G.uid++), no: "TOKEN-DIABO", owner: ctx.p }, { free: true }); diaboBlock(ctx); },
    security: async ctx => { await putDigimon(ctx.G, ctx.p, { uid: "k" + (ctx.G.uid++), no: "TOKEN-DIABO", owner: ctx.p }, { free: true }); diaboBlock(ctx); P(ctx).trash.push(ctx.card); } };
  function diaboBlock(ctx) { for (const s of myField(ctx)) if (hasName(top(s), "ディアボロモン")) addBuff(ctx.G, s, { kw: { blocker: true } }, "opp"); }
  D["BD3-001"] = { ki: "[상대 턴] 특징에 「새」가 들어간 이 디지몬 DP +1000.", idp: ctx => !T(ctx) && traitOf(top(ctx.self)).includes("鳥") ? 1000 : 0 };
  D["BD3-003"] = { k: "≪블로커≫ [내 턴] 다른 내 디지몬이 없는 동안 이 디지몬은 공격할 수 없음.", kw: { blocker: true }, cantAttack: ctx => myField(ctx).filter(s => s !== ctx.self).length === 0 };
  D["BD3-004"] = { k: "≪블로커≫", kw: { blocker: true } };
  D["BD3-005"] = { k: "[진화시] 상대 턴 종료까지 이 디지몬 DP +2000.", ki: "[서로의 턴] DP +1000.", onEvo: async ctx => { addBuff(ctx.G, ctx.self, { dp: 2000 }, "opp"); }, idp: () => 1000 };
  D["BD3-006"] = { k: "≪재밍≫ [진화시] 덱 위 4장을 공개하고 덱 위로 되돌림.", ki: "[상대 턴] 이름에 「가루몬」이 들어간 이 디지몬은 ≪블로커≫.", kw: { jamming: true }, onEvo: async ctx => { const d = P(ctx).deck.slice(0, 4); if (d.length) log(ctx.G, `덱 위 4장 확인: ${d.map(krName).join(", ")}`, "eff", ctx.p); }, ikwf: ctx => !T(ctx) && hasName(top(ctx.self), "ガルルモン") ? { blocker: true } : {} };
  D["BD3-007"] = { k: "≪블로커≫ [서로의 턴][턴 1회] 이 디지몬이 레스트되었을 때 덱 위 2장 공개 → ≪블로커≫를 가진 검정 Lv4 이하 디지몬 1장을 코스트 없이 등장. 나머지는 덱 아래.", kw: { blocker: true },
    on: { suspended: async (ctx, ev) => { if (ev.st !== ctx.self || !once(ctx, "zeph")) return; const Pl = P(ctx); const rev = Pl.deck.splice(0, 2); if (!rev.length) return; log(ctx.G, `제퍼가몬: 덱 위 2장 공개 ${rev.map(krName).join(", ")}`, "eff", ctx.p); const cand = rev.filter(c => isType(c, "digimon") && C(c).colors.includes("black") && (C(c).lv || 9) <= 4 && (DEFS_REF.D[c.no]?.kw?.blocker)); const c = await choose(ctx.G, ctx.p, { title: "코스트 없이 등장시킬 블로커", optional: true, items: cand.map(c => ({ label: krName(c), val: c, card: c, score: (C(c).dp || 0) / 1000 })) }); const rest = rev.filter(x => x !== c); Pl.deck.push(...rest); if (c) await putDigimon(ctx.G, ctx.p, c, { free: true }); } } };
  D["BD3-008"] = { k: "[내 메인 페이즈 시작시] ≪블로커≫를 가진 내 디지몬이 있으면 메모리 +1. [내 턴 종료시] 이 테이머를 레스트 → 상대 턴 종료까지 특징에 「새」가 들어간 검정 내 디지몬 1체에 ≪재기동≫. [시큐리티] 코스트 없이 등장.", ...secPlay,
    startMain: async ctx => { if (myField(ctx).some(s => kwOf(ctx.G, s).blocker)) await memAdd(ctx.G, ctx.p, 1, "tamer"); },
    endTurn: async ctx => { if (ctx.self.sus) return; const list = myField(ctx).filter(s => C(top(s)).colors.includes("black") && traitOf(top(s)).includes("鳥")); if (!list.length) return; const t = await pickOwn(ctx, s => list.includes(s), "재기동을 줄 내 디지몬(새 특징)", true, s => s.sus ? 20 + dpOf(ctx.G, s) / 1000 : dpOf(ctx.G, s) / 1000); if (t) { restTamer(ctx); t.buffs.push({ kw: { reboot: true }, until: ctx.G.turn + 1 }); log(ctx.G, `${krName(top(t))} 재기동 획득`, "eff", ctx.p); } } };
  D["BT2-006"] = { ki: "[내 턴] 같은 이름의 다른 내 디지몬이 있는 동안 DP +2000.", idp: ctx => T(ctx) && myField(ctx).some(s => s !== ctx.self && C(top(s)).jp === C(top(ctx.self)).jp) ? 2000 : 0 };
  D["BT2-052"] = { k: "효과 없음" };
  D["BT2-053"] = { k: "효과 없음" };
  D["BT2-054"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };
  D["BT2-055"] = { k: "효과 없음" };
  D["BT2-056"] = { ki: "[내 턴] 같은 이름의 다른 내 디지몬이 등장했을 때 1드로우.", ion: { played: async (ctx, ev) => { if (T(ctx) && ev.p === ctx.p && ev.st !== ctx.self && C(top(ev.st)).jp === C(top(ctx.self)).jp) draw(ctx.G, ctx.p, 1, "워매몬"); } } };
  D["BT2-058"] = { k: "≪블로커≫ [내 턴] 이 디지몬은 공격할 수 없음.", ki: "≪재기동≫(상대 액티브 페이즈에도 액티브)", kw: { blocker: true }, cantAttack: ctx => T(ctx), ikw: { reboot: true } };
  D["BT2-059"] = { ki: "[내 턴] 같은 이름의 다른 내 디지몬이 등장했을 때 메모리 +1.", ion: { played: async (ctx, ev) => { if (T(ctx) && ev.p === ctx.p && ev.st !== ctx.self && C(top(ev.st)).jp === C(top(ctx.self)).jp) await memAdd(ctx.G, ctx.p, 1); } } };
  D["BT2-062"] = { k: "[내 턴] 이 디지몬이 패의 「디아블로몬」으로 진화할 때 진화 코스트 -1.", evoFromMod: (ctx, card) => (myTurn(ctx.G, ctx.p) && hasName(card, "ディアボロモン")) ? -1 : 0 };
  D["BT2-066"] = { k: "≪블로커≫ [등장시] 상대 디지몬 2체를 ≪퇴화2≫.", kw: { blocker: true }, onPlay: async ctx => { const ch = await choose(ctx.G, ctx.p, { title: "퇴화2 시킬 상대 디지몬(최대 2)", multi: true, max: 2, items: oppField(ctx).filter(s => srcs(s).length && levelOf(s) > 3).map(s => stackItem(ctx.G, s)) }); for (const s of (ch || [])) await dedigi(ctx, s, 2); } };
  D["BT2-082"] = { k: "[공격시] 디아블로몬 토큰 1체를 코스트 없이 등장. [서로의 턴] 이 디지몬이 배틀로 소멸할 때, 다른 내 「디아블로몬」 1체를 대신 소멸시킬 수 있음.", onAttack: async ctx => { await putDigimon(ctx.G, ctx.p, { uid: "k" + (ctx.G.uid++), no: "TOKEN-DIABO", owner: ctx.p }, { free: true }); } };
  D["BT2-083"] = { k: "[진화시] 상대 디지몬 1체를 덱 아래로(진화원 폐기). [소멸시] 진화원을 가지고 있었다면 트래시의 이 카드를 코스트 없이 등장.",
    onEvo: async ctx => { const t = await pickOpp(ctx, () => true, "덱 아래로 보낼 상대 디지몬"); if (t) await toDeckBottom(ctx, t); },
    onDelete: async ctx => { const Pl = P(ctx); if (ctx.self.hadSrc && Pl.trash.includes(ctx.card)) { Pl.trash.splice(Pl.trash.indexOf(ctx.card), 1); await putDigimon(ctx.G, ctx.p, ctx.card, { free: true, fromTrash: true }); } } };
  D["BT3-067"] = { k: "효과 없음" };
  D["BT3-075"] = { k: "≪블로커≫ [서로의 턴] ≪블로커≫를 가진 내 디지몬 전부 상대 효과로 소멸하지 않음.", kw: { blocker: true } };
  D["BT3-106"] = { k: "[메인] 이번 턴 ≪블로커≫나 ≪재기동≫을 가진 내 디지몬 전부 시큐리티 어택 +1. [시큐리티] 이 카드를 패에.", ...secToHand, use: async ctx => { for (const s of myField(ctx)) { const k = kwOf(ctx.G, s); if (k.blocker || k.reboot) addBuff(ctx.G, s, { sa: 1 }); } log(ctx.G, "블로커/재기동 디지몬 시큐리티 어택 +1", "eff", ctx.p); } };
  D["BT3-112"] = { k: "[진화시] 상대 디지몬 전부 ≪퇴화1≫. 그 후 DP 5000 이하 상대 디지몬 전부 소멸. [공격시] 진화원의 Lv6 카드 1장을 패로 되돌리면 이번 턴 이 디지몬은 블록되지 않음.",
    onEvo: async ctx => { for (const s of [...oppField(ctx)]) await dedigi(ctx, s, 1); for (const s of [...oppField(ctx)]) if (dpOf(ctx.G, s) <= 5000) await destroy(ctx.G, s, { effect: true, by: ctx.p }); },
    onAttack: async ctx => { const ss = srcs(ctx.self).filter(c => C(c).lv === 6); const blk = ctx.G.players[ctx.o].field.some(s => !s.sus && kwOf(ctx.G, s).blocker); if (!ss.length || !blk) return; if (!(await confirm(ctx.G, ctx.p, "진화원의 Lv6 카드를 패로 되돌려 블록 불가로 할까요?"))) return; const c = ss[ss.length - 1]; ctx.self.cards.splice(ctx.self.cards.indexOf(c), 1); P(ctx).hand.push(c); addBuff(ctx.G, ctx.self, { kw: { unblockable: true } }); log(ctx.G, "오메가몬 Alter-S 블록 불가", "eff", ctx.p); } };
  D["BT4-096"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [등장시] 덱 위 3장 공개 → 전부 검정이면 메모리 +1. 덱 위로 되돌림.", ...memTamer, onPlay: async ctx => { const d = P(ctx).deck.slice(0, 3); if (!d.length) return; log(ctx.G, `덱 위 3장 공개: ${d.map(krName).join(", ")}`, "eff", ctx.p); if (d.length === 3 && d.every(c => C(c).colors.includes("black"))) await memAdd(ctx.G, ctx.p, 1, "tamer"); } };
  D["P-013"] = { k: "[등장시] 덱 위 3장 공개 → 「크리사리몬」「인펠몬」「디아블로몬」 중 1장을 패에. 나머지는 덱 아래.", onPlay: async ctx => { await revealPick(ctx, 3, [{ test: c => ["クリサリモン", "インフェルモン", "ディアボロモン"].includes(C(c).jp), title: "크리사리몬/인펠몬/디아블로몬" }]); } };
  D["P-014"] = { ki: "[내 턴][턴 1회] 같은 이름의 다른 내 디지몬 1체가 소멸했을 때 이 디지몬을 액티브로.", ion: { deleted: async (ctx, ev) => { if (T(ctx) && ev.owner === ctx.p && C(top(ev.st)).jp === C(top(ctx.self)).jp && once(ctx, "chry")) await activate(ctx.G, ctx.self, "크리사리몬"); } } };
  D["P-016"] = { k: "[내 턴] 내 「디아블로몬」 1체마다 시큐리티 어택 +1.", sa: ctx => T(ctx) ? myField(ctx).filter(s => hasName(top(s), "ディアボロモン")).length : 0 };
  D["ST5-08"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };

  /* ===== 보라 ===== */
  D["BT2-007"] = { ki: "[공격시] 내 덱 위 1장을 폐기.", iOnAttack: async ctx => { mill(ctx.G, ctx.p, 1); } };
  D["BT2-067"] = { k: "효과 없음" };
  D["BT2-069"] = { ki: "[소멸시] 2드로우 후 패 1장 버림.", iOnDelete: async ctx => { draw(ctx.G, ctx.p, 2); await discard(ctx.G, ctx.p, 1); } };
  D["BT2-070"] = { k: "[소멸시] 1드로우.", onDelete: async ctx => { draw(ctx.G, ctx.p, 1); } };
  D["BT2-073"] = { ki: "[내 턴][턴 1회] 다른 내 디지몬이 소멸했을 때 메모리 +1.", ion: { deleted: async (ctx, ev) => { if (T(ctx) && ev.owner === ctx.p && ev.st.uid !== ctx.self.uid && once(ctx, "garu")) await memAdd(ctx.G, ctx.p, 1); } } };
  D["BT2-074"] = { k: "≪길동무≫(배틀에서 이 디지몬만 소멸했을 때 상대 디지몬도 소멸)", ki: "≪길동무≫", kw: { retaliation: true }, ikw: { retaliation: true } };
  D["BT2-090"] = { k: "[내 턴 시작시] 메모리 2 이하면 3으로. [등장시] 트래시에서 보라 디지몬 또는 보라 옵션 1장을 패로.", ...memTamer,
    onPlay: async ctx => { const Pl = P(ctx); const cand = Pl.trash.filter(c => (isType(c, "digimon") || isType(c, "option")) && C(c).colors.includes("purple")); const c = await choose(ctx.G, ctx.p, { title: "트래시에서 패로 되돌릴 보라 카드", optional: true, items: cand.map(c => ({ label: krName(c), val: c, card: c, score: (C(c).cost || 0) + (C(c).lv || 0) })) }); if (c) { Pl.trash.splice(Pl.trash.indexOf(c), 1); Pl.hand.push(c); log(ctx.G, `${krName(c)} 트래시에서 패로`, "eff", ctx.p); } } };
  D["BT2-110"] = { k: "[메인] 액티브 상태 상대 디지몬 1체를 소멸.", use: async ctx => { await delOpp(ctx, s => !s.sus, "소멸시킬 액티브 상태 상대 디지몬"); } };
  D["BT3-006"] = { ki: "[소멸시] 1드로우 후 패 1장 버림.", iOnDelete: async ctx => { draw(ctx.G, ctx.p, 1); await discard(ctx.G, ctx.p, 1); } };
  D["BT3-079"] = { ki: "[소멸시] 메모리 +1.", iOnDelete: async ctx => memAdd(ctx.G, ctx.p, 1) };
  D["BT3-083"] = { k: "효과 없음" };
  D["BT3-085"] = { k: "효과 없음" };
  D["BT3-088"] = { k: "[진화시] 2드로우 후 패 2장 버림.", ki: "[내 턴][턴 1회] 내가 옵션 카드를 사용했을 때 Lv3 상대 디지몬 1체를 소멸.", onEvo: async ctx => { draw(ctx.G, ctx.p, 2); await discard(ctx.G, ctx.p, 2); },
    ion: { optionUsed: async (ctx, ev) => { if (T(ctx) && ev.p === ctx.p && oppField(ctx).some(s => levelOf(s) === 3) && once(ctx, "lady")) await delOpp(ctx, s => levelOf(s) === 3, "소멸시킬 Lv3 상대 디지몬"); } } };
  D["BT4-087"] = { k: "[진화시] 트래시에서 Lv3 디지몬 1장을 코스트 없이 등장. [내 턴] 트래시에서 디지몬이 등장했을 때 이번 턴 그 디지몬은 ≪속공≫.", onEvo: async ctx => { await playFromTrash(ctx, c => C(c).lv === 3, "트래시에서 등장시킬 Lv3 디지몬"); } };
  D["BT4-089"] = { k: "[진화시] 2드로우. 그 후 패에서 사용 코스트 6 이하 보라 옵션 1장을 코스트 없이 사용.", onEvo: async ctx => { draw(ctx.G, ctx.p, 2); await useOptionFree(ctx, c => C(c).colors.includes("purple") && (C(c).cost ?? 99) <= 6, "코스트 없이 사용할 보라 옵션(6 이하)"); } };
  D["BT4-112"] = { k: "[메인] Lv6 이상 상대 디지몬 1체를 소멸.", use: async ctx => { await delOpp(ctx, s => levelOf(s) >= 6, "소멸시킬 Lv6 이상 상대 디지몬"); } };
  D["P-027"] = { k: "[메인] ≪디지버스트2≫: 패에서 사용 코스트 7 이하 보라 옵션 1장을 코스트 없이 사용.", burst: { n: 2, label: "보라 옵션 무료 사용", cond: ctx => P(ctx).hand.some(c => isType(c, "option") && C(c).colors.includes("purple") && (C(c).cost ?? 99) <= 7), run: async ctx => { await useOptionFree(ctx, c => C(c).colors.includes("purple") && (C(c).cost ?? 99) <= 7, "코스트 없이 사용할 보라 옵션(7 이하)"); } } };
  D["ST6-03"] = { ki: "[공격시] 1드로우 후 패 1장 버림.", iOnAttack: async ctx => { draw(ctx.G, ctx.p, 1); await discard(ctx.G, ctx.p, 1); } };
  D["ST6-04"] = { k: "[등장시] 트래시에서 사용 코스트 1 또는 7인 보라 옵션 1장을 패로 되돌릴 수 있음.", onPlay: async ctx => { const Pl = P(ctx); const cand = Pl.trash.filter(c => isType(c, "option") && C(c).colors.includes("purple") && [1, 7].includes(C(c).cost)); const c = await choose(ctx.G, ctx.p, { title: "패로 되돌릴 보라 옵션", optional: true, items: cand.map(c => ({ label: krName(c), val: c, card: c, score: C(c).cost })) }); if (c) { Pl.trash.splice(Pl.trash.indexOf(c), 1); Pl.hand.push(c); log(ctx.G, `${krName(c)} 트래시에서 패로`, "eff", ctx.p); } } };
  D["ST6-08"] = { k: "≪블로커≫ [공격시] 메모리 -2.", ...blockerMemMinus };
  D["ST6-15"] = { k: "[메인] 내 디지몬 1체를 소멸시키면 Lv4 이하 상대 디지몬 1체를 소멸. [시큐리티] Lv4 이하 상대 디지몬 1체를 소멸.",
    use: async ctx => { if (!oppField(ctx).some(s => levelOf(s) <= 4)) return; const mine = await pickOwn(ctx, () => true, "대가로 소멸시킬 내 디지몬", true, s => 20 - threat(ctx.G, s) + (srcs(s).length ? 0 : 5)); if (!mine) return; await destroy(ctx.G, mine, { by: ctx.p }); await delOpp(ctx, s => levelOf(s) <= 4, "소멸시킬 Lv4 이하 상대 디지몬"); },
    security: async ctx => { await delOpp(ctx, s => levelOf(s) <= 4, "소멸시킬 Lv4 이하 상대 디지몬"); P(ctx).trash.push(ctx.card); } };
  D["ST6-16"] = { k: "[메인] 트래시에서 보라 Lv3 디지몬 1장과 보라 Lv4 디지몬 1장을 코스트 없이 등장(등장시 효과 발휘 안 함). [시큐리티] 트래시에서 보라 Lv4 이하 디지몬 1장을 코스트 없이 등장(등장시 효과 없음).",
    use: async ctx => { await playFromTrash(ctx, c => C(c).colors.includes("purple") && C(c).lv === 3, "트래시에서 등장시킬 보라 Lv3", { noOnPlay: true }); await playFromTrash(ctx, c => C(c).colors.includes("purple") && C(c).lv === 4, "트래시에서 등장시킬 보라 Lv4", { noOnPlay: true }); },
    security: async ctx => { await playFromTrash(ctx, c => C(c).colors.includes("purple") && (C(c).lv || 9) <= 4, "트래시에서 등장시킬 보라 Lv4 이하", { noOnPlay: true }); P(ctx).trash.push(ctx.card); } };

  /* ===== 하양(Lv7·토큰) ===== */
  D["TOKEN-DIABO"] = { k: "토큰(Lv6·DP 3000). 소멸하면 사라짐." };

  // 공격시 '액티브로' 효과: 공격이 끝난 뒤 액티브(실제 규칙: 즉시 액티브지만 이번 공격은 계속 진행)
  async function activateAfter(ctx) { ctx.self.sus = false; log(ctx.G, `${krName(top(ctx.self))} 액티브`, "act", ctx.p); }
  async function burstTrash(ctx, n) {
    const st = ctx.self, Pl = P(ctx); const ss = srcs(st);
    const ch = await choose(ctx.G, ctx.p, { title: `디지버스트: 폐기할 진화원 ${n}장`, multi: true, max: n, min: n, items: ss.map((c, i) => ({ label: `${krName(c)} Lv${C(c).lv ?? "-"}`, val: c, card: c, score: 10 - i + (D[c.no]?.burstBack ? 20 : 0) })) });
    const pick = (ch && ch.length === n) ? ch : ss.slice(0, n);
    for (const c of pick) { st.cards.splice(st.cards.indexOf(c), 1); if (D[c.no]?.burstBack && T(ctx)) { Pl.hand.push(c); log(ctx.G, `${krName(c)} 패로 돌아옴`, "eff", ctx.p); } else Pl.trash.push(c); }
    log(ctx.G, `${who(ctx.G, ctx.p)} ${krName(top(st))} 디지버스트${n}`, "eff", ctx.p);
  }
  /* ===== 2026-12-02 추가: 레시피 변경으로 새로 들어온 카드 ===== */
  D["ST4-02"] = { k: "효과 없음" };
  D["BT3-016"] = { k: "효과 없음", ki: "≪관통≫", ikw: { pierce: true } };
  D["BT3-072"] = { k: "효과 없음", ki: "≪블로커≫", ikw: { blocker: true } };
  D["BT2-039"] = { k: "[등장시] 내 시큐리티가 3장 이하면 리커버리 +2(덱). [공격시] 패에서 노랑 Lv3 디지몬 1장을 코스트 없이 등장할 수 있음.",
    onPlay: async ctx => { if (secN(ctx) <= 3) recover(ctx.G, ctx.p, 2); },
    onAttack: async ctx => { await playFromHand(ctx, c => isType(c, "digimon") && C(c).colors.includes("yellow") && C(c).lv === 3, "코스트 없이 등장시킬 노랑 Lv3 디지몬"); } };
  D["BT3-019"] = { k: "≪시큐리티 어택 +1≫ ≪재기동≫ [진화시] 패의 「듀란다몬」 또는 「브리웨루드라몬」 1장을 이 디지몬의 진화원 맨 위에 넣으면 메모리 +3.", sa: () => 1, kw: { reboot: true },
    onEvo: async ctx => { const Pl = P(ctx); const cand = Pl.hand.filter(c => c.no === "BT3-016" || c.no === "BT3-072" || hasName(c, "デュランダモン") || hasName(c, "ブリウエルドラモン")); if (!cand.length) return; const c = await choose(ctx.G, ctx.p, { title: "진화원 맨 위에 넣을 카드(메모리 +3)", optional: true, items: cand.map(c => ({ label: krName(c), val: c, card: c, score: 10 })) }); if (!c) return; Pl.hand.splice(Pl.hand.indexOf(c), 1); ctx.self.cards.splice(ctx.self.cards.length - 1, 0, c); log(ctx.G, `${krName(c)} 진화원에 넣음`, "eff", ctx.p); await memAdd(ctx.G, ctx.p, 3); } };
  const kaiser = async ctx => { const own = myField(ctx).filter(s => srcs(s).some(c => isType(c, "digimon"))); const items = own.flatMap(s => srcs(s).filter(c => isType(c, "digimon")).map(c => ({ label: `${krName(c)} ← ${krName(top(s))}`, val: [s, c], card: c, score: (C(c).lv || 0) * 3 + (C(c).dp || 0) / 1000 }))); if (!items.length) return; const pick = await choose(ctx.G, ctx.p, { title: "진화원에서 따로 등장시킬 디지몬", optional: true, items }); if (!pick) return; const [s, c] = pick; s.cards.splice(s.cards.indexOf(c), 1); await putDigimon(ctx.G, ctx.p, c, { free: true }); };
  D["ST2-15"] = { k: "[메인] 내 디지몬 1체의 진화원에서 디지몬 카드 1장을 골라 코스트 없이 별도 디지몬으로 등장. [시큐리티] 이 카드의 [메인] 효과를 발휘.",
    use: kaiser, security: async ctx => { await kaiser(ctx); P(ctx).trash.push(ctx.card); } };
  const DEFS_REF = { D };
  return D;
}
if (typeof module !== "undefined") module.exports = makeDefs;
