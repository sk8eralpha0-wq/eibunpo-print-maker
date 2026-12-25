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
// 動詞のまとまり：[もとの形, s, ing, 過去形, 過去分詞, 後ろの言葉, 〜（ます）, 〜て, 〜する, 〜（ない）]。VB.play.T('v') → 'play|tennis'、.b もとの形・.s・.i・.p・.pp はまとまりのまま
const VB = Object.fromEntries(Object.entries({
  play: 'play plays playing played played|tennis|テニスをし|テニスをして|テニスをする|テニスをし', study: 'study studies studying studied studied|English|英語を勉強し|英語を勉強して|英語を勉強する|英語を勉強し', tv: 'watch watches watching watched watched|TV|テレビを見|テレビを見て|テレビを見る|テレビを見',
  cook: 'cook cooks cooking cooked cooked|curry|カレーを作り|カレーを作って|カレーを作る|カレーを作ら', clean: 'clean cleans cleaning cleaned cleaned|the room|部屋をそうじし|部屋をそうじして|部屋をそうじする|部屋をそうじし', park: 'go goes going went gone|to the park|公園へ行き|公園へ行って|公園へ行く|公園へ行か',
  dinner: 'make makes making made made|dinner|夕食を作り|夕食を作って|夕食を作る|夕食を作ら', read: 'read reads reading read read|a book|本を読み|本を読んで|本を読む|本を読ま', write: 'write writes writing wrote written|a letter|手紙を書き|手紙を書いて|手紙を書く|手紙を書か', buy: 'buy buys buying bought bought|a book|本を買い|本を買って|本を買う|本を買わ',
  swim: 'swim swims swimming swam swum||泳ぎ|泳いで|泳ぐ|泳が', run: 'run runs running ran run||走り|走って|走る|走ら', kyoto: 'visit visits visiting visited visited|Kyoto|京都を訪れ|京都を訪れて|京都を訪れる|京都を訪れ', movie: 'see sees seeing saw seen|a movie|映画を見|映画を見て|映画を見る|映画を見',
  early: 'get gets getting got got|up early|早く起き|早く起きて|早く起きる|早く起き', teacher: 'help helps helping helped helped|the teacher|先生を手伝い|先生を手伝って|先生を手伝う|先生を手伝わ', speak: 'speak speaks speaking spoke spoken|English|英語を話し|英語を話して|英語を話す|英語を話さ', lunch: 'eat eats eating ate eaten|lunch|昼食を食べ|昼食を食べて|昼食を食べる|昼食を食べ',
}).map(([k, t]) => { const [f, o, m, te, d, n] = t.split('|'), [v, vs, vi, vp, vpp] = f.split(' '), z = { v, vs, vi, vp, vpp }, j = x => o ? `${x} ${o}` : x; return [k, { ...z, o, m, te, d, n, ta: te.replace(/て$/, 'た').replace(/で$/, 'だ'), sase: /し$/.test(n) ? n.replace(/し$/, 'させ') : /[らまかがわさ]$/.test(n) ? n + 'せ' : n + 'させ', b: j(v), s: j(vs), i: j(vi), p: j(vp), pp: j(vpp), T: x => o ? `${z[x]}|${o}` : z[x] }]; }));
window.LESSON.deep.tools = (seed, same) => {
  const r = rng(seed), side = sides(r), take = picker(r, same), flow = q => q.toks.join(' → ') + (q.q ? '。最後は ?' : '') + (q.alt ? `（${q.alt} でも正しい）` : '');
  const s = (toks, ja, x = {}) => { const e = toks.join(' ') + (x.q ? '?' : '.'); return { toks, ja, en: e, key: e, ...x }; };
  const ja = q => q.ja ? `<p class="l-ja">${esc(q.ja)}</p>` : '', end = q => q.q ? '?' : '.';
  const P = {
    find: (q, subj, verb, skill) => ({ type: 'find', html: `<p>${en(esc(q.en))}</p>`, a: `主語 ${subj}　動詞 ${verb}`, skill, en: q.en }),
    // 2択。pre ( a / wrong ) post
    choose: (pre, a, wrong, post, how, skill, q) => ({ type: 'choice', html: `<p>${en(`${pre}<b class="l-ch">( ${side(a, wrong).join(' / ')}\u00a0)</b>${post}`)}</p>${ja(q)}`, a, how, skill, en: q.en }),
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
  // ---- 中2・中3 で使う短い書き方。英文は Q('I|want|to|swim', '私は泳ぎたいです。')（最後に ? で疑問文）。文に付ける技能の番号：kj 日本語に直す・kf 自分で書く・ko 並べる
  const Q = (t, j, x) => { const q = /\?$/.test(t); return s(t.replace(/\?$/, '').split('|').filter(Boolean), j, q ? { ...x, q } : x); };
  const G = (subs, keys, f) => subs.flatMap(S => keys.flatMap(k => [f(S, VB[k])].flat().filter(Boolean).map(q => ({ ...q, n: S[0], v: k, S, V: VB[k] })))), tag = (list, kj, kf = kj, ko = kf) => list.map(q => ({ ...q, kj, kf, ko }));
  const pg = (sk, h, aim, ...body) => ({ skills: sk, h, aim, body }), X = {
    pg, Q, G, tag, VB,
    ch: (qs, f, how) => ex('選ぶ', 'choice', qs.map((q, i) => P.pick(q, ...f(q, i))), how), cz: (list, how) => ex('選ぶ', 'choice', list.map(x => P.choose(...x)), how),
    re: (qs, f, how) => ex('書きかえる', 'rewrite', qs.map((q, i) => P.rewrite(q, ...f(q, i))), how), fi: (qs, f) => ex('穴埋め', 'fill', qs.map((q, i) => P.fill(q, ...f(q, i)))),
    od: (qs, how) => ex('並べる', 'order', qs.map(q => P.order(q, q.ko)), how || (qs.some(q => q.q) ? '日本語に合うように、語を正しい順に並べて書きましょう。最後に ? を付けます。' : undefined)),
    an: (qs, f, title = '答えを書く') => ex(title, 'answer', qs.map((q, i) => P.answer(q, ...f(q, i))), '［　］に合わせて、質問に英語で答えましょう。'),
    so: (list, how, k = 1) => ex('見分ける', 'sort', shuffle(list, r).map(([e, a, o, why]) => ({ ...P.choose(`${e}　`, a, o, '', why, k, { en: e }), type: 'sort' })), how, false),
    fm: (list, k, how) => ex('形を変える', 'form', shuffle(list, r).map(([a, b, why]) => P.form(a, '', b, why, k)), how), fx: list => ex('まちがいを直す', 'fix', shuffle(list, r).map(x => P.fix(...x))),
    prep: (words, note = `**使う単語は、この${words.length}語が中心です。** ${BACK}`, memo = {}) => pg([2], '準備：この冊子で使う単語', '意味が分かる単語だけで、文の作り方を練習します。', ['words', words], ['text', [KANA, note]], ex('単語を書く', 'word', shuffle(words, r).map(w => P.word([w[0], memo[w[0]] || w[2].replace(/（.*?）/g, '')], 2)))),
    RW: (sk, h, aim, steps, js, fr, x = {}) => pageRW(sk, h, aim, steps, js.map(q => P.toJa(q, q.kj, q.jw)), fr.map(q => x.hint ? P.hint(q, q.hint, q.kf) : P.free(q, q.kf)), { ...x, order: x.order?.map(q => P.order(q, q.ko)) }),
    exam: (cs, m1, m2, js, fr) => [ex('選ぶ', 'choice', cs, undefined, false), m1, m2, ex('日本語に直す', 'toJa', js.map(q => P.toJa(q, q.kj, q.jw))), ex('自分の力で書く', 'free', fr.map(q => P.free(q, q.kf)))],
  };
  return { ...X, SU, SQ: SU.filter(x => !/^(I|We)$/.test(x[0])), cap, pageRW, r, s, take, one: src => take(1, src)[0], mix: a => shuffle(a, r), P, ex,
    // よく出る言い方
    T: { q: '次の文を、疑問文に書きかえましょう。', oq: '日本語に合うように、語を正しい順に並べて書きましょう。最後に ? を付けます。', ans: '［　］に合わせて、質問に英語で答えましょう。', mixNeg: '次の英文を、日本語に直しましょう。not のない文も混ざっています。', both: 'ヒントはありません。「〜ない」の文かどうかを、自分で決めて書きましょう。', hint: '日本語に合う英文を書きましょう。［　］の言葉を使います。' },
    vs: (a, b) => ['html', `<div class="l-vs">${[a, b].map(([t, e, j]) => `<div><b>${t}</b><p>${en(e)}</p><p>${j}</p></div>`).join('<i>→</i>')}</div>`],
    table: (head, rows) => ['html', `<table class="l-tb l-wtb"><thead><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`] };
};
})();
