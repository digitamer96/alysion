// 사용 상태별 화면 깨짐 점검. L=ko W=360,390 DARK=1 SHOT=1 node lint.js
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://localhost:8100/',L=process.env.L||'ko',W=(process.env.W||'390').split(',').map(Number),DARK=!!process.env.DARK,SHOT=process.env.SHOT;
fs.mkdirSync('/tmp/alysion-qa/shots',{recursive:true});const FD='/tmp/alysion-qa/fc';fs.mkdirSync(FD,{recursive:true});const crypto=require('crypto');
const LINT=()=>{const out=new Set(),W=document.documentElement.clientWidth;
 const roots=[...document.querySelectorAll('#lb,#pu,#scrim,.sim')].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed'&&!e.hidden&&getComputedStyle(e).display!=='none');
 const root=roots.length?roots[roots.length-1]:document.body;
 const vis=e=>{if(e.closest('.vh,[hidden],.skip'))return false;for(let d=e.closest('details:not([open])');d;d=d.parentElement&&d.parentElement.closest('details:not([open])')){const m=e.closest('summary');if(!m||m.parentElement!==d)return false;}const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0;};
 const nm=e=>{let p=[];for(let q=e;q&&q!==document.body&&p.length<4;q=q.parentElement)p.unshift(q.tagName.toLowerCase()+(q.id?'#'+q.id:q.className&&typeof q.className==='string'?'.'+q.className.trim().split(/\s+/)[0]:''));return p.join('>');};
 const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const T=[];let n;
 while(n=tw.nextNode()){const t=n.textContent.trim();if(!t||!n.parentElement||!vis(n.parentElement)||n.parentElement.closest('script,style,option,svg'))continue;const r=document.createRange();r.selectNodeContents(n);const rs=[...r.getClientRects()].filter(x=>x.width>0&&x.height>0);if(!rs.length)continue;T.push({e:n.parentElement,t,rs});}
 const inline=e=>getComputedStyle(e).display==='inline';
 for(const x of T){const lines=[];for(const r of x.rs)if(!lines.some(y=>Math.abs(y-r.top)<4))lines.push(r.top);
  const len=[...x.t].length;
  if(lines.length>=3&&len/lines.length<3.2&&!inline(x.e))out.add('세로글자 '+nm(x.e)+' "'+x.t.slice(0,20)+'" '+lines.length+'줄');
  if(lines.length>=2&&x.e.closest('button,.chip,.btn,.tag,.badge,.rl,.trust,.fbadge,.est,.status,.udtier,.nk')&&len/lines.length<2.2&&!inline(x.e))out.add('단추글자 꺾임 '+nm(x.e)+' "'+x.t.slice(0,20)+'"');
  // 잘림: overflow hidden 조상 밖으로 나감(말줄임 제외)
  for(const r of x.rs){let q=x.e;while(q&&q!==document.documentElement){const s=getComputedStyle(q);if(s.webkitLineClamp!=='none'||s.textOverflow==='ellipsis')break;const o=s.overflowX+s.overflowY;const b=q.getBoundingClientRect();if(/auto|scroll/.test(o))break;if(/hidden|clip/.test(o)&&q!==document.body&&(r.right>b.right+2||r.left<b.left-2||r.bottom>b.bottom+3||r.top<b.top-3)){out.add('잘림 '+nm(x.e)+' "'+x.t.slice(0,20)+'"');break;}q=q.parentElement;}
   if(r.right>W+1||r.left<-1){let q=x.e,sc=false;while(q){if(/auto|scroll|hidden/.test(getComputedStyle(q).overflowX)&&q!==document.body){sc=true;break;}q=q.parentElement;}if(!sc)out.add('화면밖 '+nm(x.e)+' "'+x.t.slice(0,20)+'"');}}}
 // 글자끼리 겹침 (고정 요소 제외)
 const fx=e=>{for(let q=e;q&&q!==root;q=q.parentElement){const p=getComputedStyle(q).position;if(p==='fixed'||p==='sticky')return q;}return null;};
 const clip=(e,r)=>{let a={l:r.left,t:r.top,r:r.right,b:r.bottom};for(let q=e;q&&q!==document.documentElement;q=q.parentElement){const s=getComputedStyle(q);if(/hidden|clip|auto|scroll/.test(s.overflowX+s.overflowY)){const b=q.getBoundingClientRect();a.l=Math.max(a.l,b.left);a.r=Math.min(a.r,b.right);a.t=Math.max(a.t,b.top);a.b=Math.min(a.b,b.bottom);}}return a.r-a.l>1&&a.b-a.t>1?a:null;};
 const B=[];for(const x of T){if(fx(x.e))continue;for(const r of x.rs){const h=r.height,k=h>18?h*.2:h*.14;const c=clip(x.e,r);if(c)B.push({x,l:c.l,r:c.r,t:c.t+k,b:c.b-k});}}
 B.sort((a,b)=>a.t-b.t);for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length&&B[j].t<B[i].b;j++){const a=B[i],b=B[j];if(a.x===b.x)continue;const w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(w>3&&h>3)out.add('글자겹침 '+nm(a.x.e)+' "'+a.x.t.slice(0,16)+'" × '+nm(b.x.e)+' "'+b.x.t.slice(0,16)+'"');}
 // 그림이 글자를 덮음
 const I=[...root.querySelectorAll('img')].filter(e=>vis(e)&&!fx(e)).map(e=>{const c=clip(e,e.getBoundingClientRect());return c&&{e,...c}}).filter(Boolean);
 for(const b of B)for(const i of I){const w=Math.min(b.r,i.r)-Math.max(b.l,i.l),h=Math.min(b.b,i.b)-Math.max(b.t,i.t);if(w>3&&h>3&&!b.x.e.closest('.on,.opp-s,.noart,.cnt,.in,.n,.ph,.cd,.st,[class*=card],.cimg,.im')&&!i.e.closest('.sim'))out.add('그림겹침 '+nm(b.x.e)+' "'+b.x.t.slice(0,16)+'" × '+nm(i.e));}
 // 형제 상자 겹침
 for(const p of root.querySelectorAll('main,section,article,div,ul,li,header,nav,details,button,a,p,h2,h3')){if(!vis(p)||p.closest('svg,.sim .bd'))continue;const k=[...p.children].filter(c=>vis(c)&&!['absolute','fixed','sticky'].includes(getComputedStyle(c).position)&&!inline(c)&&!c.closest('.udth')).map(c=>({c,r:c.getBoundingClientRect()})).filter(x=>x.r.width>2&&x.r.height>2);
  for(let i=0;i<k.length;i++)for(let j=i+1;j<Math.min(k.length,i+6);j++){const a=k[i].r,b=k[j].r;const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(w>4&&h>4)out.add('상자겹침 '+nm(k[i].c)+' × '+nm(k[j].c)+' '+Math.round(w)+'x'+Math.round(h));}}
 // 큰 빈칸: 상자 높이의 절반 이상이 비어 있음
 for(const e of root.querySelectorAll('.tier,.tile,.panel,.card,.udi,.nw,.by,.blk,.fsch,.ftier,.d-hero,.nbar')){if(!vis(e))continue;const b=e.getBoundingClientRect();if(b.height<140)continue;const ys=[];for(const x of T)if(e.contains(x.e))for(const r of x.rs)ys.push([r.top,r.bottom]);for(const i of e.querySelectorAll('img')){const r=i.getBoundingClientRect();ys.push([r.top,r.bottom]);}ys.sort((a,b)=>a[0]-b[0]);let c=b.top,g=0;for(const [t,o] of ys){g=Math.max(g,t-c);c=Math.max(c,o);}g=Math.max(g,b.bottom-c);if(g>110)out.add('빈칸 '+nm(e)+' '+Math.round(g)+'px');}
 for(const i of root.querySelectorAll('img')){if(i.complete&&!i.naturalWidth&&i.currentSrc)out.add('깨진그림 '+i.currentSrc.split('/').pop());const r=i.getBoundingClientRect();}
 if(document.documentElement.scrollWidth>W+1)out.add('가로스크롤 '+document.documentElement.scrollWidth);
 return [...out].slice(0,14);};
