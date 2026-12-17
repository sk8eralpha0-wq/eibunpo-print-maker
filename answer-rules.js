/* Shared comparison rules. Ambiguous contractions are expanded only for choice de-duplication. */
(() => {
 const negatives={"can't":"cannot","won't":"will not","shan't":"shall not","don't":"do not","doesn't":"does not","didn't":"did not","isn't":"is not","aren't":"are not","wasn't":"was not","weren't":"were not","couldn't":"could not","wouldn't":"would not","shouldn't":"should not","mustn't":"must not","haven't":"have not","hasn't":"has not","hadn't":"had not","needn't":"need not","i'm":"i am"};
 const strict=s=>String(s??'').normalize('NFKC').replace(/[’‘]/g,"'").toLowerCase().replace(/[.?!。？！]+$/g,'').replace(/\s+/g,' ').trim();
 const normal=s=>{
  s=strict(s).replace(/\b(?:can't|won't|shan't|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|couldn't|wouldn't|shouldn't|mustn't|haven't|hasn't|hadn't|needn't|i'm)\b/g,x=>negatives[x]);
  return s.replace(/\b(you|we|they)'re\b/g,'$1 are').replace(/\b(i|you|we|they)'ve\b/g,'$1 have').replace(/\b(i|you|he|she|it|we|they|there|that)'ll\b/g,'$1 will').replace(/\bcan not\b/g,'cannot').replace(/,/g,' ').replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ').trim();
 };
 const keys=s=>{let values=[normal(s)];for(const [suffix,alts] of [["'s",[' is',' has']],["'d",[' would',' had']]])values=values.flatMap(v=>v.includes(suffix)?alts.map(a=>v.replaceAll(suffix,a)):[v]);return new Set(values);};
 const overlap=(a,b)=>[...keys(a)].some(k=>keys(b).has(k));
 window.GRAMMAR_ANSWER_RULES={strict,normal,keys,overlap};
})();
