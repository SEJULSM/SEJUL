/* 항해 › 운항 모니터링 — 8척 최근 위치 (1 본선 앱 · 2 VesselAPI→ShipFinder · 3 Port-MIS 입출항 · 4 직접 입력) · psg.html #p-mon */
(function () {
  'use strict';
  const U = window.SJUI || {}, C = window.SJAPP || { get: () => null }, $ = s => document.querySelector(s);
  const T = (k, e) => (U.T ? U.T(k, e) : k), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { try { if (U.toast) return U.toast(m, 2600); } catch (e) { } alert(m); };
  const phone = () => { try { return !!(U.phone && U.phone()); } catch (e) { return false; } };
  const OFF = () => (U.role ? U.role() : (C.get('role') || '')) !== 'ship', myShip = () => String(C.get('vessel') || '').trim();
  const ceo = () => { try { return U.perm && U.perm() === 'ceo'; } catch (e) { return false; } };
  const SRC = { app: ['본선 앱', 'Ship app', '#1F64B8', '#E8F0FB'], vesselapi: ['AIS · VesselAPI', 'AIS', '#0E7C66', '#E3F5EF'], shipfinder: ['AIS · ShipFinder', 'AIS', '#0E7C66', '#E3F5EF'], portmis: ['Port-MIS', 'Port-MIS', '#6B4BB8', '#EFEAFB'], manual: ['직접 입력', 'Manual', '#8A6100', '#FFF6D6'], sfcheck: ['ShipFinder 확인 입력', 'Manual (ShipFinder)', '#8A6100', '#FFF6D6'] };
  /* 선박마다 고정 색 (지도 표시·항로·카드가 같은 색) — [채움, 글자, 테두리] */
  const SHC = { 'KTS BLUE': ['#1F5FD1', '#fff', '#fff'], 'KTS GOLD': ['#D9A10B', '#1B2A4A', '#fff'], 'KTS GREEN': ['#15904F', '#fff', '#fff'], 'KTS RED': ['#D12F2F', '#fff', '#fff'],
    'KTS SILVER': ['#8C99AB', '#fff', '#fff'], 'SKY ROYAL': ['#7B3FC4', '#fff', '#fff'], 'KTS WHITE': ['#FFFFFF', '#14244A', '#14244A'], 'SUNNY QUEEN': ['#EE6A1F', '#fff', '#fff'] };
  const shc = n => SHC[n] || ['#14244A', '#fff', '#fff'];
  const STALE = 24 * 3600e3;
  const S = { rows: null, at: 0, sel: null, map: null, layer: null, src: '', quota: null };
  const ships = () => { const R = U.ships ? U.ships() : []; const V = U.VES && U.VES.length ? U.VES : R.map(r => r.n); return V.map(n => R.find(r => r.n === n) || { n }).filter(r => OFF() || r.n === myShip()); };
  const R2 = Math.PI / 180, nm = (a, b) => { const p1 = a.lat * R2, p2 = b.lat * R2, dp = p2 - p1, dl = (b.lon - a.lon) * R2, x = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * 3440.065 * Math.asin(Math.sqrt(x)); };
  const fmtLL = (v, lat) => { if (v == null || isNaN(v)) return '—'; const a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60; return `${String(d).padStart(lat ? 2 : 3, '0')}°${m.toFixed(1).padStart(4, '0')}'${lat ? (v >= 0 ? 'N' : 'S') : (v >= 0 ? 'E' : 'W')}`; };
  const kst = t => { const d = new Date(t + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  const ago = t => { const m = (Date.now() - t) / 6e4; return m < 1 ? T('방금', 'now') : m < 60 ? Math.round(m) + T('분 전', ' min ago') : m < 48 * 60 ? (m / 60).toFixed(m < 600 ? 1 : 0) + T('시간 전', ' h ago') : Math.round(m / 1440) + T('일 전', ' d ago'); };
  const parseLL = (s, lat) => { s = String(s || '').trim().toUpperCase(); if (!s) return null; if (/^-?\d+(\.\d+)?$/.test(s)) return +s;
    const m = s.match(/(-?\d+)[°\s]+(\d+(?:\.\d+)?)?['\s]*(\d+(?:\.\d+)?)?["\s]*([NSEW])?/); if (!m) return null; let v = +m[1] + (+m[2] || 0) / 60 + (+m[3] || 0) / 3600; if (m[4] === 'S' || m[4] === 'W') v = -v; return v; };
  const parsePair = s => { s = String(s || '').toUpperCase(); const a = s.match(/(\d+[°\s]+\d+(?:\.\d+)?['\s]*[NS])/), b = s.match(/(\d+[°\s]+\d+(?:\.\d+)?['\s]*[EW])/); if (a && b) return [parseLL(a[1], 1), parseLL(b[1], 0)]; const n = s.match(/(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)/); return n ? [+n[1], +n[2]] : null; };

  /* 진행 중 항해계획 (D.P 승인 · 도착 전) → 계획 ETA·남은 거리·예상 ETA */
  function planOf(ship) { const P = window.SJPSP; if (!P) return null; const L = P.list().filter(a => a.ship === ship && a.st !== 'closed' && P.turn(a) === 5).sort((x, y) => (y.ct || 0) - (x.ct || 0)); return L[0] || null; }
  function progress(a, p) { const W = ((a.h || {}).wps || []).filter(w => w.lat != null && w.lon != null); if (W.length < 2 || !p) return null; let bi = 0, bd = 1e9; W.forEach((w, i) => { const d = nm(p, w); if (d < bd) { bd = d; bi = i; } });
    const nx = bi < W.length - 1 && (bi === 0 || nm(p, W[bi + 1]) < nm(W[bi], W[bi + 1])) ? bi + 1 : bi; let rem = nm(p, W[nx]); for (let i = nx; i < W.length - 1; i++) rem += nm(W[i], W[i + 1]); return { rem, W }; }

  /* 서버 · 시험용 */
  async function load(force) { const CL = window.SJCLOUD; if (!force && S.rows && Date.now() - S.at < 120e3) return; let rows = null;
    try { if (CL && CL.rpc) { const r = await CL.rpc('sj_pos_latest', {}, 20e3); if (r && r.rows) { rows = r.rows; S.quota = r.quota || null; } } } catch (e) { }
    if (!rows && window.__posDemo) { rows = window.__posDemo.rows; S.quota = window.__posDemo.quota; }
    S.rows = rows || []; S.at = Date.now(); try { window.SJPSP && SJPSP.srvSync && SJPSP.srvSync(); } catch (e) { } }
  const latest = n => (S.rows || []).find(r => r.ship === n) || null;
  /* 항적: 고른 배의 지난 3일 위치 (서버 sj_pos · 5분 캐시) */
  const TRK = {};
  function trk(n, cb) { if (!n) return null; const o = TRK[n]; if (o && (o.busy || Date.now() - o.at < 300e3)) return o.p; TRK[n] = { at: Date.now(), p: o ? o.p : null, busy: 1 };
    (async () => { let p = null; const CL = window.SJCLOUD; try { if (CL && CL.rpc) p = await CL.rpc('sj_pos_track', { p_ship: n, p_hours: 72 }, 20e3); } catch (e) { }
      if (!Array.isArray(p) && window.__trkDemo) p = window.__trkDemo[n] || null; TRK[n] = { at: Date.now(), p: Array.isArray(p) ? p : null }; if (TRK[n].p && TRK[n].p.length > 1 && cb) cb(); })(); return o ? o.p : null; }

  const css = `#p-mon{padding:12px 14px}
.mo-alh{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:9px;border:1px solid var(--line,#D8E0EC);background:#fff;color:var(--ink,#14244A);font:700 13px inherit;font-family:inherit;cursor:pointer}.mo-alh b{background:#E0453A;color:#fff;border-radius:99px;padding:0 7px;font-size:11.5px;line-height:18px}
@media(hover:hover){.mo-alh:hover{box-shadow:0 3px 8px rgba(15,23,42,.14);transform:translateY(-1px)}}
.lgx .alr{grid-template-columns:86px 1fr auto!important}.lgx .alr .alk{display:flex;align-items:center}.lgx .alr .alk button{height:30px;padding:0 12px;border-radius:8px;border:1px solid #1F5FB8;background:#1F5FB8;color:#fff;font-weight:700;cursor:pointer;font-family:inherit}
.lgx .alr .alk i.ok{font-style:normal;color:#1E7A4E;font-weight:700;font-size:12.5px;text-align:right}.lgx .alr .alk i.ok small{display:block;font-weight:400;color:#5B6578}@media(max-width:600px){.lgx .alr{grid-template-columns:minmax(0,1fr) auto!important}.lgx .alr .lgt{grid-column:1/-1}}.lgx .alr.ok{opacity:.78}.lgx .alr small{color:#5B6578}
.mo-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}.mo-h h2{margin:0;font-size:18px}.mo-h h2 small{font-weight:400;color:var(--mut);font-size:13px;margin-left:6px}.mo-h .sp{flex:1}.mo-h .mu{color:var(--mut);font-size:12.5px}
.mo-k{display:flex;gap:6px;flex-wrap:wrap}.mo-k span{font-size:12.5px;font-weight:700;border-radius:99px;padding:4px 11px;background:#fff;border:1px solid var(--line);color:var(--ink)}.mo-k span b{margin-left:4px}.mo-k .w{background:#FFF1E6;border-color:#F6C9A6;color:#C2410C}
.mo-a{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.mo-a button{border:1px solid #F3C4C4;background:#FDF1F1;color:#B42318;border-radius:10px;padding:5px 10px;font-size:12.5px;font-weight:700;cursor:pointer}.mo-a button.o{border-color:#F6C9A6;background:#FFF5EC;color:#C2410C}.mo-a .ok{font-size:12.5px;color:#1E7A4E;font-weight:700;background:#E6F5EC;border-radius:10px;padding:5px 10px}
.mo-g{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;align-items:start}
#moMap{height:calc(100vh - 205px);min-height:540px;border-radius:14px;border:1px solid var(--line);background:#DCE9F5;overflow:hidden}html:not(.sj-phone) #moMap{position:sticky;top:70px}
.mo-s{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}.mo-s .hd2{display:grid;grid-template-columns:1fr 58px 62px 56px;gap:6px;padding:8px 12px;font-size:11.5px;color:var(--mut);font-weight:700;background:#F6F8FB;border-bottom:1px solid var(--line)}.mo-s .hd2 span:not(:first-child){text-align:right}
.mr{border-bottom:1px solid #EEF1F5;cursor:pointer}.mr:last-child{border-bottom:0}.mr .l1{display:grid;grid-template-columns:1fr 58px 62px 56px;gap:6px;align-items:center;padding:9px 12px}.mr .nm{display:flex;align-items:center;gap:7px;min-width:0}.mr .nm b{font-size:14px;color:var(--navy);white-space:nowrap}.mr .nm i{width:9px;height:9px;border-radius:50%;flex:none}.mr .nm small{font-size:11px;color:var(--mut)}
.mr .c{text-align:right;font-size:12.5px;font-variant-numeric:tabular-nums;white-space:nowrap}.mr .c.bad{color:#C62828;font-weight:800}.mr .c.wn{color:#C2410C;font-weight:800}.mr .c.ok{color:#1E7A4E;font-weight:700}.mr .c.mu{color:var(--mut)}
.mr.on{background:#F5F8FD;box-shadow:inset 3px 0 0 var(--blu)}.mr .dt{padding:0 12px 11px 28px;font-size:12.5px}.mr .dt .g{display:grid;grid-template-columns:auto 1fr;gap:2px 10px}.mr .dt .g span{color:var(--mut)}.mr .dt em.bad{color:#C62828;font-weight:800;font-style:normal}
.chip2{display:inline-block;font-size:11px;font-weight:700;border-radius:6px;padding:0 6px;margin-left:4px}
.mr .pl{margin-top:7px;padding:7px 9px;background:#F6F8FB;border-radius:10px;display:grid;grid-template-columns:auto 1fr;gap:2px 10px}.mr .pl span{color:var(--mut)}.mr .pl .late{color:#C2410C;font-weight:800}.mr .pl .ok{color:#1E7A4E;font-weight:800}
.mr .bt{display:flex;gap:6px;margin-top:8px}.mr .bt .btn{min-height:32px;padding:0 10px;font-size:12.5px}
.mo-q{font-size:11.5px;color:var(--mut);padding:8px 12px;border-top:1px solid var(--line);background:#FAFBFC;line-height:1.6}
.mi-o{position:fixed;inset:0;z-index:1600;background:rgba(10,20,40,.42);display:flex;align-items:center;justify-content:center;padding:16px}.mi-c{background:#fff;border-radius:16px;width:min(560px,100%);max-height:92vh;overflow:auto;padding:18px 20px}
.mi-c h3{margin:0 0 4px;font-size:17px}.mi-c .sub{color:var(--mut);font-size:12.5px;margin-bottom:12px}.mi-c label{display:block;font-weight:700;font-size:13px;margin:10px 0 4px}.mi-c label small{font-weight:400;color:var(--mut);margin-left:4px}
.mi-c input,.mi-c textarea,.mi-c select{width:100%;height:40px;border:1px solid #C9D1DD;border-radius:10px;padding:0 10px;font:inherit}.mi-c textarea{height:60px;padding:8px 10px}.mi-c .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mi-c .res{background:#F6F8FB;border:1px solid #E1E6EE;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.7}.mi-c .res b{color:var(--navy)}.mi-c .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
@media(hover:hover) and (pointer:fine){.mr{transition:background .12s,box-shadow .12s}.mr:hover{background:#F7FAFE;box-shadow:inset 3px 0 0 #9DBCE6,0 2px 8px rgba(20,36,74,.06)}.mo-a button{transition:transform .12s,box-shadow .12s}.mo-a button:hover{transform:translateY(-1px);box-shadow:0 4px 10px rgba(180,35,24,.15)}}
/* PC: 한 화면 — 위 머리줄·경보 / 지도(남는 높이 전부) / 아래 작은 선박 카드 4×2 · 자세한 정보는 지도 위 판 */
html:not(.sj-phone) #p-mon.on{display:flex;flex-direction:column;box-sizing:border-box;height:var(--moH,calc(100vh - 120px));padding:8px 14px 10px}
html:not(.sj-phone) #p-mon .mo-h{margin-bottom:6px;flex:none}html:not(.sj-phone) #p-mon .mo-a{margin:0 0 6px;flex:none}
html:not(.sj-phone) .mo-g{flex:1;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:8px}
html:not(.sj-phone) #moMapSlot{flex:1;min-height:260px;position:relative}html:not(.sj-phone) #moMap{height:100%;min-height:0;position:static}
html:not(.sj-phone) .mo-q{display:none}html:not(.sj-phone) .mo-s{flex:none;background:none;border:0;border-radius:0;overflow:visible}
.mc-w{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.mc{background:#fff;border:1px solid var(--line);border-radius:12px;padding:7px 10px;cursor:pointer;display:flex;flex-direction:column;gap:4px;min-width:0}
.mc.al{box-shadow:inset 3px 0 0 #E07B39}.mc.on{border-color:var(--blu);box-shadow:0 0 0 2px rgba(31,100,184,.2)}
.mc-h{display:flex;align-items:center;gap:6px;min-width:0}.mc-h i{width:12px;height:12px;border-radius:4px;flex:none;border:1.5px solid transparent}.mc-h b{font-size:13.5px;color:var(--navy);white-space:nowrap}.mc-h small{font-size:11px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mc-h .chip2{margin-left:auto;white-space:nowrap}
.mc-k{display:flex;gap:12px;flex-wrap:nowrap;overflow:hidden}.mc-k div{display:flex;align-items:baseline;gap:4px;flex:none}.mc-k span{font-size:10.5px;color:var(--mut);white-space:nowrap}.mc-k b{font-size:12.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.mc-k b.bad,.md-c .mc-k b.bad,.mc-g em.bad,.mc-p .bad{color:#C62828}.mc-k b.wn{color:#C2410C}.mc-k b.ok{color:#1E7A4E}
.mc-h small.stw,.mr .nm small.stw{color:#C2410C;font-weight:700}.mc-l{font-size:11.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.md{position:absolute;bottom:64px;left:12px;z-index:900;width:340px;max-height:calc(100% - 76px);overflow:visible}
.md-c{position:relative;background:rgba(255,255,255,.86);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.7);border-radius:14px;padding:12px 14px;box-shadow:0 10px 28px rgba(15,23,42,.22);display:flex;flex-direction:column;gap:8px;max-height:100%;overflow:auto}.md::after{content:'';position:absolute;bottom:-9px;left:var(--ax,40px);width:16px;height:16px;margin-left:-8px;background:rgba(255,255,255,.86);transform:rotate(45deg);border-right:1px solid rgba(255,255,255,.7);border-bottom:1px solid rgba(255,255,255,.7);box-shadow:3px 3px 6px rgba(15,23,42,.08)}.md-c .mc-k{background:rgba(246,248,251,.8)}.md-c .mc-p{background:rgba(242,246,252,.85)}
.md-c .mc-h b{font-size:15px}.md-c .mc-h{padding-right:26px}.md-c .mc-k{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:#F6F8FB;border-radius:10px;padding:7px 8px}.md-c .mc-k div{flex-direction:column;align-items:flex-start;gap:1px}.md-c .mc-k b{font-size:14px}
.md-x{position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;border-radius:8px;background:#F1F4F8;color:var(--ink);cursor:pointer;font-size:13px}
.mc-g{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;font-size:12.5px}.mc-g span{color:var(--mut)}.mc-g em{font-style:normal;overflow-wrap:anywhere}.mc-g em.bad{font-weight:800}
.mc-n{font-size:12.5px;color:var(--mut)}.mc-p{font-size:12.5px;background:#F2F6FC;border-radius:10px;padding:6px 9px;line-height:1.5}.mc-p small{color:var(--mut)}
.mc-b{display:flex;gap:6px}.mc-b .btn{min-height:30px;padding:0 10px;font-size:12px}
@media(hover:hover) and (pointer:fine){.mc{transition:transform .12s,box-shadow .12s,border-color .12s}.mc:hover{transform:translateY(-2px);box-shadow:0 6px 14px rgba(20,36,74,.10);border-color:#9DBCE6}.md-x:hover{background:#E4E9F0}}
html.sj-phone .mo-g{display:block}html.sj-phone #moMap{height:380px;min-height:0;margin-bottom:10px}html.sj-phone #p-mon{padding:10px}html.sj-phone .mr .nm small{display:none}`;
  let cssOn = false; const addCss = () => { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.textContent = css + mlCss; document.head.appendChild(st); };

  const COL = { go: '#1F64B8', pt: '#8A94A6', old: '#E07B39', no: '#C62828' };
  function stOf(r) { if (!r) return ['no', T('위치 없음', 'No position')]; if (Date.now() - r.t > STALE) return ['old', T('24시간 초과', '> 24 h')]; if (r.src === 'portmis' && /출항/.test(r.note || '')) return ['go', T('출항 (Port-MIS)', 'Departed')]; return (r.sog || 0) >= 1 ? ['go', T('항해 중', 'Under way')] : ['pt', T('정박·접안', 'At berth / anchor')]; }
  /* 항로 이탈 (계획 항로에서 떨어진 거리 nm) */
  function xtd(a, r) { const W = ((a.h || {}).wps || []).filter(w => w.lat != null); if (W.length < 2 || !r) return null; let m = 1e9;
    for (let i = 0; i < W.length - 1; i++) for (let k = 0; k <= 20; k++) { const f = k / 20, q = { lat: W[i].lat + (W[i + 1].lat - W[i].lat) * f, lon: W[i].lon + (W[i + 1].lon - W[i].lon) * f }; m = Math.min(m, nm(r, q)); } return m; }
  function info(v) { const r = latest(v.n), st = stOf(r), a = planOf(v.n), o = { v, r, st, a, w: r && r.hs != null ? { hs: r.hs, ws: r.ws } : (WX[v.n] || null) };
    if (a && r && st[0] !== 'old') { const pg = progress(a, r), sp = (r.sog || 0) >= 3 ? r.sog : (+((a.h || {}).dep || {}).spd || +v.vL || 10);
      o.etaP = a.snap && a.snap.end ? a.snap.end * 1000 : null; o.etaE = pg ? r.t + pg.rem / sp * 3600e3 : null; o.rem = pg ? pg.rem : null; o.df = o.etaP && o.etaE ? (o.etaE - o.etaP) / 3600e3 : null; o.xt = xtd(a, r); }
    o.al = []; if (st[0] === 'no') o.al.push(['b', T('위치 없음', 'no position')]); if (st[0] === 'old') o.al.push(['o', T('위치 ', 'pos ') + ago(r.t)]);
    o.ah = r && r.ah_hs != null ? { hs: r.ah_hs, at: r.ah_at } : (AH[v.n] || null); if (o.w && o.w.hs != null && o.w.hs >= 3) o.al.push(['b', T('파고 ', 'Hs ') + o.w.hs.toFixed(1) + ' m']); else if (o.ah && o.ah.hs != null && o.ah.hs >= 3) o.al.push(['o', T('24시간 내 파고 ', 'Hs in 24 h ') + o.ah.hs.toFixed(1) + ' m (' + kst(o.ah.at * 1000).split(' ')[1].slice(0, 2) + T('시', 'h') + ')']); if (o.xt != null && o.xt > 5) o.al.push(['b', T('항로 이탈 ', 'off track ') + o.xt.toFixed(1) + ' nm']);
    if (o.df != null && o.df > 2) o.al.push(['o', 'ETA +' + o.df.toFixed(1) + 'h']); return o; }
  const WX = {}, AH = {};
  function rowHTML(o) { const { v, r, st, a, w } = o, sc = r ? SRC[r.src] || SRC.manual : null, on = S.sel === v.n, hsBad = w && w.hs != null && w.hs >= 3;
    let h = `<div class="mr${on ? ' on' : ''}" data-ms="${esc(v.n)}"><div class="l1"><div class="nm"><i style="background:${shc(v.n)[0]};border:1.5px solid ${shc(v.n)[2] === '#fff' ? shc(v.n)[0] : shc(v.n)[2]};border-radius:3px"></i><b>${esc(v.n)}</b><small class="${st[0] === 'old' || st[0] === 'no' ? 'stw' : ''}">${esc(st[1])}</small></div>
      <div class="c ${!r ? 'bad' : st[0] === 'old' ? 'wn' : 'mu'}">${r ? ago(r.t) : '—'}</div><div class="c ${hsBad ? 'bad' : ''}">${w && w.hs != null ? w.hs.toFixed(1) + ' m' : '—'}</div>
      <div class="c ${o.df == null ? 'mu' : o.df > 2 ? 'wn' : 'ok'}">${o.df != null ? (o.df >= 0 ? '+' : '') + o.df.toFixed(1) + 'h' : a ? '…' : '—'}</div></div>`;
    if (on) { h += `<div class="dt">${r ? `<div class="g"><span>${T('위치', 'Pos.')}</span><em>${fmtLL(r.lat, 1)} ${fmtLL(r.lon, 0)}</em><span>${T('시각', 'Time')}</span><em>${kst(r.t)} KST<span class="chip2" style="color:${sc[2]};background:${sc[3]}">${T(sc[0], sc[1])}</span></em><span>${T('속력·침로', 'SOG·COG')}</span><em>${(r.sog ?? 0).toFixed(1)} kn · ${r.cog != null ? String(Math.round(r.cog)).padStart(3, '0') + '°' : '—'}</em>${r.dest || r.port ? `<span>${r.port || r.src === 'portmis' ? T('항만', 'Port') : T('목적지', 'Dest.')}</span><em>${esc(r.port || r.dest)}</em>` : ''}<span>${T('현재 해상', 'Sea now')}</span><em>${w ? `${T('파고', 'Hs')} ${w.hs != null ? w.hs.toFixed(1) + ' m' : '—'} · ${T('풍속', 'wind')} ${w.ws != null ? w.ws.toFixed(0) + ' kn' : '—'}` : T('예보 불러오는 중…', 'loading…')}</em>${o.ah && o.ah.hs != null ? `<span>${T('24시간 최대', 'Max 24 h')}</span><em class="${o.ah.hs >= 3 ? 'bad' : ''}">${T('파고', 'Hs')} ${o.ah.hs.toFixed(1)} m · ${kst(o.ah.at * 1000)} ${T('예상 위치', 'est. pos.')}</em>` : ''}</div>` : `<div style="color:var(--mut)">${T('받은 위치가 없습니다', 'No position received')}</div>`}
      ${a ? `<div class="pl"><span>${T('항해계획', 'Plan')}</span><em><b>${esc(a.no)}</b> ${esc((a.h.dep || {}).p || '')} → ${esc((a.h.arr || {}).p || '')}</em>${o.rem != null ? `<span>${T('남은 거리', 'DTG')}</span><em>${o.rem.toFixed(0)} nm${o.xt != null ? ` · ${T('항로에서', 'XTD')} ${o.xt.toFixed(1)} nm` : ''}</em>` : ''}${o.etaP ? `<span>${T('계획 ETA', 'Plan ETA')}</span><em>${kst(o.etaP)}</em>` : ''}${o.etaE ? `<span>${T('예상 ETA', 'Est. ETA')}</span><em>${kst(o.etaE)} <span class="${o.df > 2 ? 'late' : 'ok'}">${o.df >= 0 ? '+' : ''}${o.df.toFixed(1)}h</span></em>` : ''}</div>` : ''}
      ${OFF() && !ceo() && !phone() ? `<div class="bt"><button type="button" class="btn" data-msf="${esc(v.n)}">🛰 ${T('ShipFinder 보기 · 입력', 'ShipFinder')}</button><button type="button" class="btn" data-mmi="${esc(v.n)}">✏ ${T('직접 입력', 'Manual')}</button></div>` : ''}</div>`; }
    return h + '</div>'; }
  /* PC: 지도 아래 작은 선박 카드 (한 화면에 지도+8척) · 누르면 지도가 그 배로 가고 자세한 정보는 지도 위 판에 */
  function cardHTML(o) { const { v, r, st, w } = o, sc = r ? SRC[r.src] || SRC.manual : null, on = S.sel === v.n, hsBad = w && w.hs != null && w.hs >= 3, al = o.al.length;
    const where = r ? (r.port || r.dest || `${fmtLL(r.lat, 1)} ${fmtLL(r.lon, 0)}`) : T('받은 위치가 없습니다', 'No position');
    return `<div class="mc${on ? ' on' : ''}${al ? ' al' : ''}" data-ms="${esc(v.n)}" title="${al ? esc(o.al.map(x => x[1]).join(' · ')) : ''}">
      <div class="mc-h"><i class="sq" style="background:${shc(v.n)[0]};border-color:${shc(v.n)[2] === '#fff' ? shc(v.n)[0] : shc(v.n)[2]}"></i><b>${esc(v.n)}</b><small class="${st[0] === 'old' || st[0] === 'no' ? 'stw' : ''}">${esc(st[1])}</small>${sc ? `<span class="chip2" style="color:${sc[2]};background:${sc[3]}">${T(sc[0], sc[1])}</span>` : ''}</div>
      <div class="mc-k"><div><span>${T('위치', 'Fix')}</span><b class="${!r ? 'bad' : st[0] === 'old' ? 'wn' : ''}">${r ? ago(r.t) : '—'}</b></div><div><span>${T('파고', 'Hs')}</span><b class="${hsBad ? 'bad' : ''}">${w && w.hs != null ? w.hs.toFixed(1) + ' m' : '—'}</b></div><div><span>${T('24h 최대', 'Max 24h')}</span><b class="${o.ah && o.ah.hs >= 3 ? 'bad' : ''}">${o.ah && o.ah.hs != null ? o.ah.hs.toFixed(1) + ' m' : '—'}</b></div><div><span>ETA</span><b class="${o.df == null ? '' : o.df > 2 ? 'wn' : 'ok'}">${o.df != null ? (o.df >= 0 ? '+' : '') + o.df.toFixed(1) + 'h' : '—'}</b></div></div>
      <div class="mc-l">${esc(where)}${r ? ` · ${(r.sog ?? 0).toFixed(1)} kn` : ''}</div></div>`; }
  /* PC: 고른 배의 자세한 정보 — 지도 오른쪽 위에 떠 있는 판 */
  function detHTML(o) { const { v, r, st, a, w } = o, sc = r ? SRC[r.src] || SRC.manual : null, on = S.sel === v.n, hsBad = w && w.hs != null && w.hs >= 3, al = o.al.length;
    const ln = (k, val, cls) => `<span>${k}</span><em class="${cls || ''}">${val}</em>`;
    return `<div class="md-c"><button type="button" class="md-x" data-mdx aria-label="${T('닫기', 'Close')}">✕</button>
      <div class="mc-h"><i class="sq" style="background:${shc(v.n)[0]};border-color:${shc(v.n)[2] === '#fff' ? shc(v.n)[0] : shc(v.n)[2]}"></i><b>${esc(v.n)}</b><small class="${st[0] === 'old' || st[0] === 'no' ? 'stw' : ''}">${esc(st[1])}</small>${sc ? `<span class="chip2" style="color:${sc[2]};background:${sc[3]}">${T(sc[0], sc[1])}</span>` : ''}</div>
      <div class="mc-k"><div><span>${T('위치 받은 지', 'Fix age')}</span><b class="${!r ? 'bad' : st[0] === 'old' ? 'wn' : ''}">${r ? ago(r.t) : '—'}</b></div><div><span>${T('지금 파고', 'Hs now')}</span><b class="${hsBad ? 'bad' : ''}">${w && w.hs != null ? w.hs.toFixed(1) + ' m' : '—'}</b></div><div><span>${T('24시간 최대', 'Max 24 h')}</span><b class="${o.ah && o.ah.hs >= 3 ? 'bad' : ''}">${o.ah && o.ah.hs != null ? o.ah.hs.toFixed(1) + ' m' : '—'}</b></div><div><span>ETA</span><b class="${o.df == null ? '' : o.df > 2 ? 'wn' : 'ok'}">${o.df != null ? (o.df >= 0 ? '+' : '') + o.df.toFixed(1) + 'h' : '—'}</b></div></div>
      ${r ? `<div class="mc-g">${ln(T('위치', 'Pos.'), `${fmtLL(r.lat, 1)} ${fmtLL(r.lon, 0)}`)}${ln(T('시각', 'Time'), kst(r.t) + ' KST')}${ln(T('속력·침로', 'SOG·COG'), `${(r.sog ?? 0).toFixed(1)} kn · ${r.cog != null ? String(Math.round(r.cog)).padStart(3, '0') + '°' : '—'}`)}${r.dest || r.port ? ln(r.port || r.src === 'portmis' ? T('항만', 'Port') : T('목적지', 'Dest.'), esc(r.port || r.dest)) : ''}${w && w.ws != null ? ln(T('풍속', 'Wind'), w.ws.toFixed(0) + ' kn') : ''}${o.ah && o.ah.hs != null && o.ah.hs >= 3 ? ln(T('높은 파고', 'High seas'), `${kst(o.ah.at * 1000)} ${T('예상 위치', 'est. pos.')}`, 'bad') : ''}</div>` : `<div class="mc-n">${T('받은 위치가 없습니다', 'No position received')}</div>`}
      ${a ? `<div class="mc-p"><b>${esc(a.no)}</b> ${esc((a.h.dep || {}).p || '')} → ${esc((a.h.arr || {}).p || '')}${o.rem != null ? ` · ${T('남은', 'DTG')} ${o.rem.toFixed(0)} nm` : ''}${o.xt != null ? ` · ${T('항로에서', 'XTD')} <span class="${o.xt > 5 ? 'bad' : ''}">${o.xt.toFixed(1)} nm</span>` : ''}${o.etaE ? `<br>ETA ${kst(o.etaE)}${o.etaP ? ` <small>(${T('계획', 'plan')} ${kst(o.etaP)})</small>` : ''}` : ''}</div>` : ''}
      ${OFF() && !ceo() && !phone() ? `<div class="mc-b"><button type="button" class="btn" data-msf="${esc(v.n)}">🛰 ${T('ShipFinder 보기 · 입력', 'ShipFinder')}</button><button type="button" class="btn" data-mmi="${esc(v.n)}">✏ ${T('직접 입력', 'Manual')}</button></div>` : ''}</div>`; }
  function sideHTML() { const I = ships().map(info), q = S.quota || {}, cnt = k => I.filter(o => o.st[0] === k).length, AL = [];
    I.forEach(o => o.al.forEach(x => AL.push([x[0], o.v.n, x[1]])));
    if (OFF() && q.sfEnd) { const sfOff = Date.now() > q.sfEnd || q.sfLeft <= 0; if (q.va >= 120) AL.push(['o', 'VesselAPI', T(`무료 한도 ${q.va}/${q.vaMax || 150} — 이번 달 자동 조회 곧 멈춤`, `free quota ${q.va}/150`)]);
      if (sfOff) AL.push(['o', 'ShipFinder', T('무료 체험 종료 — 자동 조회는 VesselAPI만 · 「ShipFinder 보기」는 웹사이트로', 'trial ended')]); else if (q.sfLeft <= 10) AL.push(['o', 'ShipFinder', T(`체험 남은 ${q.sfLeft}회`, `${q.sfLeft} calls left`)]); }
    const qtxt = `VesselAPI ${q.va != null ? `${q.va}/${q.vaMax || 150}` : '—'} · ShipFinder ${q.sfEnd ? (Date.now() > q.sfEnd || q.sfLeft <= 0 ? T('무료 종료', 'trial ended') : `${T('남은', 'left')} ${q.sfLeft}${T('회', '')}`) : '—'}`;
    return { kpi: `<span>${T('항해 중', 'Under way')}<b>${cnt('go')}</b></span><span>${T('정박·접안', 'Berth')}<b>${cnt('pt')}</b></span><span class="${cnt('old') + cnt('no') ? 'w' : ''}">${T('위치 끊김', 'Stale')}<b>${cnt('old') + cnt('no')}</b></span><span class="${AL.length ? 'w' : ''}">${T('경보', 'Alerts')}<b>${AL.length}</b></span>`,
      al: AL.length ? AL.map(x => `<button type="button" class="${x[0] === 'o' ? 'o' : ''}" data-ms="${esc(x[1])}">⚠ ${esc(x[1])} · ${esc(x[2])}</button>`).join('') : `<span class="ok">✓ ${T('경보 없음 — 모든 선박 정상', 'No alerts')}</span>`,
      side: (phone() ? `<div class="hd2"><span>${T('선박', 'Vessel')}</span><span>${T('위치', 'Fix')}</span><span>${T('파고', 'Hs')}</span><span>ETA</span></div>${I.map(rowHTML).join('')}` : `<div class="mc-w">${I.map(cardHTML).join('')}</div>`) + `<div class="mo-q">${T('위치', 'Sources')}: ① ${T('본선 앱', 'app')} → ② VesselAPI → ShipFinder → ③ Port-MIS → ④ ${T('직접 입력', 'manual')} · ${qtxt}<br>${T('경보 기준: 위치 24시간 초과 · 파고 3 m 이상(지금 또는 앞으로 24시간 예상 위치) · 항로 이탈 5 nm 초과 · ETA 2시간 이상 지연. 참고용 · 항해용 아님.', 'Alerts: stale > 24 h, Hs ≥ 3 m, off-track > 5 nm, ETA late > 2 h.')}</div>` }; }
  function html() { return `<div class="mo-h"><h2>🛰 ${T('운항 모니터링', 'Fleet monitoring')}<small>Fleet monitoring</small></h2><div class="mo-k" id="moK"></div><span class="sp"></span>${OFF() && !ceo() ? `<button type="button" class="mo-alh" id="moAlH" data-alh>🕘 ${T('경보 이력', 'Alert log')}<b id="moAlN"${AL.n ? '' : ' hidden'}>${AL.n}</b></button>` : ''}<span class="mu" id="moAt" title="${T('새 위치·예보가 들어오면 2분 안에 저절로 바뀝니다', 'Updates automatically every 2 min')}">${T('자동 갱신', 'Auto-updated')} ${S.at ? kst(S.at) : '—'}</span></div>
     <div class="mo-a" id="moA"></div><div class="mo-g"><div id="moMapSlot"></div><div class="mo-s" id="moS"></div></div>`; }
  function side() { const x = sideHTML(), k = $('#moK'), al = $('#moA'), sd = $('#moS'); if (k) k.innerHTML = x.kpi; if (al) al.innerHTML = x.al; if (sd) sd.innerHTML = x.side; const md = $('#moD'); if (md) { const v = S.sel && !phone() ? ships().find(z => z.n === S.sel) : null; md.innerHTML = v ? detHTML(info(v)) : ''; md.hidden = !v; if (v) posD(); } }
  const FR = () => document.getElementById('moFr');
  /* 상세판: 누른 카드 바로 위(지도 아래쪽)에 반투명 창으로 · 꼬리가 카드 가운데를 가리킴 */
  function posD() { const md = $('#moD'), sl = $('#moMapSlot'), c = S.sel && document.querySelector(`.mc[data-ms="${CSS.escape(S.sel)}"]`); if (!md || !sl || !c) return;
    const a = sl.getBoundingClientRect(), b = c.getBoundingClientRect(), W = Math.min(360, a.width - 24), cx = b.left + b.width / 2 - a.left;
    const L = Math.max(12, Math.min(a.width - W - 12, cx - W / 2)); md.style.width = W + 'px'; md.style.left = L + 'px'; md.style.setProperty('--ax', Math.max(18, Math.min(W - 18, cx - L)) + 'px'); }
  addEventListener('resize', () => { try { posD(); } catch (e) { } });
  function fitH() { const p = $('#p-mon'); if (!p || document.documentElement.classList.contains('sj-phone')) return; const top = p.getBoundingClientRect().top + window.scrollY; p.style.setProperty('--moH', Math.max(600, window.innerHeight - top) + 'px'); }
  addEventListener('resize', fitH);
  /* 휴대폰: 화면을 스크롤하다 지도를 건드리지 않게 — 지도는 잠가 두고 한 번 누르면 조작 (시간바는 바로 사용) · 스크롤하거나 30초 지나면 다시 잠금 */
  function mlock(host) { if (!phone() || !host || host.querySelector(':scope > .mlk')) return; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const o = document.createElement('div'); o.className = 'mlk'; o.innerHTML = `<span>👆 ${T('눌러서 지도 움직이기', 'Tap to use the map')}</span>`; const b = document.createElement('button'); b.type = 'button'; b.className = 'mlkb'; b.textContent = '🔒 ' + T('지도 잠금', 'Lock map'); host.appendChild(o); host.appendChild(b);
    let tm = 0, y0 = 0; const lock = () => { host.classList.remove('mlon'); clearTimeout(tm); }, arm = () => { clearTimeout(tm); tm = setTimeout(lock, 30e3); };
    o.addEventListener('click', () => { host.classList.add('mlon'); y0 = window.scrollY; arm(); }); b.addEventListener('click', lock);
    window.addEventListener('scroll', () => { if (host.classList.contains('mlon') && Math.abs(window.scrollY - y0) > 40) lock(); }, { passive: true });
    host.addEventListener('touchstart', () => { if (host.classList.contains('mlon')) arm(); }, { passive: true }); }
  function mount() { fitH(); setTimeout(fitH, 300); const slot = $('#moMapSlot'); if (!slot) return; let w = document.getElementById('moMap');
    if (!w) { w = document.createElement('div'); w.id = 'moMap'; w.innerHTML = '<iframe id="moFr" allow="fullscreen" allowfullscreen title="운항 모니터링 지도" src="psg_planner.html?embed=1&mode=mon" style="width:100%;height:100%;border:0;display:block"></iframe>'; }
    slot.appendChild(w); if (!document.getElementById('moD')) { const d = document.createElement('div'); d.id = 'moD'; d.className = 'md'; d.hidden = true; slot.appendChild(d); } mlock(w); sendMap(); side(); }
  function mapData(only) { const rows = [], plans = []; ships().filter(v => !only || v.n === only).forEach(v => { const r = latest(v.n); if (!r) return; const st = stOf(r); const a = planOf(v.n), W = a ? ((a.h || {}).wps || []).filter(w => w.lat != null) : [], wl = W.length > 1 ? W.map(w => [w.lat, w.lon]) : null;
      const sp = st[0] === 'go' ? ((r.sog || 0) >= 3 ? r.sog : (+((a && a.h.dep) || {}).spd || +v.vL || 10)) : 0;
      const C3 = shc(v.n); rows.push({ ship: v.n, lat: r.lat, lon: r.lon, cog: r.cog, t: r.t, sp, w: wl, mov: st[0] === 'go', old: st[0] === 'old', lbl: ago(r.t), dest: r.src === 'portmis' ? '' : (r.dest || ''), col: C3[0], fg: C3[1], ln: C3[2] }); if (wl) plans.push({ ship: v.n, w: wl, col: C3[0] === '#FFFFFF' ? '#14244A' : C3[0] }); }); return { rows, plans }; }
  function sendMap() { sendPe(); const f = FR(); let cw = null; try { cw = f && f.contentWindow; } catch (e) { } if (!cw || !cw.__monSet) return; const { rows, plans } = mapData();
    const tk = S.sel ? trk(S.sel, sendMap) : null, c3 = S.sel ? shc(S.sel)[0] : '';
    try { cw.__monSet({ rows, plans, sel: S.sel, trk: tk, trkC: c3 === '#FFFFFF' ? '#14244A' : c3 }); if (S.sel) { const r = latest(S.sel); if (r) cw.__monFocus(r.lat, r.lon); } } catch (e) { } }
  function wxPoll() { const f = FR(); let cw = null; try { cw = f && f.contentWindow; } catch (e) { } if (!cw || !cw.__monWx) return; let n = 0;
    ships().forEach(v => { const r = latest(v.n); if (!r) return; const w = cw.__monWx(r.lat, r.lon); if (w && (w.hs != null || w.ws != null)) { const o = WX[v.n]; if (!o || o.hs !== w.hs || o.ws !== w.ws) { WX[v.n] = w; n++; } } }); try { const A = cw.__monAhead && cw.__monAhead(); if (A) for (const k in A) { const o = AH[k], x = A[k]; if (!o || o.hs !== x.hs) { AH[k] = x; n++; } } } catch (e) { } if (n) side(); return n; }
  setInterval(() => { if ($('#p-mon.on') || ($('#p-mon') && $('#p-mon').classList.contains('on'))) wxPoll(); }, 4000);
  /* 자동 갱신: 화면을 보고 있을 때 2분마다 서버 위치·예보를 다시 받아 표·지도만 바꿈 (새로고침 버튼 없음) */
  const monOn = () => !!($('#p-mon') && $('#p-mon').classList.contains('on')) && document.visibilityState === 'visible';
  async function auto() { if (!monOn() || document.querySelector('.mi-o')) return; const old = JSON.stringify(S.rows || []); await load(true); const t = $('#moAt'); if (t) t.textContent = `${T('자동 갱신', 'Auto-updated')} ${kst(S.at)}`; if (JSON.stringify(S.rows) !== old) { side(); sendMap(); } alLoad(); }
  setInterval(auto, 120e3); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - S.at > 60e3) auto(); });

  /* ④ 직접 입력 · ShipFinder 보기 */
  function modal(ship, pre, sfMode) { const o = document.createElement('div'); o.className = 'mi-o'; const now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16), p = pre || {};
    o.innerHTML = `<div class="mi-c"><h3>${sfMode ? '🛰 ShipFinder ' + T('보기 · 입력', 'check & enter') : '✏ ' + T('위치 직접 입력', 'Enter position')} — ${esc(ship)}</h3><div class="sub">${T('입력한 위치는 지도에 「직접 입력」으로 표시되고 ETA 계산에 쓰입니다.', 'Shown as manual position; used for ETA.')}</div>
      ${sfMode ? `<div class="res" id="miRes">${T('ShipFinder에서 조회 중…', 'Looking up…')}</div>` : ''}
      <label>${T('좌표 붙여넣기', 'Paste coordinates')}<small>${T('예: 34°46.8\'N 126°25.9\'E 또는 34.78, 126.43', 'e.g. 34°46.8\'N 126°25.9\'E')}</small></label><input id="miPaste" placeholder="34°46.8'N 126°25.9'E">
      <div class="two"><div><label>${T('위도', 'Lat')}</label><input id="miLat" value="${p.lat != null ? esc(fmtLL(p.lat, 1)) : ''}" placeholder="34°46.8'N"></div><div><label>${T('경도', 'Lon')}</label><input id="miLon" value="${p.lon != null ? esc(fmtLL(p.lon, 0)) : ''}" placeholder="126°25.9'E"></div></div>
      <div class="two"><div><label>${T('위치 시각 (KST)', 'Time (KST)')}</label><input id="miT" type="datetime-local" value="${p.t ? new Date(p.t + 9 * 3600e3).toISOString().slice(0, 16) : now}"></div><div><label>${T('속력 kn · 침로 °', 'SOG · COG')}</label><input id="miSc" value="${p.sog != null ? (p.sog + (p.cog != null ? ' / ' + Math.round(p.cog) : '')) : ''}" placeholder="10.0 / 045"></div></div>
      <label>${T('메모', 'Note')}</label><textarea id="miNote" placeholder="${T('예: 선장 통화 확인', 'e.g. confirmed by phone')}"></textarea>
      <div class="bt">${sfMode ? `<button type="button" class="btn" id="miWeb">↗ ShipFinder ${T('웹', 'web')}</button><span style="flex:1"></span>` : ''}<button type="button" class="btn" id="miX">${T('취소', 'Cancel')}</button><button type="button" class="btn pri" id="miSv">💾 ${T('저장', 'Save')}</button></div></div>`;
    document.body.appendChild(o); const q = id => o.querySelector('#' + id); let src = sfMode ? 'sfcheck' : 'manual', dirty = false;
    o.addEventListener('input', () => dirty = true);
    q('miPaste').addEventListener('input', e => { const pr = parsePair(e.target.value); if (pr) { q('miLat').value = fmtLL(pr[0], 1); q('miLon').value = fmtLL(pr[1], 0); } });
    const close = async () => { if (dirty && !(await U.ask(T('입력한 내용이 저장되지 않습니다. 닫을까요?', 'Discard?'), { ok: T('닫기', 'Close') }))) return; o.remove(); };
    q('miX').onclick = close; o.addEventListener('mousedown', e => { if (e.target === o) close(); });
    if (q('miWeb')) q('miWeb').onclick = () => window.open('https://www.shipfinder.com/', '_blank', 'noopener');
    q('miSv').onclick = async () => { const lat = parseLL(q('miLat').value, 1), lon = parseLL(q('miLon').value, 0); if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return toast(T('위도·경도를 확인하세요', 'Check lat/lon'));
      const sc = String(q('miSc').value || '').split(/[\/,\s]+/).filter(Boolean), t = Date.parse(q('miT').value + ':00+09:00');
      if (!(await U.ask(T(`${ship} 위치를 저장합니다.\n${fmtLL(lat, 1)} ${fmtLL(lon, 0)} · ${kst(t)} KST`, 'Save position?'), { ok: T('저장', 'Save') }))) return;
      const row = { ship, lat, lon, t, sog: sc[0] != null ? +sc[0] : null, cog: sc[1] != null ? +sc[1] : null, src, note: q('miNote').value.trim() };
      try { if (window.SJCLOUD && SJCLOUD.rpc) await SJCLOUD.rpc('sj_pos_put', { p_row: row }, 20e3); else throw new Error('offline'); } catch (e) { if (!window.__posDemo) return toast(T('저장하지 못했습니다 — 서버 연결 확인', 'Save failed')); }
      if (window.__posDemo) { const R = window.__posDemo.rows, i = R.findIndex(x => x.ship === ship); if (i >= 0 && R[i].t <= t) R[i] = row; else if (i < 0) R.push(row); }
      o.remove(); toast(T('위치를 저장했습니다', 'Saved')); await load(true); side(); sendMap(); };
    if (sfMode) (async () => { const res = q('miRes'); let r = null, err = '';
      try { if (window.__sfDemo) r = window.__sfDemo[ship]; else if (window.SJCLOUD && SJCLOUD.rpc) { const id = await SJCLOUD.rpc('sj_pos_lookup', { p_ship: ship }, 20e3); if (id && id.err) err = id.err; else for (let i = 0; i < 8 && !r && !err; i++) { await new Promise(z => setTimeout(z, 1500)); const x = await SJCLOUD.rpc('sj_pos_lookup_get', { p_id: id.id }, 15e3); if (x && x.err) err = x.err; else if (x && x.row) r = x.row; } } } catch (e) { err = String(e.message || e); }
      if (!r) { res.innerHTML = `${T('ShipFinder 조회를 할 수 없습니다', 'Lookup unavailable')}${err ? ` — ${esc(err === 'sf_off' ? T('무료 체험 종료', 'trial ended') : err)}` : ''}.<br>${T('「ShipFinder 웹」에서 배 이름으로 찾아 보고 아래에 입력하세요.', 'Open ShipFinder web and enter below.')}`; return; }
      res.innerHTML = `<b>${esc(ship)}</b> · ${kst(r.t)} KST (${ago(r.t)})<br>${fmtLL(r.lat, 1)} ${fmtLL(r.lon, 0)} · ${(r.sog ?? 0).toFixed(1)} kn${r.cog != null ? ' · ' + String(Math.round(r.cog)).padStart(3, '0') + '°' : ''}${r.dest ? ' · ' + esc(r.dest) : ''}<br><button type="button" class="btn" id="miUse" style="margin-top:6px">⤵ ${T('이 위치로 입력', 'Use this')}</button>`;
      q('miUse').onclick = () => { q('miLat').value = fmtLL(r.lat, 1); q('miLon').value = fmtLL(r.lon, 0); q('miT').value = new Date(r.t + 9 * 3600e3).toISOString().slice(0, 16); q('miSc').value = (r.sog ?? '') + (r.cog != null ? ' / ' + Math.round(r.cog) : ''); dirty = true; }; })(); }

  /* 경보 이력·확인 (관리대장 변경 이력 창과 같은 모양) — 서버 sj_psg_alert · 사무실만 */
  const AL = { L: null, n: 0, at: 0 };
  async function alLoad() { if (!OFF() || ceo()) return; let L = null; const CL = window.SJCLOUD; try { if (CL && CL.rpc) L = await CL.rpc('sj_psg_alerts', { p_days: 30 }, 20e3); } catch (e) { }
    if (!Array.isArray(L) && window.__alDemo) L = window.__alDemo; AL.L = Array.isArray(L) ? L : []; AL.at = Date.now(); AL.n = AL.L.filter(a => !a.ack_by).length; const b = $('#moAlN'); if (b) { b.textContent = AL.n; b.hidden = !AL.n; } }
  function alHTML() { const L = AL.L || [];
    return L.length ? L.map(a => { const c3 = shc(a.ship)[0], cc = c3 === '#FFFFFF' ? '#14244A' : c3; return `<div class="lgr alr${a.ack_by ? ' ok' : ''}"><span class="lgt">${esc(kst(a.at))}</span><span><b style="color:${cc}">● ${esc(a.ship || '')}</b><br><span class="lgc">${esc(a.title || '')}${a.body ? `<br><small>${esc(a.body)}</small>` : ''}</span></span><span class="alk">${a.ack_by ? `<i class="ok">✓ ${esc(a.ack_by)}<small>${esc(kst(a.ack_at))}</small></i>` : `<button type="button" data-alk="${a.id}">${T('확인', 'Acknowledge')}</button>`}</span></div>`; }).join('')
      : `<div style="padding:14px;color:#5B6578">${T('최근 30일 경보가 없습니다.', 'No alerts in the last 30 days.')}</div>`; }
  async function alOpen() { try { U._askCss && U._askCss(); U.F && U.F.css && U.F.css(); } catch (e) { } await alLoad(); const x = document.createElement('div'); x.className = 'sjask';
    const paint = () => { x.innerHTML = `<div class="sjask-c lgx" role="dialog" aria-modal="true"><div class="sjask-h">🕘 ${T('경보 이력', 'Alert log')} — ${T('항해', 'Passage')}<button type="button" data-n aria-label="닫기">✕</button></div><p style="font-size:13px;color:#5B6578;margin:-4px 0 10px">${T(`최근 것이 위 · 최근 30일 · 미확인 ${AL.n}건 · 확인하면 누가·언제 확인했는지 남습니다`, `Newest first · last 30 days · ${AL.n} unacknowledged`)}</p><div class="lgw">${alHTML()}</div><div class="sjask-b" style="margin-top:14px"><button type="button" data-n>${T('닫기', 'Close')}</button></div></div>`; };
    paint(); const end = () => { x.remove(); document.removeEventListener('keydown', kd, true); }, kd = e => { if (e.key === 'Escape') { e.preventDefault(); end(); } };
    x.onclick = async e => { if (e.target === x || e.target.closest('[data-n]')) return end(); const k = e.target.closest('[data-alk]'); if (!k) return; k.disabled = true; const id = +k.dataset.alk; let ok = false; const CL = window.SJCLOUD;
      try { if (CL && CL.rpc) { await CL.rpc('sj_psg_ack', { p_id: id }, 20e3); ok = true; } } catch (er) { toast(T('확인을 저장하지 못했습니다 — 연결을 확인하세요', 'Could not save')); k.disabled = false; return; }
      const a = (AL.L || []).find(z => z.id === id); if (a) { a.ack_by = (U.me && U.me() && U.me().name) || (window.SJCLOUD && SJCLOUD.me && (SJCLOUD.me() || {}).user && SJCLOUD.me().user.name) || T('사무실', 'Office'); a.ack_at = Date.now(); } AL.n = (AL.L || []).filter(z => !z.ack_by).length; const b = $('#moAlN'); if (b) { b.textContent = AL.n; b.hidden = !AL.n; } paint(); };
    document.addEventListener('keydown', kd, true); document.body.appendChild(x); }
  function draw() { addCss(); const el = $('#p-mon'); if (!el) return; const keep = document.getElementById('moMap'); if (keep) keep.remove(); el.innerHTML = html(); side(); mount(); wxPoll(); }
  document.addEventListener('click', e => { const el = $('#p-mon'); if (!el || !el.contains(e.target)) return;
    if (e.target.closest('[data-alh]')) { e.stopPropagation(); return alOpen(); }
    const b1 = e.target.closest('[data-msf]'); if (b1) { e.stopPropagation(); return modal(b1.dataset.msf, null, true); }
    const b2 = e.target.closest('[data-mmi]'); if (b2) { e.stopPropagation(); return modal(b2.dataset.mmi, latest(b2.dataset.mmi), false); }
    if (e.target.closest('[data-mdx]')) { S.sel = null; side(); sendMap(); return; } if (e.target.closest('#moD')) return; const c = e.target.closest('[data-ms]'); if (c) { S.sel = S.sel === c.dataset.ms && !c.closest('#moA') ? null : c.dataset.ms; side(); sendMap(); } });
  /* 휴대폰 ETA 플래너 = 보기 전용: 선박 하나 골라 그 배의 항해계획 항로·위치·예상 위치(시간 막대)·예보를 봄 */
  const peShip = () => { const own = OFF() ? '' : myShip(); if (own) return own; let v = ''; try { v = localStorage.getItem('eta_app_ship') || ''; } catch (e) { } const L = ships().map(x => x.n); try { const t = U.phShip && U.phShip(); if (t && L.includes(t)) return t; } catch (e) { } return L.includes(v) ? v : (L[0] || ''); };
  function sendPe() { const f = document.getElementById('peFr'); let cw = null; try { cw = f && f.contentWindow; } catch (e) { } if (!cw || !cw.__monSet) return; const n = peShip(), { rows, plans } = mapData(n);
    const tk = n ? trk(n, sendPe) : null, c3 = n ? shc(n)[0] : '';
    try { cw.__monSet({ rows, plans, sel: n, fit: 1, trk: tk, trkC: c3 === '#FFFFFF' ? '#14244A' : c3 }); } catch (e) { } }
  function peInfo() { const el = $('#peInfo'); if (!el) return; const v = ships().find(x => x.n === peShip()); if (!v) { el.innerHTML = ''; return; } const o = info(v), a = o.a, r = o.r, w = o.w;
    el.innerHTML = `<div class="pe-c">${a ? `<div class="pe-p"><b>${esc(a.no)}</b> ${esc((a.h.dep || {}).p || '')} → ${esc((a.h.arr || {}).p || '')}</div><div class="pe-g"><span>ETD</span><b>${esc((a.h.dep || {}).t || '—')}</b><span>${T('계획 ETA', 'Plan ETA')}</span><b>${o.etaP ? kst(o.etaP) : esc((a.h.arr || {}).t || '—')}</b>${o.etaE ? `<span>${T('예상 ETA', 'Est. ETA')}</span><b class="${o.df > 2 ? 'wn' : 'ok'}">${kst(o.etaE)} (${o.df >= 0 ? '+' : ''}${o.df.toFixed(1)}h)</b>` : ''}${o.rem != null ? `<span>${T('남은 거리', 'DTG')}</span><b>${o.rem.toFixed(0)} nm</b>` : ''}</div>` : `<div class="pe-n">${T('진행 중인 항해계획서가 없습니다 — 위치·예보만 봅니다', 'No active passage plan')}</div>`}
      <div class="pe-g"><span>${T('위치', 'Fix')}</span><b>${r ? `${ago(r.t)} · ${(r.sog ?? 0).toFixed(1)} kn` : '—'}</b><span>${T('파고', 'Hs')}</span><b class="${w && w.hs >= 3 ? 'bad' : ''}">${w && w.hs != null ? w.hs.toFixed(1) + ' m' : '—'}${o.ah && o.ah.hs != null ? ` · ${T('24h 최대', 'max 24h')} ${o.ah.hs.toFixed(1)} m` : ''}</b></div></div>`; }
  const mlCss = `.mlk{position:absolute;left:0;right:0;top:0;bottom:92px;z-index:5;display:flex;align-items:flex-start;justify-content:center;padding-top:10px;background:transparent}.mlk span{background:rgba(20,36,74,.78);color:#fff;font-size:12.5px;font-weight:700;border-radius:99px;padding:5px 12px;box-shadow:0 2px 8px rgba(0,0,0,.18)}
.mlon>.mlk{display:none}.mlkb{display:none;position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:6;height:30px;padding:0 12px;border-radius:99px;border:1px solid #C9D6E8;background:#fff;color:#14244A;font:700 12.5px inherit;font-family:inherit;box-shadow:0 2px 8px rgba(0,0,0,.15)}.mlon>.mlkb{display:block}`;
  const peCss = `#p-eta.pe{padding:8px 10px}.pe-h{display:flex;align-items:center;gap:8px;margin-bottom:8px}.pe-h select{flex:1;height:40px;border:1px solid #C9D1DD;border-radius:10px;padding:0 10px;font:inherit;font-weight:800;background:#fff}.pe-h .own{font-weight:800;font-size:16px;color:var(--navy)}.pe-h .own small{display:block;font-weight:500;font-size:12px;color:var(--mut)}
#peMap{border-radius:12px;overflow:hidden;border:1px solid var(--line)}#peMap iframe{width:100%;height:100%;border:0;display:block}
.pe-c{background:#fff;border:1px solid var(--line);border-radius:12px;padding:9px 12px;margin-top:8px;font-size:13px}.pe-p{margin-bottom:4px}.pe-g{display:grid;grid-template-columns:auto 1fr;gap:2px 10px}.pe-g span{color:var(--mut)}.pe-g b.bad{color:#C62828}.pe-g b.wn{color:#C2410C}.pe-g b.ok{color:#1E7A4E}.pe-n{color:var(--mut);margin-bottom:4px}`;
  /* 휴대폰: 선박은 앱 위쪽 선박 선택으로 (따로 고르는 칸 없음) — 「선대 전체」면 마지막에 본 선박 */
  function peLbl() { const o = $('#peOwn'); if (!o) return; const n = peShip(), fx = !OFF() || (U.phShip && U.phShip()); o.innerHTML = `🚢 ${esc(n)}${fx ? '' : `<small>${T('위쪽 선박 선택에서 바꿉니다', 'Change with the vessel picker above')}</small>`}`; }
  window.SJ_PHPICK = n => { if (n) { try { localStorage.setItem('eta_app_ship', n); } catch (e) { } }
    if (document.getElementById('peFr')) { peLbl(); sendPe(); peInfo(); }
    if (S.rows && $('#p-mon') && $('#p-mon').classList.contains('on')) { S.sel = n || null; side(); sendMap(); }
    try { if (window.SJPSPUI && SJPSPUI.redraw) SJPSPUI.redraw(); } catch (e) { } };
  function etaPhone() { const h = $('#p-eta'); if (!h) return; addCss(); if (!document.getElementById('pe-css')) { const st = document.createElement('style'); st.id = 'pe-css'; st.textContent = peCss; document.head.appendChild(st); }
    const own = OFF() ? '' : myShip(), n = peShip();
    if (!document.getElementById('peFr')) { h.classList.add('pe'); h.innerHTML = `<div class="pe-h"><span class="own" id="peOwn"></span></div><div id="peMap"><iframe id="peFr" title="ETA 플래너" src="psg_planner.html?embed=1&mode=mon"></iframe></div><div id="peInfo"></div>`;
    }
    peLbl(); mlock($('#peMap'));
    const fit = () => { const m = $('#peMap'); if (!m) return; const top = m.getBoundingClientRect().top + window.scrollY; m.style.height = Math.max(300, window.innerHeight - top - 150) + 'px'; }; fit(); setTimeout(fit, 300);
    load().then(() => { peInfo(); sendPe(); }); }
  window.SJMON = { show: () => load().then(draw).then(() => alLoad()), redraw: draw, eta: etaPhone, ready: () => { sendMap(); setTimeout(wxPoll, 3000); setTimeout(peInfo, 3500); }, pick: n => { S.sel = n; side(); sendMap(); const c = document.querySelector(`[data-ms="${CSS.escape(n)}"]`); if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
})();
