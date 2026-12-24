// 대전 연습을 화면에서 끝까지 눌러 보는 시험: 덱마다 한 판씩 '나'로 두며, 빛나는 카드와 선택 창을 아무거나 누른다.
// 쓰는 법: 저장소 맨 위에서 python3 -m http.server 8100 을 켜 두고  L=ko.html W=390 node src/qa/simplay.js
//   L=index.html|en.html|ko.html  W=폭  N=덱마다 판 수(1)  D=덱 id 쉼표  SHOT=1 이면 진격·딜레이·놓아 둔 옵션 화면을 /tmp/alysion-qa/sim 에 저장
// 확인: 모든 덱을 고를 수 있는가, 끝까지 가는가, 콘솔 오류, 다른 언어·undefined 가 섞인 글, 가로 넘침
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://localhost:' + (process.env.PORT || 8100) + '/';
const L = process.env.L || 'ko.html', W = +(process.env.W || 390), H = W > 700 ? 900 : 844, N = +(process.env.N || 1);
const OUT = '/tmp/alysion-qa/sim';
fs.mkdirSync(OUT, { recursive: true });

// 페이지 안에서 한 판을 두는 로봇
async function robot({ my, cl, ko, ja }) {
  const R = document.querySelector('.sim'), $ = s => R.querySelector(s), $$ = s => [...R.querySelectorAll(s)];
  const wait = () => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); });
  const rnd = a => a[Math.floor(Math.random() * a.length)], bad = new Set(), T0 = performance.now();
  let clicks = 0, opt = 0;
  const look = () => {
    for (const e of $$('.sc .sh,.feed,.act,.topb')) for (const l of (e.innerText || '').split('\n'))
      if ((!ko && /[가-힣]/.test(l)) || (!ja && /[ぁ-ん]/.test(l)) || /undefined|NaN|\[object/.test(l)) bad.add(l.slice(0, 160));
    for (const s of $$('.sc .sh,.board')) if (s.scrollWidth > s.clientWidth + 1) bad.add(`넘침 ${s.className} ${s.scrollWidth}>${s.clientWidth} ${(s.innerText || '').slice(0, 60)}`);
  };
  if (!$('[data-pick]')) $('[data-x="setup"]').click();
  $(`[data-pick="my"][data-id="${my}"]`).click();
  $(`[data-pick="cl"][data-id="${cl}"]`).click();
  $('[data-x="start"]').click();
  while (performance.now() - T0 < 40000) {
    await wait();
    if ($('[data-x="again"]')) { look(); return { ok: 1, clicks, bad: [...bad] }; }
    const z = $('.zoom [data-zclose]');
    if (z) z.click();
    const sc = $('.sc');
    let t = null;
    if (sc) {
      look();
      const h = (sc.querySelector('h3') || {}).innerText || '';
      if (/^(진격|Blitz|進撃):/.test(h)) await window.qaShot('blitz');
      if (/≪(딜레이|Delay|ディレイ)≫ \(/.test(sc.innerText)) await window.qaShot('delay');
      const ok = sc.querySelector('[data-ok]');
      if (ok) {
        for (const x of sc.querySelectorAll('[data-i]')) x.click();
        ok.click(); clicks++; continue;
      }
      const bs = [...sc.querySelectorAll('.acts button')], main = bs.filter(x => !x.matches('.ghost,[data-n]'));
      t = main.length && Math.random() < 0.85 ? rnd(main) : rnd(bs);
    } else {
      const can = $$('[data-hand].can,[data-st].can'), a = $$('[data-a]'), end = $('[data-x="endturn"]');
      if ($('.tm img[src*="cards/P-0"]') && !opt) { opt = 1; await window.qaShot('placed'); }
      t = a.length ? rnd(a) : can.length && Math.random() < 0.9 ? rnd(can) : end;
      if (t) look();
    }
    if (t) { t.click(); clicks++; }
  }
  return { ok: 0, clicks, bad: [...bad], turn: R.innerText.slice(0, 200) };
}

(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 700 });
  const errs = [], bad = new Map(), shots = {};
  let games = 0;
  await c.route('**/*', r => /goatcounter|gc\.zgo|supabase/.test(r.request().url()) ? r.fulfill({ status: 200, body: '' }) : r.continue());
  await c.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, d, ...a) => st(f, Math.min(d || 0, 2), ...a); });
  const p = await c.newPage();
  p.on('pageerror', e => errs.push('PE ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.exposeFunction('qaShot', async k => {
    if (!process.env.SHOT || shots[k]) return;
    shots[k] = 1; await p.screenshot({ path: `${OUT}/${L}-${W}-${k}.png` });
  });
  await p.goto(BASE + L);
  await p.locator('[data-sim]:visible').first().click();
  await p.waitForSelector('.sim .go button');
  const all = await p.evaluate(() => [...document.querySelectorAll('.sim [data-pick="my"]')].map(x => ({ id: x.dataset.id, off: x.disabled, t: x.innerText.replace(/\n/g, ' ') })));
  const offs = all.filter(d => d.off || /이전|以前|older|previous/i.test(d.t));
  console.log(`덱 ${all.length}개, 못 고르거나 이전 레시피 ${offs.length}개`, offs.map(d => d.t).join(' / '));
  const ids = (process.env.D || all.filter(d => !d.off).map(d => d.id).join(',')).split(',');
  const every = all.filter(d => !d.off).map(d => d.id);
  for (let g = 0; g < N; g++) for (let i = 0; i < ids.length; i++) {
    const my = ids[i], cl = every[(every.indexOf(my) + 7 + g * 5) % every.length];
    const r = await p.evaluate(robot, { my, cl, ko: L === 'ko.html', ja: L === 'index.html' });
    games++;
    for (const x of r.bad) if (!bad.has(x)) bad.set(x, my);
    if (!r.ok) errs.push(`끝나지 않음 ${my} vs ${cl} ${r.clicks} ${r.turn}`);
  }
  console.log(`${L} ${W}px: ${games}판, 오류 ${errs.length}, 이상한 글·넘침 ${bad.size}`);
  for (const e of new Set(errs)) console.log('  오류', e);
  for (const [x, d] of bad) console.log('  글', d, '|', x);
  await b.close();
  process.exit(errs.length || offs.length ? 1 : 0);
})();
