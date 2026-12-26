// 総合文法（デスクトップ版）の画面：左＝作り方、中央＝選ぶ、右＝出来上がるプリント。
// 問題の選び方・印刷のレイアウト・画面練習は app.js（Ver.2）の仕組みをそのまま使う（window.GE）。
(() => {
'use strict';
const GE = window.GE, D = GE.D, Q = GE.Q;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#studio');
const PUBLIC = !!window.PUBLIC_SITE;
try { const l = localStorage.getItem('grammar-print-layout'); if (l === 'drill' || l === 'card') GE.S.layout = l; } catch { /* 保存できないブラウザ */ }   // 公開ページ（GitHub Pages）で開いているとき
const COUNTS = [10, 20, 30, 50], CHECK_COUNTS = [[0, '付けない'], [5, '5問'], [10, '10問']], STEP_COUNTS = [3, 5, 8, 10, 15];   // STEP_COUNTS：ステップアップの1段の問題数
const GRADES = [['all', '全学年'], [1, '中1'], [2, '中2'], [3, '中3']];
// 作成目的のプリセット（2026-12-18）：形式と出題順をまとめて決める。決めたあとで1つずつ変えてもよい
const PURPOSES = [
  ['basic', '基礎の定着', ['choice_inline', 'fill_blank', 'reorder'], 'step', '選んで・埋めて・並べる。やさしい形式から'],
  ['weak', '苦手克服', ['choice_inline', 'fill_blank', 'rewrite', 'reorder'], 'stepSame', '同じ文で段階を追ってくり返す'],
  ['test', '定期テスト対策', ['choice_inline', 'fill_blank', 'en_to_ja', 'rewrite', 'reorder', 'ja_to_en'], 'format', 'いろいろな形式で確かめる'],
  ['entrance', '高校入試対策', ['rewrite', 'reorder_extra', 'reorder_missing', 'ja_to_en', 'composition'], 'format', '書きかえ・並べかえ・英作文を中心に'],
  ['writing', '英作文特訓', ['reorder', 'reorder_missing', 'ja_to_en', 'composition'], 'step', '語順から自分で書く英文へ'],
];
const STUMBLE_TYPES = D.types.filter(t => t.id !== 'word_form').map(t => t.id);
const UNIT_TYPES = ['choice_inline', 'fill_blank', 'reorder', 'rewrite'];
const unitById = id => D.units.find(u => u.id === id);
const unitLabel = u => `中${u.grade}・${u.title}`;

const st = {
  view: 'lesson',             // はじめの画面は解説（2026-12-26）。lesson（単元の解説・基本練習） | range（単元・テスト範囲） | stumble | mark | presets | history | review
  pane: 'pick',               // 真ん中の列：pick（内容を選ぶ）| paper（プリントを見る）
  grade: 'all', stumbles: [], query: '', browse: 'grammar',
  topics: [], topicMix: false, topicQuery: '', openTopics: new Set(),   // 文法から選ぶ：選んだ小分け（'4.2'）、あとで習う文法も混ぜるか、探す言葉、開いている単元
  rangeGrade: 1, range: [],   // 単元を1つ選べば単元練習、いくつか選べば範囲のテスト（2026-12-18 に「単元から」と「範囲から」を1つにした）
  count: 20, types: null, collection: null, order: null, seed: '100001',
  stepCount: 10,              // ステップアップの1段の問題数（2026-12-23）
  stepCheck: 0,               // ステップアップの最後に付ける「確かめる」（はじめて出る文）の問題数。0なら付けない（2026-12-23）
  printTitle: '',             // プリントの題名（先生が入れる。空欄なら題名なし。候補はボタンで入れる）
  titleAuto: false,           // 候補のボタンで入れた題名か。範囲を変えたら題名も合わせる（手で入れた題名は変えない。2026-12-23）
  titleFor: '',               // 手で題名を入れたときの範囲。範囲が変わったら「替える」を出す
  openGroups: new Set(),      // つまずき一覧で開いている文法のまとまり（2026-12-18：まとまりごとに折りたたむ）
  modeCfg: {},                // 作り方（つまずき・単元）ごとに覚えておく問題数・形式・出題順
  typeCounts: null,           // 形式ごとの問題数 {形式ID: 問題数}。null なら全体の問題数（10・20・30・50問）で選ぶ
  level: 'all',               // 難易度 all・basic（基本）・standard（標準）。作り方ごとに覚える
  weights: {},                // つまずき・単元ごとの出題の重み {ID: 0.5|1|2|3}（単元は 2026-12-26 から）
  wordMax: 0,                 // 単語のやさしさ 0（すべて）・1（小学校の語）・2（中1まで）・3（中2まで）。作り方ごとに覚える
  blanks: 0,                  // 穴埋めの語数 0（すべて）・1（1語）・2（2語）。作り方ごとに覚える（2026-12-25）
  mark: true,                 // 採点用QRを付ける（2026-12-25）
  gradeMax: 0,                // 採点から作った対策プリント：この学年までの問題だけ（0なら全学年）
  scope: '',                  // つまずきから：出題する単元 ''（すべて）・'only:…'（採点したプリントと同じ単元）・'upto:…'（その単元まで）
  shared: { wordMax: 0, level: 'all' },   // 先生が選んだ単語のやさしさ・難易度。作り方を切りかえても同じにする（2026-12-26）
  lesson: '', lessonGrade: 1,   // はじめて習う生徒向けの冊子：選んでいる単元と学年
  mk: null,                   // 採点中のプリント {items, layout, order, set, lost, label, wrong:Set, off:Set, per}
  words: false,               // 単語リストを別の紙に付ける
  textSize: 'normal', answerSpace: 'normal',   // 印刷の文字の大きさ・解答欄の広さ
  items: [], plan: null, title: '', undo: [], paper: 'A4', output: 'both',
  avoid: null,                // {label, families:Set} 前回と違う問題で
  avoidRecent: 0,             // この範囲の最近のプリント何回分に出た問題を除くか（0なら除かない。2026-12-24）
  fitOne: false,              // 問題を1枚に収める（ドリルの形だけ。2026-12-24）
  sets: 1,                    // 同じ条件で、問題のちがうプリントを何種類作るか（2026-12-24）
  variants: null, vi: 0,      // 2種類以上のときの [{items, plan, undo}] と、いま見ている番号
  perQ: 60,                   // 解く時間の目安に使う、1問あたりの秒（このブラウザに覚える）
  find: '', findOpen: false,  // 生徒の英文から探す（画面を閉じると消える。どこにも残さない）
  setOpen: {},                // 右の設定で開いているまとまり {detail, print}（このブラウザに覚える）
  resetUndo: null,            // 「最初に戻す」を取り消すための、戻す前の設定
  fixed: false,               // 記録から開いたプリント（条件を変えるまで作り直さない）
  presets: [], history: [], api: false, advanced: false,
  reviews: {},                // 題材ID → {status:'ok'|'fix'|'', comment, updatedAt}（このMacに保存）
  rv: { scope: 'added', tag: '', status: 'todo', query: '', limit: 100, cur: null, phoneOpen: false },
  phone: null,                // スマホでチェック {on, running, url, error}
};
try { const v = Number(localStorage.getItem('grammar-print-per-q')); if ([30, 60, 90, 120].includes(v)) st.perQ = v; } catch { /* 1分のまま */ }
try { st.setOpen = JSON.parse(localStorage.getItem('grammar-print-open')) || {}; } catch { /* 覚えていなければ、たたんだまま */ }
const isStepOrder = () => st.order === 'step' || st.order === 'stepSame';
const customOn = () => !!st.typeCounts && !isStepOrder();
const typeCount = t => st.typeCounts?.[t] ?? 5;
const customTotal = () => typesFor(st.view).reduce((n, t) => n + typeCount(t), 0);
function startCustom() {   // 今の問題数を、選んでいる形式に均等に分けて始める
  const ts = typesFor(st.view), base = Math.floor(st.count / ts.length), rest = st.count % ts.length;
  st.typeCounts = Object.fromEntries(ts.map((t, i) => [t, base + (i < rest ? 1 : 0)]));
}
const hasSide = () => isMake() || st.view === 'review';
const isMake = () => ['stumble', 'range', 'topic'].includes(st.view);
const typesFor = mode => st.types || (mode === 'stumble' ? STUMBLE_TYPES : UNIT_TYPES);
const collectionFor = () => 'all';   // 2026-12-17：問題集はいつも全収録（厳選セットはなくした）
const hasSelection = () => st.view === 'stumble' ? st.stumbles.length > 0 : st.view === 'topic' ? st.topics.length > 0 : st.view === 'range' ? st.range.length > 0 : false;

// ---------- engine bridge
function applyToEngine() {
  const S = GE.S, mode = st.view;
  S.topicMode = mode === 'topic'; S.topicMix = st.topicMix;
  if (mode === 'topic') {
    GE.applyGoal('stumble');
    const ids = topicScopes(); for (const t of ids) S.weights[t] = 1;
    Object.assign(S, { stumbles: ids, stumbleGrade: 'all', stumbleUnit: 'all', axes: [], level: st.level || 'all', wordMax: st.wordMax, blanks: st.blanks });
  } else if (mode === 'stumble') {
    GE.applyGoal('stumble');
    Object.assign(S, { stumbles: [...st.stumbles], stumbleGrade: st.grade, stumbleUnit: 'all', axes: [], level: st.level || 'all', wordMax: st.wordMax, blanks: st.blanks });
    for (const t of st.stumbles) S.weights[t] = st.weights[t] || 1;
  } else if (st.range.length === 1) {   // 1単元：単元練習
    GE.applyGoal('practice');
    const u = unitById(st.range[0]);
    Object.assign(S, { units: [u.id], grade: u.grade, shape: 'all', point: 'all', level: st.level || 'all', wordMax: st.wordMax, blanks: st.blanks });
  } else {                               // 2単元以上：範囲のテスト（単元を混ぜる。割合は st.weights、決めなければ同じ）
    GE.applyGoal('exam');
    const gs = new Set(st.range.map(id => unitById(id).grade));
    Object.assign(S, { units: [...st.range], grade: gs.size === 1 ? [...gs][0] : 'all', level: st.level || 'all', wordMax: st.wordMax, blanks: st.blanks });
    for (const id of st.range) S.weights[id] = st.weights[id] || 1;
  }
  S.types = [...typesFor(mode)]; S.gradeMax = mode === 'stumble' ? st.gradeMax : 0; S.scope = mode === 'stumble' ? st.scope : '';
  S.collection = collectionFor(mode);
  S.order = st.order || 'format';   // 2026-12-17：どの画面も既定は形式ごと
  S.count = st.count; S.stepCount = st.stepCount; S.stepCheck = st.stepCheck; S.seed = st.seed;
  S.custom = customOn();
  if (S.custom) S.counts = Object.fromEntries(D.types.map(t => [t.id, S.types.includes(t.id) ? typeCount(t.id) : 0]));
  S.avoidFamilies = avoidSet();
  S.quizMode = 'practice';
}
// ---- 前に出した問題を除く（2026-12-24）：今の範囲の問題を含む、最近のプリントを記録からさがす
const inSelection = q => st.view === 'topic' ? topicHit(q) : st.view === 'stumble' ? (st.grade === 'all' || q.grade === st.grade) && GE.scopeOk(q, st.scope) && GE.tagsOf(q).some(t => st.stumbles.includes(t)) : st.range.includes(q.unit);
const recentPrints = () => st.avoidRecent && hasSelection() ? st.history.filter(h => h.qids.some(id => { const q = Q.get(id); return q && inSelection(q); })).slice(0, st.avoidRecent) : [];
let sameEn = null;
const enKey = q => String(q.en || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function avoidSet(extra = []) {   // 出した題材と、題材の番号はちがっても英文が同じもの
  const out = new Set(st.avoid ? st.avoid.families : []), prints = recentPrints();
  for (const h of prints) for (const id of h.qids) { const q = Q.get(id); if (q) out.add(q.family); }
  for (const id of extra) { const q = Q.get(id); if (q) out.add(q.family); }   // extra：いっしょに作るほかの種類の問題
  if (!out.size) return null;
  if (!sameEn) { sameEn = new Map(); for (const q of D.questions) { const k = enKey(q); if (!k) continue; if (!sameEn.has(k)) sameEn.set(k, new Set()); sameEn.get(k).add(q.family); } }
  const ids = [...extra, ...(st.avoid?.qids || []), ...prints.flatMap(h => h.qids)];
  for (const id of ids) { const q = Q.get(id), k = q && enKey(q); if (k) for (const f of sameEn.get(k)) out.add(f); }
  return out;
}
function makeTitle() {
  if (st.view === 'topic') { const n = topicNames(); return `文法：${n.slice(0, 3).join('／')}${n.length > 3 ? ` ほか${n.length - 3}` : ''}`; }
  if (st.view === 'stumble') return GE.title();
  if (st.range.length === 1) return `単元練習：${unitLabel(unitById(st.range[0]))}`;
  const names = st.range.map(id => unitById(id).title);
  return `テスト：${names.slice(0, 3).join('／')}${names.length > 3 ? ` ほか${names.length - 3}単元` : ''}`;
}
// ---- 1枚に収める：行間と文字を少し詰めて、それでも入らなければ問題数を減らす。減らすときは作り直すので、形式やつまずきの割合は保たれる
const fitting = () => st.fitOne && GE.S.layout === 'drill';
function fitsOne(items) {
  if (!items.length) return true;
  Object.assign(GE.S, { set: items, paper: sheetPaper(), textSize: st.textSize, answerSpace: st.answerSpace, printTitle: st.printTitle.trim() });
  return GE.oneSheet() >= GE.oneMin();
}
function buildFitted() {
  const S = GE.S, step = isStepOrder(), full = { count: S.count, stepCount: S.stepCount, stepCheck: S.stepCheck, counts: { ...S.counts } }, max = step ? S.stepCount : S.custom ? customTotal() : S.count;
  const at = k => {   // k：1段の問題数、または全体の問題数
    if (step) { S.stepCount = k; S.stepCheck = full.stepCheck && k < max ? Math.max(1, Math.round(full.stepCheck * k / max)) : full.stepCheck; }
    else if (S.custom) {   // 形式ごとの問題数を、同じ割合で減らす（端数は大きい形式から）
      const e = Object.entries(full.counts).map(([t, c]) => ({ t, x: c * k / max })), n = Object.fromEntries(e.map(o => [o.t, Math.floor(o.x)]));
      let rest = k - Object.values(n).reduce((a, b) => a + b, 0); for (const o of e.sort((a, b) => b.x % 1 - a.x % 1)) if (rest > 0 && o.x % 1) { n[o.t]++; rest--; }
      S.counts = n;
    } else S.count = k;
    const plan = GE.buildSet(), ok = fitsOne(plan.items); return { k, plan, ok, stepCheck: S.stepCheck };
  };
  let r = at(max); if (r.ok || max <= 1) return done(r);
  let k = Math.max(1, Math.min(max - 1, Math.round(max * 12 / Math.max(12, r.plan.items.length)))); r = at(k);   // 1枚はだいたい12問。そこから前後にさがす
  if (r.ok) { while (k + 1 < max) { const up = at(k + 1); if (!up.ok) break; r = up; k++; } } else while (!r.ok && k > 1) r = at(--k);
  return done(r);
  function done(x) { x.plan.fit = { ok: x.ok, cut: x.k < max, from: full, stepCount: step ? x.k : null, stepCheck: x.stepCheck }; return x.plan; }
}
function rebuild() {
  st.fixed = false; st.undo = [];
  if (st.titleAuto && isMake()) st.printTitle = hasSelection() ? suggestTitle() : '';
  if (!isMake() || !hasSelection()) { st.variants = null; st.items = []; st.plan = null; st.title = ''; renderPreview(); return; }
  if (!typesFor(st.view).length) { st.variants = null; st.items = []; st.plan = { items: [], requested: st.count, issue: '問題形式を1つ以上選んでください。' }; st.title = makeTitle(); renderPreview(); return; }
  applyToEngine();
  GE.resetEdits();
  const build = () => { applyToEngine(); GE.S.avoidFamilies = avoidSet((st.variants || []).flatMap(v => v.items.map(it => it.qid))); return fitting() ? buildFitted() : GE.buildSet(); };
  st.variants = null; st.vi = 0; st.setsShort = false;
  st.plan = build(); st.items = st.plan.items;
  if (st.sets > 1 && st.items.length) {
    const first = st.items.length; st.variants = [{ items: st.items, plan: st.plan, undo: [] }];
    while (st.variants.length < st.sets) { const p = build(); if (!p.items.length || p.items.length < first && p.items.length < p.requested) { st.setsShort = true; break; } st.variants.push({ items: p.items, plan: p, undo: [] }); }
    if (st.variants.length < 2) st.variants = null;
  }
  st.title = makeTitle();
  renderPreview();
}

// ---------- counts for the lists
// 選んだ範囲で出せる題材の数（形式ごと・難易度ごと）。0 の形式と難易度は、選ぶ前に「なし」と分かるようにする（2026-12-24）
let availCache = { key: '', by: null };
function avail() {
  if (!hasSelection()) return null;
  const avoid = avoidSet(), key = [st.blanks, st.scope, selectionKey(), st.view === 'stumble' ? st.grade : '', avoid ? [...avoid].join() : '', [...(GE.S.blockFamilies || [])].join()].join('|');
  if (availCache.key === key) return availCache.by;
  const by = {};   // 形式 → 単語のやさしさ → 難易度 → 題材
  for (const q of D.questions) {
    if (q.section === 'entrance' || !inSelection(q) || (st.view === 'range' && q.beyond) || !GE.blanksOk(q, st.blanks) || avoid?.has(q.family) || GE.S.blockFamilies?.has(q.family)) continue;
    const t = by[q.type] ||= [0, 1, 2, 3].map(() => ({ all: new Set(), basic: new Set(), standard: new Set() })), g = GE.wordGrade(q);
    for (const v of [0, 1, 2, 3]) if (!v || g <= v) { t[v].all.add(q.family); t[v][q.level]?.add(q.family); }
  }
  availCache = { key, by }; return by;
}
const availType = (t, level = st.level || 'all', words = st.wordMax) => { const a = avail(); return a ? a[t]?.[words][level]?.size || 0 : null; };
const availLevel = v => { const a = avail(); return a ? typesFor(st.view).some(t => a[t]?.[st.wordMax][v]?.size) : true; };
const availWords = v => { const a = avail(); return a ? new Set(typesFor(st.view).flatMap(t => [...(a[t]?.[v][st.level || 'all'] || [])])).size : null; };   // 今の形式・難易度で使える英文の数
function availBlanks(n) {   // 今の範囲・難易度・単語で使える、空欄が n 語の穴埋めの数
  if (!hasSelection()) return null;
  const avoid = avoidSet(), level = st.level || 'all', out = new Set();
  for (const q of D.questions) if (q.type === 'fill_blank' && q.section !== 'entrance' && GE.blanksOk(q, n) && inSelection(q) && !(st.view === 'range' && q.beyond) && !avoid?.has(q.family) && !GE.S.blockFamilies?.has(q.family) && (level === 'all' || q.level === level) && (!st.wordMax || GE.wordGrade(q) <= st.wordMax)) out.add(q.family);
  return out.size;
}
let countCache = { key: '', tag: new Map(), unitTag: new Map(), other: new Map(), otherUnit: new Set() };
function counts() {
  const level = st.level || 'all', key = [st.grade, typesFor('stumble').join(), collectionFor('stumble'), level, st.wordMax, st.blanks, st.scope].join('|');
  if (countCache.key === key) return countCache;
  const tag = new Map(), unitTag = new Map(), other = new Map(), otherUnit = new Set(), types = new Set(typesFor('stumble')), col = collectionFor('stumble');
  for (const q of D.questions) {
    if (q.section === 'entrance') continue;
    const inGrade = st.grade === 'all' || q.grade === st.grade;
    if (!inGrade || !types.has(q.type) || (level !== 'all' && q.level !== level) || !GE.blanksOk(q, st.blanks) || !GE.scopeOk(q, st.scope) || (st.wordMax && GE.wordGrade(q) > st.wordMax)) {   // 今の条件では出ない問題：どうすれば出せるかを覚えておく
      for (const t of GE.tagsOf(q)) { if (!other.has(t)) other.set(t, new Set()); other.get(t).add(inGrade ? 'form' : q.grade); if (inGrade) otherUnit.add(q.unit + '|' + t); }
      continue;
    }
    if (col === 'curated' && !q.curated) continue;
    for (const t of GE.tagsOf(q)) {
      if (!tag.has(t)) tag.set(t, new Set()); tag.get(t).add(q.family);
      const k = q.unit + '|' + t; if (!unitTag.has(k)) unitTag.set(k, new Set()); unitTag.get(k).add(q.family);
    }
  }
  countCache = { key, tag, unitTag, other, otherUnit };
  return countCache;
}
const unitFamilies = (() => {
  const m = new Map();
  for (const q of D.questions) { if (q.section === 'entrance' || q.unit === 'forms') continue; if (!m.has(q.unit)) m.set(q.unit, new Set()); m.get(q.unit).add(q.family); }
  return id => m.get(id)?.size || 0;
})();

// ---------- layout
function render() {
  document.body.classList.add('studio-on');
  const toolsOpen = st.toolsOpen || st.view === 'review';
  root.innerHTML = `<aside class="st-nav" aria-label="メニュー">
    <div class="st-brand"><span class="st-mark" aria-hidden="true"></span><div><b>総合文法</b><small>プリント作成</small></div></div>
    <div class="st-nav-label">はじめて習う</div>
    ${navButton('lesson', '単元の解説・基本練習')}
    <div class="st-nav-label">プリントを作る</div>
    ${navButton('range', '単元・テスト範囲から')}${navButton('stumble', 'つまずきから')}${navButton('topic', '文法から選ぶ')}
    <div class="st-nav-label">採点</div>
    ${navButton('mark', '採点・対策プリント')}
    <div class="st-nav-label">記録</div>
    ${navButton('presets', '保存した条件', st.presets.length)}${navButton('history', '作ったプリント', st.history.length)}
    <div class="st-nav-spacer"></div>
    ${PUBLIC ? '' : `<details class="st-nav-tools" ${toolsOpen ? 'open' : ''}><summary>管理</summary>
      ${navButton('review', '問題のチェック', fixCount() ? `要修正 ${fixCount()}` : 0)}
    </details>`}
  </aside>
  <div class="st-center">
    <div class="st-tabs" id="st-tabs" role="tablist" ${isMake() ? '' : 'hidden'}></div>
    <section class="st-main" id="st-main"></section>
    <section class="st-paper" id="st-paperpane" hidden><div class="st-paper-tools" id="st-paper-tools"></div><iframe id="st-frame" title="印刷されるプリント"></iframe></section>
  </div>
  <section class="st-preview" id="st-preview" ${hasSide() ? '' : 'hidden'}></section><div class="st-dock" id="st-dock" hidden></div>`;
  root.classList.toggle('st-wide', !hasSide());
  root.querySelectorAll('[data-st-view]').forEach(b => b.onclick = () => { switchView(b.dataset.stView); });
  const tools = root.querySelector('.st-nav-tools>summary'); if (tools) tools.onclick = e => { st.toolsOpen = !e.currentTarget.parentElement.open; };   // toggle は少し遅れて届くので、起動直後の描き直しで閉じてしまう
  renderMain();
  if (isMake()) renderPreview();
  if (st.view === 'review') renderReviewDetail();
}
function navButton(view, label, n) {
  const on = st.view === view;
  return `<button class="st-nav-item ${on ? 'on' : ''}" data-st-view="${view}" ${on ? 'aria-current="page"' : ''}>${label}${n ? `<span class="st-badge">${n}</span>` : ''}</button>`;
}
function switchView(v) {
  if (st.view === v) return;
  if (PUBLIC && v === 'review') v = 'stumble';
  saveModeCfg(); st.view = v; st.pane = 'pick'; loadModeCfg();
  if (isMake()) { render(); rebuild(); } else { render(); }
  root.querySelector('#st-main').scrollTop = 0;
}

const CFG_KEYS = ['count', 'types', 'typeCounts', 'order', 'level', 'wordMax', 'blanks', 'stepCount', 'stepCheck', 'avoidRecent', 'sets', 'gradeMax', 'scope'];
const CFG_DEFAULT = { count: 20, types: null, typeCounts: null, order: null, level: 'all', wordMax: 0, blanks: 0, stepCount: 10, stepCheck: 0, avoidRecent: 0, sets: 1, gradeMax: 0, scope: '' }, PRINT_DEFAULT = { paper: 'A4', output: 'both', textSize: 'normal', answerSpace: 'normal', fitOne: false, words: false, mark: true };
function saveModeCfg() { if (isMake()) st.modeCfg[st.view] = Object.fromEntries(CFG_KEYS.map(k => [k, st[k] && typeof st[k] === 'object' ? (Array.isArray(st[k]) ? [...st[k]] : { ...st[k] }) : st[k]])); }
function shareLevel() {   // 単語のやさしさ・難易度は生徒に合わせて選ぶものなので、「つまずきから」と「単元から」で同じにする
  st.shared = { wordMax: st.wordMax, level: st.level || 'all' };
  for (const c of Object.values(st.modeCfg)) Object.assign(c, st.shared);
}
function loadModeCfg() {   // 作り方ごとに問題数・形式・出題順を覚える（つまずきで決めた形式が、単元の画面に移らない）
  if (!isMake()) return;
  const c = st.modeCfg[st.view] || { ...CFG_DEFAULT, ...st.shared };
  for (const k of CFG_KEYS) st[k] = c[k];
  countCache.key = '';
}

// 描き直しても、キーボードで選んでいた場所を失わない
function keepFocus(box, draw) {
  const a = document.activeElement, at = a && a !== box && box?.contains(a) ? (a.id ? '#' + CSS.escape(a.id) : [...a.attributes].filter(x => x.name.startsWith('data-st-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('')) : '', row = a?.classList.contains('st-row') ? '.st-row' : '';
  draw();
  if (at && !box.contains(document.activeElement)) box.querySelector(row + at)?.focus({ preventScroll: true });
}
// ---------- center column
function renderMain() { keepFocus($('#st-main'), drawMain); }
function drawMain() {
  const m = $('#st-main');
  if (st.view === 'stumble') m.innerHTML = stumbleMain();
  else if (st.view === 'range') m.innerHTML = rangeMain();
  else if (st.view === 'topic') m.innerHTML = topicMain();
  else if (st.view === 'presets') m.innerHTML = presetsMain();
  else if (st.view === 'lesson') { m.innerHTML = lessonMain(); bindLesson(); return; }
  else if (st.view === 'mark') { m.innerHTML = markMain(); bindMark(); return; }
  else if (st.view === 'review') { m.innerHTML = reviewMain(); bindReview(); return; }
  else m.innerHTML = historyMain();
  bindMain();
}
function head(title, sub) { return `<header class="st-head"><h1>${title}</h1><p>${sub}</p></header>`; }
function gradeTabs(cur, attr, withAll = true) {
  return `<div class="st-seg" role="group" aria-label="学年">${GRADES.filter(([g]) => withAll || g !== 'all').map(([g, l]) => `<button class="${cur === g ? 'on' : ''}" ${attr}="${g}" aria-pressed="${cur === g}">${l}</button>`).join('')}</div>`;
}
// 一覧の札：文法の種類・学年を、色と文字の両方で見分ける
const KINDS = { v: ['動詞', ['be動詞', '一般動詞', '三単現', '助動詞', '現在進行形', '過去形', '過去進行形', '未来', '動詞語法・自他', '動詞＋前置詞・固定表現', '受動態', '現在完了', '現在完了進行形', '仮定法']], n: ['語句', ['冠詞・可算不可算', '名詞', '代名詞', '数量詞・限定詞', '品詞', '前置詞', '比較']], c: ['つなぎ', ['不定詞', '動名詞', '接続詞・節', '分詞', '間接疑問文', '関係代名詞']] };
const kindOf = name => Object.keys(KINDS).find(k => KINDS[k][1].includes(name)) || 's';
const kindTile = name => { const k = kindOf(name); return `<span class="st-tile k-${k}">${KINDS[k]?.[0] || '文の形'}</span>`; };
function stumbleMain() {
  return head('つまずきから作る', '答案で見つけたつまずきを選んでください（いくつでも選べます）。') +
    `<div class="st-sticky">${st.stumbles.length ? `<div class="st-picked"><span class="st-picked-label">選んだつまずき</span>${st.stumbles.map(t => `<button class="st-chip" data-st-unpick="${t}" aria-label="${esc(GE.tagName(t))}を外す">${esc(GE.tagName(t))}<span aria-hidden="true">×</span></button>`).join('')}<button class="st-link" id="st-clear">すべて外す</button></div>` : '<div class="st-picked st-picked-none">まだ選んでいません（下の一覧から選べます）</div>'}
    <div class="st-search"><input id="st-query" type="search" value="${esc(st.query)}" placeholder="受け身、三単現、関係代名詞、because など" aria-label="つまずきを探す" autocomplete="off"></div></div>
    <details class="st-find" id="st-find" ${st.findOpen ? 'open' : ''}><summary>生徒が書いた英文から探す</summary><div class="st-find-body"><label for="st-find-text">まちがえた英文を、そのまま入れてください</label><div class="st-find-in"><input id="st-find-text" type="text" value="${esc(st.find)}" maxlength="200" placeholder="例：Does he plays tennis?" lang="en" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false"><button class="st-plain" id="st-find-go">探す</button></div><div id="st-find-out" aria-live="polite">${findResult()}</div></div></details>
    <div class="st-filters">${gradeTabs(st.grade, 'data-st-grade')}<div class="st-seg" role="group" aria-label="並べ方"><button class="${st.browse === 'grammar' ? 'on' : ''}" data-st-browse="grammar">文法ごと</button><button class="${st.browse === 'book' ? 'on' : ''}" data-st-browse="book">教科書の単元ごと</button></div></div>
    <div id="st-list" class="st-list">${stumbleList()}</div>`;
}
// 生徒の英文から、合いそうなつまずきを3つまで出す（2026-12-26）。選ぶのは先生。英文は保存も送信もしない
function findResult() {
  const text = st.find.trim(); if (!text) return '';
  if (!/[A-Za-z]/.test(text) || /[ぁ-んァ-ヶ一-龠]/.test(text)) return '<p class="st-meta">英語の文を入れてください。</p>';
  const { state, list, ja } = window.FIND.check(text);
  if (state === 'ok') return '<p class="st-meta">このアプリの正しい英文と同じ文です。日本語の意味と合っているかを確かめてください。</p>';
  if (!list.length) return '<p class="st-meta">まちがいを見つけられませんでした。正しい文か、このしくみでは分からないまちがいです。上の欄に「三単現」「受け身」などの言葉を入れるか、下の一覧から選んでください。</p>';
  const fix = list[0].fix;
  return `${ja ? `<p class="st-meta">英文の形だけでは、まちがいと言いきれません。「${esc(ja)}」と書きたかったときの候補です。</p>` : ''}${fix ? `<p class="st-find-fix"><span>直した例</span><b lang="en">${esc(fix)}</b></p>` : ''}<ul class="st-find-list">${list.map((x, i) => { const on = st.stumbles.includes(x.tag); return `<li><button class="st-row ${on ? 'on' : ''}" data-st-find-pick="${x.tag}" aria-pressed="${on}"><span class="st-check" aria-hidden="true"></span><span class="st-row-text">${esc(GE.tagName(x.tag))}<small>${esc(x.why)}</small></span><span class="st-row-n">${i ? '関連' : '有力'}</span></button></li>`; }).join('')}</ul><p class="st-meta">合っているものを選んでください（いくつでも）。英文の形から見当をつけたもので、外れることもあります。</p>`;
}
function stumbleList() {
  const c = counts(), stq = GE.searchTargets(st.query), hit = t => GE.tagMatches(t, stq), asked = !!st.query.trim();
  // 今の条件では出せない項目：形式・難易度のせいなら いつも、学年のせいなら 探したときだけ、理由といっしょに出す
  const why = t => { const o = c.other.get(t); return !o ? '' : o.has('form') ? `今の形式・難易度${st.wordMax ? '・単語' : ''}${st.scope ? '・単元' : ''}にはなし` : asked ? `${[...o].sort().map(g => `中${g}`).join('・')}で出せます` : ''; };
  const row = (t, n) => { const on = st.stumbles.includes(t); return `<button class="st-row ${on ? 'on' : ''} ${n ? '' : 'none'}" data-st-pick="${t}" aria-pressed="${on}" ${!n && !on ? 'disabled' : ''}><span class="st-check" aria-hidden="true"></span><span class="st-row-text">${esc(GE.tagName(t))}</span><span class="st-row-n ${n ? 'num' : ''}">${n ? n : why(t) || 'なし'}</span></button>`; };
  let groups;
  if (st.browse === 'book') {
    groups = D.units.filter(u => st.grade === 'all' || u.grade === st.grade).map(u => ({ title: unitLabel(u), tile: `<span class="st-tile g-${u.grade}">中${u.grade}</span>`, name: u.title, rows: GE.SD.tags.map(x => x.id).filter(t => GE.UNIT_TAGS.get(u.id)?.has(t) && hit(t)).map(t => [t, c.unitTag.get(u.id + '|' + t)?.size || 0]).filter(([t, n]) => n || st.stumbles.includes(t) || c.otherUnit.has(u.id + '|' + t)) }));
  } else {
    groups = GE.SD.units.map(u => ({ title: u.name, tile: kindTile(u.name), rows: u.tags.filter(hit).map(t => [t, c.tag.get(t)?.size || 0]).filter(([t, n]) => n || st.stumbles.includes(t) || why(t)) }));
  }
  groups = groups.filter(g => g.rows.length);
  if (!groups.length) return `<p class="st-empty">見つかりませんでした。言い方を変えるか、学年を「全学年」にしてください。</p>`;
  const searching = !!st.query.trim();
  const allOpen = groups.every(g => searching || st.openGroups.has(g.title));
  return `<div class="st-group-tools"><span>${groups.length}のまとまり・${groups.reduce((n, g) => n + g.rows.length, 0)}項目</span>${searching ? '' : `<button class="st-link" id="st-groups-all">${allOpen ? 'すべて閉じる' : 'すべて開く'}</button>`}</div>` +
    groups.map(g => {
      const k = g.rows.filter(([t]) => st.stumbles.includes(t)).length;
      const open = searching || st.openGroups.has(g.title);
      return `<details class="st-group" data-st-group="${esc(g.title)}" ${open ? 'open' : ''}><summary>${g.tile}<span class="st-group-name">${esc(g.name || g.title)}</span><span class="st-group-n">${k ? `<b>${k}個選択</b>・` : ''}${g.rows.length}項目</span></summary><div class="st-rows">${g.rows.map(([t, n]) => row(t, n)).join('')}</div></details>`;
    }).join('') +
    `<p class="st-note">数字は題材（英文）の数です。分類が確定した問題だけが出ます。</p>`;
}
// ここまでの復習（2026-12-24）：見ている学年で選んだ単元のうち、いちばん後の単元まで。add は、まだ選んでいない前の単元
function upTo() {
  const list = D.units.filter(u => u.grade === st.rangeGrade).sort((a, b) => a.order - b.order), last = list.findLast(u => st.range.includes(u.id));
  const all = last ? list.filter(u => u.order <= last.order) : []; return { last, all, add: all.filter(u => !st.range.includes(u.id)) };
}
function pickUpTo() {
  const { all, add } = upTo(); if (!add.length) return;
  const ids = all.map(u => u.id), at = Math.min(...st.range.map((id, i) => ids.includes(id) ? i : Infinity));
  st.range = [...st.range.slice(0, at), ...ids, ...st.range.slice(at).filter(id => !ids.includes(id))]; st.avoid = null;   // 単元の番号の順に並べる
  const more = COUNTS.find(c => c >= st.range.length);   // どの単元からも1問は出すので、単元の数より少なければ増やす
  if (!customOn() && !isStepOrder() && more && st.count < st.range.length) { st.count = more; GE.toast(`${st.range.length}単元から出すため、問題数を${more}問にしました。`); }
  renderMain(); rebuild();
}
// ---------- 文法から選ぶ（2026-12-26）：学年ではなく文法で並べる。単元の中は、例文の付いた小分けから選べる
const TOPIC_GROUPS = window.TOPICS?.groups || [], TOPIC_UNITS = TOPIC_GROUPS.flatMap(g => g.units);
const topicWhole = (u, ids = st.topics) => u.subs.every(s => ids.includes(s.id));
// 小分けを全部選んだ単元は、まとめて1つ（'u4'）として出題する。どの小分けにも入らない文も使える
const topicScopes = (ids = st.topics) => TOPIC_UNITS.flatMap(u => topicWhole(u, ids) ? ['u' + u.no] : u.subs.filter(s => ids.includes(s.id)).map(s => s.id));
const topicNames = (ids = st.topics) => topicScopes(ids).map(id => id[0] === 'u' ? GE.TINFO.get(id).name : `${GE.TINFO.get(id).unit.name}：${GE.TINFO.get(id).name}`);
const topicHit = q => { const ids = topicScopes(); GE.S.topicMix = st.topicMix; return GE.topicsOf(q).some(t => ids.includes(t)); };
const topicCounts = {};   // 小分け・単元ごとの、使える英文の数（混ぜる・混ぜないで別）
function topicCount(id) {
  const k = String(st.topicMix);
  if (!topicCounts[k]) {
    const by = new Map(); GE.S.topicMix = st.topicMix;
    for (const q of D.questions) if (q.section !== 'entrance') for (const t of GE.topicsOf(q)) { if (!by.has(t)) by.set(t, new Set()); by.get(t).add(q.family); }
    topicCounts[k] = new Map([...by].map(([t, f]) => [t, f.size]));
  }
  return topicCounts[k].get(id) || 0;
}
const topicKey = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s～〜~・／/（）()＋+]+/g, '');
const TOPIC_WORDS = { 3: '三人称', 6: '三単現 三人称単数', 10: '目的格 所有代名詞 所有格', 13: '助動詞', 15: '規則動詞 不規則動詞', 21: '第4文型 第5文型 svoo svoc 使役 原形不定詞', 26: '最上級 同等比較 原級', 27: '受動態 受動', 28: '完了形 経験 継続 完了', 29: '間接疑問 付加疑問', 30: '後置修飾 接触節 関係詞 目的格 主格', 9: '等位接続詞', 25: '従属接続詞' };
function topicList() {
  const w = topicKey(st.topicQuery);
  const groups = TOPIC_GROUPS.map(g => ({ g, us: g.units.map(u => {
    const all = !w || topicKey(g.title + ' ' + u.name + (TOPIC_WORDS[u.no] || '')).includes(w), subs = all ? u.subs : u.subs.filter(s => topicKey(s.name + s.en + s.ja).includes(w));
    return { u, subs };
  }).filter(x => x.subs.length) })).filter(x => x.us.length);
  if (!groups.length) return '<p class="st-empty">見つかりませんでした。「受け身」「to」「過去形」など、短い言葉で探してください。</p>';
  return groups.map(({ g, us }) => `<section class="tp-group"><h2>${esc(g.title)}</h2>${us.map(({ u, subs }) => {
    const n = u.subs.filter(s => st.topics.includes(s.id)).length, whole = topicWhole(u), open = !!w || st.openTopics.has(u.no);
    return `<div class="tp-unit ${n ? 'on' : ''}"><div class="tp-head"><button class="tp-pick ${whole ? 'on' : n ? 'some' : ''}" data-st-tunit="${u.no}" role="checkbox" aria-checked="${whole ? 'true' : n ? 'mixed' : 'false'}"><span class="st-check" aria-hidden="true"></span><span class="tp-name"><b>${esc(u.name)}</b><small lang="en">${esc(u.subs[0].en)}</small></span><span class="tp-ref">${esc(u.ref)}</span></button><button class="tp-open" data-st-topen="${u.no}" aria-expanded="${open}" aria-label="${esc(u.name)}を細かく選ぶ" ${w ? 'disabled' : ''}>${n && !whole ? `<b>${n}/${u.subs.length}</b>` : `${u.subs.length}項目`}<i aria-hidden="true"></i></button></div>${open ? `<div class="tp-subs">${subs.map(s => { const on = st.topics.includes(s.id), c = topicCount(s.id); return `<button class="st-row ${on ? 'on' : ''}" data-st-tsub="${s.id}" aria-pressed="${on}" ${c || on ? '' : 'disabled'}><span class="st-check" aria-hidden="true"></span><span class="st-row-text">${esc(s.name)}<small><span lang="en">${esc(s.en)}</span>　${esc(s.ja)}</small></span><span class="st-row-n num">${c}</span></button>`; }).join('')}</div>` : ''}</div>`;
  }).join('')}</section>`).join('') + '<p class="st-note">数字は、使える英文の数です。「中1」などは、学校で習うおよその時期です。</p>';
}
function topicMain() {
  const ids = topicScopes(), names = topicNames();
  return head('文法から選ぶ', '学びたい文法を選んでください。学年に関係なく、いくつでも選べます。右の「項目」を開くと、細かく選べます。') +
    `<div class="st-sticky">${ids.length ? `<div class="st-picked"><span class="st-picked-label">選んだ文法</span>${ids.map((id, i) => `<button class="st-chip" data-st-tdrop="${id}" aria-label="${esc(names[i])}を外す">${esc(names[i])}<span aria-hidden="true">×</span></button>`).join('')}<button class="st-link" id="st-clear">すべて外す</button></div>` : '<div class="st-picked st-picked-none">まだ選んでいません（下の一覧から選べます）</div>'}
    <div class="st-search"><input id="st-tquery" type="search" value="${esc(st.topicQuery)}" placeholder="過去形、受け身、to、because など" aria-label="文法を探す" autocomplete="off"></div></div>
    <label class="tp-mix"><input type="checkbox" id="st-tmix" ${st.topicMix ? 'checked' : ''}><span>ほかの文法も混ぜる<small>${st.topicMix ? '選んだ文法より後で習う文法を使う文も出ます。' : '選んだ文法より後で習う文法を使う文は、出しません。'}</small></span></label>
    <div id="st-tlist">${topicList()}</div>`;
}
function topicChanged() {   // どの文法からも1問は出すので、問題数が足りなければ増やす
  const n = topicScopes().length, more = COUNTS.find(c => c >= n); st.avoid = null;
  if (!customOn() && !isStepOrder() && more && st.count < n) { st.count = more; GE.toast(`${n}つの文法から出すため、問題数を${more}問にしました。`); }
  renderMain(); rebuild();
}
function bindTopicList(m) {
  const setAll = (ids, on) => { st.topics = st.topics.filter(x => !ids.includes(x)); if (on) st.topics.push(...ids); };
  m.querySelectorAll('[data-st-tunit]').forEach(b => b.onclick = () => { const u = TOPIC_UNITS.find(x => x.no === Number(b.dataset.stTunit)); setAll(u.subs.map(s => s.id), !topicWhole(u)); topicChanged(); });
  m.querySelectorAll('[data-st-tsub]').forEach(b => b.onclick = () => { toggle(st.topics, b.dataset.stTsub); topicChanged(); });
  m.querySelectorAll('[data-st-topen]').forEach(b => b.onclick = () => { const no = Number(b.dataset.stTopen); st.openTopics.has(no) ? st.openTopics.delete(no) : st.openTopics.add(no); renderMain(); });
}
function bindTopics(m) {
  if (st.view !== 'topic') return;
  bindTopicList(m);
  m.querySelectorAll('[data-st-tdrop]').forEach(b => b.onclick = () => { const id = b.dataset.stTdrop, ids = id[0] === 'u' ? TOPIC_UNITS.find(u => 'u' + u.no === id).subs.map(s => s.id) : [id]; st.topics = st.topics.filter(x => !ids.includes(x)); topicChanged(); });
  $('#st-tmix').onchange = e => { st.topicMix = e.target.checked; st.avoid = null; renderMain(); rebuild(); };
  const q = $('#st-tquery'); let timer;
  q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { st.topicQuery = q.value; $('#st-tlist').innerHTML = topicList(); bindTopicList(m); }, 200); };
}
function rangeMain() {
  const list = D.units.filter(u => u.grade === st.rangeGrade), to = upTo(), no = u => String(u.order).padStart(2, '0');
  return head('単元・テスト範囲から作る', '単元を1つ選ぶとその単元の練習、いくつか選ぶと単元を混ぜたテストになります（単元ごとの割合も変えられます）。「ここまでの復習」で、選んだ単元までをまとめて選べます。') +
    `${st.range.length ? `<div class="st-picked"><span class="st-picked-label">${st.range.length === 1 ? '単元練習' : `テスト範囲（${st.range.length}単元）`}</span>${st.range.map(id => `<button class="st-chip" data-st-runit="${id}" aria-label="${esc(unitLabel(unitById(id)))}を外す">${esc(unitLabel(unitById(id)))}<span aria-hidden="true">×</span></button>`).join('')}<button class="st-link" id="st-clear">すべて外す</button></div>` : '<div class="st-picked st-picked-none">まだ選んでいません（下の一覧から選べます）</div>'}
    <div class="st-filters">${gradeTabs(st.rangeGrade, 'data-st-rgrade', false)}<button class="st-link" id="st-up-to" ${to.add.length ? '' : 'disabled'} title="${to.add.length ? `中${st.rangeGrade}のはじめから「${esc(to.last.title)}」までを、まとめて選びます` : '単元を1つ選ぶと、その学年のはじめからそこまでをまとめて選べます'}">ここまでの復習${to.all.length > 1 ? `（${no(to.all[0])}〜${no(to.last)}）` : ''}</button><button class="st-link" id="st-range-all">この学年をすべて選ぶ</button></div>
    <div class="st-rows st-units">${list.map(u => { const on = st.range.includes(u.id); return `<button class="st-row ${on ? 'on' : ''}" data-st-runit="${u.id}" aria-pressed="${on}"><span class="st-check" aria-hidden="true"></span><span class="st-row-no st-tile g-${u.grade}">${String(u.order).padStart(2, '0')}</span><span class="st-row-text">${esc(u.title)}<small>${esc(u.topics?.[0] || '')}</small></span><span class="st-row-n num">${unitFamilies(u.id)}</span></button>`; }).join('')}</div><p class="st-note">数字は、その単元で使える英文の数です。</p>`;
}
function bindMain() {
  const m = $('#st-main');
  bindTopics(m);
  m.querySelectorAll('[data-st-unpick]').forEach(b => b.onclick = () => { toggle(st.stumbles, b.dataset.stUnpick); renderMain(); rebuild(); });
  m.querySelectorAll('[data-st-grade]').forEach(b => b.onclick = () => { st.grade = b.dataset.stGrade === 'all' ? 'all' : Number(b.dataset.stGrade); renderMain(); rebuild(); });
  m.querySelectorAll('[data-st-browse]').forEach(b => b.onclick = () => { st.browse = b.dataset.stBrowse; renderMain(); });
  m.querySelectorAll('[data-st-rgrade]').forEach(b => b.onclick = () => { st.rangeGrade = Number(b.dataset.stRgrade); renderMain(); });
  m.querySelectorAll('[data-st-runit]').forEach(b => b.onclick = () => { toggle(st.range, b.dataset.stRunit); st.avoid = null; renderMain(); rebuild(); });
  $('#st-up-to')?.addEventListener('click', pickUpTo);
  $('#st-range-all')?.addEventListener('click', () => { const ids = D.units.filter(u => u.grade === st.rangeGrade).map(u => u.id); const all = ids.every(id => st.range.includes(id)); st.range = st.range.filter(id => !ids.includes(id)); if (!all) st.range.push(...ids); renderMain(); rebuild(); });
  $('#st-clear')?.addEventListener('click', () => { if (st.view === 'stumble') st.stumbles = []; else if (st.view === 'topic') st.topics = []; else st.range = []; renderMain(); rebuild(); });
  const q = $('#st-query'); let timer;
  if (q) q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { st.query = q.value; $('#st-list').innerHTML = stumbleList(); bindList(); }, 200); };
  bindList();
  $('#st-find')?.addEventListener('toggle', e => { st.findOpen = e.target.open; });
  const ft = $('#st-find-text'), pickFound = () => $('#st-find-out').querySelectorAll('[data-st-find-pick]').forEach(b => b.onclick = () => { toggle(st.stumbles, b.dataset.stFindPick); st.avoid = null; const y = $('#st-main').scrollTop, w = scrollY; renderMain(); $('#st-main').scrollTop = y; window.scrollTo(0, w); $(`[data-st-find-pick="${b.dataset.stFindPick}"]`)?.focus({ preventScroll: true }); rebuild(); });
  if (ft) { const go = () => { st.find = ft.value; $('#st-find-out').innerHTML = findResult(); pickFound(); }; $('#st-find-go').onclick = go; ft.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } }; pickFound(); }
  m.querySelectorAll('[data-st-go]').forEach(b => b.onclick = () => switchView(b.dataset.stGo));
  m.querySelectorAll('[data-st-open-preset]').forEach(b => b.onclick = () => openPreset(st.presets[Number(b.dataset.stOpenPreset)]));
  m.querySelectorAll('[data-st-del-preset]').forEach(b => b.onclick = () => deletePreset(st.presets[Number(b.dataset.stDelPreset)]));
  m.querySelectorAll('[data-st-mark]').forEach(b => b.onclick = () => markHistory(st.history[Number(b.dataset.stMark)]));
  m.querySelectorAll('[data-st-reprint]').forEach(b => b.onclick = () => openHistory(st.history[Number(b.dataset.stReprint)], false));
  m.querySelectorAll('[data-st-fresh]').forEach(b => b.onclick = () => openHistory(st.history[Number(b.dataset.stFresh)], true));
  m.querySelectorAll('[data-st-del-history]').forEach(b => b.onclick = () => deleteHistory(st.history[Number(b.dataset.stDelHistory)]));
}
function bindList() {
  const l = $('#st-list'); if (!l) return;
  l.querySelectorAll('[data-st-pick]').forEach(b => b.onclick = () => { toggle(st.stumbles, b.dataset.stPick); st.avoid = null; const y = $('#st-main').scrollTop; renderMain(); $('#st-main').scrollTop = y; rebuild(); });
  l.querySelectorAll('details[data-st-group]').forEach(d => d.addEventListener('toggle', () => { if (st.query.trim()) return; if (d.open) st.openGroups.add(d.dataset.stGroup); else st.openGroups.delete(d.dataset.stGroup); const b = $('#st-groups-all'); if (b) b.textContent = [...l.querySelectorAll('details[data-st-group]')].every(x => x.open) ? 'すべて閉じる' : 'すべて開く'; }));
  $('#st-groups-all')?.addEventListener('click', () => { const ds = [...l.querySelectorAll('details[data-st-group]')], open = !ds.every(d => d.open); ds.forEach(d => { d.open = open; if (open) st.openGroups.add(d.dataset.stGroup); else st.openGroups.delete(d.dataset.stGroup); }); });
}
function toggle(a, v) { const i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); }

