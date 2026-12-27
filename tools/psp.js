/* =====================================================================
   항해계획 관리대장 (항해 PASSAGE › 항해계획) — 2026.12 항해계획서 PASSAGE PLAN 서식 (10개 항목)
   · 저장: 이 기기 IndexedDB 'sejul_psp' · 서버: 결함 관리대장(def.js) 동기화에 얹혀 감 (계획서 하나 = 파일 하나 PSP_<id>_<기기>.json)
   · 차례: ① 작성 2/O → ② 확인 선장 → ③ 검토 감독 → ④ 승인 D.P (매 항차 출항 전) → ⑤ 항해 중 기록·항차 종료 → ⑥ 항해 검토(2/O·선장·감독) → 종결
   · 번호: 선박명-PP-연도-순번 · ETA 플래너의 계산 결과로 바로 작성 (SJPSP.fromPlanner)
   ===================================================================== */
(function () {
  'use strict';
  if (window.SJPSP) return;
  const C = window.SJAPP || { get: () => null, set: () => { } }, U = window.SJUI || {}, T = (k, e) => (U.T ? U.T(k, e) : k);
  const pad = n => String(n).padStart(2, '0'), td = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { try { if (U.toast) return U.toast(m, 2600); } catch (e) { } alert(m); };
  const OFF = () => (U.role ? U.role() : (C.get('role') || '')) !== 'ship';
  const myShip = () => String(C.get('vessel') || '').trim();
  const perm = () => { try { return (U.perm && U.perm()) || ''; } catch (e) { return ''; } };
  const ceo = () => perm() === 'ceo', isDpa = () => /^(dpa|admin)$/.test(perm()), isAdm = () => perm() === 'admin';
  const myNm = () => { try { const m = window.SJCLOUD && SJCLOUD.me && SJCLOUD.me(); return (m && m.user && m.user.name) || ''; } catch (e) { return ''; } };
  const PHN = () => { try { if (U.phone) return U.phone(); } catch (e) { } return innerWidth < 760; };
  const DEV = (() => { try { return localStorage.getItem('sejul_def_dev') || 'x'; } catch (e) { return 'x'; } })();
  const kpAt = (o, r) => (o && o.img && (o.at0 || o.at) && r ? Object.assign(r, { at: o.at0 || o.at, at0: o.at0 || o.at, at1: r.at }) : r);   /* 다시 서명해도 첫 서명 날짜 유지 */
  const IDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_psp', 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('a')) d.createObjectStore('a', { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = async (m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('a', m), s = t.objectStore('a'); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
    return { all: () => tx('readonly', s => s.getAll()), put: v => tx('readwrite', s => s.put(v)) }; })();
  let A = {}, READY = null, UI = null;
  const live = a => a && !a.del;
  const fno = a => a ? `${a.ship}-${a.no || ''}` : '';
  const nextNo = ship => { const y = td().slice(0, 4), re = new RegExp('^PP-' + y + '-(\\d+)$'); let mx = 0; Object.values(A).forEach(a => { if (a.ship !== ship || !a.no || a.del) return; const m = re.exec(a.no); if (m) mx = Math.max(mx, +m[1]); }); return `PP-${y}-${String(mx + 1).padStart(3, '0')}`; };
  const foreign = ship => { try { const r = (U.ships ? U.ships() : []).find(x => x.n === ship); return !!(r && r.tr === '외항'); } catch (e) { return false; } };

  /* ---- 서식 항목 ---- */
  const PUBS = [['sd', '항로지', 'Sailing directions'], ['ntm', '항행통보', 'Notice to mariners'], ['tide', '조석·조류표', 'Tide · current tables'], ['rs', '무선신호서', 'List of radio signals'], ['ll', '등대표', 'Light lists'], ['pg', '항만 안내', 'Port guide'], ['vts', 'VTS 안내서', 'Local VTS manual'], ['dt', '거리표', 'Distance tables'], ['wx', '기상·해상 예보', 'Weather forecast']];
  const REQ = [['eca', '배출규제해역·연료 전환', 'ECA · fuel change-over'], ['tpz', '유조선통항금지해역', 'Tanker no-go area'], ['tss', '통항분리·VTS 보고', 'TSS · VTS reporting'], ['air', '공중 높이 제한', 'Air draft restriction'], ['mach', '주기관 상태 변경', 'Change in machinery status'], ['bunk', '급유', 'Bunkering'], ['loc', '지역 규정', 'Local requirement'],
    ['pssa', '특별민감해역', 'PSSA', 1], ['marpol', 'MARPOL 특별해역', 'MARPOL special area', 1], ['bwe', '평형수 교환', 'Ballast water exchange', 1], ['pir', '해적 위험 해역', 'Piracy risk area', 1]];
  const PORTK = [['berth', '부두', 'Berth'], ['vhf', '항만 관제·VHF', 'Port control · VHF'], ['rep', '보고', 'Reporting'], ['pilot', '도선', 'Pilot'], ['str', '경유 해협·수로', 'Strait · channel']];
  const BRF = [['route', '항로·WP', 'Route'], ['hz', '위험요인·비상대응', 'Hazards'], ['wx', '기상', 'Weather'], ['ukc', 'UKC', 'UKC'], ['watch', '당직 단계', 'Watch level'], ['comm', '통신·보고', 'Reporting'], ['eca', 'ECA 연료 전환', 'Fuel change-over']];
  const ENDK = [['atd', '출항', 'ATD'], ['ata', '도착', 'ATA'], ['dist', '거리', 'Distance nm'], ['sog', '평균 속력', 'Average SOG kn'], ['wx', '만난 기상', 'Weather met'], ['eca', 'ECA 연료 전환', 'Fuel change-over']];
  const SG = { o2: ['작성 · 2/O', 'Prepared'], ms: ['확인 · 선장', 'Confirmed · Master'], sp: ['검토 · 감독', 'Reviewed · Supt.'], dp: ['승인 · D.P', 'Approved · D.P'],
    bm: ['선장', 'Master'], bc: ['1항사', 'C/O'], b2: ['2항사', '2/O'], b3: ['3항사 A', '3/O A'], b4: ['3항사 B', '3/O B'], e2: ['작성 · 2/O', 'Prepared'], em: ['확인 · 선장', 'Master'], es: ['검토 · 감독', 'Reviewed · Supt.'] };
  const SGSHIP = new Set(['o2', 'ms', 'bm', 'bc', 'b2', 'b3', 'b4', 'e2', 'em']);
  /* 브리핑 서명란 직책 — 기본 선장·1항사·2항사·3항사 A·3항사 B, 배마다 바꿀 수 있음 (2항사 A·B 등) */
  const RANKS = [['C/O', '1항사'], ['2/O', '2항사'], ['2/O A', '2항사 A'], ['2/O B', '2항사 B'], ['3/O', '3항사'], ['3/O A', '3항사 A'], ['3/O B', '3항사 B'], ['Cadet', '실습항해사'], ['-', '없음']], RKDEF = { bc: 'C/O', b2: '2/O', b3: '3/O A', b4: '3/O B' }, BSG = ['bm', 'bc', 'b2', 'b3', 'b4'];
  const rkOf = (h, k) => (((h || {}).brf || {}).rk || {})[k] || RKDEF[k] || '', rkLbl = v => { const r = RANKS.find(x => x[0] === v); return r ? [r[1], r[0]] : [v, v]; };
  const blank = ship => ({ voy: '', trade: foreign(ship) ? 'for' : 'dom', load: 'L', cargo: '',
    dep: { p: '', dist: '', tz: '', spd: '', t: '', dr: '' }, arr: { p: '', dist: '', tz: '', spd: '', t: '', dr: '' },
    opts: [{}, {}, {}], reason: '', pubs: [], ntm: '', enc: '',
    gyro: '', src: '', dr: '', spd: '', cb: '', sq: '', ukcP: '', ukcC: '', wps: [],
    chk: Array.from({ length: 7 }, () => ({ lv: '', t: '', act: '' })), req: {}, wx: [], fcAt: '', hz: [], ctg: [], fix: [], pi: '',
    port: { d: {}, a: {} }, ukc: [], brf: { dt: '', pl: '선교 Bridge', c: [], rk: Object.assign({}, RKDEF) }, cmt: '', nw: [], chg: [], end: {}, dbf: { good: '', issue: '', next: '' } });

  /* ---- 차례 ---- */
  const nTurn = a => { if (!a) return 0; const g = a.sigs || {}; if (a.st === 'closed') return 7; if (!g.o2) return 1; if (!g.ms) return 2; if (!g.sp) return 3; if (!g.dp) return 4; if (!(a.h && a.h.end && a.h.end.ata && a.h.end.ata.a)) return 5; return 6; };
  const TL = { 1: ['① 작성 중 · 2/O', 'Draft'], 2: ['② 선장 확인 대기', 'Master to confirm'], 3: ['③ 감독 검토 대기', 'Supt. to review'], 4: ['④ D.P 승인 대기', 'D.P to approve'], 5: ['⑤ 승인 · 항해 중', 'Approved · on passage'], 6: ['⑥ 항해 검토', 'Post-voyage review'], 7: ['종결', 'Closed'] };
  const tLbl = a => { const x = TL[nTurn(a)] || ['', '']; return T(x[0], x[1]); };
  const tCls = a => { const n = nTurn(a); return n === 7 ? 'ok' : n === 5 ? 'go' : n === 4 || n === 3 ? 'off' : 'ship'; };
  const ev = (a, k, msg) => { a.fl = Object.assign({}, a.fl || {}); a.fl.ev = [...(a.fl.ev || []).slice(-29), { k, at: Date.now(), by: myNm() || (OFF() ? 'Office' : 'Ship'), msg: msg || '' }]; };
  const canEdit = a => !!(a && !ceo() && (isAdm() || (a.st !== 'closed' && (OFF() || a.ship === myShip()))));
  const canDel = a => !!(a && !a.del && !ceo() && (isAdm() || (a.st !== 'closed' && !(a.sigs || {}).dp && (OFF() || a.ship === myShip()))));
  const sgNeed = (a, k) => { const g = a.sigs || {}; if (k === 'ms' && !g.o2) return T('2/O 작성 서명이 먼저입니다', '2/O must sign first'); if (k === 'sp' && !g.ms) return T('선장 확인 서명이 먼저입니다', 'Master must sign first');
    if (k === 'dp' && !(g.ms && g.sp)) return T('선장·감독 서명이 있어야 D.P가 승인합니다', 'Master and Supt. must sign before D.P'); if (k === 'em' && !g.e2) return T('2/O 작성 서명이 먼저입니다', '2/O must sign first'); if (k === 'es' && !g.em) return T('선장 확인 서명이 먼저입니다', 'Master must sign first');
    if (/^e/.test(k) && !g.dp) return T('D.P 승인 뒤에 항해 검토를 합니다', 'After D.P approval'); return ''; };
  const sgWho = k => { if (ceo()) return false; if (isAdm()) return true; if (k === 'dp') return isDpa(); if (SGSHIP.has(k)) return !OFF(); return OFF(); };

  /* ---- 경로 값 ---- */
  const gp = (o, k) => k.split('.').reduce((x, p) => (x == null ? undefined : x[p]), o);
  const sp = (o, k, v) => { const P = k.split('.'); let x = o; for (let i = 0; i < P.length - 1; i++) { const p = P[i]; if (x[p] == null || typeof x[p] !== 'object') x[p] = /^\d+$/.test(P[i + 1]) ? [] : {}; x = x[p]; } x[P[P.length - 1]] = v; };
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ---- 변경 이력 ---- */
  const SNAP = new Map();
  const NLBL = { ship: '선박', no: '번호', st: '상태', del: '삭제', 'h.voy': '항차', 'h.dep.p': '출항지', 'h.arr.p': '도착지', 'h.dep.t': 'ETD', 'h.arr.t': 'ETA', 'h.cmt': '육상 검토 의견', 'h.reason': '선정 사유',
    'sigs.o2': '2/O 작성 서명', 'sigs.ms': '선장 확인 서명', 'sigs.sp': '감독 검토 서명', 'sigs.dp': 'D.P 승인 서명', 'sigs.e2': '항해 검토 2/O 서명', 'sigs.em': '항해 검토 선장 서명', 'sigs.es': '항해 검토 감독 서명' };
  const nLog = a => { try { const U2 = window.SJUI; if (!U2 || !U2.LG || !a || !a.id) return; const s0 = SNAP.get(a.id); let o = null; if (s0) { try { o = JSON.parse(s0); } catch (e) { return; } }
    U2.LG.diff(a, o, { dev: DEV, label: p => NLBL[p] || p, created: T('항해계획서 작성', 'Passage plan created'), createdVal: fno(a), skip: p => /^(fl\.ev|_rx|dr|upd|snap)/.test(p) }); } catch (e) { } };
  const dirty = () => { try { if (UI && UI.dirty) UI.dirty(); } catch (e) { } };

  const P = window.SJPSP = {
    ready: () => READY, get: id => A[id] || null, list: () => Object.values(A).filter(live), no: fno, turn: nTurn, tLbl, tCls,
    make(ship, h) { const t = Date.now(); return { id: 'PP' + t.toString(36) + Math.random().toString(36).slice(2, 6), v: 1, ship, no: nextNo(ship), st: 'open', ct: t, upd: t, cdev: DEV, h: Object.assign(blank(ship), h || {}), sigs: {}, fl: {} }; },
    async put(a, quiet) { if (!quiet) nLog(a); a.upd = Math.max(Date.now(), (a.upd || 0) + 1); A[a.id] = a; try { await IDB.put(a); SNAP.set(a.id, JSON.stringify(a)); } catch (e) { console.warn('psp put', e); } if (!quiet) dirty(); try { P.srvSync(); } catch (e) { } },
    async del(id) { const a = A[id]; if (!canDel(a)) { toast(T('이 항해계획서는 지울 수 없습니다 (D.P 승인 뒤·종결)', 'Cannot delete')); return false; }
      if (!(await U.ask(T(`${fno(a)} 항해계획서를 삭제할까요?\n관리대장에서 사라지고 다른 기기에서도 지워집니다.`, 'Delete this passage plan?'), { ok: T('삭제', 'Delete'), danger: true }))) return false;
      a.del = Date.now(); await P.put(a); toast(T('항해계획서를 삭제했습니다', 'Deleted')); return true; },
    canEdit: id => canEdit(A[id]), canDel: id => canDel(A[id]), sgNeed, sgWho, SG, RANKS, RKDEF, BSG, rkOf, rkLbl, PUBS, REQ, PORTK, BRF, ENDK, blank, gp, sp, clone, esc, foreign,
    /* ETA 플래너 → 새 계획서 (저장 전 초안) */
    fromPlanner(o) { try { if (typeof P.onPlanner === 'function') return P.onPlanner(o); } catch (e) { console.warn(e); } toast(T('항해계획 화면을 열 수 없습니다', 'Cannot open passage plans')); },
    prefill(ship, o) { const h = blank(ship), s = o.snap || {}, R = o.rows || [], cut = v => String(v || '').replace(/\s*\(UTC[^)]*\)/, '');
      h.load = o.load === 'B' ? 'B' : 'L';
      h.dep = { p: s.dep || (R[0] || {}).name || '', dist: '', tz: o.tzD || '', spd: s.stw ? String(s.stw) : '', t: cut(o.etd), dr: s.ves && s.ves.draft ? String(s.ves.draft) : '' };
      h.arr = { p: s.dst || (R[R.length - 1] || {}).name || '', dist: s.dist ? s.dist.toFixed(1) : '', tz: o.tzN || '', spd: s.dur ? (s.dist / s.dur).toFixed(1) : '', t: cut(o.eta), dr: s.ves && s.ves.draft ? String(s.ves.draft) : '' };
      const OP = (o.opts || []).slice(0, 3); h.opts = [0, 1, 2].map(i => { const x = OP[i]; return x ? { via: x.n + (x.why ? ' · ' + x.why : ''), dist: String(x.dist), h: String(x.h), eta: cut(x.eta), heavy: x.e2 ? x.e2 + ' h' : '0', caut: x.e1 ? x.e1 + ' h' : '0', mx: x.mx, sel: x.sel ? 1 : 0 } : {}; });
      if (!OP.length) h.opts[0] = { via: T('계산 항로', 'Calculated route'), dist: h.arr.dist, h: s.dur ? s.dur.toFixed(1) : '', eta: h.arr.t, heavy: '', caut: '', mx: s.mxH != null ? 'Hs ' + (+s.mxH).toFixed(1) + ' m · ' + (+s.mxW || 0).toFixed(0) + ' kn' : '', sel: 1 };
      h.pubs = ['wx']; h.src = o.src || 'tool'; h.rt = s.rtRef || null;   /* 항로 라이브러리 연결 — 지문은 아래 WP표가 채워진 뒤 */ h.dr = h.dep.dr; h.spd = h.dep.spd; h.cb = s.ves && s.ves.cb ? String(s.ves.cb) : '';
      if (s.ves && s.ves.cb && s.stw) h.sq = (s.ves.cb * s.stw * s.stw / 100).toFixed(2); h.ukcP = s.ves && s.ves.ukcP ? String(s.ves.ukcP) : ''; h.ukcC = s.ves && s.ves.ukcC ? String(s.ves.ukcC) : '';
      h.wps = R.map(r => ({ name: r.name, lat: r.lat, lon: r.lon, chart: r.chart, pos: r.pos, crs: r.crs, dist: r.dist === '' ? '' : String(r.dist), dtg: String(r.dtg), depth: r.depth, ukc: r.ukc, watch: r.watch, pv: r.pv, note: r.note, ar: r.ar || '', zoc: '', ukcBad: r.ukcBad ? 1 : 0 }));
      if (h.rt && h.rt.id) { const pv = Object.values(A).filter(x => live(x) && x.h && x.h.rt && x.h.rt.id === h.rt.id && (x.h.wps || []).length).sort((x, y) => (y.upd || 0) - (x.upd || 0))[0];   /* 같은 항로로 만든 직전 계획서의 WP 수심·CATZOC·해도번호를 이어받음 (2026-12-20) */
        if (pv) { const key = w => String(w.pos || '').replace(/\s/g, ''), M = {}; pv.h.wps.forEach(w => { M[key(w)] = w; }); h.wps.forEach(w => { const o2 = M[key(w)]; if (!o2) return; if ((w.depth === '' || w.depth == null) && o2.depth !== '' && o2.depth != null) w.depth = o2.depth; if (!w.zoc && o2.zoc) w.zoc = o2.zoc; if (!String(w.chart || '').trim() && o2.chart) w.chart = o2.chart; }); h.rtFrom = pv.no || ''; } }
      const ck = (s.chk || []).filter(x => x.lv > 0).concat((s.chk || []).filter(x => !(x.lv > 0))).slice(0, 7); h.chk = ck.map(c => ({ lv: c.lv === 2 ? '위험 High' : c.lv === 1 ? '주의 Caution' : '정보 Info', t: c.t, act: '' }));   /* 빈 줄은 만들지 않음 — 필요하면 줄 추가 */
      if ((o.eca || []).length) h.req.eca = { y: 'Y', t: o.eca.map(x => `${x.k} (${x.e}) S≤${x.s}% · ${x.t0} → ${x.t1} · ${x.nm} nm`).join('\n') };
      const BI = { '전 구간': '전 구간 Whole passage', '양호': '양호 Good', '주의': '주의 Caution', '황천': '황천 Heavy weather', '보통': '보통 Moderate' }, bi = v => BI[String(v || '').trim()] || v;
      h.wx = (o.wx || []).map(x => ({ sec: bi(x.sec), time: x.time, mx: x.mx, lv: bi(x.lv) })); if (!h.wx.length && s.mxH != null) h.wx = [{ sec: '전 구간 Whole passage', time: '', mx: 'Hs ' + (+s.mxH).toFixed(1) + ' m · ' + (+s.mxW || 0).toFixed(0) + ' kn', lv: '양호 Good' }];
      h.fcAt = o.fcAt || ''; h.hz = (o.hz || []).map(x => ({ h: x.h, pos: x.pos, prev: x.prev, emg: x.emg }));
      const ukR = h.wps.filter(w => w.depth !== '' && w.depth != null); h.ukc = ukR.slice(0, 12).map(w => ({ sec: w.name, wat: ({ P: '입출항 Port', R: '제한 Restricted', C: '연안 Coastal', O: '대양 Ocean' })[(R.find(r => r.name === w.name) || {}).ar] || '', depth: w.depth, dr: h.dr, sq: h.sq, ukc: w.ukc, pol: '', ok: w.ukc === '' ? '' : (w.ukcBad ? 'N' : 'Y') }));
      /* ---- 자동 채움 (2026.12.18): 2/O가 손으로 적던 칸 중 도구가 아는 것은 미리 채움 — 모두 고칠 수 있음 ---- */
      if (!h.dep.dist) h.dep.dist = '0';
      const fr = h.trade === 'for', sel = (o.opts || []).find(x => x.sel) || (o.opts || [])[0], others = (o.opts || []).filter(x => x !== sel);
      /* 항차: 같은 배 지난 계획서 항차 + 1 */
      { const L = Object.values(A).filter(a => live(a) && a.ship === ship && a.h && a.h.voy).sort((x, y) => (y.ct || 0) - (x.ct || 0)); const v0 = L.length ? String(L[0].h.voy) : ''; const m = v0.match(/^(.*?)(\d+)(\D*)$/); if (m) h.voy = m[1] + String(+m[2] + 1).padStart(m[2].length, '0') + m[3]; }
      /* 선정 사유: 고른 코스와 다른 코스 비교 */
      if (sel) { const d = x => { const v = (+x.h || 0) - (+sel.h || 0); return (v >= 0 ? '+' : '') + v.toFixed(1) + ' h'; }, hv = +sel.heavy || 0, ca = +sel.caut || 0;
        h.reason = `${String(sel.n || sel.via || '').split(' · ')[0]} 선택 Selected — ${sel.dist} nm · ${sel.h} h · ETA ${sel.eta}` + (others.length ? `. 비교 Compared: ${others.map(x => `${String(x.n || x.via || '').split(' · ')[0]} ${d(x)}${+x.heavy ? ` (황천 heavy ${x.heavy} h)` : ''}`).join(', ')}` : '') +
          (hv ? `. 황천 ${hv} h·주의 ${ca} h 구간은 출항 전 최신 예보로 다시 확인하고, 필요하면 감속·변침 또는 출항 시각 조정 / Heavy ${hv} h · caution ${ca} h — re-check the latest forecast before departure; reduce speed, alter course or adjust ETD if needed` : ca ? `. 주의 구간 ${ca} h — 기상 6시간마다 확인 / Caution ${ca} h — check weather every 6 h` : '. 황천·주의 구간 없음 / No heavy-weather or caution legs') + '.'; }
      /* 참고 간행물: 기본 모두 · 전자해도 갱신 주차 = 이번 주 */
      h.pubs = PUBS.map(x => x[0]);   /* 항행통보 번호·전자해도 갱신 주차는 본선이 직접 (자동 아님) */
      /* 특별 요구사항 */
      const HZ = o.hz || [], hk = k => HZ.filter(x => x.k === k), place = x => String(x.pos || '').split('\n').map(l => l.split(' · ')[0].trim()).filter(Boolean), uniq = L => [...new Set(L)];
      const allW = (o.rows || []).filter(r => r.lat != null), inEA = allW.length && allW.every(r => r.lat > 15 && r.lat < 50 && r.lon > 110 && r.lon < 150);
      const YN = (k, y, t) => { h.req[k] = { y, t: t || (y === 'N' ? '해당 없음 · N/A' : '') }; };
      if (+o.zoneNm > 0) YN('tpz', 'Y', `입·출항 구간 ${o.zoneNm} nm — 입·출항 예외 해당 (경계 밖에서 항구까지 최단거리 항로) / ${o.zoneNm} nm on port entry/exit legs — permitted exception (shortest route from the limit to the port)`); else YN('tpz', 'N');
      { const tp = uniq([...hk('traffic'), ...hk('narrow')].flatMap(place)); YN('tss', tp.length ? 'Y' : 'N', tp.length ? tp.join(' · ') + ' — VTS 채널 청취·보고 지점 확인 / Monitor VTS channels, check reporting points' : ''); }
      YN('air', 'N'); YN('bunk', 'N');
      YN('mach', 'Y', ((o.eca || []).length ? 'ECA 연료 전환 (저유황유) · ' : '') + '입·출항 기관 스탠바이 / ' + ((o.eca || []).length ? 'ECA fuel change-over (LSFO) · ' : '') + 'Engine stand-by for arrival/departure');
      YN('loc', fr ? 'Y' : 'N', fr ? '입항국 규정·입항 보고(검역·세관·출입국) — 대리점 통해 확인 / Port-state rules and pre-arrival reports (quarantine, customs, immigration) — confirm via agent' : '');
      if (fr && inEA) { YN('pssa', 'N'); YN('marpol', 'N'); YN('pir', 'N'); }
      { const kr = r => r && r.lat > 33 && r.lat < 38.8 && r.lon > 124.3 && r.lon < 131; if (fr && kr(allW[0]) && kr(allW[allW.length - 1])) YN('bwe', 'N', '국내항 사이 항해 — 평형수 교환 해당 없음 / Between Korean ports — N/A'); }
      /* 4. 입출항·통항 */
      { const ns = uniq(hk('narrow').flatMap(place)); if (ns.length) h.port.a.str = ns.join(' · '); const pc = (s.chk || []).find(x => /도선점 미등록/.test(x.t || '')); const PCX = '도선점 좌표 확인 필요 (도구 미등록) / Confirm pilot station position (not in tool)'; h.port.d.pilot = pc && /출항지/.test(pc.t) ? PCX : ''; if (pc && /도착지|목적지/.test(pc.t)) h.port.a.pilot = PCX;
        /* 지난 계획서에서 같은 항구에 적었던 부두·항만 관제 VHF·도선·보고를 그대로 가져옴 (같은 배 우선, 없으면 다른 배) */
        const base = p => String(p || '').toLowerCase().replace(/\(.*?\)/g, '').trim().split(/[\s,]+/)[0], PL = Object.values(A).filter(a => live(a) && a.h && a.h.port).sort((x, y) => (x.ship === ship ? 0 : 1) - (y.ship === ship ? 0 : 1) || (y.ct || 0) - (x.ct || 0));
        const learn = (p, side) => { const b = base(p); if (!b) return; const out = {}; for (const a of PL) { [['d', a.h.dep], ['a', a.h.arr]].forEach(([k, x]) => { if (!x || base(x.p) !== b) return; const q = a.h.port[k] || {}; ['berth', 'vhf', 'pilot', 'rep'].forEach(f => { if (!out[f] && String(q[f] || '').trim() && !/도구 미등록/.test(q[f])) out[f] = q[f]; }); }); } Object.assign(h.port[side], out); };
        learn(h.dep.p, 'd'); learn(h.arr.p, 'a');
        /* 한국 무역항 관제(VTS) 채널 — 해양경찰청 「전국VTS센터」 통신망 표 기준 (2026-12 확인). 외국 항구는 지난 계획서에 적은 값만 가져옴 */
        const v = VTS(h.dep.p), w = VTS(h.arr.p), vt = x => `${x[1]} · VHF CH ${x[2]}` + (/\b16\b/.test(x[2]) ? '' : ' (호출·비상 Call · emergency CH 16)');
        if (v) { h.port.d.vhf = vt(v); if (v[3] && !h.port.d.pilot) h.port.d.pilot = `도선 VHF CH ${v[3]} / Pilot VHF CH ${v[3]}`; if (!h.port.d.rep && !v[4]) h.port.d.rep = `${v[1]} CH ${v[2]} — 항행 시작 신고 (선박명·호출부호·시각) · 관제구역 벗어날 때까지 CH ${v[2]} 청취 / Report on getting under way (name, call sign, time) · keep watch on CH ${v[2]} until clear of VTS area`; }
        if (w) { h.port.a.vhf = vt(w); if (w[3] && !h.port.a.pilot) h.port.a.pilot = `도선 VHF CH ${w[3]} / Pilot VHF CH ${w[3]}`; if (!h.port.a.rep && w[4]) h.port.a.rep = `입항 전 대리점·항만 당국 ETA 통보 · ${w[1]} 구역 진입 시 해당 채널 청취·보고 / ETA notice to agent & port authority · on entering ${w[1]} area keep watch and report on the sector channel`; if (!h.port.a.rep) h.port.a.rep = `${w[1]} CH ${w[2]} — 관제구역 진입 시 항행신고 (선박명·위치·목적지·ETA) · 정박·계류 시 신고 / On entering VTS area report name, position, destination, ETA · report on anchoring/berthing`; }
        h.port.d.rep = h.port.d.rep || 'VTS 출항 보고 · 출항 신고 / VTS departure report · port clearance'; h.port.a.rep = h.port.a.rep || (fr ? '입항 전 대리점·항만 당국 보고 (ETA 통보) / Pre-arrival report to agent & port authority (ETA notice)' : 'VTS 입항 보고 · 입항 신고 / VTS arrival report · port entry'); }
      /* 5. UKC: 수심 자료가 없으면 입·출항 항내 줄만 만들어 둠 (흘수·저속 침하·회사 기준) */
      if (!h.ukc.length && s.ves && s.ves.draft) { const dr = +s.ves.draft, cb = +s.ves.cb || 0.8, sq = (cb * 36 / 100).toFixed(2), pol = s.ves.ukcP ? (dr * s.ves.ukcP / 100).toFixed(2) + ' m (' + s.ves.ukcP + '%)' : '';
        h.ukc = [[h.dep.p, '출항 Departure'], [h.arr.p, '입항 Arrival']].map(([p, k]) => ({ sec: `${p} 항내 Harbour · ${k}`, wat: '입출항 Port', depth: '', dr: String(dr), sq, ukc: '', pol, ok: '' })); }
      /* 9. 항차 종료 — 계획 칸 */
      h.end = { atd: { p: h.dep.t }, ata: { p: h.arr.t }, dist: { p: h.arr.dist }, sog: { p: h.arr.spd }, wx: { p: s.mxH != null ? 'Hs ' + (+s.mxH).toFixed(1) + ' m · ' + (+s.mxW || 0).toFixed(0) + ' kn' : '' }, eca: { p: (o.eca || []).map(x => `${x.k} 진입 ${x.t0} 전 전환 / change-over before entry`).join(' · ') } };
      /* 항로 점검 「조치·확인」: 아는 항목은 기본 조치를 적어 둠 */
      h.chk.forEach(c => { if (!c.t || c.act) return; const t = c.t;
        c.act = /배출규제해역|ECA/.test(t) ? '기관부에 진입 시각 통보 · 진입 전 연료 전환 완료 · 전환 시각·위치·잔량 기관일지 기록 / Inform engine of entry time · complete change-over before entry · log time, position, ROB' : /유조선통항금지/.test(t) ? (/예외|exception/.test(t) ? '경계 밖에서 항구까지 최단거리 항로 유지 · 해도/ECDIS에 경계 표시 / Keep the shortest route from the limit to the port · mark limits on chart/ECDIS' : '회피 항로로 다시 계산 또는 적재량 확인 / Re-plan to avoid, or check cargo quantity') : /도선점 미등록|Pilot station/.test(t) ? '대리점·항로지로 도선점 위치·VHF 확인 후 WP 수정 / Confirm pilot station & VHF via agent/sailing directions, then amend WP' : /장거리 구간|위치보고/.test(t) ? '중간 위치보고 지점 설정 · 정오 보고 / Set intermediate reporting points · noon report' : /수심|UKC/.test(t) ? '해도 최소 수심 확인 · UKC 계산 / Check least charted depth · calculate UKC' : '';
        if (/유조선통항금지해역 안/.test(t) && !/no-go/i.test(t)) c.t = t + ' / Inside tanker no-go area (entry/exit legs)'; });
      /* WP표 해도 번호: 해도 카탈로그(서버 sj_chart — 한국해양개발 CATALOG의 한국·BA·일본 종이해도 + 한국해양조사협회 국내 전자해도 셀 범위)에서 WP를 덮는 가장 상세한(축척 큰) 해도 — 내항선 = 한국해도, 외항선 = BA (없으면 일본) */
      { const CH = P.charts(); if (CH.length) { const ecd = ECDIS.has(ship), pref = ecd ? [] : fr ? [[12], [13]] : [[11]], encM = ecd ? [21, 22, 23, 24] : [];   /* 종이해도선: 종이해도 번호만 · ECDIS선(KTS GREEN·SUNNY QUEEN): 전자해도 셀만 */ h.wps.forEach(w => { if (w.chart || w.lat == null || w.lon == null) return; const la = +w.lat, lo = +w.lon;
          const best = mk => CH.filter(x => mk.includes(x[3]) && la >= x[4] && la <= x[5] && lo >= x[6] && lo <= x[7]).sort((a, b) => a[2] - b[2])[0]; let v = '';
          let pc = null; for (const mk of pref) { const c = best(mk); if (c) { pc = c; break; } }
          /* 외항 종이해도선(KTS WHITE): 한국 항만 안은 한국 항박도(1:30,000 이하)가 더 상세하면 한국해도로 */
          if (fr && !ecd) { const k = CH.filter(x => x[3] === 11 && x[2] <= 30000 && la >= x[4] && la <= x[5] && lo >= x[6] && lo <= x[7]).sort((a, b) => a[2] - b[2])[0]; if (k && (!pc || k[2] < pc[2])) pc = k; }
          if (pc) v = pc[0];
          if (encM.length) { const e = best(encM); if (e) v = e[0]; }
          if (v) w.chart = v; }); } }
      /* 비상 대응: 출항·협수로·입항 구간마다 포기 지점·회항 불가 지점 제안, 비상 정박지는 지난 계획서에서 (BPG·SIRE 2.0) */
      { const W = h.wps, ar = i => String((W[i] || {}).ar || '')[0] || '', nm = i => { const n = String((W[i] || {}).name || '').trim(); return `WP ${i}` + (n && n.replace(/\s/g, '').toUpperCase() !== 'WP' + i ? ` ${n}` : ''); }, C = [];
        let s0 = W.length - 1; while (s0 > 0 && /[PR]/.test(ar(s0 - 1))) s0--;
        const base = p => String(p || '').toLowerCase().replace(/\(.*?\)/g, '').trim().split(/[\s,]+/)[0], PL = Object.values(A).filter(a => live(a) && a.h && a.h.ctg).sort((x, y) => (x.ship === ship ? 0 : 1) - (y.ship === ship ? 0 : 1) || (y.ct || 0) - (x.ct || 0));
        const old = {}; for (const a2 of PL) (a2.h.ctg || []).forEach(c => { if (c.k && String(c.anc || '').trim() && !old[c.k]) old[c.k] = c.anc; });
        const kd = 'd:' + base(h.dep.p), ka = 'a:' + base(h.arr.p);
        C.push({ k: kd, area: `출항 Departure — ${h.dep.p || ''}`, abort: `이안 전 (WP 0) — 기관·조타·항해장비·기상 확인 후 출항 결정 / Decide before unberthing after checks of engine, steering, nav. equipment, weather`, anc: old[kd] || '', note: '' });
        let i = 1; while (i < s0 - 1) { if (ar(i) === 'R' && !(i < 3 && ar(0) === 'P')) { let j = i; while (j + 1 < s0 - 1 && ar(j + 1) === 'R') j++; const k = 'r:' + (+W[i].lat).toFixed(1) + ',' + (+W[i].lon).toFixed(1);
            C.push({ k, area: `협수로 Restricted — ${j > i ? nm(i) + ' → ' + nm(j) : nm(i)}`, abort: `${nm(Math.max(0, i - 1))} — 진입 전 최종 판단 (시정·교통·기상) / Final go/no-go before entering · 회항 불가 PNR: ${nm(Math.min(j, i + 1))} 이후 / beyond`, anc: old[k] || '', note: '' }); i = j + 1; } else i++; }
        const ab = Math.max(0, s0 - 1);
        C.push({ k: ka, area: `입항 Arrival — ${h.arr.p || ''}`, abort: `${nm(ab)} — 도선사 승선·항로 진입 전 입항 여부 판단 / Decide before pilot boarding & entering channel · 회항 불가 PNR: ${nm(Math.min(W.length - 1, s0 + 1))} 이후 / beyond`, anc: old[ka] || '', note: '' });
        h.ctg = C;
        const FX = { P: ['항내·접근 Port & approach', '레이더 거리·방위 + 육표 방위, GPS·ECDIS 교차 확인 / Radar ranges & bearings + visual bearings, cross-check GPS', '5분 5 min'],
          R: ['협수로 Restricted', '레이더 평행 지시선(PI)·거리, 육표 방위 — 폭이 좁을수록 짧게 / Radar PI & ranges, visual bearings — shorter in narrower channels', '5~10분 5-10 min'],
          C: ['연안 Coastal', 'GPS + 레이더 거리·방위 교차 / GPS cross-checked by radar', '30분 30 min'], O: ['대양 Ocean', 'GPS + 가능할 때 천측·레이더 교차 / GPS, celestial or radar when practicable', '1시간 1 h'] };
        const has = new Set(W.map((w, q) => ar(q)).filter(Boolean)); h.fix = 'PRCO'.split('').filter(x => has.has(x)).map(x => ({ ar: FX[x][0], how: FX[x][1], iv: FX[x][2] })); }
      if (h.rt) h.rt.hash = P.wpHash(h);
      /* CATZOC: ECDIS선은 같은 전자해도 셀에서 지난번 고른 값을 넣음 (확인 칸) */
      if (ECDIS.has(ship)) { let Z = {}; try { Z = JSON.parse(localStorage.getItem('psp_zoc') || '{}'); } catch (e) { } h.wps.forEach(w => { const c = String(w.chart || '').trim(); if (c && Z[c] && !w.zoc) w.zoc = Z[c]; }); }
      /* WP표 특별 주의: 위험요인이 걸친 WP 구간에 이름 표시 */
      { const ix = n => h.wps.findIndex(w => w.name === n); HZ.filter(x => x.k !== 'wx' && x.k !== 'port').forEach(x => String(x.pos || '').split('\n').forEach(l => { const m = l.match(/WP (\S+) → (\S+)/); if (!m) return; const a = ix(m[1]), b = ix(m[2]); if (a < 0 || b < 0) return; const nm = l.split(' · ')[0].replace(/\s*\(.*?\)\s*/g, ' ').trim();
          for (let i = a; i <= b; i++) { const w = h.wps[i], cur = String(w.note || ''); if (!cur.includes(nm)) w.note = cur ? cur + ' · ' + nm : nm; } })); }
      /* 관제 구역 진입 지점: 항로가 VTS·MARTIS 구역에 들어가는 구간의 시작 WP 특별 주의에 자동 기입 (출항 WP가 구역 안이면 WP 0에 표시) */
      { const inP = (P, la, lo) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const A = P[i], B = P[j]; if ((A[0] > la) !== (B[0] > la) && lo < (B[1] - A[1]) * (la - A[0]) / (B[0] - A[0]) + A[1]) c = !c; } return c; };
        const nmD = (a, b) => { const R = Math.PI / 180, dp = (b.lat - a.lat) * R, dl = (b.lon - a.lon) * R, q = Math.sin(dp / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(dl / 2) ** 2; return 2 * 3440.065 * Math.asin(Math.sqrt(q)); };
        const W = h.wps.map(w => ({ lat: +w.lat, lon: +w.lon })), add = (i, t) => { const w = h.wps[i], cur = String(w.note || ''); if (!cur.includes(t)) w.note = cur ? cur + ' · ' + t : t; };
        ZV.forEach(z => { if (!W.length || !isFinite(W[0].lat)) return; let ins = inP(z[2], W[0].lat, W[0].lon); if (ins) add(0, `${z[0]} · CH ${z[1]}`);
          for (let i = 1; i < W.length; i++) { const A = W[i - 1], B = W[i]; if (!isFinite(A.lat) || !isFinite(B.lat)) continue; const n = Math.min(120, Math.max(2, Math.ceil(nmD(A, B) / 1.5)));
            for (let k = 1; k <= n; k++) { const cur = inP(z[2], A.lat + (B.lat - A.lat) * k / n, A.lon + (B.lon - A.lon) * k / n); if (cur && !ins) add(i - 1, `→ ${z[0]} 진입 보고 CH ${z[1]} / report on entry${z[3] ? ' (구역 대략 approx.)' : ''}`); ins = cur; } } }); }
      return { h, snap: { start: s.start, end: s.end, dist: s.dist, dur: s.dur, stw: s.stw, wEff: s.wEff, cEff: s.cEff, fcAt: s.fcAt, route: s.route, load: h.load, cal: +s.cal || 1 } }; } };

  /* ---- 출력 (항해계획서 서식 · A4, 2쪽 WP표는 가로) ---- */
  const PCSS = `@page{size:A4;margin:12mm 12mm 16mm;@bottom-left{content:'세줄선박관리주식회사 SEJUL SHIP MANAGEMENT CO., LTD. · 보존 3년';font:9pt 'Malgun Gothic',Arial,sans-serif;border-top:1px solid #14244A;vertical-align:top;padding-top:1.5mm}@bottom-right{content:'2026.12.18 · ' counter(page) ' / ' counter(pages);font:9pt Arial,sans-serif;border-top:1px solid #14244A;vertical-align:top;padding-top:1.5mm}
    @top-left{content:'항해계획서 PASSAGE PLAN';font:700 9.5pt 'Malgun Gothic',Arial,sans-serif;color:#14244A;vertical-align:bottom;padding-bottom:1mm}@top-right{content:'Sejul Ship Management';font:italic 9pt Arial,sans-serif;color:#14244A;vertical-align:bottom;padding-bottom:1mm}}
    @page wide{size:A4 landscape}.wide{page:wide}
    body{font:9.5pt/1.3 'Malgun Gothic',Arial,sans-serif;color:#000;margin:0}h2{font-size:11pt;margin:8px 0 4px;padding:3px 6px;background:#14244A;color:#fff;break-after:avoid}h2 i,h3 i{font-weight:400;font-style:normal;font-family:Arial,sans-serif;font-size:.9em;margin-left:6px}h2 i{color:#DDE3EC}
    h3{font-size:10pt;margin:8px 0 3px;color:#14244A;break-after:avoid}
    table{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:6px}td,th{border:1px solid #555;padding:2px 4px;vertical-align:middle;word-break:keep-all;overflow-wrap:anywhere}th{background:#EEF1F6;font-weight:700;text-align:center;font-size:9pt}th small,td small{display:block;font-weight:400;font-family:Arial,sans-serif;font-size:7.8pt;color:#333}
    td.c{text-align:center}td.r{text-align:right}td.v{white-space:pre-wrap}tr{break-inside:avoid}.bx{font-family:'Malgun Gothic',sans-serif}.nt{font-size:8pt;color:#333;margin:2px 0 6px}.nt small{display:block;font-family:Arial,sans-serif}
    .sg{min-height:40px;text-align:center}.sg img{max-height:32px;max-width:100%;display:block;margin:0 auto}.sg small{font-size:7.5pt}.pb{break-before:page}.bad{color:#C00;font-weight:700}
    @media screen{body{padding:14px;max-width:900px;margin:0 auto}.wide{max-width:none}}`;
  const pe = v => esc(v == null ? '' : v), B = (k, e) => `${k}<small>${e}</small>`, bx = on => `<span class="bx">${on ? '☑' : '☐'}</span>`;
  const sgC = x => x && (x.img || x.name) ? `${x.img ? `<img src="${x.img}" alt="">` : ''}<small>${pe(x.name || '')} ${pe(String(x.at0 || x.at || '').slice(0, 10))}</small>` : '';
  P.printHTML = a => { const h = a.h || {}, g = a.sigs || {}, fr = h.trade === 'for', rq = h.req || {}, en = h.end || {}, pd = h.port || {};
    let s = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${pe(fno(a))}</title><style>${PCSS}</style></head><body>
    <table><col style="width:12%"><col style="width:26%"><col style="width:10%"><col style="width:18%"><col style="width:10%"><col style="width:24%"><tr><th>${B('선박명', 'Vessel')}</th><td>${pe(a.ship)}</td><th>${B('항차', 'Voy. No.')}</th><td>${pe(h.voy)}</td><th>${B('구분', 'Trade')}</th><td>${bx(!fr)} 내항 Domestic &nbsp; ${bx(fr)} 외항 Foreign</td></tr>
    <tr><th>${B('번호', 'No.')}</th><td colspan="5">${pe(a.no)}</td></tr></table>
    <h2>1. 항해 개요<i>Voyage Summary</i></h2><table><col style="width:12%"><col><col style="width:10%"><col style="width:12%"><col style="width:10%"><col style="width:16%"><col style="width:9%">
    <tr><th></th><th>${B('항구·지점', 'Port · Point')}</th><th>${B('거리', 'Dist. (nm)')}</th><th>${B('시간대', 'TZ')}</th><th>${B('계획 속력', 'Speed (kn)')}</th><th>${B('ETD·ETA', 'LT')}</th><th>${B('흘수', 'Draft (m)')}</th></tr>
    ${[['dep', '출항', 'Departure'], ['arr', '도착', 'Arrival']].map(([k, a1, b1]) => { const x = h[k] || {}; return `<tr><th>${B(a1, b1)}</th><td>${pe(x.p)}</td><td class="r">${pe(x.dist)}</td><td class="c">${pe(x.tz)}</td><td class="r">${pe(x.spd)}</td><td class="c">${pe(x.t)}</td><td class="r">${pe(x.dr)}</td></tr>`; }).join('')}</table>
    <table><col style="width:12%"><col><tr><th>${B('적재 상태', 'Loading')}</th><td>${bx(h.load !== 'B')} 만재 Laden &nbsp; ${bx(h.load === 'B')} 공선 Ballast</td></tr></table>
    <h3>코스 선정<i>Route selection</i></h3><table><col style="width:8%"><col><col style="width:8%"><col style="width:7%"><col style="width:14%"><col style="width:7%"><col style="width:7%"><col style="width:16%"><col style="width:6%">
    <tr><th>${B('코스', 'Option')}</th><th>${B('경유·특징', 'Via · remarks')}</th><th>${B('거리', 'NM')}</th><th>${B('시간', 'h')}</th><th>${B('ETA', 'LT')}</th><th>${B('황천', 'Heavy h')}</th><th>${B('주의', 'Caution h')}</th><th>${B('최대 파고·풍속', 'Max Hs · wind')}</th><th>${B('선택', 'Sel.')}</th></tr>
    ${[0, 1, 2].map(i => { const o = (h.opts || [])[i] || {}; return `<tr><th>${B(i + 1 + '안', 'Option ' + (i + 1))}</th><td>${pe(o.via)}</td><td class="r">${pe(o.dist)}</td><td class="r">${pe(o.h)}</td><td class="c">${pe(o.eta)}</td><td class="r">${pe(o.heavy)}</td><td class="r">${pe(o.caut)}</td><td class="c">${pe(o.mx)}</td><td class="c">${bx(o.sel)}</td></tr>`; }).join('')}
    <tr><th>${B('선정 사유', 'Reason')}</th><td colspan="8" class="v">${pe(h.reason)}</td></tr></table>
    <h3>참고 간행물·정보<i>Publications consulted</i></h3><table>${[0, 3, 6].map(i => `<tr>${PUBS.slice(i, i + 3).map(p => `<td>${bx((h.pubs || []).includes(p[0]))} ${p[1]}<small>${p[2]}</small></td>`).join('')}</tr>`).join('')}
    <tr><td colspan="3">해도·간행물 소개정 완료 항행통보 No. <b>${pe(h.ntm) || '________'}</b> · 전자해도 갱신 주차 <b>${pe(h.enc) || '______'}</b><small>Charts &amp; publications corrected up to NtM No. · ENC updated to week</small></td></tr></table>
    <div class="nt">※ 「외항」 표시 항목은 외항선만 작성합니다.<small>Items marked 「외항」 are for foreign-going vessels only.</small></div>
    <div class="wide pb"><h2>2. 항로 WP표<i>Route and Distance Table</i></h2>${h.rt ? `<p style="margin:0 0 4px;font-size:9pt">${B('항로 라이브러리', 'Route library')}: <b>${pe(h.rt.nm)}</b> · ${(P.RTST[h.rt.st] || P.RTST.dr).join(' ')}${h.rt.ok ? ` · ${pe(h.rt.ok)} ${pe(String(h.rt.okAt || '').slice(0, 10))}` : ''}${h.rt.hash && h.rt.hash !== P.wpHash(h) ? ' · WP 수정됨 Modified' : ''}</p>` : ''}
    <table><col style="width:10%"><col style="width:23%"><col style="width:10%"><col><tr><th>${B('자이로 오차', 'Gyro error')}</th><td>${pe(h.gyro)}</td><th>${B('WP 출처', 'WP source')}</th><td>${bx(h.src === 'ecdis')} ECDIS 항로 파일 ECDIS route &nbsp; ${bx(h.src === 'tool')} 도구 자동 코스 Tool route &nbsp; ${bx(h.src === 'paper')} 종이해도·엑셀 Paper chart · Excel</td></tr>
    <tr><th>${B('흘수·침하', 'Draft · Squat')}</th><td colspan="3">흘수 Draft <b>${pe(h.dr) || '____'}</b> m · 속력 Speed <b>${pe(h.spd) || '____'}</b> kn · 방형계수 Cb <b>${pe(h.cb) || '____'}</b> · 침하 Squat (Cb × V² ÷ 100) <b>${pe(h.sq) || '____'}</b> m</td></tr>
    <tr><th>${B('UKC 기준', 'UKC policy')}</th><td colspan="3">항내·협수로 Port · restricted waters <b>${pe(h.ukcP) || '____'}</b> % · 연안 Coastal <b>${pe(h.ukcC) || '____'}</b> m (회사 기준 company policy)</td></tr></table>
    <table><col style="width:3.5%"><col style="width:11%"><col style="width:9%"><col style="width:15%"><col style="width:5%"><col style="width:5.5%"><col style="width:6%"><col style="width:5.5%">${ECDIS.has(a.ship) ? '<col style="width:4.5%">' : ''}<col style="width:5%"><col style="width:5%"><col style="width:6%"><col>
    <tr><th>No.</th><th>${B('WP 이름', 'WP name')}</th><th>${B('해도 번호', 'Chart / ENC')}</th><th>${B('위치', 'Position')}</th><th>${B('침로', 'CRS °')}</th><th>${B('거리', 'Dist.')}</th><th>${B('잔여', 'DTG')}</th><th>${B('수심', 'Depth m')}</th>${ECDIS.has(a.ship) ? '<th>CATZOC</th>' : ''}<th>${B('조석', 'Tide m')}</th><th>${B('UKC', 'm')}</th><th>${B('당직', 'Watch')}</th><th>P.V</th><th>${B('특별 주의', 'Special caution')}</th></tr>
    ${(h.wps || []).map((w, i) => `<tr><td class="c">${i}</td><td>${pe(w.name)}</td><td class="c">${pe(w.chart)}</td><td class="c">${pe(w.pos)}</td><td class="c">${pe(w.crs)}</td><td class="r">${pe(w.dist)}</td><td class="r">${pe(w.dtg)}</td><td class="r">${pe(w.depth)}</td>${ECDIS.has(a.ship) ? `<td class="c${/^[DU]$|^C$/.test(w.zoc || '') ? ' bad' : ''}">${pe(w.zoc)}</td>` : ''}<td class="r">${pe(w.tide)}</td><td class="r${w.ukcBad ? ' bad' : ''}">${pe(w.ukc)}</td><td class="c"><b>${pe(w.watch)}</b></td><td class="c">${pe(w.pv)}</td><td class="v">${pe(w.note)}</td></tr>`).join('') || '<tr><td colspan="13" class="c">—</td></tr>'}</table>
    <h3>당직 단계 기준<i>Bridge watch level (Master Standing Order)</i></h3><table><col style="width:14%"><col style="width:26%"><col><col><col><col>
    <tr><th>${B('수역', 'Waters')}</th><th>${B('구분 기준', 'Criteria')}</th><th>${B('양호', 'Clear · good vis.')}</th><th>${B('시계 제한', 'Restricted vis.')}</th><th>${B('황천', 'Bad weather')}</th><th>${B('황천·시계 제한', 'Bad · restricted')}</th></tr>
    <tr><th>${B('입출항', 'Entering · leaving port')}</th><td>도선점·항계 3 nm 이내<small>Within 3 nm of PS · port limit</small></td><td class="c" colspan="4"><b>D</b></td></tr>
    <tr><th>${B('제한 수역', 'Restricted waters')}</th><td>해협·통항분리, 육지 3 nm 이내<small>Strait · TSS · land within 3 nm</small></td><td class="c"><b>B1</b></td><td class="c"><b>C</b></td><td class="c"><b>C</b></td><td class="c"><b>D</b></td></tr>
    <tr><th>${B('연안', 'Coastal waters')}</th><td>육지 20 nm 이내<small>Within 20 nm of land</small></td><td class="c"><b>A</b></td><td class="c"><b>B2</b></td><td class="c"><b>B2</b></td><td class="c"><b>D</b></td></tr>
    <tr><th>${B('대양 주간 · 야간', 'Ocean · day · night')}</th><td>20 nm 초과<small>Beyond 20 nm</small></td><td class="c"><b>S · A</b></td><td class="c"><b>B1 · B2</b></td><td class="c"><b>B1 · B1</b></td><td class="c"><b>B1 · C</b></td></tr></table>
    <div class="nt">황천 보퍼트 7 이상 · 시계 제한 3 nm 미만 · 당직·P.V는 도구 제안, 2/O 확인 · P.V: A 육안 · B 레이다 · C 평행방위 · D 오버레이 · E DOP · F SNR · G 기타<small>Bad weather Bft 7+ · restricted vis. under 3 nm · proposed by tool, confirmed by 2/O · A visual · B radar · C PI · D overlay · E DOP · F SNR · G other</small></div></div>
    <div class="pb"><h2>3. 항로 검토<i>Route Appraisal</i></h2><h3>항로 점검 결과<i>Route check</i></h3><table><col style="width:12%"><col><col style="width:34%"><tr><th>${B('구분', 'Level')}</th><th>${B('내용', 'Finding')}</th><th>${B('조치·확인', 'Action')}</th></tr>
    ${(h.chk || []).map(c => `<tr><td class="c">${pe(c.lv)}</td><td class="v">${pe(c.t)}</td><td class="v">${pe(c.act)}</td></tr>`).join('')}</table>
    <h3>특별 요구사항<i>Specific requirements for voyage</i></h3><table><col style="width:30%"><col style="width:17%"><col><tr><th>${B('항목', 'Item')}</th><th>${B('해당', 'Yes · No')}</th><th>${B('내용·위치', 'Details · position')}</th></tr>
    ${REQ.filter(r => fr || !r[3]).map(([k, a1, b1, f]) => { const x = rq[k] || {}; return `<tr><td>${a1}${f ? ' (외항)' : ''}<small>${b1}</small></td><td class="c">${bx(x.y === 'Y')} 예 ${bx(x.y === 'N')} 아니오<small>Yes · No</small></td><td class="v">${pe(x.t)}</td></tr>`; }).join('')}</table>
    <h3>기상·해상<i>Weather and sea</i></h3><table><col><col style="width:24%"><col style="width:22%"><col style="width:13%"><tr><th>${B('구간', 'Section')}</th><th>${B('시각', 'Time')}</th><th>${B('최대 파고·풍속', 'Max Hs · wind')}</th><th>${B('구분', 'Level')}</th></tr>
    ${(h.wx || []).map(w => `<tr><td>${pe(w.sec)}</td><td class="c">${pe(w.time)}</td><td class="c">${pe(w.mx)}</td><td class="c">${pe(w.lv)}</td></tr>`).join('') || '<tr><td colspan="4">&nbsp;</td></tr>'}
    <tr><td colspan="4">예보 수신 일시 Forecast received at <b>${pe(h.fcAt) || '____________________'}</b></td></tr></table>
    <h3>위험요인·예방조치·비상대응<i>Hazards · prevention · emergency response</i></h3><table><col style="width:16%"><col style="width:20%"><col><col><tr><th>${B('위험요인', 'Hazard')}</th><th>${B('위치·시각', 'Position · time')}</th><th>${B('예방조치', 'Prevention')}</th><th>${B('비상대응', 'Emergency response')}</th></tr>
    ${(h.hz || []).map(z => `<tr><td class="v">${pe(z.h)}</td><td class="v">${pe(z.pos)}</td><td class="v">${pe(String(z.prev || '').replace(/ · /g, '\n'))}</td><td class="v">${pe(String(z.emg || '').replace(/ · /g, '\n'))}</td></tr>`).join('') || '<tr><td colspan="4">&nbsp;</td></tr>'}</table>
    ${(h.ctg || []).length ? `<h3>비상 대응 계획<i>Contingency plan — abort point · point of no return · contingency anchorage</i></h3><table><col style="width:22%"><col><col style="width:24%"><col style="width:16%"><tr><th>${B('구간', 'Area')}</th><th>${B('포기 지점 · 회항 불가 지점', 'Abort point · PNR')}</th><th>${B('비상 정박지', 'Contingency anchorage')}</th><th>${B('비고', 'Note')}</th></tr>${h.ctg.map(c => `<tr><td class="v">${pe(c.area)}</td><td class="v">${pe(c.abort)}</td><td class="v">${pe(c.anc)}</td><td class="v">${pe(c.note)}</td></tr>`).join('')}</table>` : ''}
    ${(h.fix || []).length ? `<h3>위치 확인 방법·간격<i>Position fixing method · interval</i></h3><table><col style="width:22%"><col><col style="width:14%"><tr><th>${B('구역', 'Area')}</th><th>${B('방법', 'Method')}</th><th>${B('간격', 'Interval')}</th></tr>${h.fix.map(x => `<tr><td>${pe(x.ar)}</td><td class="v">${pe(x.how)}</td><td class="c">${pe(x.iv)}</td></tr>`).join('')}</table>` : ''}
    ${String(h.pi || '').trim() ? `<h3>평행 지시선·위험 방위선<i>Parallel indexing · clearing bearings</i></h3><table><tr><td class="v">${pe(h.pi)}</td></tr></table>` : ''}</div>
    <div class="pb"><h2>4. 입출항·통항 정보<i>Port and Channel</i></h2><table><col style="width:18%"><col><col><tr><th></th><th>${B('출항', 'Departure')}</th><th>${B('도착', 'Arrival')}</th></tr>
    ${PORTK.map(([k, a1, b1]) => `<tr><th>${B(a1, b1)}</th><td class="v">${pe((pd.d || {})[k])}</td><td class="v">${pe((pd.a || {})[k])}</td></tr>`).join('')}</table>
    <h2>5. UKC·조석·조류<i>UKC · Tide · Current</i></h2><table><col><col style="width:14%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:11%"><col style="width:7%"><tr><th>${B('구간', 'From · to')}</th><th>${B('수역', 'Waters')}</th><th>${B('최소 수심', 'Depth m')}</th><th>${B('흘수', 'Draft m')}</th><th>${B('침하', 'Squat m')}</th><th>${B('UKC', 'm')}</th><th>${B('회사 기준', 'Policy')}</th><th>${B('적합', 'OK')}</th></tr>
    ${(h.ukc || []).map(u => `<tr><td>${pe(u.sec)}</td><td class="c">${pe(u.wat)}</td><td class="r">${pe(u.depth)}</td><td class="r">${pe(u.dr)}</td><td class="r">${pe(u.sq)}</td><td class="r${u.ok === 'N' ? ' bad' : ''}">${pe(u.ukc)}</td><td class="c">${pe(u.pol)}</td><td class="c">${u.ok === 'Y' ? '○' : u.ok === 'N' ? '<b class="bad">×</b>' : ''}</td></tr>`).join('') || '<tr><td colspan="8">&nbsp;</td></tr>'}</table>
    ${(h.cur || []).length ? `<h3>${B('조류', 'Tidal current')}</h3><table><tr><th>${B('WP', '')}</th><th>${B('조류 예보지점', 'Station')}</th><th>${B('거리', 'nm')}</th><th>${B('통과 예정', 'Passing LT')}</th><th>${B('유향', 'Set')}</th><th>${B('유속', 'Rate kn')}</th><th>${B('조치', 'Action')}</th></tr>${h.cur.map(c => `<tr><td>${pe(c.wp)}</td><td>${pe(c.st)}</td><td class="r">${pe(c.d)}</td><td class="c">${pe(c.t)}</td><td class="c">${pe(c.dir)}</td><td class="r${parseFloat(c.kn) >= 2 ? ' bad' : ''}">${pe(c.kn)}</td><td>${pe(c.act)}</td></tr>`).join('')}</table>` : ''}
    <div class="nt">조석·조류 상세 계산은 항해계획 계산표(엑셀) 부록 E UKC · F 조석 · G 조류를 사용합니다.<small>Detailed calculation: Annex E UKC · F tide · G current (Excel).</small></div>
    <h2>6. 브리핑<i>Bridge Team Briefing</i></h2><table><col style="width:18%"><col><tr><th>${B('일시 · 장소', 'Date · place')}</th><td>${pe((h.brf || {}).dt)} · ${pe((h.brf || {}).pl || '선교 Bridge')}</td></tr><tr><td colspan="2">${BRF.map(([k, a1]) => `${bx(((h.brf || {}).c || []).includes(k))} ${a1}`).join(' &nbsp; ')}<small>Route · hazards · weather · UKC · watch level · reporting · fuel change-over</small></td></tr></table>
    ${(() => { const L = BSG.filter(k => k === 'bm' || rkOf(h, k) !== '-'), lb = k => k === 'bm' ? SG.bm : rkLbl(rkOf(h, k)); return `<table><tr>${L.map(k => `<th>${B(lb(k)[0], lb(k)[1])}</th>`).join('')}</tr><tr>${L.map(k => `<td class="sg">${sgC(g[k])}</td>`).join('')}</tr></table>`; })()}
    <h2>7. 육상 검토·승인<i>Shore Review and Approval</i></h2><table><col style="width:18%"><col><tr><th>${B('검토 의견', 'Comments')}</th><td class="v" style="height:46px">${pe(h.cmt)}</td></tr></table>
    <table><tr>${['o2', 'ms', 'sp', 'dp'].map(k => `<th>${B(SG[k][0], SG[k][1])}</th>`).join('')}</tr><tr>${['o2', 'ms', 'sp', 'dp'].map(k => `<td class="sg">${sgC(g[k])}</td>`).join('')}</tr></table>
    <div class="nt">매 항차 출항 전 승인. 서명 순서: 2/O → 선장 → 감독 → D.P (D.P는 선장·감독 서명 후 승인)<small>Approval before every departure. Sign order: 2/O → Master → Supt. → D.P</small></div></div>
    <div class="pb"><h2>8. 항해 중 기록<i>During Voyage</i></h2><h3>항행경보<i>Navigational warnings received</i></h3><table><col style="width:7%"><col style="width:14%"><col><col style="width:12%"><col style="width:22%"><col style="width:11%"><tr><th>No.</th><th>${B('일시', 'Time')}</th><th>${B('내용', 'Detail')}</th><th>${B('적용 해도', 'Chart')}</th><th>${B('조치', 'Measure')}</th><th>${B('서명', 'Sign')}</th></tr>
    ${(h.nw || []).map(n => `<tr><td class="c">${pe(n.no)}</td><td class="c">${pe(n.dt)}</td><td class="v">${pe(n.cont)}</td><td class="c">${pe(n.chart)}</td><td class="v">${pe(n.meas)}</td><td class="c">${pe(n.sig)}</td></tr>`).join('') || '<tr><td colspan="6">&nbsp;</td></tr><tr><td colspan="6">&nbsp;</td></tr>'}</table>
    <h3>계획 변경 기록<i>Changes to the plan</i></h3><table><col style="width:14%"><col><col style="width:24%"><col style="width:11%"><col style="width:11%"><tr><th>${B('일시', 'Time')}</th><th>${B('변경 내용', 'Change')}</th><th>${B('사유', 'Reason')}</th><th>${B('육상 보고', 'Reported')}</th><th>${B('선장', 'Master')}</th></tr>
    ${(h.chg || []).map(c => `<tr><td class="c">${pe(c.dt)}</td><td class="v">${pe(c.cont)}</td><td class="v">${pe(c.why)}</td><td class="c">${pe(c.rep)}</td><td class="c">${pe(c.mst)}</td></tr>`).join('') || '<tr><td colspan="5">&nbsp;</td></tr><tr><td colspan="5">&nbsp;</td></tr>'}</table>
    <h2>9. 항차 종료<i>End of Voyage plan vs actual</i></h2><table><col style="width:18%"><col><col><col style="width:18%"><tr><th></th><th>${B('계획', 'Plan')}</th><th>${B('실적', 'Actual')}</th><th>${B('차이', 'Difference')}</th></tr>
    ${ENDK.map(([k, a1, b1]) => { const x = en[k] || {}; return `<tr><th>${B(a1, b1)}</th><td class="c">${pe(x.p)}</td><td class="c">${pe(x.a)}</td><td class="c">${pe(x.d)}</td></tr>`; }).join('')}</table>
    <h2>10. 항해 검토<i>Post-voyage Review (Debrief)</i></h2><table><col style="width:18%"><col>${[['good', '잘된 점', 'Went well'], ['issue', '문제점·아차사고', 'Issues · near-miss'], ['next', '다음 동일 항차 반영', 'For next same voyage']].map(([k, a1, b1]) => `<tr><th>${B(a1, b1)}</th><td class="v" style="height:40px">${pe((h.dbf || {})[k])}</td></tr>`).join('')}</table>
    <table><tr>${['e2', 'em', 'es'].map(k => `<th>${B(SG[k][0], SG[k][1])}</th>`).join('')}</tr><tr>${['e2', 'em', 'es'].map(k => `<td class="sg">${sgC(g[k])}</td>`).join('')}</tr></table></div></body></html>`;
    return s; };

  /* ---- 서버 동기화: 결함 관리대장 동기화에 얹음 (아차사고·사고와 같은 방식) ---- */
  const renum = async () => { const by = {}; Object.values(A).filter(live).forEach(a => { if (a.no) (by[a.ship + '|' + a.no] = by[a.ship + '|' + a.no] || []).push(a); });
    for (const L of Object.values(by)) { if (L.length < 2) continue; L.sort((x, y) => (x.ct || 0) - (y.ct || 0) || String(x.id).localeCompare(String(y.id))); for (const a of L.slice(1)) { a.no = nextNo(a.ship); await IDB.put(a); } } };
  const mergeP = (x, b) => { if (!x) return b; if (UI && UI.merge) { try { return UI.merge(x, b); } catch (e) { } } return (b.upd || 0) >= (x.upd || 0) ? b : x; };
  const EXTN = { kind: o => o && o.kind === 'SEJUL-PSP',
    files(m) { const ship = m && m.role === 'ship' ? m.ship : null; return Object.values(A).filter(a => a.ship && (!ship || a.ship === ship)).map(a => ({ name: `PSP_${a.id}_${DEV}.json`, ship: a.ship, core: a, obj: { kind: 'SEJUL-PSP', v: 1, a } })); },
    async apply(o, m) { const b = o.a; if (!b || !b.id) return 0; if (m && m.role === 'ship' && b.ship !== m.ship) return 0; const x = A[b.id], r = mergeP(x, b); r._rx = 1; if (x && JSON.stringify(x) === JSON.stringify(r)) return 0; A[r.id] = r; await IDB.put(r); SNAP.set(r.id, JSON.stringify(r)); return 1; },
    async after() { await renum(); try { if (typeof P.onSync === 'function') P.onSync(); } catch (e) { } try { P.srvSync(); } catch (e) { } try { P.autoActual(); } catch (e) { } } };

  READY = (async () => { for (let i = 0; i < 100 && !window.SJDEF; i++) await new Promise(r => setTimeout(r, 50)); if (window.SJDEF) { UI = SJDEF.UI; (SJDEF.ext = SJDEF.ext || []).push(EXTN); }
    try { const L = await IDB.all(); A = {}; (L || []).forEach(a => { if (a && a.id) { A[a.id] = a; SNAP.set(a.id, JSON.stringify(a)); } }); } catch (e) { console.warn('psp load', e); }
    try { await renum(); } catch (e) { } setTimeout(() => { try { P.autoActual(); } catch (e) { } }, 4000); setTimeout(() => { try { P.chartsLoad(); } catch (e) { } }, 2500); return true; })();
  /* 진행 중(승인·항해 중) 항해계획을 서버에 알림 → 서버가 항로 위 파고·이탈·ETA 경보 계산 (배별 1건, 바뀐 것만) */
  let srvT = 0;
  P.srvSync = () => { clearTimeout(srvT); srvT = setTimeout(async () => { const CL = window.SJCLOUD; if (!CL || !CL.rpc || !navigator.onLine) return;
      const me = CL.me && CL.me(); if (!me || me.status !== 'approved' || ceo()) return; let H = {}; try { H = JSON.parse(localStorage.getItem('sejul_psp_srv') || '{}'); } catch (e) { }
      const ships = OFF() ? [...new Set(Object.values(A).map(a => a.ship).filter(Boolean))] : [myShip()].filter(Boolean);
      for (const ship of ships) { const a = Object.values(A).filter(x => live(x) && x.ship === ship && x.st !== 'closed' && nTurn(x) === 5).sort((x, y) => (y.ct || 0) - (x.ct || 0))[0];
        const W = a ? ((a.h || {}).wps || []).filter(w => w.lat != null && w.lon != null && isFinite(+w.lat) && isFinite(+w.lon)).map(w => [+(+w.lat).toFixed(4), +(+w.lon).toFixed(4)]) : [];
        const plan = a && W.length > 1 ? { no: a.no || '', w: W.slice(0, 400), sp: +((a.h || {}).dep || {}).spd || +(a.h || {}).spd || 0, eta: a.snap && a.snap.end ? Math.round(a.snap.end * 1000) : 0, from: ((a.h || {}).dep || {}).p || '', to: ((a.h || {}).arr || {}).p || '' } : null;
        const hv = JSON.stringify(plan); if (H[ship] === hv) continue;
        try { await CL.rpc('sj_pos_plan_put', { p_ship: ship, p_plan: plan }, 20e3); H[ship] = hv; } catch (e) { if (/does not exist|Could not find the function/i.test(e.message)) break; } }
      try { localStorage.setItem('sejul_psp_srv', JSON.stringify(H)); } catch (e) { } }, 1500); };
  /* 실측 ATD·ATA 자동 기록: Port-MIS 입출항 신고(서버 sj_pm_evt) → 승인된 항해계획서 「9. 항차 종료」 실적 빈칸만 채움 (30분마다 · 이미 적은 값은 안 건드림) */
  const PAL = { '여천': ['여천', '여수', 'yeosu', 'yeocheon'], '여수': ['여수', 'yeosu'], '광양': ['광양', 'gwangyang'], '울산': ['울산', '온산', 'ulsan', 'onsan'], '대산': ['대산', 'daesan'], '평택': ['평택', '당진', 'pyeongtaek', 'dangjin'],
    '인천': ['인천', 'incheon'], '경인': ['경인', '김포', 'gyeongin'], '부산': ['부산', 'busan', 'pusan'], '목포': ['목포', 'mokpo'], '군산': ['군산', 'gunsan'], '포항': ['포항', 'pohang'], '마산': ['마산', 'masan'], '제주': ['제주', 'jeju'], '보령': ['보령', 'boryeong'] };
  const pMatch = (nm, p) => { p = String(p || '').toLowerCase(); if (!p || !nm) return false; return (PAL[nm] || [String(nm).toLowerCase()]).some(k => p.includes(k)); };
  const pT = s => { const m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]) : null; };   /* 계획서 시각 = 한국 시각(LT)으로 봄 */
  const fT = t => { const d = new Date(t + 9 * 3600e3), z = n => String(n).padStart(2, '0'); return `${d.getUTCFullYear()}-${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`; };
  const dH = (a, b) => { const h = (a - b) / 3600e3; return (h >= 0 ? '+' : '') + h.toFixed(1) + ' h'; };
  let actT = 0;
  P.autoActual = async force => { if (!force && Date.now() - actT < 30 * 60e3) return 0; actT = Date.now(); const CL = window.SJCLOUD; if (ceo()) return 0;
    const L = Object.values(A).filter(a => live(a) && a.st !== 'closed' && (a.sigs || {}).dp && canEdit(a) && !(((a.h || {}).end || {}).ata || {}).a);
    let n = 0; const byShip = {}; for (const a of L) (byShip[a.ship] = byShip[a.ship] || []).push(a);
    for (const ship of Object.keys(byShip)) { let E = null; try { if (CL && CL.rpc && navigator.onLine) E = await CL.rpc('sj_pm_events', { p_ship: ship, p_from: new Date(Date.now() - 40 * 86400e3).toISOString() }, 20e3); } catch (e) { }
      if (!Array.isArray(E) && window.__pmDemo) E = window.__pmDemo[ship] || null; if (!Array.isArray(E) || !E.length) continue;
      for (const a of byShip[ship]) { const h = a.h || {}, en = h.end = Object.assign({}, h.end || {}), etd = pT((h.dep || {}).t), eta = pT((h.arr || {}).t); if (!etd) continue; const msg = [];
        let atd = pT((en.atd || {}).a);
        if (!atd) { const d = E.find(e => e.kind === 'dep' && pMatch(e.port, (h.dep || {}).p) && e.t >= etd - 6 * 3600e3 && e.t <= etd + 72 * 3600e3);
          if (d) { atd = d.t; en.atd = Object.assign({}, en.atd || {}, { p: (en.atd || {}).p || fT(etd), a: fT(d.t), d: dH(d.t, etd), src: 'Port-MIS' }); msg.push('ATD ' + fT(d.t)); } }
        if (atd) { const r = E.find(e => e.kind === 'arr' && pMatch(e.port, (h.arr || {}).p) && e.t > atd);
          if (r) { en.ata = Object.assign({}, en.ata || {}, { p: (en.ata || {}).p || (eta ? fT(eta) : ''), a: fT(r.t), d: eta ? dH(r.t, eta) : '', src: 'Port-MIS' }); msg.push('ATA ' + fT(r.t) + (r.berth ? ' · ' + r.berth : ''));
            const sg = h.end && ((h.end.sog || {}).a); if (!sg && h.arr && +h.arr.dist > 0) { const hh = (r.t - atd) / 3600e3; if (hh > 0.5) en.sog = Object.assign({}, en.sog || {}, { p: (en.sog || {}).p || (h.arr.spd || ''), a: (h.arr.dist / hh).toFixed(1) }); } } }
        if (msg.length) { a.h = Object.assign({}, h, { end: en }); ev(a, 'auto', 'Port-MIS 실측 ' + msg.join(' · ')); await P.put(a); n++; } } }
    if (n) { toast(T(`Port-MIS 입출항 신고로 실측 ATD·ATA ${n}건을 채웠습니다`, `Filled actual ATD/ATA from Port-MIS (${n})`)); try { if (typeof P.onSync === 'function') P.onSync(); } catch (e) { } } return n; };
  /* 해도 카탈로그 — 서버에서 한 번 받으면 이 기기에 계속 보관 (지우지 않음 · 오프라인에서도 사용). 7일에 한 번만 서버와 비교해 바뀐 게 있을 때만 새로 저장 */
  const KVTS = [[/울산|온산|미포|ulsan|onsan/i, '울산 VTS Ulsan VTS', '14'], [/부산\s*신항|busan\s*new|new\s*port|진해\s*신항/i, '부산신항 VTS Busan New Port VTS', '10'], [/부산|감천|다대포|busan|gamcheon/i, '부산 VTS Busan VTS', '12 · 09 (섹터별 by sector)'],
    [/마산|진해|안정|masan|jinhae/i, '마산 VTS Masan VTS', '14'], [/옥포|okpo/i, '옥포 VTS Okpo VTS', '67'], [/광양|gwangyang/i, '여수 VTS Yeosu VTS (광양항 Gwangyang)', '67'], [/여수|yeosu/i, '여수 VTS Yeosu VTS', '12'], [/완도|wando/i, '완도 VTS Wando VTS', '10'],
    [/목포|mokpo/i, '목포 VTS Mokpo VTS', '14', '12'], [/군산|장항|gunsan|janghang/i, '군산 VTS Gunsan VTS', '12', '12'], [/대산|daesan/i, '대산 VTS Daesan VTS', '12'], [/보령|boryeong/i, '보령 VTS Boryeong VTS', '69'], [/평택|당진|pyeongtaek|dangjin/i, '평택 VTS Pyeongtaek VTS', '10', '77'],
    [/경인|아라|gyeongin/i, '경인 VTS Gyeongin VTS', '09'], [/인천|incheon/i, '인천 VTS Incheon VTS', '14 · 68'], [/동해|묵호|donghae|mukho/i, '동해 VTS Donghae VTS', '12'], [/호산|hosan/i, '호산 VTS Hosan VTS', '14'], [/속초|sokcho/i, '속초 VTS Sokcho VTS', '14'],
    [/포항|pohang/i, '포항 VTS Pohang VTS', '12 · 10'], [/서귀포|seogwipo/i, '서귀포 VTS Seogwipo VTS', '14'], [/제주|애월|jeju|aewol/i, '제주 VTS Jeju VTS', '12 (입출항 port) · 09 (북부 통과 transit)']];
  /* 외국 — 각국 관제기관 공식 안내서 기준 (2026-12 확인): 일본 해상보안청 MARTIS 이용자 매뉴얼, 중국 해사국 VTS 이용자 안내서, 홍콩 해사처, 싱가포르 MPA STRAITREP. 일본 MARTIS는 해상교통센터(교통정보) — 항내 입출항 절차는 대리점에 확인 */
  const MJ = '16 · 13 (호출 call) / 14 · 66 (통화 working)';
  const FVTS = [[/tokyo|yokohama|kawasaki|chiba|keihin|kisarazu|yokosuka|도쿄|요코하마|가와사키|지바|게이힌/i, 'Tokyo MARTIS (도쿄만 해상교통센터)', '16 · 13 (호출 call) / 12 · 13 · 14 · 66 · 69 (통화 working)'],
    [/nagoya|yokkaichi|kinuura|나고야|욧카이치/i, 'Ise-Wan MARTIS (이세만 해상교통센터)', MJ], [/osaka|kobe|sakai(?!de)|senboku|amagasaki|nishinomiya|hanshin|오사카|고베|사카이|한신/i, 'Osaka MARTIS (오사카만 해상교통센터)', MJ],
    [/mizushima|sakaide|marugame|\buno\b|미즈시마|사카이데/i, 'Bisan MARTIS (비산세토 해상교통센터)', MJ], [/imabari|이마바리/i, 'Kurushima MARTIS (구루시마 해상교통센터)', MJ],
    [/moji|shimonoseki|kitakyushu|wakamatsu|kanmon|모지|시모노세키|기타큐슈|간몬/i, 'Kanmon MARTIS (간몬 해상교통센터)', '16 · 13 (호출 call) / 14 · 66 (통화 working)'],
    [/dalian|다롄|대련/i, 'Dalian VTS', '06 (다롄만 Dalian Wan) · 10 (라오톄산 Laotieshan)', '12'], [/tianjin|톈진|천진/i, 'Tianjin VTS', '09 · 65'], [/qingdao|칭다오|청도/i, 'Qingdao VTS', '08', '09'], [/yingkou|잉커우|영구/i, 'Yingkou VTS', '69'],
    [/yangshan|lingang|jinshan|양산|린강/i, 'Yangshan VTS', '13 (양산 Yangshan) · 14 (진산·린강 Jinshan · Lingang)', '63'], [/shanghai|wusong|waigaoqiao|baoshan|상하이|상해/i, 'Wusong VTS (Shanghai)', '08 (장강구 Changjiangkou) · 09 (심수로 Deepwater Ch.) · 71 (우쑹커우 Wusongkou) · 11 (황푸강 Huangpu R.)', '69'],
    [/ningbo|beilun|zhenhai|닝보|영파/i, 'Ningbo VTS', '06 (1구역 Zone 1) · 08 (2구역 Zone 2)'], [/zhoushan|저우산|주산/i, 'Zhoushan VTS', '11 · 12'], [/xiamen|샤먼|하문/i, 'Xiamen VTS', '67 (외항 outer) · 08 (내항 inner)', '06'],
    [/shenzhen|shekou|chiwan|yantian|da\s*chan|선전|심천|서커우|옌톈/i, 'Shenzhen VTS (Shenzhen VTC)', '74 (동부 Eastern) · 69 (서부 Western, 화물선 cargo)'], [/guangzhou|nansha|huangpu|광저우|광주|난사/i, 'Guangzhou VTS', '08 (후먼교 안 inside Humen Br.) · 09 (밖 outside)'],
    [/hong\s*kong|홍콩/i, 'Hong Kong VTC (Mardep)', '12 (동부 East) · 02 (항내 동 Harbour E) · 14 (항내 Harbour) · 67 (서부 West) · 63 (란터우 남 Lantau S)'],
    [/singapore|jurong|pasir\s*panjang|sembawang|싱가포르/i, 'Singapore VTIS', '73 (Sector 7) · 14 (Sector 8) · 10 (Sector 9) / 항내 이동 in port: Keppel 05 · Pasir Panjang 18 · Jurong 22 · Sembawang 21'],
    [/klang|westport|northport|클랑/i, 'Klang VTS (STRAITREP)', '66 (Sector 1) · 88 (Sector 2·5) · 84 (Sector 3) · 61 (Sector 4)'], [/pasir\s*gudang|tanjung\s*pelepas|johor|조호르/i, 'Johor VTS (STRAITREP)', '88 (Sector 6)']];
  const VTS = p => { const t = String(p || ''); if (!t) return null; const fo = /\((JP|CN|TW|HK|VN|PH|TH|MY|SG|ID|RU)\b/i.test(t), x = (!fo && KVTS.find(r => r[0].test(t))) || FVTS.find(r => r[0].test(t)); return x ? [null, x[1], x[2], x[3], FVTS.includes(x)] : null; };
  /* 관제(VTS) 구역 — 「선박교통관제에 관한 규정」 별표 관제구역 좌표(해안선 쪽 점은 줄임) + 해양경찰청 관제 채널 (2026-12 확인). 일본 MARTIS는 대략 범위 [4]=1 */
  const ZV = [["경인연안 VTS Gyeongin Coastal VTS","71",[[37.95,124.7333],[37.8417,124.73],[37.7583,124.6833],[37.7217,124.4833],[37.4,124.6167],[37.0667,125.875],[37.1917,125.9083],[37.2917,126.075],[37.3408,126.3567],[37.4167,126.0],[37.6417,125.725],[37.6417,125.6833],[37.4333,125.6833],[37.4333,125.1167],[37.7833,124.7667],[37.95,124.7667]]],["태안연안 VTS Taean Coastal VTS","09",[[37.0033,126.0733],[36.8631,126.0733],[36.8631,126.1175],[36.8458,126.15],[36.6667,126.0333],[36.3333,126.3417],[36.3333,125.95],[36.5667,125.7444],[36.8,125.7444],[37.0,125.875]]],["여수연안 VTS Yeosu Coastal VTS","71",[[34.4083,128.0],[34.2,128.0],[34.0667,127.5833],[33.9,127.5833],[33.9,127.0],[34.2167,127.0],[34.3,127.1333],[34.3806,127.2708],[34.4111,127.5],[34.4083,127.8042]]],["통영연안 VTS Tongyeong Coastal VTS","69",[[34.75,128.1667],[34.75,128.3794],[34.7372,128.3742],[34.7239,128.4017],[34.7,128.4361],[34.6944,128.4694],[34.7225,128.4811],[34.7236,128.5453],[34.6989,128.5278],[34.6775,128.5722],[34.6775,128.6278],[34.75,128.7167],[34.75,128.7833],[34.3833,128.7833],[34.3833,128.0],[34.7014,128.0],[34.6736,128.0575],[34.6892,128.0758],[34.7119,128.0631],[34.7264,128.0553],[34.75,128.0744],[34.75,128.0983]]],["군산 VTS Gunsan VTS","12",[[36.0039,126.5167],[36.1,126.4242],[36.1,126.3125],[35.8583,126.3125],[35.8583,126.5],[35.9708,126.5214],[35.9775,126.6169],[35.9856,126.7283],[36.0003,126.7267],[36.0086,126.6833]]],["군산연안 VTS Gunsan Coastal VTS","71",[[36.15,125.7667],[36.4597,125.8389],[36.3333,125.95],[36.1,125.9417],[36.1,126.0167],[36.15,126.0167],[36.15,126.1975],[36.1,126.2833],[36.1,126.3125],[35.8533,126.3125],[35.8233,126.3689],[35.5967,126.225],[35.4333,126.0192],[35.4333,125.5333]]],["목포 VTS Mokpo VTS","14",[[34.8142,126.37],[34.8475,126.2183],[34.8383,126.1717],[34.7292,126.19],[34.6244,126.2189],[34.49,126.1103],[34.4578,126.0422],[34.4172,126.0794],[34.4897,126.1683],[34.5892,126.2403],[34.6758,126.25],[34.7567,126.2858],[34.7144,126.3786],[34.7844,126.4497],[34.8,126.4414]]],["진도 VTS Jindo VTS","67",[[34.6633,125.9383],[34.6633,125.5333],[34.52,125.5333],[34.2458,125.5697],[34.1344,125.585],[34.0631,125.7183],[33.86,125.9533],[33.925,126.2567],[34.0631,126.2567],[34.0633,126.35],[34.35,126.4717],[34.4558,126.4133],[34.5325,126.3867],[34.5817,126.2967],[34.5125,126.3772],[34.4117,126.3742],[34.3494,126.3742],[34.3483,126.1883],[34.3567,126.1233],[34.44,126.0633],[34.4633,126.035],[34.5792,125.9683]]],["신안 VTS Shinan VTS","13",[[34.6633,125.5333],[35.4333,125.5333],[35.4333,126.0192],[35.3375,125.985],[35.0944,126.0097],[34.9667,126.0097],[34.7417,125.8639],[34.6633,125.9167]]],["제주 VTS Jeju VTS (추자도)","09",[[33.86,125.9533],[33.925,126.2567],[33.8667,126.2983],[33.8667,126.3567],[33.9833,126.45],[33.9833,127.0],[33.6667,127.0],[33.6667,126.0833]]],["제주 VTS Jeju VTS","12",[[33.6667,126.0833],[33.6667,127.0],[33.565,127.2092],[33.4575,127.2092],[33.4575,126.9489],[33.5283,126.9083],[33.5767,126.7872],[33.51,126.465],[33.4669,126.2608],[33.4231,126.2228],[33.3333,126.0917],[33.25,126.1808],[33.25,125.9503],[33.3333,125.91],[33.59,126.0833]]],["서귀포 VTS Seogwipo VTS","14",[[33.25,125.9503],[33.25,126.1808],[33.2072,126.2567],[33.2319,126.3158],[33.2319,126.5656],[33.2661,126.6589],[33.3075,126.8411],[33.4575,126.9489],[33.4575,127.2092],[33.185,127.0233],[33.1183,126.895],[33.0178,126.4767],[33.0178,126.0617]]],["부산 VTS Busan VTS","12 · 09 (섹터별 by sector)",[[35.1297,129.2911],[35.1931,129.2325],[35.1514,129.1958],[35.1369,129.1208],[35.1008,129.1106],[35.1289,129.0647],[35.0969,129.0442],[35.0836,129.005],[35.0831,128.9931],[35.0325,128.9658],[34.9794,128.9894],[34.8417,129.0417],[34.9333,129.25],[35.0833,129.3333]]],["부산신항 VTS Busan New Port VTS","10",[[35.0322,128.9658],[35.0108,128.8411],[34.9886,128.8283],[35.0533,128.7908],[35.0828,128.7725],[35.06,128.7625],[34.9742,128.7561],[34.9167,128.8333],[34.75,128.8333],[34.8417,129.0417],[34.9794,128.9894]]],["울산 VTS Ulsan VTS","14",[[35.5644,129.4578],[35.4911,129.4464],[35.4717,129.4094],[35.5256,129.3889],[35.5008,129.3703],[35.4542,129.3686],[35.4481,129.3497],[35.4019,129.3625],[35.3569,129.3633],[35.3294,129.3117],[35.2567,129.5203],[35.3528,129.6056],[35.5464,129.6344],[35.5667,129.4733]]],["포항 VTS Pohang VTS","12 · 10",[[36.6217,129.4233],[36.6217,129.7067],[36.3197,129.7311],[35.8922,129.7311],[35.65,129.6747],[35.65,129.4717],[35.865,129.545],[35.9283,129.545],[36.0125,129.5875],[36.0903,129.5578],[35.9958,129.4458],[36.05,129.3761],[36.1122,129.4306],[36.22,129.3933],[36.4067,129.44],[36.5572,129.4503]]],["여수 VTS Yeosu VTS","12",[[34.4083,127.8417],[34.5,127.8417],[34.5833,127.8167],[34.6783,127.8167],[34.7194,127.7861],[34.7475,127.7481],[34.8072,127.7717],[34.8072,127.8233],[34.725,127.8583],[34.7,128.0],[34.4083,128.0]]],["여수 VTS Yeosu VTS (광양항 Gwangyang)","67",[[34.8072,127.7717],[34.8633,127.7625],[34.8644,127.695],[34.8369,127.6703],[34.9183,127.5889],[34.9247,127.6033],[34.885,127.6411],[34.9294,127.6994],[34.9019,127.7619],[34.9456,127.765],[34.9481,127.8289],[34.9139,127.8131],[34.8481,127.8061],[34.8072,127.8233]]],["옥포 VTS Okpo VTS","67",[[34.9625,128.7178],[34.9742,128.7561],[34.9167,128.8333],[34.75,128.8333],[34.7867,128.74]]],["대산 VTS Daesan VTS","12",[[36.8458,126.1492],[36.8631,126.1175],[36.9589,126.1681],[37.0589,126.3114],[37.0992,126.3931],[37.1275,126.4447],[37.0875,126.4881],[37.0781,126.5253],[37.0522,126.5253]]],["평택 VTS Pyeongtaek VTS","10",[[37.1958,126.5361],[37.21,126.4467],[37.1667,126.415],[37.1767,126.39],[37.0567,126.2733],[37.0428,126.2883],[37.0992,126.3931],[37.1275,126.4447],[37.0875,126.4881],[37.0522,126.5253],[37.0358,126.5628],[36.9992,126.6883],[36.9414,126.8317],[36.9914,126.8236],[37.1172,126.6744]]],["인천 VTS Incheon VTS","14 · 68",[[37.0833,126.07],[37.1933,126.1833],[37.2947,126.0931],[37.3408,126.3567],[37.3617,126.44],[37.4239,126.5494],[37.5097,126.5956],[37.2878,126.5342],[37.2267,126.5036],[37.21,126.4467],[37.1767,126.39],[37.0567,126.2733],[37.1117,126.2083],[37.0033,126.0733]]],["동해 VTS Donghae VTS","12 · 14 (속초·호산 구역 Sokcho/Hosan)",[[38.0486,128.7158],[38.0486,129.0139],[37.8386,129.1761],[37.6653,129.3089],[37.3803,129.5256],[37.2989,129.5872],[37.0661,129.6714],[36.9672,129.6792],[36.9672,129.4308],[37.1186,129.3797],[37.2819,129.3325],[37.4339,129.1922],[37.5786,129.1203],[37.7733,128.9547],[37.9058,128.8308]]],["Tokyo MARTIS 도쿄만","16 · 13 (호출) / 14 · 66",[[34.95,139.55],[35.7,139.55],[35.7,140.1],[34.95,140.1]],1],["Ise-Wan MARTIS 이세만","16 · 13 (호출) / 14 · 66",[[34.45,136.55],[35.1,136.55],[35.1,137.1],[34.45,137.1]],1],["Osaka MARTIS 오사카만","16 · 13 (호출) / 14 · 66",[[34.1,134.85],[34.75,134.85],[34.75,135.5],[34.1,135.5]],1],["Bisan MARTIS 비산세토","16 · 13 (호출) / 14 · 66",[[34.25,133.5],[34.5,133.5],[34.5,134.0],[34.25,134.0]],1],["Kurushima MARTIS 구루시마","16 · 13 (호출) / 14 · 66",[[34.02,132.88],[34.2,132.88],[34.2,133.12],[34.02,133.12]],1],["Kanmon MARTIS 간몬","16 · 13 (호출) / 14 · 66",[[33.85,130.75],[34.05,130.75],[34.05,131.1],[33.85,131.1]],1]];
  const ECDIS = { has: sh => U.ecdis ? U.ecdis(sh) : ['KTS GREEN', 'SUNNY QUEEN'].includes(sh) };   /* ECDIS 탑재선 — 항해계획서 WP표에 전자해도 셀 번호 */
  P.isEcd = sh => ECDIS.has(sh);
  /* WP 좌표 지문 — 항로 라이브러리 원본과 같은지 비교 */
  P.wpHash = h => JSON.stringify((h.wps || []).map(p => String(p.pos || '').replace(/\s/g, '')));
  /* 위치 글자(35°24.26'N 129°25.25'E) → 위도·경도 — 계획서에서 고친 위치를 RTZ에 반영 */
  P.parsePos = t => { const m = String(t || '').match(/(\d+)\s*°\s*([\d.]+)\s*'?\s*([NS])\s*,?\s*(\d+)\s*°\s*([\d.]+)\s*'?\s*([EW])/i); if (!m) return null;
    const la = (+m[1] + +m[2] / 60) * (/s/i.test(m[3]) ? -1 : 1), lo = (+m[4] + +m[5] / 60) * (/w/i.test(m[6]) ? -1 : 1); return isFinite(la) && isFinite(lo) ? [la, lo] : null; };
  P.RTST = { local: ['이 기기', 'Local'], dr: ['초안', 'Draft'], ms: ['선장 확인', 'Master checked'], ok: ['회사 승인', 'Company approved'] };
  /* RTZ 1.0 (IEC 61174) — ECDIS 항로 파일 */
  P.rtz = a => { const h = a.h || {}, x = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const nm = (h.rt && h.rt.nm) || `${h.dep.p || ''} - ${h.arr.p || ''}`.trim();
    const W = (h.wps || []).map(w => { const q = P.parsePos(w.pos); return q ? Object.assign({}, w, { lat: q[0], lon: q[1] }) : w; }).filter(w => w.lat !== '' && w.lat != null && isFinite(+w.lat) && isFinite(+w.lon));
    return `<?xml version="1.0" encoding="UTF-8"?>\n<route xmlns="http://www.cirm.org/RTZ/1/0" version="1.0">\n  <routeInfo routeName="${x(nm)}" vesselName="${x(a.ship)}" routeAuthor="SEJUL ${x(P.no ? P.no(a) : '')}"/>\n  <waypoints>\n    <defaultWaypoint radius="0.30"><leg portsideXTD="0.10" starboardXTD="0.10" geometryType="Loxodrome"/></defaultWaypoint>\n`
      + W.map((w, i) => `    <waypoint id="${i + 1}" name="${x(w.name || 'WP' + i)}"><position lat="${(+w.lat).toFixed(6)}" lon="${(+w.lon).toFixed(6)}"/>${i ? `<leg geometryType="Loxodrome"${isFinite(parseFloat(h.spd)) ? ` speedMax="${parseFloat(h.spd)}"` : ''}/>` : ''}</waypoint>`).join('\n')
      + `\n  </waypoints>\n</route>\n`; };
  let CHS = null; P.charts = () => { if (CHS) return CHS; try { const o = JSON.parse(localStorage.getItem('sejul_charts') || 'null'); CHS = o && Array.isArray(o.L) ? o.L : []; } catch (e) { CHS = []; } return CHS; };
  P.chartsLoad = async force => { let o = null; try { o = JSON.parse(localStorage.getItem('sejul_charts') || 'null'); } catch (e) { } if (!force && o && Date.now() - (o.at || 0) < 7 * 86400e3 && (o.L || []).length) return; const CL = window.SJCLOUD; if (!CL || !CL.rpc || !navigator.onLine) return;
    try { const L = await CL.rpc('sj_charts', {}, 30e3); if (Array.isArray(L) && L.length) { const same = o && JSON.stringify(o.L) === JSON.stringify(L); if (!same) CHS = L; localStorage.setItem('sejul_charts', JSON.stringify({ at: Date.now(), L: same ? o.L : L })); } } catch (e) { } };
  P.UI = () => UI; P.ev = ev; P.kpAt = kpAt; P.myNm = myNm; P.OFF = OFF; P.myShip = myShip; P.ceo = ceo; P.isAdm = isAdm; P.PHN = PHN; P.td = td; P.T = T; P.toast = toast;
})();
