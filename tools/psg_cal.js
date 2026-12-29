/* =====================================================================
   세줄앱 「항해」 — 보정계수 (Speed calibration) · 사무실 PC 전용
   · 항해계획서(ETA 플래너로 작성)의 계산 시간과 9. 항차 종료의 실제 ATD·ATA를 비교
   · 항차 계수 = 그때 쓴 보정계수 × 계산 시간 ÷ 실제 시간 (실제 거리를 적었으면 거리 차이만큼 바로잡음)
   · 선박별 만재·공선 제안값 = 쓸 수 있는 항차들의 가운데값 → 관리자가 확인하고 적용
   · 적용하면 세줄앱 선박 제원(calL·calB)에 저장 → ETA 플래너가 바로 씀
   ===================================================================== */
(function () {
  'use strict';
  if (window.SJCAL) return;
  const U = window.SJUI || {}, T = (k, e) => (U.T ? U.T(k, e) : k);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = s => document.querySelector(s), toast = m => { try { U.toast ? U.toast(m) : alert(m); } catch (e) { } };
  const ask = (m, o) => (U.ask ? U.ask(m, o) : Promise.resolve(confirm(m)));
  const admin = () => { try { return U.can && U.can('admin'); } catch (e) { return false; } };
  const LO = 0.7, HI = 1.3, RMIN = 0.75, RMAX = 1.25;   /* 계수 범위 · 이 비율을 벗어난 항차는 대기·표류·묘박이 섞였다고 보고 뺌 */

  const ships = () => { const R = U.ships ? U.ships() : []; const V = U.VES && U.VES.length ? U.VES : R.map(r => r.n); return V.map(n => R.find(r => r.n === n)).filter(Boolean); };
  const tzOf = s => { const m = String(s || '').match(/([+-]?\d{1,2})(?:[:.](\d{1,2}))?/); if (!m) return 9; const h = +m[1]; return h + Math.sign(h || 1) * (m[2] ? +m[2] / 60 : 0); };
  const ltMs = (s, tz) => { const m = String(s || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/); if (!m) return null; return Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) - tz * 3600e3; };
  const hm = h => { if (h == null || !isFinite(h)) return '—'; const m = Math.round(h * 60); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
  const f2 = v => (v == null || !isFinite(v) ? '—' : (+v).toFixed(2));
  const med = A => { if (!A.length) return null; const B = [...A].sort((a, b) => a - b), n = B.length; return n % 2 ? B[(n - 1) / 2] : (B[n / 2 - 1] + B[n / 2]) / 2; };

  /* 항차 하나 → 계수 */
  function voy(a) { const h = a.h || {}, s = a.snap || {}, en = h.end || {}, o = { a, no: a.no || '', from: (h.dep || {}).p || s.dep || '', to: (h.arr || {}).p || s.dst || '', load: (h.load || s.load) === 'B' ? 'B' : 'L', cal: +s.cal || null };
    o.atd = ltMs((en.atd || {}).a, tzOf((h.dep || {}).tz)); o.ata = ltMs((en.ata || {}).a, tzOf((h.arr || {}).tz));
    o.dc = s.start && s.end ? (s.end - s.start) / 3600 : (+s.dur || null); o.da = o.atd && o.ata ? (o.ata - o.atd) / 3600e3 : null;
    const dp = +s.dist || +(h.arr || {}).dist || null, dA = parseFloat((en.dist || {}).a); o.dp = dp; o.dA = isFinite(dA) && dA > 0 ? dA : null;
    o.dr = o.dA && dp && o.dA / dp > 0.8 && o.dA / dp < 1.25 ? o.dA / dp : 1;   /* 실제로 더 멀리 돌았으면 그만큼 시간을 인정 */
    if (!o.dc) o.why = T('ETA 계산 없음', 'no planner calculation'); else if (!o.atd || !o.ata) o.why = T('ATD·ATA 없음', 'ATD/ATA missing'); else if (o.da <= 0) o.why = T('ATA가 ATD보다 빠름', 'ATA before ATD');
    else { o.r = o.dc * o.dr / o.da; o.k = (o.cal || 1) * o.r; if (o.r < RMIN || o.r > RMAX) o.why = T(`차이 너무 큼 (${Math.round((1 / o.r - 1) * 100)}%) — 대기·묘박 섞임?`, 'outlier'); }
    o.ok = !o.why; return o; }

  function data() { const P = window.SJPSP, L = P ? P.list() : []; const out = {};
    ships().forEach(v => { out[v.n] = { v, L: [], B: [] }; });
    L.forEach(a => { if (!out[a.ship] || !a.snap) return; const o = voy(a); if (!o.atd && !o.ata && !o.dc) return; out[a.ship][o.load].push(o); });
    Object.values(out).forEach(x => ['L', 'B'].forEach(k => { x[k].sort((p, q) => (q.atd || 0) - (p.atd || 0)); const ks = x[k].filter(o => o.ok).map(o => o.k); x[k + 'n'] = ks.length; x[k + 's'] = ks.length ? Math.min(HI, Math.max(LO, Math.round(med(ks) * 100) / 100)) : null; }));
    return out; }

  const css = `#p-cal{padding:14px 16px}
.cl-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}.cl-h h2{margin:0;font-size:18px}.cl-h h2 small{font-weight:400;color:var(--mut);font-size:13px;margin-left:6px}
.cl-n{color:var(--mut);font-size:12.5px;line-height:1.55;margin:0 0 12px;max-width:980px}
.cl-t{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}.cl-t>.cl-r:not(.b2):not(.cl-hd){border-top:1px solid #D5DDE8}
.cl-r{display:grid;grid-template-columns:170px 78px 96px 64px 110px 80px 1fr;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid var(--line);font-size:13.5px}
.cl-r.cl-hd{border-top:0;background:#F5F8FC;color:var(--mut);font-size:12px;font-weight:700}
.cl-r.b2{border-top:1px dashed #E3E8EF}.cl-r b{font-weight:800}.cl-r .ld{font-size:12px;font-weight:700;border-radius:6px;padding:2px 8px;justify-self:start}.cl-r .ld.L{background:#E8F0FB;color:#1F64B8}.cl-r .ld.B{background:#EEF2F5;color:#55606E}
.cl-r .sg{font-weight:800;color:#0E7C66}.cl-r .sg.dn{color:#B4541A}.cl-r .mu{color:var(--mut);font-size:12px}
.cl-r .ac{display:flex;gap:6px;justify-content:flex-end;align-items:center}.cl-r .ac input{width:68px;height:32px;border:1px solid var(--line);border-radius:8px;padding:0 8px;text-align:right;font-weight:700}
.cl-r .ac .btn{height:32px;padding:0 12px;font-size:12.5px}
.cl-r.sh{cursor:pointer}.cl-r.sh .nm{display:flex;align-items:center;gap:6px}.cl-r.sh .nm i{font-style:normal;color:var(--mut);font-size:11px;transition:transform .15s}.cl-r.sh.on .nm i{transform:rotate(90deg)}
.cl-v{grid-column:1/-1;background:#FAFBFD;border-top:1px solid var(--line);padding:6px 14px 10px}
.cl-v table{width:100%;border-collapse:collapse;font-size:12.5px}.cl-v th{color:var(--mut);font-weight:700;text-align:left;padding:6px 6px;border-bottom:1px solid var(--line)}.cl-v td{padding:6px;border-bottom:1px solid #EEF1F5}.cl-v td.n{text-align:right;font-variant-numeric:tabular-nums}
.cl-v tr.x td{color:#9AA3AF}.cl-v tr.x td.why{color:#B4541A}.cl-v .nil{color:var(--mut);padding:8px 0}
.cl-v .hist{color:var(--mut);font-size:12px;margin-top:6px}
@media(hover:hover){.cl-r.sh,.cl-v tbody tr{transition:box-shadow .12s,background .12s}.cl-r.sh:hover{background:#F7FAFF;box-shadow:inset 0 0 0 1px #C9DAF2,0 3px 10px rgba(15,23,42,.06)}.cl-v tbody tr:hover td{background:#F2F6FC}
 .cl-r .btn{transition:box-shadow .12s,transform .12s}.cl-r .btn:hover{box-shadow:0 3px 8px rgba(15,23,42,.12);transform:translateY(-1px)}}`;
  let cssOn = false, OPEN = {};
  const cssUp = () => { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); };

  function rows(x) { const v = x.v; let h = '';
    ['L', 'B'].forEach((k, i) => { const cur = +(k === 'L' ? v.calL : v.calB) || 1, sg = x[k + 's'], n = x[k + 'n'], id = v.n + '|' + k, on = !!OPEN[id], ad = admin();
      const df = sg != null ? sg - cur : null;
      h += `<div class="cl-r sh${on ? ' on' : ''}${i ? ' b2' : ''}" data-co="${esc(id)}"><div class="nm">${i === 0 ? `<i>▶</i><b>${esc(v.n)}</b>` : '<i>▶</i>'}</div><span class="ld ${k}">${k === 'L' ? T('만재', 'Laden') : T('공선', 'Ballast')}</span>
        <div><b>×${f2(cur)}</b></div><div class="mu">${n}${T('항차', '')}</div>
        <div>${sg != null ? `<span class="sg${df < 0 ? ' dn' : ''}">×${f2(sg)}</span> <span class="mu">${Math.abs(df) < 0.005 ? T('같음', 'same') : (df > 0 ? '+' : '') + f2(df)}</span>` : `<span class="mu">${T('자료 없음', 'no data')}</span>`}</div>
        <div class="mu">${n >= 3 ? T('충분', 'enough') : n ? T('3항차 이상 권장', 'need ≥ 3') : ''}</div>
        <div class="ac">${ad ? `${sg != null && Math.abs(df) >= 0.005 ? `<button type="button" class="btn p" data-cap="${esc(id)}" data-v="${sg}">${T('제안값 적용', 'Apply')}</button>` : ''}<input type="text" inputmode="decimal" data-cin="${esc(id)}" value="${f2(cur)}" aria-label="${T('보정계수 직접 입력', 'Factor')}"><button type="button" class="btn" data-cset="${esc(id)}">${T('저장', 'Save')}</button>` : ''}</div></div>`;
      if (on) { const L = x[k], H = (v.calH || []).filter(z => z.k === k).slice(-3).reverse();
        h += `<div class="cl-v">${L.length ? `<table><thead><tr><th>${T('계획서', 'Plan')}</th><th>${T('구간', 'Route')}</th><th>ATD</th><th>ATA</th><th class="n">${T('계산', 'Calc.')}</th><th class="n">${T('실제', 'Actual')}</th><th class="n">${T('거리 보정', 'Dist.')}</th><th class="n">${T('그때 계수', 'Used')}</th><th class="n">${T('항차 계수', 'Voyage k')}</th><th>${T('비고', 'Note')}</th></tr></thead><tbody>
          ${L.map(o => `<tr class="${o.ok ? '' : 'x'}"><td>${esc(o.no)}</td><td>${esc(o.from)} → ${esc(o.to)}</td><td>${esc(((o.a.h || {}).end || {}).atd ? o.a.h.end.atd.a || '—' : '—')}</td><td>${esc(((o.a.h || {}).end || {}).ata ? o.a.h.end.ata.a || '—' : '—')}</td>
            <td class="n">${hm(o.dc)}</td><td class="n">${hm(o.da)}</td><td class="n">${o.dr !== 1 ? '×' + o.dr.toFixed(2) : '—'}</td><td class="n">${o.cal ? '×' + f2(o.cal) : '×1.00*'}</td><td class="n"><b>${o.k ? '×' + f2(o.k) : '—'}</b></td><td class="why">${esc(o.why || (o.cal ? '' : T('* 계수 기록 없음 — 1.00으로 봄', '* assumed 1.00')))}</td></tr>`).join('')}</tbody></table>`
          : `<div class="nil">${T('이 상태로 ATD·ATA까지 적힌 항해계획서가 아직 없습니다.', 'No completed voyages yet.')}</div>`}
          ${H.length ? `<div class="hist">${T('최근 변경', 'Changes')}: ${H.map(z => `${new Date(z.at).toLocaleDateString()} ×${f2(z.from)} → ×${f2(z.to)}${z.by ? ' · ' + esc(z.by) : ''}`).join(' / ')}</div>` : ''}</div>`; } });
    return h; }

  function html() { const D = data();
    return (window.psgSub ? window.psgSub('cal') : '') + `<div class="cl-h"><h2>⏱ ${T('ETA 실측기록', 'ETA records')}<small>ETA records · speed factor</small></h2></div>
      <p class="cl-n">${T('항해계획서의 계산 시간과 「9. 항차 종료」의 실제 ATD·ATA를 선박·만재/공선별로 모아 비교하고, 그 결과로 ETA 계산에 쓰는 보정계수(속력 보정)를 제안합니다. 항차 계수 = 그때 쓴 계수 × 계산 시간 ÷ 실제 시간 (실제 거리를 적었으면 거리 차이만큼 바로잡음). 제안값은 쓸 수 있는 항차들의 가운데값이며, 계산과 실제가 25% 넘게 다른 항차(대기·묘박이 섞인 경우)는 뺍니다. 적용하면 선박 제원에 저장되고 다음 ETA 계산에 바로 쓰입니다.', 'Compares calculated passage time with actual ATD/ATA. Suggested factor = median of usable voyages.')}</p>
      <div class="cl-t"><div class="cl-r cl-hd"><span>${T('선박', 'Vessel')}</span><span>${T('상태', 'Loading')}</span><span>${T('지금 계수', 'Current')}</span><span>${T('쓸 수 있는', 'Usable')}</span><span>${T('제안값', 'Suggested')}</span><span></span><span style="text-align:right">${admin() ? T('적용 (관리자)', 'Apply (admin)') : ''}</span></div>
      ${ships().map(v => rows(D[v.n] || { v, L: [], B: [], Ln: 0, Bn: 0, Ls: null, Bs: null })).join('')}</div>`; }

  function show() { const p = $('#p-cal'); if (!p) return; cssUp(); p.innerHTML = html(); }

  async function setK(id, val) { const [ship, k] = id.split('|'), nv = Math.round(+val * 100) / 100;
    if (!isFinite(nv) || nv < LO || nv > HI) return toast(T(`보정계수는 ${LO}~${HI} 사이로 적습니다`, `Factor must be ${LO}–${HI}`));
    const R0 = (U.ships ? U.ships() : []).find(r => r.n === ship); if (!R0) return; const cur = +(k === 'L' ? R0.calL : R0.calB) || 1;
    if (Math.abs(cur - nv) < 0.005) return toast(T('지금 값과 같습니다', 'No change'));
    if (!(await ask(T(`수정하시겠습니까?\n${ship} ${k === 'L' ? '만재' : '공선'} 보정계수 ×${f2(cur)} → ×${f2(nv)}\n저장하면 다음 ETA 계산에 바로 쓰입니다 (다른 기기는 다음 동기화 때).`, `Change ${ship} factor ×${f2(cur)} → ×${f2(nv)}?`), { ok: T('저장', 'Save') }))) { show(); return; }
    const CL = window.SJCLOUD; try { if (!navigator.onLine || !CL || !CL.toolsSet) throw new Error(T('인터넷 연결이 없습니다', 'Offline')); try { await CL.toolsLoad(); } catch (e) { }
      const me = (CL.me && CL.me()) || {}, by = (me.user && me.user.name) || me.name || '', rows = (U.ships ? U.ships() : []).map(r => Object.assign({}, r));
      const r = rows.find(x => x.n === ship); r[k === 'L' ? 'calL' : 'calB'] = nv; r.calH = (r.calH || []).concat([{ at: Date.now(), k, from: cur, to: nv, by }]).slice(-20);
      const o = Object.assign({}, U.toolCfg ? U.toolCfg() : {}); o.ships = Object.assign({}, o.ships || {}, { v: 1, at: new Date().toISOString(), by, rows });
      await CL.toolsSet(o); toast(T('보정계수를 저장했습니다', 'Saved')); show();
    } catch (e) { toast('⚠ ' + (e.message || e)); show(); } }

  document.addEventListener('click', e => { const t = e.target; if (!t.closest || !t.closest('#p-cal')) return;
    const ap = t.closest('[data-cap]'); if (ap) { setK(ap.dataset.cap, ap.dataset.v); return; }
    const sv = t.closest('[data-cset]'); if (sv) { const i = document.querySelector(`[data-cin="${CSS.escape(sv.dataset.cset)}"]`); setK(sv.dataset.cset, i ? i.value : ''); return; }
    if (t.closest('input,button')) return; const r = t.closest('[data-co]'); if (r) { OPEN[r.dataset.co] = !OPEN[r.dataset.co]; show(); } });
  document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.dataset && t.dataset.cin) setK(t.dataset.cin, t.value); });
  addEventListener('sejul-tools', () => { if ($('#p-cal.on')) show(); });

  window.SJCAL = { show, data, voy };
})();
