/* 항해 › 항차 단계 띠·새 창 열기 (2026-12-30 항차 보드 목록은 항해계획서 「현재 항차」 psg_voy.js로 합침)
   단계: ① 항로·계획서(2/O)  ② 브리핑·선장 확인  ③ 육상 검토·승인  ④ 항해 중  ⑤ 종료·검토 (2026-12-29: 항로와 계획서를 한 화면으로 합쳐 여섯 → 다섯)
   자료: 항해계획서(SJPSP) + 운항 모니터링(SJMON.rows). 새로 계산하지 않고 있는 값만 모음. 휴대폰은 해당 없음. */
(() => {
  'use strict';
  const P = window.SJPSP, UI = window.SJUI; if (!P) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (k, e) => k, STG = [['항로·계획서', 'Route & plan · 2/O'], ['브리핑·선장', 'Briefing · Master'], ['육상 검토·승인', 'Shore review'], ['항해 중', 'Under way'], ['종료·검토', 'Close-out']];
  const FOREIGN = n => n === 'KTS WHITE' || n === 'SUNNY QUEEN';
  const short = s => String(s || '').split(' ')[0], kst = t => { if (!t) return ''; const d = new Date(t + 9 * 3600e3), z = n => String(n).padStart(2, '0'); return z(d.getUTCMonth() + 1) + '/' + z(d.getUTCDate()) + ' ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()); };
  const POPOK = () => !(UI && UI.phone && UI.phone()) && !/[?&]pop=1/.test(location.search);
  const stageOf = a => { const t = P.turn(a); return t <= 1 ? 0 : t === 2 ? 1 : t <= 4 ? 2 : t === 5 ? 3 : 4; };   /* 0부터: 0 항로·계획서 … 4 종료·검토 */
  /* ---- 항차 띠: 운항·ETA 플래너·항해계획서 화면 위에 같은 띠 — 지금 보는 배의 항차가 여섯 단계 중 어디인지, 단계를 누르면 그 화면으로 ---- */
  const vb = document.getElementById('vbar'), phone = () => !!(UI && UI.phone && UI.phone()), LSg = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, LSs = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const curOf = n => window.SJVOY ? SJVOY.cur(n) : null;
  const tabNow = () => { const p = document.querySelector('.pane.on'); return p ? p.id.slice(2) : ''; };
  function ctx() { const t = tabNow(); if (t === 'plan') { const W = P.cur && P.cur(); return W ? { t, ship: W.ship, a: W, sg: W.id && P.get(W.id) ? stageOf(W) : 0 } : null; }
    if (t === 'eta') { const n = LSg('eta_app_ship'); if (!n) return null; const a = curOf(n); return { t, ship: n, a, sg: 0, at: a ? stageOf(a) : 0 }; }
    if (t === 'mon') { const n = window.SJMON && SJMON.sel ? SJMON.sel() : ''; if (!n) { window.__vctx = ''; return null; } if (window.__vctx !== n) return null;   /* 선대 지도에서 그냥 배를 고른 것은 지도 보기 — 항차 띠는 보드·단계에서 들어왔을 때만 */ const a = curOf(n); return { t, ship: n, a, sg: a ? stageOf(a) : 0 }; } return null; }
  let vkey = '';
  function vpaint() { if (!vb) return; const c = ctx(), key = c ? [c.t, c.ship, c.a ? c.a.id + ':' + P.turn(c.a) : '', c.sg].join('|') : ''; if (key === vkey) return; vkey = key;
    if (!c) { vb.hidden = true; vb.innerHTML = ''; try { window.fit && fit(); window.SJMON && SJMON.fit && SJMON.fit(); } catch (e) { } return; } const h = c.a ? (c.a.h || {}) : {}, real = c.a ? (c.t === 'eta' ? c.at : c.sg) : 0, here = c.t === 'eta' ? 0 : c.t === 'mon' ? 3 : c.sg;
    vb.hidden = false; vb.innerHTML = `<button type="button" class="bb" data-t="plan" title="항해계획서 목록으로">‹ ${phone() ? '' : '목록'}</button><b>${esc(c.ship)}</b><span class="rt">${c.a ? esc([short((h.dep || {}).p), short((h.arr || {}).p)].filter(Boolean).join(' → ')) + ` <em>${esc(P.no(c.a))}</em>` : '<em>진행 중인 항차 없음</em>'}</span><div class="st">${STG.map((x, i) => `<button type="button" data-vs="${i}" class="${c.a && i < real ? 'dn' : ''}${c.a && i === real ? ' cu' : ''}${i === here ? ' here' : ''}" title="${esc(x[1])}"><i></i>${i + 1} ${x[0]}</button>`).join('')}</div>`; try { window.fit && fit(); window.SJMON && SJMON.fit && SJMON.fit(); } catch (e) { } }
  const vcss = `#vbar .bb{border:1px solid #C9D6E8;background:#fff;border-radius:10px;font:700 13px inherit;font-family:inherit;color:var(--navy);cursor:pointer;white-space:nowrap}#vbar{display:flex;align-items:center;gap:10px;margin:0 0 8px;padding:7px 12px;background:#fff;border:1px solid var(--line);border-radius:12px}#vbar[hidden]{display:none}#vbar>b{font-size:15px;color:var(--navy);white-space:nowrap}#vbar .rt{font-size:13px;color:#475569;font-weight:600;white-space:nowrap}#vbar .rt em{font-style:normal;color:var(--mut);font-weight:500;margin-left:4px}#vbar .bb{padding:5px 10px}
#vbar .st{flex:1;display:grid;grid-template-columns:repeat(5,1fr);gap:5px;min-width:0}#vbar .st button{border:0;background:none;padding:0 0 2px;text-align:left;font:700 11.5px inherit;font-family:inherit;color:#94A3B8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;border-radius:6px}#vbar .st button i{display:block;height:5px;border-radius:3px;background:#E2E8F0;margin-bottom:3px}
#vbar .st button.dn{color:#166534}#vbar .st button.dn i{background:#22C55E}#vbar .st button.cu{color:#1D4ED8}#vbar .st button.cu i{background:#2563EB}#vbar .st button.here{background:#EFF5FF;box-shadow:0 0 0 3px #EFF5FF;color:#14244A}
@media(hover:hover){#vbar .st button:hover{color:#14244A;background:#F5F8FD;box-shadow:0 0 0 3px #F5F8FD}}
html.sj-phone #vbar{gap:6px;padding:6px 8px;margin-bottom:6px}html.sj-phone #vbar .rt{display:none}html.sj-phone #vbar .st button{font-size:0}html.sj-phone #vbar .st button i{height:7px;margin:0}
`;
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
  document.addEventListener('click', e => { if (!(e.target.closest && e.target.closest('[data-bpop]'))) return; const w = window.open('psg.html?t=plan&pop=1', 'sjpv_brd', 'popup=yes,width=1500,height=950'); if (!w) { try { (UI && UI.toast ? UI.toast : alert)('창을 열지 못했습니다 — 브라우저의 팝업 차단을 풀어 주세요'); } catch (er) { } } });
  /* 배 한 척만 따로 열기: 그 배의 항차 화면(지도·서랍·단계 띠)만 있는 창 — 배마다 창 하나씩 */
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-spop]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const n = b.dataset.spop; const w = window.open('psg.html?pop=1&ship=' + encodeURIComponent(n), 'sjpv_s_' + n.replace(/\W/g, '_'), 'popup=yes,width=1200,height=820'); if (!w) { try { (UI && UI.toast ? UI.toast : alert)('창을 열지 못했습니다 — 브라우저의 팝업 차단을 풀어 주세요'); } catch (er) { } } }, true);
  setInterval(vpaint, 700);
  window.SJBRD = { bar: vpaint, info: vinfo, open: vopen };
})();
