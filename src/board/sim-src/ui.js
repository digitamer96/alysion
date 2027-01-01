/* 대전 화면(UI) — 현황판 페이지 위에 전체 화면으로 뜸. #sim 해시로 열고 닫음 */
"use strict";
(function () {
  const X = SIM_CORE; X.setDefs(SIM_MAKE_DEFS(X)); const AI = SIM_MAKE_AI(X);
  const { C, D, top, srcs, krName, levelOf, dpOf, saOf, kwOf, memOf, legalActions, doAction, startTurn, setupSecurity, mulligan, newGame, sleep } = X;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const J = id => { try { return JSON.parse(document.getElementById(id).textContent); } catch (_) { return null; } };
  const missingCards = d => [...d.eggs.map(e => e[1]), ...d.main.map(c => c[2])].filter(n => !C({ no: n }));
  // 본 레시피에 아직 효과를 넣지 않은 새 카드가 있으면, 효과가 모두 있는 견본 레시피로 대신한다. 그것도 없는 덱은 뒤로 보낸다
  const DECKS = (J("data-decks") || []).filter(d => d && d.main).map(d => {
    if (!missingCards(d).length) return d;
    const v = (d.variants || []).find(v => !missingCards(v).length);
    return v ? Object.assign({}, d, { eggs: v.eggs, main: v.main, sub: true }) : d;
  }).sort((a, b) => !!missingCards(a).length - !!missingCards(b).length);
  const IMGS = new Set(J("data-imgs") || []);
  const img = no => IMGS.has(no) ? `cards/${no}.webp` : "";
  const HUMAN = 0, CL = 1;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem("alysim:" + k)); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem("alysim:" + k, JSON.stringify(v)); } catch (_) { } } };
  const KW = { blocker: "블로커", jamming: "재밍", pierce: "관통", rush: "속공", reboot: "재기동", retaliation: "길동무", unblockable: "블록 불가", attackActive: "액티브 공격", attackActiveFewer: "액티브 공격" };
  const plain = s => String(s || "").replace(/\{\{|\}\}/g, "").replace(/<[^>]+>/g, "");

  /* ---------- 스타일 ---------- */
  const css = `
.sim{position:fixed;inset:0;z-index:80;background:var(--bg);color:var(--fg);display:flex;flex-direction:column;overflow:hidden;font-family:var(--f-body);--card-w:52px;--slot:74px;--mine:#2f6fde;--claude:#c2562b;--gold:#e7a800;--tgc:#16834a;--tgs:#8a6200}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .sim{--mine:#78a6ff;--claude:#ff9a6b;--tgc:#5fd38d;--tgs:#f0c24a}}
:root[data-theme="dark"] .sim{--mine:#78a6ff;--claude:#ff9a6b;--tgc:#5fd38d;--tgs:#f0c24a}
.sim *{box-sizing:border-box}
.sim button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.sim .topb{display:flex;align-items:center;gap:8px;padding:10px max(12px,env(safe-area-inset-left)) 8px;border-bottom:1px solid var(--line);background:var(--surface);flex:none}
.sim .topb .t{flex:1;min-width:0;text-align:center;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sim .topb .t small{display:block;overflow:hidden;text-overflow:ellipsis;font-weight:500;font-size:11.5px;color:var(--muted)}
.sim .tb{border:1px solid var(--line);background:var(--surface-2);border-radius:10px;padding:7px 11px;font-size:13.5px;font-weight:600;display:inline-flex;align-items:center;gap:4px;min-height:36px}
.sim .tb svg{width:16px;height:16px}
.sim .scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}
.sim .wrapx{max-width:560px;margin:0 auto;padding:14px 16px 120px}
/* 설정 화면 */
.sim h2.h{font-size:20px;margin:6px 0 4px;letter-spacing:-.01em}
.sim .lead{color:var(--muted);font-size:14px;margin:0 0 14px}
.sim .lab{font-size:12.5px;font-weight:700;color:var(--muted);letter-spacing:.04em;margin:18px 0 8px;display:flex;align-items:center;gap:6px}
.sim .lab i{width:8px;height:8px;border-radius:50%;display:inline-block}
.sim .dg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sim .dk{display:flex;align-items:center;gap:8px;text-align:left;border:1.5px solid var(--line);background:var(--surface);border-radius:12px;padding:6px 8px 6px 6px;min-height:58px}
.sim .dk img{width:34px;height:47px;object-fit:cover;border-radius:4px;flex:none;background:var(--surface-2)}
.sim .dk b{font-size:13px;line-height:1.3;display:block}
.sim .dk small{font-size:11px;color:var(--muted)}
.sim .dk.on{border-color:var(--sel);box-shadow:0 0 0 3px color-mix(in srgb,var(--sel) 22%,transparent)}
.sim .dk[disabled]{opacity:.45}
.sim .seg2{display:flex;background:var(--surface-2);border-radius:11px;padding:3px;gap:3px}
.sim .seg2 button{flex:1;border:0;background:none;border-radius:8px;padding:8px 6px;font-size:13px;font-weight:600;color:var(--muted)}
.sim .seg2 button.on{background:var(--surface);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.sim .stat{font-size:13px;border-radius:10px;padding:9px 11px;margin-top:14px;background:var(--surface-2);color:var(--muted)}
.sim .stat.ok{background:var(--b-soft);color:var(--good)}
.sim .stat.warn{background:var(--warn-soft);color:var(--warn)}
.sim details.scope{margin-top:12px;font-size:13px;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px 11px}
.sim details.scope summary{cursor:pointer;font-weight:600;color:var(--fg)}
.sim details.scope li{margin:3px 0}
.sim .go{position:fixed;left:0;right:0;bottom:0;padding:10px 16px max(12px,env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--bg) 30%);display:flex;justify-content:center}
.sim .go button{width:100%;max-width:528px;border:0;border-radius:14px;background:var(--accent-f,var(--accent));color:#fff;font-weight:700;font-size:16px;padding:14px}
.sim .go button[disabled]{opacity:.45}
/* 게임 화면 */
.sim .board{flex:1;display:flex;flex-direction:column;min-height:0;max-width:560px;width:100%;margin:0 auto}
.sim .zone{padding:6px 10px;display:flex;flex-direction:column;gap:5px;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden}
.sim .zone.cl{background:color-mix(in srgb,var(--claude) 6%,var(--bg))}
.sim .zone.me{background:color-mix(in srgb,var(--mine) 6%,var(--bg))}
.sim .who{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);flex-wrap:wrap}
.sim .who b{color:var(--fg);font-size:13px}
.sim .who .dot{width:8px;height:8px;border-radius:50%}
.sim .cnt{display:inline-flex;gap:3px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:7px;padding:1px 6px;font-size:11.5px}
.sim .secs{display:inline-flex;gap:2px;margin-left:auto;align-items:center}
.sim .secs i{width:9px;height:13px;border-radius:2px;background:var(--gold);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
.sim .secs i.x{background:var(--line)}
.sim .secs span{font-size:11.5px;font-weight:700;margin-left:3px}
.sim .row{display:flex;gap:6px;align-items:center;min-height:var(--slot)}
.sim .row.field{overflow-x:auto;padding:2px 0;scrollbar-width:none}
.sim .row.field::-webkit-scrollbar{display:none}
.sim .area-l{font-size:10px;color:var(--faint);writing-mode:vertical-rl;letter-spacing:.1em;flex:none}
.sim .empty{font-size:11.5px;color:var(--faint);padding:0 6px}
.sim .sub{display:flex;gap:6px;align-items:center;min-height:44px}
.sim .slot{width:var(--slot);height:var(--slot);flex:none;display:flex;align-items:center;justify-content:center;position:relative;border:0;background:none;padding:0}
.sim .cd{position:relative;width:var(--card-w);aspect-ratio:88/121;border-radius:5px;overflow:hidden;background:var(--surface-2);box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s}
.sim .cd img{width:100%;height:100%;object-fit:cover;display:block}
.sim .cd .nm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:10px;padding:3px;font-weight:700}
.sim .slot.sus .cd{transform:rotate(90deg)}
.sim .slot.sus::after{content:"레스트";position:absolute;top:2px;left:50%;transform:translateX(-50%);font-size:9px;background:rgba(0,0,0,.55);color:#fff;border-radius:4px;padding:0 4px}
.sim .dp{position:absolute;bottom:0;left:50%;transform:translateX(-50%);background:rgba(10,12,18,.82);color:#fff;font-size:10.5px;font-weight:700;border-radius:5px;padding:0 5px;white-space:nowrap;font-family:var(--f-disp)}
.sim .dp.up{color:#8ef0a7}.sim .dp.down{color:#ff9b9b}
.sim .lv{position:absolute;top:0;left:0;background:rgba(10,12,18,.72);color:#fff;font-size:9.5px;border-radius:0 0 5px 0;padding:0 4px;font-weight:700}
.sim .src{position:absolute;top:0;right:0;background:var(--accent-f,var(--accent));color:#fff;font-size:9.5px;border-radius:0 0 0 5px;padding:0 4px;font-weight:700}
.sim .cst{position:absolute;top:2px;right:2px;min-width:17px;height:17px;border-radius:50%;background:var(--gold);color:#201600;font-size:10.5px;font-weight:800;display:flex;align-items:center;justify-content:center;font-family:var(--f-disp);box-shadow:0 1px 2px rgba(0,0,0,.4)}
.sim .kwb{position:absolute;bottom:15px;left:50%;transform:translateX(-50%);display:flex;gap:2px}
.sim .kwb i{font-style:normal;font-size:8.5px;background:#1f7a3f;color:#fff;border-radius:3px;padding:0 3px;white-space:nowrap}
.sim .slot.can .cd{box-shadow:0 0 0 2px var(--mine),0 0 12px color-mix(in srgb,var(--mine) 60%,transparent)}
.sim .slot.new::before{content:"";position:absolute;inset:-2px;border-radius:8px;animation:simPulse 1s ease-out 2}
@keyframes simPulse{from{box-shadow:0 0 0 0 color-mix(in srgb,var(--gold) 80%,transparent)}to{box-shadow:0 0 0 12px transparent}}
.sim .tm{border:1px solid var(--line);background:var(--surface);border-radius:8px;padding:3px 7px;font-size:11.5px;display:inline-flex;align-items:center;gap:5px;max-width:132px}
.sim .tm img{width:22px;height:30px;border-radius:3px;object-fit:cover}
.sim .tm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sim .tm.sus{opacity:.55}
.sim .tm.can{border-color:var(--mine)}
.sim .raise .cd{--card-w:40px}
.sim .raise.slot{width:56px;height:56px}
.sim .mem{padding:6px 10px;border-block:1px solid var(--line);background:var(--surface);flex:none}
.sim .memb{display:grid;grid-template-columns:repeat(21,1fr);gap:2px}
.sim .memb i{height:16px;border-radius:3px;background:var(--surface-2);font-style:normal;font-size:9px;display:flex;align-items:center;justify-content:center;color:var(--faint);font-family:var(--f-disp)}
.sim .memb i.c{background:color-mix(in srgb,var(--claude) 22%,var(--surface-2))}
.sim .memb i.m{background:color-mix(in srgb,var(--mine) 22%,var(--surface-2))}
.sim .memb i.z{background:var(--line)}
.sim .memb i.on{background:var(--fg);color:var(--bg);font-weight:700;transform:scale(1.12)}
.sim .meml{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:3px}
.sim .meml b{color:var(--fg)}
.sim .feed{font-size:12px;color:var(--muted);padding:4px 12px;min-height:40px;display:flex;flex-direction:column;justify-content:flex-end;flex:none;line-height:1.45}
.sim .feed div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sim .feed div:last-child{color:var(--fg)}
.sim .hand{display:flex;gap:6px;overflow-x:auto;padding:6px 12px 4px;flex:none;scrollbar-width:none;min-height:96px}
.sim .hand::-webkit-scrollbar{display:none}
.sim .hand .slot{height:auto;width:auto}
.sim .hand .cd{--card-w:62px}
.sim .hand .slot.can .cd{transform:translateY(-3px)}
.sim .act{display:flex;gap:8px;align-items:center;padding:8px 12px max(10px,env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--surface);flex:none}
.sim .act .hintx{flex:1;font-size:12.5px;color:var(--muted);line-height:1.35}
.sim .act .hintx b{color:var(--fg)}
.sim .btn{border:1px solid var(--line);background:var(--surface-2);border-radius:11px;padding:10px 13px;font-weight:700;font-size:14px;white-space:nowrap}
.sim .btn.pri{background:var(--accent-f,var(--accent));border-color:var(--accent-f,var(--accent));color:#fff}
.sim .btn.warn{background:var(--claude);border-color:var(--claude);color:#fff}
.sim .btn[disabled]{opacity:.45}
.sim .think{display:flex;gap:8px;align-items:flex-start;padding:8px 12px max(10px,env(safe-area-inset-bottom));border-top:1px solid var(--line);background:color-mix(in srgb,var(--claude) 9%,var(--surface));flex:none;font-size:13px}
.sim .think .av{width:26px;height:26px;border-radius:50%;background:var(--claude);color:#fff;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;flex:none}
.sim .think .tx{flex:1;min-width:0;line-height:1.45}
.sim .think .tx small{display:block;color:var(--muted);font-size:11.5px}
.sim .dots3 i{display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;margin-right:3px;animation:simDot 1s infinite}
.sim .dots3 i:nth-child(2){animation-delay:.15s}.sim .dots3 i:nth-child(3){animation-delay:.3s}
@keyframes simDot{0%,100%{opacity:.25}50%{opacity:1}}
/* 시트 */
.sim .sc{position:fixed;inset:0;background:rgba(8,10,14,.5);display:flex;align-items:flex-end;justify-content:center;z-index:5;animation:simFade .15s}
.sim .sh{display:block;margin:0;font-size:15px;font-weight:400;background:var(--surface);width:100%;max-width:560px;max-height:86vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 16px max(16px,env(safe-area-inset-bottom));box-shadow:var(--shadow);animation:simUp .2s ease-out}
@keyframes simUp{from{transform:translateY(30px);opacity:.6}}
@keyframes simFade{from{opacity:0}}
.sim .sh h3{font-size:16px;margin:0 0 4px}
.sim .sh .sub2{font-size:12.5px;color:var(--muted);margin:0 0 10px}
.sim .ci{display:flex;gap:12px;margin-bottom:10px}
.sim .ci img{width:116px;border-radius:8px;flex:none;align-self:flex-start;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.sim .ci .meta{font-size:12.5px;color:var(--muted);line-height:1.5}
.sim .ci .meta b{color:var(--fg);font-size:15px;display:block}
.sim .eff{font-size:14.5px;line-height:1.65;background:var(--surface-2);border-radius:11px;padding:10px 12px;margin:8px 0;word-break:keep-all;overflow-wrap:anywhere}
:lang(ja) .sim :is(.eff,.help p,.help li,.bub,.rev){word-break:normal}
.sim .eff em{font-style:normal;font-weight:700;font-size:12px;color:var(--muted);display:block;margin-bottom:5px}
.sim .eff p{margin:0}.sim .eff p+p{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}
.sim .eff b{font-weight:700}
.sim .tg{display:inline-block;border:0;border-radius:6px;padding:0 7px;margin:0 4px 2px 0;font-size:12.5px;font-weight:700;line-height:1.75;vertical-align:1px;background:color-mix(in srgb,var(--mine) 15%,var(--surface));color:var(--mine)}
.sim .tg-c{background:color-mix(in srgb,var(--tgc) 15%,var(--surface));color:var(--tgc)}
.sim .tg-s{background:color-mix(in srgb,var(--gold) 22%,var(--surface));color:var(--tgs)}
.sim .tg-m{background:color-mix(in srgb,var(--claude) 15%,var(--surface));color:var(--claude)}
.sim .tg-l{background:var(--line);color:var(--muted)}
.sim .kwc{border:1px solid color-mix(in srgb,var(--fg) 28%,transparent);background:var(--surface);border-radius:6px;padding:0 6px;font-weight:700;font-size:13.5px;line-height:1.6;margin:0 2px}
.sim .kwc::after,.sim .tg::after{content:"?";font-size:9.5px;opacity:.55;margin-left:3px;vertical-align:2px}
.sim .ciimg{border:0;background:none;padding:0;flex:none;align-self:flex-start;position:relative}
.sim .ciimg::after{content:"크게";position:absolute;right:4px;bottom:4px;font-size:10px;font-weight:700;background:rgba(0,0,0,.6);color:#fff;border-radius:5px;padding:0 5px}
.sim .slot,.sim .tm,.sim [data-cno],.sim .hand,.sim .row{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.sim .cd img,.sim .tm img{-webkit-user-drag:none;pointer-events:none}
.sim .zoom{position:fixed;inset:0;z-index:7;background:rgba(6,8,12,.74);display:flex;justify-content:center;overflow:auto;padding:max(14px,env(safe-area-inset-top)) 14px max(20px,env(safe-area-inset-bottom));animation:simFade .15s}
.sim .zin{background:var(--surface);border-radius:18px;width:100%;max-width:440px;padding:14px 16px 16px;position:relative;margin:auto 0;animation:simPop .2s ease-out;box-shadow:var(--shadow)}
.sim .zimg{display:block;width:min(62vw,250px);margin:2px auto 12px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.35)}
.sim .zx{position:absolute;top:10px;right:10px;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:var(--surface-2);display:flex;align-items:center;justify-content:center;padding:0}
.sim .zx svg{width:18px;height:18px}
.sim .zin .ci .meta{font-size:13.5px}
.sim .zin .ci .meta b{font-size:19px;margin-bottom:2px}
.sim .terms{margin-top:12px;font-size:13.5px;line-height:1.55}
.sim .terms h4{font-size:12px;color:var(--muted);margin:0 0 4px;font-weight:700}
.sim .terms div{padding:7px 0;border-top:1px solid var(--line)}
.sim .terms b{margin-right:6px}
.sim .toast{position:fixed;left:50%;top:calc(60px + env(safe-area-inset-top));bottom:auto;transform:translateX(-50%);z-index:8;background:var(--fg);color:var(--bg);font-size:13.5px;line-height:1.5;padding:10px 14px;border-radius:12px;width:max-content;max-width:min(92vw,420px);box-shadow:var(--shadow);animation:simUp .18s}
.sim .toast b{display:block;margin-bottom:1px}
.sim .tb.ic{padding:7px;width:36px;justify-content:center}
.sim .tb.ic svg{width:18px;height:18px}
.sim .tb.off{opacity:.55}
.sim .help h4{font-size:14px;margin:14px 0 4px}
.sim .help p,.sim .help li{font-size:14px;line-height:1.6;margin:0 0 4px;word-break:keep-all}
.sim .help ul{padding-left:18px;margin:0}
.sim .chat{margin-top:14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:12px}
.sim .chh{font-weight:700;font-size:14px;display:flex;align-items:center;gap:8px}
.sim .chh small{font-weight:500;color:var(--muted);font-size:12px}
.sim .msgs{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.sim .msg{display:flex;gap:7px;align-items:flex-start}
.sim .msg.user{justify-content:flex-end}
.sim .msg .av{width:24px;height:24px;border-radius:50%;background:var(--claude);color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none}
.sim .bub{max-width:84%;font-size:14.5px;line-height:1.6;padding:8px 11px;border-radius:14px;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;background:var(--surface-2)}
.sim .msg.user .bub{background:var(--accent-f,var(--accent));color:#fff;border-bottom-right-radius:4px}
.sim .msg.assistant .bub{border-top-left-radius:4px}
.sim .msg.err .bub{color:var(--muted)}
.sim .sugg{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.sim .sugg button{border:1px solid var(--line);background:var(--surface-2);border-radius:999px;padding:7px 11px;font-size:13px;text-align:left}
.sim .chf{display:flex;gap:8px;margin-top:10px;align-items:flex-end}
.sim .chf textarea{flex:1;min-width:0;resize:none;border:1px solid var(--line);border-radius:12px;padding:9px 11px;font:inherit;font-size:16px;line-height:1.4;background:var(--bg);color:var(--fg);max-height:120px}
.sim .chf .btn{padding:10px 14px}
.sim .rvh{display:block;margin-top:6px;font-weight:800}
.sim .acts{display:flex;flex-direction:column;gap:7px;margin-top:10px}
.sim .acts button{border:1px solid var(--line);background:var(--surface-2);border-radius:11px;padding:11px 12px;text-align:left;font-size:14px;font-weight:600;display:flex;gap:8px;align-items:center}
.sim .acts button.pri{background:var(--accent-f,var(--accent));color:#fff;border-color:var(--accent)}
.sim .acts button.ghost{background:none;justify-content:center;color:var(--muted)}
.sim .acts button img{width:30px;height:41px;border-radius:4px;object-fit:cover;flex:none}
.sim .acts button.sel{outline:2px solid var(--accent)}
.sim .why{font-size:12px;color:var(--muted);margin-top:8px}
.sim .srcl{display:flex;gap:5px;flex-wrap:wrap;margin:4px 0}
.sim .srcl span{font-size:11.5px;background:var(--surface-2);border-radius:6px;padding:2px 7px}
.sim .loglist{font-size:12.5px;line-height:1.55;margin:0;padding:0;list-style:none}
.sim .loglist li{padding:2px 0;border-bottom:1px dashed var(--line)}
.sim .loglist li.ts{font-weight:700;color:var(--fg);border:0;padding-top:10px}
.sim .loglist li.c{color:var(--claude)}
.sim .flash{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;z-index:6;pointer-events:none}
.sim .flash div{background:var(--surface);border-radius:16px;padding:12px;box-shadow:var(--shadow);text-align:center;animation:simPop .25s ease-out;max-width:200px}
.sim .flash img{width:140px;border-radius:8px;display:block;margin:0 auto 6px}
.sim .flash b{font-size:13px}
@keyframes simPop{from{transform:scale(.8);opacity:0}}
/* 결과 */
.sim .res{text-align:center;padding:18px 0 8px}
.sim .res .big{font-size:30px;font-weight:800;font-family:var(--f-disp);letter-spacing:-.02em}
.sim .res .big.win{color:var(--good)}.sim .res .big.lose{color:var(--bad)}
.sim .res p{color:var(--muted);margin:4px 0;font-size:14px}
.sim .rev{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-top:14px;font-size:14px;line-height:1.65;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}
.sim .rev .rh{display:flex;align-items:center;gap:8px;font-weight:700;margin-bottom:6px}
.sim .rev .rh .av{width:24px;height:24px;border-radius:50%;background:var(--claude);color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}
.sim .btns{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.sim .btns .btn{width:100%;padding:13px}
@media (min-width:600px){.sim{--card-w:60px;--slot:84px}.sim .hand .cd{--card-w:70px}}
@media (prefers-reduced-motion:reduce){.sim *{animation:none!important;transition:none!important}}
.sim-open{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:14px;padding:12px 14px;font-weight:700;font-size:15px;cursor:pointer;color:var(--fg)}
.sim-open small{display:block;font-weight:500;font-size:12.5px;color:var(--muted)}
.sim-open .ic{width:34px;height:34px;border-radius:10px;background:var(--accent-f,var(--accent));color:#fff;display:flex;align-items:center;justify-content:center;flex:none}
.sim-open .ic svg{width:20px;height:20px}
`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const IC = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    swords: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/><path d="M9.5 6.5L13 3h3v3l-3.5 3.5"/><path d="M5 14l4 4"/><path d="M7 17l-3 3"/><path d="M3 19l2 2"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.5-2.7 4"/><path d="M12 17.3h.01"/></svg>',
    snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>'
  };

  /* ---------- 루트 ---------- */
  const root = document.createElement("div"); root.className = "sim"; root.id = "sim"; root.hidden = true;
  root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "대전 연습");
  document.body.appendChild(root);

  // 진입 버튼(공략집 머리말에 없으면 추가)
  if (!document.querySelector(".sim-open")) {
    const h = document.querySelector("header.top");
    if (h) { const b = document.createElement("button"); b.type = "button"; b.className = "sim-open"; b.dataset.sim = ""; b.innerHTML = `<span class="ic">${IC.swords}</span><span>대전 연습<small>덱 두 개를 골라 Claude와 실제 규칙으로 대전 → 끝나면 복기</small></span>`; h.appendChild(b); }
  }

  let S = { my: store.get("my") || "wargreymon", cl: store.get("cl") || "zephagamon", first: store.get("first") || "rand", tier: store.get("tier") || "quick" };
  let G = null, busy = false, sampleFn = undefined, toolsOK = false, claudeNote = "", ctl = null, lastNew = new Set(), reviewText = "", reviewState = "idle", pushed = false;

  // Claude 연결 확인
  (async () => {
    try {
      if (window.claude && window.claude.use) {
        const s = await window.claude.use("sample");
        sampleFn = s || null;
        if (s) { const lim = await s.limits().catch(() => null); toolsOK = !!(lim && lim.tools); }
      } else sampleFn = null;
    } catch (_) { sampleFn = null; }
    if (!root.hidden && !G) renderSetup();
  })();
  const claudeOn = () => sampleFn && toolsOK && claudeNote !== "off";

  /* ---------- 열기/닫기 ---------- */
  function open(deckId) {
    if (deckId && DECKS.some(d => d.id === deckId)) { S.my = deckId; store.set("my", deckId); }
    if (location.hash !== "#sim") { pushed = true; location.hash = "sim"; return; }
    show();
  }
  function show() { root.hidden = false; document.body.style.overflow = "hidden"; if (G && G.phase !== "over") renderGame(); else if (G && G.phase === "over") renderOver(); else renderSetup(); }
  function hide() { root.hidden = true; document.body.style.overflow = ""; closeZoom(); if (root.querySelector(".sc[data-back]")) closeSheet(); } // 답을 기다리는 선택 창은 남겨 둬야 돌아와서 이어 할 수 있다
  function leave() { const n = layN; layN = 0; if (pushed) { pushed = false; history.go(-1 - n); setTimeout(() => { if (!root.hidden) hide(); }, 350); } else { hide(); const clr = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch (_) { } }; if (n) { window.addEventListener("popstate", clr, { once: true }); history.go(-n); } else clr(); } }
  // 뒤로 가기: 카드 확대(.zoom)와 닫을 수 있는 창(.sc[data-back])마다 방문 기록을 한 칸 쌓아, 뒤로 가기가 맨 위 창부터 하나씩 닫게 한다.
  // 창이 다른 길로 닫히거나 화면이 새로 그려져 사라져도 아래 감시가 기록 칸 수(layN)를 열린 창 수에 맞춘다.
  // 꾹 눌러 연 확대는 손을 뗄 때 쌓는다: 브라우저는 사용자가 누른 순간이 아닌 때 쌓인 칸을 뒤로 가기에서 건너뛴다(사파리·크롬).
  let layHold = false;
  root.addEventListener("pointerdown", e => { layHold = e.pointerType !== "mouse"; }, true);
  for (const ev of ["touchend", "touchcancel", "click"]) root.addEventListener(ev, () => { if (layHold) { layHold = false; laySync(); } }, true);
  let layN = (history.state && history.state.simLay) || 0, layBusy = null;
  const layOpen = () => root.hidden ? 0 : root.querySelectorAll(":scope>.zoom,:scope>.sc[data-back]").length;
  function laySync() {
    if (layBusy || layHold || location.hash !== "#sim" || root.hidden) return;
    const n = layOpen();
    try {
      if (n > layN) while (layN < n) { history.pushState({ simLay: layN + 1 }, "", location.href); layN++; }
      else if (n < layN) { const d = n - layN; layN = n; layBusy = setTimeout(() => { layBusy = null; laySync(); }, 400); history.go(d); }
    } catch (_) { }
  }
  window.addEventListener("popstate", e => {
    const own = !!layBusy; clearTimeout(layBusy); layBusy = null; layN = (e.state && e.state.simLay) || 0;
    if (!own && location.hash === "#sim") while (layOpen() > layN) { if (root.querySelector(".zoom")) closeZoom(); else closeSheet(); }
    laySync();
  });
  new MutationObserver(laySync).observe(root, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("hashchange", () => { if (location.hash === "#sim") show(); else if (!root.hidden) { pushed = false; hide(); } });
  document.addEventListener("click", e => { const b = e.target.closest("[data-sim]"); if (b && !root.contains(b)) { e.preventDefault(); e.stopPropagation(); open(b.dataset.sim); } }, true);
  if (location.hash === "#sim") setTimeout(show, 0);

  /* ---------- 설정 화면 ---------- */
  const deckById = id => DECKS.find(d => d.id === id);
  function deckTile(d, which) {
    const miss = missingCards(d); const on = (which === "my" ? S.my : S.cl) === d.id;
    const n = d.main.reduce((a, c) => a + c[1], 0);
    return `<button type="button" class="dk${on ? " on" : ""}" data-pick="${which}" data-id="${esc(d.id)}" ${miss.length ? "disabled" : ""} style="--sel:var(${which === "my" ? "--mine" : "--claude"})">${img(d.key) ? `<img src="${img(d.key)}" alt="">` : ""}<span><b>${esc(d.name)}</b><small>${esc(d.tier)} 티어${n !== 50 ? ` · 메인 ${n}장` : ""}${miss.length ? " · 카드 데이터 없음" : d.sub ? " · 이전 레시피" : ""}</small></span></button>`;
  }
  // 카드 데이터가 없는 덱이 골라져 있으면(매일 갱신으로 새 카드가 들어온 경우) 바로 시작할 수 있는 덱으로 바꾼다
  function fixPick() {
    const ok = id => { const d = deckById(id); return !!d && !missingCards(d).length; };
    const ready = DECKS.filter(d => ok(d.id));
    if (!ok(S.my) && ready.length) S.my = ready[0].id;
    if (!ok(S.cl) && ready.length) S.cl = (ready.find(d => d.id !== S.my) || ready[0]).id;
  }
  function renderSetup() {
    fixPick();
    const conn = sampleFn === undefined ? `<div class="stat">Claude 연결 확인 중…</div>` : claudeOn() ? `<div class="stat ok">Claude 연결됨. 상대 턴마다 Claude가 직접 수를 고릅니다(첫 사용 때 허용 창이 뜹니다). 게임이 끝나면 Claude가 복기해 줍니다.</div>` : `<div class="stat warn">이 화면에서는 Claude를 부를 수 없어요(Claude 앱·claude.ai에서 열어야 합니다). 지금은 규칙 기반 AI가 대신 두고, 복기도 할 수 없습니다.</div>`;
    root.innerHTML = `<div class="topb"><button type="button" class="tb" data-x="leave">${IC.back}공략집</button><div class="t">대전 연습<small>디지몬 알리시온 · 실제 규칙</small></div><span style="width:72px"></span></div>
<div class="scroll"><div class="wrapx">
<h2 class="h">덱을 고르세요</h2><p class="lead">내 덱과 Claude 덱을 고르면 메모리·육성·진화·블록·시큐리티 규칙대로 대전합니다.</p>
<div class="lab"><i style="background:var(--mine)"></i>내 덱</div><div class="dg">${DECKS.map(d => deckTile(d, "my")).join("")}</div>
<div class="lab"><i style="background:var(--claude)"></i>Claude 덱</div><div class="dg">${DECKS.map(d => deckTile(d, "cl")).join("")}</div>
<div class="lab">선공</div><div class="seg2" data-seg="first">${[["rand", "랜덤"], ["me", "내가 선공"], ["cl", "Claude 선공"]].map(([v, l]) => `<button type="button" data-v="${v}" class="${S.first === v ? "on" : ""}">${l}</button>`).join("")}</div>
<div class="lab">Claude 생각 깊이</div><div class="seg2" data-seg="tier">${[["quick", "빠르게 (턴당 수 초)"], ["default", "신중하게 (턴당 수십 초)"]].map(([v, l]) => `<button type="button" data-v="${v}" class="${S.tier === v ? "on" : ""}">${l}</button>`).join("")}</div>
${conn}
<details class="scope"><summary>구현 범위와 한계</summary><ul>
<li>규칙: Game8 「対戦のルールと流れ」(알리시온)과 디지몬 카드게임 종합 규칙 기준. 메인 50장·디지타마, 멀리건 1회, 시큐리티 5장, 선공 첫 턴 드로우·공격 없음, 메모리 게이지(상대 쪽으로 넘어가면 턴 종료, 패스 시 상대 3), 육성 에어리어(부화·이동), 진화 보너스 드로우, 블로커·재밍·관통·속공·재기동·길동무·진격·딜레이, 시큐리티 체크·시큐리티 효과, 덱 아웃 패배.</li>
<li>카드 효과: 덱 레시피에 쓰이는 카드 352장을 Game8 카드 페이지 원문 기준으로 넣었습니다. 아직 넣지 않은 카드가 있는 덱은 고를 수 없습니다. 카오스몬 계열·페닉스몬은 Game8 표기 오류라 평가문 기준으로 진화 조건을 고쳤고, 카오스몬(BT4-090)의 진화 색은 추정입니다.</li>
<li>단순화: 덱 위 공개 후 나머지 순서는 자동, 같은 타이밍 효과 순서는 자동, 카운터 타이밍(블라스트 진화)은 없습니다. 실제 게임과 결과가 다를 수 있어요.</li>
<li>Claude는 상대 턴마다 행동을 고르고, 블록·효과 대상은 빠른 진행을 위해 규칙 AI가 정합니다. Claude 사용량이 쓰입니다.</li></ul></details>
</div></div>
<div class="go"><button type="button" data-x="start" ${missingCards(deckById(S.my) || { eggs: [], main: [["", "", "x"]] }).length || missingCards(deckById(S.cl) || { eggs: [], main: [["", "", "x"]] }).length ? "disabled" : ""}>대전 시작</button></div>`;
  }

  /* ---------- 카드 그리기 ---------- */
  function cardFace(card, extra = "") { const no = card.no; const u = img(no); return `<span class="cd">${u ? `<img src="${u}" alt="" loading="lazy">` : `<span class="nm" style="background:${colorBg(C(card).colors[0])}">${esc(krName(card))}</span>`}${extra}</span>`; }
  function colorBg(c) { return { red: "#f8d7d7", blue: "#d5e6fb", yellow: "#fbefc4", green: "#d4f0dc", black: "#d9dce1", purple: "#e4dcfb", white: "#f3f3f3" }[c] || "#eee"; }
  function stackHtml(s, can, cls = "") {
    const t = top(s), base = C(t).dp || 0, dp = dpOf(G, s); const k = kwOf(G, s);
    const kws = ["blocker", "jamming", "pierce", "reboot", "retaliation"].filter(x => k[x]).map(x => `<i>${KW[x]}</i>`).join("");
    return `<button type="button" class="slot ${cls}${s.sus ? " sus" : ""}${can ? " can" : ""}${lastNew.has(s.uid) ? " new" : ""}" data-st="${s.uid}" aria-label="${esc(krName(t))} DP ${dp}${s.sus ? " 레스트" : ""}">${cardFace(t, `<span class="lv">Lv${levelOf(s)}</span>${srcs(s).length ? `<span class="src">${srcs(s).length}</span>` : ""}${kws ? `<span class="kwb">${kws}</span>` : ""}<span class="dp${dp > base ? " up" : dp < base ? " down" : ""}">${dp}</span>`)}</button>`;
  }
  function tamerHtml(t, can) { return `<button type="button" class="tm${t.sus ? " sus" : ""}${can ? " can" : ""}" data-st="${t.uid}">${img(t.card.no) ? `<img src="${img(t.card.no)}" alt="">` : ""}<span>${esc(krName(t.card))}</span></button>`; }
  function secPips(n) { let h = ""; for (let i = 0; i < 5; i++) h += `<i class="${i < n ? "" : "x"}"></i>`; if (n > 5) h += `<i></i>`.repeat(Math.min(3, n - 5)); return `<span class="secs" aria-label="시큐리티 ${n}장">${h}<span>${n}</span></span>`; }

  /* ---------- 효과 문장 보기 좋게 + 용어 풀이 ---------- */
  const TAGC = { "등장시": "t", "진화시": "t", "공격시": "t", "소멸시": "t", "내 턴 시작시": "t", "내 턴 종료시": "t", "시큐리티": "s", "시큐리티 어택": "s", "메인": "m", "내 턴": "c", "상대 턴": "c", "서로의 턴": "c", "턴 1회": "l" };
  const GLOSS = {
    "등장시": "패에서 내서 배틀 에어리어에 나왔을 때 한 번 발동해요. 진화로 올라왔을 때는 발동하지 않아요.",
    "진화시": "이 카드로 진화했을 때 한 번 발동해요.",
    "공격시": "이 디지몬이 공격할 때 발동해요.",
    "소멸시": "이 디지몬이 소멸해서 트래시(버린 카드 더미)로 갈 때 발동해요.",
    "내 턴 시작시": "내 턴이 시작될 때 발동해요.",
    "내 턴 종료시": "내 턴이 끝날 때 발동해요.",
    "시큐리티": "이 카드가 시큐리티에서 뒤집혔을 때(상대가 내 시큐리티를 공격했을 때) 공짜로 발동해요.",
    "시큐리티 어택": "공격이 통했을 때 상대 시큐리티를 몇 장 넘기는지예요. 기본 1장이고 +1이면 2장이에요.",
    "메인": "내 메인 단계에 카드를 눌러 직접 쓰는 효과예요.",
    "내 턴": "내 턴 동안 계속 적용돼요.",
    "상대 턴": "상대 턴 동안 계속 적용돼요.",
    "서로의 턴": "내 턴과 상대 턴 모두 계속 적용돼요.",
    "턴 1회": "한 턴에 한 번만 쓸 수 있어요.",
    "블로커": "상대가 공격할 때 이 디지몬을 레스트(가로로 눕힘)해서 대신 막을 수 있어요.",
    "재밍": "상대 시큐리티에서 나온 디지몬과 싸워 져도 소멸하지 않아요.",
    "관통": "공격 중 배틀로 상대 디지몬을 쓰러뜨리면 이어서 시큐리티도 넘겨요.",
    "재기동": "상대 턴에도 다시 세워져서(액티브) 블록할 수 있어요.",
    "길동무": "이 디지몬이 배틀로 소멸하면 싸운 상대 디지몬도 같이 소멸해요.",
    "속공": "나온 턴에도 바로 공격할 수 있어요.",
    "디지버스트": "이 디지몬 밑에 깔린 진화원 카드를 숫자만큼 버리고 쓰는 효과예요.",
    "흡수 진화": "진화할 때 내 다른 디지몬 1체를 레스트하면 진화 코스트가 숫자만큼 줄어요.",
    "진격": "진화한 뒤 메모리가 상대 쪽 1 이상이면, 턴이 끝나기 전에 이 디지몬으로 바로 공격할 수 있어요.",
    "딜레이": "배틀 에어리어에 놓아 둔 이 옵션을 버리고 쓰는 효과예요. 놓은 턴에는 쓸 수 없고 다음 턴부터 쓸 수 있어요.",
    "리커버리": "내 덱 맨 위 카드를 숫자만큼 시큐리티 위에 올려요.",
    "퇴화": "상대 디지몬의 맨 위 카드를 숫자만큼 버려서 레벨을 낮춰요."
  };
  const TERMS = {
    "레스트": "카드를 가로로 눕힌 상태예요. 공격·블록하면 레스트가 되고, 레스트된 디지몬은 상대가 공격할 수 있어요.",
    "액티브": "카드가 세워진 상태예요. 공격하거나 블록할 수 있어요.",
    "소멸": "디지몬을 트래시(버린 카드 더미)로 보내는 거예요.",
    "진화원": "진화할 때 밑에 깔린 카드예요. 진화원 효과는 밑에 깔려 있어도 적용돼요.",
    "메모리": "화면 가운데 숫자 줄이에요. 카드를 쓰면 줄고, 상대 쪽으로 넘어가면 내 턴이 끝나요.",
    "특징": "카드에 적힌 분류(예: 「알리시온」)예요. 효과가 특정 특징만 가리킬 때 써요.",
    "DP": "전투력이에요. 배틀하면 DP가 낮은 쪽이 소멸해요. 같으면 둘 다 소멸해요.",
    "육성": "디지타마를 부화시켜 키우는 칸이에요. 여기 있는 디지몬은 공격받지 않고, 배틀 에어리어로 이동시켜야 싸울 수 있어요."
  };
  const tagKey = t => t.startsWith("시큐리티 어택") ? "시큐리티 어택" : t.trim();
  const kwKey = t => t.replace(/\s*[+\-]?\d+\s*$/, "").trim();
  function inlEff(line) {
    let h = esc(line);
    h = h.replace(/\[([^\]]{1,20})\]/g, (m, t) => { const k = tagKey(t); return `<button type="button" class="tg tg-${TAGC[k] || "c"}" data-g="${k}">${t}</button>`; });
    h = h.replace(/≪([^≫]{1,20})≫/g, (m, t) => `<button type="button" class="kwc" data-g="${kwKey(t)}">${t.trim()}</button>`);
    h = h.replace(/(DP\s?[+\-]?\d{3,5}|코스트\s?[+\-]?\d+|메모리\s?[+\-]?\d+)/g, "<b>$1</b>");
    return h;
  }
  function fmtEff(text) {
    const s = String(text || "");
    if (!s || s === "효과 없음") return `<p>효과 없음 (능력치만 있는 카드)</p>`;
    return s.replace(/([.。)」])\s+(?=\[)|(。)(?=\[)/g, "$1$2\n").split("\n").map(l => `<p>${inlEff(l)}</p>`).join("");
  }
  function termsHtml(card) {
    const d = D(card); const all = [d.k, d.ki].filter(Boolean).join(" ");
    const seen = []; const add = k => { if ((GLOSS[k] || TERMS[k]) && !seen.includes(k)) seen.push(k); };
    for (const m of all.matchAll(/\[([^\]]{1,20})\]/g)) add(tagKey(m[1]));
    for (const m of all.matchAll(/≪([^≫]{1,20})≫/g)) add(kwKey(m[1]));
    for (const t of Object.keys(TERMS)) if (all.includes(t)) add(t);
    if (C(card).type === "digimon") add("DP");
    if (!seen.length) return "";
    return `<div class="terms"><h4>이 카드에 나온 말</h4>${seen.map(k => `<div><b>${esc(k)}</b>${esc(GLOSS[k] || TERMS[k])}</div>`).join("")}</div>`;
  }
  let toastTm = null;
  function toast(title, text) {
    const old = root.querySelector(".toast"); if (old) old.remove(); clearTimeout(toastTm);
    const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
    t.innerHTML = `${title ? `<b>${esc(title)}</b>` : ""}${esc(text)}`; root.appendChild(t);
    t.addEventListener("click", () => t.remove());
    toastTm = setTimeout(() => t.remove(), 4200);
  }

  /* ---------- 크게 보기(꾹 누르기) ---------- */
  function closeZoom() { const z = root.querySelector(".zoom"); if (z) z.remove(); }
  function showZoom(card, st) {
    closeZoom();
    const z = document.createElement("div"); z.className = "zoom";
    z.innerHTML = `<div class="zin" role="dialog" aria-modal="true" aria-label="${esc(krName(card))} 카드 정보"><button type="button" class="zx" data-zclose aria-label="닫기">${IC.x}</button>${img(card.no) ? `<img class="zimg" src="${img(card.no)}" alt="">` : ""}${cardInfo(card, st, true)}${termsHtml(card)}<button type="button" class="btn" data-zclose style="width:100%;margin-top:14px">닫기</button></div>`;
    root.appendChild(z);
    z.addEventListener("click", e => { if (e.target === z || e.target.closest("[data-zclose]")) closeZoom(); });
  }
  function zoomFrom(el) {
    if (!el) return;
    if (el.dataset.hand && G) { const c = G.players[HUMAN].hand.find(q => q.uid === el.dataset.hand); if (c) showZoom(c); return; }
    const sid = el.dataset.st || el.dataset.zst;
    if (sid && G) { const s = X.findStack(G, sid); if (s) { if (s.card) showZoom(s.card); else showZoom(top(s), s); } return; }
    if (el.dataset.cno && C({ no: el.dataset.cno })) showZoom({ no: el.dataset.cno });
  }
  let lp = null, lpFired = false;
  const LP_SEL = "[data-hand],[data-st],[data-cno],[data-zst]";
  root.addEventListener("pointerdown", e => {
    lpFired = false; if (lp) { clearTimeout(lp.tm); lp = null; }
    const t = e.target.closest(LP_SEL); if (!t || e.button > 0) return;
    lp = { x: e.clientX, y: e.clientY, tm: setTimeout(() => { lp = null; lpFired = true; zoomFrom(t); try { navigator.vibrate && navigator.vibrate(12); } catch (_) { } }, 430) };
  });
  root.addEventListener("pointermove", e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.tm); lp = null; } });
  for (const ev of ["pointerup", "pointercancel"]) root.addEventListener(ev, () => { if (lp) { clearTimeout(lp.tm); lp = null; } });
  root.addEventListener("click", e => { if (lpFired) { lpFired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  root.addEventListener("contextmenu", e => { if (e.target.closest(LP_SEL)) e.preventDefault(); });

  /* ---------- 효과음(Web Audio로 직접 합성, 파일 없음) ---------- */
  const SND = { on: store.get("snd") !== false, ac: null, master: null, t: 0, nb: null };
  function actx() {
    try {
      if (!SND.ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; SND.ac = new A(); SND.master = SND.ac.createGain(); SND.master.gain.value = .45; SND.master.connect(SND.ac.destination); }
      if (SND.ac.state === "suspended") SND.ac.resume().catch(() => { });
      return SND.ac;
    } catch (_) { return null; }
  }
  // iOS: 오디오는 touchend/click 같은 '사용자 활성화' 이벤트 안에서 만들고 깨워야 함. 무음 스위치를 무시하도록 재생 세션으로 전환.
  const SILENT_WAV = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";
  function unlockAudio() {
    if (!SND.on) return;
    try { if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; } catch (_) { }
    const ac = actx(); if (!ac) return;
    if (!SND.unlocked) {
      try { const b = ac.createBuffer(1, 1, 22050), src = ac.createBufferSource(); src.buffer = b; src.connect(ac.destination); src.start(0); } catch (_) { }
      try { if (!SND.el) { SND.el = new Audio(SILENT_WAV); SND.el.setAttribute("playsinline", ""); } const pr = SND.el.play(); if (pr && pr.catch) pr.catch(() => { }); } catch (_) { }
      if (ac.state === "running") SND.unlocked = true;
    }
  }
  for (const ev of ["touchend", "click", "keydown"]) document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
  function tone(ac, t, f1, f2, dur, type = "sine", vol = .2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f1, t); if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(SND.master); o.start(t); o.stop(t + dur + .03);
  }
  function noise(ac, t, dur, f1, f2, vol = .2) {
    if (!SND.nb) { const n = ac.sampleRate; SND.nb = ac.createBuffer(1, n, n); const d = SND.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = SND.nb; f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(SND.master); src.start(t); src.stop(t + dur + .03);
  }
  function sfx(name) {
    if (!SND.on || root.hidden) return; const ac = actx(); if (!ac) return;
    if (ac.state !== "running") { if (!SND.resuming) { SND.resuming = true; ac.resume().then(() => { SND.resuming = false; if (ac.state === "running") sfx(name); }).catch(() => { SND.resuming = false; }); } return; }
    const t = Math.max(ac.currentTime + .01, SND.t); SND.t = t + .07;
    switch (name) {
      case "play": tone(ac, t, 520, 780, .12, "triangle", .2); tone(ac, t + .07, 780, 780, .12, "triangle", .14); break;
      case "evo": [523, 659, 784, 1047].forEach((f, i) => tone(ac, t + i * .075, f, f, i === 3 ? .35 : .12, "triangle", .17)); tone(ac, t + .22, 2093, 2093, .3, "sine", .05); SND.t = t + .3; break;
      case "atk": noise(ac, t, .26, 500, 3000, .22); tone(ac, t, 320, 140, .2, "sawtooth", .05); break;
      case "del": tone(ac, t, 170, 45, .34, "sine", .38); noise(ac, t, .18, 900, 150, .18); break;
      case "hit": tone(ac, t, 260, 200, .1, "square", .07); break;
      case "sec": tone(ac, t, 880, 880, .5, "sine", .16); tone(ac, t + .02, 1320, 1320, .42, "sine", .08); break;
      case "block": tone(ac, t, 230, 170, .16, "square", .08); noise(ac, t, .1, 1500, 600, .12); break;
      case "opt": tone(ac, t, 1100, 1700, .16, "sine", .12); tone(ac, t + .06, 1500, 2300, .18, "sine", .08); break;
      case "breed": tone(ac, t, 600, 940, .14, "triangle", .14); break;
      case "draw": tone(ac, t, 1500, 1500, .04, "triangle", .05); break;
      case "my": tone(ac, t, 660, 660, .16, "sine", .14); tone(ac, t + .12, 990, 990, .24, "sine", .14); SND.t = t + .3; break;
      case "cl": tone(ac, t, 440, 440, .14, "sine", .1); tone(ac, t + .11, 330, 330, .2, "sine", .1); SND.t = t + .25; break;
      case "win": [523, 659, 784, 1047, 1319].forEach((f, i) => tone(ac, t + i * .1, f, f, i === 4 ? .7 : .16, "triangle", .18)); SND.t = t + .9; break;
      case "lose": [392, 330, 262].forEach((f, i) => tone(ac, t + i * .2, f, f * .97, .3, "triangle", .15)); SND.t = t + .8; break;
    }
  }
  function sfxLog(e) {
    if (!e) return;
    switch (e.kind) {
      case "play": return sfx("play");
      case "evo": return sfx("evo");
      case "atk": return sfx("atk");
      case "battle": return sfx(/소멸/.test(e.text) ? "del" : "hit");
      case "sec": return sfx("sec");
      case "block": return sfx("block");
      case "opt": return sfx("opt");
      case "breed": return sfx("breed");
      case "turnstart": return sfx(e.p === HUMAN ? "my" : "cl");
      case "eff": if (/소멸/.test(e.text)) return sfx("del"); return;
    }
  }

  /* ---------- Claude에게 물어보기 ---------- */
  let chat = [], chatBusy = false, chatCtl = null;
  const canChat = () => !!sampleFn && claudeNote !== "off";
  function msgsHtml() {
    return chat.map((m, i) => `<div class="msg ${m.role}${m.err ? " err" : ""}">${m.role === "assistant" ? `<span class="av">C</span>` : ""}<div class="bub"${i === chat.length - 1 && m.role === "assistant" ? ` id="lastbub"` : ""}>${m.text ? esc(m.text) : `<span class="dots3"><i></i><i></i><i></i></span>`}</div></div>`).join("");
  }
  function chatHtml() {
    const over = G && G.phase === "over";
    const sugg = over ? ["제가 진 결정적인 이유가 뭐예요?", "제 덱은 초반에 뭘 해야 해요?", "메모리는 어떻게 아껴 써요?", "블로커는 언제 막는 게 좋아요?"]
      : ["지금 뭘 하면 좋을까요?", "메모리가 정확히 뭐예요?", "진화는 어떻게 해요?", "공격은 언제 해야 해요?"];
    return `<div class="chat"><div class="chh"><span class="av" style="width:24px;height:24px;border-radius:50%;background:var(--claude);color:#fff;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center">C</span>Claude에게 물어보기<small>${over ? "이번 판 기록을 보고 답해요" : "지금 판 상황을 보고 답해요"}</small></div><div class="msgs">${msgsHtml()}</div>${chat.length ? "" : `<div class="sugg">${sugg.map(q => `<button type="button" data-sq="${esc(q)}">${esc(q)}</button>`).join("")}</div>`}<form class="chf" data-chat><textarea rows="1" class="chin" placeholder="모르는 걸 편하게 물어보세요" aria-label="Claude에게 질문"></textarea><button type="submit" class="btn pri" ${chatBusy ? "disabled" : ""}>보내기</button></form></div>`;
  }
  function refreshChat() {
    root.querySelectorAll(".chat").forEach(el => {
      const ta = el.querySelector(".chin"), v = ta ? ta.value : "", f = ta && document.activeElement === ta;
      const w = document.createElement("div"); w.innerHTML = chatHtml(); const n = w.firstElementChild; el.replaceWith(n);
      const ta2 = n.querySelector(".chin"); if (ta2) { ta2.value = v; if (f) ta2.focus(); }
      const lb = n.querySelector("#lastbub"); if (lb) lb.scrollIntoView({ block: "nearest" });
    });
  }
  function logLines(limit) {
    let body = G.log.map(e => `[T${e.t}${e.p === null || e.p === undefined ? "" : e.p === HUMAN ? " 사용자" : " Claude"}] ${e.text}`).join("\n");
    if (body.length > limit) body = body.slice(-limit);
    return body;
  }
  function chatContext() {
    const over = G.phase === "over", P = G.players[HUMAN], O = G.players[CL];
    const d = deckById(P.deckId) || {};
    const guide = plain([d.summary, d.early, d.mid, d.late].filter(Boolean).join(" ")).slice(0, 1200);
    const state = over ? `결과: ${G.winner === HUMAN ? "사용자 승리" : G.winner === CL ? "Claude 승리" : "중단"}${G.endReason ? " (" + G.endReason + ")" : ""}`
      : `현재 상태(사용자 시점):\n${AI.describe(G, HUMAN).replace("[나 = Claude ·", "[나 = 사용자 ·").replace("[상대 = 사용자 ·", "[상대 = Claude ·")}`;
    return `당신은 디지몬 알리시온(디지몬 카드게임 모바일판) 코치입니다. 사용자는 이 게임을 거의 처음 해 보는 초보이고, 방금 당신(Claude)과 연습 대전을 ${over ? "마쳤습니다" : "하는 중입니다. 지금은 대전 도중 질문입니다"}.
답변 규칙:
- 한국어 존댓말. 3~6문장으로 짧고 쉽게.
- 어려운 용어는 처음 나올 때 괄호로 쉽게 풀어 쓰기. 예: 레스트(카드를 눕힌 상태).
- 판 이야기를 할 때는 기록의 턴 번호와 카드 이름을 근거로. 기록에 없는 것(상대 패 등)은 모른다고 하거나 추측이라고 밝히기.${over ? "" : "\n- 대전 중이므로 Claude 패나 다음 수는 밝히지 말고, 사용자에게 도움이 되는 일반 조언과 지금 가능한 선택지를 설명."}
- 마크다운 제목·표 쓰지 말기. 목록이 필요하면 짧은 줄로.
${AI.RULES}

사용자 덱: ${P.deckName} / Claude 덱: ${O.deckName}
사용자 덱 운영 요약: ${guide}
${state}
${reviewText && over ? "\n앞서 당신이 쓴 복기:\n" + reviewText + "\n" : ""}
대전 기록:
${logLines(40000)}`;
  }
  async function askClaude(q) {
    q = String(q || "").trim(); if (!q || chatBusy || !G) return;
    if (!canChat()) { toast("", "이 화면에서는 Claude를 부를 수 없어요. Claude 앱에서 열어 주세요."); return; }
    const hist = chat.filter((m, i) => !(m.err || (m.role === "user" && chat[i + 1] && chat[i + 1].err)));
    chat.push({ role: "user", text: q }); const ans = { role: "assistant", text: "" }; chat.push(ans);
    chatBusy = true; refreshChat();
    const ctxText = chatContext();
    const msgs = [...hist, { role: "user", text: q }].map((m, i) => ({ role: m.role, content: i === 0 ? `${ctxText}\n\n사용자 질문: ${m.text}` : m.text }));
    chatCtl = new AbortController();
    try {
      const r = await sampleFn(msgs, { modelTier: "default", cache: false, signal: chatCtl.signal, onText: ({ text }) => { ans.text = text; const b = $("#lastbub", root); if (b) { b.textContent = text; } } });
      ans.text = (r && r.text) || ans.text || "답이 비어 있어요. 다시 물어봐 주세요.";
    } catch (e) {
      ans.err = true; ans.text = (e && e.code) === "rate_limited" ? "Claude 호출 한도에 걸렸어요. 잠시 뒤 다시 물어봐 주세요." : (e && e.code) === "not_granted" ? "Claude 사용이 허용되지 않았어요." : (e && e.code) === "cancelled" ? "질문을 멈췄어요." : "답을 받다가 연결이 끊겼어요. 다시 보내 주세요.";
    }
    chatBusy = false; refreshChat();
  }
  root.addEventListener("submit", e => { const f = e.target.closest("[data-chat]"); if (!f) return; e.preventDefault(); const ta = f.querySelector(".chin"); const v = ta.value; ta.value = ""; askClaude(v); });
  root.addEventListener("input", e => { if (e.target.classList && e.target.classList.contains("chin")) { e.target.style.height = "auto"; e.target.style.height = Math.min(120, e.target.scrollHeight) + "px"; } });

  /* ---------- 도움말 ---------- */
  function showHelp() {
    const sc = openSheet(`<div class="help"><h3>처음이라면 이것만</h3>
<h4>이기는 법</h4><p>상대 시큐리티(노란 칸 5개)를 공격으로 0장까지 줄이고, 그다음 한 번 더 공격이 통하면 이겨요.</p>
<h4>내 턴 순서</h4><ul><li><b>육성 단계</b>: 디지타마 부화, 또는 육성 칸의 디지몬을 싸우는 칸으로 이동, 또는 넘기기.</li><li><b>메인 단계</b>: 카드 내기·진화·공격. 다 했으면 <b>턴 종료</b>.</li></ul>
<h4>메모리 (가운데 숫자 줄)</h4><p>카드를 내면 코스트만큼 표시가 오른쪽(Claude 쪽)으로 움직여요. 실제 게임 화면과 같은 방향이에요. 0을 넘어가면 그 즉시 내 턴이 끝나고, 넘어간 만큼 Claude가 써요. 그래서 큰 카드는 마지막에 쓰는 게 좋아요.</p>
<h4>진화</h4><p>Lv3 위에 같은 색 Lv4처럼 한 단계 높은 카드를 겹쳐요. 새로 내는 것보다 싸고 카드 1장을 더 뽑아요. 진화해도 그 턴에 공격할 수 있어요. 새로 낸 디지몬은 그 턴에 공격 못 해요.</p>
<h4>첫 턴</h4><p>먼저 하는 사람(선공)은 첫 턴에 카드를 뽑지 않고, 공격도 할 수 없어요.</p>
<h4>공격과 배틀</h4><p>세워진(액티브) 디지몬을 눌러 공격해요. 공격하면 눕혀져요(레스트). 상대 시큐리티를 치거나, 눕혀진 상대 디지몬을 칠 수 있어요. 배틀은 DP가 높은 쪽이 이기고 진 쪽은 소멸해요.</p>
<h4>화면 보는 법</h4><ul><li>빛나는 카드 = 지금 쓸 수 있는 카드</li><li>금색 동그라미 = 코스트, 아래 숫자 = DP, 오른쪽 위 파란 숫자 = 밑에 깔린 진화원 수</li><li><b>카드를 꾹 누르면</b> 한국어 설명을 크게 볼 수 있어요. 효과의 색 칩을 누르면 뜻이 나와요.</li></ul></div>
${canChat() ? chatHtml() : ""}<div class="acts"><button type="button" class="ghost" data-close>닫기</button></div>`, closeSheet);
    sc.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet(); });
  }
  function sndBtn() { return `<button type="button" class="tb ic${SND.on ? "" : " off"}" data-x="snd" aria-label="효과음 ${SND.on ? "끄기" : "켜기"}" aria-pressed="${SND.on}">${SND.on ? IC.snd : IC.mute}</button>`; }

  /* ---------- 게임 화면 ---------- */
  function actsBy(p) { return (G && G.cur === p && !busy && G.winner === null) ? legalActions(G, p) : []; }
  function renderGame() {
    if (!G) return;
    const acts = actsBy(HUMAN);
    const canIds = new Set(); for (const a of acts) { if (a.card) canIds.add(a.card.uid); if (a.st && a.type !== "evo") canIds.add(a.st.uid); }
    const Pm = G.players[HUMAN], Pc = G.players[CL];
    const m = memOf(G, HUMAN);
    const zone = (P, mine) => {
      const fieldH = P.field.length ? P.field.map(s => stackHtml(s, mine && canIds.has(s.uid))).join("") : `<span class="empty">배틀 에어리어 비어 있음</span>`;
      const raise = P.raise ? stackHtml(P.raise, mine && canIds.has(P.raise.uid), "raise") : `<span class="slot raise"><span class="empty" style="font-size:10px">육성<br>비어 있음</span></span>`;
      const tam = [...P.tamers, ...P.opts].map(t => tamerHtml(t, mine && canIds.has(t.uid))).join("");
      const who = `<div class="who"><span class="dot" style="background:var(${mine ? "--mine" : "--claude"})"></span><b>${mine ? "나" : "Claude"}</b><span>${esc(P.deckName)}</span>${mine ? "" : `<span class="cnt">패 ${P.hand.length}</span>`}<span class="cnt">덱 ${P.deck.length}</span><button type="button" class="cnt" data-x="trash" data-p="${P.id}">트래시 ${P.trash.length}</button><span class="cnt">타마 ${P.eggs.length}</span>${secPips(P.sec.length)}</div>`;
      const sub = `<div class="sub">${raise}${tam}</div>`;
      const field = `<div class="row field">${fieldH}</div>`;
      return `<div class="zone ${mine ? "me" : "cl"}">${mine ? field + sub + who : who + sub + field}</div>`;
    };
    let memCells = "";
    for (let v = 10; v >= -10; v--) { // 알리시온 실제 화면과 같게: 왼쪽 = 내 쪽, 오른쪽 = 상대(Claude) 쪽. 코스트를 내면 오른쪽으로 이동
      const on = v === m; const cls = v < 0 ? "c" : v > 0 ? "m" : "z";
      memCells += `<i class="${cls}${on ? " on" : ""}">${on || v === 0 || Math.abs(v) === 10 ? Math.abs(v) : ""}</i>`;
    }
    const myTurnNow = G.cur === HUMAN && G.winner === null;
    const phaseTxt = !myTurnNow ? "" : G.phase === "breed" ? "<b>육성 단계</b> · 부화·이동하거나 넘기세요. 카드를 꾹 누르면 설명." : (acts.length > 1 ? `<b>메인 단계</b> · 빛나는 카드를 눌러 행동. 꾹 누르면 설명. 메모리 <b>${m}</b>` : "할 수 있는 행동이 없어요.");
    const breed = myTurnNow && G.phase === "breed";
    const hatch = acts.find(a => a.type === "hatch"), move = acts.find(a => a.type === "move");
    const bottom = myTurnNow ? `<div class="act"><div class="hintx">${phaseTxt}</div>${breed && hatch ? `<button type="button" class="btn pri" data-a="hatch">부화</button>` : ""}${breed && move ? `<button type="button" class="btn pri" data-a="move">이동</button>` : ""}${breed ? `<button type="button" class="btn" data-a="skipbreed">넘기기</button>` : `<button type="button" class="btn warn" data-x="endturn">턴 종료</button>`}</div>`
      : `<div class="think" id="think"><span class="av">C</span><div class="tx" id="thinktx">${G.winner !== null ? "대전 종료" : `Claude 차례<span class="dots3" style="margin-left:6px"><i></i><i></i><i></i></span>`}<small id="thinksub">${esc(claudeNote && claudeNote !== "off" ? claudeNote : "")}</small></div></div>`;
    const feed = G.log.slice(-2).map(e => `<div>${e.p === CL ? "Claude · " : ""}${esc(e.text)}</div>`).join("");
    const keepEls = [...root.children].filter(n => n.matches(".sc,.zoom,.toast"));
    const keepTa = (root.querySelector(".sc .chin") || {}).value, keepFocus = document.activeElement && document.activeElement.classList.contains("chin");
    root.innerHTML = `<div class="topb"><button type="button" class="tb" data-x="quit">${IC.back}나가기</button><div class="t">턴 ${G.turn} · ${G.cur === HUMAN ? "내 차례" : "Claude 차례"}<small>${esc(Pm.deckName)} vs ${esc(Pc.deckName)}</small></div><button type="button" class="tb ic" data-x="help" aria-label="규칙 도움말·질문">${IC.help}</button>${sndBtn()}<button type="button" class="tb ic" data-x="log" aria-label="대전 기록">${IC.list}</button></div>
<div class="board">${zone(Pc, false)}<div class="mem" aria-label="메모리 ${m}"><div class="memb">${memCells}</div><div class="meml"><span>← 내 쪽</span><span>내 메모리 <b>${m}</b></span><span>Claude 쪽 →</span></div></div>${zone(Pm, true)}<div class="feed" aria-live="polite">${feed}</div>
<div class="hand" aria-label="내 패 ${Pm.hand.length}장">${Pm.hand.map(c => `<button type="button" class="slot${canIds.has(c.uid) ? " can" : ""}" data-hand="${c.uid}" aria-label="${esc(krName(c))}">${cardFace(c, C(c).type === "digimon" ? `<span class="lv">Lv${C(c).lv}</span><span class="cst" title="등장 코스트">${C(c).cost}</span>` : (C(c).cost != null ? `<span class="cst" title="코스트">${C(c).cost}</span>` : ""))}</button>`).join("") || `<span class="empty">패 없음</span>`}</div>${bottom}</div>`;
    for (const n of keepEls) root.appendChild(n);
    if (keepFocus) { const ta = root.querySelector(".sc .chin"); if (ta) { if (keepTa !== undefined) ta.value = keepTa; ta.focus(); } }
    lastNew.clear();
  }

  /* ---------- 시트 ---------- */
  let sheetResolve = null;
  function openSheet(html, onClose) { closeSheet(); const sc = document.createElement("div"); sc.className = "sc"; if (onClose) sc.dataset.back = ""; sc.innerHTML = `<div class="sh" role="dialog" aria-modal="true">${html}</div>`; root.appendChild(sc); sc.addEventListener("click", e => { if (e.target === sc && onClose) onClose(); }); return sc; }
  function closeSheet() { const s = root.querySelector(".sc"); if (s) s.remove(); }
  function cardInfo(card, st, big) {
    const c = C(card), d = D(card);
    const typ = { digimon: "디지몬", tamer: "테이머", option: "옵션", egg: "디지타마" }[c.type];
    const evo = c.evo && c.evo.length ? `진화: ${c.evo.map(e => `${X.COLOR_KR[e.color]} Lv${e.lv}에서 ${e.cost}`).join(" / ")}` : "";
    const meta = [`${c.colors.map(x => X.COLOR_KR[x]).join("·")} ${typ}${c.lv ? " · Lv" + c.lv : ""}`, c.dp ? `DP ${st ? dpOf(G, st) + (dpOf(G, st) !== c.dp ? ` (기본 ${c.dp})` : "") : c.dp}` : "", c.cost !== undefined ? `${c.type === "option" ? "사용" : "등장"} 코스트 ${c.cost}` : "", evo].filter(Boolean).map(esc).join("<br>");
    let h = `<div class="ci">${!big && img(card.no) ? `<button type="button" class="ciimg" data-tapzoom ${st && st.uid ? `data-zst="${st.uid}"` : `data-cno="${esc(card.no)}"`} aria-label="카드 크게 보기"><img src="${img(card.no)}" alt=""></button>` : ""}<div class="meta"><b>${esc(krName(card))}</b>${esc(card.no.startsWith("TOKEN") ? "" : card.no)}<br>${meta}</div></div>`;
    if (d.k) h += `<div class="eff"><em>효과</em>${fmtEff(d.k)}</div>`;
    if (d.ki) h += `<div class="eff"><em>진화원 효과 · 이 카드가 밑에 깔려 있을 때</em>${fmtEff(d.ki)}</div>`;
    if (st && st.cards) {
      const ss = srcs(st); if (ss.length) h += `<div class="why">진화원 ${ss.length}장</div><div class="srcl">${ss.map(x => `<span data-cno="${esc(x.no)}">${esc(krName(x))}</span>`).join("")}</div>`;
      const k = kwOf(G, st); const kw = Object.keys(k).filter(x => k[x] && KW[x]).map(x => KW[x]); if (kw.length) h += `<div class="why">지금 가진 키워드: ${esc([...new Set(kw)].join(", "))} · 시큐리티 체크 ${saOf(G, st)}장</div>`;
      if (st.owner === HUMAN && G.cur === HUMAN) {
        const inRaise = st === G.players[HUMAN].raise;
        const why = inRaise ? "육성 에어리어의 디지몬은 공격할 수 없어요. 다음 턴 육성 단계에 이동시키세요."
          : G.turn === 1 ? "선공 첫 턴에는 공격할 수 없어요(알리시온 규칙)."
          : st.sus ? "레스트(눕힌) 상태라 이번 턴엔 공격할 수 없어요."
          : (st.entered === G.turn && !k.rush) ? "이번 턴에 새로 나와서 공격할 수 없어요. 진화로 올라온 건 공격할 수 있어요."
          : !X.canAttack(G, st) ? "카드 효과 때문에 지금은 공격할 수 없어요."
          : "";
        if (why) h += `<div class="why">${why}</div>`;
      }
    }
    return h;
  }
  function showCardSheet({ card, st, acts }) {
    const btns = (acts || []).map((a, i) => `<button type="button" class="${a.type === "atk" || a.type === "play" || a.type === "evo" || a.type === "opt" || a.type === "delay" ? "pri" : ""}" data-ai="${i}">${esc(a.label)}</button>`).join("");
    const sc = openSheet(`${cardInfo(card, st)}<div class="acts">${btns}<button type="button" class="ghost" data-close>닫기</button></div>`, closeSheet);
    sc.addEventListener("click", async e => { if (e.target.closest("[data-close]")) { closeSheet(); return; } const b = e.target.closest("[data-ai]"); if (!b) return; const a = acts[+b.dataset.ai]; closeSheet(); await humanAct(a); });
  }
  function showLog() {
    const items = G.log.map(e => e.kind === "turnstart" ? `<li class="ts">${esc(e.text.replace(/─/g, "").trim())}</li>` : `<li class="${e.p === CL ? "c" : ""}">${esc(e.text)}</li>`).join("");
    const sc = openSheet(`<h3>대전 기록</h3><p class="sub2">주황 글씨가 Claude 쪽 기록입니다.</p><ul class="loglist">${items}</ul><div class="acts"><button type="button" class="ghost" data-close>닫기</button></div>`, closeSheet);
    sc.querySelector(".sh").scrollTop = 1e6;
    sc.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet(); });
  }
  function showTrash(p) {
    const P = G.players[p];
    const sc = openSheet(`<h3>${p === HUMAN ? "내" : "Claude"} 트래시 ${P.trash.length}장</h3><div class="srcl">${P.trash.map(c => `<span data-cno="${esc(c.no)}">${esc(krName(c))}</span>`).join("") || "비어 있음"}</div><p class="sub2" style="margin-top:8px">이름을 누르면 카드 설명을 볼 수 있어요.</div><div class="acts"><button type="button" class="ghost" data-close>닫기</button></div>`, closeSheet);
    sc.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet(); });
  }
  // 엔진 → 사람 선택 요청
  function uiChoose(p, o) {
    return new Promise(res => {
      const multi = !!o.multi, picked = new Set();
      const rows = o.items.map((it, i) => `<button type="button" data-i="${i}"${it.card ? ` data-cno="${esc(it.card.no)}"` : ""}>${it.card && img(it.card.no) ? `<img src="${img(it.card.no)}" alt="">` : ""}<span>${esc(it.label)}</span></button>`).join("");
      const sc = openSheet(`<h3>${esc(o.title)}</h3><p class="sub2">카드를 꾹 누르면 설명을 볼 수 있어요.</p>${multi ? `<p class="sub2">${o.min ? `${o.min}장을 고르세요` : `최대 ${o.max ?? o.items.length}개까지 고를 수 있어요`}</p>` : ""}<div class="acts">${rows}${multi ? `<button type="button" class="pri" data-ok>선택 완료</button>` : ""}${o.optional || (multi && !o.min) ? `<button type="button" class="ghost" data-none>${multi ? "고르지 않기" : "사용 안 함"}</button>` : ""}</div>`);
      sc.addEventListener("click", e => {
        const b = e.target.closest("[data-i]");
        if (b) { const it = o.items[+b.dataset.i]; if (!multi) { closeSheet(); res(it.val); return; } if (picked.has(it)) picked.delete(it); else if (picked.size < (o.max ?? 99)) picked.add(it); b.classList.toggle("sel", picked.has(it)); return; }
        if (e.target.closest("[data-ok]")) { if (o.min && picked.size !== o.min) return; closeSheet(); res([...picked].map(i => i.val)); return; }
        if (e.target.closest("[data-none]")) { closeSheet(); res(multi ? [] : null); }
      });
    });
  }
  function uiConfirm(p, text) {
    return new Promise(res => { const sc = openSheet(`<h3>${esc(text)}</h3><div class="acts"><button type="button" class="pri" data-y>예</button><button type="button" data-n>아니요</button></div>`); sc.addEventListener("click", e => { if (e.target.closest("[data-y]")) { closeSheet(); res(true); } else if (e.target.closest("[data-n]")) { closeSheet(); res(false); } }); });
  }
  function uiBlock(o, atk, target, blockers) {
    renderGame();
    const t = target === "player" ? "내 시큐리티" : `${krName(top(target))}(DP ${dpOf(G, target)})`;
    return uiChoose(o, { title: `Claude의 ${krName(top(atk))}(DP ${dpOf(G, atk)})가 ${t}를 공격합니다. 블록할까요?`, optional: true, items: blockers.map(b => ({ label: `${krName(top(b))} DP ${dpOf(G, b)}로 블록`, val: b, card: top(b) })) });
  }
  async function uiFlash({ kind, card, p }) {
    if (root.hidden) return;
    const cap = kind === "sec" ? `${p === HUMAN ? "Claude" : "내"} 시큐리티: ${krName(card)}` : `${p === HUMAN ? "내" : "Claude"} 블록: ${krName(card)}`;
    renderGame();
    const f = document.createElement("div"); f.className = "flash"; f.innerHTML = `<div>${img(card.no) ? `<img src="${img(card.no)}" alt="">` : ""}<b>${esc(cap)}</b></div>`; root.appendChild(f);
    await sleep(kind === "sec" ? 1100 : 800); f.remove();
  }
  const UI = { choose: uiChoose, confirm: uiConfirm, chooseBlock: uiBlock, flash: uiFlash, onLog: sfxLog };

  /* ---------- 진행 ---------- */
  async function startGame() {
    const a = deckById(S.my), b = deckById(S.cl); if (!a || !b) return;
    store.set("my", S.my); store.set("cl", S.cl); store.set("first", S.first); store.set("tier", S.tier);
    const first = S.first === "me" ? HUMAN : S.first === "cl" ? CL : (Math.random() < .5 ? HUMAN : CL);
    if (chatCtl) chatCtl.abort(); chat = []; chatBusy = false;
    G = newGame(a, b, { aiSide: CL, first }); G.ui = UI; reviewText = ""; reviewState = "idle"; claudeNote = claudeNote === "off" ? "off" : "";
    // 멀리건
    renderGame();
    const h = G.players[HUMAN].hand;
    const keep = await new Promise(res => { const sc = openSheet(`<h3>첫 패 5장 · ${first === HUMAN ? "내가 선공" : "Claude가 선공"}</h3><p class="sub2">Lv3 디지몬이 없으면 다시 뽑는 걸 권해요. 멀리건은 한 번만 됩니다. 카드를 누르면 설명이 나와요.</p><div class="acts">${h.map(c => `<button type="button" data-cno="${esc(c.no)}" data-tapzoom>${img(c.no) ? `<img src="${img(c.no)}" alt="">` : ""}<span>${esc(krName(c))} ${C(c).lv ? "Lv" + C(c).lv : ""}</span></button>`).join("")}<button type="button" class="pri" data-y>이대로 시작</button><button type="button" data-n>멀리건(5장 다시 뽑기)</button></div>`); sc.addEventListener("click", e => { if (e.target.closest("[data-y]")) { closeSheet(); res(true); } else if (e.target.closest("[data-n]")) { closeSheet(); res(false); } }); });
    if (!keep) mulligan(G, HUMAN);
    if (AI.wantsMulligan(G, CL)) { mulligan(G, CL); X.log(G, "Claude 멀리건", "turn", CL); }
    setupSecurity(G);
    if (!store.get("tipLP")) { store.set("tipLP", 1); toast("팁", "카드를 꾹 누르면 한국어 설명을 크게 볼 수 있어요. 오른쪽 위 ? 버튼에 규칙 요약이 있어요."); }
    await nextTurn(first);
  }
  async function nextTurn(p) {
    if (G.winner !== null) return gameOver();
    busy = true; await startTurn(G, p); busy = false;
    if (G.winner !== null) return gameOver();
    if (p === CL) { renderGame(); await claudeTurn(); return afterAction(); }
    renderGame();
  }
  async function humanAct(a) {
    if (busy || !G || G.cur !== HUMAN) return;
    busy = true; renderGame();
    const before = new Set(G.players.flatMap(P => P.field.map(s => s.uid)));
    try { await doAction(G, HUMAN, a); } catch (e) { console.error(e); X.log(G, "오류로 행동을 끝까지 처리하지 못했습니다: " + (e && e.message), "err", HUMAN); }
    for (const P of G.players) for (const s of P.field) if (!before.has(s.uid)) lastNew.add(s.uid);
    busy = false;
    await afterAction();
  }
  async function afterAction() {
    if (G.winner !== null) return gameOver();
    if (G.cur === HUMAN && (G.phase === "main" || G.phase === "breed")) { renderGame(); return; }
    // 턴이 넘어감
    await nextTurn(G.cur === HUMAN && G.phase === "between" ? CL : (G.cur === CL ? HUMAN : CL));
  }
  function setThink(text, sub) { const t = $("#thinktx", root); if (!t) return; if (text !== undefined) t.innerHTML = text; const s = $("#thinksub", root); if (s && sub !== undefined) s.textContent = sub; }

  async function claudeTurn() {
    const step = async () => { renderGame(); await sleep(450); };
    const guide = (() => { const d = deckById(G.players[CL].deckId) || {}; return plain([d.summary, d.early, d.mid, d.late, d.win, d.keep].filter(Boolean).join(" ")).slice(0, 1400); })();
    if (!claudeOn()) { busy = true; await AI.heuristicTurn(G, CL, step); busy = false; return; }
    busy = true; ctl = new AbortController();
    let lastLog = G.log.length, said = "";
    const tool = {
      name: "act",
      description: "Claude(나)의 행동을 실행합니다. id는 가능한 행동 목록의 id 그대로. ids 배열로 여러 개를 순서대로 실행할 수도 있습니다. target은 효과 대상 카드 id(선택). 결과로 일어난 일, 새 상태, 새 행동 목록, 또는 턴 종료 여부를 돌려줍니다.",
      inputSchema: { type: "object", properties: { id: { type: "string" }, ids: { type: "array", items: { type: "string" } }, target: { type: "string" } } },
      async execute(input, ctx2) {
        if (ctx2 && ctx2.signal && ctx2.signal.aborted) throw new Error("중단됨");
        if (G.cur !== CL || G.winner !== null || !(G.phase === "breed" || G.phase === "main")) return "이미 턴이 끝났습니다. 더 호출하지 말고 한 문장 요약만 쓰세요.";
        const ids = Array.isArray(input.ids) && input.ids.length ? input.ids.map(String) : [String(input.id || "")];
        const done = [];
        for (const id of ids) {
          if (G.cur !== CL || G.winner !== null || !(G.phase === "breed" || G.phase === "main")) break;
          const a = legalActions(G, CL).find(x => x.id === id);
          if (!a) { if (!done.length) throw new Error(`'${id}'는 지금 할 수 없는 행동입니다. 현재 가능한 행동:\n${AI.actionList(G, CL)}`); break; }
          setThink(`Claude: ${esc(a.label)}`, said);
          await doAction(G, CL, a, input.target ? String(input.target) : null);
          done.push(id); await step();
        }
        const news = G.log.slice(lastLog).map(e => e.text); lastLog = G.log.length;
        if (G.winner !== null) return `실행: ${done.join(", ")}\n일어난 일:\n${news.join("\n")}\n게임이 끝났습니다(${G.winner === CL ? "당신 승리" : "당신 패배"}). 한 문장 요약만 쓰세요.`;
        if (G.cur !== CL || G.phase === "between") return `실행: ${done.join(", ")}\n일어난 일:\n${news.join("\n")}\n턴 종료. 더 호출하지 말고 이번 턴 의도를 한 문장으로만 쓰세요.`;
        return `실행: ${done.join(", ")}\n일어난 일:\n${news.join("\n")}\n\n새 상태:\n${AI.describe(G, CL)}\n\n가능한 행동:\n${AI.actionList(G, CL)}`;
      }
    };
    setThink(`Claude가 생각 중<span class="dots3" style="margin-left:6px"><i></i><i></i><i></i></span>`, "");
    try {
      const r = await sampleFn(AI.turnPrompt(G, CL, guide), { tools: [tool], modelTier: S.tier, signal: ctl.signal, onText: ({ text }) => { said = text.trim().split("\n").filter(Boolean).pop() || ""; setThink(undefined, said); } });
      const line = (r.text || "").trim().split("\n").filter(Boolean).pop();
      if (line) X.log(G, `Claude: “${line.slice(0, 80)}”`, "say", CL);
      claudeNote = "";
    } catch (e) {
      const code = e && e.code;
      if (code === "not_granted" || code === "sampling_disabled" || code === "capability_disabled" || code === "not_declared" || code === "tools_unavailable") { claudeNote = "off"; X.log(G, "Claude 사용이 허용되지 않아 이번 판은 규칙 AI가 대신 둡니다.", "say", CL); }
      else if (code === "cancelled") { busy = false; return; }
      else if (code === "rate_limited") { claudeNote = "Claude 호출 한도에 걸려 이번 턴은 규칙 AI가 마무리했어요."; X.log(G, claudeNote, "say", CL); }
      else { claudeNote = "Claude 응답이 끊겨 이번 턴은 규칙 AI가 마무리했어요."; X.log(G, claudeNote, "say", CL); }
    }
    // Claude가 턴을 다 끝내지 못했으면 규칙 AI가 마무리
    if (G.winner === null && G.cur === CL && (G.phase === "breed" || G.phase === "main")) { if (!claudeNote) X.log(G, "남은 행동은 규칙 AI가 마무리", "say", CL); await AI.heuristicTurn(G, CL, step); }
    busy = false;
  }

  /* ---------- 결과·복기 ---------- */
  function gameOver() {
    G.phase = "over"; busy = false; closeZoom(); sfx(G.winner === HUMAN ? "win" : "lose"); renderOver();
    if (claudeOn() && reviewState === "idle") runReview();
  }
  function renderOver() {
    const win = G.winner === HUMAN, P = G.players[HUMAN], O = G.players[CL];
    const rv = reviewState === "idle" && !claudeOn() ? `<div class="rev">이 화면에서는 Claude를 부를 수 없어 복기를 만들지 못했어요. Claude 앱이나 claude.ai에서 공략집을 열면 게임이 끝날 때 Claude가 복기해 줍니다.</div>`
      : `<div class="rev"><div class="rh"><span class="av">C</span>Claude 복기${reviewState === "run" ? `<span class="dots3" style="margin-left:4px"><i></i><i></i><i></i></span>` : ""}</div><div id="revtx">${reviewText ? fmtReview(reviewText) : esc(reviewState === "run" ? "기록을 읽고 있어요. 30초~1분 걸릴 수 있어요." : "")}</div>${reviewState === "err" ? `<button type="button" class="btn" data-x="review" style="margin-top:8px">다시 요청</button>` : ""}</div>`;
    const keepQ = (root.querySelector(".chat .chin") || {}).value || "";
    const chatBox = canChat() && reviewState !== "run" ? chatHtml() : "";
    root.innerHTML = `<div class="topb"><button type="button" class="tb" data-x="leave">${IC.back}공략집</button><div class="t">대전 결과</div><button type="button" class="tb" data-x="log">${IC.list}기록</button></div>
<div class="scroll"><div class="wrapx"><div class="res"><div class="big ${win ? "win" : "lose"}">${win ? "승리" : "패배"}</div><p>${esc(G.endReason)}</p><p>${G.turn}턴 · 내 시큐리티 ${P.sec.length}장 · Claude 시큐리티 ${O.sec.length}장</p><p>${esc(P.deckName)} vs ${esc(O.deckName)}</p></div>${rv}${chatBox}
<div class="btns"><button type="button" class="btn pri" data-x="again">같은 덱으로 다시</button><button type="button" class="btn" data-x="setup">덱 다시 고르기</button><button type="button" class="btn" data-x="leave">공략집으로</button></div></div></div>`;
    if (keepQ) { const ta = root.querySelector(".chat .chin"); if (ta) ta.value = keepQ; }
  }
  function fmtReview(t) { return esc(t).replace(/^■[ \t]*(.*)(\n|$)/gm, '<b class="rvh">$1</b>'); }
  async function runReview() {
    reviewState = "run"; reviewText = ""; renderOver();
    const d = deckById(G.players[HUMAN].deckId) || {};
    const guide = plain([d.summary, d.early, d.mid, d.late, (d.mistakes || []).join(" ")].filter(Boolean).join(" ")).slice(0, 1500);
    try {
      const r = await sampleFn(AI.reviewPrompt(G, HUMAN, guide), { modelTier: "default", cache: false, onText: ({ text }) => { reviewText = text; const t = $("#revtx", root); if (t) t.innerHTML = fmtReview(text); } });
      reviewText = r.text; reviewState = "done";
    } catch (e) {
      reviewState = "err"; reviewText = (e && e.text) || ({ not_granted: "Claude 사용을 허용하지 않아 복기를 못 했어요.", rate_limited: "Claude 호출 한도에 걸렸어요. 잠시 뒤 다시 요청해 주세요." }[e && e.code] || "복기를 받는 중 연결이 끊겼어요.");
    }
    if (G && G.phase === "over" && !root.hidden) renderOver();
  }

  /* ---------- 클릭 ---------- */
  root.addEventListener("click", async e => {
    const g = e.target.closest("[data-g]"); if (g) { e.preventDefault(); const k = g.dataset.g; toast(k, GLOSS[k] || TERMS[k] || "설명을 준비하지 못한 용어예요."); return; }
    const sq = e.target.closest("[data-sq]"); if (sq) { askClaude(sq.dataset.sq); return; }
    const tz = e.target.closest("[data-tapzoom]"); if (tz) { zoomFrom(tz); return; }
    const sp = e.target.closest(".srcl [data-cno]"); if (sp) { zoomFrom(sp); return; }
    const x = e.target.closest("[data-x]");
    const pick = e.target.closest("[data-pick]");
    if (pick && !pick.disabled) { if (pick.dataset.pick === "my") S.my = pick.dataset.id; else S.cl = pick.dataset.id; renderSetup(); return; }
    const seg = e.target.closest("[data-seg] button"); if (seg) { S[seg.parentElement.dataset.seg] = seg.dataset.v; renderSetup(); return; }
    if (x) {
      const k = x.dataset.x;
      if (k === "leave") { if (ctl) ctl.abort(); leave(); return; }
      if (k === "start" || k === "again") { await startGame(); return; }
      if (k === "setup") { G = null; renderSetup(); return; }
      if (k === "log") { showLog(); return; }
      if (k === "help") { showHelp(); return; }
      if (k === "snd") { SND.on = !SND.on; store.set("snd", SND.on); if (SND.on) { actx(); setTimeout(() => sfx("play"), 60); } x.outerHTML = sndBtn(); return; }
      if (k === "trash") { showTrash(+x.dataset.p); return; }
      if (k === "review") { runReview(); return; }
      if (k === "quit") {
        const sc = openSheet(`<h3>대전을 그만둘까요?</h3><p class="sub2">그만두면 이 판은 기록되지 않아요. 공략집으로만 나가면 이어서 할 수 있어요.</p><div class="acts"><button type="button" data-q="hide">공략집 보기 (이어하기 가능)</button><button type="button" data-q="stop">그만두고 덱 다시 고르기</button><button type="button" class="ghost" data-close>계속하기</button></div>`, closeSheet);
        sc.addEventListener("click", ev => { const q = ev.target.closest("[data-q]"); if (ev.target.closest("[data-close]")) closeSheet(); if (!q) return; closeSheet(); if (q.dataset.q === "hide") leave(); else { if (ctl) ctl.abort(); G = null; busy = false; renderSetup(); } });
        return;
      }
      if (k === "endturn") {
        const left = legalActions(G, HUMAN).filter(a => a.type !== "end" && a.type !== "skipbreed");
        const m = memOf(G, HUMAN);
        if (m > 0 && left.length) { const ok = await uiConfirm(HUMAN, `메모리 ${m}이 남았어요. 턴을 끝내면 Claude가 메모리 3에서 시작합니다. 끝낼까요?`); if (!ok) return; }
        await humanAct({ type: "end" }); return;
      }
    }
    if (!G || G.phase === "over") return;
    const ab = e.target.closest("[data-a]"); if (ab) { const a = legalActions(G, HUMAN).find(q => q.type === ab.dataset.a); if (a) await humanAct(a); return; }
    const hb = e.target.closest("[data-hand]");
    if (hb) { const c = G.players[HUMAN].hand.find(q => q.uid === hb.dataset.hand); if (!c) return; const acts = actsBy(HUMAN).filter(a => a.card === c); showCardSheet({ card: c, acts }); if (!acts.length && G.cur === HUMAN) { const sh = root.querySelector(".sh .acts"); if (sh) sh.insertAdjacentHTML("afterbegin", `<p class="why">${esc(whyNot(c))}</p>`); } return; }
    const sb = e.target.closest("[data-st]");
    if (sb) {
      const s = X.findStack(G, sb.dataset.st); if (!s) return;
      const mine = s.owner === HUMAN;
      const acts = mine ? actsBy(HUMAN).filter(a => a.st === s && a.type !== "evo") : [];
      if (s.card) showCardSheet({ card: s.card, acts }); else showCardSheet({ card: top(s), st: s, acts });
    }
  });
  function whyNot(c) {
    const cc = C(c);
    if (G.cur !== HUMAN) return "지금은 Claude 차례예요.";
    if (cc.type === "option" && !X.optionColorOK(G, HUMAN, c)) return "옵션은 같은 색 디지몬이나 테이머가 내 필드(육성 포함)에 있어야 쓸 수 있어요.";
    if (cc.type === "option" && !D(c).use) return "이 옵션은 [메인] 효과가 없어요.";
    if (cc.type === "egg") return "디지타마는 패에서 쓸 수 없어요.";
    return "진화할 수 있는 디지몬(레벨·색이 맞는)이 없어요. 등장은 언제든 가능하지만 메모리가 상대에게 넘어갈 수 있어요.";
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !root.hidden) { if (root.querySelector(".zoom")) closeZoom(); else if (root.querySelector(".sc[data-back]")) closeSheet(); } });
})();
