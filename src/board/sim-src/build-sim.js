// 사용법: node sim-src/build-sim.js  (board 폴더에서) → sim.js 생성
// 카드 수치·효과 원문 sim-src/db.json + core/cards/ai/ui 를 하나로 묶음. 현황판 build.js와 별개(매일 갱신이 덮어쓰지 않음).
const fs=require('fs'),p=require('path');const d=p.join(__dirname);
const r=f=>fs.readFileSync(p.join(d,f),'utf8').replace(/if \(typeof module !== "undefined"\) module\.exports = [^;]+;/g,'');
const db=fs.readFileSync(p.join(d,'db.json'),'utf8').replace(/</g,'\\u003c');
const out=`/* 알리시온 대전 시뮬레이터 (자동 생성: sim-src/build-sim.js) */\n(function(){\nconst SIM_DB=${db};\n${r('core.js')}\nconst SIM_CORE=CORE;\n${r('cards.js')}\nconst SIM_MAKE_DEFS=makeDefs;\n${r('ai.js')}\nconst SIM_MAKE_AI=makeAI;\n${r('ui.js')}\n})();\n`;
fs.writeFileSync(p.join(d,'..','sim.js'),out);console.log('sim.js',out.length,'bytes');
