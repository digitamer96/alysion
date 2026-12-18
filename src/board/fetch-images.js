// 사용법: node fetch-images.js  (board 폴더에서)
// decks.json의 덱 카드·대체 카드 번호마다 cards/<번호>.webp 가 없으면 Game8 이미지를 받아 둔다.
// 이미지 주소는 card-images.json(번호→{jp,url})에서 찾고, 없으면 덱 출처 Game8 페이지의 alt="번호 이름" data-src 로 찾는다.
const fs=require('fs'),p=require('path'),{execFileSync}=require('child_process');
const dir=__dirname,J=f=>JSON.parse(fs.readFileSync(p.join(dir,f),'utf8'));
const decks=J('decks.json'),map=J('card-images.json');
const need=new Set();
decks.forEach(d=>{d.eggs.forEach(e=>need.add(e[1]));d.main.forEach(c=>need.add(c[2]));(d.variants||[]).forEach(v=>{v.eggs.forEach(e=>need.add(e[1]));v.main.forEach(c=>need.add(c[2]));});(d.swaps||[]).forEach(s=>{const n=(s[0].match(/[A-Z]+\d*-\d+/)||[])[0];if(n)need.add(n)});});
const curl=(u,o)=>execFileSync('curl',['-sS','-f','-A','Mozilla/5.0','-o',o,u]);
const missingUrl=[...need].filter(n=>!map[n]);
if(missingUrl.length){
  const pages=new Set();decks.forEach(d=>d.src.forEach(s=>{if(/game8\.jp\/digimonalysion\/\d+/.test(s[1]))pages.add(s[1])}));
  pages.add('https://game8.jp/digimonalysion/727885');
  for(const u of pages){try{const t='/tmp/_g8.html';curl(u,t);const h=fs.readFileSync(t,'utf8');
    for(const m of h.matchAll(/alt="([A-Z]+\d*-\d+) ([^"]*?)(?:画像)?"\s+data-src="(https:\/\/img\.game8\.jp\/\d+\/[0-9a-f]+\.webp)\//g))if(!map[m[1]])map[m[1]]={jp:m[2],url:m[3]};}catch(e){console.log('페이지 실패',u)}}
  fs.writeFileSync(p.join(dir,'card-images.json'),JSON.stringify(map,null,1));
}
fs.mkdirSync(p.join(dir,'cards'),{recursive:true});let got=0,miss=[];
for(const n of need){const f=p.join(dir,'cards',n+'.webp');if(fs.existsSync(f))continue;
  if(!map[n]){miss.push(n);continue}
  try{curl(map[n].url+'/show','/tmp/_raw.webp');
    execFileSync('python3',['-c',`from PIL import Image;im=Image.open('/tmp/_raw.webp').convert('RGB');w=min(392,im.width);im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS);im.save('${f}','WEBP',quality=80)`]);got++;}
  catch(e){miss.push(n)}}
console.log('새로 받음',got,'· 이미지 없음',miss.length?miss.join(' '):'없음');
