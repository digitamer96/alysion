// 덱 레시피 기계 검수 (2026-12-11 추가). 사용: node verify-decks.js [board 폴더]
// 오류(빌드·게시 금지) = 메인 50장 아님(trust low 제외), 디지타마 5장 초과, 디지타마 칸에 디지타마 아닌 카드/메인에 디지타마,
//   같은 번호 5장 이상(메인+타마), 제한 카드(RESTRICTED) 2장 이상, 카드풀(public/pool.json)에 없는 번호, 같은 출처 견본 중복.
// 경고(확인 후 기록) = 한국어 이름이 kr-official-names.json과 다름, 일본어 이름이 카드풀과 다름, code가 있는데 Game8 출처가 아님.
const fs=require('fs'),p=require('path');
const dir=process.argv[2]||__dirname;
const J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const decks=J(p.join(dir,'decks.json'));
const pool=Object.fromEntries(J(p.join(dir,'../public/pool.json')).map(c=>[c.no,c]));
const kr=J(p.join(dir,'kr-official-names.json'));
const RESTRICTED=['BT2-047','BT3-103']; // 2026-12-17: 게임 덱 편집 화면에 아르고몬(BT2-047)·숨겨진 힘의 발현!!(BT3-103) 1장 제한(① 표시) 확인(디시 528637 캡처, 공식 공지문은 못 찾음). 2장 이상은 오류.
const UPCOMING=[]; // 발표만 되고 아직 카드풀에 없는 새 팩 카드 번호(패치노트에서 언급 허용). 출시 후 pool.json에 들어오면 지울 것. BD-05는 2026-12-23 반영 완료.
const PAPER_LIMIT=[]; // 종이판 제한 카드 중 알리시온 제한이 확인 안 된 것: 경고만 (BT3-103·BT2-047은 RESTRICTED로 옮김)
const err=[],warn=[];
const norm=s=>s.normalize('NFKC').replace(/\s/g,'');
function check(label,eggs,main,trust,code,src){
  const ms=main.reduce((a,c)=>a+c[1],0),es=eggs.reduce((a,c)=>a+c[0],0);
  if(ms!==50&&trust!=='low')err.push(`${label}: 메인 ${ms}장`);
  if(es>5)err.push(`${label}: 디지타마 ${es}장`);
  const cnt={};
  const see=(no,n,ja,ko,isEgg)=>{cnt[no]=(cnt[no]||0)+n;const c=pool[no];
    if(!c){err.push(`${label}: 카드풀에 없는 번호 ${no} ${ja||''}`);return;}
    if(isEgg&&c.t!=='egg')err.push(`${label}: 디지타마 칸에 ${no} ${c.ja}(${c.t})`);
    if(!isEgg&&c.t==='egg')err.push(`${label}: 메인에 디지타마 ${no} ${c.ja}`);
    if(ja&&c.ja&&norm(ja)!==norm(c.ja))warn.push(`${label}: ${no} 일본어 이름 '${ja}' ≠ 카드풀 '${c.ja}'`);
    if(ko&&kr[no]&&ko!==kr[no])warn.push(`${label}: ${no} 한국어 이름 '${ko}' ≠ 공식 '${kr[no]}'`);};
  eggs.forEach(e=>see(e[1],e[0],e[2],e[3],true));
  main.forEach(c=>see(c[2],c[1],c[3],c[4],false));
  for(const[no,n]of Object.entries(cnt)){if(n>4)err.push(`${label}: ${no} ${n}장(4장 초과)`);if(RESTRICTED.includes(no)&&n>1)err.push(`${label}: 제한 카드 ${no} ${n}장`);if(PAPER_LIMIT.includes(no)&&n>1)warn.push(`${label}: 종이판 제한 카드 ${no} ${n}장(알리시온은 현재 제한 없음, 공지 확인)`);}
  if(code&&src&&!/game8|dcinside|디시|cardnexus/i.test(JSON.stringify(src)))warn.push(`${label}: code ${code}의 출처 확인 필요`);
}
for(const d of decks){
  check(`${d.id} 본 레시피`,d.eggs,d.main,d.trust,d.code,d.src);
  const seen={};
  (d.variants||[]).forEach(v=>{check(`${d.id} 견본 '${v.name}'`,v.eggs,v.main,'',v.code,v.src);
    const k=(v.src||[])[1];if(k){if(seen[k])err.push(`${d.id}: 같은 출처 견본 중복 ${k}`);seen[k]=1;}});
  ['weak','counter','early','mid','late'].forEach(f=>{const v=d[f];if(!v||(Array.isArray(v)&&!v.length))err.push(`${d.id}: ${f} 비어 있음`);});
}

