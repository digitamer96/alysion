// 뒤로 가기 시험: 카드 확대는 뒤로 가기 한 번에 그림만 닫히고, 그다음 한 번에 아래 화면이 닫혀야 한다.
// python3 -m http.server 8100 을 켜고: node src/qa/back.js   (L=ko.html 로 언어 하나만)
const {chromium}=require('playwright');
const BASE=process.env.BASE||'http://localhost:8100/',LS=(process.env.L||'index.html,en.html,ko.html').split(',');
const START=BASE+'robots-start';let ok=0;const fails=[];const ex=(x,m)=>{if(!x)throw new Error(m||'x')};
(async()=>{const b=await chromium.launch();
await Promise.all(LS.flatMap(l=>[[1280,900],[390,844]].map(async([w,h])=>{
 const t=async(n,f)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<900});
  await c.addInitScript(()=>{if(!location.pathname.endsWith('.html'))return;for(const s of [localStorage,sessionStorage]){const g=s.getItem.bind(s);Storage.prototype.getItem=function(k){return String(k).startsWith('alysion-pu')?'1':g(k)}}});
  await c.route(u=>!String(u).startsWith(BASE),r=>r.abort());await c.route(START,r=>r.fulfill({contentType:'text/html',body:'start'}));
  const p=await c.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>{if(!/ViewTransition/.test(e.message))errs.push(e.message)});
  try{await p.goto(START);await f(p);ex(!errs.length,'오류 '+errs[0]);ok++;}catch(e){fails.push(`${l}/${w} | ${n} | ${e.message.split('\n')[0]}`);}await c.close();};
 const back=async p=>{await p.evaluate(()=>{setTimeout(()=>history.back(),0)});await p.waitForTimeout(350);},fwd=async p=>{await p.evaluate(()=>history.forward());await p.waitForTimeout(350);};
 const go=async(p,x='')=>{await p.goto(BASE+l+x);await p.waitForTimeout(300);};
 const st=p=>p.evaluate(()=>({lb:!document.querySelector('#lb').hidden,sheet:!document.querySelector('#scrim').hidden,hash:location.hash,y:Math.round(scrollY),len:history.length}));
 const is=async(p,o,m)=>{const s=await st(p);for(const k in o)ex(s[k]===o[k],`${m}: ${k}=${s[k]} (기대 ${o[k]})`);return s;};
 await t('덱 창의 카드',async p=>{await go(p);await p.locator('#tiers .tile').nth(1).click();await p.waitForTimeout(300);const {hash}=await st(p);
  for(const how of ['back','x','esc','bg']){await p.locator('#sheet .cgrid .cimg').nth(2).click();await is(p,{lb:true,sheet:true,hash},how);
   if(how==='back')await back(p);else{if(how==='x')await p.click('#lb-x');if(how==='esc')await p.keyboard.press('Escape');if(how==='bg')await p.mouse.click(5,h/2);await p.waitForTimeout(350);}
   await is(p,{lb:false,sheet:true,hash},how+' 뒤');}
  await back(p);await is(p,{lb:false,sheet:false,hash:''},'두 번째');ex(p.url().startsWith(BASE));await back(p);ex(p.url()===START,'남은 기록 칸: '+p.url());});
 await t('덱 창: 단추로 닫기',async p=>{await go(p);await p.locator('#tiers .tile').nth(1).click();await p.waitForTimeout(300);await p.locator('#sheet .cimg').first().click();await p.keyboard.press('Escape');await p.waitForTimeout(150);await p.click('#close');await p.waitForTimeout(400);await is(p,{lb:false,sheet:false,hash:''},'닫기');});
 await t('주소로 바로 연 덱',async p=>{await go(p,'#wargreymon');await p.locator('#sheet .cimg').first().click();await back(p);await is(p,{lb:false,sheet:true,hash:'#wargreymon'},'뒤로');});
 await t('카드 목록: 자리 유지',async p=>{await go(p,'#cards');const c=p.locator('#cres [data-cardno]').nth(14);await c.scrollIntoViewIfNeeded();await p.waitForTimeout(150);const {y}=await st(p);await c.click();await is(p,{lb:true},'열기');await back(p);const s=await is(p,{lb:false,hash:'#cards'},'뒤로');ex(Math.abs(s.y-y)<3,`스크롤 ${y}→${s.y}`);await back(p);ex(p.url()===START,p.url());});
 await t('미래시 예상 덱의 카드',async p=>{await go(p,'#future');const f=p.locator('#future [data-fc]');if(!await f.count())return;await f.first().click();await p.waitForTimeout(300);const {hash}=await st(p);await p.locator('#sheet [data-cardno]').first().click();await is(p,{lb:true},'열기');await back(p);await is(p,{lb:false,sheet:true,hash},'뒤로');await back(p);await is(p,{sheet:false,hash:'#future'},'둘째');});
 await t('덱 만들기의 카드',async p=>{await go(p,'#ud');await p.locator('#ud-seg [data-udmode="new"]').click();await p.waitForTimeout(500);const c=p.locator('#ud [data-cardno]');if(await c.count()){await c.first().click();await back(p);await is(p,{lb:false,hash:'#ud'},'뒤로');ex(await p.locator('#ud-form').count(),'빌더 유지');}});
 await t('카드에서 다른 덱으로',async p=>{await go(p,'#cards');await p.locator('#cres [data-cardno]').first().click();await p.locator('#lb [data-open]').first().click();await p.waitForTimeout(350);const s=await is(p,{lb:false,sheet:true},'덱');ex(s.hash.length>1&&s.hash!=='#cards',s.hash);await back(p);await is(p,{lb:false,sheet:false,hash:'#cards'},'뒤로');await back(p);ex(p.url()===START,p.url());});
 await t('덱 안 카드에서 같은 덱·다른 덱',async p=>{await go(p);await p.locator('#tiers .tile').first().click();await p.waitForTimeout(300);const {hash}=await st(p);await p.locator('#sheet .cimg').nth(1).click();const id=hash.slice(1);if(await p.locator(`#lb [data-open="${id}"]`).count()){await p.click(`#lb [data-open="${id}"]`);await p.waitForTimeout(350);await is(p,{lb:false,sheet:true,hash},'같은 덱');await p.locator('#sheet .cimg').nth(1).click();}
  const o=p.locator(`#lb [data-open]:not([data-open="${id}"])`);if(await o.count()){await o.first().click();await p.waitForTimeout(350);await is(p,{lb:false,sheet:true},'다른 덱');}await back(p);await is(p,{lb:false,hash:(await st(p)).hash},'뒤로');});
 await t('앞으로 가기·새로고침',async p=>{await go(p,'#wargreymon');await p.locator('#sheet .cimg').first().click();await back(p);await fwd(p);await is(p,{lb:true,sheet:true},'앞으로');await p.reload();await p.waitForTimeout(400);await is(p,{lb:true,sheet:true},'새로고침');await back(p);await is(p,{lb:false,sheet:true,hash:'#wargreymon'},'뒤로');});
 await t('빠른 연타',async p=>{await go(p);await p.locator('#tiers .tile').first().click();await p.waitForTimeout(300);await p.evaluate(()=>{const c=document.querySelector('#sheet .cimg');c.click();document.querySelector('#lb-x').click();c.click();});await p.waitForTimeout(500);await is(p,{lb:false,sheet:true},'연타');for(let i=0;i<4;i++){await p.locator('#sheet .cimg').first().click();await p.keyboard.press('Escape');await p.waitForTimeout(40);}await p.waitForTimeout(400);await is(p,{lb:false,sheet:true},'반복');await back(p);await is(p,{sheet:false,hash:''},'뒤로');});
 await t('기록 쌓기가 막힌 브라우저',async p=>{await p.addInitScript(()=>{history.pushState=()=>{throw new Error('no')}});await go(p,'#wargreymon');await p.locator('#sheet .cimg').first().click();await is(p,{lb:true},'열기');await p.click('#lb-x');await is(p,{lb:false,sheet:true},'닫기');});
 /* 대전 연습 */
 const sm=p=>p.evaluate(()=>{const r=document.querySelector('#sim');return{open:!r.hidden,zoom:!!r.querySelector('.zoom'),sheet:!!r.querySelector('.sc'),hash:location.hash}});
 const si=async(p,o,m)=>{const s=await sm(p);for(const k in o)ex(s[k]===o[k],`${m}: ${k}=${s[k]} (기대 ${o[k]})`);};
 const start=async p=>{await go(p);await p.locator('[data-sim]').first().click();await p.waitForTimeout(300);await p.locator('#sim [data-x="start"]').click();await p.waitForSelector('#sim .sc [data-y]');};
 const ready=async p=>{await p.click('#sim .sc [data-y]');await p.waitForFunction(()=>{const r=document.querySelector('#sim');return r.querySelector('.act .btn')&&!r.querySelector('.sc')},{timeout:30000}).catch(()=>{});};
 await t('대전 연습: 첫 패 선택 중 카드 보기',async p=>{await start(p);await p.locator('#sim .sc [data-tapzoom]').first().click();await si(p,{zoom:true},'열기');await p.waitForTimeout(100);await back(p);await si(p,{open:true,zoom:false,sheet:true,hash:'#sim'},'뒤로');await back(p);await si(p,{open:false},'나감');
  await p.locator('[data-sim]').first().click();await p.waitForTimeout(300);await si(p,{open:true,sheet:true},'돌아오면 이어서');await p.click('#sim .sc [data-y]');await p.waitForTimeout(400);ex(await p.locator('#sim .hand').count(),'진행');});
 await t('대전 연습: 패 카드 창 → 확대',async p=>{await start(p);await ready(p);await p.locator('#sim [data-hand]').first().click();await p.waitForTimeout(150);if(!(await sm(p)).sheet)throw new Error('창 안 열림');
  await p.locator('#sim .sc [data-tapzoom]').first().click();await p.waitForTimeout(150);await si(p,{zoom:true,sheet:true},'확대');await back(p);await si(p,{open:true,zoom:false,sheet:true},'1');await back(p);await si(p,{open:true,sheet:false,hash:'#sim'},'2');
  await p.locator('#sim [data-hand]').first().click();await p.waitForTimeout(150);await p.locator('#sim .sc [data-close]').click();await p.waitForTimeout(400);await si(p,{open:true,sheet:false},'단추');await back(p);await si(p,{open:false,hash:''},'3');await back(p);ex(p.url()===START,'남은 칸 '+p.url());});
 if(w<900)await t('대전 연습: 꾹 눌러 확대',async p=>{await start(p);await ready(p);const bx=await p.locator('#sim [data-hand]').first().boundingBox(),cd=await p.context().newCDPSession(p);
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bx.x+20,y:bx.y+30}]});await p.waitForTimeout(600);await si(p,{zoom:true},'누름');await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(200);await si(p,{zoom:true,sheet:false},'뗌');
  await back(p);await si(p,{open:true,zoom:false,hash:'#sim'},'뒤로');await back(p);await si(p,{open:false},'둘째');});
 await t('대전 연습: 나가기 창',async p=>{await start(p);await ready(p);await p.click('#sim [data-x="quit"]');await p.waitForTimeout(150);await p.click('#sim [data-q="hide"]');await p.waitForTimeout(500);await si(p,{open:false,hash:''},'나감');await back(p);ex(p.url()===START,'남은 칸 '+p.url());});
 await t('대전 연습: 주소로 열고 나가기',async p=>{await go(p,'#sim');await p.locator('#sim [data-x="start"]').click();await ready(p);await p.click('#sim [data-x="quit"]');await p.waitForTimeout(150);await p.click('#sim [data-q="hide"]');await p.waitForTimeout(600);await si(p,{open:false,hash:''},'나감');});
})));
await b.close();console.log('통과',ok,'실패',fails.length);console.log(fails.join('\n'));process.exit(fails.length?1:0);})();
