/* ===== SEJUL 앱 셸 — 앱(PWA) 안에서 도구를 열 때만 =====
   · 모든 도구가 같은 왼쪽 메뉴(ui.js) + 흰 머리글 + 같은 바탕
   · 기기 종류(선박/사무실)·선박·PC 이름·언어·회사 정보·동기화·백업 폴더는 앱 [설정] 한 곳 → 도구 화면의 해당 단추·안내는 숨김
   · 선박 기기 = 자기 선박만 / 사무실 기기 = 선대 전체 (왼쪽 위 '보는 선박')
   · 도구 상태를 요약해 앱 홈 '오늘 할 일'·선대 현황에 보냄 (sejul_sum_pms / sejul_sum_rsk)
   · 앱 홈에서 누른 항목으로 바로 이동 (?go=data-속성 JSON) */
(function () {
  const C = window.SJAPP; if (!C || C.isHub) return; C.shell = true;
  const U = window.SJUI, T = U.T; try { document.documentElement.classList.add('sj-intool'); } catch (e) { }
  const CO0 = { dpaName: 'Noh You Seok', dpaPhone: '+82-10-6588-7959', dpaEmail: 'nohys@sejulsm.com', sqEmail: 'sjsm@sejulsm.com' };
  C.company = () => { let o = {}; try { o = JSON.parse(C.get('company') || '{}') || {}; } catch (e) { } Object.keys(CO0).forEach(k => { if (!o[k]) o[k] = CO0[k]; }); return o; };
  C.mode = () => U.role() === 'office' && U.officeOK() ? 'office' : 'ship';
  const FNOK_ADD = {};
  /* v96.2: 도구에 새로 들어오면 '전체 선박' (사무실) — 선박을 넘겨받은 경우(?go 의 view)만 그 선박 · 새로 고침·뒤로 가기는 그대로 */
  try { if (!new URLSearchParams(location.search).has('bg') && !C.embed && U.role() === 'office') { const nv = (performance.getEntriesByType && (performance.getEntriesByType('navigation')[0] || {}).type) || 'navigate'; let gv = ''; try { gv = (JSON.parse(new URLSearchParams(location.search).get('go') || '{}') || {}).view || ''; } catch (e) { }
      if (nv === 'navigate' && !gv) C.set('view', ''); } } catch (e) { }
  const TOOL = /rsk\.html/.test(location.pathname) ? 'rsk' : 'pms', SUB = TOOL === 'rsk' ? 'rsk' : (window.SJ_SUB = window.SJ_SUB || (['inv', 'cert'].includes(new URLSearchParams(location.search).get('sub')) ? new URLSearchParams(location.search).get('sub') : '')) || 'pms';   /* 재고·구매(inv)·증서·검사(cert)는 계획정비와 같은 묶음·같은 자료 */
  const SUBN = () => ({ pms: T('계획정비', 'Maintenance'), rsk: T('위험성 관리', 'Risk'), inv: T('재고·구매', 'Stores & purchasing'), cert: T('증서·검사', 'Certificates & surveys') })[SUB];
  const BG = new URLSearchParams(location.search).has('bg'); C.bg = BG;   /* 앱 홈이 요약만 만들려고 보이지 않게 연 창 */

  /* ---------- 디자인 ---------- */
  let css = U.css + `
:root{--sjx-bg:var(--sj-sf2,#F7F9FC);--sjx-line:var(--sj-bd,#E1E6EE);--sjx-ink:var(--sj-tx,#1A2233);--sjx-navy:var(--sj-navy,#14244A);--sjx-mut:var(--sj-gry,#8A94A6)}
:root{--bg:var(--sjx-bg)!important;--sj-bg:var(--sjx-bg)!important;--line:var(--sjx-line);--sj-line:var(--sjx-line)}
body{background:var(--sjx-bg)!important;font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif!important}
@media (min-width:900px){
 body{padding-left:var(--sjr-w,248px)!important}
 #top.sj-top,#sjFoot{left:var(--sjr-w,248px)!important}
 #top .sjbar,header.top .bar{background:var(--sj-sf,#FFFFFF)!important;color:var(--sjx-ink)!important;box-shadow:none!important;border-bottom:0!important;min-height:64px!important;padding-left:28px!important;padding-right:28px!important}
 #top .sjbar .logo,header.top .bar .logo{color:var(--sjx-ink)!important;font-size:22px!important;font-weight:800!important}
 #top .sjbar .logo .en{color:var(--sjx-mut)!important;font-size:13px!important;font-weight:500!important}
 #top .sjbar .logo small,header.top .bar .logo small{color:var(--sjx-mut)!important;font-size:12px!important;opacity:1!important}
 #top .sj-tool{background:var(--sj-sf,#FFFFFF)!important;color:var(--sjx-ink)!important;border:1px solid var(--sj-bd2,#C9D1DD)!important}
 #top .sj-tool:disabled{opacity:.45}
 #top .sj-nav,header.top .nav{background:var(--sj-sf,#FFFFFF)!important;border-bottom:1px solid var(--sjx-line)!important;padding-left:18px!important;box-shadow:none!important}
 #top .sj-nav>button,header.top .nav>button{color:var(--sjx-mut)!important;background:transparent!important;border-radius:0!important;box-shadow:none!important;border-bottom:3px solid transparent!important;font-weight:500!important}
 #top .sj-nav>button:hover,header.top .nav>button:hover{color:var(--sjx-ink)!important}
 #top .sj-nav>button.on{color:var(--sjx-navy)!important;border-bottom-color:var(--sjx-navy)!important;font-weight:700!important}
 header.top .nav>button.on{color:var(--sj-org-fg,#B85C00)!important;border-bottom-color:var(--sj-org,#E07A1F)!important;font-weight:700!important}
 .sjx-home{display:none!important}
}
#top .sj-lang,#top .sj-fs,#top .sj-site,#top .sj-ves,header.top #lang,header.top #fsst,header.top .siteSw,header.top #ves,
.mtmode,.mtr:has([data-a=siteSet]),.mtr:has([data-a=lang]),#mtab [data-act^=lang],.sj-sheet [data-act^=lang],.sj-sheet [data-sjsite],[data-act=shipChange],
.sj-card:has([data-sjconf=dpaName]),[data-act=spXlsx],.morebar:has([data-invmore]),[data-act=opsReply],[data-act=opsOpen],[data-act=openShipData],[data-a=dqCopyK],[data-a=dqCopy],[data-a=dqEml],#modal details.dqtxt,#modal .dqres .lbl,#modal .dqres .code,.sj-card.wipe,[data-a=resetAll],[data-a=pcNameReset],#top .sj-nav [data-go=fleet],#top .sj-nav [data-go=settings],#mtab [data-go=fleet],#sjFoot [data-go=fleet],#mtab [data-go=settings],.sj-sheet [data-go=settings],#top .sj-nav>[data-go=fleet],#top .sj-nav>[data-go=settings],#mtab [data-go=settings],.sj-sheet [data-go=settings],.sj-card.wipe,.resetbox,[data-a=delAll],[data-a=resetAll],.sj-card:has(#npw),.card:has(> .grid input[data-b=dpaName]),label:has(> select[data-b=vessel]),.f:has(> select[data-b=vessel]),.f:has(input[data-b=vesselOther]){display:none!important}
.sjx-home{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;background:#ffffff1f;color:var(--sj-on,#FFFFFF);text-decoration:none;font-size:18px;flex:none;margin-right:4px}
.sjx-card{border:1px solid var(--sjx-line);border-radius:14px;background:var(--sj-sf,#FFFFFF);padding:14px 16px;margin-bottom:14px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.sjx-card .tx{flex:1;min-width:220px;font-size:14px;color:var(--sj-tx,#1A2233);line-height:1.55}.sjx-card b{color:var(--sjx-ink);font-size:14px}
.sjx-flt{background:var(--sj-sf,#FFF);border:1px solid var(--sjx-line,#E1E6EE);border-radius:14px;padding:16px 18px}.sjx-flh h2{margin:0;font-size:18px}.sjx-flh small{color:var(--sj-tx2,#4A5568)}.sjx-flw{overflow-x:auto;margin-top:12px}
.sjx-ft{width:100%;border-collapse:collapse;font-size:14px}.sjx-ft th{background:var(--sj-sf2,#F7F9FC);text-align:center;font-weight:700;font-size:13px;padding:9px 8px;border-bottom:1px solid var(--sj-blu-bd,#B5CDEE);white-space:nowrap}.sjx-ft th:first-child,.sjx-ft td:first-child{text-align:left}
.sjx-ft td{padding:10px 8px;border-bottom:1px solid var(--sjx-line,#E1E6EE);text-align:center}.sjx-ft tbody tr[data-sjpick]{cursor:pointer}.sjx-ft tbody tr[data-sjpick]:hover td{background:var(--sj-blu-bg,#E8F0FB)}.sjx-ft .nz{color:var(--sj-red-fg,#C62828)}.sjx-ft .z{color:var(--sj-tx3,#8A94A6)}.sjx-ft tr.tot td{font-weight:800;background:var(--sj-sf2,#F7F9FC)}
@media(max-width:899px){.sjtb-ves{height:32px;margin-right:4px}.sjtb-ves select{max-width:118px;font-size:13px!important}.sjx-flt{padding:12px}.sjx-ft{font-size:13px}.sjx-ft th{white-space:normal}}
.sjx-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:16px}.sjx-pick button{text-align:left;background:var(--sj-sf,#FFFFFF);border:1px solid var(--sjx-line);border-radius:14px;padding:16px;font:inherit;cursor:pointer;min-height:64px}.sjx-pick button:hover{border-color:var(--sj-bd3,#9AA4B2)}.sjx-pick b{display:block;font-size:16px}.sjx-pick small{color:var(--sjx-mut)}.sjx-empty{background:var(--sj-sf,#FFFFFF);border:1px solid var(--sjx-line);border-radius:16px;padding:28px;margin:8px 0;font-size:14px;line-height:1.7;color:var(--sj-tx,#1A2233)}.sjx-empty h2{margin:0 0 6px;font-size:20px;color:var(--sjx-ink)}
.sjx-srv{border:2px solid var(--sj-blu,#1F64B8);background:var(--sj-sf2,#F7F9FC);border-radius:14px;padding:14px 16px;margin:8px 0;font-size:14px;line-height:1.65;color:var(--sj-tx,#1A2233)}.sjx-srv b{font-size:16px}.sjx-srv .btn{margin-top:8px}
.sjx-dd{position:relative;display:inline-block}.sjx-dd>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;user-select:none}.sjx-dd>summary::-webkit-details-marker{display:none}
.sjx-ddm{position:absolute;z-index:60;top:calc(100% + 6px);left:0;min-width:260px;background:var(--sj-sf,#FFFFFF);border:1px solid var(--sjx-line);border-radius:12px;box-shadow:0 12px 30px #0f172a26;padding:6px;display:flex;flex-direction:column;gap:2px}
.sjx-ddm>*{width:100%;justify-content:flex-start!important;text-align:left;border:0!important;background:none!important;box-shadow:none!important;border-radius:8px!important;padding:10px 12px!important;margin:0!important}.sjx-ddm>*:hover{background:var(--sj-sf3,#EEF1F6)!important}
/* 각 도구의 '사용법' 탭 숨김 (내용이 지금 앱과 맞지 않음) */
[data-go=help],button[data-v=help],#mtab [data-v=help]{display:none!important}
.sjx-ddm .sjx-ddh{font-size:12px;color:var(--sjx-mut);padding:6px 12px 2px!important;pointer-events:none}
.sjx-ph{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:2px 0 14px}.sjx-ph h1{margin:0!important;font-size:24px!important;flex:1;min-width:220px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.sjx-ph .sjx-act{display:flex;gap:8px;flex-wrap:wrap}
.sjx-fc{background:var(--sj-sf,#FFFFFF);border:1px solid var(--sjx-line);border-radius:14px;padding:12px 16px;margin:0 0 14px;display:flex;flex-direction:column;gap:10px}.sjx-fc>*{margin:0!important}.sjx-fc>*+*{border-top:1px dashed var(--sj-bd,#E1E6EE);padding-top:10px!important}
#main .hsub,#main p.hsub{color:var(--sjx-mut)!important;font-size:14px!important;margin:-6px 0 14px!important}
#main .btn.prt9,#main [data-act=ckBlankMenu],#main .btn.or,#main .btn.warn:not(.danger){background:var(--sj-sf,#FFFFFF)!important;border:1.5px solid var(--sj-blu,#1F64B8)!important;color:var(--sj-blu-fg,#1D5FAE)!important;font-weight:700!important;font-size:14px!important;padding:8px 16px!important;border-radius:9px!important;margin:0!important;box-shadow:none!important}
#main .btn{border-radius:9px}#main .btn.pri{background:var(--sj-blu,#1F64B8);border-color:var(--sj-blu,#1F64B8)}
#main .chips .chip,#main .chip{border:1.5px solid var(--sj-bd2,#C9D1DD)!important;background:var(--sj-sf,#FFFFFF)!important;border-radius:20px!important;padding:6px 14px!important;font-size:14px!important;color:var(--sj-tx,#1A2233)!important;box-shadow:none!important}
#main .chip b{display:inline-block;min-width:20px;text-align:center;background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-blu-fg,#1D5FAE);border-radius:10px;padding:0 7px;margin-left:4px;font-size:13px}
#main .chip.on{background:var(--sj-blu,#1F64B8)!important;border-color:var(--sj-blu,#1F64B8)!important;color:var(--sj-on,#FFFFFF)!important}#main .chip.on b{background:rgba(255,255,255,.22);color:var(--sj-on,#FFFFFF)}
#main .viewsw{background:var(--sj-sf,#FFFFFF);border:1px solid var(--sjx-line);border-radius:12px;padding:4px;display:inline-flex!important;gap:2px!important;margin:0 0 14px!important}#main .viewsw .lb{padding:0 8px;color:var(--sjx-mut);font-size:13px}
#main .viewsw button{border:0!important;border-radius:9px!important;background:transparent!important;color:var(--sj-tx,#1A2233)!important;font-weight:600!important;padding:8px 14px!important}#main .viewsw button.on{background:var(--sj-blu,#1F64B8)!important;color:var(--sj-on,#FFFFFF)!important}
#main .kpis{gap:10px!important}#main .kp{align-items:flex-start!important;text-align:left!important;min-width:120px!important;padding:12px 14px!important;border:1px solid var(--sjx-line)!important;border-left:4px solid var(--sj-bd2,#C9D1DD)!important;border-radius:12px!important;background:var(--sj-sf,#FFFFFF)!important;box-shadow:none!important}
#main .kp b{font-size:26px!important}#main .kp span{font-size:13px!important;color:var(--sjx-mut)!important}#main .kp.od{border-left-color:var(--sj-red,#D93636)!important}#main .kp.d7{border-left-color:var(--sj-amb,#E0A100)!important}#main .kp.d30{border-left-color:var(--sj-bd3,#9AA4B2)!important}#main .kp.cr{border-left-color:var(--sj-amb,#E0A100)!important;background:var(--sj-sf,#FFFFFF)!important}#main .kp.dn{border-left-color:var(--sj-grn,#2FA36B)!important}
#main .card,#main .tw{border-radius:14px!important;border-color:var(--sjx-line)!important;box-shadow:none!important}
.vesbar{display:none!important}
.sjx-fc{padding:6px 18px!important;gap:0!important}.sjx-fc>.sjx-row{display:grid;grid-template-columns:96px 1fr;gap:12px;align-items:center;padding:12px 0!important}.sjx-fc>.sjx-row+.sjx-row{border-top:1px dashed var(--sj-bd,#E1E6EE)}
.sjx-lb{font-weight:700;font-size:14px;color:var(--sj-tx,#1A2233);display:flex;align-items:center;gap:6px}.sjx-rc{min-width:0}.sjx-rc>*{margin:0!important}
#main .sjx-fc input[type=search],#main .sjx-fc input[type=text]{border:1.5px solid var(--sj-blu,#1F64B8)!important;border-radius:10px!important;min-height:40px}
#main .sjx-seg{display:inline-flex!important;flex-wrap:wrap;gap:0!important;border:1.5px solid var(--sj-blu,#1F64B8);border-radius:10px;overflow:hidden;background:var(--sj-sf,#FFFFFF)}
#main .sjx-seg .chip{border:0!important;border-radius:0!important;border-right:1px solid var(--sj-bd,#E1E6EE)!important;padding:9px 14px!important;color:var(--sj-tx2,#4A5568)!important;font-weight:600}
#main .sjx-seg .chip:last-child{border-right:0!important}#main .sjx-seg .chip.on{background:var(--sj-blu,#1F64B8)!important;color:var(--sj-on,#FFFFFF)!important}
#main .sjx-seg .chip::before{content:'';display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--dot,var(--sj-bd2,#C9D1DD));margin-right:6px;vertical-align:1px}#main .sjx-seg .chip.on::before{background:var(--sj-sf,#FFFFFF)}
.sjx-rc>.dfsub>span.small{display:none}
.sjx-cnt{font-weight:700;font-size:16px;margin:2px 0 8px;color:var(--sj-tx,#1A2233)}
@media (max-width:760px){.sjx-fc>.sjx-row{grid-template-columns:1fr;gap:6px}}
@media (min-width:761px){.sjx-fc.sjx-fc1{flex-direction:row!important;flex-wrap:wrap;align-items:center;gap:8px 14px!important;padding:10px 14px!important}.sjx-fc1>.sjx-row{display:block!important;padding:0!important;border:0!important}.sjx-fc1>.sjx-row:first-child{flex:1 1 520px}.sjx-fc1 .sjx-lb{display:none}.sjx-fc1 .toolbar{display:flex!important;gap:8px!important;flex-wrap:nowrap!important;align-items:center}.sjx-fc1 .toolbar .grow{flex:1 1 200px;min-width:160px}.sjx-fc1 .toolbar select{max-width:190px}#main .sjx-fc1 .sjx-seg .chip{padding:7px 11px!important;font-size:13.5px}#main .sjx-fc1 .sjx-seg .chip b{margin-left:4px}}
#main .opsp{box-shadow:none!important;border:1px solid var(--sjx-line)!important;border-left:4px solid var(--sj-red,#D93636)!important;border-radius:14px!important}
.sjx-card a{background:var(--sjx-navy);color:var(--sj-on,#FFFFFF);text-decoration:none;border-radius:9px;padding:8px 14px;font-weight:700;font-size:14px}
.sjx-hero{display:flex;align-items:center;gap:18px;background:var(--sj-sf,#FFFFFF);border:1px solid var(--sjx-line);border-left:6px solid var(--sj-red,#D93636);border-radius:16px;padding:18px 22px;margin:4px 0 18px}.sjx-hero.ok{border-left-color:var(--sj-grn,#2FA36B)}.sjx-hero .tx{flex:1;min-width:0}.sjx-hero small{display:block;color:var(--sjx-mut);font-size:14px;font-weight:600}.sjx-hero b{display:block;font-size:22px;margin:4px 0 4px;color:var(--sjx-ink)}.sjx-hero em{font-style:normal}.sjx-hero em.r{color:var(--sj-red-fg,#C62828)}.sjx-hero em.y{color:var(--sj-org-fg,#B85C00)}.sjx-hero span{color:var(--sjx-mut);font-size:14px}.sjx-hero .btn{white-space:nowrap;font-size:16px!important;padding:12px 18px!important;background:var(--sj-navy,#14244A)!important;color:var(--sj-on,#FFFFFF)!important;border-radius:12px!important}
@media (max-width:640px){.sjx-hero{flex-direction:column;align-items:stretch;padding:16px}.sjx-hero b{font-size:20px}}
#main .kpu{font-size:13px!important}#main .small,#main small{font-size:max(12.5px,.85em)}
/* 입력 창(팝업) — 위험성 관리와 같은 짜임 */
#mback .modal{border-radius:18px!important;box-shadow:0 24px 60px rgba(15,23,42,.28)!important}
#mback .modal .mh{padding:18px 24px!important;font-size:20px!important;font-weight:800!important;background:var(--sj-sf,#FFFFFF)!important;border-bottom:1px solid var(--sjx-line)!important}
#mback .modal .mb{padding:20px 24px!important}#mback .modal .mf{background:var(--sj-sf2,#F7F9FC)!important;border-top:1px solid var(--sjx-line)!important;padding:12px 24px!important}
#mback .modal .mb label{font-weight:700;color:var(--sj-tx,#1A2233)}
#mback .modal .mb :is(input:not([type=radio]):not([type=checkbox]),select,textarea){border:1.5px solid var(--sj-bd2,#C9D1DD)!important;border-radius:10px!important;min-height:42px;font-size:16px!important}
#mback .modal .mb :is(input,select,textarea):focus{border-color:var(--sj-blu,#1F64B8)!important;box-shadow:0 0 0 3px rgba(47,84,150,.15)!important;outline:0!important}
#mback .modal .dfh{background:var(--sj-sf2,#F7F9FC);border:0!important;border-left:5px solid var(--sj-blu,#1F64B8)!important;border-radius:8px;padding:9px 14px!important;margin:18px 0 12px!important;font-size:16px!important}
@media (max-width:640px){#mback .modal{border-radius:18px 18px 0 0!important}#mback .modal .mh,#mback .modal .mb{padding-left:16px!important;padding-right:16px!important}}
/* 한글이 한 글자씩 끊겨 보이지 않게 (단어 단위 줄바꿈) */
#main,#mback .modal{word-break:keep-all;overflow-wrap:anywhere}
/* 휴대폰: 점검표 항목 줄 — 번호 | 내용, 그 아래 ✓✗ · 비고 */
@media (max-width:640px){
 #mback .ckr,#mback .ckr:has(.ckmv),#main .ckr{grid-template-columns:30px minmax(0,1fr)!important;gap:6px 8px!important;align-items:start!important}
 #mback .ckr>:not(.ckn),#main .ckr>:not(.ckn){grid-column:2!important;min-width:0}
 #mback .ckr .ckseg{justify-self:start}#mback .ckr .ckseg button{min-width:52px;min-height:40px;font-size:16px}#mback .ckr .ckm,#mback .ckr input{width:100%!important}
 #mback .ckpk{grid-template-columns:repeat(2,1fr)!important}#mback .mr .mrsum,#main .mr .mrsum{overflow-x:auto;grid-template-columns:repeat(7,minmax(70px,1fr))!important}
 #mback .modal table{display:block;overflow-x:auto}
 /* 간소화: 설명 문단·출력·엑셀·대량 등록은 PC에서 */
 #main>p.hsub,#main>.info.small,#main .sech,#main .sfitiles,#main section.eql,
 #main [data-act=prt9],#main .prt9,#main .prt9s,#main .sjx-dd,#main .sjx-prt,#main [data-act=ckPrintMenu],#main [data-act=ckBlankMenu],#main [data-act=sfiPrint],#main [data-act=clsPrint],#main [data-act=clsBlank],#main [data-act=monthlyReport],
 #main .sjx-ph [data-act=eqAdd],#main .sjx-ph [data-act=calAdd],#main .sjx-ph [data-act=clsNew],#main .sjx-ph [data-act=spNew],#main [data-act=sfiAdd]{display:none!important}
 #main .sjx-row:has([data-act=ckBlankMenu]):not(:has(input,select)),#main .sjx-fc:has([data-act=ckBlankMenu]):not(:has(input,select)){display:none!important}
 #main h1{font-size:22px!important}#main .sjx-ph{margin-bottom:6px}
 .sjx-pcnote{display:block!important}
}
.sjx-pcnote{display:none;font-size:13px;color:var(--sj-tx2,#4A5568);background:var(--sj-blu-bg,#E8F0FB);border-radius:10px;padding:8px 12px;margin:0 0 12px}
/* 도구 자체 큰 머리말(계획정비 시스템 · 위험성 관리 도구) 숨김 — 왼쪽 메뉴·홈 머리말이 대신함 */
html body #top .sjbar,html body header.top .bar{display:none!important}
.sjh-crew{margin:0 0 12px}.sjh-crew>*{margin:0!important}
#main>.sjh,.sjh{padding-top:4px}
/* 목록 표 — 홈·SFI 화면과 같은 흰 카드 · 옅은 머리줄 */
#main .tw{background:var(--sj-sf,#FFFFFF);border:1px solid var(--sjx-line);border-radius:14px}
#main table.g thead th,#main table.g>tr:first-child>th{background:var(--sj-sf2,#F7F9FC)!important;color:var(--sj-tx2,#4A5568)!important;font-weight:700!important;font-size:13px!important;border-bottom:1px solid var(--sj-bd,#E1E6EE)!important;text-transform:none}
#main table.g tbody tr:hover>td{background:var(--sj-sf2,#F7F9FC)}
/* ===== 도구 안 탭 줄: 도구 이름표 · 아이콘 · 숫자 · 고른 탭은 남색 알약 · 더보기(PC) · 전체 메뉴(휴대폰) ===== */
html body #top .sj-nav,html body header.top #nav{display:flex!important;align-items:center!important;gap:4px!important;flex-wrap:nowrap!important;background:var(--sj-sf,#FFFFFF)!important;border-bottom:1px solid var(--sj-bd,#E1E6EE)!important;box-shadow:0 2px 8px rgba(15,23,42,.06)!important;padding:8px 14px!important;overflow:visible}
html body #top .sj-nav>button,html body header.top #nav>button,html body .sjtb-more .sjtb-mm>button{display:inline-flex!important;align-items:center!important;gap:6px!important;flex:0 0 auto!important;white-space:nowrap!important;color:var(--sj-tx,#1A2233)!important;background:transparent!important;border:0!important;border-radius:9px!important;padding:8px 12px!important;font-size:14px!important;font-weight:600!important;box-shadow:none!important;margin:0!important;line-height:1.2!important}
html body #top .sj-nav>button:hover,html body header.top #nav>button:hover{background:var(--sj-sf2,#F7F9FC)!important;color:var(--sj-tx,#1A2233)!important}
html body #top .sj-nav>button.on,html body header.top #nav>button.on{background:var(--sj-navy,#14244A)!important;color:var(--sj-on,#FFFFFF)!important;font-weight:800!important;border:0!important}
.sjtb-ic{display:inline-flex;opacity:.8}button.on .sjtb-ic{opacity:1}
.sjtb-n{font-size:11.5px;font-weight:800;border-radius:9px;padding:0 7px;line-height:18px;background:var(--sj-red,#D93636);color:#fff}.sjtb-n.y{background:var(--sj-amb,#E0A100);color:var(--sj-tx,#1A2233)}.sjtb-n.b{background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-tx,#1A2233)}button.on .sjtb-n.b{background:var(--sj-sf,#FFFFFF)}button.on .sjtb-n:not(.y):not(.b){box-shadow:0 0 0 1.5px #fff}
.sjtb-id{display:inline-flex;align-items:center;gap:8px;padding:4px 14px 4px 2px;margin-right:6px;border-right:1px solid var(--sj-bd,#E1E6EE);font-weight:800;font-size:16px;color:var(--sj-tx,#1A2233);white-space:nowrap;flex:none}.sjtb-id i{width:28px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-style:normal}
.sjtb-id.pms i{background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-tx,#1A2233)}.sjtb-id.rsk i{background:var(--sj-org-bg,#FFF0E0);color:var(--sj-org-fg,#B85C00)}
.sjtb-more{position:relative;margin-left:auto;flex:none}.sjtb-more>summary{list-style:none;cursor:pointer;padding:8px 12px;border-radius:9px;font-weight:700;font-size:14px;color:var(--sj-tx,#1A2233);white-space:nowrap}.sjtb-more>summary::-webkit-details-marker{display:none}.sjtb-more>summary:hover{background:var(--sj-sf2,#F7F9FC)}.sjtb-more.on>summary{background:var(--sj-navy,#14244A);color:var(--sj-on,#FFFFFF)}
.sjtb-mm{position:absolute;right:0;top:calc(100% + 6px);z-index:60;background:var(--sj-sf,#FFFFFF);border:1px solid var(--sj-blu-bd,#B5CDEE);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.15);padding:6px;min-width:220px;display:flex;flex-direction:column}.sjtb-mm>button{width:100%;justify-content:flex-start}.sjtb-mm>button.on{background:var(--sj-navy,#14244A)!important;color:var(--sj-on,#FFFFFF)!important}
.sjtb-all{display:none}
html body #top .sj-nav>button[data-go=help],html body #top .sj-nav>button[data-go=settings],html body header.top #nav>button[data-v=help],html body header.top #nav>button[data-v=settings],html body #top .sj-nav>button.sjtb-all,html body header.top #nav>button.sjtb-all{display:none!important}
@media (max-width:899px){
 html body #top .sj-nav>button.sjtb-all,html body header.top #nav>button.sjtb-all{display:flex!important;position:fixed!important;right:0!important;width:56px!important;height:50px!important;padding:0 8px 0 0!important;align-items:center!important;justify-content:flex-end!important;border:0!important;border-radius:0!important;background:linear-gradient(90deg,rgba(255,255,255,0),var(--sj-sf,#FFFFFF) 40%)!important}
 html body #top .sj-nav,html body header.top #nav{padding:8px 52px 8px 10px!important;overflow-x:auto!important;gap:6px!important;position:relative}
 html body #top .sj-nav>button,html body header.top #nav>button{border:1px solid var(--sj-blu-bd,#B5CDEE)!important;border-radius:18px!important;padding:7px 12px!important;font-size:14px!important}
 html body #top .sj-nav>button.on,html body header.top #nav>button.on{border-color:var(--sj-blu,#1F64B8)!important}
 .sjtb-id{display:none}.sjtb-more{display:contents}.sjtb-more>summary{display:none}.sjtb-more .sjtb-mm{display:contents}
 .sjtb-all{display:flex;position:fixed;right:0;width:52px;height:52px;align-items:center;justify-content:center;background:linear-gradient(90deg,rgba(255,255,255,0),var(--sj-sf,#FFFFFF) 35%);border:0;z-index:5;cursor:pointer;color:var(--sj-tx,#1A2233)}
 .sjtb-all span{display:flex;width:34px;height:34px;border-radius:10px;border:1px solid var(--sj-blu-bd,#B5CDEE);background:var(--sj-sf,#FFFFFF);align-items:center;justify-content:center}
}
.sjtb-sh{position:fixed;inset:0;z-index:2100}.sjtb-sh[hidden]{display:none}.sjtb-sh .bg{position:absolute;inset:0;background:rgba(15,23,42,.45)}.sjtb-sh .pn{position:absolute;left:0;right:0;bottom:0;background:var(--sj-sf,#FFFFFF);border-radius:18px 18px 0 0;padding:10px 12px calc(16px + env(safe-area-inset-bottom));max-height:80vh;overflow:auto;font-family:'Pretendard','Noto Sans KR','Malgun Gothic',system-ui,sans-serif}
.sjtb-sh h3{margin:6px 6px 10px;font-size:18px;display:flex;align-items:center}.sjtb-sh h3 button{margin-left:auto;border:0;background:var(--sj-sf2,#F7F9FC);border-radius:50%;width:34px;height:34px;font-size:16px}
.sjtb-sh .pn>button.it{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--sj-bd,#E1E6EE);background:none;padding:14px 10px;font:inherit;font-size:16px;font-weight:700;color:var(--sj-tx,#1A2233);cursor:pointer}.sjtb-sh .pn>button.it.on{background:var(--sj-blu-bg,#E8F0FB);box-shadow:inset 4px 0 0 var(--sj-amb,#E0A100)}.sjtb-sh .pn>button.it .sjtb-n{margin-left:auto}
/* 이전/다음 막대 없앰 (위 탭·왼쪽 메뉴로 이동) · 실행 취소 단추는 저장 알림의 [되돌리기]로 · 위험성 관리 '설정' 탭은 앱 설정으로 */
#sjFoot{display:none!important}#top .sj-nav [data-go=help],#nav [data-v=help],#mtab [data-v=help],#mtsheet [data-v=help],#drawer [data-go=help],#drawer [data-v=help]{display:none!important}#top .sj-tool[data-act=undo],#top .sj-tool[data-act=redo]{display:none!important}#nav [data-v=settings],#mtab [data-v=settings]{display:none!important}
#toasts .toast button:not(.tx){white-space:nowrap;flex:none;background:var(--sj-amb,#E0A100)!important;color:var(--sj-tx,#1A2233)!important;border:0!important;border-radius:8px!important;font-weight:800!important;padding:5px 12px!important}
@media (max-width:899px){
 html body #top .sjbar,html body header.top .bar,html body #mtab,html body #mtsheet{display:none!important}
 html body #top.sj-top,html body header.top{top:54px!important}html.sj-hasupd #top.sj-top,html.sj-hasupd header.top{top:100px!important}
 html body #top .sj-nav,html body header.top .nav,html body header.top #nav{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;background:var(--sj-sf,#FFFFFF)!important;border-bottom:1px solid var(--sj-bd,#E1E6EE)!important;padding:0 6px!important;scrollbar-width:none;box-shadow:none!important;gap:0!important}
 #top .sj-nav::-webkit-scrollbar,header.top .nav::-webkit-scrollbar{display:none}
 #top .sj-nav>button,header.top .nav>button{flex:0 0 auto!important;white-space:nowrap;color:var(--sj-tx2,#4A5568)!important;background:transparent!important;border:0!important;border-bottom:3px solid transparent!important;border-radius:0!important;padding:13px 12px 10px!important;font-size:16px!important;font-weight:600!important;box-shadow:none!important}
 #top .sj-nav>button.on,header.top .nav>button.on{color:var(--sj-tx,#1A2233)!important;border-bottom-color:var(--sj-blu,#1F64B8)!important;font-weight:800!important}
 #top .sj-nav .sj-site{display:none!important}
 html body #toasts{top:auto!important;bottom:84px!important;left:10px!important;right:10px!important}html body{padding-top:54px!important;padding-bottom:84px!important}html.sj-hasupd body{padding-top:100px!important}html body #foot{bottom:66px!important}#drawer{bottom:66px!important}#selbar{bottom:66px!important}
}`;
  css += `
html body .sjx-hid,html body header.top #nav>button.sjx-hid,html body #nav button.sjx-hid{display:none!important}
/* 상세 보기 규칙: 한 화면으로 끝나는 것(작업·장비·결함 상세) = 오른쪽 서랍 / 단계가 있는 문서(위험성 평가·PTW·MoC) = 전체 페이지 — 머리 모양은 같게 */
#drawer .dh{padding:16px 20px 12px!important;border-bottom:1px solid var(--sj-blu-bd,#B5CDEE)!important;background:var(--sj-sf,#FFFFFF)!important}#drawer .dh>div>div[style*='font-size:18px']{font-size:20px!important;font-weight:800!important;color:var(--sj-tx,#1A2233);line-height:1.35}#drawer .dh .x{font-size:22px!important;color:var(--sj-tx2,#4A5568)!important}#drawer .df{background:var(--sj-sf2,#F7F9FC)!important;border-top:1px solid var(--sj-blu-bd,#B5CDEE)!important;padding:12px 20px!important}



@media (min-width:900px){html body .modal-bg{left:var(--sjr-w,248px)!important;width:auto!important;right:0!important}html body .modal-bg .modal{max-width:calc(100vw - var(--sjr-w,248px) - 42px)!important}}
@media (min-width:900px){html body #mback{left:var(--sjr-w,248px)!important;width:auto!important;right:0!important}html body #mback .modal{max-width:calc(100vw - var(--sjr-w,248px) - 42px)!important}}
`;
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  /* 도구가 앱 설정(선박·사무실)을 적용할 때까지 내용 숨김 — 예전 모양·다른 선박이 잠깐 보이는 것 방지 */
  const wait = document.createElement('style'); wait.id = 'sjxWait'; wait.textContent = 'body>*:not(.sjr):not(.sjmob){visibility:hidden!important}body{background:var(--sj-sf2,#F7F9FC)!important}'; (document.head || document.documentElement).appendChild(wait);
  /* 불러오는 동안 보이는 화면 (빈 화면 대신) */
  if (!BG) { const l = document.createElement('div'); l.id = 'sjxLoad'; const nm = SUBN();
    l.innerHTML = `<style>#sjxLoad{position:fixed;inset:0;z-index:890;background:var(--sj-bg,#F3F5F9);font-family:'Pretendard','Noto Sans KR','Malgun Gothic',system-ui,sans-serif;padding:26px 28px;overflow:hidden;transition:opacity .2s}@media (min-width:900px){#sjxLoad{left:var(--sjr-w,248px)}}@media (max-width:899px){#sjxLoad{top:54px;bottom:66px;padding:18px 16px}}#sjxLoad .lb{display:flex;align-items:center;gap:10px;color:var(--sj-tx2,#4A5568);font-size:13px;font-weight:600;margin-bottom:18px}#sjxLoad .lb u{width:14px;height:14px;border-radius:50%;border:2px solid var(--sj-blu-bd,#B5CDEE);border-top-color:var(--sj-blu,#1F64B8);animation:sjxsp .8s linear infinite}#sjxLoad i{display:block;border-radius:10px;background:linear-gradient(90deg,var(--sj-sf3,#EEF1F6) 0,var(--sj-bd,#E1E6EE) 40%,var(--sj-sf3,#EEF1F6) 80%) 0 0/200% 100%;animation:sjxsk 1.2s linear infinite}#sjxLoad .t{height:14px;width:180px;margin-bottom:10px}#sjxLoad .h{height:30px;width:260px;margin-bottom:22px}#sjxLoad .hero{height:110px;margin-bottom:14px;border-radius:14px}#sjxLoad .k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:14px}#sjxLoad .k i{height:84px;border-radius:12px}#sjxLoad .c{display:grid;grid-template-columns:2fr 1fr;gap:14px}#sjxLoad .c i{height:260px;border-radius:12px}@media (max-width:899px){#sjxLoad .c{grid-template-columns:1fr}}@keyframes sjxsp{to{transform:rotate(360deg)}}@keyframes sjxsk{to{background-position:-200% 0}}@media (prefers-reduced-motion:reduce){#sjxLoad *{animation:none!important}}</style><div class="lb" role="status"><u></u>${nm} ${T('불러오는 중…', 'loading…')} <small style="font-weight:400;color:var(--sj-tx3,#6B7588)">${T('처음 열 때는 몇 초 걸릴 수 있습니다', 'The first open can take a few seconds')}</small></div><i class="t"></i><i class="h"></i><i class="hero"></i><div class="k"><i></i><i></i><i></i><i></i><i></i></div><div class="c"><i></i><i></i></div>`;
    /* PC: 지난번에 본 같은 화면을 먼저 보여 줌 (같은 탭에서 도구를 오갈 때) — 도구가 준비되면 실제 화면으로 바뀜. 누를 수는 없음(잠깐) */
    let snap = null; const snapKey = () => 'sejul_snap|' + TOOL + '|' + SUB + '|' + (location.hash.replace(/^#\/?/, '').replace(/^home$/, '')) + '|' + (C.get('view') || '') + '|' + (C.get('vessel') || '') + '|' + (C.get('theme') || '') + '|' + (C.get('lang') || '');
    try { if (!(U.phone && U.phone())) snap = JSON.parse(sessionStorage.getItem(snapKey()) || 'null'); } catch (e) { }
    /* 위쪽 탭 줄은 지난번 모양(이 기기에 저장)으로 바로 그림 → 처음 열 때도 탭 줄이 깜빡이지 않고, 아래 내용만 불러오는 중 표시 */
    const topKey = () => 'sejul_topbar|' + TOOL + '|' + SUB + '|' + ((U.phone && U.phone()) || innerWidth < 900 ? 'm' : 'p') + '|' + (C.get('lang') || '') + '|' + (C.get('role') || '') + '|' + (C.get('theme') || '');
    if (!(snap && snap.main)) { let tb = null; try { tb = JSON.parse(localStorage.getItem(topKey()) || 'null'); } catch (e) { }
      if (tb && tb.top) { const sk = l.innerHTML.replace(/^<style>[\s\S]*?<\/style>/, ''), css = l.innerHTML.match(/^<style>[\s\S]*?<\/style>/)[0];
        l.innerHTML = css + `<style>#sjxLoad.tbar{padding:0}#sjxLoad.tbar .sjxB{padding:26px 28px}@media (max-width:899px){#sjxLoad.tbar .sjxB{padding:18px 16px}}#sjxLoad.tbar .sjxT *{pointer-events:none!important;animation:none!important;transition:none!important}</style><${tb.tt || 'div'} class="sjxT ${tb.tc || ''}" ${tb.th ? `style="height:${tb.th}px;min-height:${tb.th}px;max-height:${tb.th}px;overflow:hidden;box-sizing:border-box;position:relative;top:0"` : ''} inert>${tb.top}</${tb.tt || 'div'}><div class="sjxB">${sk}</div>`; l.classList.add('tbar'); } }
    if (snap && snap.main) try { const na = document.createElement('style'); na.textContent = '.sjh>*{animation:none!important}'; document.documentElement.appendChild(na); const iv = setInterval(() => { if (!document.getElementById('sjxLoad')) { clearInterval(iv); setTimeout(() => na.remove(), 1200); } }, 300); } catch (e) { }   /* 지난 화면 → 실제 화면으로 바뀔 때 깜빡임(다시 나타나는 효과) 없이 */
    if (snap && snap.main) { l.className = 'snap pre'; { const iv = setInterval(() => { if (window.SJLOOK || !l.isConnected) { clearInterval(iv); l.classList.remove('pre'); } }, 40); }   /* 도구 모양(CSS)이 준비된 뒤에 보여 줌 — 옛 모양이 잠깐 보이지 않게 */
      l.className = 'snap pre'; l.innerHTML = `<style>#sjxLoad.snap{position:fixed;inset:0;z-index:890;background:var(--sj-bg,#F3F5F9);overflow:hidden;transition:opacity .15s;font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif}@media (min-width:900px){#sjxLoad.snap{left:var(--sjr-w,248px)}}#sjxLoad.snap.pre>:not(style){visibility:hidden}#sjxLoad.snap *{pointer-events:none!important;animation:none!important;transition:none!important}#sjxLoad .snapb{position:fixed;right:18px;bottom:18px;z-index:5;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:var(--sj-inv,#2A3242);color:var(--sj-on,#FFFFFF);font:600 13px 'Pretendard','Malgun Gothic',sans-serif}#sjxLoad .snapb u{width:12px;height:12px;border-radius:50%;border:2px solid var(--sj-bd3,#9AA4B2);border-top-color:var(--sj-on,#FFFFFF);animation:sjxsp .8s linear infinite!important}@keyframes sjxsp{to{transform:rotate(360deg)}}</style><div class="snapb" role="status"><u></u>${T('최신 자료 확인 중…', 'Refreshing…')}</div><${snap.tt || 'div'} ${snap.tt ? (snap.ti ? `id="${snap.ti}"` : '') : 'id="top"'} class="${snap.tc || ''}" ${snap.th ? `style="height:${snap.th}px;min-height:${snap.th}px;max-height:${snap.th}px;overflow:hidden;box-sizing:border-box"` : ''} inert>${snap.top || ''}</${snap.tt || 'div'}><${snap.mt || 'main'} id="main" class="${snap.mc || ''}" inert>${snap.main}</${snap.mt || 'main'}>`; }
    /* 실제 #top·#main 보다 뒤에 오도록 body 뒤에 붙임 (id 조회는 항상 실제 화면이 먼저) */
    const put = () => { if (!document.body) return false; document.documentElement.appendChild(l); if (snap && snap.y) { try { l.scrollTop = snap.y; } catch (e) { } } return true; };
    if (!put()) { document.documentElement.appendChild(l); const mo = new MutationObserver(() => { if (document.body) { mo.disconnect(); put(); } }); mo.observe(document.documentElement, { childList: true }); }
    /* 지난 화면에 넣을 위쪽 탭 줄: 실제로 보이던 그대로 복사 — 숨겨진 옛 제목 줄은 빼고, 보이던 탭 줄은 보이게 (각 요소의 display를 그대로 적어 둠) */
    const SNP = ['display', 'background-color', 'background-image', 'color', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'box-shadow', 'padding', 'margin', 'gap', 'height', 'min-height', 'width', 'font-size', 'font-weight', 'font-family', 'line-height', 'align-items', 'justify-content', 'flex', 'position', 'top', 'left', 'right', 'opacity', 'white-space', 'overflow'];
    const snapTop = t => { const c = t.cloneNode(true), S = [t, ...t.querySelectorAll('*')], D = [c, ...c.querySelectorAll('*')];
      S.forEach((e, i) => { const d = D[i]; if (!d) return; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') { d.setAttribute('data-sjhid', ''); return; } SNP.forEach(k => d.style.setProperty(k, cs.getPropertyValue(k), 'important')); });
      c.querySelectorAll('[data-sjhid]').forEach(e => e.remove()); return c.innerHTML; };
    C.saveTop = () => { try { if (!C.booted) return; const t = document.querySelector('body #top') || document.querySelector('body header.top'); if (!t || !t.getBoundingClientRect().height) return; const o = { top: snapTop(t), tc: t.className, tt: t.tagName.toLowerCase(), ti: t.id, th: Math.round(t.getBoundingClientRect().height) }; const j = JSON.stringify(o); if (j.length < 120000) localStorage.setItem(topKey(), j); } catch (e) { } };
    addEventListener('pagehide', () => { try { C.saveTop(); } catch (e) { } });
    addEventListener('pagehide', () => { try { if (!C.booted || (U.phone && U.phone()) || document.querySelector('#mback.on,.modal-bg[style*=flex]')) return; const m = document.querySelector('body #main'), t = document.querySelector('body #top') || document.querySelector('body header.top'); if (!m) return; const o = { main: m.innerHTML, mc: m.className, mt: m.tagName.toLowerCase(), top: t ? snapTop(t) : '', tc: t ? t.className : '', tt: t ? t.tagName.toLowerCase() : 'div', ti: t ? t.id : '', th: t ? Math.round(t.getBoundingClientRect().height) : 0, y: 0 };   /* 위험성 관리는 위쪽 탭바가 header.top — 높이도 같이 저장해서 지난 화면과 실제 화면의 위치가 같게 */ const j = JSON.stringify(o); if (j.length < 400000) sessionStorage.setItem(snapKey(), j); else sessionStorage.removeItem(snapKey()); } catch (e) { } }); }
  C.ready = () => { setTimeout(() => { try { C.saveTop && C.saveTop(); } catch (e) { } }, 1500); const w = document.getElementById('sjxWait'); if (w) w.remove(); const l = document.getElementById('sjxLoad'); if (l) { l.style.opacity = '0'; setTimeout(() => l.remove(), 220); } };
  /* 비상용: 도구가 끝내 준비되지 않을 때만 가림막을 걷음 (느린 휴대폰에서 예전 화면이 먼저 보이지 않도록 넉넉히) */
  setTimeout(() => { if (!C.booted) C.ready(); }, 20000); setTimeout(C.ready, 30000);
  const early = () => { try { C.ensureBar(); } catch (e) { } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', early); else setTimeout(early, 0);

  /* ---------- 왼쪽 메뉴 ---------- */
  C.ensureBar = function () {
    let r = document.querySelector('.sjr'); if (!r) { document.querySelectorAll('.sjmob').forEach(x => x.remove()); const w = document.createElement('div'); w.innerHTML = U.rail(SUB, '../'); [...w.children].forEach(x => document.body.appendChild(x)); U.syncPaint(); U.updPaint(); C.updBar && C.updBar(); }
    const bar = document.querySelector('#top .sjbar, header.top .bar'); /* 휴대폰: 머리글에 ⌂ */
    if (bar && !bar.querySelector('.sjx-home')) { const a = document.createElement('a'); a.className = 'sjx-home'; a.href = '../index.html'; a.title = T('앱 홈', 'App home'); a.textContent = '⌂'; bar.insertBefore(a, bar.firstChild); } };
  /* 탭 줄 꾸미기 — 도구가 다시 그릴 때마다 */
  const TBI = { home: 'home', jobs: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', due: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', ck: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', defects: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', spares: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8', fleet: 'bld',
    invhome: 'home', certhome: 'home', cls: 'M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10l10-6 10 6', cal: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
    raList: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4', ptwList: 'M7 3h7l5 5v13H7zM14 3v5h5M10 14l2 2 4-4', mocList: 'M4 4v6h6M20 20v-6h-6M20 9A8 8 0 0 0 5.6 5.6L4 10M4 15a8 8 0 0 0 14.4 3.4L20 14', rirList: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', register: 'M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4zM8 4v16', dpa: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4' };

  /* 공통 모양(아이콘·상태 색·설명 접기·출력 버튼)은 도구 원본의 공통 부품 apps/shared/sjlook.js — 여기서는 불러 쓰기만 */
  const descFold = (...a) => window.SJLOOK && SJLOOK.descFold(...a), prtNode = (...a) => window.SJLOOK && SJLOOK.prtNode(...a);
  /* 같은 기기에서 다른 창·미리 준비된 화면이 저장하면: 이 창이 가진 자료가 옛것 → 보이는 순간 새로 불러옴 (덮어쓰기 방지)
     계획정비·재고·구매·증서·검사는 같은 자료(pms), 위험성 관리는 rsk */
  const DVK = 'sejul_dv_' + TOOL, PAGE = Math.random().toString(36).slice(2, 8); let dvMine = '';
  const dvGet = () => { try { return localStorage.getItem(DVK) || ''; } catch (e) { return ''; } };
  const dvBump = t => { try { dvMine = Date.now() + ':' + PAGE; localStorage.setItem('sejul_dv_' + t, dvMine); } catch (e) { } try { U.saved(); } catch (e) { } };
  const dv0 = dvGet(); let dvStale = false;
  const dvCheck = () => { if (BG || document.hidden || document.prerendering) return; const cur = dvGet(); if (cur && cur !== dv0 && cur !== dvMine && !cur.endsWith(':' + PAGE)) { const a = document.activeElement; if (a && a.matches && a.matches('input,textarea,select') && a.value) { dvStale = true; return; } location.reload(); } };
  if (!BG && !window.SJ_NODV) { document.addEventListener("visibilitychange", dvCheck); document.addEventListener('prerenderingchange', () => setTimeout(dvCheck, 0)); addEventListener('pageshow', e => { if (e.persisted) dvCheck(); }); addEventListener('storage', e => { if (e.key === DVK) setTimeout(dvCheck, 300); }); }
  /* 사무실: 선박을 안 골랐을 때 — 모든 도구 같은 '선박 고르기' 카드 (선대 전체 처리는 승인함·앱 홈) */
  const pickHTML = (sub, tone) => `<div class="sjx-empty"><h2>${T('선박을 고르세요', 'Choose a vessel')}</h2>${T(`사무실 기기는 선박을 하나 골라 그 선박의 ${SUBN()}을(를) 봅니다. 선대 전체 현황은 <a href="../index.html">앱 홈</a>, 결정·서명할 일은 🔔 승인함에 있습니다.`, 'Pick one vessel. The fleet overview is on the <a href="../index.html">app home</a>; approvals are in the inbox.')}<div class="sjx-pick">${U.VES.map(v => `<button data-sjpick="${U.esc(v)}" class="${tone ? tone(v) : ''}"><b>${U.esc(v)}</b><small>${sub(v)}</small></button>`).join('')}</div></div>`;
  /* v96: 사무실 '전체 선박' — 선박을 고르지 않으면 선대 표 (줄을 누르면 그 선박) · 방선 보고서·관리대장·통계와 같은 방식 */
  const fleetHTML = sub => { const sp = U.sum('pms') || {}, S = sp.ships || {}, CE = sp.cert || {}, R = ((U.sum('rsk') || {}).v) || {}, n0 = x => x ? `<b class="nz">${x}</b>` : '<span class="z">0</span>', fx = v => ['SUNNY QUEEN', 'KTS WHITE'].includes(v) ? ' 🌐' : '';
    const COLS = sub === 'inv' ? [[T('재고 부족', 'Low stock'), s => (S[s] || {}).low], [T('법정 비품 부족', 'Statutory short'), s => (S[s] || {}).lawBad], [T('의약품 부족', 'Medical short'), s => (S[s] || {}).medBad], [T('진행 중 청구서', 'Open requisitions'), s => (S[s] || {}).rqOpen], [T('입고 대기', 'Awaiting delivery'), s => (S[s] || {}).rqWait]]
      : sub === 'cert' ? [[T('선급 검사 (기간 중·임박)', 'Surveys due'), s => (CE[s] || {}).cl], [T('선급 검사 기한 지남', 'Surveys overdue'), s => (CE[s] || {}).od], [T('검교정 할 일', 'Calibration due'), s => (CE[s] || {}).kod], [T('검교정 기한 지남', 'Calibration overdue'), s => (CE[s] || {}).kover]]
      : sub === 'rsk' ? [[T('작성 중', 'Draft'), s => (R[s] || {}).draft], [T('DPA 승인 대기', 'Awaiting DPA'), s => (R[s] || {}).wait], [T('작업 중지', 'Stopped'), s => (R[s] || {}).stop], [T('작업 중 PTW', 'Active PTW'), s => (R[s] || {}).act], [T('진행 MoC', 'Open MoC'), s => (R[s] || {}).moc]]
      : [[T('기한 초과', 'Overdue'), s => (S[s] || {}).od], [T('7일 이내', '≤ 7 days'), s => (S[s] || {}).d7], [T('30일 이내', '≤ 30 days'), s => (S[s] || {}).d30], [T('중요장비 초과', 'Critical overdue'), s => (S[s] || {}).cri], [T('미결 결함', 'Open defects'), s => (S[s] || {}).def]];
    const has = v => sub === 'rsk' ? !!R[v] : sub === 'cert' ? !!(CE[v] || S[v]) : !!S[v], tot = COLS.map(c => U.VES.reduce((a, v) => a + (+c[1](v) || 0), 0));
    return `<div class="sjx-flt"><div class="sjx-flh"><h2>${T('선대 전체', 'Whole fleet')} · ${SUBN()}</h2><small>${T('위쪽 선박 칸이나 아래 줄을 누르면 그 선박 화면으로 갑니다', 'Pick a vessel above or click a row')}</small></div>
      <div class="sjx-flw"><table class="sjx-ft"><thead><tr><th>${T('선박', 'Vessel')}</th>${COLS.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>
      ${U.VES.map(v => `<tr data-sjpick="${U.esc(v)}"><td><b>${U.esc(v)}</b>${fx(v)}</td>${has(v) ? COLS.map(c => `<td>${n0(+c[1](v) || 0)}</td>`).join('') : `<td colspan="${COLS.length}" class="z">${T('아직 받은 자료 없음', 'No data yet')}</td>`}</tr>`).join('')}
      <tr class="tot"><td>${T('합계', 'Total')}</td>${tot.map(x => `<td>${n0(x)}</td>`).join('')}</tr></tbody></table></div></div>`; };
  /* v96: 위쪽 선박 선택 칸 (사무실) — 모든 도구 같은 자리 · 고른 선박은 도구끼리 같이 씀 (C.view) */
  const vesSel = () => U.vesSel(C.get('view') || '', 'data-sjview');
  const navDeco = () => { try { const pms = TOOL === 'pms', nav = document.querySelector(pms ? '#top .sj-nav' : 'header.top #nav'); if (!nav) return;
      const key = b => pms ? b.dataset.go : b.dataset.v, off = U.role() === 'office', v = off ? (C.get('view') || '') : (C.get('vessel') || '');
      const sp = (U.sum('pms') || {}).ships || {}, s = sp[v] || {}, r = ((U.sum('rsk') || {}).v || {})[v] || {};
      /* 탭 숫자 = 메뉴 배지와 같은 정의 (SJUI.cell) · 선박을 고르지 않은 사무실은 선대 합계 */
      const S0 = v ? [v] : (off ? U.VES : []), cb = keys => { const c = U.cellSum ? U.cellSum(S0, keys) : null; return c && c.show ? [c.show, c.c === 'y' ? 'y' : '', U.cellTip(c, S0.length)] : null; };
      const CNT = pms ? { jobs: cb(['pms']), defects: cb(['def']), ck: cb(['cert']), spares: cb(['inv']), cls: cb(['cls']), cal: cb(['cal']) } : { raList: cb(['rsk']), ptwList: r.act ? [r.act, 'b', T('작업 중 PTW', 'Active permits')] : null, dpa: cb(['rsk']) };
      if (!nav.querySelector('.sjtb-id')) nav.insertAdjacentHTML('afterbegin', `<span class="sjtb-id ${SUB}"><i>${U.ic((U.TOOLS().find(x => x[0] === SUB) || [])[2] || SUB, 17)}</i>${SUBN()}</span>`);
      { const oldS = nav.querySelector('.sjtb-ves'); if (off) { const want = C.get('view') || ''; if (!oldS || oldS.querySelector('select').value !== want) { if (oldS) oldS.remove(); const id0 = nav.querySelector('.sjtb-id'); if (id0) id0.insertAdjacentHTML('afterend', vesSel()); else nav.insertAdjacentHTML('afterbegin', vesSel()); } } else if (oldS) oldS.remove(); }
      try { const bk = U.back && U.back(); if (bk && !nav.querySelector('.sjtb-back')) nav.insertAdjacentHTML('afterbegin', `<a class="sjtb-back" href="${U.esc(bk.h)}" data-sjback>‹ ${U.esc(bk.l)}</a>`); } catch (e) { }
      if (!nav.querySelector('.sjt-sw') && U.topSync) { nav.insertAdjacentHTML('beforeend', '<span class="sjt-gap"></span><span class="sjt-sw">' + U.topSync() + '</span>'); try { U.topSyncPaint(); } catch (e) { } }   /* 오른쪽 끝 동기화 버튼 — 방선 보고서와 같은 모양 */
      const btns = [...nav.querySelectorAll(':scope>button, :scope>.sjtb-more .sjtb-mm>button')];
      /* 사무실 DPA·회사 승인 탭 → 승인함(🔔)과 공통 결정 창으로 대체 — 탭 숨김 */
      if (!pms && off) btns.forEach(b => { if (key(b) === 'dpa') b.classList.add('sjx-hid'); });
      btns.forEach(b => { const k = key(b); if (!k) return; if (k === 'dpa' && /승인 코드/.test(b.textContent)) b.textContent = T('DPA·회사 승인', 'Approvals'); if (pms && k === 'home' && /선박 현황|Vessel/.test(b.textContent)) b.textContent = T('홈', 'Home');
        if (!b.querySelector('.sjtb-ic') && TBI[k]) b.insertAdjacentHTML('afterbegin', `<span class="sjtb-ic k-${k}">${U.ic(TBI[k], 16)}</span>`);
        b.querySelectorAll('.sjtb-n').forEach(x => x.remove()); const c = CNT[k]; if (c && c[0]) b.insertAdjacentHTML('beforeend', `<span class="sjtb-n ${c[1]}" title="${U.esc(c[2] || '')}">${c[0]}</span>`); });
      if (!pms) { let more = nav.querySelector('.sjtb-more'); const mv = []; /* 위험성 식별 보고·등록부는 변화관리 옆 탭으로 그대로 둠 (더보기로 숨기지 않음) */
        if (mv.length) { if (!more) { more = document.createElement('details'); more.className = 'sjtb-more'; more.innerHTML = `<summary>${T('더보기', 'More')} ▾</summary><div class="sjtb-mm"></div>`; nav.appendChild(more); more.addEventListener('click', e => { if (e.target.closest('.sjtb-mm>button')) more.open = false; }); }
          mv.forEach(b => { if (b.parentNode !== more.querySelector('.sjtb-mm')) more.querySelector('.sjtb-mm').appendChild(b); }); more.classList.toggle('on', mv.some(b => b.classList.contains('on'))); } }
      let all = nav.querySelector('.sjtb-all'); if (!all) { nav.insertAdjacentHTML('beforeend', `<button type="button" class="sjtb-all" aria-label="${T('전체 메뉴', 'All sections')}"><span>${U.ic('M4 6h16M4 12h16M4 18h16', 18)}</span></button>`); all = nav.querySelector('.sjtb-all'); all.onclick = e => { e.stopPropagation(); navSheet(nav, key); }; }
      if (window.matchMedia('(max-width: 899px)').matches) setTimeout(() => { const on = nav.querySelector('button.on:not(.sjtb-all)'); if (!on) return; const a = on.getBoundingClientRect(), n = nav.getBoundingClientRect(); if (a.left < n.left || a.right > n.right - 56) nav.scrollLeft += a.left - n.left - 12; }, 60);
    } catch (e) { console.warn('nav', e); } };
  const navSheet = (nav, key) => { let sh = document.querySelector('.sjtb-sh'); if (!sh) { sh = document.createElement('div'); sh.className = 'sjtb-sh'; document.body.appendChild(sh); }
    const bs = [...nav.querySelectorAll('button')].filter(b => !b.classList.contains('sjtb-all') && key(b) && getComputedStyle(b).display !== 'none');
    sh.innerHTML = `<div class="bg"></div><div class="pn"><h3>${TOOL === 'pms' ? T('계획정비', 'Maintenance') : T('위험성 관리', 'Risk')}<button type="button" aria-label="${T('닫기', 'Close')}">✕</button></h3>${bs.map((b, i) => `<button type="button" class="it ${b.classList.contains('on') ? 'on' : ''}" data-i="${i}">${b.innerHTML}</button>`).join('')}</div>`;
    sh.hidden = false; sh.onclick = e => { const it = e.target.closest('.it'); if (it) { sh.hidden = true; bs[+it.dataset.i].click(); return; } if (e.target.closest('.bg,h3 button')) sh.hidden = true; }; };
  const railRefresh = () => { setTimeout(navDeco, 0); const open = document.querySelector('.sjs:not([hidden])'), oc = open && (open.classList.contains('sjmore') ? '.sjmore' : '.sjves'); document.querySelectorAll('.sjr,.sjmob').forEach(x => x.remove()); C.ensureBar(); if (oc) { const sh = document.querySelector('.sjs' + oc); if (sh) sh.hidden = false; } };
  const appCard = cls => `<div class="${cls} sjx-card"><span class="tx"><b>${T('앱 공통 설정', 'App settings')}</b><br>${T('기기 종류(선박/사무실)·선박·PC 이름·언어·회사 정보(DPA)·서버 동기화·백업 폴더는 앱 [설정]에서 한 번에 관리합니다. 이 화면에는 이 도구에만 필요한 설정만 있습니다.', 'Device type, vessel, PC name, language, company (DPA), sync and backup folder are managed once in app Settings. Only settings for this tool are here.')}</span><a href="../index.html#settings">${T('앱 설정 열기', 'Open app settings')}</a></div>`;
  const noData = (v, tool) => `<div class="sjx-empty"><h2>${U.esc(v)}</h2>${T(`아직 이 선박의 ${tool} 자료를 받지 못했습니다.<br>선박 기기가 앱에 등록되고 사무실이 [기기 승인]을 하면, 선박에서 입력한 자료가 자동으로 들어옵니다.`, `No ${tool} data from this vessel yet. It arrives once a ship device is registered and approved.`)}<div style="margin-top:14px"><a href="../index.html#devices" style="font-weight:700">${T('기기 승인 화면으로 →', 'Go to device approval →')}</a></div></div>`;
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sjpick]'); if (!b) return; C.set('view', b.dataset.sjpick); if (U.onView) U.onView(b.dataset.sjpick); }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-invcat],[data-invlow],[data-invexp]'); if (!b || typeof SPF === 'undefined') return; SPF.lim = 1e6;
    if (b.dataset.invcat === '') { SPF.q = ''; SPF.low = false; SPF.exp = false; SPF.tab = 'items'; const q = document.getElementById('spq'); if (q) q.value = ''; } }, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'spq' && typeof SPF !== 'undefined') setTimeout(() => SPF.lim = 1e6, 0); }, true);
  /* 이름 없는 빈 선택 칸에 '— 선택 —' 표시 (팝업 포함) */
  const fixSel = () => document.querySelectorAll('select').forEach(sl => { const o = sl.options[0]; if (o && o.value === '' && !o.text.trim()) o.text = T('— 선택 —', '— Select —'); });
  let fsT; new MutationObserver(() => { clearTimeout(fsT); fsT = setTimeout(fixSel, 120); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', e => { if (!(e.target.closest && e.target.closest('.sjx-dd'))) document.querySelectorAll('details.sjx-dd[open]').forEach(d => d.open = false); });
  const fire = attrs => { const b = document.createElement('button'); b.hidden = true; Object.entries(attrs).forEach(([k, v]) => b.setAttribute('data-' + k, v)); document.body.appendChild(b); b.click(); b.remove(); };
  let sumT; const sumSoon = X => { clearTimeout(sumT); sumT = setTimeout(() => { try { X.sum(); railRefresh(); } catch (e) { console.warn('sum', e); } }, 1500); };

  /* ---------- 계획정비 ---------- */
  const PMS = {
    ok: () => typeof pmsApplyObj === 'function' && typeof SJ !== 'undefined' && typeof ACT !== 'undefined' && typeof shipStats === 'function',
    hook() {
      try { FOLDER_ASKED = true; } catch (e) { } try { folderGate = function () { }; } catch (e) { } try { SPF.lim = 1e6; } catch (e) { }
      try { const sm = setupMissing9; setupMissing9 = () => sm().filter(x => !['fs', 'pc', 'vessel'].includes(x[0])); } catch (e) { }
      try { pmsFolderCard = () => appCard('sj-card'); } catch (e) { }
      if (!BG) { try { const cm0 = commit; commit = function () { const r = cm0.apply(this, arguments); dvBump('pms'); return r; }; } catch (e) { } }   /* 사람이 고친 것만 (켤 때 정리 저장은 제외) */
      if (BG) { try { persist = function () { }; } catch (e) { } try { const k0 = KV.set; KV.set = function (k) { return /^(ship|office)$/.test(k) ? Promise.resolve() : k0.apply(this, arguments); }; } catch (e) { } }   /* 요약만 만드는 보이지 않는 창: 저장하지 않음 */
      /* 저장할 때마다 알림에 [↶ 되돌리기] (위쪽 실행 취소 단추 대신) */
      try { const c0 = commit; let lc = 0, lu = 0; ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => lu = Date.now(), true)); commit = function () { const r = c0.apply(this, arguments); if (Date.now() - lu < 4000) lc = Date.now(); setTimeout(() => { if (Date.now() - lc < 1500 && !document.querySelector('#toasts .toast')) toast(T('저장했습니다', 'Saved'), true); }, 120); return r; };
        toast = function (msg, withUndo) { const box = document.getElementById('toasts'); if (!box) return; if (withUndo && !lu) return; box.innerHTML = ''; const u = (withUndo || Date.now() - lc < 1500) && Date.now() - lu < 6000; const t = document.createElement('div'); t.className = 'toast';
          t.innerHTML = `<span>${U.esc(msg)}</span>` + (u ? `<button>↶ ${T('되돌리기', 'Undo')}</button>` : '') + `<button class="tx" title="${T('닫기', 'Close')}">✕</button>`;
          if (u) t.querySelector('button').onclick = () => { try { undo(); } catch (e) { } t.remove(); }; t.querySelector('.tx').onclick = () => t.remove(); box.appendChild(t); setTimeout(() => t.remove(), u ? 6000 : 3000); }; } catch (e) { }
      try { vesBar = () => ''; } catch (e) { }
      try { const t0 = pmsTabs; pmsTabs = () => t0().filter(k => k !== 'fleet' && k !== 'settings'); } catch (e) { }
      /* 복구: 예전 '전체 초기화'로 막힌 기본 선박 자료(SUNNY QUEEN·KTS WHITE)와 서버 자료를 다시 받음 */
      let fix = false;
      try { if (OFFICE.wiped) { OFFICE.wiped = false; fix = true; if (typeof ensureVessels === 'function') ensureVessels(); KV.set('office', OFFICE); } } catch (e) { }
      try { if (SY.adopt === '9999') { SY.adopt = ''; fix = true; } } catch (e) { }
      if (fix || localStorage.getItem('sejul_restore_pms')) { ['sejul_cloud_pms_seen', 'sejul_cloud_pms_pushed', 'sejul_restore_pms'].forEach(k => localStorage.removeItem(k)); C.restoring = true; }
    },
    /* 가져오기·내보내기 버튼을 한 곳으로 묶기 (인벤토리·결함·검교정·작업 목록) */
    group() { const main = document.getElementById('main'); if (!main) return;
      const G = [['imp', '📥 ' + T('가져오기', 'Import'), ['spImport', 'impaImport', 'importCompany', 'ckImport', 'calImport', 'importMaster', 'eqImport', 'sfiImport'], T('엑셀·목록 파일에서 불러오기', 'Load from Excel / list files')],
                 ['exp', '📤 ' + T('내보내기', 'Export'), ['invErpXlsx', 'defXlsx', 'calXlsx'], T('ERP 업로드·보고용 엑셀', 'Excel for ERP upload / reports')],
                 ['prt', '🖨 ' + T('출력', 'Print'), [], T('인쇄 · PDF로 저장', 'Print / save as PDF'), 99]];   /* 출력은 prtHead가 제목줄 오른쪽에 하나로 */
      for (const [k, label, acts, hint, min] of G) { const bs = acts.map(a => main.querySelector(`[data-act="${a}"]`)).filter(b => b && !b.closest('.sjx-dd'));
        if (bs.length < (min || 1)) continue; if (k === 'prt') { const lb = { prt9: '📋 ' + T('작업 목록 출력', 'Print job list'), sfiPrint: '🌳 ' + T('SFI 트리 출력', 'Print SFI tree') }; bs.forEach(b => { if (lb[b.dataset.act]) b.innerHTML = lb[b.dataset.act]; b.classList.remove('pri'); }); } const d = document.createElement('details'); d.className = 'sjx-dd'; d.dataset.k = k;
        d.innerHTML = `<summary class="${bs[0].className.replace(/\b(pri|danger|g)\b/g, '')}">${label} ▾</summary><div class="sjx-ddm"><span class="sjx-ddh">${hint}</span></div>`;
        bs[0].parentNode.insertBefore(d, bs[0]); const m = d.querySelector('.sjx-ddm'); bs.forEach(b => m.appendChild(b)); }
      document.querySelectorAll('details.sjx-dd[open]').forEach(d => { if (!d.matches(':hover')) d.open = false; });
      try { PMS.prtHead(); } catch (e) { console.warn('prt', e); }
      try { const ph = document.querySelector('#main .sjx-ph'); if (ph) descFold(ph, ph.querySelector('h1')); } catch (e) { } },
    /* 제목줄 오른쪽 = [가져오기 ▾] [내보내기 ▾] [출력] [+ 주 동작] — 모든 계획정비 화면 같은 순서 */
    prtHead() { const main = document.getElementById('main'); if (!main) return; const r = route();
      if (r === 'home') { const hd = main.querySelector('.sjh-hd'); if (hd && !hd.querySelector('.sjx-prt')) prtNode(hd, hd.querySelector('.sp') ? hd.querySelector('.sp').nextElementSibling : null, [[T('월간 보고서', 'Monthly report'), () => ACT.prt9()]]); return; }
      const act = main.querySelector('.sjx-act'); if (!act) return;
      ['imp', 'exp'].forEach(k => { const d = main.querySelector(`details.sjx-dd[data-k="${k}"]`); if (d && d.parentNode !== act) act.insertBefore(d, act.firstChild); });
      if (act.querySelector('.sjx-prt')) return;
      const L = { prt9: T('이 화면 출력 (목록·계획서·대장)', 'Print this screen'), sfiPrint: T('SFI 트리 출력', 'Print SFI tree'), ckBlankMenu: T('점검표 빈 서식·기록', 'Checklist forms'), clsPrint: T('선급 검사 목록 출력', 'Survey list'), clsBlank: T('선급 검사 빈 서식', 'Blank survey forms') };
      const bs = Object.keys(L).map(k => main.querySelector(`[data-act="${k}"]`)).filter(b => b && !b.closest('table,.modal,#drawer'));
      if (!bs.length) return; const items = bs.map(b => [L[b.dataset.act], () => { if (b.dataset.act === 'prt9') ACT.prt9(); else b.click(); }]);
      const keep = document.createElement('div'); keep.hidden = true; keep.className = 'sjx-hidebtn'; bs.forEach(b => { const dd = b.closest('details.sjx-dd'); keep.appendChild(b); if (dd && !dd.querySelector('[data-act]')) dd.remove(); }); main.appendChild(keep);
      const pri = [...act.children].find(x => x.matches('.btn.pri,.pri')); prtNode(act, pri || null, items); },
    /* 위험성 관리와 같은 화면 짜임: 제목줄(오른쪽에 동작) → 필터 카드 → 목록 */
    layout() { const main = document.getElementById('main'); if (!main || main.querySelector(':scope>.sjx-mark')) return;   /* 다시 그려지면 표시가 사라짐 → 다시 정리 */
      main.querySelectorAll('.banner').forEach(b => { if (/회신 파일|공유 폴더|reply file|shared folder/i.test(b.textContent)) b.remove(); });
      const h1 = [...main.children].find(e => e.tagName === 'H1'); if (h1 && !h1.closest('.sjx-ph')) { const ph = document.createElement('div'); ph.className = 'sjx-ph'; h1.parentNode.insertBefore(ph, h1); ph.appendChild(h1); const act = document.createElement('div'); act.className = 'sjx-act'; ph.appendChild(act);
        const pr = main.querySelector('[data-act=prt9]'), prd = pr && pr.closest('.sjx-dd'); if (prd) act.appendChild(prd); else if (pr && h1.contains(pr)) { pr.innerHTML = '🖨 ' + T('출력', 'Print'); act.appendChild(pr); }
        ['defNew', 'spNew', 'eqAdd', 'calAdd', 'clsNew'].forEach(a => { const b = main.querySelector(`.toolbar [data-act="${a}"]`); if (b) { b.classList.add('pri'); act.appendChild(b); } }); }
      const FC = ['sfibar', 'toolbar', 'chips', 'tabs9', 'caltabs', 'dfsub']; let run = [];
      const flush = () => { if (run.length) { const fc = document.createElement('div'); fc.className = 'sjx-fc'; run[0].parentNode.insertBefore(fc, run[0]); run.forEach(e => fc.appendChild(e)); } run = []; };
      [...main.children].forEach(e => { const ok = FC.some(c => e.classList && e.classList.contains(c)) && !e.closest('.sjx-fc') && e.querySelector('button,input,select'); if (ok) run.push(e); else flush(); }); flush();
      /* 줄마다 이름 (위험성 평가 목록과 같게) + 상태 줄은 이어 붙인 선택 버튼 */
      const r = route(), lab = e => { const c = e.classList; if (c.contains('toolbar')) return e.querySelector('input') ? T('검색', 'Search') : T('작업', 'Actions'); if (c.contains('sfibar')) return T('SFI 분류', 'SFI group');
          if (c.contains('dfsub')) return T('진행 단계', 'Step'); if (c.contains('bnd9')) return T('주기 경과', 'Elapsed'); if (c.contains('tabs9') || c.contains('caltabs')) return T('보기', 'View'); if (c.contains('chips')) return r === 'spares' ? T('구분', 'Category') : T('상태', 'Status'); return T('필터', 'Filter'); };
      const DOT = { od: '#E5484D', d7: '#E0A100', d30: '#D4B44A', nd: '#9AA4B2', ok: '#2FA36B', all: '#9AA4B2', def: '#E5484D', low: '#E5484D', crit: '#E0A100' };   /* 상태 색 한 벌 (위험성 관리와 같음) */
      main.querySelectorAll('.sjx-fc').forEach(fc => [...fc.children].forEach(e => { if (e.classList.contains('sjx-row')) return; const w = document.createElement('div'); w.className = 'sjx-row'; w.innerHTML = `<span class="sjx-lb">${lab(e)}</span><div class="sjx-rc"></div>`; fc.insertBefore(w, e); w.lastChild.appendChild(e);
        if ((e.classList.contains('chips') || e.classList.contains('tabs9') || e.classList.contains('caltabs')) && e.querySelectorAll('button').length <= 8 && !e.classList.contains('dfsub')) { e.classList.add('sjx-seg'); e.querySelectorAll('button').forEach(b => { b.classList.add('chip'); const k = Object.values(b.dataset).join(' '); const m = Object.keys(DOT).find(x => new RegExp('\\b' + x + '\\b').test(k)); if (m) b.style.setProperty('--dot', DOT[m]); }); } }));
      /* 검색·상태가 두 줄뿐이면 한 줄로 (목록이 화면의 주인공) · 결함이 하나도 없으면 필터 숨김 */
      main.querySelectorAll('.sjx-fc').forEach(f => { if (!(U.phone && U.phone()) && f.querySelectorAll(':scope>.sjx-row').length <= 2 && f.querySelector('input[type=search]')) f.classList.add('sjx-fc1'); });
      try { if (r === 'defects' && MODE !== 'admin' && typeof DFS === 'function' && cur() && !DFS(cur()).length) main.querySelectorAll('.sjx-fc').forEach(f => f.style.display = 'none'); } catch (e) { }
      /* 목록 위 'N건' */
      const fc = main.querySelector('.sjx-fc'), tw = fc && fc.nextElementSibling; if (tw && tw.classList && tw.classList.contains('tw') && !main.querySelector('.sjx-cnt')) { let n = [...tw.querySelectorAll('tbody tr')].filter(t => !t.classList.contains('pgrp') && !t.hidden && t.querySelectorAll('td').length >= 3).length; const ac = fc.querySelector('.sjx-seg .chip.on, .sjx-seg .chip.active, .sjx-seg [aria-pressed="true"]'); const an = ac && (ac.textContent.match(/(\d[\d,]*)\s*$/) || [])[1]; if (n && an && +an.replace(/,/g, '') > n) n = +an.replace(/,/g, ''); if (n) tw.insertAdjacentHTML('beforebegin', `<div class="sjx-cnt">${n.toLocaleString()}${T('건', ' items')}</div>`); }
      if (!main.querySelector('.sjx-pcnote')) { const ph2 = main.querySelector('.sjx-ph'); if (ph2 && ['ck', 'cal', 'cls', 'spares', 'defects', 'jobs', 'due'].includes(route())) ph2.insertAdjacentHTML('afterend', `<div class="sjx-pcnote">📱 ${T('휴대폰 화면은 입력 위주로 간단히 보입니다 — 출력·엑셀·품목/장비 등록은 PC·노트북에서 하세요.', 'Phone view is simplified for data entry — printing, Excel and registration are on PC.')}</div>`); }
      main.dataset.sjx = route(); const mk = document.createElement('i'); mk.className = 'sjx-mark'; mk.hidden = true; main.appendChild(mk); },
    after() { setTimeout(() => { try { PMS.group(); } catch (e) { } }, 0);   /* 늦게 붙는 출력 버튼도 '출력 ▾'로 묶기 */
      try { if (MODE === 'admin' && OFFICE.wiped) { OFFICE.wiped = false; if (typeof ensureVessels === 'function') ensureVessels(); KV.set('office', OFFICE); ['sejul_cloud_pms_seen', 'sejul_cloud_pms_pushed'].forEach(k => localStorage.removeItem(k)); setTimeout(() => { try { if (window.SJCLOUD && SJCLOUD.A) SJCLOUD.sync(SJCLOUD.A, true); } catch (e) { } }, 1500); setTimeout(() => { try { render(); } catch (e) { } }, 0); } } catch (e) { }
      try { const main = document.getElementById('main'); if (main) { main.querySelectorAll('select').forEach(sl => { const e = [...sl.options].filter(o => o.value === ''); if (e.length > 1) { const sel = sl.value === ''; e.slice(1).forEach(o => o.remove()); if (sel) sl.selectedIndex = [...sl.options].indexOf(e[0]); } });   /* 이름 없는 빈 선택 항목 정리 */ } } catch (e) { } try { PMS.group(); } catch (e) { } try { PMS.layout(); } catch (e) { console.warn('layout', e); } try { PMS.home(); } catch (e) { console.warn('home', e); } if (MODE !== 'admin') return; const main = document.getElementById('main'); if (!main) return; const view = C.get('view') || '';
      if (!view || route() === 'fleet') { const S = (U.sum('pms') || {}).ships || {};
        if (true) { main.innerHTML = fleetHTML(SUB); return; } const sp0 = U.sum('pms') || {}; main.innerHTML = pickHTML(v => SUB === 'cert' && (sp0.cert || {})[v] ? U.certTxt(sp0.cert[v]) : OFFICE.ships[v] ? (S[v] ? (SUB === 'inv' ? T(`재고 부족 ${S[v].low || 0} · 청구 ${(S[v].O || []).filter(x => x[0] === 'req').length}`, `Low ${S[v].low || 0}`) : SUB === 'cert' ? U.certTxt((sp0.cert || {})[v] || S[v]) : T(`기한 초과 ${S[v].od} · 미결 결함 ${S[v].def}`, `Overdue ${S[v].od} · defects ${S[v].def}`)) : T('자료 있음', 'Has data')) : T('아직 받은 자료 없음', 'No data yet'), v => S[v] && (SUB === 'pms' ? S[v].od : SUB === 'inv' ? S[v].low : 0) ? 'r' : ''); return; }
      if (!OFFICE.ships[view] && typeof newDB === 'function') { try { const nd = newDB(view); if (nd.master) nd.master.adminHash = OFFICE.adminHash; OFFICE.ships[view] = nd; OFFICE.sel = view; setTimeout(() => { try { render(); } catch (e) { } }, 0); } catch (e) { main.innerHTML = noData(view, T('계획정비', 'Maintenance')); } } },
    apply() { let ch = 0; const co = C.company();
      Object.entries(co).forEach(([k, v]) => { if (SJ.conf('pms')[k] !== v) SJ.confSet('pms', k, v); });
      const want = C.mode();
      if (want === 'office' && MODE !== 'admin') { MODE = 'admin'; try { resetHistory(); } catch (e) { } ch++; }
      else if (want === 'ship' && MODE === 'admin') { MODE = 'ship'; try { resetHistory(); } catch (e) { } location.hash = '#/home'; ch++; }
      if (want === 'office') { const view = C.get('view') || '';   /* 계획정비는 늘 고른 한 선박만 — 자료가 없으면 '자료 없음' 안내 (다른 선박을 보여주지 않음) */
        if (view && OFFICE.ships[view] && OFFICE.sel !== view) { OFFICE.sel = view; ch++; }
        if (view && (/fleet/.test(location.hash) || !location.hash) && !/fleet/.test(new URLSearchParams(location.search).get('go') || '')) { location.hash = '#/home'; ch++; } }
      const v = C.get('vessel');
      if (want === 'ship' && v && SHIP && SHIP.ship.name !== v && typeof switchShip === 'function') setTimeout(() => switchShip(v, true), 50);
      else if (want === 'ship' && v && !SHIP && ACT.v9pickVessel) {   /* 저장된 자료를 다 읽기 전에 새 선박 자료를 만들면 기존 자료를 덮어씀 → 저장소를 먼저 확인 */
        (async () => { try { if (KV.open && !KV.db) await KV.open(); const x = await KV.get('ship'); if (SHIP) return; if (x && x.ship && x.ship.name === v) { SHIP = x; render(); return; } } catch (e) { } if (SHIP) return;
          const b = document.createElement('button'); b.dataset.name = v; ACT.v9pickVessel(b);
          setTimeout(() => { const m = document.querySelector('#mback .modal:last-child'), ok = m && m.querySelector('.mf button:last-child'); if (SHIP) { if (m && m._close) m._close(); return; } if (ok && /선박|vessel/i.test(m.textContent || '')) ok.click(); }, 60); })(); }
      if (ch) render(); },
    view(v) { if (MODE !== 'admin') return; if (v && OFFICE.ships[v]) OFFICE.sel = v; location.hash = '#/home'; render(); },   /* v96: '전체 선박'이면 선대 표 (앱 홈으로 가지 않음) */
    /* 계획정비 홈 — 앱 공통 홈 틀 (머리말 · 오늘 할 일 · 숫자 카드 · 처리할 일 · 빠른 작업 · 접어 둔 도구별 칸) */
    home() { if (route() !== 'home') return; const main = document.getElementById('main'); if (!main || main.querySelector(':scope>.sjh')) return;
      const off = MODE === 'admin', db = off ? OFFICE.ships[C.get('view') || OFFICE.sel] : SHIP; if (!db) return;
      try { PMS.sum(); } catch (e) { } const v = db.ship.name, sp = U.sum('pms'), s = sp && sp.ships && sp.ships[v], H = U.H, c = shipStats(db).c;
      const d = k => ({ d: { v9due: k } }), hh = k => ({ d: { sjgo: k } });
      const items = U.items(v, '../').filter(x => x.k !== 'r' && !x.pd);
      const quick = H.quick(off ? [{ d: { sjgo: 'defects' }, bg: 'var(--sj-red-bg,#FDECEC)', fg: 'var(--sj-red-fg,#C62828)', ic: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', t: T('결함 확인·서명', 'Review defects'), sub: T('선박이 보낸 결함 보고', 'Defect reports from the ship') },
        { d: { sjgo: 'spares' }, bg: 'var(--sj-grn-bg,#E6F5EC)', fg: 'var(--sj-grn-fg,#1E7A45)', ic: 'M3 7h18M6 7v13h12V7M9 11h6', t: T('청구서 처리', 'Requisitions'), sub: T('접수 · 발주 · 취소', 'Ack · order · cancel') },
        { d: { act: 'monthlyReport' }, bg: 'var(--sj-blu-bg,#E8F0FB)', fg: 'var(--sj-tx,#1A2233)', ic: 'M7 3h7l5 5v13H7zM14 3v5h5', t: T('월간 보고서', 'Monthly report'), sub: T('출력', 'Print') }]
        : [
        { d: { sjgo: 'ck' }, bg: 'var(--sj-amb-bg,#FFF6D6)', fg: 'var(--sj-amb-fg,#8A6400)', ic: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', t: T('점검표 입력', 'Checklists'), sub: T('회사 서식 10종', 'Company forms') },
        { d: { act: 'reqNew' }, bg: 'var(--sj-grn-bg,#E6F5EC)', fg: 'var(--sj-grn-fg,#1E7A45)', ic: 'M3 7h18M6 7v13h12V7M9 11h6', t: T('청구서 작성', 'New requisition'), sub: T('예비품 · 선용품', 'Spares · stores') },
        { d: { act: 'monthlyReport' }, bg: 'var(--sj-sf2,#F7F9FC)', fg: 'var(--sj-tx2,#4A5568)', ic: 'M7 3h7l5 5v13H7zM14 3v5h5', t: T('월간 보고서', 'Monthly report'), sub: T('출력', 'Print') }]);
      const keep = { sfi: [...main.querySelectorAll('.sech,.sfitiles')], grp: [...main.querySelectorAll('.homeg')] };
      const w = document.createElement('div'); w.className = 'sjh';
      w.innerHTML = H.page({ kicker: U.esc(v) + ' · ' + new Date().toLocaleDateString(T('ko-KR', 'en-GB'), { month: 'long', day: 'numeric', weekday: 'short' }), title: T('계획정비', 'Planned maintenance'), actions: off ? '' : H.btn('＋ ' + T('결함 등록', 'Report defect'), { d: { act: 'defNew' } }) + ' ' + H.btn(T('📝 실시 입력', '📝 Record job'), d('od'), true) })
        + (s && s.n ? '' : U.pmsHero(s, v, d, off)) + U.pmsKpis(s, d, hh)
        + (s && s.fw ? H.cols(H.card(T('앞으로 기한', 'Coming due') + ` <small>${T('주별 작업 수', 'jobs per week')}</small>`, U.chart.cols(s.fw, null, { ranges: [8, 12, 26], key: 'pmsfw', tone: 'warn', aria: T('앞으로 주별 기한 작업 수', 'Jobs due per week'), empty: T('이 기간에 기한이 오는 작업이 없습니다', 'Nothing due in this range') })), H.card(T('최근 실시', 'Recently done') + ` <small>${T('주별 실시 기록', 'records per week')}</small>`, U.chart.cols(s.wk || [], null, { ranges: [8, 12, 26], r: 12, back: 1, key: 'pmswk', tone: 'ok', empty: T('이 기간에 실시 기록이 없습니다 — 실시 입력을 하면 여기에 쌓입니다', 'No work recorded in this range'), aria: T('주별 실시 기록 수', 'Records per week') }))) : '')
        + H.cols(H.card(T('처리할 일', 'To do') + ` <small>${T('결함 · 청구 · 선급 검사 · 재고', 'defects · requisitions · class · stock')}</small>`, H.rows(items)), H.card(T('빠른 작업', 'Quick actions'), quick))
        + (keep.sfi.length ? H.extra('🗂 ' + T('SFI 분류 바로가기', 'SFI shortcuts'), '', 'sjhSfi') : '') + (keep.grp.length ? H.extra('🔔 ' + T('담당자별 작업 알림 · 최근 기록 · 미결 결함', 'By rank · recent · open defects'), '', 'sjhGrp') : '')
        + H.foot(`${T('기준일', 'As of')} ${today()} · ${T('작업', 'Jobs')} ${c.n} · ${T('마스터', 'Master')} v${(db.master && db.master.version) || 0}`);
      const put = (id, nodes) => { const x = w.querySelector('#' + id + ' .sjh-in'); if (x) nodes.forEach(n => x.appendChild(n)); };
      put('sjhSfi', keep.sfi.filter(n => !n.classList.contains('sech'))); put('sjhGrp', keep.grp);
      try { const k = 'sejul_home_open', o = JSON.parse(localStorage.getItem(k) || '{}'); w.querySelectorAll('details.sjh-x').forEach(dt => { if (o[dt.id]) dt.open = true; dt.addEventListener('toggle', () => { o[dt.id] = dt.open; localStorage.setItem(k, JSON.stringify(o)); }); }); } catch (e) { }
      main.innerHTML = ''; main.appendChild(w); },
    /* 계획정비 홈 맨 위: 오늘 할 일 한 줄 + 바로 실시 입력 */
    hero() { if (route() !== 'home') return; const main = document.getElementById('main'); if (!main || main.querySelector('.sjx-hero')) return;
      const db = MODE === 'admin' ? OFFICE.ships[C.get('view') || ''] : SHIP; if (!db) return; const c = shipStats(db).c, n = (c.od || 0) + (c.d7 || 0); if (!c.n) { const h = document.createElement('div'); h.className = 'sjx-hero ok'; h.style.borderLeftColor = '#B8C0CC'; h.innerHTML = `<div class="tx"><small>${T('오늘 할 일', 'Today')} · ${U.esc(db.ship && db.ship.name || '')}</small><b>${T('아직 등록된 작업이 없습니다', 'No jobs registered yet')}</b><span>${T('선박 기기가 승인되면 선박의 계획정비 자료가 자동으로 들어옵니다.', 'Vessel data arrives automatically once a ship device is approved.')}</span></div>`; const h1 = main.querySelector('h1'), ph = (h1 && (h1.closest('.sjx-ph') || h1)) || main.firstElementChild; if (ph) ph.insertAdjacentElement('afterend', h); return; }
      const h = document.createElement('div'); h.className = 'sjx-hero' + (n ? '' : ' ok');
      h.innerHTML = `<div class="tx"><small>${T('오늘 할 일', 'Today')} · ${U.esc(db.ship && db.ship.name || '')}</small><b>${n ? `${T('기한 초과', 'Overdue')} <em class="r">${c.od}</em> · ${T('7일 이내', '≤ 7 days')} <em class="y">${c.d7}</em>` : '✅ ' + T('급한 작업이 없습니다', 'Nothing urgent')}</b><span>${n ? T('작업을 누르고 실시 기록을 입력하면 목록에서 빠집니다.', 'Open a job and record it to clear it.') : T('30일 이내 작업과 기록 없는 작업은 작업 목록에서 봅니다.', 'See upcoming jobs in the job list.')}</span></div>
        <button class="btn pri big" data-v9due="${n ? 'od' : 'd30'}">${n ? T('바로 실시 입력 →', 'Record now →') : T('작업 목록 보기 →', 'Job list →')}</button>`;
      const h1 = main.querySelector('h1'), ph = (h1 && (h1.closest('.sjx-ph') || h1)) || main.firstElementChild; if (ph) ph.insertAdjacentElement('afterend', h); else main.prepend(h); },
    sum() { const ships = MODE === 'admin' ? OFFICE.ships : (SHIP ? { [SHIP.ship.name]: SHIP } : {}), out = {};
      /* v93: 외항선 방선의 '설비 결함 Defect' 지적 → 그 선박 결함(결함 관리대장)으로 자동 등록 (id = VD_보고서_지적 고정 → 여러 사무실 기기가 만들어도 하나로 합쳐짐) */
      try { if (false && MODE === 'admin' && typeof newDefect === 'function') { const V = JSON.parse(localStorage.getItem('sejul_vdef') || 'null'); let ch = 0;   /* v95: 관리대장(def.js)이 맡음 */
          ((V && V.rows) || []).forEach(x => { const db = ships[x.ship]; if (!db) return; const L = DFS(db), d0 = L.find(d => d.id === x.key); db.delDef = db.delDef || {};
            if (x.del) { if (d0 && d0.st !== 'closed' && (typeof dStep !== 'function' || dStep(d0) <= 1)) { db.delDef[d0.id] = Date.now(); db.defects = L.filter(d => d.id !== d0.id); ch++; } return; }
            if (d0) { d0.vdone = x.done || ''; d0.vver = x.ver || ''; return; }
            const t1 = String(x.title || String(x.desc || '').split('\n')[0] || '').trim().slice(0, 80) || T('방선 지적 결함', 'Visit finding defect');
            const d = newDefect(db, { eq: '', title: t1, desc: x.desc || t1, found: x.date || today(), by: x.by || T('감독', 'Superintendent'), sev: 'B', src: 'other', srcO: T('감독 방선 (외항선)', 'Superintendent visit (foreign)') });
            d.id = x.key; d.vref = { rid: x.rid, fid: x.fid }; d.reg = 1; d.vdone = x.done || ''; d.vver = x.ver || ''; if (d.steps.length > 1) d.steps.length = 1; d.upd = Date.now(); L.push(d); ch++; });
          if (ch && typeof persist === 'function') persist(); } } catch (e) { console.warn('vdef', e); }
      /* v90: 결함 번호가 겹치면 (선박·사무실이 따로 등록) 먼저 등록한 쪽은 그대로, 나중 것에 새 번호 */
      try { let fixed = 0; for (const db of Object.values(ships)) { if (!db || typeof DFS !== 'function' || typeof defNo !== 'function') continue; const by = {};
          DFS(db).forEach(d => { if (d && d.no) (by[d.no] = by[d.no] || []).push(d); });
          for (const L of Object.values(by)) { if (L.length < 2) continue; const k0 = d => String(((d.steps || [])[0] || {}).at || '') + '|' + d.id; L.sort((a, b) => k0(a).localeCompare(k0(b)));
            for (const d of L.slice(1)) { const o = d.no; d.no = defNo(db); d.upd = Date.now(); (d.renum = d.renum || []).push([o, d.no, today()]); fixed++; } } }
        if (fixed && typeof persist === 'function') { persist(); console.info('defect renumbered', fixed); } } catch (e) { console.warn('defNo fix', e); }
      /* v93: 방선 지적 → 결함 번호("SUNNY QUEEN D-2026-001")를 방선 보고서로 돌려줌 */
      try { if (false && MODE === 'admin') { const m = {}; Object.entries(ships).forEach(([n, db]) => DFS(db).forEach(d => { if (d.vref && d.no) m[d.id] = n + ' ' + d.no; })); const js = JSON.stringify(m);
          if (localStorage.getItem('sejul_vdef_map_h') !== js) { localStorage.setItem('sejul_vdef_map', JSON.stringify({ at: Date.now(), m })); localStorage.setItem('sejul_vdef_map_h', js); } } } catch (e) { }
      for (const [n, db] of Object.entries(ships)) { try { try { if (typeof invSeed === 'function') invSeed(db); if (typeof invDedupe === 'function') invDedupe(db); } catch (e) { }   /* 인벤토리 기본 자료를 먼저 넣고 셈 — 재고 화면과 같은 숫자 */
        const { c } = shipStats(db), td = typeof opsTodo === 'function' ? opsTodo(db) : { O: [], S: [] };
        out[n] = { od: c.od, d7: c.d7, d30: c.d30, nd: c.nd, cri: c.cri, def: c.def, defA: c.defA, low: c.low, n: c.n, E: c.E, S: td.S.slice(0, 15), O: td.O.slice(0, 15),
          /* 배지·선박 고르기용 전체 개수 (목록은 15개까지만 보내므로 따로 셈) — cl: 선급 검사(기한 초과·검사 기간 중) · kod: 검교정 기한 초과 */
          on: td.O.filter(x => !['cls', 'req'].includes(x[0])).length, rq: td.O.filter(x => x[0] === 'req').length, cl: td.O.filter(x => x[0] === 'cls').length,
          kod: (() => { try { return typeof calRows === 'function' ? calRows(db).filter(x => ['od', 'd7', 'd30'].includes(x.s.st)).length : 0; } catch (e) { return 0; } })(),   /* 검교정 할 일 = 기한 초과 + 30일 안 */
          /* 재고·구매 요약 (인벤토리 화면과 같은 계산) */
          lawBad: (() => { try { return typeof lawStat === 'function' ? lawStat(db).bad : null; } catch (e) { return null; } })(),
          medBad: (() => { try { return typeof medLawStat === 'function' ? medLawStat(db).bad : null; } catch (e) { return null; } })(),
          rqOpen: (typeof RQS === 'function' ? RQS(db) : []).filter(r => ['sent', 'ack', 'order', 'part', 'hold'].includes(r.st)).length,
          rqWait: (typeof RQS === 'function' ? RQS(db) : []).filter(r => ['order', 'part'].includes(r.st)).length,
          D: td.O.filter(x => x[0] === 'def').slice(0, 30).map(x => [x[1], x[2], x[3]]),
          R: (typeof RQS === 'function' ? RQS(db) : []).filter(r => r.st === 'sent').slice(0, 30).map(r => [r.id, r.no + (r.kind === 'rep' ? ' (수리 repair)' : '') + ' · ' + (r.items || []).length + '건', r.urg === 'u' ? 'u' : 'n']),
          /* 작업 연기: P = 승인 대기(사무실 알림) / Q = 최근 30일 결정(선박 알림) */
          /* 그래프: 최근 12주 실시 건수 · 앞으로 8주 기한 건수 */
          /* 실시율: 월간 보고서와 같은 계산 (실시 ÷ (계획 − 아직 기한 전)) — 이번 달 · 지난달 */
          mr: (() => { try { if (typeof mrData !== 'function') return null; const t = today(), ym = t.slice(0, 7), d = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 2, 1), pm = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); return [ym, pm].map(m => { const r = mrData(db, m); return [m, r.plan, r.done, r.pend]; }); } catch (e) { return null; } })(),
          wk: (() => { const a = Array(26).fill(0), t0 = Date.parse(today()); (db.hist || []).forEach(h => { const d = Math.floor((t0 - Date.parse(h.date)) / (7 * 864e5)); if (d >= 0 && d < 26) a[25 - d]++; }); return a; })(),
          fw: (() => { const a = Array(26).fill(0), t0 = Date.parse(today()); try { calcAll(db).forEach(x => { if (!x.s.due) return; const d = Math.floor((Date.parse(x.s.due) - t0) / (7 * 864e5)); if (d >= 0 && d < 26) a[d]++; }); } catch (e) { } return a; })(),
          P: (db.ppr || []).filter(r => r.st === 'req').slice(0, 30).map(r => [r.id, r.no + ' ' + String(r.desc || '').slice(0, 50) + ' → ' + r.due + (r.cri ? ' (CRI)' : '')]),
          Q: (db.ppr || []).filter(r => (r.st === 'ok' || r.st === 'rej') && Date.now() - (r.upd || 0) < 30 * 864e5).slice(-30).map(r => [r.id, r.no + ' ' + String(r.desc || '').slice(0, 50) + (r.st === 'ok' ? ' → ' + (r.dDue || r.due) : ' — ' + String(r.dNote || '').slice(0, 60)), r.st]),
          DFE: false ? DFS(db).map(d => { const L = (d.fl && d.fl.ev) || [], x = L[L.length - 1]; return x && ['confirm', 'back1', 'back3', 'close'].includes(x.k) && Date.now() - x.at < 3 * 864e5 ? [d.id, `${n} ${d.no} ${String(d.title || '').slice(0, 50)}`, x.k, x.at, String(x.msg || '').slice(0, 80)] : null; }).filter(Boolean).slice(-30) : [] }; } catch (e) { } }
      /* 증서·검사: 선급 검사는 KR 증서 자료에서 오므로 사무실은 8척 모두 셈 (그 선박의 계획정비 자료가 아직 없어도) */
      const cert = {}; try { const names = new Set(Object.keys(ships)); if (MODE === 'admin' && typeof KR_DB !== 'undefined') Object.keys(KR_DB).forEach(k => names.add(k));
        names.forEach(n => { try { const db = ships[n] || newDB(n), CI = typeof clsItems === 'function' ? clsItems(db) : [], st = CI.map(x => clsSt(x).st), coc = CI.filter((x, i) => x.cat === 'coc' && st[i] === 'd30').length, K = ships[n] && typeof calRows === 'function' ? calRows(db).map(x => x.s.st) : [];
          cert[n] = { cl: typeof clsAlerts === 'function' ? clsAlerts(db).length : 0, od: st.filter(x => x === 'od').length, win: st.filter(x => x === 'd7' || x === 'win').length, soon: st.filter(x => x === 'd30').length, kod: K.filter(x => ['od', 'd7', 'd30'].includes(x)).length, kover: K.filter(x => x === 'od').length }; } catch (e) { } }); } catch (e) { }
      localStorage.setItem('sejul_sum_pms', JSON.stringify({ at: Date.now(), mode: MODE, ships: out, cert })); try { window.SJUI && SJUI.badgePaint && SJUI.badgePaint(); } catch (e) { }
      /* v89 관리대장: 결함 목록 (자료는 계획정비에 그대로 — 관리대장 도구는 이 목록을 보여 주고 누르면 결함 화면으로 감) */
      if (false) try { const rows = []; for (const [n, db] of Object.entries(ships)) { (typeof DFS === 'function' ? DFS(db) : []).forEach(d => {   /* v95: 결함 목록은 관리대장(def.js)이 만듦 */ if (!d || d.del) return; const k = typeof dStep === 'function' ? dStep(d) : 0, s6 = (d.steps || [])[6], en = (() => { try { return typeof eqName === 'function' ? eqName(db, d.eq) : ''; } catch (e) { return ''; } })();
          rows.push({ id: d.id, ship: n, no: d.no || '', t: String(d.title || '').replace(/\s+/g, ' ').slice(0, 120), eq: String(en || '').slice(0, 60), sev: d.sev || 'B', cri: d.cri ? 1 : 0, date: d.found || '', step: k, st: d.st === 'closed' ? 'closed' : 'open', cdate: d.st === 'closed' && s6 ? (s6.d || s6.date || '') : '', src: d.vref ? 'vst' : (((d.steps || [])[0] || {}).f || {}).src || '', job: d.hid ? 1 : 0, rid: d.vref ? d.vref.rid : '', fid: d.vref ? d.vref.fid : '', vdone: d.vdone || '', vver: d.vver || '', ph: (d.rph || []).length + (d.fph || []).length, s5: ((d.steps || [])[4] || {}).d || '', turn: window.sjDTurn ? sjDTurn(d) : 0, due: ((((d.steps || [])[2] || {}).f) || {}).target || '', back: (d.fl && d.fl.back) ? 1 : 0, ...(() => { /* v94.16: 분류(2.8.1) · 특별 관리 · 선급·기국 통보 · 24시간 경고 */ try { const c = window.sjDCat ? sjDCat(d) : null, S = d.steps || [], f3 = ((S[3] || {}).f) || {}, f0 = ((S[0] || {}).f) || {}, L = (d.fl && d.fl.ev) || [], rp = L.filter(x => x.k === 'report').pop(), tn = window.sjDTurn ? sjDTurn(d) : 0;
            const w24 = d.st === 'closed' ? '' : tn === 1 && d.found && Date.now() - Date.parse(d.found) > 864e5 ? 'S' : tn === 2 && rp && Date.now() - rp.at > 864e5 ? 'O' : '';
            return { cat: c ? c.cats : [], sp: c && c.special ? 1 : 0, fbk: c ? c.src : '', srcO: f0.srcO || '', cls: f3.cls === 'req' ? (f3.clsD || '?') : '', flg: f3.flg === 'req' ? (f3.flgD || '?') : '', inc: f0.incNo || '', w24 }; } catch (e) { return {}; } })(), ev: (() => { const L = (d.fl && d.fl.ev) || []; const x = L[L.length - 1]; return x ? [x.k, x.at] : null; })() }); }); }
        rows.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.no || '').localeCompare(a.no || ''));
        localStorage.setItem('sejul_reg_def', JSON.stringify({ at: Date.now(), mode: MODE, ships: Object.keys(ships), rows })); } catch (e) { console.warn('regDef', e); }
      /* 앱 전체 검색용 목록 (장비 · 작업 · 결함 · 품목) */
      try { const ix = {}; for (const [n, db] of Object.entries(ships)) { const cut = x => String(x || '').slice(0, 70);
          ix[n] = { e: eqList(db).map(e => [e.id, cut(e.name), e.sfi, cut(e.maker)]), j: db.master.jobs.map(j => [j.code, cut(j.desc), j.eq, j.pid || '']),
            d: (typeof DFS === 'function' ? DFS(db) : []).map(d => [d.id, d.no || '', cut(d.title), d.st === 'closed' ? 1 : 0]), s: spItems(db).map(i => [i.id, cut(i.name), cut(i.pno), i.impa || '']),
            r: (typeof RQS === 'function' ? RQS(db) : []).filter(r => !(MODE === 'admin' && r.st === 'draft')).map(r => [r.id, r.no || '', (r.items || []).slice(0, 3).map(x => cut(x.name)).join(', '), r.st]) }; }
        const js = JSON.stringify({ at: Date.now(), v: ix }); if (localStorage.getItem('sejul_idx_pms_h') !== String(js.length)) { localStorage.setItem('sejul_idx_pms', js); localStorage.setItem('sejul_idx_pms_h', String(js.length)); } } catch (e) { console.warn('idx', e); } },
    hookRender() { const r0 = render; render = function () { try { const v = C.get('view') || ''; if (MODE === 'admin' && v && OFFICE.ships[v] && OFFICE.sel !== v) OFFICE.sel = v; } catch (e) { }   /* 사무실: 항상 왼쪽 메뉴에서 고른 선박 */
      const x = r0.apply(this, arguments); try { PMS.after(); } catch (e) { } navDeco(); sumSoon(PMS); return x; };
      /* 저장·동기화 때 상단 줄만 다시 그려도(renderTop) 새 탭 모양 유지 — 예전 모양으로 깜빡이지 않게 */
      try { if (typeof renderTop === 'function' && !renderTop.sjx) { const t0 = renderTop; renderTop = function () { const y = t0.apply(this, arguments); navDeco(); sumSoon(PMS); return y; }; renderTop.sjx = 1; } } catch (e) { } }
  };
  /* ---------- 위험성 관리 ---------- */
  const RSK = {
    /* 위험성 관리 홈 — 앱 공통 홈 틀 */
    home() { const H = U.H, off = DB.settings.site === 'office', vn = off ? (C.get('view') || '') : (typeof vesselName === 'function' ? vesselName() : '');
      const cnt = (arr, fn, k) => (arr || []).filter(x => { try { return fn(x)[0] === k; } catch (e) { return false; } }).length;
      const mocw = (DB.mocs || []).filter(m => { try { return mocStatus(m)[0] === 'wait' && m.cls !== 'emg'; } catch (e) { return false; } }).length;
      const r = { draft: cnt(DB.ras, raStatus, 'draft'), wait: cnt(DB.ras, raStatus, 'wait') + mocw, stop: cnt(DB.ras, raStatus, 'stop'), act: cnt(DB.ptws, ptwStatus, 'act'), moc: (DB.mocs || []).filter(m => !(m.close && m.close.apvDate)).length };
      const cont = typeof contList === 'function' ? contList() : [], k = v => ({ d: { a: 'kpiGo', v } });
      const hero = r.stop ? { tone: 'r', title: `${T('작업 중지', 'Stopped')} <em class="r">${r.stop}</em>${T('건 — 대책 보완 필요', ' — revise controls')}`, sub: T('잔여 위험 "불가" 평가가 있습니다. 대책을 보완하고 다시 평가하세요.', 'Residual risk is unacceptable — revise and re-assess.'), btn: Object.assign({ label: T('확인하기 →', 'Review →') }, k('raList:stop')) }
        : off && r.wait ? { tone: 'y', title: `${T('회사 승인 대기', 'Awaiting approval')} <em class="y">${r.wait}</em>${T('건', '')}`, sub: T('선박이 보낸 위험성 평가·MoC 승인 요청입니다.', 'Approval requests from the ship.'), btn: { label: T('검토·결정 →', 'Review →'), d: { sjinb: 'apv' } } }
        : cont.length ? { tone: 'b', title: `${T('진행 중인 작업', 'Work in progress')} <em>${cont.length}</em>${T('건', '')}`, sub: cont.slice(0, 2).map(([x]) => (x.no ? x.no + ' ' : '') + (x.title || '')).map(U.esc).join(' · '), btn: { label: T('이어서 하기 →', 'Continue →'), d: { a: 'contOpen' } } }
        : r.wait ? { tone: 'y', title: `${T('DPA·회사 승인 대기', 'Awaiting approval')} <em class="y">${r.wait}</em>${T('건', '')}`, sub: T('승인되면 알림이 옵니다.', 'You will be notified when approved.'), btn: Object.assign({ label: T('보기 →', 'View →') }, k('raList:wait')) }
        : off ? { tone: 'g', title: '✅ ' + T('승인 대기 중인 요청이 없습니다', 'No pending approvals'), sub: '' }
        : { tone: 'g', title: '✅ ' + T('진행 중인 작업이 없습니다', 'No work in progress'), sub: T('작업 전에 위험성 평가 → TBM → 작업허가(PTW) 순서로 진행합니다.', 'Before work: RA → TBM → PTW.'), btn: { label: T('새 작업 시작 →', 'Start work →'), d: { a: 'newRA' } } };
      hero.kicker = T('오늘 할 일', 'Today') + (vn ? ' · ' + U.esc(vn) : '');
      let al = []; try { al = alerts(); } catch (e) { }
      const rows = al.filter(x => x.l !== 'ok').map(x => { const [a, ...b] = String(x.m).split(' — '); return { bar: x.l === 'err' ? 'r' : x.l === 'warn' ? 'y' : '', t: a, sub: b.join(' — '), act: x.a ? T('열기', 'Open') : '', d: x.a ? Object.assign({ a: x.a }, x.d || {}) : null }; });
      const kindL = { ra: T('위험성 평가', 'RA'), ptw: 'PTW', moc: 'MoC', rir: T('식별 보고', 'Risk ID') };
      const rec = [...(DB.ras || []).map(x => ['ra', x, x.title, raStatus]), ...(DB.ptws || []).map(x => ['ptw', x, typeof ptwDesc === 'function' ? ptwDesc(x) : x.desc, ptwStatus]), ...(DB.mocs || []).map(x => ['moc', x, x.title, mocStatus]), ...(DB.rirs || []).map(x => ['rir', x, x.desc, null])].sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0)).slice(0, 6)
        .map(([kk, x, tt, fn]) => { let st = ''; try { st = fn ? fn(x)[1] : ''; } catch (e) { } return { t: `${kindL[kk]} ${x.no || ''} ${tt || ''}`, sub: [st, x.updatedAt ? new Date(x.updatedAt).toLocaleDateString() : ''].filter(Boolean).join(' · '), act: T('열기', 'Open'), d: { a: 'open', k: kk, id: x.id } }; });
      const quick = H.quick((off ? [] : [{ d: { a: 'newRA' }, bg: 'var(--sj-blu-bg,#E8F0FB)', fg: 'var(--sj-tx,#1A2233)', ic: 'M12 5v14M5 12h14', t: T('새 작업 시작 (위험성 평가)', 'Start work (RA)'), sub: T('작업 선택 → RA → TBM → PTW → 출력', 'RA → TBM → PTW → print') },
        { d: { a: 'contOpen' }, bg: 'var(--sj-grn-bg,#E6F5EC)', fg: 'var(--sj-grn-fg,#1E7A45)', ic: 'M5 3l14 9-14 9z', t: T('진행 중 작업 이어서 하기', 'Continue work') + (cont.length ? ` (${cont.length})` : ''), sub: T('작성 중인 RA·PTW', 'Drafts and active permits') }])
        .concat([{ d: { a: 'newMoC' }, bg: 'var(--sj-pur-bg,#F1ECFB)', fg: 'var(--sj-blu-fg,#1D5FAE)', ic: 'M4 4v6h6M20 20v-6h-6M20 9A8 8 0 0 0 5.6 5.6L4 10M4 15a8 8 0 0 0 14.4 3.4L20 14', t: T('변화관리(MoC) 제안', 'Management of Change'), sub: T('변화평가표 · 점검표 · 긴급 MoC', 'Change form · checklist') },
          { d: { a: 'newRIR' }, bg: 'var(--sj-amb-bg,#FFF6D6)', fg: 'var(--sj-amb-fg,#8A6400)', ic: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', t: T('위험성 식별 보고', 'Risk identification report'), sub: T('새 위험 발견 시 선장 보고', 'Report a new hazard') },
          { d: { a: 'blankForms' }, bg: 'var(--sj-sf2,#F7F9FC)', fg: 'var(--sj-tx2,#4A5568)', ic: 'M6 9V3h12v6M6 18H4v-6h16v6h-2M8 14h8v7H8z', t: T('빈 양식 출력', 'Blank forms'), sub: T('F-RSK 6종 · F-SAF 7종', 'F-RSK ×6 · F-SAF ×7') }]));
      let band = '', crewX = ''; try { if (!off) { const nC = (DB.settings.crew || []).length; if (nC) crewX = H.extra('👥 ' + T(`승무원 명단 (Crew List) · ${nC}명`, `Crew list · ${nC}`), crewCardHTML(), 'sjhCrew'); else band = crewCardHTML(); } } catch (e) { }
      return `<div class="sjh">${H.page({ kicker: (vn ? U.esc(vn) + ' · ' : '') + (typeof today === 'function' ? today() : ''), title: off ? T('위험성 관리 · 회사 승인', 'Risk · approvals') : T('위험성 관리', 'Risk management'), actions: off ? H.btn(T('승인함 →', 'Approvals →'), { d: { sjinb: 'apv' } }, true) : H.btn('＋ ' + T('새 작업 시작', 'Start work'), { d: { a: 'newRA' } }, true) })}
        ${band ? `<div class="sjh-crew">${band}</div>` : ''}${H.hero(hero)}${U.rskKpis(r, k)}
        ${H.cols(H.card(T('확인 필요 항목', 'Action items'), H.rows(rows, { empty: '✅ ' + T('확인 필요 항목이 없습니다.', 'No action items.') })), H.card(T('빠른 작업', 'Quick actions'), quick))}
        ${crewX}${H.card(T('최근 작업', 'Recent'), H.rows(rec, { empty: T('아직 작성한 문서가 없습니다.', 'No documents yet.') }))}
        ${H.foot('RSK-P-01 R-0 · ' + (typeof APP_VER !== 'undefined' ? APP_VER : ''))}</div>`; },

    ok: () => typeof fsMerge === 'function' && typeof DB !== 'undefined' && typeof V !== 'undefined' && typeof A !== 'undefined' && typeof raStatus === 'function',
    hook() {
      try { const sm = setupMissing; setupMissing = () => sm().filter(x => !['fs', 'pc', 'vessel'].includes(x[0])); } catch (e) { }
      if (localStorage.getItem('sejul_restore_rsk')) { ['sejul_cloud_rsk_seen', 'sejul_cloud_rsk_pushed', 'sejul_restore_rsk'].forEach(k => localStorage.removeItem(k)); C.restoring = true; }
      try { fsCard = () => appCard('card') + '<div>'; pcNameHTML = () => ''; } catch (e) { }
      try { const h0 = V.home; V.home = () => h0().replace(/<div class="al (?:warn|err)" style="margin-bottom:14px"><span class="ic">(?:🔓|💾)[\s\S]*?<\/div>/, ''); } catch (e) { }
      try { const h1 = V.home; V.home = () => { try { return RSK.home(); } catch (e) { console.warn('rsk home', e); return h1(); } }; } catch (e) { }
      /* v97.17: 사무실 MoC — 관리대장 [＋ MoC 등록]에서 고른 곳(선박 또는 OFFICE)으로, 번호도 그 이름으로 (MOC-OFFICE-2026-001) */
      try { const nm = A.newMoC; A.newMoC = function () { if (DB.settings.site !== 'office') return nm.apply(this, arguments); let v = ''; try { v = sessionStorage.getItem('sejul_moc_new') || ''; sessionStorage.removeItem('sejul_moc_new'); } catch (e) { } v = v || C.get('view') || 'OFFICE';
        const m = newMoC(), pre = `MOC-${v.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12)}-${new Date().getFullYear()}-`; let mx = 0; DB.mocs.forEach(x => { if (x.no && x.no.startsWith(pre)) mx = Math.max(mx, parseInt(x.no.slice(pre.length)) || 0); });
        Object.assign(m, { vessel: v, no: pre + String(mx + 1).padStart(3, '0') }); if (v === 'OFFICE') { m.proposer = ''; m.proposerRank = ''; } DB.mocs.push(m); save(); go({ name: 'moc', id: m.id }); }; } catch (e) { console.warn('newMoC', e); }
    },
    apply() { let ch = 0; const s = DB.settings, co = C.company();
      Object.entries(co).forEach(([k, v]) => { if (s[k] !== v) { s[k] = v; ch++; } });
      const site = C.mode(); if ((s.site || 'ship') !== site) { s.site = site; ch++; }
      const v = C.get('vessel');
      if (site === 'ship' && v) { const known = typeof VESSELS !== 'undefined' && VESSELS.includes(v);
        if (known ? s.vessel !== v : (s.vessel !== '__other' || s.vesselOther !== v)) { if (known) s.vessel = v; else { s.vessel = '__other'; s.vesselOther = v; } if (typeof VESSEL_MAIL !== 'undefined' && VESSEL_MAIL[v]) s.shipEmail = VESSEL_MAIL[v]; ch++; } }
      const m = U.me(); if (m && m.status === 'approved') s.lastBackup = new Date().toISOString().slice(0, 10);   /* 서버에 사본이 있으므로 '데이터 파일 백업' 안내 끔 */
      if (ch) { save(); render(); } },
    view(v) { try { if (typeof go === 'function' && !v) go('home'); } catch (e) { } render(); },
    /* 승인: 전화·카톡·승인 코드 대신 서버로 (선박 요청 → 사무실 결정 → 선박 반영) */
    approvals() {
      const T2 = T, phone = () => { const s = DB.settings; return s.dpaPhone ? ` <span class="sub">(${T2('급하면 DPA에게 전화', 'urgent: call the DPA')} ☎ ${U.esc(s.dpaPhone)})</span>` : ''; };
      /* 선박 — 위험성 평가 ③ DPA 단계 */
      A.sjApprove = d => { const ra = (DB.ras || []).find(x => x.id === d.id); if (ra) return A.dpaFromRA({ id: ra.id });
        const m = (DB.mocs || []).find(x => x.id === d.id); if (!m) return toast(T2('항목을 찾지 못했습니다 — 동기화 후 다시', 'Not found — try after sync'));
        const q = dqAdd({ kind: 'moc', raNo: m.no, rq: mocRq(m), vessel: m.vessel, task: m.title, mocId: m.id, reason: T2('변화관리 회사 승인', 'MoC company approval') }); save(); go({ name: 'dpa' }); A.dqOpen({ id: q.id }); };
      A.sjMocReq = d => { const m = (DB.mocs || []).find(x => x.id === d.id); if (!m) return; m.reports = m.reports || []; m.reports.push({ at: nowLocal(), kind: 'request', to: T2('회사 서버', 'company server'), file: '' }); touch(m); save(); render(); toast(T2('회사에 승인 요청을 보냈습니다 — 결정되면 알림이 옵니다', 'Sent to the office — you will be notified')); };
      try { const mc0 = mocApvCard; mocApvCard = function (m, closed) { const a = m.apv, dec = a.dec || (a.date ? 'ok' : ''), h = mc0(m, closed); if (dec && dec !== 'reject') return h;
          const i = h.indexOf('<div class="stepbox"'), head = i > 0 ? h.slice(0, i) : (dec ? h : ''), sent = (m.reports || []).some(r => r.kind === 'request');
          return head + `<div class="sjx-srv">📡 <b>${sent ? T2('회사 승인 요청됨 — 서버로 전달', 'Approval requested via the server') : T2('회사 승인 요청', 'Ask the office for approval')}</b><br>${sent ? T2('사무실이 앱에서 결정하면 이 화면에 자동으로 반영되고 알림이 옵니다.', 'The office decision appears here automatically, with a notification.') : T2('변화평가표를 마쳤으면 아래 버튼을 누르세요. 회사(사무실 앱)에 바로 전달됩니다.', 'When the form is complete, press the button — it goes straight to the office app.')}${phone()}<br><button class="btn g big" data-a="sjMocReq" data-id="${m.id}" ${closed ? 'disabled' : ''}>📡 ${sent ? T2('다시 요청', 'Request again') : T2('회사에 승인 요청', 'Request approval')}</button></div>`; }; } catch (e) { }
      /* 사무실 — 공통 결정 창 (승인함·홈·알림에서 열림): 위험성 평가 DPA 승인 / MoC 회사 승인 — 계획정비의 연기·청구·결함과 같은 모양 */
      A.sjApprove0 = A.sjApprove;
      A.sjApprove = d => { if (DB.settings.site !== 'office' || !U.decide) return A.sjApprove0(d); try { return RSK.decide(d.id); } catch (e) { console.warn('decide', e); return A.sjApprove0(d); } };
      /* 사무실 — [DPA·회사 승인] 화면: 서버로 받은 요청 목록 */
      try { V.dpa = () => { const ras = (DB.ras || []).filter(r => { try { return raStatus(r)[0] === 'wait'; } catch (e) { return false; } }), mocs = (DB.mocs || []).filter(m => { try { return m.cls !== 'emg' && mocStatus(m)[0] === 'wait'; } catch (e) { return false; } });
          const done = (DB.dpaq || []).filter(x => x.dec).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 20);
          const row = (k, x) => `<tr><td><b>${U.esc(x.vessel || '')}</b></td><td>${k === 'moc' ? '🔄 MoC' : '📋 RA'} ${U.esc(x.no || '')}</td><td>${U.esc((x.title || '').split(' / ')[0])}</td><td>${k === 'ra' ? (gb ? gb(raMaxR(x)) : '') : ''}</td><td style="text-align:right"><button class="btn g" data-a="sjApprove" data-id="${x.id}">✍️ ${T2('검토·결정', 'Review & decide')}</button></td></tr>`;
          return `<div class="page-h"><h2>${bi('DPA·회사 승인', 'Approvals')}</h2></div>
            <div class="card"><h3>📥 ${T2('승인 요청', 'Requests')} <span class="sub">${T2('선박이 보낸 요청이 서버로 자동으로 들어옵니다 — 결정하면 선박 화면에 바로 반영되고 선박에 알림이 갑니다', 'Requests arrive via the server; decisions reach the ship automatically')}</span></h3>
            ${ras.length + mocs.length ? `<div class="tw"><table class="t"><tr><th>${T2('선박', 'Vessel')}</th><th>${T2('구분·번호', 'Type / No.')}</th><th>${T2('작업·제목', 'Task / title')}</th><th>${T2('잔여 위험', 'Residual')}</th><th></th></tr>${ras.map(x => row('ra', x)).join('')}${mocs.map(x => row('moc', x)).join('')}</table></div>` : `<div class="al ok"><span class="ic">✅</span><span class="tx">${T2('기다리는 승인 요청이 없습니다.', 'No requests waiting.')}</span></div>`}</div>
            ${done.length ? `<div class="card"><h3>🗂 ${T2('최근 결정', 'Recent decisions')}</h3><div class="tw"><table class="t"><tr><th>${T2('결정일', 'Date')}</th><th>${T2('선박', 'Vessel')}</th><th>${T2('번호', 'No.')}</th><th>${T2('결정', 'Decision')}</th><th>DPA</th></tr>${done.map(x => `<tr><td>${U.esc(x.decAt || '')}</td><td>${U.esc(x.vessel || '')}</td><td>${U.esc(x.raNo || '')}</td><td>${U.esc(t(DPA_DEC[x.dec][0], DPA_DEC[x.dec][1]))}</td><td>${U.esc(x.dpaName || '')}</td></tr>`).join('')}</table></div></div>` : ''}`; }; } catch (e) { }
      try { const t0 = toast; toast = function (m) { if (/^(승인 코드 발급|Code issued)/.test(String(m))) m = T2('결정을 저장했습니다 — 선박으로 전달됩니다', 'Decision saved — sent to the ship'); return t0.apply(this, [m].concat([].slice.call(arguments, 1))); }; } catch (e) { }
      /* 사무실 결정 → MoC도 동기화되게 (갱신 시각) */
      try { const iss = A.dqIssue; A.dqIssue = () => { const q = MODAL && dqOf(MODAL.id); iss(); try { if (q && q.mocId) { const m = DB.mocs.find(x => x.id === q.mocId); if (m) { touch(m); save(); } } } catch (e) { } }; } catch (e) { }
      /* 결정 창: 코드·카톡 대신 '서버로 전달' 안내 */
      try { const rm0 = renderModal; renderModal = function () { const x = rm0.apply(this, arguments); try { if (MODAL && MODAL.k === 'dq') { const el = document.getElementById('modal'); if (!el) return x;
            const ib = el.querySelector('[data-a=dqIssue]'); if (ib) ib.innerHTML = '✅ ' + T2('결정 저장 · 선박으로 전달', 'Save decision · send to ship');
            const eb = el.querySelector('[data-a=dqEdit]'); if (eb) eb.textContent = '✎ ' + T2('결정 변경', 'Change decision');
            el.querySelectorAll('h4.dqsec').forEach(h => { if (/선박에 전달|Send to the ship/.test(h.textContent) && !h.dataset.sj) { h.dataset.sj = 1; h.innerHTML = '📡 ' + T2('선박에 전달 — 서버로 자동', 'Sent to the ship automatically'); let n = h.nextElementSibling; if (n && n.classList.contains('sub')) n.innerHTML = T2('결정이 저장되었습니다. 선박 기기가 인터넷에 연결되면 위험성 평가 화면에 바로 반영되고, 선박에 알림이 갑니다. 전화·카톡·메일로 따로 알릴 필요가 없습니다.', 'Saved. It reaches the ship automatically when it is online, with a notification. No call, chat or e-mail needed.'); } }); } } catch (e) { } return x; }; } catch (e) { }
    },
    decide(id) { const ra = (DB.ras || []).find(x => x.id === id), m = ra ? null : (DB.mocs || []).find(x => x.id === id); if (!ra && !m) return toast(T('항목을 찾지 못했습니다 — 동기화 후 다시', 'Not found — try after sync'));
      const q = ra ? dqFromRA(ra) : dqAdd({ kind: 'moc', raNo: m.no, rq: mocRq(m), vessel: m.vessel, task: m.title, mocId: m.id, reason: T('변화관리 회사 승인', 'MoC company approval') }); save();
      const hi = q.kind !== 'moc' && dqHigh(q), stx = ra ? raStatus(ra) : mocStatus(m), tone = { wait: 'wait', stop: 'rej', ok: 'ok', act: 'prog', draft: 'draft', done: 'done' }[stx[0]] || 'prog';
      const TY = { prejob: T('작업 전 위험성 평가', 'Pre-job RA'), periodic: T('정기 위험성 평가', 'Periodic RA'), unplanned: T('비계획 / 임시 평가', 'Unplanned RA'), simops: T('동시작업 (SIMOPS)', 'SIMOPS') };
      const rows = ra ? [[T('평가 구분', 'Type'), U.esc(TY[ra.type] || ra.type || '')], [T('작업 장소', 'Location'), U.esc(ra.location || '-')], [T('작업 예정일', 'Work date'), U.esc(ra.workDate || ra.date || '-')], [T('평가팀', 'Team'), U.esc((ra.team || []).map(x => typeof x === 'string' ? x : [x.rank, x.name].filter(Boolean).join(' ')).join(', ') || '-')],
          [T('작업허가', 'Permits'), U.esc((ra.ptw || []).join(', ') || '-')], [T('위험도', 'Risk'), `${T('초기', 'Initial')} ${gb(maxG(ra.hazards.map(hzI)))} → ${T('잔여', 'Residual')} ${gb(raMaxR(ra))}`], [T('승인 사유', 'Why DPA'), U.esc(q.reason || '-')], [T('선장 승인', 'Master'), U.esc([ra.apv.master, ra.apv.masterDate].filter(Boolean).join(' · ') || '-')]]
        : [[T('구분', 'Category'), U.esc([m.cat, m.cls].filter(Boolean).join(' · '))], [T('제안자', 'Proposed by'), U.esc([m.proposerRank, m.proposer, m.date].filter(Boolean).join(' · '))], [T('필요성', 'Need'), U.esc(m.need || '-')], [T('변경 내용', 'Change'), U.esc(m.content || '-')], [T('영향', 'Impact'), U.esc(m.impact || '-')], [T('기간', 'Duration'), U.esc(m.dur === 'temp' ? T('임시', 'Temporary') + ` ${m.start || ''} ~ ${m.end || ''}` : T('영구', 'Permanent'))]];
      const hz = ra && ra.hazards.length ? U.sjdTable(['#', T('위험 요인', 'Hazard'), T('초기', 'Initial'), T('감소 대책', 'Controls'), T('잔여', 'Residual')], ra.hazards.map((h, i) => [i + 1, `<b>${U.esc(h.hazard)}</b>`, gb(hzI(h)), h.controls.map(c => U.esc(c.t)).join('<br>'), gb(hzR(h))])) : '';
      const last = ra && ra.apv.lastReject ? [[ra.apv.lastReject.at, ra.apv.lastReject.name, T('이전 반려: ', 'Returned before: ') + (ra.apv.lastReject.items || '')]] : [];
      const run = dec => v => { if (dec === 'ok' && hi) return T('잔여 위험 "높음" — 조건부 승인 또는 반려만 가능합니다 (RSK-P-01 3.4)', 'Residual High: conditional approval or return only');
        Object.assign(q, { dec, dpaName: v.name, cond: v.cond, code: apvCode(q.rq, dec, q.kind === 'moc' ? 'MOC' : ''), decAt: today(), updatedAt: Date.now() }); DB.settings.dpaName = v.name;
        if (m) { mocApplyRec(m, dec, q.dpaName, q.cond, f6(q.code)); touch(m); }
        if (ra) { if (dec === 'reject') ra.apv.lastReject = { at: nowLocal(), name: q.dpaName, items: q.cond }; Object.assign(ra.apv, { dpaDecision: dec, dpaName: q.dpaName, dpaDecDate: q.decAt, dpaComment: q.cond, dpaCode: q.code, rq: q.rq }); dpaApply(ra); touch(ra); }
        save(); render(); toast(T('결정을 저장했습니다 — 선박으로 전달됩니다', 'Decision saved — sent to the ship')); };
      U.decide({ kind: ra ? T('위험성 평가 · DPA 승인', 'Risk assessment · DPA') : T('변화관리 · 회사 승인', 'MoC · company approval'), tool: 'rsk', vessel: (ra || m).vessel, no: (ra || m).no, title: String((ra || m).title || '').split(' / ')[0], sub: hi ? `<b style="color:var(--sj-red-fg,#C62828)">${T('잔여 위험 "높음" — 조건 없는 승인 불가', 'Residual High — plain approval not allowed')}</b>` : '', st: [stx[1], tone],
        rows, secs: [{ h: T('위험 요인 · 대책', 'Hazards & controls'), html: hz }], hist: last,
        fields: [{ id: 'name', label: T('DPA 성명', 'DPA name'), value: DB.settings.dpaName || '', req: 1 }, { id: 'cond', label: T('승인 조건 / 보완 요청 사항 (한 줄에 하나 — 조건부·반려 시 필수)', 'Conditions / items to revise (one per line)'), type: 'ta', value: q.cond || '' }],
        acts: [{ k: 'open', label: T('문서 전체 보기', 'Open document'), tone: 'neu', run: () => { A.open({ k: ra ? 'ra' : 'moc', id }); } },
          { k: 'reject', label: '↩ ' + T('반려', 'Return'), tone: 'rej', need: ['name', 'cond'], run: run('reject') }, { k: 'cond', label: T('조건부 승인', 'Approve w/ conditions'), tone: 'cond', need: ['name', 'cond'], run: run('cond') },
          { k: 'ok', label: '✓ ' + T('승인', 'Approve'), tone: 'ok', need: ['name'], off: hi ? T('잔여 위험 높음 — 조건부 승인 또는 반려', 'Residual High') : '', run: run('ok') }] }); },
    shipStep() { if (DB.settings.site === 'office') return; const k = document.querySelector('[data-a=dpaKakao]'); if (!k) return; const box = k.closest('.stepbox'); if (!box || box.dataset.sj) return;
      const S = DB.settings; box.dataset.sj = 1; box.outerHTML = `<div class="sjx-srv">📡 <b>${T('DPA 승인 요청 — 서버로 자동 전달됨', 'DPA approval requested via the server')}</b><br>${T('DPA가 사무실 앱에서 결정하면 이 화면에 바로 반영되고 알림이 옵니다. 요청번호·승인 코드·카톡·메일은 필요 없습니다.', 'The DPA decides in the office app; the result appears here with a notification. No request number, code, chat or e-mail needed.')}${S.dpaPhone ? ` <span class="sub">(${T('급하면 DPA에게 전화', 'urgent: call the DPA')} ☎ ${U.esc(S.dpaPhone)})</span>` : ''}</div>`;
      const c = document.getElementById('dpaCodeIn'); if (c) { const b2 = c.closest('.stepbox'); if (b2) b2.style.display = 'none'; } },
    sum() { const by = {}, g = n => by[n] = by[n] || { draft: 0, wait: 0, stop: 0, act: 0, moc: 0, items: [] };
      const st = (f, x) => { try { return f(x)[0]; } catch (e) { return ''; } };
      (DB.ras || []).forEach(r => { const k = st(raStatus, r), b = g(r.vessel || '—'); if (b[k] != null && k !== 'act') { b[k]++; if (b.items.length < 10) b.items.push([k, r.id, (r.no ? r.no + ' ' : '') + (r.title || '')]); } });
      (DB.ptws || []).forEach(p => { if (st(ptwStatus, p) !== 'act') return; const b = g(p.vessel || '—'); b.act++; const e = p.to ? new Date(p.to) : null; if (e && !isNaN(e)) (b.ptw = b.ptw || []).push({ id: p.id, no: p.no || 'PTW', t: String(p.desc || p.location || '').slice(0, 60), end: e.toISOString() }); });
      (DB.ras || []).forEach(r => { const dec = r.apv && r.apv.dpaDecision; if (dec) (g(r.vessel || '—').dpa = g(r.vessel || '—').dpa || []).push({ id: r.id, no: r.no || '', t: String(r.title || '').slice(0, 60), dec }); });
      (DB.mocs || []).forEach(m => { if (!(m.close && m.close.apvDate)) g(m.vessel || '—').moc++; let ms = ''; try { ms = mocStatus(m)[0]; } catch (e) { } if (ms === 'wait' && m.cls !== 'emg') { const b = g(m.vessel || '—'); b.wait++; if (b.items.length < 12) b.items.push(['mocw', m.id, 'MoC ' + (m.no || '') + ' ' + (m.title || '')]); } });
      /* 월별 건수 (월간 보고서용): 위험성 평가 · 작업허가 · TBM · MoC */
      const mo = (v, d, k) => { const ym = String(d || '').slice(0, 7); if (!/^\d{4}-\d{2}$/.test(ym)) return; const b = g(v || '—'); b.mo = b.mo || {}; (b.mo[ym] = b.mo[ym] || { ra: 0, ptw: 0, tbm: 0, moc: 0 })[k]++; };
      (DB.ras || []).forEach(r => { mo(r.vessel, r.date, 'ra'); if (r.tbm && r.tbm.date) mo(r.vessel, r.tbm.date, 'tbm'); }); (DB.ptws || []).forEach(p => mo(p.vessel, p.from || p.issuedAt, 'ptw')); (DB.mocs || []).forEach(m => mo(m.vessel, m.date || m.propDate, 'moc'));
      localStorage.setItem('sejul_sum_rsk', JSON.stringify({ at: Date.now(), site: DB.settings.site, crew: (DB.settings.crew || []).length, v: by }));
      /* v89 관리대장: 변화관리(MoC) 목록 */
      try { const rows = (DB.mocs || []).filter(m => m && !m.del).map(m => { let ms = ['', '']; try { ms = mocStatus(m); } catch (e) { } return { id: m.id, ship: m.vessel || '—', no: m.no || '', t: String(m.title || '').replace(/\s+/g, ' ').slice(0, 120), cat: m.cat || '', cls: m.cls || '', date: m.date || m.propDate || '', dur: m.dur || '', end: m.end || '', stc: ms[0], stt: ms[1], cdate: (m.close && m.close.apvDate) || '' }; })
          .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.no || '').localeCompare(a.no || ''));
        localStorage.setItem('sejul_reg_moc', JSON.stringify({ at: Date.now(), site: DB.settings.site, rows })); } catch (e) { console.warn('regMoc', e); } try { window.SJUI && SJUI.badgePaint && SJUI.badgePaint(); } catch (e) { }
      try { const ix = {}, cut = x => String(x || '').slice(0, 80), add = (k, x, t) => ((ix[x.vessel || '—'] = ix[x.vessel || '—'] || []).push([k, x.id, x.no || '', cut(t)]));
        (DB.ras || []).forEach(x => add('ra', x, x.title)); (DB.ptws || []).forEach(x => add('ptw', x, x.desc || x.location)); (DB.mocs || []).forEach(x => add('moc', x, x.title)); (DB.rirs || []).forEach(x => add('rir', x, x.desc));
        localStorage.setItem('sejul_idx_rsk', JSON.stringify({ at: Date.now(), v: ix })); } catch (e) { } },
    /* 출력 버튼 자리 통일: 모든 화면 제목줄 오른쪽 (주 버튼 왼쪽) — 목록 화면은 대장 출력, 문서 화면은 그 문서 출력 */
    prtHead() { const main = document.getElementById('main'), ph = main && (main.querySelector(':scope>.page-h') || main.querySelector('.sjh-hd')); if (!ph || ph.querySelector('.sjx-prt')) return;
      const vn = VIEW.name, LIST = ['home', 'raList', 'ptwList', 'mocList', 'rirList', 'register', 'dpa'], items = [];
      const own = [...document.querySelectorAll('#main button[data-a], #foot button[data-a]')].filter(b => !ph.contains(b) && !b.closest('table,.modal,.sjx-prt') && (/^(print|pkgPdf)/i.test(b.dataset.a) || /^\s*🖨/.test(b.textContent)));
      own.forEach(b => items.push([b.textContent.replace(/^\s*🖨\s*/, '').trim(), () => b.click()]));
      if (!own.length) { const st = [...main.querySelectorAll('.steps button')].find(b => /출력|Print/.test(b.textContent)); if (st) items.push([T('출력 단계로 가기 — 문서 고르기', 'Go to the print step'), () => st.click()]); }
      if (LIST.includes(vn)) { const R = [['printRegShip', T('위험성 등록부 (F-RSK-02 발췌)', 'Risk register (F-RSK-02)')], ['printMoCReg', T('변화관리 대장 (F-RSK-06)', 'MoC register (F-RSK-06)')], ['printPtwLog', T('작업허가서(PTW) 발행 대장', 'PTW log')]];
        const first = vn === 'ptwList' ? 'printPtwLog' : vn === 'mocList' ? 'printMoCReg' : 'printRegShip'; R.sort((a, b) => (b[0] === first) - (a[0] === first));
        R.forEach(([fn, l]) => { if (!items.some(x => x[0] === l) && typeof A[fn] === 'function') items.push([l, () => A[fn]({}, null, null)]); }); }
      if (!items.length) return; const sp = ph.querySelector(':scope>.sp'), pri = ph.querySelector('.btn.p, .btn.big, .sjh-btn') || (sp && sp.nextElementSibling && sp.nextElementSibling.matches('.btn') ? sp.nextElementSibling : null); prtNode(ph, pri, items); },
    /* 엑셀·PDF 라이브러리: 도구에 넣지 않고 앱 공용 파일(../lib)을 필요할 때만 불러옴 — 계획정비와 같이 씀, 업데이트 때 다시 받지 않음 */
    libs() { try { needLib = async k => { const ld = n => new Promise((ok, no) => { if (document.querySelector(`script[data-sjlib="${n}"]`)) return ok(); const sc = document.createElement('script'); sc.src = '../lib/' + n; sc.dataset.sjlib = n; sc.onload = ok; sc.onerror = () => { sc.remove(); no(new Error(T('엑셀·PDF 기능을 불러오지 못했습니다 — 인터넷에 연결된 상태에서 한 번 열면 그 뒤로는 인터넷 없이도 됩니다', 'Could not load the Excel/PDF library — open once while online'))); }; document.head.appendChild(sc); });
        if (k === 'xlsx' && !window.XLSX) await ld('xlsx.full.min.js'); if (k === 'pdf' && !window.pdfjsLib) { await ld('pdf.worker.min.js'); await ld('pdf.min.js'); } }; } catch (e) { console.warn('libs', e); } },
    hookRender() { if (!BG) { try { const s0 = save; save = function () { dvBump('rsk'); return s0.apply(this, arguments); }; } catch (e) { } }
      const r0 = render; render = function () { const v = C.get('view') || '', off = DB.settings.site === 'office', K = ['ras', 'ptws', 'mocs', 'rirs'], keep = {};
        if (off && v) K.forEach(k => { keep[k] = DB[k] || []; DB[k] = keep[k].filter(x => x.vessel === v); });   /* 사무실: 고른 선박만 보이게 (그리는 동안만) */
        let x; try { x = r0.apply(this, arguments); } finally { if (off && v) K.forEach(k => { const shown = DB[k]; DB[k] = keep[k].filter(y => y.vessel !== v || shown.includes(y)).concat(shown.filter(y => !keep[k].includes(y))); }); }
        try { if (off && v) { const h = document.querySelector('.page-h h2'); if (h && !h.querySelector('.sjv')) h.insertAdjacentHTML('beforeend', ` <span class="sjv" style="font-size:14px;color:var(--sj-tx2,#4A5568);font-weight:500">· ${U.esc(v)}</span>`); } } catch (e) { }
        try { if (off && !v && ['home'].includes(VIEW.name)) { const sr = (U.sum('rsk') || {}).v || {}, m = document.getElementById('main');
            if (m) { m.innerHTML = fleetHTML('rsk'); const f = document.getElementById('foot'); if (f) f.innerHTML = ''; } } else if (false) { const sr = {}, m = null;
            if (m) { m.innerHTML = pickHTML(n => { const r = sr[n]; return r ? T(`승인 대기 ${r.wait || 0} · 작업 중 PTW ${r.act || 0} · 진행 MoC ${r.moc || 0}`, `Waiting ${r.wait || 0} · PTW ${r.act || 0} · MoC ${r.moc || 0}`) : T('아직 받은 자료 없음', 'No data yet'); }, n => (sr[n] || {}).wait ? 'y' : ''); const f = document.getElementById('foot'); if (f) f.innerHTML = ''; } } } catch (e) { console.warn('pick', e); }
        try { RSK.shipStep(); } catch (e) { }
        try { RSK.prtHead(); } catch (e) { console.warn('prt', e); }
        try { const ph = document.querySelector('#main>.page-h'); if (ph) descFold(ph, ph.querySelector('h2')); } catch (e) { }
        try { const n = NAV.find(z => z[0] === 'dpa'); if (n) { n[1] = 'DPA·회사 승인'; n[2] = 'Approvals'; } } catch (e) { }
        navDeco(); sumSoon(RSK); return x; }; }
  };
  /* ---------- 시작 ---------- */
  let tries = 0;
  const boot = () => { const X = TOOL === 'pms' ? (PMS.ok() ? PMS : null) : (RSK.ok() ? RSK : null);
    if (!X) { if (++tries < 60) setTimeout(boot, 500); return; }
    try { const m = U.me(); if (!C.get('pcname') && m && m.pc) C.set('pcname', m.pc); } catch (e) { }
    X.hook(); try { X.apply(); } catch (e) { console.warn('shell apply', e); }
    if (C.restoring) setTimeout(() => { try { if (window.SJCLOUD && SJCLOUD.A) SJCLOUD.sync(SJCLOUD.A, true); } catch (e) { } }, 6000);
    if (X === RSK && /^#settings/.test(location.hash)) { try { A.go({ v: 'settings' }); } catch (e) { } }
    if (X === RSK) { try { RSK.approvals(); } catch (e) { console.warn('apv', e); } }
    if (X === RSK) RSK.libs();
    X.hookRender(); try { render(); } catch (e) { } C.booted = 1;
    C.ensureBar(); setInterval(C.ensureBar, 1000); setInterval(U.syncPaint, 20e3); setTimeout(C.ready, 150);
    U.onView = v => { try { X.view(v); } catch (e) { } railRefresh(); };
    /* 미리 준비된(prerender) 화면을 열 때: 그 사이 사무실에서 고른 선박이 바뀌었으면 맞춤, 요약·메뉴 새로 */
    if (document.prerendering) { const k = () => U.role() === 'office' ? (C.get('view') || '') : (C.get('vessel') || ''), v0 = k();
      document.addEventListener('prerenderingchange', () => { try { const v = k(); if (v !== v0) U.onView(v); else { railRefresh(); try { render(); } catch (e) { } } } catch (e) { } }, { once: true }); }
    /* PTW 만료 30분 전 — 이 기기에서 위험성 관리를 열어 둔 동안 (인터넷 없어도) */
    if (X === RSK && !BG) setInterval(() => { try { if (!('Notification' in window) || Notification.permission !== 'granted' || DB.settings.site === 'office') return; const pf = SJCLOUD.prefs ? SJCLOUD.prefs() : {}; if ((pf.types || {}).ptw === false) return; if (pf.quiet && !pf.ptw) { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), f = pf.from, t2 = pf.to; if (f !== t2 && (f < t2 ? m >= f && m < t2 : m >= f || m < t2)) return; } const v = vesselName(), now = Date.now(); let seen = {}; try { seen = JSON.parse(localStorage.getItem('sejul_ptw_alerted') || '{}'); } catch (e) { }
      (DB.ptws || []).forEach(p => { if (p.vessel !== v || ptwStatus(p)[0] !== 'act' || !p.to) return; const e = new Date(p.to).getTime(), k = p.id + ':' + p.to; if (seen[k] || e - now > 30 * 60e3 || now - e > 10 * 60e3) return; seen[k] = now;
        navigator.serviceWorker && navigator.serviceWorker.ready.then(reg => reg.showNotification(v + ' — ' + T('PTW 곧 만료', 'Permit expiring'), { body: (p.no || 'PTW') + ' ' + (p.desc || p.location || '') + ' — ' + String(p.to).slice(11, 16) + T(' 만료', ' expires'), tag: 'ptw-' + p.id, icon: '../sj2-icon-192.png', data: { url: 'tools/rsk.html' } })); });
      localStorage.setItem('sejul_ptw_alerted', JSON.stringify(seen)); } catch (e) { } }, 60e3);
    /* 앱 홈에서 누른 항목으로 이동 */
    /* 홈 카드: 도구 안 화면 이동 · 같은 도구로 가는 ?go 링크는 새로 열지 않고 바로 실행 */
    document.addEventListener('click', e => { const f = e.target.closest && e.target.closest('[data-sjfn]'); if (!f || !/^(openEquip|openJob|openDefect)$/.test(f.dataset.sjfn)) return; e.preventDefault(); e.stopPropagation();   /* 검색 결과 → 그 항목 바로 열기 */
      try { const fn = new Function('return typeof ' + f.dataset.sjfn + ' === "function" ? ' + f.dataset.sjfn + ' : null')(); if (fn) fn(f.dataset.arg); } catch (er) { console.warn(er); } }, true);
    document.addEventListener('click', e => { const g = e.target.closest && e.target.closest('[data-sjgo]'); if (g) { e.preventDefault(); location.hash = '#/' + g.dataset.sjgo; return; }
      const a = e.target.closest && e.target.closest('a[href*="?go="]'); if (!a) return; const u = new URL(a.href, location.href); if (u.pathname !== location.pathname) return; e.preventDefault();
      try { const o = JSON.parse(u.searchParams.get('go')); if (o.hash) location.hash = o.hash; if (o.attrs) setTimeout(() => fire(o.attrs), o.hash ? 250 : 0); } catch (er) { } }, true);
    const q = BG ? null : new URLSearchParams(location.search).get('go');
    /* v90: 관리대장에서 온 경우 '‹ 관리대장' 돌아가기 (이 탭에서만 기억) · 그냥 연 경우 지움 */
    try { const o0 = q ? JSON.parse(q) : null; if (o0 && o0.from) sessionStorage.setItem('sejul_back', JSON.stringify({ h: '../tools/reg.html?t=' + o0.from, l: T('관리대장', 'Registers'), t: Date.now() })); else if (!BG && !C.embed) sessionStorage.removeItem('sejul_back'); } catch (e) { }
    const FNOK = { openDefect: 1, defForm: 1 };
    if (q) { setTimeout(() => { try { const o = JSON.parse(q); if (o.view && typeof MODE !== 'undefined' && MODE === 'admin' && OFFICE.ships[o.view]) { OFFICE.sel = o.view; try { C.set('view', o.view); } catch (e) { } } if (o.hash) location.hash = o.hash; if (o.attrs) setTimeout(() => fire(o.attrs), 300);
        if (o.fn && (FNOK[o.fn] || FNOK_ADD[o.fn])) setTimeout(() => { try { const fn = new Function('return typeof ' + o.fn + ' === "function" ? ' + o.fn + ' : null')(); if (fn) o.arg != null ? fn(o.arg) : fn(); } catch (er) { console.warn('go fn', er); } }, 350); } catch (e) { } history.replaceState(null, '', location.pathname + (C.embed ? '?embed=1' : '') + location.hash); }, 900); }
    addEventListener('storage', e => { if (/^sejul_common_(vessel|role|lang|company|pcname)$/.test(e.key || '')) { try { X.apply(); } catch (er) { } railRefresh(); } });
    addEventListener('pageshow', () => { try { X.apply(); } catch (er) { } railRefresh(); }); };
  /* ===== 긴 표 가볍게: 100줄 넘는 표는 80줄만 먼저 그리고, 아래로 내리면 200줄씩 더 보여 줌 (출력·검색은 전체 대상) ===== */
  try { if (!BG) { const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target._more) e.target._more(); }), { rootMargin: '600px' }) : null;
      const lazy = () => { document.querySelectorAll('body #main table > tbody').forEach(tb => { if (tb._lz || tb.rows.length <= 100 || tb.querySelector('tr.invg')) return;   /* 접고 펼치는 분류 표는 제외 */ tb._lz = 1; const rows = [...tb.rows]; let n = 80; rows.slice(n).forEach(r => r.classList.add('sjlz'));
          const tbl = tb.parentNode, m = document.createElement('button'); m.type = 'button'; m.className = 'sjlz-more';
          const lab = () => { m.textContent = T(`아래로 내리면 더 보입니다 — 남은 ${rows.length - n}줄 (누르면 바로 보기)`, `Scroll for more — ${rows.length - n} rows left (tap to show)`); };
          m._more = () => { rows.slice(n, n + 200).forEach(r => r.classList.remove('sjlz')); n += 200; if (n >= rows.length) { if (io) io.unobserve(m); m.remove(); } else lab(); };
          m.onclick = () => { while (m.isConnected) m._more(); }; lab(); (tbl.closest('.tw') || tbl).after(m); if (io) io.observe(m); }); };
      let lt; const kick = () => { clearTimeout(lt); lt = setTimeout(lazy, 60); };
      const st2 = document.createElement('style'); st2.textContent = 'tr.sjlz{display:none}.sjlz-more{display:block;width:100%;margin:8px 0 16px;padding:10px;border:1px dashed var(--sj-bd2,#C9D1DD);border-radius:10px;background:var(--sj-sf2,#F7F9FC);color:var(--sj-tx2,#4A5568);font-size:13px;cursor:pointer}@media print{tr.sjlz{display:table-row!important}.sjlz-more{display:none!important}}'; document.documentElement.appendChild(st2);
      addEventListener('load', () => { const m = document.querySelector('body #main'); if (m) { new MutationObserver(kick).observe(m, { childList: true, subtree: true }); kick(); } });
      /* 찾기(Ctrl+F)·출력 전에는 전부 펼침 */
      addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && (e.key === 'f' || e.key === 'p')) document.querySelectorAll('.sjlz-more').forEach(m => m.click()); }, true); addEventListener('beforeprint', () => document.querySelectorAll('.sjlz-more').forEach(m => m.click())); } } catch (e) { console.warn('lazy rows', e); }
  /* 대문자 작업·품목 이름 → 문장형 표시 (원래 이름은 마우스를 올리면 보임) */
  try { const scFix = () => { if (!U.sc) return; document.querySelectorAll('#main .desc:not([data-sc]), #drawer .desc:not([data-sc]), #mback .desc:not([data-sc])').forEach(d => { d.dataset.sc = '1'; if (d.children.length) return; const t = d.textContent, n = U.sc(t); if (n !== t) { d.textContent = n; d.title = t; } });
      document.querySelectorAll('#main .desc[data-sc]:not([data-sc2])').forEach(d => { d.dataset.sc2 = '1'; if (!d.children.length) return; const tn = [...d.childNodes].find(x => x.nodeType === 3 && x.nodeValue.trim()); if (tn) { const n = U.sc(tn.nodeValue); if (n !== tn.nodeValue) { if (!d.title) d.title = tn.nodeValue.trim(); tn.nodeValue = n; } } }); };
    let scT = 0; addEventListener('load', () => { new MutationObserver(() => { clearTimeout(scT); scT = setTimeout(scFix, 30); }).observe(document.body, { childList: true, subtree: true }); scFix(); }); } catch (e) { }
  /* ===== 휴대폰 간단 화면 — 현장 기록 (작업 실시 완료 · 예비품 사용 · 대기 측정 · 서명) =====
     작성·편집·출력·첨부는 PC·태블릿에서 (sjphone.css 가 해당 단추를 숨김). 여기는 휴대폰에서 고르기 쉬운 목록 창만 만듦 */
  const PH = (() => { let box = null, st = null;
    const ready = () => TOOL === 'pms' ? (typeof cur === 'function' && cur()) : (typeof DB !== 'undefined' && DB && DB.ras);
    const wait = (f, n = 0) => { if (ready()) return f(); if (n > 60) return; setTimeout(() => wait(f, n + 1), 400); };
    function sheet(o) { st = o; if (!box) { box = document.createElement('div'); box.className = 'sjph'; document.body.appendChild(box);
        box.addEventListener('click', e => { if (e.target.closest('[data-phx]')) return close(); const f = e.target.closest('[data-phf]'); if (f) { st.f = f.dataset.phf; return paint(); }
          const r = e.target.closest('[data-phi]'); if (r) { const id = r.dataset.phi; box.hidden = true; try { st.pick(id); } catch (er) { console.warn(er); } reopen(); } });
        box.addEventListener('input', e => { if (e.target.matches('[data-phq]')) { st.q = e.target.value; paintList(); } }); }
      st.f = st.f || (st.filters ? st.filters[0][0] : ''); st.q = '';
      box.innerHTML = `<div class="sjph-h"><b>${st.title}</b><button type="button" data-phx aria-label="${T('닫기', 'Close')}">✕</button></div><div class="sjph-s">${st.search ? `<input type="search" data-phq placeholder="${st.search}" autocomplete="off">` : ''}${st.filters ? `<div class="sjph-f"></div>` : ''}${st.note ? `<small style="color:var(--sj-tx3,#6B7588)">${st.note}</small>` : ''}</div><div class="sjph-l" role="list"></div>`;
      box.hidden = false; paint(); }
    function paint() { const f = box.querySelector('.sjph-f'); if (f) f.innerHTML = st.filters.map(([k, l]) => `<button type="button" data-phf="${k}" class="${st.f === k ? 'on' : ''}">${l}</button>`).join(''); paintList(); }
    function paintList() { let L = []; try { L = st.items(st.f, (st.q || '').trim().toLowerCase()); } catch (e) { console.warn(e); }
      box.querySelector('.sjph-l').innerHTML = L.length ? U.phRows(L.slice(0, 200), 'data-phi') + (L.length > 200 ? `<div class="sjph-e">${T('200건까지 보입니다 — 검색으로 좁히세요', 'First 200 shown — narrow with search')}</div>` : '')
        : `<div class="sjph-e">${st.empty || T('해당 항목이 없습니다', 'Nothing here')}</div>`; }
    /* 고른 뒤 열린 입력 창이 닫히면 목록으로 돌아옴 (방금 기록한 것은 목록에서 빠짐) */
    function reopen() { if (st.stay === false) return; let n = 0; const iv = setInterval(() => { n++; const open = [...document.querySelectorAll('#mback .modal,.modal-bg .modal,.sgpanel-bg,.sjd:not([hidden])')].some(m => m.offsetParent || (m.style && m.style.display === 'flex'));
        if (!open && n > 2) { clearInterval(iv); if (box && st) { box.hidden = false; paintList(); } } if (n > 1500) clearInterval(iv); }, 400); }
    function close() { if (box) box.hidden = true; st = null; }
    const has = (q, ...a) => !q || a.some(v => String(v || '').toLowerCase().includes(q));
    const A = {
      done() { const db = cur(), T0 = today(); sheet({ title: T('작업 실시 완료', 'Record a job'), search: T('장비·작업·코드 검색', 'Search equipment / job / code'), note: T('작업을 누르면 실시일·실시자·비고를 입력합니다', 'Tap a job to enter date, who and remarks'),
        filters: [['due', T('기한 초과·7일', 'Overdue · 7 days')], ['d30', T('30일 이내', '≤30 days')], ['all', T('전체', 'All')]],
        items: (f, q) => calcAll(cur()).filter(x => x.s && x.s.due && (f === 'all' || (f === 'due' ? x.s.days <= 7 : x.s.days <= 30)) && has(q, x.j.code, x.j.desc, x.j.mach)).sort((a, b) => (a.s.due < b.s.due ? -1 : 1))
          .sort((a, b) => a.s.due < b.s.due ? -1 : a.s.due > b.s.due ? 1 : (a.j.mach || '') < (b.j.mach || '') ? -1 : (a.j.mach || '') > (b.j.mach || '') ? 1 : 0)
          .map(x => ({ id: x.j.code, ...U.jobRow(x), bd: x.s.days < 0 ? T('초과', 'over') + ' ' + (-x.s.days) + T('일', 'd') : x.s.days <= 7 ? x.s.days + T('일', 'd') : x.s.days + T('일', 'd'), bc: x.s.days < 0 ? 'od' : x.s.days <= 7 ? 'd7' : 'n' })),
        empty: T('기한이 다가온 작업이 없습니다 ✓', 'Nothing due ✓'), pick: c => doneDialog([c]) }); },
      use() { sheet({ title: T('예비품 사용 (재고 빼기)', 'Use spares'), search: T('품명·부품번호·장비 검색', 'Search name / part no. / equipment'), note: T('품목을 누르고 사용 수량을 입력합니다', 'Tap an item and enter the quantity used'),
        items: (f, q) => { const db = cur(), rob = robMap(db); return SPS(db).items.filter(x => !x.del && (rob[x.id] || 0) > 0 && has(q, x.name, x.pno, x.eq, x.maker)).map(x => ({ id: x.id, t: x.name, s: [x.pno, x.eq].filter(Boolean).join(' · '), bd: 'ROB ' + (rob[x.id] || 0) + (x.unit ? ' ' + x.unit : ''), bc: (rob[x.id] || 0) < (x.min || 0) ? 'od' : 'ok' })).slice(0, 400); },
        empty: T('검색어를 바꿔 보세요 (재고 0인 품목은 빠짐)', 'Try another search (items with 0 stock are hidden)'), pick: id => spTxForm(id, 'use') }); },
      gas() { sheet({ title: T('대기 측정 기록 (작업허가)', 'Gas reading (permit)'), note: T('작업 중인 작업허가서를 누르면 측정 칸으로 갑니다', 'Tap an active permit to go to the readings'),
        items: () => DB.ptws.filter(p => ptwStatus(p)[0] === 'act' && Array.isArray(p.gas)).map(p => ({ id: p.id, t: p.desc || p.title || p.no || 'PTW', s: [p.no, p.loc].filter(Boolean).join(' · '), bd: ptwStatus(p)[1], bc: 'ok' })),
        empty: T('대기 측정이 필요한 작업 중 허가서가 없습니다', 'No active permit needs readings'), stay: false,
        pick: id => { go({ name: 'ptw', id }); setTimeout(() => { const b = document.querySelector('[data-a=esGasAdd]') || document.querySelector('.al.err'); if (b) { b.scrollIntoView({ block: 'center' }); b.classList.add('sjph-hl'); } }, 500); } }); },
      sign() { const need = (doc, slots) => slots.some(x => x.name && !x.wait && !sigOK(doc, x.key, x.name));
        const L = [...DB.ras.filter(r => raStatus(r)[0] !== 'closed' && need(r, raSigSlots(r))).map(r => ['ra', r]), ...DB.ptws.filter(p => ptwStatus(p)[0] !== 'closed' && need(p, ptwSigSlots(p))).map(p => ['ptw', p])];
        sheet({ title: T('서명하기', 'Sign'), note: T('서명할 칸이 남은 문서입니다 — 누르면 서명 창이 열립니다 (손가락으로 서명)', 'Documents with unsigned slots — tap to sign with your finger'),
          items: () => L.filter(([k, d]) => k === 'ra' ? need(d, raSigSlots(d)) : need(d, ptwSigSlots(d))).map(([k, d]) => ({ id: k + ':' + d.id, t: (k === 'ra' ? T('위험성 평가', 'RA') + ' · ' + (d.title || '') : T('작업허가', 'Permit') + ' · ' + (d.desc || d.no || '')), s: (k === 'ra' ? raStatus(d) : ptwStatus(d))[1], bd: T('서명 필요', 'to sign'), bc: 'd7' })),
          empty: T('서명할 문서가 없습니다 ✓', 'Nothing to sign ✓'), pick: id => { const [k, i] = id.split(':'); sigPanel([[k, i]]); } }); } };
    Object.assign(A, {
      recv() { sheet({ title: T('예비품 입고', 'Receive spares'), search: T('품명·부품번호·장비 검색', 'Search name / part no. / equipment'), note: T('품목을 누르고 받은 수량을 입력합니다 (재고 부족 품목이 위에)', 'Tap an item and enter the quantity received (low stock first)'),
        items: (f, q) => { const db = cur(), rob = robMap(db); return SPS(db).items.filter(x => !x.del && has(q, x.name, x.pno, x.eq, x.maker)).map(x => ({ x, r: rob[x.id] || 0 })).sort((a, b) => ((a.r < (a.x.min || 0)) === (b.r < (b.x.min || 0)) ? 0 : a.r < (a.x.min || 0) ? -1 : 1)).slice(0, 400)
          .map(({ x, r }) => ({ id: x.id, t: x.name, s: [x.pno, x.eq].filter(Boolean).join(' · '), bd: 'ROB ' + r + (x.unit ? ' ' + x.unit : '') + (r < (x.min || 0) ? ' · ' + T('부족', 'low') : ''), bc: r < (x.min || 0) ? 'od' : 'ok' })); },
        empty: T('검색어를 바꿔 보세요', 'Try another search'), pick: id => spTxForm(id, 'recv') }); },
      /* 최근 실시 기록: 날짜 고치기·기록 삭제 — 고치면 새 기록으로 바꿔 넣고 이전 기록은 삭제 표시(다른 PC에도 반영) */
      hist() { sheet({ title: T('최근 실시 기록', 'Recent records'), search: T('장비·작업·코드 검색', 'Search'), note: T('기록을 누르면 실시일을 고치거나 삭제할 수 있습니다 (최근 90일)', 'Tap a record to fix the date or delete it (last 90 days)'),
        items: (f, q) => { const db = cur(), lim = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10); return (db.hist || []).filter(h => h.date >= lim).map(h => ({ h, j: jobByCode(db, h.code) || {} })).filter(({ h, j }) => has(q, h.code, j.desc, j.mach)).sort((a, b) => a.h.date < b.h.date ? 1 : a.h.date > b.h.date ? -1 : (b.h.at || 0) - (a.h.at || 0))
          .map(({ h, j }) => ({ id: h.id, t: j.desc || h.code, s: (j.mach || '') + ' · ' + h.code + (h.by ? ' · ' + h.by : ''), bd: h.date, bc: 'n' })); },
        empty: T('최근 90일 실시 기록이 없습니다', 'No records in the last 90 days'), pick: id => histEdit(id) }); },
      dsign() { const off = MODE === 'admin', keys = off ? ['tstl', 'dpa6'] : ['ce', 'master'], dbs = off ? Object.values(OFFICE.ships || {}) : [cur()];
        sheet({ title: T('결함 보고서 서명', 'Defect report signatures'), note: T('STEP 6 서명이 남은 결함입니다 — 누르면 결함 보고서가 열리고 서명 칸에서 서명합니다', 'Defects waiting for STEP 6 signatures — tap to open and sign'),
          items: () => dbs.flatMap(db => DFS(db).filter(d => d.st !== 'closed' && (d.steps || [])[5] && keys.some(k => !((d.sigs || {})[k]))).map(d => ({ id: d.id, t: d.no + ' · ' + (d.title || d.desc || ''), s: (db.ship && db.ship.name || '') + ' · ' + keys.filter(k => !((d.sigs || {})[k])).map(k => ({ ce: T('기관장', 'C/E'), master: T('선장', 'Master'), tstl: T('공무 팀장', 'TST leader'), dpa6: 'DPA' })[k]).join(', ') + ' ' + T('서명 필요', 'to sign'), bd: T('서명', 'Sign'), bc: 'd7' }))),
          empty: T('서명할 결함 보고서가 없습니다 ✓', 'Nothing to sign ✓'), stay: false, pick: id => { PP.hide(); openDefect(id); } }); } });
    function histEdit(id) { const db = cur(), h = (db.hist || []).find(x => x.id === id); if (!h) return; const j = jobByCode(db, h.code) || {};
      modal({ title: T('실시 기록 고치기', 'Fix record'), body: `<div class="desc" style="margin-bottom:4px">${U.esc(j.desc || h.code)}</div><div class="small" style="margin-bottom:14px">${U.esc(j.mach || '')} · ${U.esc(h.code)}</div>
        <label class="f"><span>${T('실시일', 'Date done')}</span><input type="date" id="phD" value="${h.date}" max="${today()}"></label><label class="f"><span>${T('비고', 'Remarks')}</span><textarea id="phR">${U.esc(h.rmk || '')}</textarea></label><div id="phE" class="err"></div>`,
        buttons: [{ label: T('기록 삭제', 'Delete'), cls: 'danger', act: m => { if (!m._delOk) { const ae = document.activeElement, bt = (ae && ae.closest && ae.closest('button')) || [...m.querySelectorAll('button')].find(x => x.textContent.includes(T('기록 삭제', 'Delete'))); window.SJUI.ask(T('이 실시 기록을 삭제할까요? 다른 PC에서도 지워집니다.', 'Delete this record? It is removed on other PCs too.'), { ok: T('삭제', 'Delete'), danger: true }).then(y => { if (y && bt && bt.click) { m._delOk = 1; bt.click(); } }); return false; } m._delOk = 0; if ((db.locked || []).includes(h.date.slice(0, 7))) { m.querySelector('#phE').textContent = T('보고 완료로 잠긴 달의 기록은 지울 수 없습니다', 'That month is locked'); return false; } commit(T('실시 기록 삭제 ', 'Record deleted ') + h.code, () => { db.hist = db.hist.filter(x => x.id !== h.id); }); } },
          { label: T('취소', 'Cancel') },
          { label: T('저장', 'Save'), cls: 'grn', act: m => { const d = m.querySelector('#phD').value, r = m.querySelector('#phR').value.trim(), E = t => { m.querySelector('#phE').textContent = t; return false; };
            if (!d) return E(T('실시일을 입력하세요', 'Enter the date')); if (d > today()) return E(T('미래 날짜는 안 됩니다', 'No future dates')); if ([d, h.date].some(x => (db.locked || []).includes(x.slice(0, 7)))) return E(T('보고 완료로 잠긴 달입니다', 'Month is locked'));
            if (d === h.date && r === (h.rmk || '')) return;
            commit(T('실시일 수정 ', 'Record date fixed ') + h.code + ' ' + h.date + ' → ' + d, () => { db.hist = db.hist.filter(x => x.id !== h.id); db.hist.push(Object.assign({}, h, { id: uid(), date: d, rmk: r, at: Date.now(), fix: h.id })); }); } }] }); }
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sjm]'); if (!b) return; e.preventDefault(); const k = b.dataset.sjm; if (A[k]) wait(() => A[k]()); }, true);
    return { A, close }; })();
  /* ===== 휴대폰 간단 화면 — 정비 · 위험성 페이지 (도구 원래 화면 대신 보이는 휴대폰 전용 첫 화면) =====
     문서·목록을 누르면 도구 화면(보기 전용)으로 들어가고, 위 '‹ 정비 / ‹ 위험성' 단추로 돌아옴. PC 화면으로 보기(설정)면 쓰지 않음 */
  const PP = (() => { let el = null, back = null, on = false, vsh = (location.search.match(/[?&]ppv=([^&]+)/) || [])[1], vInit = !!vsh; if (vsh) vsh = decodeURIComponent(vsh);
    /* 사무실 휴대폰: 위에서 고른 선박(선대 전체 / 선박)을 정비·위험성 탭 모두 똑같이 따름 */
    const isOff = () => TOOL === 'rsk' ? DB.settings.site === 'office' : MODE === 'admin';
    const setView = v => { try { C.set('view', v || ''); if (TOOL === 'pms' && v && OFFICE && OFFICE.ships[v]) OFFICE.sel = v; } catch (e) { } try { railRefresh(); } catch (e) { } };
    const home = TOOL === 'rsk' || SUB === 'pms';
    const name = TOOL === 'rsk' ? T('위험성', 'Risk') : T('정비', 'PMS');
    const kpi = (n, l, c, act) => `<button type="button" class="sjpp-kp ${c || ''}" ${act ? `data-ppa="${act}"` : 'disabled'}><b>${n}</b><span>${l}</span></button>`;
    const btn = (act, ic, l, sub, cls) => `<button type="button" class="sjpp-b ${cls || ''}" data-ppa="${act}">${U.ic(ic, 22)}<span>${l}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
    const row = (act, id, t, s2, bd, bc) => `<button type="button" class="sjph-r" data-ppa="${act}" data-id="${U.esc(id)}"><span class="tx"><b>${U.esc(t)}</b>${s2 ? `<small>${U.esc(s2)}</small>` : ''}</span>${bd ? `<span class="bd ${bc || 'n'}">${U.esc(bd)}</span>` : ''}${U.ic('M9 18l6-6-6-6', 18)}</button>`;
    const sec = (title, body, more) => `<section class="sjpp-s"><h2>${title}${more || ''}</h2>${body}</section>`;
    const low = db => { const rob = robMap(db); return SPS(db).items.filter(x => !x.del && (x.min || 0) > 0 && (rob[x.id] || 0) < x.min); };
    const pmsShip = () => { const db = cur(); if (!db) return ''; const A = calcAll(db), od = A.filter(x => x.s.st === 'od').length, d7 = A.filter(x => x.s.st === 'd7').length, D = DFS(db).filter(d => d.st !== 'closed'), lw = low(db);
      const due = A.filter(x => x.s.due && x.s.days <= 7).sort((a, b) => a.s.due < b.s.due ? -1 : a.s.due > b.s.due ? 1 : (a.j.mach || '') < (b.j.mach || '') ? -1 : 1).slice(0, 8);
      const sg = D.filter(d => (d.steps || [])[5] && ['ce', 'master'].some(k => !((d.sigs || {})[k]))).length;
      return `<div class="sjpp-k">${U.esc(db.ship.name)} · ${today()}</div><h1>${T('정비', 'Maintenance')}</h1>
        <div class="sjpp-kg">${kpi(od, T('기한 초과', 'Overdue'), od ? 'r' : '', 'done')}${kpi(d7, T('7일 이내', 'Due ≤7d'), d7 ? 'y' : '', 'done')}${kpi(D.length, T('미결 결함', 'Open defects'), D.length ? 'p' : '', 'defs')}${kpi(lw.length, T('재고 부족', 'Low stock'), lw.length ? 'y' : '', 'recv')}</div>
        <div class="sjpp-bg">${btn('done', 'M20 6 9 17l-5-5', T('작업 실시 완료', 'Job done'), T('기한 작업 → 기록', 'due job → record'), 'pri')}${btn('hist', 'M12 8v4l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5', T('최근 실시 기록', 'Recent records'), T('날짜 고치기 · 삭제', 'fix date · delete'))}${btn('use', 'M5 12h14', T('예비품 사용', 'Use spares'), T('재고 빼기', 'stock out'))}${btn('recv', 'M12 5v14M5 12h14', T('예비품 입고', 'Receive spares'), T('재고 더하기', 'stock in'))}${btn('dsign', 'M3 21c3-1 5-6 8-6s2 4 5 4 3-3 5-3M14 4l6 6-9 9H5v-6z', T('결함 보고서 서명', 'Sign defect reports'), sg ? sg + T('건 서명 필요', ' to sign') : T('서명할 것 없음', 'nothing to sign'), sg ? 'hl' : '')}</div>
        ${sec(T('기한 다가온 작업', 'Due soon'), due.length ? U.phRows(due.map(x => ({ id: x.j.code, ...U.jobRow(x), bd: x.s.days < 0 ? T('초과', 'over') + ' ' + (-x.s.days) + T('일', 'd') : x.s.days + T('일', 'd'), bc: x.s.days < 0 ? 'od' : 'd7' })), 'data-ppa="job" data-id') : `<div class="sjph-e">${T('7일 안에 할 작업이 없습니다 ✓', 'Nothing due in 7 days ✓')}</div>`, `<a href="#" data-ppa="done">${T('전체', 'All')} ›</a>`)}
        ${sec(T('미결 결함', 'Open defects'), D.length ? D.slice(0, 5).map(d => row('def', d.id, d.no + ' · ' + (d.title || d.desc || ''), d.eq || d.mach || '', d.st === 'closed' ? '' : T('진행', 'open'), 'n')).join('') : `<div class="sjph-e">${T('미결 결함이 없습니다 ✓', 'No open defects ✓')}</div>`)}
        ${sec(T('재고·구매 · 증서·검사', 'Stores · Certificates'), `<div class="sjpp-bg">${btn('inv', U.TOOLS()[2][2], T('재고·구매 보기', 'Stores (view)'), lw.length ? T('부족 ', 'low ') + lw.length : '')}${btn('cert', U.TOOLS()[3][2], T('증서·검사 보기', 'Certificates (view)'), '')}</div>`)}`; };
    const RQL = { sent: T('접수 대기', 'Sent'), ack: T('접수됨', 'Received'), done: T('완료', 'Done'), cancel: T('취소', 'Cancelled'), closed: T('종결', 'Closed') };
    const reqRows = (pairs, withShip) => pairs.length ? pairs.map(([v, r]) => row('req', v + '|' + r.id, (r.no || T('청구서', 'Requisition')) + (r.title ? ' · ' + r.title : '') , [withShip ? v : '', (r.items || []).length + T('품목', ' items'), (typeof INV_CAT !== 'undefined' && INV_CAT[r.cat]) ? T(INV_CAT[r.cat][0], INV_CAT[r.cat][1]) : (r.cat || ''), r.sent || r.date || ''].filter(Boolean).join(' · '), RQL[r.st] || r.st, r.st === 'sent' ? 'd7' : r.st === 'ack' ? 'n' : 'ok')).join('') : `<div class="sjph-e">${T('받은 청구서가 없습니다', 'No requisitions')}</div>`;
    const pickShip = v => { try { C.set('view', v); if (OFFICE && OFFICE.ships[v]) OFFICE.sel = v; } catch (e) { } };
    /* 받은 청구서 보기 (휴대폰): 품목·수량·재고·기록 + 사무실 처리 단추(접수·발주·보류·취소) — 작성 화면이 아님 */
    function reqShow(v, id) { const db = OFFICE.ships[v] || cur(), r = RQS(db).find(x => x.id === id); if (!r) return; const R = robMap(db), lg = (r.log || []).slice(-3).reverse();
      const it = (r.items || []).map(x => { const s2 = SPS(db).items.find(i => i.id === x.id) || {}; return `<div class="sjrq-i"><div><b>${U.esc(x.name || s2.name || '')}</b><small>${U.esc([x.pno || s2.pno, s2.eq].filter(Boolean).join(' · '))}</small></div><span><b>${U.esc(String(x.qty ?? ''))}</b> ${U.esc(x.unit || s2.unit || '')}<small>ROB ${R[x.id] || 0}</small></span></div>`; }).join('');
      const acts = [r.st === 'sent' ? ['ack', T('접수', 'Acknowledge'), 'pri'] : null, ['sent', 'ack', 'hold'].includes(r.st) ? ['order', T('발주', 'Order'), ''] : null, ['sent', 'ack'].includes(r.st) ? ['hold', T('보류', 'Hold'), ''] : null, ['sent', 'ack', 'hold', 'order', 'part'].includes(r.st) ? ['xcancel', T('취소', 'Cancel'), 'danger'] : null].filter(Boolean);
      modal({ title: T('청구서', 'Requisition') + ' ' + U.esc(r.no || ''), body: `<div class="sjrq"><div class="sjrq-h"><span class="badge">${RQL[r.st] || r.st}</span>${r.urg === 'u' ? `<span class="badge b-od">${T('긴급', 'URGENT')}</span>` : ''}<small>${U.esc(v)} · ${U.esc(r.date || '')}${r.port ? ' · ' + U.esc(r.port) : ''}</small></div>${r.title ? `<div class="sjrq-t">${U.esc(r.title)}</div>` : ''}${r.note ? `<div class="sjrq-n">${U.esc(r.note)}</div>` : ''}
        <div class="sjrq-l">${it || `<div class="sjph-e">${T('품목 없음', 'No items')}</div>`}</div>${lg.length ? `<div class="sjrq-g">${lg.map(l => `<div>${U.esc(l.at || '')} · ${l.side === 'office' ? T('사무실', 'Office') : T('선박', 'Ship')} ${U.esc(l.by || '')} — ${U.esc(RQL[l.st] || l.st || '')}${l.note ? ' · ' + U.esc(l.note) : ''}</div>`).join('')}</div>` : ''}</div>`,
        buttons: [{ label: T('닫기', 'Close') }].concat(acts.map(([k, l, c]) => ({ label: l, cls: c === 'pri' ? 'grn' : c, act: () => { pickShip(v); setTimeout(() => reqAct(id, k), 50); } }))) }); }
    const pmsOfficeShip = v => { const db = OFFICE.ships[v]; if (!db) { vsh = null; return pmsOffice(); } pickShip(v); let A = []; try { A = calcAll(db); } catch (e) { }
      const od = A.filter(x => x.s.st === 'od').length, d7 = A.filter(x => x.s.st === 'd7').length, D = DFS(db).filter(d => d.st !== 'closed'), lw = low(db), due = A.filter(x => x.s.due && x.s.days <= 7).sort((a, b) => a.s.due < b.s.due ? -1 : 1).slice(0, 8);
      const RQ = RQS(db).filter(r => ['sent', 'ack'].includes(r.st)).sort((a, b) => (a.st === 'sent' ? 0 : 1) - (b.st === 'sent' ? 0 : 1)).map(r => [v, r]);
      return `<button type="button" class="sjpp-up" data-ppa="fleet">${U.ic('M15 18l-6-6 6-6', 16)}${T('선대 전체', 'Whole fleet')}</button><div class="sjpp-k">${T('사무실', 'Office')} · ${today()}</div><h1>${U.esc(v)}</h1>
        <div class="sjpp-kg">${kpi(od, T('기한 초과', 'Overdue'), od ? 'r' : '')}${kpi(d7, T('7일 이내', 'Due ≤7d'), d7 ? 'y' : '')}${kpi(D.length, T('미결 결함', 'Open defects'), D.length ? 'p' : '')}${kpi(lw.length, T('재고 부족', 'Low stock'), lw.length ? 'y' : '')}</div>
        ${sec(T('받은 청구서', 'Requisitions'), reqRows(RQ, false))}
        ${sec(T('미결 결함', 'Open defects'), D.length ? D.slice(0, 8).map(d => row('def', v + '|' + d.id, d.no + ' · ' + (d.title || d.desc || ''), d.eq || d.mach || '', T('진행', 'open'), 'n')).join('') : `<div class="sjph-e">${T('미결 결함이 없습니다 ✓', 'No open defects ✓')}</div>`)}
        ${sec(T('기한 다가온 작업', 'Due soon') + ` <small>${T('보기', 'view')}</small>`, due.length ? U.phRows(due.map(x => ({ id: x.j.code, ...U.jobRow(x), bd: x.s.days < 0 ? T('초과', 'over') + ' ' + (-x.s.days) + T('일', 'd') : x.s.days + T('일', 'd'), bc: x.s.days < 0 ? 'od' : 'd7' })), '') : `<div class="sjph-e">${T('7일 안에 할 작업이 없습니다 ✓', 'Nothing due in 7 days ✓')}</div>`)}`; };
    const pmsOffice = () => { const S = Object.entries(OFFICE.ships || {}); let tod = 0, tdef = 0;
      const R0 = S.map(([k, db]) => { let A = []; try { A = calcAll(db); } catch (e) { } const od = A.filter(x => x.s.st === 'od').length, d7 = A.filter(x => x.s.st === 'd7').length, df = DFS(db).filter(d => d.st !== 'closed').length, n = A.length; tod += od; tdef += df; return { k, od, d7, df, n }; }).filter(x => x.n).sort((a, b) => b.od - a.od || b.d7 - a.d7);
      const have = new Set(R0.map(x => x.k)), none = (U.VES || []).filter(v => !have.has(v));
      const rows = R0.map(({ k, od, d7, df }) => row('ship', k, k, T('7일 이내', '≤7d') + ' ' + d7 + ' · ' + T('미결 결함', 'defects') + ' ' + df, od ? T('초과', 'over') + ' ' + od : '✓', od ? 'od' : 'ok')).join('')
        + (none.length ? `<div class="sjph-e sjpp-nod">${T('선박 기기·자료 없음', 'No ship device / data')} (${none.length}${T('척', '')}): ${none.map(U.esc).join(' · ')}</div>` : '');
      return `<div class="sjpp-k">${T('사무실', 'Office')} · ${today()}</div><h1>${T('정비 — 선대', 'Maintenance — fleet')}</h1>
        <div class="sjpp-kg">${kpi(tod, T('기한 초과 (선대)', 'Overdue (fleet)'), tod ? 'r' : '')}${kpi(tdef, T('미결 결함', 'Open defects'), tdef ? 'p' : '')}</div>
        <div class="sjpp-bg">${btn('apv', 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', T('승인함', 'Approvals'), T('연기 · 청구 · 결함', 'postpone · requisition · defect'), 'pri')}${btn('dsign', 'M3 21c3-1 5-6 8-6s2 4 5 4 3-3 5-3M14 4l6 6-9 9H5v-6z', T('결함 보고서 서명', 'Sign defect reports'), T('공무 팀장 · DPA', 'TST leader · DPA'))}</div>
        ${sec(T('받은 청구서', 'Requisitions received') + ` <small>${T('접수 대기·접수됨', 'sent · received')}</small>`, reqRows(S.flatMap(([k, db]) => RQS(db).filter(r => ['sent', 'ack'].includes(r.st)).map(r => [k, r])).sort((a, b) => (a[1].st === 'sent' ? 0 : 1) - (b[1].st === 'sent' ? 0 : 1)), true))}
        ${sec(T('선박별', 'By vessel') + ` <small>${T('누르면 그 선박 요약', 'tap for vessel summary')}</small>`, rows || `<div class="sjph-e">${T('받은 선박 자료가 없습니다', 'No vessel data yet')}</div>`)}`; };
    const rskShip = vv => { const off = !!vv, v = vv || (DB.settings && DB.settings.vessel) || '', ras = DB.ras.filter(r => !v || !r.vessel || r.vessel === v), ptws = DB.ptws.filter(p => !v || !p.vessel || p.vessel === v);
      const draft = ras.filter(r => raStatus(r)[0] === 'draft'), wait = ras.filter(r => raStatus(r)[0] === 'wait'), act = ptws.filter(p => ptwStatus(p)[0] === 'act'), pdr = ptws.filter(p => ptwStatus(p)[0] === 'draft');
      const need = (doc, sl) => sl.some(x => x.name && !x.wait && !sigOK(doc, x.key, x.name)), sg = ras.filter(r => raStatus(r)[0] !== 'closed' && need(r, raSigSlots(r))).length + ptws.filter(p => ptwStatus(p)[0] !== 'closed' && need(p, ptwSigSlots(p))).length;
      const gas = act.filter(p => Array.isArray(p.gas)).length;
      const head = `${off ? `<button type="button" class="sjpp-up" data-ppa="fleet">${U.ic('M15 18l-6-6 6-6', 16)}${T('선대 전체', 'Whole fleet')}</button>` : ''}<div class="sjpp-k">${off ? T('사무실', 'Office') + ' · ' : ''}${U.esc(v)} · ${today()}</div><h1>${off ? U.esc(v) : T('위험성 관리', 'Risk')}</h1>`;
      if (!act.length && !draft.length && !pdr.length && !wait.length && !sg) return head + `<div class="sjph-e sjpp-none">✅ ${T('지금 할 일 없음', 'Nothing to do now')}<small>${T('작업 중 허가서 · 작성 중 · DPA 승인 대기 · 서명할 문서가 없습니다.', 'No active permits, drafts, DPA approvals or signatures.')}</small></div>` + (off ? '' : `<div class="sjpp-bg">${btn('sign', 'M3 21c3-1 5-6 8-6s2 4 5 4 3-3 5-3M14 4l6 6-9 9H5v-6z', T('서명하기', 'Sign'), 'RA · TBM · PTW')}</div><p class="sjpp-note">${T('새 위험성 평가·작업허가 작성은 PC·태블릿에서 합니다.', 'Write new RA / permits on PC or tablet.')}</p>`);
      return `${head}
        <div class="sjpp-kg">${kpi(act.length, T('작업 중 허가서', 'Active permits'), act.length ? 'g' : '')}${kpi(draft.length + pdr.length, T('작성 중', 'Drafts'), '')}${kpi(wait.length, T('DPA 승인 대기', 'Awaiting DPA'), wait.length ? 'y' : '')}${kpi(sg, T('서명 필요', 'To sign'), sg ? 'y' : '', off ? '' : 'sign')}</div>
        ${off ? `<div class="sjpp-bg">${btn('apv', 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', T('승인함 (DPA)', 'Approvals (DPA)'), wait.length ? wait.length + T('건 대기', ' waiting') : T('대기 없음', 'none waiting'), wait.length ? 'pri' : '')}</div>` : `<div class="sjpp-bg">${btn('sign', 'M3 21c3-1 5-6 8-6s2 4 5 4 3-3 5-3M14 4l6 6-9 9H5v-6z', T('서명하기', 'Sign'), sg ? sg + T('건 — RA · TBM · PTW', ' — RA · TBM · PTW') : T('서명할 것 없음', 'nothing to sign'), sg ? 'pri' : '')}${btn('gas', 'M12 2v6M8 5h8M6 22h12l-1-12H7z', T('대기 측정 기록', 'Gas readings'), gas ? T('측정 대상 ', '') + gas + T('건', ' permits') : T('작업 중 허가서 없음', 'no active permit'))}</div>`}

        ${sec(T('작업 중 작업허가 (PTW)', 'Active permits'), act.length ? act.map(p => row('ptw', p.id, p.desc || p.no || 'PTW', [p.no, p.loc, p.to ? T('~', 'until ') + String(p.to).replace('T', ' ').slice(5, 16) : ''].filter(Boolean).join(' · '), ptwStatus(p)[1], 'ok')).join('') : `<div class="sjph-e">${T('작업 중인 허가서가 없습니다', 'No active permits')}</div>`)}
        ${sec(T('진행 중 위험성 평가', 'Risk assessments in progress'), draft.concat(wait).length ? draft.concat(wait).slice(0, 8).map(r => row('ra', r.id, r.title || r.no || 'RA', r.no || '', raStatus(r)[1], raStatus(r)[0] === 'wait' ? 'd7' : 'n')).join('') : `<div class="sjph-e">${T('진행 중인 평가가 없습니다', 'None in progress')}</div>`)}
        <p class="sjpp-note">${T('새 위험성 평가·작업허가 작성은 PC·태블릿에서 합니다.', 'Write new RA / permits on PC or tablet.')}</p>`; };
    const rskOffice = () => { const V = [...new Set([...(U.VES || []), ...DB.ras.map(x => x.vessel), ...DB.ptws.map(x => x.vessel)].filter(Boolean))];
      const rows = V.map(v => { const r = DB.ras.filter(x => x.vessel === v), p = DB.ptws.filter(x => x.vessel === v), w = r.filter(x => raStatus(x)[0] === 'wait').length, a = p.filter(x => ptwStatus(x)[0] === 'act').length; return row('vsl', v, v, T('작업 중 PTW', 'active PTW') + ' ' + a + ' · ' + T('RA', 'RA') + ' ' + r.length, w ? 'DPA ' + w : '✓', w ? 'd7' : 'ok'); }).join('');
      const w = DB.ras.filter(x => raStatus(x)[0] === 'wait').length, a = DB.ptws.filter(x => ptwStatus(x)[0] === 'act').length;
      return `<div class="sjpp-k">${T('사무실', 'Office')} · ${today()}</div><h1>${T('위험성 — 선대', 'Risk — fleet')}</h1>
        <div class="sjpp-kg">${kpi(w, T('DPA 승인 대기', 'Awaiting DPA'), w ? 'y' : '', 'apv')}${kpi(a, T('작업 중 허가서', 'Active permits'), a ? 'g' : '')}</div>
        <div class="sjpp-bg">${btn('apv', 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', T('승인함 (DPA)', 'Approvals (DPA)'), w ? w + T('건 대기', ' waiting') : T('대기 없음', 'none waiting'), w ? 'pri' : '')}</div>
        ${sec(T('선박별', 'By vessel'), rows || `<div class="sjph-e">${T('받은 선박 자료가 없습니다', 'No vessel data yet')}</div>`)}`; };
    const ready = () => TOOL === 'pms' ? (typeof cur === 'function' && (MODE === 'admin' ? !!OFFICE : !!cur())) : (typeof DB !== 'undefined' && DB && DB.ras);
    function paint() { if (!el || !on) return; let h = ''; if (!vInit) { vInit = true; try { if (isOff()) vsh = C.get('view') || null; } catch (e) { } } try { h = TOOL === 'rsk' ? (DB.settings.site === 'office' ? (vsh ? rskShip(vsh) : rskOffice()) : rskShip()) : (MODE === 'admin' ? (vsh ? pmsOfficeShip(vsh) : pmsOffice()) : pmsShip()); } catch (e) { console.warn('pp', e); h = `<div class="sjph-e">${T('불러오는 중…', 'Loading…')}</div>`; }
      const html = `<div class="sjpp-in">${h}<button type="button" class="sjpp-full" data-ppa="tool">${T('도구 화면 그대로 보기 (보기 전용)', 'Open the tool view (read-only)')} ›</button></div>`;
      const live = ready(); if (html !== last || el.dataset.stale) { const y = el.scrollTop; el.innerHTML = html; el.scrollTop = y; last = html; if (live) { try { localStorage.setItem(snapKey(), html); } catch (e) { } } }
      if (live && el.dataset.stale) { delete el.dataset.stale; if (pend) { const q = pend; pend = null; setTimeout(() => { const b = el.querySelector(`[data-ppa="${q.a}"]` + (q.id ? `[data-id="${CSS.escape(q.id)}"]` : '')); if (b) b.click(); }, 30); } } }
    /* 빠른 첫 화면: 지난번에 본 화면을 먼저 보여 주고(0.1초 안), 도구가 준비되면 최신 자료로 바꿈. 그 사이 누른 단추는 준비되는 즉시 실행 */
    let last = '', pend = null;
    const snapKey = () => 'sejul_pp_' + TOOL + '_' + (vsh || '');
    function mk() { if (el) return; el = document.createElement('div'); el.className = 'sjpp'; document.body.appendChild(el); el.addEventListener('click', click);
      back = document.createElement('button'); back.type = 'button'; back.className = 'sjpp-back'; back.hidden = true; back.innerHTML = U.ic('M15 18l-6-6 6-6', 16) + '<span>' + name + ' ' + T('홈', 'home') + '</span>'; back.onclick = () => show(); document.body.appendChild(back); }
    function early() { try { if (!U.phone || !U.phone() || BG || !home || /[?&]go=/.test(location.search) || /^#\/(?!home)./.test(location.hash)) return; if (!vsh) { try { if ((C.get('role') || (U.role && U.role())) === 'office') vsh = C.get('view') || null; } catch (e) { } }
        const h = localStorage.getItem(snapKey()); if (!h) return; const put = () => { if (el || !document.body) return !!el; mk(); el.dataset.stale = '1'; el.innerHTML = h; last = h; on = true; document.documentElement.classList.add('sjpp-on'); return true; };
        if (!put()) { const mo = new MutationObserver(() => { if (put()) mo.disconnect(); }); mo.observe(document.documentElement, { childList: true }); } } catch (e) { } }
    function show() { mk();
      on = true; el.hidden = false; back.hidden = true; document.documentElement.classList.add('sjpp-on'); paint(); }
    function hide() { if (!el) return; on = false; el.hidden = true; back.hidden = false; document.documentElement.classList.remove('sjpp-on'); }
    function click(e) { const b = e.target.closest('[data-ppa]'); if (!b) return; e.preventDefault(); const a = b.dataset.ppa, id = b.dataset.id;
      if (el.dataset.stale && !ready()) { pend = { a, id }; b.classList.add('sjpp-wait'); return; }
      if (PH.A[a]) return PH.A[a]();
      if (a === 'job') return doneDialog([id]);
      if (a === 'defs') { hide(); return (location.hash = '#/defects'); }
      if (a === 'def') { let d = id; if (id.includes('|')) { const [v, x] = id.split('|'); pickShip(v); d = x; } hide(); return openDefect(d); }
      if (a === 'inv' || a === 'cert') return (location.href = U.toolUrl('../', a).replace('../tools/', ''));
      if (a === 'apv') return U.inb && U.inb.open ? U.inb.open('apv') : document.querySelector('[data-sjinb]') && document.querySelector('[data-sjinb]').click();
      if (a === 'ship' || a === 'vsl') { vsh = id; setView(id); paint(); el.scrollTop = 0; return; }
      if (a === 'fleet') { vsh = null; setView(''); paint(); el.scrollTop = 0; return; }
      if (a === 'req') { const [v, rid] = id.split('|'); pickShip(v); return reqShow(v, rid); }
      if (a === 'ptw') { hide(); return go({ name: 'ptw', id }); }
      if (a === 'ra') { hide(); return go({ name: 'ra', id, step: 1 }); }
      if (a === 'tool') return hide(); }
    const start = () => { if (!U.phone || !U.phone() || BG || !home) return; if (/[?&]go=/.test(location.search) || /^#\/(?!home)./.test(location.hash)) { show(); hide(); return; }
      let n = 0; const w = () => { if (ready()) { show(); return; } if (++n < 200) setTimeout(w, 100); }; w(); };
    /* 기록하면 바로 숫자·목록 갱신 */
    setInterval(() => { if (on && document.visibilityState === 'visible' && !document.querySelector('#mback.on,.sjph:not([hidden]),.sgpanel-bg[style*=flex]')) paint(); }, 2500);
    U.onPhoneShip = v => { vInit = true; vsh = v || null; setView(vsh); show(); if (el) el.scrollTop = 0; };
    early();
    return { start, show, hide, paint }; })();
  if (document.readyState !== 'loading') setTimeout(PP.start, 0); else addEventListener('DOMContentLoaded', () => setTimeout(PP.start, 0));
  /* ===================== v93 결함 관리대장 = 계획정비 결함 (7단계) =====================
     · 등록은 관리대장 한 곳 (간단 서식 · 장비는 선택) · 계획정비 '＋ 결함 등록'은 관리대장으로 보냄
     · 외항선 방선 'Defect' 지적 → 결함 자동 등록 (sejul_vdef → id VD_보고서_지적 고정) · 번호를 방선 지적에 돌려줌
     · STEP 5 수리 결과에 사진 (사진은 결함 자료와 따로 저장·동기화 — PMSP 파일)
     · 스마트폰: 수리 내역 · 사진 · 완료일만 */
  if (TOOL === 'pms' && SUB === 'pms') (function () {
    const esc = U.esc, td = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const shipDb = n => typeof MODE !== 'undefined' && MODE === 'admin' ? (OFFICE.ships || {})[n] : (SHIP && SHIP.ship && SHIP.ship.name === n ? SHIP : null);
    const fullNo = (db, d) => `${(db && db.ship && db.ship.name) || ''} ${d.no || ''}`.trim();
    /* ---- 사진 저장 (IndexedDB) + 동기화용 ---- */
    const PDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_pmsph', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
      const tx = async (m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('p', m), s = t.objectStore('p'); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
      return { get: id => tx('readonly', s => s.get(id)), put: v => tx('readwrite', s => s.put(v)) }; })();
    const MEM = new Map(), PK = 'sejul_pms_phpend', pend = () => { try { return JSON.parse(localStorage.getItem(PK) || '[]'); } catch (e) { return []; } }, pendSet = a => { try { localStorage.setItem(PK, JSON.stringify(a)); } catch (e) { } };
    (async () => { for (const id of pend()) { try { const o = await PDB.get(id); if (o) MEM.set(id, o); } catch (e) { } } })();
    window.SJPMSPH = {
      files(m) { const out = [], keep = [], pushed = (() => { try { return JSON.parse(localStorage.getItem('sejul_cloud_pms_pushed') || '{}'); } catch (e) { return {}; } })(); for (const id of pend()) { if (pushed[`PMSP_${id}.json`]) continue; const o = MEM.get(id); if (!o) { keep.push(id); continue; } if (m && m.role === 'ship' && o.ship !== m.ship) continue; keep.push(id); out.push({ name: `PMSP_${id}.json`, ship: o.ship, core: id, obj: { kind: 'SEJUL-PMSP', id, ship: o.ship, data: o.data } }); } if (keep.length !== pend().length) pendSet(keep); return out; },
      async recv(o) { if (!o || !o.id || !o.data) return 0; try { const a = await PDB.get(o.id); if (!a) await PDB.put({ id: o.id, ship: o.ship, data: o.data, at: Date.now() }); } catch (e) { } return 0; },
      sent(name) { const id = String(name || '').replace(/^PMSP_|\.json$/g, ''); const a = pend().filter(x => x !== id); pendSet(a); } };
    const phPut = async (data, ship) => { const id = 'PP' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), o = { id, ship, data, at: Date.now() }; await PDB.put(o); MEM.set(id, o); pendSet([...pend(), id]); return id; };
    const phGet = async id => { const m = MEM.get(id); if (m) return m.data; try { const o = await PDB.get(id); return o ? o.data : null; } catch (e) { return null; } };
    const shrink = file => new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.62)); }; im.onerror = () => res(null); im.src = URL.createObjectURL(file); });
    const pick = cam => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.setAttribute('capture', 'environment'); else i.multiple = true; i.style.cssText = 'position:fixed;left:-999px;width:1px;height:1px;opacity:0'; document.body.appendChild(i); const fin = o => { try { i.remove(); } catch (e) { } res(o); }; i.addEventListener('cancel', () => fin([])); i.onchange = async () => { const out = []; for (const f of i.files || []) { const d = await shrink(f); if (d) out.push(d); } fin(out); }; i.click(); });
    const view = async id => { const src = await phGet(id); const v = document.createElement('div'); v.className = 'sjph-v'; v.innerHTML = src ? `<img src="${src}" alt="">` : `<p>${T('사진을 아직 받지 못했습니다 — 동기화 후 다시', 'Photo not downloaded yet')}</p>`; v.onclick = () => v.remove(); document.body.appendChild(v); };
    const phHTML = (L, can) => `<div class="sjph-r">${can ? `<button type="button" class="btn sm" data-sjph="cam">📷 ${T('촬영', 'Camera')}</button><button type="button" class="btn sm" data-sjph="alb">🖼 ${T('앨범', 'Album')}</button>` : ''}</div><div class="sjph-t">${L.length ? L.map(id => `<span class="sjph-i"><img data-sjpi="${id}" alt=""><b>${can ? `<i data-sjpx="${id}">✕</i>` : ''}</b></span>`).join('') : `<small class="muted">${T('사진 없음', 'No photos')}</small>`}</div>`;
    const phFill = async box => { for (const im of box.querySelectorAll('img[data-sjpi]')) { const s = await phGet(im.dataset.sjpi); if (s) im.src = s; } };
    const phBind = (box, db, d, can, after) => { phFill(box); box.onclick = async e => { const b = e.target.closest('[data-sjph]'); if (b) { const L = await pick(b.dataset.sjph === 'cam'); if (!L.length) return; const ids = []; for (const x of L) ids.push(await phPut(x, db.ship.name)); d.rph = [...(d.rph || []), ...ids]; d.upd = Date.now(); persist(); after(); return; }
        const x = e.target.closest('[data-sjpx]'); if (x) { e.stopPropagation(); if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; d.rph = (d.rph || []).filter(i => i !== x.dataset.sjpx); d.upd = Date.now(); persist(); after(); return; }
        const im = e.target.closest('img[data-sjpi]'); if (im) view(im.dataset.sjpi); }; };
    /* ---- 결함 화면(PC): STEP 5 수리 결과 아래 사진 칸 ---- */
    const ph5 = () => { try { const c = document.getElementById('dfsC4'); if (!c || c.querySelector('.sjph5')) return; const db = cur(), d = db && DFS(db).find(x => x.id === DEFF.open); if (!d) return;
        const can = !(typeof readonly === 'function' && readonly()) && d.st !== 'closed', box = document.createElement('div'); box.className = 'sjph5';
        const paint = () => { box.innerHTML = `<div class="sjph-h">📷 ${T('수리 사진', 'Repair photos')} <small>${T('수리 전·후 · 교환 부품 · 시운전', 'Before/after, parts, test run')}</small></div>` + phHTML(d.rph || [], can); phBind(box, db, d, can, paint); };
        paint(); c.appendChild(box); } catch (e) { console.warn('ph5', e); } };
    new MutationObserver(() => { clearTimeout(ph5.t); ph5.t = setTimeout(ph5, 60); }).observe(document.documentElement, { childList: true, subtree: true });
    /* ---- 결함 보고서 출력: 번호에 선박 이름 ---- */
    const wrapPrt = (n = 0) => { try { if (typeof prtDefRep === 'function') { if (prtDefRep.sjno) return; const p0 = prtDefRep; prtDefRep = function (db, id) { let h = p0.apply(this, arguments); try { const d = DFS(db).find(x => x.id === id); if (d && d.no && h) h = h.split(d.no).join(fullNo(db, d)); } catch (e) { } return h; }; prtDefRep.sjno = 1; return; } } catch (e) { } if (n < 60) setTimeout(() => wrapPrt(n + 1), 500); }; wrapPrt();
    /* ---- 관리대장 결함 등록 서식 (NC 등록과 같은 모양) ---- */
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
    window.sjRegDefNew = ship0 => { const off = MODE === 'admin', names = off ? (U.VES || []).filter(n => (OFFICE.ships || {})[n]) : (SHIP ? [SHIP.ship.name] : []), miss = off ? (U.VES || []).filter(n => !(OFFICE.ships || {})[n]) : [];
      if (!names.length) { toast(T('계획정비 자료가 있는 선박이 없습니다 — 동기화 후 다시', 'No vessel data yet')); return; }
      const ship = names.includes(ship0) ? ship0 : names[0], me = (() => { try { const m = window.SJCLOUD && SJCLOUD.me && SJCLOUD.me(); return (m && m.user && m.user.name) || ''; } catch (e) { return ''; } })();
      const o = ov(`<div class="sjrd-c"><div class="sjrd-h">🛠 ${T('결함 등록', 'Report defect')}<small>${T('결함 관리대장 · 번호 자동 (선박마다) · 절차서 2.8', 'Defect register · number auto · procedure 2.8')}</small></div>
        <label>${T('선박', 'Ship')} <em>Ship</em></label><select id="rdS" ${off ? '' : 'disabled'}>${names.map(n => `<option ${n === ship ? 'selected' : ''}>${esc(n)}</option>`).join('')}${miss.map(n => `<option disabled>${esc(n)} — ${T('계획정비 자료 없음', 'no PMS data')}</option>`).join('')}</select>
        <label>${T('누가 찾았나요', 'Identified by')} <em>Identified by</em></label><div class="dfseg" id="rdF">${[['ship', '🚢 ' + T('본선', 'Ship')], ['office', '🏢 ' + T('사무실 감독', 'Superintendent')], ['ext', '🔍 ' + T('외부 검사관', 'External inspector')]].map(([k, l]) => `<button type="button" data-v="${k}" class="${k === (off ? 'office' : 'ship') ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div id="rdXw" hidden><label>${T('검사 종류', 'Inspection')} <em>Inspection</em></label><select id="rdC">${['class', 'psc', 'flag', 'cg', 'sire', 'other'].map(k => `<option value="${k}">${SRCX[k][0]}</option>`).join('')}</select><input id="rdO" placeholder="${T('검사 이름 (예: 용선자 검사)', 'Inspection name')}" hidden></div>
        <div class="sjrd-g"><div><label>${T('발견일', 'Date found')} <em>Date</em></label><input id="rdD" type="date" value="${td()}" max="${td()}"></div><div><label>${T('발견자', 'Found by')} <em>Found by</em></label><input id="rdB" value="${esc(off ? me : '')}" placeholder="${T('예: C/E 홍길동 · PSC 검사관', 'e.g. C/E, PSC officer')}"></div></div>
        <label>${T('장비 (선택)', 'Equipment (optional)')} <em>Equipment</em></label><input id="rdE" list="rdEL" placeholder="${T('찾기 — 모르면 비워 두세요 (본선이 나중에 지정)', 'Search — leave blank if unknown')}"><datalist id="rdEL"></datalist>
        <label>${T('결함 제목', 'Defect title')} <em>Title</em></label><input id="rdT" placeholder="${T('예: No.2 Ballast pump gland 누유', 'e.g. No.2 ballast pump gland leak')}">
        <label>${T('결함 내용', 'Description')} <em>Description</em></label><textarea id="rdX"></textarea>
        <label>${T('분류 (절차서 2.8.1 · 자동)', 'Category (2.8.1 · auto)')} <em>Category</em></label><div class="dfcatw" id="rdK"></div>
        <label class="dfchk"><input type="checkbox" id="rdM"> ${T('중요설비 결함 (추진·조타·발전·화물·항해·소방·오염방지)', 'Critical equipment (propulsion, steering, power, cargo, navigation, fire, pollution)')}</label>
        <div id="rdIw" hidden><label>${T('사고 보고서 번호 (특별 관리 — 사고 보고서 동시 작성)', 'Incident report no. (special — incident report required)')} <em>Incident no.</em></label><input id="rdI" placeholder="${T('모르면 비워 두세요 — 본선 보고 때 넣습니다', 'Leave blank if not yet issued')}"></div>
        <p class="sjrd-e" id="rdErr"></p>
        <div class="sjrd-b"><button type="button" class="btn" id="rdNo">${T('취소', 'Cancel')}</button><button type="button" class="btn pri" id="rdOk">${T('등록 — 번호 자동 생성', 'Register — number auto')}</button></div>
        <p class="muted" style="font-size:12.5px;margin:8px 0 0">${T('등록하면 본선에 ① 본선 보고 차례가 갑니다 (상세·임시조치·수리 방법 · 기관장·선장 서명 · 24시간 이내).', 'The ship then reports (① details, interim measures, signatures — within 24 h).')}</p></div>`);
      const S = () => shipDb(o.querySelector('#rdS').value), eqs = () => { const db = S(); try { return db ? eqList(db) : []; } catch (e) { return []; } };
      const fillEq = () => { o.querySelector('#rdEL').innerHTML = eqs().map(e => `<option value="${esc((e.sfi ? e.sfi + ' ' : '') + e.name)}">`).join(''); }; fillEq();
      const fb = () => (o.querySelector('#rdF button.on') || {}).dataset.v || 'ship', src = () => fb() === 'ext' ? o.querySelector('#rdC').value : fb() === 'office' ? 'office' : 'self';
      const eqOf = () => { const t = o.querySelector('#rdE').value.trim(); return t ? eqs().find(e => (e.sfi ? e.sfi + ' ' : '') + e.name === t || e.name === t) : null; };
      let mTouched = false; const paintK = () => { const e = eqOf(), m = o.querySelector('#rdM'); if (!mTouched) m.checked = !!(e && e.cri); const c = dCat({ cri: m.checked, steps: [{ f: { src: src() } }] }); o.querySelector('#rdK').innerHTML = catHTML(c); o.querySelector('#rdIw').hidden = !c.special; };
      o.querySelector('#rdF').onclick = e => { const b = e.target.closest('button'); if (!b) return; o.querySelectorAll('#rdF button').forEach(x => x.classList.toggle('on', x === b)); o.querySelector('#rdXw').hidden = fb() !== 'ext'; paintK(); };
      o.querySelector('#rdS').onchange = () => { fillEq(); paintK(); }; o.querySelector('#rdC').onchange = e => { o.querySelector('#rdO').hidden = e.target.value !== 'other'; paintK(); };
      o.querySelector('#rdE').oninput = paintK; o.querySelector('#rdM').onchange = () => { mTouched = true; paintK(); }; paintK();
      o.querySelector('#rdNo').onclick = () => { o.remove(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e) { } } };
      o.querySelector('#rdOk').onclick = () => { const v = id => o.querySelector(id).value.trim(), err = t => { o.querySelector('#rdErr').textContent = t; }; const n = o.querySelector('#rdS').value, db = S();
        if (!db) return err(T('이 선박의 계획정비 자료가 없습니다', 'No PMS data for this vessel')); const ti = v('#rdT') || v('#rdX').split('\n')[0].slice(0, 80); if (!ti) return err(T('결함 제목이나 내용을 적어 주세요', 'Enter a title or description'));
        const eqTx = v('#rdE'), e0 = eqOf(), eq = e0 ? e0.id : ''; if (eqTx && !eq) return err(T('장비를 목록에서 고르거나 비워 두세요', 'Pick equipment from the list or leave it blank'));
        const sc = src(), inc = v('#rdI'), d = newDefect(db, { eq, title: ti, desc: v('#rdX') || ti, found: v('#rdD') || td(), by: v('#rdB'), sev: 'B', src: sc, srcO: sc === 'other' ? v('#rdO') : '', incNo: inc }); if (d.steps.length > 1) d.steps.length = 1;
        const m = o.querySelector('#rdM').checked; if (m !== !!d.cri) d.criM = m ? 'y' : 'n'; syncSev(d); d.reg = 1; d.upd = Date.now();
        DFS(db).push(d); persist(); o.remove(); toast(T('등록했습니다 — ', 'Registered — ') + fullNo(db, d));
        if (off) { OFFICE.sel = n; try { C.set('view', n); } catch (e) { } } setTimeout(() => window.sjDefFlow(d.id), 120); }; };
    /* ---- 스마트폰: 수리 내역 · 사진 · 완료일만 ---- */
    window.sjRegDefSimple = id => { const db = cur(), d = db && DFS(db).find(x => x.id === id); if (!d) { toast(T('결함을 찾지 못했습니다 — 동기화 후 다시', 'Defect not found — sync and retry')); return; }
      const s4 = d.steps[4] || {}, ro = (typeof readonly === 'function' && readonly()) || d.st === 'closed', k = typeof dStep === 'function' ? dStep(d) : 0;
      const o = ov(`<div class="sjrd-c"><div class="sjrd-h">🛠 ${esc(fullNo(db, d))}<small>${d.st === 'closed' ? T('종결', 'Closed') : `STEP ${Math.min(k + 1, 7)} ${T('진행 중', 'in progress')}`}</small></div>
        <div class="sjrd-x"><b>${esc(d.title || '')}</b>${d.desc && d.desc !== d.title ? '<br>' + esc(d.desc) : ''}<small>${esc(db.ship.name)} · ${esc(d.found || '')}${d.eq ? ' · ' + esc((eqById(db, d.eq) || {}).name || '') : ''}</small></div>
        <label>${T('수리·조치 내역', 'Repair / action')} <em>Repair details</em></label><textarea id="rsT" ${ro ? 'disabled' : ''} placeholder="${T('무엇을 했는지 짧게 (교환 부품 · 시운전 결과)', 'What was done')}">${esc(s4.t || '')}</textarea>
        <label>${T('수리 사진', 'Photos')} <em>Photos</em></label><div id="rsP"></div>
        <label>${T('수리 완료일', 'Completed on')} <em>Completed</em></label><input id="rsD" type="date" value="${esc(s4.d || '')}" max="${td()}" ${ro ? 'disabled' : ''}>
        ${ro ? '' : `<button type="button" class="btn pri" id="rsOk" style="width:100%;margin-top:12px">✅ ${T('수리·조치 완료', 'Mark repaired')}</button>`}
        <p class="muted" style="font-size:12.5px;margin:8px 0 0">${T('나머지 단계(원인·선급 보고·예방조치·서명)는 PC 관리대장 결함 화면에서 합니다.', 'Other steps are done on PC.')}</p></div>`);
      const box = o.querySelector('#rsP'), paint = () => { box.innerHTML = phHTML(d.rph || [], !ro); phBind(box, db, d, !ro, paint); }; paint();
      const ok = o.querySelector('#rsOk'); if (ok) ok.onclick = () => { const t = o.querySelector('#rsT').value.trim(), dd = o.querySelector('#rsD').value || td(); if (!t) { toast(T('수리·조치 내역을 적어 주세요', 'Enter repair details')); return; }
        d.steps[4] = Object.assign({}, d.steps[4] || {}, { d: dd, by: (d.steps[4] || {}).by || (MODE === 'admin' ? T('사무실', 'Office') : 'C/E'), t, at: typeof nowStr === 'function' ? nowStr() : new Date().toISOString(), f: Object.assign({ svc: 'na' }, ((d.steps[4] || {}).f) || {}) }); d.upd = Date.now(); persist();
        toast(T('저장했습니다 — 수리 결과(STEP 5)', 'Saved — STEP 5')); o.remove(); try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e) { } }; };
    /* 계획정비 안 '＋ 결함 등록' → 관리대장 등록 서식 */
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act="defNew"]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const v = MODE === 'admin' ? (OFFICE.sel || C.get('view') || '') : '';
      if (C.embed) return window.sjRegDefNew(v); location.href = '../tools/reg.html?t=def&new=1' + (v ? '&ship=' + encodeURIComponent(v) : ''); }, true);
    const st = document.createElement('style'); st.textContent = `.sjph5{margin:10px 16px 14px;padding:10px 12px;border:1px dashed #C9D1DD;border-radius:12px;background:#FAFBFD}.sjph-h{font-weight:800;font-size:14px;margin-bottom:6px}.sjph-h small{font-weight:400;color:#5B6578;margin-left:6px}
.sjph-r{display:flex;gap:8px;margin-bottom:6px}.sjph-t{display:flex;flex-wrap:wrap;gap:8px}.sjph-i{position:relative;width:92px;height:92px;border-radius:10px;overflow:hidden;background:#EEF1F5}.sjph-i img{width:100%;height:100%;object-fit:cover;cursor:zoom-in}.sjph-i i{position:absolute;top:3px;right:3px;background:rgba(0,0,0,.55);color:#fff;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;cursor:pointer}
.sjph-v{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;padding:16px}.sjph-v img{max-width:100%;max-height:100%;border-radius:8px}.sjph-v p{color:#fff}
.sjrd{position:fixed;inset:0;z-index:1500;background:var(--sj-bg,#F3F5F9);overflow:auto;padding:16px}.sjrd-c{max-width:840px;margin:0 auto;background:#fff;border:1px solid #DDE3EC;border-radius:16px;padding:16px 18px}
.sjrd-h{font-weight:800;font-size:18px;margin-bottom:6px}.sjrd-h small{display:block;font-weight:400;font-size:12.5px;color:#5B6578}.sjrd label{display:block;font-weight:800;font-size:14px;margin:12px 0 5px}.sjrd label em{font-style:normal;font-weight:400;font-size:12px;color:#5B6578;margin-left:4px}
.sjrd input,.sjrd select,.sjrd textarea{width:100%;box-sizing:border-box;border:1px solid #C9D1DD;border-radius:10px;padding:9px 11px;font:inherit;font-size:15px;background:#fff}.sjrd textarea{min-height:84px}.sjrd input#rdO{margin-top:6px}
.sjrd-g{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}@media(max-width:600px){.sjrd-g{grid-template-columns:1fr}}.sjrd-b{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}.sjrd-b .btn{height:44px;justify-content:center;font-weight:800}
.sjrd-e{color:#C62828;font-weight:700;margin:8px 0 0;min-height:1em}.sjrd-x{border:1px solid #DDE3EC;border-radius:10px;padding:10px 12px;background:#F7F9FC;font-size:15px;line-height:1.5}.sjrd-x small{display:block;color:#5B6578;font-size:13px;margin-top:4px}`; document.head.appendChild(st);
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
    window.sjDefFlow = id => { const db = cur(), d = db && DFS(db).find(x => x.id === id); if (!d) { toast(T('결함을 찾지 못했습니다 — 동기화 후 다시', 'Defect not found — sync and retry')); return; }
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
          <div class="dfbtn"><button type="button" class="btn" id="bk1">↩ ${T('보완 요청', 'Send back')}</button><button type="button" class="btn pri" id="go2">✅ ${T('본선에 지시', 'Send to ship')}</button></div>`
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
          <div class="dfbtn"><button type="button" class="btn" id="bk3">↩ ${T('보완 요청', 'Send back')}</button>${isDpa() ? `<button type="button" class="btn pri" id="go4">🏁 ${T('종결', 'Close')}</button>` : ''}</div>`
        : ro(T('확인 의견', 'Comments'), (s[6] || {}).t) + `<div class="dfsg-r">${sgv('tstl', T('공무팀장', 'TST leader'))}${sgv('dpa', 'DPA')}</div>` + (tn === 4 ? `<p class="muted">🏢 ${T('회사 종결 대기', 'Waiting for office')}</p>` : tn === 5 ? `<p class="ok">✅ ${T('종결', 'Closed')} ${e((s[6] || {}).d)}</p>` : '');
      const o = ov(`<div class="sjrd-c dff"><div class="sjrd-h">🛠 ${e(fullNo(db, d))}<small>${e(d.title)} · ${e(db.ship.name)} · ${T('발견', 'found')} ${e(d.found || '')}</small></div>
        <div class="dfcatw">${catHTML(c)}${canX ? `<button type="button" class="btn sm" id="dfCri">${c.cri ? T('중요설비 해제', 'Not critical') : T('중요설비로 지정', 'Mark critical')}</button>` : ''}<span style="flex:1"></span><button type="button" class="btn sm" id="dfFull">📄 ${T('7단계 상세·출력', '7-step detail / print')}</button></div>
        ${sp && d.st !== 'closed' ? `<div class="dfsp"><b>⚠ ${T('특별 관리 결함 (절차서 2.8.2)', 'Special defect (procedure 2.8.2)')}</b><small>${T('사고 보고서 동시 작성·DPA 즉시 보고 → DPA가 선급·기국 통보 결정(24시간) → 설비 사용 중지·대체 수단 → 선급·기국 승인 후 수리 → 검사원 확인 → 결함·사고 양쪽 등재 · 공문·단기 증서 사본 보관', 'Incident report & DPA → DPA decides notification (24 h) → stop use / alternative → approved repair → surveyor verification → filed as defect & incident')}</small></div>` : ''}
        <div class="dft">${[1, 2, 3, 4].map(k => `<span class="${tn === k ? 'on' : tn > k ? 'ok' : ''}">${TL[k][0]}</span>`).join('')}</div>
        ${card(1, c1, tn === 1)}${card(2, c2, tn === 2)}${card(3, c3, tn === 3)}${card(4, c4, tn >= 4)}
        <p class="muted" style="font-size:12.5px">${T('PC 결함 보고서(7단계)와 같은 자료입니다.', 'Same record as the 7-step PC report.')}</p>
        <button type="button" class="btn" id="dfX" style="width:100%">${T('닫기', 'Close')}</button></div>`);
      const q = id2 => o.querySelector('#' + id2), val = id2 => (q(id2) || {}).value ? q(id2).value.trim() : '', sv = k => { const b = o.querySelector(`[data-seg="${k}"] button.on`); return b ? b.dataset.v : ''; };
      const deps = () => o.querySelectorAll('[data-dep]').forEach(x => { const k = x.dataset.dep; x.hidden = !(sv(k) === 'yes' || sv(k) === 'req' || sv(k) === 'ok'); }); deps(); bindAuto(o);
      if (q('dfCri')) q('dfCri').onclick = () => { d.criM = c.cri ? 'n' : 'y'; if ((d.criM === 'y') === c.criA) delete d.criM; syncSev(d); keep(); d.upd = Date.now(); persist(); try { render(); } catch (e2) { } window.sjDefFlow(id); };
      q('dfFull').onclick = () => { keep(); o.remove(); try { window.sjUncover && sjUncover(); } catch (e2) { } try { go('defects'); } catch (e2) { } setTimeout(() => openDefect(id), 150); };
      { const b9 = q('ph9'); if (b9) { const can9 = canX && (tn === 3 || tn === 4 || tn === 2), p9 = () => { b9.innerHTML = can9 || (d.dph || []).length ? phHTML(d.dph || [], can9) : ''; phBindK(b9, db, d, can9, 'dph', p9); }; p9(); } }
      o.addEventListener('click', ev2 => { const b = ev2.target.closest('[data-seg] button'); if (!b) return; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); deps(); });
      o.querySelectorAll('[data-sg]').forEach(b => b.onclick = async () => { const k = b.dataset.sg, r = await sigPad(b.dataset.sgl, (g[k] || {}).name || myNm()); if (!r) return; d.sigs = Object.assign({}, d.sigs || {}, { [k]: r }); if (k === 'dpa') d.sigs.dpa6 = r; d.upd = Date.now(); persist(); keep(); window.sjDefFlow(id); });
      const box1 = q('ph1'), box3 = q('ph3'); const p1 = () => { const c1 = tn === 1 && shp; box1.innerHTML = c1 || (d.fph || []).length ? phHTML(d.fph || [], c1) : ''; phBind1(); }, phBind1 = () => phBindK(box1, db, d, tn === 1 && shp, 'fph', p1), p3 = () => { const c3 = tn === 3 && shp; box3.innerHTML = c3 || (d.rph || []).length ? phHTML(d.rph || [], c3) : ''; phBindK(box3, db, d, tn === 3 && shp, 'rph', p3); }; p1(); p3();
      const keep = () => { /* 쓰던 글은 서명 뒤 다시 그릴 때 잃지 않게 */ const D0 = {}; o.querySelectorAll('textarea[id],input[id]').forEach(x => D0['#' + x.id] = x.value); o.querySelectorAll('[data-seg]').forEach(x => { const b = x.querySelector('button.on'); if (b) D0['@' + x.dataset.seg] = b.dataset.v; }); (window.__dfDr = window.__dfDr || {})[id] = D0; };
      { const D0 = (window.__dfDr || {})[id]; if (D0) { Object.entries(D0).forEach(([k, v]) => { if (k[0] === '#') { const x = o.querySelector(k); if (x && !x.disabled) x.value = v; } else { const g2 = o.querySelector(`[data-seg="${k.slice(1)}"]`); if (g2) g2.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); } }); deps(); } }
      const done = msg => { try { delete (window.__dfDr || {})[id]; } catch (e2) { } d.upd = Date.now(); persist(); toast(msg); try { render(); } catch (e2) { } window.sjDefFlow(id); };
      q('dfX').onclick = () => { o.remove(); if (C.embed) { try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (e2) { } } };
      if (q('go1')) q('go1').onclick = () => { const t = val('f1t'); if (!t) return toast(T('결함 상세를 적어 주세요', 'Enter details')); if (!sv('method')) return toast(T('수리 방법을 고르세요', 'Choose repair method')); const G = d.sigs || {}; if (!G.ce1 || !G.master1) return toast(T('기관장·선장 서명이 필요합니다', 'C/E and Master signatures required'));
        const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString(), td0 = td();
        if (sp && !val('f1m')) return toast(T('임시 조치(사용 중지·대체 수단)를 적어 주세요', 'Enter the interim action')); if (sp && !val('f1i')) return toast(T('사고 보고서 번호를 넣어 주세요 (2.8.2)', 'Enter the incident report no.'));
        const fd = val('f1f') || d.found || td0, rd = val('f1r') || td0; d.found = fd; d.steps[0] = Object.assign({}, d.steps[0] || {}, { d: fd, f: Object.assign({}, f(0), sp ? { inc: 'yes', incNo: val('f1i') } : {}) });
        d.steps[1] = Object.assign({}, d.steps[1] || {}, { d: rd, by: G.ce1.name, t, at: now0, f: Object.assign({}, f(1), { impact: sv('impact'), mitig: sv('impact') === 'yes' ? val('f1m') : '', spare: sv('spare'), method: sv('method'), plan: val('f1p') }) });
        d.steps[2] = { d: rd, by: G.master1.name, t: '', at: now0, f: {} }; syncSev(d); d.fl = Object.assign({}, d.fl || {}, { back: null }); ev(d, 'report'); done(T('회사로 보고했습니다', 'Reported to office')); };
      if (q('bk1')) q('bk1').onclick = async () => { const m = (await window.SJUI.askText(T('보완 요청 내용 (본선에 전달)', 'Message to ship'), { title: T('보완 요청', 'Request revision'), ok: T('보완 요청', 'Send'), ph: T('무엇을 고쳐야 하는지 적어 주세요', 'What should be revised') })); if (m == null) return; d.steps.length = Math.min(d.steps.length, 2); d.fl = Object.assign({}, d.fl || {}, { back: { to: 1, msg: m.trim() || T('보완 요청', 'Please revise'), at: Date.now() } }); ev(d, 'back1', m); done(T('본선에 보완 요청했습니다', 'Sent back to ship')); };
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
      if (q('bk3')) q('bk3').onclick = async () => { const m = (await window.SJUI.askText(T('보완 요청 내용 (본선에 전달)', 'Message to ship'), { title: T('보완 요청', 'Request revision'), ok: T('보완 요청', 'Send'), ph: T('무엇을 고쳐야 하는지 적어 주세요', 'What should be revised') })); if (m == null) return; d.fl = Object.assign({}, d.fl || {}, { done: 0, back: { to: 3, msg: m.trim() || T('보완 요청', 'Please revise'), at: Date.now() } }); ev(d, 'back3', m); done(T('본선에 보완 요청했습니다', 'Sent back to ship')); };
      if (q('go4')) q('go4').onclick = async () => { const G = d.sigs || {}; if (!G.tstl || !G.dpa) return toast(T('공무팀장·DPA 서명이 필요합니다', 'TST leader and DPA signatures required'));
        if ((f(3).cls === 'req' && !f(3).clsD) || (f(3).flg === 'req' && !f(3).flgD)) return toast(T('선급·기국 보고일을 먼저 넣으세요 (② 회사 확인)', 'Enter class/flag report date first'));
        if (sp && !f(4).svyD) return toast(T('특별 관리 결함 — 검사원 확인 기록이 있어야 종결할 수 있습니다 (2.8.2-5)', 'Surveyor verification required (2.8.2-5)'));
        if (!(await window.SJUI.ask(T('유효성 검증을 마치고 이 결함을 종결할까요?', 'Close this defect?'), { ok: T('종결', 'Close') }))) return; const now0 = typeof nowStr === 'function' ? nowStr() : new Date().toISOString();
        const cd = val('f4d') || td(); d.steps[6] = { d: cd, by: G.dpa.name, t: val('f4t'), at: now0, f: Object.assign({ sim: sv('sim'), circ: sv('circ'), effT: cd, effBy: G.dpa.name, effOk: true }, sp ? { chr: sv('chr'), hvpq: sv('hvpq') } : {}) }; d.st = 'closed'; delete d.rev; ev(d, 'close'); done(T('종결했습니다', 'Closed')); }; };
    const phBindK = (box, db, d, can, key, after) => { phFill(box); box.onclick = async e => { const b = e.target.closest('[data-sjph]'); if (b) { const L = await pick(b.dataset.sjph === 'cam'); if (!L.length) return; const ids = []; for (const x of L) ids.push(await phPut(x, db.ship.name)); d[key] = [...(d[key] || []), ...ids]; d.upd = Date.now(); persist(); after(); return; }
        const x = e.target.closest('[data-sjpx]'); if (x) { e.stopPropagation(); if (!(await window.SJUI.ask(T('이 사진을 지울까요?', 'Delete this photo?'), { ok: T('삭제', 'Delete'), danger: true }))) return; d[key] = (d[key] || []).filter(i => i !== x.dataset.sjpx); d.upd = Date.now(); persist(); after(); return; }
        const im = e.target.closest('img[data-sjpi]'); if (im) view(im.dataset.sjpi); }; };
    window.sjRegDefSimple = window.sjDefFlow; FNOK_ADD.sjDefFlow = 1;
    /* 할 일·알림 문구: 차례 4장 기준 (선박 S · 사무실 O) */
    const wrapOps = (n = 0) => { try { if (typeof opsTodo === 'function' && !opsTodo.sjfl) { const o0 = opsTodo; opsTodo = function (db) { const r = o0.apply(this, arguments); try { r.O = r.O.filter(x => x[0] !== 'def'); r.S = r.S.filter(x => x[0] !== 'def');
              for (const d of []) { if (d.st === 'closed') continue; const tn = dTurn(d), t = `${d.no} ${d.title}`, bk = (d.fl || {}).back;   /* v95: 결함 차례는 관리대장 요약(sejul_sum_reg) */
                if (tn === 1) r.S.push(['def', d.id, T('결함 ① 본선 보고 (24시간)', 'Defect ① report (24 h)') + (bk ? ' — ' + T('보완 요청', 'revise') : ''), t]);
                if (tn === 2) r.O.push(['def', d.id, T('결함 ② 회사 확인 — 본선 보고 접수', 'Defect ② office review'), t]);
                if (tn === 3) r.S.push(['def', d.id, T('결함 ③ 수리·완료 보고', 'Defect ③ repair & completion') + (bk ? ' — ' + T('보완 요청', 'revise') : ''), t]);
                if (tn === 4) r.O.push(['def', d.id, T('결함 ④ 회사 종결 — 공무팀장·DPA 서명', 'Defect ④ close — TST leader / DPA'), t]); } } catch (e) { } return r; }; opsTodo.sjfl = 1; return; } } catch (e) { } if (n < 60) setTimeout(() => wrapOps(n + 1), 500); }; wrapOps();
    /* ===== v95: 결함 자료를 관리대장(도구 'def')으로 옮김 =====
       · 계획정비의 결함을 관리대장 저장소(IndexedDB 'sejul_def')에 그대로 복사 (번호·서명·사진·단계 기록) → d.mig 표시
       · 관리대장이 서버에 올린 것이 확인되면 (DEF_<id>_ 올림 기록 또는 서버에서 받은 표시) 계획정비에서 지움 (삭제 표시 delDef → 다른 기기도 지움)
       · 정비 작업 '이상'으로 생긴 결함도 같은 길로 관리대장에 등록됨
       · 장비 목록(이름·SFI·중요장비)을 관리대장 등록 서식용으로 넣어 줌 */
    const DEFDB = (() => { let p = null; const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('sejul_def', 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('d')) d.createObjectStore('d', { keyPath: 'id' }); if (!d.objectStoreNames.contains('eq')) d.createObjectStore('eq', { keyPath: 'ship' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
      const tx = async (st, m, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(st, m), s = t.objectStore(st); let out; const q = fn(s); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
      return { get: (st, k) => tx(st, 'readonly', s => s.get(k)), put: (st, v) => tx(st, 'readwrite', s => s.put(v)) }; })();
    let defBusy = false;
    const defTick = async () => { if (defBusy || typeof DFS !== 'function') return; defBusy = true; try { const ships = MODE === 'admin' ? (OFFICE.ships || {}) : (SHIP && SHIP.ship ? { [SHIP.ship.name]: SHIP } : {}); let ch = 0, nd = 0;
        const pushed = (() => { try { return Object.keys(JSON.parse(localStorage.getItem('sejul_cloud_def_pushed') || '{}')); } catch (e) { return []; } })(), onSrv = id => pushed.some(k => k.indexOf('DEF_' + id + '_') === 0);
        for (const [n, db] of Object.entries(ships)) { if (!db) continue;
          try { const L = (typeof eqList === 'function' ? eqList(db) : []).map(e => ({ id: e.id, name: e.name || '', sfi: e.sfi || '', cri: !!e.cri })), js = JSON.stringify(L), hk = 'sejul_def_eqh_' + n, hv = js.length + ':' + L.length + ':' + (() => { let h = 0; for (let i = 0; i < js.length; i++) h = (h * 31 + js.charCodeAt(i)) | 0; return h; })();   /* v97.16: 내용 전체 비교 */
            if (L.length && localStorage.getItem(hk) !== hv) { await DEFDB.put('eq', { ship: n, list: L, at: Date.now() }); localStorage.setItem(hk, hv); } } catch (e) { }
          const A = DFS(db); for (const d of A.slice()) { if (!d || !d.id) continue; const x = await DEFDB.get('d', d.id);
            if (!x) { const c = JSON.parse(JSON.stringify(d)); delete c.mig; c.ship = n; c.from = 'pms'; c.ct = c.ct || Date.parse(String((((c.steps || [])[0]) || {}).at || '').replace(' ', 'T')) || Date.parse(c.found || '') || Date.now();
              try { c.eqN = typeof eqName === 'function' ? (eqName(db, d.eq) || '') : ''; } catch (e) { } c.upd = Math.max(c.upd || 0, 1); await DEFDB.put('d', c); nd++;
              const ids = [...(d.fph || []), ...(d.rph || [])]; if (ids.length) { let P = []; try { P = JSON.parse(localStorage.getItem('sejul_def_phpend') || '[]'); } catch (e) { } localStorage.setItem('sejul_def_phpend', JSON.stringify([...new Set([...P, ...ids])])); } }
            if (BG) continue;
            if (!d.mig) { d.mig = 1; ch++; }
            if ((x && x._rx) || onSrv(d.id)) { const i = A.indexOf(d); if (i >= 0) A.splice(i, 1); (db.delDef || (db.delDef = {}))[d.id] = Math.max(Date.now(), (d.upd || 0) + 1); ch++; } } }
        if (nd) { localStorage.setItem('sejul_cloud_def_dirty', String(Date.now())); localStorage.setItem('sejul_def_mig_at', String(Date.now())); }
        if (ch && typeof persist === 'function') persist(); } catch (e) { console.warn('defTick', e); } defBusy = false; };
    setTimeout(defTick, 3500); setInterval(defTick, 60e3);
    { const wrapN = (n = 0) => { if (typeof newDefect === 'function' && !newDefect.sjmig) { const n0 = newDefect; newDefect = function () { const r = n0.apply(this, arguments); setTimeout(defTick, 1500); return r; }; newDefect.sjmig = 1; return; } if (n < 60) setTimeout(() => wrapN(n + 1), 500); }; wrapN(); }
    /* v94.15: 결함은 관리대장에서만 — 계획정비 화면에는 결함 메뉴·목록·등록이 없고, 결함을 누르면 관리대장으로 가서 열림
       (계획정비 점검의 '이상'은 지금처럼 결함으로 자동 등록되어 관리대장에 올라감) */
    if (!C.embed) {
      const shipQ = () => { try { const db = cur(); return db && db.ship && db.ship.name ? '&ship=' + encodeURIComponent(db.ship.name) : ''; } catch (e) { return ''; } };
      const toReg = q => { location.href = 'reg.html?t=def' + (q || '') + shipQ(); };
      document.head.insertAdjacentHTML('beforeend', '<style>html body nav button[data-go="defects"],html body #top .sj-nav > button[data-go="defects"],html body header.top #nav > button[data-go="defects"],html body .sjtb-more .sjtb-mm > button[data-go="defects"]{display:none!important}</style>');
      const wrapDef = (n = 0) => { try { if (typeof go === 'function' && typeof openDefect === 'function' && typeof defForm === 'function' && typeof render === 'function') {
            if (go.sjreg) return; const g0 = go; go = function (r) { if (r === 'defects') return toReg(); return g0.apply(this, arguments); }; go.sjreg = 1;
            let autoAt = 0; if (typeof newDefect === 'function') { const n0 = newDefect; newDefect = function () { autoAt = Date.now(); return n0.apply(this, arguments); }; }
            openDefect = function (id) { if (Date.now() - autoAt < 3000) { try { const db = cur(), d = db && DFS(db).find(x => x.id === id); toast(T(`결함 ${d ? d.no : ''} — 관리대장에 등록했습니다`, `Defect ${d ? d.no : ''} added to the register`)); } catch (e) { } return; } toReg('&open=' + encodeURIComponent(id)); };
            defForm = function () { toReg('&new=1'); };
            const r0 = render; render = function () { if (route() === 'defects') { history.replaceState(null, '', location.pathname + location.search + '#/home'); return toReg(); } return r0.apply(this, arguments); };
            if (route() === 'defects') render(); return; } } catch (e) { console.warn('defreg', e); } if (n < 60) setTimeout(() => wrapDef(n + 1), 500); }; wrapDef();
    }
    if (C.embed) { const rn = () => document.querySelectorAll('[data-dfsback]').forEach(b => { if (!b.dataset.sjrn) { b.dataset.sjrn = 1; b.textContent = T('← 관리대장', '← Register'); } }); new MutationObserver(rn).observe(document.documentElement, { childList: true, subtree: true }); }
    /* 관리대장 안에서 열린 결함 화면: '← 목록'은 관리대장으로 */
    document.addEventListener('click', e => { if (!C.embed) return; const b = e.target.closest && e.target.closest('[data-dfsback]'); if (!b) return; e.preventDefault(); e.stopPropagation(); try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (x) { } }, true);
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
    FNOK_ADD.sjRegDefNew = 1; FNOK_ADD.sjRegDefSimple = 1;
  })();
  /* 재고·구매 / 증서·검사 (휴대폰): 위에 '‹ 정비' 단추 */
  try { if (U.phone && U.phone() && !BG && TOOL === 'pms' && SUB !== 'pms') addEventListener('load', () => { const b = document.createElement('a'); b.className = 'sjpp-back'; b.href = 'pms.html'; b.innerHTML = U.ic('M15 18l-6-6 6-6', 16) + '<span>' + T('정비 홈', 'PMS home') + '</span>'; document.body.appendChild(b); }); } catch (e) { }
  if (document.readyState === 'complete') setTimeout(boot, 50); else addEventListener('load', () => setTimeout(boot, 50));
})();
