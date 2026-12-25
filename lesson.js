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
function choose(unit, seed) {
  const u = D.units.find(x => x.id === unit), les = L[unit], r = rng(seed), used = new Set(), known = new Set();
  const pick = (n, type, part, prev = []) => {
    const fits = (q, strict) => q.type === type && (!part || (q.own ? q.own === part.h : part.r.test(textOf(q)))) && (!strict || q.own || !part?.k || !/choice|fill/.test(type) || part.k.test(q.answers[0])) && words(textOf(q)).length <= 11 && (type !== 'choice_inline' || q.choices.length > 1);
    const mine = pool(unit), more = (les.from || (les.same ? [les.same] : [])).flatMap(pool), out = [], got = new Set();
    for (const [src, strict, again] of [[mine, 1, 0], [more, 1, 0], [mine, 0, 0], [mine, 1, 1], [more, 0, 0], [mine, 0, 1]]) {
      if (out.length >= n) break;
      let c = src.filter(q => fits(q, strict) && !got.has(key(textOf(q))) && (again || !used.has(key(textOf(q))))).map(q => ({ q, base: words(textOf(q)).length * .55 + (q.level === 'basic' ? 0 : 1) + Math.max(0, GE.wordGrade(q) - u.grade) * 4 + r() * 2.2 }));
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
  const parts = les.parts.map(p => ({ p, choice: trim(pick(p.tb && p.tb.length > (p.w ? 4 : 5) || p.t.length + (p.tb ? 1 : 0) + (p.w ? 1 : 0) + (p.f ? .6 : 0) > 4 ? 4 : 6, 'choice_inline', p)), rewrite: pick(3, 'rewrite', p), fill: pick(3, 'fill_blank', p), order: pick(4, 'reorder', p) }));
  // まとめ：どの part の文も出るように、順番に選ぶ
  const spread = (n, type) => { const out = []; for (let i = 0; out.length < n && i < n * 3; i++) out.push(...pick(1, type, les.parts[i % les.parts.length], out).filter(q => !out.some(o => key(o.en) === key(q.en)))); return shuffle(out.slice(0, n), r); };
  return { unit: u, les, parts, toJa: spread(8, 'en_to_ja'), toEn: spread(8, 'ja_to_en'), rand: r, seed };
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
  ja_to_en: q => { const h = GE.wordEntries([{ qid: q.id, choices: [] }]).slice(0, 4); return `<p class="l-ja l-big">${esc(q.ja)}</p>${h.length ? `<p class="l-hint">ヒント：${h.map(e => `<span>${en(esc(e.w))}（${esc(plain(e.m).split('・').slice(0, 2).join('・'))}）</span>`).join('')}</p>` : ''}${staff}`; },
};
const exercise = (title, how, items, r) => items.length ? `<div class="l-ex"><h3>${title}</h3><p class="l-how">${how}</p>${list(items, q => draw[q.type](q, r))}</div>` : '';

function figure(p) {
  if (!p.g) return '';
  const end = /^[.?!]$/.test(p.g.at(-1)[0]) && !p.g.at(-1)[1] ? p.g.at(-1)[0] : '', tiles = end ? p.g.slice(0, -1) : p.g;
  return `<div class="l-fig"><div class="l-tiles">${tiles.map(([e, j], i) => `<div class="l-tile"><b lang="en">${esc(e)}${i === tiles.length - 1 ? end : ''}</b><span>${esc(j) || '&nbsp;'}</span></div>`).join('')}</div>${p.ja ? `<p class="l-whole">${esc(p.ja)}</p>` : ''}</div>`;
}
const table = t => t ? `<table class="l-tb"><thead><tr>${t[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
const form = (f, id) => f ? `<p class="l-form">${f.map(x => `<span>${esc(x)}</span>`).join(id === 'plain' ? '' : '<i>＋</i>')}</p>` : '';

function markup(unit, seed = 1, part = 'all') {
  const b = choose(unit, seed), r = b.rand, u = b.unit, name = `中${u.grade}　${u.title}`, n = b.parts.length;
  const page = (body, kind) => `<section class="l-page l-${kind}" data-kind="${kind}">${body}<footer><span>${esc(name)}</span><span>冊子番号 ${esc(seed)}</span></footer></section>`;
  const teach = [], drill = [];
  b.parts.forEach(({ p, choice, rewrite, fill, order }, i) => {
    const every = /always|usually/.test(p.f?.[0] || '');   // 回数の順に並べた語は「＋」でつながない
    teach.push(page(`<header class="l-h"><span>${i + 1}</span><h2>${esc(p.h)}</h2></header>
      <div class="l-t">${p.t.map(x => `<p>${rich(x)}</p>`).join('')}</div>${figure(p)}${form(p.f, every ? 'plain' : '')}${table(p.tb)}
      <ul class="l-exs">${(p.ex || []).map(([e, j]) => `<li>${/[A-Za-z]/.test(e) ? en(esc(e)) : esc(e)}<span>${esc(j)}</span></li>`).join('')}</ul>
      ${p.w ? `<p class="l-warn"><b>注意</b><span>${rich(p.w)}</span></p>` : ''}<p class="l-point"><b>POINT</b><span>${rich(p.p)}</span></p>
      ${exercise('やってみよう', '（　）の中から正しいものを選んで、○で囲みましょう。', choice, r)}`, 'teach'));
    drill.push(page(`<header class="l-h l-hd"><span>${i + 1}</span><h2>練習：${esc(p.h)}</h2></header><p class="l-point"><b>POINT</b><span>${rich(p.p)}</span></p>
      ${exercise('書きかえる', '次の英文を、（　）の指示に合わせて書きかえましょう。', rewrite, r)}${exercise('穴埋め', '日本語に合うように、＿＿に1語ずつ書きましょう。', fill, r)}${exercise('並べる', '日本語に合うように、語をすべて使って並べかえましょう。', order, r)}`, 'drill'));
  });
  const last = [page(`<header class="l-h l-hd"><span>まとめ</span><h2>英文の意味をつかもう</h2></header>${exercise('日本語に直す', '次の英文を、日本語に直しましょう。だれが・何をしているのかを確かめながら読みます。', b.toJa, r)}`, 'sum'),
    page(`<header class="l-h l-hd"><span>まとめ</span><h2>自分で英文を書こう</h2></header>${exercise('ヒントを使って書く', '日本語に合う英文を書きましょう。ヒントは単語のもとの形です。足りない語や形の変化は、自分で考えます。', b.toEn, r)}`, 'sum')];
  const all = b.parts.flatMap(x => [...x.choice, ...x.rewrite, ...x.fill, ...x.order]).concat(b.toJa, b.toEn);
  const ws = GE.wordEntries(all.filter(q => q.type !== 'rewrite').map(q => ({ qid: q.id, choices: q.choices || [] })));
  const mean = e => { const m = e.m.split('・'), two = m.slice(0, 2).join('・'); return ws.length <= 60 || e.w.length + two.length * 1.8 <= 19 ? two : m[0]; };   // 単語が多い表では、1行に入るときだけ意味を2つ出す
  const cover = page(`<header class="l-top"><p>中${u.grade}　はじめて習う英文法</p><h1>${esc(u.title)}</h1><p class="l-lead">${esc(b.les.lead)}</p><p class="l-name">氏名<i></i>日付<i></i></p></header>
    <h3>この冊子で学ぶこと</h3><ol class="l-goals">${b.parts.map(({ p }, i) => `<li><b>${i + 1}</b><span>${esc(p.h)}</span><i></i></li>`).join('')}</ol><p class="l-tip">できるようになったら、右の□に✓を付けましょう。</p>
    <h3>この冊子で使う単語</h3><ul class="l-words${ws.length > 60 ? ' l-many' : ''}${ws.length > 75 ? ' l-most' : ''}">${ws.map(e => `<li>${en(esc(e.w))}<span>${esc(mean(e))}</span></li>`).join('')}</ul>`, 'cover');
  let said = new Set();   // 同じ説明は、1つの部分で1回だけ書く
  const note = q => { const x = q.type !== 'en_to_ja' && q.explanation; if (!x || said.has(x)) return ''; said.add(x); return `<small>${esc(x)}</small>`; };
  const ans = (title, items) => items.length ? `<div class="l-a"><h4>${title}</h4><ol>${items.map((q, i) => `<li data-question-id="${esc(q.id)}"><span class="l-n">(${i + 1})</span><div><b${q.type === 'en_to_ja' ? '' : ' lang="en"'}>${esc(q.answers[0])}</b>${/choice|fill/.test(q.type) ? `<em lang="en">${esc(q.en)}</em>` : ''}${note(q)}</div></li>`).join('')}</ol></div>` : '';
  const answers = `<section class="l-answers" data-kind="answers"><header><h2>解答</h2><p>${esc(name)} ／ 冊子番号 ${esc(seed)}</p></header>${b.parts.map((x, i) => (said = new Set(), `<h3>${i + 1}　${esc(x.p.h)}</h3>${ans('やってみよう', x.choice)}${ans('書きかえる', x.rewrite)}${ans('穴埋め', x.fill)}${ans('並べる', x.order)}`)).join('')}<h3>まとめ</h3>${ans('日本語に直す（例）', b.toJa)}${ans('ヒントを使って書く', b.toEn)}</section>`;
  const body = part === 'teach' ? cover + teach.join('') : part === 'drill' ? drill.join('') + last.join('') : part === 'answers' ? answers : cover + teach.map((t, i) => t + drill[i]).join('') + last.join('') + answers;
  return { html: body, pages: { teach: n + 1, drill: n + 2 }, book: b };
}
window.LESSON = { has: id => !!L[id], markup, choose, data: L };
})();
