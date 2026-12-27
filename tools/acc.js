/* =====================================================================
   사고 관리대장 (v101) — 2026.12 사고 보고서 서식 (GEN-P-01 2.9)
   · 저장: 이 기기 IndexedDB 'sejul_acc' (a = 사고) · 사진은 결함과 같은 저장소
   · 서버: 결함 관리대장(def.js)의 동기화에 얹혀 감 (도구 'def' · 사고 하나 = 파일 하나 ACC_<사고>_<기기>.json)
   · 차례: ① 본선 보고 → ② 회사 확인·조사 → ③ 원인 분석·조치 → ④ 종결 (안전품질팀장·D.P) → ⑤ 유효성 검증
   · 번호: 선박명-ACC-연도-순번 (no = 'ACC-2026-001')
   · 결함 연계 (외항선만): 사고 ↔ 결함 서로 id·번호를 가짐 — 한쪽에서 '작성'을 고르면 다른 쪽도 만들어 두 관리대장에 다 올라감
   ===================================================================== */
(function () {
  'use strict';
  if (window.SJACC) return;
  const C = window.SJAPP || { get: () => null, set: () => { } }, U = window.SJUI || {}, T = (k, e) => (U.T ? U.T(k, e) : k);
  const isFV = v => U.foreign ? U.foreign(v) : ['SUNNY QUEEN', 'KTS WHITE'].includes(String(v || '').toUpperCase().trim());
  const pad = n => String(n).padStart(2, '0'), td = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nowStr = () => { const d = new Date(); return `${td(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { try { if (typeof window.toast === 'function') return window.toast(m); if (U.toast) return U.toast(m, 2600); } catch (e) { } };
  const OFF = () => (U.role ? U.role() : (C.get('role') || '')) !== 'ship';
  const myShip = () => String(C.get('vessel') || '').trim();
  const kpAt = (o, r) => (o && (o.img || o.cleared) && (o.at0 || o.at) && r ? Object.assign(r, { at: o.at0 || o.at, at0: o.at0 || o.at, at1: r.at }) : r);
  const clr = p => ({ cleared: true, name: (p && p.name) || '', at0: (p && (p.at0 || p.at)) || '', u: Date.now() });   /* v102.15: 서명 취소 — 처음 서명일은 at0로 남김 */
   /* v102.14: 다시 서명해도 처음 서명일 유지 (실제 다시 서명한 때 = at1) */
  const ceo = () => { try { return !!(U.perm && U.perm() === 'ceo'); } catch (e) { return false; } };
  const isDpa = () => { try { const p = U.perm && U.perm(); return p === 'dpa' || p === 'admin'; } catch (e) { return false; } };
  const myNm = () => { try { const m = window.SJCLOUD && SJCLOUD.me && SJCLOUD.me(); return (m && m.user && m.user.name) || ''; } catch (e) { return ''; } };
  const DEV = (() => { try { return localStorage.getItem('sejul_def_dev') || 'x'; } catch (e) { return 'x'; } })();
  const render = () => { try { if (typeof window.render === 'function') window.render(); } catch (e) { } };
  const IDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_acc', 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('a')) d.createObjectStore('a', { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const tx = async (m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('a', m), s = t.objectStore('a'); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
    return { all: () => tx('readonly', s => s.getAll()), put: v => tx('readwrite', s => s.put(v)) }; })();
  let A = {}, READY = null, UI = null;
  const live = a => a && !a.del;
  const fno = a => a ? `${a.ship}-${a.no || ''}` : '';
  const nextNo = ship => { const y = td().slice(0, 4), re = new RegExp('^ACC-' + y + '-(\\d+)$'); let mx = 0; Object.values(A).forEach(a => { if (a.ship !== ship || !a.no || a.del) return; const m = re.exec(a.no); if (m) mx = Math.max(mx, +m[1]); }); return `ACC-${y}-${String(mx + 1).padStart(3, '0')}`; };
  const dirty = () => { try { if (UI && UI.dirty) UI.dirty(); } catch (e) { } };
  /* 변경 이력 */
  const SNAP = new Map();
  const ALBL = { ship: '선박', no: '사고 번호', st: '상태', del: '삭제', rph: '사고 사진', 'h.dt': '발생 일시', 'h.place': '발생 장소', 'h.cargo': '적재 화물', 'h.wx': '기상·해상', 'h.cond': '선박 상태', 'h.condO': '선박 상태 (기타)', 'h.type': '사고 유형', 'h.typeO': '사고 유형 (기타)', 'h.pers': '피해 — 인명', 'h.hull': '피해 — 선체·장비', 'h.pol': '피해 — 오염', 'h.down': '피해 — 운항 손실', 'h.defOn': '결함 연계', defId: '결함 연계', 'h.story': '사고 경위', 'h.imm': '초동 조치',
    'inv.who': '조사관', 'inv.name': '조사관 성명', 'inv.ext': '외부 통보', 'inv.extO': '외부 통보 (기타)', 'ca.ic': '직접 원인', 'ca.rc': '근본 원인', 'ca.rcO': '근본 원인 (기타)', 'ca.c': '시정조치', 'ca.p': '예방조치', 'ca.fc': '선대 전파', 'ca.d': '조치 완료일', 'cl.d': '종결일', 'eff.tg': '검증 예정일', 'eff.t': '검증 내용', 'eff.r': '검증 결과', 'eff.d': '검증일',
    'sigs.hod': '책임 부서장 서명', 'sigs.master': '선장 서명', 'sigs.done': '조치 완료자 서명', 'sigs.sql': '안전품질팀장 서명', 'sigs.dpa': 'D.P 서명', 'sigs.ver': '검증자 서명' };
  const aLog = a => { try { const U2 = window.SJUI; if (!U2 || !U2.LG || !a || !a.id) return; const s0 = SNAP.get(a.id); let o = null; if (s0) { try { o = JSON.parse(s0); } catch (e) { return; } }
    U2.LG.diff(a, o, { dev: DEV, label: p => ALBL[p] || p, created: T('사고 등록', 'Accident registered'), createdVal: fno(a), photo: p => p === 'rph', skip: p => /^(fl\.ev|_rx|dr|upd)/.test(p) }); } catch (e) { } };
  /* 서식 값 */
  const COND = ['sea', 'anc', 'alg', 'cgo', 'dock', 'oth'], CONDN = { sea: ['항해 중', 'At sea'], anc: ['묘박 중', 'At anchor'], alg: ['접안·계류 중', 'Alongside'], cgo: ['하역 중', 'Cargo operation'], dock: ['입거·수리 중', 'In dock, repair'], oth: ['기타', 'Others'] };
  const TYPE = ['inj', 'fire', 'col', 'grd', 'pol', 'mach', 'cgo', 'oth'], TYPEN = { inj: ['인명 사상', 'Injury, fatality'], fire: ['화재·폭발', 'Fire, explosion'], col: ['충돌·접촉', 'Collision, contact'], grd: ['좌초', 'Grounding'], pol: ['오염', 'Pollution'], mach: ['기관 손상', 'Machinery damage'], cgo: ['화물 사고', 'Cargo incident'], oth: ['기타', 'Others'] };
  const EXT = ['na', 'cf', 'cg', 'own', 'mof', 'oth'], EXTN = { na: ['해당없음', 'N/A'], cf: ['선급·기국', 'Class, Flag'], cg: ['해경·VTS', 'Coast guard, VTS'], own: ['선주·용선주', 'Owner, Charterer'], mof: ['지방해양수산청', 'Maritime office'], oth: ['기타', 'Others'] };
  const RCG = [['시스템적 원인', 'System', ['proc', 'nc', 'rep', 'ra', 'law']], ['인적 원인', 'Human', ['skill', 'err', 'third']], ['환경적 원인', 'Environmental', ['shore', 'wx', 'age', 'dsg']], ['', '', ['oth']]];
  const RCN = { proc: ['절차 미비', 'Inadequate procedure'], nc: ['절차 미준수', 'Non-compliance'], rep: ['재발 사고', 'Repeated accident'], ra: ['위험성 평가 미식별', 'Not in RA'], law: ['법적 요구사항 위반', 'Legal breach'], skill: ['지식·직무능력 부족', 'Lack of skill'], err: ['업무자 과실', 'Personal error'], third: ['외부 인원 과실', 'Third-party error'], shore: ['육상 지원 미비', 'Shore support'], wx: ['악천후·불가항력', 'Force majeure'], age: ['선체·기기 노후', 'Ageing'], dsg: ['재질·설계 불량', 'Design fault'], oth: ['기타:', 'Others'] };
  const FC = ['flash', 'll'], FCN = { flash: ['사고 속보', 'Safety flash'], ll: ['교훈 전파', 'Lessons learnt'] };
  const nm2 = (N, k) => T(N[k][0], N[k][1]);
  /* 차례 */
  const vDone = a => !!(a && a.eff && a.eff.d && a.eff.r === 'ok');
  const aTurn = a => { if (!a) return 0; if (a.st === 'closed') return vDone(a) ? 6 : 5; if (!a.rep) return 1; if (!a.inv || !a.inv.at) return 2; if (!(a.ca && a.ca.at)) return 3; return 4; };
  const TL = { 1: [T('① 본선 보고', '① Ship report'), 'ship'], 2: [T('② 회사 확인·조사', '② Review & investigation'), 'off'], 3: [T('③ 원인 분석·조치', '③ Cause & action'), 'inv'], 4: [T('④ 종결', '④ Close-out'), 'off'], 5: [T('⑤ 유효성 검증', '⑤ Effectiveness'), 'off'], 6: [T('완료', 'Done'), ''] };
  const invShip = a => !(a.inv && a.inv.who === 'shore');   /* 선장 조사 = 본선이 ③ 작성 */
  const who = a => { const t = aTurn(a); return t === 1 ? 'ship' : t === 3 ? (invShip(a) ? 'ship' : 'off') : t === 2 || t === 4 || t === 5 ? 'off' : ''; };
  const ev = (a, k, msg) => { a.fl = Object.assign({}, a.fl || {}); a.fl.ev = [...(a.fl.ev || []).slice(-19), { k, at: Date.now(), by: myNm() || (OFF() ? 'Office' : 'Ship'), msg: msg || '' }]; };
  const canDel = a => !!(a && !a.del && a.st !== 'closed' && !ceo() && (OFF() || aTurn(a) <= 1));

  const ACC = window.SJACC = {
    ready: () => READY, get: id => A[id] || null, list: () => Object.values(A).filter(live), no: fno, turn: aTurn,
    make(ship, o) { o = o || {}; const t = Date.now(); return { id: 'AC' + t.toString(36) + Math.random().toString(36).slice(2, 6), v: 1, ship, no: nextNo(ship), st: 'open', ct: t, upd: t, cdev: DEV, h: Object.assign({ dt: td(), tm: '', place: '', cargo: '', wx: '', cond: [], type: [], pers: '', hull: '', pol: '', down: '', defOn: 'na', story: '', imm: '' }, o.h || {}), sigs: {}, fl: {} }; },
    async put(a, quiet) { if (!quiet) aLog(a); a.upd = Math.max(Date.now(), (a.upd || 0) + 1); A[a.id] = a; try { await IDB.put(a); SNAP.set(a.id, JSON.stringify(a)); } catch (e) { console.warn('acc put', e); } if (!quiet) { dirty(); out(); } },
    canDel: id => canDel(A[id]),
    async del(id) { const a = A[id]; if (!canDel(a)) { toast(T('이 사고는 지울 수 없습니다 (종결·회사 확인 뒤)', 'Cannot delete')); return false; }
      if (!(await window.SJUI.ask(T(`${fno(a)} 사고를 삭제할까요?\n관리대장에서 사라지고 다른 기기에서도 지워집니다.${a.defId ? '\n연계된 결함은 지우지 않고 연계만 끊습니다.' : ''}`, 'Delete this accident?'), { ok: T('삭제', 'Delete'), danger: true }))) return false;
      a.del = Date.now(); await ACC.put(a); if (a.defId && window.SJDEF) { const d = SJDEF.get(a.defId); if (d && d.accId === a.id) { delete d.accId; d.steps[0].f = Object.assign({}, d.steps[0].f, { incNo: '' }); await SJDEF.put(d); } } toast(T('사고를 삭제했습니다', 'Deleted')); render(); return true; },
    open: id => { if (!A[id]) { toast(T('사고를 찾지 못했습니다 — 동기화 후 다시', 'Accident not found — sync and retry')); return; } flow(id); },
    newForm: (ship, pre) => { if (ceo()) return toast(T('보기 전용 계정입니다', 'Read-only account')); newForm(ship || '', pre || {}); },
    report: id => report(id), embed: (id, host) => flow(id, null, host),
    /* 결함에서 '사고 연계 — 작성' → 사고 보고서를 만들고 서로 연결 */
    async fromDef(d, quiet) { if (!d || d.accId) return null; const a = ACC.make(d.ship, { h: { dt: d.found || td(), type: ['mach'], hull: d.title || '', story: (((d.steps || [])[1] || {}).t) || d.desc || '', imm: (((d.steps || [])[1] || {}).f || {}).mitig || '', defOn: 'yes' } }); a.defId = d.id; ev(a, 'fromDef');
      await ACC.put(a); d.accId = a.id; d.steps[0].f = Object.assign({}, d.steps[0].f || {}, { inc: 'yes', incNo: fno(a) }); await SJDEF.put(d);
      toast(T('사고 보고서도 만들었습니다 — ', 'Accident report made — ') + fno(a)); return a; },
    /* 결함이 바뀌면 (번호 등) 사고 쪽 표시만 맞춤 */
    linkSync(d) { if (!d || !d.accId) return; const a = A[d.accId]; if (a && a.defId !== d.id) { a.defId = d.id; ACC.put(a, true); } },
    out: () => out() };

  /* ---- 등록 ---- */
  function newForm(ship0, pre) { UI = UI || (window.SJDEF && SJDEF.UI); if (!UI) return toast(T('잠시 뒤 다시 해 주세요', 'Try again shortly')); const off = OFF(), names = off ? (U.VES || []) : [myShip()].filter(Boolean); if (!names.length) return toast(T('선박이 없습니다', 'No vessel'));
    const ship = names.length === 1 ? names[0] : '', PHN = (()=>{try{const U=window.SJUI;if(U&&U.phone)return U.phone()}catch(e){}return innerWidth < 760})(), RPH = [];
    if (!PHN && !pre.def) { const a0 = ACC.make(ship, { h: { cond: [], type: [], defOn: '' } }); a0._new = names; window.__acDr = window.__acDr || {}; delete window.__acDr[a0.id]; return flow(a0.id, a0); }
    const o = UI.ov(`<div class="sjrd-c"><div class="sjrd-h">🚨 ${T('사고 등록', 'Report accident')}<small>${T('사고 관리대장 · 번호 자동 (선박명-ACC-연도-순번) · 절차서 2.9 · 발생 즉시(2시간 이내) 전화 보고 후 24시간 이내 보고서', 'Accident register · number auto · procedure 2.9 · phone the D.P within 2 h, report within 24 h')}</small></div>
      <div${!off ? ' style="display:none"' : ''}><label>${T('선박', 'Vessel Name')}</label><select id="raS">${ship ? '' : '<option value="">— 선박을 선택하세요 —</option>'}${names.map(n => `<option ${n === ship ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>${!off ? `<div class="sjrd-ship">🚢 <b>${esc(ship)}</b></div>` : ''}
      <div class="sjrd-g"><div><label>${T('발생 일시', 'Date, Time of Accident')}</label><input id="raD" type="date" value="${td()}" max="${td()}"></div><div><label>${T('시각', 'Time')}</label><input id="raT" type="time"></div></div>
      <label>${T('발생 장소 (위치)', 'Place (Position)')}</label><input id="raP" placeholder="${T('예: 울산항 3번 부두 / 35-10N 129-30E', 'e.g. Ulsan No.3 berth / position')}">
      <label>${T('사고 유형', 'Type of Accident')}</label>${UI.chks('raY', [], TYPE, TYPEN)}<input id="raYo" placeholder="${T('기타 — 무엇인지', 'Others — specify')}" hidden>
      <label>${T('사고 경위 (간단히)', 'What happened (brief)')}</label><textarea id="raX" placeholder="${T('언제·어디서·누가·무엇을·어떻게·왜 — 나머지는 다음 화면에서', '5W1H — details on the next screen')}"></textarea>
      <label>${T('사진', 'Photo')} <em>${T('필요할 때만', 'optional')}</em></label><div class="sjph-r"><button type="button" class="btn sm" data-raph="cam">📷 ${T('촬영', 'Camera')}</button><button type="button" class="btn sm" data-raph="alb">🖼 ${T('앨범', 'Album')}</button></div><div class="sjph-t" id="raPh"></div>
      <p class="sjrd-e" id="raErr"></p>
      <div class="sjrd-b"><button type="button" class="btn" id="raNo">${T('취소', 'Cancel')}</button><button type="button" class="btn pri" id="raOk">${T('등록 — 번호 자동 생성', 'Register — number auto')}</button></div>
      <p class="muted" style="font-size:12.5px;margin:8px 0 0">${PHN ? T('등록한 뒤 [D.P로 보고]를 누릅니다. 피해 내용·초동 조치·서명 등 보고서는 PC에서 작성합니다.', 'After registering, press [Report to D.P]. Write the report on PC.') : T('등록하면 ① 본선 보고 화면이 열립니다 (피해 내용·초동 조치·서명).', 'The ship report screen opens next.')}</p></div>`);
    const yb = o.querySelector('[data-chk="raY"]'); yb.onchange = () => { o.querySelector('#raYo').hidden = !yb.querySelector('input[value="oth"]').checked; };
    const rph = () => { o.querySelector('#raPh').innerHTML = RPH.map((s, k) => `<span class="sjph-i"><img src="${s}" alt=""><b><i data-rax="${k}">✕</i></b></span>`).join(''); };
    o.querySelectorAll('[data-raph]').forEach(b => b.onclick = async () => { const L = await UI.pick(b.dataset.raph === 'cam'); L.forEach(x => RPH.push(x)); rph(); });
    o.querySelector('#raPh').onclick = async e => { const x = e.target.closest('[data-rax]'); if (!x) return; if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; RPH.splice(+x.dataset.rax, 1); rph(); };
    o.querySelector('#raNo').onclick = () => { o.remove(); render(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e) { } } };
    o.querySelector('#raOk').onclick = async () => { const v = id => o.querySelector(id).value.trim(), err = t => { o.querySelector('#raErr').textContent = t; }, ty = [...yb.querySelectorAll('input:checked')].map(x => x.value);
      if (!ty.length) return err(T('사고 유형을 고르세요', 'Choose the type of accident')); if (ty.includes('oth') && !v('#raYo')) return err(T('기타 유형을 적어 주세요', 'Specify the type')); if (!v('#raX')) return err(T('사고 경위를 간단히 적어 주세요', 'Describe briefly what happened'));
      const sh = o.querySelector('#raS') ? o.querySelector('#raS').value : ship; if (!sh) return err(T('선박을 선택하세요', 'Choose the vessel')); const a = ACC.make(sh, { h: { dt: v('#raD') || td(), tm: v('#raT'), place: v('#raP'), type: ty, typeO: ty.includes('oth') ? v('#raYo') : '', story: v('#raX') } });
      if (RPH.length) { const ids = []; for (const x of RPH) ids.push(await UI.phPut(x, sh)); a.rph = ids; } ev(a, 'new'); await ACC.put(a); o.remove(); toast(T('등록했습니다 — ', 'Registered — ') + fno(a)); render(); setTimeout(() => flow(a.id), 120); }; }

  /* ---- 휴대폰 = 사고 등록 + D.P로 보고만 — 피해 내용·초동 조치·서명·원인 분석 등 보고서 작성은 모두 PC ---- */
  function simple(id) { const a = A[id]; if (!a) return; const h = a.h || {}, ca = a.ca || {}, inv = a.inv || {}, tn = aTurn(a), e = v => esc(v == null ? '' : v), list = (L, N, o2) => (L || []).map(k => k === 'oth' ? T('기타', 'Others') + (o2 ? ': ' + o2 : '') : nm2(N, k)).join(' · ');
    const g = a.sigs || {}, SL = { 1: [['hod', T('책임 부서장', 'Head of Dept.'), 'ship'], ['master', T('선장', 'Master'), 'ship']], 3: [['done', T('조치 완료자', 'Completed by'), invShip(a) ? 'ship' : 'off']], 4: [['sql', T('안전품질팀장', 'SQ Team Leader'), 'off'], ['dpa', T('D.P 확인', 'Designated Person'), 'dpa']], 5: [['ver', T('검증자', 'Verified By'), 'dpa']] }[tn] || []; { const mOk = !!(g.master && g.master.img); if (tn > 1 && tn <= 4 && !mOk) SL.unshift(['master', T('선장 (서명 없음)', 'Master (not signed)'), 'ship']); if (!mOk || !(g.sql && g.sql.img)) for (let i = SL.length - 1; i >= 0; i--) if (SL[i][0] === 'dpa') SL.splice(i, 1); }   /* v101.3: 선장 서명이 있어야 D.P 서명 — 빠진 선장 서명은 휴대폰에서 언제든 */
    const canS = w => !ceo() && (w === 'ship' ? !OFF() : w === 'dpa' ? isDpa() : OFF()), sgHTML = SL.length ? `<label>${T('서명', 'Signature')} <em>${T('손가락으로', 'finger')}</em></label><div class="dfsg-r">${SL.map(([k, l, w]) => `<div class="dfsg-w">${g[k] && g[k].img ? `<div class="dfsg"><small>${l}</small><img src="${g[k].img}" alt=""><small>${e(g[k].name)} · ${e(String(g[k].at || '').slice(0, 10))}</small></div>` : `<div class="dfsg"><small>${l}</small><span class="muted">${T('미서명', 'not signed')}</span></div>`}${canS(w) ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(l)}">✍ ${g[k] && g[k].img ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}${canS(w) && g[k] && g[k].img ? `<button type="button" class="btn sm r" data-usg="${k}">${T('서명 취소', 'Cancel sign')}</button>` : ''}</div>`).join('')}</div>` : '';
    const canQ = tn === 1 && !ceo() && !a.qr, hm = t => { const d = new Date(t); return `${td(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
    const st = a.st === 'closed' ? T('종결', 'Closed') : tn === 1 ? (a.qr ? T('D.P 보고함 — 보고서 작성은 PC', 'Reported to D.P — write the report on PC') : T('D.P 보고 전', 'Not yet reported')) : TL[tn] ? TL[tn][0] : '';
    const o = UI.ov(`<div class="sjrd-c"><div class="sjrd-h">🚨 ${e(fno(a))}<small>${T('사고', 'Accident')} · ${e(st)}</small></div>
      <div class="dfbox" style="background:#F4F6FA;border-radius:10px;padding:10px 12px"><b>${e(list(h.type, TYPEN, h.typeO))}</b><div style="margin-top:4px;white-space:pre-wrap">${e(h.story)}</div><div class="muted" style="font-size:12.5px;margin-top:6px">${e(a.ship)} · ${e(h.dt)} ${e(h.tm || '')}${h.place ? ' · ' + e(h.place) : ''}</div>${(a.rph || []).length ? `<div class="sjph-t" id="asR" style="margin-top:8px">${a.rph.map(x => `<span class="sjph-i"><img data-sjpi="${x}" alt=""></span>`).join('')}</div>` : ''}</div>
      ${a.qr ? `<div class="dfwarn i" style="margin-top:10px">📤 ${T('D.P로 보고함', 'Reported to D.P')} · ${e(hm(a.qr.at))}${a.qr.by ? ' · ' + e(a.qr.by) : ''}</div>` : ''}
      ${!canQ ? [[T('피해 내용', 'Consequences'), [h.pers, h.hull, h.pol].filter(Boolean).join(' / ')], [T('초동 조치', 'Immediate action'), h.imm], [T('조사관', 'Investigator'), inv.who ? (inv.who === 'shore' ? T('육상 조사관', 'Shore') : T('선장', 'Master')) + ' ' + (inv.name || '') : ''], [T('시정조치', 'Corrective action'), ca.c], [T('예방조치', 'Preventive action'), ca.p]].filter(x => x[1]).map(([l, v]) => `<div class="dfr"><span>${l}</span><b>${e(v).replace(/\n/g, '<br>')}</b></div>`).join('') : ''}
      ${sgHTML}
      <p class="sjrd-e" id="sE"></p>
      <div class="sjrd-b"><button type="button" class="btn" id="sX">${T('닫기', 'Close')}</button>${canQ ? `<button type="button" class="btn pri" id="sOk1">📤 ${T('D.P로 보고', 'Report to D.P')}</button>` : `<button type="button" class="btn" id="sPr">📄 ${T('보고서', 'Report')}</button>`}</div>
      <p class="muted" style="font-size:12.5px;margin:8px 0 0">${canQ ? T('사고는 발생 즉시(2시간 이내) D.P에 전화로 먼저 알리고, 이 버튼으로 앱에도 보고합니다. 피해 내용·초동 조치 등 보고서 작성(24시간 이내)은 PC에서, 서명은 여기서도 할 수 있습니다.', 'Phone the D.P first (within 2 h) and report here. Write the report on PC; you can sign here.') : T('서명은 여기서 할 수 있고, 보고서 작성·원인 분석·조치·단계 넘기기는 PC에서 합니다.', 'Sign here; write the report and move steps on PC.')}</p></div>`);
    { const rb = o.querySelector('#asR'); if (rb) { UI.phFill(rb); rb.onclick = ev2 => { const im = ev2.target.closest('img[data-sjpi]'); if (im) UI.view(im.dataset.sjpi); }; } }
    o.querySelectorAll('[data-sg]').forEach(b2 => b2.onclick = async () => { const k = b2.dataset.sg, r = await UI.sigPad(b2.dataset.sgl, (g[k] || {}).name || myNm()); if (!r) return; a.sigs = Object.assign({}, a.sigs || {}, { [k]: kpAt((a.sigs || {})[k], r) }); await ACC.put(a); toast(T('서명했습니다', 'Signed')); simple(id); });
      o.querySelectorAll('[data-usg]').forEach(b3 => b3.onclick = async () => { const k = b3.dataset.usg; if (!(await window.SJUI.ask(T('이 서명을 취소할까요?\n변경 이력에 남습니다.', 'Cancel this signature?')))) return;  const p = (a.sigs || {})[k] || {}, G0 = Object.assign({}, a.sigs || {}, { [k]: clr(p) }); a.sigs = G0; await ACC.put(a); toast(T('서명을 취소했습니다', 'Signature cancelled')); simple(id); });
    const close = () => { o.remove(); render(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
    o.querySelector('#sX').onclick = close; if (o.querySelector('#sPr')) o.querySelector('#sPr').onclick = () => report(id);
    if (o.querySelector('#sOk1')) o.querySelector('#sOk1').onclick = async () => { if (!(await window.SJUI.ask(T('이 사고를 D.P에게 보고할까요?\n보고서(피해 내용·초동 조치·서명)는 PC에서 24시간 이내에 작성합니다.', 'Report this accident to the D.P?'), { ok: T('D.P로 보고', 'Report') }))) return;
      a.qr = { at: Date.now(), by: myNm() || a.ship }; ev(a, 'qr', T('휴대폰 사고 발생 보고', 'quick report (phone)')); await ACC.put(a); toast(T('D.P로 보고했습니다 — 보고서는 PC에서 작성', 'Reported to D.P')); simple(id); };
    return o; }
  /* ---- v101.2 PC 사고 화면 = 부적합·결함 보고서처럼 서식(표) 그대로 · 칸에 바로 적음 · 지금 차례 줄은 노란색 · 사무실 단계는 서명 없이 (이름만 기록) · tmp = 새 사고 (등록 전) ---- */
  function flow(id, tmp, host) { UI = UI || (window.SJDEF && SJDEF.UI); const a = tmp || A[id], NEW = !!tmp; if (!a || !UI) return; if ((()=>{try{const U=window.SJUI;if(U&&U.phone)return U.phone()}catch(e){}return innerWidth < 760})() && !NEW && !host) return simple(id);
    const off = OFF() && !ceo(), tn = aTurn(a), h = a.h || {}, inv = a.inv || {}, ca = a.ca || {}, ef = a.eff || {}, g = a.sigs || {}, fl = a.fl || {}, e = v => esc(v == null ? '' : v), canX = !ceo();
    const HS = k => !!(g[k] && g[k].img), mMiss = [[HS('master'), T('선장', 'Master')], [HS('sql'), T('안전품질팀장', 'SQ Team Leader')]].filter(x => !x[0]).map(x => x[1]), mSig = !mMiss.length, OW = off && canX && a.st !== 'closed', can1 = tn === 1 && canX, can2 = (tn === 2 && off) || (OW && tn <= 2), can3 = (tn === 3 && canX && (off || invShip(a))) || (OW && tn <= 3), can4 = (tn === 4 && off) || (OW && tn <= 4),   /* v101.10: 사무실은 지금·다음 단계 칸을 미리 모두 작성 (서명 없이) */ can5 = tn === 5 && off && isDpa();
    const dis = c => c ? '' : 'disabled';
    const TH = (ko, en, req) => `<th>${T(ko, ko)}${req ? ' <span class="rq">*</span>' : ''}<i>${en}</i></th>`;
    const inp = (i, v, c, ph) => `<input class="i" id="${i}" value="${e(v)}" ${dis(c)} placeholder="${c && ph ? esc(ph) : ''}">`;
    const dt = (i, v, c, max) => `<span class="dtw"><input class="i dt" type="date" id="${i}" value="${e(v)}" ${dis(c)} ${max ? `max="${max}"` : ''}><button type="button" class="dtx" data-dtx="${i}" ${dis(c)} title="${T('날짜 지우기', 'Clear date')}" aria-label="${T('날짜 지우기', 'Clear date')}">✕</button></span>`;
    const ta = (i, v, c, ph, hh) => `<textarea class="i" id="${i}" ${dis(c)} placeholder="${c && ph ? esc(ph) : ''}"${hh ? ` style="min-height:${hh}px"` : ''}>${e(v)}</textarea>`;
    const seg = (i, v, c, ops) => `<div class="seg ncchips" data-seg="${i}">${ops.map(([k, l]) => `<button type="button" data-v="${k}" class="${v === k ? 'on' : ''}" ${dis(c)}>${l}</button>`).join('')}</div>`;
    const ck = (nm, on, keys, N, c) => `<div class="dfchks${keys.length > 4 ? ' g2' : ''}" data-chk="${nm}">${keys.map(k => `<label class="dfchk"><input type="checkbox" value="${k}" ${(on || []).includes(k) ? 'checked' : ''} ${dis(c)}> <span>${esc(N[k][0])} <i>${esc(N[k][1])}</i></span></label>`).join('')}</div>`;
    const sgc = (k, label, c) => { const x = g[k] || {}; return `<div class="dfsgc"><input class="i" id="sgN_${k}" value="${e(x.name || '')}" ${dis(c)} placeholder="${c ? T('직책 / 성명', 'Rank / Name') : ''}"><div class="ncsgr">${x.img ? `<img src="${x.img}" alt=""><small>${e(String(x.at || '').slice(0, 10))}</small>` : x.name ? `<small>${e(String(x.at || '').slice(0, 10))}</small>` : ''}${c ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(label)}">✍ ${x.img ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}${c && x.img ? `<button type="button" class="btn sm r" data-usg="${k}">${T('서명 취소', 'Cancel sign')}</button>` : ''}</div></div>`; };
    const R = (st, th, td0) => `<tr class="${st === tn ? 'now' : ''}">${th}<td colspan="3">${td0}</td></tr>`, R2 = (st, th1, td1, th2, td2) => `<tr class="${st === tn ? 'now' : ''}">${th1}<td>${td1}</td>${th2}<td>${td2}</td></tr>`, SEC = (ko, en, n) => `<tr class="sec"><th colspan="4">${ko}<i>${en}</i>${n ? `<span>${n}</span>` : ''}</th></tr>`;
    const who = k => TL[k][1] === 'ship' ? '🚢 ' + T('본선', 'Ship') : TL[k][1] === 'inv' ? (invShip(a) ? '🚢 ' + T('선장 조사', 'Master') : '🏢 ' + T('육상 조사관', 'Shore investigator')) : '🏢 ' + T('회사', 'Office');
    const fv = isFV(a.ship), dObj = a.defId && window.SJDEF ? SJDEF.get(a.defId) : null, dNo = dObj ? SJDEF.no(dObj) : '', hrs = a.ct && !NEW ? Math.round((Date.now() - a.ct) / 36e5) : 0;
    const warn = [a.qr && tn === 1 ? `📤 ${T('휴대폰으로 D.P에 발생 보고함', 'Reported to D.P by phone')} · ${e(new Date(a.qr.at).toLocaleString())} — ${T('24시간 이내 보고서를 마쳐 주세요', 'complete within 24 h')}` : '', fl.back && fl.back.to === tn ? `↩ ${T('보완 요청', 'Revise')}: ${e(fl.back.msg)}` : '', tn === 1 && hrs >= 24 ? '⏰ ' + T('등록 후 24시간 지남 — 보고서를 바로 보내세요', 'Over 24 h — send the report now') : '', ca.pd && tn === 3 ? `📱 ${T('휴대폰으로 조치 완료 보고함', 'Action reported by phone')} (${e(ca.d || '')})` : '', (h.type || []).includes('inj') && a.st !== 'closed' ? '⚠ ' + T('인명 사상이 생기면 D.P는 절차에 따라 중대재해 여부를 판정하고 법정 보고합니다.', 'Casualty: the D.P decides on serious-accident reporting per procedure.') : ''].filter(Boolean);
    const STEP = { 1: ['ag1', '📤 ' + T('회사(D.P)로 보고', 'Report to D.P')], 2: ['ag2', '✅ ' + T('조사 시작', 'Start investigation')], 3: ['ag3', '📤 ' + T('조치 완료 보고', 'Report completion')], 4: ['ag4', '🏁 ' + T('종결', 'Close')], 5: ['ag5', '✅ ' + T('유효성 검증 저장', 'Save verification')] }[tn];
    const stepOK = tn === 1 ? can1 : tn === 2 ? can2 : tn === 3 ? can3 : tn === 4 ? can4 && isDpa() : tn === 5 ? can5 : false;
    const rcHTML = `<div class="acrc">${RCG.map(([ko, en, L]) => `${ko ? `<b>${T(ko, en)} <i style="font-weight:400;color:#667">${en}</i></b>` : ''}${ck('rc', ca.rc, L, RCN, can3)}`).join('')}</div>`;
    const tg = s0 => String(s0 || '').slice(0, 10);
    const paper = `<section class="ncpap"><div class="ncph"><div><h2>사고 보고서</h2><small>ACCIDENT REPORT</small></div><div class="ncno">Accident No. <b>${NEW ? T('등록하면 자동', 'auto on register') : e(fno(a))}</b></div></div>
      ${warn.length ? `<div class="dfwarn">${warn.join('<br>')}</div>` : ''}
      <table class="ncft"><colgroup><col style="width:17%"><col style="width:33%"><col style="width:17%"><col style="width:33%"></colgroup>
      ${SEC('본선 보고', "Ship's Report", `① ${who(1)}`)}
      ${R2(1, TH('선명', 'Vessel Name', NEW), NEW && (a._new || []).length > 1 ? `<select class="i" id="aShip">${a.ship ? '' : '<option value="">— 선박을 선택하세요 —</option>'}${a._new.map(v => `<option ${v === a.ship ? 'selected' : ''}>${e(v)}</option>`).join('')}</select>` : `<b class="ncv0">${e(a.ship)}</b>`, TH('발생 일시', 'Date, Time of Accident', 1), `<div style="display:flex;gap:8px">${dt('a1d', h.dt, can1, td()).replace('<span class="dtw">', '<span class="dtw" style="flex:1 1 60%;min-width:0">')}<input class="i" type="time" id="a1t" value="${e(h.tm)}" ${dis(can1)} style="flex:1 1 40%;min-width:0"></div>`)}
      ${R2(1, TH('발생 장소 (위치)', 'Place (Position)'), inp('a1p', h.place, can1, T('예: 울산항 3번 부두 / 35-10N 129-30E', 'e.g. Ulsan No.3 berth')), TH('적재 화물', 'Cargo on Board'), inp('a1c', h.cargo, can1))}
      ${R(1, TH('기상·해상', 'Weather, Sea State'), inp('a1w', h.wx, can1, T('예: NE 5, 파고 2 m, 시정 양호', 'e.g. NE 5, sea 2 m, good visibility')))}
      ${R(1, TH('선박 상태', "Ship's Condition", 1), ck('cond', h.cond, COND, CONDN, can1) + `<input class="i" id="a1co" value="${e(h.condO)}" ${dis(can1)} placeholder="${T('기타 — 무엇인지', 'Others — specify')}" style="margin-top:6px" ${(h.cond || []).includes('oth') ? '' : 'hidden'}>`)}
      ${R(1, TH('사고 유형', 'Type of Accident', 1), ck('type', h.type, TYPE, TYPEN, can1) + `<input class="i" id="a1yo" value="${e(h.typeO)}" ${dis(can1)} placeholder="${T('기타 — 무엇인지', 'Others — specify')}" style="margin-top:6px" ${(h.type || []).includes('oth') ? '' : 'hidden'}>`)}
      ${R2(1, TH('피해 — 인명', 'Consequences — Persons'), inp('a1pe', h.pers, can1, T('없음 / 부상 1명 (직책·부상 정도)', 'None / 1 injured')), TH('피해 — 선체·장비', 'Hull, Equipment'), inp('a1hu', h.hull, can1))}
      ${R2(1, TH('피해 — 오염', 'Pollution'), inp('a1po', h.pol, can1), TH('운항 손실 (시간)', 'Down Time (hours)'), inp('a1dn', h.down, can1))}
      ${!fv ? R2(1, TH('결함 연계', 'Defect Related'), `<span class="muted" style="font-size:12.5px">${a.ship ? T('해당없음 — 내항선은 결함 관리대장이 없습니다', 'N/A — coastal vessel') : T('선박을 고르면 나옵니다 (외항선만 결함 연계)', 'Choose the vessel first')}</span>`, TH('결함 보고서 No.', 'Defect Report No.'), '') : ''}${fv ? R2(1, TH('결함 연계', 'Defect Related', 1), seg('defOn', a.defId ? 'yes' : (h.defOn || ''), can1 && !a.defId, [['na', T('해당없음', 'N/A')], ['yes', T('작성', 'Made')]]), TH('결함 보고서 No.', 'Defect Report No.'), dNo ? `<b class="ncv0">${e(dNo)}</b> <button type="button" class="btn sm" id="acDef">🛠 ${T('열기', 'Open')}</button>` : `<span class="muted" style="font-size:12.5px">${can1 ? T('「작성」을 고르고 보고하면 결함 관리대장에 자동으로 만들어집니다', 'Made automatically when you report') : ''}</span>`) : ''}
      ${R(1, TH('사고 경위 (6하 원칙)', 'Statement of Accident (5W1H)', 1), ta('a1x', h.story, can1, T('언제·어디서·누가·무엇을·어떻게·왜', 'When, where, who, what, how, why'), 140))}
      ${R(1, TH('초동 조치', 'Immediate Action Taken', 1), ta('a1i', h.imm, can1, '', 90))}
      ${R(1, TH('사진', 'Photos'), '<div id="aph"></div>')}
      ${R2(1, TH('책임 부서장', 'Head of Dept.'), sgc('hod', T('책임 부서장', 'Head of Dept.'), can1), TH('선장', 'Master'), sgc('master', T('선장', 'Master'), can1))}
      ${SEC('회사 확인 및 조사', 'Company Review & Investigation', `② ${who(2)}`)}
      ${R2(2, TH('조사관', 'Investigator', 1), seg('who', inv.who || '', can2, [['master', T('선장', 'Master')], ['shore', T('육상 조사관', 'Shore investigator')]]), TH('성명', 'Name', 1), inp('a2n', inv.name, can2))}
      ${R(2, TH('외부 통보', 'External Notification', 1), ck('ext', inv.ext, EXT, EXTN, can2) + `<input class="i" id="a2o" value="${e(inv.extO)}" ${dis(can2)} placeholder="${T('기타 — 어디에', 'Others — whom')}" style="margin-top:6px" ${(inv.ext || []).includes('oth') ? '' : 'hidden'}>`)}
      ${SEC('원인 분석 및 조치', 'Cause Analysis & Action', `③ ${who(3)} · ④ ${who(4)}`)}
      ${R(3, TH('직접 원인', 'Immediate Cause', 1), ta('a3i', ca.ic, can3, '', 70))}
      ${R(3, TH('근본 원인', 'Root Cause (GEN-P-01 2.9.4)', 1), rcHTML + `<input class="i" id="a3o" value="${e(ca.rcO)}" ${dis(can3)} placeholder="${T('기타 원인 — 적어 주세요', 'Other cause — specify')}" style="margin-top:6px" ${(ca.rc || []).includes('oth') ? '' : 'hidden'}>`)}
      ${R(3, TH('시정조치', 'Corrective Action', 1), ta('a3c', ca.c, can3, '', 80))}
      ${R(3, TH('예방조치', 'Preventive Action', 1), ta('a3p', ca.p, can3, T('재발 방지 — …하겠습니다', 'To prevent recurrence — will …'), 80))}
      ${R(3, TH('선대 전파', 'Fleet Circulation'), ck('fc', ca.fc, FC, FCN, can3))}
      ${R(3, TH('조치 사진', 'Photos'), '<div id="cph"></div>')}
      ${R2(3, TH('조치 완료자', 'Completed by'), sgc('done', T('조치 완료자', 'Completed by'), can3), TH('조치 완료일', 'Completion Date'), dt('a3d', ca.d || (can3 && tn === 3 ? td() : ''), can3, td()))}
      ${R2(4, TH('안전품질팀장', 'SQ Team Leader'), sgc('sql', T('안전품질팀장', 'SQ Team Leader'), can4), TH('D.P 확인', 'Designated Person'), sgc('dpa', T('D.P 확인', 'Designated Person'), can4 && isDpa() && mSig) + (can4 && isDpa() && !mSig ? `<div class="muted" style="font-size:12.5px;margin-top:4px;color:#B42318">✍ ${T(mMiss.join('·') + ' 서명(손 서명)이 있어야 D.P 종결할 수 있습니다', 'Signatures required before D.P close-out: ' + mMiss.join(', '))}</div>` : ''))}
      ${R(4, TH('종결일', 'Closed Date'), dt('a4d', a.st === 'closed' ? (a.cl || {}).d : '', can4 && isDpa(), td()))}
      ${tn >= 5 ? SEC('유효성 검증', 'Effectiveness Verification', '⑤ 🏢 D.P') + R(5, TH('검증 예정일', 'Target Date for Verification'), `<div class="dfdr"><label>${dt('a5a', ef.tg || UI.addM((a.cl || {}).d || td(), 3), can5)}</label><span>~</span><label>${dt('a5b', ef.tg2, can5)}</label></div>`) + R(5, TH('검증 내용', 'Effectiveness Verification Contents', 1), ta('a5t', ef.t, can5, '', 80)) + R(5, TH('검증 결과', 'Result', 1), seg('vr', ef.r || '', can5, [['ok', T('유효', 'Effective')], ['no', T('무효 — 재조치', 'Not effective, re-action')]])) + R2(5, TH('검증일', 'Verification Date'), dt('a5d', ef.d || (can5 ? td() : ''), can5, td()), TH('검증자', 'Verified By'), sgc('ver', T('검증자', 'Verified By'), can5)) : ''}
      </table></section>`;
    const bar = NEW ? `<div class="sjbar" id="acBar"><button type="button" class="btn" id="acX">${T('취소', 'Cancel')}</button><span class="mu">${T('새 사고 보고서 — 서식에 바로 작성 · 번호는 저장할 때 자동', 'New report — write directly · number on save')}</span><span class="sp"></span>${window.SJDEF && fv ? (a.defId ? `<button type="button" class="btn" id="acDefB" title="${T('연결된 결함 보고서 열기', 'Open the linked defect report')}">🛠 ${T('결함 보고서', 'Defect report')} ${e(dNo)}</button>` : canX && a.st !== 'closed' ? `<button type="button" class="btn" id="acDefAdd" title="${T('사고로 생긴 설비·선체 손상 — 결함 보고서를 함께 작성합니다', 'Write a linked defect report')}">＋ ${T('결함 보고서', 'Defect report')}</button>` : '') : ''}${UI.AIC && UI.AIC() ? `<button type="button" class="btn" id="acAi" title="비어 있는 칸만 AI가 한글·영문으로 채웁니다 (사무실 계정)">✨ AI 초안</button>` : ''}<button type="button" class="btn" disabled title="${T('저장한 뒤 출력', 'Save first')}">📄 ${T('출력', 'Print')}</button><button type="button" class="btn" disabled title="${T('저장한 뒤 이력', 'Save first')}">🕘 ${T('이력', 'Log')}</button><button type="button" class="btn" id="acReg">💾 ${T('저장', 'Save')}</button><button type="button" class="btn sv" id="ag1">${STEP[1]}</button></div>`
      : `<div class="sjbar" id="acBar">${canDel(a) ? `<button type="button" class="btn dl" id="acDel" title="${T('이 사고 삭제', 'Delete this accident')}">🗑</button>` : ''}<span class="mu">${canX ? (stepOK ? T('노란 줄을 채우고 오른쪽 버튼으로 다음 단계', 'Fill the yellow rows, then press the step button') : tn >= 6 ? T('완료', 'Done') : T('다른 쪽 차례입니다 — 보기만', 'Other side’s turn — view only')) : T('보기 전용', 'Read only')}</span><span class="sp"></span>${window.SJDEF && fv ? (a.defId ? `<button type="button" class="btn" id="acDefB" title="${T('연결된 결함 보고서 열기', 'Open the linked defect report')}">🛠 ${T('결함 보고서', 'Defect report')} ${e(dNo)}</button>` : canX && a.st !== 'closed' ? `<button type="button" class="btn" id="acDefAdd" title="${T('사고로 생긴 설비·선체 손상 — 결함 보고서를 함께 작성합니다', 'Write a linked defect report')}">＋ ${T('결함 보고서', 'Defect report')}</button>` : '') : ''}${UI.AIC && UI.AIC() && canX && tn <= 5 ? `<button type="button" class="btn" id="acAi" title="비어 있는 칸만 AI가 한글·영문으로 채웁니다 (사무실 계정)">✨ AI 초안</button>` : ''}<button type="button" class="btn" id="acFull">📄 ${T('출력', 'Print')}</button><button type="button" class="btn" id="acLg">🕘 ${T('이력', 'Log')}</button>${(tn === 2 || tn === 4) && off ? `<button type="button" class="btn" id="ab${tn === 2 ? 1 : 3}">↩ ${T('보완 요청', 'Revise')}</button>` : ''}${canX ? `<button type="button" class="btn" id="acSv">💾 ${T('저장', 'Save')}</button>` : ''}${stepOK && STEP ? `<button type="button" class="btn sv" id="${STEP[0]}">${STEP[1]}</button>` : ''}</div>`;
    const HTML0 = (`<div class="sjtop"><button type="button" class="btn" id="acBk">‹ ${T('목록', 'List')}</button><span class="sjtt">🚨 ${NEW ? T('사고 보고서 작성', 'Write accident report') : T('사고 보고서', 'Accident report')}<small>${NEW ? T('서식 그대로 적고 [💾 저장] 또는 [📤 회사(D.P)로 보고]', 'Fill in the form, then save or report') : e(fno(a)) + ' · ' + e(a.ship) + ' · ' + e(h.dt)}</small></span><div class="dft">${[1, 2, 3, 4, 5].map(k => `<span class="${tn === k ? 'on' : tn > k ? 'ok' : ''}">${TL[k][0]}</span>`).join('')}</div></div>
      <div class="sjrd-c dff wide">${paper}<div id="acEmb"></div>${bar}</div>`);
    /* v101.13: host = 결함 보고서 아래에 붙여 보여 줌 (따로 저장 · 자기 단계·버튼) */
    const o = host ? (() => { host.className = 'sjemb'; host.innerHTML = `<div class="sjemb-h">🚨 ${T('연계 사고 보고서', 'Linked accident report')} <b>${e(fno(a))}</b><small style="font-weight:400;font-size:12.5px;color:#5B6578">${T('출력·이력·다음 단계는 하단 「🚨 사고 보고서 ▾」', 'Print / log / next step: bottom bar menu')}</small><div class="dft">${[1, 2, 3, 4, 5].map(k => `<span class="${tn === k ? 'on' : tn > k ? 'ok' : ''}">${TL[k][0]}</span>`).join('')}</div></div>${paper}
      <div class="sjemb-bar"><button type="button" id="acBk" hidden></button><span class="mu">${stepOK ? T('노란 줄을 채우고 오른쪽 버튼으로 사고 다음 단계', 'Fill the yellow rows, then the step button') : T('사고 보고서 — 따로 저장·단계', 'Accident report — own steps')}</span><span class="sp"></span><button type="button" class="btn" id="acOpen">🚨 ${T('따로 열기', 'Open alone')}</button><button type="button" class="btn" id="acFull">📄 ${T('출력', 'Print')}</button><button type="button" class="btn" id="acLg">🕘 ${T('이력', 'Log')}</button>${(tn === 2 || tn === 4) && off ? `<button type="button" class="btn" id="ab${tn === 2 ? 1 : 3}">↩ ${T('보완 요청', 'Revise')}</button>` : ''}${stepOK && STEP ? `<button type="button" class="btn sv" id="${STEP[0]}">${STEP[1]}</button>` : ''}</div>`; return host; })() : UI.ov(HTML0);
    const re = () => host ? host.__re() : flow(a.id); let EMB = null;
    if (!host) o.classList.add('sjform');
    try { window.SJUI.F.css(); window.SJUI.F.dirty.clear(); if (!NEW && !host) window.SJUI.LG.mount(o.querySelector('.sjrd-c'), a, a.upd || a.ct); } catch (e2) { }
    const q = id2 => o.querySelector('#' + id2), val = id2 => (q(id2) || {}).value ? q(id2).value.trim() : '', sv = k => { const b = o.querySelector(`[data-seg="${k}"] button.on`); return b ? b.dataset.v : ''; }, ck2 = nm => [...o.querySelectorAll(`[data-chk="${nm}"] input:checked`)].map(x => x.value);
    const deps = () => { [['a1co', 'cond'], ['a1yo', 'type'], ['a2o', 'ext'], ['a3o', 'rc']].forEach(([i, nm]) => { if (q(i)) q(i).hidden = !ck2(nm).includes('oth'); }); }; deps(); UI.bindAuto(o);
    o.addEventListener('change', ev2 => { const x = ev2.target, box = x.closest('[data-chk]'); if (box && x.checked && box.dataset.chk === 'ext') { if (x.value === 'na') box.querySelectorAll('input').forEach(y => { if (y !== x) y.checked = false; }); else { const z = box.querySelector('input[value="na"]'); if (z) z.checked = false; } } deps(); });
    o.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-seg] button'); if (!b || b.disabled) return; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); deps(); });
    const keep = () => { const D0 = {}; o.querySelectorAll('textarea[id],input[id]').forEach(x => D0['#' + x.id] = x.value); o.querySelectorAll('[data-seg]').forEach(x => { const b = x.querySelector('button.on'); if (b) D0['@' + x.dataset.seg] = b.dataset.v; }); const cks = {}; o.querySelectorAll('[data-chk]').forEach(x => { cks[x.dataset.chk] = (cks[x.dataset.chk] || []).concat([...x.querySelectorAll('input:checked')].map(y => y.value)); }); Object.entries(cks).forEach(([k, v]) => D0['%' + k] = v); (window.__acDr = window.__acDr || {})[a.id] = D0; };
    { const D0 = (window.__acDr || {})[a.id] || (canX && a.dr) || null; if (D0) { Object.entries(D0).forEach(([k, v]) => { if (k[0] === '#') { const x = o.querySelector(k); if (x && !x.disabled) x.value = v; } else if (k[0] === '%') { o.querySelectorAll(`[data-chk="${k.slice(1)}"] input`).forEach(y => { if (!y.disabled) y.checked = (v || []).includes(y.value); }); } else { const g2 = o.querySelector(`[data-seg="${k.slice(1)}"]`); if (g2 && !g2.querySelector('button:disabled')) g2.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); } }); deps(); } }
    const shut = keepPane => { o.remove(); render(); try { window.SJUI.F.dirty.clear(); } catch (e2) { } if (C.embed && !keepPane) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
    /* 새 사고: 칸 내용으로 사고를 만들어 저장 (번호 자동) */
    const regNew = async () => { const ty = ck2('type');   /* v101.14: 저장·연계는 필수 칸 없이 — 필수 칸은 「회사(D.P)로 보고」 때 확인 */
      const sh = (q('aShip') ? q('aShip').value : '') || a.ship; if (!sh) { toast(T('선박을 선택하세요', 'Choose the vessel')); return false; } if (sh !== a.ship) { a.ship = sh; a.no = nextNo(sh); } keep(); const co = ck2('cond');
      a.h = Object.assign({}, h, { dt: val('a1d') || td(), tm: val('a1t'), place: val('a1p'), cargo: val('a1c'), wx: val('a1w'), cond: co, condO: co.includes('oth') ? val('a1co') : '', type: ty, typeO: ty.includes('oth') ? val('a1yo') : '', pers: val('a1pe'), hull: val('a1hu'), pol: val('a1po'), down: val('a1dn'), defOn: sv('defOn') || 'na', story: val('a1x'), imm: val('a1i') });
      delete a._new; if ((a._ph || []).length) a.rph = [...(a.rph || []), ...(await UI.memPhPut(a._ph, a.ship))]; delete a._ph; a.dr = (window.__acDr || {})[a.id] || {}; a.ct = a.upd = Date.now(); ev(a, 'new'); await ACC.put(a); if (isFV(a.ship) && sv('defOn') === 'yes' && !a.defId && window.SJDEF) { await mkDef(a); await ACC.put(a); } return true; };
    const saveDr = async () => { if (NEW) return void (await regNew()); keep(); const D0 = (window.__acDr || {})[a.id]; if (D0 && canX) { a.dr = D0; await ACC.put(a); } if (EMB && EMB.__save) await EMB.__save(); }; if (host) host.__save = saveDr;
    const leave = () => window.SJUI.F.leave(shut, saveDr);
    const done = async msg => { if (!OW) { try { delete (window.__acDr || {})[a.id]; } catch (e2) { } delete a.dr; } else { keep(); a.dr = (window.__acDr || {})[a.id] || a.dr; } delete a._new; await ACC.put(a); toast(msg); render(); re(); };
    if (q('acX')) q('acX').onclick = async () => { let dirty0 = false; try { dirty0 = window.SJUI.F.dirty.get(); } catch (e2) { } if (dirty0 && !(await window.SJUI.ask(T('작성 중인 사고를 등록하지 않고 닫을까요?', 'Close without registering?'), { ok: T('닫기', 'Close'), danger: true }))) return; shut(); };
    if (q('acReg')) q('acReg').onclick = async () => { if (await regNew()) { toast(T('등록했습니다 — ', 'Registered — ') + fno(a)); render(); flow(a.id); } };
    q('acBk').onclick = NEW ? () => q('acX').click() : leave; if (q('acSv')) q('acSv').onclick = async () => { await saveDr(); try { window.SJUI.F.dirty.clear(); } catch (e2) { } toast(T('저장했습니다', 'Saved')); };
    if (q('acLg')) q('acLg').onclick = () => window.SJUI.LG.open(a, fno(a));
    if (UI.aiBind) { const ctx = () => accCtx(a, o); UI.aiBind(o, AAIF, ctx, 'acc'); if (q('acAi')) { q('acAi').onclick = async () => { await UI.aiFull(q('acAi'), o, AAIF, ctx, AAIFULL); if (EMB && EMB.__ai) await EMB.__ai(q('acAi')); }; if (UI.aiMenuBind) UI.aiMenuBind(q('acAi'), o, AAIF, ctx, 'acc'); } if (host) host.__ai = btn => UI.aiFull(btn, o, AAIF, ctx, AAIFULL); } if (q('acFull')) q('acFull').onclick = () => { keep(); report(a.id); };
    if (!host) window.sjLeave = cb => window.SJUI.F.leave(() => { shut(); cb && cb(); }, saveDr);
    if (host && q('acOpen')) q('acOpen').onclick = () => (window.sjLeave ? window.sjLeave(() => flow(a.id)) : flow(a.id));
    /* 연계 결함 보고서를 아래에 붙임 (PC · 외항선 · 따로 저장) */
    if (!host && !NEW && a.defId && window.SJDEF && window.sjDefFlow && q('acEmb')) { EMB = q('acEmb'); EMB.__re = () => { keep(); flow(a.id); }; const go2 = () => EMB.scrollIntoView({ behavior: 'smooth', block: 'start' }); SJDEF.ready().then(() => { window.sjDefFlow(a.defId, null, EMB); UI.embMenu(q('acDefB'), EMB, '🛠 ' + T('결함 보고서', 'Defect report'), T('결함 보고서', 'defect report')); }).catch(e2 => console.warn('emb', e2)); if (q('acDef')) { q('acDef').onclick = go2; q('acDef').textContent = '↓ ' + T('아래에', 'Below'); } }
    if (q('acDel')) q('acDel').onclick = async () => { if (await ACC.del(a.id)) shut(); };
    /* v101.11: ＋ 결함 보고서 (사고로 생긴 설비·선체 손상) — 부적합의 ＋ 교육훈련 기록서처럼 */
    const defSet = () => { const g2 = o.querySelector('[data-seg="defOn"]'); if (!g2) return; const ye = g2.querySelector('button[data-v="yes"]'); if (ye) g2.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === ye)); };
    /* v101.12: 「작성」 또는 ＋ 결함 보고서 → 바로 결함 보고서를 만들고 결함 연계 = 작성 (새로 쓰는 중이면 사고를 먼저 저장) */
    const defAdd = async () => { if (a.defId || !window.SJDEF || !isFV((q('aShip') ? q('aShip').value : '') || a.ship)) return; defSet(); if (NEW) { if (!(await regNew())) return; if (a.defId) return flow(a.id); }
      keep(); a.h = Object.assign({}, a.h, { defOn: 'yes' }); await mkDef(a); await ACC.put(a); re(); };
    if (q('acDefAdd')) q('acDefAdd').onclick = defAdd;
    if (q('acDefB')) q('acDefB').onclick = () => q('acDef') ? q('acDef').click() : SJDEF.open(a.defId);
    o.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-seg="defOn"] button[data-v="yes"]'); if (!b || b.disabled || a.defId || !window.SJDEF) return; setTimeout(() => { if (b.classList.contains('on')) defAdd(); }, 80); });
    if (NEW && q('aShip')) q('aShip').addEventListener('change', () => { const v = q('aShip').value; if (!v || v === a.ship) return; keep(); a.ship = v; a.no = nextNo(v); flow(a.id, a); });   /* 선박을 바꾸면 내항·외항에 맞게 다시 그림 */
    if (q('acDef')) q('acDef').onclick = () => window.SJUI.F.leave(() => { shut(true); SJDEF.open(a.defId); }, saveDr);
    /* 서명 칸: 이름은 늘 기록 · 서명 그림은 본선 계정이 보낼 때만 꼭 필요 (사무실은 이름만으로 넘어감) */
    const now = () => new Date().toISOString();
    const sgSet = (k, dflt) => { const nm = val('sgN_' + k) || (g[k] || {}).name || dflt || ''; if (!nm) return null; const x = Object.assign({}, (a.sigs || {})[k] || {}); if (x.name !== nm) { x.name = nm; if (!x.at) x.at = now(); } a.sigs = Object.assign({}, a.sigs || {}, { [k]: x }); return x; };
    const needSig = (keys, msg) => { if (OFF()) return true;   /* v101.6: 사무실은 서명 없이 다음 단계로 (결함 보고서와 같음) — 손 서명은 D.P 종결 때 확인 */ const G = a.sigs || {}; if (keys.every(k => G[k] && G[k].img)) return true; toast(msg); return false; };
    o.querySelectorAll('[data-sg]').forEach(b => b.onclick = async () => { const k = b.dataset.sg, r = await UI.sigPad(b.dataset.sgl, val('sgN_' + k) || (g[k] || {}).name || myNm()); if (!r) return; keep(); (window.__acDr[a.id] || {})['#sgN_' + k] = r.name; a.sigs = Object.assign({}, a.sigs || {}, { [k]: kpAt((a.sigs || {})[k], r) }); if (NEW) return flow(a.id, a); await ACC.put(a); re(); });
      o.querySelectorAll('[data-usg]').forEach(b3 => b3.onclick = async () => { const k = b3.dataset.usg; if (!(await window.SJUI.ask(T('이 서명을 취소할까요?\n변경 이력에 남습니다.', 'Cancel this signature?')))) return; keep(); const p = (a.sigs || {})[k] || {}, G0 = Object.assign({}, a.sigs || {}, { [k]: clr(p) }); a.sigs = G0; if (NEW) return flow(a.id, a); await ACC.put(a); re(); });
    { const box = q('aph'); const p = () => { if (NEW) { a._ph = a._ph || []; UI.memPh(box, a._ph); return; } box.innerHTML = can1 || (a.rph || []).length ? UI.phHTML(a.rph || [], can1) : ''; UI.phBindK(box, { ship: { name: a.ship } }, a, can1, 'rph', p); }; p(); }
    { const box = q('cph'); if (box) { const p = () => { box.innerHTML = UI.phHTML(a.cph || [], can3); UI.phBindK(box, { ship: { name: a.ship } }, a, can3, 'cph', p); }; p(); } }
    const back = async to => { const m = await window.SJUI.askText(T('보완할 내용을 적어 주세요', 'What should be revised?'), { title: T('보완 요청', 'Ask to revise'), ok: T('보완 요청', 'Send back') }); if (m == null) return; if (!String(m).trim()) return toast(T('보완할 내용을 적어 주세요', 'Enter what to revise'));
      if (to === 1) delete a.rep; else { a.ca = Object.assign({}, a.ca || {}); delete a.ca.at; } a.fl = Object.assign({}, a.fl || {}, { back: { to, msg: String(m).trim(), at: Date.now() } }); ev(a, 'back' + to, String(m).trim()); done(T('보완 요청했습니다', 'Sent back')); };
    if (q('ab1')) q('ab1').onclick = () => back(1); if (q('ab3')) q('ab3').onclick = () => back(3);
    if (q('ag1')) q('ag1').onclick = async () => { const ty = ck2('type'), co = ck2('cond'); if (!val('a1d')) return toast(T('발생 일시를 넣으세요', 'Enter the date')); if (!co.length) return toast(T('선박 상태를 고르세요', "Choose the ship's condition")); if (!ty.length) return toast(T('사고 유형을 고르세요', 'Choose the type')); if (fv && !a.defId && !sv('defOn')) return toast(T('결함 연계를 고르세요', 'Choose defect related')); if (!val('a1x')) return toast(T('사고 경위를 적어 주세요', 'Enter the statement')); if (!val('a1i')) return toast(T('초동 조치를 적어 주세요', 'Enter the immediate action'));
      if ((co.includes('oth') && !val('a1co')) || (ty.includes('oth') && !val('a1yo'))) return toast(T('기타 내용을 적어 주세요', 'Specify "Others"')); if (!needSig(['hod', 'master'], T('책임 부서장·선장 서명이 필요합니다', 'Head of Dept. and Master signatures required'))) return;
      if (NEW) { const sh = (q('aShip') ? q('aShip').value : '') || a.ship; if (!sh) return toast(T('선박을 선택하세요', 'Choose the vessel')); if (sh !== a.ship) { a.ship = sh; a.no = nextNo(sh); } a.ct = a.upd = Date.now(); ev(a, 'new'); if ((a._ph || []).length) a.rph = [...(a.rph || []), ...(await UI.memPhPut(a._ph, sh))]; delete a._ph; }
      const s1 = sgSet('hod'), s2 = sgSet('master'), dOn = fv && sv('defOn') === 'yes';
      a.h = Object.assign({}, h, { dt: val('a1d'), tm: val('a1t'), place: val('a1p'), cargo: val('a1c'), wx: val('a1w'), cond: co, condO: co.includes('oth') ? val('a1co') : '', type: ty, typeO: ty.includes('oth') ? val('a1yo') : '', pers: val('a1pe'), hull: val('a1hu'), pol: val('a1po'), down: val('a1dn'), defOn: dOn ? 'yes' : 'na', story: val('a1x'), imm: val('a1i') });
      a.rep = { at: Date.now(), d: td(), by: (s2 && s2.name) || (s1 && s1.name) || myNm() }; a.fl = Object.assign({}, a.fl || {}, { back: null }); ev(a, 'report');
      if (dOn && !a.defId && window.SJDEF) { await mkDef(a); }
      done(T('D.P로 보고했습니다', 'Reported to D.P')); };
    if (q('ag2')) q('ag2').onclick = () => { const w = sv('who'), ex = ck2('ext'); if (!w) return toast(T('조사관을 고르세요', 'Choose the investigator')); if (!val('a2n')) return toast(T('조사관 성명을 적어 주세요', 'Enter the investigator name')); if (!ex.length) return toast(T('외부 통보를 고르세요 (해당없음 포함)', 'Choose external notification (or N/A)')); if (ex.includes('oth') && !val('a2o')) return toast(T('기타 통보처를 적어 주세요', 'Specify'));
      a.inv = { who: w, name: val('a2n'), ext: ex, extO: ex.includes('oth') ? val('a2o') : '', at: Date.now(), by: myNm() }; ev(a, 'confirm'); done(T('조사를 시작합니다', 'Investigation started')); };
    if (q('ag3')) q('ag3').onclick = () => { const rc = ck2('rc'); if (!val('a3i')) return toast(T('직접 원인을 적어 주세요', 'Enter the immediate cause')); if (!rc.length) return toast(T('근본 원인을 고르세요', 'Choose the root cause')); if (rc.includes('oth') && !val('a3o')) return toast(T('기타 원인을 적어 주세요', 'Specify the other cause')); if (!val('a3c')) return toast(T('시정조치를 적어 주세요', 'Enter the corrective action')); if (!val('a3p')) return toast(T('예방조치를 적어 주세요', 'Enter the preventive action')); if (!needSig(['done'], T('조치 완료자 서명이 필요합니다', 'Completed-by signature required'))) return;
      const s3 = sgSet('done'); a.ca = { ic: val('a3i'), rc, rcO: rc.includes('oth') ? val('a3o') : '', c: val('a3c'), p: val('a3p'), fc: ck2('fc'), d: val('a3d') || td(), at: Date.now(), by: (s3 && s3.name) || myNm() }; a.fl = Object.assign({}, a.fl || {}, { back: null }); ev(a, 'done'); done(T('조치 완료 보고했습니다', 'Completion reported')); };
    if (q('ag4')) q('ag4').onclick = async () => { if (!mSig) return toast(T(mMiss.join('·') + ' 서명(손 서명)이 있어야 D.P 종결할 수 있습니다', 'Signatures required: ' + mMiss.join(', '))); const s4 = sgSet('sql'), s5 = sgSet('dpa', myNm()); if (!s5) return toast(T('D.P 확인란에 성명을 적어 주세요', 'Enter the D.P name'));
      if (!(await window.SJUI.ask(T('이 사고를 종결할까요?\n종결 뒤에는 유효성 검증 차례가 됩니다.', 'Close this accident? Verification follows.'), { ok: T('종결', 'Close') }))) return;
      const cd = val('a4d') || td(); a.cl = { d: cd, by: s5.name, at: Date.now() }; a.st = 'closed'; a.eff = Object.assign({ tg: UI.addM(cd, 3) }, a.eff || {}); ev(a, 'close'); done(T('종결했습니다 — 유효성 검증 차례', 'Closed — verification next')); };
    if (q('ag5')) q('ag5').onclick = async () => { const r = sv('vr'); if (!val('a5t')) return toast(T('검증 내용을 적어 주세요', 'Enter verification contents')); if (!r) return toast(T('검증 결과를 고르세요', 'Choose the result')); const s6 = sgSet('ver', myNm()); if (!s6) return toast(T('검증자 성명을 적어 주세요', 'Enter the verifier name'));
      const E = { tg: val('a5a'), tg2: val('a5b'), t: val('a5t'), r, d: val('a5d') || td(), by: s6.name };
      if (r === 'no') { if (!(await window.SJUI.ask(T('무효 — 사고를 다시 열고 재조치를 요청할까요?', 'Not effective — reopen for re-action?'), { ok: T('재조치 요청', 'Reopen') }))) return; a.effH = [...(a.effH || []), E]; delete a.eff; a.st = 'open'; delete a.cl; a.ca = Object.assign({}, a.ca || {}); delete a.ca.at; a.fl = Object.assign({}, a.fl || {}, { back: { to: 3, msg: T('유효성 검증 무효 — 재조치', 'Not effective — re-action') + ': ' + E.t, at: Date.now() } }); ev(a, 'reopen', E.t); done(T('다시 열었습니다', 'Reopened')); return; }
      a.eff = E; ev(a, 'verify'); done(T('유효성 검증을 저장했습니다', 'Verification saved')); };
    return o; }

  /* ---- ✨ AI 초안·🌐 한↔영 (사무실 계정만 — 결함 관리대장과 같은 부품) ---- */
  const AAIF = { a1x: ['사고 경위 (Statement of accident, 5W1H)', 'The accident in time order — when, where, who, what, how, why — 2-5 sentences. Past tense. Use only the facts given.', 0],
    a1i: ['초동 조치 (Immediate action taken)', '1-3 items of what was done right after the accident (first aid, stopping the operation, reporting to the D.P, securing the area). Past tense.', 1],
    a3i: ['직접 원인 (Immediate cause)', '1-2 sentences: the direct reason the accident happened. Past tense.', 0],
    a3c: ['시정조치 (Corrective action)', '1-3 items already done to correct the situation (repair, crew training on this accident, revised instructions). Past tense.', 1],
    a3p: ['예방조치 (Preventive action)', '1-3 items to prevent recurrence, addressing the root cause (procedure, risk assessment, training, fleet circulation). Future tense.', 1],
    a5t: ['유효성 검증 내용 (Effectiveness verification)', '1-2 sentences: how the corrective / preventive action was verified (records, drills, inspection, no recurrence) and the result. Past tense.', 0] };
  const AAIFULL = { sys: `Draft the empty fields of the company ACCIDENT REPORT (GEN-P-01 2.9) for the accident below. Return ONLY JSON with these keys (omit keys you cannot fill from the facts):
{"a1x":[{"ko":"","en":""}],"a1i":[...],"a3i":[...],"a3c":[...],"a3p":[...],"rc":["keys"],"rco":""}
- Each list item = ONE sentence in Korean ("ko") and the SAME sentence in English ("en"); do not number them.
- a1x: statement of the accident (5W1H) in time order, a1i: immediate action taken, a3i: immediate cause, a3c: corrective action (past tense), a3p: preventive action (future tense).
- "rc": root-cause keys (GEN-P-01 2.9.4) that really fit — System: proc = Inadequate procedure, nc = Procedure not followed, rep = Repeated accident, ra = Hazard not identified in risk assessment, law = Breach of legal requirement; Human: skill = Lack of knowledge / competence, err = Personal error, third = Third-party error (pilot, tug); Environmental: shore = Insufficient shore support, wx = Heavy weather / force majeure, age = Ageing hull / equipment, dsg = Material / design fault; oth = Others. Pick 1-3. Use "oth" with "rco" (short Korean / English) only when none fits.`,
    keys: o => { const b = o.querySelector('[data-chk="rc"]'); return !!(b && !o.querySelector('[data-chk="rc"] input:checked')); },
    apply: (o, A, put) => { put('a1x', A.a1x); put('a1i', A.a1i); put('a3i', A.a3i); put('a3c', A.a3c); put('a3p', A.a3p);
      if (Array.isArray(A.rc) && A.rc.length && o.querySelector('[data-chk="rc"]') && !o.querySelector('[data-chk="rc"] input:checked')) { A.rc.forEach(k => { const x = o.querySelector(`[data-chk="rc"] input[value="${k}"]`); if (x) x.checked = true; }); const oo = o.querySelector('#a3o'); if (oo && A.rc.includes('oth') && A.rco && !oo.value.trim()) oo.value = A.rco; o.querySelector('[data-chk="rc"]').dispatchEvent(new Event('change', { bubbles: true })); return 1; } return 0; } };
  const accCtx = (a, o) => { const h = a.h || {}, ca = a.ca || {}, v = id => { const x = o.querySelector('#' + id); return x ? x.value.trim() : ''; }, ck = nm => [...o.querySelectorAll(`[data-chk="${nm}"] input:checked`)].map(x => x.value);
    const ty = ck('type').length ? ck('type') : (h.type || []), co = ck('cond').length ? ck('cond') : (h.cond || []);
    return [`Vessel: ${a.ship} (${isFV(a.ship) ? 'foreign-going' : 'domestic'} tanker)`, `Date / time: ${v('a1d') || h.dt || ''} ${v('a1t') || h.tm || ''}`, `Place: ${v('a1p') || h.place || ''}`, (v('a1c') || h.cargo) ? `Cargo on board: ${v('a1c') || h.cargo}` : '', (v('a1w') || h.wx) ? `Weather / sea: ${v('a1w') || h.wx}` : '',
      `Ship's condition: ${co.map(k => k === 'oth' ? (h.condO || 'Others') : CONDN[k][1]).join(', ')}`, `Type of accident: ${ty.map(k => k === 'oth' ? (h.typeO || 'Others') : TYPEN[k][1]).join(', ')}`,
      `Consequences — persons: ${v('a1pe') || h.pers || 'none stated'}; hull / equipment: ${v('a1hu') || h.hull || 'none stated'}; pollution: ${v('a1po') || h.pol || 'none stated'}; down time: ${v('a1dn') || h.down || '-'}`,
      `Statement: ${v('a1x') || h.story || ''}`, (v('a1i') || h.imm) ? `Immediate action: ${v('a1i') || h.imm}` : '', (a.inv || {}).who ? `Investigator: ${a.inv.who === 'shore' ? 'shore investigator' : 'Master'}` : '',
      (v('a3i') || ca.ic) ? `Immediate cause: ${v('a3i') || ca.ic}` : '', (v('a3c') || ca.c) ? `Corrective action: ${v('a3c') || ca.c}` : '', (v('a3p') || ca.p) ? `Preventive action: ${v('a3p') || ca.p}` : ''].filter(Boolean).join('\n'); };

  /* 사고 → 결함 (외항선): 결함 보고서를 만들고 서로 연결 */
  async function mkDef(a) { try { await SJDEF.ready(); const h = a.h || {}, d = SJDEF.make(a.ship, { eq: '', title: h.hull || T('사고 관련 설비 결함', 'Accident-related defect'), desc: h.story || '', found: h.dt || td(), by: '', src: 'self' }); if (d.steps.length > 1) d.steps.length = 1;
    d.cat = ['cri']; d.accId = a.id; d.steps[0].f = Object.assign({}, d.steps[0].f, { inc: 'yes', incNo: fno(a) }); d.reg = 1; await SJDEF.put(d); a.defId = d.id; ev(a, 'mkDef'); toast(T('결함 보고서도 만들었습니다 — ', 'Defect report made — ') + SJDEF.no(d)); return d; } catch (e) { console.warn('mkDef', e); return null; } }

  /* ---- 출력 (2026.12 사고 보고서 서식) ---- */
  async function report(id) { UI = UI || (window.SJDEF && SJDEF.UI); const a = A[id]; if (!a || !UI) return; const FH = UI.FH, e = FH.e, th = FH.th, cb = FH.cb, dt = FH.dt, h = a.h || {}, inv = a.inv || {}, ca = a.ca || {}, ef = a.eff || {}, g = a.sigs || {};
    const tr = (...x) => `<tr>${x.join('')}</tr>`, td2 = (v, n) => `<td class="v" ${n ? `colspan="${n}"` : ''}>${v || ''}</td>`, sec = t => `<tr><td class="sec" colspan="4">${t}</td></tr>`, ck = (L, one) => `<div class="ck${one ? ' one' : ''}">${L.join('')}</div>`, H = hh => `<td class="v" colspan="3" style="height:${hh}mm;vertical-align:top">`;
    const oth = (on, txt) => cb(on, '기타 <i>Others</i> (' + (on && txt ? e(txt) : '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;') + ')');
    const L3 = (L, N, o2) => L.map(k => k === 'oth' ? oth((o2.on || []).includes('oth'), o2.t) : `<span><span class="bx">${(o2.on || []).includes(k) ? '☑' : '□'}</span> ${N[k][0]} <i>${N[k][1]}</i></span>`);
    const dObj = a.defId && window.SJDEF ? SJDEF.get(a.defId) : null, dNo = dObj ? SJDEF.no(dObj) : '', fv = isFV(a.ship);
    let ph = ''; if ((a.rph || []).length || (a.cph || []).length) { const im = []; for (const x of [...(a.rph || []), ...(a.cph || [])]) { const s2 = await UI.phGet(x); if (s2) im.push(`<img src="${s2}" alt="">`); } if (im.length) ph = `<table class="f pb">${sec('첨부 사진 Photos')}<tr><td colspan="4" class="ph">${im.join('')}</td></tr></table>`; }
    const body = `<table class="f">${sec("본선 보고 Ship's Report")}
      ${tr(th('선명', 'Vessel Name'), td2(e(a.ship)), th('발생 일시', 'Date, Time of Accident'), td2(dt(h.dt) + (h.tm ? ' ' + e(h.tm) : '')))}
      ${tr(th('발생 장소 (위치)', 'Place (Position)'), td2(e(h.place)), th('적재 화물', 'Cargo on Board'), td2(e(h.cargo)))}
      ${tr(th('기상·해상', 'Weather, Sea State'), `<td class="v" colspan="3">${e(h.wx)}</td>`)}
      ${tr(th('선박 상태', "Ship's Condition"), `<td colspan="3">${ck(L3(COND, CONDN, { on: h.cond, t: h.condO }))}</td>`)}
      ${tr(th('사고 유형', 'Type of Accident'), `<td colspan="3">${ck(L3(TYPE, TYPEN, { on: h.type, t: h.typeO }))}</td>`)}
      ${tr(th('피해 내용', 'Consequences'), `<td colspan="3" class="v">인명 <i>Persons:</i> ${e(h.pers)}\n선체·장비 <i>Hull, Equipment:</i> ${e(h.hull)}\n오염 <i>Pollution:</i> ${e(h.pol)}\n운항 손실 (시간) <i>Down Time (hours):</i> ${e(h.down)}</td>`)}
      ${tr(th('결함 연계', 'Defect Related'), `<td>${ck([cb(!(a.defId || h.defOn === 'yes'), '해당없음', 'N/A'), cb(!!(a.defId || h.defOn === 'yes'), '작성', 'Made')], 1)}</td>`, th('결함 보고서 No.', 'Defect No.'), td2(e(dNo)))}
      ${tr(th('사고 경위 (6하 원칙)', 'Statement of Accident (5W1H)'), H(55) + e(h.story) + '</td>')}
      ${tr(th('초동 조치', 'Immediate Action Taken'), H(35) + e(h.imm) + '</td>')}
      ${tr(th('책임 부서장', 'Head of Dept.'), td2(FH.sg(g.hod)), th('선장', 'Master'), td2(FH.sg(g.master)))}</table>
      <table class="f pb">${sec('회사 확인 및 조사 Company Review &amp; Investigation')}
      ${tr(th('조사관', 'Investigator'), `<td>${ck([cb(inv.who === 'master', '선장', 'Master'), cb(inv.who === 'shore', '육상 조사관', 'Shore')], 1)}</td>`, th('성명', 'Name'), td2(e(inv.name)))}
      ${tr(th('외부 통보', 'External Notification'), `<td colspan="3">${ck(L3(EXT, EXTN, { on: inv.ext, t: inv.extO }))}</td>`)}
      ${sec('원인 분석 및 조치 Cause Analysis &amp; Action')}
      ${tr(th('직접 원인', 'Immediate Cause'), H(25) + e(ca.ic) + '</td>')}
      ${tr(th('근본 원인', 'Root Cause'), `<td colspan="3">${RCG.map(([ko, en, L]) => `${ko ? `<b>${ko} ${en}</b>` : ''}${ck(L.map(k => k === 'oth' ? cb((ca.rc || []).includes('oth'), '기타: ' + ((ca.rc || []).includes('oth') ? e(ca.rcO) : ''), 'Others') : cb((ca.rc || []).includes(k), RCN[k][0], RCN[k][1])))}`).join('')}</td>`)}
      ${tr(th('시정조치', 'Corrective Action'), H(30) + e(ca.c) + '</td>')}
      ${tr(th('예방조치', 'Preventive Action'), H(30) + e(ca.p) + '</td>')}
      ${tr(th('선대 전파', 'Fleet Circulation'), `<td colspan="3">${ck(FC.map(k => cb((ca.fc || []).includes(k), FCN[k][0], FCN[k][1])))}</td>`)}
      ${tr(th('조치 완료자', 'Completed by'), td2(FH.sg(g.done)), th('조치 완료일', 'Completion Date'), td2(dt(ca.at ? ca.d : '')))}
      ${tr(th('안전품질팀장', 'SQ Team Leader'), td2(FH.sg(g.sql)), th('D.P 확인', 'Designated Person'), td2(FH.sg(g.dpa)))}
      ${tr(th('종결일', 'Closed Date'), `<td class="v" colspan="3">${a.st === 'closed' ? dt((a.cl || {}).d) : ''}</td>`)}</table>
      <table class="f pb">${sec('유효성 검증 Effectiveness Verification')}
      ${tr(th('검증 예정일', 'Target Date for Verification'), `<td class="v" colspan="3" style="text-align:center">${dt(ef.tg)} ~ ${dt(ef.tg2)}</td>`)}
      ${tr(th('검증 내용', 'Effectiveness Verification Contents'), H(30) + e(ef.t) + '</td>')}
      ${tr(th('검증 결과', 'Result'), `<td colspan="3">${ck([cb(ef.r === 'ok', '유효', 'Effective'), cb(ef.r === 'no', '무효 — 재조치', 'Not effective, re-action')])}</td>`)}
      ${tr(th('검증일', 'Verification Date'), td2(dt(ef.d)), th('검증자', 'Verified By'), td2(FH.sg(g.ver)))}</table>
      <table class="f nt">${sec('안내 Notes')}
      ${tr(`<th><b>보고</b><i>Reporting</i></th>`, `<td colspan="3">사고는 발생 즉시(늦어도 2시간 이내) 전화로, 24시간 이내 이 보고서로 D.P에 보고한다.<br><i>Report to the D.P by phone immediately (within 2 hours) and by this report within 24 hours.</i></td>`)}
      ${tr(`<th><b>조사</b><i>Investigation</i></th>`, `<td colspan="3">위험성 등급 "높음" 이상과 조사 대상 사고는 D.P가 지정한 육상 조사관이, 그 밖의 사고는 선장이 조사한다.<br><i>High-risk accidents and listed accidents are investigated by a shore investigator appointed by the D.P; others by the Master.</i></td>`)}
      ${tr(`<th><b>결함 연계</b><i>Defect Link</i></th>`, `<td colspan="3">선체·장비 손상은 결함 보고서를 함께 작성하고, 손상 상세·수리·결함 원인은 결함 보고서에 적는다.<br><i>For hull or equipment damage, also make a Defect Report and record damage details, repair and defect cause there.</i></td>`)}
      ${tr(`<th><b>인명 사상</b><i>Casualty</i></th>`, `<td colspan="3">인명 사상이 생기면 D.P는 절차에 따라 중대재해 여부를 판정하고 법정 보고한다.<br><i>For casualties, the D.P decides on a serious accident per the procedure and makes the statutory report.</i></td>`)}
      ${tr(`<th><b>결과 전달</b><i>Feedback</i></th>`, `<td colspan="3">조사 결과와 시정조치는 선내 안전품질위원회에서 전 승무원에게 알리고 회의록에 남긴다.<br><i>Share the findings and actions with all crew at the shipboard safety committee and record them in the minutes.</i></td>`)}</table>${ph}`;
    UI.showForm(UI.formHTML('사고 보고서', 'ACCIDENT REPORT', 'Accident No.', fno(a), body), fno(a)); }

  /* ---- 관리대장 목록·요약 (sejul_reg_acc · sejul_sum_acc) ---- */
  const rowOf = a => { const h = a.h || {}, tn = aTurn(a), dObj = a.defId && window.SJDEF ? SJDEF.get(a.defId) : null;
    const w24 = tn === 1 && a.ct && Date.now() - a.ct > 864e5 ? 1 : 0;
    return { id: a.id, ship: a.ship, no: a.no || '', fno: fno(a), wl: a.st === 'closed' ? [] : [['hod', '책임 부서장'], ['master', '선장'], ['done', '조치 완료자'], ['sql', '안전품질팀장'], ['dpa', 'D.P']].filter(([k2]) => !((a.sigs || {})[k2] && a.sigs[k2].img)).map(x => x[1]), date: h.dt || '', type: h.type || [], typeO: h.typeO || '', place: h.place || '', t: String(h.story || '').replace(/\s+/g, ' ').slice(0, 140), pers: h.pers || '', turn: tn, who: who(a), st: a.st === 'closed' ? 'closed' : 'open', cdate: a.st === 'closed' ? ((a.cl || {}).d || '') : '', inv: (a.inv || {}).who || '', invN: (a.inv || {}).name || '', defId: a.defId || '', defNo: dObj ? SJDEF.no(dObj) : '', qr: a.qr ? 1 : 0, vp: tn === 5 ? 1 : 0, vdt: vDone(a) ? a.eff.d : '', back: (a.fl && a.fl.back) ? 1 : 0, w24, ph: (a.rph || []).length }; };
  function out() { try { const ms = OFF() ? '' : myShip(), L = ACC.list().filter(a => !ms || a.ship === ms), rows = L.map(a => { const r = rowOf(a); try { const q = window.SJUI && SJUI.LG && SJUI.LG.sum(a); if (q) r.le = q; } catch (e) { } return r; }).sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.no || '').localeCompare(x.no || ''));
      localStorage.setItem('sejul_reg_acc', JSON.stringify({ at: Date.now(), mode: OFF() ? 'admin' : 'ship', rows }));
      const ships = {}; L.forEach(a => { const v = a.ship, tn = aTurn(a), s = ships[v] = ships[v] || { open: 0, O: [], S: [] }; if (a.st !== 'closed') s.open++; const t = `${a.no} ${(a.h || {}).place || ''}`.trim();
        if (tn === 1) s.S.push(['acc', a.id, T('사고 ① 본선 보고 (24시간)', 'Accident ① ship report (24 h)'), t]);
        if (tn === 1 && a.qr) s.O.push(['acc', a.id, T('사고 발생 보고 — D.P 확인', 'Accident reported — D.P'), t]);
        if (tn === 2) s.O.push(['acc', a.id, T('사고 ② 회사 확인·조사관 지정', 'Accident ② review & investigator'), t]);
        if (tn === 3) (invShip(a) ? s.S : s.O).push(['acc', a.id, T('사고 ③ 원인 분석·조치', 'Accident ③ cause & action'), t]);
        if (tn === 4) s.O.push(['acc', a.id, T('사고 ④ 종결 — 안전품질팀장·D.P', 'Accident ④ close — SQ leader / D.P'), t]);
        if (tn === 5) s.O.push(['acc', a.id, T('사고 ⑤ 유효성 검증 (D.P)', 'Accident ⑤ effectiveness (D.P)'), t]); });
      localStorage.setItem('sejul_sum_acc', JSON.stringify({ at: Date.now(), ships }));
    } catch (e) { console.warn('acc out', e); } }

  /* ---- 서버 동기화: 결함 관리대장 동기화에 얹음 ---- */
  const renum = async () => { const by = {}; Object.values(A).filter(live).forEach(a => { if (a.no) (by[a.ship + '|' + a.no] = by[a.ship + '|' + a.no] || []).push(a); }); let n = 0;
    for (const L of Object.values(by)) { if (L.length < 2) continue; L.sort((x, y) => (x.ct || 0) - (y.ct || 0) || String(x.id).localeCompare(String(y.id))); for (const a of L.slice(1)) { a.no = nextNo(a.ship); await IDB.put(a); n++; } } return n; };
  const EXTA = { kind: o => o && o.kind === 'SEJUL-ACC',
    files(m) { const ship = m && m.role === 'ship' ? m.ship : null; return Object.values(A).filter(a => a.ship && (!ship || a.ship === ship)).map(a => ({ name: `ACC_${a.id}_${DEV}.json`, ship: a.ship, core: a, obj: { kind: 'SEJUL-ACC', v: 1, a } })); },
    async apply(o, m) { const b = o.a; if (!b || !b.id) return 0; if (m && m.role === 'ship' && b.ship !== m.ship) return 0; const x = A[b.id], r = UI && UI.merge ? UI.merge(x, b) : b; r._rx = 1; if (x && JSON.stringify(x) === JSON.stringify(r)) return 0; A[r.id] = r; await IDB.put(r); SNAP.set(r.id, JSON.stringify(r)); return 1; },
    async after() { await renum(); out(); } };

  /* ---- 시작 ---- */
  READY = (async () => { for (let i = 0; i < 100 && !window.SJDEF; i++) await new Promise(r => setTimeout(r, 50)); if (!window.SJDEF) return false; UI = SJDEF.UI; (SJDEF.ext = SJDEF.ext || []).push(EXTA);
    try { const L = await IDB.all(); A = {}; (L || []).forEach(a => { if (a && a.id) { A[a.id] = a; SNAP.set(a.id, JSON.stringify(a)); } }); } catch (e) { console.warn('acc load', e); }
    try { await renum(); } catch (e) { } out(); return true; })();
  const st = document.createElement('style'); st.textContent = '.acrc>b{display:block;margin:8px 0 2px;font-size:13px;color:#33415C}.acrc .dfchks{margin-bottom:2px}.sjrd label.sub{font-weight:600;font-size:13px;margin-top:6px}.dfchks{display:flex;flex-wrap:wrap;gap:4px 14px;margin:4px 0}.dfchks .dfchk{margin:0;font-weight:500}';
  document.head.appendChild(st);
})();
