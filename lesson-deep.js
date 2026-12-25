// 超基礎の冊子（2026-12-26）：英語をはじめて習う生徒・学び直しの生徒に、先生の授業の順番のまま教える。試験単元は be動詞の am / are。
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
const line = '<span class="l-line"></span>', gap = '<span class="l-blank"></span>';

// ---------- 単元の中身
const DEEP = {
  'g1-u01': {
    title: 'be動詞の am / are', lead: '「私は〜です」「あなたは〜です」と、その否定を、自分の力で書けるようになろう。',
    note: '「あなたは〜ですか」とたずねる文は、この冊子が終わってから、くわしさ「標準」の冊子で学びます。',
    skills: { 1: '主語が分かる', 2: '使う単語の意味が分かる', 3: '英語の語順が分かる', 4: 'be動詞の役目が分かる', 5: 'I と am を組み合わせる', 6: 'you と are を組み合わせる', 7: '主語 → be動詞 → 説明 の順に並べる', 8: 'ようすを言う文を作る', 9: '「1人の〜」に a を付ける', 10: '「〜です」の文を日本語に直す', 11: '「〜です」の文を英語で書く', 12: 'not の意味が分かる', 13: 'not を be動詞のすぐ後ろに置く', 14: '否定文を日本語に直す', 15: '否定文を英語で書く', 16: '「〜です」と「〜ではありません」を使い分ける', 17: '短い形を使う' },
    make(seed) {
      const r = rng(seed), S = [['I', '私は', 'am'], ['You', 'あなたは', 'are']];
      // [英語, 意味, 〜です, 〜ではありません]。「私は親切です」のように自分では言いにくい組み合わせは no で外す
      const A = [['happy', 'うれしい', 'うれしいです', 'うれしくありません'], ['sad', '悲しい', '悲しいです', '悲しくありません', 'You'], ['fine', '元気な', '元気です', '元気ではありません'], ['busy', 'いそがしい', 'いそがしいです', 'いそがしくありません'], ['tired', 'つかれた', 'つかれています', 'つかれていません'], ['kind', '親切な', '親切です', '親切ではありません', 'I']];
      const N = [['a student', '生徒', '生徒です', '生徒ではありません'], ['a teacher', '先生', '先生です', '先生ではありません'], ['a singer', '歌手', '歌手です', '歌手ではありません']];
      const all = (list, neg) => S.flatMap(([s, sj, b]) => list.filter(w => w[4] !== s).map(w => ({ s, b, w: w[0], hint: w[1], neg, en: `${s} ${b}${neg ? ' not' : ''} ${w[0]}.`, ja: `${sj}${neg ? w[3] : w[2]}。`, key: `${s}${w[0]}${neg}` })));
      const seen = new Map();   // 同じ英文ばかりにならないように、出た回数の少ない文から選ぶ
      // I と You が半分ずつ、同じ語が続かないように n 問えらぶ
      const take = (n, src) => { const out = [], c = shuffle(src, r); while (out.length < n && c.length) { const cost = q => (seen.get(q.key) || 0) * 3 + out.filter(o => o.w === q.w).length * 2.5 + out.filter(o => o.s === q.s).length * 2 + out.filter(o => o.neg === q.neg).length * 1.2; const q = c.sort((a, b) => cost(a) - cost(b)).shift(); seen.set(q.key, (seen.get(q.key) || 0) + 1); out.push(q); } return shuffle(out, r); };
      const aff = all(A, false), affN = all(N, false), neg = all(A, true), negN = all(N, true), both = [...aff, ...affN, ...neg, ...negN];
      const why = q => `主語 ${q.s} → ${q.b}${q.neg ? ' → not' : ''} → ${q.w}`, ask = skill => (q, o) => ({ ja: q.ja, skill, ...o, say: q });
      const toks = q => [q.s, q.b, ...(q.neg ? ['not'] : []), q.w];
      const P = {   // 問題の形。html：紙に出す文／a：答え／how：考え方
        find: q => ({ type: 'find', html: `<p>${en(esc(q.en))}</p>`, a: `主語 ${q.s}　動詞 ${q.b}`, skill: 1, en: q.en }),
        be: q => ({ type: 'choice', html: `<p>${en(`${q.s} <b class="l-ch">( ${mixed(['am', 'are'], r).join(' / ')} )</b> ${esc(q.w)}.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: q.b, how: `主語が ${q.s} なので ${q.b}`, skill: q.s === 'I' ? 5 : 6, en: q.en }),
        pos: q => ({ type: 'choice', html: `<p>${en(`${q.s} <b class="l-ch">( ${mixed([`${q.b} not`, `not ${q.b}`], r).join(' / ')} )</b> ${esc(q.w)}.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: `${q.b} not`, how: `not は ${q.b} のすぐ後ろ`, skill: 13, en: q.en }),
        an: q => { const w = q.w.replace(/^a /, ''), noun = /^a /.test(q.w); return { type: 'choice', html: `<p>${en(`${q.s} ${q.b} <b class="l-ch">( ${mixed([w, 'a ' + w], r).join(' / ')} )</b>.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: q.w, how: noun ? `${w} は「人」を表す言葉なので a を付ける` : `${w} は「ようす」を表す言葉なので a は付けない`, skill: 9, en: q.en }; },
        fill: q => ({ type: 'fill', html: `<p>${en(`${q.s} ${gap}${q.neg ? ' ' + gap : ''} ${esc(q.w)}.`)}</p><p class="l-ja">${esc(q.ja)}</p>`, a: q.b + (q.neg ? ' not' : ''), how: q.neg ? `${q.s} には ${q.b}、「ではない」は be動詞のすぐ後ろに not` : `主語が ${q.s} なので ${q.b}`, skill: q.neg ? 13 : q.s === 'I' ? 5 : 6, en: q.en }),
        order: q => ({ type: 'order', html: `<p class="l-ja">${esc(q.ja)}</p><p>${en(`( ${mixed(toks(q), r).map(esc).join(' / ')} )`)}</p>${staff}`, a: q.en, how: why(q), skill: q.neg ? 13 : /^a /.test(q.w) ? 7 : 8, en: q.en }),
        rewrite: q => ({ type: 'rewrite', html: `<p>${en(esc(q.en.replace(' not', '')))}</p>${staff}`, a: q.en, how: `${q.b} をさがして、そのすぐ後ろに not を入れる`, skill: 13, en: q.en }),
        toJa: q => ({ type: 'toJa', html: `<p>${en(esc(q.en))}</p>${line}`, a: q.ja, how: q.neg ? 'not があるので「〜ない」という意味にする' : '', skill: q.neg ? 14 : 10, en: q.en }),
        hint: q => ({ type: 'hint', html: `<p class="l-ja l-big">${esc(q.ja)}<span class="l-hint1">［ ${en(esc(q.w))} ］</span></p>${staff}`, a: q.en, how: why(q), skill: q.neg ? 15 : 11, en: q.en }),
        free: q => ({ type: 'free', html: `<p class="l-ja l-big">${esc(q.ja)}</p>${staff}`, a: q.en, how: why(q), skill: q.neg ? 15 : 11, en: q.en }),
        // 典型的なまちがい：am と are の取りちがえ／be動詞がない／語順／not の位置
        fix: (q, kind) => { const o = q.b === 'am' ? 'are' : 'am', [bad, how, skill] = { be: [`${q.s} ${o} ${q.w}.`, `${q.s} と組み合わせるのは ${q.b}`, q.s === 'I' ? 5 : 6], none: [`${q.s} ${q.w}.`, `動詞がない。${q.s} の後ろに ${q.b} を入れる`, 4], order: [`${q.s} ${q.w} ${q.b}.`, `主語 → be動詞 → 説明 の順にする`, 7], not: [`${q.s} not ${q.b} ${q.w}.`, `not は ${q.b} のすぐ後ろに置く`, 13] }[kind]; return { type: 'fix', html: `<p>${en(esc(bad))}<span class="l-ja">（${esc(q.ja)}）</span></p>${staff}`, a: q.en, how, skill, en: q.en }; },
        short: q => { const s = q.s === 'I' ? "I'm" : "You're", a = `${s}${q.neg ? ' not' : ''} ${q.w}.`; return { type: 'short', html: `<p>${en(`<u>${q.s} ${q.b}</u>${q.neg ? ' not' : ''} ${esc(q.w)}.`)}</p>${staff}`, a: q.neg && q.s === 'You' ? `${a}（You aren't ${q.w}. も正しい）` : a, how: `${q.s} ${q.b} → ${s}`, skill: 17, en: q.en }; },
        word: ([w, m]) => ({ type: 'word', html: `<p><span class="l-ja l-big">${esc(m)}</span>　${gap}${gap}</p>`, a: w, skill: 2, en: w }),
      };
      const ex = (title, type, items, how = HOW[type], cls = '') => ({ ex: title, how, items, cls });
      const m = {};
      m.words = [['I', 'アイ', '私は'], ['you', 'ユー', 'あなたは'], ['am', 'アム', 'I と使う be動詞'], ['are', 'アー', 'you と使う be動詞'], ['happy', 'ハッピー', 'うれしい'], ['sad', 'サッド', '悲しい'], ['fine', 'ファイン', '元気な'], ['busy', 'ビジー', 'いそがしい'], ['tired', 'タイアド', 'つかれた'], ['kind', 'カインド', '親切な']];
      const adj = m.words.slice(4).map(w => [w[0], w[2]]);
      m.pages = [
        { skills: [2], h: '準備：この冊子で使う単語', aim: '意味が分かる単語だけで、文の作り方を練習します。', body: [['words', m.words], ['text', ['カタカナは目安です。先生のあとに続けて、声に出して読みましょう。', '**5ページまでは、この10語だけで練習します。** 忘れたら、いつでもこのページにもどってかまいません。']], ex('単語を書く', 'word', shuffle([...adj, ['I', '私は'], ['you', 'あなたは']], r).map(P.word), HOW.word, 'l-two')] },
        { skills: [1, 3], h: '英語の文は、どんな順番？', aim: '「だれの話か」を先に言い、すぐ後ろに動詞を置くことを知ります。', body: [['sub', '主語と動詞'], ['text', ['**主語**は「だれの話か・何の話か」を表す言葉、**動詞**は文の中心になる言葉です。英語の文には、必ず主語と動詞があります。']], ['sub', '日本語とくらべてみよう'], ['order', { en: [['I', '主語'], ['am', '動詞'], ['busy.', '説明']], ja: [['私は', '主語'], ['いそがしい', '説明'], ['です。', '（英語の am）']], link: [[0, 0], [1, 2], [2, 1]] }], ['text', ['はじめに「私」のことを言うのは同じです。でも、日本語の「です」は**文の最後**、英語の am は**主語のすぐ後ろ**です。']], ['point', '英語は「主語 → 動詞 → 説明」の順。'], ex('見つける', 'find', take(6, aff).map(P.find), HOW.find, 'l-two')] },
        { skills: [4, 5, 6], h: 'be動詞は、何をする言葉？', aim: 'am・are が、主語と説明をつなぐことを知ります。', body: [['text', ['日本語では「私、元気。」のように、「です」がなくても伝わります。でも英語では、I fine. だけだと動詞がないので、**文になりません。**', 'そこで、「私」と「元気」を**つなぐ**言葉を入れます。それが **be動詞**です。am や are は be動詞の仲間です。']], ['tiles', [['I', '私'], ['am', 'つなぐ（＝）'], ['fine.', '元気']], '私は元気です。'], ['sub', 'どちらを使うかは、主語で決まる'], ['pairs', [['I', 'am', 'I am happy.', '私はうれしいです。'], ['You', 'are', 'You are kind.', 'あなたは親切です。']]], ['point', 'I には am、You には are。いつもセットで使う。'], ex('選ぶ', 'choice', take(6, aff).map(P.be))] },
        { skills: [7, 8], h: '「〜です」の文を作ろう', aim: '主語 → be動詞 → 説明 の順に、自分で文を組み立てます。', body: [['steps', '「あなたは元気です。」を英語にしよう。', [['だれの話？', '「あなた」 → You'], ['You とセットの be動詞は？', 'are'], ['どんなようす？', '「元気な」 → fine'], ['主語 → be動詞 → 説明 の順に並べる', 'You - are - fine']], 'You are fine.'], ['text', ['文の最初は**大文字**、最後は**ピリオド（.）**です。「私は」の I は、いつも大文字で書きます。']], ex('穴埋め', 'fill', take(4, aff).map(P.fill), HOW.fill, 'l-two'), ex('並べる', 'order', take(3, aff).map(P.order))] },
        { skills: [10], h: '「〜です」の文の意味をつかもう', aim: '英語を読んで、自然な日本語に直します。', body: [['steps', 'You are busy. を日本語に直そう。', [['主語はだれ？', 'You → あなたは'], ['説明はどんな意味？', 'busy → いそがしい'], ['日本語の順番にする（「です」を最後に）', 'あなたは - いそがしい - です']], 'あなたはいそがしいです。'], ex('日本語に直す', 'toJa', take(8, aff).map(P.toJa))] },
        { skills: [9], h: '「1人の〜」には a を付ける', aim: '職業や立場を言う文も作れるようにします。', body: [['words', [['a', 'ア', '1人の・1つの'], ['student', 'ステューデント', '生徒'], ['teacher', 'ティーチャー', '先生'], ['singer', 'シンガー', '歌手']]], ['text', ['student・teacher・singer は**人**を表す言葉です。1人について言うときは、前に **a** を付けます。日本語には訳しません。', 'happy や busy は**ようす**を表す言葉です。人ではないので、a は付けません。']], ['tiles', [['You', 'あなたは'], ['are', '＝'], ['a singer.', '（1人の）歌手']], 'あなたは歌手です。'], ['point', '人を表す言葉 → a を付ける。ようすを表す言葉 → 付けない。'], ex('選ぶ', 'choice', shuffle([...take(3, affN), ...take(3, aff)], r).map(P.an), HOW.choice, 'l-two'), ex('並べる', 'order', take(2, affN).map(P.order))] },
        { skills: [11], h: '「〜です」の文を、自分で書こう', aim: 'ヒントを減らしながら、英文を1から書きます。', body: [['steps', '「私は先生です。」を英語にしよう。', [['だれの話？', '「私」 → I'], ['I とセットの be動詞は？', 'am'], ['説明は？（人なら a を付ける）', '「先生」 → a teacher']], 'I am a teacher.'], ex('ヒントを使って書く', 'hint', shuffle([...take(2, aff), ...take(1, affN)], r).map(P.hint)), ex('自分の力で書く', 'free', shuffle([...take(3, aff), ...take(1, affN)], r).map(P.free))] },
        { skills: [12, 13], h: '「〜ではありません」の文を作ろう', aim: 'not を入れる場所を覚えます。', body: [['text', ['「〜ではありません」と打ち消す文を**否定文**といいます。使うのは **not（ノット）** という1語だけです。']], ['html', `<div class="l-vs"><div><b>「〜です」の文</b><p>${en('I am tired.')}</p><p>私はつかれています。</p></div><i>→</i><div><b>否定文</b><p>${en('I am <u>not</u> tired.')}</p><p>私はつかれていません。</p></div></div>`], ['point', 'not は、be動詞（am / are）の**すぐ後ろ**。ほかの順番は変えない。'], ex('選ぶ', 'choice', take(4, neg).map(P.pos), HOW.choice, 'l-two'), ex('書きかえる', 'rewrite', shuffle([...take(3, neg), ...take(1, negN)], r).map(P.rewrite))] },
        { skills: [13], h: '否定文を組み立てよう', aim: 'be動詞と not を、自分で書けるようにします。', body: [['steps', '「私は生徒ではありません。」を英語にしよう。', [['だれの話？', '「私」 → I'], ['I とセットの be動詞は？', 'am'], ['「ではありません」があるので', 'am のすぐ後ろに not'], ['説明は？', '「生徒」 → a student']], 'I am not a student.'], ex('穴埋め', 'fill', shuffle([...take(3, neg), ...take(1, negN)], r).map(P.fill), HOW.fill, 'l-two'), ex('並べる', 'order', shuffle([...take(2, neg), ...take(1, negN)], r).map(P.order))] },
        { skills: [14], h: '否定文の意味をつかもう', aim: 'not を見落とさずに読みます。', body: [['steps', 'You are not a singer. を日本語に直そう。', [['主語はだれ？', 'You → あなたは'], ['説明は？', 'a singer → 歌手'], ['not はある？', 'ある → 「〜ではありません」']], 'あなたは歌手ではありません。'], ex('日本語に直す', 'toJa', shuffle([...take(4, neg), ...take(2, negN), ...take(2, aff)], r).map(P.toJa), '次の英文を、日本語に直しましょう。not のない文も混ざっています。')] },
        { skills: [15, 16], h: '2つの文を使い分けて書こう', aim: '「〜です」か「〜ではありません」かを、自分で決めて書きます。', body: [['steps', '「あなたはいそがしくありません。」を英語にしよう。', [['だれの話？', '「あなた」 → You'], ['You とセットの be動詞は？', 'are'], ['打ち消している？', '「ありません」 → not を are の後ろに'], ['説明は？', '「いそがしい」 → busy']], 'You are not busy.'], ex('ヒントを使って書く', 'hint', shuffle([...take(1, neg), ...take(1, negN), ...take(1, aff)], r).map(P.hint)), ex('自分の力で書く', 'free', shuffle([...take(2, neg), ...take(1, negN), ...take(1, affN)], r).map(P.free))] },
        { skills: [4, 5, 6, 7, 13], h: 'まちがえやすいところ', aim: 'なぜまちがいなのかを、自分の言葉で言えるようにします。', body: [['wrong', [['I are busy.', 'I am busy.', 'I とセットの be動詞は am です。'], ['You kind.', 'You are kind.', '動詞がありません。You の後ろに are を入れます。'], ['I happy am.', 'I am happy.', '日本語の順番のままです。am は主語のすぐ後ろに置きます。'], ['You not are sad.', 'You are not sad.', 'not は be動詞のすぐ後ろに置きます。']]], ex('まちがいを直す', 'fix', shuffle([['be', take(1, aff)[0]], ['none', take(1, aff)[0]], ['order', take(1, aff)[0]], ['not', take(1, neg)[0]], ['be', take(1, affN)[0]]], r).map(([k, q]) => P.fix(q, k)))] },
        { skills: [17], h: 'プラスα：短い形', aim: '会話でよく使う、短い言い方を知ります。', body: [['text', ['会話では、2つの言葉をくっつけて短く言うことがよくあります。とばした文字の代わりに **’（アポストロフィ）** を付けます。', '**長い形で書ければ、この単元は合格です。** ここは、時間があるときに取り組みましょう。']], ['html', `<table class="l-tb"><thead><tr><th>もとの形</th><th>短い形</th></tr></thead><tbody>${[['I am', "I'm"], ['You are', "You're"], ['I am not', "I'm not"], ['You are not', "You're not ／ You aren't"]].map(x => `<tr><td lang="en">${x[0]}</td><td lang="en">${x[1]}</td></tr>`).join('')}</tbody></table>`], ['point', 'am not を1語に短くした形は、ふつう使いません。I’m not と言います。'], ex('短い形に直す', 'short', shuffle([...take(3, aff), ...take(2, neg)], r).map(P.short))] },
      ];
      // 到達度確認：技能ごとに問題を決めて、まちがえた番号から戻るページが分かるようにする
      const one = src => take(1, src)[0], I = a => a.filter(q => q.s === 'I'), Y = a => a.filter(q => q.s === 'You');
      m.test = [ex('選ぶ', 'choice', [P.be(one(I(aff))), P.be(one(Y(aff))), P.an(one(affN))]), ex('穴埋め', 'fill', [P.fill(one(neg))]), ex('並べる', 'order', [P.order(one(aff)), P.order(one(negN))]), ex('日本語に直す', 'toJa', [P.toJa(one(affN)), P.toJa(one(neg))]), ex('自分の力で書く', 'free', [P.free(one(I(aff))), P.free(one(Y(affN))), P.free(one(I(negN))), P.free(one(Y(neg)))])];
      return m;
    },
    pass: 10,
    guide: {
      goal: ['I / You を主語にして「〜です」「〜ではありません」の文を、ヒントなしで書ける。', '自分が書いた文について「どうして am なの？」に「主語が I だから」と答えられる。'],
      before: ['アルファベットの大文字・小文字が書ける（まだなら、先に文字の練習をする）。', '1ページ目の10語を、声に出して読める。意味は全部覚えていなくてよい。'],
      talk: [['語順', '「日本語は『です』が最後。英語は、だれの話かを言ったら、すぐ動詞を言うよ。」'], ['be動詞', '「I と fine をつなぐ言葉がいるね。その『つなぎ』が am だよ。」'], ['not', '「文はそのままで、am のすぐ後ろに not を入れるだけ。」'], ['ことわり', '「＝」で説明するのは、ようすや職業を言うこの単元の間だけにする。I am in the park.（公園にいる）のように、場所を言う be動詞は「いる・ある」と教える。']],
      ask: [['この文は、だれの話？', '主語を指させるか'], ['動詞はどれ？', 'am / are を動詞だと分かっているか'], ['主語が You に変わったら、どこが変わる？', '組み合わせで覚えているか'], ['「うれしくありません」なら、何を足す？ どこに？', 'not の位置']],
      miss: [['I are happy. / You am kind.', '主語と be動詞の組み合わせ', [5, 6]], ['I happy.', 'be動詞が必要な理由', [4]], ['I happy am.', '英語の語順', [3, 7]], ['I am student.', '人を表す言葉の a', [9]], ['I not am busy.', 'not の位置', [13]], ['否定文を「〜です」と訳す', 'not の意味', [12, 14]]],
      time: '1回45分なら3〜4回が目安です（① 準備〜「文を作ろう」、② 意味〜「自分で書こう」、③ 否定文、④ まちがい直しと確認テスト）。生徒のようすに合わせて、止まってかまいません。',
      next: ['確認テストが10問以上正解、しかも「自分の力で書く」が4問中3問以上正解 → 標準の冊子の「4 〜ですか」へ進む。', '9問以下 → まちがえた問題の「もどるページ」だけをやり直し、冊子番号を変えて確認テストをもう一度行う。', '「自分の力で書く」だけできない → 書く練習を増やす前に、語順（英語の文は、どんな順番？）と組み合わせ（be動詞は、何をする言葉？）を確かめる。'],
    },
  },
};

