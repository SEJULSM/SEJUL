/* =====================================================================
   아차사고 관리대장 (v102.48) — 2026.12 아차사고 보고서 서식 (GEN-P-01 2.9.6) · 시험 중: 관리자 계정만
   · 저장: 이 기기 IndexedDB 'sejul_nm' · 사진은 결함과 같은 저장소
   · 서버: 결함 관리대장(def.js) 동기화에 얹혀 감 (아차사고 하나 = 파일 하나 NM_<id>_<기기>.json) — 사고 관리대장과 같은 방식
   · 차례: ① 본선 보고 (내용·원인·재발 방지 대책·선장 서명·대책 확인일) → ② 회사 검토 (검토 의견·D.P 확인·종결일) → 완료
   · 번호: 선박명-NM-연도-순번 (no = 'NM-2026-001')
   ===================================================================== */
(function () {
  'use strict';
  if (window.SJNM) return;
  const C = window.SJAPP || { get: () => null, set: () => { } }, U = window.SJUI || {}, T = (k, e) => (U.T ? U.T(k, e) : k);
  const pad = n => String(n).padStart(2, '0'), td = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { try { if (typeof window.toast === 'function') return window.toast(m); if (U.toast) return U.toast(m, 2600); } catch (e) { } };
  const OFF = () => (U.role ? U.role() : (C.get('role') || '')) !== 'ship';
  const myShip = () => String(C.get('vessel') || '').trim();
  const kpAt = (o, r) => (o && (o.img || o.cleared) && (o.at0 || o.at) && r ? Object.assign(r, { at: o.at0 || o.at, at0: o.at0 || o.at, at1: r.at }) : r);
  const clr = p => ({ cleared: true, name: (p && p.name) || '', at0: (p && (p.at0 || p.at)) || '', u: Date.now() });
  const ceo = () => { try { return !!(U.perm && U.perm() === 'ceo'); } catch (e) { return false; } };
  const isDpa = () => { try { const p = U.perm && U.perm(); return p === 'dpa' || p === 'admin'; } catch (e) { return false; } };
  const myNm = () => { try { const m = window.SJCLOUD && SJCLOUD.me && SJCLOUD.me(); return (m && m.user && m.user.name) || ''; } catch (e) { return ''; } };
  const PHN = () => { try { if (U.phone) return U.phone(); } catch (e) { } return innerWidth < 760; };
  const DEV = (() => { try { return localStorage.getItem('sejul_def_dev') || 'x'; } catch (e) { return 'x'; } })();
  const render = () => { try { if (typeof window.render === 'function') window.render(); } catch (e) { } };
  const IDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_nm', 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('a')) d.createObjectStore('a', { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = async (m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('a', m), s = t.objectStore('a'); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
    return { all: () => tx('readonly', s => s.getAll()), put: v => tx('readwrite', s => s.put(v)) }; })();
  let A = {}, READY = null, UI = null;
  const live = a => a && !a.del;
  const fno = a => a ? `${a.ship}-${a.no || ''}` : '';
  const nextNo = ship => { const y = td().slice(0, 4), re = new RegExp('^NM-' + y + '-(\\d+)$'); let mx = 0; Object.values(A).forEach(a => { if (a.ship !== ship || !a.no || a.del) return; const m = re.exec(a.no); if (m) mx = Math.max(mx, +m[1]); }); return `NM-${y}-${String(mx + 1).padStart(3, '0')}`; };
  const dirty = () => { try { if (UI && UI.dirty) UI.dirty(); } catch (e) { } };
  /* 변경 이력 */
  const SNAP = new Map();
  const NLBL = { ship: '선박', no: '아차사고 번호', st: '상태', del: '삭제', rph: '사진', 'h.rd': '보고일', 'h.by': '발견자', 'h.dt': '발생 일시', 'h.tm': '발생 시각', 'h.place': '발생 장소', 'h.cat': '구분', 'h.story': '아차사고 내용', 'h.cause': '원인', 'h.prev': '재발 방지 대책', 'h.cf': '대책 확인일',
    'rv.t': '검토 의견', 'cl.d': '종결일', 'sigs.master': '선장 서명', 'sigs.dpa': 'D.P 서명' };
  const nLog = a => { try { const U2 = window.SJUI; if (!U2 || !U2.LG || !a || !a.id) return; const s0 = SNAP.get(a.id); let o = null; if (s0) { try { o = JSON.parse(s0); } catch (e) { return; } }
    U2.LG.diff(a, o, { dev: DEV, label: p => NLBL[p] || p, created: T('아차사고 등록', 'Near-miss registered'), createdVal: fno(a), photo: p => p === 'rph', skip: p => /^(fl\.ev|_rx|dr|upd)/.test(p) }); } catch (e) { } };
  /* 서식 값 */
  const CAT = ['act', 'cond'], CATN = { act: ['불안전한 행동', 'Unsafe act'], cond: ['불안전한 상태', 'Unsafe condition'] };
  const catTx = L => (L || []).map(k => CATN[k] ? T(CATN[k][0], CATN[k][1]) : k).join(' · ');
  /* 차례 */
  const nTurn = a => { if (!a) return 0; if (a.st === 'closed') return 3; if (!a.rep) return 1; return 2; };
  const TL = { 1: [T('① 본선 보고', "① Ship's report"), 'ship'], 2: [T('② 회사 검토', '② Company review'), 'off'], 3: [T('종결', 'Closed'), ''] };
  const who = a => { const t = nTurn(a); return t === 1 ? 'ship' : t === 2 ? 'off' : ''; };
  const ev = (a, k, msg) => { a.fl = Object.assign({}, a.fl || {}); a.fl.ev = [...(a.fl.ev || []).slice(-19), { k, at: Date.now(), by: myNm() || (OFF() ? 'Office' : 'Ship'), msg: msg || '' }]; };
  const canDel = a => !!(a && !a.del && a.st !== 'closed' && !ceo() && (OFF() || nTurn(a) <= 1));

  const NM = window.SJNM = {
    ready: () => READY, get: id => A[id] || null, list: () => Object.values(A).filter(live), no: fno, turn: nTurn,
    make(ship, o) { o = o || {}; const t = Date.now(); return { id: 'NM' + t.toString(36) + Math.random().toString(36).slice(2, 6), v: 1, ship, no: nextNo(ship), st: 'open', ct: t, upd: t, cdev: DEV, h: Object.assign({ rd: td(), by: '', dt: td(), tm: '', place: '', cat: [], story: '', cause: '', prev: '', cf: '' }, o.h || {}), sigs: {}, fl: {} }; },
    async put(a, quiet) { if (!quiet) nLog(a); a.upd = Math.max(Date.now(), (a.upd || 0) + 1); A[a.id] = a; try { await IDB.put(a); SNAP.set(a.id, JSON.stringify(a)); } catch (e) { console.warn('nm put', e); } if (!quiet) { dirty(); out(); } },
    canDel: id => canDel(A[id]),
    async del(id) { const a = A[id]; if (!canDel(a)) { toast(T('이 아차사고는 지울 수 없습니다 (종결·회사 검토 뒤)', 'Cannot delete')); return false; }
      if (!(await window.SJUI.ask(T(`${fno(a)} 아차사고를 삭제할까요?\n관리대장에서 사라지고 다른 기기에서도 지워집니다.`, 'Delete this near-miss?'), { ok: T('삭제', 'Delete'), danger: true }))) return false;
      a.del = Date.now(); await NM.put(a); toast(T('아차사고를 삭제했습니다', 'Deleted')); render(); return true; },
    open: id => { if (!A[id]) { toast(T('아차사고를 찾지 못했습니다 — 동기화 후 다시', 'Near-miss not found — sync and retry')); return; } flow(id); },
    newForm: (ship, pre) => { if (ceo()) return toast(T('보기 전용 계정입니다', 'Read-only account')); newForm(ship || '', pre || {}); },
    report: id => report(id), out: () => out() };

  /* ---- 등록: PC = 서식에 바로 작성 · 휴대폰 = 간단 등록 ---- */
  function newForm(ship0) { UI = UI || (window.SJDEF && SJDEF.UI); if (!UI) return toast(T('잠시 뒤 다시 해 주세요', 'Try again shortly')); const off = OFF(), names = off ? (U.VES || []) : [myShip()].filter(Boolean); if (!names.length) return toast(T('선박이 없습니다', 'No vessel'));
    const ship = names.length === 1 ? names[0] : (names.includes(ship0) ? ship0 : ''), RPH = [];
    if (!PHN()) { const a0 = NM.make(ship, { h: { by: off ? '' : '' } }); a0._new = names; window.__nmDr = window.__nmDr || {}; delete window.__nmDr[a0.id]; return flow(a0.id, a0); }
    const o = UI.ov(`<div class="sjrd-c"><div class="sjrd-h">⚡ ${T('아차사고 등록', 'Report near-miss')}<small>${T('아차사고 관리대장 · 번호 자동 (선박명-NM-연도-순번) · 절차서 2.9.6', 'Near-miss register · number auto · procedure 2.9.6')}</small></div>
      <div${!off ? ' style="display:none"' : ''}><label>${T('선박', 'Vessel Name')}</label><select id="rnS">${ship ? '' : '<option value="">— 선박을 선택하세요 —</option>'}${names.map(n => `<option ${n === ship ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>${!off ? `<div class="sjrd-ship">🚢 <b>${esc(ship)}</b></div>` : ''}
      <div class="sjrd-g"><div><label>${T('발생 일시', 'Date, Time')}</label><input id="rnD" type="date" value="${td()}" max="${td()}"></div><div><label>${T('시각', 'Time')}</label><input id="rnT" type="time"></div></div>
      <label>${T('발생 장소', 'Place')}</label><input id="rnP" placeholder="${T('예: 선수 갑판 / 기관실 하부', 'e.g. Forecastle deck / engine room bottom')}">
      <label>${T('구분', 'Category')}</label>${UI.chks('rnC', [], CAT, CATN)}
      <label>${T('아차사고 내용', 'Description')}</label><textarea id="rnX" placeholder="${T('무엇을 하다가 어떻게 될 뻔했는지 — 원인·대책은 PC에서', 'What happened — cause and action on PC')}"></textarea>
      <label>${T('사진', 'Photo')} <em>${T('필요할 때만', 'optional')}</em></label><div class="sjph-r"><button type="button" class="btn sm" data-rnph="cam">📷 ${T('촬영', 'Camera')}</button><button type="button" class="btn sm" data-rnph="alb">🖼 ${T('앨범', 'Album')}</button></div><div class="sjph-t" id="rnPh"></div>
      <p class="sjrd-e" id="rnErr"></p>
      <div class="sjrd-b"><button type="button" class="btn" id="rnNo">${T('취소', 'Cancel')}</button><button type="button" class="btn pri" id="rnOk">${T('등록 — 번호 자동 생성', 'Register — number auto')}</button></div>
      <p class="muted" style="font-size:12.5px;margin:8px 0 0">${T('원인·재발 방지 대책·서명 등 보고서는 PC에서 작성합니다.', 'Write the cause, preventive action and signature on PC.')}</p></div>`);
    const rph = () => { o.querySelector('#rnPh').innerHTML = RPH.map((x, i) => `<span class="sjph-i"><img src="${x}" alt=""><button type="button" data-rnx="${i}">✕</button></span>`).join(''); };
    o.querySelectorAll('[data-rnph]').forEach(b => b.onclick = async () => { const L = await UI.pick(b.dataset.rnph === 'cam'); L.forEach(x => RPH.push(x)); rph(); });
    o.querySelector('#rnPh').onclick = async e => { const x = e.target.closest('[data-rnx]'); if (!x) return; if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; RPH.splice(+x.dataset.rnx, 1); rph(); };
    o.querySelector('#rnNo').onclick = () => o.remove();
    o.querySelector('#rnOk').onclick = async () => { const v = id => o.querySelector(id).value.trim(), err = t => { o.querySelector('#rnErr').textContent = t; }, cat = [...o.querySelectorAll('[data-chk="rnC"] input:checked, #rnC input:checked')].map(x => x.value);
      const sh = off ? v('#rnS') : ship; if (!sh) return err(T('선박을 선택하세요', 'Choose the vessel')); if (!v('#rnD')) return err(T('발생 일시를 넣으세요', 'Enter the date')); if (!v('#rnX')) return err(T('아차사고 내용을 적어 주세요', 'Enter the description'));
      const a = NM.make(sh, { h: { dt: v('#rnD'), tm: v('#rnT'), place: v('#rnP'), cat, story: v('#rnX'), by: myNm() } });
      if (RPH.length) { const ids = []; for (const x of RPH) ids.push(await UI.phPut(x, sh)); a.rph = ids; } ev(a, 'new'); await NM.put(a); o.remove(); toast(T('등록했습니다 — ', 'Registered — ') + fno(a)); render(); setTimeout(() => simple(a.id), 120); }; }

  /* ---- 휴대폰 = 보기 + 서명만 (보고서 작성·회사 검토는 PC) ---- */
  function simple(id) { const a = A[id]; if (!a) return; const h = a.h || {}, g = a.sigs || {}, tn = nTurn(a), e = v => esc(v == null ? '' : v);
    const SL = tn === 1 ? [['master', T('선장', 'Master'), 'ship']] : tn === 2 && g.master && g.master.img ? [['dpa', T('D.P 확인', 'Designated Person'), 'dpa']] : tn === 2 ? [['master', T('선장 (서명 없음)', 'Master (not signed)'), 'ship']] : [];
    const canS = w => !ceo() && (w === 'ship' ? !OFF() : w === 'dpa' ? isDpa() : OFF());
    const sgHTML = SL.length ? `<label>${T('서명', 'Signature')} <em>${T('손가락으로', 'finger')}</em></label><div class="dfsg-r">${SL.map(([k, l, w]) => `<div class="dfsg-w">${g[k] && g[k].img ? `<div class="dfsg"><small>${l}</small><img src="${g[k].img}" alt=""><small>${e(g[k].name)} · ${e(String(g[k].at || '').slice(0, 10))}</small></div>` : `<div class="dfsg"><small>${l}</small><span class="muted">${T('미서명', 'not signed')}</span></div>`}${canS(w) ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(l)}">✍ ${g[k] && g[k].img ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}${canS(w) && g[k] && g[k].img ? `<button type="button" class="btn sm r" data-usg="${k}">${T('서명 취소', 'Cancel sign')}</button>` : ''}</div>`).join('')}</div>` : '';
    const st = TL[tn] ? TL[tn][0] : '';
    const o = UI.ov(`<div class="sjrd-c"><div class="sjrd-h">⚡ ${e(fno(a))}<small>${T('아차사고', 'Near-miss')} · ${e(st)}</small></div>
      <div class="dfbox" style="background:#F4F6FA;border-radius:10px;padding:10px 12px"><b>${e(catTx(h.cat) || T('구분 미정', 'Category not set'))}</b><div style="margin-top:4px;white-space:pre-wrap">${e(h.story)}</div><div class="muted" style="font-size:12.5px;margin-top:6px">${e(a.ship)} · ${e(h.dt)} ${e(h.tm || '')}${h.place ? ' · ' + e(h.place) : ''}</div>${(a.rph || []).length ? `<div class="sjph-t" id="nsR" style="margin-top:8px">${a.rph.map(x => `<span class="sjph-i"><img data-sjpi="${x}" alt=""></span>`).join('')}</div>` : ''}</div>
      ${[[T('원인', 'Cause'), h.cause], [T('재발 방지 대책', 'Preventive Action'), h.prev], [T('검토 의견', 'Review Comment'), (a.rv || {}).t]].filter(x => x[1]).map(([l, v]) => `<div class="dfr"><span>${l}</span><b>${e(v).replace(/\n/g, '<br>')}</b></div>`).join('')}
      ${sgHTML}
      <div class="sjrd-b"><button type="button" class="btn" id="nsX">${T('닫기', 'Close')}</button><button type="button" class="btn" id="nsPr">📄 ${T('보고서', 'Report')}</button></div>
      <p class="muted" style="font-size:12.5px;margin:8px 0 0">${T('서명은 여기서 할 수 있고, 원인·재발 방지 대책 작성과 회사 보고·검토는 PC에서 합니다.', 'Sign here; write the cause and preventive action, and report / review on PC.')}</p></div>`);
    { const rb = o.querySelector('#nsR'); if (rb) { UI.phFill(rb); rb.onclick = ev2 => { const im = ev2.target.closest('img[data-sjpi]'); if (im) UI.view(im.dataset.sjpi); }; } }
    o.querySelectorAll('[data-sg]').forEach(b2 => b2.onclick = async () => { const k = b2.dataset.sg, r = await UI.sigPad(b2.dataset.sgl, (g[k] || {}).name || myNm()); if (!r) return; a.sigs = Object.assign({}, a.sigs || {}, { [k]: kpAt((a.sigs || {})[k], r) }); await NM.put(a); toast(T('서명했습니다', 'Signed')); o.remove(); simple(id); });
    o.querySelectorAll('[data-usg]').forEach(b3 => b3.onclick = async () => { const k = b3.dataset.usg; if (!(await window.SJUI.ask(T('이 서명을 취소할까요?\n변경 이력에 남습니다.', 'Cancel this signature?')))) return; a.sigs = Object.assign({}, a.sigs || {}, { [k]: clr((a.sigs || {})[k]) }); await NM.put(a); toast(T('서명을 취소했습니다', 'Signature cancelled')); o.remove(); simple(id); });
    const close = () => { o.remove(); render(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
    o.querySelector('#nsX').onclick = close; o.querySelector('#nsPr').onclick = () => report(id);
    return o; }

  /* ---- PC = 부적합·결함·사고 보고서처럼 서식(표) 그대로 · 칸에 바로 적음 · 지금 차례 줄은 노란색 · tmp = 새 아차사고 (저장 전) ---- */
  function flow(id, tmp) { UI = UI || (window.SJDEF && SJDEF.UI); const a = tmp || A[id], NEW = !!tmp; if (!a || !UI) return; if (PHN() && !NEW) return simple(id);
    const off = OFF() && !ceo(), tn = nTurn(a), h = a.h || {}, rv = a.rv || {}, g = a.sigs || {}, fl = a.fl || {}, e = v => esc(v == null ? '' : v), canX = !ceo();
    const mSig = !!(g.master && g.master.img), OW = off && canX && a.st !== 'closed', can1 = (tn === 1 && canX) || OW, can2 = tn === 2 && off;
    const dis = c => c ? '' : 'disabled';
    const TH = (ko, en, req) => `<th>${ko}${req ? ' <span class="rq">*</span>' : ''}<i>${en}</i></th>`;
    const inp = (i, v, c, ph) => `<input class="i" id="${i}" value="${e(v)}" ${dis(c)} placeholder="${c && ph ? esc(ph) : ''}">`;
    const dt = (i, v, c, max) => `<span class="dtw"><input class="i dt" type="date" id="${i}" value="${e(v)}" ${dis(c)} ${max ? `max="${max}"` : ''}><button type="button" class="dtx" data-dtx="${i}" ${dis(c)} title="${T('날짜 지우기', 'Clear date')}" aria-label="${T('날짜 지우기', 'Clear date')}">✕</button></span>`;
    const ta = (i, v, c, ph, hh) => `<textarea class="i" id="${i}" ${dis(c)} placeholder="${c && ph ? esc(ph) : ''}"${hh ? ` style="min-height:${hh}px"` : ''}>${e(v)}</textarea>`;
    const ck = (nm, on, keys, N, c) => `<div class="dfchks" data-chk="${nm}">${keys.map(k => `<label class="dfchk"><input type="checkbox" value="${k}" ${(on || []).includes(k) ? 'checked' : ''} ${dis(c)}> <span>${esc(N[k][0])} <i>${esc(N[k][1])}</i></span></label>`).join('')}</div>`;
    const sgc = (k, label, c) => { const x = g[k] || {}; return `<div class="dfsgc"><input class="i" id="sgN_${k}" value="${e(x.name || '')}" ${dis(c)} placeholder="${c ? T('직책 / 성명', 'Rank / Name') : ''}"><div class="ncsgr">${x.img ? `<img src="${x.img}" alt=""><small>${e(String(x.at || '').slice(0, 10))}</small>` : x.name ? `<small>${e(String(x.at || '').slice(0, 10))}</small>` : ''}${c ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(label)}">✍ ${x.img ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}${c && x.img ? `<button type="button" class="btn sm r" data-usg="${k}">${T('서명 취소', 'Cancel sign')}</button>` : ''}</div></div>`; };
    const R = (st, th, td0) => `<tr class="${st === tn ? 'now' : ''}">${th}<td colspan="3">${td0}</td></tr>`, R2 = (st, th1, td1, th2, td2) => `<tr class="${st === tn ? 'now' : ''}">${th1}<td>${td1}</td>${th2}<td>${td2}</td></tr>`, SEC = (ko, en, n) => `<tr class="sec"><th colspan="4">${ko}<i>${en}</i>${n ? `<span>${n}</span>` : ''}</th></tr>`;
    const whoL = k => TL[k][1] === 'ship' ? '🚢 ' + T('본선', 'Ship') : '🏢 ' + T('회사', 'Office');
    const warn = [fl.back && fl.back.to === tn ? `↩ ${T('보완 요청', 'Revise')}: ${e(fl.back.msg)}` : ''].filter(Boolean);
    const STEP = { 1: ['ng1', '📤 ' + T('회사로 보고', 'Report to office')], 2: ['ng2', '🏁 ' + T('종결', 'Close')] }[tn];
    const stepOK = tn === 1 ? can1 : tn === 2 ? can2 && isDpa() : false;
    const paper = `<section class="ncpap"><div class="ncph"><div><h2>아차사고 보고서</h2><small>NEAR-MISS REPORT</small></div><div class="ncno">Near-Miss No. <b>${NEW ? T('저장하면 자동', 'auto on save') : e(fno(a))}</b></div></div>
      ${warn.length ? `<div class="dfwarn">${warn.join('<br>')}</div>` : ''}
      <table class="ncft"><colgroup><col style="width:17%"><col style="width:33%"><col style="width:17%"><col style="width:33%"></colgroup>
      ${SEC('본선 보고', "Ship's Report", `① ${whoL(1)}`)}
      ${R2(1, TH('선명', 'Vessel Name', NEW), NEW && (a._new || []).length > 1 ? `<select class="i" id="nShip">${a.ship ? '' : '<option value="">— 선박을 선택하세요 —</option>'}${a._new.map(v => `<option ${v === a.ship ? 'selected' : ''}>${e(v)}</option>`).join('')}</select>` : `<b class="ncv0">${e(a.ship)}</b>`, TH('보고일', 'Report Date'), dt('n1r', h.rd || td(), can1, td()))}
      ${R2(1, TH('발견자', 'Reported by'), inp('n1b', h.by, can1, T('직책 / 성명', 'Rank / Name')), TH('발생 일시', 'Date, Time', 1), `<div style="display:flex;gap:8px">${dt('n1d', h.dt, can1, td()).replace('<span class="dtw">', '<span class="dtw" style="flex:1 1 60%;min-width:0">')}<input class="i" type="time" id="n1t" value="${e(h.tm)}" ${dis(can1)} style="flex:1 1 40%;min-width:0"></div>`)}
      ${R(1, TH('발생 장소', 'Place'), inp('n1p', h.place, can1, T('예: 선수 갑판 / 기관실 하부', 'e.g. Forecastle deck / engine room bottom')))}
      ${R(1, TH('구분', 'Category', 1), ck('cat', h.cat, CAT, CATN, can1))}
      ${R(1, TH('아차사고 내용', 'Description', 1), ta('n1x', h.story, can1, T('무엇을 하다가 어떻게 사고가 날 뻔했는지', 'What was being done and how it nearly became an accident'), 150))}
      ${R(1, TH('원인', 'Cause', 1), ta('n1c', h.cause, can1, '', 80))}
      ${R(1, TH('재발 방지 대책', 'Preventive Action', 1), ta('n1v', h.prev, can1, T('선내 안전품질위원회에서 정한 대책', 'Action agreed at the shipboard safety committee'), 90))}
      ${R(1, TH('사진', 'Photos'), '<div id="nph"></div>')}
      ${R2(1, TH('선장', 'Master', 1), sgc('master', T('선장', 'Master'), can1), TH('대책 확인일', 'Confirmed Date'), dt('n1f', h.cf, can1, td()))}
      ${SEC('회사 검토', 'Company Review', `② ${whoL(2)}`)}
      ${R(2, TH('검토 의견', 'Review Comment', 1), ta('n2t', rv.t, can2, '', 90))}
      ${R2(2, TH('D.P 확인', 'Designated Person'), sgc('dpa', T('D.P 확인', 'Designated Person'), can2 && isDpa() && mSig) + (can2 && isDpa() && !mSig ? `<div class="muted" style="font-size:12.5px;margin-top:4px;color:#B42318">✍ ${T('선장 서명(손 서명)이 있어야 D.P 확인·종결할 수 있습니다', 'Master signature required before D.P close-out')}</div>` : ''), TH('종결일', 'Closed Date'), dt('n2d', a.st === 'closed' ? (a.cl || {}).d : '', can2 && isDpa(), td()))}
      </table></section>`;
    const bar = NEW ? `<div class="sjbar" id="nmBar"><button type="button" class="btn" id="nmX">${T('취소', 'Cancel')}</button><span class="mu">${T('새 아차사고 보고서 — 서식에 바로 작성 · 번호는 저장할 때 자동', 'New report — write directly · number on save')}</span><span class="sp"></span>${UI.AIC && UI.AIC() ? `<button type="button" class="btn" id="nmAi" title="비어 있는 칸만 AI가 한글·영문으로 채웁니다 (사무실 계정)">✨ AI 초안</button>` : ''}<button type="button" class="btn" disabled title="${T('저장한 뒤 출력', 'Save first')}">📄 ${T('출력', 'Print')}</button><button type="button" class="btn" disabled title="${T('저장한 뒤 이력', 'Save first')}">🕘 ${T('이력', 'Log')}</button><button type="button" class="btn" id="nmReg">💾 ${T('저장', 'Save')}</button><button type="button" class="btn sv" id="ng1">${STEP[1]}</button></div>`
      : `<div class="sjbar" id="nmBar">${canDel(a) ? `<button type="button" class="btn dl" id="nmDel" title="${T('이 아차사고 삭제', 'Delete this near-miss')}">🗑</button>` : ''}<span class="mu">${canX ? (stepOK ? T('노란 줄을 채우고 오른쪽 버튼으로 다음 단계', 'Fill the yellow rows, then press the step button') : tn >= 3 ? T('종결', 'Closed') : T('다른 쪽 차례입니다 — 보기만', 'Other side’s turn — view only')) : T('보기 전용', 'Read only')}</span><span class="sp"></span>${UI.AIC && UI.AIC() && canX && tn < 3 ? `<button type="button" class="btn" id="nmAi" title="비어 있는 칸만 AI가 한글·영문으로 채웁니다 (사무실 계정)">✨ AI 초안</button>` : ''}<button type="button" class="btn" id="nmFull">📄 ${T('출력', 'Print')}</button><button type="button" class="btn" id="nmLg">🕘 ${T('이력', 'Log')}</button>${tn === 2 && off ? `<button type="button" class="btn" id="nb1">↩ ${T('보완 요청', 'Revise')}</button>` : ''}${canX && tn < 3 ? `<button type="button" class="btn" id="nmSv">💾 ${T('저장', 'Save')}</button>` : ''}${stepOK && STEP ? `<button type="button" class="btn sv" id="${STEP[0]}">${STEP[1]}</button>` : ''}</div>`;
    const o = UI.ov(`<div class="sjtop"><button type="button" class="btn" id="nmBk">‹ ${T('목록', 'List')}</button><span class="sjtt">⚡ ${NEW ? T('아차사고 보고서 작성', 'Write near-miss report') : T('아차사고 보고서', 'Near-miss report')}<small>${NEW ? T('서식 그대로 적고 [💾 저장] 또는 [📤 회사로 보고]', 'Fill in the form, then save or report') : e(fno(a)) + ' · ' + e(a.ship) + ' · ' + e(h.dt)}</small></span><div class="dft">${[1, 2].map(k => `<span class="${tn === k ? 'on' : tn > k ? 'ok' : ''}">${TL[k][0]}</span>`).join('')}</div></div>
      <div class="sjrd-c dff wide">${paper}${bar}</div>`);
    o.classList.add('sjform');
    try { window.SJUI.F.css(); window.SJUI.F.dirty.clear(); if (!NEW) window.SJUI.LG.mount(o.querySelector('.sjrd-c'), a, a.upd || a.ct); } catch (e2) { }
    const q = id2 => o.querySelector('#' + id2), val = id2 => (q(id2) || {}).value ? q(id2).value.trim() : '', ck2 = nm => [...o.querySelectorAll(`[data-chk="${nm}"] input:checked`)].map(x => x.value);
    UI.bindAuto(o);
    const keep = () => { const D0 = {}; o.querySelectorAll('textarea[id],input[id]').forEach(x => D0['#' + x.id] = x.value); const cks = {}; o.querySelectorAll('[data-chk]').forEach(x => { cks[x.dataset.chk] = [...x.querySelectorAll('input:checked')].map(y => y.value); }); Object.entries(cks).forEach(([k, v]) => D0['%' + k] = v); (window.__nmDr = window.__nmDr || {})[a.id] = D0; };
    { const D0 = (window.__nmDr || {})[a.id] || (canX && a.dr) || null; if (D0) Object.entries(D0).forEach(([k, v]) => { if (k[0] === '#') { const x = o.querySelector(k); if (x && !x.disabled) x.value = v; } else if (k[0] === '%') o.querySelectorAll(`[data-chk="${k.slice(1)}"] input`).forEach(y => { if (!y.disabled) y.checked = (v || []).includes(y.value); }); }); }
    const shut = () => { o.remove(); render(); try { window.SJUI.F.dirty.clear(); } catch (e2) { } if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
    const h1 = () => ({ rd: val('n1r') || td(), by: val('n1b'), dt: val('n1d'), tm: val('n1t'), place: val('n1p'), cat: ck2('cat'), story: val('n1x'), cause: val('n1c'), prev: val('n1v'), cf: val('n1f') });
    const shipOK = () => { const sh = (q('nShip') ? q('nShip').value : '') || a.ship; if (!sh) { toast(T('선박을 선택하세요', 'Choose the vessel')); return false; } if (sh !== a.ship) { a.ship = sh; a.no = nextNo(sh); } return true; };
    const regNew = async () => { if (!shipOK()) return false; keep(); a.h = Object.assign({}, h, h1()); delete a._new; if ((a._ph || []).length) a.rph = [...(a.rph || []), ...(await UI.memPhPut(a._ph, a.ship))]; delete a._ph; a.dr = (window.__nmDr || {})[a.id] || {}; a.ct = a.upd = Date.now(); ev(a, 'new'); await NM.put(a); return true; };
    const saveDr = async () => { if (NEW) return void (await regNew()); keep(); const D0 = (window.__nmDr || {})[a.id]; if (D0 && canX) { a.dr = D0; await NM.put(a); } };
    const leave = () => window.SJUI.F.leave(shut, saveDr);
    const done = async msg => { try { delete (window.__nmDr || {})[a.id]; } catch (e2) { } delete a.dr; delete a._new; await NM.put(a); toast(msg); render(); flow(a.id); };
    if (q('nmX')) q('nmX').onclick = async () => { let d0 = false; try { d0 = window.SJUI.F.dirty.get(); } catch (e2) { } if (d0 && !(await window.SJUI.ask(T('작성 중인 아차사고를 저장하지 않고 닫을까요?', 'Close without saving?'), { ok: T('닫기', 'Close'), danger: true }))) return; shut(); };
    if (q('nmReg')) q('nmReg').onclick = async () => { if (await regNew()) { toast(T('저장했습니다 — ', 'Saved — ') + fno(a)); render(); flow(a.id); } };
    q('nmBk').onclick = NEW ? () => q('nmX').click() : leave;
    if (q('nmSv')) q('nmSv').onclick = async () => { await saveDr(); try { window.SJUI.F.dirty.clear(); } catch (e2) { } toast(T('저장했습니다', 'Saved')); };
    if (q('nmLg')) q('nmLg').onclick = () => window.SJUI.LG.open(a, fno(a));
    if (q('nmFull')) q('nmFull').onclick = () => { keep(); report(a.id); };
    if (UI.aiBind) { const ctx = () => nmCtx(a, o); UI.aiBind(o, NAIF, ctx, 'nm'); if (q('nmAi')) { q('nmAi').onclick = () => UI.aiFull(q('nmAi'), o, NAIF, ctx, NAIFULL); if (UI.aiMenuBind) UI.aiMenuBind(q('nmAi'), o, NAIF, ctx, 'nm'); } }   /* ✨ AI 초안 · 🌐 한↔영 (사무실 계정만 — 사고·결함과 같은 부품) */
    if (q('nmDel')) q('nmDel').onclick = async () => { if (await NM.del(a.id)) shut(); };
    window.sjLeave = cb => window.SJUI.F.leave(() => { shut(); cb && cb(); }, saveDr);
    if (NEW && q('nShip')) q('nShip').addEventListener('change', () => { const v = q('nShip').value; if (!v || v === a.ship) return; keep(); a.ship = v; a.no = nextNo(v); flow(a.id, a); });
    /* 서명 */
    const sgSet = (k, dflt) => { const nm = val('sgN_' + k) || (g[k] || {}).name || dflt || ''; if (!nm) return null; const x = Object.assign({}, (a.sigs || {})[k] || {}); if (x.name !== nm) { x.name = nm; if (!x.at) x.at = new Date().toISOString(); } a.sigs = Object.assign({}, a.sigs || {}, { [k]: x }); return x; };
    o.querySelectorAll('[data-sg]').forEach(b => b.onclick = async () => { const k = b.dataset.sg, r = await UI.sigPad(b.dataset.sgl, val('sgN_' + k) || (g[k] || {}).name || myNm()); if (!r) return; keep(); ((window.__nmDr = window.__nmDr || {})[a.id] = window.__nmDr[a.id] || {})['#sgN_' + k] = r.name; a.sigs = Object.assign({}, a.sigs || {}, { [k]: kpAt((a.sigs || {})[k], r) }); if (NEW) return flow(a.id, a); await NM.put(a); flow(a.id); });
    o.querySelectorAll('[data-usg]').forEach(b3 => b3.onclick = async () => { const k = b3.dataset.usg; if (!(await window.SJUI.ask(T('이 서명을 취소할까요?\n변경 이력에 남습니다.', 'Cancel this signature?')))) return; keep(); a.sigs = Object.assign({}, a.sigs || {}, { [k]: clr((a.sigs || {})[k]) }); if (NEW) return flow(a.id, a); await NM.put(a); flow(a.id); });
    { const box = q('nph'); const p = () => { if (NEW) { a._ph = a._ph || []; UI.memPh(box, a._ph); return; } box.innerHTML = can1 || (a.rph || []).length ? UI.phHTML(a.rph || [], can1) : ''; UI.phBindK(box, { ship: { name: a.ship } }, a, can1, 'rph', p); }; p(); }
    /* ↩ 보완 요청 (회사 → 본선) */
    if (q('nb1')) q('nb1').onclick = async () => { const m = await window.SJUI.askText(T('보완할 내용을 적어 주세요', 'What should be revised?'), { title: T('보완 요청', 'Ask to revise'), ok: T('보완 요청', 'Send back') }); if (m == null) return; if (!String(m).trim()) return toast(T('보완할 내용을 적어 주세요', 'Enter what to revise'));
      delete a.rep; a.fl = Object.assign({}, a.fl || {}, { back: { to: 1, msg: String(m).trim(), at: Date.now() } }); ev(a, 'back1', String(m).trim()); done(T('보완 요청했습니다', 'Sent back')); };
    /* ① 회사로 보고 */
    if (q('ng1')) q('ng1').onclick = async () => { const H1 = h1(); if (!H1.dt) return toast(T('발생 일시를 넣으세요', 'Enter the date')); if (!H1.cat.length) return toast(T('구분을 고르세요', 'Choose the category')); if (!H1.story) return toast(T('아차사고 내용을 적어 주세요', 'Enter the description')); if (!H1.cause) return toast(T('원인을 적어 주세요', 'Enter the cause')); if (!H1.prev) return toast(T('재발 방지 대책을 적어 주세요', 'Enter the preventive action'));
      if (!OFF() && !((a.sigs || {}).master && a.sigs.master.img)) return toast(T('선장 서명이 필요합니다', 'Master signature required'));
      if (NEW) { if (!shipOK()) return; a.ct = a.upd = Date.now(); ev(a, 'new'); if ((a._ph || []).length) a.rph = [...(a.rph || []), ...(await UI.memPhPut(a._ph, a.ship))]; delete a._ph; }
      const s1 = sgSet('master'); a.h = Object.assign({}, h, H1, { cf: H1.cf || td() }); a.rep = { at: Date.now(), d: td(), by: (s1 && s1.name) || myNm() }; a.fl = Object.assign({}, a.fl || {}, { back: null }); ev(a, 'report');
      done(T('회사로 보고했습니다', 'Reported to office')); };
    /* ② 회사 검토 · D.P 종결 */
    if (q('ng2')) q('ng2').onclick = async () => { if (!val('n2t')) return toast(T('검토 의견을 적어 주세요', 'Enter the review comment')); if (!mSig) return toast(T('선장 서명(손 서명)이 있어야 D.P 종결할 수 있습니다', 'Master signature required')); const s2 = sgSet('dpa', myNm()); if (!s2) return toast(T('D.P 확인란에 성명을 적어 주세요', 'Enter the D.P name'));
      if (!(await window.SJUI.ask(T('이 아차사고를 종결할까요?', 'Close this near-miss?'), { ok: T('종결', 'Close') }))) return;
      a.rv = { t: val('n2t'), at: Date.now(), by: myNm() }; a.cl = { d: val('n2d') || td(), by: s2.name, at: Date.now() }; a.st = 'closed'; ev(a, 'close'); done(T('종결했습니다', 'Closed')); };
    return o; }

  /* ---- ✨ AI 초안·🌐 한↔영 (사무실 계정만) ---- */
  const NAIF = { n1x: ['아차사고 내용 (Description)', 'What was being done and how it nearly became an accident — when, where, who, what, how — 2-4 sentences. Past tense. Use only the facts given.', 0],
    n1c: ['원인 (Cause)', '1-2 sentences: why it nearly happened (unsafe act and / or unsafe condition). Past tense.', 0],
    n1v: ['재발 방지 대책 (Preventive action)', '1-3 items agreed on board to prevent it happening again (marking, procedure / checklist, Toolbox Talk, training, maintenance). Future tense.', 1],
    n2t: ['검토 의견 (Company review comment)', "1-2 sentences of the company's (D.P's) review: whether the cause and preventive action are adequate, and anything to add (e.g. share with the fleet). Polite formal Korean.", 0] };
  const NAIFULL = { sys: `Draft the empty fields of the company NEAR-MISS REPORT (GEN-P-01 2.9.6) for the near-miss below. Return ONLY JSON with these keys (omit keys you cannot fill from the facts):
{"n1x":[{"ko":"","en":""}],"n1c":[...],"n1v":[...],"n2t":[...]}
- Each list item = ONE sentence in Korean ("ko") and the SAME sentence in English ("en"); do not number them. Korean polite formal (…했습니다 / …하겠습니다).
- n1x: description of the near-miss, n1c: cause (unsafe act / unsafe condition), n1v: preventive action agreed on board (future tense), n2t: the company (D.P) review comment on whether the cause and preventive action are adequate.`,
    keys: () => false, apply: (o, A, put) => { put('n1x', A.n1x); put('n1c', A.n1c); put('n1v', A.n1v); put('n2t', A.n2t); return 0; } };
  const nmCtx = (a, o) => { const h = a.h || {}, v = id => { const x = o.querySelector('#' + id); return x ? x.value.trim() : ''; }, cat = [...o.querySelectorAll('[data-chk="cat"] input:checked')].map(x => CATN[x.value][1]);
    return [`Vessel: ${a.ship}`, `Date / time: ${v('n1d') || h.dt || ''} ${v('n1t') || h.tm || ''}`, `Place: ${v('n1p') || h.place || ''}`, `Reported by: ${v('n1b') || h.by || ''}`, cat.length ? `Category: ${cat.join(', ')}` : '',
      `Description: ${v('n1x') || h.story || ''}`, (v('n1c') || h.cause) ? `Cause: ${v('n1c') || h.cause}` : '', (v('n1v') || h.prev) ? `Preventive action: ${v('n1v') || h.prev}` : ''].filter(Boolean).join('\n'); };

  /* ---- 출력 (2026.12 아차사고 보고서 서식 · 1쪽) ---- */
  async function report(id) { UI = UI || (window.SJDEF && SJDEF.UI); const a = A[id]; if (!a || !UI) return; const FH = UI.FH, e = FH.e, th = FH.th, cb = FH.cb, dt = FH.dt, h = a.h || {}, rv = a.rv || {}, g = a.sigs || {};
    const tr = (...x) => `<tr>${x.join('')}</tr>`, td2 = (v, n) => `<td class="v" ${n ? `colspan="${n}"` : ''}>${v || ''}</td>`, sec = t => `<tr><td class="sec" colspan="4">${t}</td></tr>`, ck = L => `<div class="ck one">${L.join('')}</div>`, H = hh => `<td class="v" colspan="3" style="height:${hh}mm;vertical-align:top">`;
    let ph = ''; if ((a.rph || []).length) { const im = []; for (const x of a.rph) { const s2 = await UI.phGet(x); if (s2) im.push(`<img src="${s2}" alt="">`); } if (im.length) ph = `<table class="f pb">${sec('첨부 사진 Photos')}<tr><td colspan="4" class="ph">${im.join('')}</td></tr></table>`; }
    const body = `<table class="f">${sec("본선 보고 Ship's Report")}
      ${tr(th('선명', 'Vessel Name'), td2(e(a.ship)), th('보고일', 'Report Date'), td2(dt(a.rep ? a.rep.d || h.rd : h.rd)))}
      ${tr(th('발견자', 'Reported by'), td2(e(h.by)), th('발생 일시', 'Date, Time'), td2(dt(h.dt) + (h.tm ? ' ' + e(h.tm) : '')))}
      ${tr(th('발생 장소', 'Place'), `<td class="v" colspan="3">${e(h.place)}</td>`)}
      ${tr(th('구분', 'Category'), `<td colspan="3">${ck(CAT.map(k => cb((h.cat || []).includes(k), CATN[k][0], CATN[k][1])))}</td>`)}
      ${tr(th('아차사고 내용', 'Description'), H(55) + e(h.story) + '</td>')}
      ${tr(th('원인', 'Cause'), H(22) + e(h.cause) + '</td>')}
      ${tr(th('재발 방지 대책', 'Preventive Action'), H(30) + e(h.prev) + '</td>')}
      ${tr(th('선장', 'Master'), td2(FH.sg(g.master)), th('대책 확인일', 'Confirmed Date'), td2(dt(h.cf)))}
      ${sec('회사 검토 Company Review')}
      ${tr(th('검토 의견', 'Review Comment'), H(30) + e(rv.t) + '</td>')}
      ${tr(th('D.P 확인', 'Designated Person'), td2(FH.sg(g.dpa)), th('종결일', 'Closed Date'), td2(a.st === 'closed' ? dt((a.cl || {}).d) : ''))}</table>${ph}`;
    UI.showForm(UI.formHTML('아차사고 보고서', 'NEAR-MISS REPORT', 'Near-Miss No.', fno(a), body), fno(a)); }

  /* ---- 관리대장 목록·요약 (sejul_reg_nm · sejul_sum_nm) ---- */
  const rowOf = a => { const h = a.h || {}, tn = nTurn(a), g = a.sigs || {};
    return { id: a.id, ship: a.ship, no: a.no || '', fno: fno(a), wl: a.st === 'closed' ? [] : [['master', '선장'], ['dpa', 'D.P']].filter(([k2]) => !(g[k2] && g[k2].img)).map(x => x[1]), date: h.dt || '', cat: h.cat || [], place: h.place || '', by: h.by || '', t: String(h.story || '').replace(/\s+/g, ' ').slice(0, 140), cause: String(h.cause || '').replace(/\s+/g, ' ').slice(0, 140), prev: String(h.prev || '').replace(/\s+/g, ' ').slice(0, 140), turn: tn, who: who(a), st: a.st === 'closed' ? 'closed' : 'open', cdate: a.st === 'closed' ? ((a.cl || {}).d || '') : '', back: (a.fl && a.fl.back) ? 1 : 0, ph: (a.rph || []).length }; };
  function out() { try { const ms = OFF() ? '' : myShip(), L = NM.list().filter(a => !ms || a.ship === ms), rows = L.map(a => { const r = rowOf(a); try { const q = window.SJUI && SJUI.LG && SJUI.LG.sum(a); if (q) r.le = q; } catch (e) { } return r; }).sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.no || '').localeCompare(x.no || ''));
      localStorage.setItem('sejul_reg_nm', JSON.stringify({ at: Date.now(), mode: OFF() ? 'admin' : 'ship', rows }));
    } catch (e) { console.warn('nm out', e); } }

  /* ---- 서버 동기화: 결함 관리대장 동기화에 얹음 (사고와 같은 방식) ---- */
  const renum = async () => { const by = {}; Object.values(A).filter(live).forEach(a => { if (a.no) (by[a.ship + '|' + a.no] = by[a.ship + '|' + a.no] || []).push(a); }); let n = 0;
    for (const L of Object.values(by)) { if (L.length < 2) continue; L.sort((x, y) => (x.ct || 0) - (y.ct || 0) || String(x.id).localeCompare(String(y.id))); for (const a of L.slice(1)) { a.no = nextNo(a.ship); await IDB.put(a); n++; } } return n; };
  const EXTN = { kind: o => o && o.kind === 'SEJUL-NM',
    files(m) { const ship = m && m.role === 'ship' ? m.ship : null; return Object.values(A).filter(a => a.ship && (!ship || a.ship === ship)).map(a => ({ name: `NM_${a.id}_${DEV}.json`, ship: a.ship, core: a, obj: { kind: 'SEJUL-NM', v: 1, a } })); },
    async apply(o, m) { const b = o.a; if (!b || !b.id) return 0; if (m && m.role === 'ship' && b.ship !== m.ship) return 0; const x = A[b.id], r = UI && UI.merge ? UI.merge(x, b) : b; r._rx = 1; if (x && JSON.stringify(x) === JSON.stringify(r)) return 0; A[r.id] = r; await IDB.put(r); SNAP.set(r.id, JSON.stringify(r)); return 1; },
    async after() { await renum(); out(); } };

  READY = (async () => { for (let i = 0; i < 100 && !window.SJDEF; i++) await new Promise(r => setTimeout(r, 50)); if (!window.SJDEF) return false; UI = SJDEF.UI; (SJDEF.ext = SJDEF.ext || []).push(EXTN);
    try { const L = await IDB.all(); A = {}; (L || []).forEach(a => { if (a && a.id) { A[a.id] = a; SNAP.set(a.id, JSON.stringify(a)); } }); } catch (e) { console.warn('nm load', e); }
    try { await renum(); } catch (e) { } out(); return true; })();
})();
