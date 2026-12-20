/* 항해 › 항해계획 화면 (관리대장 목록 · 서식에 바로 작성 · 휴대폰 요약·서명) — psg.html 안 #p-plan */
(function () {
  'use strict';
  const P = window.SJPSP, U = window.SJUI || {}; if (!P) return;
  const T = P.T, esc = P.esc, toast = P.toast, $ = s => document.querySelector(s);
  const S = { view: 'list', id: null, W: null, ship: '', stf: 'all' };
  const host = () => $('#p-plan');
  const ves = () => { const R = U.ships ? U.ships() : []; const V = U.VES && U.VES.length ? U.VES : R.map(r => r.n); return V; };
  const fmtD = t => { if (!t) return ''; const d = new Date(t); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
  const css = `#p-plan{max-width:1280px;margin:0 auto;padding:14px}
.pl-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:12px}.pl-bar h2{margin:0;font-size:18px}.pl-bar h2 small{font-weight:400;color:var(--mut);font-size:13px;margin-left:6px}.pl-bar .sp{flex:1}
.pl-bar select{height:40px;border:1px solid #C9D1DD;border-radius:10px;padding:0 10px;background:#fff;font-weight:700}
.seg{display:inline-flex;border:1px solid #C9D1DD;border-radius:10px;overflow:hidden;background:#fff}.seg button{border:0;background:none;padding:0 14px;height:38px;font-weight:700;color:var(--mut)}.seg button.on{background:var(--navy);color:#fff}
.pl-k{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}.pl-k div{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px}.pl-k b{display:block;font-size:22px;color:var(--navy)}.pl-k span{font-size:12.5px;color:var(--mut)}
.pl-t{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;font-size:14px}
.pl-t th{background:#F3F5F9;color:var(--mut);font-size:12.5px;font-weight:700;text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);white-space:nowrap}.pl-t th small{display:block;font-weight:400}
.pl-t td{padding:11px 12px;border-bottom:1px solid #EEF1F5;vertical-align:middle}.pl-t tr:last-child td{border-bottom:0}.pl-t tbody tr{cursor:pointer}
.pl-t .no{font-weight:800;color:var(--navy);white-space:nowrap}.pl-t .mu{color:var(--mut);font-size:12.5px}
.chip{display:inline-block;border-radius:99px;padding:2px 10px;font-size:12px;font-weight:700;white-space:nowrap}.chip.ship{background:#FFF6D6;color:#8A6100}.chip.off{background:#E8F0FB;color:#1F4E9E}.chip.go{background:#E6F5EC;color:#1E7A4E}.chip.ok{background:#EEF1F5;color:#5B6578}
.sgd{display:inline-flex;gap:3px}.sgd i{width:9px;height:9px;border-radius:50%;background:#DDE3EC;display:inline-block}.sgd i.y{background:#2FA36B}
.pl-e{background:#fff;border:1px solid var(--line);border-radius:14px;padding:40px 20px;text-align:center;color:var(--mut)}
@media(hover:hover) and (pointer:fine){.pl-t tbody tr{transition:background .12s,box-shadow .12s}.pl-t tbody tr:hover{background:#F5F8FD;box-shadow:inset 3px 0 0 var(--blu),0 2px 8px rgba(20,36,74,.08)}
 .pl-k div,.pc{transition:transform .12s,box-shadow .12s}.pl-k div:hover,.pc:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(20,36,74,.10)}.seg button:hover:not(.on){background:#F3F5F9}
 .ppf .sgb:hover,.ppf .ad:hover{box-shadow:0 3px 10px rgba(20,36,74,.12);transform:translateY(-1px)}.ppf td.e:hover{background:#FAFCFF}}
/* 서식 */
.pptoc{position:fixed;right:14px;top:132px;width:196px;max-height:calc(100vh - 220px);overflow:auto;background:#fff;border:1px solid var(--line);border-radius:14px;padding:8px;box-shadow:0 6px 18px rgba(20,36,74,.08);z-index:30;font-size:12.5px}
.pptoc .tth{display:flex;align-items:baseline;justify-content:space-between;font-weight:800;color:var(--navy);padding:4px 6px 8px;border-bottom:1px solid var(--line);margin-bottom:4px}.pptoc .tth small{font-weight:700;color:var(--mut)}
.pptoc a{display:grid;grid-template-columns:1fr 44px;gap:2px 6px;align-items:center;padding:6px 7px;border-radius:9px;color:var(--ink);text-decoration:none}.pptoc a small{grid-column:1/-1;color:var(--mut);font-size:11px}
.pptoc a .tt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}.pptoc a .tt em{display:block;font-style:normal;font-weight:400;font-size:10.5px;color:var(--mut);overflow:hidden;text-overflow:ellipsis}.pptoc a.on{background:#E8F0FB}.pptoc a.on .tt{color:#1F5FB8}
.pptoc .tb{height:6px;border-radius:9px;background:#EEF1F5;overflow:hidden}.pptoc .tb i{display:block;height:100%;border-radius:9px}.pptoc .tb.g i{background:#1E9E5A}.pptoc .tb.y i{background:#E8A317}.pptoc .tb.r i{background:#E0453A}
@media(hover:hover){.pptoc a:hover{background:#F3F6FB;box-shadow:0 2px 6px rgba(20,36,74,.10)}}
#p-plan.hastoc{padding-right:224px}
.ppf .cfm{background:#EAF3FF!important;box-shadow:inset 0 0 0 1.5px #9CC3F5!important}.emplg u{display:inline-block;width:14px;height:14px;border-radius:4px;background:#EAF3FF;box-shadow:inset 0 0 0 1.5px #9CC3F5;margin-left:8px;text-decoration:none}
.ppf.focus .fhide{display:none!important}.emplg .fseg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-right:10px}.emplg .fseg button{border:0;background:#fff;padding:6px 12px;font:700 12.5px inherit;font-family:inherit;color:var(--mut);cursor:pointer}.emplg .fseg button.on{background:var(--navy);color:#fff}.emplg .fcnt{margin-left:auto;font-weight:700;color:var(--navy)}.emplg small{font-size:11px;color:var(--mut);font-weight:500}.emplg .fseg button.on small{color:#C9D3E5}
@media(hover:hover){.emplg .fseg button:not(.on):hover{background:#F3F6FB}}
.ppf .emp{background:#FFF7D6!important;box-shadow:inset 0 0 0 1.5px #F0C24B!important}.ppf .emp:focus{background:#fff!important}.emplg{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px;color:#5B6578;margin:-4px 0 10px}.emplg i,.emplg b{display:inline-block;width:14px;height:14px;border-radius:4px;background:#FFF7D6;box-shadow:inset 0 0 0 1.5px #F0C24B}.emplg b{background:#fff;box-shadow:inset 0 0 0 1px #D3DAE5;margin-left:8px}
.ppf small.pmsrc{display:block;font-size:10.5px;color:#6B4BB8;padding:0 6px 3px}
.ppf .h3a{scroll-margin-top:70px}.ppf h3{scroll-margin-top:70px}
.ppf{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 20px 8px;max-width:1180px;margin:0 auto}
.ppf .hdr{display:flex;align-items:flex-end;gap:12px;border-bottom:2px solid var(--navy);padding-bottom:8px;margin-bottom:10px}.ppf .hdr b{font-size:20px;color:var(--navy)}.ppf .hdr i{font-style:normal;color:var(--mut);font-size:13px}.ppf .hdr .sp{flex:1}
.ppf h3{display:flex;align-items:center;gap:8px;margin:18px 0 6px;padding:7px 12px;background:var(--navy);color:#fff;border-radius:8px;font-size:15px}.ppf h3 small{font-weight:400;opacity:.75}
.ppf h4{margin:12px 0 4px;font-size:14px;color:var(--navy)}.ppf h4 small{font-weight:400;color:var(--mut);margin-left:6px}
.ppf table{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:6px}.ppf th,.ppf td{border:1px solid #D3DAE5;padding:0;vertical-align:middle}
.ppf th{background:#F3F5F9;font-size:12.5px;font-weight:700;padding:5px 6px;text-align:center;line-height:1.25}.ppf th small{display:block;font-weight:400;color:var(--mut);font-size:11px}
.ppf td.t{padding:5px 8px;font-size:13px}.ppf td.t small{display:block;color:var(--mut);font-size:11px}.ppf td.c{text-align:center}
#ppF input,#ppF textarea,#ppF select{width:100%;border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent;padding:6px 7px;font:inherit;font-size:13.5px;color:var(--ink);outline:0;min-height:34px;height:auto}
#ppF textarea{resize:vertical;display:block;line-height:1.4}#ppF input:focus,#ppF textarea:focus,#ppF select:focus{background:#FFFBEA;box-shadow:inset 0 0 0 2px #F1D27A!important}
.ppf input:disabled,.ppf textarea:disabled,.ppf select:disabled{color:var(--ink);opacity:1;-webkit-text-fill-color:var(--ink)}
.ppf td.bad input{color:#C62828;font-weight:800}.ppf .cks{display:flex;flex-wrap:wrap;gap:6px 18px;padding:7px 9px}.ppf .cks label{display:flex;gap:6px;align-items:center;font-size:13px;white-space:nowrap}.ppf .cks label small{color:var(--mut)}
#ppF .cks input{width:auto;min-height:0}.ppf .nt{font-size:12px;color:var(--mut);margin:2px 0 8px}
.ppf .rtl{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;margin:4px 0 8px;border:1px solid #DCE4EE;border-radius:10px;background:#F7FAFD;font-size:13px}.ppf .rtl .k{font-weight:700;color:#3B4A5C}.ppf .rtl .k small{font-weight:500;color:var(--mut);margin-left:3px}.ppf .rtl .mt{color:var(--mut);font-size:12px}.ppf .rtl .btn small{color:var(--mut);margin-left:3px}.ppf td.cuB input{color:#C62828!important;font-weight:800}.ppf td.tdA input{background:#EEF6FD;color:#0D5BAB}.ppf .tdb{background:#F3F9FE;border-color:#D3E5F5}.ppf .rst{font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:#EEF1F5;color:#5A6777}.ppf .rst.ok{background:#E5F4EC;color:#127A4C}.ppf .rst.ms{background:#E9F2FC;color:#0D5BAB}.ppf .rst.mod{background:#FCF0DF;color:#A85A07}
.ppf .ad{border:1px dashed #B5C2D6;background:#FAFBFD;border-radius:9px;padding:5px 12px;font-size:12.5px;font-weight:700;color:var(--blu);margin:0 0 8px}.ppf .rm{border:0;background:none;color:#B0B8C6;font-size:15px;width:100%;height:32px}.ppf .rm:hover{color:#C62828}
.ppf .sgw{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:6px 0}.ppf .sgw.n3{grid-template-columns:repeat(3,minmax(0,1fr))}.ppf .sgw.n5{grid-template-columns:repeat(5,minmax(0,1fr))}html.sj-phone .ppf .sgw.n5{grid-template-columns:repeat(2,minmax(0,1fr))}.ppf .sgc.off{opacity:.5}.ppf .rkb select{font-weight:800;font-size:14px;border:1px solid #D5DCE6;border-radius:8px;padding:3px 6px;min-height:0;width:auto;max-width:100%;background:#fff}.ppf td.na{color:#8A93A3;text-align:center;font-size:12.5px;background:#F6F8FB}.ppf td.na small{display:block;font-size:11px}#ppF input.auto{background:#F1F4F8;color:#1F2A3C;font-weight:700;cursor:default}.ppf .ukp{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:3px 4px;font-size:13px}#ppF .ukp input{width:72px!important;flex:0 0 72px}
.ppf .sgc{border:1px solid #D3DAE5;border-radius:12px;padding:8px 10px;text-align:center;min-height:104px;display:flex;flex-direction:column;gap:4px}.ppf .sgc b{font-size:13px}.ppf .sgc b small{display:block;font-weight:400;color:var(--mut);font-size:11px}
.ppf .sgc img{max-height:38px;max-width:100%;margin:0 auto;display:block}.ppf .sgc .nm{font-size:12px;color:var(--mut)}.ppf .sgc.y{background:#F6FBF8;border-color:#BFE3CF}
.ppf .sgb{border:1px solid #B5CDEE;background:#E8F0FB;color:#1F4E9E;border-radius:9px;padding:5px 10px;font-weight:800;font-size:12.5px;margin-top:auto;transition:box-shadow .12s,transform .12s}.ppf .sgb.x{background:#fff;border-color:#E1E6EE;color:var(--mut);font-weight:600}.ppf .sgb:disabled{opacity:.45;cursor:default}
.ppf .flow{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px}.ppf .flow span{font-size:12px;font-weight:700;border-radius:99px;padding:3px 10px;background:#EEF1F5;color:#5B6578}.ppf .flow span.on{background:var(--navy);color:#fff}.ppf .flow span.dn{background:#E6F5EC;color:#1E7A4E}
.ppf .wpt td input{padding:5px 5px;font-size:12.5px}
.pm .pm-bk{min-height:36px;height:36px;padding:0 14px;font-weight:800;margin:0 0 10px;border-radius:999px}.lgln{max-width:1180px;margin:0 auto 10px;position:sticky;top:0;z-index:30}.lgln .pp-bk{min-height:30px;height:30px;padding:0 12px;font-size:13px;font-weight:800;margin-right:4px}@media(hover:hover){.lgln .pp-bk{transition:box-shadow .12s,transform .12s}.lgln .pp-bk:hover{box-shadow:0 3px 8px rgba(15,23,42,.12);transform:translateY(-1px)}}
.sjbar{max-width:1180px;margin-left:auto;margin-right:auto}
/* 휴대폰 */
.pc{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:10px}.pc .r1{display:flex;gap:8px;align-items:center}.pc .r1 b{color:var(--navy)}.pc .r1 .sp{flex:1}
.pc .rt{font-weight:800;font-size:15.5px;margin:4px 0 2px}.pc .mu{color:var(--mut);font-size:12.5px}
.pm{position:fixed;inset:0;z-index:1500;background:var(--bg);overflow:auto;padding:12px 12px calc(20px + env(safe-area-inset-bottom))}.pm .pc{margin-bottom:12px}.pm dl{display:grid;grid-template-columns:96px 1fr;gap:6px 10px;margin:6px 0 0;font-size:14px}.pm dt{color:var(--mut)}.pm dd{margin:0;font-weight:700}
.pm .sgr{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #EEF1F5}.pm .sgr:first-of-type{border-top:0}.pm .sgr b{flex:1;font-size:14px}.pm .sgr b small{display:block;font-weight:400;color:var(--mut);font-size:12px}.pm .sgr img{height:28px}
.pm .bt{display:flex;gap:8px;position:sticky;bottom:0;background:var(--bg);padding:10px 0 0}.pm .bt .btn{flex:1;min-height:48px}
@media(max-width:899px){#p-plan{padding:10px}.pl-k{grid-template-columns:repeat(2,minmax(0,1fr))}}`;
  let cssOn = false; const addCss = () => { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); try { U.F && U.F.css && U.F.css(); } catch (e) { } };
  const phone = () => { try { return !!(U.phone && U.phone()); } catch (e) { return false; } };

  /* ---------- 목록 ---------- */
  function rows() { const ms = P.OFF() ? '' : P.myShip(); return P.list().filter(a => (!ms || a.ship === ms) && (!S.ship || a.ship === S.ship) && (S.stf === 'all' || (S.stf === 'open' ? a.st !== 'closed' : a.st === 'closed')))
    .sort((x, y) => String((y.h || {}).dep && y.h.dep.t || '').localeCompare(String((x.h || {}).dep && x.h.dep.t || '')) || (y.ct || 0) - (x.ct || 0)); }
  const sgDots = a => { const g = a.sigs || {}; return `<span class="sgd" title="2/O · 선장 · 감독 · D.P">${['o2', 'ms', 'sp', 'dp'].map(k => `<i class="${g[k] ? 'y' : ''}"></i>`).join('')}</span>`; };
  function listHTML() { const R = rows(), all = P.list().filter(a => P.OFF() || a.ship === P.myShip()), n = k => all.filter(a => P.turn(a) === k).length;
    const own = !P.OFF(), V = ves();
    let h = `<div class="pl-bar"><h2>📋 ${T('항해계획 관리대장', 'Passage plan register')}<small>Passage plans</small></h2><span class="sp"></span>
      ${own ? '' : `<select id="plShip" aria-label="선박"><option value="">${T('전체 선박', 'All vessels')}</option>${V.map(v => `<option ${v === S.ship ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`}
      <span class="seg" id="plSt">${[['all', '전체', 'All'], ['open', '진행', 'Open'], ['closed', '종결', 'Closed']].map(([k, a, b]) => `<button data-st="${k}" class="${S.stf === k ? 'on' : ''}">${T(a, b)}</button>`).join('')}</span>
      ${!phone() && !P.ceo() ? `<button class="btn" id="plNew" title="${T('항해계획서는 ETA 플래너에서 항로(파일·코스)를 넣고 계산한 뒤 [📋 이 계산으로 항해계획서 작성]으로 만듭니다', 'Create passage plans from the ETA planner')}">⚓ ${T('ETA 플래너에서 작성', 'Create in ETA planner')} ›</button>` : ''}</div>`;
    if (!phone()) h += `<div class="pl-k"><div><b>${n(1) + n(2)}</b><span>${T('본선 작성·확인 중', 'On board (draft · Master)')}</span></div><div><b>${n(3) + n(4)}</b><span>${T('육상 검토·승인 대기', 'Awaiting shore approval')}</span></div><div><b>${n(5)}</b><span>${T('승인 · 항해 중', 'Approved · on passage')}</span></div><div><b>${n(6)}</b><span>${T('항해 검토 대기', 'Post-voyage review')}</span></div></div>`;
    if (!R.length) return h + `<div class="pl-e">${T('항해계획서가 없습니다.', 'No passage plans yet.')}<br><small>${T('ETA 플래너에서 항로(파일·코스)를 넣고 계산한 뒤 「📋 이 계산으로 항해계획서 작성」을 누르면 여기에 생깁니다.', 'Calculate in the ETA planner, then press "Write passage plan from this calculation".')}</small></div>`;
    if (phone()) return h + R.map(a => { const x = a.h || {}; return `<div class="pc" data-open="${a.id}"><div class="r1"><b>${esc(a.ship)}</b><span class="mu">${esc(a.no)}</span><span class="sp"></span><span class="chip ${P.tCls(a)}">${esc(P.tLbl(a))}</span></div>
      <div class="rt">${esc(x.dep && x.dep.p || '—')} → ${esc(x.arr && x.arr.p || '—')}</div><div class="mu">ETD ${esc(x.dep && x.dep.t || '—')} · ETA ${esc(x.arr && x.arr.t || '—')}${x.voy ? ' · V.' + esc(x.voy) : ''}</div></div>`; }).join('');
    return h + `<table class="pl-t"><thead><tr><th>${T('번호', 'No.')}<small>No.</small></th><th>${T('선박', 'Vessel')}<small>Vessel</small></th><th>${T('항차', 'Voy.')}<small>Voy.</small></th><th>${T('출항지 → 도착지', 'From → To')}<small>Departure → Arrival</small></th><th>ETD<small>LT</small></th><th>ETA<small>LT</small></th><th>${T('거리', 'Dist.')}<small>nm</small></th><th>${T('서명', 'Signs')}<small>2/O·선장·감독·D.P</small></th><th>${T('상태', 'Status')}<small>Status</small></th><th>${T('실적 ATA', 'ATA')}<small>Actual</small></th></tr></thead><tbody>
      ${R.map(a => { const x = a.h || {}, e = (x.end || {}).ata || {}; return `<tr data-open="${a.id}"><td class="no">${esc(a.no)}</td><td><b>${esc(a.ship)}</b></td><td>${esc(x.voy || '')}</td><td>${esc(x.dep && x.dep.p || '—')} → ${esc(x.arr && x.arr.p || '—')}</td><td>${esc(x.dep && x.dep.t || '')}</td><td>${esc(x.arr && x.arr.t || '')}</td><td>${esc(x.arr && x.arr.dist || '')}</td><td>${sgDots(a)}</td><td><span class="chip ${P.tCls(a)}">${esc(P.tLbl(a))}</span></td><td class="mu">${esc(e.a || '')}</td></tr>`; }).join('')}</tbody></table>`; }

  /* ---------- 서식 (PC: 서식에 바로 작성) ---------- */
  let RO = false; const gv = k => { const v = P.gp(S.W, k); return v == null ? '' : v; };
  const I = (k, ph, x) => `<input data-k="${k}" value="${esc(gv(k))}"${ph ? ` placeholder="${esc(ph)}"` : ''}${RO ? ' disabled' : ''}${x || ''}>`;
  const TA = (k, r, ph) => `<textarea data-k="${k}" rows="${r || 2}"${ph ? ` placeholder="${esc(ph)}"` : ''}${RO ? ' disabled' : ''}>${esc(gv(k))}</textarea>`;
  const SE = (k, L) => `<select data-k="${k}"${RO ? ' disabled' : ''}>${L.map(([v, t]) => `<option value="${v}" ${String(gv(k)) === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const CK = (k, L) => `<div class="cks">${L.map(([v, a, b]) => `<label><input type="checkbox" data-ck="${k}" value="${v}" ${(gv(k) || []).includes(v) ? 'checked' : ''}${RO ? ' disabled' : ''}>${a}<small>${b}</small></label>`).join('')}</div>`;
  const TH = (a, b, w) => `<th${w ? ` style="width:${w}"` : ''}>${a}${b ? `<small>${b}</small>` : ''}</th>`;
  const ADD = (k, lbl) => RO ? '' : `<button type="button" class="ad" data-add="${k}">＋ ${lbl}</button>`;
  const RM = k => RO ? '<td></td>' : `<td><button type="button" class="rm" data-rm="${k}" title="${T('줄 삭제', 'Delete row')}">✕</button></td>`;
  function sgBox(k) { const a = S.W, g = (a.sigs || {})[k], who = P.sgWho(k), need = P.sgNeed(a, k), rk = P.RKDEF[k] != null, rv = rk ? P.rkOf(a.h, k) : '', L = rk ? P.rkLbl(rv) : P.SG[k];
    const head = rk ? `<b class="rkb"><select data-rk="${k}"${RO ? ' disabled' : ''} aria-label="${T('직책', 'Rank')}">${P.RANKS.map(([v, x]) => `<option value="${v}"${v === rv ? ' selected' : ''}>${x}${v === '-' ? ' None' : ' · ' + v}</option>`).join('')}</select></b>` : `<b>${L[0]}<small>${L[1]}</small></b>`;
    if (rk && rv === '-') return `<div class="sgc off">${head}<span class="nm">${T('칸 없음', 'Not used')}</span></div>`;
    return `<div class="sgc${g ? ' y' : ''}">${head}${g ? `${g.img ? `<img src="${g.img}" alt="">` : ''}<span class="nm">${esc(g.name || '')} · ${esc(fmtD(g.at0 || g.at))}</span>` : `<span class="nm">${need ? esc(need) : T('서명 전', 'Not signed')}</span>`}
      ${who ? `<button type="button" class="sgb" data-sg="${k}">${g ? T('다시 서명', 'Re-sign') : '✍ ' + T('서명', 'Sign')}</button>${g ? `<button type="button" class="sgb x" data-sgx="${k}">${T('서명 취소', 'Cancel')}</button>` : ''}` : ''}</div>`; }
  /* 옛 계획서 기본값: 브리핑 장소 선교 · 서명란 직책 · 적합 표시 글자 */
  function nrm(a) { const h = a.h = a.h || {}; h.brf = h.brf || { dt: '', c: [] }; if (h.brf.pl == null) h.brf.pl = '선교 Bridge'; h.brf.rk = Object.assign({}, P.RKDEF, h.brf.rk || {}); (h.ukc || []).forEach(u => { if (u.okt == null) u.okt = u.ok === 'Y' ? '적합 OK' : u.ok === 'N' ? '미달 NG' : ''; }); }
  /* UKC 자동 계산: 수심만 넣으면 UKC = 수심 − 흘수 − 침하, 회사 기준(항내·협수로 %, 연안 m)과 비교 */
  function ukcCalc(W) { const h = W.h || {}, n = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : null; };
    const dr = n(h.dr), cb = n(h.cb), v = n(h.spd); if (cb != null && v != null) h.sq = (cb * v * v / 100).toFixed(2); const sq = n(h.sq) || 0, pP = n(h.ukcP), pC = n(h.ukcC);
    const zu = (z, d) => z === 'A1' ? 0.5 + 0.01 * d : (z === 'A2' || z === 'B') ? 1 + 0.02 * d : z === 'C' ? 2 + 0.05 * d : 0;
    (h.wps || []).forEach(w => { const d = n(w.depth); if (d == null || dr == null) { if (d == null) { w.ukc = ''; w.ukcBad = 0; } return; } const td = n(w.tide) || 0, u = d + td - zu(w.zoc, d) - dr - sq; w.ukc = u.toFixed(2); const req = /^[PR]/.test(w.ar || '') ? (pP != null ? dr * pP / 100 : null) : pC; w.ukcBad = (req != null && u < req) || /^[DU]$/.test(w.zoc || '') ? 1 : 0; });
    ukcSum(W); }
  /* 5절 UKC 표: 2절 WP표에서 자동 — 같은 수역(입출항·제한·연안·대양)이 이어지는 구간마다 최소 수심·최소 UKC (2026-12-20, 중복 입력 없앰) */
  function ukcSum(W) { const h = W.h || {}, n = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : null; }, L = h.wps || [], dr = n(h.dr), sq = n(h.sq) || 0, pP = n(h.ukcP), pC = n(h.ukcC), WT = { P: '입출항 Port', R: '제한 Restricted', C: '연안 Coastal', O: '대양 Ocean' }, nmW = i => { const w = L[i] || {}, x = String(w.name || '').trim(); return `WP ${i}` + (x && x.replace(/\s/g, '').toUpperCase() !== 'WP' + i ? ' ' + x : ''); };
    const G = []; L.forEach((w, i) => { const a = String(w.ar || 'C')[0] || 'C', g = G[G.length - 1]; if (g && g.a === a) g.b = i; else G.push({ a, s: i, b: i }); });
    h.ukc = G.map(g => { let md = null, mu = null; for (let i = g.s; i <= g.b; i++) { const d = n(L[i].depth), u = n(L[i].ukc); if (d != null && (md == null || d < md)) md = d; if (u != null && (mu == null || u < mu)) mu = u; }
      const req = /^[PR]/.test(g.a) ? (pP != null && dr != null ? dr * pP / 100 : null) : pC, ok = mu == null || req == null ? '' : mu >= req ? 'Y' : 'N';
      return { sec: g.s === g.b ? nmW(g.s) : `${nmW(g.s)} → ${nmW(g.b)}`, wat: WT[g.a] || '', depth: md == null ? '' : md.toFixed(1), dr: dr == null ? '' : String(h.dr), sq: sq ? sq.toFixed(2) : '', ukc: mu == null ? '' : mu.toFixed(2), pol: req == null ? '' : /^[PR]/.test(g.a) ? `${req.toFixed(2)} m (${pP}%)` : `${req.toFixed(2)} m`, ok, okt: ok === 'Y' ? '적합 OK' : ok === 'N' ? '미달 NG' : '', auto: 1 }; }); }
  function ukcShow(f, W) { { const x = f.querySelector('[data-k="h.sq"]'); if (x && document.activeElement !== x) x.value = W.h.sq == null ? '' : W.h.sq; } f.querySelectorAll('input[readonly][data-k]').forEach(x => { const v = P.gp(W, x.dataset.k); x.value = v == null ? '' : v; });
    (W.h.wps || []).forEach((w, i) => { const x = f.querySelector(`[data-k="h.wps.${i}.ukc"]`); if (x) x.closest('td').classList.toggle('bad', !!w.ukcBad); const z = f.querySelector(`[data-k="h.wps.${i}.zoc"]`); if (z) z.closest('td').classList.toggle('bad', /^[CDU]$/.test(w.zoc || '')); });
    (W.h.ukc || []).forEach((u, i) => ['ukc', 'okt'].forEach(k => { const x = f.querySelector(`[data-k="h.ukc.${i}.${k}"]`); if (x) x.closest('td').classList.toggle('bad', u.ok === 'N'); })); }
  const ZOC = [['', '—'], ['A1', 'A1'], ['A2', 'A2'], ['B', 'B'], ['C', 'C'], ['D', 'D'], ['U', 'U']];
  function formHTML() { nrm(S.W); if (S.W._new) ukcCalc(S.W); const a = S.W, h = a.h, tn = P.turn(a), fr = h.trade === 'for', NEW = !!a._new, ecd = !!(P.isEcd && P.isEcd(a.ship));
    RO = !(NEW || P.canEdit(a.id));
    const fl = [1, 2, 3, 4, 5, 6].map(i => `<span class="${tn === i ? 'on' : tn > i ? 'dn' : ''}">${['', '① 2/O', '② 선장', '③ 감독', '④ D.P', '⑤ 항해', '⑥ 검토'][i]}</span>`).join('');
    let s = `<div class="lgln"><button type="button" class="btn pp-bk" id="ppBk" title="${T('목록으로', 'Back to list')}">‹ ${T('목록', 'List')}</button><b>${esc(a.ship)}</b><span>${esc(a.no)}</span><span class="chip ${P.tCls(a)}">${esc(P.tLbl(a))}</span><span class="sp"></span>${NEW ? `<span>${T('새 항해계획서 — 저장하면 번호가 정해집니다', 'New — saved on 저장')}</span>` : `<span>${T('마지막 저장', 'Saved')} ${esc(fmtD(a.upd))}</span>`}</div>
    <div class="ppf" id="ppF"><div class="hdr"><div><b>항해계획서</b> <i>PASSAGE PLAN</i></div><span class="sp"></span><div class="flow">${fl}</div></div>
    <table><tr>${TH('선박명', 'Vessel', '11%')}<td class="t"><b>${esc(a.ship)}</b></td>${TH('항차', 'Voy. No.', '9%')}<td>${I('h.voy')}</td>${TH('구분', 'Trade', '9%')}<td>${SE('h.trade', [['dom', '내항 Domestic'], ['for', '외항 Foreign']])}</td></tr></table>
    <h3>1. 항해 개요 <small>Voyage Summary</small></h3>
    <table><tr><th style="width:9%"></th>${TH('항구·지점', 'Port · Point')}${TH('거리', 'Dist. (nm)', '9%')}${TH('시간대', 'TZ', '10%')}${TH('계획 속력', 'Speed (kn)', '9%')}${TH('ETD·ETA', 'LT', '17%')}${TH('흘수', 'Draft (m)', '8%')}</tr>
    ${[['dep', '출항', 'Departure'], ['arr', '도착', 'Arrival']].map(([k, x, y]) => `<tr>${TH(x, y)}<td>${I(`h.${k}.p`)}</td><td>${I(`h.${k}.dist`)}</td><td>${I(`h.${k}.tz`, 'UTC+9')}</td><td>${I(`h.${k}.spd`)}</td><td>${I(`h.${k}.t`, 'YYYY-MM-DD HH:MM')}</td><td>${I(`h.${k}.dr`)}</td></tr>`).join('')}</table>
    <table><tr>${TH('적재 상태', 'Loading', '11%')}<td>${SE('h.load', [['L', '만재 Laden'], ['B', '공선 Ballast']])}</td></tr></table>
    <h4>코스 선정<small>Route selection — 검토한 코스만 적습니다 (예: 최단 거리, 관문해협 경유, 기상 회피)</small></h4>
    <table><tr>${TH('코스', 'Option', '7%')}${TH('경유·특징', 'Via · remarks')}${TH('거리', 'NM', '7%')}${TH('시간', 'h', '6%')}${TH('ETA', 'LT', '14%')}${TH('황천', 'Heavy h', '7%')}${TH('주의', 'Caution h', '7%')}${TH('최대 파고·풍속', 'Max Hs · wind', '15%')}${TH('선택', 'Sel.', '6%')}</tr>
    ${[0, 1, 2].map(i => `<tr>${TH(i + 1 + '안', 'Option ' + (i + 1))}<td>${I(`h.opts.${i}.via`)}</td><td>${I(`h.opts.${i}.dist`)}</td><td>${I(`h.opts.${i}.h`)}</td><td>${I(`h.opts.${i}.eta`)}</td><td>${I(`h.opts.${i}.heavy`)}</td><td>${I(`h.opts.${i}.caut`)}</td><td>${I(`h.opts.${i}.mx`)}</td><td class="c"><input type="checkbox" data-sel="${i}" ${gv(`h.opts.${i}.sel`) ? 'checked' : ''}${RO ? ' disabled' : ''} style="width:auto;min-height:0"></td></tr>`).join('')}
    <tr>${TH('선정 사유', 'Reason')}<td colspan="8">${TA('h.reason', 2)}</td></tr></table>
    <h4>참고 간행물·정보<small>Publications consulted</small></h4><table><tr><td>${CK('h.pubs', P.PUBS)}</td></tr></table><table><tr>${TH('소개정 완료 항행통보 No.', 'Charts & pubs corrected up to NtM No.', '24%')}<td>${I('h.ntm')}</td>${P.isEcd && P.isEcd(a.ship) ? `${TH('전자해도 갱신 주차', 'ENC updated to week', '20%')}<td style="width:22%">${I('h.enc')}</td>` : ''}</tr></table>
    ${fr ? '' : `<div class="nt">※ 「외항」 표시 항목은 외항선만 작성합니다. Items marked 「외항」 are for foreign-going vessels only.</div>`}
    <h3>2. 항로 WP표 <small>Route and Distance Table</small></h3>${(() => { const r = h.rt, mod = r && r.hash && r.hash !== P.wpHash(h), s2 = r ? (P.RTST[r.st] || P.RTST.dr) : null;
      return `<div class="rtl"><span class="k">항로 라이브러리 <small>Route library</small></span>${r ? `<b>${esc(r.nm)}</b><span class="rst ${r.st}">${s2[0]} ${s2[1]}</span>${r.ok ? `<span class="mt">승인 ${esc(r.ok)} ${esc(String(r.okAt || '').slice(0, 10))}</span>` : r.ms ? `<span class="mt">선장 확인 ${esc(r.ms)} ${esc(String(r.msAt || '').slice(0, 10))}</span>` : ''}${mod ? `<span class="rst mod">WP 수정됨 Modified</span>` : ''}` : `<span class="mt">${T('연결된 항로 없음 — 플래너에서 저장한 항로로 만들면 연결됩니다', 'No library route linked')}</span>`}<span style="flex:1"></span>${ecd ? `<button type="button" class="btn" id="ppRtz">⬇ RTZ ${T('내보내기', 'export')} <small>ECDIS</small></button>` : ''}</div>${mod ? `<div class="nt keep" style="color:#A85A07">${T('WP가 항로 라이브러리 원본과 다릅니다 — 저장하면 「8. 계획 변경 기록」에 남습니다. 원본 항로는 바뀌지 않으니 계속 쓸 항로면 플래너에서 고쳐 다시 승인 받습니다.', 'WPs differ from the library route; saving logs it in section 8.')}</div>` : ''}`; })()}
    ${RO ? '' : `<div class="rtl tdb keep"><span class="k">🌊 조석 <small>Tide</small></span><span class="mt" id="ppTdM">${(h.wps || []).some(w => w.tideSrc) ? T('국립해양조사원 예측으로 채움', 'Filled from KHOA') + ' · ' + esc(String(h.tideAt || '')) : T('WP 통과 예정 시각의 조석을 국립해양조사원 예측으로 채웁니다 · 국내 연안만 · 외국항은 직접 입력', 'Fills tide at each WP passing time (Korean waters only)')}</span><span style="flex:1"></span><button type="button" class="btn" id="ppTide">🌊 ${T('조석 자동 채우기', 'Fill tide')} <small>KHOA</small></button></div>`}
    <table><tr>${TH('자이로 오차', 'Gyro error', '11%')}<td style="width:16%">${I('h.gyro')}</td>${TH('WP 출처', 'WP source', '10%')}<td>${SE('h.src', [['', '—'], ['ecdis', 'ECDIS 항로 파일 · ECDIS route'], ['tool', '도구 자동 코스 · Tool route'], ['paper', '종이해도·엑셀 · Paper chart · Excel']])}</td></tr>
     </table>
    <table><tr>${TH('출항 흘수', 'Draft m', '11%')}<td>${I('h.dr')}</td>${TH('속력', 'Speed kn', '9%')}<td>${I('h.spd')}</td>${TH('방형계수', 'Cb', '9%')}<td>${I('h.cb')}</td>${TH('침하', 'Squat m (Cb×V²÷100)', '13%')}<td>${I('h.sq', '', ' class="auto" title="Cb·속력이 있으면 자동 계산 Auto when Cb & speed are given"')}</td></tr>
     <tr>${TH('UKC 기준', 'UKC policy', '11%')}<td colspan="5"><div class="ukp"><span>항내·협수로 Port · restricted</span>${I('h.ukcP')}<span>% of draft · 연안 Coastal</span>${I('h.ukcC')}<span>m</span></div></td><td colspan="2" class="t"><small style="color:var(--mut)">UKC = 수심 + 조석 − 흘수 − 침하 자동 계산 · UKC = depth + tide − draft − squat</small></td></tr></table>
    <table class="wpt"><tr>${TH('No.', '', '4%')}${TH('WP 이름', 'WP name', '11%')}${TH('해도 번호', 'Chart / ENC', '9%')}${TH('위치', 'Position', '15%')}${TH('침로', 'CRS °', '5%')}${TH('거리', 'Dist.', '6%')}${TH('잔여', 'DTG', '6%')}${TH('수심', 'Depth m', '6%')}${ecd ? TH('CATZOC', 'ZOC', '5%') : ''}${TH('조석', 'Tide m', '5%')}${TH('UKC', 'm', '5%')}${TH('당직', 'Watch', '5%')}${TH('P.V', '', '6%')}${TH('특별 주의', 'Special caution')}<th style="width:3%"></th></tr>
     ${(h.wps || []).map((w, i) => `<tr><td class="t c">${i}</td><td>${I(`h.wps.${i}.name`)}</td><td>${I(`h.wps.${i}.chart`)}</td><td>${I(`h.wps.${i}.pos`)}</td>${i === 0 && !String(w.crs || '').trim() && !String(w.dist || '').trim() ? `<td colspan="2" class="na">출발점 Start<small>침로·거리 없음 N/A</small></td>` : `<td>${I(`h.wps.${i}.crs`)}</td><td>${I(`h.wps.${i}.dist`)}</td>`}<td>${I(`h.wps.${i}.dtg`)}</td>${(() => { const nd = true;   /* 수심·CATZOC는 모든 WP 필수 (2026-12-19) */ return `<td${nd ? '' : ' data-opt="1"'}>${I(`h.wps.${i}.depth`, nd ? '' : T('선택', 'opt.'), nd ? '' : ' title="항내·협수로가 아닌 구간 — 필요할 때만 입력 · Optional outside port/restricted waters"')}</td>${ecd ? `<td${nd ? '' : ' data-opt="1"'} class="${/^[CDU]$/.test(w.zoc || '') ? 'bad' : ''}">${SE(`h.wps.${i}.zoc`, ZOC)}</td>` : ''}`; })()}<td class="${w.tideSrc ? 'tdA' : ''}">${I(`h.wps.${i}.tide`, '', ` title="${w.tideAt ? '국립해양조사원 예측 ' + esc(w.tideAt) + ' · ' : ''}해도 기준면(약최저저조면) 위 조석 높이 · 직접 고칠 수 있음"`)}</td><td class="${w.ukcBad ? 'bad' : ''}">${I(`h.wps.${i}.ukc`, '', ' readonly class="auto" title="자동 계산 Auto (수심 − CATZOC 수심 오차 − 흘수 − 침하)"')}</td><td>${I(`h.wps.${i}.watch`)}</td><td>${I(`h.wps.${i}.pv`)}</td><td>${I(`h.wps.${i}.note`)}</td>${RM(`h.wps.${i}`)}</tr>`).join('')}</table>
    ${ADD('h.wps', T('WP 줄 추가', 'Add WP'))}
    <div class="nt">당직 단계·P.V는 도구가 제안한 값입니다 — 2/O가 확인하고 고칩니다. 당직 단계 기준표(선장 상비명령)는 출력물에 함께 찍힙니다. 모든 WP에 수심(해도 최소 수심)을 넣습니다 — 넣으면 UKC가 자동 계산되고, 빨간 UKC는 회사 기준 미달입니다.${ecd ? ' ECDIS선은 CATZOC를 고르면 수심 오차(A1 ±0.5 m+1%, A2·B ±1.0 m+2%, C ±2.0 m+5%)를 빼고 계산하며, C·D·U 구간은 빨간색입니다 — 추가 여유 수심을 두고 가능하면 피하십시오.' : ''} Enter the charted depth at every WP; UKC is calculated${ecd ? ' with CATZOC depth uncertainty' : ''}.</div>
    <h3>3. 항로 검토 <small>Route Appraisal</small></h3><h4>항로 점검 결과<small>Route check</small></h4>
    <table><tr>${TH('구분', 'Level', '12%')}${TH('내용', 'Finding')}${TH('조치·확인', 'Action', '34%')}</tr>${(h.chk || []).map((c, i) => `<tr><td>${I(`h.chk.${i}.lv`)}</td><td>${TA(`h.chk.${i}.t`, 1)}</td><td>${TA(`h.chk.${i}.act`, 1)}</td>${RM(`h.chk.${i}`)}</tr>`).join('')}</table>${ADD('h.chk', T('검토 항목 추가', 'Add finding'))}
    <h4>특별 요구사항<small>Specific requirements for voyage</small></h4>
    <table><tr>${TH('항목', 'Item', '28%')}${TH('해당', 'Yes · No', '15%')}${TH('내용·위치', 'Details · position')}</tr>${P.REQ.filter(r => fr || !r[3]).map(([k, x, y, f]) => `<tr><td class="t">${x}${f ? ' (외항)' : ''}<small>${y}</small></td><td>${SE(`h.req.${k}.y`, [['', '—'], ['Y', '예 Yes'], ['N', '아니오 No']])}</td><td>${TA(`h.req.${k}.t`, 1)}</td></tr>`).join('')}</table>
    <h4>기상·해상<small>Weather and sea</small></h4>
    <table><tr>${TH('구간', 'Section')}${TH('시각', 'Time', '22%')}${TH('최대 파고·풍속', 'Max Hs · wind', '22%')}${TH('구분', 'Level', '12%')}<th style="width:3%"></th></tr>${(h.wx || []).map((w, i) => `<tr><td>${I(`h.wx.${i}.sec`)}</td><td>${I(`h.wx.${i}.time`)}</td><td>${I(`h.wx.${i}.mx`)}</td><td>${I(`h.wx.${i}.lv`)}</td>${RM(`h.wx.${i}`)}</tr>`).join('')}
     <tr><td colspan="5"><div class="cks" style="gap:4px 8px"><span>예보 수신 일시 Forecast received at</span><span style="width:240px">${I('h.fcAt')}</span></div></td></tr></table>${ADD('h.wx', T('기상 구간 추가', 'Add section'))}
    <h4>위험요인·예방조치·비상대응<small>Hazards · prevention · emergency response</small></h4>
    <table><tr>${TH('위험요인', 'Hazard', '16%')}${TH('위치·시각', 'Position · time', '22%')}${TH('예방조치', 'Prevention')}${TH('비상대응', 'Emergency response')}<th style="width:3%"></th></tr>${(h.hz || []).map((z, i) => `<tr><td>${TA(`h.hz.${i}.h`, 2)}</td><td>${TA(`h.hz.${i}.pos`, 3)}</td><td>${TA(`h.hz.${i}.prev`, 3)}</td><td>${TA(`h.hz.${i}.emg`, 3)}</td>${RM(`h.hz.${i}`)}</tr>`).join('')}</table>${ADD('h.hz', T('위험요인 추가', 'Add hazard'))}
    <h4>비상 대응 계획<small>Contingency plan — abort point · point of no return · contingency anchorage</small></h4>
    <table><tr>${TH('구간', 'Area', '22%')}${TH('포기 지점 · 회항 불가 지점', 'Abort point · PNR')}${TH('비상 정박지', 'Contingency anchorage', '24%')}${TH('비고', 'Note', '14%')}<th style="width:3%"></th></tr>${(h.ctg || []).map((c, i) => `<tr><td>${TA(`h.ctg.${i}.area`, 2)}</td><td>${TA(`h.ctg.${i}.abort`, 2)}</td><td>${TA(`h.ctg.${i}.anc`, 2)}</td><td data-opt="1">${TA(`h.ctg.${i}.note`, 2)}</td>${RM(`h.ctg.${i}`)}</tr>`).join('')}</table>${ADD('h.ctg', T('비상 대응 구간 추가', 'Add area'))}
    <div class="nt">포기 지점·회항 불가 지점은 항로(항내·협수로 구간)로 제안한 값입니다 — 확인하고 고칩니다. 비상 정박지는 같은 항구·구간의 지난 계획서 값을 가져옵니다. Abort points are suggested from the route; contingency anchorages are reused from previous plans.</div>
    <h4>위치 확인 방법·간격<small>Position fixing method · interval</small></h4>
    <table><tr>${TH('구역', 'Area', '22%')}${TH('방법', 'Method')}${TH('간격', 'Interval', '14%')}<th style="width:3%"></th></tr>${(h.fix || []).map((x, i) => `<tr><td>${I(`h.fix.${i}.ar`)}</td><td>${TA(`h.fix.${i}.how`, 1)}</td><td>${I(`h.fix.${i}.iv`)}</td>${RM(`h.fix.${i}`)}</tr>`).join('')}</table>${ADD('h.fix', T('구역 추가', 'Add area'))}
    <h4>평행 지시선·위험 방위선 (협수로)<small>Parallel indexing · clearing bearings — restricted waters, optional</small></h4>
    <table><tr><td data-opt="1">${TA('h.pi', 2)}</td></tr></table>
    <h3>4. 입출항·통항 정보 <small>Port and Channel</small></h3>
    <table><tr><th style="width:16%"></th>${TH('출항', 'Departure')}${TH('도착', 'Arrival')}</tr>${P.PORTK.map(([k, x, y]) => `<tr>${TH(x, y)}<td>${TA(`h.port.d.${k}`, 1)}</td><td>${TA(`h.port.a.${k}`, 1)}</td></tr>`).join('')}</table>
    <h3>5. UKC·조석·조류 <small>UKC · Tide · Current</small></h3>
    <table><tr>${TH('구간', 'From · to')}${TH('수역', 'Waters', '13%')}${TH('최소 수심', 'Depth m', '9%')}${TH('흘수', 'Draft m', '8%')}${TH('침하', 'Squat m', '8%')}${TH('UKC', 'm', '8%')}${TH('회사 기준', 'Policy', '10%')}${TH('적합', 'OK', '9%')}<th style="width:3%"></th></tr>
     ${(h.ukc || []).map((u, i) => `<tr>${['sec', 'wat', 'depth', 'dr', 'sq'].map(k => `<td>${I(`h.ukc.${i}.${k}`, '', ' readonly class="auto"')}</td>`).join('')}<td class="${u.ok === 'N' ? 'bad' : ''}">${I(`h.ukc.${i}.ukc`, '', ' readonly class="auto"')}</td><td>${I(`h.ukc.${i}.pol`, '', ' readonly class="auto"')}</td><td class="${u.ok === 'N' ? 'bad' : ''}">${I(`h.ukc.${i}.okt`, '', ' readonly class="auto"')}</td><td></td></tr>`).join('') || `<tr><td colspan="9" class="na">${T('2절 WP표에 수심을 넣으면 구간별로 자동으로 채워집니다', 'Filled automatically from the WP table')}</td></tr>`}</table><div class="nt">${T('이 표는 2절 WP표에서 자동으로 만듭니다 — 수역이 같은 구간마다 최소 수심·최소 UKC를 회사 기준과 비교합니다. 고칠 것은 2절에서 고칩니다.', 'Built from the WP table (section 2) — edit depths there.')}</div>
    <h4>조류 <small>Tidal current — 통과 예정 시각 기준 Expected at passing time</small></h4>${RO ? '' : `<div class="rtl tdb keep"><span class="k">🌊 조류 <small>Current</small></span><span class="mt" id="ppCuM">${(h.cur || []).some(c => c.src) ? T('국립해양조사원 예측으로 채움', 'Filled from KHOA') + ' · ' + esc(String(h.curAt || '')) : T('항로 WP 5 nm 안의 조류 예보지점(196곳)을 찾아 통과 시각의 유향·유속을 채웁니다 · 국내 연안만', 'Finds KHOA current stations within 5 nm of WPs (Korean waters)')}</span><span style="flex:1"></span><button type="button" class="btn" id="ppCur">🌊 ${T('조류 자동 채우기', 'Fill current')} <small>KHOA</small></button></div>`}
    <table><tr>${TH('WP', '', '12%')}${TH('조류 예보지점', 'Station')}${TH('거리', 'nm', '7%')}${TH('통과 예정', 'Passing (LT)', '15%')}${TH('유향', 'Set', '9%')}${TH('유속', 'Rate kn', '9%')}${TH('조치', 'Action')}<th style="width:3%"></th></tr>
     ${(h.cur || []).map((c, i) => `<tr><td>${I(`h.cur.${i}.wp`)}</td><td>${I(`h.cur.${i}.st`)}</td><td>${I(`h.cur.${i}.d`)}</td><td>${I(`h.cur.${i}.t`)}</td><td>${I(`h.cur.${i}.dir`)}</td><td class="${parseFloat(c.kn) >= 2 ? 'bad cuB' : ''}">${I(`h.cur.${i}.kn`)}</td><td class="${parseFloat(c.kn) >= 2 ? 'cuB' : ''}">${I(`h.cur.${i}.act`)}</td>${RM(`h.cur.${i}`)}</tr>`).join('')}</table>${ADD('h.cur', T('조류 줄 추가', 'Add row'))}
    <div class="nt">유속 2 kn 이상은 빨간색입니다 — 협수로·좁은 수로에서는 통과 시각 조정이나 속력 여유를 검토합니다. 예보지점과 WP 사이 거리가 멀면 실제 조류와 다를 수 있습니다. Rates ≥ 2 kn are red.</div>
    <div class="nt">조석·조류 상세 계산은 항해계획 계산표(엑셀) 부록 E UKC · F 조석 · G 조류를 사용합니다.</div>
    <h3>6. 브리핑 <small>Bridge Team Briefing</small></h3>
    <table><tr>${TH('일시', 'Date · time', '16%')}<td>${I('h.brf.dt', 'YYYY-MM-DD HH:MM')}</td>${TH('장소', 'Place', '10%')}<td style="width:28%">${I('h.brf.pl')}</td></tr><tr><td colspan="4">${CK('h.brf.c', P.BRF)}</td></tr></table>
    <div class="sgw n5">${P.BSG.map(sgBox).join('')}</div>
    <div class="nt">서명란 직책은 배에 맞게 바꿀 수 있습니다 (예: 2항사 A·B, 3항사) — 「없음」을 고르면 칸이 빠집니다. Ranks can be changed per ship; choose 「없음 None」 to drop a box.</div>
    <h3>7. 육상 검토·승인 <small>Shore Review and Approval</small></h3>
    <table><tr>${TH('검토 의견', 'Comments', '16%')}<td><textarea data-k="h.cmt" rows="3"${(P.ceo() || (!P.OFF() && RO)) ? ' disabled' : ''}>${esc(gv('h.cmt'))}</textarea></td></tr></table>
    <div class="sgw">${['o2', 'ms', 'sp', 'dp'].map(sgBox).join('')}</div>
    <div class="nt">매 항차 출항 전 승인. 서명 순서: 2/O → 선장 → 감독 → D.P (D.P는 선장·감독 서명 후 승인) · Approval before every departure.</div>
    <h3>8. 항해 중 기록 <small>During Voyage</small></h3><h4>항행경보<small>Navigational warnings received</small></h4>
    <table><tr>${TH('No.', '', '6%')}${TH('일시', 'Time', '14%')}${TH('내용', 'Detail')}${TH('적용 해도', 'Chart', '11%')}${TH('조치', 'Measure', '20%')}${TH('서명', 'Sign', '10%')}<th style="width:3%"></th></tr>${(h.nw || []).map((n, i) => `<tr><td>${I(`h.nw.${i}.no`)}</td><td>${I(`h.nw.${i}.dt`)}</td><td>${TA(`h.nw.${i}.cont`, 1)}</td><td>${I(`h.nw.${i}.chart`)}</td><td>${TA(`h.nw.${i}.meas`, 1)}</td><td>${I(`h.nw.${i}.sig`)}</td>${RM(`h.nw.${i}`)}</tr>`).join('')}</table>${ADD('h.nw', T('항행경보 추가', 'Add warning'))}
    <h4>계획 변경 기록<small>Changes to the plan</small></h4>
    <table><tr>${TH('일시', 'Time', '14%')}${TH('변경 내용', 'Change')}${TH('사유', 'Reason', '22%')}${TH('육상 보고', 'Reported', '11%')}${TH('선장', 'Master', '10%')}<th style="width:3%"></th></tr>${(h.chg || []).map((c, i) => `<tr><td>${I(`h.chg.${i}.dt`)}</td><td>${TA(`h.chg.${i}.cont`, 1)}</td><td>${TA(`h.chg.${i}.why`, 1)}</td><td>${I(`h.chg.${i}.rep`)}</td><td>${I(`h.chg.${i}.mst`)}</td>${RM(`h.chg.${i}`)}</tr>`).join('')}</table>${ADD('h.chg', T('변경 기록 추가', 'Add change'))}
    <h3>9. 항차 종료 <small>End of Voyage — plan vs actual</small></h3>
    <table><tr><th style="width:16%"></th>${TH('계획', 'Plan')}${TH('실적', 'Actual')}${TH('차이', 'Difference', '18%')}</tr>${P.ENDK.map(([k, x, y]) => `<tr>${TH(x, y)}<td>${I(`h.end.${k}.p`, k === 'atd' || k === 'ata' ? 'YYYY-MM-DD HH:MM' : '')}</td><td>${I(`h.end.${k}.a`, k === 'atd' || k === 'ata' ? 'YYYY-MM-DD HH:MM' : '')}${(((a.h || {}).end || {})[k] || {}).src ? `<small class="pmsrc">⚓ ${esc(a.h.end[k].src)} 자동 auto</small>` : ''}</td><td>${I(`h.end.${k}.d`)}</td></tr>`).join('')}</table>
    <div class="nt">실제 출항(ATD)·도착(ATA) 시각은 사무실 보정계수 계산에 쓰입니다 — 현지 시각(LT)으로 적습니다.</div>
    <h3>10. 항해 검토 <small>Post-voyage Review (Debrief)</small></h3>
    <table>${[['good', '잘된 점', 'Went well'], ['issue', '문제점·아차사고', 'Issues · near-miss'], ['next', '다음 동일 항차 반영', 'For next same voyage']].map(([k, x, y]) => `<tr>${TH(x, y, '16%')}<td>${TA(`h.dbf.${k}`, 2)}</td></tr>`).join('')}</table>
    <div class="sgw n3">${['e2', 'em', 'es'].map(sgBox).join('')}</div></div>
    <div class="sjbar" id="ppBar">${!NEW && P.canDel(a.id) ? `<button type="button" class="btn dl" id="ppDel" title="${T('이 항해계획서 삭제', 'Delete')}">🗑</button>` : ''}<span class="mu">${NEW ? T('새 항해계획서 — 서식에 바로 작성 · 번호는 저장할 때 자동', 'New — write directly') : RO ? T('보기 전용', 'Read only') : T('칸을 채우고 저장 · 서명은 각 서명 칸에서', 'Fill in and save · sign in each box')}</span><span class="sp"></span>
      <button type="button" class="btn" id="ppLs">☰ ${T('목록', 'List')}</button><button type="button" class="btn" id="ppPr"${NEW ? ` disabled title="${T('저장한 뒤 출력', 'Save first')}"` : ''}>📄 ${T('출력', 'Print')}</button><button type="button" class="btn" id="ppLg"${NEW ? ' disabled' : ''}>🕘 ${T('이력', 'Log')}</button>${RO && !OFFcmt() ? '' : `<button type="button" class="btn sv" id="ppSv">💾 ${T('저장', 'Save')}</button>`}</div>`;
    return s; }
  const OFFcmt = () => P.OFF() && !P.ceo();

  /* ---------- 휴대폰: 요약 · 서명 · 출력 ---------- */
  function mobView(id) { const a = P.get(id); if (!a) return; const h = a.h || {}, g = a.sigs || {}; const o = document.createElement('div'); o.className = 'pm';
    const sg = k => { const x = g[k], who = P.sgWho(k); return `<div class="sgr"><b>${P.SG[k][0]}<small>${x ? esc(x.name || '') + ' · ' + esc(fmtD(x.at0 || x.at)) : esc(P.sgNeed(a, k) || T('서명 전', 'Not signed'))}</small></b>${x && x.img ? `<img src="${x.img}" alt="">` : ''}${who ? `<button class="btn${x ? '' : ' pri'}" data-msg="${k}">${x ? T('다시', 'Re-sign') : '✍ ' + T('서명', 'Sign')}</button>` : ''}</div>`; };
    o.innerHTML = `<button type="button" class="btn pm-bk" data-mx>‹ ${T('목록', 'List')}</button><div class="pc"><div class="r1"><b>${esc(a.ship)}</b><span class="mu">${esc(a.no)}</span><span class="sp"></span><span class="chip ${P.tCls(a)}">${esc(P.tLbl(a))}</span></div>
      <div class="rt">${esc(h.dep && h.dep.p || '—')} → ${esc(h.arr && h.arr.p || '—')}</div>
      <dl><dt>항차 Voy.</dt><dd>${esc(h.voy || '—')}</dd><dt>ETD</dt><dd>${esc(h.dep && h.dep.t || '—')}</dd><dt>ETA</dt><dd>${esc(h.arr && h.arr.t || '—')}</dd><dt>거리 Dist.</dt><dd>${esc(h.arr && h.arr.dist || '—')} nm</dd><dt>적재</dt><dd>${h.load === 'B' ? '공선 Ballast' : '만재 Laden'}${h.cargo ? ' · ' + esc(h.cargo) : ''}</dd><dt>WP</dt><dd>${(h.wps || []).length}개</dd>${h.cmt ? `<dt>검토 의견</dt><dd style="font-weight:400">${esc(h.cmt)}</dd>` : ''}</dl></div>
      <div class="pc"><b>✍ ${T('승인 서명', 'Approval')}</b>${['o2', 'ms', 'sp', 'dp'].map(sg).join('')}</div>
      ${g.dp ? `<div class="pc"><b>✍ ${T('항해 검토 서명', 'Post-voyage review')}</b>${['e2', 'em', 'es'].map(sg).join('')}</div>` : ''}
      <div class="mu" style="margin:0 4px 10px">${T('서식 작성·수정은 PC에서 합니다.', 'Write and edit the form on a PC.')}</div>
      <div class="bt"><button class="btn" data-mx>${T('닫기', 'Close')}</button><button class="btn" data-mp>📄 ${T('출력', 'Print')}</button></div>`;
    document.body.appendChild(o);
    o.querySelectorAll('[data-mx]').forEach(b => b.onclick = () => o.remove()); o.querySelector('[data-mp]').onclick = () => printIt(a);
    o.querySelectorAll('[data-msg]').forEach(b => b.onclick = async () => { const ok = await doSign(a, b.dataset.msg); if (ok) { o.remove(); mobView(id); } }); }

  /* ---------- 동작 ---------- */
  async function doSign(a, k) { if (!P.sgWho(k)) { toast(T('이 계정은 이 칸에 서명할 수 없습니다', 'Not your signature box')); return false; } const need = P.sgNeed(a, k); if (need) { toast(need); return false; }
    const UI = P.UI(); if (!UI || !UI.sigPad) { toast(T('잠시 뒤 다시 해 주세요', 'Try again shortly')); return false; }
    const old = (a.sigs || {})[k], r = await UI.sigPad(P.SG[k][0] + ' · ' + P.SG[k][1], (old || {}).name || P.myNm()); if (!r) return false;
    a.sigs = Object.assign({}, a.sigs || {}, { [k]: P.kpAt(old, r) }); P.ev(a, 'sg', P.SG[k][0] + (old ? ' (다시 서명)' : ''));
    if (k === 'es') a.st = 'closed'; await P.put(a); toast(k === 'dp' ? T('D.P 승인 완료 — 출항할 수 있습니다', 'Approved by D.P') : k === 'es' ? T('항해 검토 완료 — 종결', 'Closed') : T('서명했습니다', 'Signed')); return true; }
  function printIt(a) { const UI = P.UI(), html = P.printHTML(a); if (UI && UI.showForm) return UI.showForm(html, T('항해계획서', 'Passage plan') + ' ' + P.no(a)); const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); } }
  const leave = async go => { if (U.F && U.F.leave) return U.F.leave(go, () => save(true)); go(); };
  async function save(quiet) { const W = S.W; if (!W) return; if (!W.h.voy && !W.h.dep.p && !quiet) { /* 비어도 저장은 됨 */ }
    const NEW = !!W._new; delete W._new; const a = NEW ? W : Object.assign(P.get(W.id) || {}, P.clone(W));
    if (NEW) { a.no = P.make(a.ship).no; P.ev(a, 'create', ''); } else P.ev(a, 'save', '');
    /* 항로 라이브러리 원본과 WP가 달라졌으면 8. 계획 변경 기록에 한 번 남김 */
    { const r = a.h.rt, hs = P.wpHash(a.h); if (r && r.hash && hs !== r.hash && hs !== r.logH) { r.logH = hs; const d = new Date(), p2 = n => String(n).padStart(2, '0');
      (a.h.chg = a.h.chg || []).push({ dt: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`, cont: `WP 수정 — 항로 라이브러리 「${r.nm}」 원본과 다름 (WP ${(a.h.wps || []).length}개) / WPs modified from library route`, why: '', rep: '', mst: '' }); } }
    await P.put(a); S.W = P.clone(a); S.id = a.id; try { U.F && U.F.dirty && U.F.dirty.clear(); } catch (e) { } if (!quiet) { toast(T('저장했습니다', 'Saved') + ' — ' + P.no(a)); draw(); } }
  function openForm(id, draft) { if (phone() && !draft) return mobView(id); if (phone()) { toast(T('항해계획서 작성은 PC에서 합니다', 'Write on a PC')); return; }
    S.view = 'form'; S.id = id || null; S.W = draft || P.clone(P.get(id)); try { U.F && U.F.dirty && U.F.dirty.clear(); } catch (e) { } draw(); window.scrollTo(0, 0); }
  async function newBlank() { const own = !P.OFF() ? P.myShip() : ''; let ship = own || S.ship;
    if (!ship) { toast(T('위 선박 목록에서 선박을 먼저 고르세요', 'Choose a vessel above first')); const x = $('#plShip'); if (x) { x.focus(); try { x.showPicker(); } catch (e) { } } return; } const a = P.make(ship); a._new = 1; openForm(null, a); }
  P.onPlanner = o => { const own = !P.OFF() ? P.myShip() : '', ship = own || o.ship; if (!ship) { toast(T('ETA 플래너 위에서 선박을 먼저 고르세요', 'Choose the vessel first')); return; }
    if (own && o.ship && o.ship !== own) { toast(T('본선 계정은 자기 선박 계획서만 작성합니다', 'Own vessel only')); return; }
    if (phone()) { toast(T('항해계획서 작성은 PC에서 합니다', 'Write on a PC')); return; }
    const pf = P.prefill(ship, o), go = () => { try { if (typeof window.psgGo === 'function') window.psgGo('plan'); } catch (e) { } };
    /* 계획이 바뀌면: 이 배의 열린 계획서(도착 전)가 있으면 그것을 갱신할지 먼저 물음 — 흐름이 끊기지 않게 */
    const cur = P.list().filter(x => x.ship === ship && x.st !== 'closed' && P.turn(x) <= 5 && P.canEdit(x.id)).sort((x, y) => (y.ct || 0) - (x.ct || 0))[0];
    const fresh = () => { const a = P.make(ship, pf.h); a.snap = pf.snap; a._new = 1; go(); openForm(null, a); toast(T('ETA 계산 결과를 서식에 옮겼습니다 — 확인하고 저장하세요', 'Filled from the ETA calculation — check and save')); };
    if (!cur) return fresh();
    choose(cur, pf).then(async k => { if (k === 'new') return fresh(); if (k !== 'upd') return;
      const a = P.clone(cur), h = a.h = Object.assign({}, a.h || {}), n = pf.h, oldEta = (h.arr || {}).t || '', oldD = (h.arr || {}).dist || '';
      h.dep = Object.assign({}, h.dep || {}, { t: n.dep.t || (h.dep || {}).t, spd: n.dep.spd || (h.dep || {}).spd, tz: n.dep.tz || (h.dep || {}).tz, dr: n.dep.dr || (h.dep || {}).dr, p: (h.dep || {}).p || n.dep.p });
      h.arr = Object.assign({}, h.arr || {}, { t: n.arr.t, dist: n.arr.dist, spd: n.arr.spd, tz: n.arr.tz || (h.arr || {}).tz, dr: n.arr.dr || (h.arr || {}).dr, p: (h.arr || {}).p || n.arr.p });
      ['opts', 'wps', 'chk', 'wx', 'fcAt', 'hz', 'ukc', 'dr', 'spd', 'cb', 'sq', 'src'].forEach(k => { if (n[k] != null && !(Array.isArray(n[k]) && !n[k].length)) h[k] = n[k]; });
      if (n.req && n.req.eca) h.req = Object.assign({}, h.req || {}, { eca: n.req.eca });
      h.port = Object.assign({ d: {}, a: {} }, h.port || {}); ['d', 'a'].forEach(sd => { h.port[sd] = Object.assign({}, h.port[sd] || {}); Object.entries(((n.port || {})[sd]) || {}).forEach(([f, v]) => { if (v && !String(h.port[sd][f] || '').trim()) h.port[sd][f] = v; }); });
      const d = new Date(Date.now() + 9 * 3600e3), z = v => String(v).padStart(2, '0'), now = `${d.getUTCFullYear()}-${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}`;
      h.chg = [...(h.chg || []), { dt: now, cont: T(`ETA 플래너 재계산 — ETA ${oldEta || '—'} → ${n.arr.t || '—'} · 거리 ${oldD || '—'} → ${n.arr.dist || '—'} nm`, `Re-calculated — ETA ${oldEta || '—'} → ${n.arr.t || '—'}`), why: '', rep: '', mst: '' }];
      a.snap = Object.assign({}, a.snap || {}, pf.snap); P.ev(a, 'upd', 'ETA 플래너 재계산으로 갱신'); await P.put(a); go(); openForm(a.id);
      toast(T('기존 항해계획서를 새 계산으로 갱신했습니다 — 「8. 계획 변경 기록」에 사유를 적으세요', 'Updated the open passage plan — add the reason in 8. Changes')); }); };
  /* 기존 계획서 갱신 / 새로 작성 / 취소 (앱 확인 창과 같은 모양) */
  function choose(cur, pf) { return new Promise(res => { try { U._askCss && U._askCss(); } catch (e) { } const h = cur.h || {}, sg = Object.keys(cur.sigs || {}).length, x = document.createElement('div'); x.className = 'sjask';
    x.innerHTML = `<div class="sjask-c" role="dialog" aria-modal="true"><div class="sjask-h">${T('계획 변경', 'Plan changed')}<button type="button" data-c aria-label="닫기">✕</button></div>
      <p>${esc(cur.ship)} · <b>${esc(cur.no)}</b> (${esc(P.tLbl(cur))}) ${T('계획서가 열려 있습니다.', 'is open.')}<br>${esc((h.dep || {}).p || '')} → ${esc((h.arr || {}).p || '')} · ETA ${esc((h.arr || {}).t || '—')} → <b>${esc(pf.h.arr.t || '—')}</b></p>
      <p style="font-size:13px;color:#5B6578">${T('갱신하면 개요·코스·WP표·기상·위험요인을 새 계산으로 바꾸고, 「8. 계획 변경 기록」에 한 줄 남깁니다.', 'Update replaces summary, options, WPs, weather and hazards and logs a line in 8. Changes.')}${sg ? '<br>' + T(`서명 ${sg}개는 그대로 둡니다 (변경 이력에 남음).`, `${sg} signatures are kept.`) : ''}</p>
      <div class="sjask-b"><button type="button" data-c>${T('취소', 'Cancel')}</button><button type="button" data-k="new">${T('새로 작성', 'New plan')}</button><button type="button" class="p" data-k="upd">${T('이 계획서 갱신', 'Update this plan')}</button></div></div>`;
    const end = v => { x.remove(); document.removeEventListener('keydown', kd, true); res(v); }, kd = e => { if (e.key === 'Escape') { e.preventDefault(); end(null); } };
    x.onclick = e => { if (e.target === x || e.target.closest('[data-c]')) return end(null); const b = e.target.closest('[data-k]'); if (b) end(b.dataset.k); }; document.addEventListener('keydown', kd, true); document.body.appendChild(x); try { x.querySelector('[data-k=upd]').focus(); } catch (e) { } }); }
  P.onSync = () => { if (S.view === 'list') draw(); };

  function draw() { addCss(); const el = host(); if (!el) return; if (S.view === 'form' && S.W) { el.innerHTML = formHTML(); bindForm(); tocMake(); return; } { const o = document.getElementById('ppToc'); if (o) o.remove(); el.classList.remove('hastoc'); } S.view = 'list'; el.innerHTML = listHTML(); }
  /* PC: 서식 오른쪽에 목차 + 칸 채움 표시 (거의 자동으로 들어가므로 어디가 비었는지만 보이게) · 누르면 그 절로 이동 */
  function tocMake() { const f = $('#ppF'), old = document.getElementById('ppToc'); if (old) old.remove(); if (!f || phone()) return;
    const H = [...f.querySelectorAll(':scope > h3')]; if (!H.length) return; const hp = f.closest('#p-plan'); if (hp) hp.classList.add('hastoc'); H.forEach((h, i) => { h.id = 'pps' + (i + 1); });
    const nav = document.createElement('nav'); nav.id = 'ppToc'; nav.className = 'pptoc'; nav.setAttribute('aria-label', T('목차', 'Contents'));
    const sec = h => { const out = []; let n = h.nextElementSibling; while (n && n.tagName !== 'H3') { out.push(n); n = n.nextElementSibling; } return out; };
    const calc = () => H.map(h => { let tot = 0, ok = 0, sg = 0, sgOk = 0; sec(h).forEach(el => { el.querySelectorAll('input[data-k]:not([type=checkbox]),textarea[data-k],select[data-k]').forEach(x => { tot++; if (String(x.value || '').trim() && x.value !== '—') ok++; });
        el.querySelectorAll('.sgc').forEach(c => { sg++; if (c.classList.contains('y')) sgOk++; }); if (el.matches && el.matches('.sgc')) { sg++; if (el.classList.contains('y')) sgOk++; } });
      const t = (h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.textContent.trim() : h.textContent.trim()) + (h.querySelector('small') ? '\u0001' + h.querySelector('small').textContent.trim() : ''); return { id: h.id, t, tot, ok, sg, sgOk, p: tot ? Math.round(ok / tot * 100) : null }; });
    const emp = () => f.querySelectorAll('input[data-k]:not([type=checkbox]),textarea[data-k],select[data-k]').forEach(x => { const k = x.dataset.k || '', vv = z => String(z.value || '').trim(), m = /^(h\.[a-z]+\.\d+)\./.exec(k), rq = /^h\.req\.([a-z]+)\.t$/.exec(k);
      /* 줄 전체가 빈 표 줄(남는 빈 줄)·「아니오」로 고른 항목의 내용 칸은 노랗게 하지 않음 */
      const rowE = m && ![...f.querySelectorAll(`[data-k^="${m[1]}."]`)].some(z => z.type !== 'checkbox' && vv(z) && vv(z) !== '—'), no = rq && (f.querySelector(`[data-k="h.req.${rq[1]}.y"]`) || {}).value === 'N';
      x.classList.toggle('emp', !rowE && !no && !x.disabled && !x.readOnly && !x.closest('[data-opt]') && (!vv(x) || x.value === '—')); });
    /* 확인 칸: 도구가 채운 값 중 2/O가 맞는지 봐야 하는 칸 (파란색) */
    const CFM = /^h\.(ctg\.\d+\.(area|abort)|fix\.\d+\.\w+|dr|dep\.dr|arr\.dr|brf\.pl|reason|req\.[a-z]+\.(t|y)|chk\.\d+\.act|port\.[da]\.\w+|ukc\.\d+\.\w+|wps\.\d+\.(chart|note)|voy)$/;
    const cfm = () => f.querySelectorAll('input[data-k],textarea[data-k],select[data-k]').forEach(x => x.classList.toggle('cfm', !x.disabled && !x.classList.contains('emp') && CFM.test(x.dataset.k || '') && !!String(x.value || '').trim()));
    /* 「작성·확인할 칸만」: 노랑(작성)·파랑(확인) 칸이 있는 줄과 서명 칸만 남기고, 도구가 채운 고정 내용 줄은 숨김 (서식 순서 그대로) */
    const focus = () => { let on = true; try { on = localStorage.getItem('psp_focus') !== '0'; } catch (e) { } f.classList.toggle('focus', on); f.querySelectorAll('.fhide').forEach(x => x.classList.remove('fhide'));
      const g = f.querySelector('.emplg'); if (g) g.querySelectorAll('[data-fv]').forEach(b => b.classList.toggle('on', (b.dataset.fv === '1') === on));
      const ne = f.querySelectorAll('.emp').length, nc = f.querySelectorAll('.cfm').length, fc = f.querySelector('.fcnt'); if (fc) fc.textContent = `작성 Fill ${ne} · 확인 Check ${nc}`;
      if (!on) return;
      const need = el => !!el.querySelector('.emp,.cfm,.sgc:not(.y),.sgbx') || (el.matches && el.matches('.sgc:not(.y)'));
      f.querySelectorAll('table').forEach(t => { const rows = [...t.querySelectorAll(':scope > tbody > tr, :scope > tr')]; let any = false;
        rows.forEach(r => { const hdr = !r.querySelector('td'); if (hdr) return; if (need(r)) any = true; else r.classList.add('fhide'); });
        if (!any) t.classList.add('fhide'); });
      const H = [...f.querySelectorAll(':scope > h3')]; H.forEach(h => { const seg = []; let n = h.nextElementSibling; while (n && n.tagName !== 'H3') { seg.push(n); n = n.nextElementSibling; }
        seg.forEach(el => { if (el.matches('.emplg,.rtl,.keep')) return; if (el.tagName === 'TABLE' || el.querySelector('table')) { if (el.tagName === 'TABLE' ? el.classList.contains('fhide') : ![...el.querySelectorAll('table')].some(t => !t.classList.contains('fhide')) && !need(el)) el.classList.add('fhide'); } else if (!need(el)) el.classList.add('fhide'); });
        if (seg.every(el => el.classList.contains('fhide'))) h.classList.add('fhide'); }); };
    const paint = () => { emp(); cfm(); const L = calc(), all = L.reduce((x, o) => [x[0] + o.ok, x[1] + o.tot], [0, 0]);
      nav.innerHTML = `<div class="tth">목차 Contents<small>채움 Filled ${all[1] ? Math.round(all[0] / all[1] * 100) : 0}%</small></div>` + L.map(o => { const c = o.p == null ? '' : o.p >= 90 ? 'g' : o.p >= 40 ? 'y' : 'r';
        return `<a href="#${o.id}" data-toc="${o.id}"><span class="tt">${esc(o.t.split('\u0001')[0])}${o.t.includes('\u0001') ? `<em>${esc(o.t.split('\u0001')[1])}</em>` : ''}</span><span class="tb ${c}">${o.p == null ? '' : `<i style="width:${o.p}%"></i>`}</span><small>${o.p == null ? '' : o.ok + '/' + o.tot}${o.sg ? ` · ✍ ${o.sgOk}/${o.sg}` : ''}</small></a>`; }).join(''); };
    { const hd = f.querySelector('.hdr'); if (hd && !f.querySelector('.emplg')) { const g = document.createElement('div'); g.className = 'emplg';
        g.innerHTML = `<span class="fseg" role="group"><button type="button" data-fv="1">작성·확인할 칸만 <small>To do</small></button><button type="button" data-fv="0">전체 서식 <small>Full form</small></button></span><i></i>작성 <small>Fill in</small> <u></u>확인 (도구가 채움) <small>Check · auto-filled</small> <span class="fcnt"></span>`; hd.after(g);
        g.addEventListener('click', e => { const b = e.target.closest('[data-fv]'); if (!b) return; try { localStorage.setItem('psp_focus', b.dataset.fv); } catch (er) { } focus(); }); } }
    const grow = x => { x.style.height = 'auto'; x.style.height = Math.min(x.scrollHeight + 2, 240) + 'px'; }; f.querySelectorAll('textarea').forEach(grow); f.addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA') grow(e.target); });
    paint(); focus(); f.parentNode.appendChild(nav); let tm = 0; f.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(paint, 400); }); f.addEventListener('change', () => { clearTimeout(tm); tm = setTimeout(paint, 200); });
    nav.addEventListener('click', e => { const x = e.target.closest('[data-toc]'); if (!x) return; e.preventDefault(); const h = document.getElementById(x.dataset.toc); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    const io = new IntersectionObserver(E => { E.forEach(en => { if (en.isIntersecting) nav.querySelectorAll('[data-toc]').forEach(z => z.classList.toggle('on', z.dataset.toc === en.target.id)); }); }, { rootMargin: '-80px 0px -70% 0px' });
    H.forEach(h => io.observe(h)); }
  function bindForm() { const f = $('#ppF'); if (!f) return; const W = S.W;
    try { if (U.F && U.F.guard) U.F.guard({ zone: el => !!el.closest('#ppF') }); if (U.F && U.F.track) U.F.track({ zone: el => !!el.closest('#ppF') }); } catch (e) { }
    f.addEventListener('input', e => { const t = e.target; if (!t.dataset.k) return; const k = t.dataset.k; P.sp(W, k, t.value);
      if (k === 'h.dep.dr' || k === 'h.dr') { const o = k === 'h.dr' ? 'h.dep.dr' : 'h.dr'; P.sp(W, o, t.value); const y = f.querySelector(`[data-k="${o}"]`); if (y) y.value = t.value; }
      { const cm2 = k.match(/^h\.cur\.(\d+)\./); if (cm2 && (W.h.cur || [])[+cm2[1]]) W.h.cur[+cm2[1]].src = ''; }
      { const tm2 = k.match(/^h\.wps\.(\d+)\.tide$/); if (tm2 && W.h.wps[+tm2[1]]) { W.h.wps[+tm2[1]].tideSrc = ''; t.closest('td').classList.remove('tdA'); } }
      const zm = k.match(/^h\.wps\.(\d+)\.zoc$/); if (zm) { const c = String((W.h.wps[+zm[1]] || {}).chart || '').trim(); if (c && t.value) { try { const Z = JSON.parse(localStorage.getItem('psp_zoc') || '{}'); Z[c] = t.value; localStorage.setItem('psp_zoc', JSON.stringify(Z)); } catch (er) { } } }
      if (/^h\.(dr|dep\.dr|spd|cb|ukcP|ukcC|wps\.\d+\.(depth|zoc|tide)|ukc\.\d+\.(depth|dr|sq|pol))$/.test(k)) { ukcCalc(W); ukcShow(f, W); } });
    f.addEventListener('change', e => { const t = e.target; if (t.dataset.k) { P.sp(W, t.dataset.k, t.value); if (t.dataset.k === 'h.trade') { draw(); } }
      if (t.dataset.ck) { const k = t.dataset.ck, L = new Set(P.gp(W, k) || []); t.checked ? L.add(t.value) : L.delete(t.value); P.sp(W, k, [...L]); }
      if (t.dataset.rk) { W.h.brf = W.h.brf || {}; W.h.brf.rk = Object.assign({}, P.RKDEF, W.h.brf.rk || {}, { [t.dataset.rk]: t.value }); try { U.F.dirty.set(); } catch (er) { } draw(); return; }
      if (t.dataset.sel != null) { const i = +t.dataset.sel; (W.h.opts || []).forEach((o, j) => { if (o) o.sel = t.checked && j === i ? 1 : 0; }); f.querySelectorAll('[data-sel]').forEach(x => { if (+x.dataset.sel !== i) x.checked = false; }); } });
    f.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.add) { const k = b.dataset.add, L = P.gp(W, k) || []; L.push({}); P.sp(W, k, L); try { U.F.dirty.set(); } catch (er) { } draw(); return; }
      if (b.dataset.rm) { const k = b.dataset.rm, i = +k.split('.').pop(), base = k.split('.').slice(0, -1).join('.'), L = P.gp(W, base) || [];
        const has = Object.values(L[i] || {}).some(v => String(v || '').trim()); if (has && !(await U.ask(T('이 줄을 삭제할까요?', 'Delete this row?'), { ok: T('삭제', 'Delete'), danger: true }))) return; L.splice(i, 1); try { U.F.dirty.set(); } catch (er) { } draw(); return; }
      if (b.dataset.sg) { if (W._new) { toast(T('먼저 저장하세요', 'Save first')); return; } await save(true); const a = P.get(W.id); if (await doSign(a, b.dataset.sg)) { S.W = P.clone(a); draw(); } return; }
      if (b.dataset.sgx) { const k = b.dataset.sgx; if (!(await U.ask(T(`${P.SG[k][0]} 서명을 취소할까요?\n변경 이력에 남습니다.`, 'Cancel this signature?'), { ok: T('서명 취소', 'Cancel signature'), danger: true }))) return;
        await save(true); const a = P.get(W.id); a.sigs = Object.assign({}, a.sigs); delete a.sigs[k]; if (k === 'es') a.st = 'open'; P.ev(a, 'sgx', P.SG[k][0] + ' 서명 취소'); await P.put(a); S.W = P.clone(a); draw(); toast(T('서명을 취소했습니다', 'Signature cancelled')); } });
    const q = id => $('#' + id);
    if (q('ppSv')) q('ppSv').onclick = () => save(false);
    q('ppLs').onclick = () => leave(() => { S.view = 'list'; S.W = null; draw(); });
    if (q('ppBk')) q('ppBk').onclick = () => q('ppLs').click();
    if (q('ppTide')) q('ppTide').onclick = async () => { const h = W.h, L = h.wps || [], b = q('ppTide'), m = q('ppTdM'), sp = parseFloat((h.dep || {}).spd || h.spd), t0 = (s => { const x = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/); return x ? Date.UTC(+x[1], +x[2] - 1, +x[3], +x[4] - 9, +x[5]) : null; })((h.dep || {}).t), tot = parseFloat((L[0] || {}).dtg);
      if (!t0 || !(sp > 0) || !isFinite(tot)) { toast(T('출항 일시·속력·잔여 거리가 있어야 합니다', 'Need ETD, speed and DTG')); return; }
      const has = L.some(w => String(w.tide || '').trim() && !w.tideSrc); if (has && !(await U.ask(T('직접 넣은 조석 값이 있습니다. 덮어쓸까요?', 'Overwrite manual tide values?'), { ok: T('덮어쓰기', 'Overwrite') }))) return;
      const kd = x => { const d = new Date(x + 9 * 3600e3); return d.toISOString().slice(0, 10).replace(/-/g, ''); }, ks = x => new Date(x + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
      const J = L.map((w, i) => { const q2 = P.parsePos(w.pos) || (w.lat != null ? [+w.lat, +w.lon] : null), d = parseFloat(w.dtg); if (!q2 || !isFinite(d)) return null; const t = t0 + (tot - d) / sp * 3600e3; return { i, la: q2[0], lo: q2[1], t, k: null }; }).filter(Boolean);
      const IN = J.filter(j => j.la > 32 && j.la < 39 && j.lo > 124 && j.lo < 132); if (!IN.length) { toast(T('국내 연안 WP가 없습니다 — 조석을 직접 입력하세요', 'No WP in Korean waters')); return; }
      b.disabled = true; m.textContent = T('국립해양조사원에서 받는 중…', 'Fetching…'); let ok = 0, out = 0;
      try { const C = window.__tideDemo || window.SJCLOUD; for (const j of IN) { const r = await C.rpc('sj_tide_ask', { p_lat: j.la, p_lon: j.lo, p_date: kd(j.t) }, 20e3); if (r && r.k) j.k = r.k; }
        const got = {}; for (let n = 0; n < 12 && IN.some(j => j.k && !got[j.k]); n++) { await new Promise(z => setTimeout(z, n ? 1500 : 800)); for (const j of IN) if (j.k && !got[j.k]) { const x = await C.rpc('sj_tide_get', { p_k: j.k }, 15e3); if (x && x.data) got[j.k] = x.data; } }
        for (const j of IN) { const D = got[j.k]; if (!D || !D.length) continue; const ts = ks(j.t); let best = null, bd = 1e15; D.forEach(r => { const z = Math.abs(Date.parse(String(r.obsrvnDt).replace(' ', 'T') + ':00+09:00') - j.t); if (z < bd) { bd = z; best = r; } });
          if (!best || bd > 40 * 60e3) continue; const v = parseFloat(best.slctdHgt); if (!isFinite(v)) continue; const w = L[j.i]; w.tide = (v / 100).toFixed(2); w.tideSrc = 'KHOA'; w.tideAt = ts + ' · ' + (best.obsvtrNm || ''); ok++; }
        out = J.length - IN.length; h.tideAt = ks(Date.now()); } catch (e) { console.error('TIDE', e && e.stack); }
      b.disabled = false; if (!ok) { m.textContent = T('받지 못했습니다 — 서버 연결을 확인하세요', 'Failed'); return; }
      ukcCalc(W); try { U.F.dirty.set(); } catch (er) { } draw(); toast(T(`조석 ${ok}개 WP를 채웠습니다`, `Filled ${ok} WPs`) + (out ? T(` · 국외 ${out}개는 직접 입력`, ` · ${out} outside Korea`) : '')); };
    const CACT = k => k == null ? T('예보 없음 — 본선 조류표·현장 확인', 'No forecast — check tidal stream atlas') : k >= 3 ? T('매우 강한 조류 — 정조 무렵 통과로 시각 조정, 기관 즉시 사용 준비·선장 지휘', 'Very strong — pass near slack water, engine ready, Master on bridge') : k >= 2 ? T('강한 조류 — 통과 시각·속력 여유 검토, 편류 보정·위치 확인 강화', 'Strong — review timing & speed margin, correct for set') : k >= 1 ? T('조류 영향 있음 — 편류 보정, 위치 확인 간격 유지', 'Moderate — allow for set, keep fixing interval') : T('영향 적음 — 통상 당직', 'Weak — normal watch');
    if (q('ppCur')) q('ppCur').onclick = async () => { const h = W.h, L = h.wps || [], b = q('ppCur'), m = q('ppCuM'), sp = parseFloat((h.dep || {}).spd || h.spd), t0 = (s => { const x = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/); return x ? Date.UTC(+x[1], +x[2] - 1, +x[3], +x[4] - 9, +x[5]) : null; })((h.dep || {}).t), tot = parseFloat((L[0] || {}).dtg);
      if (!t0 || !(sp > 0) || !isFinite(tot)) { toast(T('출항 일시·속력·잔여 거리가 있어야 합니다', 'Need ETD, speed and DTG')); return; }
      if ((h.cur || []).some(c => Object.values(c || {}).some(v => String(v || '').trim()) && !c.src) && !(await U.ask(T('직접 넣은 조류 줄이 있습니다. 바꿀까요?', 'Replace manual current rows?'), { ok: T('바꾸기', 'Replace') }))) return;
      const C = window.__tideDemo || window.SJCLOUD, ks = x => new Date(x + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' '), kd = x => ks(x).slice(0, 10).replace(/-/g, ''), dn = (a1, o1, a2, o2) => { const r = Math.PI / 180, x = (o2 - o1) * Math.cos((a1 + a2) / 2 * r), y = a2 - a1; return Math.sqrt(x * x + y * y) * 60; };
      b.disabled = true; m.textContent = T('국립해양조사원에서 받는 중…', 'Fetching…'); let out = [];
      try { const st = ((await C.rpc('sj_kr_get', { p_prefix: 'crst' }, 15e3)) || {}).crst; const ST = st && st.data ? Object.entries(st.data) : []; if (!ST.length) throw new Error('nost');
        const best = {}; L.forEach((w, i) => { const q2 = P.parsePos(w.pos) || (w.lat != null ? [+w.lat, +w.lon] : null), d = parseFloat(w.dtg); if (!q2 || !isFinite(d)) return; const t = t0 + (tot - d) / sp * 3600e3;
          ST.forEach(([c, v]) => { const dd = dn(q2[0], q2[1], v[1], v[2]); if (dd <= 5 && (!best[c] || dd < best[c].dd)) best[c] = { c, nm: v[0], dd, i, t }; }); });
        const B = Object.values(best).sort((x, y) => x.i - y.i || x.dd - y.dd).slice(0, 15);
        for (const x of B) { const k = 'cr:' + x.c + ':' + kd(x.t), r = ((await C.rpc('sj_kr_get', { p_prefix: k }, 15e3)) || {})[k]; const D = r && r.data || []; const hh = ks(x.t + 30 * 60e3).slice(11, 13) + ':00'; const z = D.find(e => e[0] === hh) || null;
          const w = L[x.i], nm2 = String(w.name || '').trim(); out.push({ wp: `WP ${x.i}` + (nm2 && nm2.replace(/\s/g, '').toUpperCase() !== 'WP' + x.i ? ' ' + nm2 : ''), st: x.nm, d: x.dd.toFixed(1), t: ks(x.t), dir: z ? String(z[1]) : '', kn: z ? (z[2] * 0.0194384).toFixed(1) : '', act: CACT(z ? z[2] * 0.0194384 : null), src: 'KHOA' }); } } catch (e) { }
      b.disabled = false; if (!out.length) { m.textContent = T('항로 5 nm 안에 조류 예보지점이 없거나 받지 못했습니다', 'No station within 5 nm'); return; }
      h.cur = out; h.curAt = ks(Date.now()); try { U.F.dirty.set(); } catch (er) { } draw(); toast(T(`조류 ${out.length}곳을 채웠습니다`, `Filled ${out.length} stations`)); };
    if (q('ppRtz')) q('ppRtz').onclick = async () => { const a = S.W, nm = `${(a.ship || 'SHIP').replace(/\s+/g, '_')}_${String((a.h.rt && a.h.rt.nm) || 'route').replace(/[^\w가-힣 .-]+/g, '_').trim()}.rtz`;
      const blob = new Blob([P.rtz(a)], { type: 'application/xml' });
      if (window.showSaveFilePicker) { try { const fh = await showSaveFilePicker({ suggestedName: nm, types: [{ description: 'RTZ route', accept: { 'application/xml': ['.rtz'] } }] }); const w = await fh.createWritable(); await w.write(blob); await w.close(); toast(T('저장했습니다', 'Saved')); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
      const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = nm; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 2000); toast(T('다운로드 폴더에 저장했습니다', 'Saved to Downloads')); };
    /* 새 계획서: 조석·조류를 자동으로 한 번 채움 (2026-12-20) */
    if (W._new && !W._atc && !RO) { W._atc = 1; setTimeout(async () => { try { const b1 = document.getElementById('ppTide'); if (b1 && b1.onclick) await b1.onclick(); const b2 = document.getElementById('ppCur'); if (b2 && b2.onclick) await b2.onclick(); } catch (e) { } }, 600); }
    if (q('ppPr')) q('ppPr').onclick = () => { if (!W._new) printIt(P.get(W.id) || W); };
    if (q('ppLg')) q('ppLg').onclick = () => { try { U.LG.open(P.get(W.id), P.no(W)); } catch (e) { } };
    if (q('ppDel')) q('ppDel').onclick = async () => { if (await P.del(W.id)) { S.view = 'list'; S.W = null; try { U.F.dirty.clear(); } catch (e) { } draw(); } };
    f.querySelectorAll('textarea').forEach(t => { const fit = () => { t.style.height = 'auto'; t.style.height = Math.min(320, t.scrollHeight + 2) + 'px'; }; fit(); t.addEventListener('input', fit); }); }
  document.addEventListener('click', e => { const el = host(); if (!el || !el.contains(e.target)) return;
    const o = e.target.closest('[data-open]'); if (o && S.view === 'list') return openForm(o.dataset.open);
    const st = e.target.closest('[data-st]'); if (st) { S.stf = st.dataset.st; draw(); return; }
    if (e.target.closest('#plNew')) { try { window.psgGo('eta'); } catch (er) { } } });
  document.addEventListener('change', e => { if (e.target.id === 'plShip') { S.ship = e.target.value; draw(); } });
  window.sjLeave = go => S.view === 'form' ? leave(go) : go();
  P.draw = draw; P.view = () => S.view; P.open = id => { S.view = 'form'; openForm(id); };
  P.ready().then(() => draw());
})();