// ---------- right column: settings for the print（2026-12-18：設定はここに1か所にまとめる）
const PARTS = [['both', '問題と解答'], ['questions', '問題のみ'], ['answers', '解答のみ']];   // 印刷するもの。解説の付け方は NOTES
const NOTES = { both: [['both', 'くわしい解説'], ['both_brief', '簡単な解説（生徒用）'], ['both_teacher', '講師用の解説'], ['both_plain', 'なし（答えだけ）']], answers: [['answers_plain', 'なし（答えだけ）'], ['answers', 'くわしい解説'], ['answers_teacher', '講師用の解説']] };   // 「印刷するもの」のすぐ下で選ぶ、解説の付け方（2026-12-26）
const partOf = () => st.output.split('_')[0];
const BLANKS = [[0, 'すべて'], [1, '1語'], [2, '2語']];
const LEVELS = [['all', 'すべて'], ['basic', '基本'], ['standard', '標準（やや難）']];
const WORD_MAX = [[0, 'すべて'], [1, '小学校'], [2, '中1まで'], [3, '中2まで']];
const WORD_NOTE = { 1: '小学校くらいの単語の英文だけを使います。', 2: '中1くらいまでの単語の英文だけを使います。', 3: '中2くらいまでの単語の英文だけを使います。' };
const WEIGHTS = [[1, 'ふつう'], [2, '多め'], [3, 'かなり多め']], UNIT_WEIGHTS = [[.5, '少なめ'], ...WEIGHTS];
function unitWeights() {   // テスト範囲の、単元ごとの割合と、できたプリントでの問題数（2026-12-26）
  if (st.view !== 'range' || st.range.length < 2) return '';
  const n = {}; for (const it of st.items) { const u = Q.get(it.qid).unit; n[u] = (n[u] || 0) + 1; }
  const own = st.range.filter(id => (st.weights[id] || 1) !== 1).length, ids = D.units.map(u => u.id).filter(id => st.range.includes(id));
  return `<section class="st-set-sec"><details class="st-ratio" ${(st.ratioOpen ?? st.range.length <= 6) ? 'open' : ''}><summary><h3>単元ごとの割合</h3><span>${own ? `${own}単元を変更中` : 'どの単元も同じ'}</span></summary><div class="st-weights">${ids.map(id => { const u = unitById(id), l = esc(unitLabel(u)); return `<div class="st-weight"><span title="${l}">${l}</span><select data-st-weight="${id}" aria-label="${l}の割合">${UNIT_WEIGHTS.map(([v, t]) => `<option value="${v}" ${(st.weights[id] || 1) === v ? 'selected' : ''}>${t}</option>`).join('')}</select><b>${n[id] || 0}問</b></div>`; }).join('')}</div>${own ? '<button class="st-link" id="st-ratio-even">同じ割合に戻す</button>' : ''}<p class="st-meta">「少なめ」はふつうの半分、「多め」は2倍、「かなり多め」は3倍が目安です。${isStepOrder() ? '1段の中を、この割合で分けます。' : 'どの単元も1問は出ます。'}</p></details></section>`;
}
const AVOIDS = [[0, '除かない'], [1, '前回のプリントの問題を除く'], [3, '最近3回のプリントの問題を除く'], [5, '最近5回のプリントの問題を除く']];
const ORDERS = [['format', '形式ごとにまとめる'], ['step', 'ステップアップ（やさしい形式から）'], ['stepSame', 'ステップアップ（同じ文で段階を追う）'], ['mixed', '混ぜる']];
const PERS = [[30, '30秒'], [60, '1分'], [90, '1分30秒'], [120, '2分']];   // 解く時間の目安：1問あたり（先生が選ぶ。実際に測った時間ではない）
const LETTERS = 'ABCDE';
const allItems = () => st.variants ? st.variants.flatMap(v => v.items) : st.items;
function showVariant(i) { const v = st.variants[i]; st.vi = i; st.items = v.items; st.plan = v.plan; st.undo = v.undo; renderPreview(); }
function renderPreview() {
  if (st.variants) Object.assign(st.variants[st.vi], { items: st.items, plan: st.plan, undo: st.undo });   // 差し替え・外すを、見ている種類に残す
  if (!isMake()) return;
  renderTabs();
  renderSettings();
  if (st.pane === 'paper') renderPaper();
}
function renderTabs() {
  const t = $('#st-tabs'); if (!t) return;
  const n = st.items.length, ok = hasSelection();
  t.innerHTML = `<button role="tab" data-st-pane="pick" aria-selected="${st.pane === 'pick'}" class="${st.pane === 'pick' ? 'on' : ''}">① 内容を選ぶ${ok ? `<small>${esc(selectionLabel())}</small>` : ''}</button><button role="tab" data-st-pane="paper" aria-selected="${st.pane === 'paper'}" class="${st.pane === 'paper' ? 'on' : ''}" ${ok ? '' : 'disabled'}>② プリントを見る${ok ? `<small>${n}問</small>` : ''}</button>`;
  t.querySelectorAll('[data-st-pane]').forEach(b => b.onclick = () => setPane(b.dataset.stPane));
  $('#st-main').hidden = st.pane !== 'pick';
  $("#st-paperpane").hidden = st.pane !== 'paper';
}
function setPane(p) {
  if (p === 'paper' && !hasSelection()) return;
  st.pane = p; renderTabs(); renderSettings();
  if (p === 'paper') renderPaper();
  if (narrow.matches) root.querySelector('.st-center').scrollIntoView();
}
// 狭い画面：設定が一覧のずっと下になるので、次に押すボタンを画面の下に出しておく（本物のボタンが見えているときは隠す）
const narrow = window.matchMedia('(max-width:980px)');
const footSeen = new IntersectionObserver(es => { const d = $('#st-dock'); if (d) d.classList.toggle('off', es[es.length - 1].isIntersecting); });
function renderDock() {
  const d = $('#st-dock'); if (!d) return;
  const n = st.items.length, pick = st.pane === 'pick';
  d.hidden = !isMake() || !hasSelection();
  d.innerHTML = `<button class="st-plain" data-st-dock="set">設定</button><button class="st-primary" data-st-dock="go" ${n ? '' : 'disabled'}>${pick ? `プリントを確認する${n ? `（${n}問）` : ''}` : '印刷する'}</button>`;
  d.querySelector('[data-st-dock="set"]').onclick = () => $('#st-preview').scrollIntoView({ behavior: 'smooth' });
  d.querySelector('[data-st-dock="go"]').onclick = () => pick ? setPane('paper') : printNow();
  footSeen.disconnect(); const f = root.querySelector('.st-set-foot'); if (f) footSeen.observe(f.querySelector('.st-primary'));
}
function selectionLabel() {
  if (st.view === 'topic') { const n = topicNames(); return n.length === 1 ? n[0] : `文法 ${n.length}つ`; }
  if (st.view === 'stumble') return st.stumbles.length === 1 ? GE.tagName(st.stumbles[0]) : `つまずき ${st.stumbles.length}個`;
  return st.range.length === 1 ? unitById(st.range[0]).title : `${st.range.length}単元`;
}
const selectionKey = () => st.view + '|' + (st.view === 'stumble' ? st.stumbles : st.view === 'topic' ? [...st.topics, st.topicMix] : st.range).join();
function suggestTitle() {   // 題名の候補（入れるかどうかは先生が決める）
  if (st.view === 'topic') { const n = topicNames(); return `${n.slice(0, 2).join('・')}${n.length > 2 ? ` ほか${n.length - 2}` : ''} 練習`; }
  if (st.view === 'stumble') {   // つまずきが1つならその名前、いくつかなら文法のまとまりの名前（三単現 練習 など）
    if (st.stumbles.length === 1) return `${GE.tagName(st.stumbles[0])} 練習`;
    const gs = [...new Set(st.stumbles.map(t => GE.SD.units.find(u => u.tags.includes(t))?.name).filter(Boolean))];
    return `${gs.slice(0, 2).join('・')}${gs.length > 2 ? ` ほか${gs.length - 2}` : ''} 練習`;
  }
  if (st.range.length === 1) return `${unitById(st.range[0]).title} 練習`;
  const g = new Set(st.range.map(id => unitById(id).grade));
  return `${g.size === 1 ? `中${[...g][0]} ` : ''}確認テスト（${st.range.length}単元）`;
}
function purposeOf() { const ts = typesFor(st.view), o = st.order || 'format'; return PURPOSES.find(([, , t, ord]) => ord === o && t.length === ts.length && t.every(x => ts.includes(x)))?.[0] || ''; }
// ---- 設定を最初に戻す（範囲と題名は残す）
const cfgNow = () => ({ ...Object.fromEntries([...Object.keys(CFG_DEFAULT), ...Object.keys(PRINT_DEFAULT)].map(k => [k, st[k]])), weights: { ...st.weights }, layout: GE.S.layout, avoid: st.avoid });
function isDefault() {
  const same = (k, d) => k === 'types' ? purposeTypesDefault() : k === 'order' ? (st.order || 'format') === 'format' : k === 'typeCounts' ? !customOn() : k === 'stepCount' || k === 'stepCheck' ? !isStepOrder() || st[k] === d : st[k] === d;
  return Object.entries({ ...CFG_DEFAULT, ...PRINT_DEFAULT }).every(([k, d]) => same(k, d)) && (st.view === 'stumble' ? st.stumbles : st.view === 'topic' ? [] : st.range).every(t => (st.weights[t] || 1) === 1) && GE.S.layout === 'drill' && !st.avoid;
}
function purposeTypesDefault() { const d = st.view === 'stumble' ? STUMBLE_TYPES : UNIT_TYPES, ts = typesFor(st.view); return ts.length === d.length && d.every(t => ts.includes(t)); }
function setLayout(v) { GE.S.layout = v; try { localStorage.setItem('grammar-print-layout', v); } catch { /* 保存できないブラウザ */ } }
function applyCfg(c) { const { layout, ...rest } = c; Object.assign(st, rest); shareLevel(); setLayout(layout); countCache.key = ''; if (st.view === 'stumble') renderMain(); rebuild(); }
function resetSettings() { const before = cfgNow(), view = st.view; applyCfg({ ...CFG_DEFAULT, ...PRINT_DEFAULT, weights: {}, layout: 'drill', avoid: null }); st.resetUndo = { view, before }; renderSettings(); if (st.pane === 'paper') renderPaper(); }
function renderSettings() { keepFocus($('#st-preview'), drawSettings); renderDock(); }
function drawSettings() {
  if (st.resetUndo && (st.resetUndo.view !== st.view || !isDefault())) st.resetUndo = null;
  const p = $('#st-preview'); if (!p) return;
  const n = st.items.length, plan = st.plan, ok = hasSelection();
  const stepOn = isStepOrder(), custom = customOn(), types = typesFor(st.view), order = st.order || 'format', per = plan?.fit?.stepCount ?? st.stepCount, chk = plan?.fit?.stepCheck ?? st.stepCheck;
  const countSeg = stepOn ? `<div class="st-seg st-count st-step-count" role="group" aria-label="1段の問題数">${STEP_COUNTS.map(c => `<button class="${st.stepCount === c ? 'on' : ''}" data-st-step-count="${c}" aria-pressed="${st.stepCount === c}">${c}問</button>`).join('')}</div>${plan?.steps ? `<div class="st-count-note">${plan.steps}段×${per}問${chk ? `＋確かめる${chk}問` : ''}＝計${plan.steps * per + chk}問</div>` : ''}` : `<div class="st-seg st-count" role="group" aria-label="問題数">${COUNTS.map(c => `<button class="${!custom && st.count === c ? 'on' : ''}" data-st-count="${c}" aria-pressed="${!custom && st.count === c}">${c}問</button>`).join('')}<button class="${custom ? 'on' : ''}" id="st-custom" aria-pressed="${custom}" title="問題形式ごとに問題数を決める">形式ごと</button></div>`;
  const typeRows = D.types.filter(t => t.id !== 'word_form').map(t => {
    const on = types.includes(t.id), want = typeCount(t.id), got = plan?.got?.[t.id];
    const have = availType(t.id), none = have === 0;
    const short = on && custom && ok && !st.fixed && got !== undefined && got < want;
    return `<div class="st-type ${on ? 'on' : ''} ${short ? 'short' : ''} ${none ? 'none' : ''}"><label><input type="checkbox" data-st-type="${t.id}" ${on ? 'checked' : ''} ${none && !on ? 'disabled' : ''}> ${esc(t.label)}</label>${none ? `<small class="st-type-none">${t.id === 'fill_blank' && st.blanks ? 'この語数にはなし' : st.wordMax && availType(t.id, undefined, 0) ? 'この単語ではなし' : st.level !== 'all' && availType(t.id, 'all') ? 'この難易度にはなし' : 'この範囲にはなし'}</small>` : `<button class="st-only" data-st-only="${t.id}" title="${esc(t.label)}だけにする">だけ</button>`}${on && custom ? `<span class="st-type-n"><input type="number" min="0" max="50" inputmode="numeric" data-st-tcount="${t.id}" value="${want}" aria-label="${esc(t.label)}の問題数">問${short ? `<small>（${got}問まで）</small>` : ''}</span>` : ''}</div>${on && t.id === 'fill_blank' ? `<div class="st-blanks"><span>空欄の語数</span><div class="st-seg" role="group" aria-label="穴埋めの空欄の語数">${BLANKS.map(([v, l]) => `<button class="${st.blanks === v ? 'on' : ''}" data-st-blanks="${v}" aria-pressed="${st.blanks === v}" ${v && st.blanks !== v && availBlanks(v) === 0 ? 'disabled title="この範囲・難易度・単語には、この語数の穴埋めがありません"' : ''}>${l}</button>`).join('')}</div></div>` : ''}`;
  }).join('');
  const notes = [];
  if (ok && plan?.issue) notes.push(`<p class="st-warn">${esc(plan.issue)}</p>`);
  else if (ok && plan && n < plan.requested && !st.fixed) notes.push(`<p class="st-warn">条件に合う問題が${n}問しかありません（指定は${plan.requested}問）。同じ英文は重ねません。</p>`);
  if (ok && plan && st.avoidRecent && recentPrints().length && !st.fixed && (plan.issue || n < plan.requested)) notes.push('<p class="st-meta">前に出した問題を除いているため、足りないことがあります。<button class="st-link" id="st-avoid-recent-off">除くのをやめる</button></p>');
  if (false) notes.push(`<p class="st-meta">${st.stumbles.map(t => `${esc(GE.tagName(t))} ${plan.perTag[t] ?? 0}問`).join('　')}</p>`);
  if (ok && plan && st.wordMax && !st.fixed && (plan.issue || n < plan.requested)) notes.push('<p class="st-meta">単語をしぼっているため、足りないことがあります。<button class="st-link" id="st-word-all">単語を「すべて」にする</button></p>');
  if (ok && plan && st.blanks && types.includes('fill_blank') && !st.fixed && (plan.issue || n < plan.requested)) notes.push('<p class="st-meta">穴埋めの語数をしぼっているため、足りないことがあります。<button class="st-link" id="st-blanks-all">語数を「すべて」にする</button></p>');
  if (ok && plan && st.level && st.level !== 'all' && !st.fixed && (plan.issue || n < plan.requested)) notes.push(`<p class="st-meta">${st.level === 'standard' ? 'この範囲には「標準（やや難）」の問題が少なめです。' : 'この範囲には「基本」の問題が少なめです。'}<button class="st-link" id="st-level-all">難易度を「すべて」にする</button></p>`);
  if (ok && n && plan?.fit?.cut && plan.fit.ok) notes.push(`<p class="st-meta st-fit-note">1枚に収まるように、${n}問に減らしました（設定は${stepOn ? `${plan.steps}段×${st.stepCount}問${st.stepCheck ? `＋${st.stepCheck}問` : ''}` : `${custom ? customTotal() : st.count}問`}）。</p>`);
  if (ok && n && st.setsShort && !st.fixed) notes.push(`<p class="st-warn st-sets-note">重ならない問題が足りないので、${st.variants ? `${st.variants.length}種類` : '1種類だけ'}にしました（設定は${st.sets}種類）。</p>`);
  if (ok && n && fitting() && !fitsOne(st.items)) notes.push(`<p class="st-warn st-fit-note">1枚に入りきりません。${st.fixed || st.undo.length ? '問題を外すか、差し替えてください。' : '問題形式を減らすか、文字や解答欄を「ふつう」にしてください。'}</p>`);
  if (ok && plan && st.scope && st.view === 'stumble' && !st.fixed && (plan.issue || n < plan.requested)) notes.push(`<p class="st-meta">出題する単元をしぼっているため、足りないことがあります。<button class="st-link" id="st-scope-wide">${st.scope.startsWith('only:') ? '前に習った単元も使う' : '単元を「すべて」にする'}</button></p>`);
  if (st.gradeMax && st.view === 'stumble') notes.push(`<p class="st-meta st-avoid">中${st.gradeMax}までの問題から選んでいます <button class="st-link" id="st-grade-max-off">全学年から選ぶ</button></p>`);
  const other = Object.entries(plan?.other || {});
  if (ok && n && other.length && !st.fixed) notes.push(`<p class="st-meta st-other-note">この範囲には全部の段がそろう文が足りないため、${other.map(([name, c]) => `「${esc(name)}」の${c}問`).join('・')}は、同じ文法の別の文です。</p>`);
  if (st.avoid) notes.push(`<p class="st-meta st-avoid">${esc(st.avoid.label)}の問題を除いています <button class="st-link" id="st-avoid-off">除かない</button></p>`);
  if (st.fixed) notes.push(`<p class="st-meta">記録から開いた、前回と同じプリントです。条件を変えると作り直します。</p>`);
  const typeNames = types.map(id => D.types.find(t => t.id === id)?.label), prints = recentPrints();
  const sum = { detail: `${typeNames.length > 1 ? `${typeNames.length}形式` : typeNames[0] || '形式なし'}${st.blanks && types.includes('fill_blank') ? `・穴埋め${st.blanks}語` : ''}・${stepOn ? 'ステップアップ' : order === 'mixed' ? '混ぜる' : '形式ごと'}${st.sets > 1 ? `・${st.sets}種類` : ''}${st.scope && st.view === 'stumble' ? '・単元をしぼる' : ''}${st.view === 'range' && st.range.length > 1 && st.range.some(id => (st.weights[id] || 1) !== 1) ? '・割合を変更' : ''}${st.avoidRecent ? '・前の問題を除く' : ''}`,
    print: `${st.paper}・${GE.S.layout === 'card' ? 'カード' : 'ドリル'}${st.textSize === 'large' ? '・文字大きめ' : ''}${st.answerSpace === 'wide' ? '・解答欄広め' : ''}${st.mark ? '' : '・QRなし'}${fitting() ? '・1枚に収める' : ''}${st.printTitle.trim() ? '・題名あり' : ''}` };
  const titleOld = ok && !!st.printTitle.trim() && !st.titleAuto && st.titleFor !== selectionKey() && st.printTitle.trim() !== suggestTitle();
  const need = { detail: custom || !types.length, print: titleOld };   // 直すところが中にあるときは、たたんだままにしない
  const group = (id, name, body) => { const open = need[id] || !!st.setOpen[id]; return `<details class="st-set-group" data-st-set="${id}" ${open ? 'open' : ''}><summary><b>${name}</b><small>${esc(sum[id])}</small></summary><div class="st-set-body">${body}</div></details>`; };
  const canReset = !isDefault(), top = p.querySelector('.st-set')?.scrollTop || 0;
  p.innerHTML = `<div class="st-set">
    <div class="st-set-head"><h2>${ok ? esc(st.title) : 'プリントの設定'}</h2>${ok ? `<span><b>${n}</b>問${st.variants ? `×${st.variants.length}種類` : ''}</span>` : ''}</div>
    ${notes.join('')}
    <section class="st-set-sec"><h3>作成目的</h3><select id="st-purpose" aria-label="作成目的">${purposeOf() ? '' : '<option value="" selected>自分で選ぶ</option>'}${PURPOSES.map(([v, l, , , d]) => `<option value="${v}" ${purposeOf() === v ? 'selected' : ''}>${l}（${d}）</option>`).join('')}</select></section>
    <section class="st-set-sec"><h3>${stepOn ? '1段の問題数' : '問題数'}</h3>${countSeg}${(ok ? n : !stepOn) ? `<div class="st-time"><span>解く時間の目安 <b>約${Math.max(1, Math.round((ok ? n : custom ? customTotal() : st.count) * st.perQ / 60))}分</b>${st.variants ? '（1種類）' : ''}</span><label>1問<select id="st-per-q" aria-label="1問あたりの時間">${PERS.map(([v, l]) => `<option value="${v}" ${st.perQ === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>` : ''}</section>
    ${stepOn ? `<section class="st-set-sec"><h3>最後に「確かめる」を付ける</h3><div class="st-seg st-step-check" role="group" aria-label="確かめるの問題数">${CHECK_COUNTS.map(([v, l]) => `<button class="${st.stepCheck === v ? 'on' : ''}" data-st-step-check="${v}" aria-pressed="${st.stepCheck === v}">${l}</button>`).join('')}</div><p class="st-meta">ここまでの段に出ていない文で、本当に分かったかを確かめます。</p></section>` : ''}
    <section class="st-set-sec"><h3>難易度</h3><div class="st-seg st-level" role="group" aria-label="難易度">${LEVELS.map(([v, l]) => `<button class="${(st.level || 'all') === v ? 'on' : ''}" data-st-level="${v}" aria-pressed="${(st.level || 'all') === v}" ${v !== 'all' && st.level !== v && !availLevel(v) ? 'disabled title="この範囲・形式には、この難易度の問題がありません"' : ''}>${l}</button>`).join('')}</div>${ok && LEVELS.some(([v]) => !availLevel(v)) ? `<p class="st-meta st-level-none">${LEVELS.filter(([v]) => !availLevel(v)).map(([, l]) => `「${l}」`).join('')}の問題は、この範囲・形式にはありません。</p>` : ''}</section>
    <section class="st-set-sec"><h3>単語のやさしさ</h3><div class="st-seg st-level st-word-max" role="group" aria-label="単語のやさしさ">${WORD_MAX.map(([v, l]) => `<button class="${st.wordMax === v ? 'on' : ''}" data-st-word-max="${v}" aria-pressed="${st.wordMax === v}" ${v && st.wordMax !== v && availWords(v) === 0 ? 'disabled title="この範囲・形式・難易度には、この単語だけの問題がありません"' : ''}>${l}</button>`).join('')}</div>${st.wordMax ? `<p class="st-meta">${WORD_NOTE[st.wordMax]}${ok ? `使える英文は${availWords(st.wordMax)}文（すべてなら${availWords(0)}文）。` : ''}</p><details class="st-basis"><summary>学年の分け方</summary><ul><li>英単語テストの単語帳（3420語）の学年を使っています。難しさの目安で、教科書や学習指導要領の配当とは同じではありません。</li><li><span lang="en">went</span> や <span lang="en">books</span> は、もとの <span lang="en">go</span>・<span lang="en">book</span> の学年で数えます。</li><li>単語帳にない語は、いちばん難しい語とみなし、しぼったときは出しません。</li><li><span lang="en">because</span>・<span lang="en">than</span> など文法といっしょに習う語と、人や場所の名前は、どの学年でも出ます。</li></ul></details>` : ''}</section>
    <section class="st-set-sec st-set-paper"><h3>印刷するもの</h3><div class="st-seg st-part" role="group" aria-label="印刷するもの">${PARTS.map(([v, l]) => `<button class="${partOf() === v ? 'on' : ''}" data-st-part="${v}" aria-pressed="${partOf() === v}">${l}</button>`).join('')}</div>${NOTES[partOf()] ? `<label>解説<select id="st-output">${NOTES[partOf()].map(([v, l]) => `<option value="${v}" ${st.output === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}<div class="st-set-row"><span>単語</span><div class="st-seg st-words" role="group" aria-label="単語リスト">${[[false, '付けない'], [true, '意味のリストを付ける']].map(([v, l]) => `<button class="${st.words === v ? 'on' : ''}" data-st-words="${v ? 1 : ''}" aria-pressed="${st.words === v}">${l}</button>`).join('')}</div>${st.words ? `<p class="st-meta">${st.output.startsWith('answers') ? '解答だけを印刷するときは付きません。' : 'このプリントに出る単語の意味を、問題のあとの紙にまとめます。答えになる語は、答えが分からないように載せません。'}</p>` : ''}</div></section>
    ${group('detail', '出題の詳細', `
    ${st.view === 'stumble' ? `<section class="st-set-sec"><h3>出題する単元</h3><select id="st-scope" aria-label="出題する単元"><option value="">すべての単元</option>${st.scope.startsWith('only:') ? `<option value="${esc(st.scope)}" selected>${scopeName()}</option>` : ''}${[1, 2, 3].map(g => `<optgroup label="中${g}">${D.units.filter(u => u.grade === g).map(u => `<option value="upto:${u.id}" ${st.scope === 'upto:' + u.id ? 'selected' : ''}>${esc(u.title)} まで</option>`).join('')}</optgroup>`).join('')}</select>${st.scope ? `<p class="st-meta">${st.scope.startsWith('only:') ? `使う単元：${esc(scopeUnits().map(unitLabel).join('、'))}` : 'この単元より後で習う文法の問題は出しません。'}</p>` : ''}</section>` : ''}
    ${ok ? unitWeights() : ''}
    <section class="st-set-sec"><h3>問題形式${custom ? `<span class="st-type-total">計${customTotal()}問</span>` : ''}<span class="st-type-all"><button class="st-link" id="st-types-all">すべて</button><button class="st-link" id="st-types-none">すべて外す</button></span></h3><div class="st-types">${typeRows}</div></section>
    ${ok && st.view === 'stumble' && st.stumbles.length > 1 ? `<section class="st-set-sec"><h3>つまずきごとの割合</h3><div class="st-weights">${st.stumbles.map(t => `<div class="st-weight"><span title="${esc(GE.tagName(t))}">${esc(GE.tagName(t))}</span><select data-st-weight="${t}" aria-label="${esc(GE.tagName(t))}の割合">${WEIGHTS.map(([v, l]) => `<option value="${v}" ${(st.weights[t] || 1) === v ? 'selected' : ''}>${l}</option>`).join('')}</select><b>${plan?.perTag?.[t] ?? 0}問</b></div>`).join('')}</div></section>` : ''}
    <section class="st-set-sec"><h3>出題順</h3><select id="st-order" aria-label="出題順">${ORDERS.map(([v, l]) => `<option value="${v}" ${order === v ? 'selected' : ''}>${l}</option>`).join('')}</select></section>
    <section class="st-set-sec"><h3>プリントの種類</h3><select id="st-sets" aria-label="プリントの種類">${[1, 2, 3, 4, 5].map(v => `<option value="${v}" ${st.sets === v ? 'selected' : ''}>${v === 1 ? '1種類' : `${v}種類（${LETTERS.slice(0, v).split('').join('・')}）`}</option>`).join('')}</select><p class="st-meta">同じ条件で、問題の重ならないプリントをまとめて作ります。</p></section>
    ${st.api ? `<section class="st-set-sec"><h3>前に出した問題</h3><select id="st-avoid-recent" aria-label="前に出した問題">${AVOIDS.map(([v, l]) => `<option value="${v}" ${st.avoidRecent === v ? 'selected' : ''}>${l}</option>`).join('')}</select><p class="st-meta">${!st.avoidRecent ? '印刷した記録から、この範囲のプリントに出た問題を除けます。' : !ok ? '' : prints.length ? `除いているプリント：${prints.map(h => esc(h.createdAt)).join('、')}` : 'この範囲のプリントの記録は、まだありません。'}</p></section>` : ''}`)}
    ${group('print', '印刷の詳細', `<section class="st-set-sec st-set-paper">
      <label class="st-title-field">題名<input id="st-print-title" type="text" maxlength="40" placeholder="空欄なら題名を入れません" value="${esc(st.printTitle)}"></label>
      ${ok && !st.printTitle.trim() ? `<button class="st-link st-title-suggest" id="st-title-suggest">「${esc(suggestTitle())}」を入れる</button>` : titleOld ? `<p class="st-title-old">範囲を変える前に入れた題名です。<button class="st-link st-title-suggest" id="st-title-suggest">「${esc(suggestTitle())}」に替える</button></p>` : ''}
      <label>用紙<select id="st-paper"><option ${st.paper === 'A4' ? 'selected' : ''}>A4</option><option ${st.paper === 'B5' ? 'selected' : ''}>B5</option><option value="B4" ${st.paper === 'B4' ? 'selected' : ''}>B4（A4を2枚並べる）</option></select></label>
      ${st.paper === 'B4' ? `<p class="st-meta">横向きのB4に、A4のプリントを左右に2枚ずつ並べます。解答は別の紙になります。</p>` : ''}
      <label>形<select id="st-layout"><option value="drill" ${GE.S.layout === 'drill' ? 'selected' : ''}>ドリル（大問ごと）</option><option value="card" ${GE.S.layout === 'card' ? 'selected' : ''}>カード（1問ずつ）</option></select></label>
      <label>枚数<select id="st-fit-one" ${GE.S.layout === 'drill' ? '' : 'disabled'}><option value="">おまかせ</option><option value="1" ${st.fitOne ? 'selected' : ''}>問題を1枚に収める</option></select></label>
      ${GE.S.layout === 'drill' ? '' : '<p class="st-meta">「1枚に収める」は、形が「ドリル」のときに使えます。</p>'}
      <label>採点用QR<select id="st-mark-qr"><option value="1" ${st.mark ? 'selected' : ''}>付ける</option><option value="" ${st.mark ? '' : 'selected'}>付けない</option></select></label>
      ${st.mark && n > window.MARK.MAX ? `<p class="st-meta">${window.MARK.MAX}問より多いプリントには付きません。「作ったプリント」から採点できます。</p>` : ''}
      <label>文字<select id="st-text-size"><option value="normal" ${st.textSize === 'normal' ? 'selected' : ''}>ふつう</option><option value="large" ${st.textSize === 'large' ? 'selected' : ''}>大きめ</option></select></label>
      <label>解答欄<select id="st-answer-space"><option value="normal" ${st.answerSpace === 'normal' ? 'selected' : ''}>ふつう</option><option value="wide" ${st.answerSpace === 'wide' ? 'selected' : ''}>広め</option></select></label>
    </section>`)}
    ${canReset ? '<button class="st-link st-reset" id="st-reset">設定を最初に戻す</button>' : st.resetUndo ? '<p class="st-reset-done">設定を最初に戻しました。<button class="st-link" id="st-reset-undo">取り消す</button></p>' : ''}
  </div>
  <div class="st-set-foot">
    <p class="st-pages" id="st-pages" hidden></p>
    ${ok ? '' : `<p class="st-hint">${st.view === 'stumble' ? 'つまずき' : st.view === 'topic' ? '文法' : '単元'}を選ぶと印刷できます。</p>`}
    ${st.pane === 'pick' ? `<button class="st-primary" id="st-check" ${n ? '' : 'disabled'}>プリントを確認する${n ? `（${n}問）` : ''}</button><button class="st-plain" id="st-print" ${n ? '' : 'disabled'}>確認せずに印刷する</button>` : `<button class="st-primary" id="st-print" ${n ? '' : 'disabled'}>印刷する</button>${st.output.startsWith('both') ? `<div class="st-split"><button class="st-plain" data-st-print-part="questions" ${n ? '' : 'disabled'}>問題だけ印刷</button><button class="st-plain" data-st-print-part="answers" ${n ? '' : 'disabled'}>解答だけ印刷</button></div>` : ''}${st.words && !st.output.startsWith('answers') ? `<button class="st-plain" data-st-print-part="words" ${n ? '' : 'disabled'}>単語リストだけ印刷</button>` : ''}${st.paper === 'B4' && !window.B4.touch() ? `<button class="st-link" id="st-b4-pdf" ${n ? '' : 'disabled'}>B4のPDFにする</button>` : ''}`}
    ${st.api ? `<button class="st-link" id="st-save" ${ok ? '' : 'disabled'}>この条件を保存</button>` : ''}
  </div>`;
  p.querySelector('.st-set').scrollTop = top;
  bindSettings();
}
const scopeUnits = () => st.scope ? st.scope.slice(5).split(',').map(unitById).filter(Boolean) : [];
const scopeName = () => `採点したプリントと同じ${scopeUnits().length > 1 ? `${scopeUnits().length}単元` : '単元'}だけ`;
function bindSettings() {
  const p = $('#st-preview');
  p.querySelectorAll('[data-st-count]').forEach(b => b.onclick = () => { st.count = Number(b.dataset.stCount); st.typeCounts = null; rebuild(); });
  p.querySelectorAll('[data-st-step-count]').forEach(b => b.onclick = () => { st.stepCount = Number(b.dataset.stStepCount); rebuild(); });
  p.querySelectorAll('[data-st-step-check]').forEach(b => b.onclick = () => { st.stepCheck = Number(b.dataset.stStepCheck); rebuild(); });
  $('#st-custom')?.addEventListener('click', () => { if (!st.typeCounts) startCustom(); rebuild(); });
  p.querySelectorAll('[data-st-set]>summary').forEach(x => x.onclick = () => { const d = x.parentElement; st.setOpen[d.dataset.stSet] = !d.open; try { localStorage.setItem('grammar-print-open', JSON.stringify(st.setOpen)); } catch { /* 保存できないブラウザ */ } });
  $('#st-per-q')?.addEventListener('change', e => { st.perQ = Number(e.target.value); try { localStorage.setItem('grammar-print-per-q', st.perQ); } catch { /* 保存できないブラウザ */ } renderSettings(); });
  $('#st-sets').onchange = e => { st.sets = Number(e.target.value); rebuild(); };
  $('#st-avoid-recent')?.addEventListener('change', e => { st.avoidRecent = Number(e.target.value); rebuild(); });
  $('#st-avoid-recent-off')?.addEventListener('click', () => { st.avoidRecent = 0; rebuild(); });
  $('#st-word-all')?.addEventListener('click', () => { st.wordMax = 0; shareLevel(); if (st.view === 'stumble') renderMain(); rebuild(); });
  $('#st-blanks-all')?.addEventListener('click', () => { st.blanks = 0; if (st.view === 'stumble') renderMain(); rebuild(); });
  $('#st-level-all')?.addEventListener('click', () => { st.level = 'all'; shareLevel(); if (st.view === 'stumble') renderMain(); rebuild(); });
  $('#st-reset')?.addEventListener('click', resetSettings);
  $('#st-reset-undo')?.addEventListener('click', () => applyCfg(st.resetUndo.before));
  p.querySelectorAll('[data-st-type]').forEach(b => b.onchange = () => { const cur = [...typesFor(st.view)]; toggle(cur, b.dataset.stType); st.types = cur; countCache.key = ''; if (st.view === 'stumble') renderMain(); rebuild(); });
  p.querySelectorAll('[data-st-tcount]').forEach(b => b.onchange = () => { st.typeCounts = { ...st.typeCounts, [b.dataset.stTcount]: Math.max(0, Math.min(50, Math.floor(Number(b.value) || 0))) }; rebuild(); });
  $('#st-order').onchange = e => { st.order = e.target.value; rebuild(); };
  const setScope = v => { st.scope = v; countCache.key = ''; if (st.view === 'stumble') renderMain(); rebuild(); };
  $('#st-scope')?.addEventListener('change', e => setScope(e.target.value));
  $('#st-scope-wide')?.addEventListener('click', () => setScope(st.scope.startsWith('only:') ? `upto:${scopeUnits().sort((a, b) => D.units.indexOf(a) - D.units.indexOf(b)).at(-1).id}` : ''));
  $('#st-grade-max-off')?.addEventListener('click', () => { st.gradeMax = 0; rebuild(); });
  $('#st-avoid-off')?.addEventListener('click', () => { st.avoid = null; rebuild(); });
  const refit = was => { if ((was || fitting()) && !st.fixed && !st.undo.length && !st.variants?.some(v => v.undo.length)) rebuild(); else look(); };   // 1枚に入る問題数が変わるので選び直す。差し替えたあとは、選んだ問題を残す
  const look = () => { renderSettings(); renderPaper(); };   // 見た目だけの設定：問題は選び直さない
  $('#st-layout').onchange = e => { const was = fitting(); setLayout(e.target.value); refit(was); };
  $('#st-fit-one').onchange = e => { const was = fitting(); st.fitOne = !!e.target.value; refit(was); };
  $('#st-paper').onchange = e => { st.paper = e.target.value; refit(); };
  p.querySelectorAll('[data-st-words]').forEach(b => b.onclick = () => { st.words = !!b.dataset.stWords; look(); });
  p.querySelectorAll('[data-st-part]').forEach(b => b.onclick = () => { const v = b.dataset.stPart; if (v === 'answers') st.output = 'answers_plain'; else if (partOf() !== v) st.output = v; look(); });
  p.querySelectorAll('[data-st-blanks]').forEach(b => b.onclick = () => { st.blanks = Number(b.dataset.stBlanks); countCache.key = ''; if (st.view === 'stumble') renderMain(); rebuild(); });
  if ($('#st-output')) $('#st-output').onchange = e => { st.output = e.target.value; look(); };
  $('#st-mark-qr').onchange = e => { st.mark = !!e.target.value; refit(); };
  $('#st-text-size').onchange = e => { st.textSize = e.target.value; refit(); };
  $('#st-answer-space').onchange = e => { st.answerSpace = e.target.value; refit(); };
  p.querySelectorAll('[data-st-word-max]').forEach(b => b.onclick = () => { st.wordMax = Number(b.dataset.stWordMax); shareLevel(); if (st.view === 'stumble') renderMain(); rebuild(); });
  p.querySelectorAll('[data-st-level]').forEach(b => b.onclick = () => { st.level = b.dataset.stLevel; shareLevel(); if (st.view === 'stumble') renderMain(); rebuild(); });
  p.querySelector('.st-ratio')?.addEventListener('toggle', e => { st.ratioOpen = e.target.open; });
  $('#st-ratio-even')?.addEventListener('click', () => { for (const id of st.range) delete st.weights[id]; rebuild(); });
  p.querySelectorAll('[data-st-weight]').forEach(b => b.onchange = () => { st.weights[b.dataset.stWeight] = Number(b.value); rebuild(); });
  let timer; $('#st-print-title').oninput = e => { st.printTitle = e.target.value; st.titleAuto = false; st.titleFor = selectionKey(); $('.st-title-old')?.remove(); clearTimeout(timer); timer = setTimeout(renderPaper, 250); };
  $('#st-print').onclick = () => printNow();
  $('#st-b4-pdf')?.addEventListener('click', () => printNow('', true));
  p.querySelectorAll('[data-st-print-part]').forEach(b => b.onclick = () => printNow(b.dataset.stPrintPart));
  $('#st-check')?.addEventListener('click', () => setPane('paper'));
  $('#st-title-suggest')?.addEventListener('click', () => { st.printTitle = suggestTitle(); st.titleAuto = true; renderSettings(); renderPaper(); });
  const setTypes = ts => { st.types = ts; if (st.typeCounts) startCustom(); countCache.key = ''; if (st.view === 'stumble') renderMain(); rebuild(); };
  $('#st-types-all').onclick = () => setTypes(D.types.filter(t => t.id !== 'word_form').map(t => t.id));
  $('#st-types-none').onclick = () => setTypes([]);
  p.querySelectorAll('[data-st-only]').forEach(b => b.onclick = () => setTypes([b.dataset.stOnly]));
  $('#st-purpose').onchange = e => { const x = PURPOSES.find(([v]) => v === e.target.value); if (!x) return; st.order = x[3]; setTypes([...x[2]]); };
  $('#st-save')?.addEventListener('click', savePreset);
}

// ---------- center: the print as it will come out（印刷と同じ中身を、紙の大きさのまま縮小して見せる）
function syncPrint() {
  Object.assign(GE.S, { setLabel: st.variants ? LETTERS[st.vi] : '', onePage: fitting(), words: st.words, mark: st.mark, set: st.items, setTitle: st.title, paper: sheetPaper(), output: st.output.replace(/_(plain|brief|teacher)$/, ''), answerDetail: st.output.endsWith('_plain') ? false : st.output.endsWith('_brief') ? 'brief' : st.output.endsWith('_teacher') ? 'teacher' : true, textSize: st.textSize, answerSpace: st.answerSpace, printTitle: st.printTitle.trim(), seed: st.seed });
  GE.setPrint(GE.printMarkup());
}
function preparePrint() {   // 印刷する中身。何種類かあるときは、問題を A・B・C の順に、そのあと解答を A・B・C の順に並べる
  if (!st.variants) { syncPrint(); return; }
  const root = $('#print-root'), keep = { vi: st.vi, items: st.items }, q = [], a = [];
  for (let i = 0; i < st.variants.length; i++) {
    st.vi = i; st.items = st.variants[i].items; if (!st.items.length) continue;
    syncPrint();
    for (const sec of [...root.children]) { const ans = st.output.startsWith('answers') || sec.classList.contains('answers-page'); if (ans) sec.classList.add('answers-page'); (ans ? a : q).push(sec); }
  }
  Object.assign(st, keep); GE.S.set = st.items; GE.S.setLabel = LETTERS[st.vi];
  root.replaceChildren(...q, ...a); root.classList.add('multi');
  [...root.children].forEach((sec, i) => sec.classList.toggle('set-start', i > 0));
}
const sheetPaper = () => st.paper === 'B5' ? 'B5' : 'A4';   // B4 は A4 を2枚並べるので、中身は A4 で作る
let printCss = null;
function framePrintCss() {   // 画面の CSS のうち、印刷用（@media print）の中身もそのまま効かせる
  if (printCss) return printCss;
  const out = [];
  const walk = rules => { for (const r of rules) { if (r instanceof CSSMediaRule) { if (/print/.test(r.media.mediaText)) walk(r.cssRules); } else if (!(r instanceof CSSImportRule)) out.push(r.cssText); } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { /* 読めない CSS は飛ばす */ } }
  return (printCss = out.join('\n'));
}
const FRAME_CSS = `html{-webkit-text-size-adjust:100%;text-size-adjust:100%}html,body{background:#cdd6df!important;margin:0}body{padding:18px 0 40px}
#print-root{display:block!important;margin:0 auto}
#print-root>section{box-sizing:border-box!important;background:#fff!important;margin:0 auto 18px!important;padding:14mm 13mm!important;box-shadow:0 1px 4px rgba(20,30,50,.25);overflow:hidden}
#print-root>.l-page>footer{left:13mm;right:13mm;bottom:12mm}
#print-root.p-A4>section{width:210mm!important;min-height:297mm}#print-root.p-B5>section{width:182mm!important;min-height:257mm}
#print-root .pv-act{position:absolute;top:-1mm;right:0;display:none;gap:4px;z-index:5;font-family:"Hiragino Sans",sans-serif}
#print-root article.pv-q{position:relative}
#print-root article.pv-q:hover{outline:2px solid #8fb53a;outline-offset:1mm;border-radius:1mm}
#print-root article.pv-q:hover>.pv-act{display:flex}
#print-root .pv-act button{font:inherit;font-size:10pt;border:1px solid #0c7a52;background:#fff;color:#0c7a52;border-radius:2mm;padding:.5mm 3mm;cursor:pointer}
#print-root .pv-act{zoom:var(--act-zoom,1)}
@media(hover:none){#print-root .pv-act{top:0}#print-root .pv-act button{min-height:34px;font-size:13px;padding:2px 10px}}
#print-root .pv-act button:hover{background:#eff8cf}
.pv-empty{font-family:"Hiragino Sans",sans-serif;color:#5c6776;text-align:center;padding:80px 20px}`;
function frameDoc(f = $('#st-frame')) {
  if (!f) return null;
  const d = f.contentDocument;
  if (!d.getElementById('print-root')) { d.open(); d.write(`<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>${framePrintCss()}</style><style>${FRAME_CSS}</style></head><body><div id="print-root"></div></body></html>`); d.close(); }
  return d;
}
function renderPaper() {
  if (st.pane !== 'paper' || !isMake()) return;
  const d = frameDoc(); if (!d) return;
  const r = d.getElementById('print-root'), scroller = d.scrollingElement, top = scroller ? scroller.scrollTop : 0;
  const n = st.items.length;
  $('#st-paper-tools').innerHTML = `${st.variants ? `<div class="st-seg st-sets" role="group" aria-label="見るプリント">${st.variants.map((v, i) => `<button class="${i === st.vi ? 'on' : ''}" data-st-set-no="${i}" aria-pressed="${i === st.vi}">${LETTERS[i]}</button>`).join('')}</div>` : ''}<span class="st-paper-info">${n}問・${st.paper}<span id="st-paper-pages"></span></span><button class="st-link" id="st-shuffle" ${n ? '' : 'disabled'}>別の問題にする</button>${st.undo.length ? '<button class="st-link" id="st-undo">元に戻す</button>' : ''}<span class="st-paper-hint">${window.matchMedia('(hover: none)').matches ? '問題を押すと' : '問題にマウスを重ねると'}、差し替え・外すができます</span>`;
  $('#st-paper-tools').querySelectorAll('[data-st-set-no]').forEach(b => b.onclick = () => { const d = frameDoc(); showVariant(Number(b.dataset.stSetNo)); if (d?.scrollingElement) d.scrollingElement.scrollTop = 0; });
  $('#st-shuffle')?.addEventListener('click', () => { st.seed = String(Math.floor(Math.random() * 900000 + 100000)); rebuild(); });
  $('#st-undo')?.addEventListener('click', () => { const last = st.undo.pop(); if (last) { st.items = last; renderPreview(); } });
  if (!n) { showPages(null); r.className = ''; unscale(r); r.innerHTML = '<p class="pv-empty">問題がありません。右の設定を変えてください。</p>'; return; }
  syncPrint();
  r.className = `${$('#print-root').className} p-${sheetPaper()}`;   // 印刷と同じ詰め方（compact-print）で見せる
  r.innerHTML = $('#print-root').innerHTML;
  for (const pg of r.querySelectorAll('.d-page')) {   // 縮めるのは中身だけ。紙と余白は、印刷と同じ大きさで見せる
    const z = Number(pg.style.zoom) || 1; if (z === 1) continue;
    const [w, h] = st.paper === 'B5' ? [182, 257] : [210, 297];
    for (const [k, v] of [['width', `${w / z}mm`], ['min-height', `${h / z}mm`], ['padding', `${14 / z}mm ${13 / z}mm`]]) pg.style.setProperty(k, v, 'important');
  }
  const idx = new Map(st.items.map((it, i) => [it.qid, i]));
  r.querySelectorAll('article.d-item[data-question-id], article.paper-question[data-question-id]').forEach(a => {
    const i = idx.get(a.dataset.questionId); if (i === undefined) return;
    a.classList.add('pv-q');
    a.insertAdjacentHTML('beforeend', `<div class="pv-act"><button data-st-replace="${i}" title="同じ条件の別の問題にする">差し替え</button><button data-st-remove="${i}" title="この問題を外す">外す</button></div>`);
  });
  r.querySelectorAll('[data-st-replace]').forEach(b => b.onclick = () => replaceItem(Number(b.dataset.stReplace)));
  r.querySelectorAll('[data-st-remove]').forEach(b => b.onclick = () => removeItem(Number(b.dataset.stRemove)));
  if (st.variants) {   // ページ数は全部の種類で数える。印刷の中身も、全部の種類にしておく
    const now = [...r.childNodes], cls = r.className; preparePrint(); r.className = cls; r.innerHTML = $('#print-root').innerHTML; showPages(countPages(r)); r.className = cls; r.replaceChildren(...now);
  } else showPages(countPages(r));
  fitFrame();
  if (scroller) scroller.scrollTop = top;
}
// 印刷したときのページ数：大問の紙は1枚ずつ、解答は「途中で切らないまとまり」を上から詰めて数える（2026-12-24）
function countPages(r) {
  unscale(r);
  const H = (st.paper === 'B5' ? 257 : 297) - 28, W = st.paper === 'B5' ? 182 : 210, out = { q: 0, w: 0, a: 0 };
  for (const sec of r.children) {
    if (sec.tagName !== 'SECTION') continue;
    if (sec.classList.contains('d-page')) { out.q++; continue; }
    if (sec.classList.contains('words-page')) { out.w++; continue; }
    const mm = sec.getBoundingClientRect().width / W, atoms = [];
    const walk = el => { for (const c of el.children) { const b = c.getBoundingClientRect(), cs = getComputedStyle(c); if (!b.height || cs.position === 'absolute') continue; if (c.children.length && !/avoid/.test(cs.breakInside) && cs.display === 'block' && [...c.children].every(x => getComputedStyle(x).display !== 'inline')) walk(c); else atoms.push([b.top / mm, b.bottom / mm]); } };
    walk(sec);
    let pages = 1, from = sec.getBoundingClientRect().top / mm + 14;
    for (const [t, b] of atoms) if (b - from > H && t > from) { pages++; from = t; }
    const isAnswer = st.output.startsWith('answers') || sec.classList.contains('answers-page'); out[isAnswer ? 'a' : 'q'] += pages;
  }
  return out;
}
function showPages(c) {
  const name = st.output.endsWith('_plain') ? '解答' : '解答・解説', parts = c ? [c.q ? `問題${c.q}ページ` : '', c.w ? `単語${c.w}ページ` : '', c.a ? `${name}${c.a}ページ` : ''].filter(Boolean) : [];
  const text = (c && st.variants ? `${st.variants.length}種類で、` : '') + parts.join('＋') + (parts.length > 1 ? `＝計${c.q + c.w + c.a}ページ` : '') + (c && st.paper === 'B4' ? st.variants ? '（B4に2ページずつ）' : `（B4で${Math.ceil((c.q + c.w) / 2) + Math.ceil(c.a / 2)}枚）` : '');
  $('#st-paper-pages').textContent = c ? `・計${c.q + c.w + c.a}ページ` : '';   // 内わけは「印刷する」の上に出す
  const f = $('#st-pages'); if (f) { f.textContent = text; f.hidden = !text; }
}
// 縮めるときは transform を使う（2026-12-26）。zoom だと、Safari（iPhone・総合文法.app）は小さい文字を一定より縮めず、文字だけ大きく残って崩れる
const unscale = r => { for (const k of ['transform', 'width', 'margin']) r.style[k] = ''; };
function fitFrame(f = $('#st-frame'), paper = st.paper) {   // 紙の幅が枠に収まるように縮める（大きくはしない）
  const r = f?.contentDocument?.getElementById('print-root'); if (!r || !r.firstElementChild) return;
  const mm = 96 / 25.4, paperPx = (paper === 'B5' ? 182 : 210) * mm;
  const z = Math.min(1, (f.clientWidth - 36) / paperPx); unscale(r);
  if (z < 1) {   // 縮めた分だけ、右と下にあく場所を詰める
    r.style.width = `${paperPx}px`; const h = r.offsetHeight;
    Object.assign(r.style, { transformOrigin: '0 0', transform: `scale(${z.toFixed(4)})`, margin: `0 0 ${-h * (1 - z)}px ${(f.clientWidth - paperPx * z) / 2}px` });
  }
  r.style.setProperty('--act-zoom', (1 / z).toFixed(3));   // 紙を縮めても「差し替え」「外す」は押せる大きさのまま
}
window.addEventListener('resize', () => { if (st.pane === 'paper') fitFrame(); if (st.view === 'lesson') fitFrame($('#ls-frame'), 'A4'); });
function removeItem(i) {
  st.undo.push(st.items.slice()); GE.S.excluded.add(Q.get(st.items[i].qid).family);
  st.items = st.items.filter((_, k) => k !== i); renderPreview();
}
function replaceItem(i) {
  applyToEngine();
  if (st.variants) GE.S.avoidFamilies = avoidSet(st.variants.flatMap((v, k) => k === st.vi ? [] : v.items.map(it => it.qid)));   // ほかの種類の問題と重ならないように
  GE.S.set = st.items;
  const used = new Set(st.items.map(it => Q.get(it.qid).family));
  const pool = GE.replacementPool(i).filter(q => !used.has(q.family));
  if (!pool.length) { GE.toast('同じ条件で差し替えられる別の問題がありません。'); return; }
  const q = pool[Math.floor(Math.random() * pool.length)];
  st.undo.push(st.items.slice());
  GE.S.excluded.add(Q.get(st.items[i].qid).family);
  const { focus, check } = st.items[i];
  st.items = st.items.map((it, k) => k === i ? { ...GE.prepare(q), ...(focus ? { focus } : {}), ...(check ? { check } : {}) } : it);
  renderPreview();
}

// ---------- print
// 印刷に出す。B4 のときは A4 を2枚ずつ並べる（b4.js）。スマホは紙の大きさの指定が効かないことがあるので、B4 の PDF を作って開く
const toB4 = () => window.B4.spread($('#print-root'), framePrintCss(), { answersOnly: isMake() && st.output.startsWith('answers') });
function send(b4, pdf, name) {
  if (!b4) { window.print(); return; }
  toB4(); if (pdf || window.B4.touch()) window.B4.open($('#print-root'), framePrintCss(), name.replace(/[\\/:*?"<>|]/g, '・')); else window.print();
}
const wantB4 = () => !root.hidden && (st.view === 'lesson' ? !!(st.lesson && lessonSet.b4) : isMake() && st.items.length > 0 && st.paper === 'B4');
window.GRAMMAR_READY = () => { if (wantB4() && $('#print-root').children.length) toB4(); };   // ⌘P でも同じ並べ方にする（総合文法.app の印刷からも呼ぶ）
window.addEventListener('beforeprint', window.GRAMMAR_READY);
let lastKey = '', lastPart = '';   // 直前に印刷したプリントと、その分け方。同じプリントの全部・問題だけ・解答だけは、続けて印刷しても記録を1件にする
const printKey = () => JSON.stringify([allItems().map(it => it.qid), st.seed]);
function printNow(part = '', pdf = false) {   // part：questions（問題だけ。単語リストは付ける）・answers（解答だけ。解説の選び方はそのまま）・words（単語リストだけ）
  if (!st.items.length) return;
  const keep = st.output, key = printKey(), again = lastKey === key && !!(part || lastPart);   // 「印刷する」を2回押したときは、これまでどおり2件
  if (part) st.output = part !== 'answers' ? 'questions' : keep.replace(/^both/, 'answers');
  try { preparePrint(); if (part === 'words') $('#print-root').querySelectorAll(':scope>section:not(.words-page)').forEach(x => x.remove()); send(st.paper === 'B4', pdf, st.printTitle.trim() || st.title || '英文法プリント'); } finally { st.output = keep; }
  lastKey = key; lastPart = part;
  if (!again) saveHistory();
}
window.addEventListener('afterprint', () => setTimeout(() => { if (lastPart && isMake() && st.items.length && !root.hidden) preparePrint(); }, 0));   // 片方だけの印刷のあと、印刷の中身を今の設定に戻す
// ---------- はじめて習う生徒向けの冊子（lesson.js）。1単元を選ぶと、解説・練習・解答の冊子ができる
let lessonSeeds = {}; try { lessonSeeds = JSON.parse(localStorage.getItem('grammar-lesson-seed')) || {}; } catch { /* 覚えていなければ1番 */ }   // 解答をあとから印刷しても合うように、単元ごとの冊子番号を覚える
const lessonSeed = () => lessonSeeds[st.lesson] || 1;
// 冊子の設定（練習量・単語・確認テスト・学習項目）も覚える。項目は単元ごと
let lessonSet = { b4: false, deep: false, level: 'base', vocab: 0, test: false, parts: {} }; try { const v = JSON.parse(localStorage.getItem('grammar-lesson-set')); if (v && typeof v === 'object') lessonSet = { ...lessonSet, ...v, parts: v.parts || {} }; } catch { /* 覚えていなければ基本 */ }
const lessonOpt = () => ({ ...window.LESSON.setting(st.lesson, { ...lessonSet, parts: lessonSet.parts[st.lesson] }), step: st.lessonStep?.[0] === st.lesson ? st.lessonStep[1] : 0 });   // step：超基礎を1回分だけ刷るときの回（単元を変えたら全部に戻る）
function lessonChange(v) { Object.assign(lessonSet, v); try { localStorage.setItem('grammar-lesson-set', JSON.stringify(lessonSet)); } catch { /* 保存できないブラウザ */ } const at = document.activeElement, sel = at?.dataset && Object.entries(at.dataset).find(([k]) => k.startsWith('ls')); renderMain(); if (sel) $(`#ls-view [data-${sel[0].replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${sel[1]}"]`)?.focus({ preventScroll: true }); }
function lessonSettings() {
  const o = lessonOpt(), seg = (label, attr, list, cur) => `<div class="ls-set"><span>${label}</span><div class="st-seg" role="group" aria-label="${label}">${list.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" ${attr}="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div></div>`;
  const parts = window.LESSON.data[st.lesson].parts, paper = seg('用紙', 'data-ls-b4', [['', 'A4'], ['1', 'B4（A4を2枚並べる）']], lessonSet.b4 ? '1' : ''), depth = window.LESSON.deep.has(st.lesson) ? seg('くわしさ', 'data-ls-deep', [['', '標準'], ['1', '超基礎']], o.deep ? '1' : '') : '';
  if (o.deep) return `<div class="ls-sets">${depth}${paper}${seg('印刷する範囲', 'data-ls-step', [[0, '全部'], ...Array.from({ length: window.LESSON.deep.steps(st.lesson, lessonSeed()) }, (_, i) => [i + 1, `${i + 1}回目`])], o.step)}<p class="st-note">前提の単語と語順から、1歩ずつ教えます。はじめて英語を習う生徒・学び直しの生徒向けです。</p></div>`;
  return `<div class="ls-sets">${depth}${paper}${seg('練習量', 'data-ls-level', Object.entries(window.LESSON.levels).map(([k, v]) => [k, v.name]), o.level)}${seg('使う単語', 'data-ls-vocab', [[1, '小学校の語'], [2, '中1まで'], [0, '制限なし']], o.vocab)}
    <div class="ls-set"><span>確認テスト</span><label class="ls-check"><input type="checkbox" data-ls-test="1" ${o.test ? 'checked' : ''}> 最後に2ページ付ける</label></div>
    <details class="ls-parts" ${lessonSet.open ? 'open' : ''}><summary>学習項目 <b>${o.parts.length === parts.length ? `${parts.length}つすべて` : `${parts.length}つのうち${o.parts.length}つ`}</b></summary>${parts.map((p, i) => `<label class="ls-check"><input type="checkbox" data-ls-part="${i}" ${o.parts.includes(i) ? 'checked' : ''} ${o.parts.length === 1 && o.parts.includes(i) ? 'disabled' : ''}> ${i + 1}　${esc(p.h)}</label>`).join('')}</details></div>`;
}
function lessonMain() {
  const u = st.lesson && unitById(st.lesson);
  return head('単元の解説・基本練習', 'その単元をはじめて習う生徒のための冊子です。1つ教えるごとに練習が付き、最後に解答が付きます。') +
    `<div class="ls-box"><div class="ls-list">${gradeTabs(st.lessonGrade, 'data-ls-grade', false)}<div class="st-rows st-units">${D.units.filter(x => x.grade === st.lessonGrade && window.LESSON.has(x.id)).map(x => `<button class="st-row ls-row ${x.id === st.lesson ? 'on' : ''}" data-ls-unit="${x.id}" aria-pressed="${x.id === st.lesson}"><span class="st-row-no st-tile g-${x.grade}">${String(x.order).padStart(2, '0')}</span><span class="st-row-text">${esc(x.title)}<small>${window.LESSON.data[x.id].parts.length}つに分けて教えます${window.LESSON.deep.has(x.id) ? '・超基礎あり' : ''}</small></span></button>`).join('')}</div></div>
    <div class="ls-view" id="ls-view">${u ? `${st.lessonBack && st.mk ? '<button class="st-link" id="ls-back">採点の画面にもどる</button>' : ''}<div class="ls-tools"><b>${esc(unitLabel(u))}</b><button class="st-primary" data-ls-print="all">${lessonOpt().deep && lessonOpt().step ? `${lessonOpt().step}回目だけ印刷する` : '冊子を印刷する'}</button>${lessonOpt().deep ? '<button class="st-link" data-ls-print="guide">講師用の資料</button>' : '<button class="st-link" data-ls-print="teach">解説だけ</button><button class="st-link" data-ls-print="drill">練習だけ</button>'}<button class="st-link" data-ls-print="answers">解答だけ</button><button class="st-link" id="ls-shuffle">別の問題にする</button>${lessonSet.test || lessonOpt().deep ? '<button class="st-link" data-ls-print="test">確認テストだけ</button>' : ''}${lessonSet.b4 && !window.B4.touch() ? '<button class="st-link" id="ls-b4-pdf">B4のPDFにする</button>' : ''}</div>${lessonSettings()}<p class="st-note" id="ls-info" role="status"></p><iframe id="ls-frame" title="冊子の見本"></iframe>` : '<div class="st-blank"><p>単元を選ぶと、ここに冊子が出ます。</p></div>'}</div></div>`;
}
function setLessonPrint(part) { const keep = GE.S.paper; GE.S.paper = 'A4'; const m = window.LESSON.markup(st.lesson, lessonSeed(), part, lessonOpt()); GE.setPrint(m.html); GE.S.paper = keep; return m; }
function lessonOut(part, pdf) { setLessonPrint(part); const o = lessonOpt(); send(!!lessonSet.b4, pdf, `${unitById(st.lesson).title}${o.deep && o.step && /all|answers/.test(part) ? `_${o.step}回目` : ''}${LS_PART[part] || ''}`); }
const LS_PART = { all: '_冊子', guide: '_講師用', teach: '_解説', drill: '_練習', answers: '_解答', test: '_確認テスト' };
function drawLesson() {
  const f = $('#ls-frame'); if (!f) return;
  const m = setLessonPrint('all'), d = frameDoc(f), r = d.getElementById('print-root');   // 印刷の中身も入れておく（⌘P でも同じ冊子が出る）
  r.className = 'p-A4 ls-print'; r.innerHTML = m.html; if (d.scrollingElement) d.scrollingElement.scrollTop = 0;
  const a = r.querySelector('.l-answers'), n = Math.max(1, Math.ceil((a.getBoundingClientRect().height / (96 / 25.4) - 28) / 262));
  const b = m.book, few = b.set.vocab && b.over ? `「${window.LESSON.vocab[b.set.vocab]}」だけでは足りないので、それより難しい語の問題が${b.over}問入っています。` : '';
  const g = b.deep && b.steps[lessonOpt().step - 1];
  $('#ls-info').textContent = g ? `${lessonOpt().step}回目：${g.from === g.to ? g.from : `${g.from}〜${g.to}`}ページ${g.test ? 'と確認テスト' : ''}（${g.h.map(x => x.replace('：この冊子で使う単語', '')).join('／')}）\n問題${b.count}問 ／ A4・表紙をふくめて${m.pages.body}ページ＋解答${n}ページほど ／ 冊子番号 ${lessonSeed()}` : b.deep ? `問題${b.count}問 ／ A4・冊子${m.pages.body}ページ（確認テスト2ページをふくむ）＋解答${n}ページほど ／ 講師用の資料は別に印刷 ／ 冊子番号 ${lessonSeed()}` : `練習${b.count - (b.test ? Object.values(b.test).flat().length : 0)}問 ／ A4・解説${m.pages.teach}ページ＋練習${m.pages.drill}ページ${m.pages.test ? `＋確認テスト${m.pages.test}ページ` : ''}＋解答${n}ページほど ／ 冊子番号 ${lessonSeed()}${few ? '\n' + few : ''}`;
  fitFrame(f, 'A4');
}
function bindLesson() {
  const m = $('#st-main');
  m.querySelectorAll('[data-ls-grade]').forEach(b => b.onclick = () => { st.lessonGrade = Number(b.dataset.lsGrade); renderMain(); });
  m.querySelectorAll('[data-ls-unit]').forEach(b => b.onclick = () => { st.lesson = b.dataset.lsUnit; renderMain(); if (innerWidth <= 900) $('#ls-view').scrollIntoView(); });
  m.querySelectorAll('[data-ls-print]').forEach(b => b.onclick = () => lessonOut(b.dataset.lsPrint));
  $('#ls-back')?.addEventListener('click', () => { st.lessonBack = false; st.view = 'mark'; render(); });
  m.querySelector('#ls-b4-pdf')?.addEventListener('click', () => lessonOut('all', true));
  m.querySelectorAll('[data-ls-b4]').forEach(b => b.onclick = () => lessonChange({ b4: !!b.dataset.lsB4 }));
  m.querySelectorAll('[data-ls-deep]').forEach(b => b.onclick = () => lessonChange({ deep: !!b.dataset.lsDeep }));
  m.querySelectorAll('[data-ls-step]').forEach(b => b.onclick = () => { st.lessonStep = [st.lesson, Number(b.dataset.lsStep)]; lessonChange({}); });
  m.querySelectorAll('[data-ls-level]').forEach(b => b.onclick = () => lessonChange({ level: b.dataset.lsLevel }));
  m.querySelectorAll('[data-ls-vocab]').forEach(b => b.onclick = () => lessonChange({ vocab: Number(b.dataset.lsVocab) }));
  m.querySelectorAll('[data-ls-test]').forEach(b => b.onchange = () => lessonChange({ test: b.checked }));
  m.querySelectorAll('[data-ls-part]').forEach(b => b.onchange = () => { const all = lessonOpt().parts, i = Number(b.dataset.lsPart), next = b.checked ? [...all, i].sort((x, y) => x - y) : all.filter(x => x !== i), whole = next.length === window.LESSON.data[st.lesson].parts.length; const parts = { ...lessonSet.parts }; if (whole) delete parts[st.lesson]; else parts[st.lesson] = next; lessonChange({ parts }); });
  m.querySelector('.ls-parts')?.addEventListener('toggle', e => { lessonSet.open = e.target.open; });
  $('#ls-shuffle')?.addEventListener('click', () => { lessonSeeds[st.lesson] = Math.floor(Math.random() * 900000 + 100000); try { localStorage.setItem('grammar-lesson-seed', JSON.stringify(lessonSeeds)); } catch { /* 保存できないブラウザ */ } renderMain(); });
  drawLesson();
}
// ---------- saved conditions / history (this Mac only)
const snapshot = () => ({ view: st.view, topics: [...st.topics], topicMix: st.topicMix, grade: st.grade, stumbles: [...st.stumbles], browse: st.browse, rangeGrade: st.rangeGrade, range: [...st.range], count: st.count, types: st.types, collection: st.collection, order: st.order, typeCounts: st.typeCounts ? { ...st.typeCounts } : null, printTitle: st.printTitle.trim(), titleAuto: st.titleAuto, stepCount: st.stepCount, stepCheck: st.stepCheck, avoidRecent: st.avoidRecent, sets: st.sets, level: st.level, wordMax: st.wordMax, blanks: st.blanks, weights: Object.fromEntries([...st.stumbles, ...st.range].map(t => [t, st.weights[t] || 1])), textSize: st.textSize, answerSpace: st.answerSpace, output: st.output, paper: st.paper, fitOne: st.fitOne, words: st.words, mark: st.mark, gradeMax: st.gradeMax, scope: st.scope });
function restore(s) {
  if (s.view === 'unit') s = { ...s, view: 'range', range: s.unit ? [s.unit] : [], rangeGrade: unitById(s.unit)?.grade || 1 };   // 以前の「単元から」で保存した条件
  st.topics = [...(s.topics || [])]; st.topicMix = !!s.topicMix;
  for (const k of ['view', 'grade', 'stumbles', 'browse', 'rangeGrade', 'range', 'count', 'types', 'collection', 'order']) if (s[k] !== undefined) st[k] = Array.isArray(s[k]) ? [...s[k]] : s[k];
  st.typeCounts = s.typeCounts ? { ...s.typeCounts } : null;
  st.printTitle = s.printTitle || '';
  // 2026-12-23 から保存している設定。それより前の記録にはないので、既定に戻す（前に開いていたプリントの設定を引きつがない）
  st.stepCount = s.stepCount || 10; st.stepCheck = s.stepCheck || 0; st.avoidRecent = s.avoidRecent || 0; st.sets = s.sets || 1; st.level = s.level || 'all'; st.wordMax = s.wordMax || 0; st.blanks = s.blanks || 0; st.weights = { ...(s.weights || {}) };
  for (const k of ['textSize', 'answerSpace', 'output', 'paper']) if (s[k]) st[k] = s[k];
  st.fitOne = !!s.fitOne; st.words = !!s.words; st.mark = s.mark !== false; st.gradeMax = s.gradeMax || 0; st.scope = s.scope || ''; shareLevel();
  st.titleAuto = !!st.printTitle && (s.titleAuto ?? (isMake() && hasSelection() && st.printTitle === suggestTitle())); st.titleFor = selectionKey();
  if (PUBLIC && st.view === 'review') st.view = 'stumble';
  countCache.key = '';
}
function fromLegacy(state) {   // 以前の画面で保存した条件を読み替える
  if (state.goal === 'stumble') return { view: 'stumble', stumbles: state.stumbles || [], grade: state.stumbleGrade ?? 'all', count: state.count || 20 };
  if (state.goal === 'exam') return { view: 'range', range: state.units || [], count: state.count || 20 };
  const u = (state.units || [])[0]; return { view: 'range', range: u ? [u] : [], rangeGrade: unitById(u)?.grade || 1, count: state.count || 20 };
}
// 公開ページ（GitHub Pages。window.PUBLIC_SITE）では、保存した条件・作ったプリントをこのブラウザ（localStorage）に保存する。問題のチェックは出さない
function localApi(method, path, body) {
  const url = new URL(path, location.href), key = url.pathname.endsWith('/api/presets') ? 'presets' : url.pathname.endsWith('/api/history') ? 'history' : null;
  if (!key) throw Error('公開ページでは使えません。');
  const lsKey = 'grammar-print-' + key, read = () => { try { return JSON.parse(localStorage.getItem(lsKey)) || []; } catch { return []; } };
  const now = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  let list = read();
  if (method === 'POST' && key === 'presets') {
    const name = String(body.name || '').trim().slice(0, 40); if (!name) throw Error('名前を入れてください。');
    list = list.filter(p => p.name !== name); if (list.length >= 100) throw Error('保存できるのは100件までです。不要な条件を削除してください。');
    list.push({ name, state: body.state, savedAt: now() });
  } else if (method === 'POST') {
    const id = new Date().toISOString().replace(/\D/g, '').slice(0, 17);
    list = [{ id, createdAt: now(), title: String(body.title || '').slice(0, 120), qids: body.qids, seed: String(body.seed || ''), paper: String(body.paper || ''), state: body.state || {}, items: body.items || [] }, ...list].slice(0, 300);
    try { localStorage.setItem(lsKey, JSON.stringify(list)); } catch { throw Error('このブラウザの保存領域がいっぱいです。古い記録を削除してください。'); }
    return { history: list, id };
  } else if (method === 'DELETE') {
    list = key === 'presets' ? list.filter(p => p.name !== url.searchParams.get('name')) : list.filter(h => h.id !== url.searchParams.get('id'));
  }
  if (method !== 'GET') { try { localStorage.setItem(lsKey, JSON.stringify(list)); } catch { throw Error('このブラウザの保存領域がいっぱいです。古い記録を削除してください。'); } }
  return { [key]: list };
}
async function api(method, path, body) {
  if (PUBLIC) return localApi(method, path, body);
  const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error || '保存できませんでした。'); return j;
}
async function loadStores() {
  try { st.presets = (await api('GET', '/api/presets')).presets || []; st.history = (await api('GET', '/api/history')).history || []; st.api = true; }
  catch { st.api = false; }
  if (PUBLIC) { st.reviewApi = false; return; }
  try { setReviews((await api('GET', '/api/reviews')).reviews || {}); st.reviewApi = true; } catch { st.reviewApi = false; }   // 古いサーバーでは使えない
  try { const r = await fetch('ai-review.json', { cache: 'no-store' }); if (r.ok) st.ai = await r.json(); } catch { /* AI のチェック結果がなくても動く */ }
  if (!refreshed && st.ai && families().some(f => aiTodo(f.id))) st.rv.status = 'ai';   // AI から人に回ってきた題材があれば、それを先に出す
}
async function savePreset() {
  const name = (window.prompt('この条件の名前（40文字まで）', st.title) || '').trim().slice(0, 40); if (!name) return;
  try { st.presets = (await api('POST', '/api/presets', { name, state: { studio: snapshot() } })).presets; render(); GE.toast(`「${name}」を保存しました。`); }
  catch (e) { GE.toast(e.message); }
}
async function deletePreset(p) {
  if (!p || !window.confirm(`「${p.name}」を削除しますか？`)) return;
  try { st.presets = (await api('DELETE', '/api/presets?name=' + encodeURIComponent(p.name))).presets; render(); } catch (e) { GE.toast(e.message); }
}
function openPreset(p) {
  restore(p.state.studio || fromLegacy(p.state)); st.avoid = null; st.seed = '100001'; st.pane = 'paper';
  if (!isMake()) st.view = 'stumble';
  render(); rebuild(); GE.toast(`「${p.name}」を開きました。`);
}
function presetSummary(s) {
  if (s.view === 'topic') return `文法：${topicNames(s.topics || []).join('、')}`;
  if (s.view === 'stumble') return `つまずき：${(s.stumbles || []).map(t => GE.tagName(t)).join('、')}`;
  if (s.view === 'unit') return s.unit ? `単元：${unitLabel(unitById(s.unit))}` : '';
  if ((s.range || []).length === 1) return `単元：${unitLabel(unitById(s.range[0]))}`;
  return `範囲：${(s.range || []).map(id => unitById(id)?.title).join('、')}`;
}
function presetsMain() {
  if (!st.api) return head('保存した条件', 'このMacのアプリから開いたときに使えます。');
  return head('保存した条件', 'よく使う条件です。開くと、すぐにプリントができます。') + (st.presets.length ? `<div class="st-cards">${st.presets.map((p, i) => { const s = p.state.studio || fromLegacy(p.state); return `<article class="st-card"><div><h2>${esc(p.name)}</h2><p>${esc(presetSummary(s))}</p><small>${s.typeCounts ? `形式ごと・計${(s.types || Object.keys(s.typeCounts)).reduce((n, t) => n + (s.typeCounts[t] ?? 5), 0)}問` : /^step/.test(s.order || '') ? `ステップアップ・1段${s.stepCount || 10}問${s.stepCheck ? `＋確かめる${s.stepCheck}問` : ''}` : `${s.count || 20}問`}${p.savedAt ? `・${esc(p.savedAt)}に保存` : ''}</small></div><div class="st-card-actions"><button class="st-primary small" data-st-open-preset="${i}">開く</button><button class="st-link danger" data-st-del-preset="${i}">削除</button></div></article>`; }).join('')}</div>` : `<div class="st-blank"><h2>まだありません</h2><p>プリントを作るときに「この条件を保存」を押すと、名前を付けて残せます。</p><div class="st-blank-go"><button class="st-primary small" data-st-go="stumble">つまずきから作る</button><button class="st-plain" data-st-go="range">単元・テスト範囲から作る</button></div></div>`);
}
async function saveHistory() {
  if (!st.api) return;
  try { st.history = (await api('POST', '/api/history', { title: st.printTitle.trim() || st.title, qids: allItems().map(it => it.qid), items: st.variants ? st.variants.flatMap((v, i) => v.items.map(it => ({ ...it, set: i }))) : st.items, seed: st.seed, paper: st.paper, state: snapshot() })).history; render(); }
  catch (e) { GE.toast('印刷の記録を残せませんでした：' + e.message); }
}
async function deleteHistory(h) {
  if (!h || !window.confirm(`「${h.title}」（${h.createdAt}）の記録を削除しますか？`)) return;
  try { st.history = (await api('DELETE', '/api/history?id=' + encodeURIComponent(h.id))).history; render(); } catch (e) { GE.toast(e.message); }
}
function openHistory(h, fresh) {
  restore(h.state || {}); if (!isMake()) st.view = 'stumble'; st.pane = 'paper';
  if (fresh) {
    st.avoid = { label: `${h.createdAt}のプリント`, families: new Set(h.qids.map(id => Q.get(id)?.family).filter(Boolean)), qids: h.qids };
    st.seed = String(Math.floor(Math.random() * 900000 + 100000));
    render(); rebuild(); return;
  }
  st.avoid = null; st.seed = h.seed || '100001'; st.paper = h.paper || st.paper;
  render(); applyToEngine(); GE.resetEdits();
  st.items = (h.items && h.items.length ? h.items.filter(it => Q.get(it.qid)).map(it => ({ ...it })) : h.qids.map(id => Q.get(id)).filter(Boolean).map(q => GE.prepare(q)));
  st.plan = null; st.title = h.title; st.undo = []; st.fixed = true; st.variants = null; st.vi = 0; st.setsShort = false;
  if (st.items.some(it => it.set)) {   // 何種類かまとめて印刷した記録
    st.variants = [...new Set(st.items.map(it => it.set))].map(k => ({ items: st.items.filter(it => it.set === k).map(({ set, ...it }) => it), plan: null, undo: [] })); st.items = st.variants[0].items;
  }
  renderPreview();
}
function historyMain() {
  if (!st.api) return head('作ったプリント', 'このMacのアプリから開いたときに使えます。');
  return head('作ったプリント', '印刷したプリントの記録です（新しい順）。同じものを刷り直したり、前回と違う問題で作り直したりできます。') + (st.history.length ? `<div class="st-table" role="list">${st.history.map((h, i) => `<div class="st-trow" role="listitem"><div class="st-tmain"><b>${esc(h.title)}</b><small>${esc(h.createdAt)}・${(k => k > 1 ? `${k}種類・計` : '')(new Set((h.items || []).map(it => it.set || 0)).size)}${h.qids.length}問${h.paper ? '・' + esc(h.paper) : ''}</small></div><div class="st-card-actions"><button data-st-mark="${i}">採点する</button><button data-st-reprint="${i}">同じプリントを開く</button><button data-st-fresh="${i}">前回と違う問題で作る</button><button class="st-link danger" data-st-del-history="${i}">削除</button></div></div>`).join('')}</div><p class="st-note">記録しているのは題名・条件・問題の番号だけです。生徒の情報や解答は記録しません。</p>` : `<div class="st-blank"><h2>まだありません</h2><p>プリントを印刷すると、ここに記録が残ります。</p><div class="st-blank-go"><button class="st-primary small" data-st-go="stumble">つまずきから作る</button><button class="st-plain" data-st-go="range">単元・テスト範囲から作る</button></div></div>`);
}

// ---------- 採点と対策プリント（2026-12-25）：QR（src/mark.js）か「作ったプリント」から開き、まちがえた番号を押す
const LIMIT_TAGS = 5;   // はじめから選んでおくつまずきの数（まちがいの多い順）
function openMark(m) { st.mk = { wrong: new Set(), off: new Set(), per: 0, lost: 0, ...m }; const list = window.MARK.summary(st.mk.items, st.mk.wrong); list.slice(LIMIT_TAGS).forEach(x => st.mk.off.add(x.tag)); if (isMake()) saveModeCfg(); st.view = 'mark'; st.pane = 'pick'; render(); $('#st-main').scrollTop = 0; window.scrollTo(0, 0); }
function markFromHash() {   // #m=…（QR）と &x=…（まちがいの印。別の端末に渡すとき）
  const p = new URLSearchParams(location.hash.slice(1)), code = p.get('m'); if (!code) return false;
  try { const m = window.MARK.decode(code); openMark({ ...m, wrong: window.MARK.wrongOf(p.get('x'), m.items.length), label: '' }); } catch (e) { st.mk = null; st.view = 'mark'; render(); GE.toast(e.message); }
  return true;
}
function markHistory(h, set = 0) {
  const all = (h.items?.length ? h.items : h.qids.map(qid => ({ qid }))), sets = [...new Set(all.map(it => it.set || 0))], mine = all.filter(it => (it.set || 0) === sets[set]);
  const items = mine.filter(it => Q.get(it.qid)).map(({ qid, focus, check }) => ({ qid, ...(focus ? { focus } : {}), ...(check ? { check } : {}) }));
  if (!items.length) { GE.toast('このプリントの問題が見つかりません。'); return; }
  openMark({ items, lost: mine.length - items.length, layout: GE.S.layout, order: h.state?.order || 'format', set: sets.length > 1 ? set + 1 : 0, label: `${h.title}（${h.createdAt}）`, from: sets.length > 1 ? { h, sets: sets.length } : null });
}
function markHeads(m) { const S = GE.S, keep = { layout: S.layout, order: S.order }; Object.assign(S, { layout: m.layout, order: m.order }); try { return GE.sectionHeads(m.items); } finally { Object.assign(S, keep); } }
const markLabel = h => h.answerLabel.replace(/\.$/, '');
const markLink = () => { const m = st.mk, code = window.MARK.encode(m.items, m); return code ? `#m=${code}${m.wrong.size ? `&x=${window.MARK.maskOf(m.wrong, m.items.length)}` : ''}` : ''; };
function markText(q) {   // どの問題かが分かるだけの短い文。答えになる英文は出さない
  if (q.type === 'choice_inline' || q.type === 'fill_blank') return q.prompt.replace('(　　　)', '(　)');
  if (q.type === 'rewrite') return `${q.en}（${q.instruction}）`;
  return q.type === 'en_to_ja' ? q.en : GE.questionJapanese(q);
}
function markMain() {
  const m = st.mk;
  if (!m) return head('採点・対策プリント', 'まちがえた問題を選ぶと、その生徒に合わせた対策プリントができます。') + `<ol class="st-mk-how"><li><b>生徒のプリントのQRを読み取る</b><span>スマホやタブレットのカメラで、問題の1枚目の右上にあるQRを写し、出てきたリンクを開きます。</span></li><li><b>まちがえた番号を押す</b><span>はじめは全部○です。×の問題だけ押します。</span></li><li><b>「対策プリントを作る」を押す</b><span>まちがいの多いつまずきほど多く、前のプリントとはちがう問題で作ります。</span></li></ol>
    <h2 class="st-mk-h2">QRを使わずに採点する</h2>${st.history.length ? `<div class="st-table" role="list">${st.history.slice(0, 10).map((h, i) => `<div class="st-trow" role="listitem"><div class="st-tmain"><b>${esc(h.title)}</b><small>${esc(h.createdAt)}・${h.qids.length}問</small></div><div class="st-card-actions"><button data-st-mark="${i}">採点する</button></div></div>`).join('')}</div>` : '<p class="st-note">この端末で印刷したプリントが、ここに並びます。</p>'}`;
  const heads = markHeads(m), n = m.items.length, groups = [];
  m.items.forEach((it, i) => { const h = heads[i], [big, small] = h.answerLabel.includes('-') ? h.answerLabel.split('-') : ['', markLabel(h)]; let g = groups.at(-1); if (!g || g.big !== big) groups.push(g = { big, name: GE.TYPES.get(Q.get(it.qid).type), rows: [] }); g.rows.push([i, small]); });
  return head('採点', `${m.label ? esc(m.label) + '・' : ''}${m.set ? `プリント${LETTERS[m.set - 1]}・` : ''}${n}問。まちがえた番号を押してください。`) + `
    ${m.lost ? `<p class="st-note st-mk-lost">今は使っていない問題が${m.lost}問あり、番号がずれている大問があるかもしれません。</p>` : ''}
    ${m.from ? `<div class="st-seg st-sets" role="group" aria-label="採点するプリント">${Array.from({ length: m.from.sets }, (_, i) => `<button class="${i === m.set - 1 ? 'on' : ''}" data-st-mk-set="${i}" aria-pressed="${i === m.set - 1}">${LETTERS[i]}</button>`).join('')}</div>` : ''}
    <div class="st-mk-sheet">${groups.map(g => `<section class="st-mk-group"><h2>${g.big ? `<b>${g.big}.</b> ${esc(g.name)}` : '番号'}</h2><div class="st-mk-nums">${g.rows.map(([i, l]) => `<button data-st-mk="${i}" aria-pressed="${m.wrong.has(i)}" aria-label="${esc(markLabel(heads[i]))} ${m.wrong.has(i) ? 'まちがい' : '正解'}" class="${m.wrong.has(i) ? 'bad' : ''}"><small>${esc(l)}</small><b aria-hidden="true">${m.wrong.has(i) ? '×' : '○'}</b></button>`).join('')}</div></section>`).join('')}</div>
    <div class="st-mk-score" role="status"><b>${n - m.wrong.size}</b>／${n}問 正解${m.wrong.size ? '<button class="st-link" id="st-mk-clear">全部○に戻す</button>' : ''}</div>
    ${markResult(m, heads)}<p class="st-mk-other"><button class="st-link" id="st-mk-close">別のプリントを採点する</button></p>`;
}
function markPlan(m) {   // 選んだつまずきと、1段の問題数（つまずきの数より少なくならないように）
  const list = window.MARK.summary(m.items, m.wrong), on = list.filter(x => !m.off.has(x.tag)), sizes = STEP_COUNTS.filter(c => c >= on.length), per = m.per >= on.length && m.per ? m.per : sizes.find(c => c >= 5) || sizes[0] || STEP_COUNTS.at(-1);
  return { list, on, sizes: sizes.slice(0, 4), per };
}
function markLevel(m) {   // 採点したプリントの単元と、いちばん難しい単語・難易度。対策プリントは、これを超えない（2026-12-26）
  const qs = m.items.map(it => Q.get(it.qid)), w = Math.max(...qs.map(GE.wordGrade)), ids = new Set(qs.map(q => q.unit)), units = D.units.filter(u => ids.has(u.id));
  return { wordMax: w > 3 ? 0 : w, level: qs.every(q => q.level === 'basic') ? 'basic' : 'all', units };
}
function markLessons(m) {   // まちがえた問題の単元（多い順に3つまで）を、超基礎の冊子でやり直す。土台になる単元も出す
  const c = new Map(); for (const i of m.wrong) { const u = Q.get(m.items[i].qid).unit; if (window.LESSON.deep.has(u)) c.set(u, (c.get(u) || 0) + 1); }
  const list = [...c].sort((a, b) => b[1] - a[1]).slice(0, 3); if (!list.length) return '';
  const steps = u => window.LESSON.skill.stepsFor(u, [...m.wrong].map(i => m.items[i]).filter(it => Q.get(it.qid).unit === u).map(it => ({ tag: window.MARK.tagOf(it), q: Q.get(it.qid) }))).steps;
  const main = (u, n) => { const [s, ...rest] = steps(u), l = esc(unitLabel(unitById(u))); return !s ? `<button class="st-plain" data-st-mk-lesson="${u}"><span>${l}</span><small>${n}問まちがい</small></button>` : `<button class="st-plain" data-st-mk-lesson="${u}" data-st-mk-step="${s.step}"><span>${l}　<b>${s.step}回目</b><em>${s.skills.map(esc).join('／')}</em></span><small>${s.n}問まちがい</small></button><div class="st-mk-more">${rest.slice(0, 3).map(x => `<button class="st-link" data-st-mk-lesson="${u}" data-st-mk-step="${x.step}" title="${x.skills.map(esc).join('／')}">${x.step}回目（${x.n}問）</button>`).join('')}<button class="st-link" data-st-mk-lesson="${u}">冊子の全部</button></div>`; };
  return `<h2 class="st-mk-h2">解説からやり直す</h2><p class="st-meta">問題を解き直しても直らないときは、超基礎の冊子で教え直します。まちがえたところを教える回が、選ばれた状態で開きます。</p><div class="st-mk-les">${list.map(([u, n]) => { const b = window.LESSON.deep.base[u]; return `<div>${main(u, n)}${b ? `<button class="st-link" data-st-mk-lesson="${b}">それでもむずかしいとき：${esc(unitLabel(unitById(b)))}</button>` : ''}</div>`; }).join('')}</div>`;
}
function openLesson(id, step = 0) { st.lesson = id; st.lessonGrade = unitById(id).grade; st.lessonStep = step ? [id, step] : null; st.lessonBack = true; st.view = 'lesson'; lessonSet.deep = true; render(); $('#st-main').scrollTop = 0; window.scrollTo(0, 0); lessonChange({}); if (innerWidth <= 900) $('#ls-view').scrollIntoView(); }
function markResult(m, heads) {
  if (!m.wrong.size) return '<p class="st-note">まちがえた問題を選ぶと、ここに対策するつまずきが出ます。</p>';
  const { list, on, sizes, per } = markPlan(m);
  return `<section class="st-mk-result"><h2 class="st-mk-h2">対策するつまずき</h2><div class="st-mk-tags">${list.map(x => `<label><input type="checkbox" data-st-mk-tag="${x.tag}" ${m.off.has(x.tag) ? '' : 'checked'}><span>${esc(GE.tagName(x.tag))}</span><small>${x.n}問中 ${x.bad}問まちがい</small></label>`).join('')}</div>
    <h2 class="st-mk-h2">問題数</h2><div class="st-seg st-mk-per" role="group" aria-label="問題数">${sizes.map(c => `<button class="${c === per ? 'on' : ''}" data-st-mk-per="${c}" aria-pressed="${c === per}">${c * 4}問</button>`).join('')}</div><p class="st-meta">選ぶ → 書きかえる → 書き入れる → 並べる の順に、${per}問ずつ出します。${(v => `単元は採点したプリントと同じ（${esc(v.units.slice(0, 2).map(unitLabel).join('、'))}${v.units.length > 2 ? ` ほか${v.units.length - 2}単元` : ''}）、単語は${v.wordMax ? `「${WORD_MAX.find(x => x[0] === v.wordMax)[1]}」` : 'すべて'}から選びます。`)(markLevel(m))}</p>
    <button class="st-primary st-mk-go" id="st-mk-go" ${on.length ? '' : 'disabled'}>対策プリントを作る</button>
    ${markLink() ? '<button class="st-plain st-mk-share" id="st-mk-share">この採点を別の端末で開く</button>' : ''}
    ${markLessons(m)}
    <details class="st-mk-list"><summary>まちがえた問題を見る（${m.wrong.size}問）</summary><ul>${[...m.wrong].sort((a, b) => a - b).map(i => `<li><b>${esc(markLabel(heads[i]))}</b><span>${esc(markText(Q.get(m.items[i].qid)))}<small>${esc(GE.tagName(window.MARK.tagOf(m.items[i])))}</small></span></li>`).join('')}</ul></details></section>`;
}
function bindMark() {
  const box = $('#st-main'), m = st.mk, keep = () => { if (m && location.hash.startsWith('#m=')) history.replaceState(null, '', markLink() || '#'); renderMain(); };
  box.querySelectorAll('[data-st-mark]').forEach(b => b.onclick = () => markHistory(st.history[Number(b.dataset.stMark)]));
  if (!m) return;
  box.querySelectorAll('[data-st-mk]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.stMk); if (m.wrong.has(i)) m.wrong.delete(i); else m.wrong.add(i);
    if (!m.touched) m.off = new Set(window.MARK.summary(m.items, m.wrong).slice(LIMIT_TAGS).map(x => x.tag));
    keep();
  });
  box.querySelectorAll('[data-st-mk-tag]').forEach(b => b.onchange = () => { m.touched = true; if (b.checked) m.off.delete(b.dataset.stMkTag); else m.off.add(b.dataset.stMkTag); renderMain(); });
  box.querySelectorAll('[data-st-mk-per]').forEach(b => b.onclick = () => { m.per = Number(b.dataset.stMkPer); renderMain(); });
  box.querySelectorAll('[data-st-mk-set]').forEach(b => b.onclick = () => { if (m.wrong.size && !window.confirm('入れた×を消して、別のプリントを採点しますか？')) return; markHistory(m.from.h, Number(b.dataset.stMkSet)); });
  $('#st-mk-clear')?.addEventListener('click', () => { m.wrong.clear(); m.off.clear(); m.touched = false; keep(); });
  $('#st-mk-close').onclick = () => { st.mk = null; if (location.hash) history.replaceState(null, '', location.pathname + location.search); renderMain(); };
  $('#st-mk-go')?.addEventListener('click', makeFix);
  box.querySelectorAll('[data-st-mk-lesson]').forEach(b => b.onclick = () => openLesson(b.dataset.stMkLesson, Number(b.dataset.stMkStep || 0)));
  $('#st-mk-share')?.addEventListener('click', shareMark);
}
async function shareMark() {   // 紙に出す端末（パソコンなど）で続きから開くためのリンク。中身は問題の番号と×の印だけ
  const url = window.MARK.URL_BASE + markLink();
  if (navigator.share && window.matchMedia('(hover: none)').matches) { try { await navigator.share({ title: '採点の結果', url }); } catch { /* 閉じただけ */ } return; }
  try { await navigator.clipboard.writeText(url); GE.toast('リンクをコピーしました。別の端末のブラウザで開くと、続きからできます。'); } catch { window.prompt('このリンクを別の端末で開いてください', url); }
}
function makeFix() {   // まちがえたつまずきだけで、同じ文を段階で追うプリント。単元・単語のやさしさは、採点したプリントに合わせる。前のプリントの問題は使わない
  const lv = markLevel(st.mk), m = st.mk, { on, per } = markPlan(m), qids = m.items.map(it => it.qid); if (!on.length) return;
  st.view = 'stumble';
  Object.assign(st, CFG_DEFAULT, { grade: 'all', stumbles: on.map(x => x.tag), types: ['choice_inline', 'fill_blank', 'rewrite', 'reorder'], order: 'stepSame', stepCount: per, query: '',
    weights: { ...st.weights, ...Object.fromEntries(on.map(x => [x.tag, Math.min(3, x.bad)])) }, wordMax: lv.wordMax, level: lv.level, scope: lv.units.length ? `only:${lv.units.map(u => u.id).join(',')}` : '',
    avoid: { label: '採点したプリント', families: new Set(qids.map(id => Q.get(id).family)), qids }, seed: String(Math.floor(Math.random() * 900000 + 100000)), printTitle: '', titleAuto: false, pane: 'paper' });
  countCache.key = ''; if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  render(); rebuild(); root.querySelector('.st-center').scrollIntoView();
}
window.addEventListener('hashchange', markFromHash);

// ---------- 問題のチェック（人が見て OK／要修正 とコメントを付ける。題材＝同じ英文から作った問題のまとまり）
const RV_STATUS = { ok: 'OK', fix: '要修正', recheck: '再確認', '': '未チェック' };   // 再確認：英文を直したので、もう一度見る
// AI が「問題なし」とした題材は、人が何も付けていなければ OK として扱う（2026-11-21〜。人が付けた印のほうが優先）
const aiOk = fam => !st.reviews[fam]?.status && st.ai?.families?.[fam]?.v === 'ok';
const statusOf = fam => st.reviews[fam]?.status || (aiOk(fam) ? 'ok' : '');
// AI のチェック（content/CHECK_POLICY.md）。AI の判定だけではプリントから外れない。人が見るのは「疑い」「要修正」
const AI_V = { ok: '問題なし', suspect: '疑い', fix: '要修正' };
const aiOf = fam => st.ai?.families?.[fam];
const aiAsk = fam => { const a = aiOf(fam); return !!a && a.v !== 'ok'; };
const aiTodo = fam => aiAsk(fam) && (!statusOf(fam) || statusOf(fam) === 'recheck');
// 要修正にするとき、人のコメントが空なら AI の指摘と直し案をコメントにする（書きかえてもよい）
function aiComment(fam) {
  const a = aiOf(fam); if (!a) return '';
  const pts = (a.patterns || []).map(id => st.ai.patterns[id]).filter(pt => pt && pt.status !== 'fixed');
  const parts = [];
  if (a.v !== 'ok' && a.note) parts.push(`【AI${a.reasons?.length ? '・' + a.reasons.join('・') : ''}】${a.note}${a.fix ? ` 直し案：${a.fix}` : ''}`);
  for (const pt of pts) parts.push(`【AI・まとめての指摘】${pt.title}`);
  return parts.join('\n');
}
function aiBadge(fam) {
  const a = aiOf(fam); if (!a) return '';
  if (a.v !== 'ok') return `<em class="st-rv-ai-tag ${a.v}">AI：${AI_V[a.v]}</em>`;
  return '';
}
function aiBox(fam) {
  const a = aiOf(fam); if (!a) return '';
  const pts = (a.patterns || []).map(id => st.ai.patterns[id]).filter(Boolean);
  const head = a.v !== 'ok' ? `AI の判定：<b>${AI_V[a.v]}</b>${a.reasons?.length ? `（${a.reasons.map(esc).join('・')}）` : ''}` : 'AI の判定：問題なし（人が何も付けなければ OK として扱います）';
  return `<div class="st-rv-ai ${a.v}"><p class="st-rv-ai-head">${head}</p>${a.note ? `<p>${esc(a.note)}</p>` : ''}${a.fix ? `<p class="st-rv-ai-fix">直し案：${esc(a.fix)}</p>` : ''}
    ${pts.map(pt => `<details class="st-rv-ai-pt"><summary>まとめての指摘：${esc(pt.title)}（${pt.count}題材）${pt.status === 'fixed' ? `<span class="st-rv-pt-fixed">${pt.auto ? '決まった直し方で直しました' : '直しました'} ${esc(pt.fixedAt)}</span>` : ''}</summary><p>${esc(pt.note)}</p>${pt.fix ? `<p class="st-rv-ai-fix">直し案：${esc(pt.fix)}</p>` : ''}</details>`).join('')}</div>`;
}
const fixCount = () => Object.values(st.reviews).filter(r => r.status === 'fix').length;
function setReviews(r) {
  st.reviews = r || {};
  GE.S.blockFamilies = new Set(Object.entries(st.reviews).filter(([, v]) => v.status === 'fix').map(([k]) => k));   // 要修正はプリントに入れない
  countCache.key = '';
}
let famIndex = null;
function families() {
  if (famIndex) return famIndex;
  const m = new Map();
  for (const q of Q.values()) {
    if (!q.family) continue;
    let f = m.get(q.family);
    if (!f) { f = { id: q.family, qs: [], en: q.en || q.prompt || '', ja: q.ja || '', unit: q.unit, added: false, tags: new Set() }; m.set(q.family, f); }
    f.qs.push(q); if (q.reviewStatus === 'desktop-added') f.added = true;
    for (const t of GE.tagsOf(q)) f.tags.add(t);
  }
  return (famIndex = [...m.values()]);
}
const famUnit = f => { const u = unitById(f.unit); return u ? unitLabel(u) : GE.questionUnit(f.qs[0]); };
const famTags = f => [...f.tags].map(t => GE.tagName(t)).join('、');
function reviewScope() { const r = st.rv; return families().filter(f => r.scope === 'all' || r.status === 'ai' || f.added).filter(f => !r.tag || f.tags.has(r.tag)); }   // 「AI から」は元からある問題も含める
function reviewList() {
  const r = st.rv, q = r.query.trim().toLowerCase();
  return reviewScope().filter(f => r.status === 'any' || (r.status === 'ai' ? aiTodo(f.id) : (r.status === 'todo' ? (!statusOf(f.id) || statusOf(f.id) === 'recheck') : r.status === 'more' ? !!st.reviews[f.id]?.more : statusOf(f.id) === r.status)))
    .filter(f => !q || f.en.toLowerCase().includes(q) || f.ja.includes(q) || (st.reviews[f.id]?.comment || '').includes(q));
}
function reviewMain() {
  const r = st.rv;
  if (!st.api) return head('問題のチェック', 'このMacのアプリから開いたときに使えます（結果をこのMacに保存するため）。');
  if (!st.reviewApi) return head('問題のチェック', 'メニューバーの「文」→「総合文法を終了」してから、総合文法.app を起動し直すと使えます。');
  const scope = reviewScope(), n = { ok: 0, fix: 0, recheck: 0, '': 0 }; let more = 0;
  for (const f of scope) { n[statusOf(f.id)]++; if (st.reviews[f.id]?.more) more++; }
  const tagIds = [...new Set((r.scope === 'all' || r.status === 'ai' ? families() : families().filter(f => f.added)).flatMap(f => [...f.tags]))].sort();
  const aiLeft = families().filter(f => aiTodo(f.id)).length, pts = Object.entries(st.ai?.patterns || {});
  const list = reviewList(), shown = list.slice(0, r.limit);
  const seg = (attr, cur, opts) => `<div class="st-seg" role="group">${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" ${attr}="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  return head('問題のチェック', '問題を1題材ずつ見て「OK」か「要修正」を付けます。要修正にした問題はプリントに入りません。「増やしたい」は、このタイプの問題を増やしたいときの印です。') + `
    ${st.newer ? `<div class="st-rv-newer" role="status">新しいチェック結果があります（Claude がビルドしました）。<button class="st-primary small" data-st-refresh>最新にする</button></div>` : ''}
    <div class="st-rv-phonebar"><button class="st-link st-rv-refresh" data-st-refresh title="ビルドした問題とAIの結果を読み直します（アプリの再起動は要りません）">最新にする</button><button class="st-rv-phone-btn" id="st-rv-phone" aria-expanded="${r.phoneOpen}">スマホでチェック${st.phone?.running ? '<span>オン</span>' : ''}</button></div>
    ${r.phoneOpen ? phonePanel() : ''}
    <div class="st-rv-progress"><span><b>${scope.length}</b>題材</span><span class="ok">OK <b>${n.ok}</b></span><span class="fix">要修正 <b>${n.fix}</b></span><span>未チェック <b>${n['']}</b></span>${n.recheck ? `<span class="recheck">再確認 <b>${n.recheck}</b></span>` : ''}<span class="more">増やしたい <b>${more}</b></span>${st.ai ? `<span class="ai">AI から 残り <b>${aiLeft}</b></span>` : ''}
      <div class="st-rv-bar" aria-hidden="true"><i class="ok" style="width:${scope.length ? n.ok / scope.length * 100 : 0}%"></i><i class="fix" style="width:${scope.length ? n.fix / scope.length * 100 : 0}%"></i></div></div>
    <div class="st-filters">
      ${seg('data-st-rv-scope', r.scope, [['added', '追加した問題'], ['all', 'すべての問題']])}
      ${seg('data-st-rv-status', r.status, [...(st.ai ? [['ai', 'AI から']] : []), ['todo', '未チェック'], ['fix', '要修正'], ['recheck', '再確認'], ['more', '増やしたい'], ['ok', 'OK'], ['any', 'すべて']])}
      <label class="st-rv-select">つまずき<select id="st-rv-tag"><option value="">すべて</option>${tagIds.map(t => `<option value="${t}" ${r.tag === t ? 'selected' : ''}>${esc(GE.tagName(t))}</option>`).join('')}</select></label>
    </div>
    ${r.status === 'ai' ? `<p class="st-meta st-rv-ai-help">AI がチェックした単元のうち、AI が「疑い」「要修正」とした題材です。人が OK か要修正を付けます。AI が問題なしとした題材は、そのまま OK になります（AI の判定だけではプリントから外れません）。</p>
      ${pts.length ? `<div class="st-rv-patterns"><h3>まとめての指摘（単元全体に共通。決まった直し方のものは先に直してあります。違っていたら Claude に伝えてください）</h3>${pts.map(([id, pt]) => `<details><summary>${esc(pt.title)}<small>${esc(pt.unit)}・${pt.count}題材</small>${pt.status === 'fixed' ? `<span class="st-rv-pt-fixed">${pt.auto ? '決まった直し方で直しました' : '直しました'} ${esc(pt.fixedAt)}</span>` : ''}</summary><p>${esc(pt.note)}</p>${pt.fix ? `<p class="st-rv-ai-fix">直し案：${esc(pt.fix)}</p>` : ''}</details>`).join('')}</div>` : ''}` : ''}
    <div class="st-search"><input id="st-rv-query" type="search" placeholder="英文・日本語・コメントで探す" value="${esc(r.query)}" aria-label="チェックする問題を探す"></div>
    <p class="st-meta">${list.length}題材${list.length > shown.length ? `（先頭の${shown.length}題材を表示）` : ''}<a class="st-link st-rv-csv" href="/api/reviews.csv" download>チェック結果をCSVで書き出す</a></p>
    <div class="st-rv-list" role="list">${shown.map(f => { const s = statusOf(f.id), c = st.reviews[f.id]?.comment; return `<button class="st-rv-row ${r.cur === f.id ? 'on' : ''}" role="listitem" data-st-rv-pick="${f.id}"><span class="st-rv-dot ${s || 'todo'}" title="${RV_STATUS[s]}"></span><span class="st-tmain"><b>${esc(f.en)}${aiBadge(f.id)}${st.reviews[f.id]?.more ? '<em class="st-rv-more-tag">増やしたい</em>' : ''}</b><small>${esc(famUnit(f))}・${esc(famTags(f) || 'つまずき未設定')}・${f.qs.length}形式</small>${c ? `<small class="st-rv-comment">${esc(c)}</small>` : ''}</span></button>`; }).join('') || '<p class="st-empty">この条件の題材はありません。</p>'}</div>
    ${list.length > shown.length ? '<button class="st-link" id="st-rv-more">さらに表示</button>' : ''}`;
}
function bindReview() {
  const m = $('#st-main'), r = st.rv;
  const again = () => { renderMain(); renderReviewDetail(); };
  m.querySelectorAll('[data-st-rv-scope]').forEach(b => b.onclick = () => { r.scope = b.dataset.stRvScope; r.tag = ''; r.limit = 100; again(); });
  m.querySelectorAll('[data-st-rv-status]').forEach(b => b.onclick = () => { r.status = b.dataset.stRvStatus; r.limit = 100; again(); });
  $('#st-rv-tag')?.addEventListener('change', e => { r.tag = e.target.value; r.limit = 100; again(); });
  $('#st-rv-more')?.addEventListener('click', () => { r.limit += 200; renderMain(); });
  const q = $('#st-rv-query'); let timer;
  if (q) q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { r.query = q.value; renderMain(); const i = $('#st-rv-query'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  m.querySelectorAll('[data-st-refresh]').forEach(b => b.onclick = refreshPage);
  $('#st-rv-phone')?.addEventListener('click', async () => { r.phoneOpen = !r.phoneOpen; if (r.phoneOpen) await loadPhone(); renderMain(); });
  $('#st-phone-on')?.addEventListener('click', () => setPhone({ on: true }));
  $('#st-phone-off')?.addEventListener('click', () => setPhone({ on: false }));
  $('#st-phone-key')?.addEventListener('click', () => { if (window.confirm('QR コードを作り直しますか？ 前に読み取ったスマホでは開けなくなります（もう一度読み取れば使えます）。')) setPhone({ newKey: true }); });
  m.querySelectorAll('[data-st-rv-pick]').forEach(b => b.onclick = () => { r.cur = b.dataset.stRvPick; m.querySelectorAll('.st-rv-row').forEach(x => x.classList.toggle('on', x === b)); renderReviewDetail(); });
}
function renderReviewDetail() {
  const p = $('#st-preview'); if (!p) return;
  const f = families().find(x => x.id === st.rv.cur);
  if (!f) { p.innerHTML = `<div class="st-pv-top"><h2>題材</h2></div><div class="st-pv-empty"><p>左の一覧から題材を選ぶと、<br>ここにすべての形式の問題が出ます。</p></div>`; return; }
  const rv = st.reviews[f.id] || {}, s = statusOf(f.id);
  const order = D.types.map(t => t.id), qs = [...f.qs].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  p.innerHTML = `<div class="st-pv-top"><div class="st-pv-title"><h2>${esc(f.en)}</h2><span class="st-rv-dot ${s || 'todo'}"></span><span>${RV_STATUS[s]}${aiOk(f.id) ? '（AI）' : ''}</span></div></div>
    <p class="st-rv-ja">${esc(f.ja)}</p>
    ${rv.prevEn ? `<p class="st-rv-prev">英文を直しました。直す前：<s>${esc(rv.prevEn)}</s>${rv.prevStatus ? `（${esc(RV_STATUS[rv.prevStatus] || '')}）` : ''}</p>` : ''}
    ${aiBox(f.id)}
    <p class="st-meta">${esc(famUnit(f))}<br>つまずき：${esc(famTags(f) || '未設定')}<br><span class="st-faint">題材ID ${esc(f.id)}${f.added ? '・このアプリで追加' : ''}</span></p>
    <div class="st-rv-judge">
      <div class="st-rv-buttons"><button class="st-rv-ok ${s === 'ok' ? 'on' : ''}" data-st-rv-set="ok">OK</button><button class="st-rv-fix ${s === 'fix' ? 'on' : ''}" data-st-rv-set="fix">要修正</button>${rv.status ? '<button class="st-link" data-st-rv-set="">未チェックに戻す</button>' : ''}</div>
      <button class="st-rv-more ${rv.more ? 'on' : ''}" id="st-rv-more-toggle" aria-pressed="${!!rv.more}">＋ このタイプの問題を増やしたい</button>
      <label class="st-rv-note">コメント（直したい点など）<textarea id="st-rv-comment" rows="3" maxlength="1000" placeholder="${aiComment(f.id) ? esc('空のまま「要修正」にすると、AI の指摘が入ります：\n' + aiComment(f.id)) : '例：選択肢の could も正解になりうる'}">${esc(rv.comment || '')}</textarea></label>
      <div class="st-rv-actions"><button class="st-link" id="st-rv-save-comment">コメントだけ保存</button><button class="st-primary small" id="st-rv-ok-next">OKにして次へ</button></div>
    </div>
    <div class="st-sheet worksheet st-rv-forms">${qs.map((q, i) => { const it = GE.prepare(q); return `<section class="st-rv-form"><h3>${esc(GE.TYPES.get(q.type) || q.type)}<small>${esc(q.id)}</small></h3>${GE.paperQuestion(it, i)}<div class="st-q-answer">${GE.paperAnswer(it, i)}</div></section>`; }).join('')}</div>`;
  p.scrollTop = 0;
  p.querySelectorAll('[data-st-rv-set]').forEach(b => b.onclick = () => saveReview(f, b.dataset.stRvSet, false));
  $('#st-rv-ok-next').onclick = () => saveReview(f, 'ok', true);
  $('#st-rv-save-comment').onclick = () => saveReview(f, s, false);
  $('#st-rv-more-toggle').onclick = () => saveReview(f, s, false, !rv.more);
}
async function saveReview(f, status, next, more = !!st.reviews[f.id]?.more) {
  let comment = ($('#st-rv-comment')?.value || '').trim();
  if (status === 'fix' && !comment && aiComment(f.id)) comment = aiComment(f.id);
  if (status === 'fix' && !comment && statusOf(f.id) !== 'fix' && !window.confirm('コメントなしで「要修正」にしますか？（どこを直すか書いておくと後で助かります）')) return;
  const before = reviewList().map(x => x.id), at = before.indexOf(f.id), toggled = more !== !!st.reviews[f.id]?.more;
  try {
    setReviews((await api('POST', '/api/reviews', { family: f.id, status, comment, more, en: f.en, unit: famUnit(f), tags: famTags(f) })).reviews);
  } catch (e) { GE.toast(e.message); return; }
  const after = reviewList().map(x => x.id);
  if (next || !after.includes(f.id)) {   // 次の題材へ（一覧から消えたときも次へ進む）
    const rest = before.slice(at + 1).find(id => after.includes(id) && id !== f.id);
    st.rv.cur = rest || null;
  }
  GE.toast(toggled ? (more ? '「増やしたい」の印を付けました。' : '「増やしたい」の印を外しました。') : `${RV_STATUS[status]}${comment ? '（コメントあり）' : ''}にしました。`);
  render();
  document.querySelector('.st-rv-row.on')?.scrollIntoView({ block: 'nearest' });
}

// スマホでチェック：Mac がスマホ用の入口（ポート 8022）を開き、QR コードで合言葉を渡す
async function loadPhone() { try { st.phone = await api('GET', '/api/phone'); } catch { st.phone = { error: 'このサーバーでは使えません。総合文法.app を起動し直してください。' }; } }
async function setPhone(body) { try { st.phone = await api('POST', '/api/phone', body); } catch (e) { GE.toast(e.message); } renderMain(); }
function phonePanel() {
  const p = st.phone || {};
  if (p.running && p.url) return `<div class="st-rv-phone"><div class="st-rv-qr">${window.makeQRSvg(p.url, 5)}</div><div>
      <h2>スマホのカメラで読み取ってください</h2>
      <p>スマホを Mac と<b>同じ Wi-Fi</b> につないでから読み取ります。チェック用の画面が開き、結果はこの Mac に保存されます（この画面にもすぐ反映）。</p>
      <p class="st-rv-url">${esc(p.url)}</p>
      <div class="st-card-actions"><button id="st-phone-off">止める</button><button class="st-link" id="st-phone-key">QR コードを作り直す</button></div>
      <p class="st-note">QR コードを持つ端末だけが開けます。使わないときは「止める」。ファイアウォールの確認が出たら「許可」を選んでください。</p></div></div>`;
  return `<div class="st-rv-phone"><div><h2>スマホで速くチェックする</h2>
      <p>オンにすると QR コードが出ます。スマホで読み取ると、大きなボタンで OK／要修正・増やしたい を付けられる画面が開きます。</p>
      ${p.error ? `<p class="st-warn">${esc(p.error)}</p>` : ''}
      <button class="st-primary small" id="st-phone-on">スマホでチェックを始める</button></div></div>`;
}
// ---------- 最新にする（ビルドの後、アプリを再起動しなくても新しい問題・AI の結果を出す）
let stamp = null, refreshed = false;
const getStamp = () => fetch('build-stamp.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => j?.builtAt || null).catch(() => null);
function refreshPage() {   // 開いている画面と絞り込みを覚えてから読み直す
  const r = st.rv;
  try { sessionStorage.setItem('st-refresh', JSON.stringify({ view: st.view, rv: { scope: r.scope, status: r.status, tag: r.tag, query: r.query, cur: r.cur } })); } catch { /* 覚えられなくても読み直す */ }
  location.reload();
}
async function checkStamp() {
  if (st.view !== 'review' || st.newer) return;
  const now = await getStamp();
  if (stamp && now && now !== stamp) { st.newer = true; renderMain(); }
}
setInterval(() => { if (document.visibilityState === 'visible') checkStamp(); }, 30000);
window.addEventListener('focus', async () => {   // スマホで付けたチェックを、Mac の画面に戻ったときに読み直す
  checkStamp();
  if (st.view !== 'review' || !st.reviewApi) return;
  const draft = $('#st-rv-comment')?.value, cur = st.rv.cur;   // 書きかけのコメントは消さない
  try { setReviews((await api('GET', '/api/reviews')).reviews || {}); } catch { return; }
  render();
  if (draft !== undefined && st.rv.cur === cur && $('#st-rv-comment')) $('#st-rv-comment').value = draft;
});

// ---------- start
try {
  const saved = JSON.parse(sessionStorage.getItem('st-refresh') || 'null'); sessionStorage.removeItem('st-refresh');
  if (saved) { st.view = saved.view === 'unit' ? 'range' : saved.view; Object.assign(st.rv, saved.rv); refreshed = true; }
} catch { /* 前の画面を覚えていなくても動く */ }
getStamp().then(v => { stamp = v; });
if (!markFromHash()) { render(); rebuild(); }
loadStores().then(() => { render(); if (isMake()) renderPreview(); });
})();
