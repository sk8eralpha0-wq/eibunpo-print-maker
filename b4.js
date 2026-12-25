// B4 の紙（横向き・364×257mm）に、A4 のプリントを2枚ずつ並べる（2026-12-25）
// ・パソコン：#print-root を B4 の紙に組みかえて、そのまま印刷する
// ・スマホ：ブラウザによっては紙の大きさの指定が効かないので、B4 の PDF を端末の中で作って、開く・共有する。外には何も送らない
// 解答と、A・B・C の次の種類は、新しい紙から始める（問題の紙に解答が並ぶと、生徒に配れないため）
(() => {
'use strict';
const W = 364, H = 257, Z = H / 297, MM = 96 / 25.4, INNER = 184, GAP = 26, TALL = 269, DPI = 220;   // Z：A4 → B4 の半分（縦横の比はほぼ同じ。86.5%）
const CSS = `
.b4-sheet{position:relative;width:${W}mm;height:${H - .2}mm;overflow:hidden;contain:size;background:#fff;break-after:page;page-break-after:always;break-inside:avoid}
.b4-sheet:last-child{break-after:auto;page-break-after:auto}
.b4-half{position:absolute;top:0;width:210mm;height:297mm;overflow:hidden;transform:scale(${Z.toFixed(5)});transform-origin:0 0;contain:size}
.b4-half>#print-root{display:block!important;position:absolute;left:13mm;top:14mm;width:${INNER}mm;margin:0;padding:0}
.b4-half>#print-root>section{break-before:auto!important;break-after:auto!important;page-break-before:auto!important;page-break-after:auto!important}`;
const LEFT = [(W / 2 - 210 * Z) / 2, W / 2 + (W / 2 - 210 * Z) / 2];
const WHOLE = '.d-page,.l-page,.words-page';   // もともと1枚ずつの紙。ほか（解答・カードの問題）は続きもの
const flowStyle = (s, k, h) => Object.assign(s.style, { width: `${INNER}mm`, height: `${h}mm`, boxSizing: 'border-box', columns: 'auto', columnCount: 'auto', columnWidth: `${INNER}mm`, columnGap: `${GAP}mm`, columnFill: 'auto', position: 'relative', left: `${-k * (INNER + GAP)}mm` });

// 続きものを、どのブラウザでも同じように分けられる形にする（Safari は印刷のとき、段の中の2段組みを1段にくずし、見出しだけを紙の終わりに残す）
function steady(sec) {
  for (const l of sec.querySelectorAll('.l-acols')) Object.assign(l.style, { columns: 'auto', display: 'grid', gridAutoFlow: 'column', gridTemplateColumns: '1fr 1fr', columnGap: '8mm', gridTemplateRows: `repeat(${Math.ceil(l.children.length / 2)},auto)` });
  if (sec.matches('.l-answers')) for (const l of [...sec.querySelectorAll('ol')]) {   // 見出し＋そのすぐ下の解答を、ひとまとまりにする
    if (l.children.length > 24 || !/^H[34]$/.test(l.previousElementSibling?.tagName || '')) continue;
    const g = document.createElement('div'); g.style.breakInside = 'avoid'; l.before(g); while (/^H[34]$/.test(g.previousElementSibling?.tagName || '')) g.prepend(g.previousElementSibling); g.append(l);
    const box = g.parentElement; if (box !== sec && g === box.firstElementChild && box.previousElementSibling?.tagName === 'H3') g.prepend(box.previousElementSibling);   // 超基礎の「○ページ」の見出し
  }
  return sec;
}
// 続きものが A4 何枚になるかを、印刷と同じ CSS の中で数える
function withFrame(css, cls, run) {
  const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1; f.style.cssText = 'position:fixed;left:-20000px;top:0;width:1500px;height:1200px;border:0;visibility:hidden';
  document.body.append(f);
  try {
    const d = f.contentDocument; d.open(); d.write(`<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>${css}</style><style>html,body{margin:0}#print-root{display:block!important;width:${INNER}mm}</style></head><body><div id="print-root"></div></body></html>`); d.close();
    const r = d.getElementById('print-root'); r.className = cls; return run(r);
  } finally { f.remove(); }
}
function split(root, css, answersOnly) {   // → [{ node, fresh }]：A4 1枚ずつ。fresh は新しい B4 から始める紙
  const out = []; let was = null;
  withFrame(css, root.className, r => {
    for (const sec of [...root.children]) {
      const ans = !answersOnly && sec.matches('.answers-page,.l-answers'), fresh = was === null || ans !== was || sec.classList.contains('set-start'); was = ans;
      if (sec.matches(WHOLE)) { out.push({ node: sec.cloneNode(true), fresh }); continue; }
      const whole = steady(sec.cloneNode(true)), t = whole.cloneNode(true); flowStyle(t, 0, TALL - 4); r.replaceChildren(t);   // 数えるときは少し低くして、印刷でずれても続きが消えないようにする
      const n = Math.max(1, Math.round((t.scrollWidth / MM + GAP) / (INNER + GAP)));
      for (let k = 0; k < n; k++) { const c = whole.cloneNode(true); flowStyle(c, k, TALL - 2); out.push({ node: c, fresh: fresh && k === 0 }); }
    }
  });
  return out;
}
// #print-root を B4 の紙の並びに組みかえる。次に setPrint を呼ぶと、もとの A4 に戻る
function spread(root, css, { answersOnly = false } = {}) {
  if (root.querySelector('.b4-sheet')) return root.children.length;
  const sheets = []; let half = 2;
  for (const { node, fresh } of split(root, css, answersOnly)) {
    if (half > 1 || fresh) { const s = document.createElement('div'); s.className = 'b4-sheet'; sheets.push(s); half = 0; }
    const h = document.createElement('div'), inner = document.createElement('div'); h.className = 'b4-half'; h.style.left = `${LEFT[half].toFixed(2)}mm`;
    inner.id = 'print-root'; inner.className = root.className; inner.append(node); h.append(inner); sheets.at(-1).append(h); half++;
  }
  root.replaceChildren(...sheets);
  const st = document.getElementById('print-size'); if (st) st.textContent = `@page{size:${W}mm ${H}mm;margin:0}${CSS}`;
  return sheets.length;
}

// ---------- PDF（紙1枚を1つの絵にして、B4 の大きさのページに置く）
async function picture(sheet, css) {
  const k = DPI / 96, w = Math.round(W * MM), h = Math.round(H * MM), box = sheet.cloneNode(true);
  Object.assign(box.style, { transform: `scale(${k})`, transformOrigin: '0 0' });
  const style = document.createElement('style'); style.textContent = `${css}\n${CSS}\n*{print-color-adjust:exact;-webkit-print-color-adjust:exact}`;
  const wrap = document.createElement('div'); wrap.setAttribute('lang', 'ja'); wrap.style.cssText = `margin:0;background:#fff;width:${w * k}px;height:${h * k}px;overflow:hidden`; wrap.append(style, box);
  const cw = Math.round(w * k), ch = Math.round(h * k);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}"><foreignObject x="0" y="0" width="${cw}" height="${ch}">${new XMLSerializer().serializeToString(wrap)}</foreignObject></svg>`;
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
  const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.drawImage(img, 0, 0);
  const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)); c.width = c.height = 0;   // iPhone は使い終わった canvas をすぐ空にしないと足りなくなる
  if (!blob) throw new Error('絵にできませんでした');
  return { data: new Uint8Array(await blob.arrayBuffer()), w: cw, h: ch };
}
function pdfFile(pics) {
  const enc = new TextEncoder(), parts = [], at = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, ...x) => { at[n] = len; put(`${n} 0 obj\n`); x.forEach(put); put('\nendobj\n'); };
  const pw = (W * 72 / 25.4).toFixed(2), ph = (H * 72 / 25.4).toFixed(2);
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pics.length}/Kids[${pics.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  pics.forEach((p, i) => {
    const n = 3 + i * 3, draw = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.data.length}>>\nstream\n`, p.data, '\nendstream');
    obj(n + 2, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  });
  const total = 3 + pics.length * 3, xref = len;
  put(`xref\n0 ${total}\n0000000000 65535 f \n${at.slice(1).map(x => `${String(x).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function pdf(root, css, step = () => true) {   // step が false を返したら、とちゅうでやめる
  const sheets = [...root.querySelectorAll(':scope>.b4-sheet')], pics = [];
  for (const [i, s] of sheets.entries()) { if (step(i, sheets.length) === false) return null; pics.push(await picture(s, css)); await new Promise(ok => setTimeout(ok, 0)); }
  return pdfFile(pics);
}

// ---------- PDF を作って、開く・共有する小さな画面
let url = '';
async function open(root, css, name) {
  document.getElementById('b4-box')?.remove(); if (url) { URL.revokeObjectURL(url); url = ''; }
  const back = document.activeElement, box = document.createElement('dialog'); box.id = 'b4-box'; box.className = 'b4-box'; box.setAttribute('aria-labelledby', 'b4-h');
  box.innerHTML = '<h2 id="b4-h">B4のPDFを作っています</h2><p id="b4-msg" role="status">準備しています…</p><progress id="b4-bar" value="0" max="1"></progress><div class="b4-act"></div><button class="st-link" id="b4-close">やめる</button>';
  let live = true; document.body.append(box);   // #studio の中に置くと、記録の保存で画面を描き直したときに消える
  box.addEventListener('close', () => { live = false; box.remove(); back?.focus?.(); }); box.querySelector('#b4-close').onclick = () => box.close(); box.showModal();
  const say = t => { box.querySelector('#b4-msg').textContent = t; };
  try {
    const n = root.querySelectorAll(':scope>.b4-sheet').length, blob = await pdf(root, css, (i, all) => { say(`${all}枚のうち${i + 1}枚目`); const b = box.querySelector('#b4-bar'); b.max = all; b.value = i; return live; });
    if (!blob || !live) return;
    const file = new File([blob], `${name}.pdf`, { type: 'application/pdf' }); url = URL.createObjectURL(file);
    let share = false; try { share = !!navigator.canShare?.({ files: [file] }); } catch { /* 共有のないブラウザ */ }
    box.querySelector('#b4-h').textContent = `B4のPDFができました（${n}枚）`; box.querySelector('#b4-bar').remove(); box.querySelector('#b4-close').textContent = '閉じる';
    say(share ? '「印刷・共有」を押して「プリント」を選び、用紙サイズをB4にしてください。' : 'PDFを開いて、用紙サイズをB4にして印刷してください。');
    const act = box.querySelector('.b4-act');
    act.innerHTML = `${share ? '<button class="st-primary" id="b4-share">印刷・共有</button>' : ''}<a class="${share ? 'st-plain' : 'st-primary'}" id="b4-open" target="_blank" rel="noopener">PDFを開く</a><a class="st-plain" id="b4-save">保存する</a>`;
    act.querySelector('#b4-open').href = url; Object.assign(act.querySelector('#b4-save'), { href: url, download: file.name });
    act.querySelector('#b4-share')?.addEventListener('click', async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') say('共有できませんでした。「PDFを開く」から印刷してください。'); } });
    act.firstElementChild.focus();
  } catch (e) { console.error(e); if (live) { box.querySelector('#b4-h').textContent = 'PDFを作れませんでした'; box.querySelector('#b4-bar')?.remove(); say('このブラウザでは作れないようです。用紙をA4にするか、パソコンから印刷してください。'); box.querySelector('#b4-close').textContent = '閉じる'; } }
}
window.B4 = { spread, pdf, open, touch: () => window.matchMedia('(hover: none)').matches };
})();
