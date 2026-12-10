/* ===================== v101.21 선박 ISM 내부심사 (사무실 전용) =====================
   · 점검표: SYS-03P-07F 문항 (ia_items.js) — 결과 YES / NO / N/A + 검증 기록
   · NO → 부적합 시정조치 보고서(SYS-02P-01F, IA 번호) 또는 관찰사항(SYS-03P-03F)
   · 회의록(02F) · 감사보고서(01F) · 관찰사항 보고서(03F)는 점검 내용으로 자동 작성 → 한 번에 출력
   · 사무실 계정에서만 보이고 서버에는 'OFFICE'로 올림 (선박 기기는 받지 않음)
   · 저장: 방선 보고서와 같은 기기 저장소('r', kind 'ia') */
(function () {
  const IT = window.IA_ITEMS || [];
  const PID = IT.map(p => p.id);
  const RES = { Y: ['YES', '적합'], N: ['NO', '부적합'], NA: ['N/A', '해당없음'] };
  const OPEN = [['상호 소개', 'Introduction'], ['내부감사 목적 설명', 'Purpose of the internal audit'], ['감사 범위·방법 설명', 'Scope and method of the audit'], ['감사 일정 설명', 'Audit schedule'], ['부적합·관찰사항 정의 설명', 'Definition of non-conformity and observation'], ['감사에 필요한 자료 요청', 'Request for documents and records needed']];
  const CLOSE = [['협조에 대한 감사 표시', 'Appreciation for cooperation'], ['지적 사항 설명 및 확인', 'Explanation and acknowledgement of findings'], ['지적 사항 전체 요약 및 개선점 설명', 'Summary of findings and points for improvement'], ['시정조치·예방조치 및 기한 협의', 'Agreement on corrective / preventive actions and due dates'], ['질의응답', 'Questions and answers']];
  const OPS = [['ld', 'Loading 적하'], ['dc', 'Discharging 양하'], ['bk', 'Bunkering 급유'], ['an', 'At anchor 투묘'], ['dd', 'In dry dock 입거'], ['sl', 'STS loading'], ['sd', 'STS discharging']];
  const CH = [['일반사항', 'General'], ['안전 및 환경보호 방침', 'Safety and environmental-protection policy'], ['회사의 책임과 권한', 'Company responsibilities and authority'], ['안전관리책임자', 'Designated person(s)'], ['선장의 책임과 권한', "Master's responsibility and authority"], ['자원 및 인원', 'Resources and personnel'], ['선상 작업', 'Shipboard operations'], ['비상 대비', 'Emergency preparedness'], ['부적합·사고·위험상황의 보고 및 분석', 'Reports and analysis of non-conformities, accidents and hazardous occurrences'], ['선박 및 설비의 정비', 'Maintenance of the ship and equipment'], ['문서관리', 'Documentation'], ['회사의 검증·검토 및 평가', 'Company verification, review and evaluation'], ['증서 발급 및 정기 검증', 'Certification and periodical verification']];
  const ALL = []; IT.forEach(p => p.g.forEach((g, gi) => g.i.forEach(it => ALL.push({ p: p.id, gi, it, k: p.id + '-' + it.n }))));
  const BYK = Object.fromEntries(ALL.map(o => [o.k, o]));
  const IA = window.IA = window.IA || {};   /* 기록만 (id → 내부심사) */

  /* ---------- 저장 · 합치기 ---------- */
  function normI(x) { x.kind = 'ia'; x.h = x.h || {}; x.a = x.a || {}; x.na = x.na || {}; x.who = x.who || {}; x.mt = x.mt || {}; x.rp = x.rp || {}; x.sg = x.sg || {}; return x; }
  function mergeI(a, b) { const o = mrg(a, b); o.id = a.id || b.id; o.ct = Math.min(a.ct || Infinity, b.ct || Infinity); o.cdev = a.cdev || b.cdev; o.cuid = a.cuid || b.cuid; o.lu = Math.max(a.lu || 0, b.lu || 0); return normI(o); }
  async function applyI(o) { const a = IA[o.id]; if (!a) { IA[o.id] = normI(o); await IDB.put('r', IA[o.id]); return 1; } const m = mergeI(a, normI(o)); if (JSON.stringify(a) !== JSON.stringify(m)) { IA[o.id] = m; await IDB.put('r', m); return 1; } return 0; }
  async function saveI(x) { const c0 = IA[x.id]; if (c0 && c0 !== x) { const mm = mergeI(cp(c0), cp(x)); Object.keys(x).forEach(k => delete x[k]); Object.assign(x, mm); } x.lu = now(); IA[x.id] = x; await IDB.put('r', x); try { window.SJCLOUD && SJCLOUD.onSave && SJCLOUD.onSave(1500); } catch (e) { } try { paintSync(); } catch (e) { } }
  const irec = id => IA[id] && live(IA[id]) ? IA[id] : null;
  const SJIA = window.SJIA = { normI, mergeI, applyI, saveI, irec };

  /* ---------- 상태 ---------- */
  const isNA = (x, p) => !!(x.na[p] && x.na[p].v);
  function iaSt(x) { const per = {}; let n = 0, d = 0, N = 0, nc = 0, ob = 0; PID.forEach(p => per[p] = { n: 0, d: 0, N: 0, na: isNA(x, p) });
    ALL.forEach(o => { if (isNA(x, o.p)) return; const v = x.a[o.k] || {}; per[o.p].n++; n++; if (v.r) { per[o.p].d++; d++; } if (v.r === 'N') { per[o.p].N++; N++; if (v.ty === 'ob') ob++; else nc++; } });
    const lead = sig(x.sg.lead), mas = sig(x.sg.mas); return { per, n, d, N, nc, ob, lead, mas, done: lead && mas, label: lead && mas ? '완료' : lead ? '선장 서명 대기' : d >= n && n ? '심사원 서명 대기' : '작성 중' }; }
  const ED = x => isOffice() && !CEO() && !RO() && !sig(x.sg.lead);
  const tyL = t => t === 'S' ? '특별 Special' : '정기 Periodical';
  const LANG = () => LS.get('sejul_ia_lang') || 'ko';
  const qText = (it, lg) => lg === 'en' ? (it.e || it.k) : lg === 'both' ? '' : (it.k || it.e);
  const chOf = code => { const m = String(code || '').match(/(?:ISM\s*)?(\d{1,2})(?:\.|\b)/); const n = m ? +m[1] : 0; return n >= 1 && n <= 13 ? n : 0; };

  /* 이미 채운 칸·고른 것을 고칠 때의 "수정하시겠습니까?"는 앱 공통 확인(SJUI.F.guard)이 묻습니다 — 여기서는 저장만 */
  function confirmEdit(el, cb) { el.dataset.old = el.value; cb(); }
  const askIf = (cond, msg, fn, okTxt, danger) => cond ? ask(msg, fn, okTxt || '수정', danger) : fn();

  /* ---------- 목록 ---------- */
  function iaShip(v) { const L = Object.values(IA).filter(o => live(o) && o.h.ship === v).sort((a, b) => (b.h.date || '').localeCompare(a.h.date || '')); const prog = L.find(o => !iaSt(o).done); const last = L.find(o => iaSt(o).done && o.h.ty !== 'S'); const due = last ? addMon(last.h.date, 12) : ''; return { L, prog, last, due, left: due ? dDays(due) : null }; }
  function card(x) { const s = iaSt(x);
    return `<div class="card rep rc" data-iaopen="${x.id}" style="cursor:pointer"><div class="r1"><span class="nm">📝 ${esc(x.h.ship || '선박 미지정')}</span><span class="dt">${dot(x.h.date).slice(5)}</span><span class="sp"></span><button class="btn s p ib2" data-go2="#/ia/${x.id}" title="열기">📂 열기</button><button class="btn s ib2" data-go2="#/ib/${x.id}" title="보기 · 출력">📄</button></div>
      <div class="r2"><span class="mc q">${x.h.ty === 'S' ? '특별' : '정기'}${x.h.port ? ' · ' + esc(x.h.port) : ''}</span><span class="mc ${s.d >= s.n && s.n ? 'ok' : 'warn'}">점검 ${s.d}/${s.n}</span>${s.nc ? `<span class="mc err">부적합 ${s.nc}</span>` : ''}${s.ob ? `<span class="mc warn">관찰 ${s.ob}</span>` : ''}<span class="mc ${s.done ? 'ok' : ''}">${s.done ? '✓ ' : ''}${s.label}</span></div></div>`; }
  function iaSum(x) { if (!x) return '<div class="card empty">왼쪽에서 내부심사를 고르세요.</div>'; const s = iaSt(x), F = findings(x), g = k => x.sg[k];
    const bar = (d, n) => `<div style="flex:1;height:7px;border-radius:4px;background:#EEF1F6;overflow:hidden"><div style="height:100%;width:${n ? Math.round(d / n * 100) : 0}%;background:${d >= n && n ? 'var(--ok)' : 'var(--navy)'}"></div></div>`;
    return `<div class="card" style="padding:14px"><div class="row" style="gap:8px;align-items:center"><b style="font-size:17px">📝 ${esc(x.h.ship)}</b><span class="muted">${dot(x.h.date)}</span><span class="sp"></span><span class="chip ${s.done ? 'ok' : 'warn'}">${s.done ? '✓ ' : ''}${s.label}</span></div>
      <div class="muted" style="font-size:13px;margin:4px 0 10px">${tyL(x.h.ty)}${x.h.port ? ' · ' + esc(x.h.port) : ''}${x.h.lead ? ' · 선임감사자 ' + esc(x.h.lead) : ''}</div>
      <div class="row" style="gap:6px;margin-bottom:10px"><button class="btn p sp" data-go2="#/ia/${x.id}">📂 열기</button><button class="btn sp" data-go2="#/ib/${x.id}">📄 보기 · 출력</button></div>
      <h4 style="margin:6px 0">점검 진행 <span class="en">Progress</span> <span class="muted" style="font-weight:400">${s.d}/${s.n}</span></h4>
      ${IT.map(p => { const z = s.per[p.id]; return `<div class="row" style="gap:8px;align-items:center;font-size:13px;margin:4px 0"><span style="width:62px;font-weight:700">Part ${p.id}</span>${z.na ? '<span class="muted" style="flex:1">해당 없음</span>' : bar(z.d, z.n) + `<span class="muted" style="width:62px;text-align:right">${z.d}/${z.n}${z.N ? ` <b style="color:var(--err)">N${z.N}</b>` : ''}</span>`}</div>`; }).join('')}
      <h4 style="margin:14px 0 6px">지적 사항 <span class="en">Findings</span> <span class="chip ${s.nc ? 'err' : ''}">부적합 ${s.nc}</span> <span class="chip ${s.ob ? 'warn' : ''}">관찰 ${s.ob}</span></h4>
      ${F.length ? F.map(f => `<div style="border-top:1px solid var(--line);padding:6px 0;font-size:13px">${f.ty === 'ob' ? '<span class="mc warn">관찰</span>' : f.nc ? `<a class="mc err" href="#/n/${f.nc.id}">${esc((f.nc.no || '').replace(/^.*?(IA-)/, '$1'))}</a>` : '<span class="mc err">부적합</span>'} ${esc(f.sum)} <span class="muted">· ${esc(f.ref)}</span></div>`).join('') : '<div class="muted" style="font-size:13px">지적 사항이 없습니다.</div>'}
      <h4 style="margin:14px 0 6px">서명 <span class="en">Signatures</span></h4><div class="row" style="gap:6px;font-size:13px"><span class="chip ${sig(g('lead')) ? 'ok' : ''}">${sig(g('lead')) ? '✓' : '○'} 선임감사자${sig(g('lead')) && g('lead').name ? ' ' + esc(g('lead').name) : ''}</span><span class="chip ${sig(g('mas')) ? 'ok' : ''}">${sig(g('mas')) ? '✓' : '○'} 선장</span></div></div>`; }
  /* 내항선 = 매달 감독 방선으로 내부심사를 대신함 — 그 해 방선한 달 수 */
  function visMon(v, yr) { const L = Object.values(typeof R !== 'undefined' ? R : {}).filter(x => live(x) && !isF(x) && x.h.ship === v && (x.h.date || '').startsWith(yr)).sort((a, b) => (b.h.date || '').localeCompare(a.h.date || ''));
    const M = new Set(L.map(x => (x.h.date || '').slice(0, 7))), cur = ymd().slice(0, 7), need = yr === cur.slice(0, 4) ? +cur.slice(5) : 12, by = {}; L.forEach(x => { const k = +(x.h.date || '').slice(5, 7); (by[k] = by[k] || []).push(x); }); return { n: M.size, need, last: L[0], thisM: M.has(cur), by }; }
  function visChart(yr) { const cur = ymd().slice(0, 7), cy = cur.slice(0, 4), cm = +cur.slice(5), D = VES().filter(v => !isForeign(v)); if (!D.length) return '';
    const row = v => { const m = visMon(v, yr); return `<div class="vcr"><button class="vcn" data-iavis="${esc(v)}" title="${esc(v)} 방선 보고서 보기">${esc(v)}</button><div class="vcc">${[...Array(12)].map((_, i) => { const k = i + 1, L = m.by[k] || [], fut = yr > cy || (yr === cy && k > cm), now0 = yr === cy && k === cm;
        const cls = L.length ? (L.every(x => repState(x).done) ? 'v-ok' : 'v-pg') : fut ? 'v-fu' : now0 ? 'v-nw' : 'v-ms';
        return `<button class="${cls}" ${L.length ? `data-ivr="${L[0].id}"` : 'disabled'} title="${k}월 · ${L.length ? L.map(x => dot(x.h.date) + (repState(x).done ? ' 완료' : ' 진행')).join(', ') : fut ? '예정' : now0 ? '이번 달 — 아직 없음' : '방선 없음'}">${L.length && !PH() ? `${dot(L[0].h.date).slice(5)}${L.length > 1 ? ` <small>+${L.length - 1}</small>` : ''}` : L.length > 1 ? L.length : ''}</button>`; }).join('')}</div><span class="vct ${m.n >= m.need ? 'ok' : ''}">${m.n}/${m.need}</span></div>`; };
    return `<div class="card" style="padding:12px;margin-top:10px"><div class="row" style="gap:6px;margin-bottom:8px"><h3 style="margin:0">🚢 내항선 월별 방선 <span class="en">내부심사 대체</span></h3>${hp('내항선은 매달 감독 방선으로 내부심사를 대신합니다.\n칸 = 그 달 방선 보고서: 초록 = 완료 · 파랑 = 서명 진행 중 · 빨강 = 방선 없음 · 노란 테두리 = 이번 달(아직 없음) · 회색 = 앞으로.\n칸을 누르면 그 방선 보고서, 선박 이름을 누르면 그 선박 방선 목록으로 갑니다.')}<span class="sp"></span><span class="muted" style="font-size:12px">${yr}년</span></div>
      <div class="vcr vch"><span class="vcn"></span><div class="vcc">${[...Array(12)].map((_, i) => `<span>${i + 1}</span>`).join('')}</div><span class="vct"></span></div>${D.map(row).join('')}
      <div class="vcl"><span><i class="v-ok"></i>완료</span><span><i class="v-pg"></i>진행 중</span><span><i class="v-ms"></i>방선 없음</span><span><i class="v-nw"></i>이번 달</span></div></div>`; }
  SJIA.shipSum = v => { const s = iaShip(v); if (!s.L.length) return null; return { p: s.L.filter(o => !iaSt(o).done).length, due: isForeign(v) ? s.due || '' : '' }; };
  function viewListIa() { const cur = String(new Date().getFullYear()), yr = S.iyr && S.iyr <= cur ? S.iyr : cur;
    const list = Object.values(IA).filter(live).sort((a, b) => (b.h.date || '').localeCompare(a.h.date || '') || b.ct - a.ct);
    const prog = list.filter(x => !iaSt(x).done), done = list.filter(x => iaSt(x).done && (x.h.date || '').startsWith(yr)), ships = VES();
    const vcell = v => { const s = iaShip(v), m = visMon(v, yr), miss = m.need - m.n; let cls = m.n >= m.need ? 'ok' : yr === cur && miss === 1 && !m.thisM ? 'warn' : m.n ? 'warn' : 'no';
      if (s.prog) return `<button class="vs warn" data-iaopen="${s.prog.id}"><b>${esc(v)}</b><small>◐ 내부심사 진행 · ${dot(s.prog.h.date).slice(5)}</small></button>`;
      return `<button class="vs ${cls}" data-iavis="${esc(v)}" title="내항선 — 매달 감독 방선으로 내부심사를 대신합니다. 누르면 이 선박의 방선 보고서로 갑니다."><b>${esc(v)}</b><small>🚢 방선 ${m.n}/${m.need}개월${m.last ? ' · 최근 ' + dot(m.last.h.date).slice(5) : ''}</small></button>`; };
    const cell = v => { if (!isForeign(v)) return vcell(v); const s = iaShip(v), y = s.L.find(o => (o.h.date || '').startsWith(yr)); let cls = 'no', t = yr === cur && !CEO() && !RO() ? '＋ 심사 없음' : '심사 없음';
      if (yr === cur && s.prog) { cls = 'warn'; t = `◐ 진행 · ${dot(s.prog.h.date).slice(5)}`; }
      else if (yr !== cur) { cls = y ? (iaSt(y).done ? 'ok' : 'warn') : 'no'; t = y ? `${dot(y.h.date).slice(5)} ${iaSt(y).done ? '✓ 완료' : '◐ 진행'}` : '심사 없음'; }
      else if (s.due) { cls = s.left < 0 ? 'bad' : s.left <= 30 ? 'warn' : 'ok'; t = s.left < 0 ? `기한 지남 ${-s.left}일` : s.left <= 30 ? `기한 ${dot(s.due).slice(5)} · ${s.left}일` : `✓ ${dot(s.last.h.date).slice(2)} · 다음 ${dot(s.due).slice(2, 7)}`; }
      const go2 = s.prog ? `data-iaopen="${s.prog.id}"` : y ? `data-iaopen="${y.id}"` : yr === cur && !CEO() && !RO() ? `data-ianew="${esc(v)}"` : 'disabled';
      return `<button class="vs ${cls}" ${go2}><b>${isForeign(v) ? '🌐 ' : ''}${esc(v)}</b><small>${t}</small></button>`; };
    const fS = ships.filter(isForeign), nOk = fS.filter(v => list.some(o => o.h.ship === v && (o.h.date || '').startsWith(yr) && iaSt(o).done)).length;
    $('#app').innerHTML = header('선박 내부심사', `선박 ISM 내부심사 · SYS-03P · ${WHO()}`, '', 1) + `<main>
      <style>.vg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}@media(min-width:640px){.vg{grid-template-columns:repeat(4,minmax(0,1fr))}}.vs{text-align:left;border:1px solid var(--line);background:#fff;border-radius:10px;padding:6px 9px;min-width:0}.vs b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vs small{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vs.no{background:#F7F9FC}.vs.no b{color:var(--mut);font-weight:600}.vs.ok{border-color:#BFE5CF;background:var(--okBg)}.vs.warn{border-color:#F0C46A;background:var(--warnBg)}.vs.bad{border-color:#F3B4B4;background:var(--errBg,#FDECEC)}.vs.bad small{color:var(--err)}.sec{display:flex;align-items:center;gap:8px;margin:18px 0 8px}.sec h3{margin:0;white-space:nowrap}
        .vcr{display:grid;grid-template-columns:118px minmax(0,1fr) 46px;gap:8px;align-items:center;margin:3px 0}.vcn{border:0;background:none;text-align:left;font-weight:800;font-size:13.5px;padding:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:inherit;cursor:pointer}
        .vcc{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px}.vcc button small{font-size:10px;opacity:.85}.vcc button{white-space:nowrap;overflow:hidden;letter-spacing:-.2px;height:24px;border-radius:5px;border:1.5px solid transparent;font-size:11px;font-weight:800;color:#fff;padding:0;min-width:0}.vcc .v-ok{background:#2E9D62;cursor:pointer}.vcc .v-pg{background:#3E7BD6;cursor:pointer}.vcc .v-ms{background:#F3B4B4}.vcc .v-nw{background:#FFF8E1;border-color:#F0C46A}.vcc .v-fu{background:#EEF1F6}
        .vch .vcc span{text-align:center;font-size:11px;color:var(--mut)}.vct{font-size:12.5px;font-weight:800;color:var(--mut);text-align:right}.vct.ok{color:var(--ok)}
        .vcl{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin-top:8px}.vcl i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px}.vcl .v-ok{background:#2E9D62}.vcl .v-pg{background:#3E7BD6}.vcl .v-ms{background:#F3B4B4}.vcl .v-nw{background:#FFF8E1;border:1.5px solid #F0C46A}
        html.sj-phone .vcr{grid-template-columns:88px minmax(0,1fr) 34px;gap:5px}html.sj-phone .vcn{font-size:12px}html.sj-phone .vcc{gap:2px}html.sj-phone .vcc button{height:22px;border-radius:4px}</style>
      ${homeSeg()}
      <div class="row" style="margin-bottom:12px">${CEO() || RO() ? '<span class="sp muted" style="font-size:13px">🔒 보기 · 출력</span>' : '<button class="btn p sp" id="iaNew">＋ 새 내부심사 <span class="en" style="color:#C9D6EE">New internal audit</span></button>'}</div>
      <div class="card" style="padding:12px"><div class="row" style="margin-bottom:8px;gap:6px"><button class="btn s" id="iyPrev" aria-label="이전 해" style="min-height:32px;padding:2px 10px">‹</button><h3 style="margin:0">${yr}년 외항선 내부심사 <span class="en">연 1회</span></h3><button class="btn s" id="iyNext" aria-label="다음 해" style="min-height:32px;padding:2px 10px" ${yr >= cur ? 'disabled' : ''}>›</button>${hp('외항선(🌐): SMS-SYS-03P 3.1.1 — 정기 내부감사는 12개월을 넘지 않게 합니다 (부득이한 경우 3개월 연장). 다음 기한 = 직전 정기 심사일 + 12개월.\n칸 색: 초록 = 기한 여유 · 노랑 = 진행 중이거나 기한 30일 이내 · 빨강 = 기한 지남.\n\n내항선(🚢): 매달 감독 방선으로 내부심사를 대신합니다. 칸에는 그 해 방선한 달 수 / 지난 달 수를 보여 줍니다 (초록 = 빠진 달 없음 · 노랑 = 빠진 달 있음). 누르면 그 선박의 방선 보고서로 갑니다.')}<span class="sp"></span><span class="muted" style="font-size:12px">${nOk}/${fS.length}척</span></div><div class="vg">${fS.map(cell).join('')}${ships.filter(v => !isForeign(v) && iaShip(v).prog).map(cell).join('')}</div></div>
      ${visChart(yr)}
      <div class="sec"><h3>진행 중</h3><span class="chip warn">${prog.length}</span>${hp('선임감사자·선장 서명이 남은 내부심사입니다. 서명 순서: 선임감사자 → 선장')}</div>
      ${prog.length ? prog.map(card).join('') : '<div class="muted" style="padding:6px 2px 4px">진행 중인 내부심사가 없습니다.</div>'}
      <div class="sec"><h3>완료 · ${yr}년</h3><span class="chip ok">${done.length}</span><span class="sp" style="flex:1"></span>${dHead(done.length)}</div>
      ${!done.length ? '<div class="muted" style="padding:6px 2px">완료된 내부심사가 없습니다.</div>' : !DOPEN() ? `<button class="btn w" id="doneB">완료 ${done.length}건 열기 ▾</button>` : done.map(card).join('') + `<button class="btn w" id="doneB" style="margin-top:6px">완료 숨기기 ▴</button>`}</main>`;
    $('#iyPrev').onclick = () => { S.iyr = String(+yr - 1); viewListIa(); }; $('#iyNext').onclick = () => { S.iyr = String(+yr + 1); viewListIa(); };
    const nb = $('#iaNew'); if (nb) nb.onclick = () => newDlg('');
    const dB = $('#doneB'); if (dB) dB.onclick = DTOG;
    $('#app').onclick = e => { const hm = e.target.closest('[data-home]'); if (hm) return setHome(hm.dataset.home); const g2 = e.target.closest('[data-go2]'); if (g2) { e.stopPropagation(); return go(g2.dataset.go2); }
      const o = e.target.closest('[data-iaopen]'); if (o) { if (WIDE() && o.classList.contains('rep')) { S.isel = o.dataset.iaopen; return viewListIa(); } return go('#/ia/' + o.dataset.iaopen); } const n = e.target.closest('[data-ianew]'); if (n) return newDlg(n.dataset.ianew); const vr = e.target.closest('[data-ivr]'); if (vr) return go('#/r/' + vr.dataset.ivr); const vv = e.target.closest('[data-iavis]'); if (vv) { S.fship = vv.dataset.iavis; S.mon = ''; return setHome('rep'); } };
    document.body.classList.toggle('wide', WIDE());
    if (WIDE()) { const mainEl = $('#app main'), sel = (S.isel && IA[S.isel] && live(IA[S.isel]) ? IA[S.isel] : null) || prog[0] || list[0]; if (sel) S.isel = sel.id; const L2 = document.createElement('div'); L2.style.minWidth = '0'; [...mainEl.children].forEach(c => L2.appendChild(c)); mainEl.appendChild(L2); mainEl.classList.add('two');
      const A = document.createElement('aside'); A.className = 'sumP'; A.innerHTML = iaSum(sel); mainEl.appendChild(A); $$('.card.rep', mainEl).forEach(c => c.classList.toggle('sel', c.dataset.iaopen === S.isel)); }
    try { paintSync(); } catch (e) { } }
  SJIA.list = viewListIa;

  function newDlg(ship0) { const ships = VES(), me = myName();
    modal(`<h3>📝 내부심사 시작 <button class="x" data-x>✕</button></h3>
      <label class="f">선박 <span class="en">Ship</span></label><select class="i" id="iS"><option value="">— 선박을 선택하세요 —</option>${ships.map(v => `<option ${v === ship0 ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
      <div class="row" style="gap:8px"><div style="flex:1"><label class="f">감사 일자 <span class="en">Date</span></label><input class="i" type="date" id="iD" value="${ymd()}"></div><div style="flex:1"><label class="f">감사 종류 <span class="en">Type</span></label><select class="i" id="iT"><option value="P">정기 Periodical</option><option value="S">특별 Special</option></select></div></div>
      <label class="f">감사 장소 <span class="en">Place / Port</span></label><input class="i" id="iP" placeholder="예: 울산">
      <div class="row" style="gap:8px"><div style="flex:1"><label class="f">선임감사자 <span class="en">Lead auditor</span></label><input class="i" id="iL" value="${esc(me || '')}"></div><div style="flex:1"><label class="f">감사자 <span class="en">Auditor</span></label><input class="i" id="iA"></div></div>
      <div class="row" style="margin-top:14px"><button class="btn sp" data-x>취소</button><button class="btn p sp" id="iOk">시작</button></div>`, (m, close) => {
      $('#iOk', m).onclick = async () => { const ship = $('#iS', m).value; if (!ship) return toast('선박을 선택하세요'); const t = now();
        const x = normI({ id: uid('IA'), kind: 'ia', cdev: DEV, cuid: MYUID(), ct: t, h: { ship, date: $('#iD', m).value || ymd(), ty: $('#iT', m).value, port: $('#iP', m).value.trim(), lead: $('#iL', m).value.trim(), aud: $('#iA', m).value.trim(), fld: { ism: 1 }, u: t }, lu: t });
        await saveI(x); pushNow(); close(); toast('내부심사를 만들었습니다'); go('#/ia/' + x.id + '/0'); }; }); }

  /* ---------- 심사 화면 ---------- */
  const CSS = `<style>
    main#pm.iaw{max-width:1280px}
    .iah{display:flex;align-items:center;gap:8px;padding:10px 14px;background:var(--naBg,#EEF1F6);border-bottom:1px solid var(--line)}.iah b{font-size:15px}.iaht{display:flex;align-items:center;gap:8px;flex:1;min-width:0;flex-wrap:wrap}.iaht b{white-space:nowrap}.iahb{display:flex;gap:6px}.iar textarea.i.h0{display:none}details.ianote>summary{cursor:pointer;font-weight:700;color:var(--blu,#1F5FBF);list-style:none}details.ianote>summary::-webkit-details-marker{display:none}details.ianote>summary::before{content:'▸ '}details.ianote[open]>summary::before{content:'▾ '}details.ianote>div{margin-top:6px;white-space:pre-wrap}
    .iawho{display:flex;align-items:center;gap:8px;padding:8px 14px;border-bottom:1px solid var(--line);font-size:13px;color:var(--mut)}.iawho .i{flex:1;margin:0;padding:6px 9px}
    .iar{display:grid;grid-template-columns:44px 74px minmax(0,1fr) 196px minmax(200px,300px);gap:10px;align-items:start;padding:9px 14px;border-bottom:1px solid var(--line)}
    .iar .no{font-weight:800}.iar .cd{font-size:12px;color:var(--mut);padding-top:2px}.iar .q{line-height:1.45;min-width:0}.iar .q .o{color:var(--mut);font-size:12.5px;margin-top:2px}
    .iar .gd{background:#F7F9FC;border:1px dashed #C9D1DD;border-radius:8px;padding:7px 9px;margin-top:6px;font-size:12.5px;color:#4A5568;white-space:pre-wrap}
    .iar.bad{background:#FFF8F8}.iar.na0{opacity:.75}
    .iar .yn{margin-top:0;gap:4px}.iar .yn button{min-height:34px;font-size:13px;border-radius:8px;border-width:1.5px}
    .iar textarea.i{min-height:34px;height:34px;padding:6px 8px;font-size:13px;margin:0;resize:vertical}.iar textarea.i.req{border-color:var(--err);background:#FFF8F8}
    .ib0{background:none;border:0;color:var(--blu,#1F5FBF);font-weight:700;font-size:12.5px;padding:0;cursor:pointer}
    .iachip{display:inline-block;margin-top:6px}
    .iaseg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.iaseg button{border:0;background:#fff;padding:5px 10px;font-size:12.5px;font-weight:800;color:var(--mut)}.iaseg button.on{background:var(--navy);color:#fff}
    .iasub{padding:6px 14px;font-style:italic;font-weight:700;font-size:13px;border-bottom:1px solid var(--line);background:#FAFBFD}
    .ianote{padding:8px 14px;font-size:12.5px;color:#4A5568;border-bottom:1px solid var(--line);background:#FBFCFE;white-space:pre-wrap}
    .iaops{display:flex;flex-wrap:wrap;gap:6px}.iaops label,.iachk label{display:inline-flex;gap:5px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:5px 9px;font-size:13.5px;background:#fff}
    .iachk{display:grid;gap:6px}.iachk label{display:flex}
    .iapt{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.iapt .c{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:#fff}.iapt .c.off{background:#F7F9FC;color:var(--mut)}
    html.sj-phone .iar{grid-template-columns:34px minmax(0,1fr);gap:6px 8px}html.sj-phone .iar .cd{display:none}html.sj-phone .iar .q{grid-column:2}html.sj-phone .iar>div:nth-child(4),html.sj-phone .iar>div:nth-child(5){grid-column:2}
    html.sj-phone .iar .yn button{min-height:40px;font-size:14px}html.sj-phone .iapt{grid-template-columns:1fr;gap:6px}html.sj-phone .iapt .c{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:10px;align-items:center;padding:8px 12px}html.sj-phone .iapt .c>div:nth-child(2){margin:0!important}html.sj-phone .iapt .c>.iaseg{grid-column:2;grid-row:1/4}html.sj-phone .iapt .c>.muted{display:none}html.sj-phone .iaops{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}html.sj-phone .iachk{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}html.sj-phone .iaops label:has(input[type=checkbox]),html.sj-phone .iachk label:has(input[type=checkbox]){position:relative;justify-content:center;text-align:center;min-height:42px;padding:6px 6px;font-size:13px;line-height:1.25;border-radius:10px;background:#F3F5F8;color:#4A5568;font-weight:700}html.sj-phone .iaops label input[type=checkbox],html.sj-phone .iachk label input[type=checkbox]{position:absolute;opacity:0;pointer-events:none}html.sj-phone .iaops label:has(input:checked),html.sj-phone .iachk label:has(input:checked){background:var(--navy);border-color:var(--navy);color:#fff}html.sj-phone .iachk label:has(input:checked)::before,html.sj-phone .iaops label:has(input:checked)::before{content:'✓ '}html.sj-phone .iachk label .en{display:none}html.sj-phone .iachk label b{font-weight:700}html.sj-phone .iaops label:not(:has(input[type=checkbox])){grid-column:1/-1;display:flex}html.sj-phone .iaops label:not(:has(input[type=checkbox])) .i{flex:1;width:auto!important}html.sj-phone .iaops label:has(input[type=checkbox]){font-size:12px;padding:5px 4px}html.sj-phone .iasig>.card{min-width:0!important;flex:1 1 40%!important;padding:10px}html.sj-phone .iah{background:var(--navy,#14234B);color:#fff;border-bottom:0}html.sj-phone .iah:not(:first-child){border-top:10px solid var(--bg,#F3F5F9)}html.sj-phone .iaht b{font-size:16.5px;color:#fff}html.sj-phone .iaht .en{color:#C9D3E6!important}html.sj-phone .iaht .mc{background:rgba(255,255,255,.16);color:#fff}html.sj-phone .iaht .mc.ok{background:#2E9D62;color:#fff}html.sj-phone .iahb .btn{background:#fff}html.sj-phone .iasub{background:#EEF3FB;color:var(--navy,#14234B);border-left:4px solid var(--navy,#14234B)}.iapth.stk{position:sticky;z-index:30;background:var(--bg,#F3F5F9);padding:8px 0;margin-top:-8px!important;box-shadow:0 6px 6px -6px rgba(0,0,0,.12)}.iapc{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.iapc button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:7px 2px;border-radius:10px;border:1.5px solid var(--navy);background:var(--navy);color:#fff;font-size:15px}.iapc button small{font-size:11px;font-weight:600;opacity:.9}.iapc button.off{background:#F3F5F8;border-color:var(--line);color:var(--mut)}.iapc button.off b{text-decoration:line-through}html.sj-phone .iamh{flex-wrap:wrap;align-items:center!important}html.sj-phone .iamh>h3,html.sj-phone .iamh>h4{flex-basis:100%!important}html.sj-phone .iamh>.f{flex:1}html.sj-phone .iapt .c{padding:7px 12px}html.sj-phone .iachk label{flex-wrap:wrap;column-gap:6px;row-gap:0}html.sj-phone .iachk label .en{flex-basis:100%;padding-left:26px;font-size:12px}html.sj-phone .iah{flex-direction:column;align-items:stretch;gap:8px;padding:10px 12px}html.sj-phone .iaht{gap:4px 8px}html.sj-phone .iaht .en{flex-basis:100%;order:3;font-size:12.5px}html.sj-phone .iahb .btn{flex:1;min-height:40px}html.sj-phone .iawho{padding:8px 12px}html.sj-phone .ianote{padding:8px 12px}html.sj-phone .iar{padding:10px 12px}html.sj-phone .iar .rc:has(>textarea.h0){display:none}html.sj-phone .iar .ib0.rco{color:var(--mut);margin-left:6px}
  </style>`;
  function viewIa(x, tab) { if (!isOffice()) { $('#app').innerHTML = header('내부심사', '', '#/') + '<main><div class="card">사무실 계정에서만 볼 수 있습니다.</div></main>'; return; }
    const T0 = ['0', ...PID, 'R']; tab = T0.includes(tab) ? tab : (S.itab && T0.includes(S.itab) ? S.itab : '0'); S.itab = tab; const s = iaSt(x);
    const lab = { 0: ['개요', '회의·적용', !!(x.mt.o && x.mt.o.t)], R: ['보고서', s.done ? '서명 완료' : `NO ${s.N}`, s.done] };
    PID.forEach(p => { const z = s.per[p]; lab[p] = [`Part ${p}`, z.na ? '해당 없음' : `${z.d}/${z.n}${z.N ? ' · NO ' + z.N : ''}`, !z.na && z.n && z.d >= z.n]; });
    const tb = k => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${lab[k][2] ? '<span class="ck">✓</span> ' : ''}${lab[k][0]}<small>${lab[k][1]}</small></button>`;
    $('#app').innerHTML = header(`📝 ${esc(x.h.ship || '')} · ${dot(x.h.date)}`, `내부심사 · ${tyL(x.h.ty)}${x.h.port ? ' · ' + esc(x.h.port) : ''} · ${s.label}`, '#/') + `<nav class="tabs">${T0.map(tb).join('')}<button data-t="P" style="flex:0 0 auto;min-width:56px">📄<small>출력</small></button></nav><main id="pm">${CSS}</main>`;
    $$('.tabs button').forEach(b => b.onclick = () => { if (b.dataset.t === 'P') return go('#/ib/' + x.id); S.itab = b.dataset.t; history.replaceState(null, '', '#/ia/' + x.id + '/' + b.dataset.t); viewIa(x, b.dataset.t); window.scrollTo(0, 0); });
    if (tab !== '0' && tab !== 'R') $('#pm').classList.add('iaw');
    if (tab === '0') tabOv(x); else if (tab === 'R') tabRep(x); else tabPart(x, tab);
    try { const nv = $('nav.tabs'), on = nv && nv.querySelector('button.on'); if (on && on.offsetLeft + on.offsetWidth > nv.clientWidth + nv.scrollLeft) nv.scrollLeft = on.offsetLeft - 8; } catch (e) { }
    try { paintSync(); } catch (e) { } }
  SJIA.view = viewIa;
  const keep = (x, tab) => { const y = window.scrollY; viewIa(x, tab); window.scrollTo(0, y); };
  const lockNote = x => CEO() || RO() ? '<div class="lock" style="background:#F1F4F9;border-color:var(--line)">🔒 보기 전용</div>' : sig(x.sg.lead) ? `<div class="lock">✅ <b>${esc(x.sg.lead.name || '')}</b> 선임감사자 서명 완료 — 고치려면 「보고서」에서 서명을 취소하세요.</div>` : '';

  /* 개요: 감사 정보 · 적용 범위 · 회의 */
  const PH = () => document.documentElement.classList.contains('sj-phone');
  const mtChk = (pre, L, o, dis) => `<div class="iachk">${L.map(([k, e], i) => `<label><input type="checkbox" data-${pre}="${i}" ${o.c && o.c[i] ? 'checked' : ''} ${dis}> <b>${k}</b> <span class="en">${e}</span></label>`).join('')}</div>`;
  const svM = async (x, k, fn) => { const o = Object.assign({ c: {} }, x.mt[k]); o.c = Object.assign({}, o.c); fn(o); o.u = now(); x.mt = Object.assign({}, x.mt, { [k]: o }); await saveI(x); };
  function mtBind(m, x, k, tab) { const q = k === 'mo' ? 'o' : 'c';
    const ab = $(`[data-mall="${k}"]`, m); if (ab) ab.onclick = async () => { const L = k === 'mo' ? OPEN : CLOSE; await svM(x, q, o => L.forEach((_, i) => o.c[i] = 1)); keep(x, tab); }; $$(`[data-${k}]`, m).forEach(c => c.onchange = () => svM(x, q, o => o.c[c.dataset[k]] = c.checked ? 1 : 0));
    const tt = $(`#${k}T`, m); tt.dataset.old = tt.value; tt.onchange = () => confirmEdit(tt, () => svM(x, q, o => o.t = tt.value));
    const xx = $(`#${k}X`, m); xx.dataset.old = xx.value; xx.onchange = () => confirmEdit(xx, () => svM(x, q, o => o.x = xx.value.trim())); }
  function tabOv(x) { const m = $('#pm'), ed = ED(x), dis = ed ? '' : 'disabled', h = x.h, s = iaSt(x), mo = x.mt.o || {}, mc = x.mt.c || {}, att = x.mt.att || [];
    const inp = (id, v, ph, ty) => `<input class="i" id="${id}" ${ty ? `type="${ty}"` : ''} value="${esc(v || '')}" placeholder="${ph || ''}" ${dis}>`;
    const chk = (pre, L, o) => mtChk(pre, L, o, dis);
    m.insertAdjacentHTML('beforeend', `${lockNote(x)}
      <div class="card"><h3 style="margin-top:0">감사 정보 <span class="en">Audit</span></h3>
        <div class="row" style="gap:8px;flex-wrap:wrap"><div style="flex:1;min-width:150px"><label class="f" style="margin-top:0">선박 <span class="en">Ship</span></label><div style="font-weight:800;padding:9px 2px">${esc(h.ship)}</div></div>
          <div style="flex:1;min-width:150px"><label class="f" style="margin-top:0">감사 일자 <span class="en">Date</span></label>${inp('hD', h.date, '', 'date')}</div>
          <div style="flex:1;min-width:150px"><label class="f" style="margin-top:0">감사 종류 <span class="en">Type</span></label><select class="i" id="hT" ${dis}><option value="P" ${h.ty !== 'S' ? 'selected' : ''}>정기 Periodical</option><option value="S" ${h.ty === 'S' ? 'selected' : ''}>특별 Special</option></select></div>
          <div style="flex:1;min-width:150px"><label class="f" style="margin-top:0">감사 장소 <span class="en">Place</span></label>${inp('hP', h.port)}</div></div>
        <div class="row" style="gap:8px;flex-wrap:wrap"><div style="flex:1;min-width:150px"><label class="f">선임감사자 <span class="en">Lead auditor</span></label>${inp('hL', h.lead)}</div><div style="flex:1;min-width:150px"><label class="f">감사자 <span class="en">Auditor</span></label>${inp('hA', h.aud)}</div><div style="flex:1;min-width:150px"><label class="f">선장 검토일 <span class="en">Master's review</span></label>${inp('hR', h.rdate, '', 'date')}</div></div>
        <label class="f">심사 분야 <span class="en">Field of audit</span></label><div class="iaops"><label><input type="checkbox" data-fld="ism" ${(h.fld || {}).ism ? 'checked' : ''} ${dis}> ISM Code</label><label><input type="checkbox" data-fld="mlc" ${(h.fld || {}).mlc ? 'checked' : ''} ${dis}> MLC 2006</label><label>기타 Others <input class="i" id="hO" value="${esc((h.fld || {}).oth || '')}" style="width:140px;margin:0;padding:4px 8px" ${dis}></label></div>
        <label class="f">심사 중 선박 작업 <span class="en">Operations during audit</span></label><div class="iaops">${OPS.map(([k, t]) => `<label><input type="checkbox" data-op="${k}" ${(h.ops || {})[k] ? 'checked' : ''} ${dis}> ${t}</label>`).join('')}</div></div>
      <div class="card"><h3 style="margin-top:0">적용 범위 <span class="en">Parts applied</span> ${hp('이번 심사에서 보지 않는 부는 「해당 없음」으로 두면 진행률·보고서에서 빠집니다. 제5부는 유조선·케미컬 탱커에 적용합니다.')}</h3>
        ${PH() ? `<div class="iapc">${IT.map(p => { const na = s.per[p.id].na; return `<button data-pa="${p.id}" data-v="${na ? 0 : 1}" class="${na ? 'off' : 'on'}" ${dis}><b>${p.id}</b><small>${na ? '해당 없음' : '적용'}</small></button>`; }).join('')}</div><div class="muted" style="font-size:12px;margin-top:6px">누르면 적용 ↔ 해당 없음이 바뀝니다. ${IT.map(p => `${p.id} ${esc(p.ko)}`).join(' · ')}</div>` : `<div class="iapt">${IT.map(p => { const z = s.per[p.id]; return `<div class="c ${z.na ? 'off' : ''}"><b>Part ${p.id}</b><div style="font-size:13px;margin:2px 0 6px">${esc(p.ko)}</div><div class="iaseg"><button data-pa="${p.id}" data-v="0" class="${!z.na ? 'on' : ''}" ${dis}>적용</button><button data-pa="${p.id}" data-v="1" class="${z.na ? 'on' : ''}" ${dis}>해당 없음</button></div><div class="muted" style="font-size:12px;margin-top:5px">${z.na ? '—' : `${z.d}/${z.n}${z.N ? ' · NO ' + z.N : ''}`}</div></div>`; }).join('')}</div>`}</div>
      <div class="card"><h3 style="margin-top:0">감사 전 회의 <span class="en">Opening meeting</span></h3>
        <label class="f">참석자 (감사 전·후 회의) <span class="en">Attendees</span></label><div id="atL">${(att.length ? att : [['', '']]).map((r, i) => `<div class="row" style="gap:6px;margin-bottom:6px"><input class="i" data-atp="${i}" value="${esc(r[0] || '')}" placeholder="직책 Position" style="flex:1;margin:0" ${dis}><input class="i" data-atn="${i}" value="${esc(r[1] || '')}" placeholder="성명 Name" style="flex:2;margin:0" ${dis}></div>`).join('')}</div>${ed ? '<button class="btn s" id="atAdd">＋ 참석자</button>' : ''}
        <div class="row iamh" style="gap:8px;align-items:flex-end;margin-top:12px"><h4 style="margin:0;flex:1">회의 내용 <span class="en">Contents</span>${ed ? ` <button class="ib0" data-mall="mo" style="margin-left:6px">✓ 모두 표시</button>` : ''}</h4><label class="f" style="margin:0">시간 Time</label><input class="i" type="time" id="moT" value="${esc(mo.t || '')}" style="width:130px;margin:0" ${dis}></div>
        ${chk('mo', OPEN, mo)}<input class="i" id="moX" value="${esc(mo.x || '')}" placeholder="기타 Others" ${dis}>
        <p class="muted" style="font-size:12.5px;margin:8px 0 0">감사 후 회의는 「보고서」 탭에 있습니다.</p></div>`);
    if (!ed) return;
    const svH = async fn => { const o = Object.assign({}, x.h); fn(o); o.u = now(); x.h = o; await saveI(x); };
    [['hD', 'date'], ['hP', 'port'], ['hL', 'lead'], ['hA', 'aud'], ['hR', 'rdate']].forEach(([id, k]) => { const el = $('#' + id, m); el.dataset.old = el.value; el.onchange = () => confirmEdit(el, () => svH(o => o[k] = el.value.trim())); });
    { const el = $('#hT', m); el.onchange = () => svH(o => o.ty = el.value).then(() => keep(x, '0')); }
    { const el = $('#hO', m); el.dataset.old = el.value; el.onchange = () => confirmEdit(el, () => svH(o => { o.fld = Object.assign({}, o.fld, { oth: el.value.trim() }); })); }
    $$('[data-fld]', m).forEach(c => c.onchange = () => svH(o => { o.fld = Object.assign({}, o.fld, { [c.dataset.fld]: c.checked ? 1 : 0 }); }));
    $$('[data-op]', m).forEach(c => c.onchange = () => svH(o => { o.ops = Object.assign({}, o.ops, { [c.dataset.op]: c.checked ? 1 : 0 }); }));
    $$('[data-pa]', m).forEach(b => b.onclick = () => { const p = b.dataset.pa, v = b.dataset.v === '1'; if (isNA(x, p) === v) return; const z = s.per[p];
      askIf(v && z.d, `Part ${p}에 이미 점검한 ${z.d}개 문항이 있습니다. 「해당 없음」으로 하면 진행률과 보고서에서 빠집니다 (점검 내용은 남습니다).\n\n수정하시겠습니까?`, async () => { x.na = Object.assign({}, x.na, { [p]: { v, u: now() } }); await saveI(x); keep(x, '0'); }); });
    mtBind(m, x, 'mo', '0');
    const svA = async () => { const L = $$('[data-atp]', m).map(e => [e.value.trim(), ($(`[data-atn="${e.dataset.atp}"]`, m) || {}).value.trim()]).filter(r => r[0] || r[1]); x.mt = Object.assign({}, x.mt, { att: L, atu: now() }); await saveI(x); };
    $$('[data-atp],[data-atn]', m).forEach(el => { el.dataset.old = el.value; el.onchange = () => confirmEdit(el, svA); });
    const ad = $('#atAdd', m); if (ad) ad.onclick = () => { const i = $$('[data-atp]', m).length; $('#atL', m).insertAdjacentHTML('beforeend', `<div class="row" style="gap:6px;margin-bottom:6px"><input class="i" data-atp="${i}" placeholder="직책 Position" style="flex:1;margin:0"><input class="i" data-atn="${i}" placeholder="성명 Name" style="flex:2;margin:0"></div>`); $$(`[data-atp="${i}"],[data-atn="${i}"]`, m).forEach(el => el.onchange = svA); $(`[data-atp="${i}"]`, m).focus(); }; }

  /* Part 점검 */
  function tabPart(x, p) { const m = $('#pm'), P = IT.find(o => o.id === p), ed = ED(x), lg = LANG(), z = iaSt(x).per[p];
    if (z.na) { m.insertAdjacentHTML('beforeend', `<div class="card" style="text-align:center;padding:26px"><b>Part ${p} ${esc(P.ko)}</b><p class="muted">이번 심사에서 「해당 없음」입니다.</p>${ed ? `<button class="btn" id="paOn">적용으로 바꾸기</button>` : ''}</div>`); const b = $('#paOn', m); if (b) b.onclick = async () => { x.na = Object.assign({}, x.na, { [p]: { v: false, u: now() } }); await saveI(x); keep(x, p); }; return; }
    const row = (o, gi) => { const it = o.it, v = x.a[o.k] || {}, bad = v.r === 'N', main = lg === 'en' ? (it.e || it.k) : (it.k || it.e), other = lg === 'both' ? (it.e && it.k ? it.e : '') : lg === 'en' ? it.k : '', op = S.iaop === o.k;
      const gd = [...(it.gk || []), ...(it.ge || [])].join('\n'), ncx = v.nc && NC[v.nc];
      const yb = (k, c) => `<button class="${c} ${v.r === k ? 'on' : ''}" data-r="${k}" ${ed ? '' : 'disabled'}>${RES[k][0]}</button>`;
      return `${it.s ? `<div class="iasub">${esc(it.s)}</div>` : ''}<div class="iar ${bad ? 'bad' : ''}" data-k="${o.k}"><div class="no">${esc(it.n)}</div><div class="cd">${it.c ? 'ISM ' + esc(it.c).replace(/^ISM\s*/, '') : ''}</div>
        <div class="q">${esc(main)}${other ? `<div class="o">${esc(other)}</div>` : ''}${op ? `${lg === 'ko' && it.e ? `<div class="o">${esc(it.e)}</div>` : ''}${gd ? `<div class="gd"><b>점검 방법</b>\n${esc(gd)}</div>` : ''}` : ''}${gd || (lg === 'ko' && it.e) ? ` <button class="ib0" data-gd="${o.k}">ⓘ ${op ? '접기' : '방법'}</button>` : ''}${PH() && ed && !bad && !String(v.t || '').trim() ? ` <button class="ib0 rco" data-rco="${o.k}">✎ 기록</button>` : ''}</div>
        <div><div class="yn">${yb('Y', 'y')}${yb('N', 'n')}${yb('NA', 'x')}</div>${bad ? `<div class="iachip">${v.ty === 'ob' ? '<span class="mc warn">관찰사항</span>' : ncx ? `<a class="mc err fc" href="#/n/${ncx.id}" title="부적합 보고서 열기">부적합 ${esc((ncx.no || '').replace(/^.*?(IA-)/, '$1'))} ›</a>` : '<span class="mc err">부적합 (보고서 없음)</span>'}${ed ? ` <button class="ib0" data-nty="${o.k}">바꾸기</button>` : ''}</div>` : ''}</div>
        <div class="rc"><textarea class="i ${PH() && !bad && !String(v.t || '').trim() ? 'h0 ' : ''}${bad && !String(v.t || '').trim() ? 'req' : ''}" data-rec="${o.k}" placeholder="${bad ? '검증 기록 (필수)' : '(선택) 검증 기록'}" ${ed ? '' : 'disabled'}>${esc(v.t || '')}</textarea></div></div>`; };
    const gh = (g, gi) => { const ks = ALL.filter(o => o.p === p && o.gi === gi), dn = ks.filter(o => (x.a[o.k] || {}).r).length;
      return `<div class="iah"><div class="iaht"><b>${esc(g.ko || g.en || 'Part ' + p)}</b>${g.ko && g.en ? `<span class="en">${esc(g.en.replace(/^\d+\.\s*/, ''))}</span>` : ''}<span class="mc ${dn === ks.length ? 'ok' : ''}">${dn}/${ks.length}</span></div>${ed ? `<div class="iahb"><button class="btn s" data-gna="${gi}">묶음 전체 N/A</button><button class="btn s" data-gy="${gi}" style="color:var(--ok);border-color:#9ED6B8">✓ 나머지 모두 YES</button></div>` : ''}</div>
        ${p === 'I' && g.en ? `<div class="iawho">면담자 <input class="i" data-who="${gi}" value="${esc((x.who[p + '-' + gi] || {}).t || '')}" placeholder="${PH() ? '직책·성명 (묶음 공통)' : '직책·성명 — 한 번만 적으면 이 묶음 전체에 적용'}" ${ed ? '' : 'disabled'}></div>` : ''}
        ${g.nt ? `<details class="ianote"><summary>📄 확인할 문서·기록 <span class="en">Documents & records to verify</span></summary><div>${esc(g.nt.join('\n').replace(/^Documents & records to be verified by a random sampling \(점검 대상 문서 및 기록 - 무작위 표본 추출\)\s*/i, ''))}</div></details>` : ''}`; };
    m.insertAdjacentHTML('beforeend', `${lockNote(x)}<div class="row iapth" style="gap:8px;margin-bottom:10px;align-items:center"><b style="font-size:17px">Part ${p} ${esc(P.ko)}</b><span class="en">${esc(P.en)}</span><span class="sp"></span><div class="iaseg" id="lgS"><button data-lg="ko" class="${lg === 'ko' ? 'on' : ''}">한글</button><button data-lg="en" class="${lg === 'en' ? 'on' : ''}">EN</button><button data-lg="both" class="${lg === 'both' ? 'on' : ''}">한+EN</button></div></div>
      <div class="card" style="padding:0;overflow:hidden">${P.g.map((g, gi) => gh(g, gi) + ALL.filter(o => o.p === p && o.gi === gi).map(o => row(o, gi)).join('')).join('')}</div>
      ${PID.indexOf(p) < PID.length - 1 ? `<div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn p" id="nxP">다음: Part ${PID[PID.indexOf(p) + 1]} ›</button></div>` : `<div class="row" style="margin-top:12px"><span class="sp"></span><button class="btn p" id="nxP">다음: 보고서 ›</button></div>`}`);
    if (!PH()) { const th = $('.iapth', m), nv = $('nav.tabs'); if (th && nv) { const cs = getComputedStyle(nv); th.style.top = ((cs.position === 'sticky' ? parseFloat(cs.top) || 0 : 0) + nv.offsetHeight) + 'px'; th.classList.add('stk'); } }
    $$('[data-lg]', m).forEach(b => b.onclick = () => { LS.set('sejul_ia_lang', b.dataset.lg); keep(x, p); });
    $('#nxP', m).onclick = () => { const i = PID.indexOf(p); go('#/ia/' + x.id + '/' + (i < PID.length - 1 ? PID[i + 1] : 'R')); window.scrollTo(0, 0); };
    $$('[data-gd]', m).forEach(b => b.onclick = () => { S.iaop = S.iaop === b.dataset.gd ? '' : b.dataset.gd; keep(x, p); });
    if (!ed) return;
    const put = async (k, fn) => { const o = Object.assign({}, x.a[k]); fn(o); o.u = now(); x.a = Object.assign({}, x.a, { [k]: o }); await saveI(x); };
    $$('.iar', m).forEach(r => { const k = r.dataset.k;
      $$('.yn button', r).forEach(b => b.onclick = () => { const v = x.a[k] || {}, nv = b.dataset.r; if (v.r === nv) return;
        const apply = async () => { if (nv === 'N') return noDlg(x, k, p); if (v.r === 'N' && v.nc && NC[v.nc] && live(NC[v.nc])) await ncCancel(v.nc, '내부심사 결과 변경'); await put(k, o => { o.r = nv; if (v.r === 'N') { delete o.ty; delete o.nc; } }); keep(x, p); };
        if (v.r === 'N' && v.nc && NC[v.nc] && live(NC[v.nc])) return ask(`연결된 부적합 보고서 ${NC[v.nc].no}가 취소됩니다.\n\n수정하시겠습니까?`, apply, '수정', true);
        apply(); });
      const ta = $('[data-rec]', r); ta.dataset.old = ta.value; ta.onchange = () => confirmEdit(ta, async () => { await put(k, o => o.t = ta.value.trim()); const v = x.a[k]; if (v.r === 'N' && v.nc && NC[v.nc]) await ncDesc(x, k); ta.classList.toggle('req', v.r === 'N' && !ta.value.trim()); }); });
    $$('[data-rco]', m).forEach(b => b.onclick = () => { const t = $(`[data-rec="${b.dataset.rco}"]`, m); t.classList.remove('h0'); t.parentElement.style.display = 'block'; b.remove(); t.focus(); });
    $$('[data-nty]', m).forEach(b => b.onclick = () => noDlg(x, b.dataset.nty, p, true));
    $$('[data-who]', m).forEach(el => { el.dataset.old = el.value; el.onchange = () => confirmEdit(el, async () => { x.who = Object.assign({}, x.who, { [p + '-' + el.dataset.who]: { t: el.value.trim(), u: now() } }); await saveI(x); }); });
    $$('[data-gy]', m).forEach(b => b.onclick = () => { const gi = +b.dataset.gy, ks = ALL.filter(o => o.p === p && o.gi === gi && !(x.a[o.k] || {}).r); if (!ks.length) return toast('남은 문항이 없습니다');
      ask(`이 묶음에서 아직 고르지 않은 ${ks.length}개 문항을 모두 YES로 표시합니다.`, async () => { const t = now(), A = Object.assign({}, x.a); ks.forEach(o => A[o.k] = Object.assign({}, A[o.k], { r: 'Y', u: t })); x.a = A; await saveI(x); keep(x, p); }, 'YES로 표시'); });
    $$('[data-gna]', m).forEach(b => b.onclick = () => { const gi = +b.dataset.gna, ks = ALL.filter(o => o.p === p && o.gi === gi), hasN = ks.some(o => (x.a[o.k] || {}).r === 'N'); if (hasN) return toast('NO 문항이 있는 묶음은 한꺼번에 바꿀 수 없습니다');
      const filled = ks.filter(o => (x.a[o.k] || {}).r && (x.a[o.k] || {}).r !== 'NA').length;
      ask(`이 묶음 ${ks.length}개 문항을 모두 N/A(해당 없음)로 표시합니다.${filled ? `\n이미 고른 ${filled}개도 바뀝니다 — 수정하시겠습니까?` : ''}`, async () => { const t = now(), A = Object.assign({}, x.a); ks.forEach(o => A[o.k] = Object.assign({}, A[o.k], { r: 'NA', u: t })); x.a = A; await saveI(x); keep(x, p); }, 'N/A로 표시'); }); }

  /* NO 선택: 검증 기록 + 부적합 / 관찰사항 */
  function noDlg(x, k, p, change) { const o = BYK[k], v = x.a[k] || {};
    modal(`<h3>「NO」 — 어떻게 기록할까요? <button class="x" data-x>✕</button></h3><div class="muted" style="font-size:13px">Part ${p} · ${esc(o.it.n)}${o.it.c ? ' · ISM ' + esc(o.it.c).replace(/^ISM\s*/, '') : ''} — ${esc(o.it.k || o.it.e)}</div>
      <label class="f">검증 기록 <span class="en">Verification record</span> <span class="rq">*</span></label><textarea class="i" id="nT" rows="3" placeholder="확인한 문서·기록·설비·면담자와 무엇이 맞지 않았는지">${esc(v.t || '')}</textarea>
      <div class="iachk" style="margin-top:10px"><label><input type="radio" name="nty" value="nc" ${v.ty !== 'ob' ? 'checked' : ''}> <b>부적합 보고서 작성</b> <span class="en">Non-conformity — IA 번호</span></label><label><input type="radio" name="nty" value="ob" ${v.ty === 'ob' ? 'checked' : ''}> <b>관찰사항으로 기록</b> <span class="en">Observation (SYS-03P-03F)</span></label></div>
      <div class="row" style="margin-top:14px"><button class="btn sp" data-x>취소</button><button class="btn p sp" id="nOk">${change ? '바꾸기' : '저장'}</button></div>`, (m, close) => {
      $('#nOk', m).onclick = async () => { const t = $('#nT', m).value.trim(), ty = ($('[name=nty]:checked', m) || {}).value || 'nc'; if (!t) return toast('검증 기록을 적어 주세요');
        const go2 = async () => { const a = Object.assign({}, x.a[k], { r: 'N', t, ty, u: now() });
          if (ty === 'ob' && a.nc && NC[a.nc] && live(NC[a.nc])) { await ncCancel(a.nc, '관찰사항으로 변경'); delete a.nc; }
          x.a = Object.assign({}, x.a, { [k]: a }); await saveI(x);
          if (ty === 'nc') { if (!(a.nc && NC[a.nc] && live(NC[a.nc]))) { const nc = await ncMake(x, k); x.a = Object.assign({}, x.a, { [k]: Object.assign({}, x.a[k], { nc: nc.id, u: now() }) }); await saveI(x); toast('부적합 보고서를 만들었습니다 — ' + nc.no, 3500); } else await ncDesc(x, k); }
          pushNow(); close(); keep(x, p); };
        if (change && v.ty === 'nc' && ty === 'ob' && v.nc && NC[v.nc] && live(NC[v.nc])) return ask(`부적합 보고서 ${NC[v.nc].no}가 취소되고 관찰사항으로 바뀝니다.\n\n수정하시겠습니까?`, go2, '수정', true);
        go2(); }; }); }
  const ncDescOf = (x, k) => { const o = BYK[k], v = x.a[k] || {}; return `${o.it.k || ''}${o.it.e ? '\n' + o.it.e : ''}\n\n${v.t || ''}`.trim(); };
  const ncRefOf = k => { const o = BYK[k]; return `${o.it.c ? 'ISM Code ' + String(o.it.c).replace(/^ISM\s*/, '') + ' / ' : ''}SYS-03P-07F Part ${o.p} ${o.it.n}`; };
  async function ncMake(x, k) { const t = now(), d = x.h.date || ymd();
    const nc = normN({ id: uid('NCM'), kind: 'nc', ct: t, cdev: DEV, nt: t, no: ncNext(x.h.ship, d.slice(0, 4), 'IA'), ref: { ia: x.id, ik: k },
      h: { ship: x.h.ship, date: d, rdate: d, src: 'int', by: x.h.lead || myName() || '', desc: ncDescOf(x, k), refs: '', refs2: ncRefOf(k), u: t }, s: {}, lu: t });
    await saveN(nc); try { ncRegPut(); } catch (e) { } return nc; }
  async function ncDesc(x, k) { const v = x.a[k] || {}, nc = v.nc && NC[v.nc]; if (!nc || nc.s.rep) return; const d = ncDescOf(x, k); if (nc.h.desc === d) return; nc.h = Object.assign({}, nc.h, { desc: d, u: now() }); await saveN(nc); }
  async function ncCancel(id, why) { const nc = NC[id]; if (!nc) return; nc.del = { v: true, u: now(), why }; await saveN(nc); try { ncRegPut(); } catch (e) { } }

  /* 보고서: 결과 · 종합 의견 · 서명 */
  function tabRep(x) { const m = $('#pm'), s = iaSt(x), ed = ED(x), F = findings(x), chs = chSum(x), dis = ed ? '' : 'disabled', mc = x.mt.c || {};
    const sg = (k, ko, en) => { const g = x.sg[k]; return `<div class="card" style="flex:1;min-width:240px;margin:0"><div class="muted" style="font-size:13px">${ko} <span class="en">${en}</span></div>${sig(g) ? `<img src="${g.img}" style="max-height:70px;display:block;margin:6px 0"><b>${esc(g.name || '')}</b> <span class="muted" style="font-size:12px">${g.at ? dot(ymd(g.at)) : ''}</span>${!CEO() && !RO() && isOffice() && (k === 'mas' || !sig(x.sg.mas)) ? ` <button class="btn s" data-sgx="${k}">서명 취소</button>` : ''}` : !CEO() && !RO() && isOffice() ? `<button class="btn p" data-sg="${k}" style="margin-top:8px">✍ 서명</button>` : '<div class="muted">—</div>'}</div>`; };
    m.insertAdjacentHTML('beforeend', `${lockNote(x)}
      <div class="card"><h3 style="margin-top:0">심사 결과 <span class="en">Conclusion</span></h3>
        <div class="row" style="gap:8px;flex-wrap:wrap"><span class="mc ${s.d >= s.n ? 'ok' : 'warn'}" style="font-size:14px">점검 ${s.d}/${s.n}</span><span class="mc ${s.nc ? 'err' : ''}" style="font-size:14px">부적합 ${s.nc}건</span><span class="mc ${s.ob ? 'warn' : ''}" style="font-size:14px">관찰사항 ${s.ob}건</span></div>
        ${s.d < s.n ? `<p class="muted" style="font-size:13px">아직 고르지 않은 문항이 ${s.n - s.d}개 있습니다.</p>` : ''}
        ${F.length ? `<table class="tbl" style="width:100%;margin-top:10px;border-collapse:collapse;font-size:13.5px"><tr style="background:#F7F9FC"><th style="text-align:left;padding:6px">구분</th><th style="text-align:left;padding:6px">번호</th><th style="text-align:left;padding:6px">지적 사항</th><th style="text-align:left;padding:6px">관련 조항</th></tr>${F.map(f => `<tr style="border-top:1px solid var(--line)"><td style="padding:6px">${f.ty === 'ob' ? '<span class="mc warn">관찰</span>' : '<span class="mc err">부적합</span>'}</td><td style="padding:6px;white-space:nowrap">${f.nc ? `<a href="#/n/${f.nc.id}">${esc(f.nc.no)}</a>` : '—'}</td><td style="padding:6px">${esc(f.sum)}</td><td style="padding:6px;white-space:nowrap">${esc(f.ref)}</td></tr>`).join('')}</table>` : '<p class="muted">지적 사항이 없습니다.</p>'}
        <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">ISM 장별 요약 <span class="en">Summary by ISM chapter</span></summary><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;margin-top:8px">${CH.map((c, i) => `<div class="mc" style="white-space:normal;padding:6px 8px">제${i + 1}장 ${esc(c[0])} — 부적합 ${chs[i + 1].nc} · 관찰 ${chs[i + 1].ob}</div>`).join('')}</div></details></div>
      <div class="card"><div class="row iamh" style="gap:8px;align-items:flex-end"><h3 style="margin:0;flex:1">감사 후 회의 <span class="en">Closing meeting</span> <span class="mc ${s.N ? 'err' : ''}">부적합 ${s.nc} · 관찰 ${s.ob}</span>${ed ? ` <button class="ib0" data-mall="mc" style="margin-left:6px">✓ 모두 표시</button>` : ''}</h3><label class="f" style="margin:0">시간 Time</label><input class="i" type="time" id="mcT" value="${esc(mc.t || '')}" style="width:130px;margin:0" ${dis}></div>
        ${mtChk('mc', CLOSE, mc, dis)}<input class="i" id="mcX" value="${esc(mc.x || '')}" placeholder="기타 Others" ${dis}>
        <p class="muted" style="font-size:12.5px;margin:8px 0 0">참석자는 「개요」 탭에서 적습니다.</p></div>
      <div class="card"><h3 style="margin-top:0">종합 의견 <span class="en">Total summary</span></h3><textarea class="i" id="rpS" rows="6" placeholder="감사 결과 전반에 대한 의견" ${ed ? '' : 'disabled'}>${esc((x.rp || {}).sum || '')}</textarea></div>
      <div class="card"><h3 style="margin-top:0">서명 <span class="en">Signatures</span></h3><div class="row iasig" style="gap:10px;flex-wrap:wrap;align-items:stretch">${sg('lead', '선임감사자', 'Lead auditor')}${sg('mas', '선장', 'Master')}</div>
        <p class="muted" style="font-size:12.5px;margin-bottom:0">선임감사자가 서명하면 점검 내용이 잠깁니다. 선장 서명은 선임감사자 서명 뒤에 받습니다.</p></div>
`);
    if (ed) mtBind(m, x, 'mc', 'R');
    const ta = $('#rpS', m); if (ta && ed) { ta.dataset.old = ta.value; ta.onchange = () => confirmEdit(ta, async () => { x.rp = { sum: ta.value.trim(), u: now() }; await saveI(x); }); }
    $$('[data-sg]', m).forEach(b => b.onclick = () => { const k = b.dataset.sg;
      if (k === 'mas' && !sig(x.sg.lead)) return toast('선임감사자 서명을 먼저 받으세요');
      if (k === 'lead' && s.d < s.n) return ask(`아직 고르지 않은 문항이 ${s.n - s.d}개 있습니다. 그래도 서명할까요?`, () => doSign(x, k), '서명');
      if (k === 'lead' && F.some(f => f.ty !== 'ob' && !f.nc)) return toast('부적합 보고서가 없는 NO 문항이 있습니다');
      doSign(x, k); });
    $$('[data-sgx]', m).forEach(b => b.onclick = () => ask('서명을 취소할까요?', async () => { x.sg = Object.assign({}, x.sg, { [b.dataset.sgx]: { cleared: true, u: now() } }); await saveI(x); pushNow(); keep(x, 'R'); }, '서명 취소', true)); }
  function doSign(x, k) { const nm = k === 'lead' ? (x.h.lead || myName() || '') : '';
    signPad(k === 'lead' ? '선임감사자 서명' : '선장 서명', nm, async g => { x.sg = Object.assign({}, x.sg, { [k]: Object.assign({}, g, { uid: MYUID(), u: now() }) }); await saveI(x); pushNow(); toast('서명했습니다'); keep(x, 'R'); }, k === 'lead' ? '선임감사자' : ''); }
  function findings(x) { const L = []; ALL.forEach(o => { if (isNA(x, o.p)) return; const v = x.a[o.k] || {}; if (v.r !== 'N') return; const nc = v.nc && NC[v.nc] && live(NC[v.nc]) ? NC[v.nc] : null;
      L.push({ k: o.k, o, ty: v.ty === 'ob' ? 'ob' : 'nc', nc, t: v.t || '', sum: `${o.it.k || o.it.e}${v.t ? ' — ' + v.t : ''}`, ref: `${o.it.c ? 'ISM ' + String(o.it.c).replace(/^ISM\s*/, '') + ' · ' : ''}${o.p} ${o.it.n}`, ch: chOf(o.it.c) }); }); return L; }
  function chSum(x) { const C = {}; for (let i = 1; i <= 13; i++) C[i] = { nc: 0, ob: 0 }; findings(x).forEach(f => { if (f.ch) C[f.ch][f.ty === 'ob' ? 'ob' : 'nc']++; }); return C; }
  SJIA.findings = findings;

  /* ---------- 출력: 01F 감사보고서 · 02F 회의록 · 07F 점검표 · 03F 관찰사항 · 부적합 보고서 ---------- */
  const PCSS = `<style>
    .iadoc{font-family:Arial,'맑은 고딕','Malgun Gothic',sans-serif;color:#000;background:#fff;font-size:11pt}
    .iadoc .pg{padding:13mm 15mm 8mm;box-sizing:border-box;position:relative}
    .iadoc h1{text-align:center;font-size:16pt;margin:0}.iadoc h1+.e1{text-align:center;font-size:13pt;font-weight:700;margin:0 0 5mm}
    .iadoc table{width:100%;border-collapse:collapse;margin:0 0 3mm}.iadoc td,.iadoc th{border:.75pt solid #000;padding:1.2mm 2mm;vertical-align:middle;font-size:10pt;text-align:left}.iadoc.cl th{white-space:nowrap}
    .iadoc th,.iadoc td.lb{background:#F2F2F2;font-weight:700}.iadoc .en{display:block;font-style:italic;font-weight:400}.iadoc th .en,.iadoc td.lb .en{font-weight:400}
    .iadoc .h2{font-weight:700;margin:4mm 0 1.5mm}.iadoc .h2 .en{display:block}
    .iadoc .ck{font-family:'맑은 고딕','Malgun Gothic',sans-serif}.iadoc .nt{font-size:10pt;margin:1mm 0}.iadoc .nt i{display:block}
    .iadoc .sg td{height:18mm}.iadoc .sg img{max-height:15mm;max-width:45mm;display:block}
    .iadoc.cl{font-size:9pt}.iadoc.cl td,.iadoc.cl th{font-size:8.6pt;padding:1mm 1.4mm;vertical-align:top}.iadoc.cl th{text-align:center;vertical-align:middle;background:#D9E2F3}
    .iadoc.cl td.c{text-align:center}.iadoc.cl tr.g td{background:#EDEDED;font-weight:700;font-size:9.5pt}.iadoc.cl tr.s td{background:#F7F7F7;font-style:italic;font-weight:700}
    .iadoc.cl .gd{font-size:8pt;color:#222;white-space:pre-wrap}.iadoc.cl tr{break-inside:avoid}.iadoc.cl thead{display:table-header-group}
    .iadoc .ft{display:flex;justify-content:space-between;border-top:.75pt solid #000;margin-top:6mm;padding-top:1mm;font:italic 700 11pt Arial,sans-serif}
    @media screen{.iadoc .pg{background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.15);margin:0 auto 14px}.iadoc.po .pg{width:210mm;min-height:297mm}.iadoc.cl .pg{width:297mm;min-height:210mm}}
    @page iap{size:A4 portrait;margin:0 0 12mm 0;@bottom-left{content:'2026.12.09';font:italic 700 11pt Arial,sans-serif;vertical-align:top;padding-top:1mm;border-top:.75pt solid #000;margin-left:15mm;width:60mm}@bottom-right{content:'SEJUL SHIP MANAGEMENT CO., LTD.';font:italic 700 11pt Arial,sans-serif;vertical-align:top;padding-top:1mm;border-top:.75pt solid #000;margin-right:15mm;text-align:right}}
    @page ial{size:A4 landscape;margin:0 0 11mm 0;@bottom-left{content:'2026.12.09';font:italic 700 11pt Arial,sans-serif;vertical-align:top;padding-top:1mm;border-top:.75pt solid #000;margin-left:10mm;width:60mm}@bottom-right{content:'SEJUL SHIP MANAGEMENT CO., LTD.';font:italic 700 11pt Arial,sans-serif;vertical-align:top;padding-top:1mm;border-top:.75pt solid #000;margin-right:10mm;text-align:right}}
    @media print{.iadoc .ft{display:none}.iadoc.po{page:iap}.iadoc.cl{page:ial}.iadoc .pg{break-after:auto!important;min-height:0!important;width:auto!important;height:auto!important;margin:0!important;box-shadow:none!important;border:0!important}.iadoc .pg~.pg{break-before:page}.pv>.iadoc~.doc,.pv>.doc~.iadoc{break-before:page}.iadoc.cl .pg{padding:9mm 10mm 4mm}.pv>.iadoc:last-child>.pg:last-child{break-after:avoid!important;padding-bottom:0!important;margin-bottom:0!important}.pv>.iadoc:last-child>.pg:last-child>:last-child,.pv>.iadoc:last-child>.pg:last-child>:last-child>:last-child{margin-bottom:0!important}html:has(.pv>.iadoc.cl:last-child),html:has(.pv>.iadoc.cl:last-child) body,html:has(.pv>.iadoc.cl:last-child) #print,.pv:has(>.iadoc.cl:last-child){page:ial}}
  </style>`;
  const ck = v => `<span class="ck">${v ? '☑' : '☐'}</span>`;
  const KE = (ko, en) => `${ko}${en ? `<span class="en">${en}</span>` : ''}`;
  const ft = () => `<div class="ft"><span>2026.12.09</span><span>SEJUL SHIP MANAGEMENT CO., LTD.</span></div>`;
  const sgImg = g => sig(g) ? `<img src="${g.img}" alt="">${esc(g.name || '')}` : '';
  function doc01(x) { const s = iaSt(x), F = findings(x), C = chSum(x), h = x.h, f = h.fld || {};
    const rows = F.length ? F.map((z, i) => `<tr><td style="text-align:center">${i + 1}</td><td>${z.nc ? esc(z.nc.no) : z.ty === 'ob' ? 'OBS-' + (F.filter(q => q.ty === 'ob').indexOf(z) + 1) : ''}</td><td>${ck(z.ty === 'nc')} NC ${ck(z.ty === 'ob')} OBS</td><td>${esc(z.sum)}</td><td>${esc(z.ref)}</td></tr>`).join('') : [1, 2, 3].map(i => `<tr><td style="text-align:center">${i}</td><td></td><td>${ck(0)} NC ${ck(0)} OBS</td><td></td><td></td></tr>`).join('');
    return `<div class="doc iadoc po"><div class="pg"><h1>감사 보고서</h1><div class="e1">AUDIT REPORT</div>
      <table><tr><td class="lb">${KE('피감사 부서/선박', 'Department / Ship')}</td><td>${esc(h.ship)}</td><td class="lb">${KE('감사 종류', 'Type of Audit')}</td><td>${ck(h.ty !== 'S')} 정기 Periodical<br>${ck(h.ty === 'S')} 특별 Special</td></tr>
        <tr><td class="lb">${KE('감사 일자', 'Date of Audit')}</td><td>${dot(h.date)}</td><td class="lb">${KE('감사 장소', 'Place of Audit')}</td><td>${esc(h.port || '')}</td></tr>
        <tr><td class="lb">${KE('선임감사자', 'Lead Auditor')}</td><td>${esc(h.lead || '')}</td><td class="lb">${KE('감사자', 'Auditor')}</td><td>${esc(h.aud || '')}</td></tr>
        <tr><td class="lb">${KE('선장/부서장 검토일', "Master's / Head's Review Date")}</td><td>${h.rdate ? dot(h.rdate) : ''}</td><td class="lb">${KE('심사 분야', 'Field of Audit')}</td><td>${ck(f.ism)} ISM Code ${ck(f.mlc)} MLC 2006<br>${ck(f.oth)} 기타 Others (${esc(f.oth || '        ')})</td></tr></table>
      <div class="h2">1. 심사 결과<span class="en">1. Conclusion</span></div>
      <table><tr><td class="lb" style="width:25%">${KE('부적합', 'Non-conformity')}</td><td style="text-align:right">${s.nc} 건 / items</td><td class="lb" style="width:25%">${KE('관찰사항', 'Observation')}</td><td style="text-align:right">${s.ob} 건 / items</td></tr></table>
      <table><tr><th style="width:6%">No.</th><th style="width:21%">${KE('번호', 'Ref. No.')}</th><th style="width:16%">${KE('구분', 'Type')}</th><th>${KE('지적 사항 요약', 'Summary of Finding')}</th><th style="width:15%">${KE('관련 조항', 'ISM / Item')}</th></tr>${rows}</table>
      <div class="nt">※ 부적합은 부적합 시정조치 보고서(SYS-02P-01F, IA 번호)로, 관찰사항은 관찰사항 보고서(SYS-03P-03F)로 작성한다.<i>Non-conformities are reported in SYS-02P-01F (IA No.) and observations in SYS-03P-03F.</i></div>
      <div class="h2">2. 종합 의견<span class="en">2. Total Summary</span></div><table><tr><td style="height:22mm;vertical-align:top;white-space:pre-wrap">${esc((x.rp || {}).sum || '')}</td></tr></table>
      <div class="h2">붙임<span class="en">Annex</span></div><div style="font-size:10.5pt;line-height:1.5">1. 감사전후 회의록 Opening and Closing Meeting Record (SYS-03P-02F)<br>2. 선박 내부심사 점검표 Ship Internal Audit Checklist (SYS-03P-07F)<br>3. 부적합 시정조치 보고서 Non-Conformity Corrective Action Report (SYS-02P-01F)<br>4. 관찰사항 보고서 Observation Report (SYS-03P-03F)<br>5. 훈련 관련 자료 Drill documents / photos</div>
      <table class="sg" style="margin-top:4mm"><tr><td class="lb" style="width:20%">${KE('선임감사자', 'Lead Auditor (Name / Sign)')}</td><td>${sgImg(x.sg.lead)}</td><td class="lb" style="width:20%">${KE('선장/부서장', 'Master / Head of Dept. (Name / Sign)')}</td><td>${sgImg(x.sg.mas)}</td></tr></table>${ft()}</div>
      <div class="pg"><h1 style="font-size:14pt">감사결과 요약</h1><div class="e1" style="font-size:12pt">Summary of Audit Result (ISM Code)</div>
      <table><tr><th style="width:14%;text-align:center">${KE('장', 'Chapter')}</th><th style="text-align:center">${KE('감사 항목', 'Audit Items')}</th><th style="width:14%;text-align:center">${KE('부적합', 'NC')}</th><th style="width:14%;text-align:center">${KE('관찰사항', 'OBS')}</th></tr>
        ${CH.map((c, i) => `<tr><td style="text-align:center"><b>제${i + 1}장</b><span class="en">Ch. ${i + 1}</span></td><td><b>${c[0]}</b><span class="en">${c[1]}</span></td><td style="text-align:center">${C[i + 1].nc}</td><td style="text-align:center">${C[i + 1].ob}</td></tr>`).join('')}
        <tr><td colspan="2" class="lb" style="text-align:center">${KE('합계', 'Total')}</td><td style="text-align:center">${s.nc}</td><td style="text-align:center">${s.ob}</td></tr></table>
      <div class="nt">※ 장별로 지적 건수를 적고, 지적이 없는 장은 "0", 해당 없는 장은 "–"로 표시한다.<i>Enter the number of findings per chapter; "0" if none, "–" if not applicable.</i></div>${ft()}</div></div>`; }
  function doc02(x) { const h = x.h, att = (x.mt.att || []).filter(r => r[0] || r[1]), mo = x.mt.o || {}, mc = x.mt.c || {}, s = iaSt(x); const A = att.length ? att : [['', ''], ['', ''], ['', ''], ['', '']]; const rows = []; for (let i = 0; i < Math.max(4, Math.ceil(A.length / 2)); i++) rows.push([A[i * 2] || ['', ''], A[i * 2 + 1] || ['', '']]);
    const box = (ko, en, L, o, extra) => `<tr><td class="lb" style="width:24%;vertical-align:top">${KE(ko, en)}<br><br><span style="font-weight:400">시간 Time: ${esc(o.t || '')}</span></td><td style="vertical-align:top">${L.map(([k, e], i) => `<div>${ck(o.c && o.c[i])} <b>${k}</b>${extra && i === 1 ? ` — 부적합 (${s.nc})건 / 관찰사항 (${s.ob})건` : ''} <i>${e}</i></div>`).join('')}<div style="margin-top:1mm"><b>기타 Others:</b> ${esc(o.x || '')}</div></td></tr>`;
    return `<div class="doc iadoc po"><div class="pg"><h1>감사전후 회의록</h1><div class="e1">OPENING AND CLOSING MEETING RECORD</div>
      <table><tr><td class="lb">${KE('피감사 부서/선박', 'Department / Ship')}</td><td>${esc(h.ship)}</td><td class="lb">${KE('감사 일자', 'Date of Audit')}</td><td>${dot(h.date)}</td></tr><tr><td class="lb">${KE('감사 장소', 'Place of Audit')}</td><td colspan="3">${esc(h.port || '')}</td></tr></table>
      <div class="h2">참석자<span class="en">Attendees</span></div>
      <table><tr><th>${KE('직책', 'Position')}</th><th>${KE('성명', 'Name')}</th><th>${KE('직책', 'Position')}</th><th>${KE('성명', 'Name')}</th></tr>${rows.map(([a, b]) => `<tr><td style="height:7mm">${esc(a[0])}</td><td>${esc(a[1])}</td><td>${esc(b[0])}</td><td>${esc(b[1])}</td></tr>`).join('')}</table>
      <div class="h2">회의 내용 (해당 ☐에 ✔ 표시)<span class="en">Contents of Meeting (tick the box)</span></div>
      <table>${box('감사 전 회의', 'Opening Meeting', OPEN, mo)}</table><table>${box('감사 후 회의', 'Closing Meeting', CLOSE, mc, 1)}</table>
      <table class="sg" style="margin-top:4mm"><tr><td class="lb" style="width:20%">${KE('선장/부서장', 'Master / Head of Dept. (Name / Sign)')}</td><td>${sgImg(x.sg.mas)}</td><td class="lb" style="width:20%">${KE('선임감사자', 'Lead Auditor (Name / Sign)')}</td><td>${sgImg(x.sg.lead)}</td></tr></table>${ft()}</div></div>`; }
  function doc03(x) { const h = x.h, O = findings(x).filter(f => f.ty === 'ob'); if (!O.length) return '';
    return `<div class="doc iadoc po"><div class="pg"><h1>관찰사항 보고서</h1><div class="e1">OBSERVATION REPORT</div>
      <table><tr><td class="lb">${KE('피감사 부서/선박', 'Department / Ship')}</td><td>${esc(h.ship)}</td><td class="lb">${KE('감사 일자', 'Date of Audit')}</td><td>${dot(h.date)}</td></tr><tr><td class="lb">${KE('발행 일자', 'Date of Issue')}</td><td>${dot(h.date)}</td><td class="lb">${KE('선임감사자', 'Lead Auditor')}</td><td>${esc(h.lead || '')}</td></tr></table>
      <table><tr><th style="width:7%">No.</th><th>${KE('관찰사항', 'Observation')}</th><th style="width:20%">${KE('관련 조항', 'ISM / Item')}</th><th style="width:20%">${KE('권고 사항', 'Recommendation')}</th></tr>${O.map((f, i) => `<tr><td style="text-align:center">${i + 1}</td><td><b>${esc(f.o.it.k || f.o.it.e)}</b><br>${esc(f.t)}</td><td>${esc(f.ref)}</td><td></td></tr>`).join('')}</table>
      <div class="nt">※ 관찰사항: 안전관리체제의 요건에는 위배되지 않으나 운용에 장애가 예상되거나, 개선하면 업무 효율을 높일 수 있는 사항.<i>Observation: a condition that does not breach the SMS requirements but could hinder operation, or whose improvement would increase work efficiency.</i></div>
      <table class="sg" style="margin-top:4mm"><tr><td class="lb" style="width:20%">${KE('감사자', 'Auditor (Name / Sign)')}</td><td>${sgImg(x.sg.lead)}</td><td class="lb" style="width:20%">${KE('선장/부서장 확인', 'Master / Head of Dept. (Name / Sign)')}</td><td>${sgImg(x.sg.mas)}</td></tr></table>${ft()}</div></div>`; }
  function doc07(x) { const h = x.h, s = iaSt(x), ops = h.ops || {};
    const head = `<thead><tr><th style="width:4.6%">No.</th><th style="width:9%">${KE('Code / Ref.', '조항')}</th><th>${KE('Check Items', '점검 항목')}</th><th style="width:4.6%">YES</th><th style="width:4.6%">NO</th><th style="width:4.6%">N/A</th><th style="width:30%">${KE('Verification Record', '검증 기록')}</th></tr></thead>`;
    const parts = IT.filter(p => !isNA(x, p.id)).map(p => `<div class="pg"><div style="font-weight:700;font-size:12pt;margin-bottom:2mm">Part ${p.id} ${esc(p.en)} ${esc(p.ko)}</div><table>${head}<tbody>${p.g.map((g, gi) => `${g.en || g.ko ? `<tr class="g"><td colspan="7">${esc(g.en)} ${esc(g.ko)}${p.id === 'I' && (x.who[p.id + '-' + gi] || {}).t ? ` — 면담자 Interviewees: ${esc(x.who[p.id + '-' + gi].t)}` : ''}</td></tr>` : ''}${g.i.map(it => { const v = x.a[p.id + '-' + it.n] || {}; return `${it.s ? `<tr class="s"><td colspan="7">${esc(it.s)}</td></tr>` : ''}<tr><td class="c">${esc(it.n)}</td><td class="c">${esc(it.c || '')}</td><td>${esc(it.e || '')}${it.k ? `<br>${esc(it.k)}` : ''}</td><td class="c">${ck(v.r === 'Y')}</td><td class="c">${ck(v.r === 'N')}</td><td class="c">${ck(v.r === 'NA')}</td><td>${esc(v.t || '')}${v.r === 'N' ? `<br><b>${v.ty === 'ob' ? 'OBS' : v.nc && NC[v.nc] ? esc(NC[v.nc].no) : 'NC'}</b>` : ''}</td></tr>`; }).join('')}`).join('')}</tbody></table>${ft()}</div>`).join('');
    const cover = `<div class="pg"><h1>ISM Shipboard Internal Audit Checklist</h1><div class="e1">선박 내부심사 점검표</div>
      <table><tr><td class="lb">${KE('Name of Ship', '선명')}</td><td>${esc(h.ship)}</td><td class="lb">${KE('Type of Audit', '심사 종류')}</td><td>${ck(h.ty !== 'S')} Periodical 정기 ${ck(h.ty === 'S')} Special 특별</td></tr>
        <tr><td class="lb">${KE('Name of Company', '사업장')}</td><td>SEJUL SHIP MANAGEMENT CO., LTD.</td><td class="lb">${KE('Place / Port', '심사 장소')}</td><td>${esc(h.port || '')}</td></tr>
        <tr><td class="lb">${KE('Operations during audit', '심사 중 선박 작업')}</td><td colspan="3">${OPS.map(([k, t]) => `${ck(ops[k])} ${t}`).join(' ')}</td></tr>
        <tr><td class="lb">${KE('Audited by', '심사원')}</td><td>${esc([h.lead, h.aud].filter(Boolean).join(', '))}</td><td class="lb">${KE('Date of Audit', '심사일')}</td><td>${dot(h.date)}</td></tr></table>
      <table><tr><th>Part</th><th>${KE('Contents', '내용')}</th><th>${KE('Items', '문항')}</th><th>${KE('Applied', '적용')}</th><th>YES / NO / N/A</th></tr>${IT.map(p => { const z = s.per[p.id], c = { Y: 0, N: 0, NA: 0 }; ALL.filter(o => o.p === p.id).forEach(o => { const r = (x.a[o.k] || {}).r; if (r) c[r]++; }); return `<tr><td class="c"><b>${p.id}</b></td><td>${esc(p.en)} ${esc(p.ko)}</td><td class="c">${ALL.filter(o => o.p === p.id).length}</td><td class="c">${ck(!z.na)} Applied 적용 ${ck(z.na)} N/A 해당 없음</td><td class="c">${z.na ? '—' : `${c.Y} / ${c.N} / ${c.NA}`}</td></tr>`; }).join('')}</table>
      <div class="nt">YES: Satisfactory — 점검 결과 만족 / NO: Unsatisfactory — 점검 결과 불만족 / N/A: Not applicable — 해당되지 않음</div>
      <table class="sg" style="margin-top:4mm"><tr><td class="lb" style="width:15%">${KE('Audited by (Name / Sign)', '심사원 (성명 / 서명)')}</td><td>${sgImg(x.sg.lead)}</td><td class="lb" style="width:15%">${KE('Master (Name / Sign)', '선장 (성명 / 서명)')}</td><td>${sgImg(x.sg.mas)}</td></tr></table>${ft()}</div>`;
    return `<div class="doc iadoc cl">${cover}${parts}</div>`; }
  function viewIaPrint(x) { const back = '#/ia/' + x.id + '/R', F = findings(x).filter(f => f.nc); document.title = `${x.h.ship}_내부심사_${(x.h.date || '').replace(/-/g, '')}`.replace(/\s+/g, '_');
    const P = $('#print'); let ncs = ''; try { ncs = F.map(f => [docNC(f.nc), f.nc.e && f.nc.e.on ? docNE(f.nc) : ''].join('')).join(''); } catch (e) { console.warn('ia nc doc', e); }
    P.innerHTML = `<div class="pvbar"><a class="btn s" href="${back}" id="ipBk">‹ 돌아가기</a><span class="muted" style="font-size:13px">감사보고서 · 회의록 · 점검표${findings(x).some(f => f.ty === 'ob') ? ' · 관찰사항' : ''}${F.length ? ` · 부적합 ${F.length}건` : ''}</span><span class="sp"></span><button class="btn s p" id="prB">🖨 인쇄 · PDF 저장</button></div>${PCSS}<div class="pv pall" id="pvw">${doc01(x)}${doc02(x)}${doc07(x)}${doc03(x)}${ncs}</div>`;
    $('#app').style.display = 'none'; P.style.display = 'block'; window.scrollTo(0, 0);
    const fit = () => { const pv = $('#pvw'); if (!pv) return; const w = P.clientWidth; [...pv.querySelectorAll(':scope > .doc')].forEach(d => { const dw = d.classList.contains('cl') ? 1123 : 794; d.style.width = dw + 'px'; const k = Math.min(1, (w - 16) / dw); d.style.transformOrigin = '0 0'; d.style.transform = k < 1 ? `scale(${k})` : ''; d.style.marginLeft = Math.max(0, (w - dw * k) / 2) + 'px'; d.style.marginBottom = k < 1 ? (-(1 - k) * d.offsetHeight) + 'px' : ''; }); };
    fit(); addEventListener('resize', fit); try { fillThumbs($('#pvw')); } catch (e) { }
    $('#prB').onclick = () => printT();
    $('#ipBk').onclick = ev => { ev.preventDefault(); P.style.display = 'none'; P.innerHTML = ''; $('#app').style.display = ''; go(back); }; }
  SJIA.print = viewIaPrint;
  /* 삭제 (작성 취소) — 서명 전, 사무실 */
  SJIA.del = x => { if (sig(x.sg.lead)) return toast('서명된 내부심사는 지울 수 없습니다'); const ncs = findings(x).filter(f => f.nc); ask(`${x.h.ship} ${dot(x.h.date)} 내부심사를 삭제합니다.${ncs.length ? `\n연결된 부적합 보고서 ${ncs.length}건도 취소됩니다.` : ''}`, async () => { for (const f of ncs) await ncCancel(f.nc.id, '내부심사 삭제'); x.del = { v: true, u: now() }; await saveI(x); pushNow(); toast('삭제했습니다'); go('#/'); }, '삭제', true); };
})();
