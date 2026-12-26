// 採点でまちがえた問題から、超基礎の冊子の「どの技能・何回目」をやり直すかを決める（2026-12-26）
// 単元ごとに「つまずき → 技能の番号」。* が付いたものは文の形が決まらないつまずきなので、否定文・疑問文なら、その技能を先に見る
(() => {
'use strict';
const T = {
  'g1-u01': 'BE-01:5* BE-02:4 BE-03:13 BE-04:18',
  'g1-u02': 'BE-01:3* BE-02:3 BE-03:8 BE-04:11 PRO-11:1 WH-01:13 WH-02:13',
  'g1-u03': 'BE-01:3* BE-02:4 BE-03:7 BE-04:10 BE-05:16 PRO-01:1 PRO-02:14 PRO-05:4 WH-01:15 WH-02:15',
  'g1-u04': 'GV-01:4* GV-02:3 GV-03:10 GV-04:13 GV-05:5 ORDER-01:3 ORDER-02:13 DET-01:4*',
  'g1-u05': 'ART-01:1 ART-02:1 ART-03:1 ART-04:11 ART-05:11 ART-06:11 ART-07:11 ART-08:11 ART-09:4 NOUN-01:1 NOUN-02:3 NOUN-03:3 NOUN-04:3 NOUN-05:3 NOUN-06:1 DET-01:13 DET-03:11 DET-04:11 DET-05:12 DET-06:12 BE-01:7 PRO-11:8 PRO-02:8',
  'g1-u06': '3S-01:1 3S-02:3 3S-03:4 3S-04:4 3S-05:4 3S-06:8 3S-07:9 3S-08:12 3S-09:12 3S-10:3* 3S-11:8* GV-01:3* GV-02:5 ORDER-01:5 ORDER-02:12',
  'g1-u07': 'POS-01:4 POS-02:9 POS-03:8 POS-04:4 POS-05:9 POS-06:8 ORDER-03:8 ORDER-05:12 ORDER-06:8 PAT-01:3',
  'g1-u08': 'PREP-01:1 PREP-03:8 PREP-08:7 PREP-09:6 PREP-10:1 PREP-11:8 PREP-12:1 CONJ-01:12 CONJ-06:11',
  'g1-u09': 'PRO-01:3 PRO-02:7 PRO-03:4 PRO-09:7 PRO-10:7',
  'g1-u10': 'WH-01:1 WH-02:4 WH-03:9 WH-04:10 WH-05:10 PRO-10:9 ORDER-02:4',
  'g1-u11': 'IMP-01:3 IMP-02:8 IMP-06:12',
  'g1-u12': 'AUX-01:3 AUX-02:1 AUX-04:10* AUX-11:7 AUX-12:10 DET-02:14',
  'g1-u13': 'PROG-01:4* PROG-02:3 PROG-03:1 PROG-04:16 PROG-05:16 ORDER-01:5 3S-02:1',
  'g1-u14': 'PAST-01:4* PAST-02:3 PAST-03:5 PAST-04:10 PAST-05:13 PAST-07:13',
  'g1-u15': 'PAST-06:3*',
  'g1-u16': 'PPROG-01:4* PPROG-02:16 PROG-02:3',
  'g1-u17': 'THERE-01:3* THERE-02:1 DET-01:8',
  'g2-u05': 'FUT-01:3* FUT-02:3 FUT-03:10 AUX-04:11 CONJ-05:10',
  'g2-u06': 'AUX-01:3 AUX-02:1 AUX-03:8 AUX-07:8 AUX-08:8 AUX-09:8 AUX-10:12 AUX-11:4 3S-05:8',
  'g2-u07': 'PAT-01:1 PAT-02:3 PAT-03:3 PAT-04:7 PAT-05:7 PAT-06:11 PAT-07:13 PAT-08:13 PAT-09:12 PAT-10:13 PRO-01:8 PREP-03:11 VERB-03:7 VERB-10:7',
  'g2-u08': 'INF-01:3 INF-02:4 INF-03:9 INF-04:12 INF-05:4 INF-09:9',
  'g2-u09': 'GER-01:4 GER-02:10 GER-03:11 GER-04:11 GER-05:11 GER-06:4 INF-10:7 INF-11:10 INF-12:10',
  'g2-u10': 'CONJ-01:10 CONJ-02:3 CONJ-03:13 CONJ-04:7 CONJ-05:7 CONJ-08:3',
  'g2-u11': 'COMP-01:3 COMP-02:7 COMP-03:4 COMP-04:7 COMP-06:3 COMP-07:7 COMP-09:4 COMP-10:11',
  'g2-u12': 'COMP-01:8 COMP-02:8 COMP-03:9 COMP-04:10 COMP-05:3 COMP-06:7 COMP-07:8 COMP-08:4 COMP-09:4 COMP-10:9 POS-05:7',
  'g2-u13': 'PASS-01:4* PASS-02:7* PASS-03:3 PASS-04:8 PASS-05:4 PASS-06:4 PASS-07:4 PASS-08:4 PASS-09:4 PHR-02:8 PHR-04:8',
  'g2-u14': 'PERF-01:4 PERF-02:4 PERF-03:3 PERF-04:8 PERF-05:5 PERF-06:5 PREP-02:5 PERF-07:12 PERF-08:5 PERF-09:1 PERF-10:12 PERFP-01:16',
  'g3-u03': 'INF-02:1 INF-04:1 INF-06:8 INF-08:3 INF-09:12 CONST-05:4 CONST-06:4',
  'g3-u04': 'CONJ-01:5 CONJ-03:8 CONJ-07:4 PREP-05:3 CONST-03:11',
  'g3-u05': 'IQ-01:3 IQ-02:4 IQ-03:5 IQ-04:5 WH-08:9 WH-09:9 3S-08:4 3S-09:4',
  'g3-u06': 'INF-01:3 INF-05:3 INF-06:7 INF-07:12 CONST-01:12 VERB-09:4 PAT-07:9 PAT-08:9',
  'g3-u07': 'PART-01:8 PART-02:3 REL-05:11',
  'g3-u08': 'REL-01:1 REL-02:5 REL-03:10 REL-04:6 REL-05:10 REL-06:9 REL-07:10 PHR-03:10 ORDER-04:9',
  'g3-u09': 'SUBJ-01:4 SUBJ-02:6 SUBJ-03:9 SUBJ-04:3 SUBJ-05:5 SUBJ-06:4',
};
Object.assign(T, { 'g2-u01': T['g1-u14'], 'g2-u02': T['g1-u15'], 'g2-u03': T['g1-u16'], 'g2-u04': T['g1-u17'], 'g3-u01': T['g2-u14'], 'g3-u02': T['g2-u13'] });   // 同じ冊子を使う単元
const map = {}; for (const [u, s] of Object.entries(T)) map[u] = Object.fromEntries(s.split(' ').map(x => { const [t, n] = x.split(':'); return [t, { n: parseInt(n), any: n.endsWith('*') }]; }));
const NOT = /not|否定|ません|don’t/, ASK = /疑問文を作る|最初に(置|出)|で始め|前に出し|疑問文$|とたずね|否定文・疑問文/;
// その問題の技能。冊子で教えていない内容なら null（冊子全体を開く）
function skillOf(unit, tag, q) {
  const d = window.LESSON.deep.data[unit]; if (!d) return null;
  const x = map[unit]?.[tag], en = String(q?.en || ''), form = re => Number(Object.keys(d.skills).find(k => Number(k) > 2 && re.test(d.skills[k]))) || 0;
  if (!x) return null;
  if (unit === 'g1-u01' && tag === 'BE-01' && /^you\b/i.test(en) && !/\bnot\b|n't|\?/.test(en)) return 6;
  if (unit === 'g1-u08' && tag === 'PREP-01' && /\b(at|in|on) (\w+ o'clock|noon|night|\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|the (morning|afternoon|evening)|\w+day|january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|winter)/i.test(en)) return 6;
  if (unit === 'g1-u09' && tag === 'PRO-02' && /\b(mine|yours|hers|ours|theirs)\b|\bhis[.?]/i.test(en)) return 11;
  if (unit === 'g2-u05' && /\b(will|won't)\b|'ll\b/i.test(en) && tag !== 'FUT-02') return /\?|not\b|won't/.test(en) ? 11 : 10;
  if (!x.any) return x.n;
  const asks = /\?/.test(en), nots = /\bnot\b|n't\b|cannot/i.test(en);
  if (asks || nots) { const n = form(asks ? ASK : NOT); if (n) return n; }
  return x.n;
}
// まちがえた問題の一覧（[{unit, tag, q}]）→ その単元でやり直す回（まちがいの多い順。同じ数なら前の回から）
const memo = new Map();
function plan(unit) { if (!memo.has(unit)) memo.set(unit, window.LESSON.deep.markup(unit, 1, 'guide').book); return memo.get(unit); }
function stepsFor(unit, list) {
  const b = plan(unit), c = new Map(); let none = 0;
  for (const x of list) { const n = skillOf(unit, x.tag, x.q), page = n && b.at[n], i = page ? b.steps.findIndex(s => page >= s.from && page <= s.to) : -1; if (i < 0) { none++; continue; } const o = c.get(i) || { step: i + 1, n: 0, skills: new Set(), from: b.steps[i].from, to: b.steps[i].to }; o.n++; o.skills.add(b.skills[n]); c.set(i, o); }
  return { steps: [...c.values()].sort((a, z) => z.n - a.n || a.step - z.step).map(x => ({ ...x, skills: [...x.skills] })), none };
}
window.LESSON.skill = { map, skillOf, stepsFor };
})();
