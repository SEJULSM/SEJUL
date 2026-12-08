/* =====================================================================
   결함 관리대장 (v95) — 결함 자료는 관리대장이 직접 저장·동기화
   · 저장: 이 기기 IndexedDB 'sejul_def' (d = 결함, eq = 선박별 장비 목록 — 계획정비가 읽기용으로 넣어 줌)
   · 사진: 'sejul_pmsph' (계획정비와 같은 사진 저장소) · 서버 파일 DEFP_<사진>_<기기>
   · 서버: 도구 'def' · 결함 하나 = 파일 하나 (DEF_<결함>_<기기>.json) · 합치기 = 최신 저장 우선 + 사진·서명·기록은 합침
   · 절차서 GEN-P-01 2.8 — v101: 2026.12 결함 보고서 서식 (① 본선 보고 ② 회사 확인·외부 보고 ③ 조치 결과 ④ 종결 ⑤ 유효성 검증)
   · 번호: 선박명-DEF-연도-순번 (no = 'DEF-2026-001') · 사고 연계 = 사고 관리대장(acc.js)과 서로 번호·id를 가짐 (d.accId)
   ===================================================================== */
(function () {
  'use strict';
  if (window.SJDEF) return;
  const C = window.SJAPP || { get: () => null, set: () => { } }, U = window.SJUI || {}, T = (k, e) => (U.T ? U.T(k, e) : k);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0'), td = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nowStr = () => { const d = new Date(); return `${td(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const toast = m => { try { if (typeof window.toast === 'function') return window.toast(m); if (U.toast) return U.toast(m, 2600); } catch (e) { } };
  const OFF = () => (U.role ? U.role() : (C.get('role') || '')) !== 'ship';
  const myShip = () => String(C.get('vessel') || '').trim();
  const readonly = () => { try { return !!(U.perm && U.perm() === 'ceo'); } catch (e) { return false; } };
  const DEV = (() => { let k = null; try { k = localStorage.getItem('sejul_def_dev'); if (!k) { k = Math.random().toString(36).slice(2, 10); localStorage.setItem('sejul_def_dev', k); } } catch (e) { k = 'x' + Date.now().toString(36); } return k; })();
  let MODE = 'admin', CUR = null;
  const DBX = d => ({ ship: { name: (d && d.ship) || '' } });
  const fullNo = (db, d) => { const sh = (db && db.ship && db.ship.name) || (d && d.ship) || '', n = (d && d.no) || ''; return /^DEF-/.test(n) ? `${sh}-${n}` : `${sh} ${n}`.trim(); };
  const persist = () => { if (CUR) DEF.put(CUR); };
  const render = () => { try { if (typeof window.render === 'function') window.render(); } catch (e) { } };
  /* ---- 저장소 ---- */
  const IDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_def', 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('d')) d.createObjectStore('d', { keyPath: 'id' }); if (!d.objectStoreNames.contains('eq')) d.createObjectStore('eq', { keyPath: 'ship' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = async (st, m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(st, m), s = t.objectStore(st); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
    return { all: st => tx(st, 'readonly', s => s.getAll()), get: (st, k) => tx(st, 'readonly', s => s.get(k)), put: (st, v) => tx(st, 'readwrite', s => s.put(v)) }; })();
  /* v100.68: 변경 이력 — 저장소에 들어간 마지막 모습(스냅숏)과 비교해서 이 기기에서 고친 것만 남김 */
  const SNAP = new Map(); { const p0 = IDB.put; IDB.put = (st, v) => { try { if (st === 'd' && v && v.id) SNAP.set(v.id, JSON.stringify(v)); } catch (e) { } return p0(st, v); }; }
  const DLBL = { title: '결함 기기명 (위치)', desc: '결함 내용', found: '발견일', by: '발견자', cat: '결함 분류', eqN: '장비', ship: '선박', no: '결함 번호', st: '상태', sev: '분류', criM: '중요 설비 (수동)', src: '결함 출처', fph: '조치 사진', rph: '발견 사진', dph: '확인 사진', 'fl.cause': '결함 원인', 'fl.done': '본선 조치 완료 보고', 'fl.back': '되돌림', del: '삭제', accId: '사고 연계', 'eff.tg': '검증 예정일', 'eff.tg2': '검증 예정일 (까지)', 'eff.t': '검증 내용', 'eff.r': '검증 결과', 'eff.d': '검증일',
    'steps.0.f.src': '결함 출처', 'steps.0.f.srcO': '결함 출처 (기타)', 'steps.0.f.inc': '사고 연계', 'steps.0.f.incNo': '사고 보고서 No.', 'steps.1.d': '보고일', 'steps.1.t': '결함 내용', 'steps.1.f.mitig': '임시 경감조치', 'steps.1.f.impact': '안전운항 영향', 'steps.2.t': '지시사항', 'steps.2.f.ack': '확인일', 'steps.2.f.target': '조치 기한', 'steps.2.f.tgX': '조치 기한 (연장)', 'steps.2.f.method': '수리 방법', 'steps.2.f.rrNo': '수리 신청·결과 보고서 No.', 'steps.3.f.cls': '선급 보고', 'steps.3.f.flg': '기국 보고', 'steps.3.f.clsD': '선급 보고일', 'steps.3.f.flgD': '기국 보고일', 'steps.4.t': '조치 내용', 'steps.4.d': '조치 완료일', 'steps.5.f.pa': '예방조치', 'steps.5.f.cc': '결함 원인', 'steps.5.f.ccO': '결함 원인 (기타)', 'steps.6.d': '종결일', 'steps.6.f.sim': '동종 결함',
    'sigs.ce1': '책임 부서장 서명', 'sigs.master1': '선장 서명', 'sigs.tst': '공무 감독 서명', 'sigs.ce': '조치 완료자 서명', 'sigs.master': '선장 서명 (완료)', 'sigs.tstl': '공무팀장 서명', 'sigs.dpa': 'D.P 서명', 'sigs.dpa6': 'D.P 확인', 'sigs.ver': '검증자 서명' };
  const dLabel = p => DLBL[p] || (p.startsWith('steps.') ? `${['', '① 본선 보고', '① 본선 보고', '② 회사 확인', '② 회사 확인', '③ 조치 결과', '③ 조치 결과', '④ 종결'][+p.split('.')[1] + 1] || '단계'} · ${p.split('.').slice(2).join('.')}` : p);
  const dLog = d => { try { const U2 = window.SJUI; if (!U2 || !U2.LG || !d || !d.id) return; const s0 = SNAP.get(d.id); let o = null; if (s0) { try { o = JSON.parse(s0); } catch (e) { return; } }
    U2.LG.diff(d, o, { dev: DEV, label: dLabel, created: T('결함 등록', 'Defect registered'), createdVal: (d.no || '') + ' ' + (d.title || ''), photo: p => /^(fph|rph|dph)$/.test(p), skip: p => /^(fl\.ev|steps\.\d+\.(at|by)|vref|vdone|vver|renum|dno|vauto|_rx)/.test(p), signedAt: (p, od) => { const g = od.sigs || {}, n = +((p.match(/^steps\.(\d)/) || [])[1] || 0); return n && n <= 2 && (g.ce1 || g.master1) ? 1 : n >= 4 && (g.ce || g.master) ? 1 : (p === 'title' || p === 'desc' || p === 'found') && (g.ce1 || g.master1) ? 1 : 0; } }); } catch (e) { console.warn('def lg', e); } };
  const PDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_pmsph', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = async (m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('p', m), s = t.objectStore('p'); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
    return { get: id => tx('readonly', s => s.get(id)), put: v => tx('readwrite', s => s.put(v)) }; })();
  const PK = 'sejul_def_phpend', pend = () => { try { return JSON.parse(localStorage.getItem(PK) || '[]'); } catch (e) { return []; } }, pendSet = a => { try { localStorage.setItem(PK, JSON.stringify(a)); } catch (e) { } };
  const PHM = new Map();
  const phPut = async (data, ship) => { const id = 'PP' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), o = { id, ship, data, at: Date.now() }; await PDB.put(o); PHM.set(id, o); pendSet([...pend(), id]); return id; };
  const phGet = async id => { const m = PHM.get(id); if (m) return m.data; try { const o = await PDB.get(id); return o ? o.data : null; } catch (e) { return null; } };
  let D = {}, EQC = {}, READY = null;
  const EQL = ship => (EQC[ship] && EQC[ship].list) || [];
  const live = d => d && !d.del;
  const nextNo = ship => { const y = td().slice(0, 4), re = new RegExp('^DEF-' + y + '-(\\d+)$'); let mx = 0; Object.values(D).forEach(d => { if (d.ship !== ship || !d.no || d.del) return; const m = re.exec(d.no);   /* v97.14: 지운 결함 번호는 다시 씀 */ if (m) mx = Math.max(mx, +m[1]); }); return `DEF-${y}-${String(mx + 1).padStart(3, '0')}`; };
  const dirty = () => { try { if (window.SJCLOUD && SJCLOUD.A && SJCLOUD.A.tool === 'def' && SJCLOUD.onSave) SJCLOUD.onSave(3000); else localStorage.setItem('sejul_cloud_def_dirty', String(Date.now())); } catch (e) { } };
  const uni = (a, b) => [...new Set([...(a || []), ...(b || [])])];
  const mergeDef = (a, b) => { if (!a) return b; if (!b) return a; const nw = (b.upd || 0) > (a.upd || 0) ? b : a, od = nw === b ? a : b, r = JSON.parse(JSON.stringify(nw)), gone = new Set(uni(a.phx, b.phx));
    if (gone.size) r.phx = [...gone]; ['fph', 'rph', 'dph'].forEach(k => { const L = uni(nw[k], od[k]).filter(x => !gone.has(x)); if (L.length || r[k]) r[k] = L; });
    r.sigs = Object.assign({}, od.sigs || {}, nw.sigs || {}); const seen = {}; const ev = [...(((od.fl || {}).ev) || []), ...(((nw.fl || {}).ev) || [])].filter(x => { const k = x.k + '|' + x.at; if (seen[k]) return false; seen[k] = 1; return true; }).sort((x, y) => x.at - y.at).slice(-20);
    if (ev.length) r.fl = Object.assign({}, r.fl || {}, { ev }); { const dl = Math.max(+a.del || 0, +b.del || 0), rv = Math.max(+a.rev || 0, +b.rev || 0); if (dl && dl > rv) r.del = dl; else r.del = 0; if (rv) r.rev = rv; }   /* v97.16: 되살림(rev)이 삭제보다 나중이면 살림 */ const ct = Math.min(a.ct || Infinity, b.ct || Infinity); if (isFinite(ct)) r.ct = ct; if (a._rx || b._rx) r._rx = 1; if (a.lg || b.lg) r.lg = Object.assign({}, od.lg || {}, nw.lg || {}); return r; };   /* v100.68: 변경 이력은 양쪽 합침 */
  /* 번호가 겹치면 (선박·사무실이 따로 등록) 먼저 만든 쪽은 그대로, 나중 것에 새 번호 — 모든 기기가 같은 답 */
  const renum = async () => { const by = {}; Object.values(D).filter(live).forEach(d => { if (d.no) (by[d.ship + '|' + d.no] = by[d.ship + '|' + d.no] || []).push(d); }); let n = 0;
    for (const L of Object.values(by)) { if (L.length < 2) continue; L.sort((a, b) => (a.ct || 0) - (b.ct || 0) || String(a.id).localeCompare(String(b.id))); for (const d of L.slice(1)) { const o = d.no; d.no = nextNo(d.ship); (d.renum = d.renum || []).push([o, d.no, td()]); await IDB.put('d', d); n++; } }
    return n; };

  /* ---- 사진 (계획정비와 같은 방식) ---- */
    const shrink = file => new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1120 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.58)); }; im.onerror = () => res(null); im.src = URL.createObjectURL(file); });
    const pick = cam => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.setAttribute('capture', 'environment'); else i.multiple = true; i.style.cssText = 'position:fixed;left:-999px;width:1px;height:1px;opacity:0'; document.body.appendChild(i); const fin = o => { try { i.remove(); } catch (e) { } res(o); }; i.addEventListener('cancel', () => fin([])); i.onchange = async () => { const out = []; for (const f of i.files || []) { const d = await shrink(f); if (d) out.push(d); } fin(out); }; i.click(); });
    const view = async id => { const src = await phGet(id); const v = document.createElement('div'); v.className = 'sjph-v'; v.innerHTML = src ? `<img src="${src}" alt="">` : `<p>${T('사진을 아직 받지 못했습니다 — 동기화 후 다시', 'Photo not downloaded yet')}</p>`; v.onclick = () => v.remove(); document.body.appendChild(v); };
    const phHTML = (L, can) => `<div class="sjph-r">${can ? `<button type="button" class="btn sm" data-sjph="cam">📷 ${T('촬영', 'Camera')}</button><button type="button" class="btn sm" data-sjph="alb">🖼 ${T('앨범', 'Album')}</button>` : ''}</div><div class="sjph-t">${L.length ? L.map(id => `<span class="sjph-i"><img data-sjpi="${id}" alt=""><b>${can ? `<i data-sjpx="${id}">✕</i>` : ''}</b></span>`).join('') : `<small class="muted">${T('사진 없음', 'No photos')}</small>`}</div>`;
    const phFill = async box => { for (const im of box.querySelectorAll('img[data-sjpi]')) { const s = await phGet(im.dataset.sjpi); if (s) im.src = s; } };
    const phBind = (box, db, d, can, after) => { phFill(box); box.onclick = async e => { const b = e.target.closest('[data-sjph]'); if (b) { const L = await pick(b.dataset.sjph === 'cam'); if (!L.length) return; const ids = []; for (const x of L) ids.push(await phPut(x, db.ship.name)); d.rph = [...(d.rph || []), ...ids]; d.upd = Date.now(); persist(); after(); return; }
        const x = e.target.closest('[data-sjpx]'); if (x) { e.stopPropagation(); if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; d.rph = (d.rph || []).filter(i => i !== x.dataset.sjpx); d.phx = [...new Set([...(d.phx || []), x.dataset.sjpx])]; d.upd = Date.now(); persist(); after(); return; }
        const im = e.target.closest('img[data-sjpi]'); if (im) view(im.dataset.sjpi); }; };

  /* ---- 결함 등록 서식 · 분류 (절차서 2.8.1) ---- */
    const ov = html => { let o = document.getElementById('sjrd'); if (o) o.remove(); o = document.createElement('div'); o.id = 'sjrd'; o.className = 'sjrd'; o.innerHTML = html; document.body.appendChild(o); return o; };
    /* ===== v101 결함 — 2026.12 결함 보고서 서식 (본선 보고 → 회사 확인 → 조치 결과 → 종결 → 유효성 검증) =====
       결함 출처: 자체 발견 / PMS 정기점검 / 감독·D.P 방선 / 선급검사 / SIRE·CDI·Terminal / PSC·FSC·해사안전감독관 / 기타
       결함 분류(2.8.1, 체크): 일반 / 중요 설비 / 선급 결과 / 규제 결과 — 중요 설비 + (선급·규제) = 2.8.2 특별 관리 */
    const SRCK = ['self', 'pms', 'visit', 'class', 'sire', 'psc', 'oth'];
    const SRCN = { self: ['자체 발견', 'Self-identified'], pms: ['PMS 정기점검', 'PMS routine check'], visit: ['감독·D.P 방선', 'S.M / D.P visit'], class: ['선급검사', 'Class survey'], sire: ['SIRE / CDI / Terminal', 'Vetting / Terminal inspection'], psc: ['PSC / FSC / 해사안전감독관', 'Port / Flag State control'], oth: ['기타', 'Others'] };
    const SRCX = Object.fromEntries(SRCK.map(k => [k, [T(SRCN[k][0], SRCN[k][1]), ['self', 'pms'].includes(k) ? 'ship' : k === 'visit' ? 'office' : 'ext']]));
    const SRCOLD = { office: 'visit', flag: 'psc', cg: 'psc', other: 'oth' };
    const dSrc = d => { const f0 = (((d && d.steps) || [])[0] || {}).f || {}; let s = f0.src || 'self'; s = SRCOLD[s] || s; if (d && d.vref) s = 'visit'; return SRCX[s] ? s : 'oth'; };
    const CATK = ['gen', 'cri', 'class', 'reg'];
    const CATN = { gen: ['일반 결함', 'General defect'], cri: ['중요 설비 결함', 'Critical equipment'], class: ['선급 결과 결함', 'Class consequence'], reg: ['규제 결과 결함', 'Regulatory consequence'] };
    const dCat = d => { const src = dSrc(d), f1 = (((d.steps || [])[1]) || {}).f || {};
      if (Array.isArray(d.cat) && d.cat.length) { const cats = CATK.filter(k => d.cat.includes(k) && (k !== 'gen' || d.cat.length === 1)); const cri = cats.includes('cri'), cls = cats.includes('class'), reg = cats.includes('reg');
        return { src, fb: SRCX[src][1], cri, criA: cri, cls, reg, special: cri && (cls || reg), cats: cats.length ? cats : ['gen'] }; }
      const criA = !!d.cri || f1.impact === 'yes', cri = d.criM === 'y' ? true : d.criM === 'n' ? false : criA;
      const cls = src === 'class', reg = src === 'psc', special = cri && (cls || reg), cats = [cri && 'cri', cls && 'class', reg && 'reg'].filter(Boolean); if (!cats.length) cats.push('gen');
      return { src, fb: SRCX[src][1], cri, criA, cls, reg, special, cats }; };
    const CATL = { cri: [T('중요 설비', 'Critical eq.'), 'k-e'], class: [T('선급 결과', 'Class'), 'k-w'], reg: [T('규제 결과', 'Regulatory'), 'k-w'], gen: [T('일반', 'General'), ''] };
    const catHTML = c => c.cats.map(k => `<span class="dfcat ${CATL[k][1]}">${CATL[k][0]}</span>`).join('') + (c.special ? `<span class="dfcat sp">${T('특별 관리 2.8.2', 'Special 2.8.2')}</span>` : '');
    /* 결함 원인 (서식 조치 결과) */
    const CCK = ['wear', 'maint', 'oper', 'design', 'ext', 'oth'];
    const CCN = { wear: ['마모·노후', 'Wear & tear, Ageing'], maint: ['정비 미흡', 'Inadequate maintenance'], oper: ['운전·취급 오류', 'Operational, Handling error'], design: ['설계·제작 결함', 'Design, Manufacturing fault'], ext: ['외부 요인 (기상·화물·이물질 등)', 'External factors'], oth: ['기타:', 'Others (specify)'] };
    /* 체크 칸 묶음 (여러 개 고름) — data-chk="이름" */
    const chks = (nm, on, keys, names, lab2) => `<div class="dfchks" data-chk="${nm}">${keys.map(k => `<label class="dfchk"><input type="checkbox" value="${k}" ${(on || []).includes(k) ? 'checked' : ''}> ${esc(T(names[k][0], names[k][1]))}${lab2 && lab2[k] ? lab2[k] : ''}</label>`).join('')}</div>`;
    const sevOf = c => c.special ? 'A' : c.cats[0] === 'gen' ? 'C' : 'B';
    const syncSev = d => { try { d.sev = sevOf(dCat(d)); } catch (e) { } };
    window.sjDCat = d => { try { return dCat(d); } catch (e) { return null; } };
    try { if (typeof SEV === 'object' && SEV) { SEV.A = [T('특별 관리 (중요설비 + 선급·규제)', 'Special (critical + class/regulatory)'), 'Special']; SEV.B = [T('중요설비 · 선급 · 규제', 'Critical / class / regulatory'), 'Major']; SEV.C = [T('일반', 'General'), 'General']; } } catch (e) { }
    try { if (typeof DSRC === 'object' && DSRC) { Object.keys(SRCX).forEach(k => { DSRC[k] = [SRCX[k][0], SRCX[k][0]]; }); } if (typeof DFLD === 'object' && DFLD[0] && DFLD[0].f && DFLD[0].f[0] && DFLD[0].f[0].k === 'src') { DFLD[0].f[0].r = Object.entries(SRCX).map(([k, v]) => [k, [v[0], v[0]]]); DFLD[0].f[0].l = [T('식별자 (누가 찾았나)', 'Identified by'), 'Identified by']; } } catch (e) { }
    /* 자동으로 채우는 값 — 보이기만 하고 ✎를 누르면 고칠 수 있음 */
    const adate = (id, v, label, max) => `<div class="dfad"><span>${label}</span><b data-adv="${id}">${esc(v || '—')}</b><button type="button" class="dfade" data-ade="${id}" title="${T('고치기', 'Edit')}">✎</button><input type="date" id="${id}" value="${esc(v || '')}" ${max ? `max="${max}"` : ''} hidden></div>`;
    const atext = (id, v, label) => `<div class="dfad"><span>${label}</span><b data-adv="${id}">${esc(v || '—')}</b><button type="button" class="dfade" data-ade="${id}" title="${T('고치기', 'Edit')}">✎</button><input id="${id}" value="${esc(v || '')}" hidden></div>`;
    const bindAuto = o => o.addEventListener('click', e => { const b = e.target.closest('[data-ade]'); if (!b) return; const i = o.querySelector('#' + b.dataset.ade); if (!i) return; i.hidden = false; b.hidden = true; const v = o.querySelector(`[data-adv="${b.dataset.ade}"]`); if (v) v.hidden = true; try { i.focus(); i.showPicker && i.type === 'date' && i.showPicker(); } catch (x) { } });
    const addM = (ymd0, m) => { const t = new Date((ymd0 || td()) + 'T00:00:00'); t.setMonth(t.getMonth() + m); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
    window.sjRegDefNew = (ship0, pre) => { MODE = OFF() ? 'admin' : 'ship'; pre = pre || {}; const off = MODE === 'admin', names = (off ? (U.VES || []) : [myShip()].filter(Boolean)).filter(n => ['SUNNY QUEEN', 'KTS WHITE'].includes(String(n).toUpperCase().trim()));   /* 결함 관리대장은 외항선만 */
      if (!names.length) { toast(T('결함 관리대장은 외항선만 씁니다 (내항선은 사고·부적합 관리대장)', 'Defect register is for foreign-going vessels only')); return; }
      const PHN = (()=>{try{const U=window.SJUI;if(U&&U.phone)return U.phone()}catch(e){}return innerWidth < 760})(), PCH = PHN ? ' style="display:none"' : '', RPH = [], ship = names.includes(ship0) ? ship0 : names[0], me = myNm();
      if (!PHN && !pre.acc) { const d0 = DEF.make(ship, { eq: '', title: '', desc: '', found: td(), by: off ? me : '', src: off ? 'visit' : 'self' }); d0.steps.length = 1; d0.steps[0].f.src = ''; d0.steps[0].f.inc = ''; d0._new = names; window.__dfDr = window.__dfDr || {}; delete window.__dfDr[d0.id]; return window.sjDefFlow(d0.id, d0); }
      const o = ov(`<div class="sjrd-c"><div class="sjrd-h">🛠 ${T('결함 등록', 'Report defect')}<small>${PHN ? T('간단 등록 — 나머지는 PC에서', 'Quick report — the rest on PC') : T('결함 관리대장 · 번호 자동 (선박명-DEF-연도-순번) · 절차서 2.8', 'Defect register · number auto · procedure 2.8')}</small></div>
        ${pre.acc ? `<div class="dfwarn i">🚨 ${T('사고 보고서와 연계해 함께 작성합니다', 'Made together with the accident report')} — ${esc(pre.accNo || '')}</div>` : ''}
        <div${PHN && !off ? ' style="display:none"' : ''}><label>${T('선박', 'Ship')} <em>Vessel Name</em></label><select id="rdS" ${off && !pre.acc ? '' : 'disabled'}>${names.map(n => `<option ${n === ship ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>${PHN && !off ? `<div class="sjrd-ship">🚢 <b>${esc(ship)}</b></div>` : ''}
        <label>${T('결함 출처', 'Defect Source')} <em>Defect Source</em></label><select id="rdW">${SRCK.map(k => `<option value="${k}" ${k === (pre.src || (off ? 'visit' : 'self')) ? 'selected' : ''}>${esc(SRCX[k][0])}</option>`).join('')}</select><input id="rdO" placeholder="${T('기타 — 무엇인지 적어 주세요', 'Others — specify')}" hidden>
        <div class="sjrd-g"><div><label>${T('발견일', 'Date of Defect')} <em>Date of Defect</em></label><input id="rdD" type="date" value="${esc(pre.found || td())}" max="${td()}"></div><div${PCH}><label>${T('발견자', 'Identified By')} <em>Identified By</em></label><input id="rdB" value="${esc(off ? me : '')}" placeholder="${T('예: C/E 홍길동 · PSC 검사관', 'e.g. C/E, PSC officer')}"></div></div>
        <label>${T('결함 기기명 (위치)', 'Defective Equipment (Location)')} <em>Defective Equipment (Location)</em> <b style="color:#C0392B">*</b></label><input id="rdT" value="${esc(pre.title || '')}" placeholder="${T('예: No.2 Ballast pump (펌프룸)', 'e.g. No.2 ballast pump (pump room)')}">
        <div><label>${T('결함 내용', 'Description of Defect')} <em>Description of Defect</em></label><textarea id="rdX" placeholder="${T('무엇이 어떻게 — 예: 글랜드에서 해수 누설', 'What and how — e.g. leaking at gland')}">${esc(pre.desc || '')}</textarea></div>
        <div${PCH}><label>${T('결함 분류', 'Defect Category')} <em>Defect Category</em></label>${chks('rdK', pre.cat || [], CATK, CATN)}
        <label>${T('사고 연계', 'Incident Related')} <em>Incident Related</em></label><div class="dfseg" data-seg="rdI">${[['na', T('해당없음', 'N/A')], ['yes', T('사고 보고서 작성', 'Accident report made')]].map(([k, l]) => `<button type="button" data-v="${k}" class="${pre.acc && k === 'yes' ? 'on' : ''}" ${pre.acc ? 'disabled' : ''}>${l}</button>`).join('')}</div>
        <p class="muted" style="font-size:12.5px;margin:4px 0 0">${T('중요 설비 결함은 사고 보고서를 함께 작성해 즉시 D.P에 보고합니다 (2.8.2) — 등록하면 사고 관리대장에도 올라갑니다.', 'A critical defect needs an accident report too (2.8.2) — it is filed in the accident register as well.')}</p></div>
        <label>${T('사진', 'Photo')} <em>Photo — ${T('필요할 때만', 'optional')}</em></label><div class="sjph-r"><button type="button" class="btn sm" data-rdph="cam">📷 ${T('촬영', 'Camera')}</button><button type="button" class="btn sm" data-rdph="alb">🖼 ${T('앨범', 'Album')}</button></div><div class="sjph-t" id="rdPh"></div>
        ${PHN ? `<p class="muted" style="font-size:12.5px;margin:10px 0 0">${T('결함 분류·사고 연계·서명은 PC에서 넣습니다.', 'Category, accident link and signatures are added on PC.')}</p>` : ''}
        <p class="sjrd-e" id="rdErr"></p>
        <div class="sjrd-b"><button type="button" class="btn" id="rdNo">${T('취소', 'Cancel')}</button><button type="button" class="btn pri" id="rdOk">${T('등록 — 번호 자동 생성', 'Register — number auto')}</button></div>
        <p class="muted"${PCH} style="font-size:12.5px;margin:8px 0 0">${T('등록하면 본선 보고 차례가 갑니다 (결함 내용·안전운항 영향·임시 경감조치 · 책임 부서장·선장 서명 · 24시간 이내).', 'The ship then reports (details, safety impact, interim measures, signatures — within 24 h).')}</p></div>`);
      const S = () => DBX({ ship: o.querySelector('#rdS').value }), eqs = () => EQL(o.querySelector('#rdS').value);
      const eqOf = () => null;
      const catBox = o.querySelector('[data-chk="rdK"]'), catOn = () => [...catBox.querySelectorAll('input:checked')].map(x => x.value);
      let kTouched = !!(pre.cat && pre.cat.length); const autoK = () => { if (kTouched) return; const e = eqOf(), sc = o.querySelector('#rdW').value, L = [e && e.cri && 'cri', sc === 'class' && 'class', sc === 'psc' && 'reg'].filter(Boolean); catBox.querySelectorAll('input').forEach(x => x.checked = L.length ? L.includes(x.value) : x.value === 'gen'); };
      catBox.onchange = e => { kTouched = true; const x = e.target; if (x.checked && x.value === 'gen') catBox.querySelectorAll('input').forEach(y => { if (y !== x) y.checked = false; }); else if (x.checked) catBox.querySelector('input[value="gen"]').checked = false; };
      const paintW = () => { o.querySelector('#rdO').hidden = o.querySelector('#rdW').value !== 'oth'; autoK(); }; o.querySelector('#rdW').onchange = paintW; o.querySelector('#rdT').oninput = autoK; paintW();
      o.querySelector('#rdS').onchange = () => autoK();
      o.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-seg] button'); if (!b || b.disabled) return; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
      const rph = () => { o.querySelector('#rdPh').innerHTML = RPH.map((src, k) => `<span class="sjph-i"><img src="${src}" alt=""><b><i data-rdx="${k}">✕</i></b></span>`).join(''); };
      o.querySelectorAll('[data-rdph]').forEach(b => b.onclick = async () => { const L = await pick(b.dataset.rdph === 'cam'); L.forEach(x => RPH.push(x)); rph(); });
      o.querySelector('#rdPh').onclick = async e => { const x = e.target.closest('[data-rdx]'); if (!x) return; if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; RPH.splice(+x.dataset.rdx, 1); rph(); };
      o.querySelector('#rdNo').onclick = () => { o.remove(); if (PHN && /reg\.html/.test(location.pathname) && /new=1/.test(location.search)) { location.href = 'reg.html?t=def'; return; } DEF.closed(); if (pre.onCancel) try { pre.onCancel(); } catch (e) { } if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e) { } } };
      o.querySelector('#rdOk').onclick = async () => { const v = id => o.querySelector(id).value.trim(), err = t => { o.querySelector('#rdErr').textContent = t; }; const n = o.querySelector('#rdS').value, db = S();
        const ti = v('#rdT'); if (!ti) return err(T('결함 기기명 (위치)를 적어 주세요', 'Enter the defective equipment (location)')); const sc = v('#rdW'); if (sc === 'oth' && !v('#rdO')) return err(T('기타 출처를 적어 주세요', 'Specify the source'));
        const e0 = eqOf(), inc = !!o.querySelector('[data-seg="rdI"] button.on[data-v="yes"]');
        const d = DEF.make(n, { eq: e0 ? e0.id : '', title: ti, desc: v('#rdX') || ti, found: v('#rdD') || td(), by: v('#rdB'), sev: 'B', src: sc, srcO: sc === 'oth' ? v('#rdO') : '' }); if (d.steps.length > 1) d.steps.length = 1;
        const ck = catOn(); d.cat = ck.length ? ck : ['gen']; { const iv = (o.querySelector('[data-seg="rdI"] button.on') || {}).dataset; if (iv && iv.v) d.steps[0].f.inc = iv.v; }
        if (RPH.length) { const ids = []; for (const x of RPH) ids.push(await phPut(x, db.ship.name)); d.rph = ids; } syncSev(d); d.reg = 1; d.upd = Date.now();
        if (pre.acc) { d.accId = pre.acc; d.steps[0].f.inc = 'yes'; d.steps[0].f.incNo = pre.accNo || ''; }
        await DEF.put(d); o.remove(); toast(T('등록했습니다 — ', 'Registered — ') + fullNo(db, d));
        try { DEF.changed && DEF.changed(); } catch (e) { }
        if (pre.onMade) { try { pre.onMade(d); } catch (e) { } return; }
        if (inc && !d.accId && window.SJACC && SJACC.fromDef) { try { await SJACC.fromDef(d); } catch (e) { console.warn('acc link', e); } }
        if (!PHN) setTimeout(() => window.sjDefFlow(d.id), 120); else if (/new=1/.test(location.search)) setTimeout(() => { location.href = 'reg.html?t=def'; }, 900); else DEF.closed(); }; };

    /* ===== v94 결함 — 휴대폰 차례 4장 (① 본선 보고 → ② 회사 확인 → ③ 본선 완료 보고 → ④ 회사 종결) · 7단계 자료에 그대로 기록 ===== */
    const vDone = d => !!(d && d.eff && d.eff.d && d.eff.r === 'ok');
    const dTurn = d => { if (!d) return 0; if (d.st === 'closed') return vDone(d) ? 6 : 5; const s = d.steps || [], g = d.sigs || {}, fl = d.fl || {};
      if (!s[2]) return 1; if (!(g.tst && s[3])) return 2; const done = fl.done !== undefined ? !!fl.done : !!(s[5] && g.ce); return done ? 4 : 3; };
    window.sjDTurn = dTurn;
    const TL = { 1: [T('① 본선 보고', '① Ship report'), 'ship'], 2: [T('② 회사 확인', '② Company review'), 'off'], 3: [T('③ 조치 결과', '③ Result of action'), 'ship'], 4: [T('④ 종결', '④ Close-out'), 'off'], 5: [T('⑤ 유효성 검증', '⑤ Effectiveness'), 'off'], 6: [T('완료', 'Done'), ''] };
    const isDpa = () => { try { const p = U.perm && U.perm(); return p === 'dpa' || p === 'admin'; } catch (e) { return false; } };
    const ceo = () => { try { return U.perm && U.perm() === 'ceo'; } catch (e) { return false; } };
    const myNm = () => { try { const m = window.SJCLOUD && SJCLOUD.me && SJCLOUD.me(); return (m && m.user && m.user.name) || ''; } catch (e) { return ''; } };
    const ev = (d, k, msg) => { d.fl = Object.assign({}, d.fl || {}); d.fl.ev = [...(d.fl.ev || []).slice(-19), { k, at: Date.now(), by: myNm() || (MODE === 'admin' ? 'Office' : 'Ship'), msg: msg || '' }]; };
    /* 서명 칸 (손가락) */
    const sigPad = (title, name0) => new Promise(res => { const o = document.createElement('div'); o.className = 'sjsp'; o.innerHTML = `<div class="sjsp-c"><b>✍ ${esc(title)}</b><label>${T('성명', 'Name')}</label><input id="spN" value="${esc(name0 || '')}"><label>${T('서명 — 아래 칸에 손가락으로', 'Sign below')}</label><canvas id="spC"></canvas>
        <div class="sjsp-b"><button type="button" class="btn" id="spX">${T('지우기', 'Clear')}</button><span style="flex:1"></span><button type="button" class="btn" id="spQ">${T('취소', 'Cancel')}</button><button type="button" class="btn pri" id="spOk">${T('서명 저장', 'Save')}</button></div></div>`; document.body.appendChild(o);
      const c = o.querySelector('#spC'), x = c.getContext('2d'), dpr = Math.max(1, devicePixelRatio || 1); let drawn = false, last = null;
      requestAnimationFrame(() => { const r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineWidth = 2.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#0B1B3F'; });
      const pos = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); last = pos(e); x.beginPath(); x.arc(last[0], last[1], 1.2, 0, 7); x.fillStyle = '#0B1B3F'; x.fill(); drawn = true; });
      c.addEventListener('pointermove', e => { if (!last) return; const p = pos(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; });
      const up = () => last = null; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      o.querySelector('#spX').onclick = () => { x.clearRect(0, 0, c.width, c.height); drawn = false; }; o.querySelector('#spQ').onclick = () => { o.remove(); res(null); };
      o.querySelector('#spOk').onclick = () => { const nm = o.querySelector('#spN').value.trim(); if (!nm) return toast(T('성명을 입력하세요', 'Enter name')); if (!drawn) return toast(T('서명하세요', 'Please sign'));
        const W = c.width, H = c.height, dd = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y += 2) for (let xx = 0; xx < W; xx += 2) if (dd[(y * W + xx) * 4 + 3] > 10) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const pd = 8 * dpr; x0 = Math.max(0, x0 - pd); y0 = Math.max(0, y0 - pd); x1 = Math.min(W, x1 + pd); y1 = Math.min(H, y1 + pd); const oc = document.createElement('canvas'), k = Math.min(1, 600 / (x1 - x0)); oc.width = Math.max(1, (x1 - x0) * k); oc.height = Math.max(1, (y1 - y0) * k); oc.getContext('2d').drawImage(c, x0, y0, x1 - x0, y1 - y0, 0, 0, oc.width, oc.height);
        o.remove(); res({ img: oc.toDataURL('image/png'), name: nm, at: typeof nowStr === 'function' ? nowStr() : new Date().toISOString() }); }; });
    /* v100.11: 휴대폰 결함 — 방선 지적처럼 간단 조치 */
    const simpleFlow = (d, db) => { try { defMig(d); } catch (e) { } const s = d.steps || [], fl = d.fl || {}, tn = dTurn(d), e = v => esc(v == null ? '' : v), cl = d.st === 'closed', rep = !!fl.done || tn >= 4;
      const can = !cl && !ceo() && !rep, ca0 = (s[4] || {}).t || String((s[5] || {}).t || '').replace(/^(원인|Cause): .*\n/, '').replace(/^(조치|Action): /, ''), dd0 = (s[4] || {}).d || td(), ph = d.rph || [];
      /* 서명 — 부적합 보고서처럼 휴대폰에서도 (지금 차례 서명만 · 단계 넘기기는 PC) */
      const g = d.sigs || {}, SL = { 1: [['ce1', T('책임 부서장', 'Head of Dept.'), 'ship'], ['master1', T('선장', 'Master'), 'ship']], 2: [['tst', T('공무 감독 확인', 'Superintendent'), 'off']], 3: [['ce', T('조치 완료자', 'Completed by'), 'ship']], 4: [['tstl', T('공무팀장', 'TST Leader'), 'off'], ['dpa', T('D.P 확인', 'Designated Person'), 'dpa']], 5: [['ver', T('검증자', 'Verified By'), 'dpa']] }[tn] || []; { const mOk = !!(g.master1 && g.master1.img); if (tn > 1 && tn <= 4 && !mOk) SL.unshift(['master1', T('선장 (서명 없음)', 'Master (not signed)'), 'ship']); if (!mOk || !(g.tst && g.tst.img) || !(g.tstl && g.tstl.img)) for (let i = SL.length - 1; i >= 0; i--) if (SL[i][0] === 'dpa') SL.splice(i, 1); }   /* v101.3: 선장 서명이 있어야 D.P 서명 — 빠진 선장 서명은 휴대폰에서 언제든 */
      const canS = w => !ceo() && (w === 'ship' ? !OFF() : w === 'dpa' ? isDpa() : OFF()), sgHTML = SL.length ? `<label>${T('서명', 'Signature')} <em>${T('손가락으로', 'finger')}</em></label><div class="dfsg-r">${SL.map(([k, l, w]) => `<div class="dfsg-w">${g[k] && g[k].img ? `<div class="dfsg"><small>${l}</small><img src="${g[k].img}" alt=""><small>${e(g[k].name)} · ${e(String(g[k].at || '').slice(0, 10))}</small></div>` : `<div class="dfsg"><small>${l}</small><span class="muted">${T('미서명', 'not signed')}</span></div>`}${canS(w) ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(l)}">✍ ${g[k] ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}</div>`).join('')}</div>` : '';
      const o = ov(`<div class="sjrd-c"><div class="sjrd-h">🛠 ${e(fullNo(db, d))}<small>${T('결함', 'Defect')} · ${cl ? T('종결', 'Closed') : rep ? T('회사 확인 대기', 'Awaiting office') : T('조치 중', 'In progress')}</small></div>
        <div class="dfbox" style="background:#F4F6FA;border-radius:10px;padding:10px 12px"><b>${e(d.title)}</b>${d.desc && d.desc !== d.title ? `<div style="margin-top:4px;white-space:pre-wrap">${e(d.desc)}</div>` : ''}<div class="muted" style="font-size:12.5px;margin-top:6px">${e(d.ship)} · ${e(d.found || '')}${d.eqN ? ' · ' + e(d.eqN) : ''}</div>${ph.length ? `<div class="sjph-t" id="sfR" style="margin-top:8px">${ph.map(id => `<span class="sjph-i"><img data-sjpi="${id}" alt=""></span>`).join('')}</div>` : ''}${rep && !cl ? `<div class="muted" style="font-size:12.5px;margin-top:6px">📤 ${T('회사로 보고함 — 확인 대기', 'Reported — awaiting office')}</div>` : ''}</div>
        ${can ? `<label>${T('조치 내용', 'Action Taken')} <em>Action Taken</em></label><textarea id="sfA" placeholder="${T('무엇을 어떻게 고쳤는지 — 예: 메카니컬 실 교체, 시운전 정상', 'What was done — e.g. seal replaced, test run normal')}">${e(ca0)}</textarea>` : ca0 ? `<label>${T('조치 내용', 'Action Taken')}</label><div style="background:#F4F6FA;border-radius:10px;padding:10px 12px;white-space:pre-wrap">${e(ca0)}</div>` : ''}
        <label>${T('조치 사진', 'Photos')} <em>Photo</em></label><div id="sfP">${phHTML(d.fph || [], can)}</div>
        <label>${T('조치 완료일', 'Completion date')} <em>Date</em></label><input id="sfD" type="date" value="${e(dd0)}" max="${td()}" ${can ? '' : 'disabled'}>
        ${sgHTML}
        <p class="sjrd-e" id="sfE"></p>
        <div class="sjrd-b"><button type="button" class="btn" id="sfX">${T('닫기', 'Close')}</button>${can ? `<button type="button" class="btn pri" id="sfOk">✅ ${T('조치 완료 — 회사로 보고', 'Done — report to office')}</button>` : ''}</div>
        <p class="muted" style="font-size:12.5px;margin:8px 0 0">${T('서명은 여기서 할 수 있고, 결함 원인·예방조치·회사 확인은 PC에서 합니다.', 'Sign here; cause, preventive action and office review on PC.')}</p></div>`);
      const box = o.querySelector('#sfP'), rb = o.querySelector('#sfR'); if (rb) { phFill(rb); rb.onclick = ev2 => { const im = ev2.target.closest('img[data-sjpi]'); if (im) view(im.dataset.sjpi); }; }
      const paintP = () => { box.innerHTML = phHTML(d.fph || [], can); phBindK(box, db, d, can, 'fph', paintP); }; phBindK(box, db, d, can, 'fph', paintP);
      o.querySelectorAll('[data-sg]').forEach(b2 => b2.onclick = async () => { const k = b2.dataset.sg, r = await sigPad(b2.dataset.sgl, (g[k] || {}).name || myNm()); if (!r) return; const t0 = (o.querySelector('#sfA') || {}).value; d.sigs = Object.assign({}, d.sigs || {}, { [k]: r }); if (k === 'dpa') d.sigs.dpa6 = r; await DEF.put(d); toast(T('서명했습니다', 'Signed')); simpleFlow(d, db); const a2 = document.querySelector('#sfA'); if (a2 && t0) a2.value = t0; });
      const close = () => { o.remove(); DEF.closed(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
      o.querySelector('#sfX').onclick = close;
      const ok = o.querySelector('#sfOk'); if (ok) ok.onclick = () => { const t = (o.querySelector('#sfA') || {}).value ? o.querySelector('#sfA').value.trim() : ca0, dd = o.querySelector('#sfD').value || td(); if (!t) { o.querySelector('#sfE').textContent = T('조치 내용을 적어 주세요', 'Enter the action taken'); return; }
        const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString(), nm = myNm() || 'Ship';
        if (!d.steps[2]) d.steps[2] = { d: d.found || dd, by: nm, t: '', at: now0, f: {} };
        d.steps[4] = Object.assign({}, d.steps[4] || {}, { d: dd, by: nm, t: t || (d.steps[4] || {}).t || '', at: now0, f: Object.assign({ svc: 'na' }, (d.steps[4] || {}).f || {}) });
        d.steps[5] = Object.assign({}, d.steps[5] || {}, { d: dd, by: nm, t: (d.steps[5] || {}).t || '', at: now0, f: (d.steps[5] || {}).f || {} });
        try { typeof dRepDone === 'function' && dRepDone(db, d, dd); } catch (e2) { } d.fl = Object.assign({}, d.fl || {}, { done: 1, back: null }); ev(d, 'done'); d.upd = Date.now(); persist(); toast(T('회사로 보고했습니다 — 확인을 기다립니다', 'Reported to office')); try { render(); } catch (e2) { } simpleFlow(d, db); };
      return o; };
    /* v101.2 PC 결함 화면 = 부적합 보고서처럼 서식(표) 그대로 · 칸에 바로 적음 · 지금 차례 줄은 노란색 · 사무실 단계는 서명 없이 넘어감 (이름만 기록) */
    window.sjDefFlow = (id, tmp) => { MODE = OFF() ? 'admin' : 'ship'; const d = tmp || DEF.get(id), NEW = !!tmp, db = d ? DBX(d) : null; CUR = d; if (!d) { toast(T('결함을 찾지 못했습니다 — 동기화 후 다시', 'Defect not found — sync and retry')); return; }
      if ((()=>{try{const U=window.SJUI;if(U&&U.phone)return U.phone()}catch(e){}return innerWidth < 760})() && !NEW) return simpleFlow(d, db);
      const s = d.steps || [], g = d.sigs || {}, tn = dTurn(d), off = MODE === 'admin' && !ceo(), shp = MODE !== 'admin', f = k => ((s[k] || {}).f) || {}, fl = d.fl || {}, e = v => esc(v == null ? '' : v), ef = d.eff || {}, canX = !ceo() && !(typeof readonly === 'function' && readonly());
      const HS = k => !!(g[k] && g[k].img), mMiss = [[HS('master1') || HS('master'), T('선장', 'Master')], [HS('tst'), T('공무 감독', 'Superintendent')], [HS('tstl'), T('공무팀장', 'TST Leader')]].filter(x => !x[0]).map(x => x[1]), mSig = !mMiss.length, OW = off && canX && d.st !== 'closed', E1 = tn === 1 && canX, E2 = (tn === 2 && off) || (OW && tn <= 2), E3 = (tn === 3 && canX) || (OW && tn <= 3), E4 = (tn === 4 && off) || (OW && tn <= 4),   /* v101.10: 사무실은 지금·다음 단계 칸을 미리 모두 작성 (서명 없이) — 단계 버튼으로 차례대로 보냄 */ E5 = tn === 5 && off && isDpa(), EX = off && canX && (tn === 3 || tn === 4);
      const c = dCat(d), src = dSrc(d), cats = Array.isArray(d.cat) && d.cat.length ? d.cat : c.cats, onlyGen = cats.length === 1 && cats[0] === 'gen';
      const accA = window.SJACC && d.accId ? SJACC.get(d.accId) : null, accNo = accA ? SJACC.no(accA) : (f(0).incNo || ''), incV = d.accId ? 'yes' : (f(0).inc || '');
      const meth = f(2).method || f(1).method || '', cfOn = s[3] ? [f(3).cls === 'req' && 'class', f(3).flg === 'req' && 'flag'].filter(Boolean) : null, cfV = cfOn ? (cfOn.length ? cfOn : ['na']) : (onlyGen ? ['na'] : []), ccOn = f(5).cc || [];
      const dis = can => can ? '' : 'disabled';
      const TH = (ko, en, req) => `<th>${ko}${req ? ' <span class="rq">*</span>' : ''}<i>${en}</i></th>`;
      const inp = (id2, v, can, ph) => `<input class="i" id="${id2}" value="${e(v)}" ${dis(can)} placeholder="${can && ph ? esc(ph) : ''}">`;
      const dt = (id2, v, can, max) => `<input class="i dt" type="date" id="${id2}" value="${e(v)}" ${dis(can)} ${max ? `max="${max}"` : ''}>`;
      const ta = (id2, v, can, ph, h) => `<textarea class="i" id="${id2}" ${dis(can)} placeholder="${can && ph ? esc(ph) : ''}"${h ? ` style="min-height:${h}px"` : ''}>${e(v)}</textarea>`;
      const seg = (id2, v, can, ops) => `<div class="seg ncchips" data-seg="${id2}">${ops.map(([k, l]) => `<button type="button" data-v="${k}" class="${v === k ? 'on' : ''}" ${dis(can)}>${l}</button>`).join('')}</div>`;
      const ck = (nm, on, keys, N, can, lock) => `<div class="dfchks${keys.length > 4 ? ' g2' : ''}" data-chk="${nm}">${keys.map(k => `<label class="dfchk"><input type="checkbox" value="${k}" ${(on || []).includes(k) ? 'checked' : ''} ${can && !(lock && lock(k)) ? '' : 'disabled'}> <span>${esc(N[k][0])} <i>${esc(N[k][1])}</i></span></label>`).join('')}</div>`;
      const sgc = (k, label, can) => { const x = g[k] || {}; return `<div class="dfsgc"><input class="i" id="sgN_${k}" value="${e(x.name || '')}" ${dis(can)} placeholder="${can ? T('직책 / 성명', 'Rank / Name') : ''}"><div class="ncsgr">${x.img ? `<img src="${x.img}" alt=""><small>${e(String(x.at || '').slice(0, 10))}</small>` : x.name ? `<small>${e(String(x.at || '').slice(0, 10))}</small>` : ''}${can ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(label)}">✍ ${x.img ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}</div></div>`; };
      const R = (st, th, td) => `<tr class="${st === tn ? 'now' : ''}">${th}<td colspan="3">${td}</td></tr>`, R2 = (st, th1, td1, th2, td2) => `<tr class="${st === tn ? 'now' : ''}">${th1}<td>${td1}</td>${th2}<td>${td2}</td></tr>`, SEC = (ko, en, n) => `<tr class="sec"><th colspan="4">${ko}<i>${en}</i>${n ? `<span>${n}</span>` : ''}</th></tr>`;
      const who = k => TL[k][1] === 'ship' ? '🚢 ' + T('본선', 'Ship') : '🏢 ' + T('회사', 'Office');
      const tgTx = f(2).target ? f(2).target + (f(2).tgX ? ' ~ ' + f(2).tgX : '') : '';
      const warn = [fl.back && fl.back.to === tn && (tn === 1 || tn === 3) ? `↩ ${T('회사 보완 요청', 'Office asks')}: ${e(fl.back.msg)}` : '', tn === 1 && d.found && Date.now() - Date.parse(d.found + 'T00:00:00') > 864e5 ? '⏰ ' + T('발견 후 24시간 지남 — 바로 보고하세요', 'Over 24 h since found') : '', c.special && d.st !== 'closed' ? '⚠ ' + T('특별 관리 결함 (2.8.2) — 사고 보고서 함께 작성 · D.P 즉시 보고 · D.P가 선급·기국 통보 결정', 'Special defect (2.8.2)') : ''].filter(Boolean);
      const STEP = { 1: ['go1', '📤 ' + T('회사로 보고', 'Report to office')], 2: ['go2', '✅ ' + T('본선에 지시', 'Send to ship')], 3: ['go3', '📤 ' + T('조치 완료 보고', 'Report completion')], 4: ['go4', '🏁 ' + T('종결', 'Close')], 5: ['go5', '✅ ' + T('유효성 검증 저장', 'Save verification')] }[tn];
      const stepOK = tn === 1 ? E1 : tn === 2 ? E2 : tn === 3 ? E3 : tn === 4 ? E4 && isDpa() : tn === 5 ? E5 : false;
      const paper = `<section class="ncpap"><div class="ncph"><div><h2>결함 보고서</h2><small>DEFECT REPORT</small></div><div class="ncno">Defect No. <b>${NEW ? T('등록하면 자동', 'auto on register') : e(fullNo(db, d))}</b></div></div>
        ${warn.length ? `<div class="dfwarn">${warn.join('<br>')}</div>` : ''}
        <table class="ncft"><colgroup><col style="width:17%"><col style="width:33%"><col style="width:17%"><col style="width:33%"></colgroup>
        ${SEC('본선 보고', "Ship's Report", `① ${who(1)}`)}
        ${R2(1, TH('선명', 'Vessel Name', NEW), NEW && (d._new || []).length > 1 ? seg('ship', d.ship, true, d._new.map(v => [v, v])).replace('<div ', '<div data-noguard ') : `<b class="ncv0">${e(d.ship)}</b>`, TH('보고일', 'Reported Date'), dt('f1r', (s[1] || {}).d || (E1 ? td() : ''), E1, td()))}
        ${R2(1, TH('발견자', 'Identified By'), inp('f1b', d.by, E1, T('예: C/E 홍길동', 'e.g. C/E')), TH('발견일', 'Date of Defect'), dt('f1f', d.found, E1, td()))}
        ${R(1, TH('결함 출처', 'Defect Source', 1), seg('src', src, E1, SRCK.map(k => [k, SRCX[k][0]])) + `<input class="i" id="f1o" value="${e(f(0).srcO)}" ${dis(E1)} placeholder="${T('기타 — 무엇인지', 'Others — specify')}" style="margin-top:6px" ${src === 'oth' ? '' : 'hidden'}>`)}
        ${R(1, TH('결함 기기명 (위치)', 'Defective Equipment (Location)', 1), inp('f1e', d.title, E1, T('예: No.2 Ballast pump (펌프룸)', 'e.g. No.2 ballast pump (pump room)')))}
        ${R(1, TH('결함 분류', 'Defect Category', 1), ck('f1k', cats, CATK, CATN, E1))}
        ${R2(1, TH('사고 연계', 'Incident Related', 1), seg('inc', incV, E1 && !d.accId, [['na', T('해당없음', 'N/A')], ['yes', T('작성', 'Made')]]), TH('사고 보고서 No.', 'Incident Report No.'), accNo ? `<b class="ncv0">${e(accNo)}</b> ${d.accId ? `<button type="button" class="btn sm" id="dfAcc">🚨 ${T('열기', 'Open')}</button>` : ''}` : `<span class="muted" style="font-size:12.5px">${E1 ? T('「작성」을 고르고 보고하면 사고 관리대장에 자동으로 만들어집니다', 'Made automatically when you report') : ''}</span>`)}
        ${R(1, TH('결함 내용', 'Description of Defect', 1), ta('f1t', (s[1] || {}).t || d.desc || '', E1, T('무엇이, 어디서, 어떻게', 'What, where, how'), 110))}
        ${R(1, TH('안전운항 영향', 'Impact on Safe Operation', 1), seg('impact', f(1).impact || '', E1, [['no', T('없음', 'None')], ['yes', T('있음 — 임시 경감조치 작성', 'Yes — fill in mitigating action')]]))}
        ${R(1, TH('임시 경감조치', 'Interim Mitigating Action (Out of service, Alternative means)'), ta('f1m', f(1).mitig, E1 && f(1).impact !== 'no', T('예: 사용 중지, No.2 펌프로 대체', 'e.g. out of service, No.2 pump used'), 80))}
        ${R(1, TH('사진', 'Photos'), '<div id="ph1"></div>')}
        ${R2(1, TH('책임 부서장', 'Head of Dept.'), sgc('ce1', T('책임 부서장', 'Head of Dept.'), E1), TH('선장', 'Master'), sgc('master1', T('선장', 'Master'), E1))}
        ${SEC('회사 확인 및 외부 보고', 'Company Acknowledgement & External Notification', `② ${who(2)}`)}
        ${R2(2, TH('공무 감독 확인', 'Superintendent'), sgc('tst', T('공무 감독 확인', 'Superintendent'), E2 || (off && canX && (tn === 3 || tn === 4) && !HS('tst'))), TH('확인일', 'Acknowledged Date'), dt('f2a', f(2).ack || (E2 ? td() : ''), E2, td()))}
        ${R2(2, TH('수리 방법', 'Repair Method', 1), seg('method', meth, E2, [['ship', T('본선 자체', "Ship's staff")], ['shore', T('육상 외주', 'Contractor')]]), TH('수리 신청·결과 보고서 No.', 'Repair Report No.'), inp('f2n', f(2).rrNo, (E2 || EX) && meth !== 'ship', T('육상 외주일 때', 'for contractor repair')))}
        ${R(2, TH('조치 기한', 'Target Date', 1), `<div class="dfdr"><label><small>${T('기한', 'Target')}</small>${dt('f2d', f(2).target || (E2 ? addM(d.found, 1) : ''), E2)}</label><span>~</span><label><small>${T('기한 연장 (있을 때)', 'Extended (if any)')}</small>${dt('f2x', f(2).tgX, E2 || EX)}</label></div>`)}
        ${R2(2, TH('선급·기국 보고', 'Class, Flag Notification', 1), ck('cf', cfV, ['na', 'class', 'flag'], { na: ['해당없음', 'N/A'], class: ['선급', 'Class'], flag: ['기국', 'Flag'] }, E2, k => onlyGen && k !== 'na') + (E2 && onlyGen ? `<small class="muted">${T('일반 결함 — 해당없음', 'General defect — N/A')}</small>` : ''), TH('보고일', 'Notified Date'), dt('f2c', f(3).clsD || f(3).flgD || '', E2 && !onlyGen))}
        ${R(2, TH('지시사항', 'Instructions (Office, Class, Flag)'), ta('f2t', (s[2] || {}).t, E2, '', 80))}
        ${SEC('조치 결과', 'Result of Action', `③ ${who(3)} · ④ ${who(4)}`)}
        ${R(3, TH('결함 원인', 'Cause of Defect', 1), ck('cc', ccOn, CCK, CCN, E3) + `<input class="i" id="f3o" value="${e(f(5).ccO)}" ${dis(E3)} placeholder="${T('기타 원인 — 적어 주세요', 'Other cause — specify')}" style="margin-top:6px" ${ccOn.includes('oth') ? '' : 'hidden'}>`)}
        ${R(3, TH('조치 내용', 'Action Taken', 1), ta('f3t', (s[4] || {}).t, E3, T('무엇을 어떻게 고쳤는지 — 시운전 결과까지', 'What was done — incl. test run'), 90))}
        ${R(3, TH('예방조치', 'Preventive Action', 1), ta('f3p', f(5).pa, E3, T('재발 방지 — …하겠습니다', 'To prevent recurrence — will …'), 80))}
        ${R(3, TH('조치 사진', 'Photos'), '<div id="ph3"></div>')}
        ${R(4, TH('동종 결함', 'Similar Defect in Fleet', 1), seg('sim', f(6).sim || '', E4, [['no', T('없음', 'None')], ['yes', T('있음 — 선대 전파', 'Yes — circulated to fleet')]]))}
        ${R2(3, TH('조치 완료자', 'Completed by'), sgc('ce', T('조치 완료자', 'Completed by'), E3), TH('조치 완료일', 'Completion Date'), dt('f3d', (s[4] || {}).d || (E3 ? td() : ''), E3, td()))}
        ${R2(4, TH('공무팀장', 'TST Leader'), sgc('tstl', T('공무팀장', 'TST Leader'), E4), TH('D.P 확인', 'Designated Person'), sgc('dpa', T('D.P 확인', 'Designated Person'), E4 && isDpa() && mSig) + (E4 && isDpa() && !mSig ? `<div class="muted" style="font-size:12.5px;margin-top:4px;color:#B42318">✍ ${T(mMiss.join('·') + ' 서명(손 서명)이 있어야 D.P 종결할 수 있습니다', 'Signatures required before D.P close-out: ' + mMiss.join(', '))}</div>` : ''))}
        ${R(4, TH('종결일', 'Closed Date'), dt('f4d', d.st === 'closed' ? (s[6] || {}).d : (E4 ? td() : ''), E4 && isDpa(), td()))}
        ${tn >= 5 ? SEC('유효성 검증', 'Effectiveness Verification', `⑤ 🏢 D.P`) + R(5, TH('검증 예정일', 'Target Date for Verification'), `<div class="dfdr"><label>${dt('f5a', ef.tg || addM((s[6] || {}).d || td(), 3), E5)}</label><span>~</span><label>${dt('f5b', ef.tg2, E5)}</label></div>`) + R(5, TH('검증 내용', 'Effectiveness Verification Contents', 1), ta('f5t', ef.t, E5, '', 80)) + R(5, TH('검증 결과', 'Result', 1), seg('vr', ef.r || '', E5, [['ok', T('유효', 'Effective')], ['no', T('무효 — 재조치', 'Not effective, re-action')]])) + R2(5, TH('검증일', 'Verification Date'), dt('f5d', ef.d || (E5 ? td() : ''), E5, td()), TH('검증자', 'Verified By'), sgc('ver', T('검증자', 'Verified By'), E5)) : ''}
        </table></section>`;
      const o = ov(`<div class="sjtop"><button type="button" class="btn" id="dfBk">‹ ${T('목록', 'List')}</button><span class="sjtt">🛠 ${NEW ? T('결함 보고서 작성', 'Write defect report') : T('결함 보고서', 'Defect report')}<small>${NEW ? T('서식 그대로 적고 [💾 저장] 또는 [📤 회사로 보고]', 'Fill in the form, then save or report') : e(fullNo(db, d)) + ' · ' + e(d.title)}</small></span><div class="dft">${[1, 2, 3, 4, 5].map(k => `<span class="${tn === k ? 'on' : tn > k ? 'ok' : ''}">${TL[k][0]}</span>`).join('')}</div></div>
        <div class="sjrd-c dff wide">${paper}
        ${NEW ? `<div class="sjbar" id="dfBar"><button type="button" class="btn" id="dfX">${T('취소', 'Cancel')}</button><span class="mu">${T('새 결함 보고서 — 서식에 바로 작성 · 번호는 저장할 때 자동', 'New report — write directly · number on save')}</span><span class="sp"></span>${AIC() ? `<button type="button" class="btn" id="dfAi" title="비어 있는 칸만 AI가 한글·영문으로 채웁니다 (사무실 계정)">✨ AI 초안</button>` : ''}<button type="button" class="btn" disabled title="${T('저장한 뒤 출력', 'Save first')}">📄 ${T('출력', 'Print')}</button><button type="button" class="btn" disabled title="${T('저장한 뒤 이력', 'Save first')}">🕘 ${T('이력', 'Log')}</button><button type="button" class="btn" id="dfReg">💾 ${T('저장', 'Save')}</button><button type="button" class="btn sv" id="go1">📤 ${T('회사로 보고', 'Report to office')}</button></div>` : `<div class="sjbar" id="dfBar">${canDel(d) ? `<button type="button" class="btn dl" id="dfDel" title="${T('이 결함 삭제', 'Delete this defect')}">🗑</button>` : ''}<span class="mu">${canX ? (stepOK ? T('노란 줄을 채우고 오른쪽 버튼으로 다음 단계', 'Fill the yellow rows, then press the step button') : tn >= 6 ? T('완료', 'Done') : T('다른 쪽 차례입니다 — 보기만', 'Other side’s turn — view only')) : T('보기 전용', 'Read only')}</span><span class="sp"></span>${AIC() && canX && tn <= 5 ? `<button type="button" class="btn" id="dfAi" title="비어 있는 칸만 AI가 한글·영문으로 채웁니다 (사무실 계정)">✨ AI 초안</button>` : ''}<button type="button" class="btn" id="dfFull">📄 ${T('출력', 'Print')}</button><button type="button" class="btn" id="dfLg">🕘 ${T('이력', 'Log')}</button>${(tn === 2 || tn === 4) && off ? `<button type="button" class="btn" id="bk${tn === 2 ? 1 : 3}">↩ ${T('보완 요청', 'Revise')}</button>` : ''}${EX ? `<button type="button" class="btn" id="goX">💾 ${T('기한 연장·번호 반영', 'Apply extension')}</button>` : ''}${canX ? `<button type="button" class="btn" id="dfSv">💾 ${T('저장', 'Save')}</button>` : ''}${stepOK && STEP ? `<button type="button" class="btn sv" id="${STEP[0]}">${STEP[1]}</button>` : ''}</div>`}</div>`);
      o.classList.add('sjform');
      try { window.SJUI.F.css(); window.SJUI.F.dirty.clear(); if (!NEW) window.SJUI.LG.mount(o.querySelector('.sjrd-c'), d, d.upd || d.ct); } catch (e2) { }
      const q = id2 => o.querySelector('#' + id2), val = id2 => (q(id2) || {}).value ? q(id2).value.trim() : '', sv = k => { const b = o.querySelector(`[data-seg="${k}"] button.on`); return b ? b.dataset.v : ''; }, ckv = nm => [...o.querySelectorAll(`[data-chk="${nm}"] input:checked`)].map(x => x.value);
      const deps = () => { if (q('f1o')) q('f1o').hidden = sv('src') !== 'oth'; if (q('f3o')) q('f3o').hidden = !ckv('cc').includes('oth');
        if (E1 && q('f1m')) { const no = sv('impact') === 'no'; q('f1m').disabled = no; if (no) q('f1m').value = ''; }
        if ((E2 || EX) && q('f2n')) { const sh = (sv('method') || meth) === 'ship'; q('f2n').disabled = sh; if (sh) q('f2n').value = ''; }
        if (E1) { const k = ckv('f1k'); /* 분류에 따라 ② 선급·기국 기본값은 회사 확인 때 */ }
        if (E2) { const cf = ckv('cf'), na = !cf.length || (cf.length === 1 && cf[0] === 'na'); if (q('f2c')) { q('f2c').disabled = na || onlyGen; if (na) q('f2c').value = ''; } } };
      deps();
      o.addEventListener('change', ev2 => { const x = ev2.target, box = x.closest('[data-chk]'); if (box && x.checked) { const nm = box.dataset.chk; if ((nm === 'f1k' && x.value === 'gen') || (nm === 'cf' && x.value === 'na')) box.querySelectorAll('input').forEach(y => { if (y !== x) y.checked = false; }); else if (nm === 'f1k' || nm === 'cf') { const z = box.querySelector(`input[value="${nm === 'f1k' ? 'gen' : 'na'}"]`); if (z) z.checked = false; } } deps(); });
      o.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-seg] button'); if (!b || b.disabled) return; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); deps(); });
      if (q('dfFull')) q('dfFull').onclick = () => { keep(); DEF.report(id); };
      { const ctx = () => defCtx(d, o); aiBind(o, DAIF, ctx); if (q('dfAi')) q('dfAi').onclick = () => aiFull(q('dfAi'), o, DAIF, ctx, DAIFULL); }
      if (q('dfAcc')) q('dfAcc').onclick = () => { if (window.SJACC && d.accId) window.SJUI.F.leave(() => { shut(true); SJACC.open(d.accId); }, saveDr); };
      o.querySelectorAll('[data-sg]').forEach(b => b.onclick = async () => { const k = b.dataset.sg, r = await sigPad(b.dataset.sgl, val('sgN_' + k) || (g[k] || {}).name || myNm()); if (!r) return; keep(); d.sigs = Object.assign({}, d.sigs || {}, { [k]: r }); if (k === 'dpa') d.sigs.dpa6 = r; (window.__dfDr[id] || {})['#sgN_' + k] = r.name; if (NEW) return window.sjDefFlow(id, d); d.upd = Date.now(); persist(); window.sjDefFlow(id); });
      const box1 = q('ph1'), box3 = q('ph3'); if (NEW) { d._ph = d._ph || []; memPh(box1, d._ph); } const p1 = () => { if (NEW) return; box1.innerHTML = E1 || (d.rph || []).length ? phHTML(d.rph || [], E1) : `<span class="muted">${T('사진 없음', 'No photo')}</span>`; phBindK(box1, db, d, E1, 'rph', p1); }, p3 = () => { box3.innerHTML = E3 || (d.fph || []).length ? phHTML(d.fph || [], E3) : `<span class="muted">${T('사진 없음', 'No photo')}</span>`; phBindK(box3, db, d, E3, 'fph', p3); }; p1(); p3();
      const keep = () => { const D0 = {}; o.querySelectorAll('textarea[id],input[id]').forEach(x => { if (!x.disabled && x.type !== 'checkbox') D0['#' + x.id] = x.value; }); o.querySelectorAll('[data-seg]').forEach(x => { const b = x.querySelector('button.on:not(:disabled)'); if (b) D0['@' + x.dataset.seg] = b.dataset.v; }); o.querySelectorAll('[data-chk]').forEach(x => { if (x.querySelector('input:not(:disabled)')) D0['%' + x.dataset.chk] = [...x.querySelectorAll('input:checked')].map(y => y.value); }); (window.__dfDr = window.__dfDr || {})[id] = D0; };
      { const D0 = (window.__dfDr || {})[id] || (canX && d.dr) || null; if (D0) { Object.entries(D0).forEach(([k, v]) => { if (k[0] === '#') { const x = o.querySelector(k); if (x && !x.disabled) x.value = v; } else if (k[0] === '%') { o.querySelectorAll(`[data-chk="${k.slice(1)}"] input:not(:disabled)`).forEach(y => y.checked = (v || []).includes(y.value)); } else { const g2 = o.querySelector(`[data-seg="${k.slice(1)}"]`); if (g2 && !g2.querySelector('button:disabled')) g2.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); } }); deps(); } }
      const done = msg => { if (!OW) { try { delete (window.__dfDr || {})[id]; } catch (e2) { } delete d.dr; } else { keep(); d.dr = (window.__dfDr || {})[id] || d.dr; } d.upd = Date.now(); persist(); toast(msg); try { render(); } catch (e2) { } try { window.SJACC && SJACC.linkSync && SJACC.linkSync(d); } catch (e2) { } window.sjDefFlow(id); };
      if (q('dfDel')) q('dfDel').onclick = async () => { if (!(await DEF.del(d.id))) return; o.remove(); DEF.closed(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
      const shut = keepPane => { o.remove(); DEF.closed(); try { window.SJUI.F.dirty.clear(); } catch (e2) { } if (C.embed && !keepPane) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
      const regNew = async () => { const sh = sv('ship') || d.ship, ti = val('f1e'); if (!ti) { toast(T('결함 기기명 (위치)를 적어 주세요', 'Enter the defective equipment')); return false; } if (sh !== d.ship) { d.ship = sh; d.no = nextNo(sh); }
        keep(); const D0 = (window.__dfDr || {})[id] || {}; d.title = ti; d.desc = val('f1t') || ti; d.found = val('f1f') || d.found; d.by = val('f1b') || d.by; const sc = sv('src') || 'self', kc = ckv('f1k'); d.steps[0] = Object.assign({}, d.steps[0], { d: d.found, by: d.by, f: Object.assign({}, f(0), { src: sc, srcO: sc === 'oth' ? val('f1o') : '', inc: sv('inc') || '' }) }); d.cat = kc.length ? kc : ['gen'];
        delete d._new; if ((d._ph || []).length) { d.rph = [...(d.rph || []), ...(await memPhPut(d._ph, d.ship))]; } delete d._ph; d.dr = D0; d.reg = 1; syncSev(d); await DEF.put(d); try { DEF.changed && DEF.changed(); } catch (e2) { } return true; };
      const saveDr = async () => { if (NEW) return void (await regNew()); keep(); const D0 = (window.__dfDr || {})[id]; if (D0 && canX) { d.dr = D0; await DEF.put(d); } };
      const leave = () => window.SJUI.F.leave(shut, saveDr);
      if (q('dfX')) q('dfX').onclick = async () => { let dirty0 = false; try { dirty0 = window.SJUI.F.dirty.get(); } catch (e2) { } if (dirty0 && !(await window.SJUI.ask(T('작성 중인 결함을 등록하지 않고 닫을까요?', 'Close without registering?'), { ok: T('닫기', 'Close'), danger: true }))) return; shut(); };
      if (q('dfReg')) q('dfReg').onclick = async () => { if (await regNew()) { toast(T('등록했습니다 — ', 'Registered — ') + fullNo(DBX(d), d)); window.sjDefFlow(d.id); } };
      q('dfBk').onclick = NEW ? () => q('dfX').click() : leave; if (q('dfSv')) q('dfSv').onclick = async () => { await saveDr(); try { window.SJUI.F.dirty.clear(); } catch (e2) { } toast(T('저장했습니다 — 단계는 오른쪽 버튼으로 넘깁니다', 'Saved')); };
      if (q('dfLg')) q('dfLg').onclick = () => window.SJUI.LG.open(d, fullNo(db, d));
      window.sjLeave = cb => window.SJUI.F.leave(() => { shut(); cb && cb(); }, saveDr);
      const now = () => typeof nowStr === 'function' ? nowStr() : new Date().toISOString();
      /* 서명 칸: 이름은 늘 기록 · 서명 그림은 본선 계정이 보낼 때만 꼭 필요 (사무실은 이름만으로 넘어감) */
      const sgSet = (k, dflt) => { const nm = val('sgN_' + k) || (g[k] || {}).name || dflt || ''; if (!nm) return null; const x = Object.assign({}, (d.sigs || {})[k] || {}); if (x.name !== nm) { x.name = nm; if (!x.at) x.at = now(); } d.sigs = Object.assign({}, d.sigs || {}, { [k]: x }); return x; };
      const needSig = (keys, msg) => { if (OFF()) return true; const G = d.sigs || {}; if (keys.every(k => G[k] && G[k].img)) return true; toast(msg); return false; };
      const back = async to => { const m = await window.SJUI.askText(T('본선에 보완 요청할 내용을 적어 주세요', 'What should the ship revise?'), { title: T('보완 요청', 'Ask to revise'), ok: T('보완 요청', 'Send back') }); if (m == null) return; if (!String(m).trim()) return toast(T('보완할 내용을 적어 주세요', 'Enter what to revise'));
        if (to === 1) { d.steps.length = 2; } else { d.fl = Object.assign({}, d.fl || {}, { done: 0 }); } d.fl = Object.assign({}, d.fl || {}, { back: { to, msg: String(m).trim(), at: Date.now() } }); ev(d, 'back' + to, String(m).trim()); done(T('본선에 보완 요청했습니다', 'Sent back to ship')); };
      if (q('bk1')) q('bk1').onclick = () => back(1); if (q('bk3')) q('bk3').onclick = () => back(3);
      if (q('go1')) q('go1').onclick = async () => { const t = val('f1t'), ti = val('f1e'), sc = sv('src'), kc = ckv('f1k');
        if (!sc) return toast(T('결함 출처를 고르세요', 'Choose the defect source')); if (sc === 'oth' && !val('f1o')) return toast(T('기타 출처를 적어 주세요', 'Specify the source')); if (!ti) return toast(T('결함 기기명 (위치)를 적어 주세요', 'Enter the defective equipment')); if (!kc.length) return toast(T('결함 분류를 고르세요', 'Choose the category'));
        if (!sv('inc')) return toast(T('사고 연계를 고르세요', 'Choose incident related')); if (!t) return toast(T('결함 내용을 적어 주세요', 'Enter the description')); if (!sv('impact')) return toast(T('안전운항 영향을 고르세요', 'Choose the safety impact')); if (sv('impact') === 'yes' && !val('f1m')) return toast(T('임시 경감조치를 적어 주세요', 'Enter the interim mitigating action'));
        if (!needSig(['ce1', 'master1'], T('책임 부서장·선장 서명이 필요합니다', 'Head of Dept. and Master signatures required'))) return;
        if (NEW) { const sh = sv('ship') || d.ship; if (sh !== d.ship) { d.ship = sh; d.no = nextNo(sh); } delete d._new; d.reg = 1; if ((d._ph || []).length) { d.rph = [...(d.rph || []), ...(await memPhPut(d._ph, sh))]; } delete d._ph; }
        const inc = sv('inc') === 'yes', now0 = now(), td0 = td(), fd = val('f1f') || d.found || td0, rd = val('f1r') || td0, a1 = sgSet('ce1'), a2 = sgSet('master1');
        d.found = fd; d.title = ti; d.by = val('f1b') || d.by || ''; d.desc = t; d.cat = kc; delete d.criM;
        d.steps[0] = Object.assign({}, d.steps[0] || {}, { d: fd, by: d.by, f: Object.assign({}, f(0), { src: sc, srcO: sc === 'oth' ? val('f1o') : '', inc: inc ? 'yes' : 'na' }) });
        d.steps[1] = Object.assign({}, d.steps[1] || {}, { d: rd, by: (a1 && a1.name) || myNm(), t, at: now0, f: Object.assign({}, f(1), { impact: sv('impact'), mitig: sv('impact') === 'yes' ? val('f1m') : '' }) });
        d.steps[2] = { d: rd, by: (a2 && a2.name) || myNm(), t: '', at: now0, f: {} }; d.steps.length = 3; syncSev(d); d.fl = Object.assign({}, d.fl || {}, { back: null }); ev(d, 'report');
        if (inc && !d.accId && window.SJACC && SJACC.fromDef) { try { await SJACC.fromDef(d, true); } catch (e2) { console.warn('acc link', e2); } }
        done(T('회사로 보고했습니다', 'Reported to office')); };
      if (q('go2')) q('go2').onclick = () => { const tg = val('f2d'), cf = ckv('cf'), m0 = sv('method'); if (!m0) return toast(T('수리 방법을 고르세요', 'Choose repair method')); if (!tg) return toast(T('조치 기한을 넣으세요', 'Enter target date')); if (!cf.length) return toast(T('선급·기국 보고를 고르세요 (해당없음 포함)', 'Choose class/flag notification (or N/A)'));
        const a = sgSet('tst', myNm()), now0 = now(), td0 = td(), nm = (a && a.name) || myNm(), cd = cf.some(x => x !== 'na') ? (val('f2c') || td0) : '';
        d.steps[2] = Object.assign({}, d.steps[2] || { d: td0 }, { t: val('f2t'), by: (d.steps[2] || {}).by || nm, at: now0, f: Object.assign({}, f(2), { ack: val('f2a') || td0, target: tg, tgX: val('f2x'), method: m0, rrNo: m0 === 'ship' ? '' : val('f2n') }) });
        d.steps[3] = { d: td0, by: nm, t: '', at: now0, f: { cls: cf.includes('class') ? 'req' : 'na', clsD: cf.includes('class') ? cd : '', flg: cf.includes('flag') ? 'req' : 'na', flgD: cf.includes('flag') ? cd : '' } }; d.fl = Object.assign({}, d.fl || {}, { back: null }); ev(d, 'confirm'); done(T('본선에 지시했습니다', 'Sent to ship')); };
      if (q('goX')) q('goX').onclick = () => { d.steps[2].f = Object.assign({}, f(2), { tgX: val('f2x'), rrNo: meth === 'ship' ? '' : val('f2n') }); ev(d, 'ext'); done(T('반영했습니다', 'Applied')); };
      if (q('go3')) q('go3').onclick = () => { const t = val('f3t'), cc = ckv('cc'); if (!cc.length) return toast(T('결함 원인을 고르세요', 'Choose the cause')); if (cc.includes('oth') && !val('f3o')) return toast(T('기타 원인을 적어 주세요', 'Specify the other cause')); if (!t) return toast(T('조치 내용을 적어 주세요', 'Enter the action taken')); if (!val('f3p')) return toast(T('예방조치를 적어 주세요', 'Enter the preventive action'));
        if (!needSig(['ce'], T('조치 완료자 서명이 필요합니다', 'Completed-by signature required'))) return;
        const a = sgSet('ce'), now0 = now(), dd = val('f3d') || td(), nm = (a && a.name) || myNm();
        d.steps[4] = Object.assign({}, d.steps[4] || {}, { d: dd, by: nm, t, at: now0, f: Object.assign({}, f(4)) });
        d.steps[5] = Object.assign({}, d.steps[5] || {}, { d: dd, by: nm, t: '', at: now0, f: Object.assign({}, f(5), { cc, ccO: cc.includes('oth') ? val('f3o') : '', pa: val('f3p') }) });
        d.fl = Object.assign({}, d.fl || {}, { done: 1, cause: cc.map(k => k === 'oth' ? val('f3o') : CCN[k][0]).join(', '), back: null }); ev(d, 'done'); done(T('회사로 완료 보고했습니다', 'Completion reported')); };
      if (q('go4')) q('go4').onclick = async () => { if (!mSig) return toast(T(mMiss.join('·') + ' 서명(손 서명)이 있어야 D.P 종결할 수 있습니다', 'Signatures required: ' + mMiss.join(', '))); if (!sv('sim')) return toast(T('동종 결함을 고르세요', 'Choose similar defect'));
        if ((f(3).cls === 'req' && !f(3).clsD) || (f(3).flg === 'req' && !f(3).flgD)) return toast(T('선급·기국 보고일을 먼저 넣으세요 (② 회사 확인)', 'Enter class/flag report date first'));
        if (!(await window.SJUI.ask(T('이 결함을 종결할까요?\n종결 뒤에는 유효성 검증 차례가 됩니다.', 'Close this defect? Effectiveness verification follows.'), { ok: T('종결', 'Close') }))) return;
        sgSet('tstl'); const a = sgSet('dpa', myNm()); const cd = val('f4d') || td(); d.steps[6] = { d: cd, by: (a && a.name) || myNm(), t: '', at: now(), f: Object.assign({}, f(6), { sim: sv('sim'), circ: sv('sim') === 'yes' ? 'done' : 'na' }) }; d.st = 'closed'; delete d.rev; d.eff = Object.assign({ tg: addM(cd, 3) }, d.eff || {}); ev(d, 'close'); done(T('종결했습니다 — 유효성 검증 차례', 'Closed — verification next')); };
      if (q('go5')) q('go5').onclick = async () => { const r = sv('vr'); if (!val('f5t')) return toast(T('검증 내용을 적어 주세요', 'Enter verification contents')); if (!r) return toast(T('검증 결과를 고르세요', 'Choose the result'));
        const a = sgSet('ver', myNm()), E = { tg: val('f5a'), tg2: val('f5b'), t: val('f5t'), r, d: val('f5d') || td(), by: (a && a.name) || myNm() };
        if (r === 'no') { if (!(await window.SJUI.ask(T('무효 — 결함을 다시 열고 본선에 재조치를 요청할까요?', 'Not effective — reopen for re-action?'), { ok: T('재조치 요청', 'Reopen') }))) return; d.effH = [...(d.effH || []), E]; delete d.eff; d.st = 'open'; d.steps.length = 5; d.fl = Object.assign({}, d.fl || {}, { done: 0, back: { to: 3, msg: T('유효성 검증 무효 — 재조치', 'Verification not effective — re-action') + ': ' + E.t, at: Date.now() } }); ev(d, 'reopen', E.t); done(T('다시 열었습니다 — 본선 재조치 차례', 'Reopened for re-action')); return; }
        d.eff = E; ev(d, 'verify'); done(T('유효성 검증을 저장했습니다', 'Verification saved')); }; };
    const phBindK = (box, db, d, can, key, after) => { phFill(box); box.onclick = async e => { const b = e.target.closest('[data-sjph]'); if (b) { const L = await pick(b.dataset.sjph === 'cam'); if (!L.length) return; const ids = []; for (const x of L) ids.push(await phPut(x, db.ship.name)); d[key] = [...(d[key] || []), ...ids]; d.upd = Date.now(); persist(); after(); return; }
        const x = e.target.closest('[data-sjpx]'); if (x) { e.stopPropagation(); if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; d[key] = (d[key] || []).filter(i => i !== x.dataset.sjpx); d.phx = [...new Set([...(d.phx || []), x.dataset.sjpx])]; d.upd = Date.now(); persist(); after(); return; }
        const im = e.target.closest('img[data-sjpi]'); if (im) view(im.dataset.sjpi); }; };

    const st = document.createElement('style'); st.textContent = `.sjph5{margin:10px 16px 14px;padding:10px 12px;border:1px dashed #C9D1DD;border-radius:12px;background:#FAFBFD}.sjph-h{font-weight:800;font-size:14px;margin-bottom:6px}.sjph-h small{font-weight:400;color:#5B6578;margin-left:6px}
.sjph-r{display:flex;gap:8px;margin-bottom:6px}.sjph-t{display:flex;flex-wrap:wrap;gap:8px}.sjph-i{position:relative;width:92px;height:92px;border-radius:10px;overflow:hidden;background:#EEF1F5}.sjph-i img{width:100%;height:100%;object-fit:cover;cursor:zoom-in}.sjph-i i{position:absolute;top:3px;right:3px;background:rgba(0,0,0,.55);color:#fff;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;cursor:pointer}
.sjph-v{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;padding:16px}.sjph-v img{max-width:100%;max-height:100%;border-radius:8px}.sjph-v p{color:#fff}
.sjrd{position:fixed;inset:0;z-index:1500;background:var(--sj-bg,#F3F5F9);overflow:auto;padding:16px}.sjrd-c{max-width:840px;margin:0 auto;background:#fff;border:1px solid #DDE3EC;border-radius:16px;padding:16px 18px}
.sjrd-h{font-weight:800;font-size:18px;margin-bottom:6px}.sjrd-h small{display:block;font-weight:400;font-size:12.5px;color:#5B6578}.sjrd label{display:block;font-weight:800;font-size:14px;margin:12px 0 5px}.sjrd label em{font-style:normal;font-weight:400;font-size:12px;color:#5B6578;margin-left:4px}
.sjrd input,.sjrd select,.sjrd textarea{width:100%;box-sizing:border-box;border:1px solid #C9D1DD;border-radius:10px;padding:9px 11px;font:inherit;font-size:15px;background:#fff}.sjrd textarea{min-height:84px}.sjrd input#rdO{margin-top:6px}
.sjrd-g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:600px){.sjrd-g{grid-template-columns:1fr}}.sjrd-b{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}.sjrd-b .btn{height:44px;justify-content:center;font-weight:800}
.sjrd-e{color:#C62828;font-weight:700;margin:8px 0 0;min-height:1em}.sjrd-x{border:1px solid #DDE3EC;border-radius:10px;padding:10px 12px;background:#F7F9FC;font-size:15px;line-height:1.5}.sjrd-x small{display:block;color:#5B6578;font-size:13px;margin-top:4px}`; document.head.appendChild(st);
    const st2 = document.createElement('style'); st2.textContent = `.dff .dft{display:flex;gap:4px;margin:8px 0 10px;overflow-x:auto}.dff .dft span{flex:0 0 auto;white-space:nowrap;text-align:center;font-size:12.5px;font-weight:800;padding:7px 8px;border-radius:999px;background:#EEF1F5;color:#5B6578}.dff .dft span.on{background:#FFF3C4;color:#7A5A00}.dff .dft span.ok{background:#E3F6EA;color:#1E7A43}
.dfc{border:1px solid #DDE3EC;border-radius:12px;margin:8px 0;background:#fff}.dfc.on{border:2px solid #F0C64B}.dfc>summary{list-style:none;cursor:pointer;padding:12px 14px;font-weight:800;font-size:15px}.dfc>summary::-webkit-details-marker{display:none}.dfc>summary small{font-weight:400;color:#5B6578;margin-left:6px}.dfc>summary .dfok{color:#1E7A43;font-weight:900;margin-left:4px}.dfb{padding:0 14px 14px}
.dfr{display:block!important;padding:6px 0;border-bottom:1px dashed #E3E8EF;text-align:left!important}.dfr>span{display:block!important;font-size:12.5px;color:#5B6578;text-align:left!important;margin:0!important;width:auto!important}.dfr>b{display:block!important;font-weight:600;font-size:14.5px;text-align:left!important}.dfseg{display:flex;border:1px solid #C9D1DD;border-radius:10px;overflow:hidden}.dfseg button{flex:1;border:0;background:#fff;padding:10px 6px;font-weight:700;font-size:14px}.dfseg button.on{background:#14244A;color:#fff}
.dfsg-r{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.dfsg-w{flex:1;min-width:140px;border:1px solid #DDE3EC;border-radius:10px;padding:8px}.dfsg small{display:block;color:#5B6578;font-size:12px}.dfsg img{max-height:54px;max-width:100%;display:block;margin:2px 0}.dfsg-w .btn{margin-top:6px;width:100%;justify-content:center}
.dfad{display:flex;align-items:center;gap:8px;margin:8px 0 0;font-size:14px;flex-wrap:wrap}.dfad>span{color:#5B6578;min-width:110px}.dfad>b{font-weight:700}.dfade{border:1px solid #C9D1DD;background:#fff;border-radius:8px;padding:2px 9px;cursor:pointer;font-size:13px;color:#1D5FAE}.dfad input{flex:1;min-width:150px;max-width:220px}.dfad [hidden]{display:none!important}
.dfcatw{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 8px}.dfcat{display:inline-flex;align-items:center;border-radius:999px;padding:2px 10px;font-size:12.5px;font-weight:800;background:#EEF1F6;color:#4A5568}.dfcat.k-e{background:#FDECEC;color:#C62828}.dfcat.k-w{background:#FFF6D6;color:#8A6400}.dfcat.sp{background:#C62828;color:#fff}
.dfsp{border:1.5px solid #E8A0A0;background:#FFF7F7;border-radius:12px;padding:10px 12px;margin:10px 0}.dfsp>b{display:block;color:#B42318}.dfsp>small{display:block;color:#5B6578;font-size:12.5px;margin-top:4px;line-height:1.5}.dfmore{margin:10px 0}.dfmore>summary{cursor:pointer;font-weight:700;color:#1D5FAE}
.sjrd .dfchk{display:flex;align-items:center;gap:8px;font-weight:600}.sjrd .dfchk input{width:auto}
.dfgo{width:100%;margin-top:14px;height:46px;justify-content:center;font-weight:800}.dfbtn{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.dfbtn .btn{height:44px;justify-content:center;font-weight:800}.dfwarn{background:#FFF6D6;border:1px solid #F0D98A;color:#7A5A00;border-radius:10px;padding:8px 10px;margin:4px 0 8px;font-weight:700;font-size:13.5px}.dfwarn.i{background:#EEF4FF;border-color:#C9D9F5;color:#1E3A7A}
.sjsp{position:fixed;inset:0;z-index:2100;background:rgba(10,20,40,.45);display:flex;align-items:flex-end;justify-content:center}.sjsp-c{background:#fff;width:min(560px,100%);border-radius:16px 16px 0 0;padding:16px}.sjsp-c label{display:block;font-weight:800;font-size:13.5px;margin:10px 0 4px}.sjsp-c input{width:100%;box-sizing:border-box;border:1px solid #C9D1DD;border-radius:10px;padding:9px 11px;font-size:15px}.sjsp-c canvas{width:100%;height:180px;border:1px dashed #9AA6B8;border-radius:12px;touch-action:none;background:#FAFBFD}.sjsp-b{display:flex;gap:8px;margin-top:10px}`; document.head.appendChild(st2);

    const st5 = document.createElement('style'); st5.textContent = `
.sjrd.sjform{padding:0 0 24px}.sjtop{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;border-bottom:1px solid #DDE3EC;padding:10px 18px;margin-bottom:14px}.sjtop .sjtt{font-weight:800;font-size:17px;color:#1B2A4A}.sjtop .sjtt small{display:block;font-weight:500;font-size:12.5px;color:#5B6578;max-width:520px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sjtop .dft{margin:0 0 0 auto!important}
.sjrd-c.wide{max-width:1180px;padding:0;border:0;background:none;box-shadow:none}.sjrd-c.wide>.lgln{margin:0 0 10px}
.ncpap{background:#fff;border:1px solid #CBD3DF;border-radius:6px;box-shadow:0 2px 10px rgba(20,35,60,.06);padding:22px 26px 18px;margin:0 0 14px}
.ncph{display:flex;align-items:flex-end;gap:16px;border-bottom:2px solid #1B2A4A;padding-bottom:10px;margin-bottom:12px}.ncph>div:first-child{flex:1}.ncph h2{margin:0;font-size:21px;letter-spacing:.5px}.ncph small{display:block;font-style:italic;color:#4A5568;font-size:12.5px;margin-top:2px}.ncph .ncno{font-size:13px;color:#4A5568;white-space:nowrap}.ncph .ncno b{font-size:16px;color:#1B2A4A;margin-left:4px}
table.ncft{width:100%;border-collapse:collapse;table-layout:fixed}table.ncft th,table.ncft td{border:1px solid #9AA6B8;vertical-align:top;padding:8px 10px;text-align:left}table.ncft th{background:#F3F5F9;font-size:14px;font-weight:800;color:#1B2A4A}table.ncft th i{display:block;font-weight:400;font-style:italic;font-size:11.5px;color:#5B6578;margin-top:2px}table.ncft th .rq{color:#C0392B}
table.ncft tr.sec th{background:#1B2A4A;color:#fff;font-size:14.5px;padding:7px 10px}table.ncft tr.sec th i{display:inline;color:#C9D3E6;margin-left:6px}table.ncft tr.sec th span{float:right;font-weight:600;font-size:12.5px;color:#C9D3E6}
table.ncft tr.now th{background:#FFF4CC;box-shadow:inset 4px 0 0 #E0A100}table.ncft tr.now td{background:#FFFCF0}
table.ncft td .i{width:100%;box-sizing:border-box;margin:0;border:1px solid #C9D1DD;border-radius:8px;padding:8px 10px;font:inherit;font-size:14.5px;background:#fff}table.ncft td textarea.i{min-height:64px;resize:vertical}table.ncft td .i:disabled{background:transparent;border-color:transparent;color:#1D2433;opacity:1;-webkit-text-fill-color:#1D2433;padding-left:2px;resize:none}table.ncft td input.dt{max-width:200px}table.ncft td .ncv0{font-size:15px}
.ncchips{display:flex;flex-wrap:wrap;gap:6px;background:none!important;border:0!important;padding:0!important;margin:0!important}.ncchips button{border:1px solid #C9D1DD!important;background:#fff!important;border-radius:999px!important;padding:6px 13px!important;font-weight:700;font-size:13.5px;color:#1D2433!important;flex:none!important;height:auto!important}.ncchips button.on{background:#1B2A4A!important;color:#fff!important;border-color:#1B2A4A!important}.ncchips button:disabled:not(.on){display:none}.ncchips button:disabled.on{background:transparent!important;color:#1D2433!important;border-color:transparent!important;padding-left:0!important}
.ncsgr{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px}.ncsgr img{height:40px;max-width:160px;object-fit:contain;border-bottom:1px solid #9AA6B8}.ncsgr small{font-size:12px;color:#5B6578}
.sjform .dfchks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 16px}.sjform .dfchks .dfchk{display:flex;align-items:flex-start;gap:8px;margin:0;font-weight:600;font-size:14px}.sjform .dfchks .dfchk input{width:auto;margin-top:3px}.sjform .dfchks i{display:block;font-weight:400;font-size:12px;color:#5B6578}.sjform .dfchks input:disabled+span{opacity:.55}.sjform .dfchks input:checked:disabled+span{opacity:1}
.dfdr{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap}.dfdr label{display:flex;flex-direction:column;gap:3px;margin:0!important;font-weight:400}.dfdr small{font-size:12px;color:#5B6578;font-weight:600}.dfdr>span{padding-bottom:9px;color:#5B6578}
.sjform .sjbar{position:sticky;bottom:0}@media(min-width:900px){body.rail .sjrd.sjform{left:var(--sjr-w,248px)}}`; document.head.appendChild(st5);
  /* ---- 결함 자료 API ---- */
  const dStep = d => { for (let i = 0; i < 7; i++) if (!(d.steps || [])[i]) return i; return 7; };
  /* v97.14: 앱 모양 확인 창 (방선 보고서와 같은 모양) */
  const askBox = (msg, okTxt) => window.SJUI.ask(msg, { ok: okTxt || T('삭제', 'Delete'), danger: true }); /* 앱 공통 확인 창 */
  const canDel = d => { if (!d || d.del || d.st === 'closed' || d.vref || d.hid) return false; try { if (U.perm && U.perm() === 'ceo') return false; } catch (e) { } return OFF() || dTurn(d) <= 1; };
  const DEF = window.SJDEF = {
    canDel: id => canDel(D[id]),
    async del(id) { const d = D[id]; if (!canDel(d)) { toast(T('이 결함은 지울 수 없습니다 (종결·방선 지적·회사 확인 뒤)', 'Cannot delete')); return false; }
      if (!(await askBox(T(`${d.ship} ${d.no || ''} 결함을 삭제할까요?\n관리대장에서 사라지고, 다른 기기에서도 지워집니다. 번호는 다음 등록 때 다시 씁니다.`, 'Delete this defect?')))) return false;
      d.del = Date.now(); d.dno = d.no || ''; await DEF.put(d); toast(T('결함을 삭제했습니다', 'Deleted')); try { render(); } catch (e) { } return true; },
    ready: () => READY, get: id => D[id] || null, list: () => Object.values(D).filter(live), dev: DEV,
    make(ship, o) { const e = EQL(ship).find(x => x.id === o.eq) || {}, at = nowStr(), t = Date.now();
      return { id: 'DF' + t.toString(36) + Math.random().toString(36).slice(2, 6), v: 2, ship, no: nextNo(ship), eq: o.eq || '', eqN: e.name ? ((e.sfi ? e.sfi + ' ' : '') + e.name) : '', code: '', hid: '', title: o.title, desc: o.desc || '', found: o.found, by: o.by || '', sev: o.sev || 'B', cri: !!e.cri, st: 'open', reg: 1, ct: t, upd: t, cdev: DEV,
        steps: [{ d: o.found, by: o.by || '', t: o.desc || o.title, at, f: { src: o.src || 'self', srcO: o.srcO || '', inc: o.incNo ? 'yes' : 'na', incNo: o.incNo || '' } }] }; },
    async put(d, quiet) { if (!quiet) dLog(d); d.upd = Math.max(Date.now(), (d.upd || 0) + 1); D[d.id] = d; try { await IDB.put('d', d); } catch (e) { console.warn('def put', e); } if (!quiet) { dirty(); out(); } },
    changed() { out(); render(); }, flush: () => out(),
    closed() { CUR = null; out(); render(); },
    open(id) { if (!D[id]) { toast(T('결함을 찾지 못했습니다 — 동기화 후 다시', 'Defect not found — sync and retry')); return; } window.sjDefFlow(id); },
    newForm(ship, pre) { if (readonly()) return toast(T('보기 전용 계정입니다', 'Read-only account')); window.sjRegDefNew(ship || '', pre); },
    no: d => d ? fullNo(DBX(d), d) : '', turn: d => dTurn(d),
    report: id => report(id) };
  /* ---- 관리대장 목록·요약 (sejul_reg_def · sejul_sum_reg · 방선 지적 번호 sejul_vdef_map) ---- */
  const rowOf = d => { const S = d.steps || [], k = dStep(d), s6 = S[6], c = (() => { try { return dCat(d); } catch (e) { return null; } })(), f3 = ((S[3] || {}).f) || {}, f0 = ((S[0] || {}).f) || {}, L = (d.fl && d.fl.ev) || [], rp = L.filter(x => x.k === 'report').pop(), tn = dTurn(d);
    const w24 = d.st === 'closed' ? '' : tn === 1 && d.found && Date.now() - Date.parse(d.found + 'T00:00:00') > 864e5 ? 'S' : tn === 2 && rp && Date.now() - rp.at > 864e5 ? 'O' : '', x = L[L.length - 1];
    return { id: d.id, ship: d.ship, no: d.no || '', t: String(d.title || '').replace(/\s+/g, ' ').slice(0, 120), eq: String(d.eqN || '').slice(0, 60), sev: d.sev || 'B', cri: c && c.cri ? 1 : 0, date: d.found || '', step: k, st: d.st === 'closed' ? 'closed' : 'open', cdate: d.st === 'closed' && s6 ? (s6.d || '') : '',
      rd: (S[1] || {}).d || '', wl: d.st === 'closed' && (d.eff || {}).d ? [] : [['ce1', '책임 부서장'], ['master1', '선장'], ['tst', '공무 감독'], ['ce', '조치 완료자'], ['tstl', '공무팀장'], ['dpa', 'D.P']].filter(([k2]) => !((d.sigs || {})[k2] && d.sigs[k2].img)).map(x => x[1]), src: d.vref ? 'vst' : f0.src || '', job: d.hid ? 1 : 0, rid: d.vref ? d.vref.rid : '', fid: d.vref ? d.vref.fid : '', vdone: d.vdone || '', vver: d.vver || '', ph: (d.rph || []).length + (d.fph || []).length, s5: (S[4] || {}).d || '', turn: tn, due: (((S[2] || {}).f) || {}).tgX || (((S[2] || {}).f) || {}).target || '', vp: tn === 5 ? 1 : 0, vdt: (d.eff && d.eff.r === 'ok' && d.eff.d) || '', fno: fullNo(DBX(d), d), accId: d.accId || '', back: (d.fl && d.fl.back) ? 1 : 0,
      cat: c ? c.cats : [], sp: c && c.special ? 1 : 0, fbk: c ? c.src : '', srcO: f0.srcO || '', cls: f3.cls === 'req' ? (f3.clsD || '?') : '', flg: f3.flg === 'req' ? (f3.flgD || '?') : '', inc: (window.SJACC && d.accId && SJACC.get(d.accId) ? SJACC.no(SJACC.get(d.accId)) : '') || f0.incNo || (f0.inc === 'yes' ? '?' : ''), w24, ev: x ? [x.k, x.at] : null }; };
  const out = () => { try { const ms = OFF() ? '' : myShip(), L = DEF.list().filter(d => !ms || d.ship === ms), rows = L.map(rowOf).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.no || '').localeCompare(a.no || ''));
      localStorage.setItem('sejul_reg_def', JSON.stringify({ at: Date.now(), mode: OFF() ? 'admin' : 'ship', ships: [...new Set(rows.map(r => r.ship))], rows, src: 'def' }));
      const ships = {}; L.forEach(d => { const v = d.ship; if (!v) return; const s = ships[v] = ships[v] || { def: 0, defA: 0, O: [], S: [], D: [], DFE: [] }; if (d.st === 'closed' && dTurn(d) === 5) s.O.push(['def', d.id, T('결함 ⑤ 유효성 검증 (D.P)', 'Defect ⑤ effectiveness (D.P)'), `${d.no} ${d.title}`]); if (d.st !== 'closed') { s.def++; try { if (dCat(d).special) s.defA++; } catch (e) { } const tn = dTurn(d), t = `${d.no} ${d.title}`, bk = (d.fl || {}).back;
          if (tn === 1) s.S.push(['def', d.id, T('결함 ① 본선 보고 (24시간)', 'Defect ① report (24 h)') + (bk ? ' — ' + T('보완 요청', 'revise') : ''), t]);
          if (tn === 2) s.O.push(['def', d.id, T('결함 ② 회사 확인 — 본선 보고 접수', 'Defect ② office review'), t]);
          if (tn === 3) s.S.push(['def', d.id, T('결함 ③ 조치 결과 보고', 'Defect ③ result of action') + (bk ? ' — ' + T('보완 요청', 'revise') : ''), t]);
          if (tn === 4) s.O.push(['def', d.id, T('결함 ④ 종결 — 공무팀장·D.P 서명', 'Defect ④ close — TST leader / D.P'), t]); }
        const E = (d.fl && d.fl.ev) || [], e = E[E.length - 1]; if (OFF() && e && ['confirm', 'back1', 'back3', 'close'].includes(e.k) && Date.now() - e.at < 3 * 864e5) s.DFE.push([d.id, `${v} ${d.no} ${String(d.title || '').slice(0, 50)}`, e.k, e.at, String(e.msg || '').slice(0, 80)]); });
      Object.values(ships).forEach(s => { s.D = s.O.slice(0, 30).map(x => [x[1], x[2], x[3]]); s.O = s.O.slice(0, 15); s.S = s.S.slice(0, 15); s.DFE = s.DFE.slice(-30); });
      localStorage.setItem('sejul_sum_reg', JSON.stringify({ at: Date.now(), mode: OFF() ? 'admin' : 'ship', ships }));
      const m = {}; DEF.list().forEach(d => { if (d.vref && d.no) m[d.id] = fullNo(DBX(d), d); }); const js = JSON.stringify(m); if (localStorage.getItem('sejul_vdef_map_h') !== js) { localStorage.setItem('sejul_vdef_map', JSON.stringify({ at: Date.now(), m })); localStorage.setItem('sejul_vdef_map_h', js); }
    } catch (e) { console.warn('def out', e); } };
  /* ---- 외항선 방선 '설비 결함 Defect' 지적 → 결함 자동 등록 (id = VD_보고서_지적 → 여러 사무실 기기가 만들어도 하나) ---- */
  const vdef = async () => { if (!OFF() || readonly()) return 0; let V = null; try { V = JSON.parse(localStorage.getItem('sejul_vdef') || 'null'); } catch (e) { } let ch = 0;
    for (const x of ((V && V.rows) || [])) { const d0 = D[x.key];
      if (x.del) { if (d0 && live(d0)) { d0.del = Date.now(); d0.vauto = 1; d0.dno = d0.no || ''; await DEF.put(d0, true); ch++; } continue; }   /* v97.16: 방선 보고서에서 지적을 지우거나 구분을 바꾸면 진행 단계와 상관없이 함께 지움 */
      if (d0 && d0.del && d0.vauto) { d0.del = 0; d0.vauto = 0; d0.rev = Date.now(); await DEF.put(d0, true); ch++; continue; }   /* 다시 '결함'으로 바꾸면 되살림 */
      if (d0) { if (d0.vdone !== (x.done || '') || d0.vver !== (x.ver || '')) { d0.vdone = x.done || ''; d0.vver = x.ver || ''; await IDB.put('d', d0); } continue; }
      const t1 = String(x.title || String(x.desc || '').split('\n')[0] || '').trim().slice(0, 80) || T('방선 지적 결함', 'Visit finding defect');
      const d = DEF.make(x.ship, { eq: '', title: t1, desc: x.desc || t1, found: x.date || td(), by: x.by || T('감독', 'Superintendent'), src: 'office', srcO: T('감독 방선 (외항선)', 'Superintendent visit (foreign)') });
      d.id = x.key; d.vref = { rid: x.rid, fid: x.fid }; d.vdone = x.done || ''; d.vver = x.ver || ''; await DEF.put(d, true); ch++; }
    if (ch) { dirty(); out(); } return ch; };   /* v97.14: 번호 지도(sejul_vdef_map)를 바로 갱신 → 방선 지적 카드에 결함 번호 표시 */
  /* ---- 서버 동기화 (도구 'def') ---- */
  const A = { tool: 'def', pc: () => C.get('pcname') || 'device',
    files(m) { const ship = m && m.role === 'ship' ? m.ship : null, out2 = [], pushed = (() => { try { return JSON.parse(localStorage.getItem('sejul_cloud_def_pushed') || '{}'); } catch (e) { return {}; } })();
      Object.values(D).forEach(d => { if (!d.ship || (ship && d.ship !== ship)) return; out2.push({ name: `DEF_${d.id}_${DEV}.json`, ship: d.ship, core: d, obj: { kind: 'SEJUL-DEF', v: 1, d } }); });
      const keep = []; for (const id of pend()) { const nm = `DEFP_${id}_${DEV}.json`; if (pushed[nm]) continue; keep.push(id); const o = PHM.get(id); if (!o) continue; if (ship && o.ship !== ship) continue; out2.push({ name: nm, ship: o.ship, core: id, obj: { kind: 'SEJUL-DEFP', id, ship: o.ship, data: o.data } }); }
      if (keep.length !== pend().length) pendSet(keep); (DEF.ext || []).forEach(x => { try { out2.push(...(x.files(m) || [])); } catch (e) { console.warn('ext files', e); } }); return out2; },
    async apply(o) { if (!o) return 0; const m = U.me ? U.me() : null;
      if (o.kind === 'SEJUL-DEFP') { if (!o.id || !o.data) return 0; try { const a = await PDB.get(o.id); if (!a) await PDB.put({ id: o.id, ship: o.ship, data: o.data, at: Date.now() }); } catch (e) { } return 0; }
      for (const x of (DEF.ext || [])) { if (x.kind && x.kind(o)) return x.apply(o, m); }
      if (o.kind !== 'SEJUL-DEF' || !o.d || !o.d.id) return 0; const b = o.d; if (m && m.role === 'ship' && b.ship !== m.ship) return 0;
      const a = D[b.id], r = mergeDef(a, b); r._rx = 1; if (a && JSON.stringify(a) === JSON.stringify(r)) return 0; D[r.id] = r; await IDB.put('d', r); return 1; },
    async after(n) { await renum(); for (const x of (DEF.ext || [])) { try { await x.after(n); } catch (e) { } } out(); render(); },
    track() { return new Map(); } };
  DEF.adapter = A;
  DEF.sync = async () => { const CL = window.SJCLOUD; if (!CL || !CL.sync) return 0; try { return await (CL.syncWait ? CL.syncWait(A) : CL.sync(A)); } catch (e) { return 0; } };
  /* ---- 보고서 (2026.12 결함 보고서 서식과 같은 모양 · 출력) ---- */
  const FORMCSS = `@page{size:A4;margin:14mm 14mm 18mm}body{font:11pt/1.35 Arial,'Malgun Gothic','Apple SD Gothic Neo',sans-serif;color:#000;margin:0}
      .ttl{text-align:center;margin:0 0 2px}.ttl b{display:block;font-size:16pt;font-family:'Malgun Gothic',sans-serif}.ttl i{display:block;font-weight:700;font-size:12pt}.no{text-align:right;font-weight:700;margin:4px 0 6px}.no u{font-weight:400;text-decoration:none;border-bottom:1px solid #000;padding:0 6px;min-width:200px;display:inline-block;text-align:left}
      table.f{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:8px}table.f td,table.f th{border:1px solid #000;padding:3px 5px;vertical-align:middle;word-break:break-word}table.f th{background:#EFEFEF;font-weight:400;text-align:center;width:25%}table.f th b{display:block;font-family:'Malgun Gothic',sans-serif}table.f th i{display:block}
      table.f td.sec{background:#D9D9D9;font-weight:700;text-align:left}table.f td.v{white-space:pre-wrap}table.f tr{break-inside:avoid}.ck{display:grid;grid-template-columns:1fr 1fr;gap:1px 10px}.ck.one{grid-template-columns:1fr}.ck span{white-space:nowrap}.ck i,.ln i{font-style:italic}
      .bx{font-family:'Malgun Gothic',sans-serif}.sg img{max-height:34px;max-width:100%;display:block}.sg small{font-size:9pt}.pb{break-before:page}.nt td{font-size:10.5pt}.ph img{width:31%;max-height:170px;object-fit:cover;border:1px solid #999;margin:2px}
      @page{@bottom-left{content:'2026.12.08';font:italic 700 11pt Arial,sans-serif;border-top:1px solid #000;vertical-align:top;padding-top:2mm}@bottom-right{content:'SEJUL SHIP MANAGEMENT CO., LTD.';font:italic 700 11pt Arial,sans-serif;border-top:1px solid #000;vertical-align:top;padding-top:2mm}}
      .ft{border-top:1px solid #000;display:flex;justify-content:space-between;font-weight:700;font-style:italic;font-size:11pt;padding-top:2px;margin-top:16px}@media print{.ft{display:none}}
      @media screen{body{padding:14px;max-width:820px;margin:0 auto}}`;
  const FH = {
    e: v => esc(v == null ? '' : v),
    th: (ko, en) => `<th><b>${ko}</b><i>${en}</i></th>`,
    cb: (on, ko, en) => `<span><span class="bx">${on ? '☑' : '□'}</span> ${ko}${en ? ` <i>${en}</i>` : ''}</span>`,
    sg: x => x && x.img ? `<div class="sg"><img src="${x.img}" alt=""><small>${esc(x.name || '')} ${esc(String(x.at || '').slice(0, 10))}</small></div>` : (x && x.name ? esc(x.name) : ''),
    dt: v => v ? esc(String(v).replace(/-/g, '.')) : '' };
  const formHTML = (title, en, noLab, no, body, foot) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(no)}</title><style>${FORMCSS}</style></head><body>
      <div class="ttl"><b>${title}</b><i>${en}</i></div><div class="no">${noLab} <u>${esc(no)}</u></div>${body}<div class="ft"><span>2026.12.08</span><span>SEJUL SHIP MANAGEMENT CO., LTD.</span></div>${foot || ''}</body></html>`;
  const showForm = (html, label) => { const o = document.createElement('div'); o.className = 'sjrd dfrp'; o.innerHTML = `<div class="sjrd-c" style="max-width:900px"><div class="dfrp-b"><b>📄 ${esc(label)}</b><span style="flex:1"></span><button type="button" class="btn" data-x>${T('닫기', 'Close')}</button><button type="button" class="btn pri" data-p>🖨 ${T('출력 · PDF', 'Print · PDF')}</button></div><iframe class="dfrp-f"></iframe></div>`; document.body.appendChild(o);
    const fr = o.querySelector('iframe'); fr.srcdoc = html; o.querySelector('[data-x]').onclick = () => o.remove(); o.querySelector('[data-p]').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { } }; return o; };
  const report = async id => { const d = D[id]; if (!d) return; const S = d.steps || [], f = k => ((S[k] || {}).f) || {}, g = d.sigs || {}, c = dCat(d), e = FH.e, th = FH.th, cb = FH.cb, dt = FH.dt, ef = d.eff || {};
    const src = dSrc(d), cats = Array.isArray(d.cat) && d.cat.length ? d.cat : c.cats, inc = f(0).inc === 'yes' || !!d.accId, accA = window.SJACC && d.accId ? SJACC.get(d.accId) : null, accNo = accA ? SJACC.no(accA) : (f(0).incNo || '');
    const meth = f(2).method || f(1).method || '', cf = S[3] ? [f(3).cls === 'req' && 'class', f(3).flg === 'req' && 'flag'].filter(Boolean) : null, cc = f(5).cc || [];
    const tr = (...x) => `<tr>${x.join('')}</tr>`, td2 = (v, n) => `<td class="v" ${n ? `colspan="${n}"` : ''}>${v || ''}</td>`, sec = t => `<tr><td class="sec" colspan="4">${t}</td></tr>`, ck = (L, one) => `<div class="ck${one ? ' one' : ''}">${L.join('')}</div>`, H = h => `<td class="v" colspan="3" style="height:${h}mm;vertical-align:top">`;
    const phs = async (L, l) => { if (!(L || []).length) return ''; const im = []; for (const x of L) { const s2 = await phGet(x); if (s2) im.push(`<img src="${s2}" alt="">`); } return im.length ? `<tr><td colspan="4" class="ph"><b>${l}</b><br>${im.join('')}</td></tr>` : ''; };
    const body = `<table class="f">${sec("본선 보고 Ship's Report")}
      ${tr(th('선명', 'Vessel Name'), td2(e(d.ship)), th('보고일', 'Reported Date'), td2(dt(S[2] ? ((S[1] || {}).d || S[2].d) : '')))}
      ${tr(th('발견자', 'Identified By'), td2(e(d.by)), th('발견일', 'Date of Defect'), td2(dt(d.found)))}
      ${tr(th('결함 출처', 'Defect Source'), `<td colspan="3">${ck(SRCK.map(k => k === 'oth' ? cb(src === k, '기타 <i>Others</i> (' + (src === 'oth' ? e(f(0).srcO) : '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;') + ')') : cb(src === k, SRCN[k][0], SRCN[k][1])))}</td>`)}
      ${tr(th('결함 기기명 (위치)', 'Defective Equipment (Location)'), `<td class="v" colspan="3">${e(d.title)}${d.eqN && !String(d.title || '').includes(d.eqN) ? ' — ' + e(d.eqN) : ''}</td>`)}
      ${tr(th('결함 분류', 'Defect Category'), `<td colspan="3">${ck(CATK.map(k => cb(cats.includes(k), CATN[k][0], CATN[k][1])))}</td>`)}
      ${tr(th('사고 연계', 'Incident Related'), `<td>${ck([cb(!inc, '해당없음', 'N/A'), cb(inc, '작성', 'Made')], 1)}</td>`, th('사고 보고서 No.', 'Incident Report No.'), td2(e(accNo)))}
      ${tr(th('결함 내용', 'Description of Defect'), H(40) + e((S[1] || {}).t || d.desc) + '</td>')}
      ${tr(th('안전운항 영향', 'Impact on Safe Operation'), `<td colspan="3">${ck([cb(f(1).impact === 'no', '없음', 'None'), cb(f(1).impact === 'yes', '있음 — 임시 경감조치 작성', 'Yes — fill in mitigating action')])}</td>`)}
      ${tr(th('임시 경감조치', 'Interim Mitigating Action (Out of service, Alternative means)'), H(30) + e(f(1).mitig) + '</td>')}
      ${tr(th('책임 부서장', 'Head of Dept.'), td2(FH.sg(g.ce1)), th('선장', 'Master'), td2(FH.sg(g.master1)))}</table>
      <table class="f pb">${sec('회사 확인 및 외부 보고 Company Acknowledgement &amp; External Notification')}
      ${tr(th('공무 감독 확인', 'Superintendent'), td2(FH.sg(g.tst)), th('확인일', 'Acknowledged Date'), td2(dt(f(2).ack)))}
      ${tr(th('수리 방법', 'Repair Method'), `<td>${ck([cb(meth === 'ship', '본선 자체', "Ship's staff"), cb(meth === 'shore', '육상 외주', 'Contractor')], 1)}</td>`, th('수리 신청·결과 보고서 No.', 'Repair Report No.'), td2(e(f(2).rrNo)))}
      ${tr(th('조치 기한', 'Target Date'), `<td class="v" colspan="3" style="text-align:center">${dt(f(2).target)} ~ ${dt(f(2).tgX)}</td>`)}
      ${tr(th('선급·기국 보고', 'Class, Flag Notification'), `<td>${ck([cb(cf && !cf.length, '해당없음', 'N/A'), cb(cf && cf.includes('class'), '선급', 'Class'), cb(cf && cf.includes('flag'), '기국', 'Flag')], 1)}</td>`, th('보고일', 'Notified Date'), td2(dt(f(3).clsD || f(3).flgD)))}
      ${tr(th('지시사항', 'Instructions (Office, Class, Flag)'), H(28) + e((S[2] || {}).t) + '</td>')}
      ${sec('조치 결과 Result of Action')}
      ${tr(th('결함 원인', 'Cause of Defect'), `<td colspan="3">${CCK.map(k => `<div class="ck">${cb(cc.includes(k), CCN[k][0] + (k === 'oth' && f(5).ccO ? ' ' + e(f(5).ccO) : ''))}<span><i>${CCN[k][1]}</i></span></div>`).join('')}</td>`)}
      ${tr(th('조치 내용', 'Action Taken'), H(32) + e((S[4] || {}).t) + '</td>')}
      ${tr(th('예방조치', 'Preventive Action'), H(32) + e(f(5).pa) + '</td>')}
      ${tr(th('동종 결함', 'Similar Defect in Fleet'), `<td colspan="3">${ck([cb(f(6).sim === 'no', '없음', 'None'), cb(f(6).sim === 'yes', '있음 — 선대 전파', 'Yes — circulated to fleet')])}</td>`)}
      ${tr(th('조치 완료자', 'Completed by'), td2(FH.sg(g.ce)), th('조치 완료일', 'Completion Date'), td2(dt((S[4] || {}).d)))}
      ${tr(th('공무팀장', 'TST Leader'), td2(FH.sg(g.tstl)), th('D.P 확인', 'Designated Person'), td2(FH.sg(g.dpa)))}
      ${tr(th('종결일', 'Closed Date'), `<td class="v" colspan="3">${d.st === 'closed' ? dt((S[6] || {}).d) : ''}</td>`)}</table>
      <table class="f pb">${sec('유효성 검증 Effectiveness Verification')}
      ${tr(th('검증 예정일', 'Target Date for Verification'), `<td class="v" colspan="3" style="text-align:center">${dt(ef.tg)} ~ ${dt(ef.tg2)}</td>`)}
      ${tr(th('검증 내용', 'Effectiveness Verification Contents'), H(30) + e(ef.t) + '</td>')}
      ${tr(th('검증 결과', 'Result'), `<td colspan="3">${ck([cb(ef.r === 'ok', '유효', 'Effective'), cb(ef.r === 'no', '무효 — 재조치', 'Not effective, re-action')])}</td>`)}
      ${tr(th('검증일', 'Verification Date'), td2(dt(ef.d)), th('검증자', 'Verified By'), td2(FH.sg(g.ver)))}</table>
      <table class="f nt">${sec('안내 Notes')}
      ${tr(`<th style="text-align:left"><b>보고</b><i>Reporting</i></th>`, `<td colspan="3">본선은 결함 발견 후 24시간 이내 회사에 보고하고, 공무 감독은 24시간 이내 확인·회신한다.<br><i>Report to the Company within 24 hours; the Superintendent acknowledges and replies within 24 hours.</i></td>`)}
      ${tr(`<th style="text-align:left"><b>중요 설비 결함</b><i>Critical Defect</i></th>`, `<td colspan="3">결함 보고서와 사고 보고서를 함께 작성해 즉시 D.P에 보고한다. D.P는 선급·기국 통보 여부를 정하고, 필요하면 24시간 이내 보고한다.<br><i>Make a Defect Report and an Incident Report and report to the D.P immediately. The D.P decides on Class and Flag notification and reports within 24 hours if required.</i></td>`)}
      ${tr(`<th style="text-align:left"><b>종결</b><i>Close-out</i></th>`, `<td colspan="3">수리 완료만으로 종결하지 않는다. 원인·예방조치와 회사 검토 후 D.P가 종결한다.<br><i>Repair alone does not close a defect; the D.P closes it after cause, preventive action and Company review.</i></td>`)}</table>
      ${(d.rph || []).length || (d.fph || []).length ? `<table class="f pb">${sec('첨부 사진 Photos')}${await phs(d.rph, '발견 사진 Defect photos')}${await phs(d.fph, '조치 사진 Action photos')}</table>` : ''}`;
    showForm(formHTML('결함 보고서', 'DEFECT REPORT', 'Defect No.', fullNo(DBX(d), d), body), fullNo(DBX(d), d)); };
  /* ===== v101.1 ✨ AI 초안·🌐 한↔영 — 사무실 계정만 (부적합 보고서와 같은 방식) =====
     칸마다 [✨ AI 초안] [🌐 한↔영] · 아래 바 [✨ AI 초안] = 지금 보이는 빈 칸만 한꺼번에 · 한글 한 문장 → 바로 아래 같은 문장 영문 */
  const AIC = () => OFF() && !ceo() && !readonly() && window.SJCLOUD && SJCLOUD.ai ? SJCLOUD : null;
  const aiJson = t => { const m = String(t || '').match(/[\[{][\s\S]*[\]}]/); try { return m ? JSON.parse(m[0]) : null; } catch (e) { return null; } };
  const AITERMS = `COMPANY TERMINOLOGY — always use exactly these English names (and these Korean names when translating back):
밀폐구역 (출입) 작업허가서 = Enclosed Space Permit (NEVER "Entry Permit") · 화기작업 허가서 = Hot Work Permit · 고소작업 허가서 = Work Aloft Permit · 작업허가서 = Permit to Work · 위험성평가 = Risk Assessment · 작업 전 회의 = Toolbox Talk
비상배치표 = Muster List · 비상훈련 = Drill · 비상조타 = Emergency Steering · 구명뗏목 = Liferaft · 소화설비 = FFA · 구명설비 = LSA · 자장식 호흡구 = SCBA · 가스측정기 = Gas Detector
갑판 항해일지 = Deck Log Book · 기관일지 = Engine Log Book · 기름기록부 = Oil Record Book · 유해액체물질기록부 = Cargo Record Book · 계획정비 = PMS · 예비품 = Spare parts · 시운전 = Test run
안전관리체제 = SMS · 안전관리책임자 = DPA (D.P) · 공무 감독 = Technical Superintendent · 결함 = Defect · 사고 = Accident · 초동 조치 = Immediate Action · 임시 경감조치 = Interim Mitigating Action · 시정조치 = Corrective Action · 예방조치 = Preventive Action · 담당자 = P.I.C · 선급 = Class · 기국 = Flag
선장 = Master · 일항사 = Chief Officer · 기관장 = Chief Engineer · 갑판원 = AB / Deck rating
If the text already uses an English term, keep that term exactly.`;
  const AISTYLE = `WRITING STYLE (company reports — follow closely):
- Do NOT start every sentence with "선장은 / The Master". Write from the person in charge ("담당자는 / The P.I.C"), name the real actor when clear (본선은 / 회사는 / 기관부는 / 선원들은 — The vessel / The company / The engine department / The crew), or use a passive English sentence ("The seal was replaced and a test run was carried out."). Vary the subjects.
- Actions already taken: concrete, in time order — the physical fix / repair, the test or check that it now works ("…교체 후 시운전하여 정상 작동을 확인했습니다 / … was replaced and normal operation was confirmed by a test run").
- Preventive actions: future ("…하겠습니다 / will …"), about checks, PMS intervals, training, procedures.
- Korean: polite formal style (존댓말: …했습니다 / …하겠습니다 / …되지 않았습니다), never …함 / …할 것 / …했음. English: plain ship-report English, passive voice is fine.
- Do not invent facts, names, dates, figures or regulations — use only what is given. Short and factual.
${AITERMS}`;
  /* 결함 칸 (id → [이름, 쓰는 법, 번호]) */
  const DAIF = { f1t: ['결함 내용 (Description of defect)', '1-3 sentences describing the defect: what, where, condition found. Past / present tense, polite.', 0],
    f1m: ['임시 경감조치 (Interim mitigating action)', '1-2 items already taken to keep the ship safe until repair (out of service, alternative means, monitoring). Past tense.', 1],
    f2t: ['지시사항 (Instructions from office)', '1-3 short items the office instructs the ship / arranges (repair arrangement, spare parts, class notification, reporting). Korean polite "…바랍니다 / …하겠습니다", English "Please … / The company will …".', 1],
    f3t: ['조치 내용 (Action taken)', '1-3 items of what was done to repair the defect, ending with the test / check result. Past tense.', 1],
    f3p: ['예방조치 (Preventive action)', '1-3 items to prevent recurrence (PMS interval, inspection, spare parts stock, training). Future tense.', 1],
    f5t: ['유효성 검증 내용 (Effectiveness verification)', '1-2 sentences: how the repair / preventive action was verified (records, PMS, running hours, inspection) and the result. Past tense.', 0] };
  const DAIFULL = { sys: `Draft the empty fields of the company DEFECT REPORT (GEN-P-01 2.8) for the defect below. Return ONLY JSON with these keys (omit keys you cannot fill from the facts):
{"f1t":[{"ko":"","en":""}],"f1m":[...],"f2t":[...],"f3t":[...],"f3p":[...],"cc":["keys"],"cco":""}
- Each list item = ONE sentence in Korean ("ko") and the SAME sentence in English ("en"); do not number them.
- "cc": cause keys that really fit, from: wear = Wear & tear, ageing; maint = Inadequate maintenance; oper = Operational / handling error; design = Design / manufacturing fault; ext = External factors (weather, cargo, foreign matter); oth = Others. Pick 1-2. Use "oth" with "cco" (short Korean / English reason) only when none fits.
- f1t: description (1-3), f1m: interim mitigating action already taken (1-2), f2t: office instructions (1-3), f3t: action taken — past tense, assume the normal repair for this defect and a successful test run, but no invented part numbers or dates (1-3), f3p: preventive action — future (1-3).`,
    apply: (o, A, put) => { put('f1t', A.f1t); { const ta = o.querySelector('#f1m'), seg = o.querySelector('[data-seg="impact"]'); if (ta && A.f1m && !ta.value.trim() && seg && !seg.querySelector('button.on')) seg.querySelector('button[data-v="yes"]').click(); } put('f1m', A.f1m); put('f2t', A.f2t); put('f3t', A.f3t); put('f3p', A.f3p);
      const box = o.querySelector('[data-chk="cc"]'); if (box && Array.isArray(A.cc) && A.cc.length && !box.querySelector('input:checked')) { A.cc.forEach(k => { const x = box.querySelector(`input[value="${k}"]`); if (x) x.checked = true; }); const oo = o.querySelector('#f3o'); if (oo && A.cc.includes('oth') && A.cco && !oo.value.trim()) oo.value = A.cco; box.dispatchEvent(new Event('change', { bubbles: true })); return 1; } return 0; } };
  const defCtx = (d, o) => { const S = d.steps || [], f = k => ((S[k] || {}).f) || {}, v = id => { const x = o.querySelector('#' + id); return x ? x.value.trim() : ''; }, c = dCat(d);
    return [`Vessel: ${d.ship} (foreign-going tanker)`, `Defective equipment (location): ${v('f1e') || d.title}`, `Defect source: ${SRCN[dSrc(d)][1]}`, `Category: ${c.cats.map(k => CATN[k][1]).join(', ')}`, `Date found: ${d.found || ''}`,
      `Description: ${v('f1t') || (S[1] || {}).t || d.desc || ''}`, (v('f1m') || f(1).mitig) ? `Interim action: ${v('f1m') || f(1).mitig}` : '', (f(2).method || '') ? `Repair method: ${f(2).method === 'shore' ? 'shore contractor' : "ship's staff"}` : '', (v('f2t') || (S[2] || {}).t) ? `Office instructions: ${v('f2t') || S[2].t}` : '',
      (v('f3t') || (S[4] || {}).t) ? `Action taken: ${v('f3t') || S[4].t}` : '', (v('f3p') || f(5).pa) ? `Preventive action: ${v('f3p') || f(5).pa}` : ''].filter(Boolean).join('\n'); };
  const biTxt = (A, num) => { const L = (Array.isArray(A) ? A : A ? [A] : []).map(p => typeof p === 'string' ? [p, ''] : [String(p.ko || '').trim(), String(p.en || '').trim()]).map(([k, e]) => [k.replace(/^\s*\d+[).]\s*/, ''), e.replace(/^\s*\d+[).]\s*/, '')]).filter(p => p[0] || p[1]);
    return L.map(([k, e], n) => (num && L.length > 1 ? `${n + 1}) ` : '') + [k, e].filter(Boolean).join('\n')).join('\n'); };
  const setTa = (ta, t) => { ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); };
  async function aiOne(ta, btn, D, ctxFn) { const C2 = AIC(); if (!C2) return toast(T('AI는 사무실 계정에서만 씁니다', 'AI: office accounts only'));
    const go = async () => { const b0 = btn.textContent; btn.disabled = true; btn.textContent = '✨ ' + T('쓰는 중…', 'Writing…');
      try { const r = await C2.ai({ model: 'smart', max_tokens: 900, system: `You write ONE field of a ship management report for SEJUL Ship Management (Korean tanker operator), in Korean AND English. Field: ${D[0]}. ${D[1]}\n${AISTYLE}\nReturn ONLY a JSON array of sentence pairs: [{"ko":"","en":""}]`, prompt: ctxFn() });
        const A = aiJson(r.text); if (!Array.isArray(A) || !A.length) throw new Error(T('AI 답을 읽지 못했습니다 — 다시 해 주세요', 'Could not read the AI answer'));
        setTa(ta, biTxt(A, D[2])); toast('✨ ' + D[0].split(' (')[0] + ' ' + T('초안을 넣었습니다 — 읽고 고쳐 주세요', 'draft inserted — please review'), 3500); }
      catch (e) { toast('✨ ' + (e.message || e), 5000); } finally { btn.disabled = false; btn.textContent = b0; } };
    if (!ta.value.trim()) return go(); if (await window.SJUI.ask(T(`「${D[0].split(' (')[0]}」 칸에 적힌 글을 AI 초안으로 바꿀까요?`, 'Replace this field with an AI draft?'), { ok: T('바꾸기', 'Replace') })) go(); }
  async function aiTr(ta, btn) { const C2 = AIC(); if (!C2) return; const src = ta.value.trim(); if (!src) return toast(T('번역할 글이 없습니다', 'Nothing to translate'));
    const ko = (src.match(/[가-힣]/g) || []).length > (src.match(/[A-Za-z]/g) || []).length / 3, to = ko ? 'English' : 'Korean', b0 = btn.textContent; btn.disabled = true; btn.textContent = '🌐 ' + T('번역 중…', 'Translating…');
    try { const r = await C2.ai({ model: 'smart', max_tokens: 3000, system: `You translate ship management (ISM / SMS, tanker operations) report text between Korean and English for SEJUL Ship Management. Translate into ${to}. Keep numbering, line breaks, dates, vessel names, procedure codes and section numbers exactly. In English, write actions taken in the past tense and preventive actions with "will". When writing Korean, use the polite formal style (존댓말: …했습니다 / …하겠습니다), never …함 / …할 것. ${AITERMS} You receive a JSON array of lines. Return ONLY a JSON array of the translated lines, same count and order (translate an empty line as "").`, prompt: JSON.stringify(src.split('\n')) });
      const L = src.split('\n'), Tr = aiJson(r.text); if (!Array.isArray(Tr) || !Tr.length) throw new Error(T('빈 번역', 'Empty translation'));
      setTa(ta, L.map((l, k) => { const tr = String(Tr[k] == null ? '' : Tr[k]).trim(); if (!l.trim() || !tr) return l; return l + '\n' + tr.replace(/^\s*(\d+[).]|[-•·])\s+/, ''); }).join('\n')); toast('🌐 ' + T(`줄마다 ${ko ? '영문' : '한글'} 번역을 넣었습니다 — 확인해 주세요`, 'Translation inserted'), 3000); }
    catch (e) { toast('🌐 ' + (e.message || e), 4000); } finally { btn.disabled = false; btn.textContent = b0; } }
  function aiBind(root, F, ctxFn) { if (!AIC()) return; Object.keys(F).forEach(id => { const ta = root.querySelector('textarea#' + id); if (!ta || ta.disabled || ta.dataset.ai) return; ta.dataset.ai = '1';
    const w = document.createElement('div'); w.className = 'dfai'; w.innerHTML = `<button type="button" class="btn sm" data-a="1" title="${T('이 칸만 AI로 초안을 씁니다 (한글 한 줄 → 바로 아래 영문)', 'AI draft for this field')}">✨ ${T('AI 초안', 'AI draft')}</button><button type="button" class="btn sm" data-a="2" title="${T('줄마다 바로 아래에 번역을 넣습니다', 'Translate line by line')}">🌐 ${T('한↔영', 'KO↔EN')}</button>`; ta.insertAdjacentElement('afterend', w);
    w.querySelector('[data-a="1"]').onclick = e => aiOne(ta, e.currentTarget, F[id], ctxFn); w.querySelector('[data-a="2"]').onclick = e => aiTr(ta, e.currentTarget); }); }
  async function aiFull(btn, o, F, ctxFn, FULL) { const C2 = AIC(); if (!C2) return; const empty = Object.keys(F).filter(id => { const ta = o.querySelector('textarea#' + id); return ta && !ta.disabled && !ta.value.trim(); });
    const hasK = FULL.keys && FULL.keys(o); if (!empty.length && !hasK) return toast(T('채울 빈 칸이 없습니다 — 칸마다 ✨ AI 초안으로 바꿀 수 있습니다', 'No empty fields — use ✨ per field'), 3500);
    const b0 = btn.textContent; btn.disabled = true; btn.textContent = '✨ ' + T('쓰는 중…', 'Writing…');
    try { const r = await C2.ai({ model: 'smart', max_tokens: 3000, system: `You are the DPA's assistant at SEJUL Ship Management Co., Ltd. (Korean tanker operator). ${FULL.sys}\nOnly these text fields are empty and needed now: ${empty.join(', ') || '(none — only the selection keys)'}.\n${AISTYLE}`, prompt: ctxFn() }), A = aiJson(r.text); if (!A || typeof A !== 'object') throw new Error(T('AI 답을 읽지 못했습니다', 'Could not read the AI answer'));
      let n = 0; const put = (id, v) => { const ta = o.querySelector('textarea#' + id); if (!ta || ta.disabled || ta.value.trim() || !v || !empty.includes(id)) return; const t = biTxt(v, F[id] ? F[id][2] : 0); if (t) { setTa(ta, t); n++; } };
      const m2 = FULL.apply(o, A, put) || 0; n += m2; toast(n ? '✨ ' + T(`빈 칸 ${n}곳에 초안을 넣었습니다 — 읽고 고친 뒤 저장하세요`, `${n} fields drafted — please review`) : '✨ ' + T('넣을 초안이 없었습니다', 'Nothing drafted'), 4000); }
    catch (e) { toast('✨ ' + (e.message || e), 5000); } finally { btn.disabled = false; btn.textContent = b0; } }
  DAIFULL.keys = o => { const b = o.querySelector('[data-chk="cc"]'); return !!(b && !b.querySelector('input:checked')); };
  { const st4 = document.createElement('style'); st4.textContent = '.dfai{display:flex;gap:6px;justify-content:flex-end;margin:4px 0 2px}.dfai .btn{font-size:12.5px}'; document.head.appendChild(st4); }

  /* v101: 사고 관리대장(acc.js)이 같은 화면 부품·사진 저장소·서버 동기화를 씀 */
  /* v101.7: 새 보고서(저장 전)도 사진을 바로 넣음 — 기억해 두었다가 저장할 때 올림 */
  const memPh = (box, arr) => { const draw = () => { box.innerHTML = `<div class="sjph-r"><button type="button" class="btn sm" data-mph="cam">📷 ${T('촬영', 'Camera')}</button><button type="button" class="btn sm" data-mph="alb">🖼 ${T('앨범', 'Album')}</button></div><div class="sjph-t">${arr.map((x, k) => `<span class="sjph-i"><img src="${x}" alt=""><b><i data-mpx="${k}">✕</i></b></span>`).join('')}</div>`;
      box.querySelectorAll('[data-mph]').forEach(b => b.onclick = async () => { const L = await pick(b.dataset.mph === 'cam'); (L || []).forEach(x => arr.push(x)); draw(); });
      box.querySelectorAll('[data-mpx]').forEach(x => x.onclick = async () => { if (!(await askBox(T('이 사진을 지울까요?', 'Delete this photo?')))) return; arr.splice(+x.dataset.mpx, 1); draw(); }); }; draw(); };
  const memPhPut = async (arr, ship) => { const ids = []; for (const x of arr || []) ids.push(await phPut(x, ship)); return ids; };
  DEF.UI = { memPh, memPhPut, AIC, aiBind, aiFull, AISTYLE, merge: mergeDef, ov, sigPad, pick, phPut, phGet, phHTML, phBindK, phFill, view, adate, atext, bindAuto, addM, chks, isDpa, ceo, myNm, FH, formHTML, showForm, esc, td, nowStr, OFF, myShip, readonly, dirty };
  DEF.out = () => out();
  /* ---- 시작 ---- */
  const st3 = document.createElement('style'); st3.textContent = '@media(min-width:900px){body.rail .sjrd{left:var(--sjr-w,248px)}}.dfrp .dfrp-b{display:flex;gap:8px;align-items:center;margin-bottom:8px}.dfrp iframe{width:100%;height:calc(100vh - 150px);border:1px solid #DDE3EC;border-radius:10px;background:#fff}'; document.head.appendChild(st3);
  /* v100.68: 공통 입력 규칙 — 결함 창(#sjrd) 안: 이미 적힌 칸 수정 확인 · 바뀐 것 표시 */
  try { if (window.SJUI && SJUI.F) { SJUI.F.guard({ zone: el => !!el.closest('#sjrd') && !el.closest('.sjsp'), choice: '#sjrd [data-seg] button' }); SJUI.F.track({ zone: el => !!el.closest('#sjrd') && !el.closest('.sjsp'), choice: '#sjrd [data-seg] button' }); } } catch (e) { }
  READY = (async () => { try { const L = await IDB.all('d'); D = {}; (L || []).forEach(d => { if (d && d.id) { D[d.id] = d; try { SNAP.set(d.id, JSON.stringify(d)); } catch (e) { } } }); } catch (e) { console.warn('def load', e); }
    try { const L = await IDB.all('eq'); (L || []).forEach(x => { if (x && x.ship) EQC[x.ship] = x; }); } catch (e) { }
    for (const id of pend()) { try { const o = await PDB.get(id); if (o) PHM.set(id, o); } catch (e) { } }
    try { await vdef(); await renum(); } catch (e) { console.warn('def init', e); } out(); return true; })();
})();
