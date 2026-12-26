// 超基礎の冊子（2026-12-26）：英語をはじめて習う生徒・学び直しの生徒に、先生の授業の順番のまま教える。いまあるのは be動詞の am / are と、一般動詞（I / You）。
// 1単元＝最小の技能（skills）の並び。解説は固定、問題は「その時点までに習った語と形」だけを組み合わせて作る（問題データは使わない）。
// ページ＝{ skills: [技能の番号], h: 見出し, aim: このページの目標, body: ブロックの並び }。ブロックは下の BLOCK の関数。
(() => {
'use strict';
const { esc, rich, en, staff, rng, shuffle, mixed, mix } = window.LESSON.kit;
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---------- 部品
const BLOCK = {
  sub: t => `<h3 class="l-sub">${esc(t)}</h3>`,
  text: a => `<div class="l-t">${a.map(x => `<p>${rich(x)}</p>`).join('')}</div>`,
  point: t => `<p class="l-point"><b>POINT</b><span>${rich(t)}</span></p>`,
  // 英語と日本語の語順くらべ。同じ役目の言葉を線で結ぶ
  order: ({ en: e, ja: j, link }) => { const x = i => 110 + i * 190; return `<svg class="l-order" viewBox="0 0 600 176" role="img" aria-label="英語と日本語の語順"><text x="8" y="38" class="k">英語</text><text x="8" y="146" class="k">日本語</text>${e.map(([w, r], i) => `<text x="${x(i)}" y="16" class="r">${esc(r)}</text><text x="${x(i)}" y="44" class="w">${esc(w)}</text><path d="M${x(i) - 45} 53h90"/>`).join('')}${link.map(([a, b]) => `<path d="M${x(a)} 56L${x(b)} 118" class="${a === b ? '' : 'x'}"/>`).join('')}${j.map(([w, r], i) => `<text x="${x(i)}" y="144" class="w">${esc(w)}</text><path d="M${x(i) - 45} 153h90"/><text x="${x(i)}" y="171" class="r">${esc(r)}</text>`).join('')}</svg>`; },
  tiles: (list, ja) => `<div class="l-fig"><div class="l-tiles">${list.map(([w, j]) => `<div class="l-tile"><b lang="en">${esc(w)}</b><span>${esc(j) || '&nbsp;'}</span></div>`).join('')}</div>${ja ? `<p class="l-whole">${esc(ja)}</p>` : ''}</div>`,
  pairs: list => `<div class="l-pairs">${list.map(([a, b, e, j]) => `<div><p><b lang="en">${esc(a)}</b><i>→</i><b lang="en">${esc(b)}</b></p><p>${en(esc(e))}</p><p>${esc(j)}</p></div>`).join('')}</div>`,
  words: list => `<table class="l-tb l-wtb"><thead><tr>${'<th>単語</th><th>読み方の目安</th><th>意味</th>'.repeat(2)}</tr></thead><tbody>${list.filter((_, i) => i % 2 === 0).map((_, i) => `<tr>${[list[i * 2], list[i * 2 + 1]].map(w => w ? `<td><b lang="en">${esc(w[0])}</b></td><td>${esc(w[1])}</td><td>${esc(w[2])}</td>` : '<td></td><td></td><td></td>').join('')}</tr>`).join('')}</tbody></table>`,
  // 考え方の例題：1歩ずつ「聞くこと → 答え」
  steps: (q, list, done) => `<div class="l-think"><p><b>例題</b>${mix(q)}</p><ol>${list.map(([ask, ans], i) => `<li><b>STEP ${i + 1}</b><span>${mix(ask)}</span><strong>${mix(ans)}</strong></li>`).join('')}</ol><p class="l-done"><b>完成</b>${mix(done)}</p></div>`,
  wrong: list => `<div class="l-wrongs">${list.map(([bad, good, why]) => `<div><p><b>×</b>${en(esc(bad))}</p><p><b>○</b>${en(esc(good))}</p><p>${rich(why)}</p></div>`).join('')}</div>`,
  html: s => s,
};
const HOW = { find: '主語を○で囲み、動詞に下線を引きましょう。', choice: '（　）の中から正しいものを選んで、○で囲みましょう。', rewrite: '次の文を、否定文に書きかえましょう。', fill: '日本語に合うように、＿＿に1語ずつ書きましょう。', order: '日本語に合うように、語を正しい順に並べて書きましょう。', toJa: '次の英文を、日本語に直しましょう。', hint: '日本語に合う英文を書きましょう。ヒントは、最後に置く言葉だけです。', free: 'ヒントはありません。日本語に合う英文を、自分の力で書きましょう。', word: '次の意味の英語を、上の表を見ながら書きましょう。', fix: 'どの文にも、まちがいが1つあります。正しい文に書き直しましょう。', short: '下線の部分を短くして、文を書き直しましょう。', test: '' };
const line = '<span class="l-line"></span>', gap = '<span class="l-blank"></span>', gapS = '<span class="l-blank l-bs"></span>';

// 出た回数の少ない文から n 問えらぶ。same の項目（主語・語など）が同じ文は続けて選ばれにくい
const picker = (r, same) => { const seen = new Map(); return (n, src) => { const out = [], c = shuffle(src, r), cost = q => (seen.get(q.key) || 0) * 3 + Object.entries(same).reduce((t, [k, w]) => t + out.filter(o => o[k] === q[k]).length * w, 0); while (out.length < n && c.length) { const q = c.sort((a, b) => cost(a) - cost(b)).shift(); seen.set(q.key, (seen.get(q.key) || 0) + 1); out.push(q); } return shuffle(out, r); }; };

// 2択の並び：正解がいつも同じ側にならないように、2問ごとに左右を1回ずつにする
const sides = r => { let i = 0, f = false; return (a, b) => { f = i++ % 2 ? !f : r() < 0.5; return f ? [a, b] : [b, a]; }; };

// ---------- 単元の中身
const DEEP = {
  'g1-u01': {
    title: 'be動詞の am / are', lead: '「私は〜です」「あなたは〜です」と、その否定文・疑問文を、自分の力で書けるようになろう。',
    note: 'この冊子で使うのは I（私は）と You（あなたは）だけです。まずは、この2つで文の形を覚えましょう。',
    skills: { 1: '主語が分かる', 2: '使う単語の意味が分かる', 3: '英語の語順が分かる', 4: 'be動詞の役目が分かる', 5: 'I と am を組み合わせる', 6: 'you と are を組み合わせる', 7: '主語 → be動詞 → 説明 の順に並べる', 8: 'ようすを言う文を作る', 9: '「1人の〜」に a を付ける', 10: '「〜です」の文を日本語に直す', 11: '「〜です」の文を英語で書く', 12: 'not の意味が分かる', 13: 'not を be動詞のすぐ後ろに置く', 14: '否定文を日本語に直す', 15: '否定文を英語で書く', 16: '「〜です」と「〜ではありません」を使い分ける', 17: '短い形を使う', 18: 'Are を文の最初に置いてたずねる', 19: 'Are you 〜? に答える', 20: '疑問文を日本語に直す', 21: '疑問文を英語で書く' },
    make(seed) {
      const r = rng(seed), S = [['I', '私は', 'am'], ['You', 'あなたは', 'are']];
      // [英語, 意味, 〜です, 〜ではありません]。「私は親切です」のように自分では言いにくい組み合わせは no で外す
      const A = [['happy', 'うれしい', 'うれしいです', 'うれしくありません'], ['sad', '悲しい', '悲しいです', '悲しくありません', 'You'], ['fine', '元気な', '元気です', '元気ではありません'], ['busy', 'いそがしい', 'いそがしいです', 'いそがしくありません'], ['tired', 'つかれた', 'つかれています', 'つかれていません'], ['kind', '親切な', '親切です', '親切ではありません', 'I']];
      const N = [['a student', '生徒', '生徒です', '生徒ではありません'], ['a teacher', '先生', '先生です', '先生ではありません'], ['a singer', '歌手', '歌手です', '歌手ではありません']];
      const all = (list, neg) => S.flatMap(([s, sj, b]) => list.filter(w => w[4] !== s).map(w => ({ s, b, w: w[0], hint: w[1], neg, en: `${s} ${b}${neg ? ' not' : ''} ${w[0]}.`, ja: `${sj}${neg ? w[3] : w[2]}。`, key: `${s}${w[0]}${neg}` })));
      const take = picker(r, { w: 2.5, s: 2, neg: 1.2 }), side = sides(rng(seed + 1));   // 並びは別の乱数で決める（同じ冊子番号の問題を変えないため）
      const aff = all(A, false), affN = all(N, false), neg = all(A, true), negN = all(N, true), both = [...aff, ...affN, ...neg, ...negN];
      const quiz = [...A, ...N].map(w => ({ s: 'You', b: 'are', w: w[0], hint: w[1], en: `Are you ${w[0]}?`, ja: `あなたは${w[2]}か。`, from: `You are ${w[0]}.`, key: `Q${w[0]}` })), askA = quiz.filter(q => !/^a /.test(q.w)), askN = quiz.filter(q => /^a /.test(q.w));
      const r2 = rng(seed + 7), takeQ = picker(r2, { w: 2.5 }), side2 = sides(rng(seed + 8)), qWhy = q => `たずねる文なので Are が最初 → you → ${q.w} → ?`;   // 疑問文も別の乱数で決める（前からあるページの問題を変えないため）
      const why = q => `主語 ${q.s} → ${q.b}${q.neg ? ' → not' : ''} → ${q.w}`, ask = skill => (q, o) => ({ ja: q.ja, skill, ...o, say: q });
      const toks = q => [q.s, q.b, ...(q.neg ? ['not'] : []), q.w];
      const P = {   // 問題の形。html：紙に出す文／a：答え／how：考え方
        find: q => ({ type: 'find', html: `<p>${en(esc(q.en))}</p>`, a: `主語 ${q.s}　動詞 ${q.b}`, skill: 1, en: q.en }),
        be: q => ({ type: 'choice', html: `<p>${en(`${q.s} <b class="l-ch">( ${mixed(['am', 'are'], r).join(' / ')}\u00a0)</b> ${esc(q.w)}.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: q.b, how: `主語が ${q.s} なので ${q.b}`, skill: q.s === 'I' ? 5 : 6, en: q.en }),
        pos: q => ({ type: 'choice', html: `<p>${en(`${q.s} <b class="l-ch">( ${side(`${q.b} not`, `not ${q.b}`).join(' / ')}\u00a0)</b> ${esc(q.w)}.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: `${q.b} not`, how: `not は ${q.b} のすぐ後ろ`, skill: 13, en: q.en }),
        an: q => { const w = q.w.replace(/^a /, ''), noun = /^a /.test(q.w); return { type: 'choice', html: `<p>${en(`${q.s} ${q.b} <b class="l-ch">( ${mixed([w, 'a ' + w], r).join(' / ')}\u00a0)</b>.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: q.w, how: noun ? `${w} は1人の人を表す名詞なので a を付ける` : `${w} は「ようす」を表す言葉なので a は付けない`, skill: 9, en: q.en }; },
        fill: q => ({ type: 'fill', html: `<p>${en(`${q.s} ${gap}${q.neg ? ' ' + gap : ''} ${esc(q.w)}.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: q.b + (q.neg ? ' not' : ''), how: q.neg ? `${q.s} には ${q.b}、「ではない」は be動詞のすぐ後ろに not` : `主語が ${q.s} なので ${q.b}`, skill: q.neg ? 13 : q.s === 'I' ? 5 : 6, en: q.en }),
        order: q => ({ type: 'order', html: `<p class="l-ja">${esc(q.ja)}</p><p>${en(`( ${mixed(toks(q), r).map(esc).join(' / ')} )`)}</p>${staff}`, a: q.en, how: why(q), skill: q.neg ? 13 : /^a /.test(q.w) ? 7 : 8, en: q.en }),
        rewrite: q => ({ type: 'rewrite', html: `<p>${en(esc(q.en.replace(' not', '')))}</p>${staff}`, a: q.en, how: `${q.b} をさがして、そのすぐ後ろに not を入れる`, skill: 13, en: q.en }),
        toJa: q => ({ type: 'toJa', html: `<p>${en(esc(q.en))}</p>${line}`, a: q.ja, how: q.neg ? 'not があるので「〜ない」という意味にする' : '', skill: q.neg ? 14 : 10, en: q.en }),
        hint: q => ({ type: 'hint', html: `<p class="l-ja l-big">${esc(q.ja)}<span class="l-hint1">［ ${en(esc(q.w))} ］</span></p>${staff}`, a: q.en, how: why(q), skill: q.neg ? 15 : 11, en: q.en }),
        free: q => ({ type: 'free', html: `<p class="l-ja l-big">${esc(q.ja)}</p>${staff}`, a: q.en, how: why(q), skill: q.neg ? 15 : 11, en: q.en }),
        // 典型的なまちがい：am と are の取りちがえ／be動詞がない／語順／not の位置
        fix: (q, kind) => { const o = q.b === 'am' ? 'are' : 'am', [bad, how, skill] = { be: [`${q.s} ${o} ${q.w}.`, `${q.s} と組み合わせるのは ${q.b}`, q.s === 'I' ? 5 : 6], none: [`${q.s} ${q.w}.`, `動詞がない。${q.s} の後ろに ${q.b} を入れる`, 4], order: [`${q.s} ${q.w} ${q.b}.`, `主語 → be動詞 → 説明 の順にする`, 7], not: [`${q.s} not ${q.b} ${q.w}.`, `not は ${q.b} のすぐ後ろに置く`, 13] }[kind]; return { type: 'fix', html: `<p>${en(esc(bad))}<span class="l-ja">（${esc(q.ja)}）</span></p>${staff}`, a: q.en, how, skill, en: q.en }; },
        short: q => { const s = q.s === 'I' ? "I'm" : "You're", a = `${s}${q.neg ? ' not' : ''} ${q.w}.`; return { type: 'short', html: `<p>${en(`<u>${q.s} ${q.b}</u>${q.neg ? ' not' : ''} ${esc(q.w)}.`)}</p>${staff}`, a: q.neg && q.s === 'You' ? `${a}（You aren't ${q.w}. も正しい）` : a, how: `${q.s} ${q.b} → ${s}`, skill: 17, en: q.en }; },
        start: q => ({ type: 'choice', html: `<p>${en(`<b class="l-ch">( ${side2('Are you', 'You are').join(' / ')}\u00a0)</b> ${esc(q.w)}?`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: 'Are you', how: 'たずねる文は、be動詞の Are を最初に置く', skill: 18, en: q.en }),
        turn: q => ({ type: 'rewrite', html: `<p>${en(esc(q.from))}</p>${staff}`, a: q.en, how: 'are を主語 you の前に出し、最後を ? にする', skill: 18, en: q.en }),
        reply: (q, yes) => ({ type: 'choice', html: `<p>${en(esc(q.en))}</p><p>${en(`${yes ? 'Yes' : 'No'}, I <b class="l-ch">( ${side2(...(yes ? ['am', 'are'] : ['am not', 'are not'])).join(' / ')}\u00a0)</b>.`)}</p>`, a: yes ? 'am' : 'am not', how: '答えの主語は I なので am', skill: 19, en: `${q.en} ${yes ? 'Yes, I am.' : 'No, I am not.'}` }),
        answer: (q, yes) => ({ type: 'answer', html: `<p>${en(esc(q.en))}<span class="l-hint1">［ ${yes ? 'はい' : 'いいえ'} ］</span></p>${staff}`, a: yes ? 'Yes, I am.' : 'No, I am not.', how: yes ? 'you（あなた）にたずねられたので、I（私）で答える' : 'No, I’m not. でも正しい', skill: 19, en: `${q.en} ${yes ? 'Yes, I am.' : 'No, I am not.'}` }),
        qOrder: q => ({ type: 'order', html: `<p class="l-ja">${esc(q.ja)}</p><p>${en(`( ${mixed(['are', 'you', q.w], r2).map(esc).join(' / ')} )`)}</p>${staff}`, a: q.en, how: qWhy(q), skill: 18, en: q.en }),
        qJa: q => ({ type: 'toJa', html: `<p>${en(esc(q.en))}</p>${line}`, a: q.ja, how: 'Are で始まり ? で終わるので「〜ですか」とたずねる', skill: 20, en: q.en }),
        qFree: q => ({ type: 'free', html: `<p class="l-ja l-big">${esc(q.ja)}</p>${staff}`, a: q.en, how: qWhy(q), skill: 21, en: q.en }),
        qFix: q => ({ type: 'fix', html: `<p>${en(esc(`Are ${q.w} you?`))}<span class="l-ja">（${esc(q.ja)}）</span></p>${staff}`, a: q.en, how: 'Are → you → 説明 の順にする', skill: 18, en: q.en }),
        word: ([w, m]) => ({ type: 'word', html: `<p><span class="l-ja l-big">${esc(m)}</span>　${gap}${gap}</p>`, a: w, skill: 2, en: w }),
      };
      const ex = (title, type, items, how = HOW[type], cls = '') => ({ ex: title, how, items, cls });
      const m = {};
      m.words = [['I', 'アイ', '私は'], ['you', 'ユー', 'あなたは'], ['am', 'アム', 'I と使う be動詞'], ['are', 'アー', 'you と使う be動詞'], ['happy', 'ハッピー', 'うれしい'], ['sad', 'サッド', '悲しい'], ['fine', 'ファイン', '元気な'], ['busy', 'ビジー', 'いそがしい'], ['tired', 'タイアド', 'つかれた'], ['kind', 'カインド', '親切な']];
      const adj = m.words.slice(4).map(w => [w[0], w[2]]);
      m.pages = [
        { skills: [2], h: '準備：この冊子で使う単語', aim: '意味が分かる単語だけで、文の作り方を練習します。', body: [['words', m.words], ['text', ['カタカナは目安です。先生のあとに続けて、声に出して読みましょう。', '**5ページまでは、この10語だけで練習します。** 忘れたら、いつでもこのページにもどってかまいません。']], ex('単語を書く', 'word', shuffle([...adj, ['I', '私は'], ['you', 'あなたは']], r).map(P.word), HOW.word, 'l-two')] },
        { skills: [1, 3], h: '英語の文は、どんな順番？', aim: '「だれの話か」を先に言い、すぐ後ろに動詞を置くことを知ります。', body: [['sub', '主語と動詞'], ['text', ['**主語**は「だれの話か・何の話か」を表す言葉、**動詞**は文の中心になる言葉です。英語のふつうの文は、主語と動詞を使って作ります。']], ['sub', '日本語とくらべてみよう'], ['order', { en: [['I', '主語'], ['am', '動詞'], ['busy.', '説明']], ja: [['私は', '主語'], ['いそがしい', '説明'], ['です。', '（英語の am）']], link: [[0, 0], [1, 2], [2, 1]] }], ['text', ['はじめに「私」のことを言うのは同じです。でも、日本語の「です」は**文の最後**、英語の am は**主語のすぐ後ろ**です。']], ['point', '英語は「主語 → 動詞 → 説明」の順。'], ex('見つける', 'find', take(6, aff).map(P.find), HOW.find, 'l-two')] },
        { skills: [4, 5, 6], h: 'be動詞は、何をする言葉？', aim: 'am・are が、主語と説明をつなぐことを知ります。', body: [['text', ['日本語では「私、元気。」のように、「です」がなくても伝わります。でも英語では、I fine. だけだと動詞がないので、**文になりません。**', 'そこで、「私」と「元気」を**つなぐ**言葉を入れます。それが **be動詞**です。am や are は be動詞の仲間です。']], ['tiles', [['I', '私'], ['am', 'つなぐ（＝）'], ['fine.', '元気']], '私は元気です。'], ['sub', 'どちらを使うかは、主語で決まる'], ['pairs', [['I', 'am', 'I am happy.', '私はうれしいです。'], ['You', 'are', 'You are kind.', 'あなたは親切です。']]], ['point', 'I には am、You には are。いつもセットで使う。'], ex('選ぶ', 'choice', take(6, aff).map(P.be))] },
        { skills: [7, 8], h: '「〜です」の文を作ろう', aim: '主語 → be動詞 → 説明 の順に、自分で文を組み立てます。', body: [['steps', '「あなたは元気です。」を英語にしよう。', [['だれの話？', '「あなた」 → You'], ['You とセットの be動詞は？', 'are'], ['どんなようす？', '「元気な」 → fine'], ['主語 → be動詞 → 説明 の順に並べる', 'You - are - fine']], 'You are fine.'], ['text', ['文の最初は**大文字**、最後は**ピリオド（.）**です。「私は」の I は、いつも大文字で書きます。']], ex('穴埋め', 'fill', take(4, aff).map(P.fill), HOW.fill, 'l-two'), ex('並べる', 'order', take(3, aff).map(P.order))] },
        { skills: [10], h: '「〜です」の文の意味をつかもう', aim: '英語を読んで、自然な日本語に直します。', body: [['steps', 'You are busy. を日本語に直そう。', [['主語はだれ？', 'You → あなたは'], ['説明はどんな意味？', 'busy → いそがしい'], ['日本語の順番にする（「です」を最後に）', 'あなたは - いそがしい - です']], 'あなたはいそがしいです。'], ex('日本語に直す', 'toJa', take(8, aff).map(P.toJa))] },
        { skills: [9], h: '「1人の〜」には a を付ける', aim: '職業や立場を言う文も作れるようにします。', body: [['words', [['a', 'ア', '1人の・1つの'], ['student', 'ステューデント', '生徒'], ['teacher', 'ティーチャー', '先生'], ['singer', 'シンガー', '歌手']]], ['text', ['student・teacher・singer は**人**を表す名詞です。「生徒が1人」のように数えられるので、1人のときは前に **a** を付けます。日本語には訳しません。', 'happy や busy は**ようす**を表す言葉です。人ではないので、a は付けません。']], ['tiles', [['You', 'あなたは'], ['are', '＝'], ['a singer.', '（1人の）歌手']], 'あなたは歌手です。'], ['point', 'student など、1人の人を表す名詞 → a を付ける。ようすを表す言葉だけ → 付けない。'], ex('選ぶ', 'choice', shuffle([...take(3, affN), ...take(3, aff)], r).map(P.an), HOW.choice, 'l-two'), ex('並べる', 'order', take(2, affN).map(P.order))] },
        { skills: [11], h: '「〜です」の文を、自分で書こう', aim: 'ヒントを減らしながら、英文を1から書きます。', body: [['steps', '「私は先生です。」を英語にしよう。', [['だれの話？', '「私」 → I'], ['I とセットの be動詞は？', 'am'], ['説明は？（人なら a を付ける）', '「先生」 → a teacher']], 'I am a teacher.'], ex('ヒントを使って書く', 'hint', shuffle([...take(2, aff), ...take(1, affN)], r).map(P.hint)), ex('自分の力で書く', 'free', shuffle([...take(3, aff), ...take(1, affN)], r).map(P.free))] },
        { skills: [12, 13], h: '「〜ではありません」の文を作ろう', aim: 'not を入れる場所を覚えます。', body: [['text', ['「〜ではありません」と打ち消す文を**否定文**といいます。使うのは **not（ノット）** という1語だけです。']], ['html', `<div class="l-vs"><div><b>「〜です」の文</b><p>${en('I am tired.')}</p><p>私はつかれています。</p></div><i>→</i><div><b>否定文</b><p>${en('I am <u>not</u> tired.')}</p><p>私はつかれていません。</p></div></div>`], ['point', 'not は、be動詞（am / are）の**すぐ後ろ**。ほかの順番は変えない。'], ex('選ぶ', 'choice', take(4, neg).map(P.pos), HOW.choice, 'l-two'), ex('書きかえる', 'rewrite', shuffle([...take(3, neg), ...take(1, negN)], r).map(P.rewrite))] },
        { skills: [13], h: '否定文を組み立てよう', aim: 'be動詞と not を、自分で書けるようにします。', body: [['steps', '「私は生徒ではありません。」を英語にしよう。', [['だれの話？', '「私」 → I'], ['I とセットの be動詞は？', 'am'], ['「ではありません」があるので', 'am のすぐ後ろに not'], ['説明は？', '「生徒」 → a student']], 'I am not a student.'], ex('穴埋め', 'fill', shuffle([...take(3, neg), ...take(1, negN)], r).map(P.fill), HOW.fill, 'l-two'), ex('並べる', 'order', shuffle([...take(2, neg), ...take(1, negN)], r).map(P.order))] },
        { skills: [14], h: '否定文の意味をつかもう', aim: 'not を見落とさずに読みます。', body: [['steps', 'You are not a singer. を日本語に直そう。', [['主語はだれ？', 'You → あなたは'], ['説明は？', 'a singer → 歌手'], ['not はある？', 'ある → 「〜ではありません」']], 'あなたは歌手ではありません。'], ex('日本語に直す', 'toJa', shuffle([...take(4, neg), ...take(2, negN), ...take(2, aff)], r).map(P.toJa), '次の英文を、日本語に直しましょう。not のない文も混ざっています。')] },
        { skills: [15, 16], h: '2つの文を使い分けて書こう', aim: '「〜です」か「〜ではありません」かを、自分で決めて書きます。', body: [['steps', '「あなたはいそがしくありません。」を英語にしよう。', [['だれの話？', '「あなた」 → You'], ['You とセットの be動詞は？', 'are'], ['打ち消している？', '「ありません」 → not を are の後ろに'], ['説明は？', '「いそがしい」 → busy']], 'You are not busy.'], ex('ヒントを使って書く', 'hint', shuffle([...take(1, neg), ...take(1, negN), ...take(1, aff)], r).map(P.hint)), ex('自分の力で書く', 'free', shuffle([...take(2, neg), ...take(1, negN), ...take(1, affN)], r).map(P.free))] },
        { skills: [18], h: '「あなたは〜ですか」の文を作ろう', aim: 'たずねる文を、Are で始められるようにします。', body: [['text', ['「〜ですか」とたずねる文を**疑問文**といいます。be動詞の **are** を主語 you の前に出し、最後を **?（クエスチョンマーク）** にします。']], ['html', `<div class="l-vs"><div><b>「〜です」の文</b><p>${en('You are busy.')}</p><p>あなたはいそがしいです。</p></div><i>→</i><div><b>疑問文</b><p>${en('<u>Are</u> you busy<u>?</u>')}</p><p>あなたはいそがしいですか。</p></div></div>`], ['point', '疑問文は「Are ＋ you ＋ 説明 ＋ ?」。are を前に出すだけで、足す言葉はない。'], ['text', ['文の最初に来るので are は **Are**、最初ではなくなるので You は **you** になります。']], ex('選ぶ', 'choice', takeQ(4, askA).map(P.start), HOW.choice, 'l-two'), ex('書きかえる', 'rewrite', shuffle([...takeQ(2, askA), ...takeQ(1, askN)], r2).map(P.turn), '次の文を、疑問文に書きかえましょう。')] },
        { skills: [19], h: 'Are you 〜? に答えよう', aim: 'はい・いいえを、am を使って答えます。', body: [['text', ['「あなたは」とたずねられたので、答えの主語は **I（私は）** です。I とセットの be動詞は **am** でした。']], ['html', `<table class="l-tb l-wtb"><thead><tr><th>たずねる文</th><th>はい</th><th>いいえ</th></tr></thead><tbody><tr><td>${en('Are you busy?')}<br>あなたはいそがしいですか。</td><td>${en('Yes, I am.')}<br>はい、いそがしいです。</td><td>${en('No, I am not.')}<br>いいえ、いそがしくありません。</td></tr></tbody></table>`], ['point', 'Are you 〜? には、Yes, I am. か No, I am not. で答える。'], ex('選ぶ', 'choice', takeQ(4, quiz).map((q, i) => P.reply(q, i % 2 === 0)), HOW.choice, 'l-two'), ex('答えを書く', 'answer', takeQ(4, quiz).map((q, i) => P.answer(q, i % 2 === 1)), '［　］に合わせて、質問に英語で答えましょう。')] },
        { skills: [20, 21], h: '疑問文を読もう・書こう', aim: 'たずねる文を読み、自分でも書きます。', body: [['steps', '「あなたは先生ですか。」を英語にしよう。', [['たずねている？', '「〜ですか」 → be動詞で始める'], ['だれの話？', '「あなた」 → you（be動詞は Are）'], ['説明は？', '「先生」 → a teacher。最後は ?']], 'Are you a teacher?'], ex('日本語に直す', 'toJa', shuffle([...takeQ(1, askA), ...takeQ(1, askN)], r2).map(P.qJa)), ex('並べる', 'order', takeQ(1, askN).map(P.qOrder), '日本語に合うように、語を並べて書きましょう。文の最初は大文字、最後は ? にします。'), ex('自分の力で書く', 'free', shuffle([...takeQ(2, askA), ...takeQ(1, askN)], r2).map(P.qFree))] },
        { skills: [4, 5, 6, 7, 13, 18], h: 'まちがえやすいところ', aim: 'なぜまちがいなのかを、自分の言葉で言えるようにします。', body: [['wrong', [['I are busy.', 'I am busy.', 'I とセットの be動詞は am です。'], ['You kind.', 'You are kind.', '動詞がありません。You の後ろに are を入れます。'], ['I happy am.', 'I am happy.', '日本語の順番のままです。am は主語のすぐ後ろに置きます。'], ['You not are sad.', 'You are not sad.', 'not は be動詞のすぐ後ろに置きます。'], ['Are busy you?', 'Are you busy?', '疑問文では、Are のすぐ後ろに主語の you を置きます。']]], ex('まちがいを直す', 'fix', shuffle([['be', take(1, aff)[0]], ['none', take(1, aff)[0]], ['order', take(1, aff)[0]], ['not', take(1, neg)[0]], ['ask', takeQ(1, askA)[0]]], r).map(([k, q]) => k === 'ask' ? P.qFix(q) : P.fix(q, k)))] },
        { skills: [17], h: 'プラスα：短い形', aim: '会話でよく使う、短い言い方を知ります。', body: [['text', ['会話では、2つの言葉をくっつけて短く言うことがよくあります。とばした文字の代わりに **’（アポストロフィ）** を付けます。', '**長い形で書ければ、この単元は合格です。** ここは、時間があるときに取り組みましょう。']], ['html', `<table class="l-tb"><thead><tr><th>もとの形</th><th>短い形</th></tr></thead><tbody>${[['I am', "I'm"], ['You are', "You're"], ['I am not', "I'm not"], ['You are not', "You're not ／ You aren't"]].map(x => `<tr><td lang="en">${x[0]}</td><td lang="en">${x[1]}</td></tr>`).join('')}</tbody></table>`], ['point', 'am not を1語に短くした形は、ふつう使いません。I’m not と言います。'], ex('短い形に直す', 'short', shuffle([...take(3, aff), ...take(2, neg)], r).map(P.short))] },
      ];
      // 到達度確認：技能ごとに問題を決めて、まちがえた番号から戻るページが分かるようにする
      const one = src => take(1, src)[0], I = a => a.filter(q => q.s === 'I'), Y = a => a.filter(q => q.s === 'You');
      m.test = [ex('選ぶ', 'choice', [P.be(one(I(aff))), P.be(one(Y(aff))), P.an(one(affN))]), ex('穴埋め', 'fill', [P.fill(one(neg))]), ex('並べる', 'order', [P.order(one(aff)), P.qOrder(takeQ(1, askN)[0])], '日本語に合うように、語を並べて書きましょう。文の最初は大文字、最後は . か ? にします。'), ex('日本語に直す', 'toJa', [P.toJa(one(negN)), P.qJa(takeQ(1, askA)[0])]), ex('答えを書く', 'answer', [P.answer(takeQ(1, quiz)[0], seed % 2 === 0)], '［　］に合わせて、質問に英語で答えましょう。'), ex('自分の力で書く', 'free', [P.free(one(I(affN))), P.free(one(neg)), P.qFree(takeQ(1, askA)[0])])];
      return m;
    },
    pass: 10,
    guide: {
      goal: ['I / You を主語にして「〜です」「〜ではありません」「〜ですか」の文を、ヒントなしで書ける。', 'Are you 〜? に Yes, I am. / No, I am not. で答えられる。', '自分が書いた文について「どうして am なの？」に「主語が I だから」と答えられる。'],
      before: ['アルファベットの大文字・小文字が書ける（まだなら、先に文字の練習をする）。', '1ページ目の10語を、声に出して読める。意味は全部覚えていなくてよい。'],
      talk: [['語順', '「日本語は『です』が最後。英語は、だれの話かを言ったら、すぐ動詞を言うよ。」'], ['be動詞', '「I と fine をつなぐ言葉がいるね。その『つなぎ』が am だよ。」'], ['not', '「文はそのままで、am のすぐ後ろに not を入れるだけ。」'], ['疑問文', '「足す言葉はないよ。are を you の前に出して、最後を ? にするだけ。」'], ['ことわり', '「＝」で説明するのは、ようすや職業を言うこの単元の間だけにする。I am in the park.（公園にいる）のように、場所を言う be動詞は「いる・ある」と教える。']],
      ask: [['この文は、だれの話？', '主語を指させるか'], ['動詞はどれ？', 'am / are を動詞だと分かっているか'], ['主語が You に変わったら、どこが変わる？', '組み合わせで覚えているか'], ['「うれしくありません」なら、何を足す？ どこに？', 'not の位置'], ['「いそがしいですか」なら、どの語を前に出す？', 'be動詞を前に出せるか']],
      miss: [['I are happy. / You am kind.', '主語と be動詞の組み合わせ', [5, 6]], ['I happy.', 'be動詞が必要な理由', [4]], ['I happy am.', '英語の語順', [3, 7]], ['I am student.', '1人の人を表す名詞の a', [9]], ['I not am busy.', 'not の位置', [13]], ['否定文を「〜です」と訳す', 'not の意味', [12, 14]], ['Are you 〜? に Yes, you are. と答える', '答えの主語', [19]]],
      
      next: ['確認テストが10問以上正解、しかも「自分の力で書く」が3問中2問以上正解 → 02 This is 〜. の超基礎へ進む。', '9問以下 → まちがえた問題の「もどるページ」だけをやり直し、冊子番号を変えて確認テストをもう一度行う。', '「自分の力で書く」だけできない → 書く練習を増やす前に、語順（英語の文は、どんな順番？）と組み合わせ（be動詞は、何をする言葉？）を確かめる。'],
    },
  },
  'g1-u04': {
    title: '一般動詞の文（I / You）', lead: '「〜します」「〜しません」「〜しますか」を、自分の力で書けるようになろう。',
    note: '「何を」「いつ」とたずねる文は、この冊子が終わってから、くわしさ「標準」の冊子で学びます。',
    skills: { 1: '主語と動詞が分かる', 2: '使う単語の意味が分かる', 3: '「何を」より動詞を先に置く', 4: 'be動詞の文と一般動詞の文を見分ける', 5: '日本語に合う一般動詞を書く', 6: '主語 → 動詞 → 何を の順に並べる', 7: '「〜します」の文を日本語に直す', 8: '「〜します」の文を英語で書く', 9: 'do not の意味が分かる', 10: 'do not を動詞の前に置く', 11: '否定文を日本語に直す', 12: '否定文を英語で書く', 13: 'Do を文の最初に置く', 14: 'Do you 〜? に答える', 15: '疑問文を日本語に直す', 16: '疑問文を英語で書く', 17: '短い形 don’t を使う' },
    make(seed) {
      const r = rng(seed), S = [['I', '私は', 'am'], ['You', 'あなたは', 'are']];
      // [動詞, 何を, 〜します, 〜しません, 〜しますか]。冠詞や複数形がいらない組み合わせだけ
      const o = (v, w, j) => [v, w, `${j}ます`, `${j}ません`, `${j}ますか`], like = (w, j) => ['like', w, `${j}が好きです`, `${j}が好きではありません`, `${j}が好きですか`];
      const V = [o('play', 'tennis', 'テニスをし'), o('eat', 'curry', 'カレーを食べ'), o('drink', 'milk', '牛乳を飲み'), o('watch', 'TV', 'テレビを見'), o('study', 'English', '英語を勉強し'), like('music', '音楽'), like('tennis', 'テニス'), like('curry', 'カレー'), like('milk', '牛乳'), like('English', '英語')];
      const row = (k, [s, sj, b], [v, w, ...j]) => ({ k, s, b, v, w, vw: `${v} ${w}`, neg: k === 1, en: k === 2 ? `Do you ${v} ${w}?` : `${s}${k ? ' do not' : ''} ${v} ${w}.`, ja: `${sj}${j[k]}。`, key: `${k}${s}${v}${w}` });
      const aff = S.flatMap(s => V.map(v => row(0, s, v))), neg = S.flatMap(s => V.map(v => row(1, s, v))), ask = V.map(v => row(2, S[1], v));
      const be = S.flatMap(([s, sj, b]) => [['busy', 'いそがしいです'], ['happy', 'うれしいです'], ['tired', 'つかれています']].map(([w, j]) => ({ k: 3, s, b, v: b, w, vw: w, en: `${s} ${b} ${w}.`, ja: `${sj}${j}。`, key: `be${s}${w}` })));
      const take = picker(r, { vw: 2.5, v: 3.5, s: 2.5 }), side = sides(r), other = sides(r);
      const toks = q => q.k === 2 ? ['Do', 'you', q.v, q.w] : [q.s, ...(q.k ? ['do', 'not'] : []), q.v, q.w];
      const why = q => q.k === 2 ? `Do → you → ${q.v} → ${q.w}。最後は ?` : `主語 ${q.s}${q.k ? ' → do not' : ''} → ${q.v} → ${q.w}${q.k ? '（don’t でも正しい）' : ''}`;
      const ja = q => `<p class="l-ja">${esc(q.ja)}</p>`, ch = (a, b) => `<b class="l-ch">( ${side(a, b).join(' / ')}\u00a0)</b>`   /* a が正解 */;
      const P = {
        find: q => ({ type: 'find', html: `<p>${en(esc(q.en))}</p>`, a: `主語 ${q.s}　動詞 ${q.v}`, skill: 1, en: q.en }),
        kind: q => ({ type: 'choice', html: `<p>${en(`${q.s} ${ch(q.v, q.k === 3 ? 'like' : q.b)} ${q.w}.`)}</p>${ja(q)}`, a: q.v, how: q.k === 3 ? `ようすを言う文なので be動詞の ${q.b}` : `${/好き/.test(q.ja) ? '「好き」' : '動き'}を言う文なので一般動詞の ${q.v}`, skill: 4, en: q.en }),
        not: q => { const x = other(`${q.b} not`, 'not')[0]; return { type: 'choice', html: `<p>${en(`${q.s} ${ch('do not', x)} ${q.v} ${q.w}.`)}</p>${ja(q)}`, a: 'do not', how: x === 'not' ? 'not だけでは作れない。do もいる' : `動詞は ${q.v}。be動詞は使わない`, skill: 10, en: q.en }; },
        start: q => ({ type: 'choice', html: `<p>${en(`${ch('Do', 'Are')} you ${q.v} ${q.w}?`)}</p>${ja(q)}`, a: 'Do', how: `動詞が ${q.v}（一般動詞）なので Do`, skill: 13, en: q.en }),
        reply: (q, yes) => ({ type: 'choice', html: `<p>${en(esc(q.en))}</p><p>${en(yes ? `Yes, I ${ch('do', 'am')}.` : `No, I ${ch('do not', 'am not')}.`)}</p>`, a: yes ? 'do' : 'do not', how: 'Do でたずねられたら、do で答える', skill: 14, en: `${q.en} ${yes ? 'Yes, I do.' : 'No, I do not.'}` }),
        answer: (q, yes) => ({ type: 'answer', html: `<p>${en(esc(q.en))}<span class="l-hint1">［ ${yes ? 'はい' : 'いいえ'} ］</span></p>${staff}`, a: yes ? 'Yes, I do.' : 'No, I do not.', how: yes ? 'you（あなた）にたずねられたので、I（私）で答える' : 'No, I don’t. でも正しい', skill: 14, en: `${q.en} ${yes ? 'Yes, I do.' : 'No, I do not.'}` }),
        fill: q => ({ type: 'fill', html: `<p>${en(q.k ? `${q.s} ${gapS} ${gapS} ${q.v} ${q.w}.` : `${q.s} ${gap} ${q.w}.`)}</p>${ja(q)}`, a: q.k ? 'do not' : q.v, how: q.k ? `動詞 ${q.v} の前に do not` : '', skill: q.k ? 10 : 5, en: q.en }),
        order: q => ({ type: 'order', html: `${ja(q)}<p>${en(`( ${mixed(toks(q), r).join(' / ')} )`)}</p>${staff}`, a: q.en, how: why(q), skill: [6, 10, 13][q.k], en: q.en }),
        rewrite: q => ({ type: 'rewrite', html: `<p>${en(`${q.s} ${q.v} ${q.w}.`)}</p>${staff}`, a: q.en, how: q.k === 2 ? '文の最初に Do を置き、最後を ? にする' : `動詞 ${q.v} をさがして、その前に do not を入れる`, skill: q.k === 2 ? 13 : 10, en: q.en }),
        toJa: q => ({ type: 'toJa', html: `<p>${en(esc(q.en))}</p>${line}`, a: q.ja, how: ['', 'do not があるので「〜ない」という意味にする', 'Do で始まり ? で終わるので「〜か」とたずねる'][q.k], skill: [7, 11, 15][q.k], en: q.en }),
        hint: q => ({ type: 'hint', html: `<p class="l-ja l-big">${esc(q.ja)}<span class="l-hint1">［ ${en(q.v)} ］</span></p>${staff}`, a: q.en, how: why(q), skill: [8, 12, 16][q.k], en: q.en }),
        free: q => ({ type: 'free', html: `<p class="l-ja l-big">${esc(q.ja)}</p>${staff}`, a: q.en, how: why(q), skill: [8, 12, 16][q.k], en: q.en }),
        // 典型的なまちがい：be動詞を入れてしまう／日本語の語順／do がない／Are で始める
        fix: (q, kind) => { const [bad, how, skill] = { be: [`${q.s} ${q.b} ${q.v} ${q.w}.`, `動詞は ${q.v} の1つだけ。${q.b} はいらない`, 4], order: [`${q.s} ${q.w} ${q.v}.`, `「何を」より動詞が先。${q.v} を ${q.s} のすぐ後ろに置く`, 3], not: [`${q.s} not ${q.v} ${q.w}.`, `not だけでは作れない。${q.v} の前に do not を置く`, 10], are: [`Are you ${q.v} ${q.w}?`, `動詞が ${q.v} なので、Are ではなく Do で始める`, 13] }[kind]; return { type: 'fix', html: `<p>${en(esc(bad))}<span class="l-ja">（${esc(q.ja)}）</span></p>${staff}`, a: q.en, how, skill, en: q.en }; },
        short: q => ({ type: 'short', html: `<p>${en(`${q.s} <u>do not</u> ${q.v} ${q.w}.`)}</p>${staff}`, a: `${q.s} don't ${q.v} ${q.w}.`, how: 'do not → don’t', skill: 17, en: q.en }),
        word: ([w, m]) => ({ type: 'word', html: `<p><span class="l-ja l-big">${esc(m)}</span>　${gap}${gap}</p>`, a: w, skill: 2, en: w }),
      };
      const ex = (title, type, items, how = HOW[type], cls = '') => ({ ex: title, how, items, cls }), two = 'l-two', vs = (a, b) => ['html', `<div class="l-vs">${[a, b].map(([t, e, j]) => `<div><b>${t}</b><p>${en(e)}</p><p>${j}</p></div>`).join('<i>→</i>')}</div>`];
      const m = {}, H = { q: '次の文を、疑問文に書きかえましょう。', oq: '日本語に合うように、語を正しい順に並べて書きましょう。最後に ? を付けます。', hint: '日本語に合う英文を書きましょう。ヒントは動詞だけです。' };
      m.words = [['play', 'プレイ', '（スポーツを）する'], ['tennis', 'テニス', 'テニス'], ['eat', 'イート', '食べる'], ['curry', 'カリー', 'カレー'], ['drink', 'ドリンク', '飲む'], ['milk', 'ミルク', '牛乳'], ['watch', 'ウォッチ', '（テレビなどを）見る'], ['TV', 'ティービー', 'テレビ'], ['study', 'スタディ', '勉強する'], ['English', 'イングリッシュ', '英語'], ['like', 'ライク', '〜が好きだ'], ['music', 'ミュージック', '音楽']];
      const [e1, e2] = [take(1, ask)[0], take(1, ask)[0]];
      m.pages = [
        { skills: [2], h: '準備：この冊子で使う単語', aim: '左の6語が動詞、右の6語が「何を」に入る言葉です。', body: [['words', m.words], ['text', ['カタカナは目安です。先生のあとに続けて、声に出して読みましょう。', 'English は、文のどこにあっても**大文字**で始めます。TV は2文字とも大文字です。', '**動詞と「何を」に使うのは、この12語だけです。** 忘れたら、いつでもこのページにもどってかまいません。']], ex('単語を書く', 'word', shuffle(m.words, r).map(w => P.word([w[0], w[2].replace(/（.*?）|〜が/g, '')])), HOW.word, two)] },
        { skills: [1, 3], h: '「私はテニスをします」は、どんな順番？', aim: '「何をするか」の動詞を、主語のすぐ後ろに置くことを知ります。', body: [['text', ['play（する）・eat（食べる）・like（好きだ）のように、動きや気持ちを表す動詞を**一般動詞**といいます。']], ['sub', '日本語とくらべてみよう'], ['order', { en: [['I', '主語'], ['play', '動詞'], ['tennis.', '何を']], ja: [['私は', '主語'], ['テニスを', '何を'], ['します。', '動詞']], link: [[0, 0], [1, 2], [2, 1]] }], ['text', ['日本語の動詞は**文の最後**、英語の動詞は**主語のすぐ後ろ**です。「テニスを」の「を」にあたる英語はありません。動詞の後ろに置くだけで伝わります。']], ['point', '英語は「主語 → 動詞 → 何を」の順。'], ex('見つける', 'find', take(6, aff).map(P.find), HOW.find, two)] },
        { skills: [4], h: 'be動詞の文と、どうちがう？', aim: 'am / are を使う文と、一般動詞を使う文を見分けます。', body: [['text', ['「だれが、どうする」と言う文では、主語1つに動詞は**1つ**です。be動詞（am / are）も動詞なので、play や like といっしょには使いません。']], ['html', `<table class="l-tb l-wtb"><thead><tr><th>言いたいこと</th><th>使う動詞</th><th>例</th></tr></thead><tbody><tr><td>ようす・職業（〜です）</td><td>be動詞</td><td>${en('I <u>am</u> busy.')}<br>私はいそがしいです。</td></tr><tr><td>動き（〜します）</td><td>一般動詞</td><td>${en('I <u>play</u> tennis.')}<br>私はテニスをします。</td></tr><tr><td>好き（〜が好きです）</td><td>一般動詞 like</td><td>${en('I <u>like</u> music.')}<br>私は音楽が好きです。</td></tr></tbody></table>`], ['text', ['「好きです」は「です」で終わりますが、使うのは am ではなく **like** です。like 1語で「好きだ」という意味になります。']], ['point', 'am / are と一般動詞は、いっしょに使わない。どちらか1つ。'], ['text', ['思い出そう：busy（いそがしい）　happy（うれしい）　tired（つかれた）']], ex('選ぶ', 'choice', shuffle([...take(2, aff.filter(q => q.v === 'like')), ...take(4, aff.filter(q => q.v !== 'like')), ...take(4, be)], r).map(P.kind), HOW.choice, two)] },
        { skills: [5, 6], h: '「〜します」の文を作ろう', aim: '主語 → 動詞 → 何を の順に、自分で文を組み立てます。', body: [['steps', '「あなたは牛乳を飲みます。」を英語にしよう。', [['だれの話？', '「あなた」 → You'], ['どうする？（動詞）', '「飲みます」 → drink'], ['何を？', '「牛乳を」 → milk'], ['主語 → 動詞 → 何を の順に並べる', 'You - drink - milk']], 'You drink milk.'], ex('穴埋め', 'fill', take(4, aff).map(P.fill), HOW.fill, two), ex('並べる', 'order', take(3, aff).map(P.order))] },
        { skills: [7], h: '「〜します」の文の意味をつかもう', aim: '英語を読んで、自然な日本語に直します。', body: [['steps', 'I study English. を日本語に直そう。', [['主語はだれ？', 'I → 私は'], ['動詞の後ろにあるのは？', 'English → 英語を'], ['動詞の意味を最後に置く', 'study → 勉強します']], '私は英語を勉強します。'], ['text', ['like の文は「〜**が**好きです」と直します。']], ex('日本語に直す', 'toJa', take(7, aff).map(P.toJa))] },
        { skills: [8], h: '「〜します」の文を、自分で書こう', aim: 'ヒントを減らしながら、英文を1から書きます。', body: [['steps', '「私は音楽が好きです。」を英語にしよう。', [['だれの話？', '「私」 → I'], ['動詞は？（「です」につられない）', '「好きです」 → like'], ['何が好き？', '「音楽」 → music']], 'I like music.'], ex('ヒントを使って書く', 'hint', take(3, aff).map(P.hint), H.hint), ex('自分の力で書く', 'free', take(4, aff).map(P.free))] },
        { skills: [9, 10], h: '「〜しません」の文を作ろう', aim: 'do not を入れる場所を覚えます。', body: [['text', ['一般動詞の否定文には **do not（ドゥー ノット）** の2語を使います。この do は、否定文を作るための言葉で、「する」という意味はありません。']], vs(['「〜します」の文', 'I drink milk.', '私は牛乳を飲みます。'], ['否定文', 'I <u>do not</u> drink milk.', '私は牛乳を飲みません。']), ['point', 'do not は、動詞の**すぐ前**。動詞と「何を」はそのまま。'], ['text', ['be動詞の否定文（I am not busy.）とは、作り方がちがいます。']], ex('選ぶ', 'choice', take(4, neg).map(P.not), HOW.choice, two), ex('書きかえる', 'rewrite', take(3, neg).map(P.rewrite))] },
        { skills: [10], h: '否定文を組み立てよう', aim: 'do not と動詞を、正しい順に置けるようにします。', body: [['steps', '「あなたはテレビを見ません。」を英語にしよう。', [['だれの話？', '「あなた」 → You'], ['「ません」があるので', '動詞の前に do not'], ['動詞は？', '「見る」 → watch'], ['何を？', '「テレビを」 → TV']], 'You do not watch TV.'], ex('穴埋め', 'fill', take(4, neg).map(P.fill), HOW.fill, two), ex('並べる', 'order', take(3, neg).map(P.order))] },
        { skills: [11, 12], h: '否定文を読もう・書こう', aim: 'do not を見落とさずに読み、自分でも書きます。', body: [['steps', 'I do not like curry. を日本語に直そう。', [['主語はだれ？', 'I → 私は'], ['do not はある？', 'ある → 「〜ない」'], ['動詞と、その後ろは？', 'like curry → カレーが好き']], '私はカレーが好きではありません。'], ex('日本語に直す', 'toJa', shuffle([...take(3, neg), ...take(1, aff)], r).map(P.toJa), '次の英文を、日本語に直しましょう。do not のない文も混ざっています。'), ex('自分の力で書く', 'free', shuffle([...take(2, neg), ...take(1, aff)], r).map(P.free), 'ヒントはありません。「〜します」か「〜しません」かを、自分で決めて書きましょう。')] },
        { skills: [13], h: '「〜しますか」の文を作ろう', aim: 'たずねる文を、Do で始められるようにします。', body: [['text', ['「〜しますか」とたずねる文を**疑問文**といいます。文の最初に **Do** を置き、最後を **?（クエスチョンマーク）** にします。']], vs(['「〜します」の文', 'You like music.', 'あなたは音楽が好きです。'], ['疑問文', '<u>Do</u> you like music<u>?</u>', 'あなたは音楽が好きですか。']), ['point', 'Do を最初に置くだけ。you から後ろの順番は変えない。'], ['text', ['文の最初ではなくなるので、You は小文字の you になります。']], ex('選ぶ', 'choice', take(4, ask).map(P.start), HOW.choice, two), ex('書きかえる', 'rewrite', take(3, ask).map(P.rewrite), H.q)] },
        { skills: [14], h: 'Do you 〜? に答えよう', aim: 'はい・いいえを、do を使って答えます。', body: [['text', ['**Do** でたずねられたら、答えにも **do** を使います。「あなたは」とたずねられたので、答えの主語は **I（私は）** です。']], ['html', `<table class="l-tb l-wtb"><thead><tr><th>たずねる文</th><th>はい</th><th>いいえ</th></tr></thead><tbody><tr><td>${en('Do you play tennis?')}<br>あなたはテニスをしますか。</td><td>${en('Yes, I do.')}<br>はい、します。</td><td>${en('No, I do not.')}<br>いいえ、しません。</td></tr></tbody></table>`], ['point', 'Do 〜? には、Yes, I do. か No, I do not. で答える。'], ex('選ぶ', 'choice', take(4, ask).map((q, i) => P.reply(q, i % 2 === 0)), HOW.choice, two), ex('答えを書く', 'answer', take(4, ask).map((q, i) => P.answer(q, i % 2 === 1)), '［　］に合わせて、質問に英語で答えましょう。')] },
        { skills: [15, 16], h: '疑問文を読もう・書こう', aim: 'たずねる文を読み、自分でも書きます。', body: [['steps', '「あなたは英語を勉強しますか。」を英語にしよう。', [['たずねている？', '「〜か」 → Do で始める'], ['だれの話？', '「あなた」 → you'], ['動詞は？', '「勉強する」 → study'], ['何を？', '「英語を」 → English。最後は ?']], 'Do you study English?'], ex('日本語に直す', 'toJa', take(2, ask).map(P.toJa)), ex('並べる', 'order', take(1, ask).map(P.order), H.oq), ex('自分の力で書く', 'free', take(3, ask).map(P.free))] },
        { skills: [3, 4, 10, 13], h: 'まちがえやすいところ', aim: 'なぜまちがいなのかを、自分の言葉で言えるようにします。', body: [['wrong', [['I am play tennis.', 'I play tennis.', '動詞は play の1つだけです。am は入れません。'], ['I curry eat.', 'I eat curry.', '日本語の順番のままです。動詞を主語のすぐ後ろに置きます。'], ['I not watch TV.', 'I do not watch TV.', 'not だけでは作れません。動詞の前に do not を置きます。'], ['Are you drink milk?', 'Do you drink milk?', '動詞が drink（一般動詞）なので、Do で始めます。']]], ex('まちがいを直す', 'fix', shuffle([['be', take(1, aff.filter(q => q.v !== 'like'))[0]], ['order', take(1, aff)[0]], ['not', take(1, neg)[0]], ['are', take(1, ask)[0]], ['be', take(1, aff.filter(q => q.v === 'like'))[0]]], r).map(([k, q]) => P.fix(q, k)))] },
        { skills: [17], h: 'プラスα：短い形 don’t', aim: '会話でよく使う、短い言い方を知ります。', body: [['text', ['do not は、くっつけて **don’t（ドウント）** と短く言うことがよくあります。とばした o の代わりに **’（アポストロフィ）** を付けます。', '**do not と書ければ、この単元は合格です。** ここは、時間があるときに取り組みましょう。']], ['html', `<table class="l-tb"><thead><tr><th>もとの形</th><th>短い形</th></tr></thead><tbody>${[['I do not like milk.', "I don't like milk."], ['No, I do not.', "No, I don't."]].map(x => `<tr><td lang="en">${x[0]}</td><td lang="en">${x[1]}</td></tr>`).join('')}</tbody></table>`], ['point', 'Yes, I do. は短くしません。'], ex('短い形に直す', 'short', take(5, neg).map(P.short))] },
      ];
      const one = src => take(1, src)[0], I = a => a.filter(q => q.s === 'I'), Y = a => a.filter(q => q.s === 'You');
      m.test = [ex('選ぶ', 'choice', [P.kind(one(aff)), P.start(e1), P.reply(e2, true)]), ex('穴埋め', 'fill', [P.fill(one(aff)), P.fill(one(neg))]), ex('並べる', 'order', [P.order(one(aff)), P.order(one(neg))]), ex('日本語に直す', 'toJa', [P.toJa(one(neg)), P.toJa(one(ask))]), ex('自分の力で書く', 'free', [P.free(one(I(aff))), P.free(one(Y(neg))), P.free(one(ask))])];
      return m;
    },
    pass: 10,
    guide: {
      goal: ['I / You を主語にして「〜します」「〜しません」「〜しますか」の文を、ヒントなしで書ける。', 'Do you 〜? に Yes, I do. / No, I do not. で答えられる。', '「どうして am を入れないの？」に「play や like が動詞だから」と答えられる。'],
      before: ['am / are の文（I am busy. / I am not busy.）が書ける。まだなら、be動詞の am / are の超基礎を先に行う。', '1ページ目の動詞6語を、声に出して読める。意味は全部覚えていなくてよい。'],
      talk: [['語順', '「だれが、どうする、何を。英語は『どうする』が2番目だよ。」'], ['be動詞', '「この文の動詞は play だよ。だから、am の出番はないよ。」'], ['「好きです」', '「『です』があっても am じゃないよ。like だけで『好きだ』だよ。」'], ['否定文', '「動詞をさがして、その前に do not を入れよう。」'], ['疑問文', '「文はそのまま。前に Do を置いて、最後を ? にするだけ。」']],
      ask: [['この文の動詞はどれ？ いくつある？', 'am / are と一般動詞を、いっしょに使っていないか'], ['「テニスを」は、どこに置く？', '動詞の後ろに置けるか'], ['「飲みません」なら、何を足す？ どこに？', 'do not の位置'], ['Are と Do、どちらで始める？ どうして？', '動詞を見て決めているか']],
      miss: [['I am play tennis. / I am like music.', 'am / are と一般動詞は、どちらか1つ', [4]], ['I tennis play.', '英語の語順', [3, 6]], ['I not play tennis. / I am not play tennis.', 'do not の作り方と位置', [10]], ['Are you like music?', '一般動詞の疑問文は Do', [13]], ['Do you 〜? に Yes, I am. と答える', '答え方', [14]], ['否定文を「〜します」と訳す', 'do not の意味', [9, 11]]],
      
      next: ['確認テストが10問以上正解、しかも「自分の力で書く」が3問中2問以上正解 → 標準の冊子の「4 「何を」「いつ」をたずねる」へ進む。', '9問以下 → まちがえた問題の「もどるページ」だけをやり直し、冊子番号を変えて確認テストをもう一度行う。', 'am / are を入れるまちがいが続く → 「be動詞の文と、どうちがう？」のページにもどり、文の動詞に下線を引いてから書く。'],
    },
  },
};

// 冊子を1回の授業分（2〜4ページ）に分ける。「読もう・書こう」のような、書いて終わるページの後で切る。最後の回は「まちがえやすいところ」から確認テストまで
const DONE = /書こう|使い分け|答えよう/, NG = 'まちがえやすいところ';
function split(pages) {
  const end = pages.findIndex(p => p.h === NG), best = [[0, []]];
  for (let j = 1; j <= end; j++) for (let i = Math.max(0, j - 4); i < j; i++) {   // best[j]：jページ目までの、いちばん無理のない分け方
    const n = j - i; if (!best[i] || n < 2 || n > 4) continue;
    const c = best[i][0] + (n === 3 || !i && n === 4 ? 0 : i ? 2 : 1) + (/書こう|使い分け/.test(pages[j - 1].h) ? 0 : DONE.test(pages[j - 1].h) ? 1 : 3); if (!best[j] || c < best[j][0]) best[j] = [c, [...best[i][1], [i, j]]];
  }
  return [...best[end][1], [end, pages.length]];   // [はじめ, 終わりの次]
}

function markup(unit, seed, part = 'all', step = 0) {
  const u = window.GE.D.units.find(x => x.id === unit), d = DEEP[unit], m = d.make(seed), name = `中${u.grade}　${d.title}`, label = `冊子番号 ${seed}・超基礎`, steps = split(m.pages), [from, to] = steps[step - 1] || [0, m.pages.length], last = to === m.pages.length;
  const page = (body, kind, no) => `<section class="l-page l-deep l-${kind}" data-kind="${kind}">${body}<footer><span>${esc(name)}</span><span>${no ? `${no}ページ　` : ''}${esc(label)}</span></footer></section>`;
  const at = {}; m.pages.forEach((p, i) => { if (p.h !== 'まちがえやすいところ') for (const s of p.skills) at[s] ??= i + 1; });   // 技能 → 教えているページ
  const list = (x, from = 1) => `<div class="l-ex"><h3>${x.ex}</h3><p class="l-how">${x.how}</p><ol class="l-q ${x.cls}">${x.items.map((q, i) => `<li data-type="${q.type}" data-en="${esc(q.en)}"><span class="l-n">(${i + from})</span><div>${q.html}</div></li>`).join('')}</ol></div>`;
  const block = b => Array.isArray(b) ? BLOCK[b[0]](...b.slice(1)) : list(b);
  const cover = page(`<header class="l-top"><p>中${u.grade}　英語をはじめから　超基礎</p><h1>${esc(d.title)}</h1><p class="l-lead">${esc(d.lead)}</p><p class="l-name">氏名<i></i>日付<i></i></p></header>
    <h3>この冊子の進み方</h3><ol class="l-goals l-map${m.pages.length > 13 ? ' l-slim' : ''}${m.pages.length > 15 ? ' l-slim2' : ''}">${m.pages.map((p, i) => `<li><b>${i + 1}</b><span>${esc(p.h)}<small>${esc(p.aim)}</small></span><i></i></li>`).join('')}<li><b>${m.pages.length + 1}</b><span>確認テスト<small>何ができるようになったかを確かめます。</small></span><i></i></li></ol>
    <p class="l-tip">左の数字はページです。1日に全部やらなくてかまいません。終わったら、右の□に✓を付けましょう。</p><p class="l-tip">${esc(d.note)}</p>`, 'cover');
  // 1回分だけ刷るときの表紙：今日のページと、前の回までに習った単語（単語のページが手元になくても困らないように）
  const now = m.pages.slice(from, to), known = [...new Map(m.pages.slice(0, from).flatMap(p => p.body.filter(b => b[0] === 'words').flatMap(b => b[1])).map(w => [w[0], w])).values()];
  const dayCover = () => page(`<header class="l-top"><p>中${u.grade}　英語をはじめから　超基礎　${step}回目（全${steps.length}回）</p><h1>${esc(d.title)}</h1><p class="l-name">氏名<i></i>日付<i></i></p></header>
    <h3>今日のページ</h3><ol class="l-goals l-map">${now.map((p, i) => `<li><b>${from + i + 1}</b><span>${esc(p.h)}<small>${esc(p.aim)}</small></span><i></i></li>`).join('')}${last ? `<li><b>${to + 1}</b><span>確認テスト<small>何ができるようになったかを確かめます。</small></span><i></i></li>` : ''}</ol>
    <p class="l-tip">左の数字は、冊子全体のページです。終わったら、右の□に✓を付けましょう。</p>${known.length ? `<h3>前の回までに出た単語</h3>${BLOCK.words(known)}<p class="l-tip">忘れたら、ここを見てかまいません。</p>` : ''}`, 'cover');
  const body = now.map((p, k) => [p, from + k]).map(([p, i]) => page(`<header class="l-h"><span>${i + 1}</span><h2>${esc(p.h)}</h2></header><p class="l-aim"><b>めあて</b>${esc(p.aim)}</p>${p.body.map(block).join('')}`, 'step', i + 1));
  let n = 1; const flat = m.test.flatMap(x => x.items), rows = m.test.map(x => { const h = list(x, n); n += x.items.length; return h; });
  const cut = 3, judge = [...new Set(flat.map(q => q.skill))].map(k => ({ k, at: at[k], q: flat.flatMap((q, i) => q.skill === k ? [i + 1] : []) })), half = Math.ceil(judge.length / 2);   // 技能ごとの問題番号
  const judged = list => `<table class="l-tb l-jd"><thead><tr><th>問題</th><th>できること</th><th>もどる</th><th>○</th><th>△</th></tr></thead><tbody>${list.map(x => `<tr data-skill="${x.k}"><td>${x.q.join('・')}</td><td>${esc(d.skills[x.k])}</td><td>${x.at}ページ</td><td><i></i></td><td><i></i></td></tr>`).join('')}</tbody></table>`;   // 確認テストは2ページ：1〜3番目の形式／残り
  const tests = [page(`<header class="l-h l-hd"><span>確認テスト 1</span><h2>${esc(d.title)}</h2></header><p class="l-score">氏名<i></i>日付<i></i>正解<i></i>／ ${flat.length}問</p><p class="l-how">前のページを見ないで解きましょう。</p>${rows.slice(0, cut).join('')}`, 'test', m.pages.length + 1),
    page(`<header class="l-h l-hd"><span>確認テスト 2</span><h2>${esc(d.title)}</h2></header>${rows.slice(cut).join('')}<div class="l-back"><h3>できることを確かめよう</h3><p>問題が全部正解なら ○、1問でもまちがえたら △ の□に✓を付けます。</p><div>${judged(judge.slice(0, half))}${judged(judge.slice(half))}</div><p>△ があれば、そのページだけをやり直しましょう。${d.pass}問以上正解で、△ のページも直せたら、次へ進みましょう。</p></div>`, 'test', m.pages.length + 2)];
  const ans = (x, from = 1) => { const h = x.items.some(q => q.how); return `<div class="l-a"><h4>${x.ex}</h4><ol class="${h ? '' : 'l-acols'}">${x.items.map((q, i) => `<li><span class="l-n">(${i + from})</span><div><b${/toJa|find/.test(q.type) ? '' : ' lang="en"'}>${esc(q.a)}</b>${q.how ? `<small>${esc(q.how)}</small>` : ''}</div></li>`).join('')}</ol></div>`; };
  const sheet = (title, inner) => `<section class="l-answers l-dans" data-kind="answers"><header><h2>${title}</h2><p>${esc(name)} ／ ${esc(label)}</p></header>${inner}</section>`;
  const testAns = () => { let k = 1; return `<h3>確認テスト</h3>${m.test.map(x => { const h = ans(x, k); k += x.items.length; return h; }).join('')}`; };
  const answers = sheet('解答と考え方', now.map((p, k) => { const i = from + k, x = p.body.filter(b => !Array.isArray(b)); return x.length ? `<h3>${i + 1}ページ　${esc(p.h)}</h3>${x.map(y => ans(y)).join('')}` : ''; }).join('') + (last ? testAns() : ''));
  const g = d.guide, li = a => `<ul class="l-gl">${a.map(x => `<li>${mix(x)}</li>`).join('')}</ul>`;
  const tb = (head, rows) => `<table class="l-tb l-gt"><thead><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(c => `<td>${mix(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const pageOf = s => [...new Set(s.map(x => at[x]))].join('・') + 'ページ';
  const guide = [page(`<header class="l-h l-hd"><span>講師用</span><h2>${esc(d.title)}　教え方の資料</h2></header><h3>指導目標（できれば合格）</h3>${li(g.goal)}<h3>始める前に</h3>${li(g.before)}<h3>進め方の目安</h3><p>1回45分なら${steps.length}回が目安です（${steps.map(([a, b], i) => `${'①②③④⑤⑥⑦⑧'[i]} ${a + 1 === b ? '' : `${a + 1}〜`}${b}ページ${b === m.pages.length ? 'と確認テスト' : ''}`).join('、')}）。画面の「印刷する範囲」で、1回分ずつ印刷できます。生徒のようすに合わせて、とちゅうで止まってもかまいません。${esc(g.more || '')}</p><h3>生徒への言い方の例</h3>${tb(['場面', '言い方'], g.talk)}<h3>理解を確かめる質問</h3>${tb(['質問', '見るところ'], g.ask)}`, 'guide'),
    page(`<header class="l-h l-hd"><span>講師用</span><h2>まちがいの見方と、次に進む目安</h2></header><h3>よくあるまちがいと、もどるところ</h3>${tb(['まちがい', '足りない理解', 'もどる'], g.miss.map(([a, b, s]) => [a, b, pageOf(s)]))}<h3>技能とページ</h3>${(a => a.length > 17 ? `<div class="l-two2">${[a.slice(0, Math.ceil(a.length / 2)), a.slice(Math.ceil(a.length / 2))].map(x => tb(['番号', '技能', 'ページ'], x)).join('')}</div>` : tb(['番号', '技能', 'ページ'], a))(Object.entries(d.skills).map(([k, v]) => [k, v, at[k]]))}<h3>次に進む目安</h3>${li(g.next)}`, 'guide')].join('');
  const html = part === 'answers' ? answers : part === 'test' ? tests.join('') + sheet('確認テストの解答', testAns()) : part === 'guide' ? guide : (step ? dayCover() : cover) + body.join('') + (last ? tests.join('') : '') + answers;
  const items = [...now.flatMap(p => p.body.filter(b => !Array.isArray(b))), ...(last ? m.test : [])].flatMap(x => x.items);
  return { html, pages: { teach: 0, drill: 0, test: last ? 2 : 0, body: now.length + (last ? 3 : 1), guide: 2 }, book: { deep: true, count: items.length, over: 0, set: { vocab: 0 }, items, skills: d.skills, at, steps: steps.map(([a, b]) => ({ from: a + 1, to: b, h: m.pages.slice(a, b).map(p => p.h), test: b === m.pages.length })) }, words: [] };
}
// その単元の土台になる単元（ここができないと進めないもの）。採点の画面で「それでもむずかしいとき」に出す
const BASE = { 'g1-u02': 'g1-u01', 'g1-u03': 'g1-u01', 'g1-u04': 'g1-u01', 'g1-u05': 'g1-u04', 'g1-u06': 'g1-u04', 'g1-u07': 'g1-u01', 'g1-u08': 'g1-u04', 'g1-u09': 'g1-u06', 'g1-u10': 'g1-u06', 'g1-u11': 'g1-u04', 'g1-u12': 'g1-u06', 'g1-u13': 'g1-u03', 'g1-u14': 'g1-u06', 'g1-u15': 'g1-u03', 'g1-u16': 'g1-u13', 'g1-u17': 'g1-u05',
  'g2-u01': 'g1-u06', 'g2-u02': 'g1-u03', 'g2-u03': 'g1-u13', 'g2-u04': 'g1-u05', 'g2-u05': 'g1-u03', 'g2-u06': 'g1-u12', 'g2-u07': 'g1-u09', 'g2-u08': 'g1-u06', 'g2-u09': 'g1-u13', 'g2-u10': 'g1-u08', 'g2-u11': 'g1-u07', 'g2-u12': 'g2-u11', 'g2-u13': 'g2-u02', 'g2-u14': 'g2-u01',
  'g3-u01': 'g2-u01', 'g3-u02': 'g2-u02', 'g3-u03': 'g2-u08', 'g3-u04': 'g2-u10', 'g3-u05': 'g1-u10', 'g3-u06': 'g2-u08', 'g3-u07': 'g2-u13', 'g3-u08': 'g3-u07', 'g3-u09': 'g2-u10' };
window.LESSON.deep = { base: BASE, has: id => !!DEEP[id], markup, steps: (id, seed) => split(DEEP[id].make(seed).pages).length, data: DEEP, kit: { HOW, picker, sides, line, gap, gapS } };
})();
