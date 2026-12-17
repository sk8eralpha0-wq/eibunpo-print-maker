// 総合文法（デスクトップ版）の画面：左＝作り方、中央＝選ぶ、右＝出来上がるプリント。
// 問題の選び方・印刷のレイアウト・画面練習は app.js（Ver.2）の仕組みをそのまま使う（window.GE）。
(() => {
'use strict';
const GE = window.GE, D = GE.D, Q = GE.Q;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const root = $('#studio'), legacy = $('#legacy');
const PUBLIC = !!window.PUBLIC_SITE;
try { const l = localStorage.getItem('grammar-print-layout'); if (l === 'drill' || l === 'card') GE.S.layout = l; } catch { /* 保存できないブラウザ */ }   // 公開ページ（GitHub Pages）で開いているとき
const COUNTS = [10, 20, 30, 50];
const GRADES = [['all', '全学年'], [1, '中1'], [2, '中2'], [3, '中3']];
const STUMBLE_TYPES = D.types.filter(t => t.id !== 'word_form').map(t => t.id);
const UNIT_TYPES = ['choice_inline', 'fill_blank', 'reorder', 'rewrite'];
const unitById = id => D.units.find(u => u.id === id);
const unitLabel = u => `中${u.grade}・${u.title}`;

const st = {
  view: 'stumble',            // stumble | unit | range | presets | history | review
  grade: 'all', stumbles: [], query: '', browse: 'grammar',
  unitGrade: 1, unit: null, rangeGrade: 1, range: [],
  count: 20, types: null, collection: null, order: null, seed: '100001',
  printTitle: '',             // プリントの題名（先生が入れる。空欄なら題名なし）
  typeCounts: null,           // 形式ごとの問題数 {形式ID: 問題数}。null なら全体の問題数（10・20・30・50問）で選ぶ
  items: [], plan: null, title: '', undo: [], showAnswers: false, paper: 'A4', output: 'both',
  avoid: null,                // {label, families:Set} 前回と違う問題で
  fixed: false,               // 記録から開いたプリント（条件を変えるまで作り直さない）
  presets: [], history: [], api: false, advanced: false,
  reviews: {},                // 題材ID → {status:'ok'|'fix'|'', comment, updatedAt}（このMacに保存）
  rv: { scope: 'added', tag: '', status: 'todo', query: '', limit: 100, cur: null, phoneOpen: false },
  phone: null,                // スマホでチェック {on, running, url, error}
};
const isStepOrder = () => st.order === 'step' || st.order === 'stepSame';
const customOn = () => !!st.typeCounts && !isStepOrder();
const typeCount = t => st.typeCounts?.[t] ?? 5;
const customTotal = () => typesFor(st.view).reduce((n, t) => n + typeCount(t), 0);
function startCustom() {   // 今の問題数を、選んでいる形式に均等に分けて始める
  const ts = typesFor(st.view), base = Math.floor(st.count / ts.length), rest = st.count % ts.length;
  st.typeCounts = Object.fromEntries(ts.map((t, i) => [t, base + (i < rest ? 1 : 0)]));
}
const hasSide = () => isMake() || st.view === 'review';
const isMake = () => ['stumble', 'unit', 'range'].includes(st.view);
const typesFor = mode => st.types || (mode === 'stumble' ? STUMBLE_TYPES : UNIT_TYPES);
const collectionFor = () => 'all';   // 2026-12-17：問題集はいつも全収録（厳選セットはなくした）
const hasSelection = () => st.view === 'stumble' ? st.stumbles.length > 0 : st.view === 'unit' ? !!st.unit : st.view === 'range' ? st.range.length > 0 : false;

// ---------- engine bridge
function applyToEngine() {
  const S = GE.S, mode = st.view;
  if (mode === 'stumble') {
    GE.applyGoal('stumble');
    Object.assign(S, { stumbles: [...st.stumbles], stumbleGrade: st.grade, stumbleUnit: 'all', axes: [], level: 'all' });
  } else if (mode === 'unit') {
    GE.applyGoal('practice');
    const u = unitById(st.unit);
    Object.assign(S, { units: [st.unit], grade: u.grade, shape: 'all', point: 'all', level: 'all' });
  } else {
    GE.applyGoal('exam');
    const gs = new Set(st.range.map(id => unitById(id).grade));
    Object.assign(S, { units: [...st.range], grade: gs.size === 1 ? [...gs][0] : 'all', level: 'all' });
    for (const id of st.range) S.weights[id] = 1;
  }
  S.types = [...typesFor(mode)];
  S.collection = collectionFor(mode);
  S.order = st.order || 'format';   // 2026-12-17：どの画面も既定は形式ごと
  S.count = st.count; S.seed = st.seed;
  S.custom = customOn();
  if (S.custom) S.counts = Object.fromEntries(D.types.map(t => [t.id, S.types.includes(t.id) ? typeCount(t.id) : 0]));
  S.avoidFamilies = st.avoid ? st.avoid.families : null;
  S.quizMode = 'practice';
}
function makeTitle() {
  if (st.view === 'stumble') return GE.title();
  if (st.view === 'unit') return `単元練習：${unitLabel(unitById(st.unit))}`;
  const names = st.range.map(id => unitById(id).title);
  return `テスト：${names.slice(0, 3).join('／')}${names.length > 3 ? ` ほか${names.length - 3}単元` : ''}`;
}
function rebuild() {
  st.fixed = false; st.undo = [];
  if (!isMake() || !hasSelection()) { st.items = []; st.plan = null; st.title = ''; renderPreview(); return; }
  applyToEngine();
  GE.resetEdits();
  st.plan = GE.buildSet();
  st.items = st.plan.items;
  st.title = makeTitle();
  renderPreview();
  const j = $('#st-jump'); if (j) j.textContent = `プリントを見る（${st.items.length}問）`;
}

// ---------- counts for the lists
let countCache = { key: '', tag: new Map(), unitTag: new Map() };
function counts() {
  const key = [st.grade, typesFor('stumble').join(), collectionFor('stumble')].join('|');
  if (countCache.key === key) return countCache;
  const tag = new Map(), unitTag = new Map(), types = new Set(typesFor('stumble')), col = collectionFor('stumble');
  for (const q of D.questions) {
    if (q.section === 'entrance' || !types.has(q.type)) continue;
    if (st.grade !== 'all' && q.grade !== st.grade) continue;
    if (col === 'curated' && !q.curated) continue;
    for (const t of GE.tagsOf(q)) {
      if (!tag.has(t)) tag.set(t, new Set()); tag.get(t).add(q.family);
      const k = q.unit + '|' + t; if (!unitTag.has(k)) unitTag.set(k, new Set()); unitTag.get(k).add(q.family);
    }
  }
  countCache = { key, tag, unitTag };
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
  root.innerHTML = `<aside class="st-nav" aria-label="メニュー">
    <div class="st-brand"><span class="st-mark" aria-hidden="true"></span><div><b>総合文法</b><small>プリント作成</small></div></div>
    <div class="st-nav-label">プリントを作る</div>
    ${navButton('stumble', 'つまずきから')}${navButton('unit', '単元から')}${navButton('range', 'テスト範囲から')}
    <div class="st-nav-label">記録</div>
    ${navButton('presets', '保存した条件', st.presets.length)}${navButton('history', '作ったプリント', st.history.length)}
    ${PUBLIC ? '' : `<div class="st-nav-label">問題の管理</div>
    ${navButton('review', '問題のチェック', fixCount() ? `要修正 ${fixCount()}` : 0)}`}
    <div class="st-nav-spacer"></div>
    <button class="st-nav-item st-nav-more" id="st-legacy">その他の機能<small>画面練習の設定・変形練習・入試実戦</small></button>
  </aside>
  <section class="st-main" id="st-main"></section>
  <section class="st-preview" id="st-preview" ${hasSide() ? '' : 'hidden'}></section>`;
  root.classList.toggle('st-wide', !hasSide());
  root.querySelectorAll('[data-st-view]').forEach(b => b.onclick = () => { switchView(b.dataset.stView); });
  $('#st-legacy').onclick = openLegacy;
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
  st.view = v; st.advanced = false;
  if (isMake()) { render(); rebuild(); } else { render(); }
  root.querySelector('#st-main').scrollTop = 0;
}

// ---------- center column
function renderMain() {
  const m = $('#st-main');
  if (st.view === 'stumble') m.innerHTML = stumbleMain();
  else if (st.view === 'unit') m.innerHTML = unitMain();
  else if (st.view === 'range') m.innerHTML = rangeMain();
  else if (st.view === 'presets') m.innerHTML = presetsMain();
  else if (st.view === 'review') { m.innerHTML = reviewMain(); bindReview(); return; }
  else m.innerHTML = historyMain();
  if (isMake()) m.insertAdjacentHTML('beforeend', `<button class="st-jump" id="st-jump">プリントを見る${st.items.length ? `（${st.items.length}問）` : ''}</button>`);
  bindMain();
}
function head(title, sub) { return `<header class="st-head"><h1>${title}</h1><p>${sub}</p></header>`; }
function gradeTabs(cur, attr, withAll = true) {
  return `<div class="st-seg" role="group" aria-label="学年">${GRADES.filter(([g]) => withAll || g !== 'all').map(([g, l]) => `<button class="${cur === g ? 'on' : ''}" ${attr}="${g}" aria-pressed="${cur === g}">${l}</button>`).join('')}</div>`;
}
function stumbleMain() {
  return head('つまずきから作る', '答案で見つけたつまずきを選ぶと、右にプリントができます。') +
    `${st.stumbles.length ? `<div class="st-picked"><span class="st-picked-label">選んだつまずき</span>${st.stumbles.map(t => `<button class="st-chip" data-st-unpick="${t}" aria-label="${esc(GE.tagName(t))}を外す">${esc(GE.tagName(t))}<span aria-hidden="true">×</span></button>`).join('')}<button class="st-link" id="st-clear">すべて外す</button></div>` : ''}
    <div class="st-search"><input id="st-query" type="search" value="${esc(st.query)}" placeholder="受け身、三単現、関係代名詞、because など" aria-label="つまずきを探す" autocomplete="off"></div>
    <div class="st-filters">${gradeTabs(st.grade, 'data-st-grade')}<div class="st-seg" role="group" aria-label="並べ方"><button class="${st.browse === 'grammar' ? 'on' : ''}" data-st-browse="grammar">文法ごと</button><button class="${st.browse === 'book' ? 'on' : ''}" data-st-browse="book">教科書の単元ごと</button></div></div>
    <div id="st-list" class="st-list">${stumbleList()}</div>${advancedMarkup('stumble')}`;
}
function stumbleList() {
  const c = counts(), stq = GE.searchTargets(st.query), hit = t => GE.tagMatches(t, stq);
  const row = (t, n) => { const on = st.stumbles.includes(t); return `<button class="st-row ${on ? 'on' : ''}" data-st-pick="${t}" aria-pressed="${on}" ${!n && !on ? 'disabled' : ''}><span class="st-check" aria-hidden="true"></span><span class="st-row-text">${esc(GE.tagName(t))}</span><span class="st-row-n">${n ? n : 'なし'}</span></button>`; };
  let groups;
  if (st.browse === 'book') {
    groups = D.units.filter(u => st.grade === 'all' || u.grade === st.grade).map(u => ({ title: unitLabel(u), rows: GE.SD.tags.map(x => x.id).filter(t => GE.UNIT_TAGS.get(u.id)?.has(t) && hit(t)).map(t => [t, c.unitTag.get(u.id + '|' + t)?.size || 0]).filter(([t, n]) => n || st.stumbles.includes(t)) }));
  } else {
    groups = GE.SD.units.map(u => ({ title: u.name, rows: u.tags.filter(hit).map(t => [t, c.tag.get(t)?.size || 0]).filter(([t, n]) => n || st.stumbles.includes(t)) }));
  }
  groups = groups.filter(g => g.rows.length);
  if (!groups.length) return `<p class="st-empty">見つかりませんでした。言い方を変えるか、学年を「全学年」にしてください。</p>`;
  return groups.map(g => `<section class="st-group"><h2>${esc(g.title)}</h2><div class="st-rows">${g.rows.map(([t, n]) => row(t, n)).join('')}</div></section>`).join('') +
    `<p class="st-note">数字は題材（英文）の数です。分類が確定した問題だけが出ます。</p>`;
}
function unitMain() {
  const list = D.units.filter(u => u.grade === st.unitGrade);
  return head('単元から作る', '教科書の単元を1つ選ぶと、その単元の練習プリントができます。') +
    `<div class="st-filters">${gradeTabs(st.unitGrade, 'data-st-ugrade', false)}</div>
    <div class="st-rows st-units">${list.map(u => { const on = st.unit === u.id; return `<button class="st-row ${on ? 'on' : ''}" data-st-unit="${u.id}" aria-pressed="${on}"><span class="st-radio" aria-hidden="true"></span><span class="st-row-no">${String(u.order).padStart(2, '0')}</span><span class="st-row-text">${esc(u.title)}<small>${esc(u.topics?.[0] || '')}</small></span></button>`; }).join('')}</div>${advancedMarkup('unit')}`;
}
function rangeMain() {
  const list = D.units.filter(u => u.grade === st.rangeGrade);
  return head('テスト範囲から作る', '範囲の単元をいくつか選ぶと、単元を同じ割合で混ぜたテストができます。') +
    `${st.range.length ? `<div class="st-picked"><span class="st-picked-label">範囲（${st.range.length}単元）</span>${st.range.map(id => `<button class="st-chip" data-st-runit="${id}" aria-label="${esc(unitLabel(unitById(id)))}を外す">${esc(unitLabel(unitById(id)))}<span aria-hidden="true">×</span></button>`).join('')}<button class="st-link" id="st-clear">すべて外す</button></div>` : ''}
    <div class="st-filters">${gradeTabs(st.rangeGrade, 'data-st-rgrade', false)}<button class="st-link" id="st-range-all">この学年をすべて選ぶ</button></div>
    <div class="st-rows st-units">${list.map(u => { const on = st.range.includes(u.id); return `<button class="st-row ${on ? 'on' : ''}" data-st-runit="${u.id}" aria-pressed="${on}"><span class="st-check" aria-hidden="true"></span><span class="st-row-no">${String(u.order).padStart(2, '0')}</span><span class="st-row-text">${esc(u.title)}</span><span class="st-row-n">${unitFamilies(u.id)}</span></button>`; }).join('')}</div>${advancedMarkup('range')}`;
}
function advancedMarkup(mode) {
  const types = typesFor(mode), col = collectionFor(mode), order = st.order || 'format';
  return `<details class="st-advanced" ${st.advanced ? 'open' : ''}><summary>詳しい設定</summary>
    <div class="st-adv-grid">
      <fieldset><legend>問題形式</legend><div class="st-checks">${D.types.filter(t => t.id !== 'word_form').map(t => `<label><input type="checkbox" data-st-type="${t.id}" ${types.includes(t.id) ? 'checked' : ''}> ${esc(t.label)}</label>`).join('')}</div></fieldset>
      <label class="st-field">出題順<select id="st-order">${[['format', '形式ごとにまとめる'], ['step', 'ステップアップ（やさしい形式から）'], ['stepSame', 'ステップアップ（同じ文で段階を追う）'], ['mixed', '混ぜる']].map(([v, l]) => `<option value="${v}" ${order === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div><p class="st-note">ここを変えなくても、ふつうは問題ありません。</p></details>`;
}
function bindMain() {
  const m = $('#st-main');
  m.querySelectorAll('[data-st-pick]').forEach(b => b.onclick = () => { toggle(st.stumbles, b.dataset.stPick); st.avoid = null; renderMain(); rebuild(); });
  m.querySelectorAll('[data-st-unpick]').forEach(b => b.onclick = () => { toggle(st.stumbles, b.dataset.stUnpick); renderMain(); rebuild(); });
  m.querySelectorAll('[data-st-grade]').forEach(b => b.onclick = () => { st.grade = b.dataset.stGrade === 'all' ? 'all' : Number(b.dataset.stGrade); renderMain(); rebuild(); });
  m.querySelectorAll('[data-st-browse]').forEach(b => b.onclick = () => { st.browse = b.dataset.stBrowse; renderMain(); });
  m.querySelectorAll('[data-st-ugrade]').forEach(b => b.onclick = () => { st.unitGrade = Number(b.dataset.stUgrade); renderMain(); });
  m.querySelectorAll('[data-st-unit]').forEach(b => b.onclick = () => { st.unit = b.dataset.stUnit; st.avoid = null; renderMain(); rebuild(); });
  m.querySelectorAll('[data-st-rgrade]').forEach(b => b.onclick = () => { st.rangeGrade = Number(b.dataset.stRgrade); renderMain(); });
  m.querySelectorAll('[data-st-runit]').forEach(b => b.onclick = () => { toggle(st.range, b.dataset.stRunit); st.avoid = null; renderMain(); rebuild(); });
  $('#st-range-all')?.addEventListener('click', () => { const ids = D.units.filter(u => u.grade === st.rangeGrade).map(u => u.id); const all = ids.every(id => st.range.includes(id)); st.range = st.range.filter(id => !ids.includes(id)); if (!all) st.range.push(...ids); renderMain(); rebuild(); });
  $('#st-clear')?.addEventListener('click', () => { if (st.view === 'stumble') st.stumbles = []; else st.range = []; renderMain(); rebuild(); });
  const q = $('#st-query'); let timer;
  if (q) q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { st.query = q.value; $('#st-list').innerHTML = stumbleList(); bindList(); }, 200); };
  bindList();
  $('#st-jump')?.addEventListener('click', () => $('#st-preview').scrollIntoView({ behavior: 'smooth' }));
  const adv = m.querySelector('.st-advanced');
  if (adv) {
    adv.addEventListener('toggle', () => { st.advanced = adv.open; });
    adv.querySelectorAll('[data-st-type]').forEach(b => b.onchange = () => { const cur = [...typesFor(st.view)]; toggle(cur, b.dataset.stType); st.types = cur.length ? cur : null; countCache.key = ''; renderMain(); rebuild(); });
    $('#st-order').onchange = e => { st.order = e.target.value; rebuild(); };
  }
  m.querySelectorAll('[data-st-open-preset]').forEach(b => b.onclick = () => openPreset(st.presets[Number(b.dataset.stOpenPreset)]));
  m.querySelectorAll('[data-st-del-preset]').forEach(b => b.onclick = () => deletePreset(st.presets[Number(b.dataset.stDelPreset)]));
  m.querySelectorAll('[data-st-reprint]').forEach(b => b.onclick = () => openHistory(st.history[Number(b.dataset.stReprint)], false));
  m.querySelectorAll('[data-st-fresh]').forEach(b => b.onclick = () => openHistory(st.history[Number(b.dataset.stFresh)], true));
  m.querySelectorAll('[data-st-del-history]').forEach(b => b.onclick = () => deleteHistory(st.history[Number(b.dataset.stDelHistory)]));
}
function bindList() {
  $('#st-list')?.querySelectorAll('[data-st-pick]').forEach(b => b.onclick = () => { toggle(st.stumbles, b.dataset.stPick); st.avoid = null; renderMain(); rebuild(); });
}
function toggle(a, v) { const i = a.indexOf(v); if (i < 0) a.push(v); else a.splice(i, 1); }

// ---------- right column: the print itself
function renderPreview() {
  const p = $('#st-preview'); if (!p || !isMake()) return;
  const n = st.items.length, plan = st.plan;
  const stepOn = isStepOrder(), custom = customOn();
  const typeRow = custom ? `<div class="st-type-counts" role="group" aria-label="形式ごとの問題数">${typesFor(st.view).map(t => { const want = typeCount(t), got = plan?.got?.[t]; const short = hasSelection() && !st.fixed && got !== undefined && got < want; return `<label class="${short ? 'short' : ''}"><span>${esc(D.types.find(x => x.id === t).label)}</span><input type="number" min="0" max="50" inputmode="numeric" data-st-tcount="${t}" value="${want}">問${short ? `<small>（${got}問まで）</small>` : ''}</label>`; }).join('')}<span class="st-type-total">計${customTotal()}問</span></div>` : '';
  const countSeg = stepOn ? `<div class="st-count-note">各段10問${plan?.steps ? `（${plan.steps}段・計${plan.steps * 10}問）` : ''}</div>` : `<div class="st-seg st-count" role="group" aria-label="問題数">${COUNTS.map(c => `<button class="${!custom && st.count === c ? 'on' : ''}" data-st-count="${c}" aria-pressed="${!custom && st.count === c}">${c}問</button>`).join('')}<button class="${custom ? 'on' : ''}" id="st-custom" aria-pressed="${custom}" title="問題形式ごとに問題数を決める">形式ごと</button></div>`;
  if (!hasSelection()) {
    p.innerHTML = `<div class="st-pv-top"><h2>プリント</h2>${countSeg}</div>${typeRow}<div class="st-pv-empty"><p>${st.view === 'stumble' ? 'つまずき' : st.view === 'unit' ? '単元' : '範囲の単元'}を選ぶと、<br>ここにプリントができます。</p></div>`;
    bindPreview(); return;
  }
  const notes = [];
  if (plan?.issue) notes.push(`<p class="st-warn">${esc(plan.issue)}</p>`);
  else if (plan && n < plan.requested && !st.fixed) notes.push(`<p class="st-warn">条件に合う問題が${n}問しかありません（指定は${plan.requested}問）。同じ英文は重ねません。</p>`);
  if (st.view === 'stumble' && plan?.perTag && st.stumbles.length > 1 && !st.fixed) notes.push(`<p class="st-meta">${st.stumbles.map(t => `${esc(GE.tagName(t))} ${plan.perTag[t] ?? 0}問`).join('　')}</p>`);
  if (st.avoid) notes.push(`<p class="st-meta st-avoid">${esc(st.avoid.label)}の問題を除いています <button class="st-link" id="st-avoid-off">除かない</button></p>`);
  if (st.fixed) notes.push(`<p class="st-meta">記録から開いた、前回と同じプリントです。条件を変えると作り直します。</p>`);
  p.innerHTML = `<div class="st-pv-top"><div class="st-pv-title"><h2>${esc(st.title)}</h2><span>${n}問</span></div>${countSeg}</div>${typeRow}${notes.join('')}
    <div class="st-pv-tools"><button class="st-link" id="st-shuffle">別の問題にする</button><label class="st-toggle"><input type="checkbox" id="st-answers" ${st.showAnswers ? 'checked' : ''}> 解答も表示</label>${st.undo.length ? '<button class="st-link" id="st-undo">元に戻す</button>' : ''}</div>
    <div class="st-sheet worksheet">${(heads => st.items.map((it, i) => `${GE.S.layout === 'drill' && i > 0 && i % 10 === 0 ? `<div class="st-sheet-break">${i / 10 + 1}枚目（1枚10問）</div>` : ''}${heads[i].head}<div class="st-q"><div class="st-q-body">${GE.paperItem(it, i, heads[i])}${st.showAnswers ? `<div class="st-q-answer">${GE.paperAnswer(it, i, heads[i].answerLabel)}</div>` : ''}</div><div class="st-q-actions"><button data-st-replace="${i}" title="同じ条件の別の問題にする">差し替え</button><button data-st-remove="${i}" title="この問題を外す">外す</button></div></div>`).join(''))(GE.sectionHeads(st.items)) || '<p class="st-empty">問題がありません。条件を変えてください。</p>'}</div>
    <div class="st-pv-bottom">
      <label class="st-title-field">題名<input id="st-print-title" type="text" maxlength="40" placeholder="空欄なら題名を入れません" value="${esc(st.printTitle)}"></label>
      <div class="st-print-opts"><label>用紙<select id="st-paper"><option ${st.paper === 'A4' ? 'selected' : ''}>A4</option><option ${st.paper === 'B5' ? 'selected' : ''}>B5</option></select></label><label>形<select id="st-layout"><option value="drill" ${GE.S.layout === 'drill' ? 'selected' : ''}>ドリル（大問ごと）</option><option value="card" ${GE.S.layout === 'card' ? 'selected' : ''}>カード（1問ずつ）</option></select></label><label>印刷する内容<select id="st-output">${[['both', '問題と解答・解説'], ['both_plain', '問題と解答（解説なし）'], ['questions', '問題だけ'], ['answers', '解答・解説だけ'], ['answers_plain', '解答だけ（解説なし）']].map(([v, l]) => `<option value="${v}" ${st.output === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <button class="st-primary" id="st-print" ${n ? '' : 'disabled'}>印刷する</button>
      <div class="st-secondary"><button id="st-practice" ${n ? '' : 'disabled'}>画面で解く</button>${st.api ? '<button id="st-save">条件を保存</button>' : ''}</div>
    </div>`;
  bindPreview();
}
function bindPreview() {
  const p = $('#st-preview');
  p.querySelectorAll('[data-st-count]').forEach(b => b.onclick = () => { st.count = Number(b.dataset.stCount); st.typeCounts = null; rebuild(); });
  $('#st-custom')?.addEventListener('click', () => { if (!st.typeCounts) startCustom(); rebuild(); });
  p.querySelectorAll('[data-st-tcount]').forEach(b => b.onchange = () => { st.typeCounts = { ...st.typeCounts, [b.dataset.stTcount]: Math.max(0, Math.min(50, Math.floor(Number(b.value) || 0))) }; rebuild(); });
  $('#st-shuffle')?.addEventListener('click', () => { st.seed = String(Math.floor(Math.random() * 900000 + 100000)); rebuild(); });
  $('#st-answers')?.addEventListener('change', e => { st.showAnswers = e.target.checked; renderPreview(); });
  $('#st-undo')?.addEventListener('click', () => { const last = st.undo.pop(); if (last) { st.items = last; renderPreview(); } });
  $('#st-avoid-off')?.addEventListener('click', () => { st.avoid = null; rebuild(); });
  $('#st-layout')?.addEventListener('change', e => { GE.S.layout = e.target.value; try { localStorage.setItem('grammar-print-layout', GE.S.layout); } catch {} renderPreview(); });
  $('#st-paper')?.addEventListener('change', e => { st.paper = e.target.value; });
  $('#st-output')?.addEventListener('change', e => { st.output = e.target.value; });
  $('#st-print-title')?.addEventListener('input', e => { st.printTitle = e.target.value; });
  $('#st-print')?.addEventListener('click', printNow);
  $('#st-practice')?.addEventListener('click', practiceNow);
  $('#st-save')?.addEventListener('click', savePreset);
  p.querySelectorAll('[data-st-replace]').forEach(b => b.onclick = () => replaceItem(Number(b.dataset.stReplace)));
  p.querySelectorAll('[data-st-remove]').forEach(b => b.onclick = () => { const i = Number(b.dataset.stRemove); st.undo.push(st.items.slice()); GE.S.excluded.add(Q.get(st.items[i].qid).family); st.items = st.items.filter((_, k) => k !== i); renderPreview(); });
}
function replaceItem(i) {
  applyToEngine();
  GE.S.set = st.items;
  const used = new Set(st.items.map(it => Q.get(it.qid).family));
  const pool = GE.replacementPool(i).filter(q => !used.has(q.family));
  if (!pool.length) { GE.toast('同じ条件で差し替えられる別の問題がありません。'); return; }
  const q = pool[Math.floor(Math.random() * pool.length)];
  st.undo.push(st.items.slice());
  GE.S.excluded.add(Q.get(st.items[i].qid).family);
  const focus = st.items[i].focus;
  st.items = st.items.map((it, k) => k === i ? { ...GE.prepare(q), ...(focus ? { focus } : {}) } : it);
  renderPreview();
}

// ---------- print / practice
function printNow() {
  if (!st.items.length) return;
  Object.assign(GE.S, { set: st.items, setTitle: st.title, paper: st.paper, output: st.output.replace('_plain', ''), answerDetail: !st.output.endsWith('_plain'), printTitle: st.printTitle.trim(), seed: st.seed });
  GE.setPrint(GE.printMarkup());
  window.print();
  saveHistory();
}
function practiceNow() {
  if (!st.items.length) return;
  Object.assign(GE.S, { set: st.items, setTitle: st.title, quizMode: 'practice', studioPractice: true, returnView: 'home' });
  showLegacy();
  GE.startSession(st.items);
}
function openLegacy() {
  if (isMake() && hasSelection()) applyToEngine();
  Object.assign(GE.S, { studioPractice: false, easy: false, view: 'builder' });
  showLegacy(); GE.render(); window.scrollTo(0, 0);
}
function showLegacy() { root.hidden = true; legacy.hidden = false; document.body.classList.remove('studio-on'); window.scrollTo(0, 0); }
function showStudio() { legacy.hidden = true; root.hidden = false; document.body.classList.add('studio-on'); }
window.STUDIO = { returnFromPractice() { showStudio(); renderPreview(); } };
$('#legacy-back').onclick = () => { GE.S.studioPractice = false; showStudio(); render(); if (isMake()) rebuild(); };

// ---------- saved conditions / history (this Mac only)
const snapshot = () => ({ view: st.view, grade: st.grade, stumbles: [...st.stumbles], browse: st.browse, unitGrade: st.unitGrade, unit: st.unit, rangeGrade: st.rangeGrade, range: [...st.range], count: st.count, types: st.types, collection: st.collection, order: st.order, typeCounts: st.typeCounts ? { ...st.typeCounts } : null, printTitle: st.printTitle.trim() });
function restore(s) {
  for (const k of ['view', 'grade', 'stumbles', 'browse', 'unitGrade', 'unit', 'rangeGrade', 'range', 'count', 'types', 'collection', 'order']) if (s[k] !== undefined) st[k] = Array.isArray(s[k]) ? [...s[k]] : s[k];
  st.typeCounts = s.typeCounts ? { ...s.typeCounts } : null;
  st.printTitle = s.printTitle || '';
  if (PUBLIC && st.view === 'review') st.view = 'stumble';
  countCache.key = '';
}
function fromLegacy(state) {   // 以前の画面で保存した条件を読み替える
  if (state.goal === 'stumble') return { view: 'stumble', stumbles: state.stumbles || [], grade: state.stumbleGrade ?? 'all', count: state.count || 20 };
  if (state.goal === 'exam') return { view: 'range', range: state.units || [], count: state.count || 20 };
  return { view: 'unit', unit: (state.units || [])[0] || null, count: state.count || 20 };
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
  restore(p.state.studio || fromLegacy(p.state)); st.avoid = null; st.seed = '100001';
  if (!isMake()) st.view = 'stumble';
  render(); rebuild(); GE.toast(`「${p.name}」を開きました。`);
}
function presetSummary(s) {
  if (s.view === 'stumble') return `つまずき：${(s.stumbles || []).map(t => GE.tagName(t)).join('、')}`;
  if (s.view === 'unit') return s.unit ? `単元：${unitLabel(unitById(s.unit))}` : '';
  return `範囲：${(s.range || []).map(id => unitById(id)?.title).join('、')}`;
}
function presetsMain() {
  if (!st.api) return head('保存した条件', 'このMacのアプリから開いたときに使えます。');
  return head('保存した条件', 'よく使う条件です。開くと、すぐにプリントができます。') + (st.presets.length ? `<div class="st-cards">${st.presets.map((p, i) => { const s = p.state.studio || fromLegacy(p.state); return `<article class="st-card"><div><h2>${esc(p.name)}</h2><p>${esc(presetSummary(s))}</p><small>${s.typeCounts ? `形式ごと・計${(s.types || Object.keys(s.typeCounts)).reduce((n, t) => n + (s.typeCounts[t] ?? 5), 0)}問` : `${s.count || 20}問`}${p.savedAt ? `・${esc(p.savedAt)}に保存` : ''}</small></div><div class="st-card-actions"><button class="st-primary small" data-st-open-preset="${i}">開く</button><button class="st-link danger" data-st-del-preset="${i}">削除</button></div></article>`; }).join('')}</div>` : `<div class="st-blank"><h2>まだありません</h2><p>プリントを作ったときに、右下の「条件を保存」で名前を付けて保存できます。</p></div>`);
}
async function saveHistory() {
  if (!st.api) return;
  try { st.history = (await api('POST', '/api/history', { title: st.printTitle.trim() || st.title, qids: st.items.map(it => it.qid), items: st.items, seed: st.seed, paper: st.paper, state: snapshot() })).history; render(); }
  catch (e) { GE.toast('印刷の記録を残せませんでした：' + e.message); }
}
async function deleteHistory(h) {
  if (!h || !window.confirm(`「${h.title}」（${h.createdAt}）の記録を削除しますか？`)) return;
  try { st.history = (await api('DELETE', '/api/history?id=' + encodeURIComponent(h.id))).history; render(); } catch (e) { GE.toast(e.message); }
}
function openHistory(h, fresh) {
  restore(h.state || {}); if (!isMake()) st.view = 'stumble';
  if (fresh) {
    st.avoid = { label: `${h.createdAt}のプリント`, families: new Set(h.qids.map(id => Q.get(id)?.family).filter(Boolean)) };
    st.seed = String(Math.floor(Math.random() * 900000 + 100000));
    render(); rebuild(); return;
  }
  st.avoid = null; st.seed = h.seed || '100001'; st.paper = h.paper || st.paper;
  render(); applyToEngine(); GE.resetEdits();
  st.items = (h.items && h.items.length ? h.items.filter(it => Q.get(it.qid)).map(it => ({ ...it })) : h.qids.map(id => Q.get(id)).filter(Boolean).map(q => GE.prepare(q)));
  st.plan = null; st.title = h.title; st.undo = []; st.fixed = true;
  renderPreview();
}
function historyMain() {
  if (!st.api) return head('作ったプリント', 'このMacのアプリから開いたときに使えます。');
  return head('作ったプリント', '印刷したプリントの記録です（新しい順）。同じものを刷り直したり、前回と違う問題で作り直したりできます。') + (st.history.length ? `<div class="st-table" role="list">${st.history.map((h, i) => `<div class="st-trow" role="listitem"><div class="st-tmain"><b>${esc(h.title)}</b><small>${esc(h.createdAt)}・${h.qids.length}問${h.paper ? '・' + esc(h.paper) : ''}</small></div><div class="st-card-actions"><button data-st-reprint="${i}">同じプリントを開く</button><button data-st-fresh="${i}">前回と違う問題で作る</button><button class="st-link danger" data-st-del-history="${i}">削除</button></div></div>`).join('')}</div><p class="st-note">記録しているのは題名・条件・問題の番号だけです。生徒の情報や解答は記録しません。</p>` : `<div class="st-blank"><h2>まだありません</h2><p>プリントを印刷すると、ここに記録が残ります。</p></div>`);
}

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
  if (saved) { st.view = saved.view; Object.assign(st.rv, saved.rv); refreshed = true; }
} catch { /* 前の画面を覚えていなくても動く */ }
getStamp().then(v => { stamp = v; });
render();
rebuild();
loadStores().then(() => { render(); if (isMake()) renderPreview(); });
})();