(async()=>{const b=await chromium.launch();let n=0,bad=0;const seen={};
const DJ=JSON.parse(/<script[^>]*id="data-decks"[^>]*>([\s\S]*?)<\/script>/.exec(fs.readFileSync((process.env.ROOT||process.cwd())+'/ko.html','utf8'))[1]);
const post=(id,i,t,ni,body,code)=>({id,created_at:'2026-12-22T10:00:00Z',nick:ni,title:t,body,tier:['S',null,'B','A'][id%4],code,eggs:DJ[i].eggs.map(c=>[c[1],c[0]]),main:DJ[i].main.map(c=>[c[2],c[1]]),colors:DJ[i].colors,lang:'ko',like_count:[3,0,1284,12][id%4]});
const POSTS=[post(5,0,'노랑 워그레이몬 마스터 달성 덱 최종판 정말 긴 제목 시험용입니다 아주아주 길게','닉네임이아주긴사람입니다열여섯','설명 첫 줄\n둘째 줄 '.repeat(12),'100151258'),post(6,11,'a','b','',''),post(7,4,'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW','WWWWWWWWWWWWWWWW','http://example.com/'+'x'.repeat(90),'100151259'),post(8,2,'青緑アグロ','たろう','よろしく','')];
const go=(p,h)=>p.goto('about:blank').then(()=>p.goto(BASE+(L==='ja'?'index':L)+'.html'+h)).then(()=>p.waitForTimeout(250));
const fav=(p,a)=>p.evaluate(a=>localStorage.setItem('fav',JSON.stringify(a)),a);
const S={
 '첫화면':async p=>go(p,''),
 '내덱1':async p=>{await go(p,'');await fav(p,['aggro']);await go(p,'')},
 '내덱3 그림':async p=>{await fav(p,['wargreymon','seccon','metalgaruru-pluto']);await go(p,'')},
 '내덱3 설명':async p=>{await p.locator('#tview button').nth(1).click()},
 '내덱+빨강':async p=>{await p.click('#filters [data-c="red"]')},
 '필터 보라':async p=>{await p.click('#filters [data-c="purple"]')},
 '변동 펼침':async p=>{await go(p,'');await p.evaluate(()=>{const h=document.querySelector('#hist-more');if(h)h.open=true});const d=p.locator('.chs-more>summary').first();if(await d.count())await d.click()},'티어 펼침':async p=>{await p.click('#filters [data-c=""]');await p.locator('#tview button').nth(0).click();await fav(p,[]);await go(p,'');await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true))},
 '팝업':async p=>{await go(p,'');if(await p.locator('#nb-m').count())await p.click('#nb-m')},
 '상성':async p=>go(p,'#matchup'),
 '상성 선택':async p=>{if(await p.isVisible('[data-mume]')){await p.locator('[data-mume]').nth(7).click();await p.evaluate(()=>document.querySelectorAll('#mu-list details').forEach(d=>d.open=true))}else{await p.selectOption('#mu-me',{index:9});await p.evaluate(()=>document.querySelectorAll('#mu-list details').forEach(d=>d.open=true))}},
 '상대찾기':async p=>go(p,'#opp'),'상대찾기 고름':async p=>{for(let i=0;i<3;i++)await p.locator('#opp button[data-oadd],#opp .udpick button,#opp .cres button').nth(i*4).click().catch(()=>{});await p.waitForTimeout(200)},'전적':async p=>go(p,'#record'),'전적 계산':async p=>{await p.fill('#rc-s','37');await p.fill('#rc-p','52')},'전적 계산 오류':async p=>{await p.fill('#rc-p','50');await p.fill('#rc-s','')},'덱검색':async p=>{await go(p,'');await p.fill('#tq','그레이몬');await p.waitForTimeout(200)},
 '입문':async p=>go(p,'#start'),'화제의덱':async p=>go(p,'#community'),'새 화면 점프':async p=>{await go(p,'#fut-1')},
 '화제의덱 펼침':async p=>{await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true))},
 '카드검색':async p=>go(p,'#cards'),
 '검색 0건':async p=>{await p.fill('#q','zzqqあああああああああああああああああああああああああ');await p.waitForTimeout(250)},
 '검색 새카드':async p=>{await p.click('#q-x');await p.click('[data-cc="new"]');await p.waitForTimeout(150)},
 '5탄정리':async p=>go(p,'#pack'),'미래시':async p=>go(p,'#future'),'예상 덱':async p=>go(p,'#fc-f0-1-1'),'예상 덱 그림 없음':async p=>go(p,'#fc-f0-0-0'),
 '소식':async p=>go(p,'#info'),'소식 펼침':async p=>{await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true))},
 '랭크':async p=>go(p,'#rank'),
 '자작덱 0건':async p=>{p.__m='zero';await go(p,'#ud');await p.waitForSelector('.udempty')},
 '자작덱 실패':async p=>{p.__m='fail';await go(p,'#ud');await p.waitForSelector('[data-udretry],.udempty')},
 '자작덱 목록':async p=>{p.__m='';await go(p,'#ud');await p.waitForSelector('.udi')},
 '자작덱 상세':async p=>{await p.locator('[data-udopen]').first().click();await p.waitForSelector('.uddet')},
 '자작덱 신고':async p=>{await p.click('[data-udrep="ask"]')},
 '자작덱 내 글 설명':async p=>{await p.evaluate(()=>{localStorage.setItem('ud-mine','{"5":"aaaaaaaaaaaaaaaaaaaa"}');localStorage.setItem('ud-like','[5]')});await go(p,'#ud-5');await p.click('[data-uddesc="edit"]')},
 '빌더 빈칸':async p=>{await go(p,'#ud');await p.locator('[data-udmode="new"]').first().click();await p.waitForSelector('[data-udpost]')},
 '빌더 오류':async p=>{await p.click('[data-udpost]');await p.evaluate(()=>document.querySelectorAll('main details').forEach(d=>d.open=true))},
 '빌더 덱':async p=>{await go(p,'#lilithmon');await p.click('[data-udfrom]');await p.waitForSelector('#ud-stat .ok')},
 '덱 시트':async p=>{await fav(p,['lilithmon']);await go(p,'#lilithmon')},
 '덱 시트 펼침':async p=>{await p.evaluate(()=>document.querySelectorAll('#sheet details').forEach(d=>d.open=true))},
 '덱 시트2':async p=>{await go(p,'#seccon');await p.evaluate(()=>document.querySelectorAll('#sheet details').forEach(d=>d.open=true))},
 '용어':async p=>{await p.locator('#sheet .term').first().click()},
 '카드확대':async p=>{await p.keyboard.press('Escape');await p.locator('#sheet .cimg').nth(3).click()},
 '연습 준비':async p=>{await go(p,'');await p.locator('[data-sim]:visible').first().click();await p.waitForSelector('.sim .go button');await p.evaluate(()=>document.querySelectorAll('.sim details').forEach(d=>d.open=true))},
 '연습 첫패':async p=>{await p.click('.sim .go button');await p.waitForTimeout(900)},
 '연습 게임':async p=>{const k=p.locator('.sim button:visible',{hasText:/이대로|그대로|시작|Keep|キープ|このまま/});if(await k.count())await k.first().click();await p.waitForTimeout(2500)},
 '덱페이지':async p=>{await p.goto(BASE+'deck/seccon'+(L==='ja'?'':'-'+L)+'.html');await p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true))},
 '덱페이지2':async p=>{await p.goto(BASE+'deck/aggro'+(L==='ja'?'':'-'+L)+'.html')},
 '404':async p=>p.goto(BASE+'404.html')};
