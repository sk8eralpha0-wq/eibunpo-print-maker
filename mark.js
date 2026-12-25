// 採点と対策プリント（2026-12-25）。
// 生徒のプリントの「採点用QR」に、そのプリントの問題の番号を入れる。先生がスマホで読み取ると採点の画面が開き、まちがいから対策プリントを作れる。
// QR に入れるのは問題の番号と並べ方だけ（生徒の情報・解答は入れない）。採点の画面にも正解は出さない（生徒が読み取っても答えが分からないように）。
// 問題の番号は content/print_codes.txt（1行に1問。行の番号が問題の番号）。書き足すだけで、消したり並べかえたりしない（印刷ずみのQRが使えなくなる）。
(() => {
'use strict';
const URL_BASE = 'https://sk8eralpha0-wq.github.io/eibunpo-print-maker/', MAX = 100;   // MAX：これより多いプリントにはQRを付けない（細かすぎて読み取れない）
const C = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', ORDER = ['format', 'step', 'stepSame', 'mixed'], NUM = 18, BITS = NUM + 2;
let noOf = null, idOf = null;
function index() {   // PRINT_CODES：読み込んだ問題の順に [はじめの番号, 続く数]
  if (noOf) return;
  noOf = new Map(); idOf = new Map(); let i = 0; const qs = window.GRAMMAR_DATA.questions;
  for (const [from, n] of window.PRINT_CODES || []) for (let k = 0; k < n; k++) { const q = qs[i++]; if (q) { noOf.set(q.id, from + k); idOf.set(from + k, q.id); } }
}
const pack = bits => { let s = ''; for (let i = 0; i < bits.length; i += 6) s += C[parseInt(bits.slice(i, i + 6).padEnd(6, '0'), 2)]; return s; };
const unpack = s => [...s].map(c => { const n = C.indexOf(c); if (n < 0) throw Error('読み取れない文字があります。'); return n.toString(2).padStart(6, '0'); }).join('');
// 1文字目＝版、2文字目＝並べ方（出題順2・形1・種類3ビット）、3文字目＝「確かめる」の問題数、そのあと1問20ビット（番号18・ねらいのつまずき2）
function encode(items, { layout, order, set = 0 }) {
  index(); if (!items.length || items.length > MAX) return null;
  let bits = '';
  for (const it of items) { const no = noOf.get(it.qid); if (no === undefined) return null; const f = window.GE.tagsOf(window.GE.Q.get(it.qid)).indexOf(it.focus) + 1; bits += no.toString(2).padStart(NUM, '0') + (f > 3 ? 0 : f).toString(2).padStart(2, '0'); }
  return '1' + C[Math.max(0, ORDER.indexOf(order)) | (layout === 'card' ? 4 : 0) | set << 3] + C[Math.min(63, items.filter(it => it.check).length)] + pack(bits);
}
function decode(code) {
  index(); if (!/^1[\w-]{6,}$/.test(code || '')) throw Error('採点用QRの内容を読み取れませんでした。');
  const flag = C.indexOf(code[1]), check = C.indexOf(code[2]), bits = unpack(code.slice(3)), n = Math.floor(bits.length / BITS), items = []; let lost = 0;
  for (let i = 0; i < n; i++) {
    const qid = idOf.get(parseInt(bits.slice(i * BITS, i * BITS + NUM), 2)), f = parseInt(bits.slice(i * BITS + NUM, (i + 1) * BITS), 2);
    if (!qid) { lost++; continue; }
    const focus = f ? window.GE.tagsOf(window.GE.Q.get(qid))[f - 1] : undefined; items.push({ qid, ...(focus ? { focus } : {}), ...(i >= n - check ? { check: true } : {}) });
  }
  if (!items.length) throw Error('このQRの問題が見つかりません。画面を読み直してから、もう一度読み取ってください。');
  return { items, lost, layout: flag & 4 ? 'card' : 'drill', order: ORDER[flag & 3], set: flag >> 3 };
}
const memo = new Map();
function qr(items, opt) {   // 紙に付けるQR。大きさは問題数に合わせる（1つの点が0.33mm以上になるように）
  const code = encode(items, opt); if (!code) return null;
  if (!memo.has(code)) { if (memo.size > 60) memo.clear(); memo.set(code, window.makeQRSvg(`${URL_BASE}#m=${code}`)); }
  return { svg: memo.get(code), mm: items.length <= 20 ? 20 : items.length <= 30 ? 22 : items.length <= 50 ? 25 : items.length <= 70 ? 28 : 32 };
}
const maskOf = (wrong, n) => pack(Array.from({ length: n }, (_, i) => wrong.has(i) ? '1' : '0').join(''));
const wrongOf = (s, n) => { const w = new Set(); try { [...unpack(s || '')].forEach((b, i) => { if (b === '1' && i < n) w.add(i); }); } catch { /* 印なしから始める */ } return w; };
const tagOf = it => { const q = window.GE.Q.get(it.qid), tags = window.GE.tagsOf(q); return it.focus && tags.includes(it.focus) ? it.focus : window.TEACHER.noteTag(q, it, tags) || tags[0] || null; };
// まちがいを、つまずきごとにまとめる（まちがいの多い順）
function summary(items, wrong) {
  const m = new Map();
  items.forEach((it, i) => { const t = tagOf(it); if (!t) return; if (!m.has(t)) m.set(t, { tag: t, n: 0, bad: 0 }); const x = m.get(t); x.n++; if (wrong.has(i)) x.bad++; });
  return [...m.values()].filter(x => x.bad).sort((a, b) => b.bad - a.bad || b.bad / b.n - a.bad / a.n);
}
window.MARK = { MAX, URL_BASE, encode, decode, qr, maskOf, wrongOf, tagOf, summary };
})();
