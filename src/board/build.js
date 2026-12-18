const fs=require('fs'),p=require('path');
const dir=process.argv[2]||__dirname;
const r=f=>fs.readFileSync(p.join(dir,f),'utf8');
const safe=s=>JSON.stringify(JSON.parse(s)).replace(/</g,'\\u003c');
const decks=JSON.parse(r('decks.json'));
const imgs=fs.existsSync(p.join(dir,'cards'))?fs.readdirSync(p.join(dir,'cards')).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5)).sort():[];
for(const d of decks){const m=d.main.reduce((a,c)=>a+c[1],0);if(m!==50&&d.trust!=='low')throw new Error(d.id+' main '+m+' but trust '+d.trust);
  if(!d.key||!imgs.includes(d.key))console.warn('경고: '+d.id+' 대표 카드 이미지 없음 ('+d.key+')');
  (d.variants||[]).forEach(v=>{const vm=v.main.reduce((a,c)=>a+c[1],0),ve=v.eggs.reduce((a,c)=>a+c[0],0);if(vm!==50||ve>5)throw new Error(d.id+' variant '+v.name+' main '+vm+' egg '+ve);});
  const miss=[...d.eggs.map(e=>e[1]),...d.main.map(c=>c[2])].filter(n=>!imgs.includes(n));if(miss.length)console.warn('경고: '+d.id+' 이미지 없는 카드 '+miss.join(' ')+' → node fetch-images.js');}
const out=r('template.html').replace('__META__',()=>safe(r('meta.json'))).replace('__DECKS__',()=>safe(r('decks.json'))).replace('__GLOSS__',()=>safe(r('glossary.json'))).replace('__IMGS__',()=>JSON.stringify(imgs));
fs.writeFileSync(p.join(dir,'alysion-board.html'),out);console.log('built',out.length,'bytes,',decks.length,'decks,',imgs.length,'images');
// 게시할 때: 페이지 alysion-board.html + cards/*.webp 전부를 files 로 함께 올린다(root = 이 폴더).
