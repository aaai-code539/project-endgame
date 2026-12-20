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
 a.rows.slice(0,250).forEach(function(r){var c=el('article','candidate'),h=el('div','candidate-head'),w=el('span','word',r.word),tag=el('span','tag',r.outcome|| (r.replyCount===0?'사전상 즉시 막힘':'응수 '+r.replyCount+'개'));if(r.outcome==='승리 경로'||r.replyCount===0)tag.className+=' win';if(r.outcome==='패배 경로')tag.className+=' warning';h.appendChild(w);h.appendChild(tag);c.appendChild(h);var labels=[];if(r.mandatory)labels.push('필수 공격');if(r.mainRoute)labels.push('주요 루트');if(r.rareRoute)labels.push('희귀 루트');if(r.attackDepth!==null)labels.push('공격 깊이 '+r.attackDepth);if(r.defenseDepth!==null)labels.push('방어 깊이 '+r.defenseDepth);if(r.turn&&r.turn.length)labels.push('돌림 '+r.turn.join('/'));c.appendChild(el('p','', '다음 음절: '+r.nextSyllable+' · '+(labels.join(' / ')||'전략 메타데이터 없음')+(r.replies.length?' · 응수 예시: '+r.replies.join(', '):'')));if(r.line&&r.line.length)c.appendChild(el('p','route-line','예상 최선 수순: '+r.word+' → '+r.line.join(' → ')+' · '+(r.proof||'')+(r.exact?' · 분류 데이터로 확인':' · 제한 탐색')));box.appendChild(c);});
 if(!a.rows.length)box.appendChild(el('div','notice','현재 사전에서 후보를 찾지 못했습니다.'));
}
function analyzeRoute(){
 if(!engine){$('routeCheck').textContent='데이터 로딩을 기다려 주세요.';return;}
 var ws=wordsFromRoute();if(!ws.length){$('routeCheck').textContent='진행 단어를 먼저 입력하세요.';return;}
 for(var i=0;i<ws.length;i++){if(!engine.wordSet[ws[i]]){$('routeCheck').textContent='사전에 없는 단어: '+ws[i];$('routeCheck').className='notice warning';return;}if(i&&!canFollow(ws[i-1],ws[i])){$('routeCheck').textContent=ws[i-1]+' 다음에 '+ws[i]+'는 연결되지 않습니다.';$('routeCheck').className='notice warning';return;}}
 $('routeBest').textContent='계산 중…';$('routeStats').textContent='상대의 전략 응수와 다음 수순을 역방향으로 계산합니다.';$('routeResult').textContent='수순 탐색 중 · 승패가 확인되지 않은 가지는 미확정으로 남깁니다.';
 var next=last(ws[ws.length-1]),used=Object.create(null);ws.forEach(function(w){used[w]=1;});
 var status=engine.syllables||{},winSet=Object.create(null),lossSet=Object.create(null);
 function loadSet(src,dst){var ds=src&&src.depths||{};Object.keys(ds).forEach(function(d){(ds[d]||[]).forEach(function(s){dst[s]=+d;});});}
 loadSet(status['승리'],winSet);loadSet(status['패배'],lossSet);
 function copyUsed(src,word){var out=Object.create(null),k;for(k in src)if(Object.prototype.hasOwnProperty.call(src,k))out[k]=1;if(word)out[word]=1;return out;}
 function strategicMoves(s,prev,u,limit){
  var out=[],seen=Object.create(null);
  function add(w){if(!w||u[w]||seen[w]||!engine.wordSet[w]||!engine.canStart(s,w)||out.length>=limit)return;seen[w]=1;out.push(w);}
  // 반복/되돌림 데이터는 일반 후보보다 먼저 반영한다.
  (engine.turnSet[prev]||[]).forEach(add);
  (engine.mustAttack[s]||[]).forEach(add);
  var groups=[engine.attack[s],engine.defense[s]],g,ds,d;
  for(g=0;g<groups.length;g++){ds=groups[g]&&groups[g].depths||{};Object.keys(ds).sort(function(x,y){return +x-+y;}).forEach(function(x){(ds[x]||[]).forEach(add);});}
  (engine.mainRoutes[s]||[]).forEach(add);(engine.rareRoutes[s]||[]).forEach(add);
  // 전략 데이터가 비어 있는 음절은 사전 후보 일부만 탐색한다. 이 가지는 완전탐색으로 간주하지 않는다.
  if(out.length<Math.min(8,limit)){var fallback=engine.candidates(s,u,0);for(var j=0;j<fallback.length&&out.length<Math.min(8,limit);j++)add(fallback[j]);}
  return out;
 }
 var rootMoves=strategicMoves(next,ws[ws.length-1],used,300),allRoot=engine.candidates(next,used,5000),rootSeen=Object.create(null);
 rootMoves.forEach(function(w){rootSeen[w]=1;});
 // 전략 데이터 밖의 수를 완전히 누락하지 않도록 사전 후보도 제한 표본으로 포함한다.
 var stride=Math.max(1,Math.ceil(allRoot.length/100));
 for(var ri=0;ri<allRoot.length&&rootMoves.length<300;ri+=stride){var rw=allRoot[ri];if(!rootSeen[rw]){rootSeen[rw]=1;rootMoves.push(rw);}}
 var rows=[],pos=0,totalNodes=0;
 function solvePosition(s,prev,u,depth,budget,memo){
  var keys=Object.keys(u).sort(),key=s+'|'+prev+'|'+keys.join(',');
  if(memo[key]!==undefined)return memo[key];
  if(lossSet[s]!==undefined)return {v:-1,line:[],proof:'패배 음절 분류',complete:true};
  if(winSet[s]!==undefined)return {v:1,line:[],proof:'승리 음절 분류',complete:true};
  if(engine.countCandidates(s,u,1)===0)return {v:-1,line:[],proof:'합법 응수 없음',complete:true};
  if(depth>=8||budget.n>=budget.max)return {v:0,line:[],proof:'탐색 한도',complete:false};
  budget.n++;
  var moves=strategicMoves(s,prev,u,40);
  if(!moves.length)return {v:0,line:[],proof:'전략 후보 없음',complete:false};
  var best=null,unknown=false,allWin=true;
  for(var mi=0;mi<moves.length;mi++){
   var m=moves[mi],child=solvePosition(last(m),m,copyUsed(u,m),depth+1,budget,memo),v=-child.v;
   if(v===1){best={v:1,line:[m].concat(child.line),proof:child.complete?'상대 강제 패배 경로':'승리 가능 경로(미완전)',complete:child.complete};break;}
   if(v!==-1)unknown=true;
   if(v!==1)allWin=false;
   if(!best||v>best.v)best={v:v,line:[m].concat(child.line),proof:child.proof,complete:child.complete};
  }
  if(best&&best.v===1)memo[key]=best;
  else if(!unknown&&allWin)memo[key]={v:-1,line:best?best.line:[],proof:'검토한 모든 전략 응수에서 패배',complete:false};
  else memo[key]=best||{v:0,line:[],proof:'미확정',complete:false};
  return memo[key];
 }
 function batch(){
  var stop=Math.min(pos+3,rootMoves.length);
  for(;pos<stop;pos++){
   var w=rootMoves[pos],after=copyUsed(used,w),budget={n:0,max:420},memo=Object.create(null);
   var childResult=solvePosition(last(w),w,after,1,budget,memo),result={v:-childResult.v,line:childResult.line,proof:childResult.proof,complete:childResult.complete};totalNodes+=budget.n;
   var m=engine.tactical[next+'|'+w]||{},replies=engine.candidates(last(w),after,8);
   rows.push({word:w,nextSyllable:last(w),replyCount:engine.countCandidates(last(w),after,3000),replies:replies,attackDepth:m.attackDepth==null?null:m.attackDepth,defenseDepth:m.defenseDepth==null?null:m.defenseDepth,mandatory:!!m.mandatory,mainRoute:!!m.mainRoute,rareRoute:!!m.rareRoute,turn:engine.turnSet[w]||[],outcome:result.v===1?'승리 경로':result.v===-1?'패배 경로':'미확정',line:result.line,proof:result.proof,nodes:budget.n,exact:result.complete});
  }
  if(pos<rootMoves.length){setTimeout(batch,0);return;}
  rows.sort(function(a,b){var rank={'승리 경로':0,'미확정':1,'패배 경로':2};if(rank[a.outcome]!==rank[b.outcome])return rank[a.outcome]-rank[b.outcome];if(a.line.length!==b.line.length)return a.line.length-b.line.length;if(a.replyCount!==b.replyCount)return a.replyCount-b.replyCount;return a.word.localeCompare(b.word,'ko');});
  showRows({candidateCount:allRoot.length,rows:rows});
  var r=rows[0],wins=rows.filter(function(x){return x.outcome==='승리 경로'&&x.exact;}).length,losses=rows.filter(function(x){return x.outcome==='패배 경로';}).length;
  if(r){$('routeBest').textContent=r.word;$('routeStats').textContent=r.outcome+' · 예상 수순 '+([r.word].concat(r.line).join(' → '))+' · '+r.nodes+'개 노드';}
  else{$('routeBest').textContent='후보 없음';$('routeStats').textContent='현재 음절에서 사용할 수 있는 단어가 없습니다.';}
  $('routeResult').textContent='전략 후보 '+rootMoves.length+'개 / 사전 후보 최대 5,000개 중 표본 포함 · 확정 승리 '+wins+'개 · 패배 경로 '+losses+'개 · 총 '+totalNodes+'개 노드. 미확정은 안전하다는 뜻이 아닙니다.';
 }
 if(!rootMoves.length){$('routeBest').textContent='후보 없음';$('routeStats').textContent='현재 음절에서 사용할 수 있는 단어가 없습니다.';return;}
 setTimeout(batch,0);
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
 var used=Object.create(null);duel.used.forEach(function(x){used[x]=1;});
 var source=duel.need?engine.candidates(duel.need,used,0):[];
 var pool=[],seen=Object.create(null),keys=Object.keys(engine.tactical),i,key,p,w;
 function add(x){if(x&&!used[x]&&engine.wordSet[x]&&!seen[x]&&(!duel.need||engine.canStart(duel.need,x))&&pool.length<140){seen[x]=1;pool.push(x);}}
 // 전술 단어를 먼저 넣고, 현재 음절의 실제 후보도 빠짐없이 포함한다.
 for(i=0;i<keys.length&&pool.length<100;i++){key=keys[i];p=key.split('|');if(p.length===2)add(p[1]);}
 for(i=0;i<source.length&&pool.length<140;i++)add(source[i]);
 if(!pool.length){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다. 당신의 승리입니다.');return;}
 $('duelStatus').textContent='BOT 계산 중 · 후보 '+pool.length+'개와 후속 강제 패배 루트 분석';renderDuel();
 var rows=[],pos=0;
 function copyUsed(src,word){var out=Object.create(null),k;for(k in src)if(Object.prototype.hasOwnProperty.call(src,k))out[k]=1;if(word)out[word]=1;return out;}
 function movesAt(s,u){
  var all=engine.candidates(s,u,0),out=[],mark=Object.create(null),j;
  function put(x){if(x&&!u[x]&&!mark[x]&&engine.wordSet[x]&&engine.canStart(s,x)){mark[x]=1;out.push(x);}}
  // 핵심 전략 루트를 사전순 후보보다 먼저 탐색한다. 작은 음절은 그 뒤 나머지까지 전수 조사한다.
  (engine.mustAttack[s]||[]).forEach(function(x){put(x);});
  (engine.mainRoutes[s]||[]).forEach(function(x){put(x);});
  (engine.rareRoutes[s]||[]).forEach(function(x){put(x);});
  var groups=[engine.attack[s],engine.defense[s]];
  for(var g=0;g<groups.length;g++){var ds=groups[g]&&groups[g].depths||{};Object.keys(ds).sort(function(x,y){return +x-+y;}).forEach(function(d){(ds[d]||[]).forEach(put);});}
  if(all.length<=64){for(j=0;j<all.length;j++)put(all[j]);return out;}
  for(j=0;j<all.length&&out.length<48;j+=Math.max(1,Math.ceil(all.length/32)))put(all[j]);
  return out.slice(0,48);
 }
 function search(s,u,depth,budget,memo){
  var usedKeys=Object.keys(u).sort(),mk=s+'|'+usedKeys.join(',');
  if(memo[mk]!==undefined)return memo[mk];
  if(engine.countCandidates(s,u,1)===0)return {v:-1,complete:true,line:[]};
  if(depth>=8||budget.n>=budget.max)return {v:0,complete:false,line:[]};
  budget.n++;
  var moves=movesAt(s,u);
  if(!moves.length)return {v:0,complete:false,line:[]};
  var best=-2,bestLine=[],unknown=false,allLose=true,complete=true;
  for(var j=0;j<moves.length;j++){
   var child=search(last(moves[j]),copyUsed(u,moves[j]),depth+1,budget,memo),v=-child.v;
   if(!child.complete)complete=false;
   if(v===1){memo[mk]={v:1,complete:child.complete,line:[moves[j]].concat(child.line)};return memo[mk];}
   if(v===0)unknown=true;
   if(v!==-1)allLose=false;
   if(v>best){best=v;bestLine=[moves[j]].concat(child.line);}
  }
  var result;
  if(!unknown&&allLose&&complete)result={v:-1,complete:true,line:bestLine};
  else result={v:unknown?0:best,complete:false,line:bestLine};
  memo[mk]=result;return result;
 }
 function replyThreat(s,after){
  var found=Object.create(null),must=0,main=0,rare=0,attack=0,fatal=0,minAttack=999;
  function scan(list,kind){if(!list)return;for(var z=0;z<list.length;z++){var r=list[z];if(!r||after[r]||!engine.wordSet[r]||!engine.canStart(s,r)||found[r])continue;found[r]=1;if(kind==='must')must++;else if(kind==='main')main++;else if(kind==='rare')rare++;else attack++;var u=copyUsed(after,r);if(engine.countCandidates(last(r),u,1)===0)fatal++;}}
  scan(engine.mustAttack[s],'must');scan(engine.mainRoutes[s],'main');scan(engine.rareRoutes[s],'rare');
  var ag=engine.attack[s],ds=ag&&ag.depths||{};Object.keys(ds).forEach(function(d){if(+d<minAttack)minAttack=+d;scan(ds[d],'attack');});
  return {must:must,main:main,rare:rare,attack:attack,fatal:fatal,minAttack:minAttack};
 }
 function evaluate(){
  var stop=Math.min(pos+4,pool.length);
  for(;pos<stop;pos++){
   w=pool[pos];var after=copyUsed(used,w),next=last(w),budget={n:0,max:520},memo=Object.create(null);
   // root은 BOT의 수이므로, 다음 차례(상대)의 강제 승패를 반전한다.
   var opponent=search(next,after,0,budget,memo),rootValue=-opponent.v;
   var th=replyThreat(next,after),count=engine.countCandidates(next,after,3000);
   rows.push({word:w,next:next,value:rootValue,complete:opponent.complete,line:opponent.line,nodes:budget.n,th:th,count:count});
  }
  if(pos<pool.length){setTimeout(evaluate,0);return;}
  rows.sort(function(a,b){
   function rank(x){return x.value===1&&x.complete?0:x.value===0?1:x.value===1?2:3;}
   var ar=rank(a),br=rank(b);if(ar!==br)return ar-br;
   if(a.th.fatal!==b.th.fatal)return a.th.fatal-b.th.fatal;
   if(a.th.must!==b.th.must)return a.th.must-b.th.must;
   if(a.th.minAttack!==b.th.minAttack)return b.th.minAttack-a.th.minAttack;
   if(a.th.attack!==b.th.attack)return a.th.attack-b.th.attack;
   if(a.count!==b.count)return a.count-b.count;
   return a.word.localeCompare(b.word,'ko');
  });
  var best=rows[0];if(!best){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다.');return;}
  duel.used.push(best.word);duel.history.push({actor:'bot',word:best.word});duel.need=last(best.word);duel.turn='me';
  var verdict=best.value===1?(best.complete?'강제 승리 수순 확인':'승리 가능성(탐색 미완료)'):best.value===-1?'패배 위험 확인':'승패 미확정';
  $('duelStatus').textContent='봇: '+best.word+' · '+duel.need+' · '+verdict;
  $('duelReason').textContent='후속 탐색 '+best.nodes+'개 노드 · '+verdict+(best.line.length?' · 상대 최선 응수 예상: '+best.line.join(' → '):'')+' · 상대 즉시 막힘 응수 '+best.th.fatal+'개 · 필수 공격 '+best.th.must+'개 · 응수 '+best.count+'개'+(best.count>3000?' 이상':'')+'. 작은 음절은 전수 탐색하고, 후보가 많은 음절은 전략 후보 표본만 탐색합니다.';
  renderDuel();if(best.count===0)finishDuel('bot','당신이 이어갈 단어가 없습니다. 봇의 한방 승리입니다.');
 }
 setTimeout(evaluate,0);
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