function markup(unit, seed, part = 'all') {
  const u = window.GE.D.units.find(x => x.id === unit), d = DEEP[unit], m = d.make(seed), name = `中${u.grade}　${d.title}`, label = `冊子番号 ${seed}・超基礎`, r = [];
  let no = 1; const page = (body, kind) => `<section class="l-page l-deep l-${kind}" data-kind="${kind}">${body}<footer><span>${esc(name)}</span><span>${/guide|cover/.test(kind) ? '' : `${no++}ページ　`}${esc(label)}</span></footer></section>`;
  const at = {}; m.pages.forEach((p, i) => { if (p.h !== 'まちがえやすいところ') for (const s of p.skills) at[s] ??= i + 1; });   // 技能 → 教えているページ
  const list = (x, from = 1) => `<div class="l-ex"><h3>${x.ex}</h3><p class="l-how">${x.how}</p><ol class="l-q ${x.cls}">${x.items.map((q, i) => `<li data-type="${q.type}" data-en="${esc(q.en)}"><span class="l-n">(${i + from})</span><div>${q.html}</div></li>`).join('')}</ol></div>`;
  const block = b => Array.isArray(b) ? BLOCK[b[0]](...b.slice(1)) : list(b);
  const cover = page(`<header class="l-top"><p>中${u.grade}　英語をはじめから　超基礎</p><h1>${esc(d.title)}</h1><p class="l-lead">${esc(d.lead)}</p><p class="l-name">氏名<i></i>日付<i></i></p></header>
    <h3>この冊子の進み方</h3><ol class="l-goals l-map">${m.pages.map((p, i) => `<li><b>${i + 1}</b><span>${esc(p.h)}<small>${esc(p.aim)}</small></span><i></i></li>`).join('')}<li><b>${m.pages.length + 1}</b><span>確認テスト<small>何ができるようになったかを確かめます。</small></span><i></i></li></ol>
    <p class="l-tip">左の数字はページです。1日に全部やらなくてかまいません。終わったら、右の□に✓を付けましょう。</p><p class="l-tip">${esc(d.note)}</p>`, 'cover');
  const body = m.pages.map((p, i) => page(`<header class="l-h"><span>${i + 1}</span><h2>${esc(p.h)}</h2></header><p class="l-aim"><b>めあて</b>${esc(p.aim)}</p>${p.body.map(block).join('')}`, 'step'));
  let n = 1; const flat = m.test.flatMap(x => x.items), rows = m.test.map(x => { const h = list(x, n); n += x.items.length; return h; });
  const back = q => at[q.skill], cut = 3;   // 確認テストは2ページ：1〜3番目の形式／残り
  const tests = [page(`<header class="l-h l-hd"><span>確認テスト 1</span><h2>${esc(d.title)}</h2></header><p class="l-score">氏名<i></i>日付<i></i>正解<i></i>／ ${flat.length}問</p><p class="l-how">前のページを見ないで解きましょう。</p>${rows.slice(0, cut).join('')}`, 'test'),
    page(`<header class="l-h l-hd"><span>確認テスト 2</span><h2>${esc(d.title)}</h2></header>${rows.slice(cut).join('')}<div class="l-back"><h3>まちがえた問題は、ここへもどろう</h3><table class="l-tb"><tr><th>問題</th>${flat.map((_, i) => `<td>${i + 1}</td>`).join('')}</tr><tr><th>もどるページ</th>${flat.map(q => `<td>${back(q)}</td>`).join('')}</tr></table><p>${d.pass}問以上正解なら、次へ進みましょう。${d.pass - 1}問以下なら、もどるページだけをやり直しましょう。</p></div>`, 'test')];
  const ans = (x, from = 1) => { const h = x.items.some(q => q.how); return `<div class="l-a"><h4>${x.ex}</h4><ol class="${h ? '' : 'l-acols'}">${x.items.map((q, i) => `<li><span class="l-n">(${i + from})</span><div><b${/toJa|find/.test(q.type) ? '' : ' lang="en"'}>${esc(q.a)}</b>${q.how ? `<small>${esc(q.how)}</small>` : ''}</div></li>`).join('')}</ol></div>`; };
  const sheet = (title, inner) => `<section class="l-answers l-dans" data-kind="answers"><header><h2>${title}</h2><p>${esc(name)} ／ ${esc(label)}</p></header>${inner}</section>`;
  const testAns = () => { let k = 1; return `<h3>確認テスト</h3>${m.test.map(x => { const h = ans(x, k); k += x.items.length; return h; }).join('')}`; };
  const answers = sheet('解答と考え方', m.pages.map((p, i) => { const x = p.body.filter(b => !Array.isArray(b)); return x.length ? `<h3>${i + 1}ページ　${esc(p.h)}</h3>${x.map(y => ans(y)).join('')}` : ''; }).join('') + testAns());
  const g = d.guide, li = a => `<ul class="l-gl">${a.map(x => `<li>${mix(x)}</li>`).join('')}</ul>`;
  const tb = (head, rows) => `<table class="l-tb l-gt"><thead><tr>${head.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map(c => `<td>${mix(String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const pageOf = s => [...new Set(s.map(x => at[x]))].join('・') + 'ページ';
  const guide = [page(`<header class="l-h l-hd"><span>講師用</span><h2>${esc(d.title)}　教え方の資料</h2></header><h3>指導目標（できれば合格）</h3>${li(g.goal)}<h3>始める前に</h3>${li(g.before)}<h3>進め方の目安</h3><p>${esc(g.time)}</p><h3>生徒への言い方の例</h3>${tb(['場面', '言い方'], g.talk)}<h3>理解を確かめる質問</h3>${tb(['質問', '見るところ'], g.ask)}`, 'guide'),
    page(`<header class="l-h l-hd"><span>講師用</span><h2>まちがいの見方と、次に進む目安</h2></header><h3>よくあるまちがいと、もどるところ</h3>${tb(['まちがい', '足りない理解', 'もどる'], g.miss.map(([a, b, s]) => [a, b, pageOf(s)]))}<h3>技能とページ</h3>${tb(['番号', '技能', 'ページ'], Object.entries(d.skills).map(([k, v]) => [k, v, at[k]]))}<h3>次に進む目安</h3>${li(g.next)}`, 'guide')].join('');
  const html = part === 'answers' ? answers : part === 'test' ? tests.join('') + sheet('確認テストの解答', testAns()) : part === 'guide' ? guide : cover + body.join('') + tests.join('') + answers;
  const items = [...m.pages.flatMap(p => p.body.filter(b => !Array.isArray(b))), ...m.test].flatMap(x => x.items);
  return { html, pages: { teach: 0, drill: 0, test: 2, body: m.pages.length + 3, guide: 2 }, book: { deep: true, count: items.length, over: 0, set: { vocab: 0 }, items, skills: d.skills, at }, words: [] };
}
window.LESSON.deep = { has: id => !!DEEP[id], markup, data: DEEP };
})();
