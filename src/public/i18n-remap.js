// 원본 decks.json·meta.json 의 배열 순서가 바뀌면(덱 추가·로그 앞에 끼워 넣기 등) 번호로 된 번역 키가 엉뚱한 문구에 붙는다.
// 마지막으로 번역이 맞았던 원본(i18n/_base/)과 비교해, 덱은 id + 같은 위치·같은 문구로, 메타는 같은 위치·같은 문구로 번역 키를 다시 맞춘다.
// 문구가 바뀐 항목은 버려서 --dump 의 번역 누락으로 드러나게 한다.
const fs = require('fs'), p = require('path');
module.exports = function remap(BOARD, I18N) {
  const BASE = p.join(I18N, '_base');
  const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  if (!fs.existsSync(p.join(BASE, 'decks.json'))) return console.log('번역 기준본 없음(_base) — 재정렬 건너뜀');
  const H = /[가-힣]/;
  const get = (o, ks) => { for (const k of ks) { if (o == null) return undefined; o = o[k]; } return o; };
  const w = (f, o) => fs.writeFileSync(f, '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n');
  function redo(oldSrc, newSrc, TR, prefix, idOf) {
    const byPath = {}, byText = {};
    for (const [k, v] of Object.entries(TR)) {
      const [, ...ks] = k.split('/'); const o = get(oldSrc, ks); if (typeof o !== 'string') continue;
      const id = idOf ? idOf(oldSrc, ks) : ''; byPath[id + '|' + ks.slice(idOf ? 1 : 0).join('/')] = { o, v }; byText[o] = v;
    }
    const out = {};
    const walk = (o, ks) => {
      if (typeof o === 'string') {
        const id = idOf ? idOf(newSrc, ks) : ''; const e = byPath[id + '|' + ks.slice(idOf ? 1 : 0).join('/')]; const key = prefix + '/' + ks.join('/');
        if (e && e.o === o) out[key] = e.v; else if (H.test(o) && byText[o]) out[key] = byText[o];
        return;
      }
      if (o && typeof o === 'object') for (const k of Object.keys(o)) walk(o[k], [...ks, k]);
    };
    walk(newSrc, []); return out;
  }
  const oldD = rd(p.join(BASE, 'decks.json')), newD = rd(p.join(BOARD, 'decks.json'));
  const oldM = rd(p.join(BASE, 'meta.json')), newM = rd(p.join(BOARD, 'meta.json'));
  const dDir = p.join(I18N, 'decks'), dFiles = fs.readdirSync(dDir).filter(f => f.endsWith('.json')).sort();
  if (JSON.stringify(oldD.map(d => d.id)) !== JSON.stringify(newD.map(d => d.id)) || JSON.stringify(oldD) !== JSON.stringify(newD)) {
    const TR = Object.assign({}, ...dFiles.map(f => rd(p.join(dDir, f))));
    const out = redo(oldD, newD, TR, 'decks', (src, ks) => src[ks[0]] && src[ks[0]].id);
    const groups = {}; for (const [k, v] of Object.entries(out)) { const n = +k.split('/')[1]; const g = Math.min(Math.floor(n / 3), 4); (groups[g] = groups[g] || {})[k] = v; }
    dFiles.forEach(f => fs.unlinkSync(p.join(dDir, f)));
    for (const [g, o] of Object.entries(groups)) { const a = g * 3, b = g < 4 ? a + 2 : Math.max(newD.length - 1, 12); w(p.join(dDir, String(a).padStart(2, '0') + '-' + String(b).padStart(2, '0') + '.json'), o); }
    console.log(`덱 번역 키 재정렬: ${Object.keys(TR).length} → ${Object.keys(out).length}`);
  }
  if (JSON.stringify(oldM) !== JSON.stringify(newM)) {
    const f = p.join(I18N, 'meta.tr.json'), TR = rd(f);
    const out = redo(oldM, newM, TR, 'meta', null);
    for (const k of Object.keys(TR)) if (!(k in out) && typeof get(oldM, k.split('/').slice(1)) !== 'string') out[k] = TR[k];
    w(f, out); console.log(`메타 번역 키 재정렬: ${Object.keys(TR).length} → ${Object.keys(out).length}`);
  }
  // 번역 파일이 이제 새 원본 기준이므로 기준본도 바로 맞춘다(빌드가 실패해 다시 돌려도 두 번 밀리지 않게).
  module.exports.saveBase(BOARD, I18N);
};
module.exports.saveBase = function (BOARD, I18N) {
  const BASE = p.join(I18N, '_base'); fs.mkdirSync(BASE, { recursive: true });
  for (const f of ['decks.json', 'meta.json']) fs.copyFileSync(p.join(BOARD, f), p.join(BASE, f));
};
