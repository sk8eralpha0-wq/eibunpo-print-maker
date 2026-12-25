// 超基礎の冊子を書くための共通の部品。単元（lesson-deep-1.js など）は、使ってよい英文の一覧とページの並びだけを書く。
// 英文＝ s(['This', 'is', 'my bag'], 'これは私のかばんです。', { しるし })。先頭の語は大文字で書き、q: true なら疑問文。問題の形は P の関数で作る（how：解答の考え方、skill：技能の番号）。
(() => {
'use strict';
const { esc, en, staff, rng, shuffle, mixed } = window.LESSON.kit, { HOW, picker, sides, line, gap, gapS } = window.LESSON.deep.kit;
// どの冊子でも使う説明
const KANA = 'カタカナは目安です。先生のあとに続けて、声に出して読みましょう。', BACK = '忘れたら、いつでもこのページにもどってかまいません。';
const LATER = '**長い形で書ければ、この単元は合格です。** ここは、時間があるときに取り組みましょう。', WHY = 'なぜまちがいなのかを、自分の言葉で言えるようにします。';
const RETRY = '9問以下 → まちがえた問題の「もどるページ」だけをやり直し、冊子番号を変えて確認テストをもう一度行う。';
window.LESSON.deep.say = { KANA, BACK, LATER, WHY, RETRY };
window.LESSON.deep.tools = (seed, same) => {
  const r = rng(seed), side = sides(r), take = picker(r, same), flow = q => q.toks.join(' → ') + (q.q ? '。最後は ?' : '') + (q.alt ? `（${q.alt} でも正しい）` : '');
  const s = (toks, ja, x = {}) => { const e = toks.join(' ') + (x.q ? '?' : '.'); return { toks, ja, en: e, key: e, ...x }; };
  const ja = q => q.ja ? `<p class="l-ja">${esc(q.ja)}</p>` : '', end = q => q.q ? '?' : '.';
  const P = {
    find: (q, subj, verb, skill) => ({ type: 'find', html: `<p>${en(esc(q.en))}</p>`, a: `主語 ${subj}　動詞 ${verb}`, skill, en: q.en }),
    // 2択。pre ( a / wrong ) post
    choose: (pre, a, wrong, post, how, skill, q) => ({ type: 'choice', html: `<p>${en(`${pre}<b class="l-ch">( ${side(a, wrong).join(' / ')} )</b>${post}`)}</p>${ja(q)}`, a, how, skill, en: q.en }),
    // i 番目の語（[i, n] なら i 番目から n 語）を2択にする
    pick: (q, i, wrong, how, skill) => { const [a, n] = Array.isArray(i) ? i : [i, 1], t = q.toks, last = a + n === t.length; return P.choose(t.slice(0, a).map(x => x + ' ').join(''), t.slice(a, a + n).join(' '), wrong, (last ? '' : ' ' + t.slice(a + n).join(' ')) + end(q), how, skill, q); },
    fill: (q, at, how, skill) => { const g = at.length > 1 ? gapS : gap; return { type: 'fill', html: `<p>${en(q.toks.map((t, i) => at.includes(i) ? g : esc(t)).join(' ') + end(q))}</p>${ja(q)}`, a: at.map(i => q.toks[i]).join(' '), how, skill, en: q.en }; },
    order: (q, skill, how = flow(q)) => ({ type: 'order', html: `${ja(q)}<p>${en(`( ${mixed(q.toks, r).map(esc).join(' / ')} )`)}</p>${staff}`, a: q.en, how, skill, en: q.en }),
    rewrite: (q, from, how, skill) => ({ type: 'rewrite', html: `<p>${en(esc(from))}</p>${staff}`, a: q.en, how, skill, en: q.en }),
    toJa: (q, skill, how = '') => ({ type: 'toJa', html: `<p>${en(esc(q.en))}</p>${line}`, a: q.ja, how, skill, en: q.en }),
    hint: (q, w, skill, how = flow(q)) => ({ type: 'hint', html: `<p class="l-ja l-big">${esc(q.ja)}<span class="l-hint1">［ ${en(esc(w))} ］</span></p>${staff}`, a: q.en, how, skill, en: q.en }),
    free: (q, skill, how = flow(q)) => ({ type: 'free', html: `<p class="l-ja l-big">${esc(q.ja)}</p>${staff}`, a: q.en, how, skill, en: q.en }),
    answer: (q, cue, a, how, skill) => ({ type: 'answer', html: `<p>${en(esc(q.en))}<span class="l-hint1">［ ${esc(cue)} ］</span></p>${staff}`, a, how, skill, en: `${q.en} ${a}` }),
    fix: (q, bad, how, skill) => ({ type: 'fix', html: `<p>${en(esc(bad))}<span class="l-ja">（${esc(q.ja)}）</span></p>${staff}`, a: q.en, how, skill, en: q.en }),
    short: (html, a, how, skill, e) => ({ type: 'short', html: `<p>${en(html)}</p>${staff}`, a, how, skill, en: e }),
    form: (from, pre, a, how, skill) => ({ type: 'form', html: `<p>${en(`${esc(from)} → ${pre}${gap}`)}</p>`, a, how, skill, en: a }),
    word: ([w, m], skill) => ({ type: 'word', html: `<p><span class="l-ja l-big">${esc(m)}</span>　${gap}${gap}</p>`, a: w, skill, en: w }),
  };
  const ex = (title, type, items, how = HOW[type], two = /choice|fill|find|word|form|sort/.test(type)) => ({ ex: title, how, items, cls: two ? 'l-two' : '' });
  // 主語：[文のはじめ, 意味, 今の be動詞, 過去の be動詞, 疑問文での形, 答えの主語, ほかの1人なら1]
  const SU = [['I', '私は', 'am', 'was', 'I', 'I'], ['You', 'あなたは', 'are', 'were', 'you', 'I'], ['We', '私たちは', 'are', 'were', 'we', 'we'], ['They', '彼らは', 'are', 'were', 'they', 'they'], ['He', '彼は', 'is', 'was', 'he', 'he', 1], ['She', '彼女は', 'is', 'was', 'she', 'she', 1], ['Ken', 'ケンは', 'is', 'was', 'Ken', 'he', 1], ['Emi', 'エミは', 'is', 'was', 'Emi', 'she', 1]];
  const cap = x => x[0].toUpperCase() + x.slice(1), pageRW = (skills, h, aim, steps, ja, free, x = {}) => ({ skills, h, aim, body: [['steps', ...steps], ...(x.text ? [['text', x.text]] : []), ...(x.order ? [ex('並べる', 'order', x.order, x.orderHow)] : []), ex('日本語に直す', 'toJa', ja, x.jaHow), ex('自分の力で書く', 'free', free, x.freeHow)] });   // 「読もう・書こう」のページ
  return { SU, SQ: SU.filter(x => !/^(I|We)$/.test(x[0])), cap, pageRW, r, s, take, one: src => take(1, src)[0], mix: a => shuffle(a, r), P, ex,
    // よく出る言い方
    T: { q: '次の文を、疑問文に書きかえましょう。', oq: '日本語に合うように、語を正しい順に並べて書きましょう。最後に ? を付けます。', ans: '［　］に合わせて、質問に英語で答えましょう。', mixNeg: '次の英文を、日本語に直しましょう。not のない文も混ざっています。', both: 'ヒントはありません。「〜ない」の文かどうかを、自分で決めて書きましょう。', hint: '日本語に合う英文を書きましょう。［　］の言葉を使います。' },
    vs: (a, b) => ['html', `<div class="l-vs">${[a, b].map(([t, e, j]) => `<div><b>${t}</b><p>${en(e)}</p><p>${j}</p></div>`).join('<i>→</i>')}</div>`],
    table: (head, rows) => ['html', `<table class="l-tb l-wtb"><thead><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`] };
};
})();
