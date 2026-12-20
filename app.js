(function(){'use strict';
var engine=null,data={},$=function(x){return document.getElementById(x);};
function norm(s){return String(s||'').trim().replace(/\\s+/g,'');}
function last(w){return w.charAt(w.length-1);}
function el(tag,cls,txt){var n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function wordsFromRoute(){return $('routeInput').value.trim().split(/[\\s,，、>→-]+/).map(norm).filter(Boolean);}
function parseUsed(){return $('used').value.split(/[\\s,，、]+/).map(norm).filter(Boolean);}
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
 var a=engine.analyze(next,ws);$('syllable').value=next;$('used').value=ws.join('\n');
 $('notice').textContent='진행 기록 '+ws.length+'수 · 다음 음절 '+next+' · 이미 사용한 단어 '+ws.length+'개 제외';
 showRows(a);
 var r=engine.solve(next,ws,{maxNodes:30000,maxDepth:80});
 $('routeResult').textContent='현재 차례 기준: '+(r.outcome==='WIN'?'필승 수 존재':r.outcome==='LOSS'?'필승 수 없음':'미확정')+' · '+r.nodes.toLocaleString()+'개 상태 · '+r.elapsedMs+'ms'+(r.exact?' · 완전 탐색':' · 탐색 한도 내 결과');
}
function show(){var s=$('syllable').value.trim();if(!s||s.length!==1){$('notice').textContent='시작 음절 한 글자를 입력하세요.';return;}var a=engine.analyze(s,parseUsed());$('notice').textContent='현재 음절 '+s+' · 이미 사용한 단어 '+a.usedCount+'개 · 사전 기준 후보 '+a.candidateCount+'개';showRows(a);}
function solve(){var s=$('syllable').value.trim();if(!s||s.length!==1){$('notice').textContent='시작 음절 한 글자를 입력하세요.';return;}var r=engine.solve(s,parseUsed(),{maxNodes:30000,maxDepth:80});$('notice').textContent='탐색 결과: '+(r.outcome==='WIN'?'현재 플레이어 필승 수 존재':r.outcome==='LOSS'?'현재 플레이어 필승 수 없음':'미확정')+' · '+r.nodes.toLocaleString()+'개 상태 · '+r.elapsedMs+'ms'+(r.reason?' · '+r.reason:'')+(r.exact?' · 완전 탐색':' · 탐색 한도 내 결과');}
function download(name,text,type){var blob=new Blob([text],{type:type||'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
$('routeInput').addEventListener('input',routeStatus);$('routeAnalyze').onclick=analyzeRoute;
$('routeUndo').onclick=function(){var ws=wordsFromRoute();ws.pop();$('routeInput').value=ws.join(' ');routeStatus();};
$('routeClear').onclick=function(){$('routeInput').value='';$('routeResult').textContent='분석 대기 중';routeStatus();};
Promise.all(['words.txt','attack.json','defense.json','must-attack.json','main-routes.json','rare-routes.json','turns.json','syllables.json','manifest.json'].map(function(f){return fetch('data/'+f).then(function(r){if(!r.ok)throw Error(f);return f.endsWith('.txt')?r.text():r.json();});})).then(function(v){data.words=v[0].split(/\r?\n/).filter(Boolean);data.attack=v[1];data.defense=v[2];data.mustAttack=v[3];data.mainRoutes=v[4];data.rareRoutes=v[5];data.turns=v[6];data.syllables=v[7];data.manifest=v[8];engine=new EndgameEngine(data);$('loadState').textContent='데이터 준비 완료';$('datasetInfo').textContent=data.words.length.toLocaleString()+'개 고유 단어 · 8종 원본 데이터 통합';$('stats').innerHTML='';[['전체 단어',data.words.length],['공격 음절',Object.keys(data.attack).length],['방어 음절',Object.keys(data.defense).length],['필수 공격',Object.keys(data.mustAttack).length],['주요 루트',Object.keys(data.mainRoutes).length],['희귀 루트',Object.keys(data.rareRoutes).length],['돌림 패턴',data.turns.length],['승리 음절',Object.keys(data.syllables['승리'].depths).length],['패배 음절',Object.keys(data.syllables['패배'].depths).length],['순환 음절',Object.keys(data.syllables['순환'].depths).length],['루트 음절',Object.keys(data.syllables['루트'].categories).length]].forEach(function(x){var d=el('div','stat');d.appendChild(el('small','',x[0]));d.appendChild(el('b','',Number(x[1]).toLocaleString()));$('stats').appendChild(d);});routeStatus();}).catch(function(e){$('loadState').textContent='데이터 로딩 실패';$('notice').textContent='데이터 파일 로딩 실패: '+e.message+' · GitHub Pages에서 실행하세요.';});
$('analyze').onclick=show;$('solve').onclick=solve;$('clear').onclick=function(){$('syllable').value='';$('used').value='';$('rows').innerHTML='';$('summary').textContent='대기 중';$('notice').textContent='음절을 입력하고 분석을 실행하세요.';};
$('exportUsed').onclick=function(){download('used-words.txt',parseUsed().join('\n'),'text/plain');};$('exportData').onclick=function(){download('endgame-dataset-manifest.json',JSON.stringify(data.manifest,null,2));};
})();