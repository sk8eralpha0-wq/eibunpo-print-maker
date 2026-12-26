(() => {
'use strict';
const D=window.GRAMMAR_DATA, $=s=>document.querySelector(s);
const Q=new Map(D.questions.map(q=>[q.id,q])), V=new Map(D.verbs.map(v=>[v.id,v]));
const RULES=D.rules||[],TOPICS=D.learningTopics||[],SHAPES=['affirmative','negative','question','wh_question','imperative','word_form'];
const TYPES=new Map(D.types.map(t=>[t.id,t.label]));
const MORPHS=[
 ['noun_plural','名詞の複数形','books / boxes / cities'],
 ['verb_third_singular','三人称単数現在','plays / watches / studies'],
 ['verb_past_regular','過去形・規則動詞','played / lived / stopped'],
 ['verb_past_irregular','過去形・不規則動詞','go → went'],
 ['verb_irregular_triplet','過去形・不規則動詞（過去分詞まで）','go → went → gone'],
 ['verb_ing','ing形','playing / making / running'],
 ['comparison','比較・最上級変化','taller / biggest / better'],
 ['some_any','some / any の使い分け','肯定・否定・疑問・申し出・どれでも']
];
// ---- Ver.2: stumble classification (shadow, confirmed records only) ----
const SD=window.STUMBLE_DATA||{tags:[],units:[],axes:[],records:[]};
const STAG=new Map(SD.tags.map(t=>[t.id,t])),SUNIT=new Map(SD.units.map(u=>[u.id,u]));
const RT=new Map(SD.records.map(([id,tags,mask,rec])=>[id,{tags:tags.map(i=>SD.tags[i].id),mask,recordTag:!!rec}]));
const AXIS_BIT=Object.fromEntries(SD.axes.map((a,i)=>[a.id,1<<i]));
const tagsOf=q=>RT.get(q.id)?.tags||[];
// ---- 文法から選ぶ（2026-12-26）：web/topics.js（app/topics.py）の単元・小分け。S.topicMode のとき、つまずきと同じ選び方で、単元・小分けごとに出題する。
// 選ぶ番号は、小分けが '4.2'、単元をまるごとが 'u4'。S.topicMix が false なら、その小分けより後で習う文法を使う文は出さない
const TD=window.TOPICS||{groups:[],families:{},special:{}},TINFO=new Map();
for(const g of TD.groups)for(const u of g.units){TINFO.set('u'+u.no,{name:u.name,cap:u.cap,unit:u});TINFO.set(u.no+'.0',{name:u.name,cap:u.cap,unit:u});for(const s of u.subs)TINFO.set(s.id,{name:s.name,cap:s.cap,unit:u,sub:s});}
const topicSubs=q=>{const r=TD.special[q.id]||TD.families[q.family];return r?r.slice(1).filter(id=>S.topicMix||r[0]<=TINFO.get(id).cap):[];};
const topicsOf=q=>{const subs=topicSubs(q);return subs.length?[...new Set(subs.flatMap(id=>[id,'u'+id.split('.')[0]]))]:[];};
const groupsOf=q=>S.topicMode?topicsOf(q):tagsOf(q),groupWord=()=>S.topicMode?'文法':'つまずき';
const tagName=id=>STAG.get(id)?.label||TINFO.get(id)?.name||id;
// その問題の単元までに習った文法か（中1の1課＝0 … 中3の最後まで。単元より後の形を答えのページに出さないため）
const UNIT_POS=new Map(D.units.map((u,i)=>[u.id,i])),learned=(q,id)=>!UNIT_POS.has(q.unit)||UNIT_POS.get(q.unit)>=UNIT_POS.get(id);
const pointName=(q,t)=>{const l=tagName(t);return learned(q,'g1-u05')?l:l.replace(/ \/ (these|those)/g,'').replace('単複・','');};
const verbsShown=q=>learned(q,'g1-u14')?(q.relatedVerbs||[]):[];
function axesOf(q){const m=RT.get(q.id)?.mask||0;return SD.axes.filter(a=>m&AXIS_BIT[a.id]);}
// ---- desktop: textbook unit -> stumble index, search synonyms, saved conditions
const UNIT_TAGS=new Map();for(const q of D.questions){const r=RT.get(q.id);if(!r||q.section==='entrance')continue;if(!UNIT_TAGS.has(q.unit))UNIT_TAGS.set(q.unit,new Set());for(const t of r.tags)UNIT_TAGS.get(q.unit).add(t);}
const nz=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'');
const SYNONYMS={'受け身':['PASS'],'受動態':['PASS'],'される':['PASS'],'三単現':['3S'],'3単現':['3S'],'三人称':['3S'],'現在完了':['PERF','PERFP'],'完了形':['PERF','PERFP'],'経験':['PERF-04'],'継続':['PERF-05','PERFP'],'関係代名詞':['REL'],'関代':['REL'],'関係詞':['REL'],'不定詞':['INF','CONST'],'to不定詞':['INF'],'動名詞':['GER'],'ing形':['GER','PART','PROG'],'分詞':['PART'],'後置修飾':['PART','REL'],'比較':['COMP'],'比較級':['COMP'],'最上級':['COMP'],'同等比較':['COMP-05','COMP-08','COMP-09'],'進行形':['PROG','PPROG'],'過去':['PAST','PPROG'],'過去形':['PAST'],'不規則動詞':['PAST-03'],'未来':['FUT'],'will':['FUT'],'begoingto':['FUT'],'助動詞':['AUX'],'can':['AUX'],'must':['AUX'],'haveto':['AUX'],'接続詞':['CONJ'],'前置詞':['PREP'],'疑問詞':['WH'],'間接疑問':['IQ'],'付加疑問':['WH-08','WH-09'],'仮定法':['SUBJ'],'wish':['SUBJ-03'],'命令文':['IMP'],'be動詞':['BE'],'一般動詞':['GV'],'冠詞':['ART'],'複数形':['NOUN'],'名詞':['NOUN'],'代名詞':['PRO'],'所有':['PRO'],'目的格':['PRO'],'there':['THERE'],'文型':['PAT'],'svoo':['PAT'],'svoc':['PAT'],'形容詞':['POS'],'副詞':['POS'],'some':['DET'],'any':['DET'],'sothat':['CONST-03'],'too':['CONST-01'],'enough':['CONST-02'],'because':['CONJ-01'],'although':['CONJ-07'],'when':['CONJ-02','WH'],'if':['CONJ-02','CONJ-04','SUBJ'],'that節':['CONJ-03'],'否定文':['BE-03','GV-03','3S-06','3S-07','PAST-04','AUX-11','IMP-02'],'疑問文':['BE-04','GV-04','3S-08','3S-09','PAST-05','PAST-07']};
function searchTargets(query){const q=nz(query);if(!q)return null;const ids=new Set();for(const [k,v] of Object.entries(SYNONYMS)){const kk=nz(k);if(q.includes(kk)||(q.length>=2&&kk.includes(q)))v.forEach(x=>ids.add(x));}const units=D.units.filter(u=>nz(u.title).includes(q));return {q,ids,units};}
function tagMatches(t,st){if(!st)return true;const tag=STAG.get(t);if(nz(tag.label+' '+t+' '+(SUNIT.get(tag.unit)?.name||'')).includes(st.q))return true;for(const x of st.ids)if(x===t||x===tag.unit)return true;return st.units.some(u=>UNIT_TAGS.get(u.id)?.has(t));}
const S={layout:'drill',collection:'all',entranceKind:'all',editHistory:[],excluded:new Set(),replacementIndex:null,guideSection:'plural',view:'builder',grade:1,goal:'practice',shape:'all',point:'all',weights:{},units:['g1-u01'],types:['choice_inline','fill_blank','reorder','rewrite'],morphs:['noun_plural'],rules:RULES.map(r=>r.id),count:10,custom:false,counts:Object.fromEntries(D.types.map(t=>[t.id,2])),seed:'100001',stumbles:[],axes:[],stumbleGrade:'all',stumbleUnit:'all',stumbleQuery:'',stumbleBrowse:'grammar',openUnits:[],openBooks:[],easy:true,returnView:'home',easyGrade:1,easyUnits:[],easyCount:20,level:'all',order:'format',stepCount:10,stepCheck:0,paper:'A4',output:'both',space:'compact',set:[],session:null,group:'all',search:'',hideForms:false,revealed:new Set()};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const strictNorm=window.GRAMMAR_ANSWER_RULES.strict;
function random(seed){let x=2166136261;for(const c of seed)x=Math.imul(x^c.charCodeAt(0),16777619);return()=>{x+=0x6d2b79f5;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let toastTimer;
function toast(s){$('#toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',5000);}
function title(){return S.goal==='stumble'?'つまずき特訓'+(S.stumbles.length?'：'+S.stumbles.map(tagName).join('／'):'')+(S.stumbleUnit!=='all'?`（${D.units.find(u=>u.id===S.stumbleUnit)?.title||''}）`:''):S.goal==='entrance'?'入試実戦':S.grade==='forms'?'変形練習':S.goal==='exam'?'試験練習':`単元練習・中学${S.grade}年`;}
function unitLabel(q){return q.unit==='forms'?'変形練習':D.units.find(u=>u.id===q.unit)?.title||'不規則動詞';}
// 単語のやさしさ（2026-12-24）：英文・答え・選択肢に出る語のうち、いちばん学年の高いもの（1＝小学校・2＝中1・3＝中2・4＝中3以上か単語帳にない語）
const gradeMemo=new Map(),wordGrades=(window.GLOSSARY||{}).g||{};
function wordGrade(q){
 let g=gradeMemo.get(q.id);if(g)return g;g=1;
 for(const w of [q.en,q.context,q.extra,...(q.answers||[]),...(q.choices||[])].join(' ').replace(/’/g,"'").match(/[A-Za-z]+(?:'[a-z]+)?/g)||[])g=Math.max(g,wordGrades[w.toLowerCase()]||1);
 gradeMemo.set(q.id,g);return g;}
// 穴埋めの語数（2026-12-25）：S.blanks が1か2なら、空欄がその数の穴埋めだけを使う（短縮形は1語）。ほかの形式には関係しない
const blanksOk=(q,n=S.blanks)=>!n||q.type!=='fill_blank'||blankWords(q).length===n;
// 出題する単元（2026-12-26、つまずきから・対策プリント）：'' はすべて、'only:単元,単元' はその単元だけ、'upto:単元' はその単元まで。
// 英文がもっと後の単元の文法を使う問題（beyond）も、範囲の最後の単元より後なら使わない
const SCOPES=new Map();
function scopeOk(q,s=S.scope){if(!s)return true;
 if(!SCOPES.has(s)){const ids=s.slice(5).split(',');SCOPES.set(s,{only:s.startsWith('only:')?new Set(ids):null,max:Math.max(...ids.map(id=>UNIT_POS.get(id)??-1))});}
 const {only,max}=SCOPES.get(s);return (only?only.has(q.unit):(UNIT_POS.get(q.unit)??Infinity)<=max)&&(!q.beyond||(UNIT_POS.get(q.beyond)??Infinity)<=max);}
const wordsOk=q=>!S.wordMax||wordGrade(q)<=S.wordMax;
function stumbleBase(ignoreUnit=false){
 const mask=S.axes.reduce((m,a)=>m|AXIS_BIT[a],0);
 return D.questions.filter(q=>{if(q.section==='entrance'||(!S.topicMode&&!RT.has(q.id)))return false;if(S.gradeMax&&q.grade>S.gradeMax||!scopeOk(q))return false;if(S.stumbleGrade!=='all'&&q.grade!==S.stumbleGrade)return false;if(!ignoreUnit&&S.stumbleUnit!=='all'&&(q.unit!==S.stumbleUnit||q.beyond))return false;/* 単元をしぼったときは、その単元までに習う文法の問題だけ */if(S.level!=='all'&&q.level!==S.level||!wordsOk(q))return false;if(mask&&!(RT.get(q.id).mask&mask))return false;return true;});
}
function availablePool(){
 if(S.goal==='stumble'){const want=new Set(S.stumbles);return stumbleBase().filter(q=>groupsOf(q).some(t=>want.has(t)));}
 let p=S.goal==='entrance'?D.questions.filter(q=>q.section==='entrance'&&(S.entranceKind==='all'||q.sceneKind===S.entranceKind)):S.grade==='forms'?D.questions.filter(q=>q.type==='word_form'&&S.morphs.includes(q.category)&&S.rules.includes(q.ruleId)):D.questions.filter(q=>S.units.includes(q.unit)&&q.section!=='entrance'&&!q.beyond);   // beyond：その単元より後で習う文法を使う問題（app/learned_scope.py）
 if(S.goal==='practice'&&S.grade!=='forms'){if(S.shape!=='all')p=p.filter(q=>q.learningTags?.includes(S.shape));if(S.point!=='all')p=p.filter(q=>q.learningTags?.includes(S.point));}
 if(S.level!=='all')p=p.filter(q=>q.level===S.level);
 if(S.wordMax&&S.grade!=='forms')p=p.filter(wordsOk);
 if(S.grade==='forms') {const seen=new Set();p=p.filter(q=>{const k=q.category+'|'+q.en+'|'+(q.formLabel||'');if(seen.has(k))return false;seen.add(k);return true;});}
 return p;
}
function filteredPool(){const p=availablePool().filter(q=>(!S.avoidFamilies||!S.avoidFamilies.has(q.family))&&(!S.blockFamilies||!S.blockFamilies.has(q.family))&&blanksOk(q));return S.grade==='forms'?p:p.filter(q=>S.types.includes(q.type));}
function scopeName(id){const u=D.units.find(u=>u.id===id);return u?`中${u.grade}・${u.title}`:MORPHS.find(m=>m[0]===id)?.[1]||id;}
function requestedCount(){return S.custom&&S.grade!=='forms'?S.types.reduce((n,k)=>n+S.counts[k],0):S.count;}
function allocation(scopes,total){
 const sum=scopes.reduce((n,id)=>n+(S.weights[id]||1),0),raw=Object.fromEntries(scopes.map(id=>[id,total*(S.weights[id]||1)/sum])),target=Object.fromEntries(scopes.map(id=>[id,Math.max(1,Math.floor(raw[id]))]));
 let n=Object.values(target).reduce((a,b)=>a+b,0);
 while(n<total){const id=[...scopes].sort((a,b)=>(raw[b]-target[b])-(raw[a]-target[a])||a.localeCompare(b))[0];if(!id)break;target[id]++;n++;}
 while(n>total){const id=scopes.filter(id=>target[id]>1).sort((a,b)=>(target[b]-raw[b])-(target[a]-raw[a])||a.localeCompare(b))[0];if(!id)break;target[id]--;n--;}
 return {target,sum};
}
// 文の型（同じ型の文が1枚に続かないようにする。2026-12-17）
// 場所で終わる文（… at the park.）はまとめて1つの型、それ以外は名前・名詞をならした先頭3語
const PATTERN=new Map(),PERSON=/^(?:Yui|Mika|Aoi|Emi|Saki|Ken|Tom|Aya|Kenta|Riku|Mr\.|Ms\.)$/;
function patternOf(q){
 if(PATTERN.has(q.family))return PATTERN.get(q.family);
 const en=String(q.en||'');let key;
 if(/\b(?:at|in|on|near|under|by|behind)\s+(?:the|my|your|his|her|our)\s+[\w ]+[.?]$/.test(en)&&en.split(/\s+/).length<=8)key='loc';
 else key=en.replace(/[.?!,]/g,'').split(/\s+/).slice(0,3).map(w=>PERSON.test(w)?'NAME':/^(?:the|a|an|my|your|his|her|our|their|this|that)$/i.test(w)?'D':w.toLowerCase()).join(' ');
 PATTERN.set(q.family,key);return key;
}
// 文の形（主語・肯定か否定か疑問か・文末）。同じ形の文ばかりにならないように選ぶ（2026-12-23、第3回レビュー Phase 2）。
// 例：She is singing … at the moment. と She is reading … at the moment. は、先頭3語はちがっても同じ形
const FORM_SEEN=new Map();
function shapeOf(q){
 if(FORM_SEEN.has(q.family))return FORM_SEEN.get(q.family);
 const en=String(q.en||''),w=en.replace(/[.?!,]/g,'').split(/\s+/),ask=/\?$/.test(en.trim());
 const who=w.slice(0,ask?4:1).map(x=>x.toLowerCase().replace(/'(s|re|m|ve|ll|d)$/,'')).find(x=>/^(i|you|he|she|it|we|they|there|this|that|these|those)$/.test(x))||'N';
 const kind=who+(ask?'?':/n't\b|\bnot\b|\bnever\b/i.test(en)?'-':'+'),end=w.slice(-2).join(' ').toLowerCase(),x={kind,end,all:kind+'|'+end};
 FORM_SEEN.set(q.family,x);return x;
}
function variety(){const n=new Map(),g=k=>n.get(k)||0;return {
 cost:q=>{const x=shapeOf(q);return (S.topicMode?Math.min(...topicSubs(q).map(t=>g('t'+t)+(t.endsWith('.0')?1:0)))*10:0)+g('p'+patternOf(q))*2+g('a'+x.all)*3+g('k'+x.kind)+g('e'+x.end);},
 add:q=>{const x=shapeOf(q);if(S.topicMode)for(const t of topicSubs(q))n.set('t'+t,g('t'+t)+1);for(const k of ['p'+patternOf(q),'a'+x.all,'k'+x.kind,'e'+x.end])n.set(k,g(k)+1);}};}
// 並びを、同じ型が続かないように並べなおす（型ごとに順番に1つずつ取る）
function spread(list,get=x=>x){const b=new Map();for(const x of list){const k=patternOf(get(x));if(!b.has(k))b.set(k,[]);b.get(k).push(x);}const out=[],qs=[...b.values()];let go=true;while(go){go=false;for(const g of qs)if(g.length){out.push(g.shift());go=true;}}return out;}
// その問題が、つまずきを直接問うか（2026-12-18、UXレビュー）。空所・選択の答えに、つまずきの部分が入っているかで見る。
// 「〜の後を原形に戻せない」は答えに動詞が入っているとき、「do / does / did などを使えない」は答えにその語が入っているとき。英文和訳は形を問わない
const AUXW=new Set(["do","does","did","don't","doesn't","didn't","not","can","can't","cannot","will","won't","must","may","should","could","would","is","are","am","was","were","isn't","aren't","wasn't","weren't","be","to","let's"]);
const AFTER_BASE=new Set(['3S-07','3S-09','PAST-04','PAST-05','AUX-01','FUT-03','GV-03','IMP-02','SUBJ-02','INF-01']),USE_AUX=new Set(['3S-06','3S-08','PAST-07','GV-04','AUX-11','AUX-12']);
// 空所のすぐ前に would / will / don't などがあれば、その後ろの原形を問う問題（2026-12-23。If I ( had ) more time, I would … は would の後ろを問わない）
const BEFORE_BASE={'SUBJ-02':/\b(would|could|might)( not)?$|\b(would|could)n't$/i,'FUT-03':/\bwill( not)?$|'ll$|\bwon't$/i,'GV-03':/\b(don't|do not)$/i,'IMP-02':/\b(don't|do not)$/i,'3S-07':/\b(doesn't|does not)$/i,'PAST-04':/\b(didn't|did not)$/i};
// 答え（a）と空所の前（b）・英文（p）から、直接問う問題を見分けるつまずき（2026-12-23、残り237項目の点検で見つけた、選び方で直せる14項目）
const bothIn=(q,a,x,y)=>(a===x||a===y)&&[x,y].every(w=>(q.choices||[]).includes(w));   // 2つの語の選び分け：両方が選択肢にあり、どちらかが正解
const OBJ_PRON=/^(me|us|him|her|them|you)$/,DIRECT={
 'REL-01':a=>/^(who|which|that|whose)$/.test(a),'REL-02':a=>/^(who|which)$/.test(a),
 'REL-04':a=>!/^(who|which|that|whose|for|with|to|in|at|about|on|of|from|is|are|was|were|want|useful|looking|leaves|lives|tastes)$/.test(a),   // 関係詞節の中の動詞。関係代名詞・文末の前置詞・主文の動詞は別の力
 'ORDER-02':(a,b)=>/^(do|does|did|is|are|am|was|were|can|will|have|has|shall|may|must|should|could|would|don't|doesn't|didn't|isn't|aren't|wasn't|weren't)\b/.test(a)&&!/^(who|what)$/i.test(b)||/^(do|does|did|is|are|was|were|can|will) \w/.test(a),
 'PERF-01':(a,b,p)=>/^(have|has|haven't|hasn't)\b/.test(a)||(/\b(have|has|haven't|hasn't)\b/i.test(p)&&!/ing$|^(since|for|times|many|once|twice|just|already|yet|any|some|ever|never|long|how long|when|did)$/.test(a)),
 'PERF-03':(a,b,p)=>/\b(have|has|haven't|hasn't)\b/i.test(p),
 'VERB-06':a=>/^(look(s|ed|ing)? )?at$/.test(a),'PAT-04':a=>OBJ_PRON.test(a),'PAT-05':a=>OBJ_PRON.test(a),'VERB-10':a=>OBJ_PRON.test(a),
 'FUT-02':a=>/^(am|is|are|was|were)( not)?( going to)?$/.test(a),'PASS-04':a=>a==='by',   // ここから4つは、直接問う題材を足した（content/new_families/13_direct.json）
 'VERB-04':a=>/^(talk(s|ed|ing)? )?(to|with)$/.test(a),'VERB-05':a=>/^(listen(s|ed|ing)? )?to$/.test(a),   // ここから7つは content/new_families/14_direct2.json
 'COMP-08':(a,b,p,q)=>/ as$/.test(a)&&(q.choices||[]).some(x=>/^not as .+ as$/.test(x)),'CONST-07':(a,b,p,q)=>bothIn(q,a,'so','very'),'CONJ-01':(a,b,p,q)=>bothIn(q,a,'because','so'),
 'DET-05':(a,b,p,q)=>bothIn(q,a,'few','a few'),'DET-06':(a,b,p,q)=>bothIn(q,a,'little','a little'),
 'WH-02':a=>/^(do|does|did|is|are|was|were|can|will) \w/.test(a),'PREP-05':(a,b,p,q)=>bothIn(q,a,'during','while'),
 'COMP-03':a=>a==='than','SUBJ-06':a=>a==='were','CONJ-03':a=>a==='that',
 'PAT-01':(a,b)=>!/\b(a|an|the)$/i.test(b)&&!/^(became|got|getting)$/.test(a)};
function measures(q,tag){
 if(DIRECT[tag])return (q.type!=='choice_inline'&&q.type!=='fill_blank')||DIRECT[tag](String(q.answers?.[0]||'').toLowerCase().trim(),String(q.prompt||'').split(/[(（]\s*　/)[0].trim(),String(q.prompt||''),q);
 if(!AFTER_BASE.has(tag)&&!USE_AUX.has(tag))return true;
 if(q.type==='en_to_ja')return false;
 if(q.type!=='choice_inline'&&q.type!=='fill_blank')return true;
 const w=String(q.answers?.[0]||'').toLowerCase().split(/\s+/).filter(Boolean);
 if(BEFORE_BASE[tag]){const before=String(q.prompt||'').split(/[(（]\s*　/)[0].trim();return BEFORE_BASE[tag].test(before)||(w.some(x=>AUXW.has(x))&&w.some(x=>!AUXW.has(x)));}
 return AFTER_BASE.has(tag)?w.some(x=>!AUXW.has(x)):w.some(x=>AUXW.has(x));
}
function buildStumbleSet(){
 const pool=filteredPool(),r=random(S.seed+'|stumble|'+[...S.stumbles].sort().join()+'|'+[...S.types].sort().join()+'|'+[...S.axes].sort().join()+'|'+S.stumbleGrade+'|'+S.stumbleUnit);
 const max=requestedCount(),{target}=allocation(S.stumbles,max),got=Object.fromEntries(S.types.map(k=>[k,0])),perTag=Object.fromEntries(S.stumbles.map(t=>[t,0]));
 const base={requested:max,got,pool,target,perTag};
 if(!S.stumbles.length)return {...base,items:[],issue:`練習する${groupWord()}を1つ以上選んでください。`};
 if(!S.types.length)return {...base,items:[],issue:'問題形式を1つ以上選んでください。'};
 if(max<S.stumbles.length)return {...base,items:[],issue:`選んだ${groupWord()}全部から出題するため、問題数を${S.stumbles.length}問以上にしてください。`};
 const queue=shuffle(pool,r),families=new Set(),chosen=[],missing=[],vary=variety();
 for(const tag of S.stumbles){
  const kinds=[...S.types];let n=0;
  while(n<target[tag]){
   const ordered=[...kinds].sort((a,b)=>got[a]-got[b]);let picked=null;
   for(const k of ordered){let i=-1,best=Infinity;queue.forEach((q,j)=>{if(q.type!==k||families.has(q.family)||!groupsOf(q).includes(tag)||(S.custom&&got[k]>=S.counts[k]))return;const sc=(measures(q,tag)?0:1)*1e9+vary.cost(q)*100000+j;if(sc<best){best=sc;i=j;}});if(i>=0){picked=queue.splice(i,1)[0];vary.add(picked);break;}}   // 2026-12-18：同じ形式の中で、そのつまずきを直接問う問題を先に選ぶ（measures。形式の配分は変えない）
   if(!picked)break;
   chosen.push({q:picked,tag});families.add(picked.family);got[picked.type]++;perTag[tag]++;n++;
  }
  if(n<target[tag])missing.push(tag);
 }
 const sorted=arrange(chosen,r,x=>x.q);
 const none=S.stumbles.filter(t=>!perTag[t]);
 const issue=none.length?`該当なし：${none.map(tagName).join('、')}。条件（学年・技能・形式・問題集）に合う${S.topicMode?'':'確定済みの'}問題がありません。別の${groupWord()}で代用はしません。`:null;
 return {...base,items:sorted.map(({x,q})=>({...prepare(q,r),focus:x.tag})),issue,missing};
}
// 出題順：format＝形式ごと、step＝ステップアップ（形式だけ段階）、stepSame＝ステップアップ（同じ文で段階）、mixed＝混ぜる（2026-12-17）
// 段の順：選ぶ → 書きかえる → 書き入れる（穴埋め） → 並べる（2026-12-24、先生の指定）。和訳は穴埋めのあと、英文を書くのは最後
const STEPS=[['選ぶ',['choice_inline']],['書きかえる',['rewrite']],['書き入れる',['fill_blank','word_form']],['意味をつかむ',['en_to_ja']],['並べる',['reorder','reorder_extra','reorder_missing']],['英文を書く',['ja_to_en','composition']]];
const stepOf=t=>STEPS.findIndex(([,ts])=>ts.includes(t));
const typeOrder=t=>D.types.findIndex(x=>x.id===t);
function arrange(list,r,get=x=>x){   // 形式ごと（同じ指示文を続ける）か、混ぜる。ステップアップは buildStepSet
 if(S.order!=='format')return shuffle(list,r).map(x=>({x,q:get(x)}));
 const key=x=>typeOrder(get(x).type)+'|'+paperInstruction(get(x)),ks=[];list.forEach(x=>{if(!ks.includes(key(x)))ks.push(key(x));});
 return [...list].sort((a,b)=>typeOrder(get(a).type)-typeOrder(get(b).type)||ks.indexOf(key(a))-ks.indexOf(key(b))).map(x=>({x,q:get(x)}));
}
// ステップアップ：使う段ごとに同じ問題数（既定は10問。2026-12-23 に変えられるようにした）
const stepPer=()=>Math.max(1,Math.min(50,Math.round(Number(S.stepCount)||10)));
// 最後に付ける「確かめる」の問題数（0なら付けない。2026-12-23、第3回レビュー Phase 2）
const CHECK_STEP=99,CHECK_NAME='確かめる',stepCheck=()=>Math.max(0,Math.min(50,Math.round(Number(S.stepCheck)||0)));
// 文の中身（主語・動詞・目的語など）。肯定・否定・疑問、be動詞・助動詞、人の名前・代名詞、時を表す語だけがちがう文は同じ中身とみなし、「確かめる」には出さない
const CORES=new Map(),CORE_SKIP=new Set('a an the do does did not is are am was were be been will can have has i you he she it we they there s re m ve ll now at moment then today yesterday last this every week month year day morning afternoon evening night weekdays weekends sunday monday tuesday wednesday thursday friday saturday sundays mondays tuesdays wednesdays thursdays fridays saturdays on in yui mika aoi emi saki ken tom aya kenta riku haruto yuto sota alex koharu lily mei sakura daniel ren yumi yuki'.split(' '));
const CORE_STEM=w=>{const v=D.verbs.find(v=>v.base===w||v.past.split(/\s*[/,]\s*/).includes(w)||v.participle.includes(w));return (v?v.base:w).replace(/(?:ies)$/,'y').replace(/(?:ing|ed|es|s|e)$/,'').replace(/(.)\1$/,'$1');};
function coreOf(q){if(!CORES.has(q.family)){
 const w=String(q.en||'').toLowerCase().replace(/n't\b/g,' not').replace(/[’']/g,' ').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x&&!CORE_SKIP.has(x)).map(CORE_STEM);
 CORES.set(q.family,[...new Set(w)].sort().join(' ')||String(q.en).toLowerCase());}
 return CORES.get(q.family);}
// 書きかえの問題は、もとの文（He plays tennis.）が別の題材になっていることが多い。答えの文・中身が同じ題材につないで、同じ文で段階を追えるようにする（2026-12-24）
const plainEn=t=>String(t||'').toLowerCase().replace(/[’']/g,"'").replace(/[^a-z' ]/g,'').replace(/ +/g,' ').trim(),TARGET=new Map();
const targetOf=q=>{if(!TARGET.has(q.id)){const a=String(q.answers?.[0]||'');TARGET.set(q.id,{text:plainEn(a),core:coreOf({family:'answer|'+a,en:a})});}return TARGET.get(q.id);};
const isStep=()=>S.order==='step'||S.order==='stepSame';
function stepKinds(){const kinds=S.grade==='forms'?['word_form']:S.types;return STEPS.map(([name,ts],i)=>({i,name,ts:ts.filter(t=>kinds.includes(t))})).filter(x=>x.ts.length);}
function buildStepSet(){
 const steps=stepKinds(),stumble=S.goal==='stumble',per=stepPer(),extra=stepCheck(),max=per*steps.length+extra;
 const r=random(S.seed+'|'+S.order+'|'+S.goal+'|'+[...S.units].sort().join()+'|'+[...S.stumbles].sort().join()+'|'+[...S.types].sort().join()+'|'+[...S.morphs].sort().join());
 const tagsIn=q=>groupsOf(q).filter(t=>S.stumbles.includes(t));
 const pool=filteredPool().filter(q=>!stumble||tagsIn(q).length);
 const scopes=stumble?S.stumbles:S.grade==='forms'?S.morphs:S.units,scopesOf=q=>stumble?tagsIn(q):[S.grade==='forms'?q.category:q.unit];
 const got=Object.fromEntries((S.grade==='forms'?['word_form']:S.types).map(k=>[k,0])),perTag=Object.fromEntries(S.stumbles.map(t=>[t,0]));
 const base={requested:max,got,pool,target:{},perTag,steps:steps.length,per,check:extra,checkGot:0,other:{}};   // other：同じ文がなく、別の文で補った数（段ごと）
 if(!steps.length)return {...base,items:[],issue:'問題形式を1つ以上選んでください。'};
 if(stumble&&!S.stumbles.length)return {...base,items:[],issue:`練習する${groupWord()}を1つ以上選んでください。`};
 if(!stumble&&!scopes.length)return {...base,items:[],issue:'練習する単元・変形を1つ以上選んでください。'};
 const byFam=new Map();for(const q of spread(shuffle(pool,r))){if(!byFam.has(q.family))byFam.set(q.family,[]);byFam.get(q.family).push(q);}
 const inStep=(rs,st)=>rs.filter(q=>st.ts.includes(q.type));
 const share=allocation(scopes,per).target;base.target=Object.fromEntries(scopes.map(k=>[k,share[k]*(stumble?steps.length:1)]));
 // 1段の中を、範囲（つまずき・単元）ごとの割合で分ける（2026-12-23。それまでは割合の設定を見ずに順番に回していた）。
 // cands＝[{fam, scope, rs:その範囲の問題, late:後回しの度合い}]。同じ範囲の中では、つまずきを直接問う問題・まだ使っていない文の型を先に選ぶ。
 // 足りない範囲の分は、ほかの範囲で埋める
 const taken=new Set(),vary=variety();
 function takeOne(cands,k){let at=null,best=Infinity;cands.forEach((c,j)=>{if(c.scope!==k||taken.has(c.fam))return;const sc=(stumble&&c.rs.some(q=>!measures(q,k))?1e9:0)+(c.late*4+vary.cost(c.rs[0]))*100000+j;if(sc<best){best=sc;at=c;}});
  if(at){taken.add(at.fam);vary.add(at.rs[0]);}return at;}
 function pick(cands,n,quotas=share){const left={...quotas},out=[];
  for(const quota of [true,false]){let go=true;while(out.length<n&&go){go=false;for(const k of scopes)if(out.length<n&&(!quota||left[k]>0)){const c=takeOne(cands,k);if(c){out.push(c);left[k]--;go=true;}}}}
  return out;}
 const items=[];
 const push=(q,st,scope)=>{items.push({q,step:st.i,scope});got[q.type]=(got[q.type]||0)+1;if(stumble)perTag[scope]++;};
 const rowsFor=(rs,k)=>rs.filter(q=>scopesOf(q).includes(k)),perScope=make=>[...byFam].flatMap(([fam,rs])=>scopes.map(k=>make(fam,k,rowsFor(rs,k)))).filter(Boolean);
 if(S.order==='stepSame'){
  // そのつまずき（単元）の問題が、多くの段にある題材を先に選ぶ。ただし同じ形の文ばかりになるなら、段が1つ足りない別の形の文を選ぶ（late*4 と vary.cost の比べ合い）。
  // 書きかえだけにつまずきが付く題材（She makes … → doesn't make）は後になる
  // 書きかえがない題材には、答えの文が同じ（なければ中身が同じ）書きかえの問題をつなぐ
  const rw=steps.find(st=>st.ts.includes('rewrite')),links=new Map(),linkOf=(k,key)=>links.get(k+'|'+key)||[];
  if(rw)for(const [,rs] of byFam)for(const q of rs)if(q.type==='rewrite')for(const k of scopesOf(q))if(scopes.includes(k)&&(!stumble||measures(q,k)))for(const key of new Set(['t'+targetOf(q).text,'c'+targetOf(q).core,'c'+coreOf(q)])){const x=k+'|'+key;links.has(x)?links.get(x).push(q):links.set(x,[q]);}
  const linked=(rs,k)=>{const q=rs.find(x=>x.type!=='rewrite');return !rw||!q||rs.some(x=>x.type==='rewrite')?[]:[...new Set([...linkOf(k,'t'+plainEn(q.en)),...linkOf(k,'c'+coreOf(q))])].filter(x=>x.family!==q.family&&!taken.has(x.family));};
  const cands=perScope((fam,scope,own)=>{const rs=[...own,...linked(own,scope)],cover=steps.filter(st=>inStep(rs,st).length).length;return cover>1||cover&&steps.length===1?{fam,scope,rs,late:steps.length-cover}:null;}),picked=pick(cands,per);
  for(const st of steps){
   // 同じ文の問題がない段は、同じつまずき（単元）の別の文で補う
   const later=new Set(picked.map(x=>x.fam)),others=perScope((fam,scope,rs)=>{const c=inStep(rs,st);return c.length?{fam,scope,rs:[c[0]],late:0}:null;});
   picked.forEach((x,j)=>{const c=inStep(x.rs,st).filter(q=>q.family===x.fam),via=c.length?null:inStep(x.rs,st).find(q=>!taken.has(q.family)&&!later.has(q.family));
    if(via)taken.add(via.family);
    const q=c.length?c[j%c.length]:via||takeOne(others,x.scope)?.rs[0];if(q){push(q,st,x.scope);if(!c.length&&!via)base.other[st.name]=(base.other[st.name]||0)+1;}});
  }
 }else for(const st of steps){let n=0;
  pick(perScope((fam,scope,rs)=>{const c=inStep(rs,st);return c.length?{fam,scope,rs:[c[n++%c.length]],late:0}:null;}),per).forEach(x=>push(x.rs[0],st,x.scope));
 }
 // 確かめる：それまでの段に出ていない文だけ（中身が同じ文も除く）。形式は、選んだ形式を順番に混ぜる
 if(extra&&items.length){
  const seen=new Set(items.flatMap(x=>x.q.type==='rewrite'?[coreOf(x.q),targetOf(x.q).core]:[coreOf(x.q)])),kinds=steps.flatMap(st=>st.ts),left={...allocation(scopes,extra).target},ok=perScope((fam,scope,rs)=>!rs.length||taken.has(fam)||seen.has(coreOf(rs[0]))?null:{fam,scope,rs});
  const one=(t,k)=>{const c=takeOne(ok.filter(c=>!seen.has(coreOf(c.rs[0]))).map(c=>({...c,late:0,rs:c.rs.filter(q=>q.type===t)})).filter(c=>c.rs.length),k);if(c){seen.add(coreOf(c.rs[0]));push(c.rs[0],{i:CHECK_STEP},k);base.checkGot++;}return !!c;};
  let turn=0;for(const quota of [true,false]){let go=true;while(base.checkGot<extra&&go){go=false;for(const k of scopes){if(base.checkGot>=extra||(quota&&left[k]<1))continue;
   for(let j=0;j<kinds.length;j++)if(one(kinds[(turn+j)%kinds.length],k)){turn+=j+1;left[k]--;go=true;break;}}}}
 }
 const short=steps.filter(st=>items.filter(x=>x.step===st.i).length<per).map(st=>st.name);
 const none=stumble?S.stumbles.filter(t=>!perTag[t]):[],full=none.filter(t=>pool.some(q=>tagsIn(q).includes(t)));
 const away=S.goal==='exam'?scopes.filter(k=>!items.some(x=>x.scope===k)):[],awayIn=away.filter(k=>pool.some(q=>scopesOf(q).includes(k)));   // テスト範囲で、1問も出ていない単元
 const issue=!items.length?'条件に合う問題がありません。範囲・問題形式を広げてください。':per<S.stumbles.length&&stumble&&full.length?`1段${per}問には入りきらず、出題されない${groupWord()}があります：${full.map(tagName).join('、')}。1段の問題数を${S.stumbles.length}問以上にしてください。`:awayIn.length?`1段${per}問には入りきらず、出題されない単元があります：${awayIn.map(scopeName).join('、')}。${per<scopes.length?`1段の問題数を${scopes.length}問以上にするか、作成目的を変えて`:'1段の問題数を増やして'}ください。`:away.length?`この条件に合う問題がない単元：${away.map(scopeName).join('、')}。`:none.length?`該当なし：${none.map(tagName).join('、')}。`:base.checkGot<extra?`「${CHECK_NAME}」に出せる、ここまでに出ていない文が${base.checkGot}問しかありません（指定は${extra}問）。1段の問題数を減らすか、問題形式を増やしてください。`:null;
 const sorted=[...items].sort((a,b)=>a.step-b.step||(a.step===CHECK_STEP?typeOrder(a.q.type)-typeOrder(b.q.type):0)||(S.order==='step'||a.step===CHECK_STEP?paperInstruction(a.q).localeCompare(paperInstruction(b.q)):0));
 return {...base,items:sorted.map(({q,scope,step})=>({...prepare(q,r),...(stumble?{focus:scope}:{}),...(step===CHECK_STEP?{check:true}:{})})),issue,missing:short};
}
function buildSet(){
 if(isStep())return buildStepSet();
 if(S.goal==='stumble')return buildStumbleSet();
 const pool=filteredPool(),r=random(S.seed+'|'+S.goal+'|'+[...S.units].sort().join()+'|'+[...S.types].sort().join()+'|'+[...S.morphs].sort().join()+'|'+[...S.rules].sort().join()+'|'+S.shape+'|'+S.point);
 const kinds=S.grade==='forms'?['word_form']:S.types,scopeKey=q=>S.grade==='forms'?q.category:q.unit;
 const scopes=S.grade==='forms'?S.morphs:S.units,max=requestedCount(),{target}=allocation(scopes,max);
 const queues=new Map(kinds.map(t=>[t,shuffle(pool.filter(q=>q.type===t),r)]));
 const unitUse=new Map(),vary=variety(),families=new Set(),chosen=[],got=Object.fromEntries(kinds.map(k=>[k,0]));
 const fail=issue=>({items:[],requested:max,got,pool,issue,target});
 if(S.goal==='forms'&&!scopes.length)return fail('練習する変形を1つ以上選んでください。');
 if(S.goal==='practice'&&scopes.length!==1)return fail('練習する単元・変形を1つ選んでください。');
 if(S.goal==='practice'&&!pool.length)return fail('選択した学習内容・問題形式に合う問題がありません。文の種類、学習ポイント、問題形式を調整してください。');
 if(S.goal==='exam'){
  if(scopes.length<2)return fail('混ぜて練習する単元・変形を2つ以上選んでください。');
  if(max<scopes.length)return fail(`すべての選択範囲から出題するため、問題数を${scopes.length}問以上にしてください。`);
  if(scopes.some(id=>!pool.some(q=>scopeKey(q)===id)))return fail('選択範囲の一部に、この形式・ルールの問題がありません。範囲か問題形式を調整してください。');
 }
 function take(k,scope){
  if(S.custom&&S.grade!=='forms'&&got[k]>=S.counts[k])return false;
  const list=queues.get(k)||[];let at=-1,best=Infinity;
  list.forEach((q,i)=>{if(families.has(q.family)||(scope&&scopeKey(q)!==scope))return;const score=vary.cost(q)*100000+(S.goal==='exam'?(q.contextual?-10:q.context?0:10)*1000+i:i);if(score<best){best=score;at=i;}});
  if(at<0)return false;const q=list.splice(at,1)[0];vary.add(q);unitUse.set(scopeKey(q),(unitUse.get(scopeKey(q))||0)+1);chosen.push(q);families.add(q.family);got[k]++;return true;
 }
 if(S.goal==='exam'){
  // Allocate scarce scopes first; each chosen question keeps its exact unit quota.
  const capacity=id=>new Set(pool.filter(q=>scopeKey(q)===id).map(q=>q.family)).size;
  const orderedScopes=shuffle(scopes,r).sort((a,b)=>(capacity(a)-target[a])-(capacity(b)-target[b]));
  for(const scope of orderedScopes)for(let i=0;i<target[scope];i++){
   const ordered=[...kinds].sort((a,b)=>got[a]-got[b]);
   if(!ordered.some(k=>take(k,scope)))return fail(`${scopeName(scope)}を${target[scope]}問出題できません。問題数・比率・問題形式を調整してください。同じ題材は重ねません。`);
  }
 }else{
  let progress=true;while(chosen.length<max&&progress){progress=false;for(const k of kinds){if(chosen.length>=max)break;if(take(k))progress=true;}}
 }
 const sorted=arrange(chosen,r,q=>q);
 return {items:sorted.map(({q})=>prepare(q,r)),requested:max,got,pool,issue:null,target};
}
function prepare(q,r=random(S.seed+q.id)){return {qid:q.id,choices:q.choices?shuffle(q.choices,r):[],tokens:q.tokens?shuffle(q.type==='reorder_extra'?[...q.tokens,q.extra]:q.type==='reorder_missing'?q.tokens.filter((_,i)=>i!==q.missingIndex):q.tokens,r):[],draft:q.triplet?['','']:'',result:undefined,checked:false,used:[]};}
function applyGoal(goal){
 if(S.goal===goal)return;
 if(S.goal==='stumble'&&S.grammarUnits){S.units=S.grammarUnits;}
 if(goal==='stumble'){S.grammarUnits=[...S.units];}
 if(S.goal==='entrance'){S.units=S.grammarUnits||['g1-u01'];S.types=S.grammarTypes||['choice_inline','fill_blank','reorder','rewrite'];S.grade=S.grammarGrade||1;}
 if(S.grade!=='forms')S.grammarGrade=S.grade;
 if(goal==='entrance'){S.grammarUnits=[...S.units];S.grammarTypes=[...S.types];}
 if(S.goal==='stumble'){S.types=S.stumbleSavedTypes||S.types;S.collection='all';}
 S.goal=goal;S.custom=false;S.shape='all';S.point='all';S.level='all';S.wordMax=0;S.blanks=0;S.scope='';
 if(goal==='stumble'){if(S.grade==='forms'||S.grade==='all')S.grade=S.grammarGrade||1;S.stumbleSavedTypes=[...S.types];S.stumbleSavedCollection=S.collection;S.types=D.types.filter(t=>t.id!=='word_form').map(t=>t.id);S.collection='all';S.quizMode='practice';S.order='format';S.count=10;return;}
 if(goal==='entrance'){S.grade='all';S.units=D.units.map(u=>u.id);S.types=['choice_inline','reorder_extra'];S.count=10;S.quizMode='test';S.order='format';return;}
 if(goal==='forms'){S.grade='forms';S.quizMode='practice';S.order='mixed';return;}
 S.grade=S.grammarGrade||1;
 if(goal==='exam'){S.quizMode='test';S.count=20;S.order='format';}
 else{S.units=S.units.slice(0,1);if(!S.units.length)S.units=[D.units.find(u=>u.grade===(typeof S.grade==='number'?S.grade:1)).id];S.grade=D.units.find(u=>u.id===S.units[0]).grade;S.quizMode='practice';S.order='format';}
}
function questionUnit(q){return q.category?MORPHS.find(m=>m[0]===q.category)?.[1]||unitLabel(q):unitLabel(q);}
function rubric(q){return `<ul class="rubric">${(q.rubric||['意味が元の文と一致している','時制・主語・否定が合っている','指示された語句・文型を使っている']).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;}
function questionJapanese(q){return q.section==='entrance'||q.contextual&&['choice_inline','fill_blank'].includes(q.type)?'前後の内容に合う英文を完成させましょう。':q.ja;}
function blankWords(q){return String(q.target||q.answers[0]).trim().split(/\s+/);}
function blankPrompt(q,answered=false){
 if(q.type!=='fill_blank')return q.prompt;
 return q.prompt.replace('(　　　)',blankWords(q).map(word=>answered?'('+word+')':'(　　　)').join(''));
}
function displayAnswers(q){return q.type==='fill_blank'?q.answers.filter(a=>a.trim().split(/\s+/).length===blankWords(q).length):q.answers;}
function instruction(q){if(q.type==='fill_blank')return `空欄に1語ずつ、計${blankWords(q).length}語を入れましょう。短縮形は1語と数えます。`;if(q.section==='entrance'&&['choice_inline','fill_blank'].includes(q.type))return q.type==='choice_inline'?'前後の内容に合う語句を選びましょう。':'前後の内容に合う語句を書きましょう。';if(q.contextual&&['choice_inline','fill_blank'].includes(q.type)&&!q.exactForm)return q.type==='choice_inline'?'会話に合う語句を選びましょう。':'会話に合う語句を空欄に書きましょう。';if(q.formInstruction)return q.formInstruction.replace('選びましょう。','書きましょう。');if(q.triplet)return '原形に対応する過去形・過去分詞を書きましょう。';return ({choice_inline:'日本語に合う語句を選びましょう。',fill_blank:q.flexibleWords?'空欄に入る語句を書きましょう。':`空欄に入る語句を${q.answerWords||1}語で書きましょう。`,en_to_ja:'英文を日本語に訳しましょう。',rewrite:q.instruction,reorder:'すべての語を1回ずつ使い、英文を完成させましょう。',reorder_extra:'使わない語が1語あります。残りを使い、英文を完成させましょう。',reorder_missing:'不足する1語を補い、語群をすべて使って英文を完成させましょう。',ja_to_en:'日本語を英語にしましょう。',composition:'条件に合うように、英文を書きましょう。',word_form:q.ja==='be'?'':(q.en==='little'?'量が「少ない」の意味で、':q.en==='fish'?'普通の個体の数を表す形で、':'')+q.formLabel+'にしましょう。形が変わらない場合は、そのまま書きます。'})[q.type];}
function pointMarkup(q,item,printed=false){
 const tags=tagsOf(q);if(!tags.length)return '';
 const focus=item?.focus&&tags.includes(item.focus)?[item.focus,...tags.filter(t=>t!==item.focus)]:tags;
 if(printed)return `<p class="practice-point-line">練習ポイント：${focus.map(t=>esc(pointName(q,t))).join('／')}</p>`;
 const axes=axesOf(q).map(a=>a.label).join('・');
 return `<div class="practice-point"><span class="point-label">この問題で練習するポイント</span><ul>${focus.map(t=>`<li>${esc(pointName(q,t))}${printed?'':` <small class="tag-id">${esc(t)}</small>`}</li>`).join('')}</ul>${axes?`<p class="note">求められる操作（プリント基準）：${esc(axes)}</p>`:''}${printed?'':'<p class="note">問題に付いた分類です。あなたが間違えた原因を自動で判定したものではありません。</p>'}</div>`;
}
const PER_SHEET=10;   // ドリル形式は1枚10問（2026-12-17）。文字を大きく・解答欄を広くしたときは減らす（2026-12-18）
const perSheet=()=>S.textSize==='large'?7:S.answerSpace==='wide'?8:PER_SHEET;
const pageClass=()=>`${S.textSize==='large'?' t-large':''}${S.answerSpace==='wide'?' a-wide':''}`;
// 2026-12-17：プリントの題名は先生が入れたもの（S.printTitle）だけ。空欄なら題名を書かない（単元名などは自動で入れない）
const answerLabel=()=>S.answerDetail===false?'解答':S.answerDetail==='teacher'?'解答・解説（講師用）':'解答・解説';
const setMark=()=>S.setLabel?`<b class="d-set">プリント${esc(S.setLabel)}</b> ／ `:'';   // 何種類かまとめて作るときの A・B・C（2026-12-24）
// 採点用QR（2026-12-25、src/mark.js）：問題の1枚目の右上に付ける。先生がスマホで読み取って、まちがえた番号を入れる
const markQR=()=>S.mark?window.MARK.qr(S.set,{layout:S.layout,order:S.order,set:S.setLabel?'ABCDE'.indexOf(S.setLabel)+1:0}):null;
function paperHeader(name,answer=false,sheet=null){
 name=(name||'').trim();
 const mk=answer||sheet&&sheet.no>1?null:markQR(),mkHead=mk?` has-mark" style="--mk:${mk.mm}mm`:'',mkMeta=mk?' ／ 採点用QR（先生用）→':'',mkBox=mk?`<div class="m-qr">${mk.svg}</div>`:'';
 if(S.layout==='drill'){const n=sheet?sheet.count:S.set.length,multi=sheet&&sheet.total>1,band=answer||name;return `<header class="print-heading d-head${mkHead}">${band?`<div class="d-band">${answer?`<span class="d-band-label">${answerLabel()}</span>`:''}${name?`<span class="d-band-title">${esc(name)}</span>`:'<span class="d-band-title"></span>'}${multi?`<span class="d-band-sheet">${sheet.no}／${sheet.total}枚</span>`:''}</div>`:''}<p class="d-meta">${setMark()}${!band&&multi?`${sheet.no}／${sheet.total}枚 ／ `:''}テスト番号 ${esc(S.seed)} ／ ${sheet&&sheet.total>1?`${sheet.from}〜${sheet.to}問目（全${S.set.length}問）`:`${S.set.length}問`}${mkMeta}</p>${answer?'':`<div class="name-line"><span>氏名 _________________________</span><span>日付 ___________________</span><span class="score-box">点数<b></b>／${n}</span></div>`}${mkBox}</header>`;}
 return `<header class="print-heading${mkHead}">${answer||name?`<h1>${answer?answerLabel()+(name?'　':''):''}${esc(name)}</h1>`:''}<p>${setMark()}テスト番号 ${esc(S.seed)} ／ ${S.set.length}問${mkMeta}</p>${answer?'':`<div class="name-line"><span>氏名 _________________________</span><span>日付 ___________________</span></div>`}${mkBox}</header>`;}
// Keep necessary scenes, but omit teaching hints from worksheets and their preview.
function paperContext(q){
 const context=q.context||'';
 if(!(q.section==='entrance'||q.contextual)&&/[ぁ-んァ-ヶ一-龠]/.test(context))return '';   // 「現在完了の否定文です。」などの日本語のヒントは、プリントに出さない
 if(['クラスメートの学校生活や日常についての文です。','会話でよく使われる短縮形を含む文です。'].includes(context))return '';
 if(/^指定された「.+」の部分だけを変えます。$/.test(context))return '';
 if(/^「.+」を(?:元の形に戻し|短縮形にし)、空欄を完成させましょう。$/.test(context))return '';
 return context;
}
// プリントの問題は「① やること → ② 読むもの（ラベル付き） → ③ 書くところ（枠）」の順にそろえる。
function paperInstruction(q){
 const dialog=q.section==='entrance'||q.contextual,base=dialog?(q.sceneKind==='passage'?'文章に合うように':q.sceneKind==='situation'?'場面に合うように':'会話に合うように'):'日本語に合うように';
 if(q.triplet)return '原形に対応する過去形と過去分詞を、表に書きましょう。';
 if(q.type==='choice_inline'){
  if(q.exactForm)return `${base}、（　）の中から${q.context?.includes('元の形に戻し')?'短縮形を使わない':'短縮形の'}語句を選んで、○で囲みましょう。`;
  return `${base}、（　）の中から正しい語句を選んで、○で囲みましょう。`;
 }
 if(q.type==='fill_blank'){
  const n=blankWords(q).length,form=q.exactForm?(q.context?.includes('元の形に戻し')?'短縮形を使わずに':'短縮形で'):'';
  return n>1?`${base}、${form}（　）に英語を1語ずつ書きましょう（全部で${n}語）。`:`${base}、${form}（　）に入る英語を1語書きましょう。`;
 }
 if(q.type==='en_to_ja')return '英文を日本語に訳して、解答欄に書きましょう。';
 if(q.type==='composition')return '次の課題について、条件に合うように英文を解答欄に書きましょう。';
 if(q.type==='ja_to_en')return dialog?`${base}、日本語を英語に直して解答欄に書きましょう。`:'日本語を英語に直して、解答欄に書きましょう。';
 if(q.type==='rewrite')return '元の文を、指示のとおりに書きかえて解答欄に書きましょう。';
 if(q.type==='reorder')return `${base}、語群の語をすべて使って並べかえ、英文を解答欄に書きましょう。`;
 if(q.type==='reorder_extra')return `${base}、語群の語を並べかえて英文を書きましょう。語群には使わない語が1つあります。`;
 if(q.type==='reorder_missing')return `${base}、語群の語を並べかえて英文を書きましょう。足りない語が1つあるので、補って書きます。`;
 return instruction(q);
}
const nextSpeaker=ctx=>{const m=(ctx||'').trim().split('\n').pop().match(/^([AB]):/);return m?(m[1]==='A'?'B':'A'):'';};
// 空欄は、書けるだけの幅の下線にする（文字としては「(　　　)」のまま）
const blankMarkup=text=>esc(text).replace(/\(　　　\)/g,'(<span class="blank-space">　　　</span>)');
const readRow=(label,html,cls='')=>`<div class="q-row ${cls}"><span class="q-label">${label}</span><div class="q-body">${html}</div></div>`;
const answerBox=(label,cls='')=>`<div class="answer-box ${cls}"><span class="answer-label">${label}</span><div class="answer-lines ${cls==='long'||S.space==='wide'?'wide':''}"></div></div>`;
function paperQuestion(item,i,showInstr=true){const q=Q.get(item.qid),ctx=paperContext(q),dialog=q.section==='entrance'||q.contextual,who=dialog&&ctx?nextSpeaker(ctx):'';
 const ja=dialog&&['choice_inline','fill_blank'].includes(q.type)?'':questionJapanese(q);
 const read=[],write=[];let reply='';
 // 会話の続き（B: …）は「会話」の欄にまとめ、英文の行は作らない
 const enRow=html=>{if(who)reply=`<div class="q-line"><span class="speaker">${who}:</span> ${html}</div>`;else read.push(readRow('英文',html,'q-en'));};
 if(q.triplet){read.push(readRow('意味',`<p class="ja-prompt">${esc(q.triplet.meaning)}${q.en==='be'?'（過去形は was / were の両方）':''}</p>`));write.push(`<table class="paper-triplet"><thead><tr><th>原形</th><th>過去形</th><th>過去分詞</th></tr></thead><tbody><tr><td>${esc(q.en)}</td><td><span class="write-slot"></span></td><td><span class="write-slot"></span></td></tr></tbody></table>`);}
 else if(q.type==='choice_inline'){if(ja)read.push(readRow('日本語',`<p class="ja-prompt">${esc(ja)}</p>`));enRow((`<p class="prompt">${esc(q.prompt).replace(esc('(　　　)'),`( <span class="choice-set">${item.choices.map(esc).join('<span class="sep"> / </span>')}</span> )`)}</p>`));}
 else if(q.type==='fill_blank'){if(ja)read.push(readRow('日本語',`<p class="ja-prompt">${esc(ja)}</p>`));enRow(`<p class="prompt">${blankMarkup(blankPrompt(q))}</p>`);}
 else if(q.type.startsWith('reorder')){if(ja)read.push(readRow('日本語',`<p class="ja-prompt">${esc(ja)}</p>`));read.push(readRow('語群',`<p class="prompt word-bank">［ ${item.tokens.map(esc).join('<span class="sep"> / </span>')} ］</p>`,'q-en'));write.push(answerBox('答え（英文）'));if(q.type==='reorder_extra')write.push(`<div class="answer-inline"><span class="answer-label">使わない語</span><span class="write-slot"></span></div>`);if(q.type==='reorder_missing')write.push(`<div class="answer-inline"><span class="answer-label">補った語</span><span class="write-slot"></span></div>`);}
 else if(q.type==='word_form'){if(q.category==='some_any')read.push(readRow('日本語',`<p class="ja-prompt">${esc(questionJapanese(q))}</p>`));if(q.longForm){read.push(readRow('英文',`<p class="prompt">${esc(q.en)}</p>`,'q-en'));write.push(answerBox('答え'));}else read.push(readRow('語',`<p class="prompt">${esc(q.en)}<span class="arrow">→</span><span class="write-slot"></span></p>`,'q-en'));if(q.tripletReference?.base==='be')read.push(`<p class="q-note">was / were の両方を書きましょう。</p>`);}
 else if(q.type==='en_to_ja'){enRow(`<p class="prompt">${esc(q.en)}</p>`);write.push(answerBox('答え（日本語）'));}
 else if(q.type==='composition'){read.push(readRow('課題',`<p class="ja-prompt q-strong">${esc(q.ja)}</p>`));read.push(readRow('条件',`<ul class="ja-prompt composition-conditions">${(q.conditions||[]).map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`));write.push(answerBox('答え（英文）','long'));}
 else if(q.type==='rewrite'){read.push(readRow('元の文',`<p class="prompt">${esc(q.en)}</p>`,'q-en'));read.push(readRow('指示',`<p class="ja-prompt q-strong">${esc(q.instruction)}</p>`));write.push(answerBox('答え（英文）'));}
 else {read.push(readRow('日本語',`<p class="ja-prompt">${esc(q.ja)}</p>`));write.push(answerBox('答え（英文）'));}
 if(ctx)read.unshift(readRow(/^[AB]:/.test(ctx)?'会話':q.sceneKind==='passage'?'文章':q.sceneKind==='situation'?'場面':'条件',`<p class="paper-context">${esc(ctx)}</p>${reply}`,'q-dialog'));
 return `<article class="paper-question qt-${esc(q.type)}" data-question-id="${esc(q.id)}">${showInstr?`<div class="paper-title"><span class="q-no">${i+1}.</span> ${esc(paperInstruction(q))}</div>`:`<div class="paper-title compact"><span class="q-no">${i+1}.</span></div>`}<div class="q-read">${read.join('')}</div>${write.length?`<div class="q-write">${write.join('')}</div>`:''}</article>`;
}
function paperAnswer(item,i,label=`${i+1}.`){if(S.answerDetail==='brief')return briefAnswer(item,i,label);if(S.answerDetail==='teacher')return teacherAnswer(item,i,label);const q=Q.get(item.qid),v=q.triplet||q.tripletReference,answers=displayAnswers(q);return `<article class="paper-answer"><b>${esc(label)} ${esc(q.triplet?q.en+' → '+q.answers.join(' → '):q.type==='fill_blank'?blankPrompt(q,true):(q.type==='composition'?'解答例：':'')+q.answers[0])}</b><p class="answer-unit">単元：${esc(questionUnit(q))}</p>${pointMarkup(q,item,true)}<p>${esc(q.explanation)}</p>${explanationDetail(q,item,true)}${q.contextual?`<p>意味：${esc(q.ja)}</p>`:''}${q.type==='reorder_extra'?`<p>使わない語：${esc(q.extra)}</p>`:''}${q.type==='reorder_missing'?`<p>補った語：${esc(q.tokens[q.missingIndex])}</p>`:''}${q.type==='composition'?`<p>採点の観点：${esc((q.rubric||[]).join('／'))}。条件を満たし、意味の通る英文なら、解答例と違っても正解です。</p>`:q.manual?'<p>採点の観点：意味／時制・主語・否定／必要な語句。意味の合う別表現も認めます。</p>':''}${answers.length>1&&!v?`<p>${q.type==='composition'?'ほかの解答例':'別解'}：${answers.slice(1).map(esc).join(' ／ ')}</p>`:''}${v?`<p>${esc(v.base)} → ${esc(v.past)} → ${esc(v.participle.join(' / '))}</p>`:verbsShown(q).map(id=>V.get(id)).filter(Boolean).slice(0,2).map(v=>`<p>${esc(v.base)} → ${esc(v.past)} → ${esc(v.participle.join(' / '))}</p>`).join('')}</article>`;}
function compactForms(){return `<p class="paper-instruction">指定された形を書きなさい。同じ形になる場合も省略せずに書きます。3形では過去形・過去分詞の両方を書きます。</p><table class="compact-forms"><thead><tr><th>番号</th><th>変化</th><th>原形</th><th>答え（3形：過去形 → 過去分詞）</th></tr></thead><tbody>${S.set.map((item,i)=>{const q=Q.get(item.qid);return `<tr data-question-id="${esc(q.id)}"><td>${i+1}</td><td>${esc(q.triplet?'3形':q.formLabel)}${q.en==='be'&&(q.triplet||q.tripletReference)?'<small>過去形は was / were</small>':''}${q.en==='little'?'<small>量が少ない</small>':''}${q.en==='fish'?'<small>個体の数</small>':''}</td><td lang="en">${esc(q.en)}</td><td>${q.triplet?'<span class="two-slots"><i></i><b>→</b><i></i></span>':'<span class="single-slot"></span>'}</td></tr>`;}).join('')}</tbody></table>`;}
// まとめて出すときは、見出しと指示文を1回だけ書き、各問は番号と問題だけにする（苦手な生徒でも読む量が少なくてすむように。2026-12-17）
const stepName=(item,q)=>item.check?CHECK_NAME:(STEPS[stepOf(q.type)]||[TYPES.get(q.type)])[0];
function sectionHeads(items){
 const step=isStep();
 if(S.layout==='drill'){   // ドリル形式：指示文ごとに大問（1. 2. …）、その中の小問は (1) (2) …（参考：市販の演習プリント。2026-12-17）
  let prevG='',prevI='',big=0,small=0,stepNo=0;
  return items.map(item=>{const q=Q.get(item.qid),g=step?stepName(item,q):'',ins=drillInstruction(q);let h='';
   if(step&&g!==prevG){stepNo++;h+=`<h2 class="paper-section">${`<span class="step-no">STEP ${stepNo}</span>`}${esc(g)}${g===CHECK_NAME?'<small class="step-note">はじめて出る文です</small>':''}</h2>`;prevI='';}
   if(ins!==prevI){big++;small=0;h+=`<div class="d-big"><span class="d-big-no">${big}.</span><span>${esc(ins)}</span></div>`;}
   small++;prevG=g;prevI=ins;return {head:h,showInstr:false,label:`(${small})`,answerLabel:`${big}-(${small})`,big,ins,step:step?`<h2 class="paper-section"><span class="step-no">STEP ${stepNo}</span>${esc(g)}${g===CHECK_NAME?'<small class="step-note">はじめて出る文です</small>':''}</h2>`:''};});
 }
 const grouped=S.order!=='mixed';let prevG='',prevI='',no=0;
 return items.map((item,i)=>{const q=Q.get(item.qid),g=step?stepName(item,q):TYPES.get(q.type),ins=paperInstruction(q);let h='';
  if(grouped&&g!==prevG){no++;h=`<h2 class="paper-section">${step?`<span class="step-no">STEP ${no}</span>`:''}${esc(g)}${g===CHECK_NAME?'<small class="step-note">はじめて出る文です</small>':''}</h2>`;prevI='';}
  if(grouped&&ins!==prevI)h+=`<p class="paper-section-instruction">${esc(ins)}</p>`;
  prevG=g;prevI=ins;return {head:h,showInstr:!grouped,label:`${i+1}.`,answerLabel:`${i+1}.`};});
}
// ドリル形式の指示文（大問の見出し）。どの形式にも解答欄がある
function drillInstruction(q){
 const dialog=q.section==='entrance'||q.contextual,base=dialog?(q.sceneKind==='passage'?'文章に合うように':q.sceneKind==='situation'?'場面に合うように':'会話に合うように'):'日本語に合うように';
 if(q.triplet||q.type==='word_form'||q.type==='fill_blank'||q.type==='composition')return paperInstruction(q).replace('、表に書きましょう','、解答欄に書きましょう');
 if(q.type==='choice_inline')return q.exactForm?`${base}、（　）内から${q.context?.includes('元の形に戻し')?'短縮形を使わない':'短縮形の'}語句を選んで、解答欄に書きましょう。`:`${base}、（　）内から正しい語句を選んで、解答欄に書きましょう。`;
 if(q.type==='en_to_ja')return '次の英文を日本語に直しましょう。';
 if(q.type==='ja_to_en')return dialog?`${base}、日本語を英語に直しましょう。`:'次の日本語を英語に直しましょう。';
 if(q.type==='rewrite')return '次の英文を、（　）内の指示にしたがって書きかえましょう。';
 if(q.type==='reorder')return `${base}、（　）内の語句を並べかえて、英文を書きましょう。`;
 if(q.type==='reorder_extra')return `${base}、（　）内の語句から不要な語を1つ除いて並べかえ、英文を書きましょう。`;
 if(q.type==='reorder_missing')return `${base}、（　）内の語句に足りない語を1つ補って並べかえ、英文を書きましょう。`;
 return paperInstruction(q);
}
// 英語を書く欄は英語ノートのような5線（cls='ja' は日本語を書く1本線）
const writeLine=(n=1,cls='')=>cls==='ja'?`<div class="d-write ja"><span></span></div>`:`<div class="d-write">${'<span class="d-staff"><i></i><i></i><i></i><i></i><i></i></span>'.repeat(n)}</div>`;
function drillQuestion(item,label){const q=Q.get(item.qid),ctx=paperContext(q),dialog=q.section==='entrance'||q.contextual,who=dialog&&ctx?nextSpeaker(ctx):'';
 const ja=dialog&&['choice_inline','fill_blank'].includes(q.type)?'':questionJapanese(q);
 const en=html=>`<p class="d-en">${who?`<span class="speaker">${who}:</span> `:''}${html}</p>`,jp=t=>t?`<p class="d-ja">${esc(t)}</p>`:'';
 const bank=toks=>`<span class="d-bank">( ${toks.map(esc).join(' / ')} )</span>`,slot=(l='')=>`<span class="d-slot">${l?`<small>${l}</small>`:''}</span>`;
 let body='',side='';
 if(q.triplet){body=`<p class="d-en">${esc(q.en)}<span class="d-ja-inline">（${esc(q.triplet.meaning)}${q.en==='be'?'・過去形は was / were の両方':''}）</span></p>`;side=`${slot('過去形')}${slot('過去分詞')}`;}
 else if(q.type==='word_form'){body=(q.category==='some_any'?jp(questionJapanese(q)):'')+`<p class="d-en">${esc(q.en)}${q.formLabel?`<span class="d-ja-inline">（${esc(q.formLabel)}）</span>`:''}</p>`+(q.longForm?writeLine():'');if(!q.longForm)side=slot();}
 else if(q.type==='choice_inline'){body=en(esc(q.prompt).replace(esc('(　　　)'),`(&nbsp;<span class="choice-set">${item.choices.map(esc).join(' / ')}</span>&nbsp;)`))+jp(ja);side=slot();}   // かっこが行の頭に1つだけ残らないように
 else if(q.type==='fill_blank'){body=jp(ja)+en(blankMarkup(blankPrompt(q)));}
 else if(q.type.startsWith('reorder')){body=(dialog?`<p class="d-en">${who?`<span class="speaker">${who}:</span> `:''}${bank(item.tokens)}</p>`:`<p class="d-ja">${esc(ja)}</p><p class="d-en d-bank-line">${bank(item.tokens)}</p>`)+writeLine();if(q.type!=='reorder')side=slot(q.type==='reorder_extra'?'不要な語':'補った語');}
 else if(q.type==='en_to_ja')body=en(esc(q.en))+writeLine(1,'ja');
 else if(q.type==='rewrite')body=`<p class="d-en">${esc(q.en)}<span class="d-ja-inline">（${esc(q.instruction.replace(/しなさい。$|にしなさい。$/,m=>m==='にしなさい。'?'に':'').replace(/。$/,''))}）</span></p>`+writeLine();
 else if(q.type==='composition')body=`<p class="d-ja d-strong">${esc(q.ja)}</p><ul class="d-conditions">${(q.conditions||[]).map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`+writeLine(3);
 else body=(who?`<p class="d-ja"><span class="speaker">${who}:</span> ${esc(q.ja)}</p>`:jp(q.ja))+writeLine();
 if(ctx)body=`<div class="d-context">${esc(ctx)}</div>`+body;
 return `<article class="d-item qt-${esc(q.type)}" data-question-id="${esc(q.id)}"><span class="d-no">${label}</span><div class="d-body">${body}</div>${side?`<div class="d-side">${side}</div>`:''}</article>`;
}
// ドリル形式の解答ページの先頭：丸付け用に、答えだけを大問ごとに並べる
function answerList(heads){
 const short=(item)=>{const q=Q.get(item.qid);if(q.triplet)return q.answers.join(' → ');if(q.type==='fill_blank')return [...new Set([blankWords(q).join(' '),...displayAnswers(q)])].join(' / ');/* 別解も出す（to / with、who / that。丸付けで×にしないため） */
  let a=(q.type==='composition'?'（例）':'')+q.answers[0];if(q.type==='reorder_extra')a+=`（不要：${q.extra}）`;if(q.type==='reorder_missing')a+=`（補う：${q.tokens[q.missingIndex]}）`;return a;};
 const groups=[];S.set.forEach((it,i)=>{const l=heads[i].answerLabel,[big,small]=l.includes('-')?l.split('-'):['',l];let g=groups.find(x=>x.big===big);if(!g)groups.push(g={big,rows:[]});g.rows.push(`<span><b>${esc(small)}</b> ${esc(short(it))}</span>`);});
 return `<div class="d-answer-list">${groups.map(g=>`<div class="d-answer-row"><span class="d-big-no">${esc(g.big)}</span><div>${g.rows.join('')}</div></div>`).join('')}</div>`;
}
function paperItem(item,i,h){return S.layout==='drill'?drillQuestion(item,h.label):paperQuestion(item,i,h.showInstr);}
// 簡単な解説（2026-12-18）：正解と、文法のきまりを1つだけ（選択肢ごとの説明・別解・採点の観点は出さない。生徒に配る用）
function briefAnswer(item,i,label){const q=Q.get(item.qid),a=displayAnswers(q),first=String(q.explanation||'').split(/(?<=。)/)[0];return `<article class="paper-answer brief"><b>${esc(label)} ${esc(q.type==='fill_blank'?blankPrompt(q,true):(q.type==='composition'?'解答例：':'')+a[0])}</b>${q.type==='fill_blank'&&a.length>1?`<p>別解：${a.slice(1).map(esc).join(' ／ ')}</p>`:''}${first?`<p>${esc(first)}</p>`:''}</article>`;}
// 講師用の解説（2026-12-24）：正解・解説・よくある誤答・見るところ・声かけ。
// 同じつまずきが2問以上あるときは、「見るところ・声かけ」を最初に1回だけまとめて書く（同じ文が何度も並ばないように）
const teacherTag=item=>{const q=Q.get(item.qid);return TEACHER.noteTag(q,item,tagsOf(q));};
const teacherTags=()=>{const m=new Map();S.set.forEach((it,i)=>{const t=teacherTag(it);if(t)m.has(t)?m.get(t).push(i):m.set(t,[i]);});return m;};
const noteLines=t=>{const n=TEACHER.note(t);return `<p class="t-note"><b>見るところ</b>${esc(n[0])}</p><p class="t-note"><b>声かけ</b>${esc(n[1])}</p>`;};
function teacherTop(heads){const many=[...teacherTags()].filter(([,a])=>a.length>1);
 return many.length?`<div class="t-top"><h3>何度か出てくるつまずき</h3>${many.map(([t,a])=>`<div class="t-top-row"><p class="t-top-name"><b>${esc(tagName(t))}</b><span>${a.map(i=>esc(String(heads[i].answerLabel).replace(/\.$/,''))).join('・')}</span></p>${noteLines(t)}</div>`).join('')}</div>`:'';}
function teacherAnswer(item,i,label){
 const q=Q.get(item.qid),a=displayAnswers(q),t=teacherTag(item),many=t&&teacherTags().get(t)?.length>1,w=TEACHER.wrongExamples(q);
 const rows=w.map(x=>`<li><span class="t-mark">${x.kind}</span><span><span lang="en">${esc(x.before)}<b>${esc(x.word)}</b>${esc(x.after)}</span>${x.kind==='△'?'<small>日本語と合わない</small>':''}${x.why?`<small>${esc(x.why)}</small>`:''}</span></li>`).join('');
 return `<article class="paper-answer teacher"><b class="t-answer">${esc(label)} ${esc(q.triplet?q.en+' → '+a.join(' → '):q.type==='fill_blank'?blankPrompt(q,true):q.type==='choice_inline'?q.prompt.replace('(　　　)','('+a[0]+')'):(q.type==='composition'?'解答例：':'')+a[0])}</b>${a.length>1&&!q.triplet&&!q.tripletReference?`<p>別解：${a.filter(x=>q.type!=='fill_blank'||x!==q.target).slice(q.type==='fill_blank'?0:1).map(esc).join(' ／ ')}</p>`:''}${q.type==='reorder_extra'?`<p>使わない語：${esc(q.extra)}</p>`:''}<p>${esc(q.explanation)}</p>${rows?`<div class="t-wrong"><b>よくある誤答</b><ul>${rows}</ul></div>`:''}${q.type==='composition'?`<p>採点の観点：${esc((q.rubric||[]).join('／'))}</p>`:''}${t?(many?`<p class="t-ref">つまずき：${esc(tagName(t))}（はじめのまとめを見る）</p>`:noteLines(t)):''}</article>`;}
function answersBody(heads){return answerList(heads)+(S.answerDetail==='teacher'?teacherTop(heads):'')+(S.answerDetail===false?'':S.set.map((it,i)=>paperAnswer(it,i,heads[i].answerLabel)).join(''));}
// 単語リスト（2026-12-24）：このプリントに出る単語の意味を、問題とは別の紙にまとめる。
// 答えを教えないように、書いたり選んだりする語（hidden）は元の形だけを載せる。元の形がそのまま答えになる語と、意味の違いで選ぶ語は載せない。
const GL={m:{},f:{},w:{},i:[],p:[],s:[],...(window.GLOSSARY||{})},IRREGULAR=new Set([...GL.i,'left']);
const EITHER={building:'build',used:'use',meeting:'meet',left:'leave',leaves:'leave'},NOUN_BEFORE=new Set('a an the this that these those my your his her our their its tall new old big high large turn turned on which fallen eating with'.split(' '));   // 前の語で、動詞の形か別の語かを見分ける（is building／this building）
const FORM_BASE={...EITHER,children:'child',women:'woman',men:'man',feet:'foot',teeth:'tooth',mice:'mouse',geese:'goose',better:'good',best:'good',worse:'bad',worst:'bad',least:'little',most:'many',cannot:''};
const GRAMMAR_WORDS=new Set('although while since during between among until without because before after if then too also very any some much many few little enough have every both either neither another other else yet already still never ever just once again ago here now one myself yourself himself herself ourselves themselves cannot nor as under about from but more most less'.split(' '));
const wordsOf=text=>String(text||'').replace(/[’]/g,"'").match(/[A-Za-z]+(?:'[a-z]+)*|[.?!,()|]/g)||[];
const headWord=(w,prev='')=>{const l=w.toLowerCase().replace(/^let's$/,'').replace(/'s$/,'');if(EITHER[l]&&!NOUN_BEFORE.has(prev.toLowerCase()))return EITHER[l];return GL.m[l]?l:GL.f[l]||null;};
const baseWord=w=>{const l=w.toLowerCase().replace(/^let's$/,'').replace(/'s$/,'');return FORM_BASE[l]??(GL.f[l]||(GL.m[l]?l:null));};
const PHRASES=GL.p.map(([w,m])=>{const t=w.replace(/ ～$/,'').split(' '),skip=t[0]==='be';return {w,m,t:(skip?t.slice(1):t).map(x=>headWord(x)||x)};}).sort((a,b)=>b.t.length-a.t.length);
function wordParts(item){   // visible：紙に見えている英文（|は空所）／hidden：答えになる語
 const q=Q.get(item.qid),ctx=paperContext(q)||'';
 if(q.type==='composition'||q.type==='word_form')return {visible:ctx,hidden:[]};
 if(q.type==='choice_inline'){const heads=new Set(item.choices.flatMap(c=>wordsOf(c).map(baseWord)).filter(Boolean));return {visible:ctx+' | '+(q.prompt||'').replace('(　　　)','|'),hidden:heads.size===1&&item.choices.every(c=>wordsOf(c).some(baseWord))?item.choices.flatMap(wordsOf):[],asked:wordsOf(q.answers[0])};}
 if(q.type==='fill_blank')return {visible:ctx+' | '+(q.prompt||'').replace('(　　　)','|'),hidden:q.answers.slice(0,1).flatMap(wordsOf),asked:q.answers.flatMap(wordsOf),blank:true};
 if(q.type==='reorder_missing'){const t=q.tokens||[],k=q.missingIndex;return {visible:ctx+' | '+t.map((x,i)=>i===k?'|':x).join(' '),hidden:wordsOf(t[k]),asked:wordsOf(t[k]),blank:true};}
 if(q.type==='ja_to_en')return {visible:ctx,hidden:wordsOf(q.answers[0]),asked:[],written:true};
 return {visible:ctx+' | '+(q.en||''),hidden:[],asked:[]};
}
// have は「持っている・食べる」などの意味のときだけ載せる（have to・現在完了・Has the train …? は文法として習うので載せない）
const HAVE_NEXT=/^(a|an|the|some|any|no|my|your|his|her|our|their|two|three|four|five|six|ten|many|much|few|little|several|enough|more|another|lunch|dinner|breakfast|time|fun|something|anything|wings|class)$/;
const PLACE_NEXT=/^(the|a|an|my|your|his|her|our|their|this|that|school|bed|work|[A-Z].*|[^A-Za-z].*)$/,SENSES=GL.s.map(([w,a,form,b,m])=>({w,a:new RegExp(a),form,b:new RegExp(b),m}));
const skipWord=(v,i,h)=>{const t=v[i],next=(v[i+1]||'').toLowerCase(),prev=v[i-1]||'';
 if(h==='have')return !HAVE_NEXT.test(next)||!/^[A-Za-z]/.test(prev)||/^(long|times|where|how|why|when)$/i.test(prev);
 if(h==='go'&&t.toLowerCase()==='going'&&next==='to'&&!PLACE_NEXT.test(v[i+2]||'.'))return true;   // be going to 〜（未来）
 return prev==='.'&&/^(Mr|Mrs|Ms)$/.test(v[i-2]||'');};   // Mr. Brown などの名前
const senseOf=(v,i,h)=>SENSES.find(s=>s.w===h&&s.form===v[i].toLowerCase()&&s.a.test((v[i-1]||'').toLowerCase())&&s.b.test((v[i+1]||'').toLowerCase()));
function wordEntries(items){
 const out=new Map(),asked=new Set(),write=new Set(),add=(w,m,form,own)=>{const k=own?w+'|'+m:w,e=out.get(k)||{w,m,forms:new Set(),own:!!own};if(form)e.forms.add(form);out.set(k,e);};   // own：この英文だけの意味（単語帳の意味とちがうので、QRコードの練習には出さない）
 const parts=items.map(wordParts);
 for(const p of parts)for(const w of p.asked||[]){asked.add(w.toLowerCase());if(p.blank)write.add(w.toLowerCase());}   // write：空所に書く答え
 const phrasesIn=tokens=>{   // 熟語にふくまれる語は、単語としては載せない
  const heads=tokens.map((t,i)=>headWord(t,tokens[i-1])||t.toLowerCase()),used=new Set();
  for(let i=0;i<heads.length;i++)for(const p of PHRASES)if(!used.has(i)&&p.t.every((x,k)=>heads[i+k]===x)&&!p.t.some((x,k)=>asked.has(x)&&tokens[i+k].toLowerCase()!==x)){add(p.w,p.m);p.t.forEach((_,k)=>used.add(i+k));break;}
  return used;};
 for(const p of parts){
  const v=wordsOf(p.visible),used=phrasesIn(v);
  v.forEach((t,i)=>{if(used.has(i))return;const l=t.toLowerCase().replace(/'s$/,''),h=headWord(t,v[i-1]);if(!h||GRAMMAR_WORDS.has(h)&&(asked.has(h)||h==='have'&&(asked.has('has')||asked.has('had')))||skipWord(v,i,h))return;const s=senseOf(v,i,h);if(s)return add(GL.w[h]||h,s.m,'',true);add(GL.w[h]||h,GL.m[h],IRREGULAR.has(l)&&l!==h?l:'');});
  const w=p.hidden,usedH=p.written?phrasesIn(w):new Set();
  w.forEach((t,i)=>{if(usedH.has(i))return;const l=t.toLowerCase(),h=baseWord(t);if(!h||!GL.m[h]||GRAMMAR_WORDS.has(h)||write.has(h))return;add(GL.w[h]||h,GL.m[h]);});
 }
 return [...out.values()].sort((a,b)=>a.w.localeCompare(b.w,'en',{sensitivity:'base'}));
}
// 単語リストの QR コード（2026-12-24）：スマホで英単語テストを開き、このプリントの単語だけをカードと4択で練習できる。
// w= は語の番号を2文字ずつで表す（英単語テストの src/core/share.js の packNos と同じ）。生徒の情報は入れない
const DRILL_URL='https://sk8eralpha0-wq.github.io/eitango-test/',DRILL_MAX=65,DRILL_MIN=5;
const DRILL_NO=new Map([...Object.entries(GL.n||{}),...GL.p.filter(p=>p[2]).map(p=>[p[0],p[2]])]),drillNo=e=>e.own?undefined:DRILL_NO.get(e.w);
function drillLink(entries){
 const c='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',nos=[...new Set(entries.map(drillNo).filter(Boolean))].sort((a,b)=>a-b);
 return nos.length<DRILL_MIN||nos.length>DRILL_MAX?null:{n:nos.length,url:`${DRILL_URL}#d=integrated&w=${nos.map(x=>c[x>>6]+c[x&63]).join('')}&dir=en-ja&q=20`};}
function wordSheets(name){
 const all=wordEntries(S.set);if(!all.length)return '';
 const wide=s=>[...s].reduce((n,c)=>n+(c.charCodeAt(0)<256?.55:1),0),B5=S.paper==='B5',large=S.textSize==='large';
 const perLine=(B5?12.5:15)/(large?1.18:1),enLine=(B5?8.2:9.8)/(large?1.18:1),room=Math.floor((B5?27.5:33.5)/(large?1.18:1));   // 1段に入る行数
 const lines=e=>Math.max(Math.ceil(wide(e.m)/perLine),Math.ceil(wide(e.w+(e.forms.size?`（${[...e.forms].join('・')}）`:''))/enLine));
 const cols=[[]];let used=0;const total=all.reduce((n,e)=>n+lines(e)+.35,0),goal=total<=room*2?Math.max(total/2,8):room;   // 1枚で足りるときは、左右の段をそろえる
 for(const e of all){const h=lines(e)+.35;if(used+h>(cols.length===1&&total<=room*2?goal+1:room)&&cols.at(-1).length){cols.push([]);used=0;}cols.at(-1).push(e);used+=h;}
 const pages=[];for(let i=0;i<cols.length;i+=2)pages.push(cols.slice(i,i+2));
 const known=all.filter(drillNo),parts=Math.max(1,Math.ceil(known.length/DRILL_MAX));   // 1つに入りきらないときは、同じくらいの数に分けて、1枚に1つずつ付ける
 const drill=k=>{const d=k<parts?drillLink(known.slice(Math.round(k*known.length/parts),Math.round((k+1)*known.length/parts))):null;return d?`<div class="w-qr"><p><b>スマホで練習${parts>1?` ${k+1}／${parts}`:''}</b><br>${d.n===all.length?`${d.n}語`:`${all.length}語のうち${d.n}語`}を、カードと4択で練習できます。</p>${window.makeQRSvg(d.url)}</div>`:'';};
 const row=e=>`<li><span lang="en">${esc(e.w)}${e.forms.size?`<small>（${[...e.forms].map(esc).join('・')}）</small>`:''}</span><span>${esc(e.m)}</span></li>`;
 return pages.map((p,k)=>`<section class="words-page${large?' t-large':''}"><header><h2>単語リスト</h2>${name?`<span class="w-name">${esc(name)}</span>`:''}<p>${setMark()}${pages.length>1?`${k+1}／${pages.length}枚 ／ `:''}テスト番号 ${esc(S.seed)} ／ ${all.length}語</p>${drill(k)}</header><div class="w-cols">${p.map(c=>`<ul>${c.map(row).join('')}</ul>`).join('')}</div></section>`).join('');
}
// 1枚に入れる問題（2026-12-19）：10問（大きめの文字は7問・広い解答欄は8問）を上限に、実際の高さで詰める。
// 英作文や並べかえが多い枚を10問のまま縮めると、B5 では文字が半分近くまで小さくなっていたため。
const ONE_MIN=.88;   // 「1枚に収める」で文字を縮める下限（英文12pt→約10.5pt。2026-12-24）
const ONE_TIGHT=1;   // 1枚に収めるとき、1問ごとに詰める余白（mm）
let oneRatio=0;      // 直前の計算で、1枚に入れるのに必要な縮小率（1以上ならそのまま入る）
function oneSheet(){const keep={onePage:S.onePage,output:S.output};S.onePage=true;S.output='questions';oneRatio=0;try{planSheets(sectionHeads(S.set),S.printTitle||'');return oneRatio;}finally{Object.assign(S,keep);}}   // S.set が1枚に入るか：ONE_MIN 以上なら入る
// 最後の紙がすかすか（前の紙の半分より少ない）になるときは、枚数を変えずに、前の紙と量をそろえる（2026-12-24。10問・9問・1問 → 7問・7問・6問）
function evenPages(starts,cut,n,size,fits){
 const out=[],segs=cut>0?[[0,cut],[cut,n]]:[[0,n]];
 for(const [a,b] of segs){const own=starts.filter(x=>x>=a&&x<b),k=own.length,count=i=>(own[i+1]??b)-own[i];
  if(k<2||count(k-1)*2>=count(k-2)){out.push(...own);continue;}
  const memo=new Map(),best=(from,left)=>{const key=from+'|'+left;if(memo.has(key))return memo.get(key);let r=null;
   if(left===1)r=fits(from,b)?{cost:size(from,b)**2,at:[from]}:null;
   else for(let to=from+1;to<=b-left+1&&fits(from,to);to++){const next=best(to,left-1),cost=next&&size(from,to)**2+next.cost;if(next&&(!r||cost<r.cost))r={cost,at:[from,...next.at]};}
   memo.set(key,r);return r;};
  out.push(...(best(a,k)?.at||own));}
 return out;
}
// 並べかえだけの紙は、10問が1枚に入るように、余白と行間を詰める（2026-12-25）。5線の高さは、紙に入るいちばん高いものにする（mm）
const ROW_STAFF=[9.5,9,8.5,8,7.5,7],rowMin=()=>S.paper==='B5'?.74:.88,rowsTight=()=>S.textSize!=='large'&&S.answerSpace!=='wide';
const isRow=i=>Q.get(S.set[i].qid).type.startsWith('reorder');
const oneMin=()=>S.set.length<=PER_SHEET&&rowsTight()&&S.set.every((_,i)=>isRow(i))?rowMin():ONE_MIN;   // 「1枚に収める」の下限。並べかえだけの10問は、ふだんの詰め方と同じにする
function planSheets(heads,name){
 const PER=perSheet(),n=S.set.length,cut=S.onePage?-1:S.set.findIndex(it=>it.check);   // 「確かめる」は新しい紙から始める（別に配って、点数を分けて見られるように）
 const run=(a,b)=>Array.from({length:Math.ceil((b-a)/PER)},(_,k)=>a+k*PER),fixed=()=>cut>0?[...run(0,cut),...run(cut,n)]:run(0,n).length?run(0,n):[0];
 const root=document.getElementById('print-root');if(!root||n<=1){oneRatio=n?1:0;return fixed();}
 const keepHtml=root.innerHTML,keepStyle=root.getAttribute('style'),keepClass=root.className;
 try{
  const {w,avail}=sheetGeom();
  root.className='';root.style.cssText=`display:block;position:absolute;left:-10000px;top:0;width:${w}mm;visibility:hidden`;
  const body=S.set.map((item,i)=>heads[i].head+paperItem(item,i,heads[i])).join('');
  root.innerHTML=`<section class="d-page${pageClass()}">${paperHeader(name,false,{no:1,total:9,from:1,to:n,count:n})}<div class="d-page-body">${body}</div></section>`;
  const pg=root.querySelector('.d-page'),bd=pg.querySelector('.d-page-body'),items=[...bd.children].filter(e=>e.classList.contains('d-item'));
  if(items.length!==n)return fixed();
  const mm=root.getBoundingClientRect().width/w,top=e=>e.getBoundingClientRect().top/mm,bot=e=>e.getBoundingClientRect().bottom/mm;
  const head=top(bd)-top(pg),cont=9;pg.querySelector('.print-heading').outerHTML=paperHeader(name,false,{no:2,total:9,from:1,to:n,count:n});const contHead=top(bd)-top(pg),later=avail-contHead-3,roomAt=from=>from||n<=30?later:avail-head-3;   // 30問までは、QRの分（約9mm）で紙が増えないように、1枚目をほんの少し縮めて入れる（fitSheets）
    // 続きの大問見出し（つづき）の分をあける
  const measure=()=>{const y0=items.map(e=>{let t=e;while(t.previousElementSibling&&!t.previousElementSibling.classList.contains('d-item'))t=t.previousElementSibling;return top(t);}),y1=items.map(bot);return (a,b)=>y1[b-1]-y0[a];};
  const big=a=>heads[a].head.includes('d-big')?0:cont,normal=measure(),rows=S.set.map((_,i)=>rowsTight()&&isRow(i)),allRows=(a,b)=>rows.slice(a,b).every(Boolean);
  let tight=normal;if(rows.some(Boolean)){pg.classList.add('r-tight');pg.style.setProperty('--r-staff',ROW_STAFF.at(-1)+'mm');tight=measure();}
  const used=(a,b)=>(allRows(a,b)?tight:normal)(a,b)+big(a),room=(a,b)=>allRows(a,b)?avail/rowMin()-(a?contHead:head)-1:roomAt(a);   // 並べかえだけの紙は、詰めたうえで、文字を rowMin まで縮めてよい
  if(S.onePage){oneRatio=(avail-1)/(head+(allRows(0,n)?tight:normal)(0,n)-n*(allRows(0,n)?0:ONE_TIGHT));if(oneRatio>=oneMin())return [0];}   // 入りきらないときは、ふつうに分ける
  const starts=[0];let from=0;
  for(let i=1;i<n;i++)if(i===cut||i-from>=PER||used(from,i+1)>room(from,i+1)){starts.push(i);from=i;}
  return evenPages(starts,cut,n,used,(a,b)=>b-a<=PER&&(b-a===1||used(a,b)<=room(a,b)));
 }catch{return fixed();}
 finally{root.innerHTML=keepHtml;keepStyle===null?root.removeAttribute('style'):root.setAttribute('style',keepStyle);root.className=keepClass;}
}
function printMarkup(){
 const heads=sectionHeads(S.set);
 const name=S.printTitle||'';
 const words=S.words&&S.output!=='answers'?wordSheets(name):'';
 if(S.layout==='drill'&&S.output!=='answers'){
  const starts=planSheets(heads,name),total=starts.length,sheets=[];
  for(let k=0;k<total;k++){const from=starts[k],to=k+1<total?starts[k+1]:S.set.length;
   const body=S.set.slice(from,to).map((item,j)=>{const i=from+j,h=heads[i];let head=h.head;
    if(j===0&&k>0&&!head.includes('d-big'))head=(head.includes('paper-section')?'':h.step)+head+`<div class="d-big"><span class="d-big-no">${h.big}.</span><span>${esc(h.ins)}<small class="d-cont">（つづき）</small></span></div>`;
    return head+paperItem(item,i,h);}).join('');
   sheets.push(`<section class="d-page${pageClass()}">${paperHeader(name,false,{no:k+1,total,from:from+1,to,count:to-from})}<div class="d-page-body">${body}</div></section>`);}
  return sheets.join('')+words+(S.output!=='questions'?`<section class="${S.output==='both'?'answers-page':''}${pageClass()}">${paperHeader(name,true)}${answersBody(heads)}</section>`:'');
 }
 const questionContent=S.set.map((item,i)=>heads[i].head+paperItem(item,i,heads[i])).join('');return (S.output!=='answers'?`<section>${paperHeader(name)}${S.layout!=='drill'&&S.space==='compact'&&S.set.every(it=>Q.get(it.qid).type==='word_form'&&!Q.get(it.qid).longForm)?compactForms():questionContent}</section>`:'')+words+(S.output!=='questions'?`<section class="${S.output==='both'?'answers-page':''}">${paperHeader(name,true)}${S.layout==='drill'||S.answerDetail===false?answerList(heads):''}${S.answerDetail==='teacher'?teacherTop(heads):''}${S.answerDetail===false?'':S.set.map((it,i)=>paperAnswer(it,i,heads[i].answerLabel)).join('')}</section>`:'');}
// 選択肢の説明から、くり返しを除く（2026-12-23）：すぐ上の解説と同じ文は外し、同じ説明の選択肢は1行にまとめ、全部に付く同じ文は最後に1回だけ書く
const sentencesOf=s=>String(s||'').split(/(?<=。)/).map(x=>x.trim()).filter(Boolean);
function choiceReasons(q){
 const said=new Set(sentencesOf(q.explanation)),rows=Object.entries(q.choiceNotes||{}).map(([word,why])=>({word,why:sentencesOf(why).filter((x,i,a)=>!said.has(x)&&a.indexOf(x)===i)}));
 const groups=[];for(const r of rows){const same=groups.find(g=>g.why.join('')===r.why.join(''));if(same)same.words.push(r.word);else groups.push({words:[r.word],why:r.why});}
 let common=groups.length>1?groups[0].why.filter(x=>groups.every(g=>g.why.includes(x))):[];
 if(common.length&&groups.some(g=>g.why.length===common.length))common=[];   // 外すと説明が空になる選択肢があるときは、そのまま
 return {rows:groups.map(g=>({words:g.words,why:g.why.filter(x=>!common.includes(x)).join('')||'上の説明のとおり、ここには入りません。'})),common:common.join('')};
}
const PLAIN_REASON=new Set(['文中の一つの文法ルールを確かめます。','一つの語形変化のルールを確かめます。']);   // ほとんどの問題に付く決まり文句。紙には出さない
function explanationDetail(q,item,printed=false){
 const notes=Object.entries(q.choiceNotes||{}),chosen=typeof item?.draft==='string'?notes.find(([word])=>strictNorm(word)===strictNorm(item.draft)):null;
 const reason=chosen&&!item.result?`<p class="chosen-reason"><b>選んだ「${esc(chosen[0])}」について</b><br>${esc(sentencesOf(chosen[1]).filter(x=>!sentencesOf(q.explanation).includes(x)).join('')||'上の説明のとおり、ここには入りません。')}</p>`:'';
 const {rows,common}=choiceReasons(q),content=rows.length?`<ul class="choice-reasons">${rows.map(r=>`<li><b>${r.words.map(esc).join('・')}</b>：${esc(r.why)}</li>`).join('')}</ul>${common?`<p class="choice-common">${esc(common)}</p>`:''}`:'';
 return `${printed&&PLAIN_REASON.has(q.difficultyReason)?'':`<p class="decision-note">判断する内容：${esc(q.difficultyReason||'文の意味と文法の形を合わせて確認します。')}</p>`}${reason}${content?(printed?`<div class="print-reasons"><b>ほかの選択肢との違い</b>${content}</div>`:`<details class="answer-reasons"><summary>ほかの選択肢との違い</summary>${content}</details>`):''}`;
}
function resetEdits(){S.editHistory=[];S.excluded=new Set();S.replacementIndex=null;}
function replacementPool(index){
 const list=replacementCandidates(index);if(!S.set.some(it=>it.check))return list;   // 「確かめる」の文が、ほかの段の文と同じ中身にならないようにする
 const mine=!!S.set[index].check,seen=new Set(S.set.filter((it,i)=>i!==index&&(mine||it.check)).map(it=>coreOf(Q.get(it.qid))));return list.filter(q=>!seen.has(coreOf(q)));}
function replacementCandidates(index){const q=Q.get(S.set[index]?.qid);if(!q)return [];const used=new Set(S.set.map(it=>Q.get(it.qid).family));if(S.goal==='stumble'){const focus=S.set[index].focus;return filteredPool().filter(c=>c.type===q.type&&(focus?groupsOf(c).includes(focus):groupsOf(c).some(t=>groupsOf(q).includes(t)))&&!used.has(c.family)&&!S.excluded.has(c.family));}return filteredPool().filter(c=>c.type===q.type&&c.unit===q.unit&&(q.category?c.category===q.category:true)&&c.section===q.section&&!used.has(c.family)&&!S.excluded.has(c.family));}
const sheetGeom=()=>({w:S.paper==='B5'?156:184,avail:(S.paper==='B5'?229:269)-8-(window.GRAMMAR_APP?20:0)});
function fitSheets(){
 const root=$('#print-root'),pages=[...root.querySelectorAll('.d-page')];if(!pages.length)return;
 const {w,avail}=sheetGeom();   // 総合文法.app（WebKit の印刷）は少し縦に長くなるので余裕を多めに   // 用紙の内側（@page の余白 14mm×13mm を引いた高さ・幅、mm）。少し余裕を残す
 const keep=root.getAttribute('style');root.style.cssText=`display:block;position:absolute;left:-10000px;top:0;width:${w}mm;visibility:hidden`;
 const mm=root.getBoundingClientRect().width/w;
 for(const pg of pages){pg.style.zoom='';pg.style.removeProperty('--d-extra');
  pg.classList.remove('r-tight');pg.style.removeProperty('--r-staff');
  let need=pg.getBoundingClientRect().height/mm;
  const its=[...pg.querySelectorAll('.d-item')],cnt=its.length||1;
  if(need>avail&&rowsTight()&&its.length&&its.every(e=>/ qt-reorder/.test(e.className))){pg.classList.add('r-tight');for(const h of ROW_STAFF){pg.style.setProperty('--r-staff',h+'mm');need=pg.getBoundingClientRect().height/mm;if(need<=avail)break;}}
  if(need>avail&&S.onePage&&pages.length===1){pg.style.setProperty('--d-extra',Math.max(-ONE_TIGHT,(avail-need)/cnt).toFixed(2)+'mm');const again=pg.getBoundingClientRect().height/mm;if(again>avail)pg.style.zoom=(avail/again).toFixed(3);}
  else if(need>avail)pg.style.zoom=(avail/need).toFixed(3);
  else{const n=pg.querySelectorAll('.d-item').length||1;pg.style.setProperty('--d-extra',Math.min(9,(avail-need)/n).toFixed(1)+'mm');}}
 keep===null?root.removeAttribute('style'):root.setAttribute('style',keep);
}
function setPrint(markup){$('#print-root').innerHTML=markup;$('#print-root').className=S.space==='compact'?'compact-print':'';let st=$('#print-size');if(!st){st=document.createElement('style');st.id='print-size';document.head.append(st);}st.textContent=`@page{size:${S.paper==='B5'?'182mm 257mm':'A4'};margin:14mm 13mm;}`;fitSheets();}
applyGoal('stumble');
// WebMCP uses the same configuration and actions as the visible interface.
window.GE={sectionHeads,questionJapanese,drillLink,wordGrade,wordEntries,oneSheet,oneMin,blanksOk,scopeOk,coreOf,shapeOf,choiceReasons,S,D,Q,TYPES,SD,STAG,UNIT_TAGS,buildSet,prepare,paperQuestion,paperAnswer,printMarkup,setPrint,applyGoal,replacementPool,title,tagsOf,topicsOf,TINFO,tagName,searchTargets,tagMatches,resetEdits,questionUnit,toast,availablePool,filteredPool};
})();
