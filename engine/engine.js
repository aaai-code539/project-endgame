(function(global){
'use strict';
function norm(s){return String(s||'').trim().replace(/\s+/g,'');}
function last(w){return w.charAt(w.length-1);}
function first(w){return w.charAt(0);}
function initials(s){var out=[s],c=s.charCodeAt(0),n=c-44032;if(n<0||n>11171)return out;var lead=Math.floor(n/588),vowel=Math.floor((n%588)/28),tail=n%28,alt=null;if(s==='름'){out.push('늠','음');return out;}if(lead===5){alt=([0,1,8,13,18,11].indexOf(vowel)>=0)?2:11;}else if(lead===2&&[6,12,17,20].indexOf(vowel)>=0){alt=11;}if(alt!==null){var code=44032+alt*588+vowel*28+tail;out.push(String.fromCharCode(code));}return out;}
function canStart(ending,word){return initials(ending).indexOf(first(word))>=0;}
function Engine(data){
 this.words=data.words||[]; this.attack=data.attack||{}; this.defense=data.defense||{};
 this.mustAttack=data.mustAttack||{}; this.mainRoutes=data.mainRoutes||{}; this.rareRoutes=data.rareRoutes||{};
 this.turns=data.turns||[]; this.syllables=data.syllables||{}; this.index=Object.create(null); this.wordSet=Object.create(null);
 for(var i=0;i<this.words.length;i++){var w=norm(this.words[i]);if(!w)continue;this.wordSet[w]=1;(this.index[first(w)]||(this.index[first(w)]=[])).push(w);}
 this.turnSet=Object.create(null);this.tactical=Object.create(null);
 function mark(s,w,field,value){var k=s+'|'+w;if(!this.tactical[k])this.tactical[k]={};this.tactical[k][field]=value;}
 var groups=[['attack',this.attack,'depths'],['defense',this.defense,'depths']];
 for(var g=0;g<groups.length;g++){var group=groups[g][1],field=groups[g][0];Object.keys(group).forEach(function(s){Object.keys(group[s].depths||{}).forEach(function(d){(group[s].depths[d]||[]).forEach(function(w){var k=s+'|'+w;if(!this.tactical[k])this.tactical[k]={};this.tactical[k][field+'Depth']=+d;},this);},this);},this);}
 Object.keys(this.mustAttack).forEach(function(s){(this.mustAttack[s]||[]).forEach(function(w){var k=s+'|'+w;if(!this.tactical[k])this.tactical[k]={};this.tactical[k].mandatory=true;},this);},this);
 Object.keys(this.mainRoutes).forEach(function(s){(this.mainRoutes[s]||[]).forEach(function(w){var k=s+'|'+w;if(!this.tactical[k])this.tactical[k]={};this.tactical[k].mainRoute=true;},this);},this);
 Object.keys(this.rareRoutes).forEach(function(s){(this.rareRoutes[s]||[]).forEach(function(w){var k=s+'|'+w;if(!this.tactical[k])this.tactical[k]={};this.tactical[k].rareRoute=true;},this);},this);
 for(i=0;i<this.turns.length;i++){var t=this.turns[i];(this.turnSet[t.word]||(this.turnSet[t.word]=[])).push(t.returnWord);}
}
Engine.prototype.initials=initials;Engine.prototype.canStart=canStart;Engine.prototype.candidates=function(s,used,limit){var starts=initials(norm(s)),out=[],seen=Object.create(null),cap=limit||0;for(var k=0;k<starts.length;k++){var a=this.index[starts[k]]||[];for(var i=0;i<a.length;i++)if(!used[a[i]]&&!seen[a[i]]){seen[a[i]]=1;out.push(a[i]);if(cap&&out.length>=cap)return out;}}return out;};Engine.prototype.countCandidates=function(s,used,cap){var starts=initials(norm(s)),seen=Object.create(null),count=0,limit=cap||0;for(var k=0;k<starts.length;k++){var a=this.index[starts[k]]||[];for(var i=0;i<a.length;i++)if(!used[a[i]]&&!seen[a[i]]){seen[a[i]]=1;count++;if(limit&&count>limit)return count;}}return count;};
Engine.prototype.depthWords=function(group,syllable){var row=group[norm(syllable)];if(!row)return [];var out=[];Object.keys(row.depths||{}).sort(function(a,b){return +a-+b;}).forEach(function(d){(row.depths[d]||[]).forEach(function(w){out.push({word:w,depth:+d});});});return out;};
Engine.prototype.analyze=function(syllable,usedWords,opts){
 opts=opts||{};var used=Object.create(null);(usedWords||[]).forEach(function(w){used[norm(w)]=1;});
 var candidates=this.candidates(syllable,used),self=this,rows=[];
 for(var i=0;i<candidates.length;i++){
  var w=candidates[i],next=last(w),after=Object.create(null);Object.keys(used).forEach(function(k){after[k]=1;});after[w]=1;
  var replies=this.candidates(next,after),meta=this.tactical[norm(syllable)+'|'+w]||{};
  rows.push({word:w,nextSyllable:next,replyCount:replies.length,replies:replies.slice(0,12),attackDepth:meta.attackDepth==null?null:meta.attackDepth,defenseDepth:meta.defenseDepth==null?null:meta.defenseDepth,mandatory:!!meta.mandatory,mainRoute:!!meta.mainRoute,rareRoute:!!meta.rareRoute,turn:this.turnSet[w]||[]});
 }
 rows.sort(function(a,b){
  // Priority is a heuristic only: zero-reply positions first, then mandatory/route metadata, then fewer replies.
  var az=a.replyCount===0?1:0,bz=b.replyCount===0?1:0;if(az!==bz)return bz-az;
  if(a.mandatory!==b.mandatory)return a.mandatory?-1:1;
  if(a.attackDepth!==null&&b.attackDepth!==null&&a.attackDepth!==b.attackDepth)return a.attackDepth-b.attackDepth;
  if(a.attackDepth!==null)return -1;if(b.attackDepth!==null)return 1;
  if(a.replyCount!==b.replyCount)return a.replyCount-b.replyCount;
  if(a.mainRoute!==b.mainRoute)return a.mainRoute?-1:1;
  if(a.rareRoute!==b.rareRoute)return a.rareRoute?-1:1;
  return a.word.localeCompare(b.word,'ko');
 });
 return {syllable:norm(syllable),candidateCount:candidates.length,evaluatedCount:rows.length,sampled:false,rows:rows,usedCount:Object.keys(used).length};
};
// Bounded exact search for the current finite position. Returns W/L only if the search fully resolves it.
Engine.prototype.solve=function(start,usedWords,limits){
 limits=limits||{};var maxNodes=limits.maxNodes||30000,maxDepth=limits.maxDepth||80,started=Date.now(),nodes=0,memo=Object.create(null),truncated=false,self=this;
 var initial=Object.create(null);(usedWords||[]).forEach(function(w){initial[norm(w)]=1;});
 function visit(s,used,depth){
  var keys=Object.keys(used).sort(),key=s+'|'+keys.join(',');if(memo[key]!==undefined)return memo[key];
  var moves=self.candidates(s,used);if(!moves.length){memo[key]=false;return false;}
  if(depth>=maxDepth||nodes>=maxNodes){truncated=true;return null;}nodes++;
  for(var i=0;i<moves.length;i++){
   var w=moves[i],u=Object.create(null);keys.forEach(function(k){u[k]=1;});u[w]=1;
   var child=visit(last(w),u,depth+1);
   if(child===false){memo[key]=true;return true;}
   if(child===null)continue;
  }
  if(truncated){return null;}memo[key]=false;return false;
 }
 var result=visit(norm(start),initial,0);
 return {outcome:result===true?'WIN':result===false?'LOSS':'UNKNOWN',exact:result===true||(result===false&&!truncated),nodes:nodes,elapsedMs:Date.now()-started,reason:truncated?'탐색 한도에 도달함':null};
};
global.EndgameEngine=Engine;
})(window);
