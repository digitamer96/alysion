/* 규칙 기반 AI(대체용·효과 대상 고르기) + Claude 상대용 상태 설명·복기 프롬프트 */
"use strict";
function makeAI(X) {
  const { C, D, top, srcs, krName, levelOf, dpOf, saOf, kwOf, memOf, opp, threat, legalActions, doAction, attackTargets, canAttack } = X;

  function scoreAction(G, p, a) {
    const P = G.players[p], O = G.players[opp(p)], m = memOf(G, p);
    const over = c => Math.max(0, c - Math.max(m, 0)); // 상대에게 넘겨줄 메모리
    const oppAttackers = O.field.filter(s => levelOf(s) >= 3).length;
    switch (a.type) {
      case "hatch": return 40;
      case "move": { const lv = levelOf(P.raise); if (lv >= 5) return 38; if (lv === 4) return 30; return P.hand.some(c => C(c).lv === 4) ? 4 : 14; }
      case "skipbreed": return 1;
      case "end": return 0;
      case "play": {
        const c = C(a.card); let s;
        if (c.type === "tamer") s = P.tamers.some(t => t.card.no === a.card.no) ? 6 : 28;
        else s = (c.lv || 3) * 5 + (c.dp || 0) / 1000 + (D(a.card).onPlay ? 8 : 0) + (D(a.card).kw?.blocker && oppAttackers ? 6 : 0);
        if (c.type === "digimon" && P.field.length >= 4) s -= 10;
        return s - over(a.cost) * 6 - a.cost * 0.5;
      }
      case "evo": {
        const c = C(a.card); let s = (c.lv || 3) * 7 + 8 + (D(a.card).onEvo ? 12 : 0) + (c.dp || 0) / 2000;
        // 육성 에어리어에서는 [진화시] 효과가 발동하지 않으므로, 효과가 있는 Lv6 이상은 나와서 진화하기를 기다림
        if (a.st === P.raise) { s -= 4; if (D(a.card).onEvo) s -= (c.lv || 3) >= 6 ? 72 : 12; }
        if (a.tamer) s -= 6;
        // 진격: 메모리를 넘겨도 바로 공격할 수 있음
        if (D(a.card).blitz && P.field.includes(a.st) && m - a.cost < 0 && (a.st.entered !== G.turn || kwOf(G, a.st).rush) && G.turn > 1) s += O.sec.length ? 20 : 400;
        return s - over(a.cost) * 5 - a.cost * 0.6;
      }
      case "opt": {
        const no = a.card.no; let s = 10;
        const removal = ["ST1-16", "ST2-16", "BT2-110", "BT4-112", "BT2-096", "BT2-099", "BT2-095", "BT4-102", "ST6-15", "ST4-15"];
        if (removal.includes(no)) s = O.field.length ? 22 + Math.max(...O.field.map(x => threat(G, x))) / 3 : -20;
        if (no === "ST2-13") s = 9;
        if (no === "BT4-104") s = (P.sec.length >= 4 && m <= 2) ? 7 : -10;
        if (no === "BT3-103") s = P.hand.some(c => C(c).colors.includes("green") && (C(c).lv || 0) >= 5) ? 12 : -5;
        if (no === "BD2-010") s = 20;
        if (no === "BD4-009" || no === "SD1-07" || no === "BT3-106") s = 6;
        if (no === "ST6-16") s = P.trash.some(c => C(c).colors.includes("purple") && C(c).type === "digimon") ? 18 : -10;
        const ao = D(a.card).aiOpt; if (ao) s = ao({ G, p, o: opp(p) });
        return s - over(a.cost) * 6;
      }
      case "delay": return m > 8 || O.field.some(x => top(x).no === "BT3-046" || top(x).no === "BT3-077") ? -5 : 45;
      case "atk": {
        const st = a.st, k = kwOf(G, st), dp = dpOf(G, st);
        if (k.blocker && oppAttackers >= 1 && levelOf(st) <= 4 && O.field.some(s => !s.sus)) { /* 블로커는 집 지키기 선호 */ }
        if (a.target === "player") {
          if (!O.sec.length) return 1000;
          let s = 16 + saOf(G, st) * 7;
          if (dp < 5000 && !k.jamming) s -= 8;
          const blk = O.field.filter(b => !b.sus && kwOf(G, b).blocker);
          if (blk.some(b => dpOf(G, b) >= dp)) s -= 14;
          if (k.blocker && O.field.length >= 2 && P.sec.length <= 3) s -= 10;
          if (saOf(G, st) === 0) s = -5;
          return s;
        }
        const t = a.target, tdp = dpOf(G, t);
        if (dp > tdp) return 22 + threat(G, t) / 2;
        if (dp === tdp) return threat(G, t) > threat(G, st) + 10 ? 10 : -10;
        return -30;
      }
      case "burst": { const ab = D(top(a.st)).aiBurst; return ab ? ab(X.ctxOf(G, a.st, top(a.st))) : 16; }
      case "main": return 12;
    }
    return 0;
  }
  function bestAction(G, p) {
    const acts = legalActions(G, p);
    let best = null, bs = -Infinity;
    for (const a of acts) { const s = scoreAction(G, p, a); if (s > bs) { bs = s; best = a; } }
    if (!best || bs <= 0) return acts.find(a => a.type === (G.phase === "breed" ? "skipbreed" : "end")) || acts[acts.length - 1];
    return best;
  }
  async function heuristicTurn(G, p, step) {
    let guard = 0;
    while (G.winner === null && G.cur === p && (G.phase === "breed" || G.phase === "main") && guard++ < 60) {
      const a = bestAction(G, p); if (!a) break;
      await doAction(G, p, a);
      if (step) await step(a);
    }
    if (G.winner === null && G.cur === p && (G.phase === "breed" || G.phase === "main")) await doAction(G, p, { type: "end" });
  }
  function wantsMulligan(G, p) { const h = G.players[p].hand; return !h.some(c => C(c).lv === 3); }

  /* ---- Claude에게 보낼 상태 설명 ---- */
  function cardLine(c) { const d = C(c), k = D(c).k; const base = d.type === "digimon" ? `Lv${d.lv} DP${d.dp} 등장${d.cost}${d.evo && d.evo.length ? " 진화(" + d.evo.map(e => `${X.COLOR_KR[e.color]}Lv${e.lv}:${e.cost}`).join("/") + ")" : ""}` : d.type === "tamer" ? `테이머 등장${d.cost}` : d.type === "option" ? `옵션 사용${d.cost}` : "디지타마"; return `${krName(c)}[${X.COLOR_KR[d.colors[0]] || ""} ${base}]${k && k !== "효과 없음" ? " 효과: " + k : ""}`; }
  function stLine(G, s) { const t = top(s), k = kwOf(G, s), kws = Object.keys(k).filter(x => k[x]).map(x => ({ blocker: "블로커", jamming: "재밍", pierce: "관통", rush: "속공", reboot: "재기동", retaliation: "길동무", unblockable: "블록불가" }[x])).filter(Boolean); const ik = srcs(s).map(c => D(c).ki).filter(Boolean); return `${s.uid}: ${krName(t)} Lv${levelOf(s)} DP${dpOf(G, s)} ${s.sus ? "레스트" : "액티브"} 진화원${srcs(s).length}장${kws.length ? " [" + kws.join(",") + "]" : ""}${s.entered === G.turn && !k.rush ? " (이번 턴 등장, 공격 불가)" : ""} 시큐체크${saOf(G, s)}${D(t).k && D(t).k !== "효과 없음" ? " / 효과: " + D(t).k : ""}${ik.length ? " / 진화원효과: " + ik.join(" | ") : ""}`; }
  function describe(G, p) {
    const P = G.players[p], O = G.players[opp(p)];
    const side = (Q, mine) => [
      `시큐리티 ${Q.sec.length}장 · 덱 ${Q.deck.length} · 트래시 ${Q.trash.length} · 디지타마 ${Q.eggs.length} · 패 ${Q.hand.length}장`,
      mine ? `패: ${Q.hand.map(c => c.uid + " " + cardLine(c)).join(" ; ") || "없음"}` : "",
      `육성 에어리어: ${Q.raise ? stLine(G, Q.raise) : "비어 있음"}`,
      `테이머: ${Q.tamers.map(t => `${t.uid} ${krName(t.card)}${t.sus ? "(레스트)" : ""} - ${D(t.card).k || ""}`).join(" ; ") || "없음"}`,
      Q.opts.length ? `놓아 둔 옵션: ${Q.opts.map(t => `${t.uid} ${krName(t.card)}`).join(" ; ")}` : "",
      `배틀 에어리어: ${Q.field.length ? "\n  " + Q.field.map(s => stLine(G, s)).join("\n  ") : "없음"}`
    ].filter(Boolean).join("\n");
    return `턴 ${G.turn} · 단계: ${G.phase === "breed" ? "육성 단계(부화/이동/넘기기 중 하나 먼저)" : "메인 단계"} · 내 메모리 ${memOf(G, p)} (0 미만이 되면 턴이 끝남)\n\n[나 = Claude · ${P.deckName}]\n${side(P, true)}\n\n[상대 = 사용자 · ${O.deckName}]\n${side(O, false)}`;
  }
  function actionList(G, p) { return legalActions(G, p).map(a => `${a.id} | ${a.label}`).join("\n"); }

  const RULES = `디지몬 카드게임(알리시온) 규칙 요약:
- 메모리 게이지 공유. 코스트를 내면 내 메모리가 줄고, 0 미만(상대 쪽)이 되면 그 행동 뒤 내 턴이 끝나고 상대가 그만큼 메모리를 받음. 패스(end)하면 상대는 메모리 3에서 시작.
- 진화하면 1장 드로우. 이번 턴에 등장한 디지몬은 공격 불가(진화는 상관없음). 공격하면 레스트.
- 공격 대상: 상대 시큐리티(플레이어) 또는 레스트 상태 상대 디지몬. 블로커는 막을 수 있음. 배틀은 DP 비교, 낮은 쪽 소멸(같으면 둘 다).
- 시큐리티 체크: 디지몬이 나오면 그 DP와 배틀(지면 공격 디지몬 소멸, 재밍이면 생존). 테이머·옵션은 시큐리티 효과 발동.
- 상대 시큐리티 0장일 때 공격이 통하면 승리. 덱이 0장이라 드로우 단계에 못 뽑으면 패배.
- 선공 첫 턴은 드로우도 공격도 없음. 육성 단계 행동(부화 또는 Lv3 이상 이동)은 턴에 1번.
- 옵션은 같은 색 디지몬·테이머가 내 배틀/육성 에어리어에 있어야 사용 가능.`;

  function turnPrompt(G, p, deckGuide) {
    return `당신은 디지몬 알리시온 카드게임에서 사용자의 연습 상대입니다. 이기려고 최선을 다해 두되, 규칙대로만 둡니다.
${RULES}

내 덱 운영법(참고): ${deckGuide}

지금은 당신(Claude)의 턴입니다. act 도구로 행동 id를 하나씩(또는 확실한 순서면 ids 배열로 여러 개) 실행하세요. 결과로 새 상태와 가능한 행동 목록이 돌아옵니다. 효과 대상을 정하고 싶으면 target에 상대 카드 id(s.. 또는 t..)를 넣으세요.
팁: 육성 단계 행동을 먼저 고르고, 메모리를 상대에게 많이 넘기지 않게 순서를 짜고, 마지막에 남는 메모리로 행동하세요. 턴이 끝나면(도구가 "턴 종료"라고 알려 주면) 더 부르지 말고, 이번 턴 의도를 한국어 한 문장(존댓말 아닌 혼잣말 투, 40자 이내)으로만 쓰세요.

현재 상태:
${describe(G, p)}

가능한 행동(id | 설명):
${actionList(G, p)}`;
  }

  function reviewPrompt(G, human, guide) {
    const P = G.players[human], O = G.players[opp(human)];
    const lines = G.log.map(e => `[T${e.t}${e.p === null ? "" : e.p === human ? " 나" : " Claude"}] ${e.text}`);
    let body = lines.join("\n"); if (body.length > 60000) body = body.slice(-60000);
    const res = G.winner === human ? "사용자 승리" : G.winner === null ? "중단" : "Claude 승리";
    return `당신은 디지몬 알리시온(디지몬 카드게임 모바일판) 코치입니다. 방금 끝난 연습 대전 기록을 보고 사용자의 플레이를 복기해 주세요.
${RULES}

결과: ${res}${G.endReason ? " (" + G.endReason + ")" : ""}
사용자 덱: ${P.deckName} / 상대(Claude) 덱: ${O.deckName}
사용자 덱 공략 요약: ${guide}

규칙:
- 한국어 존댓말, 짧고 직설적으로. 칭찬만 하지 말고 실수는 분명히 지적.
- 반드시 기록에 있는 턴 번호와 카드 이름을 근거로 말할 것. 기록에 없는 정보(상대 패 등)는 추측이라고 밝힐 것.
- 아래 형식 그대로, 각 항목 1~3줄:
■ 한 줄 총평
■ 잘한 점
- ...
■ 실수와 더 나은 수 (가장 큰 것부터)
- T번호: 한 일 → 더 나은 수 (이유)
■ 다음 판에서 이것만 지키기
- ...

대전 기록:
${body}`;
  }
  return { scoreAction, bestAction, heuristicTurn, wantsMulligan, describe, actionList, turnPrompt, reviewPrompt, RULES };
}
if (typeof module !== "undefined") module.exports = makeAI;
