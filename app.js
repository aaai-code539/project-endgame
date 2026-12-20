(function(){'use strict';
var engine=null,data={},duel={active:false,need:'',used:[],turn:'me',history:[],player:0,bot:0},$=function(x){return document.getElementById(x);};
function norm(s){return String(s||'').trim().replace(/\\s+/g,'');}
function last(w){return w.charAt(w.length-1);}
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function wordsFromRoute(){return $('routeInput').value.trim().split(/[\\s,，、>→-]+/).map(norm).filter(Boolean);}
function parseUsed(){return wordsFromRoute();}
function routeStatus(){
 var ws=wordsFromRoute(),bad=[],seen=Object.create(null),html=$('routePreview');html.innerHTML='';
 if(!ws.length){$('routeNext').textContent='—';$('routeTurn').textContent='진행 기록을 입력하세요';$('routeCheck').textContent='단어를 띄어쓰기로 구분해 입력하면 자동으로 루트가 만들어집니다.';return;}
 var chain=el('div','route-chain');
 ws.forEach(function(w,i){if(i){chain.appendChild(el('span','route-arrow','→'));}var chip=el('span','route-word',w);chain.appendChild(chip);if(i&&last(ws[i-1])!==w.charAt(0))bad.push((i+1)+'번째 '+w+'의 첫 음절이 직전 단어 끝 음절 '+last(ws[i-1])+'과 다름');if(seen[w])bad.push('중복 사용: '+w);seen[w]=1;});
 html.appendChild(chain);
 var next=last(ws[ws.length-1]);$('routeNext').textContent=next;var firstActor=$('firstActor').value,meTurn=(ws.length%2===0)?firstActor==='me':firstActor!=='me';$('routeTurn').textContent=(meTurn?'내 차례':'상대 차례')+' · '+ws.length+'수 기록';
 $('routeCheck').textContent=bad.length?'연결 확인 필요: '+bad.join(' / '):'연결 정상 · '+ws.length+'개 단어 기록 · 이미 사용한 단어는 탐색에서 제외';
 $('routeCheck').className=bad.length?'notice warning':'notice';
}
function showRows(a){
 $('summary').textContent=a.candidateCount.toLocaleString()+'개 후보';var box=$('rows');box.innerHTML='';
 a.rows.slice(0,250).forEach(function(r){var c=el('article','candidate'),h=el('div','candidate-head'),w=el('span','word',r.word),tag=el('span','tag',r.replyCount===0?'사전상 즉시 막힘':'응수 '+r.replyCount+'개');if(r.replyCount===0)tag.className+=' win';h.appendChild(w);h.appendChild(tag);c.appendChild(h);var labels=[];if(r.mandatory)labels.push('필수 공격');if(r.mainRoute)labels.push('주요 루트');if(r.rareRoute)labels.push('희귀 루트');if(r.attackDepth!==null)labels.push('공격 깊이 '+r.attackDepth);if(r.defenseDepth!==null)labels.push('방어 깊이 '+r.defenseDepth);if(r.turn&&r.turn.length)labels.push('돌림 '+r.turn.join('/'));c.appendChild(el('p','', '다음 음절: '+r.nextSyllable+' · '+(labels.join(' / ')||'전략 메타데이터 없음')+(r.replies.length?' · 응수 예시: '+r.replies.join(', '):'')));box.appendChild(c);});
 if(!a.rows.length)box.appendChild(el('div','notice','현재 사전에서 후보를 찾지 못했습니다.'));
}
function analyzeRoute(){
 if(!engine){$('routeCheck').textContent='데이터 로딩을 기다려 주세요.';return;}
 var ws=wordsFromRoute();if(!ws.length){$('routeCheck').textContent='진행 단어를 먼저 입력하세요.';return;}
 var bad=[];for(var i=1;i<ws.length;i++)if(last(ws[i-1])!==ws[i].charAt(0))bad.push(ws[i-1]+' 다음에 '+ws[i]+'는 연결되지 않음');
 if(bad.length){$('routeCheck').textContent=bad.join(' · ');$('routeCheck').className='notice warning';return;}
 var next=last(ws[ws.length-1]),used=Object.create(null);ws.forEach(function(w){used[w]=1;});
 var a=engine.analyze(next,ws);
 $('notice').textContent='진행 기록 '+ws.length+'수 · 다음 음절 '+next+' · 이미 사용한 단어 '+ws.length+'개 제외';
 showRows(a);
 var r=engine.solve(next,ws,{maxNodes:30000,maxDepth:80});
 $('routeResult').textContent='현재 차례 기준: '+(r.outcome==='WIN'?'필승 수 존재':r.outcome==='LOSS'?'필승 수 없음':'미확정')+' · '+r.nodes.toLocaleString()+'개 상태 · '+r.elapsedMs+'ms'+(r.exact?' · 완전 탐색':' · 탐색 한도 내 결과');
}
function renderDuel(){
 $('duelPlayer').textContent=duel.player;$('duelBot').textContent=duel.bot;$('duelNeed').textContent=duel.need||'첫 단어';
 $('duelLog').innerHTML='';duel.history.forEach(function(x,i){var row=el('div','duel-line '+(x.actor==='bot'?'bot-line':'me-line'));row.appendChild(el('b','',x.actor==='bot'?'BOT':'YOU'));row.appendChild(el('span','',x.word));$('duelLog').appendChild(row);});
 $('duelWord').disabled=!duel.active||duel.turn!=='me';$('duelSubmit').disabled=!duel.active||duel.turn!=='me';
 $('duelWord').placeholder=duel.history.length?'다음 음절 '+duel.need+'으로 시작하는 단어':'첫 단어를 입력하세요';
}
function finishDuel(winner,msg){
 duel.active=false;if(winner==='me')duel.player++;else if(winner==='bot')duel.bot++;
 $('duelStatus').textContent=msg;renderDuel();
}
function startDuel(){
 if(!engine){$('duelStatus').textContent='사전 로딩을 기다려 주세요.';return;}
 duel.active=true;duel.need='';duel.used=[];duel.history=[];duel.turn=$('duelFirst').value;
 $('duelReason').textContent='완성된 단어 전체를 입력하는 방식입니다. 봇은 사전 후보와 상대 응수 수를 비교해 단어를 선택합니다.';
 $('duelStatus').textContent='대전 진행 중 · '+(duel.turn==='me'?'당신':'봇')+' 선공';renderDuel();
 if(duel.turn==='bot')botMove();
 else $('duelWord').focus();
}
function submitDuelWord(){
 if(!duel.active||duel.turn!=='me')return;
 var w=norm($('duelWord').value);
 if(!w){$('duelStatus').textContent='단어 전체를 입력하세요.';return;}
 if(duel.history.length&&w.charAt(0)!==duel.need){$('duelStatus').textContent='첫 음절이 '+duel.need+'인 단어를 입력해야 합니다.';return;}
 if(!engine.wordSet[w]){$('duelStatus').textContent='제공된 사전에 없는 단어입니다.';return;}
 if(duel.used.indexOf(w)>=0){$('duelStatus').textContent='이미 사용한 단어입니다.';return;}
 duel.used.push(w);duel.history.push({actor:'me',word:w});$('duelWord').value='';duel.need=last(w);duel.turn='bot';$('duelStatus').textContent='당신: '+w+' · 봇이 '+duel.need+' 응수를 계산 중';renderDuel();botMove();
}
function botMove(){
 if(!duel.active)return;
 var rows=[],shortlist=[],notes=[],best=null,bestScore=-1e9;
 if(!duel.need){
  var words=engine.words,step=Math.max(1,Math.floor(words.length/500));
  for(var q=0;q<words.length;q+=step){var ow=norm(words[q]);if(ow&&!duel.used.includes(ow)){var ou=duel.used.concat([ow]),om=Object.create(null);ou.forEach(function(x){om[x]=1;});var or=engine.candidates(last(ow),om);shortlist.push({word:ow,nextSyllable:last(ow),replyCount:or.length,replies:or.slice(0,5),mandatory:false,attackDepth:null,mainRoute:false,rareRoute:false});if(shortlist.length>=500)break;}}
 }else{
  rows=engine.analyze(duel.need,duel.used).rows;shortlist=rows.slice(0,Math.min(14,rows.length));
 }
 if(!shortlist.length){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다. 당신의 승리입니다.');$('duelReason').textContent='현재 조건에서 사용할 수 있는 미사용 단어가 없습니다.';return;}
 for(var i=0;i<shortlist.length;i++){
  var r=shortlist[i],nextUsed=duel.used.concat([r.word]),sol=engine.solve(r.nextSyllable,nextUsed,{maxNodes:500,maxDepth:32});
  var score=0;
  if(sol.outcome==='LOSS'&&sol.exact)score+=100000;else if(sol.outcome==='LOSS')score+=500;else if(sol.outcome==='WIN'&&sol.exact)score-=100000;
  score-=r.replyCount*4;if(r.mandatory)score+=35;if(r.attackDepth!==null)score+=Math.max(0,20-r.attackDepth);
  if(r.mainRoute)score+=12;if(r.rareRoute)score+=6;if(r.replyCount===0)score+=200;
  notes.push(r.word+': 응수 '+r.replyCount+'개 / '+sol.outcome+(sol.exact?'(확정)':'(제한 탐색)'));
  if(score>bestScore){bestScore=score;best={row:r,solve:sol};}
 }
 if(!best)best={row:shortlist[0],solve:{outcome:'UNKNOWN',exact:false}};
 var chosen=best.row.word;duel.used.push(chosen);duel.history.push({actor:'bot',word:chosen});duel.need=last(chosen);duel.turn='me';
 $('duelStatus').textContent='봇: '+chosen+' · 다음 단어는 '+duel.need+'으로 시작해야 합니다.';
 $('duelReason').textContent='봇은 후보 '+shortlist.length+'개를 비교했습니다. '+(best.solve.outcome==='LOSS'?'선택한 수 뒤 상대의 필승 경로가 탐색상 발견되지 않았습니다.':best.solve.outcome==='WIN'?'선택한 수 뒤 상대에게 유리한 완전 탐색 결과가 있습니다.':'완전한 승패 판정은 나지 않아 응수 수와 전략 점수로 선택했습니다.')+' 비교 예시: '+notes.slice(0,5).join(' · ');
 renderDuel();
 var used=Object.create(null);duel.used.forEach(function(x){used[x]=1;});
 if(!engine.candidates(duel.need,used).length){finishDuel('bot','당신이 이어갈 단어가 없습니다. 봇의 승리입니다.');$('duelReason').textContent='현재 음절 '+duel.need+'으로 시작하는 미사용 단어가 없어 대전이 종료되었습니다.';return;}
 $('duelWord').focus();
}
function resetDuel(){duel.active=false;duel.need='';duel.used=[];duel.history=[];duel.turn='me';$('duelStatus').textContent='대전이 초기화되었습니다.';$('duelReason').textContent='봇의 판단 근거가 여기에 표시됩니다.';$('duelLog').innerHTML='';renderDuel();}
function download(name,text,type){var blob=new Blob([text],{type:type||'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
$('routeInput').addEventListener('input',routeStatus);$('routeAnalyze').onclick=analyzeRoute;
$('routeUndo').onclick=function(){var ws=wordsFromRoute();ws.pop();$('routeInput').value=ws.join(' ');routeStatus();};
$('routeClear').onclick=function(){$('routeInput').value='';$('routeResult').textContent='분석 대기 중';routeStatus();};
Promise.all(['words.txt','attack.json','defense.json','must-attack.json','main-routes.json','rare-routes.json','turns.json','syllables.json','manifest.json'].map(function(f){return fetch('data/'+f).then(function(r){if(!r.ok)throw Error(f);return f.endsWith('.txt')?r.text():r.json();});})).then(function(v){data.words=v[0].split(/\r?\n/).filter(Boolean);data.attack=v[1];data.defense=v[2];data.mustAttack=v[3];data.mainRoutes=v[4];data.rareRoutes=v[5];data.turns=v[6];data.syllables=v[7];data.manifest=v[8];engine=new EndgameEngine(data);$('loadState').textContent='데이터 준비 완료';$('datasetInfo').textContent=data.words.length.toLocaleString()+'개 고유 단어 · 8종 원본 데이터 통합';$('stats').innerHTML='';[['전체 단어',data.words.length],['공격 음절',Object.keys(data.attack).length],['방어 음절',Object.keys(data.defense).length],['필수 공격',Object.keys(data.mustAttack).length],['주요 루트',Object.keys(data.mainRoutes).length],['희귀 루트',Object.keys(data.rareRoutes).length],['돌림 패턴',data.turns.length],['승리 음절',Object.keys(data.syllables['승리'].depths).length],['패배 음절',Object.keys(data.syllables['패배'].depths).length],['순환 음절',Object.keys(data.syllables['순환'].depths).length],['루트 음절',Object.keys(data.syllables['루트'].categories).length]].forEach(function(x){var d=el('div','stat');d.appendChild(el('small','',x[0]));d.appendChild(el('b','',Number(x[1]).toLocaleString()));$('stats').appendChild(d);});routeStatus();}).catch(function(e){$('loadState').textContent='데이터 로딩 실패';$('notice').textContent='데이터 파일 로딩 실패: '+e.message+' · GitHub Pages에서 실행하세요.';});
$('duelStartBtn').onclick=startDuel;$('duelReset').onclick=resetDuel;$('duelSubmit').onclick=submitDuelWord;$('duelWord').addEventListener('keydown',function(e){if(e.key==='Enter')submitDuelWord();});
$('exportUsed').onclick=function(){download('used-words.txt',wordsFromRoute().join('\n'),'text/plain');};$('exportData').onclick=function(){download('endgame-dataset-manifest.json',JSON.stringify(data.manifest,null,2));};
})();