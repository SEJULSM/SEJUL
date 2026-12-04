/* =====================================================================
   결함 관리대장 (v95) — 결함 자료는 관리대장이 직접 저장·동기화
   · 저장: 이 기기 IndexedDB 'sejul_def' (d = 결함, eq = 선박별 장비 목록 — 계획정비가 읽기용으로 넣어 줌)
   · 사진: 'sejul_pmsph' (계획정비와 같은 사진 저장소) · 서버 파일 DEFP_<사진>_<기기>
   · 서버: 도구 'def' · 결함 하나 = 파일 하나 (DEF_<결함>_<기기>.json) · 합치기 = 최신 저장 우선 + 사진·서명·기록은 합침
   · 절차서 GEN-P-01 2.8 — 식별자 · 분류(2.8.1) · 특별 관리(2.8.2) · 4차례(① 본선 보고 ② 회사 확인 ③ 본선 완료 보고 ④ 회사 종결)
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
  const fullNo = (db, d) => `${(db && db.ship && db.ship.name) || (d && d.ship) || ''} ${(d && d.no) || ''}`.trim();
  const persist = () => { if (CUR) DEF.put(CUR); };
  const render = () => { try { if (typeof window.render === 'function') window.render(); } catch (e) { } };
  /* ---- 저장소 ---- */
  const IDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_def', 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('d')) d.createObjectStore('d', { keyPath: 'id' }); if (!d.objectStoreNames.contains('eq')) d.createObjectStore('eq', { keyPath: 'ship' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = async (st, m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(st, m), s = t.objectStore(st); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
    return { all: st => tx(st, 'readonly', s => s.getAll()), get: (st, k) => tx(st, 'readonly', s => s.get(k)), put: (st, v) => tx(st, 'readwrite', s => s.put(v)) }; })();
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
  const nextNo = ship => { const y = td().slice(0, 4), re = new RegExp('^D-' + y + '-(\\d+)$'); let mx = 0; Object.values(D).forEach(d => { if (d.ship !== ship || !d.no || d.del) return; const m = re.exec(d.no);   /* v97.14: 지운 결함 번호는 다시 씀 */ if (m) mx = Math.max(mx, +m[1]); }); return `D-${y}-${String(mx + 1).padStart(3, '0')}`; };
  const dirty = () => { try { if (window.SJCLOUD && SJCLOUD.A && SJCLOUD.A.tool === 'def' && SJCLOUD.onSave) SJCLOUD.onSave(3000); else localStorage.setItem('sejul_cloud_def_dirty', String(Date.now())); } catch (e) { } };
  const uni = (a, b) => [...new Set([...(a || []), ...(b || [])])];
  const mergeDef = (a, b) => { if (!a) return b; if (!b) return a; const nw = (b.upd || 0) > (a.upd || 0) ? b : a, od = nw === b ? a : b, r = JSON.parse(JSON.stringify(nw)), gone = new Set(uni(a.phx, b.phx));
    if (gone.size) r.phx = [...gone]; ['fph', 'rph', 'dph'].forEach(k => { const L = uni(nw[k], od[k]).filter(x => !gone.has(x)); if (L.length || r[k]) r[k] = L; });
    r.sigs = Object.assign({}, od.sigs || {}, nw.sigs || {}); const seen = {}; const ev = [...(((od.fl || {}).ev) || []), ...(((nw.fl || {}).ev) || [])].filter(x => { const k = x.k + '|' + x.at; if (seen[k]) return false; seen[k] = 1; return true; }).sort((x, y) => x.at - y.at).slice(-20);
    if (ev.length) r.fl = Object.assign({}, r.fl || {}, { ev }); { const dl = Math.max(+a.del || 0, +b.del || 0), rv = Math.max(+a.rev || 0, +b.rev || 0); if (dl && dl > rv) r.del = dl; else r.del = 0; if (rv) r.rev = rv; }   /* v97.16: 되살림(rev)이 삭제보다 나중이면 살림 */ const ct = Math.min(a.ct || Infinity, b.ct || Infinity); if (isFinite(ct)) r.ct = ct; if (a._rx || b._rx) r._rx = 1; return r; };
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
    /* ===== v94.16 결함 — 절차서 GEN-P-01 2.8 반영 =====
       식별자: 본선 / 사무실 감독 / 외부 검사관(선급·PSC·기국·해양경찰·SIRE·기타)
       분류(2.8.1, 자동·변경 가능): 중요설비 / 선급 결과 / 규제 결과 / 일반 — 중요설비 + (선급·규제) = 2.8.2 특별 관리 */
    const SRCX = { self: [T('본선', 'Ship'), 'ship'], office: [T('사무실 감독', 'Office superintendent'), 'office'], class: [T('선급 검사', 'Class survey'), 'ext'], psc: ['PSC / FSC', 'ext'], flag: [T('기국 점검', 'Flag inspection'), 'ext'], cg: [T('해양경찰 점검', 'Coast guard'), 'ext'], sire: ['SIRE / CDI', 'ext'], other: [T('기타 외부 검사', 'Other inspection'), 'ext'] };
    const dSrc = d => { const f0 = (((d && d.steps) || [])[0] || {}).f || {}; let s = f0.src || 'self'; if (d && d.vref) s = 'office'; return SRCX[s] ? s : 'other'; };
    const dCat = d => { const src = dSrc(d), f1 = (((d.steps || [])[1]) || {}).f || {}, criA = !!d.cri || f1.impact === 'yes', cri = d.criM === 'y' ? true : d.criM === 'n' ? false : criA;
      const cls = src === 'class', reg = ['psc', 'flag', 'cg'].includes(src), special = cri && (cls || reg), cats = [cri && 'cri', cls && 'class', reg && 'reg'].filter(Boolean); if (!cats.length) cats.push('gen');
      return { src, fb: SRCX[src][1], cri, criA, cls, reg, special, cats }; };
    const CATL = { cri: [T('중요설비', 'Critical eq.'), 'k-e'], class: [T('선급 결과', 'Class'), 'k-w'], reg: [T('규제 결과', 'Regulatory'), 'k-w'], gen: [T('일반', 'General'), ''] };
    const catHTML = c => c.cats.map(k => `<span class="dfcat ${CATL[k][1]}">${CATL[k][0]}</span>`).join('') + (c.special ? `<span class="dfcat sp">${T('특별 관리 2.8.2', 'Special 2.8.2')}</span>` : '');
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
    window.sjRegDefNew = ship0 => { MODE = OFF() ? 'admin' : 'ship'; const off = MODE === 'admin', names = (off ? (U.VES || []) : [myShip()].filter(Boolean)).filter(n => ['SUNNY QUEEN', 'KTS WHITE'].includes(String(n).toUpperCase().trim())), miss = [];   /* v100.4: 결함 관리대장은 외항선만 */
      if (!names.length) { toast(off ? T('결함 관리대장은 외항선만 씁니다', 'Defect register is for foreign-going vessels only') : T('결함 관리대장은 외항선만 씁니다 (내항선은 부적합 관리대장)', 'Defect register is for foreign-going vessels only')); return; }
      const PHN = innerWidth < 760, PCH = PHN ? ' style="display:none"' : '', RPH = [], ship = names.includes(ship0) ? ship0 : names[0], me = (() => { try { const m = window.SJCLOUD && SJCLOUD.me && SJCLOUD.me(); return (m && m.user && m.user.name) || ''; } catch (e) { return ''; } })();
      const o = ov(`<div class="sjrd-c"><div class="sjrd-h">🛠 ${T('결함 등록', 'Report defect')}<small>${PHN ? T('간단 등록 — 나머지는 PC에서', 'Quick report — the rest on PC') : T('결함 관리대장 · 번호 자동 (선박마다) · 절차서 2.8', 'Defect register · number auto · procedure 2.8')}</small></div>
        <div${PHN && !off ? ' style="display:none"' : ''}><label>${T('선박', 'Ship')} <em>Ship</em></label><select id="rdS" ${off ? '' : 'disabled'}>${names.map(n => `<option ${n === ship ? 'selected' : ''}>${esc(n)}</option>`).join('')}${miss.map(n => `<option disabled>${esc(n)} — ${T('계획정비 자료 없음', 'no PMS data')}</option>`).join('')}</select></div>${PHN && !off ? `<div class="sjrd-ship">🚢 <b>${esc(ship)}</b></div>` : ''}${PHN ? `<label>${T('발견 경위', 'Identified by')} <em>Circumstances</em> <b style="color:#C0392B">*</b></label><select id="rdW"><option value="">${T('— 고르세요 —', '— select —')}</option>${Object.keys(SRCX).map(k => `<option value="${k}">${esc(SRCX[k][0])}</option>`).join('')}</select>` : ''}
        <div${PCH}><label>${T('누가 찾았나요', 'Identified by')} <em>Identified by</em></label><div class="dfseg" id="rdF">${[['ship', '🚢 ' + T('본선', 'Ship')], ['office', '🏢 ' + T('사무실 감독', 'Superintendent')], ['ext', '🔍 ' + T('외부 검사관', 'External inspector')]].map(([k, l]) => `<button type="button" data-v="${k}" class="${k === (off ? 'office' : 'ship') ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <div id="rdXw" hidden><label>${T('검사 종류', 'Inspection')} <em>Inspection</em></label><select id="rdC">${['class', 'psc', 'flag', 'cg', 'sire', 'other'].map(k => `<option value="${k}">${SRCX[k][0]}</option>`).join('')}</select><input id="rdO" placeholder="${T('검사 이름 (예: 용선자 검사)', 'Inspection name')}" hidden></div>
        <div class="sjrd-g"><div><label>${T('발견일', 'Date found')} <em>Date</em></label><input id="rdD" type="date" value="${td()}" max="${td()}"></div><div${PCH}><label>${T('발견자', 'Found by')} <em>Found by</em></label><input id="rdB" value="${esc(off ? me : '')}" placeholder="${T('예: C/E 홍길동 · PSC 검사관', 'e.g. C/E, PSC officer')}"></div></div>
        <div${PCH}><label>${T('장비 (선택)', 'Equipment (optional)')} <em>Equipment</em></label><input id="rdE" list="rdEL" placeholder="${T('찾기 — 모르면 비워 두세요 (본선이 나중에 지정)', 'Search — leave blank if unknown')}"><datalist id="rdEL"></datalist></div>
        <label>${T('결함 제목', 'Defect title')} <em>Title</em>${PHN ? ' <b style="color:#C0392B">*</b>' : ''}</label><input id="rdT" placeholder="${T('예: No.2 Ballast pump gland 누유', 'e.g. No.2 ballast pump gland leak')}">
        <div${PCH}><label>${T('결함 내용', 'Description')} <em>Description</em></label><textarea id="rdX"></textarea></div>
        <label>${T('사진', 'Photo')} <em>Photo — ${T('필요할 때만', 'optional')}</em></label><div class="sjph-r"><button type="button" class="btn sm" data-rdph="cam">📷 ${T('촬영', 'Camera')}</button><button type="button" class="btn sm" data-rdph="alb">🖼 ${T('앨범', 'Album')}</button></div><div class="sjph-t" id="rdPh"></div>
        <div${PCH}>
        <label>${T('분류 (절차서 2.8.1 · 자동)', 'Category (2.8.1 · auto)')} <em>Category</em></label><div class="dfcatw" id="rdK"></div>
        <label class="dfchk"><input type="checkbox" id="rdM"> ${T('중요설비 결함 (추진·조타·발전·화물·항해·소방·오염방지)', 'Critical equipment (propulsion, steering, power, cargo, navigation, fire, pollution)')}</label>
        <div id="rdIw" hidden><label>${T('사고 보고서 번호 (특별 관리 — 사고 보고서 동시 작성)', 'Incident report no. (special — incident report required)')} <em>Incident no.</em></label><input id="rdI" placeholder="${T('모르면 비워 두세요 — 본선 보고 때 넣습니다', 'Leave blank if not yet issued')}"></div>
        </div>${PHN ? `<p class="muted" style="font-size:12.5px;margin:10px 0 0">${T('내용·장비·발견자·분류는 PC에서 넣습니다.', 'Details, equipment and category are added on PC.')}</p>` : ''}
        <p class="sjrd-e" id="rdErr"></p>
        <div class="sjrd-b"><button type="button" class="btn" id="rdNo">${T('취소', 'Cancel')}</button><button type="button" class="btn pri" id="rdOk">${T('등록 — 번호 자동 생성', 'Register — number auto')}</button></div>
        <p class="muted"${PCH} style="font-size:12.5px;margin:8px 0 0">${T('등록하면 본선에 ① 본선 보고 차례가 갑니다 (상세·임시조치·수리 방법 · 기관장·선장 서명 · 24시간 이내).', 'The ship then reports (① details, interim measures, signatures — within 24 h).')}</p></div>`);
      const S = () => DBX({ ship: o.querySelector('#rdS').value }), eqs = () => EQL(o.querySelector('#rdS').value);
      const fillEq = () => { o.querySelector('#rdEL').innerHTML = eqs().map(e => `<option value="${esc((e.sfi ? e.sfi + ' ' : '') + e.name)}">`).join(''); }; fillEq();
      const fb = () => (o.querySelector('#rdF button.on') || {}).dataset.v || 'ship', src = () => PHN ? (o.querySelector('#rdW').value || 'self') : fb() === 'ext' ? o.querySelector('#rdC').value : fb() === 'office' ? 'office' : 'self';
      const eqOf = () => { const t = o.querySelector('#rdE').value.trim(); return t ? eqs().find(e => (e.sfi ? e.sfi + ' ' : '') + e.name === t || e.name === t) : null; };
      let mTouched = false; const paintK = () => { const e = eqOf(), m = o.querySelector('#rdM'); if (!mTouched) m.checked = !!(e && e.cri); const c = dCat({ cri: m.checked, steps: [{ f: { src: src() } }] }); o.querySelector('#rdK').innerHTML = catHTML(c); o.querySelector('#rdIw').hidden = !c.special; };
      o.querySelector('#rdF').onclick = e => { const b = e.target.closest('button'); if (!b) return; o.querySelectorAll('#rdF button').forEach(x => x.classList.toggle('on', x === b)); o.querySelector('#rdXw').hidden = fb() !== 'ext'; paintK(); };
      o.querySelector('#rdS').onchange = () => { fillEq(); paintK(); }; o.querySelector('#rdC').onchange = e => { o.querySelector('#rdO').hidden = e.target.value !== 'other'; paintK(); };
      const rph = () => { o.querySelector('#rdPh').innerHTML = RPH.map((src, k) => `<span class="sjph-i"><img src="${src}" alt=""><b><i data-rdx="${k}">✕</i></b></span>`).join(''); };
      o.querySelectorAll('[data-rdph]').forEach(b => b.onclick = async () => { const L = await pick(b.dataset.rdph === 'cam'); L.forEach(x => RPH.push(x)); rph(); });
      o.querySelector('#rdPh').onclick = async e => { const x = e.target.closest('[data-rdx]'); if (!x) return; if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; RPH.splice(+x.dataset.rdx, 1); rph(); };
      o.querySelector('#rdE').oninput = paintK; o.querySelector('#rdM').onchange = () => { mTouched = true; paintK(); }; paintK();
      o.querySelector('#rdNo').onclick = () => { o.remove(); if (PHN && /reg\.html/.test(location.pathname) && /new=1/.test(location.search)) { location.href = 'reg.html?t=def'; return; } DEF.closed(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e) { } } };
      o.querySelector('#rdOk').onclick = async () => { const v = id => o.querySelector(id).value.trim(), err = t => { o.querySelector('#rdErr').textContent = t; }; const n = o.querySelector('#rdS').value, db = S();
        if (!db) return err(T('이 선박의 계획정비 자료가 없습니다', 'No PMS data for this vessel')); if (PHN && !v('#rdW')) return err(T('발견 경위를 고르세요', 'Select how it was found')); if (PHN && !v('#rdT')) return err(T('결함 제목을 적어 주세요', 'Enter a title')); const ti = v('#rdT') || v('#rdX').split('\n')[0].slice(0, 80); if (!ti) return err(T('결함 제목이나 내용을 적어 주세요', 'Enter a title or description'));
        const eqTx = v('#rdE'), e0 = eqOf(), eq = e0 ? e0.id : ''; if (eqTx && !eq) return err(T('장비를 목록에서 고르거나 비워 두세요', 'Pick equipment from the list or leave it blank'));
        const sc = src(), inc = v('#rdI'), d = DEF.make(n, { eq, title: ti, desc: v('#rdX') || ti, found: v('#rdD') || td(), by: v('#rdB'), sev: 'B', src: sc, srcO: sc === 'other' ? v('#rdO') : '', incNo: inc }); if (d.steps.length > 1) d.steps.length = 1;
        const m = o.querySelector('#rdM').checked; if (m !== !!d.cri) d.criM = m ? 'y' : 'n'; if (RPH.length) { const ids = []; for (const x of RPH) ids.push(await phPut(x, db.ship.name)); d.rph = ids; } syncSev(d); d.reg = 1; d.upd = Date.now();
        DEF.put(d); o.remove(); toast(T('등록했습니다 — ', 'Registered — ') + fullNo(db, d));
        try { DEF.changed && DEF.changed(); } catch (e) { } if (!PHN) setTimeout(() => window.sjDefFlow(d.id), 120); else if (/new=1/.test(location.search)) setTimeout(() => { location.href = 'reg.html?t=def'; }, 900); else DEF.closed(); }; };

    /* ===== v94 결함 — 휴대폰 차례 4장 (① 본선 보고 → ② 회사 확인 → ③ 본선 완료 보고 → ④ 회사 종결) · 7단계 자료에 그대로 기록 ===== */
    const dTurn = d => { if (!d) return 0; if (d.st === 'closed') return 5; const s = d.steps || [], g = d.sigs || {}, fl = d.fl || {};
      if (!s[2]) return 1; if (!(g.tst && s[3])) return 2; const done = fl.done !== undefined ? !!fl.done : !!(s[5] && g.ce && g.master); return done ? 4 : 3; };
    window.sjDTurn = dTurn;
    const TL = { 1: [T('① 본선 보고', '① Ship report'), 'ship'], 2: [T('② 회사 확인', '② Office review'), 'off'], 3: [T('③ 본선 완료 보고', '③ Ship completion'), 'ship'], 4: [T('④ 회사 종결', '④ Office close'), 'off'], 5: [T('종결', 'Closed'), ''] };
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
      const can = !cl && !ceo() && !rep, ca0 = String((s[5] || {}).t || '').replace(/^(원인|Cause): .*\n/, '').replace(/^(조치|Action): /, ''), dd0 = (s[4] || {}).d || '', ph = d.rph || [];
      const o = ov(`<div class="sjrd-c"><div class="sjrd-h">🛠 ${e(fullNo(db, d))}<small>${T('결함', 'Defect')} · ${cl ? T('종결', 'Closed') : rep ? T('회사 확인 대기', 'Awaiting office') : T('조치 중', 'In progress')}</small></div>
        <div class="dfbox" style="background:#F4F6FA;border-radius:10px;padding:10px 12px"><b>${e(d.title)}</b>${d.desc && d.desc !== d.title ? `<div style="margin-top:4px;white-space:pre-wrap">${e(d.desc)}</div>` : ''}<div class="muted" style="font-size:12.5px;margin-top:6px">${e(d.ship)} · ${e(d.found || '')}${d.eqN ? ' · ' + e(d.eqN) : ''}</div>${ph.length ? `<div class="sjph-t" id="sfR" style="margin-top:8px">${ph.map(id => `<span class="sjph-i"><img data-sjpi="${id}" alt=""></span>`).join('')}</div>` : ''}${rep && !cl ? `<div class="muted" style="font-size:12.5px;margin-top:6px">📤 ${T('회사로 보고함 — 확인 대기', 'Reported — awaiting office')}</div>` : ''}</div>
        <label>${T('조치 내용', 'Action taken')} <em>Corrective action</em></label><textarea id="sfT" ${can ? '' : 'disabled'} placeholder="${T('무엇을 했는지 짧게 (교환 부품·시운전 결과 등)', 'What was done')}">${e(ca0)}</textarea>
        <label>${T('조치 사진', 'Photos')} <em>Photo</em></label><div id="sfP">${phHTML(d.fph || [], can)}</div>
        <label>${T('조치 완료일', 'Completion date')} <em>Date</em></label><input id="sfD" type="date" value="${e(dd0)}" max="${td()}" ${can ? '' : 'disabled'}>
        <p class="sjrd-e" id="sfE"></p>
        <div class="sjrd-b"><button type="button" class="btn" id="sfX">${T('닫기', 'Close')}</button>${can ? `<button type="button" class="btn pri" id="sfOk">✅ ${T('조치 완료 — 회사로 보고', 'Done — report to office')}</button>` : ''}</div>
        <p class="muted" style="font-size:12.5px;margin:8px 0 0">${T('결함 상세·임시조치·서명·회사 확인은 PC에서 합니다.', 'Details, signatures and office review are on PC.')}</p></div>`);
      const box = o.querySelector('#sfP'), rb = o.querySelector('#sfR'); if (rb) { phFill(rb); rb.onclick = ev2 => { const im = ev2.target.closest('img[data-sjpi]'); if (im) view(im.dataset.sjpi); }; }
      const paintP = () => { box.innerHTML = phHTML(d.fph || [], can); phBindK(box, db, d, can, 'fph', paintP); }; phBindK(box, db, d, can, 'fph', paintP);
      const close = () => { o.remove(); DEF.closed(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
      o.querySelector('#sfX').onclick = close;
      const ok = o.querySelector('#sfOk'); if (ok) ok.onclick = () => { const t = o.querySelector('#sfT').value.trim(), dd = o.querySelector('#sfD').value || td(); if (!t) { o.querySelector('#sfE').textContent = T('조치 내용을 적어 주세요', 'Enter the action taken'); return; }
        const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString(), nm = myNm() || 'Ship';
        if (!d.steps[2]) d.steps[2] = { d: d.found || dd, by: nm, t: '', at: now0, f: {} };
        d.steps[4] = Object.assign({}, d.steps[4] || {}, { d: dd, by: nm, t, at: now0, f: Object.assign({ svc: 'na' }, (d.steps[4] || {}).f || {}) });
        d.steps[5] = Object.assign({}, d.steps[5] || {}, { d: dd, by: nm, t: T('조치', 'Action') + ': ' + t, at: now0, f: (d.steps[5] || {}).f || {} });
        try { typeof dRepDone === 'function' && dRepDone(db, d, dd); } catch (e2) { } d.fl = Object.assign({}, d.fl || {}, { done: 1, back: null }); ev(d, 'done'); d.upd = Date.now(); persist(); toast(T('회사로 보고했습니다 — 확인을 기다립니다', 'Reported to office')); try { render(); } catch (e2) { } simpleFlow(d, db); };
      return o; };
    window.sjDefFlow = id => { MODE = OFF() ? 'admin' : 'ship'; const d = DEF.get(id), db = d ? DBX(d) : null; CUR = d; if (!d) { toast(T('결함을 찾지 못했습니다 — 동기화 후 다시', 'Defect not found — sync and retry')); return; }
      if (innerWidth < 760) return simpleFlow(d, db);   /* v100.11: 휴대폰 = 간단 조치 (조치 내용·사진·완료일) — 상세·서명·회사 확인은 PC */
      try { defMig(d); } catch (e) { } const s = d.steps || [], g = d.sigs || {}, tn = dTurn(d), off = MODE === 'admin' && !ceo(), shp = MODE !== 'admin', f = k => ((s[k] || {}).f) || {}, fl = d.fl || {}, e = v => esc(v == null ? '' : v);
      const ro = (l, v) => v ? `<div class="dfr"><span>${l}</span><b>${e(v).replace(/\n/g, '<br>')}</b></div>` : '';
      const sgv = (k, l) => g[k] && g[k].img ? `<div class="dfsg"><small>${l}</small><img src="${g[k].img}" alt=""><small>${e(g[k].name)} · ${e(String(g[k].at || '').slice(0, 10))}</small></div>` : '';
      const sgb = (k, l, can) => `<div class="dfsg-w" data-sgk="${k}">${sgv(k, l) || `<div class="dfsg"><small>${l}</small><span class="muted">${T('미서명', 'not signed')}</span></div>`}${can ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(l)}">✍ ${g[k] ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}</div>`;
      const seg = (id, v, ops) => `<div class="dfseg" data-seg="${id}">${ops.map(([k, l]) => `<button type="button" data-v="${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      const card = (k, body, on) => `<details class="dfc ${on ? 'on' : ''}" ${on || (k === 4 && tn === 5) ? 'open' : ''}><summary>${TL[k][0]} <small>${TL[k][1] === 'ship' ? '🚢 ' + T('본선', 'Ship') : '🏢 ' + T('회사', 'Office')}</small>${tn > k ? ' <span class="dfok">✓</span>' : ''}</summary><div class="dfb">${body}</div></details>`;
      const hrs = d.found ? Math.max(0, Math.round((Date.now() - Date.parse(d.found + 'T00:00:00')) / 36e5)) : 0, c = dCat(d), sp = c.special, canX = !ceo() && d.st !== 'closed' && !(typeof readonly === 'function' && readonly());
      const repAt = (() => { const L = (fl.ev || []).filter(x => x.k === 'report'); return L.length ? L[L.length - 1].at : 0; })(), hrs2 = repAt ? Math.round((Date.now() - repAt) / 36e5) : 0;
      const fbTx = c.fb === 'ship' ? '' : `<div class="dfwarn i">${c.fb === 'office' ? '🏢 ' + T('사무실 감독이 찾은 결함', 'Found by office superintendent') : '🔍 ' + T('외부 검사에서 지적된 결함', 'Found by external inspection') + ' — ' + esc(c.src === 'other' ? (f(0).srcO || SRCX.other[0]) : SRCX[c.src][0])}${d.by ? ' · ' + esc(d.by) : ''}</div>`;
      const c1 = tn === 1 && shp && !ceo() ? `${fl.back && fl.back.to === 1 ? `<div class="dfwarn">↩ ${T('회사 보완 요청', 'Office asks')}: ${e(fl.back.msg)}</div>` : ''}${hrs >= 24 ? `<div class="dfwarn">⏰ ${T('발견 후 24시간 지남 — 바로 보고하세요', 'Over 24 h since found — report now')}</div>` : ''}${fbTx}
          ${adate('f1f', d.found || (s[0] || {}).d || td(), T('발견일', 'Date found'), td())}${adate('f1r', td(), T('회사 보고일', 'Reported on'), td())}
          <label>${T('결함 발생 경위·상세', 'Details')}</label><textarea id="f1t">${e((s[1] || {}).t || d.desc || '')}</textarea>
          <label>${T('안전 운항 영향', 'Safety impact')}</label>${seg('impact', sp ? 'yes' : (f(1).impact || 'no'), [['no', T('영향 없음', 'None')], ['yes', T('영향 있음', 'Yes')]])}
          <div data-dep="impact"><label>${sp ? T('임시 조치 — 설비 사용 중지 또는 대체 수단 (필수)', 'Interim action — stop use or alternative means (required)') : T('임시 경감조치', 'Interim measure')}</label><textarea id="f1m">${e(f(1).mitig)}</textarea></div>
          ${sp ? `<label>${T('사고 보고서 번호 (2.8.2 — 사고 보고서 동시 작성 · DPA 즉시 보고)', 'Incident report no. (2.8.2 — required)')}</label><input id="f1i" value="${e(f(0).incNo)}">` : ''}
          <label>${T('예비품', 'Spare parts')}</label>${seg('spare', f(1).spare || '', [['yes', T('보유', 'Yes')], ['no', T('미보유', 'No')]])}
          <label>${T('수리 방법', 'Repair method')}</label>${seg('method', f(1).method || '', [['ship', T('본선 수리', 'Ship staff')], ['shore', T('육상 수리', 'Shore')]])}
          <label>${T('필요한 지원·수리 계획', 'Support needed / plan')}</label><textarea id="f1p">${e(f(1).plan)}</textarea>
          <label>${T('발견 사진', 'Photos')}</label><div id="ph1"></div>
          <div class="dfsg-r">${sgb('ce1', T('기관장', 'C/E'), true)}${sgb('master1', T('선장', 'Master'), true)}</div>
          <button type="button" class="btn pri dfgo" id="go1">📤 ${T('회사로 보고', 'Report to office')}</button>`
        : fbTx + ro(T('결함', 'Defect'), d.title + (d.desc && d.desc !== d.title ? '\n' + d.desc : '')) + ro(T('발견', 'Found'), `${d.found || ''} · ${d.by || ''}`) + ro(T('사고 보고서', 'Incident report'), f(0).incNo) + ro(T('회사 보고일', 'Reported'), s[2] ? (s[2].d || '') : '') + ro(T('상세', 'Details'), (s[1] || {}).t) + ro(T('안전 운항 영향', 'Impact'), f(1).impact === 'yes' ? T('영향 있음', 'Yes') + (f(1).mitig ? ' — ' + f(1).mitig : '') : f(1).impact ? T('영향 없음', 'None') : '') + ro(T('수리 방법', 'Method'), f(1).method === 'shore' ? T('육상 수리', 'Shore') : f(1).method === 'ship' ? T('본선 수리', 'Ship') : '') + ro(T('필요 지원·계획', 'Plan'), f(1).plan) + `<div id="ph1"></div><div class="dfsg-r">${sgv('ce1', T('기관장', 'C/E'))}${sgv('master1', T('선장', 'Master'))}</div>` + (tn === 1 ? `<p class="muted">🚢 ${T('본선 보고 대기', 'Waiting for ship')}${hrs ? ` · ${T('발견 후', 'since found')} ${hrs}${T('시간', 'h')}` : ''}</p>` : '');
      const cfB = `<label>${T('선급 보고', 'Class')}</label>${seg('cls', f(3).cls || 'na', [['na', T('해당 없음', 'N/A')], ['req', T('필요', 'Required')]])}<div data-dep="cls">${adate('f2c', f(3).clsD || td(), T('선급 보고일', 'Reported to class'))}</div>
          <label>${T('기국 보고', 'Flag')}</label>${seg('flg', f(3).flg || 'na', [['na', T('해당 없음', 'N/A')], ['req', T('필요', 'Required')]])}<div data-dep="flg">${adate('f2f', f(3).flgD || td(), T('기국 보고일', 'Reported to flag'))}</div>`;
      const c2 = tn === 2 && off ? `${hrs2 >= 24 ? `<div class="dfwarn">⏰ ${T('본선 보고 후 24시간 지남 — 접수 확인을 회신하세요 (2.8.3 ③)', 'Over 24 h since the ship reported — acknowledge now')}</div>` : ''}
          ${adate('f2a', f(2).ack || td(), T('공무감독 확인일', 'Acknowledged on'))}${adate('f2d', f(2).target || addM(d.found, 1), T('시정조치 기한', 'Target date'))}
          <label>${T('육상 지시사항', 'Instructions')}</label><textarea id="f2t">${e((s[2] || {}).t)}</textarea>
          ${sp ? `<div class="dfsp"><b>⚠ ${T('선급·기국 통보 결정 — DPA (2.8.2 · 24시간 이내)', 'Class/flag notification — DPA decides (2.8.2 · within 24 h)')}</b>${cfB}${isDpa() ? '' : `<p class="muted">${T('DPA·관리자 계정이 정하고 서명합니다', 'Decided and signed by DPA or admin')}</p>`}</div>` : c.cats[0] === 'gen' ? `<details class="dfmore"><summary>${T('선급·기국 보고 (해당 시)', 'Class / flag report (if applicable)')}</summary>${cfB}</details>` : cfB}
          <div class="dfsg-r">${sgb('tst', T('공무감독 확인', 'Superintendent'), true)}${sp ? sgb('dpa2', T('DPA 통보 결정', 'DPA decision'), isDpa()) : ''}</div>
          <div class="dfbtn"><button type="button" class="btn pri" id="go2">✅ ${T('본선에 지시', 'Send to ship')}</button></div>`
        : ro(T('공무감독 확인일', 'Acknowledged'), f(2).ack) + ro(T('육상 지시사항', 'Instructions'), (s[2] || {}).t) + ro(T('시정조치 기한', 'Target'), f(2).target) + ro(T('선급 보고', 'Class'), f(3).cls === 'req' ? T('필요', 'Required') + ' ' + (f(3).clsD || T('— 보고일 미입력', '— date missing')) : '') + ro(T('기국 보고', 'Flag'), f(3).flg === 'req' ? T('필요', 'Required') + ' ' + (f(3).flgD || '') : '') + `<div class="dfsg-r">${sgv('tst', T('공무감독 확인', 'Superintendent'))}${sgv('dpa2', T('DPA 통보 결정', 'DPA decision'))}</div>` + (tn === 2 ? `<p class="muted">🏢 ${T('회사 확인 대기', 'Waiting for office')}${hrs2 >= 24 ? ' · ⏰ ' + T('24시간 지남', 'over 24 h') : ''}</p>` : '');
      const c3 = tn === 3 && shp && !ceo() ? `${fl.back && fl.back.to === 3 ? `<div class="dfwarn">↩ ${T('회사 보완 요청', 'Office asks')}: ${e(fl.back.msg)}</div>` : ''}${f(2).target ? `<div class="dfwarn i">🎯 ${T('시정조치 기한', 'Target')} ${e(f(2).target)}${(s[2] || {}).t ? ' · ' + e(s[2].t) : ''}</div>` : ''}
          <label>${T('수리·조치 내역 (교환 부품·시운전 결과)', 'Repair details')}</label><textarea id="f3t">${e((s[4] || {}).t)}</textarea>
          <label>${T('수리 사진', 'Repair photos')}</label><div id="ph3"></div>
          ${adate('f3d', (s[4] || {}).d || td(), T('수리 완료일', 'Completed on'), td())}${adate('f3r', td(), T('완료 보고일', 'Reported on'), td())}
          ${f(1).method === 'shore' ? `<label>${T('외주 서비스 보고서', 'Service report')}</label>${seg('svc', f(4).svc || 'na', [['na', T('해당 없음', 'N/A')], ['att', T('수령', 'Received')]])}` : ''}
          <label>${T('원인', 'Cause')}</label><textarea id="f3c">${e(fl.cause || '')}</textarea>
          <label>${T('재발 방지 (예방 조치)', 'Preventive action')}</label><textarea id="f3p">${e(f(5).pa)}</textarea>
          ${sp ? `<div class="dfsp"><b>⚠ ${T('특별 관리 (2.8.2)', 'Special (2.8.2)')}</b>
            <label>${T('시정조치 계획 선급·기국 승인', 'Class/flag approval of repair plan')}</label>${seg('appr', f(4).appr || '', [['ok', T('승인 받음', 'Approved')], ['na', T('해당 없음', 'N/A')]])}<div data-dep="appr">${adate('f3a', f(4).apprD || td(), T('승인일', 'Approved on'))}</div>
            <label>${T('검사원 확인 (수리 완료 후)', 'Surveyor verification')}</label><input id="f3s" value="${e(f(4).svy)}" placeholder="${T('검사원 이름 · 소속', 'Surveyor name')}">${adate('f3v', f(4).svyD || td(), T('확인일', 'Verified on'))}
            <label>${T('통보 공문 · 단기 증서 · 면제·유예 승인서 사본', 'Notices, short-term certificates, exemptions')}</label><div id="ph9"></div></div>` : ''}
          <div class="dfsg-r">${sgb('ce', T('기관장', 'C/E'), true)}${sgb('master', T('선장', 'Master'), true)}</div>
          <button type="button" class="btn pri dfgo" id="go3">📤 ${T('회사로 완료 보고', 'Report completion')}</button>`
        : ro(T('수리 내역', 'Repair'), (s[4] || {}).t) + ro(T('수리 완료일', 'Completed'), (s[4] || {}).d) + ro(T('선급·기국 승인', 'Approval'), f(4).appr === 'ok' ? T('승인', 'Approved') + ' ' + (f(4).apprD || '') : '') + ro(T('검사원 확인', 'Surveyor'), f(4).svy ? f(4).svy + ' · ' + (f(4).svyD || '') : '') + (sp ? '<div id="ph9"></div>' : '') + `<div id="ph3"></div>` + ro(T('원인', 'Cause'), fl.cause) + ro(T('재발 방지', 'Preventive'), f(5).pa) + `<div class="dfsg-r">${sgv('ce', T('기관장', 'C/E'))}${sgv('master', T('선장', 'Master'))}</div>` + (tn === 3 ? `<p class="muted">🚢 ${T('본선 수리·완료 보고 대기', 'Waiting for ship')}</p>` : '');
      const c4 = tn === 4 && off ? `${sp && !f(4).svyD ? `<div class="dfwarn">⚠ ${T('검사원 확인 기록이 없습니다 — ③에서 본선이 넣거나 보완 요청하세요', 'Surveyor verification missing')}</div>` : ''}${adate('f4d', td(), T('종결일 (유효성 검증일)', 'Closed / verified on'), td())}
          <label>${T('확인 의견', 'Comments')}</label><textarea id="f4t">${e((s[6] || {}).t)}</textarea>
          ${sp ? `<div class="dfsp"><b>⚠ ${T('특별 관리 통보 (2.8.2-7)', 'Notifications (2.8.2-7)')}</b><label>${T('용선자 통보 (운항팀)', 'Charterer notified (operations)')}</label>${seg('chr', f(6).chr || 'na', [['na', T('해당 없음', 'N/A')], ['done', T('통보 완료', 'Done')]])}<label>${T('HVPQ 반영 (안전품질팀)', 'HVPQ updated (SQ team)')}</label>${seg('hvpq', f(6).hvpq || 'na', [['na', T('해당 없음', 'N/A')], ['done', T('반영 완료', 'Done')]])}</div>` : ''}
          <label>${T('선대 동종 결함', 'Similar in fleet')}</label>${seg('sim', f(6).sim || 'no', [['no', T('미발생', 'No')], ['yes', T('발생', 'Yes')]])}
          <label>${T('선대 전파', 'Fleet circulation')}</label>${seg('circ', f(6).circ || 'na', [['na', T('해당 없음', 'N/A')], ['done', T('전파 완료', 'Done')]])}
          <div class="dfsg-r">${sgb('tstl', T('공무팀장', 'TST leader'), true)}${sgb('dpa', T('DPA 유효성 검증', 'DPA'), isDpa())}</div>${isDpa() ? '' : `<p class="muted">${T('DPA 서명·종결은 D.P.A·관리자 계정', 'DPA sign/close: DPA or admin')}</p>`}
          <div class="dfbtn">${isDpa() ? `<button type="button" class="btn pri" id="go4">🏁 ${T('종결', 'Close')}</button>` : ''}</div>`
        : ro(T('확인 의견', 'Comments'), (s[6] || {}).t) + `<div class="dfsg-r">${sgv('tstl', T('공무팀장', 'TST leader'))}${sgv('dpa', 'DPA')}</div>` + (tn === 4 ? `<p class="muted">🏢 ${T('회사 종결 대기', 'Waiting for office')}</p>` : tn === 5 ? `<p class="ok">✅ ${T('종결', 'Closed')} ${e((s[6] || {}).d)}</p>` : '');
      const o = ov(`<div class="sjrd-c dff"><div class="sjrd-h">🛠 ${e(fullNo(db, d))}<small>${e(d.title)} · ${e(db.ship.name)} · ${T('발견', 'found')} ${e(d.found || '')}</small></div>
        <div class="dfcatw">${catHTML(c)}${canX ? `<button type="button" class="btn sm" id="dfCri">${c.cri ? T('중요설비 해제', 'Not critical') : T('중요설비로 지정', 'Mark critical')}</button>` : ''}<span style="flex:1"></span><button type="button" class="btn sm" id="dfFull">📄 ${T('보고서 보기·출력', 'Report / print')}</button></div>
        ${sp && d.st !== 'closed' ? `<div class="dfsp"><b>⚠ ${T('특별 관리 결함 (절차서 2.8.2)', 'Special defect (procedure 2.8.2)')}</b><small>${T('사고 보고서 동시 작성·DPA 즉시 보고 → DPA가 선급·기국 통보 결정(24시간) → 설비 사용 중지·대체 수단 → 선급·기국 승인 후 수리 → 검사원 확인 → 결함·사고 양쪽 등재 · 공문·단기 증서 사본 보관', 'Incident report & DPA → DPA decides notification (24 h) → stop use / alternative → approved repair → surveyor verification → filed as defect & incident')}</small></div>` : ''}
        <div class="dft">${[1, 2, 3, 4].map(k => `<span class="${tn === k ? 'on' : tn > k ? 'ok' : ''}">${TL[k][0]}</span>`).join('')}</div>
        ${card(1, c1, tn === 1)}${card(2, c2, tn === 2)}${card(3, c3, tn === 3)}${card(4, c4, tn >= 4)}
        <p class="muted" style="font-size:12.5px">${T('결함 관리대장 · 절차서 GEN-P-01 2.8 · 7단계 보고서는 [보고서 보기·출력]', 'Defect register · procedure 2.8')}</p>
        ${canDel(d) ? `<button type="button" class="btn" id="dfDel" style="width:100%;margin-bottom:8px;color:#C0392B;border-color:#F2C4C4">🗑 ${T('이 결함 삭제', 'Delete this defect')}</button>` : ''}
        <button type="button" class="btn" id="dfX" style="width:100%">${T('닫기', 'Close')}</button></div>`);
      const q = id2 => o.querySelector('#' + id2), val = id2 => (q(id2) || {}).value ? q(id2).value.trim() : '', sv = k => { const b = o.querySelector(`[data-seg="${k}"] button.on`); return b ? b.dataset.v : ''; };
      const deps = () => o.querySelectorAll('[data-dep]').forEach(x => { const k = x.dataset.dep; x.hidden = !(sv(k) === 'yes' || sv(k) === 'req' || sv(k) === 'ok'); }); deps(); bindAuto(o);
      if (q('dfCri')) q('dfCri').onclick = () => { d.criM = c.cri ? 'n' : 'y'; if ((d.criM === 'y') === c.criA) delete d.criM; syncSev(d); keep(); d.upd = Date.now(); persist(); try { render(); } catch (e2) { } window.sjDefFlow(id); };
      q('dfFull').onclick = () => { keep(); DEF.report(id); };
      { const b9 = q('ph9'); if (b9) { const can9 = canX && (tn === 3 || tn === 4 || tn === 2), p9 = () => { b9.innerHTML = can9 || (d.dph || []).length ? phHTML(d.dph || [], can9) : ''; phBindK(b9, db, d, can9, 'dph', p9); }; p9(); } }
      o.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-seg] button'); if (!b) return; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); deps(); });
      o.querySelectorAll('[data-sg]').forEach(b => b.onclick = async () => { const k = b.dataset.sg, r = await sigPad(b.dataset.sgl, (g[k] || {}).name || myNm()); if (!r) return; d.sigs = Object.assign({}, d.sigs || {}, { [k]: r }); if (k === 'dpa') d.sigs.dpa6 = r; d.upd = Date.now(); persist(); keep(); window.sjDefFlow(id); });
      const box1 = q('ph1'), box3 = q('ph3'); const p1 = () => { const c1 = tn === 1 && shp; box1.innerHTML = c1 || (d.fph || []).length ? phHTML(d.fph || [], c1) : ''; phBind1(); }, phBind1 = () => phBindK(box1, db, d, tn === 1 && shp, 'fph', p1), p3 = () => { const c3 = tn === 3 && shp; box3.innerHTML = c3 || (d.rph || []).length ? phHTML(d.rph || [], c3) : ''; phBindK(box3, db, d, tn === 3 && shp, 'rph', p3); }; p1(); p3();
      const keep = () => { /* 쓰던 글은 서명 뒤 다시 그릴 때 잃지 않게 */ const D0 = {}; o.querySelectorAll('textarea[id],input[id]').forEach(x => D0['#' + x.id] = x.value); o.querySelectorAll('[data-seg]').forEach(x => { const b = x.querySelector('button.on'); if (b) D0['@' + x.dataset.seg] = b.dataset.v; }); (window.__dfDr = window.__dfDr || {})[id] = D0; };
      { const D0 = (window.__dfDr || {})[id]; if (D0) { Object.entries(D0).forEach(([k, v]) => { if (k[0] === '#') { const x = o.querySelector(k); if (x && !x.disabled) x.value = v; } else { const g2 = o.querySelector(`[data-seg="${k.slice(1)}"]`); if (g2) g2.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); } }); deps(); } }
      const done = msg => { try { delete (window.__dfDr || {})[id]; } catch (e2) { } d.upd = Date.now(); persist(); toast(msg); try { render(); } catch (e2) { } window.sjDefFlow(id); };
      if (q('dfDel')) q('dfDel').onclick = async () => { if (!(await DEF.del(d.id))) return; o.remove(); DEF.closed(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
      q('dfX').onclick = () => { o.remove(); DEF.closed(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
      if (q('go1')) q('go1').onclick = () => { const t = val('f1t'); if (!t) return toast(T('결함 상세를 적어 주세요', 'Enter details')); if (!sv('method')) return toast(T('수리 방법을 고르세요', 'Choose repair method')); const G = d.sigs || {}; if (!G.ce1 || !G.master1) return toast(T('기관장·선장 서명이 필요합니다', 'C/E and Master signatures required'));
        const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString(), td0 = td();
        if (sp && !val('f1m')) return toast(T('임시 조치(사용 중지·대체 수단)를 적어 주세요', 'Enter the interim action')); if (sp && !val('f1i')) return toast(T('사고 보고서 번호를 넣어 주세요 (2.8.2)', 'Enter the incident report no.'));
        const fd = val('f1f') || d.found || td0, rd = val('f1r') || td0; d.found = fd; d.steps[0] = Object.assign({}, d.steps[0] || {}, { d: fd, f: Object.assign({}, f(0), sp ? { inc: 'yes', incNo: val('f1i') } : {}) });
        d.steps[1] = Object.assign({}, d.steps[1] || {}, { d: rd, by: G.ce1.name, t, at: now0, f: Object.assign({}, f(1), { impact: sv('impact'), mitig: sv('impact') === 'yes' ? val('f1m') : '', spare: sv('spare'), method: sv('method'), plan: val('f1p') }) });
        d.steps[2] = { d: rd, by: G.master1.name, t: '', at: now0, f: {} }; syncSev(d); d.fl = Object.assign({}, d.fl || {}, { back: null }); ev(d, 'report'); done(T('회사로 보고했습니다', 'Reported to office')); };
      if (q('go2')) q('go2').onclick = () => { const tg = val('f2d'); if (!tg) return toast(T('시정조치 기한을 넣으세요', 'Enter target date')); if (!(d.sigs || {}).tst) return toast(T('공무감독 서명이 필요합니다', 'Superintendent signature required'));
        if (sp && !(d.sigs || {}).dpa2) return toast(T('특별 관리 결함 — DPA가 선급·기국 통보를 정하고 서명해야 합니다', 'Special defect — DPA decision & signature required'));
        const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString(), td0 = td(), nm = d.sigs.tst.name;
        d.steps[2] = Object.assign({}, d.steps[2] || { d: td0 }, { t: val('f2t'), by: (d.steps[2] || {}).by || nm, at: now0, f: Object.assign({}, f(2), { ack: val('f2a') || td0, target: tg }) });
        d.steps[3] = { d: td0, by: nm, t: '', at: now0, f: { cls: sv('cls'), clsD: sv('cls') === 'req' ? val('f2c') : '', flg: sv('flg'), flgD: sv('flg') === 'req' ? val('f2f') : '' } }; d.fl = Object.assign({}, d.fl || {}, { back: null }); ev(d, 'confirm'); done(T('본선에 지시했습니다', 'Sent to ship')); };
      if (q('go3')) q('go3').onclick = () => { const t = val('f3t'); if (!t) return toast(T('수리·조치 내역을 적어 주세요', 'Enter repair details')); const G = d.sigs || {}; if (!G.ce || !G.master) return toast(T('기관장·선장 서명이 필요합니다', 'C/E and Master signatures required'));
        const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString(), dd = val('f3d') || td(), cause = val('f3c');
        const spf = sp ? { appr: sv('appr'), apprD: sv('appr') === 'ok' ? val('f3a') : '', svy: val('f3s'), svyD: val('f3s') ? val('f3v') : '' } : {};
        d.steps[4] = Object.assign({}, d.steps[4] || {}, { d: dd, by: G.ce.name, t, at: now0, f: Object.assign({ svc: 'na' }, f(4), sv('svc') ? { svc: sv('svc') } : {}, spf) });
        d.steps[5] = Object.assign({}, d.steps[5] || {}, { d: val('f3r') || td(), by: G.master.name, t: (cause ? T('원인', 'Cause') + ': ' + cause + '\n' : '') + T('조치', 'Action') + ': ' + t, at: now0, f: Object.assign({}, f(5), { pa: val('f3p') }) });
        try { typeof dRepDone === 'function' && dRepDone(db, d, dd); } catch (e2) { } d.fl = Object.assign({}, d.fl || {}, { done: 1, cause, back: null }); ev(d, 'done'); done(T('회사로 완료 보고했습니다', 'Completion reported')); };
      if (q('go4')) q('go4').onclick = async () => { const G = d.sigs || {}; if (!G.tstl || !G.dpa) return toast(T('공무팀장·DPA 서명이 필요합니다', 'TST leader and DPA signatures required'));
        if ((f(3).cls === 'req' && !f(3).clsD) || (f(3).flg === 'req' && !f(3).flgD)) return toast(T('선급·기국 보고일을 먼저 넣으세요 (② 회사 확인)', 'Enter class/flag report date first'));
        if (sp && !f(4).svyD) return toast(T('특별 관리 결함 — 검사원 확인 기록이 있어야 종결할 수 있습니다 (2.8.2-5)', 'Surveyor verification required (2.8.2-5)'));
        if (!(await window.SJUI.ask(T('유효성 검증을 마치고 이 결함을 종결할까요?', 'Close this defect?'), { ok: T('종결', 'Close') }))) return; const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString();
        const cd = val('f4d') || td(); d.steps[6] = { d: cd, by: G.dpa.name, t: val('f4t'), at: now0, f: Object.assign({ sim: sv('sim'), circ: sv('circ'), effT: cd, effBy: G.dpa.name, effOk: true }, sp ? { chr: sv('chr'), hvpq: sv('hvpq') } : {}) }; d.st = 'closed'; delete d.rev; ev(d, 'close'); done(T('종결했습니다', 'Closed')); }; };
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
    async put(d, quiet) { d.upd = Math.max(Date.now(), (d.upd || 0) + 1); D[d.id] = d; try { await IDB.put('d', d); } catch (e) { console.warn('def put', e); } if (!quiet) { dirty(); out(); } },
    changed() { out(); render(); }, flush: () => out(),
    closed() { CUR = null; out(); render(); },
    open(id) { if (!D[id]) { toast(T('결함을 찾지 못했습니다 — 동기화 후 다시', 'Defect not found — sync and retry')); return; } window.sjDefFlow(id); },
    newForm(ship) { if (readonly()) return toast(T('보기 전용 계정입니다', 'Read-only account')); window.sjRegDefNew(ship || ''); },
    report: id => report(id) };
  /* ---- 관리대장 목록·요약 (sejul_reg_def · sejul_sum_reg · 방선 지적 번호 sejul_vdef_map) ---- */
  const rowOf = d => { const S = d.steps || [], k = dStep(d), s6 = S[6], c = (() => { try { return dCat(d); } catch (e) { return null; } })(), f3 = ((S[3] || {}).f) || {}, f0 = ((S[0] || {}).f) || {}, L = (d.fl && d.fl.ev) || [], rp = L.filter(x => x.k === 'report').pop(), tn = dTurn(d);
    const w24 = d.st === 'closed' ? '' : tn === 1 && d.found && Date.now() - Date.parse(d.found + 'T00:00:00') > 864e5 ? 'S' : tn === 2 && rp && Date.now() - rp.at > 864e5 ? 'O' : '', x = L[L.length - 1];
    return { id: d.id, ship: d.ship, no: d.no || '', t: String(d.title || '').replace(/\s+/g, ' ').slice(0, 120), eq: String(d.eqN || '').slice(0, 60), sev: d.sev || 'B', cri: c && c.cri ? 1 : 0, date: d.found || '', step: k, st: d.st === 'closed' ? 'closed' : 'open', cdate: d.st === 'closed' && s6 ? (s6.d || '') : '',
      src: d.vref ? 'vst' : f0.src || '', job: d.hid ? 1 : 0, rid: d.vref ? d.vref.rid : '', fid: d.vref ? d.vref.fid : '', vdone: d.vdone || '', vver: d.vver || '', ph: (d.rph || []).length + (d.fph || []).length, s5: (S[4] || {}).d || '', turn: tn, due: (((S[2] || {}).f) || {}).target || '', back: (d.fl && d.fl.back) ? 1 : 0,
      cat: c ? c.cats : [], sp: c && c.special ? 1 : 0, fbk: c ? c.src : '', srcO: f0.srcO || '', cls: f3.cls === 'req' ? (f3.clsD || '?') : '', flg: f3.flg === 'req' ? (f3.flgD || '?') : '', inc: f0.incNo || '', w24, ev: x ? [x.k, x.at] : null }; };
  const out = () => { try { const ms = OFF() ? '' : myShip(), L = DEF.list().filter(d => !ms || d.ship === ms), rows = L.map(rowOf).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.no || '').localeCompare(a.no || ''));
      localStorage.setItem('sejul_reg_def', JSON.stringify({ at: Date.now(), mode: OFF() ? 'admin' : 'ship', ships: [...new Set(rows.map(r => r.ship))], rows, src: 'def' }));
      const ships = {}; L.forEach(d => { const v = d.ship; if (!v) return; const s = ships[v] = ships[v] || { def: 0, defA: 0, O: [], S: [], D: [], DFE: [] }; if (d.st !== 'closed') { s.def++; try { if (dCat(d).special) s.defA++; } catch (e) { } const tn = dTurn(d), t = `${d.no} ${d.title}`, bk = (d.fl || {}).back;
          if (tn === 1) s.S.push(['def', d.id, T('결함 ① 본선 보고 (24시간)', 'Defect ① report (24 h)') + (bk ? ' — ' + T('보완 요청', 'revise') : ''), t]);
          if (tn === 2) s.O.push(['def', d.id, T('결함 ② 회사 확인 — 본선 보고 접수', 'Defect ② office review'), t]);
          if (tn === 3) s.S.push(['def', d.id, T('결함 ③ 수리·완료 보고', 'Defect ③ repair & completion') + (bk ? ' — ' + T('보완 요청', 'revise') : ''), t]);
          if (tn === 4) s.O.push(['def', d.id, T('결함 ④ 회사 종결 — 공무팀장·DPA 서명', 'Defect ④ close — TST leader / DPA'), t]); }
        const E = (d.fl && d.fl.ev) || [], e = E[E.length - 1]; if (OFF() && e && ['confirm', 'back1', 'back3', 'close'].includes(e.k) && Date.now() - e.at < 3 * 864e5) s.DFE.push([d.id, `${v} ${d.no} ${String(d.title || '').slice(0, 50)}`, e.k, e.at, String(e.msg || '').slice(0, 80)]); });
      Object.values(ships).forEach(s => { s.D = s.O.slice(0, 30).map(x => [x[1], x[2], x[3]]); s.O = s.O.slice(0, 15); s.S = s.S.slice(0, 15); s.DFE = s.DFE.slice(-30); });
      localStorage.setItem('sejul_sum_reg', JSON.stringify({ at: Date.now(), mode: OFF() ? 'admin' : 'ship', ships }));
      const m = {}; DEF.list().forEach(d => { if (d.vref && d.no) m[d.id] = d.ship + ' ' + d.no; }); const js = JSON.stringify(m); if (localStorage.getItem('sejul_vdef_map_h') !== js) { localStorage.setItem('sejul_vdef_map', JSON.stringify({ at: Date.now(), m })); localStorage.setItem('sejul_vdef_map_h', js); }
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
      if (keep.length !== pend().length) pendSet(keep); return out2; },
    async apply(o) { if (!o) return 0; const m = U.me ? U.me() : null;
      if (o.kind === 'SEJUL-DEFP') { if (!o.id || !o.data) return 0; try { const a = await PDB.get(o.id); if (!a) await PDB.put({ id: o.id, ship: o.ship, data: o.data, at: Date.now() }); } catch (e) { } return 0; }
      if (o.kind !== 'SEJUL-DEF' || !o.d || !o.d.id) return 0; const b = o.d; if (m && m.role === 'ship' && b.ship !== m.ship) return 0;
      const a = D[b.id], r = mergeDef(a, b); r._rx = 1; if (a && JSON.stringify(a) === JSON.stringify(r)) return 0; D[r.id] = r; await IDB.put('d', r); return 1; },
    async after(n) { await renum(); out(); render(); },
    track() { return new Map(); } };
  DEF.adapter = A;
  DEF.sync = async () => { const CL = window.SJCLOUD; if (!CL || !CL.sync) return 0; try { return await (CL.syncWait ? CL.syncWait(A) : CL.sync(A)); } catch (e) { return 0; } };
  /* ---- 보고서 (결함·수리 보고서 — 7단계 · 출력) ---- */
  const report = async id => { const d = D[id]; if (!d) return; const S = d.steps || [], f = k => ((S[k] || {}).f) || {}, g = d.sigs || {}, c = dCat(d), e = v => esc(v == null ? '' : v);
    const SRCN = { self: '본선 Ship', office: '사무실 감독 Superintendent', class: '선급 검사 Class', psc: 'PSC / FSC', flag: '기국 Flag', cg: '해양경찰 Coast guard', sire: 'SIRE / CDI', other: '기타 Other' };
    const yn = (v, a, b) => v === 'yes' || v === 'req' || v === 'ok' || v === 'done' || v === 'att' ? a : v ? b : '';
    const row = (l, v) => `<tr><th>${l}</th><td>${v || '<span class="nil">—</span>'}</td></tr>`;
    const sig = (k, l) => `<div class="sg"><small>${l}</small>${g[k] && g[k].img ? `<img src="${g[k].img}" alt="">` : '<span class="nil">미서명 Not signed</span>'}<small>${e((g[k] || {}).name)} ${e(String((g[k] || {}).at || '').slice(0, 16))}</small></div>`;
    const ph = async (L, l) => { if (!(L || []).length) return ''; const im = []; for (const x of L) { const s = await phGet(x); if (s) im.push(`<img src="${s}" alt="">`); } return im.length ? `<div class="phs"><b>${l}</b><div>${im.join('')}</div></div>` : ''; };
    const sec = (n, ko, en, body) => `<section><h3><span>${n}</span>${ko} <em>${en}</em></h3>${body}</section>`;
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${e(d.ship + ' ' + d.no)}</title><style>
      @page{size:A4;margin:12mm}body{font:12.5px/1.45 'Malgun Gothic','Apple SD Gothic Neo',sans-serif;color:#111;margin:0}h1{font-size:19px;margin:0}h1 em,h3 em{font-style:normal;font-weight:400;color:#555;font-size:.8em}
      .hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2.5px solid #1F3864;padding-bottom:6px;margin-bottom:8px}.hd small{color:#444}.cat span{display:inline-block;border:1px solid #999;border-radius:4px;padding:0 6px;margin-right:4px;font-size:11.5px}.cat .sp{border-color:#B42318;color:#B42318;font-weight:700}
      section{break-inside:avoid;margin:8px 0}h3{font-size:13.5px;margin:0 0 4px;background:#EEF2F8;padding:4px 8px;border-left:4px solid #1F3864}h3 span{display:inline-block;min-width:20px;font-weight:800}
      table{width:100%;border-collapse:collapse}th,td{border:1px solid #BFC7D5;padding:4px 6px;vertical-align:top;text-align:left}th{width:30%;background:#F7F9FC;font-weight:600}.nil{color:#999}td{white-space:pre-wrap}
      .sgs{display:flex;gap:8px;margin-top:6px}.sg{flex:1;border:1px solid #BFC7D5;padding:4px;min-height:70px;display:flex;flex-direction:column;align-items:center}.sg img{max-height:48px;max-width:100%}.sg small{color:#444;font-size:11px}
      .phs{margin-top:6px}.phs div{display:flex;flex-wrap:wrap;gap:6px;margin-top:3px}.phs img{width:31%;max-height:150px;object-fit:cover;border:1px solid #ccc}.ft{margin-top:10px;font-size:10.5px;color:#666;border-top:1px solid #ccc;padding-top:4px}</style></head><body>
      <div class="hd"><div><h1>결함·수리 보고서 <em>Defect &amp; Repair Report</em></h1><small>세줄선박관리㈜ Sejul Ship Management · 절차서 GEN-P-01 2.8</small></div><div style="text-align:right"><b style="font-size:16px">${e(d.ship)} ${e(d.no)}</b><br><small>${e(nowStr())}</small></div></div>
      <div class="cat">${c.cats.map(k => `<span>${{ cri: '중요설비 Critical', class: '선급 결과 Class', reg: '규제 결과 Regulatory', gen: '일반 General' }[k]}</span>`).join('')}${c.special ? '<span class="sp">특별 관리 Special (2.8.2)</span>' : ''}${d.st === 'closed' ? '<span>종결 Closed</span>' : ''}</div>
      ${sec('1', '결함 식별', 'Identification', `<table>${row('결함 Defect', `<b>${e(d.title)}</b>${d.desc && d.desc !== d.title ? '\n' + e(d.desc) : ''}`)}${row('발견일 · 발견자 Found', `${e(d.found)} · ${e(d.by)}`)}${row('식별자 Identified by', e(c.src === 'other' && f(0).srcO ? f(0).srcO : SRCN[c.src]))}${row('장비 Equipment', e(d.eqN))}${row('사고 연계 Incident', f(0).incNo ? '사고 보고서 ' + e(f(0).incNo) : '')}</table>`)}
      ${sec('2', '상세 · 임시 조치 (본선 보고)', 'Details & interim measures', `<table>${row('기록일 Date', e((S[1] || {}).d))}${row('경위·상세 Details', e((S[1] || {}).t))}${row('안전 운항 영향 Safety impact', yn(f(1).impact, '영향 있음 Yes', '영향 없음 No'))}${row('임시 조치 Interim action', e(f(1).mitig))}${row('예비품 Spares', yn(f(1).spare, '보유 Yes', '미보유 No'))}${row('수리 방법 Method', f(1).method === 'shore' ? '육상 외주 Shore' : f(1).method === 'ship' ? '본선 자체 Ship staff' : '')}${row('수리 계획·요청 Plan', e(f(1).plan))}${row('회사 보고일 Reported', e((S[2] || {}).d))}</table><div class="sgs">${sig('ce1', '기관장 C/E')}${sig('master1', '선장 Master')}</div>${await ph(d.fph, '발견 사진 Photos')}`)}
      ${sec('3', '회사 확인', 'Company acknowledgement', `<table>${row('공무감독 확인일 Acknowledged', e(f(2).ack))}${row('시정조치 기한 Target date', e(f(2).target))}${row('육상 지시사항 Instructions', e((S[2] || {}).t))}</table><div class="sgs">${sig('tst', '공무감독 Superintendent')}${c.special ? sig('dpa2', 'DPA 통보 결정 DPA decision') : ''}</div>`)}
      ${sec('4', '선급·기국 보고', 'Class / flag notification', `<table>${row('선급 Class', f(3).cls === 'req' ? '보고 Reported ' + e(f(3).clsD) : f(3).cls ? '해당 없음 N/A' : '')}${row('선급 지시 Class instructions', e(f(3).clsI))}${row('기국 Flag', f(3).flg === 'req' ? '보고 Reported ' + e(f(3).flgD) : f(3).flg ? '해당 없음 N/A' : '')}${row('기국 지시 Flag instructions', e(f(3).flgI))}</table>`)}
      ${sec('5', '수리 결과', 'Repair', `<table>${row('수리 완료일 Completed', e((S[4] || {}).d))}${row('수리 내역 Repair details', e((S[4] || {}).t))}${row('외주 서비스 보고서 Service report', f(1).method === 'shore' ? yn(f(4).svc, '수령 Received', '해당 없음 N/A') : '')}${c.special ? row('선급·기국 시정계획 승인 Approval', f(4).appr === 'ok' ? '승인 Approved ' + e(f(4).apprD) : f(4).appr ? '해당 없음 N/A' : '') + row('검사원 확인 Surveyor', f(4).svy ? e(f(4).svy) + ' · ' + e(f(4).svyD) : '') : ''}</table>${await ph(d.rph, '수리 사진 Repair photos')}${await ph(d.dph, '공문·증서 사본 Notices / certificates')}`)}
      ${sec('6', '시정 · 예방 조치', 'Corrective & preventive action', `<table>${row('보고일 Date', e((S[5] || {}).d))}${row('원인 · 시정 조치 Cause & action', e((S[5] || {}).t))}${row('예방 조치 Preventive action', e(f(5).pa))}</table><div class="sgs">${sig('ce', '기관장 C/E')}${sig('master', '선장 Master')}</div>`)}
      ${sec('7', '회사 검토 · 유효성 검증 · 종결', 'Review, effectiveness & closure', `<table>${row('종결일 Closed', e((S[6] || {}).d))}${row('검토 의견 Comments', e((S[6] || {}).t))}${row('선대 동종 결함 Similar in fleet', yn(f(6).sim, '발생 Yes', '미발생 No'))}${row('선대 전파 Fleet circulation', yn(f(6).circ, '전파 완료 Done', '해당 없음 N/A'))}${c.special ? row('용선자 통보 (운항팀) Charterer', yn(f(6).chr, '통보 완료 Done', '해당 없음 N/A')) + row('HVPQ 반영 (안품) HVPQ', yn(f(6).hvpq, '반영 완료 Done', '해당 없음 N/A')) : ''}${row('유효성 검증 Effectiveness', f(6).effOk ? '검증 완료 Verified · ' + e(f(6).effBy) : '')}</table><div class="sgs">${sig('tstl', '공무팀장 TST leader')}${sig('dpa', 'DPA 유효성 검증')}</div>`)}
      <div class="ft">${e(d.ship)} ${e(d.no)} · 결함 관리대장 SEJUL · ${e(nowStr())}</div></body></html>`;
    const o = document.createElement('div'); o.className = 'sjrd dfrp'; o.innerHTML = `<div class="sjrd-c" style="max-width:900px"><div class="dfrp-b"><b>📄 ${e(d.ship)} ${e(d.no)}</b><span style="flex:1"></span><button type="button" class="btn pri" data-p>🖨 ${T('출력 · PDF', 'Print / PDF')}</button><button type="button" class="btn" data-x>${T('닫기', 'Close')}</button></div><iframe title="report"></iframe></div>`; document.body.appendChild(o);
    const fr = o.querySelector('iframe'); fr.srcdoc = html; o.querySelector('[data-x]').onclick = () => o.remove(); o.querySelector('[data-p]').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (x) { toast(x.message); } }; };
  /* ---- 시작 ---- */
  const st3 = document.createElement('style'); st3.textContent = '@media(min-width:900px){body.rail .sjrd{left:var(--sjr-w,248px)}}.dfrp .dfrp-b{display:flex;gap:8px;align-items:center;margin-bottom:8px}.dfrp iframe{width:100%;height:calc(100vh - 150px);border:1px solid #DDE3EC;border-radius:10px;background:#fff}'; document.head.appendChild(st3);
  READY = (async () => { try { const L = await IDB.all('d'); D = {}; (L || []).forEach(d => { if (d && d.id) D[d.id] = d; }); } catch (e) { console.warn('def load', e); }
    try { const L = await IDB.all('eq'); (L || []).forEach(x => { if (x && x.ship) EQC[x.ship] = x; }); } catch (e) { }
    for (const id of pend()) { try { const o = await PDB.get(id); if (o) PHM.set(id, o); } catch (e) { } }
    try { await vdef(); await renum(); } catch (e) { console.warn('def init', e); } out(); return true; })();
})();
