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
 for(var i=0;i<ws.length;i++){if(!engine.wordSet[ws[i]]){$('routeCheck').textContent='사전에 없는 단어: '+ws[i];$('routeCheck').className='notice warning';return;}if(i&&!canFollow(ws[i-1],ws[i])){$('routeCheck').textContent=ws[i-1]+' 다음에 '+ws[i]+'는 연결되지 않습니다.';$('routeCheck').className='notice warning';return;}}
 $('routeBest').textContent='계산 중…';$('routeStats').textContent='후보를 제한된 작업 단위로 평가합니다.';$('routeResult').textContent='메인 화면을 유지하며 후보를 계산합니다.';
 var next=last(ws[ws.length-1]),used=Object.create(null);ws.forEach(function(w){used[w]=1;});
 var source=engine.candidates(next,used,5000),pool=[],seen=Object.create(null),max=500,step=Math.max(1,Math.ceil(source.length/max));
 for(var j=0;j<source.length&&pool.length<max;j+=step){if(!seen[source[j]]){seen[source[j]]=1;pool.push(source[j]);}}
 var rows=[],pos=0;
 function batch(){
  var end=Math.min(pos+12,pool.length);
  for(;pos<end;pos++){var w=pool[pos],after=Object.create(null);ws.forEach(function(x){after[x]=1;});after[w]=1;var replies=engine.candidates(last(w),after,8),replyCount=engine.countCandidates(last(w),after,3000),m=engine.tactical[next+'|'+w]||{};
   rows.push({word:w,nextSyllable:last(w),replyCount:replyCount,replies:replies.slice(0,8),attackDepth:m.attackDepth==null?null:m.attackDepth,defenseDepth:m.defenseDepth==null?null:m.defenseDepth,mandatory:!!m.mandatory,mainRoute:!!m.mainRoute,rareRoute:!!m.rareRoute,turn:engine.turnSet[w]||[]});
  }
  if(pos<pool.length){setTimeout(batch,0);return;}
  rows.sort(function(a,b){if((a.replyCount===0)!==(b.replyCount===0))return a.replyCount===0?-1:1;if(a.mandatory!==b.mandatory)return a.mandatory?-1:1;if(a.attackDepth!=null&&b.attackDepth!=null&&a.attackDepth!==b.attackDepth)return a.attackDepth-b.attackDepth;if(a.replyCount!==b.replyCount)return a.replyCount-b.replyCount;return a.word.localeCompare(b.word,'ko');});
  showRows({candidateCount:source.length,rows:rows});
  var r=rows[0];if(r){$('routeBest').textContent=r.word;$('routeStats').textContent='응수 '+r.replyCount+'개 · 다음 음절 '+r.nextSyllable+' · '+(pool.length<source.length?'표본 ':'')+pool.length+'개 평가';}
  else{$('routeBest').textContent='후보 없음';$('routeStats').textContent='현재 음절에서 사용할 수 있는 단어가 없습니다.';}
  $('routeResult').textContent='수순 평가: '+(r&&r.replyCount===0?'즉시 막을 수 있는 후보 발견':'휴리스틱 평가 완료')+' · '+pool.length+'/'+source.length+'개 평가 · 완전탐색 승리 판정은 실행하지 않음';
 }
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
 var source=duel.need?engine.candidates(duel.need,used,5000):engine.words;
 if(!source.length){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다. 당신의 승리입니다.');return;}
 var winDepth=Object.create(null),lossDepth=Object.create(null),sec=engine.syllables||{};
 function loadDepth(target,obj){var depths=obj&&obj.depths||{};Object.keys(depths).forEach(function(d){(depths[d]||[]).forEach(function(s){target[s]=+d;});});}
 loadDepth(winDepth,sec['승리']);loadDepth(lossDepth,sec['패배']);
 var pool=[],seen=Object.create(null),tacticalKeys=Object.keys(engine.tactical),i,w,key,parts;
 function add(x){if(x&&!used[x]&&engine.wordSet[x]&&!seen[x]&&pool.length<650){seen[x]=1;pool.push(x);}}
 // 1순위: 상대에게 패배 음절을 넘기는 후보를 사전 전체 표본보다 먼저 확보한다.
 for(i=0;i<source.length&&pool.length<500;i++)if(lossDepth[last(source[i])]!==undefined)add(source[i]);
 // 공격/방어/필수 공격/주요 루트의 전술 단어도 후보에 포함한다.
 for(i=0;i<tacticalKeys.length&&pool.length<600;i++){
  key=tacticalKeys[i];parts=key.split('|');
  if(parts.length===2&&(!duel.need||engine.canStart(duel.need,parts[1])))add(parts[1]);
 }
 var stride=Math.max(1,Math.ceil(source.length/350));
 for(i=0;i<source.length&&pool.length<650;i+=stride)add(source[i]);
 if(!pool.length){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다. 당신의 승리입니다.');return;}
 $('duelStatus').textContent='BOT 계산 중 · 승패 음절 분류와 전술 루트를 대조합니다.';renderDuel();
 var rows=[],pos=0;
 function tacticalReplies(s,afterBot){
  var found=Object.create(null),must=0,main=0,rare=0,attack=0,minAttack=999,fatal=0,forcedLoss=0,winningReplies=0;
  function inspect(list,kind){
   if(!list)return;
   for(var z=0;z<list.length;z++){
    var r=list[z];if(!r||afterBot[r]||!engine.wordSet[r]||!engine.canStart(s,r)||found[r])continue;
    found[r]=1;
    if(kind==='must')must++;else if(kind==='main')main++;else if(kind==='rare')rare++;else if(kind==='attack')attack++;
    var u=Object.create(null);Object.keys(afterBot).forEach(function(k){u[k]=1;});u[r]=1;
    var replyEnd=last(r);
    if(lossDepth[replyEnd]!==undefined)forcedLoss++;
    if(engine.countCandidates(replyEnd,u,1)===0)fatal++;
    var nextMust=engine.mustAttack[replyEnd]||[];
    for(var q=0;q<nextMust.length;q++)if(!u[nextMust[q]]&&engine.wordSet[nextMust[q]]&&engine.canStart(replyEnd,nextMust[q])){winningReplies++;break;}
   }
  }
  inspect(engine.mustAttack[s],'must');inspect(engine.mainRoutes[s],'main');inspect(engine.rareRoutes[s],'rare');
  var ag=engine.attack[s],depths=ag&&ag.depths||{};
  Object.keys(depths).forEach(function(d){if(+d<minAttack)minAttack=+d;inspect(depths[d],'attack');});
  return {must:must,main:main,rare:rare,attack:attack,minAttack:minAttack,fatal:fatal,forcedLoss:forcedLoss,winningReplies:winningReplies};
 }
 function evaluateBatch(){
  var end=Math.min(pos+8,pool.length);
  for(;pos<end;pos++){
   w=pool[pos];var afterBot=Object.create(null);Object.keys(used).forEach(function(k){afterBot[k]=1;});afterBot[w]=1;
   var next=last(w),replyCount=engine.countCandidates(next,afterBot,3000),threat=tacticalReplies(next,afterBot);
   var meta=engine.tactical[(duel.need||w.charAt(0))+'|'+w]||{};
   var win=winDepth[next],loss=lossDepth[next];
   rows.push({word:w,replyCount:replyCount,threat:threat,meta:meta,winDepth:win===undefined?null:win,lossDepth:loss===undefined?null:loss});
  }
  if(pos<pool.length){setTimeout(evaluateBatch,0);return;}
  rows.sort(function(a,b){
   // 상대가 패배 음절이나 필수 공격 루트로 응수하는 수를 먼저 제거한다.
   if(a.threat.forcedLoss!==b.threat.forcedLoss)return a.threat.forcedLoss-b.threat.forcedLoss;
   if(a.threat.winningReplies!==b.threat.winningReplies)return a.threat.winningReplies-b.threat.winningReplies;
   if(a.threat.must!==b.threat.must)return a.threat.must-b.threat.must;
   function risk(x){
    if(x.lossDepth!==null)return 0;
    if(x.winDepth!==null)return 3+Math.max(0,16-x.winDepth)/16;
    return 1;
   }
   var ar=risk(a),br=risk(b);if(ar!==br)return ar-br;
   if(a.threat.fatal!==b.threat.fatal)return a.threat.fatal-b.threat.fatal;
   if(a.threat.must!==b.threat.must)return a.threat.must-b.threat.must;
   if(a.threat.minAttack!==b.threat.minAttack)return b.threat.minAttack-a.threat.minAttack;
   if(a.threat.attack!==b.threat.attack)return a.threat.attack-b.threat.attack;
   if(a.threat.main!==b.threat.main)return a.threat.main-b.threat.main;
   if(a.threat.rare!==b.threat.rare)return a.threat.rare-b.threat.rare;
   if(a.replyCount!==b.replyCount)return a.replyCount-b.replyCount;
   // 분류되지 않은 음절은 안전하다고 간주하지 않는다. 주요 루트라는 이유만으로 우선하지 않는다.
   var am=a.meta.mandatory?1:0,bm=b.meta.mandatory?1:0;if(am!==bm)return bm-am;
   var ad=a.meta.attackDepth==null?999:+a.meta.attackDepth,bd=b.meta.attackDepth==null?999:+b.meta.attackDepth;
   if(ad!==bd)return ad-bd;
   return a.word.localeCompare(b.word,'ko');
  });;
  var best=rows[0];if(!best){finishDuel('me','봇이 이어갈 단어를 찾지 못했습니다.');return;}
  duel.used.push(best.word);duel.history.push({actor:'bot',word:best.word});duel.need=last(best.word);duel.turn='me';
  var t=best.threat,category=best.lossDepth!==null?'상대 패배 음절(깊이 '+best.lossDepth+')':best.winDepth!==null?'상대 승리 음절(깊이 '+best.winDepth+')':'미분류 음절';
  $('duelStatus').textContent='봇: '+best.word+' · '+duel.need+' · '+category;
  $('duelReason').textContent='선택 '+best.word+' · 끝 음절 '+duel.need+' = '+category+' · 상대 즉시 패배 응수 '+t.fatal+'개 · 필수 공격 '+t.must+'개 · 상대 패배 음절 응수 '+t.forcedLoss+'개 · 필수 공격 응수 '+t.winningReplies+'개 · 공격 데이터 '+t.attack+'개 · 응수 '+best.replyCount+'개(3,000 초과 시 하한값). 음절 분류를 우선한 전술 휴리스틱이며 전체 게임의 완전탐색 증명은 아님.';
  renderDuel();if(best.replyCount===0)finishDuel('bot','당신이 이어갈 단어가 없습니다. 봇의 한방 승리입니다.');
 }
 setTimeout(evaluateBatch,0);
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