const only=process.env.S&&process.env.S.split('|');
await Promise.all(W.map(async w=>{const c=await b.newContext({viewport:{width:w,height:w<700?800:900},hasTouch:w<900,reducedMotion:'reduce',colorScheme:DARK?'dark':'light'});const p=await c.newPage();p.setDefaultTimeout(9000);const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/*',async r=>{const u=r.request().url();if(u.startsWith(BASE))return r.continue();if(u.includes('supabase')){const h={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(p.__m==='fail')return r.fulfill({status:500,headers:h,body:'{}'});return r.fulfill({status:200,headers:h,contentType:'application/json',body:JSON.stringify(r.request().method()==='GET'?(p.__m==='zero'?[]:POSTS):true)})}
  if(/fonts\.g/.test(u)){const f=FD+'/'+crypto.createHash('md5').update(u).digest('hex');if(!fs.existsSync(f)){try{const x=await r.fetch();fs.writeFileSync(f+'.t'+w,await x.body());fs.writeFileSync(f+'.h',x.headers()['content-type']||'');fs.renameSync(f+'.t'+w,f)}catch(e){return r.abort()}}return r.fulfill({status:200,headers:{'content-type':fs.readFileSync(f+'.h','utf8'),'access-control-allow-origin':'*'},body:fs.readFileSync(f)})}return r.abort()});
 await go(p,'');
 for(const [k,f] of Object.entries(S)){if(only&&!only.some(o=>k.startsWith(o)))continue;n++;let r=[];try{await f(p);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(120);r=await p.evaluate(LINT)}catch(e){r=['실행실패 '+e.message.split('\n')[0]]}
  for(const x of r){bad++;(seen[k+' | '+x]=seen[k+' | '+x]||[]).push(w)}
  if(SHOT){const sh=await p.evaluate(()=>{const s=[...document.querySelectorAll('.sim,#scrim,#lb,#pu')].some(e=>!e.hidden&&getComputedStyle(e).display!=='none');return s});await p.screenshot({path:`/tmp/alysion-qa/shots/${L}-${w}-${k.replace(/ /g,'_')}.jpg`,type:'jpeg',quality:70,fullPage:!sh}).catch(()=>{})}}
 if(er.length){bad++;seen['PE '+er[0]]=[w]}await c.close()}));
await b.close();console.log(L,DARK?'dark':'light','상태',n,'문제',bad);for(const [k,v] of Object.entries(seen))console.log(' ',k,v.join(','))})()
