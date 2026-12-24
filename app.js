(() => {
'use strict';
const D=window.GRAMMAR_DATA, $=s=>document.querySelector(s), main=$('#main');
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
const GUIDE=window.MORPHOLOGY_GUIDE;
// ---- Ver.2: stumble classification (shadow, confirmed records only) ----
const SD=window.STUMBLE_DATA||{tags:[],units:[],axes:[],records:[]};
const STAG=new Map(SD.tags.map(t=>[t.id,t])),SUNIT=new Map(SD.units.map(u=>[u.id,u]));
const RT=new Map(SD.records.map(([id,tags,mask,rec])=>[id,{tags:tags.map(i=>SD.tags[i].id),mask,recordTag:!!rec}]));
const AXIS_BIT=Object.fromEntries(SD.axes.map((a,i)=>[a.id,1<<i]));
const tagsOf=q=>RT.get(q.id)?.tags||[];
const tagName=id=>STAG.get(id)?.label||id;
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
const PRESET_KEYS=['goal','stumbles','stumbleGrade','stumbleUnit','axes','types','count','collection','level','quizMode','order','stepCount','stepCheck','grade','units','morphs','rules','shape','point','weights','custom','counts','entranceKind'];
const PRESETS={available:false,list:[]};
async function loadPresets(){if(window.PUBLIC_SITE){PRESETS.available=false;return;}try{const r=await fetch('/api/presets',{cache:'no-store'});if(!r.ok)throw 0;PRESETS.list=(await r.json()).presets||[];PRESETS.available=true;}catch{PRESETS.available=false;}}
const S={layout:'drill',collection:'all',entranceKind:'all',editHistory:[],excluded:new Set(),replacementIndex:null,guideSection:'plural',view:'builder',grade:1,goal:'practice',shape:'all',point:'all',weights:{},units:['g1-u01'],types:['choice_inline','fill_blank','reorder','rewrite'],morphs:['noun_plural'],rules:RULES.map(r=>r.id),count:10,custom:false,counts:Object.fromEntries(D.types.map(t=>[t.id,2])),seed:'100001',stumbles:[],axes:[],stumbleGrade:'all',stumbleUnit:'all',stumbleQuery:'',stumbleBrowse:'grammar',openUnits:[],openBooks:[],easy:true,returnView:'home',easyGrade:1,easyUnits:[],easyCount:20,level:'all',order:'format',stepCount:10,stepCheck:0,paper:'A4',output:'both',space:'compact',vocab:false,set:[],session:null,group:'all',search:'',hideForms:false,revealed:new Set()};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=window.GRAMMAR_ANSWER_RULES.normal;
const strictNorm=window.GRAMMAR_ANSWER_RULES.strict;
const sameAnswer=(q,a,b)=>(q.exactForm?strictNorm(a)===strictNorm(b):norm(a)===norm(b));
function random(seed){let x=2166136261;for(const c of seed)x=Math.imul(x^c.charCodeAt(0),16777619);return()=>{x+=0x6d2b79f5;let t=Math.imul(x^(x>>>15),1|x);t^=t+Math.imul(t^(t>>>7),61|t);return((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let toastTimer;
function toast(s){$('#toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',5000);}
function title(){return S.goal==='stumble'?'つまずき特訓'+(S.stumbles.length?'：'+S.stumbles.map(tagName).join('／'):'')+(S.stumbleUnit!=='all'?`（${D.units.find(u=>u.id===S.stumbleUnit)?.title||''}）`:''):S.goal==='entrance'?'入試実戦':S.grade==='forms'?'変形練習':S.goal==='exam'?'試験練習':`単元練習・中学${S.grade}年`;}
function unitLabel(q){return q.unit==='forms'?'変形練習':D.units.find(u=>u.id===q.unit)?.title||'不規則動詞';}
function stumbleBase(ignoreUnit=false){
 const mask=S.axes.reduce((m,a)=>m|AXIS_BIT[a],0);
 return D.questions.filter(q=>{if(q.section==='entrance'||!RT.has(q.id))return false;if(S.stumbleGrade!=='all'&&q.grade!==S.stumbleGrade)return false;if(!ignoreUnit&&S.stumbleUnit!=='all'&&(q.unit!==S.stumbleUnit||q.beyond))return false;/* 単元をしぼったときは、その単元までに習う文法の問題だけ */if(S.level!=='all'&&q.level!==S.level)return false;if(mask&&!(RT.get(q.id).mask&mask))return false;return true;});
}
function availablePool(){
 if(S.goal==='stumble'){const want=new Set(S.stumbles);return stumbleBase().filter(q=>tagsOf(q).some(t=>want.has(t)));}
 let p=S.goal==='entrance'?D.questions.filter(q=>q.section==='entrance'&&(S.entranceKind==='all'||q.sceneKind===S.entranceKind)):S.grade==='forms'?D.questions.filter(q=>q.type==='word_form'&&S.morphs.includes(q.category)&&S.rules.includes(q.ruleId)):D.questions.filter(q=>S.units.includes(q.unit)&&q.section!=='entrance'&&!q.beyond);   // beyond：その単元より後で習う文法を使う問題（app/learned_scope.py）
 if(S.goal==='practice'&&S.grade!=='forms'){if(S.shape!=='all')p=p.filter(q=>q.learningTags?.includes(S.shape));if(S.point!=='all')p=p.filter(q=>q.learningTags?.includes(S.point));}
 if(S.level!=='all')p=p.filter(q=>q.level===S.level);
 if(S.grade==='forms') {const seen=new Set();p=p.filter(q=>{const k=q.category+'|'+q.en+'|'+(q.formLabel||'');if(seen.has(k))return false;seen.add(k);return true;});}
 return p;
}
function filteredPool(){const p=availablePool().filter(q=>(!S.avoidFamilies||!S.avoidFamilies.has(q.family))&&(!S.blockFamilies||!S.blockFamilies.has(q.family)));return S.grade==='forms'?p:p.filter(q=>S.types.includes(q.type));}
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
 cost:q=>{const x=shapeOf(q);return g('p'+patternOf(q))*2+g('a'+x.all)*3+g('k'+x.kind)+g('e'+x.end);},
 add:q=>{const x=shapeOf(q);for(const k of ['p'+patternOf(q),'a'+x.all,'k'+x.kind,'e'+x.end])n.set(k,g(k)+1);}};}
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
 if(!S.stumbles.length)return {...base,items:[],issue:'練習するつまずきを1つ以上選んでください。'};
 if(!S.types.length)return {...base,items:[],issue:'問題形式を1つ以上選んでください。'};
 if(max<S.stumbles.length)return {...base,items:[],issue:`選んだつまずき全部から出題するため、問題数を${S.stumbles.length}問以上にしてください。`};
 const queue=shuffle(pool,r),families=new Set(),chosen=[],missing=[],vary=variety();
 for(const tag of S.stumbles){
  const kinds=[...S.types];let n=0;
  while(n<target[tag]){
   const ordered=[...kinds].sort((a,b)=>got[a]-got[b]);let picked=null;
   for(const k of ordered){let i=-1,best=Infinity;queue.forEach((q,j)=>{if(q.type!==k||families.has(q.family)||!tagsOf(q).includes(tag)||(S.custom&&got[k]>=S.counts[k]))return;const sc=(measures(q,tag)?0:1)*1e9+vary.cost(q)*100000+j;if(sc<best){best=sc;i=j;}});if(i>=0){picked=queue.splice(i,1)[0];vary.add(picked);break;}}   // 2026-12-18：同じ形式の中で、そのつまずきを直接問う問題を先に選ぶ（measures。形式の配分は変えない）
   if(!picked)break;
   chosen.push({q:picked,tag});families.add(picked.family);got[picked.type]++;perTag[tag]++;n++;
  }
  if(n<target[tag])missing.push(tag);
 }
 const sorted=arrange(chosen,r,x=>x.q);
 const none=S.stumbles.filter(t=>!perTag[t]);
 const issue=none.length?`該当なし：${none.map(tagName).join('、')}。条件（学年・技能・形式・問題集）に合う確定済みの問題がありません。別のつまずきで代用はしません。`:null;
 return {...base,items:sorted.map(({x,q})=>({...prepare(q,r),focus:x.tag})),issue,missing};
}
// 出題順：format＝形式ごと、step＝ステップアップ（形式だけ段階）、stepSame＝ステップアップ（同じ文で段階）、mixed＝混ぜる（2026-12-17）
const STEPS=[['選ぶ',['choice_inline']],['書き入れる',['fill_blank','word_form']],['意味をつかむ',['en_to_ja']],['並べる',['reorder','reorder_extra','reorder_missing']],['書きかえる',['rewrite']],['英文を書く',['ja_to_en','composition']]];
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
const isStep=()=>S.order==='step'||S.order==='stepSame';
function stepKinds(){const kinds=S.grade==='forms'?['word_form']:S.types;return STEPS.map(([name,ts],i)=>({i,name,ts:ts.filter(t=>kinds.includes(t))})).filter(x=>x.ts.length);}
function buildStepSet(){
 const steps=stepKinds(),stumble=S.goal==='stumble',per=stepPer(),extra=stepCheck(),max=per*steps.length+extra;
 const r=random(S.seed+'|'+S.order+'|'+S.goal+'|'+[...S.units].sort().join()+'|'+[...S.stumbles].sort().join()+'|'+[...S.types].sort().join()+'|'+[...S.morphs].sort().join());
 const tagsIn=q=>tagsOf(q).filter(t=>S.stumbles.includes(t));
 const pool=filteredPool().filter(q=>!stumble||tagsIn(q).length);
 const scopes=stumble?S.stumbles:S.grade==='forms'?S.morphs:S.units,scopesOf=q=>stumble?tagsIn(q):[S.grade==='forms'?q.category:q.unit];
 const got=Object.fromEntries((S.grade==='forms'?['word_form']:S.types).map(k=>[k,0])),perTag=Object.fromEntries(S.stumbles.map(t=>[t,0]));
 const base={requested:max,got,pool,target:{},perTag,steps:steps.length,per,check:extra,checkGot:0};
 if(!steps.length)return {...base,items:[],issue:'問題形式を1つ以上選んでください。'};
 if(stumble&&!S.stumbles.length)return {...base,items:[],issue:'練習するつまずきを1つ以上選んでください。'};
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
  const cands=perScope((fam,scope,rs)=>{const cover=steps.filter(st=>inStep(rs,st).length).length;return cover>1||cover&&steps.length===1?{fam,scope,rs,late:steps.length-cover}:null;}),picked=pick(cands,per);
  for(const st of steps){
   // 同じ文の問題がない段は、同じつまずき（単元）の別の文で補う
   const others=perScope((fam,scope,rs)=>{const c=inStep(rs,st);return c.length?{fam,scope,rs:[c[0]],late:0}:null;});
   picked.forEach((x,j)=>{const c=inStep(x.rs,st),q=c.length?c[j%c.length]:takeOne(others,x.scope)?.rs[0];if(q)push(q,st,x.scope);});
  }
 }else for(const st of steps){let n=0;
  pick(perScope((fam,scope,rs)=>{const c=inStep(rs,st);return c.length?{fam,scope,rs:[c[n++%c.length]],late:0}:null;}),per).forEach(x=>push(x.rs[0],st,x.scope));
 }
 // 確かめる：それまでの段に出ていない文だけ（中身が同じ文も除く）。形式は、選んだ形式を順番に混ぜる
 if(extra&&items.length){
  const seen=new Set(items.map(x=>coreOf(x.q))),kinds=steps.flatMap(st=>st.ts),left={...allocation(scopes,extra).target},ok=perScope((fam,scope,rs)=>!rs.length||taken.has(fam)||seen.has(coreOf(rs[0]))?null:{fam,scope,rs});
  const one=(t,k)=>{const c=takeOne(ok.filter(c=>!seen.has(coreOf(c.rs[0]))).map(c=>({...c,late:0,rs:c.rs.filter(q=>q.type===t)})).filter(c=>c.rs.length),k);if(c){seen.add(coreOf(c.rs[0]));push(c.rs[0],{i:CHECK_STEP},k);base.checkGot++;}return !!c;};
  let turn=0;for(const quota of [true,false]){let go=true;while(base.checkGot<extra&&go){go=false;for(const k of scopes){if(base.checkGot>=extra||(quota&&left[k]<1))continue;
   for(let j=0;j<kinds.length;j++)if(one(kinds[(turn+j)%kinds.length],k)){turn+=j+1;left[k]--;go=true;break;}}}}
 }
 const short=steps.filter(st=>items.filter(x=>x.step===st.i).length<per).map(st=>st.name);
 const none=stumble?S.stumbles.filter(t=>!perTag[t]):[],full=none.filter(t=>pool.some(q=>tagsIn(q).includes(t)));
 const issue=!items.length?'条件に合う問題がありません。範囲・問題形式を広げてください。':per<S.stumbles.length&&stumble&&full.length?`1段${per}問には入りきらず、出題されないつまずきがあります：${full.map(tagName).join('、')}。1段の問題数を${S.stumbles.length}問以上にしてください。`:none.length?`該当なし：${none.map(tagName).join('、')}。`:base.checkGot<extra?`「${CHECK_NAME}」に出せる、ここまでに出ていない文が${base.checkGot}問しかありません（指定は${extra}問）。1段の問題数を減らすか、問題形式を増やしてください。`:null;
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
function heading(name,sub,eyebrow='GRAMMAR WORKBOOK'){return `<div class="page-heading"><div><span class="eyebrow">${eyebrow}</span><h1>${name}</h1><p>${sub}</p></div><span class="chip">定期テスト・高校入試対策</span></div>`;}
function render(){
 document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===(S.goal==='entrance'?'entrance':'builder')));
 if(S.studioPractice&&['home','easyUnits','builder','preview'].includes(S.view)){S.studioPractice=false;S.view='home';window.STUDIO?.returnFromPractice();return;}
 if(['home','easyUnits','builder'].includes(S.view))S.returnView=S.view;   // 確認画面・練習から戻る先は、最後に表示した選択画面
 if(S.view==='home'){renderHome();return;}
 if(S.view==='easyUnits'){renderEasyUnits();return;}
 if(S.view==='builder')renderBuilder();else if(S.view==='rulesGuide')renderGuide();else if(S.view==='quiz')renderQuiz();else if(S.view==='result')renderResult();else if(S.view==='preview')renderPreview();
}
function renderBuilder(){
 if(S.goal==='entrance'){renderEntrance();return;}
 if(S.goal==='stumble'){renderStumbleBuilder();return;}
 const p=availablePool(), plan=buildSet(),forms=S.grade==='forms', counts=Object.fromEntries(D.types.map(t=>[t.id,p.filter(q=>q.type===t.id).length]));
 const activeUnits=S.grade==='all'?D.units:D.units.filter(u=>u.grade===S.grade);
 main.innerHTML=heading('今日の練習をつくる','範囲と問題形式を選んで、画面でもプリントでも。')+
 `<p class="back-row"><button class="text-btn" id="to-home">← 最初の画面</button></p>${modeMarkup()}<div class="builder-layout"><aside class="panel">${presetMarkup()}<div class="step-label">01　${forms?'変形練習':'学年・範囲'}</div><div class="grade-tabs" role="group" aria-label="学年">${(forms?[]:S.goal==='exam'?[1,2,3,'all']:[1,2,3]).map(g=>`<button data-grade="${g}" class="${S.grade===g?'selected':''}" aria-pressed="${S.grade===g}">${g==='forms'?'変形':g==='all'?'全学年':'中'+g}</button>`).join('')}</div>
 <p class="note goal-note">${S.goal==='exam'?'2つ以上の単元を選んでMIX。学年を切り替えても選択は残ります。':forms?'練習する変形を選びます。複数の種類を混ぜることもできます。':'練習する単元を1つ選びます。'}</p><div class="form-field"><label for="quiz-mode">答え合わせ</label><select id="quiz-mode"><option value="practice" ${S.quizMode!=='test'?'selected':''}>1問ごとに確認</option><option value="test" ${S.quizMode==='test'?'selected':''}>最後にまとめて確認</option></select></div>
 <div class="form-field"><label for="count">問題数</label>${isStep()?`<p class="note">ステップアップは各段${stepPer()}問です（${stepKinds().length}段・計${stepPer()*stepKinds().length}問）。問題数の指定は使いません。</p>`:''}<div class="pill-row quick-count"><button class="btn small ${S.count===10?'chosen':''}" data-size="10">10問</button><button class="btn small ${S.count===20?'chosen':''}" data-size="20">20問</button><button class="btn small ${S.count===50?'chosen':''}" data-size="50">50問</button><button class="btn small ${S.count===100?'chosen':''}" data-size="100">100問</button></div><input id="count" type="number" min="1" max="100" value="${S.count}" ${S.custom&&!forms?'disabled':''}></div>
 ${forms?'':collectionMarkup()}${difficultyMarkup()}<div class="form-field"><label for="test-seed">テスト番号</label><input id="test-seed" value="${esc(S.seed)}" maxlength="8" inputmode="numeric"><button class="text-btn" id="new-seed">別の問題にする</button></div>
 <div class="form-field"><label for="order">出題順</label><select id="order"><option value="format" ${S.order==='format'?'selected':''}>形式ごとにまとめる</option><option value="step" ${S.order==='step'?'selected':''}>ステップアップ（やさしい形式から）</option><option value="stepSame" ${S.order==='stepSame'?'selected':''}>ステップアップ（同じ文で段階を追う）</option><option value="mixed" ${S.order==='mixed'?'selected':''}>混ぜる</option></select></div>
 <hr class="divider"><div class="summary"><div>${title()} · 今回の出題</div><div class="summary-number">${plan.items.length}<small>問</small></div>${forms?'<p class="note">動詞3形は1組＝1問です。</p>':''}${plan.issue?`<p class="warning" role="status">${esc(plan.issue)}</p>`:''}${!plan.issue&&plan.items.length<plan.requested?`<p class="warning">指定は${plan.requested}問。条件に合い、同じ題材が重ならない問題を${plan.items.length}問出題します。</p>`:''}<p class="note">${forms?'指定の変化を練習します。':'同じ英文の別形式は、同じテストに重ねません。'}</p><button class="btn primary block" id="start" ${!plan.items.length?'disabled':''}>画面で練習する</button><button class="btn block" id="preview" ${!plan.items.length?'disabled':''}>問題を確認・印刷する</button></div></aside>
 <div class="stack"><section class="panel"><div class="section-heading"><h2>${forms?'変形を選ぶ':S.goal==='exam'?'混ぜる単元を選ぶ':'練習する単元を1つ選ぶ'}</h2><div class="pill-row"><span class="note">${forms?S.morphs.length+'種類選択':S.units.length+'単元選択'}</span>${S.goal==='exam'||forms?`<button class="text-btn" id="toggle-all">${(forms?S.morphs.length===MORPHS.length:activeUnits.every(u=>S.units.includes(u.id)))?'表示範囲を解除':'表示範囲をすべて選ぶ'}</button>`:''}</div></div>
 ${S.goal==='exam'?selectedScopeMarkup():''}${forms?`<div class="guide-callout"><div><h3>単語の変化・ルール一覧</h3><p>単語の変化、短縮形、some / any のルールを例と一緒に確認。</p></div><button class="btn primary" id="open-guide">ルールを確認・印刷</button></div><div class="morph-grid">${MORPHS.map(([id,label,example])=>`<label class="morph-option"><input type="${S.goal==='practice'?'radio':'checkbox'}" name="morph-scope" data-morph="${id}" ${S.morphs.includes(id)?'checked':''}><span>${label}<small>${example}</small></span></label>`).join('')}</div>${renderRules()}<p class="note">不規則動詞は、過去形だけの練習でも解説に3つの形を表示します。</p>`:
 `<div class="unit-grid">${activeUnits.map(u=>`<button class="unit ${S.units.includes(u.id)?'selected':''}" data-unit="${u.id}" aria-pressed="${S.units.includes(u.id)}"><span class="unit-no">${S.grade==='all'?'中'+u.grade+' ':''}${String(u.order).padStart(2,'0')}</span><span>${esc(u.title)}<small>${new Set(D.questions.filter(q=>q.unit===u.id&&q.section!=='entrance'&&true).map(q=>q.family)).size}題材 · ${esc(u.topics[0])}</small></span></button>`).join('')}</div>${S.units.length===1?`<details class="unit-topics"><summary>この単元の学習範囲</summary><ul>${D.units.find(u=>u.id===S.units[0]).topics.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><p>この単元のすべての題材から出題します。同じ回に同一題材は重ねません。</p></details>`:''}`}
 </section>${S.goal==='practice'&&!forms?learningMarkup():''}${S.goal==='exam'?weightMarkup(plan):''}<section class="panel"><div class="section-heading"><h2>問題形式</h2>${!forms?`<label class="note"><input type="checkbox" id="custom-count" ${S.custom?'checked':''}> 形式別に問題数を指定</label>`:''}</div>
 ${forms?'<div class="notice">単語の変化・不規則動詞の3形に加え、文中の some / any も練習できます。画面では選択、プリントでは記述で解きます。</div>':`<div class="format-grid">${D.types.map(t=>`<label class="format-option"><input type="checkbox" data-type="${t.id}" ${S.types.includes(t.id)?'checked':''} ${counts[t.id]===0?'disabled':''}><span>${t.label}${!counts[t.id]?'<small class="note">（この範囲は未収録）</small>':''}</span>${S.custom&&S.types.includes(t.id)?`<input aria-label="${t.label}の問題数" data-type-count="${t.id}" type="number" min="0" max="50" value="${S.counts[t.id]}">`:''}</label>`).join('')}</div>`}
 <p class="note">画面練習は入力なし。選択・語句タップ・和訳の確認カードで解答します。</p><p class="pool-meta">学年別40単元／不規則動詞64語。成績・履歴の保存は行いません。</p></section></div></div>`;
 bindLearningControls();bindPresets();
 $('#to-home')?.addEventListener('click',()=>{S.view='home';render();});
 main.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{applyGoal(b.dataset.mode);render();});
 main.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{S.grade=['forms','all'].includes(b.dataset.grade)?b.dataset.grade:Number(b.dataset.grade);if(S.goal==='practice'&&S.grade!=='forms'){S.units=[D.units.find(u=>u.grade===S.grade).id];S.shape='all';S.point='all';}render();});
 main.querySelectorAll('[data-unselect]').forEach(b=>b.onclick=()=>{toggle(S.grade==='forms'?S.morphs:S.units,b.dataset.unselect);render();});
 main.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{S.count=Number(b.dataset.size);S.custom=false;render();});
 main.querySelectorAll('[data-rule]').forEach(b=>b.onchange=()=>{toggle(S.rules,b.dataset.rule);render();});
 main.querySelectorAll('[data-rule-all]').forEach(b=>b.onclick=()=>{const ids=RULES.filter(r=>r.category===b.dataset.ruleAll).map(r=>r.id);const all=ids.every(id=>S.rules.includes(id));S.rules=S.rules.filter(id=>!ids.includes(id));if(!all)S.rules.push(...ids);render();});
 main.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>{S.shape=b.dataset.shape;render();});
 $('#learning-point')?.addEventListener('change',e=>{S.point=e.target.value;render();});
 $('#learning-reset')?.addEventListener('click',()=>{S.shape='all';S.point='all';render();});
 main.querySelectorAll('[data-weight]').forEach(b=>b.onchange=()=>{S.weights[b.dataset.weight]=Math.max(1,Math.min(10,Math.round(Number(b.value)||1)));render();});
 $('#weights-reset')?.addEventListener('click',()=>{for(const id of (S.grade==='forms'?S.morphs:S.units))S.weights[id]=1;render();});
 $('#quiz-mode').onchange=e=>S.quizMode=e.target.value;
 $('#count').onchange=e=>{S.count=Math.max(1,Math.min(100,Math.floor(Number(e.target.value)||10)));render();};
 $('#test-seed').onchange=e=>{S.seed=e.target.value.replace(/\D/g,'').slice(0,8)||'100001';render();};
 $('#new-seed').onclick=()=>{S.seed=String(Math.floor(Math.random()*900000+100000));render();};
 $('#order').onchange=e=>{S.order=e.target.value;render();};
 $('#custom-count')?.addEventListener('change',e=>{S.custom=e.target.checked;render();});
 main.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{if(S.goal==='practice'){S.units=[b.dataset.unit];S.shape='all';S.point='all';}else toggle(S.units,b.dataset.unit);render();});
 main.querySelectorAll('[data-morph]').forEach(b=>b.onchange=()=>{if(S.goal==='practice')S.morphs=[b.dataset.morph];else toggle(S.morphs,b.dataset.morph);render();});
 main.querySelectorAll('[data-type]').forEach(b=>b.onchange=()=>{toggle(S.types,b.dataset.type);render();});
 main.querySelectorAll('[data-type-count]').forEach(b=>b.onchange=()=>{S.counts[b.dataset.typeCount]=Math.max(0,Math.min(50,Number(b.value)||0));render();});
 $('#toggle-all')?.addEventListener('click',()=>{if(forms)S.morphs=S.morphs.length===MORPHS.length?[]:MORPHS.map(m=>m[0]);else{const ids=activeUnits.map(u=>u.id),all=ids.every(id=>S.units.includes(id));S.units=S.units.filter(id=>!ids.includes(id));if(!all)S.units.push(...ids);}render();});
 $('#open-guide')?.addEventListener('click',()=>{S.view='rulesGuide';render();window.scrollTo(0,0);});
 $('#start').onclick=()=>{S.set=buildSet().items;S.setTitle=title();startSession(S.set);};
 $('#preview').onclick=()=>{S.set=buildSet().items;resetEdits();S.setTitle=title();S.view='preview';render();window.scrollTo(0,0);};
}
function presetMarkup(){
 if(!PRESETS.available)return '';
 return `<div class="preset-box"><div class="step-label">保存した条件</div>${PRESETS.list.length?`<div class="preset-row"><select id="preset-select" aria-label="保存した条件">${PRESETS.list.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')}</select><button class="btn small" id="preset-load">呼び出す</button></div><button class="text-btn" id="preset-delete">選んだ条件を削除</button>`:'<p class="note">まだありません。よく使う条件を保存すると、ここから呼び出せます。</p>'}<button class="btn small block" id="preset-save">今の条件を保存</button></div><hr class="divider">`;
}
async function presetRequest(method,body,query=''){const r=await fetch('/api/presets'+query,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'保存に失敗しました。');PRESETS.list=j.presets||[];return j;}
function applyPreset(p){applyGoal(p.state.goal);for(const k of PRESET_KEYS)if(p.state[k]!==undefined&&p.state[k]!==null)S[k]=JSON.parse(JSON.stringify(p.state[k]));}
function openPreview(from){const plan=buildSet();if(!plan.items.length){toast(plan.issue||'条件に合う問題がありません。');return false;}S.set=plan.items;resetEdits();S.setTitle=title();S.returnView=from;S.view='preview';render();window.scrollTo(0,0);return true;}
function openPractice(from){const plan=buildSet();if(!plan.items.length){toast(plan.issue||'条件に合う問題がありません。');return;}S.set=plan.items;S.setTitle=title();S.returnView=from;startSession(S.set);}
// ---- start screen (desktop): what do you want to make?
function renderHome(){
 const ps=PRESETS.available?PRESETS.list:[];
 main.innerHTML=heading('プリントをつくる','どこから作るかを選んでください。')+
 `<div class="home-grid"><button class="home-card" id="home-stumble"><b>つまずきから作る</b><span>答案で見つけたつまずきを選んで、特訓プリントを作ります。</span></button><button class="home-card" id="home-units"><b>単元から作る</b><span>教科書の単元を選びます。いくつか選ぶと、単元を混ぜたテストになります。</span></button></div>
 ${ps.length?`<section class="panel home-presets"><h2>保存した条件から作る</h2><div class="home-preset-list">${ps.map((p,i)=>`<button class="btn" data-home-preset="${i}">${esc(p.name)}</button>`).join('')}</div><p class="note">押すと、すぐに印刷の確認画面を開きます。</p></section>`:''}
 <p class="home-more"><button class="text-btn" id="home-all">すべての機能を使う（画面で練習・変形練習・入試実戦・細かい設定）</button></p>`;
 $('#home-stumble').onclick=()=>{applyGoal('stumble');S.easy=true;S.view='builder';render();window.scrollTo(0,0);};
 $('#home-units').onclick=()=>{S.view='easyUnits';render();window.scrollTo(0,0);};
 $('#home-all').onclick=()=>{S.easy=false;S.view='builder';render();window.scrollTo(0,0);};
 main.querySelectorAll('[data-home-preset]').forEach(b=>b.onclick=()=>{const p=ps[Number(b.dataset.homePreset)];applyPreset(p);S.easy=true;if(!openPreview('home')){S.view='builder';render();}});
}
// ---- simple unit / mixed-test print screen
function easyApply(){
 const ids=S.easyUnits.filter(id=>D.units.some(u=>u.id===id));
 if(ids.length<=1){applyGoal('practice');S.units=ids.length?ids:[D.units.find(u=>u.grade===S.easyGrade).id];S.grade=D.units.find(u=>u.id===S.units[0]).grade;S.shape='all';S.point='all';}
 else{applyGoal('exam');S.units=[...ids];const gs=new Set(ids.map(id=>D.units.find(u=>u.id===id).grade));S.grade=gs.size===1?[...gs][0]:'all';for(const id of ids)S.weights[id]=1;}
 S.count=S.easyCount;S.custom=false;
}
function renderEasyUnits(){
 const g=S.easyGrade,list=D.units.filter(u=>u.grade===g),sel=S.easyUnits;
 let plan=null;if(sel.length){easyApply();plan=buildSet();}
 const others=sel.filter(id=>D.units.find(u=>u.id===id).grade!==g);
 main.innerHTML=heading('単元からプリントをつくる','単元を選んで、問題数を決めます。')+
 `<p class="back-row"><button class="text-btn" id="to-home">← 最初の画面</button></p><div class="easy-layout"><section class="panel">
 <div class="step-label">01　学年</div><div class="grade-tabs" role="group" aria-label="学年">${[1,2,3].map(x=>`<button data-egrade="${x}" class="${g===x?'selected':''}" aria-pressed="${g===x}">中${x}</button>`).join('')}</div>
 <div class="step-label">02　単元 <small class="note">1つならその単元の練習、2つ以上なら単元を混ぜたテストになります</small></div>
 <div class="unit-grid">${list.map(u=>`<button class="unit ${sel.includes(u.id)?'selected':''}" data-eunit="${u.id}" aria-pressed="${sel.includes(u.id)}"><span class="unit-no">${String(u.order).padStart(2,'0')}</span><span>${esc(u.title)}</span></button>`).join('')}</div>
 ${others.length?`<p class="note">ほかの学年で選んでいる単元：${others.map(id=>{const u=D.units.find(u=>u.id===id);return `<button class="stumble-chip" data-eunit="${id}">中${u.grade}・${esc(u.title)}<span aria-hidden="true">×</span></button>`;}).join(' ')}</p>`:''}
 </section><aside class="panel"><div class="step-label">03　問題数</div>${isStep()?`<p class="note">ステップアップは各段${stepPer()}問です（${stepKinds().length}段・計${stepPer()*stepKinds().length}問）。問題数の指定は使いません。</p>`:''}<div class="pill-row quick-count">${[10,20,30,50].map(n=>`<button class="btn small ${S.easyCount===n?'chosen':''}" data-ecount="${n}">${n}問</button>`).join('')}</div>
 <hr class="divider"><div class="summary"><div>${sel.length?esc(title()):'単元を選んでください'}</div><div class="summary-number">${plan?plan.items.length:0}<small>問</small></div>
 ${plan?.issue?`<p class="warning" role="status">${esc(plan.issue)}</p>`:''}${plan&&!plan.issue&&plan.items.length<plan.requested?`<p class="warning" role="status">指定は${plan.requested}問。条件に合い、同じ題材が重ならない問題は${plan.items.length}問です。</p>`:''}
 ${sel.length>1?'<p class="note">単元は同じ割合で出題します。割合や問題形式を変えるときは「詳しい設定」から。</p>':''}
 <button class="btn primary block" id="easy-print" ${!plan?.items.length?'disabled':''}>プリントを作る</button><button class="btn block" id="easy-practice" ${!plan?.items.length?'disabled':''}>画面で練習する</button>
 ${PRESETS.available&&sel.length?'<button class="text-btn" id="preset-save">この条件を保存</button>':''}<button class="text-btn" id="easy-advanced" ${!sel.length?'disabled':''}>詳しい設定を開く</button></div></aside></div>`;
 $('#to-home').onclick=()=>{S.view='home';render();};
 main.querySelectorAll('[data-egrade]').forEach(b=>b.onclick=()=>{S.easyGrade=Number(b.dataset.egrade);render();});
 main.querySelectorAll('[data-eunit]').forEach(b=>b.onclick=()=>{toggle(S.easyUnits,b.dataset.eunit);render();});
 main.querySelectorAll('[data-ecount]').forEach(b=>b.onclick=()=>{S.easyCount=Number(b.dataset.ecount);render();});
 $('#easy-print').onclick=()=>{easyApply();openPreview('easyUnits');};
 $('#easy-practice').onclick=()=>{easyApply();openPractice('easyUnits');};
 $('#easy-advanced').onclick=()=>{easyApply();S.easy=false;S.view='builder';render();window.scrollTo(0,0);};
 bindPresets();
}
function bindPresets(){
 $('#preset-save')?.addEventListener('click',async()=>{const name=(window.prompt('この条件の名前（40文字まで）',title())||'').trim().slice(0,40);if(!name)return;const state={};for(const k of PRESET_KEYS)state[k]=JSON.parse(JSON.stringify(S[k]??null));try{await presetRequest('POST',{name,state});render();toast(`「${name}」を保存しました。`);}catch(e){toast(e.message);}});
 $('#preset-load')?.addEventListener('click',()=>{const p=PRESETS.list[Number($('#preset-select').value)];if(!p)return;applyPreset(p);S.view='builder';render();toast(`「${p.name}」を呼び出しました。`);});
 $('#preset-delete')?.addEventListener('click',async()=>{const p=PRESETS.list[Number($('#preset-select')?.value)];if(!p||!window.confirm(`「${p.name}」を削除しますか？`))return;try{await presetRequest('DELETE',null,'?name='+encodeURIComponent(p.name));render();toast(`「${p.name}」を削除しました。`);}catch(e){toast(e.message);}});
}
function renderStumbleBuilder(){
 const base=stumbleBase().filter(q=>S.types.includes(q.type)),plan=buildSet();
 const fam=new Map();for(const q of base)for(const t of tagsOf(q)){if(!fam.has(t))fam.set(t,new Set());fam.get(t).add(q.family);}
 const count=t=>fam.get(t)?.size||0,query=S.stumbleQuery.trim(),st=searchTargets(query);
 const hit=t=>tagMatches(t,st);
 const units=SD.units.map(u=>({...u,shown:u.tags.filter(t=>hit(t)&&(count(t)||S.stumbles.includes(t)))})).filter(u=>u.shown.length);
 const hidden=SD.tags.filter(t=>hit(t.id)&&!count(t.id)&&!S.stumbles.includes(t.id)).length;
 const grades=[[1,'中1'],[2,'中2'],[3,'中3'],['all','全学年']];
 const books=D.units.filter(u=>S.stumbleGrade==='all'||u.grade===S.stumbleGrade);
 const famU=new Map();for(const q of stumbleBase(true).filter(q=>S.types.includes(q.type)))for(const t of tagsOf(q)){const k=q.unit+'|'+t;if(!famU.has(k))famU.set(k,new Set());famU.get(k).add(q.family);}
 const countU=(u,t)=>famU.get(u+'|'+t)?.size||0;
 const bookRows=books.map(b=>({...b,shown:SD.tags.map(t=>t.id).filter(t=>UNIT_TAGS.get(b.id)?.has(t)&&hit(t)&&(countU(b.id,t)||S.stumbles.includes(t)))})).filter(b=>b.shown.length);
 const unitName=id=>{const u=D.units.find(u=>u.id===id);return u?`中${u.grade}・${u.title}`:id;};
 const E=S.easy;
 main.innerHTML=heading(E?'つまずきからプリントをつくる':'つまずきから練習をつくる','答案で見つけた「つまずき」を選ぶと、それを特訓できる問題を集めます。')+
 `${E?'<p class="back-row"><button class="text-btn" id="to-home">← 最初の画面</button></p>':modeMarkup()}<div class="builder-layout"><aside class="panel">${E?'':presetMarkup()}<div class="step-label">${E?'02　学年と問題数':'01　出題条件'}</div>
 <div class="grade-tabs" role="group" aria-label="学年">${grades.map(([g,l])=>`<button data-sgrade="${g}" class="${S.stumbleGrade===g?'selected':''}" aria-pressed="${S.stumbleGrade===g}">${l}</button>`).join('')}</div>
 ${E?'':'<p class="note goal-note">学年は問題の収録学年で絞ります。つまずきは学年をまたいで選べます。</p>'}
 ${E?'':`<div class="form-field"><label for="stumble-unit">単元で絞る</label><select id="stumble-unit"><option value="all">すべての単元</option>${books.map(u=>`<option value="${u.id}" ${S.stumbleUnit===u.id?'selected':''}>${esc(unitName(u.id))}</option>`).join('')}</select></div>`}
 ${E?'':`<div class="form-field"><label for="quiz-mode">答え合わせ</label><select id="quiz-mode"><option value="practice" ${S.quizMode!=='test'?'selected':''}>1問ごとに確認</option><option value="test" ${S.quizMode==='test'?'selected':''}>最後にまとめて確認</option></select></div>`}
 <div class="form-field"><label for="count">問題数</label>${isStep()?`<p class="note">ステップアップは各段${stepPer()}問です（${stepKinds().length}段・計${stepPer()*stepKinds().length}問）。問題数の指定は使いません。</p>`:''}<div class="pill-row quick-count">${(E?[10,20,30,50]:[10,20,50,100]).map(n=>`<button class="btn small ${S.count===n?'chosen':''}" data-size="${n}">${n}問</button>`).join('')}</div>${E?'':`<input id="count" type="number" min="1" max="100" value="${S.count}">`}</div>
 ${E?'':`${collectionMarkup()}${difficultyMarkup()}<div class="form-field"><label for="test-seed">テスト番号</label><input id="test-seed" value="${esc(S.seed)}" maxlength="8" inputmode="numeric"><button class="text-btn" id="new-seed">別の問題にする</button></div>
 <div class="form-field"><label for="order">出題順</label><select id="order"><option value="format" ${S.order==='format'?'selected':''}>形式ごとにまとめる</option><option value="step" ${S.order==='step'?'selected':''}>ステップアップ（やさしい形式から）</option><option value="stepSame" ${S.order==='stepSame'?'selected':''}>ステップアップ（同じ文で段階を追う）</option><option value="mixed" ${S.order==='mixed'?'selected':''}>混ぜる</option></select></div>`}
 <hr class="divider"><div class="summary"><div>${esc(title())} · 今回の出題</div><div class="summary-number">${plan.items.length}<small>問</small></div>
 ${S.stumbles.length?`<table class="alloc-table"><caption class="note">つまずきごとの配分（予定 → 出題）</caption><tbody>${S.stumbles.map(t=>`<tr><th scope="row">${esc(tagName(t))}</th><td>${plan.target?.[t]??'—'} → <b>${plan.perTag?.[t]??0}</b>${plan.perTag?.[t]===0?' <span class="badge bad">該当なし</span>':''}</td></tr>`).join('')}</tbody></table>`:''}
 ${plan.issue?`<p class="warning" role="status">${esc(plan.issue)}</p>`:''}${!plan.issue&&plan.items.length&&plan.items.length<plan.requested?`<p class="warning" role="status">指定は${plan.requested}問。条件に合い、同じ題材が重ならない問題は${plan.items.length}問です。不足分を別のつまずきで補うことはしません。</p>`:''}
 ${E?'<p class="note">選んだつまずきごとに、同じ数ずつ出題します。</p>':'<p class="note">抽出方式：選んだつまずきの<b>いずれか</b>に当てはまる問題を集め、つまずきごとに均等に配分します（OR）。同じ英文の別形式は重ねません。</p>'}
 ${E?`<button class="btn primary block" id="preview" ${!plan.items.length?'disabled':''}>プリントを作る</button><button class="btn block" id="start" ${!plan.items.length?'disabled':''}>画面で練習する</button>${PRESETS.available&&S.stumbles.length?'<button class="text-btn" id="preset-save">この条件を保存</button>':''}<button class="text-btn" id="show-advanced">詳しい設定を開く</button>`:`<button class="btn primary block" id="start" ${!plan.items.length?'disabled':''}>画面で練習する</button><button class="btn block" id="preview" ${!plan.items.length?'disabled':''}>問題を確認・印刷する</button><button class="text-btn" id="show-easy">かんたん表示に戻す</button>`}</div></aside>
 <div class="stack"><section class="panel"><div class="section-heading"><h2>${E?'01　':''}選んだつまずき</h2>${S.stumbles.length?'<button class="text-btn" id="stumble-clear">すべて外す</button>':''}</div>
 ${S.stumbles.length?`<div class="chip-row">${S.stumbles.map(t=>`<button class="stumble-chip" data-unpick="${t}" aria-label="${esc(tagName(t))}を外す">${esc(tagName(t))}<span aria-hidden="true">×</span></button>`).join('')}</div>`:'<p class="note">下の一覧から、答案で見られたつまずきを選んでください。複数選べます。</p>'}</section>
 <section class="panel"><div class="section-heading"><h2>つまずきを選ぶ</h2><span class="note">${S.stumbleBrowse==='book'?bookRows.length+'単元':units.reduce((n,u)=>n+u.shown.length,0)+'件表示'}</span></div>
 <div class="browse-tabs" role="group" aria-label="つまずきの探し方"><button class="btn small ${S.stumbleBrowse!=='book'?'chosen':''}" data-browse="grammar" aria-pressed="${S.stumbleBrowse!=='book'}">文法から探す</button><button class="btn small ${S.stumbleBrowse==='book'?'chosen':''}" data-browse="book" aria-pressed="${S.stumbleBrowse==='book'}">教科書の単元から探す</button></div>
 <label class="form-field">キーワードで探す<input id="stumble-query" type="search" value="${esc(S.stumbleQuery)}" placeholder="例：受け身、三単現、現在完了、関係代名詞、because" autocomplete="off"></label>
 ${S.stumbleBrowse==='book'?`<div class="stumble-units">${bookRows.map(b=>{const open=query||S.openBooks.includes(b.id)||b.shown.some(t=>S.stumbles.includes(t))||S.stumbleUnit===b.id;return `<details class="stumble-unit" data-book-id="${b.id}" ${open?'open':''}><summary><span>中${b.grade}・${esc(b.title)}</span><small>${b.shown.length}件</small></summary><div class="book-actions">${S.stumbleUnit===b.id?`<button class="text-btn" data-book-filter="all">単元の絞り込みを外す</button><span class="note">この単元の問題だけから出題中</span>`:`<button class="text-btn" data-book-filter="${b.id}">この単元の問題だけから出題する</button>`}</div><div class="stumble-list">${b.shown.map(t=>{const on=S.stumbles.includes(t),n=countU(b.id,t);return `<button class="stumble-option ${on?'selected':''}" data-pick="${t}" aria-pressed="${on}" ${!n&&!on?'disabled':''}><span>${esc(tagName(t))}</span><small>${n?n+'題材':'該当なし'}</small></button>`;}).join('')}</div></details>`;}).join('')||'<p class="empty">条件に合う単元がありません。キーワードや学年・技能・形式を変えてください。</p>'}</div><p class="note">題材数はその単元の問題の数です。出題は、左の「単元で絞る」を指定しない限り、同じつまずきの他の単元の問題も含みます。</p>`:`<div class="stumble-units">${units.map(u=>{const open=query||S.openUnits.includes(u.id)||u.shown.some(t=>S.stumbles.includes(t));return `<details class="stumble-unit" data-unit-id="${u.id}" ${open?'open':''}><summary><span>${esc(u.name)}</span><small>${u.shown.length}件</small></summary><div class="stumble-list">${u.shown.map(t=>{const on=S.stumbles.includes(t),n=count(t);return `<button class="stumble-option ${on?'selected':''}" data-pick="${t}" aria-pressed="${on}" ${!n&&!on?'disabled':''}><span>${esc(tagName(t))}</span><small>${n?n+'題材':'該当なし'}</small></button>`;}).join('')}</div></details>`;}).join('')||'<p class="empty">条件に合うつまずきがありません。キーワードや学年・技能・形式を変えてください。</p>'}</div>`}
 ${hidden?`<p class="note">今の条件で確定済みの問題がないつまずき ${hidden}件は表示していません。</p>`:''}</section>
 ${E?'':`<section class="panel"><div class="section-heading"><h2>求められる操作で絞る<small class="note">（プリント基準）</small></h2>${S.axes.length?'<button class="text-btn" id="axes-clear">すべてに戻す</button>':''}</div><div class="pill-row">${SD.axes.map(a=>`<label class="axis-option"><input type="checkbox" data-axis="${a.id}" ${S.axes.includes(a.id)?'checked':''}><span>${esc(a.label)}</span></label>`).join('')}</div><p class="note">形＝語形を作る／意味＝意味をとる／使い分け＝候補から判断する／語順＝並べる／書き換え＝別の形に変える。何も選ばなければすべてです。</p><p class="note">これは<b>プリントで解くとき</b>に求められる操作です。画面練習では入力をしないため、穴埋め・語形変化は選択肢から、和文英訳・書き換えは語句タップで解きます（語形を自力で書く練習はプリントで行ってください）。</p></section>
 <section class="panel"><div class="section-heading"><h2>問題形式</h2></div><div class="format-grid">${D.types.filter(t=>t.id!=='word_form').map(t=>`<label class="format-option"><input type="checkbox" data-type="${t.id}" ${S.types.includes(t.id)?'checked':''}><span>${t.label}</span></label>`).join('')}</div>
 <p class="note">画面練習は入力なし。選択・語句タップ・和訳の確認カードで解答します。</p><p class="pool-meta">対象：Ver.2分類で確定済みの ${SD.records.length.toLocaleString()} 問（全${(SD.counts?.records||0).toLocaleString()}問中）。分類が未確定の問題（Let's の勧誘文など）と、つまずきが付かない問題（不規則動詞3形など）は、つまずき特訓には出ませんが、単元練習・試験練習などでは従来どおり出題されます。成績・履歴の保存は行いません。</p></section>`}</div></div>`;
 bindLearningControls();
 main.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{applyGoal(b.dataset.mode);render();});
 main.querySelectorAll('[data-sgrade]').forEach(b=>b.onclick=()=>{S.stumbleGrade=b.dataset.sgrade==='all'?'all':Number(b.dataset.sgrade);if(S.stumbleUnit!=='all'&&S.stumbleGrade!=='all'&&D.units.find(u=>u.id===S.stumbleUnit)?.grade!==S.stumbleGrade)S.stumbleUnit='all';render();});
 $('#stumble-unit')&&($('#stumble-unit').onchange=e=>{S.stumbleUnit=e.target.value;render();});
 $('#to-home')?.addEventListener('click',()=>{S.view='home';render();});
 $('#show-advanced')?.addEventListener('click',()=>{S.easy=false;render();});
 $('#show-easy')?.addEventListener('click',()=>{S.easy=true;render();});
 main.querySelectorAll('[data-browse]').forEach(b=>b.onclick=()=>{S.stumbleBrowse=b.dataset.browse;render();});
 main.querySelectorAll('[data-book-filter]').forEach(b=>b.onclick=()=>{S.stumbleUnit=b.dataset.bookFilter;render();});
 main.querySelectorAll('details[data-book-id]').forEach(d=>d.addEventListener('toggle',()=>{const id=d.dataset.bookId,i=S.openBooks.indexOf(id);if(d.open&&i<0)S.openBooks.push(id);if(!d.open&&i>=0)S.openBooks.splice(i,1);}));
 bindPresets();
 main.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{S.count=Number(b.dataset.size);render();});
 main.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{toggle(S.stumbles,b.dataset.pick);render();});
 main.querySelectorAll('[data-unpick]').forEach(b=>b.onclick=()=>{toggle(S.stumbles,b.dataset.unpick);render();});
 main.querySelectorAll('[data-axis]').forEach(b=>b.onchange=()=>{toggle(S.axes,b.dataset.axis);render();});
 main.querySelectorAll('[data-type]').forEach(b=>b.onchange=()=>{toggle(S.types,b.dataset.type);render();});
 main.querySelectorAll('details[data-unit-id]').forEach(d=>d.addEventListener('toggle',()=>{const id=d.dataset.unitId,i=S.openUnits.indexOf(id);if(d.open&&i<0)S.openUnits.push(id);if(!d.open&&i>=0)S.openUnits.splice(i,1);}));
 $('#stumble-clear')?.addEventListener('click',()=>{S.stumbles=[];render();});
 $('#axes-clear')?.addEventListener('click',()=>{S.axes=[];render();});
 const qi=$('#stumble-query');let timer;qi.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{S.stumbleQuery=qi.value;render();const n=$('#stumble-query');n.focus();n.setSelectionRange(n.value.length,n.value.length);},250);};
 $('#quiz-mode')&&($('#quiz-mode').onchange=e=>S.quizMode=e.target.value);
 $('#count')&&($('#count').onchange=e=>{S.count=Math.max(1,Math.min(100,Math.floor(Number(e.target.value)||10)));render();});
 $('#test-seed')&&($('#test-seed').onchange=e=>{S.seed=e.target.value.replace(/\D/g,'').slice(0,8)||'100001';render();});
 $('#new-seed')&&($('#new-seed').onclick=()=>{S.seed=String(Math.floor(Math.random()*900000+100000));render();});
 $('#order')&&($('#order').onchange=e=>{S.order=e.target.value;render();});
 $('#start').onclick=()=>openPractice('builder');
 $('#preview').onclick=()=>openPreview('builder');
}
function applyGoal(goal){
 if(S.goal===goal)return;
 if(S.goal==='stumble'&&S.grammarUnits){S.units=S.grammarUnits;}
 if(goal==='stumble'){S.grammarUnits=[...S.units];}
 if(S.goal==='entrance'){S.units=S.grammarUnits||['g1-u01'];S.types=S.grammarTypes||['choice_inline','fill_blank','reorder','rewrite'];S.grade=S.grammarGrade||1;}
 if(S.grade!=='forms')S.grammarGrade=S.grade;
 if(goal==='entrance'){S.grammarUnits=[...S.units];S.grammarTypes=[...S.types];}
 if(S.goal==='stumble'){S.types=S.stumbleSavedTypes||S.types;S.collection='all';}
 S.goal=goal;S.custom=false;S.shape='all';S.point='all';S.level='all';
 if(goal==='stumble'){if(S.grade==='forms'||S.grade==='all')S.grade=S.grammarGrade||1;S.stumbleSavedTypes=[...S.types];S.stumbleSavedCollection=S.collection;S.types=D.types.filter(t=>t.id!=='word_form').map(t=>t.id);S.collection='all';S.quizMode='practice';S.order='format';S.count=10;return;}
 if(goal==='entrance'){S.grade='all';S.units=D.units.map(u=>u.id);S.types=['choice_inline','reorder_extra'];S.count=10;S.quizMode='test';S.order='format';return;}
 if(goal==='forms'){S.grade='forms';S.quizMode='practice';S.order='mixed';return;}
 S.grade=S.grammarGrade||1;
 if(goal==='exam'){S.quizMode='test';S.count=20;S.order='format';}
 else{S.units=S.units.slice(0,1);if(!S.units.length)S.units=[D.units.find(u=>u.grade===(typeof S.grade==='number'?S.grade:1)).id];S.grade=D.units.find(u=>u.id===S.units[0]).grade;S.quizMode='practice';S.order='format';}
}
function modeMarkup(){return `<div class="practice-modes" role="group" aria-label="練習モード">${[['stumble','つまずき特訓','誤答に合わせて「つまずき」から選ぶ'],['practice','単元練習','1つの単元を集中的に'],['exam','試験練習','選んだ単元をMIX'],['forms','変形練習','単語の変化とルール'],['entrance','入試実戦','会話・場面・短い文章から判断']].map(([id,name,desc])=>`<button data-mode="${id}" class="mode-card ${S.goal===id?'selected':''}" aria-pressed="${S.goal===id}"><b>${name}</b><span>${desc}</span></button>`).join('')}</div>`;}
const LEVELS=[['all','すべて'],['basic','基礎'],['standard','標準'],['entrance','入試']];
function collectionMarkup(){return '';}   // 2026-12-17：問題集はいつも全収録（厳選セットはなくした）
function difficultyMarkup(){return `<label class="form-field">難易度<select id="difficulty">${LEVELS.filter(([v])=>v!=='entrance'||S.grade!=='forms').map(([v,l])=>`<option value="${v}" ${S.level===v?'selected':''}>${l}</option>`).join('')}</select></label><p class="note">基礎：一つのルール／標準：複数の手掛かり／入試：場面から判断。学年や文の長さによる区分ではありません。入試レベルを選ぶと、独立した「入試実戦」で練習できます。</p>`;}
function bindLearningControls(){
 
 $('#difficulty')?.addEventListener('change',e=>{const level=e.target.value;if(level==='entrance'&&S.goal!=='entrance')applyGoal('entrance');S.level=level;render();});
}
function renderEntrance(){
 const pool=availablePool(),plan=buildSet(),formats=['choice_inline','fill_blank','reorder','reorder_extra','reorder_missing'];
 const number=new Set(D.questions.filter(q=>q.section==='entrance').map(q=>q.family)).size;
 main.innerHTML=heading('入試実戦','会話や場面の情報を使って、適切な英文を判断する。','ENTRANCE PRACTICE')+modeMarkup()+`<div class="builder-layout"><aside class="panel"><div class="step-label">出題条件</div><label class="form-field">問題の場面<select id="entrance-kind">${[['all','すべて'],['conversation','会話'],['situation','場面・条件'],['passage','短い文章']].map(([id,t])=>`<option value="${id}" ${S.entranceKind===id?'selected':''}>${t}</option>`).join('')}</select></label>${difficultyMarkup()}<label class="form-field">問題数<input id="entrance-count" type="number" min="1" max="100" value="${S.count}"></label><label class="form-field">答え合わせ<select id="entrance-check"><option value="test" ${S.quizMode==='test'?'selected':''}>最後にまとめて確認</option><option value="practice" ${S.quizMode==='practice'?'selected':''}>1問ごとに確認</option></select></label><label class="form-field">テスト番号<input id="entrance-seed" inputmode="numeric" maxlength="8" value="${esc(S.seed)}"></label><button class="text-btn" id="entrance-new">別の問題にする</button><div class="summary"><div class="summary-number">${plan.items.length}<small>問</small></div>${plan.items.length<plan.requested?`<p class="warning">この条件で重複せず出せるのは${plan.items.length}問です。場面・難易度・形式を広げると増やせます。</p>`:''}<button class="btn primary block" id="start" ${!plan.items.length?'disabled':''}>画面で練習する</button><button class="btn block" id="preview" ${!plan.items.length?'disabled':''}>問題を確認・印刷する</button></div></aside><div class="stack"><section class="panel entrance-intro"><span class="chip">${number}の場面</span><h2>手掛かりをつなげて解く</h2><p>会話の返答、時を表す言葉、登場人物の状況を読んで考えます。問題中に単元名と解答文の和訳は表示しません。</p><div class="entrance-path"><div><b>会話</b><p>相手の発言から時制や返答を判断</p></div><div><b>場面・条件</b><p>案内や状況に合う表現を選択</p></div><div><b>短い文章</b><p>複数の情報を読んで文を完成</p></div></div><p class="note">入試形式を参考に作成したオリジナル問題です。解説では判断の根拠と誤答の理由を確認できます。</p></section><section class="panel"><h2>問題形式</h2><div class="format-grid entrance-formats">${formats.map(id=>`<label class="format-option"><input type="checkbox" data-entrance-type="${id}" ${S.types.includes(id)?'checked':''}><span>${TYPES.get(id)}</span></label>`).join('')}</div><p class="note">画面では選択・語句タップ、プリントでは穴埋め・並べ替えの記述でも練習できます。学習履歴は保存しません。</p><p class="note">選択中の場面・難易度：${new Set(pool.map(q=>q.family)).size}題材。形式が違っても同じ題材は重ねません。</p></section></div></div>`;
 bindLearningControls();main.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{applyGoal(b.dataset.mode);render();});
 $('#entrance-kind').onchange=e=>{S.entranceKind=e.target.value;render();};
 $('#entrance-count').onchange=e=>{S.count=Math.max(1,Math.min(100,Math.floor(+e.target.value||10)));render();};
 $('#entrance-check').onchange=e=>S.quizMode=e.target.value;
 $('#entrance-seed').onchange=e=>{S.seed=e.target.value.replace(/\D/g,'').slice(0,8)||'100001';render();};
 $('#entrance-new').onclick=()=>{S.seed=String(Math.floor(Math.random()*900000+100000));render();};
 main.querySelectorAll('[data-entrance-type]').forEach(b=>b.onchange=()=>{toggle(S.types,b.dataset.entranceType);render();});
 $('#start').onclick=()=>{S.set=buildSet().items;S.setTitle=title();startSession(S.set);};
 $('#preview').onclick=()=>{S.set=buildSet().items;resetEdits();S.setTitle=title();S.view='preview';render();window.scrollTo(0,0);};
}
function learningMarkup(){
 const all=D.questions.filter(q=>S.units.includes(q.unit)&&q.section!=='entrance'&&!q.beyond),count=id=>new Set(all.filter(q=>q.learningTags?.includes(id)).map(q=>q.family)).size;
 const points=TOPICS.filter(t=>!SHAPES.includes(t.id)&&count(t.id));
 return `<section class="panel learning-panel"><div class="section-heading"><h2>単元内の学習内容を絞る</h2><button class="text-btn" id="learning-reset">すべてに戻す</button></div><p class="note">書き換え問題は、書き換えた後の文で分類しています。</p><div class="learning-shapes" role="group" aria-label="文の種類"><button data-shape="all" class="btn ${S.shape==='all'?'chosen':''}" aria-pressed="${S.shape==='all'}">すべて</button>${TOPICS.filter(t=>SHAPES.includes(t.id)&&(count(t.id)||['affirmative','negative','question'].includes(t.id))).map(t=>`<button class="btn ${S.shape===t.id?'chosen':''}" data-shape="${t.id}" aria-pressed="${S.shape===t.id}" ${!count(t.id)?'disabled':''}>${esc(t.label)} <small>${count(t.id)}題材</small></button>`).join('')}</div>${points.length?`<label class="form-field">学習ポイント<select id="learning-point"><option value="all">すべてのポイント</option>${points.map(t=>`<option value="${t.id}" ${S.point===t.id?'selected':''}>${esc(t.label)}（${count(t.id)}題材）</option>`).join('')}</select></label>`:''}<p class="note">文の種類と学習ポイントを組み合わせられます。問題形式も合わせた今回の出題数は左の欄に表示します。</p></section>`;
}
function weightMarkup(plan){const scopes=S.grade==='forms'?S.morphs:S.units,{target,sum}=allocation(scopes,requestedCount());return `<section class="panel weight-panel"><div class="section-heading"><h2>単元別の出題割合</h2><button class="text-btn" id="weights-reset">均等に戻す</button></div><p class="note">比率を1〜10で指定します。例：1対3なら約25%対75%。各範囲から最低1問を出題し、端数を調整します。</p><div class="weight-rows">${scopes.map(id=>`<div class="weight-row"><span>${esc(scopeName(id))}</span><label>比率<input type="number" min="1" max="10" step="1" data-weight="${id}" aria-label="${esc(scopeName(id))}の出題比率" value="${S.weights[id]||1}"></label><span class="allocation" data-allocation="${id}">約${Math.round(100*(S.weights[id]||1)/sum)}%<b>${requestedCount()>=scopes.length?target[id]+'問予定':'—'}</b></span></div>`).join('')}</div>${plan.issue?'<p class="note">上記は希望配分です。出題できない場合は、条件を調整してください。</p>':''}<p class="note">試験中は単元名を表示せず、答え合わせで確認できます。</p></section>`;}
function questionUnit(q){return q.category?MORPHS.find(m=>m[0]===q.category)?.[1]||unitLabel(q):unitLabel(q);}
function selectedScopeMarkup(){const scopes=S.grade==='forms'?MORPHS.filter(m=>S.morphs.includes(m[0])).map(([id,label])=>({id,label})):S.units.map(id=>{const u=D.units.find(u=>u.id===id);return {id,label:`中${u.grade}・${u.title}`};});return `<div class="selected-scopes" aria-label="選択中の範囲"><p class="note">${scopes.length?'選択中の範囲（×で解除）':'下から2つ以上選んでください。'}</p><div>${scopes.map(x=>`<button class="scope-chip" data-unselect="${x.id}" aria-label="${esc(x.label)}の選択を解除">${esc(x.label)} <span aria-hidden="true">×</span></button>`).join('')}</div></div>`;}
function renderRules(){return `<div class="rule-sections">${MORPHS.filter(m=>S.morphs.includes(m[0])).map(([category,label])=>{const rules=RULES.filter(r=>r.category===category);return `<section class="rule-section"><div class="section-heading"><h3>${label}のルール</h3><button class="text-btn" data-rule-all="${category}">${rules.every(r=>S.rules.includes(r.id))?'すべて解除':'すべて選ぶ'}</button></div><div class="rule-options">${rules.map(r=>{const count=new Set(D.questions.filter(q=>q.category===category&&q.ruleId===r.id).map(q=>q.family)).size;return `<label><input type="checkbox" data-rule="${r.id}" ${S.rules.includes(r.id)?'checked':''}><span>${esc(r.label)}<small>${count}語</small></span></label>`;}).join('')}</div><details><summary>変化のポイントを見る</summary>${rules.map(r=>`<p><b>${esc(r.label)}</b>：${esc(r.explanation)}</p>`).join('')}</details></section>`;}).join('')}</div>`;}
function rubric(q){return `<ul class="rubric">${(q.rubric||['意味が元の文と一致している','時制・主語・否定が合っている','指示された語句・文型を使っている']).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;}
function toggle(a,v){const i=a.indexOf(v);if(i<0)a.push(v);else a.splice(i,1);}
function questionJapanese(q){return q.section==='entrance'||q.contextual&&['choice_inline','fill_blank'].includes(q.type)?'前後の内容に合う英文を完成させましょう。':q.ja;}
function blankWords(q){return String(q.target||q.answers[0]).trim().split(/\s+/);}
function blankPrompt(q,answered=false){
 if(q.type!=='fill_blank')return q.prompt;
 return q.prompt.replace('(　　　)',blankWords(q).map(word=>answered?'('+word+')':'(　　　)').join(''));
}
function displayAnswers(q){return q.type==='fill_blank'?q.answers.filter(a=>a.trim().split(/\s+/).length===blankWords(q).length):q.answers;}
function instruction(q){if(q.type==='fill_blank')return `空欄に1語ずつ、計${blankWords(q).length}語を入れましょう。短縮形は1語と数えます。`;if(q.section==='entrance'&&['choice_inline','fill_blank'].includes(q.type))return q.type==='choice_inline'?'前後の内容に合う語句を選びましょう。':'前後の内容に合う語句を書きましょう。';if(q.contextual&&['choice_inline','fill_blank'].includes(q.type)&&!q.exactForm)return q.type==='choice_inline'?'会話に合う語句を選びましょう。':'会話に合う語句を空欄に書きましょう。';if(q.formInstruction)return q.formInstruction.replace('選びましょう。','書きましょう。');if(q.triplet)return '原形に対応する過去形・過去分詞を書きましょう。';return ({choice_inline:'日本語に合う語句を選びましょう。',fill_blank:q.flexibleWords?'空欄に入る語句を書きましょう。':`空欄に入る語句を${q.answerWords||1}語で書きましょう。`,en_to_ja:'英文を日本語に訳しましょう。',rewrite:q.instruction,reorder:'すべての語を1回ずつ使い、英文を完成させましょう。',reorder_extra:'使わない語が1語あります。残りを使い、英文を完成させましょう。',reorder_missing:'不足する1語を補い、語群をすべて使って英文を完成させましょう。',ja_to_en:'日本語を英語にしましょう。',composition:'条件に合うように、英文を書きましょう。',word_form:q.ja==='be'?'':(q.en==='little'?'量が「少ない」の意味で、':q.en==='fish'?'普通の個体の数を表す形で、':'')+q.formLabel+'にしましょう。形が変わらない場合は、そのまま書きます。'})[q.type];}
function tripletDisplay(v){return `<div class="triplet-grid"><div><small>原形</small><b>${esc(v.base)}</b></div><div><small>過去形</small><b>${esc(v.past)}</b></div><div><small>過去分詞</small><b>${esc(v.participle.join(' / '))}</b></div></div>`;}
function related(q){if(q.triplet||q.tripletReference)return tripletDisplay(q.triplet||q.tripletReference);return verbsShown(q).map(id=>V.get(id)).filter(Boolean).slice(0,2).map(v=>`<div class="note">${esc(v.base)} → ${esc(v.past)} → ${esc(v.participle.join(' / '))}</div>`).join('');}
function screenOptions(answer,accepted,candidates,r,normalize=norm){
 const overlap=window.GRAMMAR_ANSWER_RULES.overlap,seen=[...accepted],wrong=[];
 for(const c of candidates){if(typeof c!=='string'||!c.trim()||seen.some(a=>overlap(a,c)))continue;seen.push(c);wrong.push(c);if(wrong.length===3)break;}
 return shuffle([answer,...wrong],r);
}
function screenItem(source){
 const q=Q.get(source.qid),r=random(S.seed+'screen'+q.id),item={...source,draft:q.triplet?['','']:'',checked:false,result:undefined,used:[],skipped:false,self:false,slotResults:undefined,supplement:''};
 item.screenMode=q.triplet?'triplet':['en_to_ja','composition'].includes(q.type)?'recall':['choice_inline','fill_blank','word_form'].includes(q.type)?'choice':'order';
 const sibling=Q.get(q.id.replace(/-(fill_blank|reorder_missing)$/,'-choice_inline'))||D.questions.find(c=>c.type==='choice_inline'&&c.unit===q.unit&&c.en===q.en&&c.prompt===q.prompt);
 if(item.screenMode==='choice'){
  const sameWord=D.questions.filter(c=>c.type==='word_form'&&c.en===q.en&&!c.triplet).flatMap(c=>c.answers);
  const candidates=q.choices||sibling?.choices||[q.en,...sameWord,...shuffle(D.questions.filter(c=>c.type==='word_form'&&c.category===q.category&&!c.triplet).map(c=>c.answers[0]),r)];
  item.screenChoices=screenOptions(q.answers[0],q.answers,candidates,r,q.exactForm?strictNorm:norm);
 }else if(item.screenMode==='triplet'){
  const v=q.triplet;
  item.slotChoices=[screenOptions(q.pastAnswers[0],q.pastAnswers,[v.base,...v.participle,...shuffle(D.verbs.map(v=>v.past),r)],r),screenOptions(q.partAnswers[0],q.partAnswers,[v.base,v.past,...shuffle(D.verbs.flatMap(v=>v.participle),r)],r)];
 }else if(item.screenMode==='order'){
  const target=q.answers[0],parts=[...target.matchAll(/[A-Za-z0-9]+(?:['’][A-Za-z]+)*/g)];
  item.answerLength=parts.length;item.prefix=target.slice(0,parts[0]?.index||0);item.separators=parts.map((m,i)=>target.slice(m.index+m[0].length,parts[i+1]?.index??target.length));
  const words=parts.map(m=>m[0]);
  if(q.type==='reorder_missing'){
   const missing=words.splice(q.missingIndex,1)[0];item.missingChoices=screenOptions(missing,[missing],[(sibling?.choices||[]).filter(c=>!c.includes(' ')),['is','are','am','was','were','do','does','did','to','a','the','not','in','on','at']].flat(),r);
  }
  if(q.type==='reorder_extra')words.push(q.extra);
  item.screenTokens=shuffle(words,r);
 }
 return item;
}
function selectedTokens(item){return [...item.screenTokens,...(item.supplement?[item.supplement]:[])];}
function composeScreenAnswer(item){const tokens=selectedTokens(item);if(!item.used.length)return '';const words=item.used.map(id=>tokens[id]);if(item.used.length===item.answerLength){const key=words.join(' ').toLowerCase(),answer=Q.get(item.qid).answers.find(a=>(a.match(/[A-Za-z0-9]+(?:['’][A-Za-z]+)*/g)||[]).join(' ').toLowerCase()===key);if(answer)return answer;}return item.prefix+item.used.map((id,i)=>tokens[id]+(item.separators[i]??' ')).join('').trim();}
function startSession(items,retry=false){if(!items.length)return;$('#print-root').innerHTML='';S.session={items:items.map(screenItem),index:0,mode:S.quizMode||'practice',goal:S.goal,retry,title:S.setTitle||title()};S.view='quiz';render();window.scrollTo(0,0);}
function screenInstruction(q,item){
 if(q.formInstruction)return q.formInstruction.replace('書きかえましょう。','選びましょう。');
 if(item.screenMode==='triplet')return '原形に対応する過去形・過去分詞を、それぞれ選びましょう。';
 if(q.exactForm&&['choice_inline','fill_blank'].includes(q.type))return exactFormInstruction(q).replace('書きましょう。','選びましょう。');
 if(q.type==='fill_blank')return blankWords(q).length>1?`（　）に入る${blankWords(q).length}語を、下から選びましょう（短縮形は1語）。`:'（　）に入る語を、下から選びましょう。';
 if(q.type==='word_form')return `${q.en==='little'?'量が「少ない」の意味で、':q.en==='fish'?'普通の個体の数を表す形で、':''}${q.formLabel}を選びましょう。`;
 if(q.type==='en_to_ja')return '英文の意味を考えてから、解答例を確認しましょう。';
 if(q.type==='composition')return '条件に合う英文をノートに書いてから、解答例と比べましょう。';
 if(q.type==='ja_to_en')return '日本語に合う英文になる順に、語句をタップしましょう。';
 if(q.type==='rewrite')return '元の文を、指示のとおりに書きかえましょう。語句をタップして作ります。';
 if(q.type==='reorder_missing')return '不足する語を選び、語群と合わせて英文を作りましょう。';
 return instruction(q);
}
function screenAnswerMarkup(q,item,test){const checked=item.checked;
 if(item.screenMode==='choice')return `<div class="choice-grid">${item.screenChoices.map((c,i)=>`<button class="choice ${item.draft===c?'selected':''} ${checked&&!test&&q.answers.some(a=>sameAnswer(q,a,c))?'correct':''} ${checked&&!test&&item.draft===c&&!item.result?'wrong':''}" data-choice="${i}" aria-pressed="${item.draft===c}" ${checked?'disabled':''}><span class="letter">${String.fromCharCode(65+i)}</span>${esc(c)}</button>`).join('')}</div>`;
 if(item.screenMode==='triplet')return `<div class="triplet-origin"><span>原形</span><b>${esc(q.en)}</b></div>${item.slotChoices.map((choices,slot)=>`<div class="slot-section"><h3>${slot?'過去分詞':'過去形'}</h3><div class="choice-grid">${choices.map((c,i)=>`<button class="choice ${item.draft[slot]===c?'selected':''}" data-slot="${slot}" data-slot-choice="${i}" aria-pressed="${item.draft[slot]===c}" ${checked?'disabled':''}>${esc(c)}</button>`).join('')}</div></div>`).join('')}${q.en==='be'?'<p class="note">be の過去形は was / were の組を選びます。</p>':''}`;
 if(item.screenMode==='recall')return `<div class="recall-card"><p>${q.type==='composition'?'条件に合う英文を、ノートに書いたり声に出したりしてみましょう。':'日本語の意味を、頭の中で考えたり声に出したりしてみましょう。'}</p><p class="note">${test?'解答例は、最後の答え合わせで表示します。':'解答例を見て「できた・もう一度」を選びます。'}</p></div>`;
 return `${item.missingChoices?`<div class="missing-pick"><h3>補う語を1つ選ぶ</h3><div class="pill-row">${item.missingChoices.map((c,i)=>`<button class="btn ${item.supplement===c?'selected':''}" data-missing="${i}" aria-pressed="${item.supplement===c}" ${checked?'disabled':''}>${esc(c)}</button>`).join('')}</div></div>`:''}<div class="answer-label">語句をタップして英文を作る</div><div class="token-bank" aria-label="英文を作る語群">${selectedTokens(item).map((t,i)=>`<button class="token ${i===item.screenTokens.length?'added-token':''}" data-token="${i}" ${checked||item.used.includes(i)||item.used.length>=item.answerLength?'disabled':''}>${esc(t)}</button>`).join('')}</div><p class="note">${q.type==='reorder_extra'?'1語は使いません。':q.type==='reorder_missing'?'選んだ補充語も語群に加わります。':''}下の語を押すと取り消せます。句読点は自動で付きます。</p><div class="tap-answer" aria-label="あなたの答え"><div class="answer-token-row">${item.used.map((id,pos)=>`<button class="answer-token" data-undo-token="${pos}" aria-label="${esc(selectedTokens(item)[id])}を取り消す" ${checked?'disabled':''}>${esc(selectedTokens(item)[id])}</button>`).join('')||'<span class="note">上の語群から順に選びましょう。</span>'}</div><p class="assembled-sentence" lang="en" aria-live="polite">${esc(item.draft)}</p></div><div class="actions"><span class="note">${item.used.length} / ${item.answerLength}語</span>${!checked?'<button class="text-btn" id="clear-answer">はじめから並べる</button>':''}</div>`;
}
// 画面の問題も「やること → 読むもの（ラベル付き） → 答えるところ」の順にそろえる
function screenRead(q){
 const ctx=['クラスメートの学校生活や日常についての文です。','会話でよく使われる短縮形を含む文です。'].includes(q.context)?'':(q.context||''),talk=/^[AB]:/.test(ctx);
 const dialog=q.section==='entrance'||q.contextual,who=dialog&&talk?nextSpeaker(ctx):'',rows=[];
 const row=(label,html,cls='')=>`<div class="sq-row ${cls}"><span class="sq-label">${label}</span><div class="sq-body">${html}</div></div>`;
 const ja=dialog&&['choice_inline','fill_blank'].includes(q.type)?'':questionJapanese(q);
 let reply='';
 const en=html=>{if(who&&['choice_inline','fill_blank','en_to_ja'].includes(q.type))reply=`<p class="question-sentence english sq-reply"><span class="speaker">${who}:</span> ${html}</p>`;else rows.push(row('英文',`<p class="question-sentence english">${html}</p>`,'sq-en'));};
 if(q.type==='word_form'){const m=q.triplet?.meaning||q.tripletReference?.meaning||(q.category==='some_any'?q.ja:'');if(m)rows.push(row('意味',`<p class="sq-ja">${esc(m)}</p>`));if(!q.triplet)rows.push(row('語',`<p class="question-sentence english">${esc(q.en)}</p>`,'sq-en'));}
 else if(q.type==='en_to_ja')en(esc(q.en));
 else if(q.type==='composition'){rows.push(row('課題',`<p class="sq-ja sq-strong">${esc(q.ja)}</p>`));rows.push(row('条件',`<ul class="sq-ja composition-conditions">${(q.conditions||[]).map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`));}
 else if(q.type==='rewrite'){rows.push(row('元の文',`<p class="question-sentence english">${esc(q.en)}</p>`,'sq-en'));rows.push(row('指示',`<p class="sq-ja sq-strong">${esc(q.instruction)}</p>`));}
 else if(q.type==='ja_to_en'||q.type.startsWith('reorder')){if(ja)rows.push(row('日本語',`<p class="sq-ja">${esc(ja)}</p>`));}
 else {if(ja)rows.push(row('日本語',`<p class="sq-ja">${esc(ja)}</p>`));en(esc(blankPrompt(q)));}
 if(ctx)rows.unshift(row(talk?'会話':q.sceneKind==='passage'?'文章':q.sceneKind==='situation'?'場面':'条件',`<p class="sq-dialog">${esc(ctx)}</p>${reply}`,'sq-talk question-context'));
 return `<div class="screen-read">${rows.join('')}</div>`;
}
function renderQuiz(){
 const sess=S.session,item=sess.items[sess.index],q=Q.get(item.qid),test=sess.mode==='test',checked=item.checked,selfGrade=item.screenMode==='recall';
 const ready=item.screenMode==='triplet'?item.draft.every(Boolean):item.screenMode==='order'?item.used.length===item.answerLength&&(!item.missingChoices||!!item.supplement):true;
 const kindLabel=q.type==='ja_to_en'?'和文英訳・語句タップ':q.type==='rewrite'?'指示書き換え・語句タップ':q.type==='fill_blank'?'穴埋め・選択':q.type==='en_to_ja'?'英文和訳・確認カード':q.type==='composition'?'条件英作文・確認カード':TYPES.get(q.type);
 main.innerHTML=`<div class="quiz-wrap" data-question-id="${esc(q.id)}"><div class="quiz-top"><button class="text-btn" id="back-setup">← 範囲選択へ</button><span class="note">${sess.retry?'解き直し':test?'まとめテスト':'練習'} · ${sess.index+1} / ${sess.items.length}</span></div><div class="progress-track" role="progressbar" aria-valuenow="${sess.index+1}" aria-valuemin="0" aria-valuemax="${sess.items.length}" aria-label="問題の進行"><span style="width:${100*(sess.index+1)/sess.items.length}%"></span></div><section class="panel"><span class="question-kicker">${kindLabel} · ${['exam','entrance'].includes(sess.goal)||(sess.goal==='stumble'&&test)?'単元名は答え合わせで表示':esc(questionUnit(q))}</span><h2 class="question-instruction">${esc(screenInstruction(q,item))}</h2>${screenRead(q)}
 <div class="screen-answer-area">${item.screenMode==='choice'?'<div class="answer-label">答えを選ぶ</div>':''}${screenAnswerMarkup(q,item,test)}</div>
 ${checked?(test?'<div class="notice">回答を受け付けました。答え合わせは最後に行います。</div>':feedback(q,item)):`<div class="actions">${item.screenMode!=='choice'?`<button class="btn primary" id="check" ${!ready?'disabled':''}>${selfGrade?(test?'訳を考えました':'解答例を見る'):(test?'この答えで進む':'答え合わせ')}</button>`:''}<button class="btn ghost" id="skip">わからない</button></div>`}
 ${checked&&(!selfGrade||item.result!==null||test)?`<button class="btn primary block" id="next">${sess.index===sess.items.length-1?'結果を見る':'次の問題へ'}</button>`:''}</section><p class="note">文字入力は不要です。この回の答え合わせのみ行い、成績や履歴は保存しません。</p></div>`;
 $('#back-setup').onclick=()=>{S.view=S.returnView||'builder';render();};
 main.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{item.draft=item.screenChoices[Number(b.dataset.choice)];checkAnswer();});
 main.querySelectorAll('[data-slot-choice]').forEach(b=>b.onclick=()=>{const slot=Number(b.dataset.slot);item.draft[slot]=item.slotChoices[slot][Number(b.dataset.slotChoice)];render();});
 main.querySelectorAll('[data-missing]').forEach(b=>b.onclick=()=>{item.used=item.used.filter(id=>id<item.screenTokens.length);item.supplement=item.missingChoices[Number(b.dataset.missing)];item.draft=composeScreenAnswer(item);render();});
 main.querySelectorAll('[data-token]').forEach(b=>b.onclick=()=>{item.used.push(Number(b.dataset.token));item.draft=composeScreenAnswer(item);render();});
 main.querySelectorAll('[data-undo-token]').forEach(b=>b.onclick=()=>{item.used.splice(Number(b.dataset.undoToken),1);item.draft=composeScreenAnswer(item);render();});
 $('#clear-answer')?.addEventListener('click',()=>{item.draft='';item.used=[];render();});
 $('#check')?.addEventListener('click',checkAnswer);$('#skip')?.addEventListener('click',()=>{item.checked=true;item.result=false;item.skipped=true;render();});
 main.querySelectorAll('[data-self]').forEach(b=>b.onclick=()=>{item.result=b.dataset.self==='yes';item.self=true;render();});
 $('#next')?.addEventListener('click',()=>{if(sess.index===sess.items.length-1)S.view='result';else sess.index++;render();window.scrollTo(0,0);});
}
function checkAnswer(){const item=S.session.items[S.session.index],q=Q.get(item.qid);if(item.checked)return;
 if(item.screenMode==='recall'){item.draft='訳を頭の中で考えました';item.checked=true;item.result=null;render();return;}
 if(q.triplet?item.draft.some(s=>!s.trim()):!String(item.draft).trim()){toast('答えを選んでください。未回答なら「わからない」を選べます。');return;}
 if(item.screenMode==='order'&&(item.used.length!==item.answerLength||item.missingChoices&&!item.supplement)){toast('語句を最後まで並べてください。');return;}
 item.checked=true;
 if(q.triplet){item.slotResults=[q.pastAnswers.some(a=>norm(a)===norm(item.draft[0])),q.partAnswers.some(a=>norm(a)===norm(item.draft[1]))];item.result=item.slotResults.every(Boolean);}
 else item.result=q.answers.some(a=>sameAnswer(q,a,item.draft));
 render();
}
function pointMarkup(q,item,printed=false){
 const tags=tagsOf(q);if(!tags.length)return '';
 const focus=item?.focus&&tags.includes(item.focus)?[item.focus,...tags.filter(t=>t!==item.focus)]:tags;
 if(printed)return `<p class="practice-point-line">練習ポイント：${focus.map(t=>esc(pointName(q,t))).join('／')}</p>`;
 const axes=axesOf(q).map(a=>a.label).join('・');
 return `<div class="practice-point"><span class="point-label">この問題で練習するポイント</span><ul>${focus.map(t=>`<li>${esc(pointName(q,t))}${printed?'':` <small class="tag-id">${esc(t)}</small>`}</li>`).join('')}</ul>${axes?`<p class="note">求められる操作（プリント基準）：${esc(axes)}</p>`:''}${printed?'':'<p class="note">問題に付いた分類です。あなたが間違えた原因を自動で判定したものではありません。</p>'}</div>`;
}
function feedback(q,item){const answers=displayAnswers(q);return `<div class="feedback ${item.result===false?'incorrect':''}" role="status"><strong>${item.result===null?'解答例を確認して採点しましょう':item.result?'正解！':item.skipped?'答えを確認しましょう':'登録した正解とは一致しませんでした'}</strong><p class="answer-unit">単元：${esc(questionUnit(q))}</p>${pointMarkup(q,item)}<p class="model">${esc(q.triplet?q.answers.join(' / '):q.type==='fill_blank'?blankPrompt(q,true):q.answers[0])}</p><p>${esc(q.explanation)}</p>${explanationDetail(q,item)}${q.contextual?`<p>意味：${esc(q.ja)}</p>`:''}${q.type==='reorder_extra'?`<p>使わない語：<b>${esc(q.extra)}</b></p>`:''}${q.type==='reorder_missing'?`<p>補う語：<b>${esc(q.tokens[q.missingIndex])}</b></p>`:''}${item.screenMode==='recall'?`<p class="note">解答例と表現が違っても、次の条件が合えば正解です。</p>${rubric(q)}<div class="actions"><button class="btn primary" data-self="yes">できた</button><button class="btn" data-self="no">もう一度</button></div>`:''}${answers.length>1&&!q.triplet?`<details><summary>登録している別解</summary>${answers.slice(1).map(a=>`<p>${esc(a)}</p>`).join('')}</details>`:''}${related(q)}</div>`;}
function renderResult(){
 const sess=S.session,items=sess.items,correct=items.filter(i=>i.result===true).length,missed=items.filter(i=>i.result===false),pending=items.filter(i=>i.result===null).length;
 main.innerHTML=heading('答えを確かめよう','この回の結果です。成績・履歴は保存しません。','ANSWER REVIEW')+`<div class="score-banner"><div class="score-big">${correct}<small> / ${items.length}問</small></div><div><h2>${pending?'和訳の自己採点が残っています':'練習が終わりました'}</h2><p>${pending?`未採点 ${pending}問。下の解答例を確認して採点してください。`:`正答率 ${Math.round(correct/items.length*100)}%${sess.retry?'（解き直し）':''}`}</p><div class="actions">${missed.length?'<button class="btn accent" id="retry">間違えた問題を解き直す</button>':''}<button class="btn" id="result-print">この問題を印刷する</button><button class="btn" id="result-home">範囲を選び直す</button></div></div></div><div class="review-list">${items.map((item,i)=>{const q=Q.get(item.qid);return `<article class="review-item"><div class="review-meta"><span>問題 ${i+1} · ${TYPES.get(q.type)} · <span class="answer-unit">${esc(questionUnit(q))}</span></span><span class="badge ${item.result===true?'good':item.result===false?'bad':''}">${item.result===null?'未採点':item.result?'正解'+(item.self?'（自己採点）':''):'要確認'}</span></div><p>${esc(q.type==='word_form'?q.formLabel:q.type==='rewrite'?q.instruction:q.ja)}</p><p class="model">${esc(q.en)}</p>${pointMarkup(q,item)}<p>あなたの答え：${esc(item.skipped?'未回答':Array.isArray(item.draft)?item.draft.join(' / '):item.draft)}</p><p class="model">正解${item.screenMode==='recall'?'例':''}：${esc(displayAnswers(q).join(' / '))}</p><p>${esc(q.explanation)}</p>${explanationDetail(q,item)}${q.contextual?`<p>意味：${esc(q.ja)}</p>`:''}${q.type==='reorder_extra'?`<p>使わない語：${esc(q.extra)}</p>`:''}${q.type==='reorder_missing'?`<p>補う語：${esc(q.tokens[q.missingIndex])}</p>`:''}${related(q)}${item.screenMode==='recall'?rubric(q):''}${item.screenMode==='recall'?`<div class="actions"><button class="btn small" data-mark="${i}" data-correct="true">できた</button><button class="btn small" data-mark="${i}" data-correct="false">不正解にする</button></div>`:!item.result&&!item.skipped?`<details><summary>別解として正解にする</summary><p class="note">意味と指示が合っている場合に、自己採点で修正できます。</p><button class="btn small" data-mark="${i}" data-correct="true">確認して正解にする</button></details>`:''}</article>`;}).join('')}</div>`;
 $('#retry')?.addEventListener('click',()=>{S.quizMode='practice';startSession(missed,true);});
 $('#result-home').onclick=()=>{S.view=S.returnView||'builder';render();};
 $('#result-print').onclick=()=>{S.set=items;resetEdits();S.setTitle=sess.title;S.view='preview';render();};
 main.querySelectorAll('[data-mark]').forEach(b=>b.onclick=()=>{items[Number(b.dataset.mark)].result=b.dataset.correct==='true';items[Number(b.dataset.mark)].self=true;render();});
}
function verbsInView(){return D.verbs.filter(v=>(S.group==='all'||v.group===S.group)&&(!S.search||(v.base+' '+v.meaning+' '+v.past+' '+v.participle.join(' ')).toLowerCase().includes(S.search.toLowerCase())));}
function renderVerbs(prefix){const verbs=verbsInView();main.innerHTML=prefix+
 `<section class="panel"><div class="section-heading"><div class="pill-row group-tabs">${['all','AAA','ABA','ABB','ABC'].map(g=>`<button class="btn ${S.group===g?'selected':''}" data-group="${g}">${g==='all'?'全64語':g+'型'}</button>`).join('')}</div><div class="actions"><button class="btn primary" id="verb-practice" ${!verbs.length?'disabled':''}>この${verbs.length}語から練習</button></div></div><div class="flex-fields"><label class="form-field" style="margin:0">単語・意味を探す<input id="verb-search" placeholder="例：write、書く" value="${esc(S.search)}"></label><label class="form-field" style="margin:0">表示<select id="verb-mask"><option value="show" ${!S.hideForms?'selected':''}>3つの形を表示</option><option value="hide" ${S.hideForms?'selected':''}>過去形・過去分詞を隠す</option></select></label></div><p class="note">AAA：3つとも同じ／ABA：原形と過去分詞が同じ／ABB：過去形と過去分詞が同じ／ABC：3つが異なる。分類は提供された一覧に合わせています。</p><div class="table-wrap"><table class="verb-table"><thead><tr><th>型</th><th>原形</th><th>過去形</th><th>過去分詞</th><th>主な意味</th></tr></thead><tbody>${verbs.map(v=>`<tr><td><span class="badge">${v.group}</span></td><td class="form">${v.base}</td><td class="form">${S.hideForms&&!S.revealed.has(v.id)?`<button class="verb-hide" data-reveal="${v.id}">表示</button>`:esc(v.past)}</td><td class="form">${S.hideForms&&!S.revealed.has(v.id)?'—':esc(v.participle.join(' / '))}</td><td>${esc(v.meaning)}${v.note?`<span class="verb-note">${esc(v.note)}</span>`:''}</td></tr>`).join('')}</tbody></table>${!verbs.length?'<p class="empty">該当する単語がありません。</p>':''}</div><p class="note">一覧の括弧に掲載された別形も保持しています。英文では意味・用法に合わせて使い分けます。</p></section>`;
 main.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{S.group=b.dataset.group;render();});
 $('#verb-search').oninput=e=>{const pos=e.target.selectionStart;S.search=e.target.value;render();const input=$('#verb-search');input.focus();input.setSelectionRange(pos,pos);};
 $('#verb-mask').onchange=e=>{S.hideForms=e.target.value==='hide';S.revealed.clear();render();};
 main.querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{S.revealed.add(b.dataset.reveal);render();});
 $('#verb-practice').onclick=()=>{const ids=new Set(verbs.map(v=>v.id)),qs=D.questions.filter(q=>q.unit==='g1-u14'&&q.triplet&&ids.has(q.triplet.id));S.setTitle='不規則動詞 '+(S.group==='all'?'全型':S.group+'型');S.set=shuffle(qs,random(S.seed+'verbs')).slice(0,S.count).map(q=>prepare(q));S.quizMode='practice';startSession(S.set);};

}
function guideMarkup(){const g=GUIDE.find(g=>g.id===S.guideSection);return `<section class="guide-sheet rule-reference" data-guide-section="${g.id}"><header class="guide-heading"><span>総合文法　変形ルール</span><h2>${esc(g.title)}</h2><p>${esc(g.intro)}</p></header><div class="table-wrap"><table class="verb-table rule-table"><thead><tr><th>変化のルール</th><th>変化の例</th></tr></thead><tbody>${g.rows.map(([rule,examples])=>`<tr><td>${esc(rule)}</td><td class="form">${esc(examples)}</td></tr>`).join('')}</tbody></table></div><div class="rule-tips"><h3>覚えておくポイント</h3><ul class="guide-notes">${g.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></div></section>`;}
function prepareGuidePrint(){
 if(S.guideSection==='irregular'){printVerbs(verbsInView(),false);return;}
 setPrint(guideMarkup());$('#print-root').className='rules-print';
}
function renderGuide(){
 const g=GUIDE.find(g=>g.id===S.guideSection),irregular=g.id==='irregular';
 const prefix=heading('単語の変化・ルール一覧','単元を切り替えて確認し、表示中の単元を印刷できます。','WORD FORM GUIDE')+`<section class="panel guide-controls"><button class="text-btn" id="guide-back">← 変形練習に戻る</button><div class="pill-row group-tabs guide-tabs" role="group" aria-label="変形ルールの単元">${GUIDE.map(g=>`<button class="btn ${S.guideSection===g.id?'selected':''}" data-guide="${g.id}" aria-pressed="${S.guideSection===g.id}">${esc(g.title)}</button>`).join('')}</div><div class="guide-toolbar"><h2>${esc(g.title)}${irregular?`<small> ${verbsInView().length}語</small>`:''}</h2><div class="actions"><label class="guide-paper-label" for="guide-paper">用紙</label><select id="guide-paper"><option ${S.paper==='A4'?'selected':''}>A4</option><option ${S.paper==='B5'?'selected':''}>B5</option></select><button class="btn primary" id="guide-print" ${irregular&&!verbsInView().length?'disabled':''}>この単元を印刷・PDF保存</button></div></div>${irregular?'<p class="note">型・検索で絞り込んだ一覧を、3つの形が見える状態で印刷します。</p>':''}</section>`;
 if(irregular){renderVerbs(prefix);main.insertAdjacentHTML('beforeend',`<section class="panel irregular-tips"><h2>3形の覚え方・使い方</h2><table class="verb-table rule-table"><thead><tr><th>ポイント</th><th>例</th></tr></thead><tbody>${g.rows.map(([rule,example])=>`<tr><td>${esc(rule)}</td><td>${esc(example)}</td></tr>`).join('')}</tbody></table><ul class="guide-notes">${g.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul></section>`);}
 else main.innerHTML=prefix+`<div class="guide-preview">${guideMarkup()}</div>`;
 $('#guide-back').onclick=()=>{S.view='builder';render();window.scrollTo(0,0);};
 main.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>{S.guideSection=b.dataset.guide;render();});
 $('#guide-paper').onchange=e=>{S.paper=e.target.value;prepareGuidePrint();};
 $('#guide-print').onclick=()=>{prepareGuidePrint();window.print();};
 prepareGuidePrint();
}
const PER_SHEET=10;   // ドリル形式は1枚10問（2026-12-17）。文字を大きく・解答欄を広くしたときは減らす（2026-12-18）
const perSheet=()=>S.textSize==='large'?7:S.answerSpace==='wide'?8:PER_SHEET;
const pageClass=()=>`${S.textSize==='large'?' t-large':''}${S.answerSpace==='wide'?' a-wide':''}`;
// 2026-12-17：プリントの題名は先生が入れたもの（S.printTitle）だけ。空欄なら題名を書かない（単元名などは自動で入れない）
const answerLabel=()=>S.answerDetail===false?'解答':S.answerDetail==='teacher'?'解答・解説（講師用）':'解答・解説';
const setMark=()=>S.setLabel?`<b class="d-set">プリント${esc(S.setLabel)}</b> ／ `:'';   // 何種類かまとめて作るときの A・B・C（2026-12-24）
function paperHeader(name,answer=false,sheet=null){
 name=(name||'').trim();
 if(S.layout==='drill'){const n=sheet?sheet.count:S.set.length,multi=sheet&&sheet.total>1,band=answer||name;return `<header class="print-heading d-head">${band?`<div class="d-band">${answer?`<span class="d-band-label">${answerLabel()}</span>`:''}${name?`<span class="d-band-title">${esc(name)}</span>`:'<span class="d-band-title"></span>'}${multi?`<span class="d-band-sheet">${sheet.no}／${sheet.total}枚</span>`:''}</div>`:''}<p class="d-meta">${setMark()}${!band&&multi?`${sheet.no}／${sheet.total}枚 ／ `:''}テスト番号 ${esc(S.seed)} ／ ${sheet&&sheet.total>1?`${sheet.from}〜${sheet.to}問目（全${S.set.length}問）`:`${S.set.length}問`}</p>${answer?'':`<div class="name-line"><span>氏名 _________________________</span><span>日付 ___________________</span><span class="score-box">点数<b></b>／${n}</span></div>`}</header>`;}
 return `<header class="print-heading">${answer||name?`<h1>${answer?answerLabel()+(name?'　':''):''}${esc(name)}</h1>`:''}<p>${setMark()}テスト番号 ${esc(S.seed)} ／ ${S.set.length}問</p>${answer?'':`<div class="name-line"><span>氏名 _________________________</span><span>日付 ___________________</span></div>`}</header>`;}
// Keep necessary scenes, but omit teaching hints from worksheets and their preview.
function paperContext(q){
 const context=q.context||'';
 if(!(q.section==='entrance'||q.contextual)&&/[ぁ-んァ-ヶ一-龠]/.test(context))return '';   // 「現在完了の否定文です。」などの日本語のヒントは、プリントに出さない
 if(['クラスメートの学校生活や日常についての文です。','会話でよく使われる短縮形を含む文です。'].includes(context))return '';
 if(/^指定された「.+」の部分だけを変えます。$/.test(context))return '';
 if(/^「.+」を(?:元の形に戻し|短縮形にし)、空欄を完成させましょう。$/.test(context))return '';
 return context;
}
function exactFormInstruction(q){const full=q.context?.includes('元の形に戻し');return `日本語に合う語句を、${full?'短縮形を使わずに':'短縮形で'}${q.type==='choice_inline'?'選びましょう。':'書きましょう。'}`;}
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
// 単語リスト：その枚に出る語の意味（基本語・選択肢・空所の答えは載せない。答えにつながらないように）
const GL=window.GLOSSARY||{m:{},f:{}};
function vocabText(item){const q=Q.get(item.qid),ctx=paperContext(q)||'';
 if(q.type==='choice_inline')return ctx+' '+(q.prompt||'');
 if(q.type==='fill_blank')return ctx+' '+blankPrompt(q);
 if(q.type.startsWith('reorder'))return ctx+' '+(item.tokens||[]).filter(t=>t!==q.extra).join(' ');
 if(q.type==='ja_to_en')return ctx+' '+(q.answers||[''])[0];
 if(q.type==='composition')return '';
 return ctx+' '+(q.en||'');}
function vocabMarkup(items){
 const seen=new Map();
 for(const it of items)for(const w of vocabText(it).match(/[A-Za-z][a-z]*/g)||[]){const l=w.toLowerCase(),k=GL.m[l]?l:GL.f[l];if(k&&GL.m[k])seen.set(k,GL.m[k]);}
 if(!seen.size)return '';
 return `<div class="d-vocab"><b>単語リスト</b>${[...seen].sort((a,b)=>a[0].localeCompare(b[0])).map(([w,m])=>`<span><span lang="en">${esc(w)}</span> ${esc(m)}</span>`).join('')}</div>`;}
// 1枚に入れる問題（2026-12-19）：10問（大きめの文字は7問・広い解答欄は8問）を上限に、実際の高さで詰める。
// 英作文や並べかえが多い枚を10問のまま縮めると、B5 では文字が半分近くまで小さくなっていたため。
const ONE_MIN=.88;   // 「1枚に収める」で文字を縮める下限（英文12pt→約10.5pt。2026-12-24）
const ONE_TIGHT=1;   // 1枚に収めるとき、1問ごとに詰める余白（mm）
let oneRatio=0;      // 直前の計算で、1枚に入れるのに必要な縮小率（1以上ならそのまま入る）
function oneSheet(){const keep={onePage:S.onePage,output:S.output};S.onePage=true;S.output='questions';oneRatio=0;try{planSheets(sectionHeads(S.set),S.printTitle||'');return oneRatio;}finally{Object.assign(S,keep);}}   // S.set が1枚に入るか：ONE_MIN 以上なら入る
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
  const head=top(bd)-top(pg),room=avail-head-(S.vocab?32:0)-3,cont=9;   // 続きの大問見出し（つづき）の分をあける
  const blockTop=items.map(e=>{let t=e;while(t.previousElementSibling&&!t.previousElementSibling.classList.contains('d-item'))t=t.previousElementSibling;return top(t);});
  if(S.onePage){const used=bot(items[n-1])-blockTop[0]-n*ONE_TIGHT;oneRatio=(avail-1)/(head+used+(S.vocab?32:0));if(oneRatio>=ONE_MIN)return [0];}   // 入りきらないときは、ふつうに分ける
  const starts=[0];let from=0;
  for(let i=1;i<n;i++){const used=bot(items[i])-blockTop[from]+(heads[from].head.includes('d-big')?0:cont);if(i===cut||i-from>=PER||used>room){starts.push(i);from=i;}}
  return starts;
 }catch{return fixed();}
 finally{root.innerHTML=keepHtml;keepStyle===null?root.removeAttribute('style'):root.setAttribute('style',keepStyle);root.className=keepClass;}
}
function printMarkup(){
 const heads=sectionHeads(S.set);
 const name=S.printTitle||'';
 if(S.layout==='drill'&&S.output!=='answers'){
  const starts=planSheets(heads,name),total=starts.length,sheets=[];
  for(let k=0;k<total;k++){const from=starts[k],to=k+1<total?starts[k+1]:S.set.length;
   const body=S.set.slice(from,to).map((item,j)=>{const i=from+j,h=heads[i];let head=h.head;
    if(j===0&&k>0&&!head.includes('d-big'))head=(head.includes('paper-section')?'':h.step)+head+`<div class="d-big"><span class="d-big-no">${h.big}.</span><span>${esc(h.ins)}<small class="d-cont">（つづき）</small></span></div>`;
    return head+paperItem(item,i,h);}).join('');
   sheets.push(`<section class="d-page${pageClass()}">${paperHeader(name,false,{no:k+1,total,from:from+1,to,count:to-from})}<div class="d-page-body">${body}</div>${S.vocab?vocabMarkup(S.set.slice(from,to)):''}</section>`);}
  return sheets.join('')+(S.output!=='questions'?`<section class="${S.output==='both'?'answers-page':''}${pageClass()}">${paperHeader(name,true)}${answersBody(heads)}</section>`:'');
 }
 const questionContent=S.set.map((item,i)=>heads[i].head+paperItem(item,i,heads[i])).join('');return (S.output!=='answers'?`<section>${paperHeader(name)}${S.layout!=='drill'&&S.space==='compact'&&S.set.every(it=>Q.get(it.qid).type==='word_form'&&!Q.get(it.qid).longForm)?compactForms():questionContent}${S.vocab?vocabMarkup(S.set):''}</section>`:'')+(S.output!=='questions'?`<section class="${S.output==='both'?'answers-page':''}">${paperHeader(name,true)}${S.layout==='drill'||S.answerDetail===false?answerList(heads):''}${S.answerDetail==='teacher'?teacherTop(heads):''}${S.answerDetail===false?'':S.set.map((it,i)=>paperAnswer(it,i,heads[i].answerLabel)).join('')}</section>`:'');}
function renderPreview(){
 main.innerHTML=heading('プリントを確認する',`${S.set.length}問。印刷画面で「PDFに保存」も選べます。`,'PRINT WORKBOOK')+`<div class="panel" style="margin-bottom:20px"><div class="print-settings"><label class="form-field">出力<select id="print-output"><option value="both" ${S.output==='both'?'selected':''}>問題と解答解説</option><option value="questions" ${S.output==='questions'?'selected':''}>問題のみ</option><option value="answers" ${S.output==='answers'?'selected':''}>解答解説のみ</option></select></label><label class="form-field">用紙<select id="paper"><option ${S.paper==='A4'?'selected':''}>A4</option><option ${S.paper==='B5'?'selected':''}>B5</option></select></label><label class="form-field">解答欄<select id="spacing"><option value="compact" ${S.space==='compact'?'selected':''}>小テスト用</option><option value="normal" ${S.space==='normal'?'selected':''}>標準</option><option value="wide" ${S.space==='wide'?'selected':''}>広め</option></select></label><label class="form-field vocab-field"><span>単語リスト</span><span class="check-row"><input type="checkbox" id="vocab" ${S.vocab?'checked':''}> 各ページの下に付ける</span></label><button class="btn primary" id="print-now" ${!S.set.length?'disabled':''}>印刷・PDF保存</button></div><div class="actions"><button class="btn small" id="undo-edit" ${!S.editHistory.length?'disabled':''}>直前の編集を取り消す</button><button class="text-btn" id="preview-back">← 条件を変更</button><button class="text-btn" id="preview-practice" ${!S.set.length?'disabled':''}>この問題で画面練習</button></div><p class="note">問題ごとに除外・差し替えができます。試験練習の差し替えは同じ単元内で行い、除外した場合は配分が変わります。1問だけ残して印刷することもできます。解答は別ページになります。「小テスト用」では単語だけの変形問題を表にまとめ、A4・B5とも20問まで1枚に収まるようにします。英文を書く問題は解答欄を確保して改ページします。</p></div><div class="worksheet">${paperHeader(S.printTitle||'')}${S.set.map((item,i)=>`<div class="preview-actions"><span class="note">${i+1} · ${TYPES.get(Q.get(item.qid).type)}</span><div class="pill-row"><button class="btn small" data-replace="${i}">候補を見て差し替え</button><button class="btn small" data-remove="${i}">除外</button></div></div>${S.output==='answers'?paperAnswer(item,i):paperQuestion(item,i)}${S.output==='both'?`<details><summary>解答・解説を見る</summary>${paperAnswer(item,i)}</details>`:''}`).join('')}${!S.set.length?'<p class="empty">問題がありません。条件を変更して問題を選んでください。</p>':''}</div>`;
 $('#undo-edit').onclick=undoEdit;
 $('#print-output').onchange=e=>{S.output=e.target.value;render();};$('#paper').onchange=e=>S.paper=e.target.value;$('#spacing').onchange=e=>{S.space=e.target.value;render();};$('#vocab').onchange=e=>{S.vocab=e.target.checked;render();};
 $('#print-now').onclick=()=>{setPrint(printMarkup());window.print();};
 $('#preview-back').onclick=()=>{S.view=S.returnView||'builder';render();window.scrollTo(0,0);};$('#preview-practice').onclick=()=>startSession(S.set);
 main.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{rememberEdit();const i=Number(b.dataset.remove);S.excluded.add(Q.get(S.set[i].qid).family);S.set.splice(i,1);render();toast('問題を除外し、番号を振り直しました。');});
 main.querySelectorAll('[data-replace]').forEach(b=>b.onclick=()=>openReplacement(Number(b.dataset.replace)));

}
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
function rememberEdit(){S.editHistory.push({items:S.set.map(x=>({...x})),excluded:[...S.excluded]});if(S.editHistory.length>50)S.editHistory.shift();}
function undoEdit(){const last=S.editHistory.pop();if(!last)return;S.set=last.items;S.excluded=new Set(last.excluded);render();toast('直前の編集を取り消しました。');}
function replacementPool(index){
 const list=replacementCandidates(index);if(!S.set.some(it=>it.check))return list;   // 「確かめる」の文が、ほかの段の文と同じ中身にならないようにする
 const mine=!!S.set[index].check,seen=new Set(S.set.filter((it,i)=>i!==index&&(mine||it.check)).map(it=>coreOf(Q.get(it.qid))));return list.filter(q=>!seen.has(coreOf(q)));}
function replacementCandidates(index){const q=Q.get(S.set[index]?.qid);if(!q)return [];const used=new Set(S.set.map(it=>Q.get(it.qid).family));if(S.goal==='stumble'){const focus=S.set[index].focus;return filteredPool().filter(c=>c.type===q.type&&(focus?tagsOf(c).includes(focus):tagsOf(c).some(t=>tagsOf(q).includes(t)))&&!used.has(c.family)&&!S.excluded.has(c.family));}return filteredPool().filter(c=>c.type===q.type&&c.unit===q.unit&&(q.category?c.category===q.category:true)&&c.section===q.section&&!used.has(c.family)&&!S.excluded.has(c.family));}
function openReplacement(index){
 const original=Q.get(S.set[index]?.qid);if(!original)return;
 let offset=0;const seen=new Set(),candidates=shuffle(replacementPool(index),random(S.seed+'replace'+original.id+S.editHistory.length)).filter(q=>{if(seen.has(q.family))return false;seen.add(q.family);return true;});
 if(!candidates.length){toast(S.goal==='stumble'?'同じつまずき・形式で差し替えられる別題材がありません。条件を変更してください。':'今の単元・形式・難易度・問題集で差し替えられる別題材がありません。条件を変更してください。');return;}
 const dialog=document.createElement('dialog');dialog.className='replacement-dialog';dialog.setAttribute('aria-label','差し替える問題を選ぶ');document.body.append(dialog);
 const close=()=>{dialog.close();dialog.remove();};dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
 function draw(){const page=candidates.slice(offset,offset+3);dialog.innerHTML=`<div class="section-heading"><h2>問題${index+1}の差し替え候補</h2><button class="btn small" id="replace-cancel">閉じる</button></div><p class="note">${S.goal==='stumble'?'同じつまずき・形式で、選択中の学年・技能・問題集・難易度を保ちます。':'同じ単元・形式で、選択中の問題集・難易度・学習内容を保ちます。'}現在の問題と、除外した題材は候補に出しません。</p><p class="note">${offset+1}〜${Math.min(offset+3,candidates.length)} / ${candidates.length}候補</p><div class="replacement-candidates">${page.map(q=>{const item=prepare(q);return `<section class="replacement-candidate">${paperQuestion(item,index)}<details><summary>解答・解説を確認</summary>${paperAnswer(item,index)}</details><button class="btn primary" data-use-candidate="${esc(q.id)}">この問題に差し替える</button></section>`;}).join('')}</div><div class="actions"><button class="btn" id="replace-prev" ${offset===0?'disabled':''}>前の候補</button><button class="btn" id="replace-next" ${offset+3>=candidates.length?'disabled':''}>次の候補</button></div>`;
 dialog.querySelector('#replace-cancel').onclick=close;dialog.querySelector('#replace-prev').onclick=()=>{offset-=3;draw();};dialog.querySelector('#replace-next').onclick=()=>{offset+=3;draw();};
 dialog.querySelectorAll('[data-use-candidate]').forEach(b=>b.onclick=()=>{rememberEdit();S.excluded.add(original.family);const {focus,check}=S.set[index];S.set[index]={...prepare(Q.get(b.dataset.useCandidate)),...(focus?{focus}:{}),...(check?{check}:{})};close();render();toast(`問題${index+1}を差し替えました。`);});
 }
 draw();dialog.showModal();
}
const sheetGeom=()=>({w:S.paper==='B5'?156:184,avail:(S.paper==='B5'?229:269)-8-(window.GRAMMAR_APP?20:0)});
function fitSheets(){
 const root=$('#print-root'),pages=[...root.querySelectorAll('.d-page')];if(!pages.length)return;
 const {w,avail}=sheetGeom();   // 総合文法.app（WebKit の印刷）は少し縦に長くなるので余裕を多めに   // 用紙の内側（@page の余白 14mm×13mm を引いた高さ・幅、mm）。少し余裕を残す
 const keep=root.getAttribute('style');root.style.cssText=`display:block;position:absolute;left:-10000px;top:0;width:${w}mm;visibility:hidden`;
 const mm=root.getBoundingClientRect().width/w;
 for(const pg of pages){pg.style.zoom='';pg.style.removeProperty('--d-extra');
  const need=pg.getBoundingClientRect().height/mm;
  const cnt=pg.querySelectorAll('.d-item').length||1;
  if(need>avail&&S.onePage&&pages.length===1){pg.style.setProperty('--d-extra',Math.max(-ONE_TIGHT,(avail-need)/cnt).toFixed(2)+'mm');const again=pg.getBoundingClientRect().height/mm;if(again>avail)pg.style.zoom=(avail/again).toFixed(3);}
  else if(need>avail)pg.style.zoom=(avail/need).toFixed(3);
  else{const n=pg.querySelectorAll('.d-item').length||1;pg.style.setProperty('--d-extra',Math.min(9,(avail-need)/n).toFixed(1)+'mm');}}
 keep===null?root.removeAttribute('style'):root.setAttribute('style',keep);
}
function setPrint(markup){$('#print-root').innerHTML=markup;$('#print-root').className=S.space==='compact'?'compact-print':'';let st=$('#print-size');if(!st){st=document.createElement('style');st.id='print-size';document.head.append(st);}st.textContent=`@page{size:${S.paper==='B5'?'182mm 257mm':'A4'};margin:14mm 13mm;}`;fitSheets();}
function printVerbs(verbs,showDialog=true){setPrint(`<header class="print-heading"><h1>総合文法　不規則動詞3形一覧</h1><p>${verbs.length}語 ／ 原形・過去形・過去分詞をセットで覚えよう</p></header><table class="verb-table"><thead><tr><th>型</th><th>原形</th><th>過去形</th><th>過去分詞</th><th>意味</th></tr></thead><tbody>${verbs.map(v=>`<tr><td>${v.group}</td><td>${v.base}</td><td>${v.past}</td><td>${v.participle.join(' / ')}</td><td>${esc(v.meaning)}${v.note?`<span class="verb-note">${esc(v.note)}</span>`:''}</td></tr>`).join('')}</tbody></table><p class="source-note">提供された重要不規則動詞変化表の64語・分類・別形をもとに整理。</p>`);if(showDialog)window.print();}
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{if(b.dataset.nav==='entrance'){applyGoal('entrance');S.easy=false;S.view='builder';}else{if(S.goal==='entrance')applyGoal('stumble');S.view='home';}render();window.scrollTo(0,0);});
$('.brand').onclick=e=>{e.preventDefault();S.view='home';render();};
applyGoal('stumble');
S.view='home';
render();
loadPresets().then(()=>{if(['builder','home'].includes(S.view))render();});

// WebMCP uses the same configuration and actions as the visible interface.
window.GE={oneSheet,ONE_MIN,coreOf,shapeOf,choiceReasons,sectionHeads,paperItem,S,D,Q,TYPES,SD,STAG,SUNIT,UNIT_TAGS,buildSet,prepare,paperQuestion,paperAnswer,printMarkup,setPrint,startSession,render,applyGoal,replacementPool,title,tagsOf,tagName,searchTargets,tagMatches,resetEdits,questionUnit,toast,availablePool,filteredPool};
const mc=document.modelContext;
if(mc?.registerTool){const lifecycle=new AbortController();window.addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
 const tools=[
  {name:'open_morphology_rules',title:'変形ルールを単元別に確認・印刷',description:'選んだ1単元のルール一覧を表示します。印刷ダイアログは開きません。',inputSchema:{type:'object',properties:{section:{enum:GUIDE.map(g=>g.id)}},additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{const id=input?.section??'plural';if(!GUIDE.some(g=>g.id===id))throw Error('単元が不正です。');applyGoal('forms');S.guideSection=id;S.view='rulesGuide';render();return {section:id,irregularCount:D.verbs.length};}},
  {name:'read_grammar_scope',title:'文法の学習範囲を読む',description:'学年別単元、9形式、7種類の語形変化、現在の選択を読みます。',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>({units:D.units,types:D.types,morphs:MORPHS.map(([id,label])=>({id,label})),rules:RULES,learningTopics:TOPICS,selection:{grade:S.grade,units:S.units,types:S.types,morphs:S.morphs,rules:S.rules,goal:S.goal,shape:S.shape,point:S.point,weights:S.weights,collection:S.collection,level:S.level,entranceKind:S.entranceKind},irregularCount:D.verbs.length})},
  {name:'configure_grammar_practice',title:'文法の練習条件を設定',description:'条件を設定して範囲選択画面に表示します。練習や印刷はまだ開始しません。',inputSchema:{type:'object',properties:{grade:{enum:[1,2,3,'all','forms']},units:{type:'array',items:{type:'string'}},types:{type:'array',items:{enum:D.types.map(t=>t.id)}},morphs:{type:'array',items:{enum:MORPHS.map(m=>m[0])}},rules:{type:'array',items:{enum:RULES.map(r=>r.id)}},goal:{enum:['practice','exam','forms','entrance']},collection:{enum:['all','curated']},level:{enum:['all','basic','standard','entrance']},entranceKind:{enum:['all','conversation','situation','passage']},shape:{enum:['all',...SHAPES]},point:{enum:['all',...TOPICS.filter(t=>!SHAPES.includes(t.id)).map(t=>t.id)]},weights:{type:'object',additionalProperties:{type:'integer',minimum:1,maximum:10}},count:{type:'integer',minimum:1,maximum:100},testNumber:{type:'string',pattern:'^[0-9]{1,8}$'}},required:['grade'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{
   if(!input||![1,2,3,'all','forms'].includes(input.grade))throw Error('学年が不正です。');
   const goal=input.grade==='forms'?'forms':input.goal||(S.goal==='forms'?'practice':S.goal);
   if(goal==='forms'&&input.grade!=='forms')throw Error('変形練習では範囲にformsを指定してください。');
   const units=input.units??(goal==='exam'||goal==='forms'?S.units.filter(id=>input.grade==='all'||input.grade==='forms'||D.units.find(u=>u.id===id)?.grade===input.grade):D.units.filter(u=>u.grade===input.grade).slice(0,1).map(u=>u.id));
   const morphs=input.morphs??S.morphs;
   if(!Array.isArray(units)||units.some(id=>!D.units.some(u=>u.id===id&&(input.grade==='all'||input.grade==='forms'||u.grade===input.grade))))throw Error('単元が学年と一致しません。');
   if(goal==='practice'&&(input.grade==='all'||(input.grade!=='forms'&&units.length!==1)||(input.grade==='forms'&&morphs.length!==1)))throw Error('単元練習では1つの単元・変形を指定してください。');
   if(input.types&&(!Array.isArray(input.types)||input.types.some(t=>!TYPES.has(t))))throw Error('形式が不正です。');
   if(input.morphs&&(!Array.isArray(input.morphs)||input.morphs.some(m=>!MORPHS.some(v=>v[0]===m))))throw Error('変形の種類が不正です。');
   if(input.rules&&(!Array.isArray(input.rules)||input.rules.some(id=>!RULES.some(r=>r.id===id))))throw Error('ルールが不正です。');
   if(input.goal!==undefined&&!['practice','exam','forms','entrance'].includes(input.goal))throw Error('目的が不正です。');
   if(input.shape!==undefined&&!['all',...SHAPES].includes(input.shape))throw Error('文の種類が不正です。');
   if(input.point!==undefined&&!['all',...TOPICS.filter(t=>!SHAPES.includes(t.id)).map(t=>t.id)].includes(input.point))throw Error('学習ポイントが不正です。');
   if(input.weights!==undefined&&(!input.weights||Array.isArray(input.weights)||typeof input.weights!=='object'||Object.entries(input.weights).some(([id,w])=>![...D.units.map(u=>u.id),...MORPHS.map(m=>m[0])].includes(id)||!Number.isInteger(w)||w<1||w>10)))throw Error('出題比率が不正です。');
   if(input.count!==undefined&&(!Number.isInteger(input.count)||input.count<1||input.count>100))throw Error('問題数は1〜100です。');
   if(input.testNumber!==undefined&&!/^[0-9]{1,8}$/.test(input.testNumber))throw Error('テスト番号が不正です。');
   if(input.collection!==undefined&&!['all','curated'].includes(input.collection))throw Error('問題集が不正です。');
   if(input.level!==undefined&&!LEVELS.some(([id])=>id===input.level))throw Error('難易度が不正です。');
   if(input.entranceKind!==undefined&&!['all','conversation','situation','passage'].includes(input.entranceKind))throw Error('場面が不正です。');
   applyGoal(goal);S.collection='all';S.level=input.level||'all';S.entranceKind=input.entranceKind||'all';if(S.grade!==input.grade||S.units.join()!==units.join()){S.shape='all';S.point='all';}S.grade=input.grade;S.units=[...units];if(input.shape!==undefined)S.shape=input.shape;if(input.point!==undefined)S.point=input.point;if(input.weights)S.weights={...S.weights,...input.weights};if(input.types)S.types=[...input.types];S.morphs=[...morphs];if(input.rules)S.rules=[...input.rules];if(input.count)S.count=input.count;if(input.testNumber)S.seed=input.testNumber;S.custom=false;S.view='builder';render();const plan=buildSet();return {available:plan.items.length,requested:S.count,grade:S.grade,issue:plan.issue,allocation:plan.target};}},
  {name:'start_grammar_practice',title:'選択した条件で文法練習を開始',description:'現在の条件で問題を選び、1問目を表示します。成績や履歴は保存しません。',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false},execute:()=>{const result=buildSet();if(!result.items.length)throw Error(result.issue||'対象の問題がありません。');S.set=result.items;S.setTitle=title();startSession(S.set);return {questionCount:S.set.length,firstQuestionType:Q.get(S.set[0].qid).type};}},
  {name:'prepare_grammar_print',title:'文法プリントの確認画面を開く',description:'選択した条件で問題を確定し、印刷前の確認画面を開きます。印刷ダイアログは開きません。',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false},execute:()=>{const p=buildSet();if(!p.items.length)throw Error(p.issue||'対象の問題がありません。');S.set=p.items;resetEdits();S.setTitle=title();S.view='preview';render();return {questionCount:S.set.length,testNumber:S.seed};}}
 ];for(const t of tools){try{Promise.resolve(mc.registerTool(t,{signal:lifecycle.signal})).catch(()=>{});}catch{}}
}
})();
