/* 講師用の解説（2026-12-24、第3回レビュー Phase 3）
   - よくある誤答：4択問題のまちがいの選択肢を、その文に入れて作る。
   - 見るところ・声かけ：つまずきごとの文（content/teacher_notes_*.tsv → web/teacher-notes.js）。
   英文としては正しくても日本語と合わないだけの誤答は、× ではなく △ にして「日本語と合わない」と書く。
   △ は、英文として成り立つ組だけを決めておく（mismatchOnly）。どちらの印でも、この問題の答えとしては誤り。 */
(() => {
 const set = s => new Set(s.split('|'));
 // 同じ場所に入れても英文になる語のなかま（なかまどうしの入れかえは △）
 const GROUPS = [
  'can|will|must|may|should|shall|have to|must not|cannot|can\'t|do not have to|don\'t have to|will not|won\'t|should not|shouldn\'t',
  'my|your|his|her|our|their', 'mine|yours|his|hers|ours|theirs', 'me|you|him|her|us|them', 'i|we|they|you', 'he|she', 'this|that', 'these|those',
  'few|a few', 'little|a little', 'always|usually|often|sometimes|never', 'already|just|never', 'gone|been'].map(set);
 const SUB = set('because|although|though|if|when|while|before|after|until|since'), COORD = set('and|but|or|so');
 const ADV = set('when|where|why|how|what time|how often|how long'), PLACE = set('in|on|at|under|near|behind|above|by|with|without'), FAR = set('under|near|behind|above|without');
 const BE = { am: 'was', is: 'was', was: 'is', are: 'were', were: 'are' };
 const PAST_CUE = /\b(yesterday|last|ago|then|when|while|was|were|did|had|if|wish|wishes)\b/i;
 const NEG = /(n't| not)$/;
 const FEEL = /^(excit|interest|surpris|bor|tir|amaz|disappoint|mov|shock|satisf|pleas)/;
 let forms;
 const verb = w => {   // その語の {もとの形, 種類}
  if (!forms) { forms = new Map(); for (const v of window.GRAMMAR_DATA.verbs || []) { const p = [v.participle].flat(), t = [v.past].flat().flatMap(x => String(x).split(/\s*\/\s*/)); for (const x of p) forms.set(x, { base: v.base, kind: 'pp' }); for (const x of t) forms.set(x, { base: v.base, kind: 'past' }); if (!forms.has(v.base)) forms.set(v.base, { base: v.base, kind: 'base' }); } }
  if (forms.has(w)) return forms.get(w);
  if (/[a-z]ed$/.test(w) && !/^(need|feed)$/.test(w)) return { base: w.replace(/i?ed$/, ''), kind: 'past' };
  if (/ing$/.test(w)) return { base: w.replace(/ing$/, ''), kind: 'ing' };
  return { base: w, kind: /[^s]s$/.test(w) ? 's' : 'base' };
 };
 const KIN = ['am|is|are|was|were', 'do|does|did|don\'t|doesn\'t|didn\'t', 'have|has|had', 'i|my|me|mine', 'he|his|him', 'she|her|hers', 'we|our|us|ours', 'they|their|them|theirs'].map(set), head = w => String(w).toLowerCase().split(' ')[0];
 const near = (a, b) => a.slice(0, 2) === b.slice(0, 2);
 function mismatchOnly(q, wrong) {   // true：英文としては成り立つ（日本語と合わないだけ）
  const a = String(q.target || q.answers[0]).toLowerCase(), b = String(wrong).toLowerCase(), [before, after] = q.prompt.split('(　　　)');
  const ask = /\?/.test(after), cue = PAST_CUE.test(before + ' ' + after), last = (before.trim().split(/\s+/).pop() || '');
  if (a === 'her' && /^\s*[a-z]/i.test(after) && !/^\s*(a|an|the|to|in|at|on|for|with|some|this|that|his|my|and)\b/.test(after)) return /^(my|your|his|our|their)$/.test(b);   // her book
  if (GROUPS.some(g => g.has(a) && g.has(b))) return true;
  if (a === 'the' && b === 'a' || a === 'a' && b === 'the') return !/^\s*(\w+est|most|same|only|first|last)\b/.test(after) && !(b === 'a' && /^\s*[aeiou]/i.test(after)) && !/(what|play|plays|played|playing) $/i.test(before);
  if (SUB.has(a) && SUB.has(b)) return a !== 'since';
  if (SUB.has(a) && COORD.has(b) || COORD.has(a) && SUB.has(b)) return before.trim() !== '' && !ask;
  if (COORD.has(a) && COORD.has(b)) return before.includes(',') && !ask;
  if (ADV.has(a) && ADV.has(b)) return ask && !before.trim() || /\b(know|tell|ask|asked|wonder|remember|sure)\b/i.test(before);
  if (/^(which|what|whose)$/.test(a) && /^(which|what|whose)$/.test(b)) return ask && !before.trim() && !/^\s*(is|are|do|does|did|an?)\b/.test(after);
  if (/known $/.test(before) && /^(to|for|as|by)$/.test(a) && /^(to|for|as|by)$/.test(b)) return true;
  if (PLACE.has(a) && PLACE.has(b)) return (FAR.has(a) || FAR.has(b)) && !/(ed|ing|good|arrive|look|wait|made|known|bus|train) $/.test(before);
  if (BE[a] === b || a === 'am' && b === 'was' || a === 'was' && b === 'am') return !cue;
  if (/^(do|does)$/.test(a) && b === 'did') return true;
  if (a === 'did' && /^(do|does)$/.test(b)) return false;
  if (NEG.test(a) !== NEG.test(b) && (a.replace(NEG, '') === b.replace(NEG, '') || /^can(not)?$/.test(a) && /^can(not)?$/.test(b))) return !/\b(any|yet)\b/.test(after);   // 肯定と否定だけのちがい
  if (b !== a.replace(/^to /, '') && a !== b.replace(/^to /, '') && /^to /.test(a) && /ing\b/.test(b) || a !== b.replace(/^to /, '') && /ing\b/.test(a) && /^to /.test(b)) return /\b(stop|stopped|remember|remembers|remembered|forget|forgot|try|tried) $/i.test(before);
  if (a.includes(' ') || b.includes(' ')) return false;
  if (FEEL.test(a) && near(a, b) && /(ing|ed)$/.test(a) && /(ing|ed)$/.test(b)) return true;   // exciting と excited
  const x = verb(a), y = verb(b), simple = /^[A-Za-z' ]*$/.test(before) && before.trim().split(/\s+/).length <= 3 && !/\b(is|are|was|were|am|be|been|have|has|had|to|can|will|must|may|should|could|would|did|does|do|let's|not|please|don't|doesn't|didn't)\b/i.test(before) && before.trim() !== '' && !FEEL.test(a);
  if ((x.base === y.base || near(x.base, y.base)) && simple && !cue) {   // 主語のすぐ後ろの動詞で、時制だけがちがう
   if (/^(base|s)$/.test(x.kind) && y.kind === 'past') return true;
   if (x.kind === 'past' && y.kind === 's') return !/^(i|you|we|they)$/i.test(last) && !/s$/.test(last);
   if (x.kind === 'past' && y.kind === 'base') return /^(i|you|we|they)$/i.test(last);
  }
  return false;
 }

 let family;
 const source = q => {   // 誤答のもとになる4択問題（同じ題材で、同じ文のもの）
  if (q.type === 'composition') return null;
  if (q.type === 'choice_inline' || q.type === 'word_form') return q.choices?.length && q.prompt?.includes('(　　　)') ? q : null;
  if (!family) family = new Map(window.GRAMMAR_DATA.questions.filter(x => x.type === 'choice_inline').map(x => [x.family, x]));
  const s = family.get(q.family);
  if (q.type === 'rewrite') return s && s.en === q.answers[0] ? s : null;   // 答えが4択と同じ文の書きかえ
  return s && s.en === (q.en || s.en) ? s : null;
 };
 const sentences = s => String(s || '').split(/(?<=。)/).map(x => x.trim()).filter(Boolean);
 // 誤答例：[{before, word, after, kind:'×'|'△', why}]（多くて max 個。理由がちがうものを先に選ぶ）
 function wrongExamples(q, max = 2) {
  const s = source(q); if (!s) return [];
  const right = new Set([...s.answers, s.target].map(x => String(x).toLowerCase())), said = new Set(sentences(s.explanation)), [before, after] = s.prompt.split('(　　　)');
  const all = s.choices.filter(w => !right.has(w.toLowerCase())).map(word => ({ before, word, after, kind: mismatchOnly(s, word) ? '△' : '×', why: sentences(s.choiceNotes?.[word]).find(x => !said.has(x)) || '' }));
  if (q.type === 'rewrite') { const same = x => x.toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim(), ok = new Set([q.en, ...q.answers].map(same)); for (let i = all.length - 1; i >= 0; i--) if (all[i].kind === '△' || /日本語/.test(all[i].why) || ok.has(same(before + all[i].word + after))) all.splice(i, 1); }   // 日本語のない問題なので、文法のまちがいだけ
  const like = w => w.kind === '△' || near(w.word.toLowerCase(), String(s.target).toLowerCase()) || KIN.some(g => g.has(head(w.word)) && g.has(head(s.target)));   // 形の近いまちがいを先に
  all.sort((x, y) => like(y) - like(x));
  const seen = new Set(), first = [], rest = [];
  for (const w of all) { const k = w.kind + w.why.replace(/「[^」]*」/g, ''); if (seen.has(k)) rest.push(w); else { seen.add(k); first.push(w); } }
  return [...first, ...rest].slice(0, max);
 }
 const LEX = { 'VERB-04': /\btalk/i, 'VERB-05': /\b(listen|hear)/i, 'VERB-06': /\b(look|watch|see)/i, 'VERB-07': /\b(arriv|got|get|reach)/i, 'VERB-08': /\bwait/i };
 // その問題で見るつまずき：つまずきから作ったときはそれ。そうでないときは、いちばん中身の決まったもの（MIX・語順のまとめは後）
 function noteTag(q, item, tags) {
  const N = window.TEACHER_NOTES || {}, text = [q.en, q.prompt, ...(q.answers || [])].join(' '), list = tags.filter(t => N[t] && (!LEX[t] || LEX[t].test(text)));   // 特定の語のつまずきは、その語が文にあるときだけ
  if (item?.focus && list.includes(item.focus)) return item.focus;
  return list.find(t => !/^(MIX|ORDER)-/.test(t)) || list[0] || null;
 }
 window.TEACHER = { LEX, wrongExamples, noteTag, mismatchOnly, note: t => (window.TEACHER_NOTES || {})[t] || null };
})();
