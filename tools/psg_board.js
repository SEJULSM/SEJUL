/* 항해 › 항차 보드 (PC) — 배마다 지금 항차 한 장: 어느 단계인지 · 지금 할 일 · 바로 가기
   단계: ① 항로·계획서(2/O)  ② 브리핑·선장 확인  ③ 육상 검토·승인  ④ 항해 중  ⑤ 종료·검토 (2026-12-29: 항로와 계획서를 한 화면으로 합쳐 여섯 → 다섯)
   자료: 항해계획서(SJPSP) + 운항 모니터링(SJMON.rows). 새로 계산하지 않고 있는 값만 모음. 휴대폰은 해당 없음. */
(() => {
  'use strict';
  const P = window.SJPSP, UI = window.SJUI, host = document.getElementById('p-brd'); if (!host || !P) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (k, e) => k, STG = [['항로·계획서', 'Route & plan · 2/O'], ['브리핑·선장', 'Briefing · Master'], ['육상 검토·승인', 'Shore review'], ['항해 중', 'Under way'], ['종료·검토', 'Close-out']];
  const FOREIGN = n => n === 'KTS WHITE' || n === 'SUNNY QUEEN';
  const short = s => String(s || '').split(' ')[0], kst = t => { if (!t) return ''; const d = new Date(t + 9 * 3600e3), z = n => String(n).padStart(2, '0'); return z(d.getUTCMonth() + 1) + '/' + z(d.getUTCDate()) + ' ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()); };
  const POPOK = () => !(UI && UI.phone && UI.phone()) && !/[?&]pop=1/.test(location.search);
  const css = `.bc .r1 .sp{flex:1}.bpo{border:1px solid var(--line);background:#fff;border-radius:8px;width:28px;height:26px;font-size:13px;color:#475569;cursor:pointer;flex:none}@media(hover:hover){.bpo:hover{border-color:#9DBCE6;color:#1D4ED8;transform:translateY(-1px);box-shadow:0 3px 8px rgba(15,23,42,.16)}}#p-brd{max-width:none;padding:6px 16px 20px}.bh{display:flex;align-items:center;gap:10px;margin:2px 0 12px;flex-wrap:wrap}.bh h2{margin:0;font-size:18px;color:var(--navy)}.bh h2 small{font-weight:500;color:var(--mut);font-size:12.5px;margin-left:6px}.bh .sp{flex:1}
.bk{display:flex;gap:6px;flex-wrap:wrap}.bk span{font-size:12px;font-weight:700;border-radius:99px;padding:4px 11px;background:#fff;border:1px solid var(--line);color:#475569}.bk span b{color:var(--navy);margin-right:3px}.bk span.w b{color:#C2410C}.bk span.r b{color:#B91C1C}
.bb{border:1px solid #C9D6E8;background:#fff;border-radius:10px;padding:7px 13px;font:700 13px inherit;font-family:inherit;color:var(--navy);cursor:pointer;transition:transform .12s,box-shadow .12s}.bb.p{background:#2563EB;border-color:#2563EB;color:#fff}
.bg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media(max-width:1180px){.bg{grid-template-columns:1fr}}
.bc{background:#fff;border:1px solid var(--line);border-radius:14px;padding:11px 14px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;transition:transform .12s,box-shadow .12s,border-color .12s}.bc.none{background:#FAFBFD}
.bc .r1{display:flex;align-items:center;gap:7px;min-width:0}.bc .r1 b{font-size:15px;color:var(--navy)}.bc .r1 small{font-size:11px;color:var(--mut);font-weight:600}.bc .rt{font-size:13px;color:#334155;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bc .rt em{font-style:normal;color:var(--mut);font-weight:500}
.tg{font-size:11px;font-weight:800;border-radius:6px;padding:2px 7px;white-space:nowrap}.tg.go{background:#DBEAFE;color:#1E40AF}.tg.n{background:#F1F5F9;color:#64748B}.tg.al{background:#FEE2E2;color:#B91C1C}.tg.ok{background:#DCFCE7;color:#166534}.tg.wn{background:#FFEDD5;color:#C2410C}
.bs{grid-column:1/-1;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:5px}.bs i{display:block;height:6px;border-radius:3px;background:#E2E8F0}.bs i.dn{background:#22C55E}.bs i.cu{background:#2563EB}
.bl{grid-column:1/-1;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;font-size:10.5px;color:#94A3B8;font-weight:600}.bl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bl span.cu{color:#1D4ED8;font-weight:800}.bl span.dn{color:#166534}
.bn{grid-column:1/-1;display:flex;align-items:center;gap:8px;margin-top:6px;padding-top:7px;border-top:1px solid #EEF2F7;font-size:12.5px;color:#334155}.bn .do{font-weight:700;color:var(--navy)}.bn .sp{flex:1}.bn .pb{flex:0 0 120px;height:5px;border-radius:3px;background:#E2E8F0;overflow:hidden}.bn .pb u{display:block;height:100%;background:#3B82F6}
.bft{margin-top:12px;font-size:11.5px;color:var(--mut)}
@media(hover:hover){.bc:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(16,36,60,.12);border-color:#9DBCE6}.bb:hover{transform:translateY(-1px);box-shadow:0 4px 10px rgba(16,36,60,.16)}}`;
  let ROWS = [], busy = false;
  const stageOf = a => { const t = P.turn(a); return t <= 1 ? 0 : t === 2 ? 1 : t <= 4 ? 2 : t === 5 ? 3 : 4; };   /* 0부터: 0 항로·계획서 … 4 종료·검토 */
  function card(o) { const n = o.v.n, plans = P.list().filter(a => a.ship === n && P.turn(a) < 7).sort((x, y) => (y.ct || 0) - (x.ct || 0)), a = plans[0] || null, h = a ? (a.h || {}) : {}, st = o.st || ['', ''];
    const sg = a ? stageOf(a) : 0, tn = a ? P.turn(a) : 0, dp = short((h.dep || {}).p), ap = short((h.arr || {}).p), tot = +((h.arr || {}).dist) || 0, pg = a && tn === 5 && o.rem != null && tot > 0 ? Math.max(0, Math.min(100, Math.round((1 - o.rem / tot) * 100))) : null;
    let todo = '', act = '', go = '';
    if (!a) { todo = '진행 중인 항차가 없습니다'; act = '＋ 새 항차'; go = 'new'; }
    else if (tn === 1) { todo = '항해계획서 작성 · 2/O 서명 전'; act = '계획서 열기'; go = 'plan'; }
    else if (tn === 2) { todo = '브리핑 뒤 선장 확인 서명 대기'; act = '계획서 열기'; go = 'plan'; }
    else if (tn === 3) { todo = '감독 검토 대기'; act = '검토하기'; go = 'plan'; }
    else if (tn === 4) { todo = 'D.P 승인 대기'; act = '검토하기'; go = 'plan'; }
    else if (tn === 5) { todo = '항해 중' + (o.etaE ? ' · ETA ' + kst(o.etaE) : (h.arr || {}).t ? ' · 계획 ETA ' + esc(String(h.arr.t).slice(5)) : ''); act = '지도에서 보기'; go = 'mon'; }
    else { todo = '입항 — 항차 종료 · 항해 검토 작성'; act = '계획서 열기'; go = 'plan'; }
    const when = a ? (tn >= 5 ? '' : (h.dep || {}).t ? 'ETD ' + esc(String(h.dep.t).slice(5)) : '') : '';
    return `<div class="bc${a ? '' : ' none'}" data-bgo="${go}" data-ship="${esc(n)}" data-id="${a ? esc(a.id) : ''}"><div class="r1"><b>${esc(n)}</b><small>${FOREIGN(n) ? '외항' : '내항'}</small>${st[1] ? `<span class="tg ${st[0] === 'go' ? 'go' : 'n'}">${esc(st[1])}</span>` : ''}${o.aln ? `<span class="tg al">⚠ ${o.aln}</span>` : ''}${o.df != null && tn === 5 ? `<span class="tg ${o.df > 2 ? 'wn' : 'ok'}" title="계획 대비">${o.df >= 0 ? '+' : ''}${o.df.toFixed(1)}h</span>` : ''}${POPOK() ? `<span class="sp"></span><button type="button" class="bpo" data-spop="${esc(n)}" title="${esc(n)} 칸만 새 창으로 — 다른 모니터에 띄워 두기">⧉</button>` : ''}</div>
      <div class="rt" style="text-align:right">${a ? `<em>${esc(P.no(a))}</em>` : ''}</div>
      <div class="rt" style="grid-column:1/-1">${a && dp && ap ? `${esc(dp)} → ${esc(ap)}${tot ? ` <em>· ${tot} nm</em>` : ''}${when ? ` <em>· ${when}</em>` : ''}` : `<em>${o.r ? esc(o.r.port || o.r.dest || '위치만 있음') : '위치 없음'}</em>`}</div>
      <div class="bs">${STG.map((x, i) => `<i class="${!a ? '' : i < sg ? 'dn' : i === sg ? 'cu' : ''}"></i>`).join('')}</div>
      <div class="bl">${STG.map((x, i) => `<span class="${!a ? '' : i < sg ? 'dn' : i === sg ? 'cu' : ''}">${i + 1} ${x[0]}</span>`).join('')}</div>
      <div class="bn"><span class="do">${todo}</span>${pg != null ? `<span class="pb"><u style="width:${pg}%"></u></span><span>${pg}%</span>` : ''}<span class="sp"></span><button type="button" class="bb${go === 'new' ? '' : ' p'}" data-bact>${act} ›</button></div></div>`; }
  function draw() { if (!document.getElementById('brdCss')) { const s = document.createElement('style'); s.id = 'brdCss'; s.textContent = css; document.head.appendChild(s); }
    const C = ROWS.map(o => { const a = P.list().filter(x => x.ship === o.v.n && P.turn(x) < 7).sort((x, y) => (y.ct || 0) - (x.ct || 0))[0]; return { o, t: a ? P.turn(a) : 0 }; });
    const cnt = f => C.filter(f).length, k = [['항해 중', cnt(c => c.t === 5), ''], ['작성·서명 대기', cnt(c => c.t === 1 || c.t === 2), 'w'], ['육상 검토·승인 대기', cnt(c => c.t === 3 || c.t === 4), 'w'], ['종료 검토', cnt(c => c.t === 6), ''], ['경보', cnt(c => c.o.aln > 0), 'r'], ['항차 없음', cnt(c => !c.t), '']];
    host.innerHTML = `<div class="bh"><h2>항차 보드<small>Voyages — 배마다 지금 항차와 다음에 할 일</small></h2><div class="bk">${k.filter(x => x[1]).map(x => `<span class="${x[2]}"><b>${x[1]}</b>${x[0]}</span>`).join('')}</div><span class="sp"></span>${(UI && UI.phone && UI.phone()) ? '' : `${/[?&]pop=1/.test(location.search) ? '' : '<button type="button" class="bb" data-bpop title="보드를 새 창으로 빼서 다른 모니터에 띄웁니다">⧉ 따로 열기</button>'}`}<button type="button" class="bb p" data-bnew>＋ 새 항차 <small>New voyage</small></button></div>
      <div class="bg">${ROWS.map(card).join('') || '<div class="bft">선박 목록을 불러오지 못했습니다.</div>'}</div>
      <div class="bft">각 카드의 단추를 누르면 그 단계의 화면으로 갑니다. 계획 대비 지연과 진행 막대는 승인된 항해계획서가 있는 항해 중인 배만 나옵니다. 「선대 지도」는 운항 모니터링입니다.</div>`; }
  async function show() { if (busy) return; busy = true; try { if (P.ready) await P.ready(); ROWS = window.SJMON && SJMON.rows ? await SJMON.rows() : []; } catch (e) { console.warn('board', e); } busy = false; draw(); }
  host.addEventListener('click', e => { const c = e.target.closest('.bc'), nw = e.target.closest('[data-bnew]'); const LSs = (k, v) => { try { localStorage.setItem(k, v); } catch (er) { } };
    if (nw) { if (window.SJWS && SJWS.can()) { const own = !P.OFF() ? P.myShip() : ''; (own ? Promise.resolve(own) : SJWS.pickShip()).then(n => { if (n) SJWS.start(n); }); return; } window.psgGo && psgGo('eta'); return; } if (!c || (!phone() && !e.target.closest('[data-bact]'))) return; if (phone() && c.dataset.bgo === 'new') return; /* 카드 바탕은 보기만 — 단추를 눌러야 열림 (2026-12-29) */ const go = c.dataset.bgo, n = c.dataset.ship, id = c.dataset.id;
    if (go === 'plan' && id) { psgGo('plan'); setTimeout(() => { try { P.open(id); } catch (er) { } }, 60); }
    else if (go === 'mon') { window.__vctx = n; psgGo('mon'); setTimeout(() => { try { SJMON.pick(n); } catch (er) { } }, 900); }
    else if (go === 'new') { LSs('eta_app_ship', n); psgGo('eta'); try { const fw = (document.getElementById('fr') || {}).contentWindow; fw && fw.__psgShip && fw.__psgShip(); } catch (er) { } } });
  /* ---- 항차 띠: 운항·ETA 플래너·항해계획서 화면 위에 같은 띠 — 지금 보는 배의 항차가 여섯 단계 중 어디인지, 단계를 누르면 그 화면으로 ---- */
  const vb = document.getElementById('vbar'), phone = () => !!(UI && UI.phone && UI.phone()), LSg = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, LSs = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const curOf = n => P.list().filter(a => a.ship === n && P.turn(a) < 7).sort((x, y) => (y.ct || 0) - (x.ct || 0))[0] || null;
  const tabNow = () => { const p = document.querySelector('.pane.on'); return p ? p.id.slice(2) : ''; };
  function ctx() { const t = tabNow(); if (t === 'plan') { const W = P.cur && P.cur(); return W ? { t, ship: W.ship, a: W, sg: W.id && P.get(W.id) ? stageOf(W) : 0 } : null; }
    if (t === 'eta') { const n = LSg('eta_app_ship'); if (!n) return null; const a = curOf(n); return { t, ship: n, a, sg: 0, at: a ? stageOf(a) : 0 }; }
    if (t === 'mon') { const n = window.SJMON && SJMON.sel ? SJMON.sel() : ''; if (!n) { window.__vctx = ''; return null; } if (window.__vctx !== n) return null;   /* 선대 지도에서 그냥 배를 고른 것은 지도 보기 — 항차 띠는 보드·단계에서 들어왔을 때만 */ const a = curOf(n); return { t, ship: n, a, sg: a ? stageOf(a) : 0 }; } return null; }
  let vkey = '';
  function vpaint() { if (!vb) return; const c = ctx(), key = c ? [c.t, c.ship, c.a ? c.a.id + ':' + P.turn(c.a) : '', c.sg].join('|') : ''; if (key === vkey) return; vkey = key;
    if (!c) { vb.hidden = true; vb.innerHTML = ''; try { window.fit && fit(); window.SJMON && SJMON.fit && SJMON.fit(); } catch (e) { } return; } const h = c.a ? (c.a.h || {}) : {}, real = c.a ? (c.t === 'eta' ? c.at : c.sg) : 0, here = c.t === 'eta' ? 0 : c.t === 'mon' ? 3 : c.sg;
    vb.hidden = false; vb.innerHTML = `<button type="button" class="bb" data-t="brd" title="항차 보드로">‹ ${phone() ? '' : '보드'}</button><b>${esc(c.ship)}</b><span class="rt">${c.a ? esc([short((h.dep || {}).p), short((h.arr || {}).p)].filter(Boolean).join(' → ')) + ` <em>${esc(P.no(c.a))}</em>` : '<em>진행 중인 항차 없음</em>'}</span><div class="st">${STG.map((x, i) => `<button type="button" data-vs="${i}" class="${c.a && i < real ? 'dn' : ''}${c.a && i === real ? ' cu' : ''}${i === here ? ' here' : ''}" title="${esc(x[1])}"><i></i>${i + 1} ${x[0]}</button>`).join('')}</div>`; try { window.fit && fit(); window.SJMON && SJMON.fit && SJMON.fit(); } catch (e) { } }
  const vcss = `#vbar .bb{border:1px solid #C9D6E8;background:#fff;border-radius:10px;font:700 13px inherit;font-family:inherit;color:var(--navy);cursor:pointer;white-space:nowrap}#vbar{display:flex;align-items:center;gap:10px;margin:0 0 8px;padding:7px 12px;background:#fff;border:1px solid var(--line);border-radius:12px}#vbar[hidden]{display:none}#vbar>b{font-size:15px;color:var(--navy);white-space:nowrap}#vbar .rt{font-size:13px;color:#475569;font-weight:600;white-space:nowrap}#vbar .rt em{font-style:normal;color:var(--mut);font-weight:500;margin-left:4px}#vbar .bb{padding:5px 10px}
#vbar .st{flex:1;display:grid;grid-template-columns:repeat(5,1fr);gap:5px;min-width:0}#vbar .st button{border:0;background:none;padding:0 0 2px;text-align:left;font:700 11.5px inherit;font-family:inherit;color:#94A3B8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;border-radius:6px}#vbar .st button i{display:block;height:5px;border-radius:3px;background:#E2E8F0;margin-bottom:3px}
#vbar .st button.dn{color:#166534}#vbar .st button.dn i{background:#22C55E}#vbar .st button.cu{color:#1D4ED8}#vbar .st button.cu i{background:#2563EB}#vbar .st button.here{background:#EFF5FF;box-shadow:0 0 0 3px #EFF5FF;color:#14244A}
@media(hover:hover){#vbar .st button:hover{color:#14244A;background:#F5F8FD;box-shadow:0 0 0 3px #F5F8FD}}
html.sj-phone #vbar{gap:6px;padding:6px 8px;margin-bottom:6px}html.sj-phone #vbar .rt{display:none}html.sj-phone #vbar .st button{font-size:0}html.sj-phone #vbar .st button i{height:7px;margin:0}
html.sj-phone #p-brd{padding:0 6px 12px}html.sj-phone .bh h2 small,html.sj-phone .bh [data-t=mon] small,html.sj-phone .bh [data-bnew],html.sj-phone .bl,html.sj-phone .bft{display:none}html.sj-phone .bh{margin:0 0 6px;gap:6px}html.sj-phone .bh h2{font-size:15px}html.sj-phone .bk{display:none}html.sj-phone .bb{padding:5px 9px;font-size:12px}
html.sj-phone .bg{grid-template-columns:1fr;gap:5px}html.sj-phone .bc{padding:7px 10px;gap:2px 8px;border-radius:11px;grid-template-columns:minmax(0,auto) minmax(0,1fr)}html.sj-phone .bc .r1 b{font-size:13.5px}
html.sj-phone .bc>.rt:nth-child(2){display:none}html.sj-phone .bc>.rt:nth-child(3){grid-row:2;grid-column:1/-1;font-size:11.5px}html.sj-phone .bc.none>.rt:nth-child(3){display:none}
html.sj-phone .bn{grid-row:1;grid-column:2;margin:0;padding:0;border:0;font-size:11.5px;justify-content:flex-end;min-width:0}html.sj-phone .bn .do{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;color:#475569}html.sj-phone .bn [data-bact],html.sj-phone .bn .sp{display:none}html.sj-phone .bn .pb{flex:0 0 44px}
html.sj-phone .bs{margin-top:3px}html.sj-phone .bs i{height:4px}`;
  { const s = document.createElement('style'); s.textContent = vcss; document.head.appendChild(s); }
  function leaveThen(fn) { if (tabNow() === 'plan' && typeof window.sjLeave === 'function' && P.cur && P.cur()) return window.sjLeave(fn); fn(); }
  if (vb) vb.addEventListener('click', e => { const b = e.target.closest('[data-vs]'); if (!b) return; const c = ctx(); if (!c) return; const i = +b.dataset.vs, n = c.ship, a = c.a && c.a.id && P.get(c.a.id) ? c.a : curOf(n);
    if (i === 0 && !a) return leaveThen(() => { LSs('eta_app_ship', n); psgGo('eta'); try { const fw = (document.getElementById('fr') || {}).contentWindow; fw && fw.__psgShip && fw.__psgShip(); } catch (er) { } });
    if (i === 3) return leaveThen(() => { window.__vctx = n; psgGo('mon'); setTimeout(() => { try { SJMON.pick(n); } catch (er) { } }, 900); });
    if (!a) { try { (UI && UI.toast ? UI.toast : alert)('아직 항해계획서가 없습니다 — ① 항로·계획서에서 먼저 만드세요'); } catch (er) { } return; }
    if (tabNow() === 'plan' && c.a && c.a.id === a.id) return; psgGo('plan'); setTimeout(() => { try { P.open(a.id); } catch (er) { } }, 60); });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#psgTabs [data-t="mon"],#tabsM [data-t="mon"]')) { window.__vctx = ''; vkey = '-'; } }, true);
  /* 선대 지도 서랍에서 쓰는 것: 그 배 항차가 몇 단계인지, 항차 화면 열기 */
  const vinfo = n => { const a = curOf(n); if (!a) return { a: null, txt: '＋ 새 항차' }; const g = stageOf(a); return { a, sg: g, txt: `항차 ${g + 1}/5 · ${STG[g][0]}` }; };
  const vopen = n => { const a = curOf(n); if (!a) { LSs('eta_app_ship', n); psgGo('eta'); return; } if (stageOf(a) === 3) { window.__vctx = n; vkey = '-'; vpaint(); return; } psgGo('plan'); setTimeout(() => { try { P.open(a.id); } catch (er) { } }, 60); };
  /* 보드 따로 열기 (PC): 옆 메뉴 없는 새 창 — 다른 모니터에 띄워 두는 용도, 2분마다 다시 그림 */
  document.addEventListener('click', e => { if (!(e.target.closest && e.target.closest('[data-bpop]'))) return; const w = window.open('psg.html?t=brd&pop=1', 'sjpv_brd', 'popup=yes,width=1500,height=950'); if (!w) { try { (UI && UI.toast ? UI.toast : alert)('창을 열지 못했습니다 — 브라우저의 팝업 차단을 풀어 주세요'); } catch (er) { } } });
  /* 배 한 척만 따로 열기: 그 배의 항차 화면(지도·서랍·단계 띠)만 있는 창 — 배마다 창 하나씩 */
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-spop]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const n = b.dataset.spop; const w = window.open('psg.html?pop=1&ship=' + encodeURIComponent(n), 'sjpv_s_' + n.replace(/\W/g, '_'), 'popup=yes,width=1200,height=820'); if (!w) { try { (UI && UI.toast ? UI.toast : alert)('창을 열지 못했습니다 — 브라우저의 팝업 차단을 풀어 주세요'); } catch (er) { } } }, true);
  if (/[?&]pop=1/.test(location.search)) setInterval(() => { if (tabNow() === 'brd') show(); }, 120e3);
  setInterval(vpaint, 700);
  window.SJBRD = { show, redraw: draw, bar: vpaint, info: vinfo, open: vopen };
  if (host.classList.contains('on')) show();
})();
