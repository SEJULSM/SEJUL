/* v99 절차·간행물 자료 (다른 도구에서 쓰기) — 📚 절차·간행물 도구와 같은 기기 보관함(IndexedDB 'sejul_lib')을 읽고, 오래됐으면 서버에서 바뀐 것만 받음
   SJLIB.ready() → { docs, secs } · SJLIB.search(q, cats) · SJLIB.suggest(text, cats) · SJLIB.label(d, s) */
(function () {
  'use strict';
  if (window.SJLIB) return;
  let dbp = null, MEM = null, SYNC = null;
  const open = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('sejul_lib', 1); r.onupgradeneeded = () => { const d = r.result; ['docs', 'secs', 'files', 'kv'].forEach(n => d.objectStoreNames.contains(n) || d.createObjectStore(n)); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = async (st, mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(st, mode), s = t.objectStore(st); let out; Promise.resolve(f(s)).then(v => { out = v; }); t.oncomplete = () => ok(out); t.onerror = () => no(t.error); }); };
  const get = (st, k) => tx(st, 'readonly', s => req(s.get(k))), put = (st, k, v) => tx(st, 'readwrite', s => { s.put(v, k); }), del = (st, k) => tx(st, 'readwrite', s => { s.delete(k); });
  async function load() { const docs = {}, secs = {}; (await tx('docs', 'readonly', s => req(s.getAll()))).forEach(d => docs[d.id] = d);
    const ks = await tx('secs', 'readonly', s => req(s.getAllKeys())); for (const k of ks) secs[k] = await get('secs', k); MEM = { docs, secs }; return MEM; }
  async function sync() { const C = window.SJCLOUD; if (!C || !C.rpc || !C.me || !C.me() || C.me().status !== 'approved') return 0;
    const since = await get('kv', 'since'), L = await C.rpc('sj_lib_list', { p_since: since || null }) || []; let mx = since || '', ch = 0; if (!MEM) await load();
    for (const d of L) { if (d.up > mx) mx = d.up;
      if (d.code === 'DEL' && d.meta && d.meta.del) { const id = d.meta.del; delete MEM.docs[id]; delete MEM.secs[id]; await del('docs', id); await del('secs', id); ch++; continue; }
      const o = MEM.docs[d.id]; MEM.docs[d.id] = d; await put('docs', d.id, d); ch++;
      if (d.nsec && (!o || o.up !== d.up || !MEM.secs[d.id])) { const s = await C.rpc('sj_lib_secs', { p_doc: d.id }, 120e3) || []; MEM.secs[d.id] = s; await put('secs', d.id, s); } }
    if (mx) await put('kv', 'since', mx); await put('kv', 'at', Date.now()); return ch; }
  /* 기기 자료 바로 쓰기 + 6시간 지났으면 뒤에서 서버 확인 */
  async function ready(fresh) { if (!MEM) try { await load(); } catch (e) { MEM = { docs: {}, secs: {} }; }
    try { const at = await get('kv', 'at') || 0; if (fresh || Date.now() - at > 6 * 3600e3 || !Object.keys(MEM.docs).length) { if (!SYNC) SYNC = sync().catch(e => console.warn('lib sync', e)).finally(() => { SYNC = null; }); if (!Object.keys(MEM.docs).length || fresh) await SYNC; } } catch (e) { }
    return MEM; }
  const cur = cats => Object.values((MEM || { docs: {} }).docs).filter(d => d.status === 'cur' && d.code !== 'DEL' && (!cats || cats.includes(d.cat)));
  const cmpNo = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  function search(q, cats, n) { const ws = String(q || '').toLowerCase().split(/\s+/).filter(Boolean); if (!ws.length) return []; const out = [];
    cur(cats).forEach(d => (MEM.secs[d.id] || []).forEach(s => { const h1 = `${d.code} ${s.no} ${s.ko} ${s.en}`.toLowerCase(), h2 = `${s.sm || ''} ${s.b || ''}`.toLowerCase(); let sc = 0;
      for (const w of ws) { if (h1.includes(w)) sc += (s.no === w || s.no.startsWith(w + '.') ? 6 : 3); else if (h2.includes(w)) sc += 1; else { sc = 0; break; } } if (sc) out.push({ d, s, sc }); }));
    return out.sort((a, b) => b.sc - a.sc || a.d.code.localeCompare(b.d.code) || cmpNo(a.s.no, b.s.no)).slice(0, n || 60); }
  /* 추천: 부적합 내용의 낱말이 조항 제목·요약에 얼마나 겹치는지 (AI 도입 전 간단 방식) */
  const STOP = new Set(['the', 'and', 'for', 'with', 'was', 'were', 'not', 'that', 'this', 'from', 'have', 'had', 'are', 'been', 'vessel', 'ship', '선박', '본선', '관련', '대한', '있음', '없음', '하지', '않음', '안함', '되어', '있는', '경우', '확인', '사항']);
  function words(t) { const W = new Set(); String(t || '').toLowerCase().replace(/[^0-9a-z가-힣]+/g, ' ').split(' ').forEach(w => { if (!w || STOP.has(w)) return; if (/[가-힣]/.test(w)) { if (w.length >= 2) { W.add(w); if (w.length >= 3) W.add(w.slice(0, 2)); w.length >= 4 && W.add(w.slice(0, 3)); } } else if (w.length >= 4) W.add(w); }); return [...W]; }
  function suggest(text, cats, n) { const ws = words(text); if (!ws.length) return []; const out = [];
    cur(cats).forEach(d => (MEM.secs[d.id] || []).forEach(s => { const t = `${s.ko} ${s.en}`.toLowerCase(), m = String(s.sm || '').toLowerCase(); let sc = 0, hit = 0;
      ws.forEach(w => { if (t.includes(w)) { sc += w.length >= 3 ? 4 : 2; hit++; } else if (m.includes(w)) sc += 0.5; }); if (hit) out.push({ d, s, sc: sc + (s.no.split('.').length >= 3 ? 0.3 : 0) }); }));
    return out.sort((a, b) => b.sc - a.sc).slice(0, n || 5); }
  /* 2026-12-23: AI가 뽑은 검색어로 본문까지 찾기 — 드문 낱말일수록 점수가 큼 (글자만 겹치는 엉뚱한 조항이 1순위가 되던 것) · 원문에 띄어쓰기가 깨진 곳이 있어 붙여 쓴 글로도 비교 */
  const NZ = new WeakMap(), nz = s => { let o = NZ.get(s); if (!o) { const t = `${s.ko || ''} ${s.en || ''}`.toLowerCase().replace(/[\s·‐-―\-]+/g, ''), b = `${s.sm || ''} ${s.b || ''}`.toLowerCase().replace(/[\s·‐-―\-]+/g, ''); o = { t, b }; NZ.set(s, o); } return o; };
  function find(terms, cats, n) { const T = [...new Set((terms || []).map(w => String(w || '').toLowerCase().replace(/[\s·‐-―\-]+/g, '')).filter(w => w.length >= (/[가-힣]/.test(w) ? 2 : 3)))]; if (!T.length) return [];
    const all = []; cur(cats).forEach(d => (MEM.secs[d.id] || []).forEach(s => all.push({ d, s, z: nz(s) }))); const df = T.map(w => all.reduce((a, r) => a + (r.z.t.includes(w) || r.z.b.includes(w) ? 1 : 0), 0));
    const out = []; all.forEach(r => { let sc = 0, hit = 0; T.forEach((w, i) => { if (!df[i]) return; const idf = Math.log(1 + all.length / df[i]); if (r.z.t.includes(w)) { sc += idf * 2.5; hit++; } else if (r.z.b.includes(w)) { sc += idf; hit++; } });
      if (hit) out.push({ d: r.d, s: r.s, hit, sc: sc * (r.z.b.length < 20 ? 0.4 : 1) / (1 + Math.log(1 + r.z.b.length / 6000)) }); });
    return out.sort((a, b) => b.sc - a.sc).slice(0, n || 20); }
  /* 검색어가 가장 많이 모인 곳의 원문 일부 */
  function excerpt(s, terms, len) { const b = String(s.b || s.sm || '').replace(/\s+/g, ' ').trim(); len = len || 420; if (b.length <= len) return b; const l = b.toLowerCase(), P = []; (terms || []).forEach(w => { const i = l.indexOf(String(w).toLowerCase()); if (i >= 0) P.push(i); }); if (!P.length) return b.slice(0, len) + ' …';
    let best = P[0], bn = 0; P.forEach(p => { const k = P.filter(q => q >= p && q < p + len - 80).length; if (k > bn) { bn = k; best = p; } }); const a = Math.max(0, best - 60); return (a ? '… ' : '') + b.slice(a, a + len) + (a + len < b.length ? ' …' : ''); }
  const label = (d, s) => `${d.code} ${s.no} ${s.ko || s.en}`.replace(/\s+/g, ' ').trim();
  const has = () => !!(MEM && Object.values(MEM.docs).some(d => d.status === 'cur' && d.code !== 'DEL'));
  window.SJLIB = { ready, sync, search, suggest, find, excerpt, label, has, mem: () => MEM };
})();
