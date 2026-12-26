// はじめて習う生徒向けの冊子（2026-12-26）：1単元を「学ぶこと・単語 → 教えるページ＋やってみよう → 練習 → まとめ → 解答」にまとめる。
// 説明は lesson-data-*.js、練習の問題は、問題データ（チェック済み）から短くてやさしい英文を選ぶ。解答ページの解説（teacher.js・app.js）とは別のもの。
(() => {
'use strict';
const GE = window.GE, D = GE.D, L = window.LESSONS;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const SMALL = new Set('a an the i you he she it we they is am are was were do does did not to of in on at my your his her this that and be'.split(' '));
const words = s => String(s).toLowerCase().replace(/’/g, "'").match(/[a-z']+/g) || [], content = s => words(s).filter(w => !SMALL.has(w));
const key = s => words(s).join(' '), textOf = q => q.type === 'rewrite' ? q.answers[0] : q.en;
function rng(seed) { let a = (Number(seed) || 1) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mixed = (a, r) => { for (let i = 0; i < 8; i++) { const b = shuffle(a, r); if (b.join('|') !== a.join('|')) return b; } return [...a].reverse(); };

// 練習量：choice・rewrite・fill・order は1つの項目あたりの問題数、sum はまとめの問題数（日本語に直す・英文を書く、それぞれ）
const LEVELS = { light: { name: '入門', choice: 4, rewrite: 1, fill: 1, order: 1, sum: 0 }, base: { name: '基本', choice: 4, rewrite: 2, fill: 2, order: 2, sum: 4 }, full: { name: '徹底', choice: 6, rewrite: 3, fill: 3, order: 4, sum: 8 } };
const VOCAB = { 0: '', 1: '小学校の語', 2: '中1までの語' };
// その単元より後で習う形（単元の番号と、英文の見分け方）。前の単元の冊子には、この形の英文を出さない
const LATE = [['g1-u10', /\b(why|whose|which)\b|\bhow (many|much|often|old|long)\b/i], ['g1-u13', /\b(am|is|are)( not)? (?!interesting|exciting|boring|surprising|amazing|tiring)[a-z]+ing\b/i],
  ['g1-u14', /\b(did|didn't|went|came|bought|saw|had|made|took|ate|was|were|lost|said|got|broke|yesterday|(?!need|tired|excited|interested|bored|surprised|hundred)[a-z]{3,}ed)\b/i],
  ['g2-u10', /(^(When|If|Because|Before|After)|[A-Za-z,] (when|if|because|before|after|until)) (I|you|he|she|we|they|it|my|[A-Z][a-z]+) (?!last|on|in|at)|\b(think|know|believe|hope) that\b/], ['g2-u11', /\b(than|most|more)\b/i]];
const lateFor = unit => { const at = D.units.findIndex(u => u.id === unit); return LATE.filter(([id]) => D.units.findIndex(u => u.id === id) > at).map(x => x[1]); };
const setting = (unit, o = {}) => { const n = L[unit].parts.length, sel = (o.parts || []).filter(i => i >= 0 && i < n); return { level: LEVELS[o.level] ? o.level : 'base', vocab: VOCAB[o.vocab] ? Number(o.vocab) : 0, test: !!o.test, deep: !!o.deep && !!window.LESSON.deep?.has(unit), parts: sel.length ? [...new Set(sel)].sort((a, b) => a - b) : [...Array(n).keys()] }; };
const pools = new Map();
// 問題データに合う英文が少ない所だけ、説明のデータ（x）に書いた冊子専用の英文を使う。GE.Q には引けるように入れるが、問題の一覧（D.questions）には入れないので、ほかのプリントには出ない
function own(unit) {
  const g = D.units.find(u => u.id === unit).grade;
  return L[unit].parts.flatMap((p, i) => (p.x || []).flatMap(([en, ja, a, wrong, fill = 1], n) => {
    const base = { own: p.h, unit, grade: g, en, ja, level: 'basic', prompt: en.replace(new RegExp(`(^| )${a}(?=[ .?!])`), '$1(　　　)'), tokens: words2(en), punctuation: en.slice(-1), explanation: p.p, family: `lesson-${unit}-${i}-${n}` };
    return ['choice_inline', ...(fill ? ['fill_blank'] : []), 'reorder', 'en_to_ja', 'ja_to_en'].map(type => { const q = { ...base, id: `${base.family}-${type}`, type, answers: [/choice|fill/.test(type) ? a : type === 'en_to_ja' ? ja : en], ...(type === 'choice_inline' ? { choices: [a, ...wrong] } : {}) }; GE.Q.set(q.id, q); return q; });
  }));
}
const plain = s => s.replace(/（[^）]*）/g, '');   // ヒントは（　）の中に書くので、意味の中の（　）は外す
const words2 = s => s.replace(/[.?!]$/, '').split(' ');
function pool(unit) {
  if (!pools.has(unit)) pools.set(unit, [...own(unit), ...D.questions.filter(q => q.unit === unit && q.section !== 'entrance' && !q.beyond && !q.context && !q.contextual && q.en)]);
  return pools.get(unit);
}
// 1冊の問題を選ぶ。短い文・もう出た単語を使う文を先にして、覚える単語を増やしすぎない。同じ英文は1冊に1回だけ（足りないときだけ、ちがう形式でもう一度使う）
// まだ教えていない形は出さない：後ろの項目の英文（r）や、その単元より後に習う形（no）にあてはまる問題は使わない。mix の項目は、前の項目のまとめなので除く条件にしない
function choose(unit, seed, opt) {
  const set = setting(unit, opt), late = lateFor(unit), lv = LEVELS[set.level], u = D.units.find(x => x.id === unit), les = L[unit], r = rng(seed), used = new Set(), known = new Set();
  const later = new Map(les.parts.map((p, i) => [p, les.parts.slice(i + 1).filter(x => !x.mix)]));
  const learned = (q, p) => { if (!p || q.own) return true; if (p.only) return false; const all = q.type === 'rewrite' ? [q.answers[0], q.en, q.instruction] : [q.en]; return !all.some(t => les.no?.test(t) || late.some(x => x.test(t)) || later.get(p).some(x => !x.only && x.r.test(t))); };
  const ahead = (q, p) => p && !q.own && q.type === 'choice_inline' && q.choices.some(c => later.get(p).some(x => !x.only && x.r.test(q.prompt.replace('(　　　)', c))));   // まちがいの選択肢に、これから習う形が入る
  const over = q => set.vocab && GE.wordGrade(q) > set.vocab;
  const pick = (n, type, part, prev = []) => {
    const fits = (q, strict) => q.type === type && (!part || (q.own ? q.own === part.h : part.r.test(textOf(q)))) && (!strict || q.own || !part?.k || !/choice|fill/.test(type) || part.k.test(q.answers[0])) && words(textOf(q)).length <= 11 && learned(q, part) && (type !== 'choice_inline' || q.choices.length > 1);
    const mine = pool(unit), more = (les.from || (les.same ? [les.same] : [])).flatMap(pool), out = [], got = new Set();
    for (const [src, strict, again] of [[mine, 1, 0], [more, 1, 0], [mine, 0, 0], [mine, 1, 1], [more, 0, 0], [mine, 0, 1]]) {
      if (out.length >= n) break;
      let c = src.filter(q => fits(q, strict) && !got.has(key(textOf(q))) && (again || !used.has(key(textOf(q))))).map(q => ({ q, base: words(textOf(q)).length * .55 + (q.level === 'basic' ? 0 : 1) + Math.max(0, GE.wordGrade(q) - u.grade) * 4 + (over(q) ? 25 : 0) + (ahead(q, part) ? 8 : 0) + r() * 2.2 }));
      while (out.length < n && c.length) {
        let best = null, low = Infinity;
        for (const x of c) {
          const t = textOf(x.q), w = content(t);
          let cost = x.base + w.filter(v => !known.has(v)).length * .7;
          for (const o of [...prev, ...out]) { const p = textOf(o), pw = new Set(content(p)); if (/choice|fill/.test(type) && o.answers[0] === x.q.answers[0]) cost += 2.2; if (words(p)[0] === words(t)[0]) cost += .7; cost += w.filter(v => pw.has(v)).length * 1.1; if (type === 'rewrite' && o.instruction === x.q.instruction) cost += .8; }
          if (cost < low) { low = cost; best = x; }
        }
        out.push(best.q); const k = key(textOf(best.q)); used.add(k); got.add(k); if (type === 'rewrite') used.add(key(best.q.en));
        content(textOf(best.q)).forEach(w => known.add(w)); c = c.filter(x => key(textOf(x.q)) !== k);
      }
    }
    return shuffle(out, r);
  };
  // 選択肢が長くて2行になる問題が多いときは、1ページに収まるように問題を減らす
  const trim = qs => { let left = 13; return qs.filter(q => (left -= 2 + (q.en.length + q.choices.join(' / ').length > 74)) >= 0); };
  const room = p => p.find || p.cmp || p.tb && p.tb.length > (p.w ? 4 : 5) || p.t.length + (p.tb ? 1 : 0) + (p.w ? 1 : 0) + (p.f ? .6 : 0) > 4 ? 4 : lv.choice;
  // 書きかえるに合う英文が足りない項目は、その分を穴埋め・並べるに回す
  const drill = p => { const rewrite = pick(lv.rewrite, 'rewrite', p), less = lv.rewrite - rewrite.length; return { rewrite, fill: pick(lv.fill + Math.ceil(less / 2), 'fill_blank', p), order: pick(lv.order + Math.floor(less / 2) - (set.level === 'full' && p.st && rewrite.length ? 1 : 0), 'reorder', p) }; };
  const parts = set.parts.map(i => { const p = les.parts[i]; return { p, no: i + 1, find: (p.find || []).slice(0, set.level === 'full' ? 6 : 4), choice: trim(pick(Math.min(room(p), lv.choice), 'choice_inline', p)), ...drill(p) }; });
  // まとめ：どの part の文も出るように、順番に選ぶ
  const from = new Map();   // まとめの問題が、どの項目の形を使うか
  const spread = (n, type) => { const out = []; for (let i = 0; out.length < n && i < n * 3; i++) { const x = parts[i % parts.length], q = pick(1, type, x.p, out).find(q => !out.some(o => key(textOf(o)) === key(textOf(q)))); if (q) { from.set(q.id, x.no); out.push(q); } } return shuffle(out, r); };
  const toJa = spread(lv.sum, 'en_to_ja'), toEn = spread(lv.sum, 'ja_to_en');
  const test = set.test ? { fill: spread(6, 'fill_blank'), rewrite: spread(3, 'rewrite'), order: spread(3, 'reorder'), toEn: spread(4, 'ja_to_en') } : null;   // 確認テスト：冊子に出ていない英文を先に使う
  const all = [...parts.flatMap(x => [...x.choice, ...x.rewrite, ...x.fill, ...x.order]), ...toJa, ...toEn, ...(test ? [...test.fill, ...test.rewrite, ...test.order, ...test.toEn] : [])];
  return { unit: u, les, set, parts, toJa, toEn, test, from, all, over: all.filter(over).length, count: parts.reduce((a, x) => a + x.find.length, 0) + all.length, rand: r, seed };
}

const blank = '<span class="l-blank"></span>', staff = '<span class="d-staff"><i></i><i></i><i></i><i></i><i></i></span>';
const en = s => `<span lang="en" class="l-en">${s}</span>`, short = s => esc(s.replace(/下線部\s*/, '').replace(/(、?(全文|文全体|全体|文)を)?書き(かえ|直し)?し?なさい。$/, '').replace(/(直|表)しなさい。$/, '$1す').replace(/入れなさい。$/, '入れる').replace(/にかえなさい。$/, 'にかえる').replace(/にしなさい。$/, 'に').replace(/しなさい。$/, '').replace(/。$/, ''));
const list = (items, draw, from = 1) => `<ol class="l-q">${items.map((q, i) => `<li data-question-id="${esc(q.id)}" data-type="${q.type}"><span class="l-n">(${i + from})</span><div>${draw(q)}</div></li>`).join('')}</ol>`;
const draw = {
  choice_inline: (q, r) => `<p>${en(esc(q.prompt).replace('(　　　)', `<span class="l-ch">( ${mixed(q.choices, r).map(esc).join(' / ')} )</span>`))}</p><p class="l-ja">${esc(q.ja)}</p>`,
  fill_blank: q => `<p>${en(esc(q.prompt).replace('(　　　)', words(q.answers[0]).map(() => blank).join(' ')))}</p><p class="l-ja">${esc(q.ja)}</p>`,
  reorder: (q, r) => `<p><span class="l-ja">${esc(q.ja)}</span></p><p>${en(`( ${mixed(q.tokens, r).map(esc).join(' / ')} )`)}</p>${staff}`,
  rewrite: q => `<p>${en(esc(q.en))}<span class="l-ja">（${short(q.instruction)}）</span></p>${staff}`,
  en_to_ja: q => `<p>${en(esc(q.en))}</p><span class="l-line"></span>`,
  ja_to_en: (q, use = '') => { const h = GE.wordEntries([{ qid: q.id, choices: [] }]).slice(0, 4); return `<p class="l-ja l-big">${esc(q.ja)}${typeof use === 'string' ? use : ''}</p>${h.length ? `<p class="l-hint">ヒント：${h.map(e => `<span>${en(esc(e.w))}（${esc(plain(e.m).split('・').slice(0, 2).join('・'))}）</span>`).join('')}</p>` : ''}${staff}`; },
};
const exercise = (title, how, items, r) => items.length ? `<div class="l-ex"><h3>${title}</h3><p class="l-how">${how}</p>${list(items, q => draw[q.type](q, r))}</div>` : '';

function figure(p) {
  if (!p.g) return '';
  const end = /^[.?!]$/.test(p.g.at(-1)[0]) && !p.g.at(-1)[1] ? p.g.at(-1)[0] : '', tiles = end ? p.g.slice(0, -1) : p.g;
  return `<div class="l-fig"><div class="l-tiles">${tiles.map(([e, j], i) => `<div class="l-tile"><b lang="en">${esc(e)}${i === tiles.length - 1 ? end : ''}</b><span>${esc(j) || '&nbsp;'}</span></div>`).join('')}</div>${p.ja ? `<p class="l-whole">${esc(p.ja)}</p>` : ''}</div>`;
}
const table = t => t ? `<table class="l-tb"><thead><tr>${t[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
const form = (f, id) => f ? `<p class="l-form">${f.map(x => `<span>${esc(x)}</span>`).join(id === 'plain' ? '' : '<i>＋</i>')}</p>` : '';
const mix = s => esc(s).replace(/[A-Za-z][A-Za-z ,.'’?!-]*[A-Za-z.?!]|[A-Za-z]/g, x => en(x));   // 日本語にまじる英語
// 書きかえ方の例：もとの英文 → 1つずつの手順。途中の形は「…」で終わらせて、完成した英文と見分ける
const steps = st => st ? `<div class="l-st"><p><b>書きかえ方の例</b>${mix(st[0])}</p><ol>${st.slice(1).map(([how, res], i) => `<li><span>${'①②③④'[i]} ${mix(how)}</span><strong>${mix(res)}</strong></li>`).join('')}</ol></div>` : '';
// 時の流れの図：point＝昔のことだけ、span＝昔から今まで
const compare = c => c ? `<div class="l-cmp">${c.map(([name, e, j, kind]) => `<div><b>${esc(name)}</b><p>${en(esc(e))}</p><svg viewBox="0 0 200 26" aria-hidden="true"><path d="M6 9H190M184 5l7 4-7 4" fill="none" stroke="#111"/>${kind === 'span' ? '<path d="M40 9H160" stroke="#111" stroke-width="5"/><circle cx="40" cy="9" r="4"/><circle cx="160" cy="9" r="4"/>' : '<circle cx="40" cy="9" r="4"/><path d="M160 5v8" stroke="#111"/>'}<text x="40" y="24" text-anchor="middle">10年前</text><text x="160" y="24" text-anchor="middle">今</text></svg><p>${esc(j)}</p></div>`).join('')}</div>` : '';
const finding = f => f.length ? `<div class="l-ex"><h3>見つける</h3><p class="l-how">主語を○で囲み、動詞に下線を引きましょう。</p><ol class="l-q l-two">${f.map(([e], i) => `<li><span class="l-n">(${i + 1})</span><div><p>${en(esc(e))}</p></div></li>`).join('')}</ol></div>` : '';

function markup(unit, seed = 1, part = 'all', opt) {
  if (setting(unit, opt).deep) return window.LESSON.deep.markup(unit, seed, part, opt.step);   // 超基礎（lesson-deep.js）
  const b = choose(unit, seed, opt), r = b.rand, u = b.unit, { set, les } = b, lv = LEVELS[set.level], name = `中${u.grade}　${u.title}`;
  const label = [`冊子番号 ${seed}`, lv.name, VOCAB[set.vocab], set.parts.length < les.parts.length ? `項目 ${set.parts.map(i => i + 1).join('・')}` : ''].filter(Boolean).join('・');
  const page = (body, kind) => `<section class="l-page l-${kind}" data-kind="${kind.split(' ')[0]}">${body}<footer><span>${esc(name)}</span><span>${esc(label)}</span></footer></section>`;
  const point = p => `<p class="l-point"><b>POINT</b><span>${rich(p.p)}</span></p>`;
  const use = q => `<span class="l-use">${b.from.get(q.id)} で習った形で</span>`;
  const teach = b.parts.map(({ p, no, find, choice }) => { const every = /always|usually/.test(p.f?.[0] || '');   // 回数の順に並べた語は「＋」でつながない
    return page(`<header class="l-h"><span>${no}</span><h2>${esc(p.h)}</h2></header>
      <div class="l-t">${p.t.map(x => `<p>${rich(x)}</p>`).join('')}</div>${p.cmp ? compare(p.cmp) : figure(p)}${form(p.f, every ? 'plain' : '')}${table(p.tb)}
      <ul class="l-exs">${(p.ex || []).map(([e, j]) => `<li>${/[A-Za-z]/.test(e) ? en(esc(e)) : esc(e)}<span>${esc(j)}</span></li>`).join('')}</ul>
      ${p.w ? `<p class="l-warn"><b>注意</b><span>${rich(p.w)}</span></p>` : ''}${point(p)}
      ${finding(find)}${exercise(find.length ? '選ぶ' : 'やってみよう', '（　）の中から正しいものを選んで、○で囲みましょう。', choice, r)}`, 'teach'); });
  const light = set.level === 'light';
  const drills = b.parts.map(({ p, no, rewrite, fill, order }) => `<header class="l-h l-hd"><span>${no}</span><h2>練習：${esc(p.h)}</h2></header>${light ? '' : point(p)}
      ${rewrite.length ? steps(p.st) : ''}${exercise('書きかえる', '次の英文を、（　）の指示に合わせて書きかえましょう。', rewrite, r)}${exercise('穴埋め', '日本語に合うように、＿＿に1語ずつ書きましょう。', fill, r)}${exercise('並べる', '日本語に合うように、語をすべて使って並べかえましょう。', order, r)}`);
  // 入門は、2つの項目の練習を1ページに入れる（解説2ページのすぐ後ろに置く）
  const groups = []; for (let i = 0; i < teach.length; i += light ? 2 : 1) { const k = light ? 2 : 1; groups.push({ teach: teach.slice(i, i + k).join(''), drill: page(drills.slice(i, i + k).map(x => light ? `<div class="l-half">${x}</div>` : x).join(''), light ? 'drill l-light' : `drill${set.level === 'full' ? ' l-tight' : ''}`) }); }
  const toJa = qs => exercise('日本語に直す', '次の英文を、日本語に直しましょう。だれが・何をしているのかを確かめながら読みます。', qs, r);
  const toEn = qs => qs.length ? `<div class="l-ex"><h3>自分で英文を書く</h3><p class="l-how">日本語に合う英文を、［　］の番号のページで習った形を使って書きましょう。ヒントは単語のもとの形です。</p>${list(qs, q => draw.ja_to_en(q, use(q)))}</div>` : '';
  const last = !lv.sum ? [] : lv.sum > 4 ? [page(`<header class="l-h l-hd"><span>まとめ</span><h2>英文の意味をつかもう</h2></header>${toJa(b.toJa)}`, 'sum'), page(`<header class="l-h l-hd"><span>まとめ</span><h2>自分で英文を書こう</h2></header>${toEn(b.toEn)}`, 'sum')]
    : [page(`<header class="l-h l-hd"><span>まとめ</span><h2>読んで、書いてみよう</h2></header>${toJa(b.toJa)}${toEn(b.toEn)}`, 'sum l-short')];
  const t = b.test, total = t ? t.fill.length + t.rewrite.length + t.order.length + t.toEn.length : 0, top = (k, h) => `<header class="l-h l-hd"><span>確認テスト ${k}</span><h2>${esc(h)}</h2></header>`;
  const tests = t ? [page(`${top(1, u.title)}<p class="l-score">氏名<i></i>日付<i></i>正解<i></i>／ ${total}問</p><p class="l-how">解説を見ないで解きましょう。冊子に出ていない英文を中心に出しています。</p>${exercise('穴埋め', '日本語に合うように、＿＿に1語ずつ書きましょう。', t.fill, r)}${exercise('書きかえる', '次の英文を、（　）の指示に合わせて書きかえましょう。', t.rewrite, r)}`, 'test'),
    page(`${top(2, u.title)}${exercise('並べる', '日本語に合うように、語をすべて使って並べかえましょう。', t.order, r)}${toEn(t.toEn)}`, 'test')] : [];
  // 単語：項目ごとに、そこで初めて出る語だけを載せる。書きかえるの英文の語も入れる
  const item = q => ({ qid: q.id, choices: q.choices || [] }), id = e => e.w + '|' + e.m, whole = new Map(GE.wordEntries(b.all.map(item)).map(e => [id(e), e]));
  const heads = [...b.parts.map(x => [x.no, `${x.no}　${x.p.h}`, [...x.choice, ...x.rewrite, ...x.fill, ...x.order]]), ['s', 'まとめ', [...b.toJa, ...b.toEn]], ['t', '確認テスト', t ? [...t.fill, ...t.rewrite, ...t.order, ...t.toEn] : []]];
  const ws = heads.map(([k, h, qs]) => ({ h, k, list: GE.wordEntries(qs.map(item)).filter(e => whole.has(id(e))).map(e => { const w = whole.get(id(e)); whole.delete(id(e)); return w; }) }));
  if (whole.size) ws[0].list.push(...whole.values());
  const nw = ws.reduce((a, x) => a + x.list.length, 0), apart = nw > 40 || !!les.pre || b.parts.length > 4;   // 単語が多いときは、表紙と分けて1ページにする
  const mean = e => { const m = e.m.split('・'), two = m.slice(0, 2).join('・'); return nw <= 80 || e.w.length + two.length * 1.8 <= 22 ? two : m[0]; }, wordList = ws => `<h3>この冊子で使う単語</h3><p class="l-tip">その項目で初めて出る単語です。分からない語は、問題を解く前に確かめましょう。</p><div class="l-wcols">${ws.filter(x => x.list.length).map(x => `<h4 class="l-wh">${esc(x.h)}</h4><ul class="l-words">${x.list.map(e => `<li>${en(esc(e.w))}<span>${esc(mean(e))}</span></li>`).join('')}</ul>`).join('')}</div>`;
  let half = 0; const lists = nw > 112 ? [[], []] : [[]]; for (const x of ws) { lists[lists.length > 1 && half >= nw * .45 ? 1 : 0].push(x); half += x.list.length; }   // とても多いときは2ページに分ける
  const pre = les.pre ? `<h3>${esc(les.pre.h)}</h3><p class="l-pre">${esc(les.pre.t)}</p>${table(les.pre.tb)}` : '';
  const cover = [page(`<header class="l-top"><p>中${u.grade}　はじめて習う英文法</p><h1>${esc(u.title)}</h1><p class="l-lead">${esc(les.lead)}</p><p class="l-name">氏名<i></i>日付<i></i></p></header>
    <h3>この冊子で学ぶこと</h3><ol class="l-goals">${b.parts.map(({ p, no }) => `<li><b>${no}</b><span>${esc(p.h)}</span><i></i></li>`).join('')}</ol><p class="l-tip">できるようになったら、右の□に✓を付けましょう。</p>${pre}${apart ? '' : wordList(ws)}`, 'cover'), ...(apart ? lists.map(x => page(wordList(x), `cover l-list${nw / lists.length > 80 ? ' l-many' : ''}`)) : [])].join('');
  let said = new Set();   // 同じ説明は、1つの部分で1回だけ書く
  const note = q => { const x = q.type !== 'en_to_ja' && q.explanation; if (!x || said.has(x)) return ''; said.add(x); return `<small>${esc(x)}</small>`; };
  const ans = (title, items) => items.length ? `<div class="l-a"><h4>${title}</h4><ol>${items.map((q, i) => `<li data-question-id="${esc(q.id)}"><span class="l-n">(${i + 1})</span><div><b${q.type === 'en_to_ja' ? '' : ' lang="en"'}>${esc(q.answers[0])}</b>${/choice|fill/.test(q.type) ? `<em lang="en">${esc(q.en)}</em>` : ''}${note(q)}</div></li>`).join('')}</ol></div>` : '';
  const found = f => f.length ? `<div class="l-a"><h4>見つける</h4><ol>${f.map(([e, s, v], i) => `<li><span class="l-n">(${i + 1})</span><div>主語 <b lang="en">${esc(s)}</b>　動詞 <b lang="en">${esc(v)}</b></div></li>`).join('')}</ol></div>` : '';
  const block = (h, body) => { said = new Set(); const x = body(); return x ? `<h3>${esc(h)}</h3>${x}` : ''; };
  const sheet = (title, body) => `<section class="l-answers" data-kind="answers"><header><h2>${title}</h2><p>${esc(name)} ／ ${esc(label)}</p></header>${body}</section>`;
  const testAns = t ? block('確認テスト', () => ans('穴埋め', t.fill) + ans('書きかえる', t.rewrite) + ans('並べる', t.order) + ans('自分で英文を書く（例）', t.toEn)) : '';
  const answers = sheet('解答', b.parts.map(x => block(`${x.no}　${x.p.h}`, () => found(x.find) + ans(x.find.length ? '選ぶ' : 'やってみよう', x.choice) + ans('書きかえる', x.rewrite) + ans('穴埋め', x.fill) + ans('並べる', x.order))).join('') + block('まとめ', () => ans('日本語に直す（例）', b.toJa) + ans('自分で英文を書く（例）', b.toEn)) + testAns);
  const body = part === 'teach' ? cover + teach.join('') : part === 'drill' ? groups.map(g => g.drill).join('') + last.join('') : part === 'answers' ? answers : part === 'test' ? tests.join('') + sheet('確認テストの解答', testAns) : cover + groups.map(g => g.teach + g.drill).join('') + last.join('') + tests.join('') + answers;
  return { html: body, pages: { teach: teach.length + 1 + (apart ? lists.length : 0), drill: groups.length + last.length, test: tests.length }, book: b, words: ws };
}
window.LESSON = { has: id => !!L[id], markup, choose, data: L, levels: LEVELS, vocab: VOCAB, setting, kit: { esc, rich, en, staff, rng, shuffle, mixed, mix } };
})();