// ── 문구 검수 (2026-12-15 추가: 카드 효과를 과장·오기한 문구가 다시 들어오지 않게) ──
// 오류 = 금지 문구(BANNED), 본문 '이름(번호)'의 번호가 카드풀에 없음. 경고 = '이름(번호)'의 이름이 그 번호 카드와 다름,
//   자기 덱 운영 글(early·mid·late·win·plain·keep·mulligan·summary)에 레시피·견본·교체 후보에 없는 카드 이름.
// 한국어 원본(decks.json)과 번역(public/i18n/decks/*.json, site-src/matchups.json·extra.json)을 모두 본다.
const BANNED=[
  [/워그레이몬[^.。]*(여러 ?번|몇 번이고|계속) ?공격/,'워그레이몬(BT4-048)은 공격할 때 효과가 턴에 1번 → 한 턴 최대 2번 공격'],
  [/ウォーグレイモン[^。]*何度も/,'ウォーグレイモン(BT4-048)はターンに1回 → 最大2回攻撃'],
  [/WarGreymon[^.]*(several|many|multiple) times/,'WarGreymon (BT4-048) is once per turn → up to 2 attacks'],
  [/(53장|53枚|53 cards)/,'53장 표기는 오기(출처 레시피 검수 결과 50장)','nolog'],
  [/(16덱|16デッキ|16 decks)/,'덱 수가 바뀜(고정 숫자 쓰지 말 것)','nolog'],
  [/홀리드라몬\(BT2-039\)[^.。]*진화[^.。]*리커버리|홀리드라몬\(BT2-039\)[^.。]*리커버리[^.。]*진화보다/,'홀리드라몬 BT2-039 리커버리는 등장 시 효과(진화로는 안 나옴)'],
  [/아르고몬\(BT2-047\)[^.。]*레스트/,'아르고몬 BT2-047은 레스트 효과 없음'],
  [/제노사이드 어택[^.。]*(범위가 (넓어|늘어)|코스트 (8|9|1\d) ?이하)/,'제노사이드 어택은 언제나 코스트 7 이하만 소멸(범위가 넓어지는 카드는 다크 로어)'],
  [/트럼프검[^.。]*레스트[^.。]*(지울|소멸)/,'트럼프검은 액티브 상태만 소멸'],
];
const PROSE=['summary','mulligan','early','late','win','plain']; // mid·keep 은 상대 덱 이야기가 섞여 제외
const byKo={};Object.values(pool).forEach(c=>{if(c.ko&&c.ko.length>=3)(byKo[c.ko]=byKo[c.ko]||[]).push(c.no);});
const koNames=Object.keys(byKo).sort((a,b)=>b.length-a.length);
const isH=ch=>/[가-힣A-Za-z]/.test(ch||'');
function walk(o,path,f){if(typeof o==='string')f(o,path);else if(Array.isArray(o))o.forEach((x,i)=>walk(x,path+'/'+i,f));else if(o&&typeof o==='object')for(const k in o)walk(o[k],path+'/'+k,f);}
function textCheck(label,s){
  for(const[re,msg,opt]of BANNED)if(!(opt==='nolog'&&/\/log\//.test(label))&&re.test(s))err.push(`${label}: 금지 문구 — ${msg}: "${s.match(re)[0]}"`);
  for(const m of s.matchAll(/([가-힣A-Za-z :·\-]{2,30}|[ァ-ヶー・：Ａ-ｚ]{2,30})\s?[(（]((?:BT|BD|ST|SD|P|EX)\d*-\d{2,3})[)）]/g)){
    const no=m[2],c=pool[no];
    if(!c){if(!UPCOMING.includes(no))err.push(`${label}: 카드풀에 없는 번호 ${no}`);continue;}
    const nm=norm(m[1]),tok=m[1].trim().split(/[\s・：:]+/).pop();
    if(!/(몬|mon|モン)$/.test(tok)&&!/^[ァ-ヶー]+$/.test(tok))continue; // 카드 이름처럼 보이는 것만
    if(![c.ko,c.ja,c.en].some(x=>x&&(nm.endsWith(norm(x))||norm(x).includes(norm(tok)))))warn.push(`${label}: '${m[1].trim()}(${no})' — ${no}는 ${c.ko}/${c.ja}`);
  }
}
const own=d=>{const s=new Set();const add=n=>{const c=pool[n];if(c)s.add(c.ko);};
  d.eggs.forEach(e=>add(e[1]));d.main.forEach(c=>add(c[2]));
  (d.variants||[]).forEach(v=>{v.eggs.forEach(e=>add(e[1]));v.main.forEach(c=>add(c[2]));});
  (d.swaps||[]).forEach(w=>{const m=String(w[0]).match(/[A-Z]+\d*-\d+/);if(m)add(m[0]);if(w[1])s.add(w[1]);});return s;};
for(const d of decks){
  walk(d,`decks/${decks.indexOf(d)}`,(s,path)=>{if(!/\/(src|eggs|main|code|votes|recipeDate|colors|id|key)\b/.test(path))textCheck(`${d.id} ${path}`,s);});
  const mine=own(d);
  PROSE.forEach(f=>walk(d[f],f,(s,path)=>{
    let rest=s;
    for(const n of koNames){let i;while((i=rest.indexOf(n))>=0){
      if(!isH(rest[i-1])&&!mine.has(n)&&![...mine].some(x=>x.includes(n)))warn.push(`${d.id} ${path}: 레시피에 없는 카드 '${n}' 언급 — 맞는지 확인`);
      rest=rest.slice(0,i)+' '.repeat(n.length)+rest.slice(i+n.length);}}
  }));
}
{const pub=p.join(dir,'../public');
 const files=fs.existsSync(p.join(pub,'i18n/decks'))?fs.readdirSync(p.join(pub,'i18n/decks')).filter(f=>f.endsWith('.json')).map(f=>p.join(pub,'i18n/decks',f)):[];
 files.push(p.join(pub,'site-src/matchups.json'),p.join(pub,'site-src/extra.json'),p.join(pub,'i18n/meta.tr.json'));
 for(const f of files){if(!fs.existsSync(f))continue;walk(J(f),p.basename(f),(s,path)=>{if(!/\/(src|recipe|keys|closest)\b/.test(path))textCheck(path,s);});}}
console.log(`검수: 덱 ${decks.length}개, 오류 ${err.length}, 경고 ${warn.length}`);
warn.forEach(w=>console.log('경고 '+w));err.forEach(e=>console.log('오류 '+e));
process.exit(err.length?1:0);
