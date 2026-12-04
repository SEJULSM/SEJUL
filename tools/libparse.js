/* v98 절차·간행물 — PDF 글자 → 문서·조항 나누기 (브라우저 · 서버에는 결과만 올림)
   pages = [{ n: 쪽번호, lines: ['한 줄', ...] }]  (pdf.js 글자를 줄 단위로 모은 것)
   mode: 'proc' 절차서 (쪽 머리의 문서번호로 문서를 나눔) · 'q' 문항형 간행물 (SIRE·CDI) · 'pub' 일반 간행물 (번호 붙은 절) */
(function () {
  'use strict';
  const P = {};
  const NUM = /^\s{0,10}(\d{1,2}(?:\.\d{1,3}){1,3})\.?\s+(\S.{1,140})$/;
  const CODE = /\b(SJSM-S[MS][MS]|SMM-\d{2}|SMS-[A-Z0-9]{2,4}-\d{2}[A-Z](?:-\d)?)\b/;
  const REV = /(?:REV\.?\s*No\.?|Rev\.?\s*No\.?|개정\s*번호)\s*[:：]?\s*(R\s*-?\s*\d{1,2})/i;
  const HAN = /[가-힣]/;
  const cmpNo = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  P.cmpNo = cmpNo;
  /* OCR로 깨진 글자 (ISGOTT 영문판: r → 「, o → 。) */
  P.ocrFix = s => String(s).replace(/([A-Za-z])\s*「\s*([A-Za-z])/g, '$1r$2').replace(/「/g, 'r').replace(/([A-Za-z])\s*。\s*([A-Za-z])/g, '$1o$2').replace(/。/g, 'o');
  P.needsOcrFix = pages => { let n = 0; for (const p of pages.slice(0, 80)) for (const l of p.lines) if (l.includes('「')) n++; return n > 20; };
  /* 한 줄 제목을 한글 / 영문으로 나눔: "1.10.4 호흡기 보호 Respiratory Protection" */
  P.splitKoEn = t => { t = t.replace(/\s+/g, ' ').trim(); if (!HAN.test(t)) return { ko: '', en: t };
    const m = /^(.*[가-힣)\]」』·][^A-Za-z]*?)\s+([A-Za-z(*'"].*)$/.exec(t); if (m && !HAN.test(m[2])) return { ko: m[1].trim(), en: m[2].replace(/^\*/, '').trim() }; return { ko: t, en: '' }; };
  const tocLike = lines => { const ne = lines.filter(l => l.trim()).length, hn = lines.filter(l => NUM.test(l) || /^\s{0,10}\d{1,2}(?:\.\d{1,3}){1,3}\.?\s*$/.test(l)).length; if (hn >= 8 && ne / hn <= 2.6) return true; const head = lines.slice(0, 14).join(' '); if (/목\s*차|CONTENTS|INDEX|Contents/.test(head)) { const k = lines.filter(l => /\.{4,}|\s(?:R-?\d+)\s+\d{1,2}[./-]|\s\d{1,3}\s*$/.test(l)).length; if (k >= 3) return true; }
    return lines.filter(l => /\.{6,}\s*\d+\s*$/.test(l)).length >= 5; };
  /* 여러 쪽에 되풀이되는 줄(머리·바닥글) 찾기 */
  const repeatLines = (pages, min) => { const c = new Map(); pages.forEach(p => { new Set(p.lines.map(l => l.replace(/\s+/g, ' ').replace(/\d+\s*\/\s*\d+/g, '#').trim()).filter(Boolean)).forEach(l => c.set(l, (c.get(l) || 0) + 1)); }); const S = new Set(); c.forEach((v, k) => { if (v >= min) S.add(k); }); return S; };
  const norm = l => l.replace(/\s+/g, ' ').replace(/\d+\s*\/\s*\d+/g, '#').trim();
  const isHeading = (no, t) => { if (cmpNo(no, '0') <= 0) return false; const f = +no.split('.')[0]; if (f > 40 || f === 0) return false;
    if (!/[A-Za-z가-힣]/.test(t)) return false; if (/^\d|^[~∼%㎥℃°]/.test(t.trim())) return false; if (/(?:다|함|음|요)\.\s*$/.test(t) && t.length > 18) return false;
    if (/\.{5,}/.test(t)) return false; if (/\s(?:R-?\d+)\s+\d{4}/.test(t) || /^R-?\d+\b/.test(t.trim())) return false; return true; };

  /* ---------- 절차서 ---------- */
  P.proc = (pages, opt) => { opt = opt || {}; const docs = [], warn = []; let cur = null;
    const LBL = /(DOC\.?\s*No|Code|문서\s*번호|Document|Doc\.)/i;
    const codeOf = ls => { for (let i = 0; i < ls.length; i++) { const m = CODE.exec(ls[i]); if (m && (LBL.test(ls[i]) || LBL.test(ls[i - 1] || '') || LBL.test(ls[i + 1] || '') || LBL.test(ls[i - 2] || ''))) return m; } return null; };
    pages.forEach(p => { const tl = p.lines.slice(0, 12), top = tl.join('\n'), m = codeOf(tl), r = REV.exec(top);
      let code = m ? m[1] : (cur ? cur.code : '');
      if (!code) return;
      const tt = tl.map(l => l.replace(CODE, '').replace(/(?:DOC\.?\s*No\.?|Code|문서번호|REV\.?\s*No\.?)\s*[:：]?\s*\S*/gi, '').replace(/\s+/g, ' ').trim()).find(t => /(절차서|매뉴얼|지침서)/.test(t) && t.length < 40) || ''; const ttn = tt.replace(/\s/g, '');
      if (cur && code !== cur.code && ttn && cur.t0 && ttn === cur.t0 && docs.some(d => d.code === code && d.t0 && d.t0 !== ttn)) { warn.push({ p: p.n, found: code, doc: cur.code }); code = cur.code; }   /* 쪽 머리 문서번호 오타 (같은 문서 제목인데 다른 번호) */
      if (!cur || cur.code !== code) { cur = docs.find(d => d.code === code); if (!cur) { cur = { code, rev: '', pages: [], titles: new Map(), t0: ttn }; docs.push(cur); } }
      if (!cur.t0 && ttn) cur.t0 = ttn;
      if (r && !cur.rev) cur.rev = r[1].replace(/\s+/g, '').replace(/^R(\d)/, 'R-$1');
      cur.pages.push(p);
      p.lines.slice(0, 10).forEach(l => { const t = l.replace(CODE, '').replace(/(?:DOC\.?\s*No\.?|Code|문서번호|Document|Page|페\s*이\s*지|REV\.?\s*No\.?|개정번호)\s*[:：]?\s*\S*/gi, '').replace(/\s+/g, ' ').trim();
        if (/(절차서|매뉴얼|매 뉴 얼|지침서|기준서|PROCEDURE|MANUAL|INSTRUCTION)/i.test(t) && t.length < 70 && !/^제\s*\d+\s*장|^CHAPTER/i.test(t)) cur.titles.set(t, (cur.titles.get(t) || 0) + 1); }); });
    return docs.map(d => { const ps = d.pages, rep = repeatLines(ps, Math.max(3, Math.ceil(ps.length * 0.3))), chap = /^SMM-(\d{2})$/.exec(d.code), ch = chap ? String(+chap[1]) : '';
      const cand = []; let s = null;
      const chOk = ch && (() => { let a = 0, b = 0; ps.forEach(p => p.lines.forEach(l => { const h = NUM.exec(l); if (h && isHeading(h[1], h[2])) { a++; if (h[1].split('.')[0] === ch) b++; } })); return b >= a * 0.3; })();
      ps.forEach(p => { if (tocLike(p.lines)) return; p.lines.forEach((l, i) => { const nl = norm(l); if (!nl || rep.has(nl) || CODE.test(l) && i < 12) return;
          const h = NUM.exec(l);
          if (h && isHeading(h[1], h[2]) && (!chOk || h[1].split('.')[0] === ch)) {
            let { ko, en } = P.splitKoEn(h[2]); const nx = (p.lines[i + 1] || '').trim();
            if (ko && !en && nx && !HAN.test(nx) && /^[A-Za-z(]/.test(nx) && nx.length < 110 && !NUM.test(p.lines[i + 1])) en = nx;
            s = { no: h[1], ko, en, p: p.n, b: [], skip1: !!(ko && en === nx && nx) }; cand.push(s); return; }
          if (s) { if (s.skip1) { s.skip1 = false; return; } s.b.push(l.trim()); } }); });
      const secs = dedupe(cand);
      let title = ''; let best = 0; d.titles.forEach((v, k) => { if (v > best) { best = v; title = k; } });
      if (ch) { const ct = new Map(); ps.forEach(p => p.lines.slice(0, 12).forEach(l => { const m = /제\s*(\d+)\s*장\s*(.+)$/.exec(l.replace(CODE, '').replace(/(?:REV\.?\s*No\.?|문서번호)\s*[:：]?\s*\S*/gi, '').trim()); if (m && m[1] === ch) ct.set(m[2].trim(), (ct.get(m[2].trim()) || 0) + 1); })); let b2 = 0; ct.forEach((v, k) => { if (v > b2) { b2 = v; title = `제${ch}장 ${k}`; } }); }
      title = title.replace(/\s{2,}/g, ' ').replace(/^\(|\)$/g, '').trim();
      const weak = secs.length > 5 && secs.filter(x => x.b.join(' ').length < 60).length / secs.length > 0.6;
      return { code: d.code, title: title || d.code, rev: d.rev, weak, warn: warn.filter(w => w.doc === d.code), p_from: ps[0].n, p_to: ps[ps.length - 1].n, secs: secs.map((x, k) => ({ s: k + 1, no: x.no, ko: x.ko, en: x.en, p: x.p, b: x.b.join('\n').slice(0, 20000), sm: x.b.join(' ').replace(/\s+/g, ' ').slice(0, 180) })) }; });
  };
  /* 같은 번호가 여러 번(목차·본문) 잡히면 본문이 가장 긴 것 하나 · 본문 없는 목차 줄은 버림 · 쪽 순서대로 */
  function dedupe(cand) { const by = new Map(); cand.forEach(c => { const n = c.b.join('').replace(/\s/g, '').length; c._n = n; const o = by.get(c.no); if (!o || n > o._n) by.set(c.no, c); });
    let out = [...by.values()].filter(c => c._n >= 8 || cand.some(x => x !== c && x.no.startsWith(c.no + '.') && x._n >= 8));
    out.sort((a, b) => cmpNo(a.no, b.no) || (a.p - b.p)); return out; }
  /* ---------- 문항형 (SIRE 2.0 Question Library: "Short Question Text") ---------- */
  P.isSire = pages => pages.slice(0, 60).some(p => p.lines.some(l => /^Short Question Text/.test(l.trim())));
  P.sire = pages => { const L = []; pages.forEach(p => p.lines.forEach(l => L.push({ t: l, p: p.n }))); const out = [], seen = new Set();
    for (let i = 0; i < L.length; i++) { if (!/^Short Question Text/.test(L[i].t.trim())) continue; let st = -1, m;
      for (let j = i - 1; j > Math.max(i - 12, 0); j--) { m = /^\s*(\d{1,2}\.\d{1,2}\.\d{1,2})\.?\s+(.*)/.exec(L[j].t); if (m) { st = j; break; } } if (st < 0 || seen.has(m[1])) continue; seen.add(m[1]);
      const q = [m[2], ...L.slice(st + 1, i).map(x => x.t.trim()).filter(x => x && !/^Page \d+ of/.test(x))].join(' ').replace(/\s+/g, ' ');
      let k = i + 1; while (k < L.length && !L[k].t.trim()) k++; const sq = (L[k] || { t: '' }).t.trim(); let vt = '', pub = [], b = [];
      for (let t = k; t < Math.min(L.length, k + 400); t++) { const x = L[t].t.trim(); if (/^Short Question Text/.test(x) && t > k) break; if (/^\d{1,2}\.\d{1,2}\.\d{1,2}\.?\s/.test(x) && t > k + 3 && /^(Short Question Text)/.test((L[t + 1] || {}).t || '') ) break;
        if (x === 'Vessel Types') vt = (L[t + 1] || { t: '' }).t.trim(); if (x === 'Publications') { let u = t + 1; while (u < L.length && L[u].t.trim() && !/^Objective/.test(L[u].t.trim())) { pub.push(L[u].t.trim()); u++; } } if (!/^Page \d+ of/.test(x)) b.push(x); if (b.length > 300) break; }
      out.push({ no: m[1], ko: '', en: sq, sm: q, p: L[st].p, b: [q, vt ? 'Vessel Types: ' + vt : '', pub.length ? 'Publications: ' + pub.join(' ') : '', '', ...b.slice(1)].filter((x, ix) => x || ix > 3).join('\n').slice(0, 20000), vt, pub: pub.join(' ') }); }
    out.sort((a, b) => cmpNo(a.no, b.no)); return out.map((x, k) => Object.assign(x, { s: k + 1 })); };

  /* ---------- 일반 간행물 · CDI 질문지 (번호 붙은 절/문항) ---------- */
  P.pub = (pages, opt) => { opt = opt || {}; const rep = repeatLines(pages, Math.max(4, Math.ceil(pages.length * 0.25))), secs = []; let s = null, last = '0';
    pages.forEach(p => { const toc = tocLike(p.lines);
      p.lines.forEach((l0, i) => { const l = opt.ocr ? P.ocrFix(l0) : l0, nl = norm(l); if (!nl || rep.has(nl)) return;
        const h = NUM.exec(l.replace(/\s{2,}(?:IBC|IGC|SOLAS|MARPOL|ISGOTT|ICS|OCIMF|STCW|ISM|ISPS|MLC|COLREG|IMDG|LL)\s{2,}/, '  '));
        if (h && (opt.q ? !toc : true) && isHeading(h[1], h[2].replace(/\s{2,}(Yes|No|N\/A)\b.*$/, ''))) {
          const tt = h[2].replace(/\s{2,}(?:Yes|No|N\/A|S|I|E|C)(?:\s+\S{1,3})*\s*$/, '').replace(/\s{2,}/g, ' ').trim();
          if (opt.q && secs.some(z => z.no === h[1])) { s = secs.find(z => z.no === h[1]); s.b.push(tt); return; }
          const { ko, en } = P.splitKoEn(tt); s = { no: h[1], ko, en, p: p.n, b: [] }; secs.push(s); last = h[1]; return; }
        if (s && !toc) s.b.push(l.trim()); }); });
    const fin = opt.q ? secs : dedupe(secs);
    return fin.map((x, k) => ({ s: k + 1, no: x.no, ko: x.ko, en: x.en, p: x.p, b: x.b.join('\n').slice(0, 20000), sm: (opt.q ? [x.en || x.ko, ...x.b] : x.b).join(' ').replace(/\s+/g, ' ').slice(0, 220) })); };

  /* ---------- 모드 추측 ---------- */
  P.guess = (pages, cat) => { if (cat !== 'pub') return 'proc'; if (P.isSire(pages)) return 'sire'; const t = pages.slice(0, 6).map(p => p.lines.join(' ')).join(' ');
    if (/Chemical Distribution Institute|SHIP INSPECTION REPORT|Yes\s+No\s+N\/A/i.test(t)) return 'q'; return 'pub'; };
  P.run = (pages, mode, meta) => { meta = meta || {};
    if (mode === 'proc') return P.proc(pages);
    const ocr = P.needsOcrFix(pages), secs = mode === 'sire' ? P.sire(pages) : P.pub(pages, { q: mode === 'q', ocr });
    return [{ code: meta.code || '', title: meta.title || '', rev: meta.rev || '', p_from: pages[0] ? pages[0].n : 1, p_to: pages.length ? pages[pages.length - 1].n : 1, secs, ocr }]; };

  /* pdf.js 글자 조각 → 줄 */
  P.lines = items => { const it = items.filter(x => x.str && x.str.trim() !== '' || x.str === ' ').map(x => ({ s: x.str, x: x.transform[4], y: x.transform[5], w: x.width || 0, h: Math.abs(x.transform[3]) || 10 }));
    it.sort((a, b) => (b.y - a.y) || (a.x - b.x)); const rows = [];
    it.forEach(o => { const r = rows.find(r => Math.abs(r.y - o.y) <= Math.max(2, o.h * 0.35)); if (r) r.a.push(o); else rows.push({ y: o.y, a: [o] }); });
    rows.sort((a, b) => b.y - a.y);
    const minX = Math.min(...it.map(o => o.x), 1e9);
    return rows.map(r => { r.a.sort((a, b) => a.x - b.x); let out = '', ex = null;
      r.a.forEach(o => { if (ex === null) out = ' '.repeat(Math.max(0, Math.min(12, Math.round((o.x - minX) / 6)))); else { const g = o.x - ex; if (g > o.h * 1.6) out += '   '; else if (g > o.h * 0.18 && !/\s$/.test(out) && !/^\s/.test(o.s)) out += ' '; }
        out += o.s; ex = o.x + o.w; }); return out.replace(/\s+$/, ''); }); };
  if (typeof module !== 'undefined') module.exports = P; else window.SJLIBP = P;
})();
