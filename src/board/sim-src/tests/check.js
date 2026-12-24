const path = require('path').join(__dirname, '..') + '/';
global.SIM_DB=require(path+'db.json');const X=require(path+'core.js');const D=require(path+'cards.js')(X);X.setDefs(D);
const db=X.DB; const out=[];
const has=(d,...ks)=>ks.some(k=>d[k]!==undefined);
const kwHas=(d,k,inh)=>inh?((d.ikw&&d.ikw[k])||d.ikwf):((d.kw&&d.kw[k])||d.kwf);
const KW={ブロッカー:'blocker',ジャミング:'jamming',貫通:'pierce',再起動:'reboot',道連れ:'retaliation',速攻:'rush'};
for(const [no,c] of Object.entries(db)){
  const d=D[no]; if(!d){continue;}
  const e=c.eff||'', i=c.inh||''; const miss=[];
  const t=c.type;
  if(/【登場時】/.test(e)&&!has(d,'onPlay')) miss.push('登場時→onPlay');
  if(/【進化時】/.test(e)&&!has(d,'onEvo')) miss.push('進化時→onEvo');
  if(/【進化時】/.test(i)) miss.push('inh 進化時?');
  if(/【アタック時】/.test(e)&&!has(d,'onAttack')) miss.push('アタック時→onAttack');
  if(/【アタック時】/.test(i)&&!has(d,'iOnAttack')) miss.push('inh アタック時→iOnAttack');
  if(/【消滅時】/.test(e)&&!has(d,'onDelete')) miss.push('消滅時→onDelete');
  if(/【消滅時】/.test(i)&&!has(d,'iOnDelete')) miss.push('inh 消滅時→iOnDelete');
  if(/【セキュリティ】/.test(e)&&!has(d,'security')) miss.push('セキュリティ→security');
  if(/【メイン】/.test(e)&&t==='option'&&!has(d,'use')) miss.push('option メイン→use');
  if(/【メイン】/.test(e)&&t!=='option'&&!has(d,'mainAct','burst')) miss.push('メイン→mainAct/burst');
  if(/【自分のターン開始時】/.test(e)&&!has(d,'startTurn')) miss.push('ターン開始時→startTurn');
  if(/【自分のメインフェイズ開始時】/.test(e)&&!has(d,'startMain')) miss.push('メイン開始時→startMain');
  if(/【自分のターン終了時】/.test(e)&&!has(d,'endTurn')) miss.push('ターン終了時→endTurn');
  if(/デジバースト/.test(e)&&!has(d,'burst')) miss.push('デジバースト→burst');
  if(/吸収進化/.test(e)&&!has(d,'absorb')) miss.push('吸収進化→absorb');
  for(const [jp,k] of Object.entries(KW)){
    if(new RegExp('≪'+jp).test(e) && !kwHas(d,k,false) && !/得る|与える|持つ|を持つ/.test(e.split('≪'+jp)[1]?.slice(0,30)||'') ) miss.push(jp+'→kw.'+k);
    if(new RegExp('≪'+jp).test(i) && !kwHas(d,k,true) && !/得る|与える|持つ/.test(i.split('≪'+jp)[1]?.slice(0,30)||'')) miss.push('inh '+jp+'→ikw.'+k);
  }
  if(/(セキュリティアタック|Sアタック)[+＋]/.test(e)&&!has(d,'sa')) miss.push('SA+→sa');
  if(/(セキュリティアタック|Sアタック)[+＋]/.test(i)&&!has(d,'isa')) miss.push('inh SA+→isa');
  if(/DP[+＋]\d/.test(i)&&!has(d,'idp')&&!/得る|このターン|ターンの間/.test(i)) miss.push('inh DP+→idp');
  if(/DP[+＋]\d/.test(e)&&/【(自分のターン|お互いのターン|相手のターン)】[^【]*このデジモンのDP[+＋]/.test(e)&&!has(d,'dp')) miss.push('DP+→dp');
  if(miss.length) out.push(no+' '+(c.kr||c.jp)+' ['+t+'] '+miss.join(', ')+'\n   E:'+e.replace(/\n/g,' ')+'\n   I:'+i.replace(/\n/g,' '));
}
console.log(out.join('\n')); console.log('cards',Object.keys(db).length,'flagged',out.length);
