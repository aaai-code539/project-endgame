(function(){'use strict';
var engine=null,data={},duel={active:false,need:'',used:[],turn:'me',history:[],player:0,bot:0},$=function(x){return document.getElementById(x);};
function norm(s){return String(s||'').trim().replace(/\s+/g,'');}
function last(w){return w.charAt(w.length-1);}
function canFollow(prev,next){return engine?engine.canStart(last(prev),next):last(prev)===next.charAt(0);}
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function wordsFromRoute(){return $('routeInput').value.trim().split(/[\s,，、>→-]+/).map(norm).filter(Boolean);}
function parseUsed(){return wordsFromRoute();}
function routeStatus(){
 var ws=wordsFromRoute(),bad=[],seen=Object.create(null),board=$('routePreview');board.innerHTML='';
 if(!ws.length){board.appendChild(el('div','empty-board','아직 입력된 단어가 없습니다.'));$('routeNext').textContent='—';$('routeTurn').textContent='진행 기록 없음';$('routeCheck').textContent='단어를 입력해 진행 기록을 추가하세요.';return;}
 var first=$('firstActor').value,meTurn=ws.length%2===0?first==='me':first!=='me';
 ws.forEach(function(w,i){if(i&&!canFollow(ws[i-1],w))bad.push((i+1)+'번째 단어 연결 오류');if(seen[w])bad.push('중복 사용: '+w);seen[w]=1;var actor=(i%2===0?first:(first==='me'?'opponent':'me'));var chip=el('div','move-chip '+(actor==='opponent'?'opponent-chip':'me-chip'));chip.appendChild(el('small','',actor==='opponent'?'상대':'나'));chip.appendChild(el('b','',w));board.appendChild(chip);});
 $('routeNext').textContent=last(ws[ws.length-1]);$('routeTurn').textContent=(meTurn?'내 차례':'상대 차례')+' · '+ws.length+'수 기록';
 $('routeCheck').textContent=bad.length?'확인 필요: '+bad.join(' / '):'진행 기록 정상 · '+ws.length+'개 단어';$('routeCheck').className=bad.length?'notice warning':'notice';
}
function addRouteWord(){
 var w=norm($('routeWordInput').value),ws=wordsFromRoute();if(!w){$('routeCheck').textContent='단어 전체를 입력하세요.';return;}
 if(!/^[가-힣]+$/.test(w)){$('routeCheck').textContent='완성된 한글 단어를 입력하세요.';$('routeCheck').className='notice warning';return;}
 if(ws.length&&!canFollow(ws[ws.length-1],w)){$('routeCheck').textContent='첫 음절이 '+last(ws[ws.length-1])+' 또는 두음법칙 변환 음절인 단어를 입력해야 합니다.';$('routeCheck').className='notice warning';return;}
 if(ws.indexOf(w)>=0){$('routeCheck').textContent='이미 사용한 단어입니다.';$('routeCheck').className='notice warning';return;}
 $('routeInput').value=(ws.length?ws.join(' ')+' ':'')+w;$('routeWordInput').value='';routeStatus();$('routeWordInput').focus();
}
function showRows(a){
 $('summary').textContent=a.candidateCount.toLocaleString()+'개 후보';var box=$('rows');box.innerHTML='';
 a.rows.slice(0,250).forEach(function(r){var c=el('article','candidate'),h=el('div','candidate-head'),w=el('span','word',r.word),tag=el('span','tag',r.replyCount===0?'사전상 즉시 막힘':'응수 '+r.replyCount+'개');if(r.replyCount===0)tag.className+=' win';h.appendChild(w);h.appendChild(tag);c.appendChild(h);var labels=[];if(r.mandatory)labels.push('필수 공격');if(r.mainRoute)labels.push('주요 루트');if(r.rareRoute)labels.push('희귀 루트');if(r.attackDepth!==null)labels.push('공격 깊이 '+r.attackDepth);if(r.defenseDepth!==null)labels.push('방어 깊이 '+r.defenseDepth);if(r.turn&&r.turn.length)labels.push('돌림 '+r.turn.join('/'));c.appendChild(el('p','', '다음 음절: '+r.nextSyllable+' · '+(labels.join(' / ')||'전략 메타데이터 없음')+(r.replies.length?' · 응수 예시: '+r.replies.join(', '):'')));box.appendChild(c);});
 if(!a.rows.length)box.appendChild(el('div','notice','현재 사전에서 후보를 찾지 못했습니다.'));
}
function analyzeRoute(){
 if(!engine){$('routeCheck').textContent='데이터 로딩을 기다려 주세요.';return;}
 var ws=wordsFromRoute();if(!ws.length){$('routeCheck').textContent='진행 단어를 먼저 입력하세요.';return;}
 for(var i=0;i<ws.length;i++){if(!engine.wordSet[ws[i]]){$('routeCheck').textContent='사전에 없는 단어: '+ws[i];$('routeCheck').className='notice warning';return;}if(i&&!canFollow(ws[i-1],ws[i])){$('routeCheck').textContent=ws[i-1]+' 다음에 '+ws[i]+'는 두음법칙을 적용해도 연결되지 않습니다.';$('routeCheck').className='notice warning';return;}}
 var next=last(ws[ws.length-1]),a=engine.analyze(next,ws),r=a.rows[0];$('notice').textContent='진행 기록 '+ws.length+'수 · 다음 음절 '+next+' · 사용 단어 '+ws.length+'개 제외';showRows(a);
 if(r){$('routeBest').textContent=r.word;$('routeStats').textContent='응수 '+r.replyCount+'개 · 다음 음절 '+r.nextSyllable+(r.replyCount===0?' · 사전상 즉시 막을 수 있는 수':' · 후보 우선순위 기준 최상위 수');}
 else{$('routeBest').textContent='후보 없음';$('routeStats').textContent='현재 음절에서 사용할 수 있는 단어가 없습니다.';}
 var sol=engine.solve(next,ws,{maxNodes:5000,maxDepth:50});
 $('routeResult').textContent='수순 평가: '+(sol.outcome==='WIN'?'현재 차례 승리 가능':sol.outcome==='LOSS'?'현재 차례 패배 위치':'승패 미확정')+' · '+sol.nodes.toLocaleString()+'개 상태 · '+sol.elapsedMs+'ms'+(sol.exact?' · 완전 탐색':' · 탐색 한도 내 결과');
}
function renderDuel(){
 $('duelPlayer').textContent=duel.player;$('duelBot').textContent=duel.bot;$('duelNeed').textContent=duel.need||'—';
 $('duelLog').innerHTML='';if(!duel.history.length)$('duelLog').appendChild(el('div','empty-board','대전을 시작하면 단어가 여기에 표시됩니다.'));duel.history.forEach(function(x,i){var row=el('div','move-chip '+(x.actor==='bot'?'opponent-chip':'me-chip'));row.appendChild(el('small','',x.actor==='bot'?'BOT':'나'));row.appendChild(el('b','',x.word));$('duelLog').appendChild(row);});
 $('duelWord').disabled=duel.active&&duel.turn!=='me';$('duelSubmit').disabled=duel.active&&duel.turn!=='me';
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
 if(!engine){$('duelStatus').textContent='사전 로딩을 기다려 주세요.';return;}
 if(!duel.active){
  duel.active=true;duel.need='';duel.used=[];duel.history=[];duel.turn=$('duelFirst').value;
  $('duelReason').textContent='대전이 시작되었습니다. 봇은 사전 후보와 상대 응수 수를 비교해 단어를 선택합니다.';
  $('duelStatus').textContent='대전 시작 · '+(duel.turn==='me'?'당신':'BOT')+' 선공';
  if(duel.turn==='bot'){$('duelWord').value='';renderDuel();botMove();return;}
  renderDuel();
 }
 if(duel.turn!=='me')return;
 var w=norm($('duelWord').value);
 if(!w){$('duelStatus').textContent='단어 전체를 입력하세요.';return;}
 if(duel.history.length&&!engine.canStart(duel.need,w)){$('duelStatus').textContent='첫 음절이 '+duel.need+' 또는 두음법칙 변환 음절인 단어를 입력해야 합니다.';return;}
 if(!engine.wordSet[w]){$('duelStatus').textContent='제공된 사전에 없는 단어입니다.';return;}
 if(duel.used.indexOf(w)>=0){$('duelStatus').textContent='이미 사용한 단어입니다.';return;}
 duel.used.push(w);duel.history.push({actor:'me',word:w});$('duelWord').value='';duel.need=last(w);duel.turn='bot';$('duelStatus').textContent='당신: '+w+' · 봇이 '+duel.need+' 응수를 계산 중';renderDuel();botMove();
}
function botMove(){
 if(!duel.active)return;
 var source=[],used=Object.create(null),best=null,bestScore=-1e9,notes=[],i,j,w,next,list,replyCount,meta,score,limit=50,scanLimit=700,all=[],priority=[],sampled=[],step,scanStep;
 duel.used.forEach(function(x){used[x]=1;});
 source=duel.need?engine.candidates(duel.need,used):engine.words;
 if(!source.length&&duel.need){source=(engine.index[duel.need]||[]).filter(function(x){return !used[x];});}
 if(!source.length){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다. 당신의 승리입니다.');$('duelReason').textContent='현재 음절 '+(duel.need||'(첫 수)')+'의 정확한 첫 음절 사전 검색에서도 미사용 단어가 없습니다. 사전 데이터 '+engine.words.length.toLocaleString()+'개를 확인했습니다.';return;}
 // Scan every legal candidate cheaply first; never let random sampling omit a one-shot or tactical attack.
 for(i=0;i<source.length;i++){
  w=norm(source[i]);if(!w||used[w])continue;
  next=last(w);var usedAfter=Object.create(null);Object.keys(used).forEach(function(k){usedAfter[k]=1;});usedAfter[w]=1;list=engine.candidates(next,usedAfter);replyCount=list.length;
  meta=engine.tactical[(duel.need||w.charAt(0))+'|'+w]||{};
  var row={word:w,next:next,replyCount:replyCount,meta:meta};all.push(row);
  if(replyCount===0||meta.mandatory||meta.attackDepth!=null||meta.mainRoute||meta.rareRoute)priority.push(row);
 }
 if(!all.length){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다. 당신의 승리입니다.');$('duelReason').textContent='현재 조건에서 사용할 수 있는 미사용 단어가 없습니다.';return;}
 // Add all immediate wins and all attack-data candidates first, then fill remaining slots from the ordinary pool.
 priority.sort(function(a,b){var az=a.replyCount===0?1:0,bz=b.replyCount===0?1:0;if(az!==bz)return bz-az;if(!!a.meta.mandatory!==!!b.meta.mandatory)return a.meta.mandatory?-1:1;var ad=a.meta.attackDepth==null?999:+a.meta.attackDepth,bd=b.meta.attackDepth==null?999:+b.meta.attackDepth;if(ad!==bd)return ad-bd;if(a.replyCount!==b.replyCount)return a.replyCount-b.replyCount;return a.word.localeCompare(b.word,'ko');});
 for(i=0;i<priority.length;i++)sampled.push(priority[i]);
 step=Math.max(1,Math.floor(all.length/limit));
 for(i=0;i<all.length&&sampled.length<Math.max(limit,priority.length);i+=step){var found=false;for(j=0;j<sampled.length;j++)if(sampled[j].word===all[i].word){found=true;break;}if(!found)sampled.push(all[i]);}
 for(i=0;i<sampled.length;i++){
  var item=sampled[i];w=item.word;replyCount=item.replyCount;meta=item.meta;score=0;
  // Look one full opponent turn ahead: reject moves that allow an immediate one-shot reply.
  var afterBot=Object.create(null),fatalReplies=[],oppMoves=null,oi,afterOpp;
  Object.keys(used).forEach(function(k){afterBot[k]=1;});afterBot[w]=1;oppMoves=engine.candidates(item.next,afterBot);
  for(oi=0;oi<oppMoves.length&&oi<30;oi++){
   afterOpp=Object.create(null);Object.keys(afterBot).forEach(function(k){afterOpp[k]=1;});afterOpp[oppMoves[oi]]=1;
   if(engine.candidates(last(oppMoves[oi]),afterOpp).length===0){fatalReplies.push(oppMoves[oi]);break;}
  }
  item.fatalReplies=fatalReplies;
  if(replyCount===0)score+=1000000000000;
  else if(fatalReplies.length)score-=1000000000000+fatalReplies.length*1000000;
  score-=replyCount*20;
  if(meta.mandatory)score+=10000000000;
  if(meta.attackDepth!=null)score+=Math.max(0,1000000000-(+meta.attackDepth)*1000000);
  if(meta.mainRoute)score+=100000000;
  if(meta.rareRoute)score+=50000000;
  if(meta.defenseDepth!=null)score-=Math.max(0,1000-(+meta.defenseDepth)*50);
  if((engine.turnSet[w]||[]).length)score+=100;
  score+=(sampled.length-i)/10000;
  if(notes.length<8)notes.push(w+': 예상 응수 '+replyCount+'개'+(fatalReplies.length?' / 즉시 패배 유도 응수 발견':' / 즉시 패배 유도 응수 없음')+(meta.mandatory?' / 필수 공격':'')+(meta.attackDepth!=null?' / 공격 깊이 '+meta.attackDepth:''));
  if(score>bestScore){bestScore=score;best=item;}
 }
 if(!best){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다. 당신의 승리입니다.');return;}
 w=best.word;duel.used.push(w);duel.history.push({actor:'bot',word:w});duel.need=last(w);duel.turn='me';
 $('duelStatus').textContent='봇: '+w+' · 다음 단어는 '+duel.need+'으로 시작해야 합니다.';
 $('duelReason').textContent=best.replyCount===0?'한방 승리 수 선택: '+w+' 뒤에 이어갈 수 있는 미사용 단어가 없습니다.':(best.fatalReplies&&best.fatalReplies.length?'상대의 즉시 한방 응수를 피할 수 없어 그중 위험이 가장 낮은 후보를 선택했습니다.':'상대의 다음 차례까지 검사해 즉시 한방 응수가 없는 수를 우선 선택했습니다.')+' 선택: '+w+' · 예상 응수 '+best.replyCount+'개 · 치명적 응수 '+(best.fatalReplies?best.fatalReplies.length:0)+'개. 후보 '+all.length+'개를 확인했습니다. 비교 예시: '+notes.join(' · ');
 renderDuel();
 if(best.replyCount===0){finishDuel('bot','당신이 이어갈 단어가 없습니다. 봇의 한방 승리입니다.');$('duelReason').textContent='한방 승리: '+w+' 다음 음절 '+duel.need+'으로 시작하는 미사용 단어가 0개입니다.';return;}
 $('duelWord').focus();
}
function undoDuel(){if(!duel.history.length)return;var removed=duel.history.pop();duel.used=duel.history.map(function(x){return x.word;});duel.active=true;duel.turn=removed.actor==='bot'?'bot':'me';duel.need=duel.history.length?last(duel.history[duel.history.length-1].word):'';$('duelStatus').textContent=(duel.turn==='bot'?'봇 차례입니다.':'당신 차례입니다.')+' 마지막 단어를 취소했습니다.';$('duelReason').textContent='마지막 수를 되돌렸습니다.';renderDuel();if(duel.turn==='bot')botMove();}
function resetDuel(){duel.active=false;duel.need='';duel.used=[];duel.history=[];duel.turn='me';$('duelStatus').textContent='대전이 초기화되었습니다.';$('duelReason').textContent='봇의 선택 단어와 판단 근거가 여기에 표시됩니다.';renderDuel();}
function download(name,text,type){var blob=new Blob([text],{type:type||'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
$('routeInput').addEventListener('input',routeStatus);$('routeAdd').onclick=addRouteWord;$('routeWordInput').addEventListener('keydown',function(e){if(e.key==='Enter')addRouteWord();});$('routeAnalyze').onclick=analyzeRoute;$('firstActor').onchange=routeStatus;
$('routeUndo').onclick=function(){var ws=wordsFromRoute();ws.pop();$('routeInput').value=ws.join(' ');routeStatus();};
$('routeClear').onclick=function(){$('routeInput').value='';$('routeWordInput').value='';$('routeBest').textContent='분석 대기 중';$('routeStats').textContent='수 분석을 실행하면 최적 후보와 승리 가능성을 표시합니다.';$('routeResult').textContent='분석 대기 중';routeStatus();};
Promise.all(['words.txt','attack.json','defense.json','must-attack.json','main-routes.json','rare-routes.json','turns.json','syllables.json','manifest.json'].map(function(f){return fetch('data/'+f).then(function(r){if(!r.ok)throw Error(f);return f.endsWith('.txt')?r.text():r.json();});})).then(function(v){data.words=v[0].split(/\r?\n/).filter(Boolean);data.attack=v[1];data.defense=v[2];data.mustAttack=v[3];data.mainRoutes=v[4];data.rareRoutes=v[5];data.turns=v[6];data.syllables=v[7];data.manifest=v[8];engine=new EndgameEngine(data);$('loadState').textContent='데이터 준비 완료';$('datasetInfo').textContent=data.words.length.toLocaleString()+'개 고유 단어 · 8종 원본 데이터 통합';$('stats').innerHTML='';[['전체 단어',data.words.length],['공격 음절',Object.keys(data.attack).length],['방어 음절',Object.keys(data.defense).length],['필수 공격',Object.keys(data.mustAttack).length],['주요 루트',Object.keys(data.mainRoutes).length],['희귀 루트',Object.keys(data.rareRoutes).length],['돌림 패턴',data.turns.length],['승리 음절',Object.keys(data.syllables['승리'].depths).length],['패배 음절',Object.keys(data.syllables['패배'].depths).length],['순환 음절',Object.keys(data.syllables['순환'].depths).length],['루트 음절',Object.keys(data.syllables['루트'].categories).length]].forEach(function(x){var d=el('div','stat');d.appendChild(el('small','',x[0]));d.appendChild(el('b','',Number(x[1]).toLocaleString()));$('stats').appendChild(d);});routeStatus();}).catch(function(e){$('loadState').textContent='데이터 로딩 실패';$('notice').textContent='데이터 파일 로딩 실패: '+e.message+' · GitHub Pages에서 실행하세요.';});
$('duelReset').onclick=resetDuel;$('duelUndo').onclick=undoDuel;$('duelSubmit').onclick=submitDuelWord;$('duelWord').addEventListener('keydown',function(e){if(e.key==='Enter')submitDuelWord();});
$('exportUsed').onclick=function(){download('used-words.txt',wordsFromRoute().join('\n'),'text/plain');};$('exportData').onclick=function(){download('endgame-dataset-manifest.json',JSON.stringify(data.manifest,null,2));};
})();