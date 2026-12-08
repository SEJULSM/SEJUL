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
  const FOREIGN = ['SUNNY QUEEN', 'KTS WHITE'], isFV = v => FOREIGN.includes(String(v || '').toUpperCase().trim());
  const pad = n => String(n).padStart(2, '0'), td = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const nowStr = () => { const d = new Date(); return `${td(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { try { if (typeof window.toast === 'function') return window.toast(m); if (U.toast) return U.toast(m, 2600); } catch (e) { } };
  const OFF = () => (U.role ? U.role() : (C.get('role') || '')) !== 'ship';
  const myShip = () => String(C.get('vessel') || '').trim();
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
    report: id => report(id),
    /* 결함에서 '사고 연계 — 작성' → 사고 보고서를 만들고 서로 연결 */
    async fromDef(d, quiet) { if (!d || d.accId) return null; const a = ACC.make(d.ship, { h: { dt: d.found || td(), type: ['mach'], hull: d.title || '', story: (((d.steps || [])[1] || {}).t) || d.desc || '', imm: (((d.steps || [])[1] || {}).f || {}).mitig || '', defOn: 'yes' } }); a.defId = d.id; ev(a, 'fromDef');
      await ACC.put(a); d.accId = a.id; d.steps[0].f = Object.assign({}, d.steps[0].f || {}, { inc: 'yes', incNo: fno(a) }); await SJDEF.put(d);
      toast(T('사고 보고서도 만들었습니다 — ', 'Accident report made — ') + fno(a)); return a; },
    /* 결함이 바뀌면 (번호 등) 사고 쪽 표시만 맞춤 */
    linkSync(d) { if (!d || !d.accId) return; const a = A[d.accId]; if (a && a.defId !== d.id) { a.defId = d.id; ACC.put(a, true); } },
    out: () => out() };

  /* ---- 등록 ---- */
  function newForm(ship0, pre) { UI = UI || (window.SJDEF && SJDEF.UI); if (!UI) return toast(T('잠시 뒤 다시 해 주세요', 'Try again shortly')); const off = OFF(), names = off ? (U.VES || []) : [myShip()].filter(Boolean); if (!names.length) return toast(T('선박이 없습니다', 'No vessel'));
    const ship = names.includes(ship0) ? ship0 : names[0], PHN = innerWidth < 760, RPH = [];
    const o = UI.ov(`<div class="sjrd-c"><div class="sjrd-h">🚨 ${T('사고 등록', 'Report accident')}<small>${T('사고 관리대장 · 번호 자동 (선박명-ACC-연도-순번) · 절차서 2.9 · 발생 즉시(2시간 이내) 전화 보고 후 24시간 이내 보고서', 'Accident register · number auto · procedure 2.9 · phone the D.P within 2 h, report within 24 h')}</small></div>
      <div${!off ? ' style="display:none"' : ''}><label>${T('선박', 'Vessel Name')}</label><select id="raS">${names.map(n => `<option ${n === ship ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>${!off ? `<div class="sjrd-ship">🚢 <b>${esc(ship)}</b></div>` : ''}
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
      const sh = o.querySelector('#raS') ? o.querySelector('#raS').value : ship, a = ACC.make(sh, { h: { dt: v('#raD') || td(), tm: v('#raT'), place: v('#raP'), type: ty, typeO: ty.includes('oth') ? v('#raYo') : '', story: v('#raX') } });
      if (RPH.length) { const ids = []; for (const x of RPH) ids.push(await UI.phPut(x, sh)); a.rph = ids; } ev(a, 'new'); await ACC.put(a); o.remove(); toast(T('등록했습니다 — ', 'Registered — ') + fno(a)); render(); setTimeout(() => flow(a.id), 120); }; }

  /* ---- 휴대폰 = 사고 등록 + D.P로 보고만 — 피해 내용·초동 조치·서명·원인 분석 등 보고서 작성은 모두 PC ---- */
  function simple(id) { const a = A[id]; if (!a) return; const h = a.h || {}, ca = a.ca || {}, inv = a.inv || {}, tn = aTurn(a), e = v => esc(v == null ? '' : v), list = (L, N, o2) => (L || []).map(k => k === 'oth' ? T('기타', 'Others') + (o2 ? ': ' + o2 : '') : nm2(N, k)).join(' · ');
    const g = a.sigs || {}, SL = { 1: [['hod', T('책임 부서장', 'Head of Dept.'), 'ship'], ['master', T('선장', 'Master'), 'ship']], 3: [['done', T('조치 완료자', 'Completed by'), invShip(a) ? 'ship' : 'off']], 4: [['sql', T('안전품질팀장', 'SQ Team Leader'), 'off'], ['dpa', T('D.P 확인', 'Designated Person'), 'dpa']], 5: [['ver', T('검증자', 'Verified By'), 'dpa']] }[tn] || [];
    const canS = w => !ceo() && (w === 'ship' ? !OFF() : w === 'dpa' ? isDpa() : OFF()), sgHTML = SL.length ? `<label>${T('서명', 'Signature')} <em>${T('손가락으로', 'finger')}</em></label><div class="dfsg-r">${SL.map(([k, l, w]) => `<div class="dfsg-w">${g[k] && g[k].img ? `<div class="dfsg"><small>${l}</small><img src="${g[k].img}" alt=""><small>${e(g[k].name)} · ${e(String(g[k].at || '').slice(0, 10))}</small></div>` : `<div class="dfsg"><small>${l}</small><span class="muted">${T('미서명', 'not signed')}</span></div>`}${canS(w) ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(l)}">✍ ${g[k] ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}</div>`).join('')}</div>` : '';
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
    o.querySelectorAll('[data-sg]').forEach(b2 => b2.onclick = async () => { const k = b2.dataset.sg, r = await UI.sigPad(b2.dataset.sgl, (g[k] || {}).name || myNm()); if (!r) return; a.sigs = Object.assign({}, a.sigs || {}, { [k]: r }); await ACC.put(a); toast(T('서명했습니다', 'Signed')); simple(id); });
    const close = () => { o.remove(); render(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
    o.querySelector('#sX').onclick = close; if (o.querySelector('#sPr')) o.querySelector('#sPr').onclick = () => report(id);
    if (o.querySelector('#sOk1')) o.querySelector('#sOk1').onclick = async () => { if (!(await window.SJUI.ask(T('이 사고를 D.P에게 보고할까요?\n보고서(피해 내용·초동 조치·서명)는 PC에서 24시간 이내에 작성합니다.', 'Report this accident to the D.P?'), { ok: T('D.P로 보고', 'Report') }))) return;
      a.qr = { at: Date.now(), by: myNm() || a.ship }; ev(a, 'qr', T('휴대폰 사고 발생 보고', 'quick report (phone)')); await ACC.put(a); toast(T('D.P로 보고했습니다 — 보고서는 PC에서 작성', 'Reported to D.P')); simple(id); };
    return o; }
  /* ---- 사고 화면 (차례 카드) ---- */
  function flow(id) { UI = UI || (window.SJDEF && SJDEF.UI); const a = A[id]; if (!a || !UI) return; if (innerWidth < 760) return simple(id); const off = OFF() && !ceo(), shp = !OFF(), tn = aTurn(a), h = a.h || {}, inv = a.inv || {}, ca = a.ca || {}, ef = a.eff || {}, g = a.sigs || {}, fl = a.fl || {}, e = v => esc(v == null ? '' : v), canX = !ceo();
    const ro = (l, v) => v ? `<div class="dfr"><span>${l}</span><b>${e(v).replace(/\n/g, '<br>')}</b></div>` : '';
    const sgv = (k, l) => g[k] && g[k].img ? `<div class="dfsg"><small>${l}</small><img src="${g[k].img}" alt=""><small>${e(g[k].name)} · ${e(String(g[k].at || '').slice(0, 10))}</small></div>` : '';
    const sgb = (k, l, can) => `<div class="dfsg-w">${sgv(k, l) || `<div class="dfsg"><small>${l}</small><span class="muted">${T('미서명', 'not signed')}</span></div>`}${can ? `<button type="button" class="btn sm" data-sg="${k}" data-sgl="${esc(l)}">✍ ${g[k] ? T('다시 서명', 'Re-sign') : T('서명', 'Sign')}</button>` : ''}</div>`;
    const seg = (id2, v, ops) => `<div class="dfseg" data-seg="${id2}">${ops.map(([k, l]) => `<button type="button" data-v="${k}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const card = (k, body, on) => `<details class="dfc ${on ? 'on' : ''}" ${on ? 'open' : ''}><summary>${TL[k][0]} <small>${TL[k][1] === 'ship' ? '🚢 ' + T('본선', 'Ship') : TL[k][1] === 'inv' ? (invShip(a) ? '🚢 ' + T('선장 조사', 'Master') : '🏢 ' + T('육상 조사관', 'Shore investigator')) : '🏢 ' + T('회사', 'Office')}</small>${tn > k ? ' <span class="dfok">✓</span>' : ''}</summary><div class="dfb">${body}</div></details>`;
    const list = (L, N, oth) => (L || []).map(k => k === 'oth' ? T('기타', 'Others') + (oth ? ': ' + oth : '') : nm2(N, k)).join(' · ');
    const fv = isFV(a.ship), dObj = a.defId && window.SJDEF ? SJDEF.get(a.defId) : null, dNo = dObj ? SJDEF.no(dObj) : '', defBtn = dNo ? `<button type="button" class="btn sm" id="acDef">🛠 ${e(dNo)} ${T('열기', 'Open')}</button>` : '';
    const hrs = a.ct ? Math.round((Date.now() - a.ct) / 36e5) : 0;
    /* ① 본선 보고 — 본선 (사무실도 대신 쓸 수 있음) */
    const can1 = tn === 1 && canX;
    const c1 = can1 ? `${a.qr ? `<div class="dfwarn i">📤 ${T('휴대폰으로 D.P에 발생 보고함', 'Reported to D.P by phone')} · ${e(new Date(a.qr.at).toLocaleString())} — ${T('24시간 이내 아래 보고서를 마쳐 주세요', 'complete this report within 24 h')}</div>` : ''}${fl.back && fl.back.to === 1 ? `<div class="dfwarn">↩ ${T('회사 보완 요청', 'Office asks')}: ${e(fl.back.msg)}</div>` : ''}${hrs >= 24 ? `<div class="dfwarn">⏰ ${T('등록 후 24시간 지남 — 보고서를 바로 보내세요', 'Over 24 h — send the report now')}</div>` : ''}
        <div class="sjrd-g"><div><label>${T('발생 일시', 'Date, Time of Accident')}</label><input id="a1d" type="date" value="${e(h.dt)}" max="${td()}"></div><div><label>${T('시각', 'Time')}</label><input id="a1t" type="time" value="${e(h.tm)}"></div></div>
        <div class="sjrd-g"><div><label>${T('발생 장소 (위치)', 'Place (Position)')}</label><input id="a1p" value="${e(h.place)}"></div><div><label>${T('적재 화물', 'Cargo on Board')}</label><input id="a1c" value="${e(h.cargo)}"></div></div>
        <label>${T('기상·해상', 'Weather, Sea State')}</label><input id="a1w" value="${e(h.wx)}" placeholder="${T('예: NE 5, 파고 2 m, 시정 양호', 'e.g. NE 5, sea 2 m, good visibility')}">
        <label>${T('선박 상태', "Ship's Condition")}</label>${UI.chks('cond', h.cond, COND, CONDN)}<input id="a1co" value="${e(h.condO)}" placeholder="${T('기타 — 무엇인지', 'Others — specify')}" ${(h.cond || []).includes('oth') ? '' : 'hidden'}>
        <label>${T('사고 유형', 'Type of Accident')}</label>${UI.chks('type', h.type, TYPE, TYPEN)}<input id="a1yo" value="${e(h.typeO)}" placeholder="${T('기타 — 무엇인지', 'Others — specify')}" ${(h.type || []).includes('oth') ? '' : 'hidden'}>
        <label>${T('피해 내용', 'Consequences')}</label><div class="sjrd-g"><div><label class="sub">${T('인명', 'Persons')}</label><input id="a1pe" value="${e(h.pers)}" placeholder="${T('없음 / 부상 1명 (직책·부상 정도)', 'None / 1 injured (rank, injury)')}"></div><div><label class="sub">${T('선체·장비', 'Hull, Equipment')}</label><input id="a1hu" value="${e(h.hull)}"></div><div><label class="sub">${T('오염', 'Pollution')}</label><input id="a1po" value="${e(h.pol)}"></div><div><label class="sub">${T('운항 손실 (시간)', 'Down Time (hours)')}</label><input id="a1dn" value="${e(h.down)}"></div></div>
        ${fv ? `<label>${T('결함 연계', 'Defect Related')}</label>${seg('defOn', a.defId ? 'yes' : (h.defOn || 'na'), [['na', T('해당없음', 'N/A')], ['yes', T('결함 보고서 작성', 'Defect report made')]])}${defBtn ? `<div style="margin-top:6px">${defBtn}</div>` : `<p class="muted" data-dep="defOn" style="font-size:12.5px;margin:4px 0 0">${T('보고하면 결함 관리대장에 결함 보고서가 함께 만들어집니다. 손상 상세·수리·결함 원인은 결함 보고서에 적습니다.', 'A defect report is made in the defect register when you report.')}</p>`}` : ''}
        <label>${T('사고 경위 (6하 원칙)', 'Statement of Accident (5W1H)')}</label><textarea id="a1x" style="min-height:140px">${e(h.story)}</textarea>
        <label>${T('초동 조치', 'Immediate Action Taken')}</label><textarea id="a1i">${e(h.imm)}</textarea>
        <label>${T('사진', 'Photos')}</label><div id="aph"></div>
        <div class="dfsg-r">${sgb('hod', T('책임 부서장', 'Head of Dept.'), true)}${sgb('master', T('선장', 'Master'), true)}</div>
        <button type="button" class="btn pri dfgo" id="ag1">📤 ${T('회사(D.P)로 보고', 'Report to D.P')}</button>`
      : ro(T('발생 일시', 'Date, Time of Accident'), `${h.dt || ''} ${h.tm || ''}`.trim()) + ro(T('발생 장소 (위치)', 'Place (Position)'), h.place) + ro(T('적재 화물', 'Cargo on Board'), h.cargo) + ro(T('기상·해상', 'Weather, Sea State'), h.wx) + ro(T('선박 상태', "Ship's Condition"), list(h.cond, CONDN, h.condO)) + ro(T('사고 유형', 'Type of Accident'), list(h.type, TYPEN, h.typeO))
        + ro(T('피해 내용', 'Consequences'), [h.pers && T('인명', 'Persons') + ': ' + h.pers, h.hull && T('선체·장비', 'Hull, Equipment') + ': ' + h.hull, h.pol && T('오염', 'Pollution') + ': ' + h.pol, h.down && T('운항 손실', 'Down Time') + ': ' + h.down].filter(Boolean).join('\n'))
        + (fv ? ro(T('결함 연계', 'Defect Related'), a.defId || h.defOn === 'yes' ? T('결함 보고서', 'Defect report') + ' ' + (dNo || '') : T('해당없음', 'N/A')) + (defBtn ? `<div style="margin:6px 0">${defBtn}</div>` : '') : '')
        + ro(T('사고 경위', 'Statement of Accident'), h.story) + ro(T('초동 조치', 'Immediate Action Taken'), h.imm) + `<div id="aph"></div><div class="dfsg-r">${sgv('hod', T('책임 부서장', 'Head of Dept.'))}${sgv('master', T('선장', 'Master'))}</div>` + (tn === 1 ? `<p class="muted">🚢 ${T('본선 보고 대기', 'Waiting for ship')}</p>` : '');
    /* ② 회사 확인·조사 */
    const c2 = tn === 2 && off ? `<div class="dfwarn i">ℹ ${T('위험성 등급 "높음" 이상·조사 대상 사고(2.9.2)는 D.P가 육상 조사관을 지정합니다. 그 밖의 사고는 선장이 조사합니다.', 'High-risk and listed accidents: the D.P appoints a shore investigator; others: the Master.')}</div>
        <label>${T('조사관', 'Investigator')}</label>${seg('who', inv.who || '', [['master', T('선장', 'Master')], ['shore', T('육상 조사관', 'Shore investigator')]])}
        <label>${T('성명', 'Name')}</label><input id="a2n" value="${e(inv.name)}">
        <label>${T('외부 통보', 'External Notification')}</label>${UI.chks('ext', inv.ext, EXT, EXTN)}<input id="a2o" value="${e(inv.extO)}" placeholder="${T('기타 — 어디에', 'Others — whom')}" ${(inv.ext || []).includes('oth') ? '' : 'hidden'}>
        <div class="dfbtn"><button type="button" class="btn" id="ab1">↩ ${T('본선에 보완 요청', 'Ask ship to revise')}</button><button type="button" class="btn pri" id="ag2">✅ ${T('조사 시작', 'Start investigation')}</button></div>`
      : ro(T('조사관', 'Investigator'), inv.who ? (inv.who === 'shore' ? T('육상 조사관', 'Shore investigator') : T('선장', 'Master')) + (inv.name ? ' · ' + inv.name : '') : '') + ro(T('외부 통보', 'External Notification'), list(inv.ext, EXTN, inv.extO)) + (tn === 2 ? `<p class="muted">🏢 ${T('회사 확인 대기', 'Waiting for office')}</p>` : '');
    /* ③ 원인 분석·조치 — 선장 조사면 본선, 육상 조사관이면 사무실 (사무실은 언제나 쓸 수 있음) */
    const can3 = tn === 3 && canX && (off || invShip(a));
    const rcBox = UI.chks('rc', ca.rc, RCG.flatMap(x => x[2]), RCN).replace(/<label class="dfchk">/g, '<label class="dfchk">');
    const rcHTML = `<div class="acrc">${RCG.map(([ko, en, L]) => `${ko ? `<b>${T(ko, en)}</b>` : ''}${UI.chks('rc', ca.rc, L, RCN)}`).join('')}</div>`;
    const c3 = can3 ? `${fl.back && fl.back.to === 3 ? `<div class="dfwarn">↩ ${T('보완 요청', 'Revise')}: ${e(fl.back.msg)}</div>` : ''}${ca.pd ? `<div class="dfwarn i">📱 ${T('휴대폰으로 조치 완료 보고함', 'Action reported by phone')} (${e(ca.d || '')}) — ${T('원인 분석·예방조치·서명을 채워 완료 보고하세요', 'add cause, preventive action and signature')}</div>` : ''}
        <label>${T('직접 원인', 'Immediate Cause')}</label><textarea id="a3i">${e(ca.ic)}</textarea>
        <label>${T('근본 원인', 'Root Cause')} <em>GEN-P-01 2.9.4</em></label>${rcHTML}<input id="a3o" value="${e(ca.rcO)}" placeholder="${T('기타 원인 — 적어 주세요', 'Other cause — specify')}" ${(ca.rc || []).includes('oth') ? '' : 'hidden'}>
        <label>${T('시정조치', 'Corrective Action')}</label><textarea id="a3c">${e(ca.c)}</textarea>
        <label>${T('예방조치', 'Preventive Action')}</label><textarea id="a3p">${e(ca.p)}</textarea>
        <label>${T('선대 전파', 'Fleet Circulation')}</label>${UI.chks('fc', ca.fc, FC, FCN)}
        <label>${T('조치 사진', 'Photos')}</label><div id="cph"></div>
        ${UI.adate('a3d', ca.d || td(), T('조치 완료일', 'Completion Date'), td())}
        <div class="dfsg-r">${sgb('done', T('조치 완료자', 'Completed by'), true)}</div>
        <button type="button" class="btn pri dfgo" id="ag3">📤 ${T('조치 완료 보고', 'Report completion')}</button>`
      : ro(T('직접 원인', 'Immediate Cause'), ca.ic) + ro(T('근본 원인', 'Root Cause'), list(ca.rc, RCN, ca.rcO).replace(/:/g, '')) + ro(T('시정조치', 'Corrective Action'), ca.c) + ro(T('예방조치', 'Preventive Action'), ca.p) + ro(T('선대 전파', 'Fleet Circulation'), list(ca.fc, FCN)) + ro(T('조치 완료일', 'Completion Date'), ca.d) + `<div class="dfsg-r">${sgv('done', T('조치 완료자', 'Completed by'))}</div>` + (tn === 3 ? `<p class="muted">${invShip(a) ? '🚢 ' + T('선장 조사·조치 대기', 'Waiting for Master') : '🏢 ' + T('육상 조사관 조사·조치 대기', 'Waiting for shore investigator')}</p>` : '');
    /* ④ 종결 */
    const c4 = tn === 4 && off ? `<div class="dfsg-r">${sgb('sql', T('안전품질팀장', 'SQ Team Leader'), true)}${sgb('dpa', T('D.P 확인', 'Designated Person'), isDpa())}</div>${isDpa() ? '' : `<p class="muted">${T('D.P 확인·종결은 D.P.A·관리자 계정', 'D.P sign/close: DPA or admin')}</p>`}
        ${UI.adate('a4d', td(), T('종결일', 'Closed Date'), td())}
        <div class="dfbtn"><button type="button" class="btn" id="ab3">↩ ${T('보완 요청', 'Ask to revise')}</button>${isDpa() ? `<button type="button" class="btn pri" id="ag4">🏁 ${T('종결', 'Close')}</button>` : '<span></span>'}</div>`
      : `<div class="dfsg-r">${sgv('sql', T('안전품질팀장', 'SQ Team Leader'))}${sgv('dpa', T('D.P 확인', 'Designated Person'))}</div>` + ro(T('종결일', 'Closed Date'), a.st === 'closed' ? (a.cl || {}).d : '') + (tn === 4 ? `<p class="muted">🏢 ${T('종결 대기', 'Waiting for close-out')}</p>` : '');
    /* ⑤ 유효성 검증 */
    const c5 = tn === 5 && off && isDpa() ? `<div class="sjrd-g"><div>${UI.adate('a5a', ef.tg || UI.addM((a.cl || {}).d || td(), 3), T('검증 예정일', 'Target Date for Verification'))}</div><div>${UI.adate('a5b', ef.tg2 || '', T('~ (까지)', '~ (until)'))}</div></div>
        <label>${T('검증 내용', 'Effectiveness Verification Contents')}</label><textarea id="a5t">${e(ef.t)}</textarea>
        <label>${T('검증 결과', 'Result')}</label>${seg('vr', ef.r || '', [['ok', T('유효', 'Effective')], ['no', T('무효 — 재조치', 'Not effective, re-action')]])}
        ${UI.adate('a5d', ef.d || td(), T('검증일', 'Verification Date'), td())}
        <div class="dfsg-r">${sgb('ver', T('검증자', 'Verified By'), true)}</div>
        <button type="button" class="btn pri dfgo" id="ag5">✅ ${T('유효성 검증 저장', 'Save verification')}</button>`
      : ro(T('검증 예정일', 'Target Date for Verification'), ef.tg ? ef.tg + (ef.tg2 ? ' ~ ' + ef.tg2 : '') : '') + ro(T('검증 내용', 'Verification Contents'), ef.t) + ro(T('검증 결과', 'Result'), ef.r === 'ok' ? T('유효', 'Effective') : ef.r === 'no' ? T('무효 — 재조치', 'Not effective') : '') + ro(T('검증일', 'Verification Date'), ef.d) + `<div class="dfsg-r">${sgv('ver', T('검증자', 'Verified By'))}</div>` + (tn === 5 ? `<p class="muted">🏢 ${T('유효성 검증 대기 (D.P)', 'Waiting for D.P verification')}</p>` : '');
    const tags = (h.type || []).map(k => `<span class="dfcat ${k === 'inj' || k === 'fire' || k === 'pol' ? 'k-e' : 'k-w'}">${k === 'oth' && h.typeO ? e(h.typeO) : nm2(TYPEN, k)}</span>`).join('');
    const o = UI.ov(`<div class="sjrd-c dff"><div class="sjrd-h"><button type="button" class="btn sm" id="acBk" style="margin-right:10px">‹ ${T('목록', 'List')}</button>🚨 ${e(fno(a))}<small>${e(a.ship)} · ${e(h.dt)}${h.place ? ' · ' + e(h.place) : ''}</small></div>
      <div class="dfcatw">${tags}${a.defId ? `<span class="dfcat k-e">🛠 ${T('결함 연계', 'Defect')} ${e(dNo)}</span>` : ''}</div>
      <div class="dft">${[1, 2, 3, 4, 5].map(k => `<span class="${tn === k ? 'on' : tn > k ? 'ok' : ''}">${TL[k][0]}</span>`).join('')}</div>
      ${card(1, c1, tn === 1)}${card(2, c2, tn === 2)}${card(3, c3, tn === 3)}${card(4, c4, tn === 4)}${tn >= 5 ? card(5, c5, tn === 5) : ''}
      <p class="muted" style="font-size:12.5px">${T('사고 보고서 (2026.12 서식) · 절차서 GEN-P-01 2.9 · 출력은 [📄 보고서·출력]', 'Accident report (2026.12 form) · procedure 2.9')}</p>
      ${innerWidth < 760 ? `<div class="dfbtn"><button type="button" class="btn" id="acFull">📄 ${T('보고서·출력', 'Report')}</button><button type="button" class="btn" id="acLg">🕘 ${T('이력', 'Log')}</button></div><p class="muted" style="font-size:12.5px">${T('‹ 목록을 누르면 쓰던 글을 저장하고 목록으로 갑니다.', '‹ List saves your draft.')}</p>` : `<div class="sjbar" id="acBar">${canDel(a) ? `<button type="button" class="btn dl" id="acDel" title="${T('이 사고 삭제', 'Delete this accident')}">🗑</button>` : ''}<span class="mu">${canX ? T('쓰던 글은 💾 저장으로 보관 · 단계 버튼을 눌러야 다음 단계로', 'Draft is kept with 💾 Save · press the step button to move on') : T('보기 전용', 'Read only')}</span><span class="sp"></span>${UI.AIC && UI.AIC() && canX && tn <= 5 ? `<button type="button" class="btn" id="acAi" title="비어 있는 칸만 AI가 한글·영문으로 채웁니다 (사무실 계정)">✨ AI 초안</button>` : ''}<button type="button" class="btn" id="acFull">📄 ${T('보고서·출력', 'Report / print')}</button><button type="button" class="btn" id="acLg">🕘 ${T('이력', 'Log')}</button>${canX ? `<button type="button" class="btn sv" id="acSv">💾 ${T('저장', 'Save')}</button>` : ''}</div>`}</div>`);
    try { window.SJUI.F.css(); window.SJUI.F.dirty.clear(); window.SJUI.LG.mount(o.querySelector('.sjrd-c'), a, a.upd || a.ct); } catch (e2) { }
    const q = id2 => o.querySelector('#' + id2), val = id2 => (q(id2) || {}).value ? q(id2).value.trim() : '', sv = k => { const b = o.querySelector(`[data-seg="${k}"] button.on`); return b ? b.dataset.v : ''; }, ck = nm => [...o.querySelectorAll(`[data-chk="${nm}"] input:checked`)].map(x => x.value);
    const deps = () => { o.querySelectorAll('[data-dep]').forEach(x => { x.hidden = sv(x.dataset.dep) !== 'yes'; }); [['a1co', 'cond'], ['a1yo', 'type'], ['a2o', 'ext'], ['a3o', 'rc']].forEach(([i, nm]) => { if (q(i)) q(i).hidden = !ck(nm).includes('oth'); }); }; deps(); UI.bindAuto(o);
    o.addEventListener('change', ev2 => { const x = ev2.target, box = x.closest('[data-chk]'); if (box && x.checked && box.dataset.chk === 'ext') { if (x.value === 'na') box.querySelectorAll('input').forEach(y => { if (y !== x) y.checked = false; }); else { const z = box.querySelector('input[value="na"]'); if (z) z.checked = false; } } deps(); });
    o.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-seg] button'); if (!b) return; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); deps(); });
    const keep = () => { const D0 = {}; o.querySelectorAll('textarea[id],input[id]').forEach(x => D0['#' + x.id] = x.value); o.querySelectorAll('[data-seg]').forEach(x => { const b = x.querySelector('button.on'); if (b) D0['@' + x.dataset.seg] = b.dataset.v; }); const cks = {}; o.querySelectorAll('[data-chk]').forEach(x => { cks[x.dataset.chk] = (cks[x.dataset.chk] || []).concat([...x.querySelectorAll('input:checked')].map(y => y.value)); }); Object.entries(cks).forEach(([k, v]) => D0['%' + k] = v); (window.__acDr = window.__acDr || {})[id] = D0; };
    { const D0 = (window.__acDr || {})[id] || (canX && a.dr) || null; if (D0) { Object.entries(D0).forEach(([k, v]) => { if (k[0] === '#') { const x = o.querySelector(k); if (x && !x.disabled) { x.value = v; const w = o.querySelector(`[data-adv="${x.id}"]`); if (w && v) w.textContent = v; } } else if (k[0] === '%') { o.querySelectorAll(`[data-chk="${k.slice(1)}"] input`).forEach(y => y.checked = (v || []).includes(y.value)); } else { const g2 = o.querySelector(`[data-seg="${k.slice(1)}"]`); if (g2) g2.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); } }); deps(); } }
    const shut = keepPane => { o.remove(); render(); try { window.SJUI.F.dirty.clear(); } catch (e2) { } if (C.embed && !keepPane) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
    const saveDr = async () => { keep(); const D0 = (window.__acDr || {})[id]; if (D0 && canX) { a.dr = D0; await ACC.put(a); } };
    const leave = () => window.SJUI.F.leave(shut, saveDr);
    const done = async msg => { try { delete (window.__acDr || {})[id]; } catch (e2) { } delete a.dr; await ACC.put(a); toast(msg); render(); flow(id); };
    q('acBk').onclick = leave; if (q('acSv')) q('acSv').onclick = () => leave();
    q('acLg').onclick = () => window.SJUI.LG.open(a, fno(a));
    if (UI.aiBind) { const ctx = () => accCtx(a, o); UI.aiBind(o, AAIF, ctx); if (q('acAi')) q('acAi').onclick = () => UI.aiFull(q('acAi'), o, AAIF, ctx, AAIFULL); } q('acFull').onclick = () => { keep(); report(id); };
    window.sjLeave = cb => window.SJUI.F.leave(() => { shut(); cb && cb(); }, saveDr);
    if (q('acDel')) q('acDel').onclick = async () => { if (await ACC.del(a.id)) shut(); };
    if (q('acDef')) q('acDef').onclick = () => window.SJUI.F.leave(() => { shut(true); SJDEF.open(a.defId); }, saveDr);
    o.querySelectorAll('[data-sg]').forEach(b => b.onclick = async () => { const k = b.dataset.sg, r = await UI.sigPad(b.dataset.sgl, (g[k] || {}).name || myNm()); if (!r) return; keep(); a.sigs = Object.assign({}, a.sigs || {}, { [k]: r }); await ACC.put(a); flow(id); });
    { const box = q('aph'); const p = () => { const can = can1; box.innerHTML = can || (a.rph || []).length ? UI.phHTML(a.rph || [], can) : ''; UI.phBindK(box, { ship: { name: a.ship } }, a, can, 'rph', p); }; p(); }
    { const box = q('cph'); if (box) { const p = () => { box.innerHTML = UI.phHTML(a.cph || [], can3); UI.phBindK(box, { ship: { name: a.ship } }, a, can3, 'cph', p); }; p(); } }
    const back = async to => { const m = await window.SJUI.askText(T('보완할 내용을 적어 주세요', 'What should be revised?'), { title: T('보완 요청', 'Ask to revise'), ok: T('보완 요청', 'Send back') }); if (m == null) return; if (!String(m).trim()) return toast(T('보완할 내용을 적어 주세요', 'Enter what to revise'));
      if (to === 1) delete a.rep; else { a.ca = Object.assign({}, a.ca || {}); delete a.ca.at; } a.fl = Object.assign({}, a.fl || {}, { back: { to, msg: String(m).trim(), at: Date.now() } }); ev(a, 'back' + to, String(m).trim()); done(T('보완 요청했습니다', 'Sent back')); };
    if (q('ab1')) q('ab1').onclick = () => back(1); if (q('ab3')) q('ab3').onclick = () => back(3);
    if (q('ag1')) q('ag1').onclick = async () => { const ty = ck('type'), co = ck('cond'); if (!val('a1d')) return toast(T('발생 일시를 넣으세요', 'Enter the date')); if (!co.length) return toast(T('선박 상태를 고르세요', "Choose the ship's condition")); if (!ty.length) return toast(T('사고 유형을 고르세요', 'Choose the type')); if (!val('a1x')) return toast(T('사고 경위를 적어 주세요', 'Enter the statement')); if (!val('a1i')) return toast(T('초동 조치를 적어 주세요', 'Enter the immediate action'));
      if ((co.includes('oth') && !val('a1co')) || (ty.includes('oth') && !val('a1yo'))) return toast(T('기타 내용을 적어 주세요', 'Specify "Others"')); const G = a.sigs || {}; if (!G.hod || !G.master) return toast(T('책임 부서장·선장 서명이 필요합니다', 'Head of Dept. and Master signatures required'));
      const dOn = fv && sv('defOn') === 'yes';
      a.h = Object.assign({}, h, { dt: val('a1d'), tm: val('a1t'), place: val('a1p'), cargo: val('a1c'), wx: val('a1w'), cond: co, condO: co.includes('oth') ? val('a1co') : '', type: ty, typeO: ty.includes('oth') ? val('a1yo') : '', pers: val('a1pe'), hull: val('a1hu'), pol: val('a1po'), down: val('a1dn'), defOn: dOn ? 'yes' : 'na', story: val('a1x'), imm: val('a1i') });
      a.rep = { at: Date.now(), d: td(), by: G.master.name }; a.fl = Object.assign({}, a.fl || {}, { back: null }); ev(a, 'report');
      if (dOn && !a.defId && window.SJDEF) { await mkDef(a); }
      done(T('D.P로 보고했습니다', 'Reported to D.P')); };
    if (q('ag2')) q('ag2').onclick = () => { const w = sv('who'), ex = ck('ext'); if (!w) return toast(T('조사관을 고르세요', 'Choose the investigator')); if (!val('a2n')) return toast(T('조사관 성명을 적어 주세요', 'Enter the investigator name')); if (!ex.length) return toast(T('외부 통보를 고르세요 (해당없음 포함)', 'Choose external notification (or N/A)')); if (ex.includes('oth') && !val('a2o')) return toast(T('기타 통보처를 적어 주세요', 'Specify'));
      a.inv = { who: w, name: val('a2n'), ext: ex, extO: ex.includes('oth') ? val('a2o') : '', at: Date.now(), by: myNm() }; ev(a, 'confirm'); done(T('조사를 시작합니다', 'Investigation started')); };
    if (q('ag3')) q('ag3').onclick = () => { const rc = ck('rc'); if (!val('a3i')) return toast(T('직접 원인을 적어 주세요', 'Enter the immediate cause')); if (!rc.length) return toast(T('근본 원인을 고르세요', 'Choose the root cause')); if (rc.includes('oth') && !val('a3o')) return toast(T('기타 원인을 적어 주세요', 'Specify the other cause')); if (!val('a3c')) return toast(T('시정조치를 적어 주세요', 'Enter the corrective action')); if (!val('a3p')) return toast(T('예방조치를 적어 주세요', 'Enter the preventive action')); if (!(a.sigs || {}).done) return toast(T('조치 완료자 서명이 필요합니다', 'Completed-by signature required'));
      a.ca = { ic: val('a3i'), rc, rcO: rc.includes('oth') ? val('a3o') : '', c: val('a3c'), p: val('a3p'), fc: ck('fc'), d: val('a3d') || td(), at: Date.now(), by: a.sigs.done.name }; a.fl = Object.assign({}, a.fl || {}, { back: null }); ev(a, 'done'); done(T('조치 완료 보고했습니다', 'Completion reported')); };
    if (q('ag4')) q('ag4').onclick = async () => { const G = a.sigs || {}; if (!G.sql || !G.dpa) return toast(T('안전품질팀장·D.P 서명이 필요합니다', 'SQ team leader and D.P signatures required'));
      if (!(await window.SJUI.ask(T('이 사고를 종결할까요?\n종결 뒤에는 유효성 검증 차례가 됩니다.', 'Close this accident? Verification follows.'), { ok: T('종결', 'Close') }))) return;
      const cd = val('a4d') || td(); a.cl = { d: cd, by: G.dpa.name, at: Date.now() }; a.st = 'closed'; a.eff = Object.assign({ tg: UI.addM(cd, 3) }, a.eff || {}); ev(a, 'close'); done(T('종결했습니다 — 유효성 검증 차례', 'Closed — verification next')); };
    if (q('ag5')) q('ag5').onclick = async () => { const r = sv('vr'); if (!val('a5t')) return toast(T('검증 내용을 적어 주세요', 'Enter verification contents')); if (!r) return toast(T('검증 결과를 고르세요', 'Choose the result')); if (!(a.sigs || {}).ver) return toast(T('검증자 서명이 필요합니다', 'Verifier signature required'));
      const E = { tg: val('a5a'), tg2: val('a5b'), t: val('a5t'), r, d: val('a5d') || td(), by: a.sigs.ver.name };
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
    return { id: a.id, ship: a.ship, no: a.no || '', fno: fno(a), date: h.dt || '', type: h.type || [], typeO: h.typeO || '', place: h.place || '', t: String(h.story || '').replace(/\s+/g, ' ').slice(0, 140), pers: h.pers || '', turn: tn, who: who(a), st: a.st === 'closed' ? 'closed' : 'open', cdate: a.st === 'closed' ? ((a.cl || {}).d || '') : '', inv: (a.inv || {}).who || '', invN: (a.inv || {}).name || '', defId: a.defId || '', defNo: dObj ? SJDEF.no(dObj) : '', qr: a.qr ? 1 : 0, vp: tn === 5 ? 1 : 0, vdt: vDone(a) ? a.eff.d : '', back: (a.fl && a.fl.back) ? 1 : 0, w24, ph: (a.rph || []).length }; };
  function out() { try { const ms = OFF() ? '' : myShip(), L = ACC.list().filter(a => !ms || a.ship === ms), rows = L.map(rowOf).sort((x, y) => (y.date || '').localeCompare(x.date || '') || (y.no || '').localeCompare(x.no || ''));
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
