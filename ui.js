/* ===== SEJUL 공통 화면 틀 — 왼쪽 메뉴(레일) · 색 · 요약 자료 =====
   앱 홈(index.html)과 도구 페이지(shell.js)가 같은 메뉴를 그림. 도구를 옮겨도 위치가 같음. */
(function () {
  const C = window.SJAPP = window.SJAPP || {}, U = window.SJUI = {};
  /* 화면 들어올 때 한 번만 부드럽게 나타나게 (자료 새로 고침으로 다시 그릴 때는 움직이지 않음) */
  { const de = document.documentElement, on = () => { de.classList.add('sj-anim'); clearTimeout(de._sja); de._sja = setTimeout(() => de.classList.remove('sj-anim'), 900); }; on(); addEventListener('hashchange', on); addEventListener('popstate', on); }
  const EN = () => (C.get && C.get('lang') || 'ko') === 'en'; U.T = (k, e) => EN() ? (e || k) : k;
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  U.VES = ['KTS GOLD', 'KTS SILVER', 'KTS RED', 'KTS WHITE', 'KTS GREEN', 'KTS BLUE', 'SKY ROYAL', 'SUNNY QUEEN'];
  /* 기기 종류: 처음 설정에서 정함 (선박 / 사무실). 서버 등록 정보가 있으면 그것을 따름 */
  U.me = () => window.SJCLOUD && SJCLOUD.me ? SJCLOUD.me() : null;
  U.role = () => { const m = U.me(); if (m && m.role && m.status !== 'none') return m.role; return C.get('role') || ''; };
  /* 기기 종류: PC · 태블릿 · 휴대폰 (노트북은 PC로 합침 — 예전 '노트북' 기기는 PC로 보이고, 앱을 열면 PC로 바뀜) */
  U.KINDS = [['pc', '🖥', 'PC', 'PC / laptop'], ['tablet', '📟', '태블릿', 'Tablet'], ['phone', '📱', '휴대폰', 'Phone']];
  /* 사무실 기기 소속 팀 — 감독 방선 보고서에서 자기 팀 파트만 보임 (S 안품 · T 공무 · M 해무 · ALL 전체) */
  U.TEAMS = [['SQOT', '안품', 'Safety & Quality', 'S'], ['TST', '공무', 'Technical', 'T'], ['MAT', '해무', 'Marine', 'M'], ['ALL', '전체 (DPA·관리자)', 'All (DPA / management)', '']];
  U.team = () => C.get('team') || '';
  /* 사무실 계정 권한 (일반 user · DPA · 관리자 admin) — 로그인 계정 기준 */
  U.perm = () => { const m = U.me(); return m && m.status === 'approved' && m.user ? (m.user.perm || 'user') : ''; };
  U.can = what => { const p = U.perm(); return what === 'admin' ? p === 'admin' : what === 'dpa' ? (p === 'dpa' || p === 'admin') : !!p; };
  /* 권한이 필요한 버튼 막기 (사무실 계정만) — 위험성 DPA 결정·작업 연기 결정 = DPA·관리자 / 표준 위험성 DB·장비 마스터 = 관리자 */
  const NEED = { dpa: ['dpaApprove', 'dpaDec', 'dpaCondApply', 'dpaCondOpen', 'dqDec', 'approve', 'unapprove', 'mocUnApv', 'dpaReenter', 'opsReply'],
    admin: ['stdEdit', 'stdNew', 'stdMode', 'impDo', 'impFormDo', 'impDel', 'eqAdd', 'eqAddAt', 'eqEdit', 'eqJobAdd', 'importMaster', 'pubMaster', 'saveVesselMaster', 'reapplyBuiltin', 'mxImport', 'importCompany'] };
  document.addEventListener('click', e => { if (U.role() !== 'office') return; const b = e.target.closest && e.target.closest('[data-a],[data-act]'); if (!b) return; const a = b.dataset.a || b.dataset.act;
    const need = NEED.dpa.includes(a) ? 'dpa' : NEED.admin.includes(a) ? 'admin' : ''; if (!need || U.can(need)) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); try { U.toast(need === 'dpa' ? U.T('🔒 DPA·관리자만 할 수 있습니다', '🔒 DPA or administrator only') : U.T('🔒 관리자만 할 수 있습니다', '🔒 Administrator only'), 3000); } catch (x) { } }, true);
  setTimeout(() => { try { if (C.get && C.get('kind') === 'laptop') { C.set('kind', 'pc'); const CL = window.SJCLOUD, m = CL && CL.me && CL.me();
    if (m && m.role === 'ship' && m.status && m.status !== 'none' && navigator.onLine) CL.rpc('sj_device_name', { p_pc: C.get('pcname'), p_kind: 'pc' }).catch(() => { }); } } catch (e) { } }, 3000);
  U.kindGuess = () => { const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1; if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch) || (/Android/.test(ua) && !/Mobile/.test(ua))) return 'tablet'; if (/iPhone|Android.*Mobile|Mobile/.test(ua)) return 'phone'; return 'pc'; };
  U.kindLabel = k => { const x = U.KINDS.find(y => y[0] === (k === 'laptop' ? 'pc' : k)); return x ? x[1] + ' ' + U.T(x[2], x[3]) : '—'; };
  U.officeOK = () => { const m = U.me(); return !!(m && m.role === 'office' && m.status === 'approved'); };
  U.code = id => { const h = String(id || '').replace(/-/g, '').toUpperCase(); return h ? h.slice(0, 4) + '-' + h.slice(4, 8) : '—'; };
  U.sum = k => { let r = null; try { r = JSON.parse(localStorage.getItem('sejul_sum_' + k) || 'null'); } catch (e) { return null; }
    /* v95: 결함은 관리대장(def)이 직접 관리 — 계획정비 요약의 결함 숫자·차례를 관리대장 요약으로 바꿔 씀 */
    if (k === 'pms' && r && r.ships) { try { const g = JSON.parse(localStorage.getItem('sejul_sum_reg') || 'null'); if (g && g.ships) Object.entries(r.ships).forEach(([v, s]) => { if (!s) return; const x = g.ships[v] || {}; s.def = x.def || 0; s.defA = x.defA || 0; s.O = (s.O || []).filter(i => i[0] !== 'def').concat(x.O || []); s.S = (s.S || []).filter(i => i[0] !== 'def').concat(x.S || []); s.D = x.D || []; s.DFE = x.DFE || []; }); } catch (e) { } try { const ga = JSON.parse(localStorage.getItem('sejul_sum_acc') || 'null'); if (ga && ga.ships) Object.entries(r.ships).forEach(([v, s]) => { if (!s) return; const x = ga.ships[v] || {}; s.O = (s.O || []).filter(i => i[0] !== 'acc').concat(x.O || []); s.S = (s.S || []).filter(i => i[0] !== 'acc').concat(x.S || []); }); } catch (e) { } }
    return r; };
  U.ago = t => { if (!t) return '—'; const m = (Date.now() - new Date(t)) / 60e3; return m < 2 ? U.T('방금', 'just now') : m < 60 ? Math.round(m) + U.T('분 전', ' min ago') : m < 1440 ? Math.round(m / 60) + U.T('시간 전', ' h ago') : Math.round(m / 1440) + U.T('일 전', ' d ago'); };
  const P = {
    home: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M10 21v-6h4v6',
    pms: 'M14.7 6.3a4 4 0 0 0 5.2 5.2l-8.6 8.6a2.1 2.1 0 0 1-3-3l8.6-8.6M14.7 6.3 17 4l3 3-2.3 2.3',
    rsk: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM12 8v4M12 16h.01',
    dev: 'M4 5h16v11H4zM8 20h8M12 16v4',
    stw: 'M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10',
    sms: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5',
    set: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    ship: 'M3 17l1.5 3h15L21 17M5 17V11h14v6M9 11V6h6v5M12 3v3',
    bld: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1'
  };
  /* v102.28: 버튼 앞 그림 글자(이모지) → 선 아이콘 (화면이 덜 어수선하게 · 모든 도구 같은 모양) */
  U.EMI = { '📂': 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', '📄': 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6', '✍': 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z', '✅': 'M20 6 9 17l-5-5', '📘': 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V21h16', '📷': 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', '🖼': 'M3 5h18v14H3zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 15l-5-5L5 19', '✏': 'M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z', '🖨': 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z', '🕘': 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2', '💾': 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8', '📥': 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3', '📤': 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12', '📣': 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13', '📋': 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2', '🔧': 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z', '🛡': 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', '📝': 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4zM4 4h7', '📌': 'M12 17v5M9 10.8V4h6v6.8l2 3.2H7z', '🛠': 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z', '🚨': 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', '🗂': 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', '📒': 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5V21h16' };
  U.iconize = root => { try { const re = /^\s*(📂|📄|✍|✅|📘|📷|🖼|✏|🖨|🕘|💾|📥|📤|📣|📋|🔧|🛡|📝|📌|🛠|🚨|🗂|📒)️?\s*/u; (root || document).querySelectorAll(['button', 'a.btn', '.seg a', '.tabs a', 'h2', 'h3', '.nch', 'header .tt b', '.hd .tt b', '.sjt-id', '.mc', '.tag', 'a.ph-ti .t'].map(x => x + ':not([data-icz])').join(',')).forEach(b => { b.dataset.icz = '1'; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const m = re.exec(n.textContent); if (m) { const sp = document.createElement('span'); sp.className = 'sj-ici'; sp.innerHTML = U.ic(U.EMI[m[1]], 15); n.textContent = n.textContent.slice(m[0].length); n.parentNode.insertBefore(sp, n); } break; } }); } catch (e) { } };
  { let t0 = 0; const run = () => { clearTimeout(t0); t0 = setTimeout(() => U.iconize(document), 30); }; const go = () => { run(); try { new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); } catch (e) { } }; if (document.body) go(); else addEventListener('DOMContentLoaded', go); }
  U.ic = (k, s) => `<svg width="${s || 19}" height="${s || 19}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k] || k}"/></svg>`;
  const FB = /\/tools\//.test(location.pathname) ? '../' : '';   /* 글꼴 파일 위치 (앱 홈 / 도구) */
  /* 화면 밝기: 밝게(기본) · 어둡게(야간 당직) · 기기 설정 따라 — 켜자마자 적용 */
  U.theme = t => { if (t != null) C.set('theme', t); t = C.get('theme') || 'light'; const sys = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches; const m = t === 'night' ? 'night' : (t === 'dark' || (t === 'auto' && sys)) ? 'dark' : 'light'; const R = document.documentElement; R.setAttribute('data-sjt', m); R.classList.toggle('sj-dark', m !== 'light'); const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = m === 'night' ? '#000000' : m === 'dark' ? '#0B1427' : '#14244A'; return t; };
  /* 휴대폰 간단 화면: 기기 화면이 작고(짧은 변 600px 미만) 터치인 기기 = 휴대폰. PC 창을 좁혀도·태블릿은 전체 화면.
     설정 '휴대폰에서도 전체 화면' (fullUI=1) 이면 휴대폰도 전체 화면 */
  U.phoneDev = () => { try { if (/[?&]phone=1/.test(location.search)) return true; const s = Math.min(screen.width, screen.height); return s > 0 && s < 600 && matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } };
  U.phone = () => U.phoneDev() && C.get('fullUI') !== '1';
  U.phoneApply = () => { const on = U.phone(); document.documentElement.classList.toggle('sj-phone', on); return on; };
  try { U.phoneApply(); } catch (e) { }
  try { U.theme(); if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => U.theme()); addEventListener('storage', e => { if (/theme/.test(e.key || '')) U.theme(); }); } catch (e) { }
  U.css = `html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
/* ===== SEJUL 디자인 기준값 (Design tokens) — 계획정비·위험성 관리·앱 홈 공통 =====
   밝게(기본) / 어둡게(data-sjt=dark) / 선교 야간(data-sjt=night, 붉은 빛) — 출력물은 항상 밝게.
   도구 원본의 색은 tokenize.py 로 var(--sj-…) 로 바뀌어 있음. 새 색을 직접 쓰지 말 것 (빌드 검사가 경고). */
:root{
 --sj-bg:#F3F5F9;--sj-sf:#FFFFFF;--sj-sf2:#F7F9FC;--sj-sf3:#EEF1F6;--sj-bd:#E1E6EE;--sj-bd2:#C9D1DD;--sj-bd3:#9AA4B2;
 --sj-tx:#1A2233;--sj-tx2:#4A5568;--sj-tx3:#6B7588;--sj-on:#FFFFFF;--sj-on2:#DCE6F5;--sj-inv:#2A3242;--sj-gry:#8A94A6;--sj-navy:#14244A;--sj-navy2:#22396B;
 --sj-red-fg:#C62828;--sj-red:#D93636;--sj-red-bg:#FDECEC;--sj-red-bd:#F4B8B8;
 --sj-org-fg:#B85C00;--sj-org:#E07A1F;--sj-org-bg:#FFF0E0;--sj-org-bd:#F6C99A;
 --sj-amb-fg:#8A6400;--sj-amb:#E0A100;--sj-amb-bg:#FFF6D6;--sj-amb-bd:#EED68A;
 --sj-grn-fg:#1E7A45;--sj-grn:#2FA36B;--sj-grn-bg:#E6F5EC;--sj-grn-bd:#A9DCC0;
 --sj-blu-fg:#1D5FAE;--sj-blu:#1F64B8;--sj-blu-bg:#E8F0FB;--sj-blu-bd:#B5CDEE;
 --sj-pur-fg:#6A3FB5;--sj-pur:#7C4DDB;--sj-pur-bg:#F1ECFB;--sj-pur-bd:#CDBDF0;
 --sj-brand:#0B5FB3;--sj-brand2:#1BA6EA;--sj-focus:#2F6FD6;
 --sj-sh1:0 1px 2px rgba(16,24,40,.05),0 1px 3px rgba(16,24,40,.06);--sj-sh2:0 4px 14px rgba(16,24,40,.08),0 1px 3px rgba(16,24,40,.06);--sj-sh3:0 18px 50px rgba(16,24,40,.22);
 --sj-r1:6px;--sj-r2:8px;--sj-r3:12px;--sj-r4:16px;
 --sj-f1:11px;--sj-f2:12px;--sj-f3:13px;--sj-f4:14px;--sj-f5:16px;--sj-f6:18px;--sj-f7:22px;--sj-f8:26px;
 --sj-g1:4px;--sj-g2:8px;--sj-g3:12px;--sj-g4:16px;--sj-g5:20px;--sj-g6:28px;
 --sj-scrim:rgba(15,23,42,.5);--sj-img:none;color-scheme:light;
 /* 도구 원본 변수 → 기준값 (계획정비) */
 --bg:var(--sj-bg);--panel:var(--sj-sf);--ink:var(--sj-tx);--sub:var(--sj-tx2);--mute:var(--sj-tx3);--line:var(--sj-bd);--line2:var(--sj-sf3);
 --pri:var(--sj-blu);--pri-d:var(--sj-navy2);--pri-l:var(--sj-blu-bg);
 --red:var(--sj-red-fg);--red-l:var(--sj-red-bg);--org:var(--sj-org-fg);--org-l:var(--sj-org-bg);--yel:var(--sj-amb-fg);--yel-l:var(--sj-amb-bg);
 --grn:var(--sj-grn-fg);--grn-l:var(--sj-grn-bg);--gry:var(--sj-tx3);--gry-l:var(--sj-sf3);--pur:var(--sj-pur-fg);--pur-l:var(--sj-pur-bg);
 --shadow:var(--sj-sh1);
 /* (위험성 관리) */
 --navy:var(--sj-navy);--navy2:var(--sj-navy2);--pale:var(--sj-blu-bg);--card:var(--sj-sf);
 --gL:var(--sj-grn-fg);--gLb:var(--sj-grn-bg);--gM:var(--sj-amb-fg);--gMb:var(--sj-amb-bg);--gH:var(--sj-org-fg);--gHb:var(--sj-org-bg);--gX:var(--sj-red-fg);--gXb:var(--sj-red-bg);
 --en:var(--sj-blu-fg);--ok:var(--sj-grn-fg);--warn:var(--sj-amb-fg);--err:var(--sj-red-fg);
}
html[data-sjt=dark]{
 --sj-bg:#0E131D;--sj-sf:#161C28;--sj-sf2:#1B2230;--sj-sf3:#222A3A;--sj-bd:#2B3446;--sj-bd2:#3A4458;--sj-bd3:#5A657A;
 --sj-tx:#E6EAF2;--sj-tx2:#B7C0CF;--sj-tx3:#8B96A9;--sj-on:#FFFFFF;--sj-on2:#C9D5EA;--sj-inv:#3A4458;--sj-gry:#6B7588;--sj-navy:#0B1427;--sj-navy2:#1E3260;
 --sj-red-fg:#FF8080;--sj-red:#E5484D;--sj-red-bg:#3B1A1E;--sj-red-bd:#6E2B31;
 --sj-org-fg:#FFA761;--sj-org:#D9701A;--sj-org-bg:#3A2614;--sj-org-bd:#6B4423;
 --sj-amb-fg:#F5C451;--sj-amb:#C99400;--sj-amb-bg:#352B10;--sj-amb-bd:#66551E;
 --sj-grn-fg:#63D69A;--sj-grn:#279160;--sj-grn-bg:#12301F;--sj-grn-bd:#23573A;
 --sj-blu-fg:#86B9F7;--sj-blu:#2F74D0;--sj-blu-bg:#15273F;--sj-blu-bd:#284A73;
 --sj-pur-fg:#BBA2F7;--sj-pur:#7C4DDB;--sj-pur-bg:#261D3D;--sj-pur-bd:#46367A;
 --sj-brand:#4C9BEA;--sj-focus:#6AA8F2;
 --sj-sh1:0 1px 2px rgba(0,0,0,.4);--sj-sh2:0 4px 14px rgba(0,0,0,.45);--sj-sh3:0 18px 50px rgba(0,0,0,.6);--sj-scrim:rgba(0,0,0,.62);color-scheme:dark;
}
html[data-sjt=night]{
 --sj-bg:#000000;--sj-sf:#0A0202;--sj-sf2:#0F0303;--sj-sf3:#160505;--sj-bd:#2A0808;--sj-bd2:#3D0D0D;--sj-bd3:#5C1515;
 --sj-tx:#E04848;--sj-tx2:#BA3A3A;--sj-tx3:#9E3232;--sj-on:#FF9090;--sj-on2:#C04040;--sj-inv:#2A0808;--sj-gry:#6A1C1C;--sj-navy:#080101;--sj-navy2:#1C0505;
 --sj-red-fg:#FF5050;--sj-red:#9E1C1C;--sj-red-bg:#260606;--sj-red-bd:#5A1010;
 --sj-org-fg:#E8633A;--sj-org:#80240F;--sj-org-bg:#210704;--sj-org-bd:#4D150A;
 --sj-amb-fg:#E07A3C;--sj-amb:#7A2A10;--sj-amb-bg:#1F0804;--sj-amb-bd:#4A180A;
 --sj-grn-fg:#C04040;--sj-grn:#5A1414;--sj-grn-bg:#160404;--sj-grn-bd:#3A0C0C;
 --sj-blu-fg:#D05050;--sj-blu:#6A1616;--sj-blu-bg:#180404;--sj-blu-bd:#3F0E0E;
 --sj-pur-fg:#C84868;--sj-pur:#5E1428;--sj-pur-bg:#1A0408;--sj-pur-bd:#420C1A;
 --sj-brand:#C03030;--sj-brand2:#E04848;--sj-focus:#FF5050;
 --sj-sh1:none;--sj-sh2:none;--sj-sh3:0 0 0 1px #3D0D0D;--sj-scrim:rgba(0,0,0,.75);color-scheme:dark;
}
html[data-sjt=night] :is(img,video,canvas,svg image){filter:brightness(.55) sepia(1) hue-rotate(-45deg) saturate(2.5)}
html[data-sjt=dark] :is(img:not([src$=".svg"]),video){filter:brightness(.9)}
/* 서명·도면 그림은 흰 바탕 유지 (읽기 쉽게) */
html:is([data-sjt=dark],[data-sjt=night]) :is(canvas.esig,.esig canvas,.sig canvas,canvas[data-sig]){background:#fff}
@media print{html[data-sjt]{
 --sj-bg:#FFFFFF;--sj-sf:#FFFFFF;--sj-sf2:#F7F9FC;--sj-sf3:#EEF1F6;--sj-bd:#C9D1DD;--sj-bd2:#9AA4B2;--sj-bd3:#6B7588;--sj-tx:#000000;--sj-tx2:#333B48;--sj-tx3:#555F70;--sj-on:#FFFFFF;--sj-on2:#DCE6F5;--sj-inv:#2A3242;--sj-gry:#8A94A6;--sj-navy:#14244A;--sj-navy2:#22396B;
 --sj-red-fg:#C62828;--sj-red:#D93636;--sj-red-bg:#FDECEC;--sj-red-bd:#F4B8B8;--sj-org-fg:#B85C00;--sj-org:#E07A1F;--sj-org-bg:#FFF0E0;--sj-org-bd:#F6C99A;--sj-amb-fg:#8A6400;--sj-amb:#E0A100;--sj-amb-bg:#FFF6D6;--sj-amb-bd:#EED68A;
 --sj-grn-fg:#1E7A45;--sj-grn:#2FA36B;--sj-grn-bg:#E6F5EC;--sj-grn-bd:#A9DCC0;--sj-blu-fg:#1D5FAE;--sj-blu:#1F64B8;--sj-blu-bg:#E8F0FB;--sj-blu-bd:#B5CDEE;--sj-pur-fg:#6A3FB5;--sj-pur:#7C4DDB;--sj-pur-bg:#F1ECFB;--sj-pur-bd:#CDBDF0;color-scheme:light}
 html[data-sjt] :is(img,video,canvas){filter:none!important}}

/* ===== 기본 ===== */
html,body{background:var(--sj-bg);color:var(--sj-tx)}
::selection{background:var(--sj-blu-bd)}
a{color:var(--sj-blu-fg)}
hr{border:0;border-top:1px solid var(--sj-bd)}
:focus-visible{outline:2px solid var(--sj-focus)!important;outline-offset:2px}

/* ===== 공통 부품: 버튼 ===== (계획정비 .btn.pri/.grn/.danger/.red · 위험성 관리 .btn.p/.g/.r/.rr) */
html .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:0 14px;border:1px solid var(--sj-bd2);border-radius:var(--sj-r2);background:var(--sj-sf);color:var(--sj-tx);font-size:var(--sj-f4);font-weight:600;line-height:1.2;cursor:pointer;white-space:nowrap;box-shadow:var(--sj-sh1);transition:background .15s,border-color .15s,box-shadow .15s,transform .08s}
html .btn:hover{background:var(--sj-sf2);border-color:var(--sj-bd3)}
html .btn:active{transform:translateY(1px);box-shadow:none}
html .btn:disabled,html .btn[disabled]{opacity:.45;cursor:not-allowed;transform:none}
html .btn :is(.en){color:inherit;opacity:.75}
html :is(.btn.pri,.btn.p){background:var(--sj-blu);border-color:var(--sj-blu);color:var(--sj-on)}
html :is(.btn.pri,.btn.p):hover{background:var(--sj-navy2);border-color:var(--sj-navy2)}
html :is(.btn.grn,.btn.g){background:var(--sj-grn);border-color:var(--sj-grn);color:var(--sj-on)}
html :is(.btn.grn,.btn.g):hover{filter:brightness(.93)}
html :is(.btn.red,.btn.rr){background:var(--sj-red);border-color:var(--sj-red);color:var(--sj-on)}
html :is(.btn.danger,.btn.r,.btn.del){background:var(--sj-sf);border-color:var(--sj-red-bd);color:var(--sj-red-fg)}
html :is(.btn.danger,.btn.r,.btn.del):hover{background:var(--sj-red-bg);border-color:var(--sj-red)}
html .btn.ghost{background:transparent;border-color:transparent;box-shadow:none;color:var(--sj-tx2)}
html .btn.ghost:hover{background:var(--sj-sf3)}
html .btn.sm{min-height:32px;padding:0 10px;font-size:var(--sj-f3);border-radius:var(--sj-r1)}
html .btn.xs{min-height:26px;padding:0 8px;font-size:var(--sj-f2);border-radius:var(--sj-r1);box-shadow:none}
html .btn.big{min-height:48px;padding:0 20px;font-size:var(--sj-f5);border-radius:var(--sj-r3)}
html .btn.blocked{background:var(--sj-org-bg);border-color:var(--sj-org);color:var(--sj-org-fg)}
html .btn.allyes{background:var(--sj-grn-bg);border-color:var(--sj-grn-bd);color:var(--sj-grn-fg)}

/* ===== 입력칸 ===== */
html :is(input[type=text],input[type=number],input[type=date],input[type=month],input[type=time],input[type=datetime-local],input[type=password],input[type=search],input[type=email],input[type=tel],input:not([type]),select,textarea){border:1px solid var(--sj-bd2);border-radius:var(--sj-r2);background:var(--sj-sf);color:var(--sj-tx);font-size:var(--sj-f4);padding:8px 10px;min-height:40px;transition:border-color .15s,box-shadow .15s}
html textarea{min-height:72px;line-height:1.5}
html :is(input,select,textarea):hover:not(:disabled):not(:focus){border-color:var(--sj-bd3)}
html :is(input,select,textarea):focus{outline:none!important;border-color:var(--sj-focus);box-shadow:0 0 0 3px color-mix(in srgb,var(--sj-focus) 22%,transparent)}
html :is(input,select,textarea):disabled{background:var(--sj-sf3);color:var(--sj-tx3)}
html ::placeholder{color:var(--sj-tx3);opacity:1}
html input:is([type=checkbox],[type=radio]){accent-color:var(--sj-blu);width:18px;height:18px;min-height:0}
html label{color:inherit}

/* ===== 칩·뱃지 ===== */
html .chip{display:inline-flex;align-items:center;gap:4px;min-height:34px;padding:0 13px;border:1px solid var(--sj-bd2);border-radius:999px;background:var(--sj-sf);color:var(--sj-tx2);font-size:var(--sj-f3);font-weight:500;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s,color .15s}
html .chip:hover{border-color:var(--sj-bd3);color:var(--sj-tx)}
html .chip.on{background:var(--sj-navy2);border-color:var(--sj-navy2);color:var(--sj-on);font-weight:600}
html .chip.on :is(.en,.sub){color:inherit;opacity:.8}
html .badge{display:inline-flex;align-items:center;gap:3px;border-radius:var(--sj-r1);padding:2px 7px;font-size:var(--sj-f2);font-weight:700;line-height:1.35;white-space:nowrap}

/* ===== 카드·표 ===== */
html .card{background:var(--sj-sf);border:1px solid var(--sj-bd);border-radius:var(--sj-r3);box-shadow:var(--sj-sh1)}
html .tw{background:var(--sj-sf);border:1px solid var(--sj-bd);border-radius:var(--sj-r3);box-shadow:var(--sj-sh1)}
html :is(table.g,table.t){border-collapse:separate;border-spacing:0;width:100%;background:var(--sj-sf);font-size:var(--sj-f4)}
html :is(table.g,table.t) th{background:var(--sj-sf2);color:var(--sj-tx2);font-size:var(--sj-f3);font-weight:700;text-align:left;padding:10px 12px;border-bottom:1px solid var(--sj-bd);white-space:nowrap}
html :is(table.g,table.t) th :is(.en){color:var(--sj-tx3)}
html :is(table.g,table.t) td{padding:10px 12px;border-bottom:1px solid var(--sj-sf3);vertical-align:top;color:var(--sj-tx)}
html :is(table.g,table.t) tr:last-child td{border-bottom:0}
html :is(table.g tr.r,table.t tr.click):hover td{background:var(--sj-blu-bg)}
html table.g tr.sel td{background:var(--sj-blu-bg)}
html table.t{border:1px solid var(--sj-bd);border-radius:var(--sj-r2);overflow:hidden}

/* ===== 창(모달) ===== */
html .modal-bg{background:var(--sj-scrim);backdrop-filter:blur(2px)}
html .modal{background:var(--sj-sf);color:var(--sj-tx);border:1px solid var(--sj-bd);border-radius:var(--sj-r4);box-shadow:var(--sj-sh3);animation:sjdsPop .18s ease-out}
html .modal .mh{padding:16px 20px;border-bottom:1px solid var(--sj-bd);font-size:var(--sj-f6);font-weight:700;color:var(--sj-tx)}
html .modal .mh h3{font-size:var(--sj-f6)}
html .modal .mb{padding:18px 20px}
html .modal .mf{padding:12px 20px;border-top:1px solid var(--sj-bd);background:var(--sj-sf2);border-radius:0 0 var(--sj-r4) var(--sj-r4)}
@keyframes sjdsPop{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}

/* ===== 제목·글자 단계 ===== */
html h1{font-size:var(--sj-f8);font-weight:800;letter-spacing:-.3px;color:var(--sj-tx)}
html h2{font-size:var(--sj-f6);font-weight:700;color:var(--sj-tx)}
html h3{font-size:var(--sj-f5);font-weight:700}
html :is(.hsub,.sub){color:var(--sj-tx2)}

/* ===== 불러오는 중 뼈대 화면 ===== */
.sj-skel{display:grid;gap:14px;padding:4px 0}
.sj-skel i{display:block;height:16px;border-radius:8px;background:linear-gradient(90deg,var(--sj-sf3) 0,var(--sj-bd) 40%,var(--sj-sf3) 80%) 0 0/200% 100%;animation:sjSk 1.2s linear infinite}
.sj-skel i.h{height:26px;width:40%}.sj-skel i.c{height:92px;border-radius:12px}.sj-skel i.s{width:70%}
@keyframes sjSk{to{background-position:-200% 0}}

/* ===== 저장 반응 ===== */
.sj-saved{position:fixed;right:18px;bottom:18px;z-index:9990;display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;background:var(--sj-inv);color:var(--sj-on);font-size:var(--sj-f3);font-weight:600;box-shadow:var(--sj-sh2);opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s;pointer-events:none}
.sj-saved.on{opacity:1;transform:none}
.sj-saved b{width:18px;height:18px;border-radius:50%;background:var(--sj-grn);display:inline-flex;align-items:center;justify-content:center}
@media (max-width:760px){.sj-saved{bottom:76px;right:50%;transform:translate(50%,8px)}.sj-saved.on{transform:translate(50%,0)}}

@media (prefers-reduced-motion:reduce){html *{animation:none!important;transition:none!important}}

/* 제목줄 동작 칸에 옮겨진 원본 단추 (class 없는 button) → 공통 단추 모양 */
html .sjx-act>button:not(.btn):not([class^=sj]){display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border:1px solid var(--sj-bd2);border-radius:var(--sj-r2);background:var(--sj-sf);color:var(--sj-tx);font-size:var(--sj-f4);font-weight:600;cursor:pointer;box-shadow:var(--sj-sh1)}
html .sjx-act>button.pri:not(.btn){background:var(--sj-blu);border-color:var(--sj-blu);color:var(--sj-on)}
html button:not([class]){color:inherit}
html .steps button .k{color:var(--sj-blu-fg)}

/* ===== 출력물 통일: 계획정비(.mr .mrh) · 위험성 관리(.pd .ph) — 같은 글꼴 · 회사 로고 · 머리줄 ===== */
.mr,.pd{font-family:'Pretendard','Malgun Gothic','맑은 고딕',Arial,sans-serif!important}
.mr .mrh,.pd .ph{border-bottom:2.2pt solid var(--sj-brand,#0B5FB3)!important;align-items:flex-end}
.mr .mrh::before,.pd .ph::before{content:'';flex:none;width:30px;height:29px;margin:0 10px 2px 0;align-self:flex-end;background:url(../logo.svg) center/contain no-repeat;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.mr .mrh>:first-child,.pd .ph>:first-child{flex:1;min-width:0}
.mr .mrf,.pd .pf{color:var(--sj-tx3,#6B7588)}

/* ===== 입력 창 간격 통일 (완료 입력 · 결함 STEP · 청구서 등) ===== */
html .modal :is(label.f,div.f){display:block;margin:0 0 14px;font-weight:400}
html .modal :is(label.f,div.f)>span:first-child{display:block;font-size:var(--sj-f3);font-weight:600;color:var(--sj-tx2);margin-bottom:6px}
html .modal .row{gap:12px}html .modal .row>:is(label.f,div.f){flex:1;min-width:0}
html .modal :is(input,select,textarea){font-weight:400}
html .modal .dfrs{gap:8px 18px;flex-wrap:wrap;align-items:center;margin:0 0 14px}html .modal .dfr{font-weight:500;gap:6px;align-items:center}
html .modal h3.dfh{margin:24px 0 14px;padding:10px 14px;border-radius:var(--sj-r2);background:var(--sj-sf2);border-left:4px solid var(--sj-blu);font-size:var(--sj-f5)}html .modal .mb>h3.dfh:first-of-type{margin-top:8px}
html .modal .info{border-radius:var(--sj-r2);padding:10px 14px;line-height:1.55}
html .modal .mf .btn,html .modal .mbtns .btn{min-width:84px}
html.sj-phone :is([data-act=eqAdd],[data-act=eqEdit],[data-act=eqAddAt],[data-act=eqJobAdd],[data-act=jobEdit9],[data-act=sfiEdit],[data-act=sfiAdd],[data-act=sfiDrop],[data-act=defNew],[data-act=defEdit],[data-act=defStep],[data-act=defDel],[data-act=defReopen],[data-act=defNA],[data-act=defXlsx],[data-act=reqNew],[data-act=reqPrt],[data-act=spNew],[data-act=spEdit],[data-act=spImport],[data-act=spXlsx],[data-act=importMaster],[data-act=importCompany],[data-act=impaImport],[data-act=impMaster9],[data-act=impErp9],[data-act=impSfi9],[data-act=prt9],[data-act=prtDef9],[data-act=prtEq9],[data-act=sfiPrint],[data-act=ckPrintMenu],[data-act=ckBlankMenu],[data-act=ckBlank16],[data-act=ckBatch16],[data-act=ckUnitEdit],[data-act=ckErpXlsx],[data-act=ckRec16],[data-act=clsNew],[data-act=clsEdit],[data-act=clsDel],[data-act=clsPrint],[data-act=clsBlank],[data-act=clsCk],[data-act=clsDone],[data-act=calAdd],[data-act=calInfoEdit],[data-act=calKindSet],[data-act=calXlsx],[data-act=calOff],[data-act=eqXlsx],[data-act=invExp],[data-act=invErpXlsx],[data-act=monthlyReport],[data-act=backup],[data-act=obackup],[data-act=orestore],[data-act=wipeAll],[data-act=shipDel],[data-act=shipChange],[data-act=vesSave],[data-act=saveVesselMaster],[data-act=ranks],[data-act=pwSave],[data-act=reapplyBuiltin],[data-act=eqDel9],[data-act=eqReport],[data-act=folder],[data-act=refolder],[data-act=undo],[data-act=redo],[data-act=fsSave],[data-act=fsOff],[data-act=adoptOffice],[data-act=openShipData],[data-act=criToggle],[data-a=newRA],[data-a=newPTW],[data-a=newMoC],[data-a=newRIR],[data-a=startRA],[data-a=copyRA],[data-a=raFromRIR],[data-a=raFromPTW],[data-a=raFromMoC],[data-a=ptwFromRA],[data-a=dpaFromRA],[data-a=addHz],[data-a=addRow],[data-a=delRow],[data-a=delHz],[data-a=mvHz],[data-a=addCtl],[data-a=delCtl],[data-a=libHz],[data-a=addLibHz],[data-a=jsaTog],[data-a=jsaOther],[data-a=jsaOn],[data-a=jsaBulk],[data-a=jsaBatch],[data-a=jsaPick],[data-a=jsaNone],[data-a=jsaAll],[data-a=simWEdit],[data-a=simSet],[data-a=simCell],[data-a=sim2Del],[data-a=simWSave],[data-a=simWDel],[data-a=simReset],[data-a=simRA],[data-a=seMv],[data-a=seSave],[data-a=seReset],[data-a=seRemove],[data-a=seDel],[data-a=seCtlDel],[data-a=seCtlAdd],[data-a=seAdd],[data-a=stdNew],[data-a=stdMode],[data-a=stdExport],[data-a=stdEdit],[data-a=printHome],[data-a=printRAset],[data-a=blankPrint],[data-a=blankWord],[data-a=printReg],[data-a=printRegShip],[data-a=printPtwLog],[data-a=printMoCReg],[data-a=recPrint],[data-a=dqPrint],[data-a=pkgPdf],[data-a=pkgJson],[data-a=pkgEml],[data-a=pkgDoc],[data-a=pkgCopy],[data-a=prtTogP],[data-a=prtTog],[data-a=csv],[data-a=exportData],[data-a=fsPick],[data-a=fsAllow],[data-a=fsSave],[data-a=fsOff],[data-a=fsGo],[data-a=crewApply],[data-a=clearCrew],[data-a=crewToggle],[data-a=impFormDo],[data-a=siteSet],[data-a=pcNameSet],[data-a=pcNameReset],[data-a=pcPreset],[data-a=resetAll],[data-a=del]:not([data-sp]),[data-a=delRecent],[data-a=dqDel],[data-a=listClear],[data-a=regClear],[data-a=issuePTW],[data-a=revokePTW],[data-a=reopenPTW],[data-a=reopenMoC],[data-a=closeMoC],[data-a=unapprove],[data-a=unokHz],[data-a=chgType],[data-a=setType],[data-a=manAddX],[data-a=manAddOk],[data-a=mReg],[data-a=regSK],[data-a=mocUnApv],[data-a=mocRaUnlink]),html.sj-phone :is(.sjx-prt,[data-act=spTx]:not([data-k=use]),input[type=file],label:has(>input[type=file]),.btn:has(>input[type=file])){display:none!important}html.sj-phone .sjs-big{min-height:64px}html.sj-phone .sjs-big .sj-vn{display:flex;flex-direction:column;gap:2px;font-size:16px;font-weight:700}html.sj-phone .sjs-big small{font-size:12.5px;font-weight:500;color:var(--sj-tx3,#6B7588)}.sjs-note{margin:10px 6px 4px;font-size:12.5px;line-height:1.55;color:var(--sj-tx3,#6B7588)}.sjb-n{position:absolute;top:4px;left:calc(50% + 6px);min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--sj-red,#D93636);color:var(--sj-on,#FFFFFF);font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}.sjph-bar{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:8px 12px;border-radius:10px;background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-blu-fg,#1D5FAE);font-size:12.5px;line-height:1.45}.sjph-bar b{font-weight:700}.sjph{position:fixed;inset:0;z-index:960;background:var(--sj-bg,#F3F5F9);display:flex;flex-direction:column}.sjph[hidden]{display:none}.sjph-h{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--sj-sf,#FFFFFF);border-bottom:1px solid var(--sj-bd,#E1E6EE)}.sjph-h b{font-size:17px;flex:1}.sjph-h button{min-width:44px;min-height:44px;border:0;background:none;font-size:20px;color:var(--sj-tx2,#4A5568)}.sjph-s{padding:10px 14px;background:var(--sj-sf,#FFFFFF);border-bottom:1px solid var(--sj-bd,#E1E6EE);display:grid;gap:8px}.sjph-s input{width:100%;box-sizing:border-box;min-height:46px;font-size:16px}.sjph-f{display:flex;gap:6px;overflow-x:auto}.sjph-f button{flex:none;min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--sj-bd2,#C9D1DD);background:var(--sj-sf,#FFFFFF);color:var(--sj-tx2,#4A5568);font-size:13px;font-weight:600}.sjph-f button.on{background:var(--sj-navy2,#22396B);border-color:var(--sj-navy2,#22396B);color:var(--sj-on,#FFFFFF)}.sjph-l{flex:1;overflow-y:auto;padding:8px 10px 90px}.sjph-r{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px;margin:0 0 8px;border:1px solid var(--sj-bd,#E1E6EE);border-radius:12px;background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233);min-height:64px;box-sizing:border-box}.sjph-r .tx{flex:1;min-width:0}.sjph-r .tx b{display:block;font-size:15px;line-height:1.35}.sjph-r .tx small{display:block;margin-top:3px;font-size:12.5px;color:var(--sj-tx3,#6B7588)}.sjph-r .bd{flex:none;font-size:12px;font-weight:700;padding:3px 8px;border-radius:6px}.sjph-r .bd.od{background:var(--sj-red-bg,#FDECEC);color:var(--sj-red-fg,#C62828)}.sjph-r .bd.d7{background:var(--sj-amb-bg,#FFF6D6);color:var(--sj-amb-fg,#8A6400)}.sjph-r .bd.ok{background:var(--sj-grn-bg,#E6F5EC);color:var(--sj-grn-fg,#1E7A45)}.sjph-r .bd.n{background:var(--sj-sf3,#EEF1F6);color:var(--sj-tx2,#4A5568)}.sjph-e{padding:40px 16px;text-align:center;color:var(--sj-tx3,#6B7588);font-size:14px;line-height:1.6}html.sj-phone .modal{max-width:100vw!important;width:100vw!important;max-height:92vh;border-radius:16px 16px 0 0!important;margin:auto 0 0!important}html.sj-phone .modal-bg{align-items:flex-end!important;padding:0!important}html.sj-phone .modal .mf .btn,html.sj-phone .modal .mbtns .btn{min-height:48px;flex:1}.sjph-hl{outline:3px solid var(--sj-amb,#E0A100);outline-offset:3px;border-radius:8px}.sj-toast1{max-width:calc(100vw - 32px);white-space:normal;line-height:1.45;border-radius:14px}html.sj-phone :is(#mback,.modal-bg,.sgpanel-bg,#pv){z-index:1200!important}html.sj-phone #mback{padding:10px 0 0!important;align-items:flex-end!important;left:0!important}html.sj-phone #mback .modal{max-height:calc(100vh - 10px);display:flex;flex-direction:column}html.sj-phone #mback .modal .mb{overflow:auto}.sjb-n[hidden]{display:none!important}html.sj-phone .sjph{z-index:1100}html.sj-phone .sj-toast1{bottom:auto!important;top:64px}
html.sj-phone .sj-toast1{top:auto!important;bottom:84px!important}.sjpp{position:fixed;left:0;right:0;top:54px;bottom:0;z-index:940;background:var(--sj-bg,#F3F5F9);overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:'Pretendard','Noto Sans KR',system-ui,sans-serif;color:var(--sj-tx,#1A2233)}.sjpp[hidden]{display:none}
html.sj-hasupd .sjpp{top:100px}
.sjpp-in{padding:16px 14px calc(96px + env(safe-area-inset-bottom));max-width:640px;margin:0 auto}
.sjpp-k{font-size:12.5px;font-weight:600;color:var(--sj-tx3,#6B7588)}.sjpp h1{font-size:24px;font-weight:800;margin:2px 0 14px;letter-spacing:-.3px}
.sjpp-kg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.sjpp-kp{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:12px 14px;border:1px solid var(--sj-bd,#E1E6EE);border-radius:14px;background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233);text-align:left;min-height:74px}
.sjpp-kp b{font-size:26px;font-weight:800;line-height:1.1}.sjpp-kp span{font-size:13px;color:var(--sj-tx2,#4A5568);font-weight:600}.sjpp-kp:disabled{opacity:1}
.sjpp-kp.r b{color:var(--sj-red-fg,#C62828)}.sjpp-kp.y b{color:var(--sj-amb-fg,#8A6400)}.sjpp-kp.p b{color:var(--sj-pur-fg,#6A3FB5)}.sjpp-kp.g b{color:var(--sj-grn-fg,#1E7A45)}
.sjpp-bg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}
.sjpp-b{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:14px;min-height:96px;border:1px solid var(--sj-bd,#E1E6EE);border-radius:14px;background:var(--sj-sf,#FFFFFF);color:var(--sj-blu-fg,#1D5FAE);text-align:left;box-shadow:var(--sj-sh1)}
.sjpp-b span{display:flex;flex-direction:column;gap:3px;font-size:15px;font-weight:700;color:var(--sj-tx,#1A2233);line-height:1.3}.sjpp-b small{font-size:12px;font-weight:500;color:var(--sj-tx3,#6B7588)}
.sjpp-b.pri{background:var(--sj-blu,#1F64B8);border-color:var(--sj-blu,#1F64B8);color:var(--sj-on,#FFFFFF)}.sjpp-b.pri span,.sjpp-b.pri small{color:var(--sj-on,#FFFFFF)}
.sjpp-b.hl{border-color:var(--sj-amb,#E0A100);background:var(--sj-amb-bg,#FFF6D6)}
.sjpp-b:active,.sjpp-kp:active,.sjph-r:active{transform:scale(.985)}
.sjpp-s{margin:6px 0 16px}.sjpp-s h2{display:flex;align-items:baseline;gap:8px;font-size:16px;font-weight:800;margin:0 2px 8px}.sjpp-s h2 small{font-size:12px;font-weight:500;color:var(--sj-tx3,#6B7588)}.sjpp-s h2 a{margin-left:auto;font-size:13px;font-weight:600;color:var(--sj-blu-fg,#1D5FAE);text-decoration:none}
.sjpp .sjph-r{margin-bottom:8px}.sjpp .sjph-e{padding:18px 12px;background:var(--sj-sf,#FFFFFF);border:1px dashed var(--sj-bd2,#C9D1DD);border-radius:12px}
.sjpp-note{font-size:12.5px;color:var(--sj-tx3,#6B7588);margin:4px 2px 12px}
.sjpp-full{display:block;width:100%;margin-top:6px;padding:12px;border:0;background:none;color:var(--sj-tx3,#6B7588);font-size:13px;text-decoration:underline}
.sjpp-back{position:fixed;left:10px;top:62px;z-index:945;display:inline-flex;align-items:center;gap:4px;padding:7px 12px 7px 8px;border-radius:999px;border:1px solid var(--sj-bd2,#C9D1DD);background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233);font-size:13px;font-weight:700;box-shadow:var(--sj-sh2);text-decoration:none}.sjpp-back[hidden]{display:none}
html.sj-hasupd .sjpp-back{top:108px}
html.sj-phone body:not(.x) #top .sj-nav,html.sj-phone header.top #nav{scrollbar-width:none}
html.sj-phone #top.sj-top,html.sj-phone.sj-intool body header.top{display:none!important}
html.sj-phone:not(.sjpp-on) #main{padding-top:44px!important}
.sjpp-up{display:inline-flex;align-items:center;gap:4px;margin:0 0 10px -4px;padding:6px 10px 6px 6px;border:0;border-radius:999px;background:var(--sj-sf3,#EEF1F6);color:var(--sj-tx2,#4A5568);font-size:13px;font-weight:700}
.sjpp .sjpp-ro{cursor:default}.sjpp .sjpp-ro:active{transform:none}
.sjrq-h{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px}.sjrq-h small{color:var(--sj-tx3,#6B7588);font-size:12.5px}.sjrq-t{font-size:16px;font-weight:700;margin:4px 0}.sjrq-n{font-size:13px;color:var(--sj-tx2,#4A5568);margin-bottom:6px}
.sjrq-l{border:1px solid var(--sj-bd,#E1E6EE);border-radius:12px;overflow:hidden;margin:10px 0}.sjrq-i{display:flex;justify-content:space-between;gap:10px;padding:10px 12px;border-bottom:1px solid var(--sj-sf3,#EEF1F6)}.sjrq-i:last-child{border-bottom:0}.sjrq-i b{font-size:14px}.sjrq-i small{display:block;font-size:12px;color:var(--sj-tx3,#6B7588);margin-top:2px}.sjrq-i>span{text-align:right;white-space:nowrap;font-size:13px}
.sjrq-g{font-size:12px;color:var(--sj-tx3,#6B7588);line-height:1.6}

/* 휴대폰: 가로로 넘치지 않게 (글자 크게 설정한 기기 포함) */
html.sj-phone,html.sj-phone body{overflow-x:hidden;max-width:100%}
html.sj-phone .row{grid-template-columns:minmax(0,1fr)!important}html.sj-phone .row>*{min-width:0}
html.sj-phone .gr2{grid-template-columns:minmax(0,1fr)!important}
html.sj-phone .seg{display:flex!important;flex-wrap:wrap;max-width:100%}html.sj-phone .seg button{flex:1 1 auto;white-space:nowrap;min-height:40px}
html.sj-phone input.i,html.sj-phone .row input,html.sj-phone .row select{min-width:0;max-width:100%}
html.sj-phone .wrap{max-width:100%;box-sizing:border-box}html.sj-phone .card{max-width:100%;box-sizing:border-box}
/* 휴대폰 설정 간소화: 회사 정보·도구별 설정·기기 형태·자료 복구·백업 폴더·설치는 PC에서 */
html.sj-phone:not(.sj-full) :is(#s-co,#s-tools){display:none!important}
html.sj-phone:not(.sj-full) #s-dev .row:has([data-kindset]),html.sj-phone:not(.sj-full) #s-sync .row:has([data-act=restore]),html.sj-phone:not(.sj-full) #s-sync .row:has([data-act=dir]){display:none!important}
html.sj-phone #s-sync>p,html.sj-phone #s-push>p,html.sj-phone #s-dev>p{display:none}
html.sj-phone .sec{padding:4px 16px 6px}html.sj-phone .sec h2{font-size:17px}
.sjset-note{display:none}html.sj-phone header.top .tt small{display:none}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) :is(.h,.hint,details,.phx){display:none!important}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis)>p{display:none}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis){padding:2px 14px 4px;margin-bottom:12px;border-radius:14px}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) h2{font-size:13px!important;font-weight:800;color:var(--sj-tx3,#6B7588);letter-spacing:.2px;margin:12px 0 2px!important;padding:0!important;border:0!important}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .row{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:11px 0!important;margin:0!important;border-top:1px solid var(--sj-bd,#E1E6EE)}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) h2+.row,html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) p+.row{border-top:0}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .row>label{flex:0 0 auto;min-width:86px;width:auto!important;font-size:14px!important;font-weight:700;color:var(--sj-tx,#1A2233);padding:0!important;margin:0!important}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .row>label:empty{display:none}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .row>div{flex:1 1 200px;min-width:0;padding-top:0!important}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .row>div>div[style*=padding-top]{padding-top:0!important}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .seg{display:flex!important;width:100%;flex-wrap:wrap}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .seg button{flex:1 1 0;min-width:0;padding:8px 4px!important;font-size:13px!important;white-space:normal;line-height:1.25}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) [data-theme]{flex:1 1 40%!important}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .btn.s{min-height:38px}html.sj-phone #s-push #pushBtns{margin-top:6px!important}html.sj-phone :is(#s-dev,#s-vst,#s-sync,#s-push,#s-app,#s-vis) .row.phx{display:none!important}html.sj-phone #pfQuiet .h,html.sj-phone #pfQuiet small{display:none}
.sjpp-wait{opacity:.6;position:relative}.sjpp-wait::after{content:'';position:absolute;right:12px;top:12px;width:14px;height:14px;border-radius:50%;border:2px solid var(--sj-bd2,#C9D1DD);border-top-color:var(--sj-blu,#1F64B8);animation:sjxsp .8s linear infinite}@keyframes sjxsp{to{transform:rotate(360deg)}}

.sjph-r .tx small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sjph-g{display:flex;align-items:baseline;gap:8px;margin:12px 2px 6px;font-size:14px}.sjph-g b{font-weight:800}.sjph-g small{color:var(--sj-tx3,#6B7588);font-size:12px}
.sjph-r.sub{margin-left:12px;width:calc(100% - 12px);min-height:54px;border-left:3px solid var(--sj-bd2,#C9D1DD)}.sjph-r.sub .tx b{font-weight:600}
.sjpp-none{display:flex;flex-direction:column;gap:4px;font-weight:700;font-size:15px;color:var(--sj-tx,#1A2233);margin-bottom:14px}.sjpp-none small{font-weight:400;font-size:12.5px;color:var(--sj-tx3,#6B7588)}
.sjpp .sjph-e.sjpp-nod{padding:10px 12px;font-size:12.5px;color:var(--sj-tx3,#6B7588);border-style:solid;border-color:var(--sj-bd,#E1E6EE)}
@font-face{font-family:'Pretendard';font-weight:100 550;font-display:swap;src:url(${FB}fonts/Pretendard-Regular.subset.woff2) format('woff2')}@font-face{font-family:'Pretendard';font-weight:551 900;font-display:swap;src:url(${FB}fonts/Pretendard-Bold.subset.woff2) format('woff2')}
html body,html body :is(button,input,select,textarea,table){font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif}
:root{--sj-brand:var(--sj-blu,#1F64B8);--sj-brand2:var(--sj-blu,#1F64B8);--sj-focus:var(--sj-blu,#1F64B8)}
.sj-mk{background:var(--sj-sf,#FFFFFF)!important;display:flex!important;align-items:center;justify-content:center;overflow:hidden}.sj-mk img{width:78%;height:auto;display:block}
.sjr .sj-it.on::before,.sjr .sj-vs.on::before{background:var(--sj-brand2)!important}.sjr .sj-vs.cur{box-shadow:inset 0 0 0 1.5px var(--sj-brand2)!important}.sjr .sj-lg small{color:var(--sj-blu-fg,#1D5FAE)!important}
/* 접근성: 키보드로 움직일 때 보이는 테두리 · 작은 글씨 대비 */
:is(a,button,summary,input,select,textarea,[tabindex]):focus-visible{outline:2.5px solid var(--sj-focus)!important;outline-offset:2px!important;border-radius:6px}
.sjr :is(a,button):focus-visible{outline-color:var(--sj-blu-bd,#B5CDEE)!important}
.sjr .sj-hd{color:var(--sj-blu-fg,#1D5FAE)!important}.sjr .sj-it .sj-lt small{color:var(--sj-blu-fg,#1D5FAE)!important}
/* 움직임: 짧고 가볍게 (움직임 줄이기 설정이면 끔) */
@keyframes sjIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes sjSide{from{transform:translateX(24px);opacity:.4}to{transform:none;opacity:1}}@keyframes sjPop{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}@keyframes sjFade{from{opacity:0}to{opacity:1}}
.sji:not([hidden]) .sji-p{animation:sjSide .22s cubic-bezier(.2,.8,.2,1)}.sji:not([hidden]) .sji-bg,.sjd-bg,.sjq:not([hidden]) .sjq-bg{animation:sjFade .18s ease}.sjd-p,.sjq:not([hidden]) .sjq-p{animation:sjPop .18s cubic-bezier(.2,.8,.2,1)}.sjs:not([hidden]) .sjs-p{animation:sjIn .2s ease}
html.sj-anim .sjh>*{animation:sjIn .25s ease both}html.sj-anim .sjh>*:nth-child(2){animation-delay:.03s}html.sj-anim .sjh>*:nth-child(3){animation-delay:.06s}html.sj-anim .sjh>*:nth-child(4){animation-delay:.09s}html.sj-anim .sjh>*:nth-child(n+5){animation-delay:.12s}
:is(.sjh-btn,.sjd-ft button,.sji-go,.qi,.kc,.sjc-hr){transition:transform .12s ease,box-shadow .15s ease,background-color .15s ease}:is(.sjh-btn,.sjd-ft button,.sji-go):active{transform:scale(.97)}.sjh .sjh-k>.kc:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(20,36,74,.10)}
.sjr .sj-it,.sjr .sj-vs{transition:background-color .15s ease,color .15s ease}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
/* 그래프 */
.sjc-pad{padding:6px 18px 16px}.sjrate{padding-top:12px}.sjrate .rr{display:grid;grid-template-columns:130px minmax(80px,1fr) 56px minmax(150px,auto) 96px;gap:12px;align-items:center;padding:7px 8px;border-radius:8px;text-decoration:none;color:inherit;font-size:14px}.sjrate .rr:hover{background:var(--sj-sf2,#F4F6FA)}.sjrate .bar{height:12px;border-radius:6px;background:var(--sj-sf2,#F4F6FA);overflow:hidden;display:block}.sjrate .bar i{display:block;height:100%;border-radius:6px;background:var(--sj-gry,#8A94A6)}.sjrate i.g{background:var(--sj-grn,#2FA36B)}.sjrate i.y{background:var(--sj-amb,#E0A100)}.sjrate i.r{background:var(--sj-red,#D93636)}.sjrate .pc{text-align:right;font-size:16px}.sjrate .pc.r{color:var(--sj-red,#D93636)}.sjrate .dt,.sjrate .pv{color:var(--sj-tx2,#4A5568);font-size:13px;white-space:nowrap}.sjrate .pv{text-align:right}.sjrate .lg{display:flex;gap:16px;padding:10px 8px 0;font-size:13px;color:var(--sj-tx2,#4A5568)}.sjrate .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}@media (max-width:760px){.sjrate .rr{grid-template-columns:1fr 52px;gap:4px 10px}.sjrate .nm{grid-column:1}.sjrate .pc{grid-column:2;grid-row:1}.sjrate .bar{grid-column:1/3}.sjrate .dt{grid-column:1/3;white-space:normal}.sjrate .pv{display:none}}.sjc-cols{display:flex;align-items:flex-end;gap:6px;height:150px;padding:14px 16px 4px}.sjc-c{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:3px}
.sjc-c i{display:block;width:100%;max-width:34px;min-height:2px;border-radius:5px 5px 2px 2px;background:var(--sj-blu-bg,#E8F0FB);transition:height .4s ease}.sjc-c.hi i{background:var(--sj-blu,#1F64B8)}.sjc-cols .sjc-c.t-warn.hi i{background:var(--sj-amb,#E0A100)}.sjc-cols .sjc-c.t-warn i{background:var(--sj-amb-bd,#EED68A)}.sjc-cols .sjc-c.t-ok i{background:var(--sj-grn-bd,#A9DCC0)}.sjc-cols .sjc-c.t-ok.hi i{background:var(--sj-grn,#2FA36B)}.sjc-cols .sjc-c.t-brand i{background:var(--sj-blu-bd,#B5CDEE)}.sjc-cols .sjc-c.t-brand.hi i{background:var(--sj-blu,#1F64B8)}.sjc-c{position:relative;outline:none}.sjc-c:is(:hover,:focus-visible)::after{content:attr(data-tip);position:absolute;bottom:calc(100% - 14px);left:50%;transform:translateX(-50%);background:var(--sj-inv,#2A3242);color:var(--sj-on,#FFFFFF);font-size:12px;font-weight:600;padding:5px 9px;border-radius:6px;white-space:nowrap;z-index:5;pointer-events:none;box-shadow:var(--sj-sh2)}.sjc-c:is(:hover,:focus-visible) i{filter:brightness(.9)}.sjc-w .sjc-bar{display:flex;align-items:center;gap:10px;padding:10px 16px 0;margin:0}.sjc-sum{font-size:12px;color:var(--sj-tx3,#6B7588)}.sjc-sum b{color:var(--sj-tx,#1A2233);font-size:14px}.sjc-rg{margin-left:auto;display:inline-flex;background:var(--sj-sf3,#EEF1F6);border-radius:8px;padding:2px}.sjc-w .sjc-rg button{border:0;background:none;color:var(--sj-tx2,#4A5568);font-size:12px;font-weight:600;padding:4px 9px;border-radius:6px;cursor:pointer}.sjc-w .sjc-rg button.on{background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233);box-shadow:var(--sj-sh1)}.sjc-none{height:150px;display:flex;align-items:center;justify-content:center;color:var(--sj-tx3,#6B7588);font-size:13px;background:repeating-linear-gradient(0deg,transparent 0 37px,var(--sj-sf3,#EEF1F6) 37px 38px)}.sjc-c{background:none!important;padding:0!important;border:0!important}
.sjc-c small{font-size:12px;color:var(--sj-tx2,#4A5568);white-space:nowrap}.sjc-v{font-size:12px;font-weight:700;color:var(--sj-tx,#1A2233);min-height:16px}
.sjc-leg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;color:var(--sj-tx2,#4A5568);margin:4px 0 10px}.sjc-leg span{display:inline-flex;align-items:center;gap:6px}.sjc-leg i{width:10px;height:10px;border-radius:3px}
.sjc-h{display:flex;flex-direction:column;gap:6px}.sjc-hr{display:grid;grid-template-columns:118px 1fr 34px;align-items:center;gap:10px;width:100%;border:0;background:none;padding:4px 6px;border-radius:8px;font:inherit;text-align:left;cursor:default}button.sjc-hr{cursor:pointer}button.sjc-hr:hover{background:var(--sj-sf2,#F7F9FC)}
.sjc-hl{font-size:13px;font-weight:700;color:var(--sj-tx,#1A2233);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sjc-hb{display:flex;height:16px;border-radius:5px;overflow:hidden;background:var(--sj-sf2,#F7F9FC)}.sjc-hb i{display:block;height:100%}.sjc-hb em{font-style:normal;font-size:12px;color:var(--sj-tx3,#6B7588);padding-left:6px;line-height:16px}.sjc-ht{font-size:13px;font-weight:800;color:var(--sj-tx,#1A2233);text-align:right}
/* 빈 화면 안내 */
.sjh-empty,.sjx-empty0{display:flex;flex-direction:column;align-items:center;gap:6px;padding:26px 16px!important;color:var(--sj-tx2,#4A5568);text-align:center}.sjh-empty::before{content:'';width:44px;height:44px;border-radius:50%;background:var(--sj-grn-bg,#E6F5EC) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231E7F4E' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center/22px no-repeat;margin-bottom:4px}

.sjr{position:fixed;left:0;top:0;bottom:0;width:var(--sjr-w);transition:width .15s;z-index:900;box-sizing:border-box;background:var(--sj-navy,#14244A);color:var(--sj-on2,#DCE6F5);font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif;display:flex;flex-direction:column;padding:16px 14px;gap:4px;overflow-y:auto}
:root{--sjr-w:248px}html.sj-railmin{--sjr-w:76px}
.sjr .sj-lgr{display:flex;align-items:center;gap:4px}.sjr .sj-lgr .sj-lg{flex:1;min-width:0}.sjr .sj-srch{position:relative}.sjr .sj-min{flex:none;width:30px;height:30px;border-radius:8px;border:0;background:none;color:var(--sj-blu-fg,#1D5FAE);cursor:pointer;display:flex;align-items:center;justify-content:center;margin-bottom:10px}.sjr .sj-min:hover{background:var(--sj-navy2,#22396B);color:var(--sj-on,#FFFFFF)}
.sjr .sj-ft .sj-it{min-height:40px}.sjr .sj-ftl{display:flex;align-items:center;gap:6px;background:var(--sj-navy,#14244A);border-radius:12px;padding:4px 6px 4px 4px}.sjr .sj-ftl .sj-sy{flex:1;min-width:0;background:none!important;padding:6px 8px!important}.sjr .sj-ftl .sj-sy .sj-t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}
.sjr .sj-ftl .sj-up{flex:none;padding:4px 8px;border-radius:8px;min-height:0}.sjr .sj-ftl .sj-up .sj-ut span{font-size:12px;color:var(--sj-blu-fg,#1D5FAE)}.sjr .sj-ftl .sj-up .sj-ut small{display:none}.sjr .sj-ftl .sj-up.has .sj-ut small{display:block;font-size:11px}.sjr .sj-ftl .sj-up:hover{background:var(--sj-navy2,#22396B)}
html.sj-railmin .sjr{padding:16px 10px}html.sj-railmin .sjr .sj-lg span,html.sj-railmin .sjr .sj-lt,html.sj-railmin .sjr .sj-srch span,html.sj-railmin .sjr .sj-srch kbd,html.sj-railmin .sjr .sj-vt,html.sj-railmin .sjr .sj-vl,html.sj-railmin .sjr .sj-hd span,html.sj-railmin .sjr .sj-ftl .sj-t,html.sj-railmin .sjr .sj-ftl .sj-up{display:none!important}
html.sj-railmin .sjr .sj-lgr{flex-direction:column}html.sj-railmin .sjr .sj-min{transform:rotate(180deg);margin:0 0 8px}html.sj-railmin .sjr .sj-lg{padding:4px 0 6px;justify-content:center}html.sj-railmin .sjr .sj-it,html.sj-railmin .sjr .sj-srch{justify-content:center;padding:9px 0;gap:0}html.sj-railmin .sjr .sj-vb{justify-content:center;padding:8px 0}
html.sj-railmin .sjr .sj-it .sj-bd,html.sj-railmin .sjr .sj-srch .sj-bd{position:absolute;top:3px;right:4px;padding:0 5px!important;font-size:11px!important;margin:0}html.sj-railmin .sjr .sj-hd{margin:8px 4px 2px}html.sj-railmin .sjr .sj-it.on::before{left:-10px}html.sj-railmin .sjr .sj-ftl{justify-content:center;padding:6px 0}html.sj-railmin .sjr .sj-ftl .sj-sy{flex:none;padding:6px!important}
.sji-k.inv{background:var(--sj-pur-bg,#F1ECFB);color:var(--sj-pur-fg,#6A3FB5)}.sji-k.vst{background:#E6F4EE;color:#1E7A52}
.sjr .sj-flr{display:flex;align-items:center;gap:2px;margin-top:6px}.sjr .sj-flr .sj-it{flex:1;min-width:0}.sjr .sj-vtg{flex:none;width:32px;height:32px;border:0;border-radius:8px;background:none;color:var(--sj-blu-fg,#1D5FAE);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform .15s}.sjr .sj-vtg:hover{background:var(--sj-navy2,#22396B);color:var(--sj-on,#FFFFFF)}.sjr .sj-vtg.min{transform:rotate(-90deg)}
html.sj-railmin .sjr .sj-vtg{display:none}html.sj-railmin .sjr .sj-flr{margin-top:4px}
.sjr *{box-sizing:border-box}.sjr [hidden]{display:none!important}.sjr a{text-decoration:none}
.sjr .sj-lg{display:flex;align-items:center;gap:10px;padding:4px 8px 14px;color:var(--sj-on,#FFFFFF)}.sjr .sj-lg i{width:36px;height:36px;border-radius:10px;background:var(--sj-amb,#E0A100);color:var(--sj-tx,#1A2233);display:flex;align-items:center;justify-content:center;font:800 18px/1 inherit;font-style:normal}
.sjr .sj-lg b{display:block;font-size:16px}.sjr .sj-lg small{display:block;font-size:12px;color:var(--sj-blu-fg,#1D5FAE);letter-spacing:.05em}
.sjr .sj-vb{display:flex;align-items:center;gap:10px;background:var(--sj-navy,#14244A);border:1px solid var(--sj-blu,#1F64B8);border-radius:12px;padding:9px 11px;margin-bottom:8px;color:var(--sj-on,#FFFFFF);width:100%;text-align:left;font:inherit}
.sjr .sj-vb .sj-vi{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex:none}.sjr .sj-vb .sj-vi.s{background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-tx,#1A2233)}.sjr .sj-vb .sj-vi.o{background:var(--sj-amb-bg,#FFF6D6);color:var(--sj-amb-fg,#8A6400)}
.sjr .sj-vb .sj-vt{flex:1;min-width:0}.sjr .sj-vb .sj-vt small{display:block;font-size:13px;color:var(--sj-blu-fg,#1D5FAE)}.sjr .sj-vb .sj-vt b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sjr .sj-vb select{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;color:var(--sj-tx,#1A2233);background:var(--sj-sf,#FFFFFF)}.sjr .sj-vb select option{color:var(--sj-tx,#1A2233);background:var(--sj-sf,#FFFFFF)}.sjr .sj-vbw{position:relative}
.sjr .sj-hd{font-size:12px;font-weight:800;letter-spacing:.12em;color:var(--sj-blu-fg,#1D5FAE);text-transform:uppercase;margin:12px 10px 4px;display:flex;align-items:center;gap:8px}.sjr .sj-hd::after{content:'';flex:1;height:1px;background:var(--sj-navy2,#22396B)}
.sjr .sj-it{position:relative;display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:10px;color:var(--sj-on2,#DCE6F5);font-size:16px;font-weight:600;min-height:46px}
.sjr .sj-it .sj-lt{display:flex;flex-direction:column;line-height:1.2;min-width:0}.sjr .sj-it .sj-lt small{font-size:13px;font-weight:500;color:var(--sj-blu-fg,#1D5FAE);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sjr .sj-it:not(.on):hover{background:var(--sj-navy2,#22396B)}.sjr .sj-it .sj-ii{color:var(--sj-blu-fg,#1D5FAE);display:flex}
.sjr .sj-it.on,.sjr .sj-vs.on{background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233);font-weight:800;box-shadow:0 2px 10px rgba(0,0,0,.25)}.sjr .sj-it.on .sj-ii{color:var(--sj-blu-fg,#1D5FAE)}.sjr .sj-it.on .sj-lt small{color:var(--sj-blu-fg,#1D5FAE)}
.sjr .sj-it.on::before,.sjr .sj-vs.on::before{content:'';position:absolute;left:-14px;top:8px;bottom:8px;width:5px;border-radius:0 4px 4px 0;background:var(--sj-amb,#E0A100)}
.sjr .sj-it .sj-bd,.sjr .sj-vs .sj-bd{margin-left:auto;background:var(--sj-red,#D93636);color:var(--sj-on,#FFFFFF);border-radius:10px;padding:1px 8px;font-size:12px;font-weight:700}.sjr .sj-bd.y{background:var(--sj-amb,#E0A100)!important;color:var(--sj-tx,#1A2233)!important}
.sjr .sj-vl{display:flex;flex-direction:column;gap:2px;margin:2px 0 0 14px;padding-left:10px;border-left:2px solid var(--sj-blu,#1F64B8)}
.sjr .sj-vs{position:relative;display:flex;align-items:center;gap:9px;padding:5px 10px;border-radius:8px;color:var(--sj-on2,#DCE6F5);font-size:14px;font-weight:600;min-height:31px;letter-spacing:.01em}.sjr .sj-vs:not(.on):hover{background:var(--sj-navy2,#22396B);color:var(--sj-on,#FFFFFF)}.sjr .sj-vs.on::before{left:-25px}
.sjr .sj-vs.cur{background:var(--sj-navy2,#22396B);color:var(--sj-on,#FFFFFF);font-weight:800;box-shadow:inset 0 0 0 1.5px var(--sj-amb,#E0A100)}
.sjr .sj-vs .sj-vn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sjr .sj-dt{width:9px;height:9px;border-radius:50%;background:var(--sj-blu,#1F64B8);flex:none}.sjr .sj-dt.r{background:var(--sj-red,#D93636)}.sjr .sj-dt.y{background:var(--sj-amb,#E0A100)}.sjr .sj-dt.g{background:var(--sj-grn,#2FA36B)}.sjr .sj-od{margin-left:auto;font-size:11.5px;font-weight:700;color:var(--sj-red-lt,#FFB4B4);white-space:nowrap}.sjr .sj-od+.sj-bd{margin-left:6px}.sjr .sj-vs.on .sj-od{color:var(--sj-red-fg,#C62828)}
.sjr .sj-soon{display:flex;align-items:center;gap:6px;margin:10px 10px 0;font-size:13px;white-space:nowrap;color:var(--sj-blu-fg,#1D5FAE)}.sjr .sj-soon span{border:1px solid var(--sj-blu,#1F64B8);border-radius:10px;padding:0 7px;font-size:11px;color:var(--sj-blu-fg,#1D5FAE)}
.sjr .sj-up .sj-ut{display:flex;flex-direction:column;line-height:1.25}.sjr .sj-up .sj-ut span{font-size:13px;color:var(--sj-blu-fg,#1D5FAE)}.sjr .sj-up .sj-ut small{font-size:13px;color:var(--sj-blu-fg,#1D5FAE)}.sjr .sj-up.has{background:var(--sj-amb,#E0A100)!important;color:var(--sj-tx,#1A2233)!important}.sjr .sj-up.has .sj-ii,.sjr .sj-up.has .sj-ut span,.sjr .sj-up.has .sj-ut small{color:var(--sj-tx,#1A2233)!important;font-weight:700}
.sjr .sj-ft{margin-top:auto;display:flex;flex-direction:column;gap:6px;padding-top:10px}
.sjr .sj-sy{display:flex;align-items:center;gap:9px;background:var(--sj-navy,#14244A);border-radius:12px;padding:10px 12px;font-size:14px;color:var(--sj-blu-fg,#1D5FAE)}.sjr .sj-sy .sj-d{width:9px!important;height:9px!important;min-width:0!important;padding:0!important;border-radius:50%;background:var(--sj-blu,#1F64B8);flex:none}.sjr .sj-sy .sj-d.ok{background:var(--sj-grn,#2FA36B)}.sjr .sj-sy .sj-d.warn{background:var(--sj-amb,#E0A100)}.sjr .sj-sy .sj-d.err{background:var(--sj-red,#D93636)}
@media (max-width:899px){.sjr{display:none!important}}
.sjtb{display:flex;align-items:stretch;gap:2px;margin-left:var(--sjr-w,248px);background:#DDE6F3;padding:0 10px;height:auto!important;min-height:60px;flex-wrap:wrap!important;row-gap:0;position:static!important;box-sizing:border-box;font-family:'Pretendard','Noto Sans KR','Malgun Gothic',system-ui,sans-serif;border-bottom:2px solid #B8C7DD;box-shadow:inset 0 -1px 0 rgba(255,255,255,.4)}body.rail .sjtb{margin-left:0}
.sjtb a{--icd:#4A5568;position:relative;display:flex!important;flex:none;align-items:center;min-height:54px;box-sizing:border-box;gap:6px;padding:0 8px!important;margin:0;height:auto!important;color:#2A3A58;text-decoration:none;font-weight:700;font-size:13.5px;white-space:nowrap;border-bottom:3px solid transparent;border-top:3px solid transparent}
.sjtb .sjtb-i{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;color:var(--icd);background:#fff;box-shadow:0 1px 2px rgba(20,36,74,.12);flex:none}
.sjtb a:hover{background:rgba(255,255,255,.55);color:var(--sj-navy,#14244A)}.sjtb a.on{color:var(--sj-navy,#14244A);background:#fff;border-bottom-color:var(--icd);border-radius:10px 10px 0 0;margin-top:6px!important}.sjtb a.on .sjtb-i{background:var(--icd);color:#fff}
.sjtb a[data-tk=home]{--icd:#14244A}.sjtb a[data-tk=rep]{--icd:#1E7A4E}.sjtb a[data-tk=sp]{--icd:#B23C17}.sjtb a[data-tk=dp]{--icd:#3949AB}.sjtb a[data-tk=ia]{--icd:#9A6A00}.sjtb a[data-tk=reg]{--icd:#3949AB}.sjtb a[data-tk=cmp]{--icd:#C2410C}.sjtb a[data-tk=stat]{--icd:#B0306A}.sjtb a[data-tk=lib]{--icd:#0E7490}.sjtb a[data-tk=devices]{--icd:#4A5568}.sjtb a[data-tk=pms]{--icd:#00838F}.sjtb a[data-tk=rsk]{--icd:#C25E00}.sjtb a[data-tk=inv]{--icd:#6A3FB5}.sjtb a[data-tk=cert]{--icd:#8A6400}
.sjtb a .sj-bd{margin-left:2px;background:var(--sj-red,#D93636);color:#fff;border-radius:10px;padding:1px 7px;font-size:12px;font-weight:700;line-height:17px}.sjtb a .sj-bd.y{background:var(--sj-amb,#E0A100);color:#1A2233}.sjtb a .sj-bd.g{background:var(--sj-grn,#2E9E5B)}
.sjtb .sjtb-s{width:1px;background:#B8C7DD;margin:14px 6px;flex:none}.sjtb .sjtb-g{margin-left:auto;flex:none}
/* v102.7: 위쪽 도구줄 고정 — 스크롤해도 맨 위 · 도구마다 붙어 있던 머리줄·탭은 그 아래로 */
.sjtb{position:sticky!important;top:0;z-index:70}
html.sjtb-on{scroll-padding-top:calc(var(--sjtb-h,60px) + 120px)}
html.sjtb-on .hd{top:var(--sjtb-h,60px)!important}
html.sjtb-on .tabs{top:calc(var(--sjtb-h,60px) + 58px)!important}html.sjtb-on body.rail .tabs{top:calc(var(--sjtb-h,60px) + 53px)!important}
html.sjtb-on .itb{top:calc(var(--sjtb-h,60px) + 112px)!important}
html.sjtb-on .sjform .sjtop,html.sjtb-on .sjtop{top:var(--sjtb-h,60px)!important}
html.sjtb-on .ncdv .ncstp,html.sjtb-on .secnav{top:var(--sjtb-h,60px)!important}
html.sjtb-on .top{top:var(--sjtb-h,60px)!important}
html.sjtb-on .steps{top:calc(var(--sjtb-h,60px) + var(--toph,52px))!important}
html.sjtb-on #top{top:var(--sjtb-h,60px)!important}
html.sjtb-on #drawer{top:calc(var(--sjtb-h,60px) + var(--toph,110px))!important}
html.sjtb-on .v9pane{top:calc(var(--sjtb-h,60px) + var(--toph,120px) + 8px)!important}
html.sjtb-on #toasts{top:calc(var(--sjtb-h,60px) + var(--toph,110px) + 10px)!important}
.sj-ici{display:inline-flex;align-items:center;vertical-align:-2px;margin-right:5px;flex:none}.sj-ici svg{display:block}.btn.ib2 .sj-ici:only-child,button .sj-ici:last-child{margin-right:0}
@media (max-width:899px){.sjtb{display:none!important}}
@media print{.sjtb{display:none!important}html.sjtb-on{--sjtb-h:0px}}
/* v102.7: PC 승인함·알림함 — 왼쪽 남색 줄 바로 옆에서 열림 (왼쪽 줄은 그대로 보이고 눌림) */
@keyframes sjSideL{from{transform:translateX(-24px);opacity:.4}to{transform:none;opacity:1}}
@media (min-width:900px){html:has(.sjr) .sji{left:var(--sjr-w,248px)}html:has(.sjr) .sji-p{left:0;right:auto;box-shadow:10px 0 40px rgba(0,0,0,.22);animation:sjSideL .22s cubic-bezier(.2,.8,.2,1);border-left:1px solid var(--sj-bd,#E1E6EE)}}
[data-sjwm]{grid-column:1/-1}
@media print{.sjr,.sjmob,.sjq,.sji{display:none!important}}
.sjd{position:fixed;inset:0;z-index:1500;font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif;display:flex;align-items:center;justify-content:center}.sjd-bg{position:absolute;inset:0;background:rgba(10,20,40,.45)}
@media (min-width:900px){.sjd{left:var(--sjr-w)}}
.sjd-p{position:relative;width:min(760px,96vw);max-height:92vh;background:var(--sj-sf,#FFFFFF);border-radius:18px;box-shadow:0 24px 60px rgba(15,23,42,.35);display:flex;flex-direction:column;overflow:hidden}
.sjd-h{padding:16px 22px 12px;border-bottom:1px solid var(--sj-blu-bd,#B5CDEE)}.sjd-ct{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.sjd-h h2{margin:8px 0 0;font-size:20px;line-height:1.35;color:var(--sj-tx,#1A2233)}.sjd-sub{font-size:14px;color:var(--sj-tx2,#4A5568);margin-top:4px}
.sjd-k{font-size:12px;font-weight:800;border-radius:6px;padding:3px 8px;background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-blu-fg,#1D5FAE)}.sjd-k.rsk{background:var(--sj-org-bg,#FFF0E0);color:var(--sj-org-fg,#B85C00)}.sjd-v{font-weight:800;color:var(--sj-tx,#1A2233);font-size:14px}.sjd-no{font-size:13px;color:var(--sj-tx2,#4A5568);font-weight:600}
.sjd-x{margin-left:auto;border:0;background:none;font-size:20px;color:var(--sj-tx2,#4A5568);cursor:pointer;padding:2px 6px}
.sjd-b{overflow:auto;padding:14px 22px 6px}.sjd-kv{display:grid;grid-template-columns:120px 1fr;gap:6px 14px;margin:0 0 6px;font-size:14px}.sjd-kv dt{color:var(--sj-tx2,#4A5568)}.sjd-kv dd{margin:0;color:var(--sj-tx,#1A2233);font-weight:600;white-space:pre-line}
.sjd-s{margin-top:14px}.sjd-s h3{font-size:13px;font-weight:800;color:var(--sj-tx2,#4A5568);margin:0 0 6px;letter-spacing:.02em}.sjd-s p{margin:0;font-size:14px;line-height:1.55;white-space:pre-line}
.sjd-tw{overflow:auto;max-height:280px;border:1px solid var(--sj-blu-bd,#B5CDEE);border-radius:10px}.sjd-t{width:100%;border-collapse:collapse;font-size:13px}.sjd-t th{background:var(--sj-sf2,#F7F9FC);text-align:left;padding:7px 9px;position:sticky;top:0;font-weight:700;color:var(--sj-tx,#1A2233)}.sjd-t td{padding:7px 9px;border-top:1px solid var(--sj-bd,#E1E6EE);vertical-align:top}.sjd-t input{width:80px;padding:4px 6px;border:1px solid var(--sj-bd2,#C9D1DD);border-radius:6px}
.sjd-tl{list-style:none;margin:0;padding:0 0 0 14px;border-left:2px solid var(--sj-blu-bd,#B5CDEE);font-size:13px}.sjd-tl li{margin:0 0 6px;position:relative}.sjd-tl li:before{content:'';position:absolute;left:-19px;top:6px;width:8px;height:8px;border-radius:50%;background:var(--sj-bd2,#C9D1DD)}.sjd-tl span{display:block;color:var(--sj-tx2,#4A5568)}
.sjd-in{background:var(--sj-sf2,#F7F9FC);border:1px solid var(--sj-blu-bd,#B5CDEE);border-radius:12px;padding:12px 14px}.sjd-fs{display:flex;flex-wrap:wrap;gap:10px}.sjd-f{display:flex;flex-direction:column;gap:4px;flex:1 1 200px;font-size:13px;font-weight:700;color:var(--sj-tx,#1A2233)}.sjd-f.w{flex-basis:100%}.sjd-f i{color:var(--sj-red-fg,#C62828);font-style:normal}
.sjd-f input,.sjd-f textarea{font:inherit;font-weight:400;font-size:16px;padding:9px 11px;border:1.5px solid var(--sj-bd2,#C9D1DD);border-radius:10px;background:var(--sj-sf,#FFFFFF)}.sjd-f textarea{resize:vertical}
.sjd-err{color:var(--sj-red-fg,#C62828);font-weight:700;font-size:14px;min-height:18px;margin:8px 0 4px}
.sjd-ft{display:flex;gap:8px;align-items:center;padding:12px 22px;border-top:1px solid var(--sj-blu-bd,#B5CDEE);background:var(--sj-sf2,#F7F9FC);flex-wrap:wrap}.sjd-ft .sp{flex:1}
.sjd-ft button{font:inherit;font-size:16px;font-weight:700;border-radius:10px;padding:10px 16px;cursor:pointer;border:1.5px solid var(--sj-bd2,#C9D1DD);background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233)}
.sjd-a.ok{background:var(--sj-grn,#2FA36B);border-color:var(--sj-grn,#2FA36B);color:var(--sj-on,#FFFFFF)}.sjd-a.cond{background:var(--sj-sf,#FFFFFF);border-color:var(--sj-amb,#E0A100);color:var(--sj-amb-fg,#8A6400)}.sjd-a.rej{background:var(--sj-sf,#FFFFFF);border-color:var(--sj-red,#D93636);color:var(--sj-red-fg,#C62828)}.sjd-a.neu{background:var(--sj-sf,#FFFFFF)}.sjd-a[disabled]{opacity:.45;cursor:not-allowed}
@media (max-width:640px){.sjd-p{width:100vw;max-height:100vh;height:100vh;border-radius:0}.sjd-kv{grid-template-columns:96px 1fr}.sjd-ft{position:sticky;bottom:0}.sjd-ft button{flex:1 1 auto}}
.sjst{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:800;line-height:1.6;white-space:nowrap}.sjst:before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.85}
.sjst.wait{background:var(--sj-amb-bg,#FFF6D6);color:var(--sj-amb-fg,#8A6400)}.sjst.prog{background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-blu-fg,#1D5FAE)}.sjst.ok{background:var(--sj-grn-bg,#E6F5EC);color:var(--sj-grn-fg,#1E7A45)}.sjst.rej{background:var(--sj-red-bg,#FDECEC);color:var(--sj-red-fg,#C62828)}.sjst.done{background:var(--sj-sf3,#EEF1F6);color:var(--sj-tx2,#4A5568)}.sjst.draft{background:var(--sj-sf3,#EEF1F6);color:var(--sj-tx2,#4A5568)}
@media print{.sjd{display:none!important}}

.sjr .sj-inb{margin-top:6px}.sjr .sj-inb .sj-bd{margin-left:auto;background:var(--sj-red,#D93636);color:var(--sj-on,#FFFFFF);border-radius:10px;padding:1px 8px;font-size:12px;font-weight:800}.sjr .sj-inb .sj-bd[hidden]{display:none}.sjm-inb{position:relative}.sjm-inb b{position:absolute;top:3px;right:1px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:var(--sj-red,#D93636);color:var(--sj-on,#FFFFFF);font-size:11px;line-height:17px;text-align:center}.sjm-inb b[hidden]{display:none}
.sji{position:fixed;inset:0;z-index:2000;font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif}.sji[hidden]{display:none}.sji-bg{position:absolute;inset:0;background:rgba(10,20,40,.35)}.sji-p{position:absolute;top:0;right:0;bottom:0;width:min(440px,100vw);background:var(--sj-sf,#FFFFFF);display:flex;flex-direction:column;box-shadow:-10px 0 40px rgba(0,0,0,.25)}.sji-h{display:flex;align-items:center;gap:8px;padding:14px 16px;border-bottom:1px solid var(--sj-blu-bd,#B5CDEE)}.sji-h b{font-size:18px;color:var(--sj-tx,#1A2233);flex:1}.sji-h button{border:1px solid var(--sj-blu-bd,#B5CDEE);background:var(--sj-sf,#FFFFFF);border-radius:8px;padding:6px 10px;font:inherit;font-size:13px;cursor:pointer;color:var(--sj-tx,#1A2233)}.sji-h .x{border:0;font-size:18px}.sji-f{display:flex;gap:6px;padding:10px 16px;flex-wrap:wrap;border-bottom:1px solid var(--sj-bd,#E1E6EE)}.sji-f button{border:1px solid var(--sj-blu-bd,#B5CDEE);background:var(--sj-sf,#FFFFFF);border-radius:16px;padding:4px 11px;font:inherit;font-size:13px;cursor:pointer;color:var(--sj-tx,#1A2233)}.sji-f button.on{background:var(--sj-navy,#14244A);color:var(--sj-on,#FFFFFF);border-color:var(--sj-blu,#1F64B8)}.sji-l{flex:1;overflow:auto}.sji-tb{display:flex;gap:0;padding:0 16px;border-bottom:1px solid var(--sj-blu-bd,#B5CDEE)}.sji-tb button{flex:1;border:0;background:none;padding:12px 8px;font:inherit;font-size:16px;font-weight:600;color:var(--sj-tx2,#4A5568);cursor:pointer;border-bottom:3px solid transparent}.sji-tb button.on{color:var(--sj-tx,#1A2233);border-bottom-color:var(--sj-blu,#1F64B8)}.sji-tb b{display:inline-block;min-width:20px;padding:0 6px;border-radius:10px;background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-tx,#1A2233);font-size:12px;margin-left:4px}.sji-tb b.y{background:var(--sj-amb,#E0A100);color:var(--sj-on,#FFFFFF)}.sji-tb b.r{background:var(--sj-red,#D93636);color:var(--sj-on,#FFFFFF)}.sji-f[hidden],[data-sjiall][hidden]{display:none!important}.sji-ah{padding:10px 16px;font-size:13px;color:var(--sj-tx2,#4A5568);background:var(--sj-sf2,#F7F9FC);border-bottom:1px solid var(--sj-bd,#E1E6EE)}.sji-c{position:relative;padding:12px 16px 12px;border-bottom:1px solid var(--sj-bd,#E1E6EE);display:flex;flex-direction:column;gap:3px}.sji-c b{font-size:14px;color:var(--sj-tx,#1A2233)}.sji-c small{font-size:13px;color:var(--sj-tx2,#4A5568);line-height:1.45}.sji-ct{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:2px}.sji-k{font-size:12px;font-weight:700;border-radius:6px;padding:2px 7px;background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-blu-fg,#1D5FAE)}.sji-k.rsk{background:var(--sj-org-bg,#FFF0E0);color:var(--sj-org-fg,#B85C00)}.sji-k.dev{background:var(--sj-sf3,#EEF1F6);color:var(--sj-tx2,#4A5568)}.sji-v{font-size:13px;font-weight:700;color:var(--sj-tx,#1A2233)}.sji-st{margin-left:auto;font-size:12px;font-weight:700;border-radius:10px;padding:2px 8px}.sji-st.y{background:var(--sj-amb-bg,#FFF6D6);color:var(--sj-amb-fg,#8A6400)}.sji-st.b{background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-blu-fg,#1D5FAE)}.sji-st.g{background:var(--sj-sf3,#EEF1F6);color:var(--sj-tx2,#4A5568)}.sji-st.r{background:var(--sj-red-bg,#FDECEC);color:var(--sj-red-fg,#C62828)}.sji-go{align-self:flex-end;margin-top:6px;border:1px solid var(--sj-blu-bd,#B5CDEE);background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233);border-radius:8px;padding:7px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.sji-go.pri{background:var(--sj-navy,#14244A);color:var(--sj-on,#FFFFFF);border-color:var(--sj-blu,#1F64B8)}.sji-r{display:flex;gap:11px;width:100%;text-align:left;padding:12px 16px;border:0;border-bottom:1px solid var(--sj-bd,#E1E6EE);background:var(--sj-sf,#FFFFFF);font:inherit;cursor:pointer;align-items:flex-start}.sji-r:hover{background:var(--sj-sf2,#F7F9FC)}.sji-r.un{background:var(--sj-blu-bg,#E8F0FB)}.sji-r .ic{flex:none;width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--sj-on,#FFFFFF);background:var(--sj-gry,#8A94A6)}.sji-r .ic.pms{background:var(--sj-blu,#1F64B8)}.sji-r .ic.rsk{background:var(--sj-org,#E07A1F)}.sji-r .ic.apv{background:var(--sj-grn,#2FA36B)}.sji-r .ic.rej{background:var(--sj-red,#D93636)}.sji-r .tx{flex:1;min-width:0}.sji-r .tx b{display:block;font-size:14px;color:var(--sj-tx,#1A2233);font-weight:600}.sji-r.un .tx b{font-weight:800}.sji-r .tx small{display:block;color:var(--sj-tx2,#4A5568);font-size:13px;margin-top:2px;white-space:pre-line;overflow:hidden;text-overflow:ellipsis;max-height:3.2em}.sji-r .tm{flex:none;font-size:12px;color:var(--sj-blu-fg,#1D5FAE);white-space:nowrap}.sji-r .dot{flex:none;width:8px;height:8px;border-radius:50%;background:var(--sj-blu,#1F64B8);margin-top:6px}.sji-r:not(.un) .dot{visibility:hidden}.sji-e{padding:40px 20px;text-align:center;color:var(--sj-tx2,#4A5568);font-size:14px;line-height:1.7}.sji-f{flex-direction:column;flex-wrap:nowrap!important;gap:8px;padding:8px 0}.sji-s,.sji-g{display:flex;gap:6px;overflow-x:auto;padding:0 16px;scrollbar-width:none}.sji-s::-webkit-scrollbar,.sji-g::-webkit-scrollbar{display:none}.sji-s button,.sji-g button{flex:none;white-space:nowrap}.sji-s button{border-radius:8px!important;font-weight:700}.sji-s button b{display:inline-block;min-width:18px;margin-left:5px;padding:0 5px;border-radius:9px;background:var(--sj-sf3,#EEF1F6);color:var(--sj-tx2,#4A5568);font-size:11.5px;text-align:center}.sji-s button b.u{background:var(--sj-red,#D93636);color:#fff}.sji-s button.on b{background:rgba(255,255,255,.22);color:#fff}.sji-g button span{opacity:.7;font-size:12px}.sji-d{padding:8px 16px 4px;font-size:12px;font-weight:800;color:var(--sj-tx2,#4A5568);background:var(--sj-sf2,#F7F9FC);border-bottom:1px solid var(--sj-bd,#E1E6EE);position:sticky;top:0;z-index:1}.sji-sv{display:inline-block;font-style:normal;font-size:11.5px;font-weight:800;color:var(--sj-navy,#14244A);background:var(--sj-blu-bg,#E8F0FB);border-radius:5px;padding:1px 6px;margin-bottom:3px}.sji-r .tx b{line-height:1.35}.sji-tg{display:flex;gap:4px;margin-bottom:3px}.sji-tg .sji-sv{margin:0}.sji-kd{font-style:normal;font-size:11.5px;font-weight:700;color:#1E7A52;background:#E6F4EE;border-radius:5px;padding:1px 6px}.sji-s2{display:flex;align-items:center;gap:6px;margin:0 16px;border:1px solid var(--sj-blu-bd,#B5CDEE);border-radius:8px;padding:0 0 0 10px;background:var(--sj-sf,#fff);color:var(--sj-tx2,#4A5568)}.sji-s2 select{flex:1;border:0!important;box-shadow:none!important;background-color:transparent!important;min-height:0!important;margin:0!important;font:inherit;font-size:14px;font-weight:700;color:var(--sj-tx,#1A2233);padding:8px 8px 8px 0;outline:0;min-width:0}.sji-s2 option.z{color:#9AA3B2}.sji-r.un .sji-sv{background:#fff;box-shadow:inset 0 0 0 1px var(--sj-blu-bd,#B5CDEE)}.sji-ft{padding:10px 16px;font-size:12px;color:var(--sj-blu-fg,#1D5FAE);border-top:1px solid var(--sj-bd,#E1E6EE)}
.sjr .sj-srch{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0 2px;padding:9px 12px;border-radius:10px;border:1px solid var(--sj-blu,#1F64B8);background:var(--sj-navy,#14244A);color:var(--sj-blu-fg,#1D5FAE);font:inherit;font-size:14px;cursor:pointer;text-align:left}.sjr .sj-srch:hover{background:var(--sj-navy2,#22396B);color:var(--sj-on,#FFFFFF)}.sjr .sj-srch span{flex:1}.sjr .sj-srch kbd{font:inherit;font-size:11px;color:var(--sj-blu-fg,#1D5FAE);border:1px solid var(--sj-blu,#1F64B8);border-radius:5px;padding:0 5px}
.sjm-sr{background:none;border:0;color:var(--sj-on,#FFFFFF);width:38px;height:38px;display:flex;align-items:center;justify-content:center;cursor:pointer}
.sjq{position:fixed;inset:0;z-index:2000;font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif}.sjq[hidden]{display:none}.sjq-bg{position:absolute;inset:0;background:rgba(15,23,42,.45)}
.sjq-p{position:relative;margin:8vh auto 0;width:min(680px,94vw);max-height:78vh;display:flex;flex-direction:column;background:var(--sj-sf,#FFFFFF);border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.3);overflow:hidden}
.sjq-i{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--sj-bd,#E1E6EE);color:var(--sj-tx2,#4A5568)}.sjq-i input{flex:1;border:0;outline:0;font:inherit;font-size:18px;padding:6px 0;color:var(--sj-tx,#1A2233);background:none}.sjq-x{border:0;background:var(--sj-sf2,#F7F9FC);border-radius:50%;width:32px;height:32px;cursor:pointer}
.sjq-l{overflow:auto;padding:6px 0 10px}.sjq-g{font-size:13px;font-weight:800;color:var(--sj-tx2,#4A5568);padding:10px 18px 4px}.sjq-g span{color:var(--sj-tx3,#6B7588);font-weight:600}
.sjq-r{display:block;width:100%;text-align:left;border:0;background:none;padding:9px 18px;cursor:pointer;font:inherit;color:var(--sj-tx,#1A2233)}.sjq-r:hover,.sjq-r.on{background:var(--sj-blu-bg,#E8F0FB)}.sjq-r b{display:block;font-size:14px;font-weight:700}.sjq-r small{display:block;font-size:13px;color:var(--sj-tx2,#4A5568)}.sjq-e{padding:24px 18px;color:var(--sj-tx2,#4A5568);font-size:14px;line-height:1.7}
@media (max-width:640px){.sjq-p{margin:0;width:100vw;max-height:100vh;height:100vh;border-radius:0}}

.sjh{max-width:1200px;color:var(--sj-tx,#1A2233)}.sjh *{box-sizing:border-box}.sjh a{text-decoration:none}.sjh button{font:inherit;color:inherit;text-align:inherit;background:none;border:0;margin:0;cursor:pointer}
.sjh-hd{display:flex;align-items:flex-end;gap:10px;margin:2px 0 16px;flex-wrap:wrap}.sjh-hd small{display:block;color:var(--sj-tx2,#4A5568);font-size:14px;font-weight:600}.sjh-hd h1{margin:2px 0 0;font-size:26px;font-weight:800;color:var(--sj-tx,#1A2233);letter-spacing:-.01em}.sjh .sp{flex:1}
.sjh .sjh-btn,.sjh-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:11px;padding:9px 15px;font-weight:800;font-size:14px;border:1.5px solid var(--sj-bd2,#C9D1DD);background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233)!important;cursor:pointer;white-space:nowrap;font-family:inherit}.sjh-btn:hover{border-color:var(--sj-blu,#1F64B8)}
.sjh .sjh-btn.pri,.sjh-btn.pri{background:var(--sj-navy,#14244A);border-color:var(--sj-blu,#1F64B8);color:var(--sj-on,#FFFFFF)!important}.sjh-btn.pri:hover{background:var(--sj-navy2,#22396B)}.sjh-btn.big{font-size:16px;padding:12px 18px;border-radius:12px}.sjh-btn.s{padding:6px 12px;font-size:14px;border-radius:9px}
.sjh-band{display:flex;align-items:center;gap:10px;border-radius:12px;padding:10px 14px;background:var(--sj-amb-bg,#FFF6D6);border:1px solid var(--sj-amb-bd,#EED68A);color:var(--sj-amb-fg,#8A6400);font-size:14px;margin:0 0 12px}.sjh-band>*{margin:0!important}
.sjh-hero{display:flex;gap:18px;align-items:center;background:var(--sj-sf,#FFFFFF);border:1px solid var(--sj-bd,#E1E6EE);border-left:6px solid var(--sj-red,#D93636);border-radius:16px;padding:18px 22px;margin:0 0 14px}.sjh-hero.y{border-left-color:var(--sj-amb,#E0A100)}.sjh-hero.g{border-left-color:var(--sj-grn,#2FA36B)}.sjh-hero.n{border-left-color:var(--sj-bd2,#C9D1DD)}.sjh-hero.b{border-left-color:var(--sj-blu,#1F64B8)}
.sjh-hero .sjh-tx{flex:1;min-width:0}.sjh-hero small{display:block;color:var(--sj-tx2,#4A5568);font-size:14px;font-weight:600}.sjh-hero b{display:block;font-size:22px;margin:4px 0;font-weight:800}.sjh-hero em{font-style:normal}.sjh-hero em.r{color:var(--sj-red-fg,#C62828)}.sjh-hero em.y{color:var(--sj-org-fg,#B85C00)}.sjh-hero .sjh-tx>span{color:var(--sj-tx2,#4A5568);font-size:14px}
.sjh-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:0 0 16px}.sjh .sjh-k>.kc{display:block;width:100%;text-align:left!important;background:var(--sj-sf,#FFFFFF);border:1px solid var(--sj-bd,#E1E6EE);border-radius:14px;padding:14px 16px;color:inherit;cursor:pointer}.sjh .sjh-k>.kc:hover{border-color:var(--sj-blu,#1F64B8)}
.sjh-k b{display:block;font-size:30px;font-weight:800;line-height:1.1}.sjh-k span{color:var(--sj-tx2,#4A5568);font-size:14px;font-weight:600}.sjh-k .t-r b{color:var(--sj-red-fg,#C62828)}.sjh-k .t-y b{color:var(--sj-org-fg,#B85C00)}.sjh-k .t-b b{color:var(--sj-blu-fg,#1D5FAE)}.sjh-k .zero b{color:var(--sj-tx3,#6B7588)}
.sjh-c{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);gap:16px;align-items:start}
.sjh-card{background:var(--sj-sf,#FFFFFF);border:1px solid var(--sj-bd,#E1E6EE);border-radius:16px;overflow:hidden;margin:0 0 16px}.sjh-card>h2{display:flex;align-items:center;gap:8px;margin:0;padding:14px 18px;font-size:16px;font-weight:800;border-bottom:1px solid var(--sj-bd,#E1E6EE);color:var(--sj-tx,#1A2233)}.sjh-card>h2 small{font-size:13px;color:var(--sj-tx2,#4A5568);font-weight:600}
.sjh-r{display:flex;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid var(--sj-bd,#E1E6EE)}.sjh-r:last-child{border-bottom:0}.sjh-r .sjh-bar{width:4px;align-self:stretch;border-radius:3px;flex:none}.sjh-r .sjh-bar.r{background:var(--sj-red,#D93636)}.sjh-r .sjh-bar.y{background:var(--sj-amb,#E0A100)}
.sjh-r .sjh-tx{flex:1;min-width:0}.sjh-r .sjh-tx b{font-size:14px;font-weight:700;word-break:keep-all}.sjh-r .sjh-tx small{display:block;color:var(--sj-tx2,#4A5568);font-size:13px;margin-top:2px;word-break:keep-all}
.sjh-r .sjh-tag{font-size:12px;font-weight:800;border-radius:6px;padding:1px 7px;margin-right:6px;background:var(--sj-blu-bg,#E8F0FB);color:var(--sj-tx,#1A2233)}.sjh-r .sjh-tag.r{background:var(--sj-org-bg,#FFF0E0);color:var(--sj-org-fg,#B85C00)}.sjh-r .sjh-tag.c{background:var(--sj-pur-bg,#F1ECFB);color:var(--sj-blu-fg,#1D5FAE)}
.sjh-r .sjh-due{font-size:13px;font-weight:800;white-space:nowrap}.sjh-r .sjh-due.r{color:var(--sj-red-fg,#C62828)}.sjh-r .sjh-due.y{color:var(--sj-org-fg,#B85C00)}.sjh-r .sjh-due.g{color:var(--sj-tx2,#4A5568)}
.sjh-empty{padding:26px 18px;text-align:center;color:var(--sj-tx2,#4A5568);font-size:14px}
.sjh .sjh-q .qi{display:flex;width:100%;text-align:left;background:var(--sj-sf,#FFFFFF);gap:12px;align-items:center;padding:12px 18px;border-bottom:1px solid var(--sj-bd,#E1E6EE);color:inherit;cursor:pointer}.sjh-q .qi:last-child{border-bottom:0}.sjh-q .qi:hover{background:var(--sj-sf2,#F7F9FC)}.sjh-q .sjh-ic{width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex:none}.sjh-q b{display:block;font-size:14px;font-weight:700}.sjh-q small{display:block;color:var(--sj-tx2,#4A5568);font-size:13px}
.sjh-x{background:var(--sj-sf,#FFFFFF);border:1px solid var(--sj-bd,#E1E6EE);border-radius:16px;margin:0 0 16px}.sjh-x>summary{padding:14px 18px;font-weight:800;font-size:16px;cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px}.sjh-x>summary::-webkit-details-marker{display:none}.sjh-x>summary::after{content:'▾';margin-left:auto;color:var(--sj-tx2,#4A5568)}.sjh-x[open]>summary::after{content:'▴'}.sjh-x>.sjh-in{padding:0 18px 18px}
.sjh-ft{color:var(--sj-tx3,#6B7588);font-size:12px;text-align:right;margin:4px 0 24px}
@media (max-width:899px){.sjh-hd>.sjh-btn{display:none}.sjh-card>h2{flex-wrap:wrap}.sjh-card>h2 .seg{flex-basis:100%;display:flex}.sjh-card>h2 .seg button{flex:1}.sjh .sjh-k>.kc{padding:10px 14px}.sjh-k b{font-size:24px}.sjh-c{grid-template-columns:1fr}.sjh-k{grid-template-columns:repeat(2,minmax(0,1fr))}.sjh-k>:first-child:nth-last-child(odd){grid-column:1/-1}.sjh-hero{flex-direction:column;align-items:stretch;padding:16px}.sjh-hero b{font-size:20px}.sjh-hd h1{font-size:22px}.sjh-r{padding:12px 14px;flex-wrap:wrap}.sjh-r .sjh-tx{flex-basis:calc(100% - 20px)}.sjh-r .sjh-due{margin-left:16px}.sjh-r .sjh-btn{margin-left:auto}}

.sjmob{display:none}
@media (max-width:899px){
 .sjm .sjt-sync{display:inline-flex!important;align-items:center;gap:6px;flex:none;height:34px!important;padding:0 11px!important;margin:0!important;border:1px solid rgba(255,255,255,.22)!important;border-radius:17px!important;background:rgba(255,255,255,.10)!important;color:#fff!important;font:700 13px 'Pretendard','Noto Sans KR',system-ui,sans-serif!important;white-space:nowrap;box-shadow:none!important;cursor:pointer}
 .sjm .sjt-sync .sjd{width:9px!important;height:9px!important;border-radius:50%!important;display:inline-block!important;background:#8A94A6;flex:none}.sjm .sjt-sync .sjd.ok{background:#3DDC84}.sjm .sjt-sync .sjd.warn{background:#FFC53D}.sjm .sjt-sync .sjd.err{background:#FF6B6B}
 .sjm .sjt-sync .tx{max-width:92px;overflow:hidden;text-overflow:ellipsis}
 .sjm-bk{display:flex;align-items:center;gap:2px;flex:none;height:34px;padding:0 11px 0 5px;border-radius:17px;background:rgba(255,255,255,.12);color:#fff!important;font-size:14px;font-weight:700}
 .sjb.sjb3 .sjb-n{position:absolute;top:0;left:calc(50% + 8px);background:var(--sj-red,#D93636);color:#fff;border-radius:9px;padding:0 6px;font-size:11px;font-weight:800;line-height:17px}.sjb.sjb3 .sjb-n[hidden]{display:none}
 .sjmob{display:block;font-family:'Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',system-ui,sans-serif}.sjmob *{box-sizing:border-box}.sjmob a{text-decoration:none}.sjmob [hidden]{display:none!important}
 .sjm{position:fixed;top:0;left:0;right:0;height:54px;z-index:950;background:var(--sj-navy,#14244A);color:var(--sj-on,#FFFFFF);display:flex;align-items:center;gap:10px;padding:0 12px;box-shadow:0 2px 8px rgba(0,0,0,.18)}html.sj-hasupd .sjm{top:46px}
 .sjm-lg i{width:34px;height:34px;border-radius:10px;background:var(--sj-amb,#E0A100);color:var(--sj-tx,#1A2233);display:flex;align-items:center;justify-content:center;font:800 17px/1 inherit;font-style:normal}
 .sjm-v{display:flex;align-items:center;gap:8px;background:var(--sj-navy2,#22396B);border:1px solid var(--sj-blu,#1F64B8);color:var(--sj-on,#FFFFFF);border-radius:22px;padding:7px 12px 7px 11px;font:inherit;font-size:16px;min-width:0;max-width:62vw}.sjm-v b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}button.sjm-v{cursor:pointer}span.sjm-v{background:none;border-color:transparent;padding-left:2px}
 .sjm-sp{flex:1}.sjm-up{background:var(--sj-amb,#E0A100);color:var(--sj-tx,#1A2233);border-radius:16px;padding:5px 10px;font-size:13px;font-weight:800;white-space:nowrap}
 .sjm-sy{display:flex;align-items:center;justify-content:center;width:34px;height:34px}.sjm .sjm-sy .sj-d{width:11px!important;height:11px!important;min-width:0!important;padding:0!important;border:0!important;border-radius:50%;background:var(--sj-blu,#1F64B8)}.sjm-sy .sj-d.ok{background:var(--sj-grn,#2FA36B)}.sjm-sy .sj-d.warn{background:var(--sj-amb,#E0A100)}.sjm-sy .sj-d.err{background:var(--sj-red,#D93636)}
 .sjb{position:fixed;left:0;right:0;bottom:0;z-index:950;background:var(--sj-sf,#FFFFFF);border-top:1px solid var(--sj-blu-bd,#B5CDEE);display:grid;grid-auto-flow:column;grid-auto-columns:1fr;padding:4px 0 calc(6px + env(safe-area-inset-bottom));box-shadow:0 -2px 10px rgba(0,0,0,.06)}
 .sjb a{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0 2px;color:var(--sj-tx2,#4A5568);font-size:13px;font-weight:600}.sjb a.on{color:var(--sj-tx,#1A2233);font-weight:800}.sjb a.on::before{content:'';position:absolute;top:-5px;left:28%;right:28%;height:3px;border-radius:0 0 3px 3px;background:var(--sj-amb,#E0A100)}
 .sjb .sj-bd{position:absolute;top:0;left:calc(50% + 8px);background:var(--sj-red,#D93636);color:var(--sj-on,#FFFFFF);border-radius:9px;padding:0 6px;font-size:11px;font-weight:800;line-height:17px}.sjb .sj-bd.y{background:var(--sj-amb,#E0A100);color:var(--sj-tx,#1A2233)}
 .sjs{position:fixed;inset:0;z-index:960}.sjs-bg{position:absolute;inset:0;background:rgba(15,23,42,.45)}.sjs-p{position:absolute;left:0;right:0;bottom:0;max-height:82vh;overflow:auto;background:var(--sj-sf,#FFFFFF);border-radius:18px 18px 0 0;padding:8px 12px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -6px 24px rgba(0,0,0,.2)}
 .sjs-h{display:flex;align-items:center;justify-content:space-between;padding:10px 6px 8px;font-size:18px;color:var(--sj-tx,#1A2233)}.sjs-h button{border:0;background:var(--sj-sf2,#F7F9FC);border-radius:50%;width:34px;height:34px;font-size:16px;cursor:pointer}
 .sjs-r{display:flex;align-items:center;gap:12px;padding:13px 12px;border-radius:12px;color:var(--sj-tx,#1A2233);font-size:16px;font-weight:700;border-bottom:1px solid var(--sj-bd,#E1E6EE)}.sjs-r.on{background:var(--sj-blu-bg,#E8F0FB);box-shadow:inset 4px 0 0 var(--sj-amb,#E0A100)}.sjs-r small{font-weight:500;color:var(--sj-tx2,#4A5568);font-size:13px}.sjs-r .sj-vn{flex:1;min-width:0}.sjs-r small.od{color:var(--sj-red-fg,#C62828);font-weight:700}.sjs-r .sj-bd{background:var(--sj-amb,#E0A100);color:var(--sj-tx,#1A2233);border-radius:10px;padding:1px 8px;font-size:12px}
 .sjs-r .sj-dt{width:11px;height:11px;border-radius:50%;background:var(--sj-bd2,#C9D1DD);flex:none}.sjs-r .sj-dt.r{background:var(--sj-red,#D93636)}.sjs-r .sj-dt.y{background:var(--sj-amb,#E0A100)}.sjs-r .sj-dt.g{background:var(--sj-grn,#2FA36B)}.sjs-r .sj-dt.b{width:auto;height:auto;background:none;color:var(--sj-blu-fg,#1D5FAE);display:flex}
}
/* ===== 도구 위쪽 탭 줄 (PC) — 방선 보고서·통계·분석도 계획정비·위험성 관리와 같은 모양 (.hd.sjt) ===== */
.sjt-id,.sjt-p{display:none}
@media(min-width:900px){
 body.rail .hd.sjt{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:6px;background:var(--sj-sf,#FFFFFF);color:var(--sj-tx,#1A2233);border-bottom:1px solid var(--sj-bd,#E1E6EE);box-shadow:0 2px 8px rgba(15,23,42,.06);padding:8px 14px;min-height:52px}
 body.rail .hd.sjt a.home{display:none}
 body.rail .hd.sjt.sub a.home{display:inline-flex;align-items:center;justify-content:center;width:auto;height:auto;background:transparent;color:var(--sj-tx,#1A2233);border:1px solid var(--sj-bd,#E1E6EE);border-radius:9px;padding:6px 12px;font-size:14px;font-weight:700;text-decoration:none}
 body.rail .hd.sjt.sub a.home::after{content:'목록';margin-left:4px}
 body.rail .hd.sjt .sjtb-ves,.sjtb-ves{display:inline-flex;align-items:center;gap:4px;margin:0 6px 0 2px;flex:none;border:1px solid var(--sj-blu-bd,#B5CDEE);background:var(--sj-sf,#FFF);border-radius:10px;padding:0 4px 0 8px;height:36px;box-sizing:border-box}.sjtb-ves>span{display:inline-flex;color:var(--sj-blu-fg,#1D5FAE)}.sjtb-ves select{border:0!important;background:transparent!important;font:inherit;font-weight:700;font-size:14px;color:var(--sj-tx,#1A2233);padding:4px 2px!important;width:auto!important;min-width:0;max-width:170px;height:30px!important;min-height:0!important;line-height:1.2!important;margin:0!important;box-shadow:none!important;cursor:pointer;outline:none!important}.sjtb-ves select:focus,.sjtb-ves select:focus-visible{outline:none!important;box-shadow:none!important;border:0!important}.sjtb-ves:focus-within{border-color:var(--sj-blu,#1F64B8);box-shadow:0 0 0 3px rgba(31,100,184,.18)}
 .vslot{display:none}@media(min-width:900px){body.rail .hd.sjt .vslot{display:inline-flex}body.rail .vsl-pc-hide{display:none!important}}
 body.rail .hd.sjt .sjt-id{display:inline-flex;align-items:center;gap:8px;padding:4px 14px 4px 2px;margin-right:6px;border-right:1px solid var(--sj-bd,#E1E6EE);font-weight:800;font-size:16px;color:var(--sj-tx,#1A2233);white-space:nowrap;flex:none}
 body.rail .hd.sjt .sjt-id i{width:28px;height:28px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-style:normal}
 body.rail .hd.sjt .sjt-id.vst i{background:#E6F4EE;color:#1E7A52}body.rail .hd.sjt .sjt-id.stat i{background:#E3F4F6;color:#0E6F7A}
 body.rail .hd.sjt .sjt-p{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;overflow-x:auto}
 body.rail .hd.sjt .sjt-p button{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;white-space:nowrap;color:var(--sj-tx,#1A2233);background:transparent;border:0;border-radius:9px;padding:8px 12px;font-size:14px;font-weight:600;line-height:1.2;cursor:pointer;font-family:inherit}
 body.rail .hd.sjt .sjt-p button:hover{background:var(--sj-sf2,#F7F9FC)}
 body.rail .hd.sjt .sjt-p button.on{background:var(--sj-navy,#14244A);color:var(--sj-on,#FFFFFF);font-weight:800}
 body.rail .hd.sjt .sjt-p button:disabled{opacity:.45;cursor:default}body.rail .hd.sjt .sjt-p button small{font-weight:400;font-size:11.5px;opacity:.8}
 body.rail .hd.sjt .tt{flex:1;min-width:0}body.rail .hd.sjt.home .tt{visibility:hidden}
 body.rail .hd.sjt .tt b{font-size:15px;font-weight:800;color:var(--sj-tx,#1A2233)}body.rail .hd.sjt .tt small{color:var(--sj-tx3,#6B7588);opacity:1;font-size:12px}
 body.rail .hd.sjt .ib{background:var(--sj-sf2,#F7F9FC);color:var(--sj-tx,#1A2233);border:1px solid var(--sj-bd,#E1E6EE);border-radius:9px;height:36px;padding:0 12px;font-size:13.5px;font-weight:700}
 body.rail .hd.sjt .sy2{display:none!important}
 body.rail .sjt-hide{display:none!important}
}
/* v99.1 휴대폰: 도구 첫 화면의 칸 고르기(방선 보고서·공무 특별점검·D.P.A / 캠페인 평가·회차 정보)를 관리대장과 같은 밑줄 탭으로 */
@media(max-width:899px){
 .seg.sjt-hide{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;border:0!important;border-radius:0!important;border-bottom:1px solid var(--line,#DDE3EC)!important;background:#fff!important;width:100vw!important;max-width:100vw!important;margin:-14px 0 14px calc(50% - 50vw)!important;padding:0 4px;box-shadow:none!important;gap:0!important}
 .seg.sjt-hide::-webkit-scrollbar{display:none}
 .seg.sjt-hide>button{flex:1 0 auto!important;background:none!important;border:0!important;border-radius:0!important;border-bottom:3px solid transparent!important;color:var(--mut,#5B6578)!important;font-weight:700!important;font-size:15px!important;padding:13px 12px 11px!important;white-space:nowrap;min-height:0!important;box-shadow:none!important;display:flex;align-items:center;justify-content:center;gap:5px}
 .seg.sjt-hide>button.on{color:var(--navy,#14244A)!important;border-bottom-color:var(--gold,#E0A100)!important;background:none!important}
 .seg.sjt-hide>button svg{width:17px;height:17px}.seg.sjt-hide>button span[style]{display:none}
 /* v100.32: 관리대장·통계 탭(.tabs.sjt-hide)도 같은 모양 — 한 줄 · 고르게 나눔 · 영문 작은 글씨 숨김 */
 .tabs.sjt-hide{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;padding:0 4px}.tabs.sjt-hide::-webkit-scrollbar{display:none}
 .tabs.sjt-hide>button{flex:1 0 auto!important;display:flex!important;align-items:center;justify-content:center;gap:5px;font-size:15px!important;font-weight:700!important;padding:13px 12px 11px!important;white-space:nowrap}
 .tabs.sjt-hide>button small,.tabs.sjt-hide>button .sh2:empty{display:none!important}
 .seg.sjt-hide>button,.tabs.sjt-hide>button{font-size:clamp(13.5px,3.9vw,15px)!important;padding-left:8px!important;padding-right:8px!important}
}
/* 위쪽 줄 오른쪽 동기화 버튼 — 모든 도구 같은 모양 (PC만 · 휴대폰은 앱 머리줄의 점) */
.sjt-sync,.sjt-gap,.sjt-sw{display:none}
@media(min-width:900px){html body header.top #nav>button{min-height:0!important;height:auto!important}}
/* 모든 도구 본문 가로 폭 통일: PC에서는 왼쪽 메뉴 옆 화면 폭을 다 씀 (도구마다 최대 폭이 달라 오른쪽에 흰 여백이 남던 것) */
@media(min-width:900px){html body main#main,html body main.two,html body main#app,html body .sjh{max-width:none!important;margin-left:0!important;margin-right:0!important}}
/* 누를 수 있는 카드·요약 칸: 마우스를 대면 살짝 떠오름 — 계획정비·위험성 홈의 요약 칸과 같은 효과 (방선 보고서·통계·분석도 같게) */
:is(.card.rc,.card.spc,.vs:not(:disabled),.kp[data-jump]){transition:transform .12s ease,box-shadow .15s ease,border-color .15s ease,background-color .15s ease}
@media(hover:hover){:is(.card.rc,.card.spc,.vs:not(:disabled),.kp[data-jump]){cursor:pointer}:is(.card.rc,.card.spc,.vs:not(:disabled),.kp[data-jump]):hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(20,36,74,.10);border-color:var(--sj-blu,#1F64B8)}
 .tl{transition:background-color .15s ease}.tl:hover{background:var(--sj-sf2,#F7F9FC)}
 .ml li[data-ship],.ml li[data-go]{cursor:pointer;transition:background-color .15s ease}.ml li[data-ship]:hover,.ml li[data-go]:hover{background:var(--sj-sf2,#F7F9FC)}}
.sjtb-id.inv i{background:var(--sj-pur-bg,#F1ECFB)!important;color:var(--sj-pur-fg,#6A3FB5)!important}.sjtb-id.cert i{background:#FFF6D6!important;color:#8A6400!important}
/* v74 할 일 숫자: 점 회색(할 일 없음) · 도구 탭 배지 */
/* v78 왼쪽 메뉴 아이콘 색 — 도구마다 한 색 (어두운 바탕 = 밝은 색 / 선택된 흰 칸 = 진한 색) */
/* v79 도구 색 한 벌 (메뉴 아이콘 · 도구 안 머리표 · 방선 화면 위 탭 · 검색 결과 표시 모두 같음)
   계획정비 청록 · 위험성 주황 · 재고 보라 · 증서 노랑 · 방선 초록 · 특별점검 산호 · D.P.A 남보라 · 통계 분홍 · 승인함 금색 · 알림 연빨강 · 검색 흰색 */
html body .sjr .sj-it[data-vsthome] .sj-ii,html body .sjr .sj-it[data-sjinb] .sj-ii{color:var(--ic)!important}html body .sjr .sj-it.on[data-vsthome] .sj-ii{color:var(--icd)!important}
.sjr .sj-it[data-vsthome=rep]{--ic:#6FD99A;--icd:#1E7A4E}.sjr .sj-it[data-vsthome=sp]{--ic:#FF9E80;--icd:#B23C17}.sjr .sj-it[data-vsthome=dp]{--ic:#A5B0FF;--icd:#3949AB}.sjr .sj-it[data-vsthome=ia]{--ic:#FFD27A;--icd:#9A6A00}
.sjr .sj-it[data-sjinb=apv]{--ic:#FFD166}.sjr .sj-it[data-sjinb=news]{--ic:#FF9A9A}
html body .sjr .sj-srch{color:#C9D6EE}html body .sjr .sj-srch>svg{color:#FFFFFF}html body .sjr .sj-srch.sj-inb>svg{color:#FF9A9A}html body .sjr .sj-srch kbd{color:#9DB3D6;border-color:#3B5A8C}
.hd.sjt .sjt-p button[data-home] svg{color:var(--icd)}.hd.sjt .sjt-p button[data-home].on svg{color:var(--ic)}
.hd.sjt .sjt-p button[data-home=rep]{--ic:#6FD99A;--icd:#1E7A4E}.hd.sjt .sjt-p button[data-home=sp]{--ic:#FF9E80;--icd:#B23C17}.hd.sjt .sjt-p button[data-home=dp]{--ic:#A5B0FF;--icd:#3949AB}.hd.sjt .sjt-p button[data-home=ia]{--ic:#FFD27A;--icd:#9A6A00}
.sjtb-id.pms i{background:#E0F7FA!important;color:#00838F!important}.sji-k.pms{background:#E0F7FA;color:#00838F}.sji-k.cert{background:#FFF6D6;color:#8A6400}
body.rail .hd.sjt .sjt-id.stat i,.sjt-id.stat i{background:#FCE8F1!important;color:#B0306A!important}
html body .sjr .sj-it[data-sjt] .sj-ii,html body .sjr .sj-flr .sj-it[data-sjt] .sj-ii{color:var(--ic,#8FB4E8)!important}html body .sjr .sj-it.on[data-sjt] .sj-ii,html body .sjr .sj-flr .sj-it.on[data-sjt] .sj-ii{color:var(--icd,#1F64B8)!important}
.sjr .sj-it[data-sjt=home]{--ic:#FFFFFF;--icd:#14244A}.sjr .sj-it[data-sjt=pms]{--ic:#4DD0E1;--icd:#00838F}.sjr .sj-it[data-sjt=rsk]{--ic:#FFA552;--icd:#C25E00}
.sjr .sj-it[data-sjt=inv]{--ic:#B9A2FF;--icd:#6A3FB5}.sjr .sj-it[data-sjt=cert]{--ic:#F5C542;--icd:#8A6400}.sjr .sj-it[data-sjt=vst]{--ic:#6FD99A;--icd:#1E7A4E}
.sjr .sj-it[data-sjt=stat]{--ic:#FF8FC0;--icd:#B0306A}.sjr .sj-it[data-sjt=reg]{--ic:#A5B0FF;--icd:#3949AB}.sjr .sj-it[data-sjt=cmp]{--ic:#FFB088;--icd:#C2410C}body.rail .hd.sjt .sjt-id.cmp i,.sjt-id.cmp i{background:#FFF0E6!important;color:#C2410C!important}body.rail .hd.sjt .sjt-id.reg i,.sjt-id.reg i{background:#E8EAFE!important;color:#3949AB!important}.sjr .sj-it[data-sjt=devices],.sjr .sj-it[data-sjt=settings]{--ic:#AEB9CC;--icd:#4A5568}
.sj-dt.n{background:var(--sj-bd2,#C9D1DD)}.sjr .sj-dt.n{background:#6B7A92}
.sjr .sj-vs .sj-bd{margin-left:auto}
.sj-tbd{position:static!important;display:inline-block!important;margin:0 0 0 6px!important;padding:0 7px!important;line-height:17px!important;height:auto!important;width:auto!important;min-width:0!important;font-size:11.5px!important;font-weight:800!important;border-radius:9px!important;background:var(--sj-red,#D93636)!important;color:#fff!important;vertical-align:1px;transform:none!important;box-shadow:none!important}
.sj-tbd.y{background:var(--sj-amb,#E0A100)!important;color:var(--sj-tx,#1A2233)!important}
/* v74 주기 경과 % (계획정비 작업 줄) — 80% 미만 초록 · 80~90 연노랑 · 90~100 노랑 · 100% 초과 빨강 */
.rb9{position:relative;display:block;width:96px;height:14px;margin-top:4px;border-radius:7px;background:var(--sj-sf3,#EEF1F6);overflow:hidden}.rb9 i{position:absolute;left:0;top:0;bottom:0;border-radius:7px}.rb9 span{position:relative;display:block;text-align:center;font-size:10.5px;font-weight:800;line-height:14px;color:var(--sj-tx,#1A2233)}
.rb9.b1 i,.bar.rb.b1 i,.chip.b9.b1 i{background:#7FCFA6}.rb9.b2 i,.bar.rb.b2 i,.chip.b9.b2 i{background:#F3D37A}.rb9.b3 i,.bar.rb.b3 i,.chip.b9.b3 i{background:var(--sj-amb,#E0A100)}.rb9.b4 i,.bar.rb.b4 i,.chip.b9.b4 i{background:var(--sj-red,#D93636)}.rb9.b4 span{color:#fff}
.jbtns [data-act=ppAdd]{margin-left:4px}
html body table.jt9 td.jbtns{display:flex!important;gap:6px;align-items:stretch;flex-wrap:wrap}html body table.jt9 td.jbtns>.btn[data-done]{flex:1 1 auto;width:auto!important}html body table.jt9 td.jbtns>[data-act=ppAdd]{flex:none;width:auto!important;margin:0}
/* v74 입력 창 공통 (모든 도구): 이전 값 = 회색 상자(고칠 수 없음) · 입력 칸 = 연한 파랑 · 지금 쓰는 칸 = 흰 바탕 + 파란 테두리 */
.sj-prev{display:flex;flex-wrap:wrap;gap:6px 18px;margin:0 0 14px;padding:10px 12px;border-radius:10px;background:var(--sj-sf3,#EEF1F6);border:1px dashed var(--sj-bd2,#C9D1DD);color:var(--sj-tx2,#4A5568)}.sj-prev span{display:flex;flex-direction:column;gap:1px;min-width:0}.sj-prev small{font-size:11.5px;color:var(--sj-mut,#6B7685)}.sj-prev b{font-size:13.5px;color:var(--sj-tx,#1A2233);font-weight:700}.sj-prev .rb9{margin-top:2px}
html body :is(.modal,.mb,.mbox,.sheet,.sjd-p,.sjx-dlg,dialog,[role=dialog]) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=search]):not([type=button]):not([type=submit]),select,textarea):not([readonly]):not(:disabled){background-color:#F5F9FF;border-color:#BCD0EC}
html body :is(.modal,.mb,.mbox,.sheet,.sjd-p,.sjx-dlg,dialog,[role=dialog]) :is(input,select,textarea):not([readonly]):not(:disabled):focus{background-color:#FFFFFF;border-color:var(--sj-blu,#1F64B8);box-shadow:0 0 0 3px rgba(31,100,184,.15);outline:0}
html body :is(.modal,.mb,.mbox,.sheet,.sjd-p,.sjx-dlg,dialog,[role=dialog]) :is(input,select,textarea):is([readonly],:disabled){background-color:var(--sj-sf3,#EEF1F6)!important;border-style:dashed!important;border-color:var(--sj-bd2,#C9D1DD)!important;color:var(--sj-tx2,#4A5568)!important;box-shadow:none!important}
@media(min-width:900px){
 body .sjt-gap{display:block;flex:1 1 auto;min-width:8px}body .sjt-sw{display:inline-flex;flex:none;margin-left:auto;padding-left:6px}
 body .sjt-sync{display:inline-flex!important;align-items:center;gap:7px;flex:none;height:36px!important;min-height:0!important;width:auto!important;line-height:1!important;padding:0 12px!important;margin:0 0 0 auto!important;border:1px solid var(--sj-bd,#E1E6EE)!important;border-radius:9px!important;background:var(--sj-sf2,#F7F9FC)!important;color:var(--sj-tx,#1A2233)!important;font:700 13.5px 'Pretendard','Noto Sans KR','Malgun Gothic',system-ui,sans-serif!important;cursor:pointer;white-space:nowrap;box-shadow:none!important}
 body .sjt-sync:hover{background:var(--sj-sf3,#EEF1F6)!important}body .sjt-sync:disabled{opacity:.7}
html body .sjtb-back{display:inline-flex;align-items:center;gap:4px;height:34px;padding:0 12px;margin-right:8px;border-radius:10px;background:var(--sj-amb-bg,#FFF6D6);border:1px solid #F0D98A;color:#8A6400!important;font-weight:800;font-size:14px;text-decoration:none!important;white-space:nowrap;flex:none}html body .sjtb-back:hover{background:#FFEFB8}
 body .sjt-sync .sjd{position:static!important;transform:none!important;width:9px!important;height:9px!important;min-width:0!important;border-radius:50%!important;background:#8A94A6;display:inline-block!important;padding:0!important;margin:0!important;flex:none}body .sjt-sync .sjd.ok{background:#2FA36B}body .sjt-sync .sjd.warn{background:#E0A100}body .sjt-sync .sjd.err{background:#D93636}
 body .sjt-sync .tx{max-width:120px;overflow:hidden;text-overflow:ellipsis}
}
/* v102.31: PC 새 모양 (시안 fleet_pc 참고) — 흰 위쪽 줄 · 파란 알약 탭 · 짙은 남색 왼쪽 줄 · 둥근 카드 · 출력에는 영향 없음 */
.sjr .sj-vk{flex:none;font-size:10.5px;font-weight:700;opacity:.7;border:1px solid currentColor;border-radius:5px;padding:0 4px;line-height:15px}
@media screen{
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) body{background:#F1F5F9}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr{background:#0F172A;border-right:1px solid #1E293B}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-it{font-size:15px;min-height:42px;border-radius:10px}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-it:not(.on):hover,html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vs:not(.on):hover{background:rgba(255,255,255,.08)!important}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr :is(.sj-it,.sj-vs).on{background:#2563EB!important;color:#fff!important;box-shadow:0 1px 3px rgba(0,0,0,.3)!important}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr :is(.sj-it,.sj-vs).on::before{display:none!important}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-it.on .sj-ii,html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-it.on .sj-lt small{color:#DBEAFE!important}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-it .sj-ii{color:#94A3B8}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vs{font-size:13.5px;min-height:32px;color:#CBD5E1}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vs.cur{background:rgba(37,99,235,.16)!important;color:#fff!important;box-shadow:inset 0 0 0 1.5px #3B82F6!important}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vk{flex:none;font-size:10.5px;font-weight:700;color:#94A3B8;background:#1E293B;border-radius:5px;padding:0 5px;line-height:17px}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vs.on .sj-vk{background:rgba(255,255,255,.2);color:#fff}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr :is(.sj-it,.sj-vs) .sj-bd{background:rgba(244,63,94,.18)!important;color:#FDA4AF!important;border:1px solid rgba(251,113,133,.3);font-size:11.5px;padding:0 7px;line-height:18px}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr :is(.sj-it,.sj-vs) .sj-bd.y{background:rgba(245,158,11,.18)!important;color:#FCD34D!important;border-color:rgba(251,191,36,.3)}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr :is(.sj-it,.sj-vs).on .sj-bd{background:#fff!important;color:#2563EB!important;border-color:#fff}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vb{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.12)}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr :is(.sj-ftl,.sj-sy){background:rgba(2,6,23,.45)}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-hd::after{background:#1E293B}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb{background:#fff;border-bottom:1px solid #E2E8F0;box-shadow:none;min-height:52px;padding:0 14px;gap:3px;align-items:center}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a{min-height:36px;border:0!important;border-radius:10px;padding:0 10px!important;margin:8px 0!important;color:#475569;font-weight:600;font-size:13.5px}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb .sjtb-i{width:auto;height:auto;background:none;box-shadow:none;color:#64748B}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a:hover{background:#F1F5F9;color:#0F172A}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a.on{background:#2563EB;color:#fff;font-weight:700;border-radius:10px;box-shadow:0 1px 2px rgba(37,99,235,.35)}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a.on .sjtb-i{background:none;color:#fff}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a .sj-bd{background:#FFE4E6;color:#BE123C;font-size:11px;padding:0 7px;line-height:18px}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a .sj-bd.y{background:#FEF3C7;color:#92400E}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a .sj-bd.g{background:#DCFCE7;color:#166534}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb a.on .sj-bd{background:rgba(255,255,255,.25);color:#fff}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjtb .sjtb-s{background:#E2E8F0;margin:16px 6px}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card{border-radius:16px;border-color:#E2E8F0;box-shadow:0 1px 2px rgba(15,23,42,.04)}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .btn{border-radius:11px;border-color:#E2E8F0}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) :is(.btn.pri,.btn.p){background:#2563EB;border-color:#2563EB;color:#fff}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) :is(.btn.pri,.btn.p):hover{background:#1D4ED8;border-color:#1D4ED8}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .seg button.on,html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .seg a.on{background:#2563EB;border-color:#2563EB;color:#fff}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjt-p button.on{background:#2563EB;border-radius:10px}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vs{gap:6px;letter-spacing:0;font-size:13px;padding:5px 8px}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .sjr .sj-vs .sj-vn{min-width:0}
}
/* v102.32: 스마트폰 홈 선박 고르기 상자 · 알림 */
.sjm-vs{flex:1;min-width:0;display:flex;align-items:center;gap:9px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:3px 10px 3px 4px;color:#fff;font:inherit;text-align:left;height:42px;box-sizing:border-box}button.sjm-vs{cursor:pointer}button.sjm-vs:active{background:rgba(255,255,255,.18)}
.sjm-vs .vi{width:32px;height:32px;border-radius:10px;background:rgba(56,189,248,.18);border:1px solid rgba(56,189,248,.3);color:#7DD3FC;display:grid;place-items:center;flex:none}.sjm-vs .vt{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}.sjm-vs small{font-size:10.5px;font-weight:700;color:#7DD3FC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sjm-vs small em{font-style:normal;font-size:9.5px;background:rgba(56,189,248,.2);color:#BAE6FD;border-radius:4px;padding:0 4px;margin-left:3px}.sjm-vs b{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.2px}.sjm-vs>svg{flex:none;color:#CBD5E1}
.sjm-bell{position:relative;flex:none;width:42px;height:42px;border-radius:14px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);color:#E2E8F0;display:grid;place-items:center;cursor:pointer}.sjm-bell b{position:absolute;top:5px;right:5px;min-width:16px;height:16px;border-radius:9px;background:#F43F5E;color:#fff;font-size:10px;font-weight:800;line-height:16px;text-align:center;padding:0 3px;box-shadow:0 0 0 2px #0B1D3A;box-sizing:border-box}
html.sj-phone .sjm{background:#0B1D3A;gap:8px}html.sj-phone .sjm .sjm-bk{height:42px;border-radius:14px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);padding:0 12px 0 8px;box-sizing:border-box}html.sj-phone .sjm>.sjm-v{flex:1;min-width:0;padding-left:4px}html.sj-phone .sjm .sjt-sync .tx{display:none}html.sj-phone .sjm .sjt-sync{position:relative;width:42px!important;height:42px!important;min-width:0;padding:0!important;justify-content:center;border-radius:14px!important;background:rgba(255,255,255,.1)!important;border:1px solid rgba(255,255,255,.16)!important;color:#E2E8F0!important}html.sj-phone .sjm .sjt-sync::before{content:'';width:20px;height:20px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5'/%3E%3C/svg%3E") center/contain no-repeat}html.sj-phone .sjm .sjt-sync .sjd{position:absolute;top:7px;right:7px;width:9px!important;height:9px!important;box-shadow:0 0 0 2px #0B1D3A}html.sj-phone .sjm .sjt-sync[data-busy]::before{animation:sjspin 1s linear infinite}@keyframes sjspin{to{transform:rotate(360deg)}}html.sj-phone .sjm:has(.sjm-vs) .sjm-sp{display:none}
/* v102.32: 스마트폰 안쪽 화면도 시안처럼 — 둥근 카드 · 연한 테두리 · 남색 주 버튼 (어둡게·야간 제외) */
@media screen{
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) body{background:#F1F5F9}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card{border-radius:20px;border-color:#E2E8F0;box-shadow:0 1px 2px rgba(15,23,42,.04)}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .btn{border-radius:14px;border-color:#E2E8F0}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.btn.pri,.btn.p){background:#0B1D3A;border-color:#0B1D3A;color:#fff}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(input:not([type=checkbox]):not([type=radio]),select,textarea){border-radius:12px}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .tag{border-radius:20px}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .sjm{background:#0B1D3A}
}
.phdd{position:fixed;z-index:1990;background:#fff;border:1px solid #E2E8F0;border-radius:18px;box-shadow:0 18px 44px rgba(15,23,42,.28);overflow:hidden;animation:phddIn .14s ease-out;font-family:'Pretendard','Noto Sans KR',system-ui,sans-serif}@keyframes phddIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}.phdd-h{font-size:11px;font-weight:800;color:#94A3B8;letter-spacing:.04em;padding:9px 14px;border-bottom:1px solid #F1F5F9}.phdd-b{max-height:min(62vh,430px);overflow-y:auto}
.phdd .phv{display:flex;align-items:center;gap:11px;padding:10px 14px;border-bottom:1px solid #F1F5F9;text-decoration:none;color:#0F172A}.phdd .phv:last-child{border-bottom:0}.phdd .phv.on{background:#F0F9FF}.phdd .phv .dt{width:9px;height:9px;border-radius:50%;flex:none;background:#10B981}.phdd .phv .dt.r{background:#F43F5E}.phdd .phv .dt.y{background:#F59E0B}.phdd .phv .tx{flex:1;min-width:0}.phdd .phv b{display:block;font-size:14.5px;font-weight:800}.phdd .phv small{display:block;font-size:11.5px;color:#64748B}.phdd .phv em.sel{font-style:normal;flex:none;font-size:11px;font-weight:800;border-radius:20px;padding:3px 9px;background:#0B1D3A;color:#7DD3FC}.phdd .phv i{font-style:normal;flex:none;font-size:11.5px;font-weight:800}.phdd .phv i.r{color:#E11D48}.phdd .phv i.y{color:#D97706}.phdd .phv i.n{color:#94A3B8}
html.sj-phone .sjm .sjm-bk span{display:none}html.sj-phone .sjm .sjm-bk{width:42px;padding:0;justify-content:center}
/* v102.33: 스마트폰 도구 안쪽 화면 — 홈과 같은 모양 (제목 · 알약 탭 · 둥근 목록 · 상태 점) */
@media screen{
html.sj-phone .seg.sjt-hide,html.sj-phone #tabs.tabs.sjt-hide{display:none!important}html.sj-phone #fship.fship,html.sj-phone .phhide{display:none!important}html.sj-phone .flt .seg{flex:1 1 100%!important;width:100%}html.sj-phone .flt .seg button{flex:1 1 0!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt:not(.sub){position:static!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt.sub{background:#F1F5F9!important}.rc.v2 .pf .pdt{display:none;font-style:normal}html.sj-phone .rc.v2 .pm{gap:4px 10px;font-size:12px}html.sj-phone .rc.v2 .pd{gap:4px}.vg .vs:only-child{grid-column:1/-1}html.sj-phone .rc.v2[data-open] .r1 .dt{display:none}html.sj-phone .rc.v2[data-open] .pf .pdt{display:inline}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .rc.v2 .r1 .nm{flex:0 1 auto;min-width:72px}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .rc.v2 .r1 .dt{flex:0 100 auto;min-width:0}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .rc.v2 .r1 .ib2{padding:0 9px;font-size:13.5px}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt{background:transparent!important;border:0!important;box-shadow:none!important;padding:14px 16px 4px!important;min-height:0!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt .tt b{font-size:21px!important;font-weight:800!important;color:#0F172A!important;letter-spacing:-.4px}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt .tt b .sj-ici{display:none}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt .tt b .en{font-size:13px!important;font-weight:700!important;color:#94A3B8!important;opacity:1!important;margin-left:6px}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt .tt small{font-size:12px!important;color:#64748B!important;font-weight:500}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.seg.sjt-hide,#tabs.tabs){display:none!important;flex-wrap:nowrap!important;gap:7px;overflow-x:auto;scrollbar-width:none;background:transparent!important;border:0!important;box-shadow:none!important;padding:8px 16px 12px!important;margin:0!important;border-radius:0!important;position:static!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.seg.sjt-hide,#tabs.tabs) button{flex:none!important;display:inline-flex;align-items:center;gap:6px;height:38px;min-height:38px!important;padding:0 14px!important;border-radius:20px!important;background:#fff!important;border:1px solid #E2E8F0!important;color:#475569!important;font-size:13.5px!important;font-weight:700!important;box-shadow:none!important;margin:0!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.seg.sjt-hide,#tabs.tabs) button.on{background:#0B1D3A!important;border-color:#0B1D3A!important;color:#fff!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.seg.sjt-hide,#tabs.tabs) button::after{display:none!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.seg.sjt-hide,#tabs.tabs) button :is(.sj-bd,.ct){position:static!important;margin:0!important;min-width:0;font-size:11px!important;font-weight:800!important;line-height:18px!important;height:18px;padding:0 7px!important;border-radius:10px!important;background:#FFE4E6!important;color:#BE123C!important;border:0!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.seg.sjt-hide,#tabs.tabs) button.on :is(.sj-bd,.ct){background:rgba(255,255,255,.22)!important;color:#fff!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) :is(.seg.sjt-hide,#tabs.tabs) button .sj-ici{margin-right:0}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;margin-bottom:14px!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo>.row{margin:0 2px 8px!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo h3{font-size:15.5px!important;font-weight:800!important;color:#0F172A}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo h3 .sj-ici{display:none}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .chip{min-width:0;height:22px;line-height:20px;padding:0 9px;border-radius:12px;font-size:12px;font-weight:800;background:#fff;border:1px solid #E2E8F0;color:#475569}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl{background:#fff;border:1px solid #E2E8F0;border-bottom-width:0;padding:13px 14px!important;gap:12px!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl:first-of-type{border-radius:18px 18px 0 0}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl:last-of-type,html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl:last-child{border-bottom-width:1px;border-radius:0 0 18px 18px}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl:only-of-type{border-radius:18px}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .ti{font-size:0!important;width:9px;height:9px;border-radius:50%;background:#F59E0B;flex:none}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .ti.err{background:#F43F5E}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .tb{color:#0F172A!important;font-size:14.5px!important;font-weight:700;line-height:1.3}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .tb small{font-weight:500;color:#64748B;font-size:12px}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl>span:last-child{color:#CBD5E1!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card{border-radius:20px!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .vg .vs{border:1px solid #E2E8F0!important;border-radius:14px!important;background:#F8FAFC!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .vg .vs b::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:#CBD5E1;margin-right:7px;vertical-align:2px}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .vg .vs.ok b::before{background:#10B981}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .vg .vs.warn b::before{background:#F59E0B}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .vg .vs.err b::before{background:#F43F5E}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .sec .chip{min-width:0;height:22px;line-height:20px;padding:0 9px;border-radius:12px;font-size:12px;font-weight:800;background:#fff;border:1px solid #E2E8F0;color:#475569}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .sec h3,html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card h3{font-weight:800;letter-spacing:-.2px}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) main>.row>.btn,html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .nbar .btn{min-height:46px;border-radius:14px!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .flt .seg{background:#E2E8F0;border:0!important;border-radius:12px!important;padding:3px;gap:2px;overflow:hidden}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .flt .seg button{background:transparent!important;border:0!important;border-radius:9px!important;color:#475569!important;font-weight:700;min-height:36px!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .flt .seg button.on{background:#fff!important;color:#0F172A!important;box-shadow:0 1px 3px rgba(15,23,42,.12)!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .kpi .kp{background:#fff!important;border:1px solid #E2E8F0!important;border-radius:16px!important;box-shadow:none!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .kpi .kp.err{background:#FFF1F2!important;border-color:#FECDD3!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .kpi .kp.err .v{color:#E11D48!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .vbc .vbr{border-radius:0;border-color:#F1F5F9!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .vbc .vbr .ar{color:#CBD5E1}
}
/* v102.33: 스마트폰 보고서 안쪽 — 파트 탭 = 둥근 칸 묶음 · 적합/부적합 = 연한 색 + 테두리 (꽉 찬 진한 색 대신) · 항목 카드 왼쪽 굵은 줄 대신 번호 색 */
@media screen{
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt.sub{padding:12px 14px 6px!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt.sub a.home{width:40px;height:40px;border-radius:13px;background:#fff;border:1px solid #E2E8F0;color:#0F172A!important;display:grid;place-items:center;flex:none;font-size:22px;text-decoration:none}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt.sub .tt b{font-size:18px!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) nav.tabs{display:flex!important;gap:3px;background:#fff!important;border:1px solid #E2E8F0!important;border-radius:16px!important;padding:4px!important;margin:4px 12px 8px!important;box-shadow:0 1px 2px rgba(15,23,42,.04)!important;overflow-x:auto;scrollbar-width:none}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) nav.tabs button{flex:1 0 auto!important;min-width:54px!important;border:0!important;border-radius:12px!important;padding:7px 6px 6px!important;font-size:14px!important;color:#475569!important;background:transparent!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) nav.tabs button small{color:#94A3B8!important;font-weight:600!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) nav.tabs button.on{background:#0B1D3A!important;color:#fff!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) nav.tabs button.on small{color:#7DD3FC!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) nav.tabs button.pxl small{color:#2563EB!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) main .chip.warn,html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .hd.sjt~div .chip.warn{background:#fff!important;border:1px solid #E2E8F0!important;color:#475569!important;font-weight:700}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .it{border-radius:18px!important;border:1px solid #E2E8F0!important;box-shadow:0 1px 2px rgba(15,23,42,.04)}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .it.done .no{background:#10B981!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .it.bad .no{background:#F43F5E!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .it.na .no{background:#94A3B8!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .yn button{border:1.5px solid #E2E8F0!important;border-radius:14px!important;font-size:16px!important;color:#64748B!important;background:#fff!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .yn button.y.on{background:#ECFDF5!important;border-color:#10B981!important;color:#047857!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .yn button.n.on{background:#FFF1F2!important;border-color:#F43F5E!important;color:#BE123C!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .yn button.x.on,html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .yn button.z.on{background:#F1F5F9!important;border-color:#94A3B8!important;color:#334155!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .it .act .btn{border-radius:12px!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .card.spc{border-left:1px solid #E2E8F0!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .itb .btn{border-radius:20px!important;border-color:#E2E8F0!important}html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .itb .btn.on{background:#0B1D3A!important;border-color:#0B1D3A!important}
html.sj-phone:not([data-sjt=dark]):not([data-sjt=night]) .prog{border-radius:8px;background:#E2E8F0}
}
/* v102.33: PC 도구 화면도 같은 규칙 — 내 할 일 = 상태 점 + 검은 글씨 · 월별 칸 = 이름 앞 점 · 개수 칩 = 흰 바탕 */
@media screen{
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl{border-bottom:1px solid #F1F5F9!important;padding:11px 4px!important;gap:12px!important}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl:last-child{border-bottom:0!important}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .ti{font-size:0!important;width:9px;height:9px;border-radius:50%;background:#F59E0B;flex:none;margin-left:4px}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .ti.err{background:#F43F5E}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .tb{color:#0F172A!important;font-weight:700}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card.todo .tl .tb small{font-weight:500;color:#64748B}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .card.todo h3 .sj-ici{display:none}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) :is(.card.todo,.sec) .chip{background:#F1F5F9!important;border:1px solid #E2E8F0!important;color:#475569!important;font-weight:800}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .vg .vs{border:1px solid #E2E8F0!important;border-radius:12px!important;background:#F8FAFC!important}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .vg .vs b::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:#CBD5E1;margin-right:7px;vertical-align:2px}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .vg .vs.ok b::before{background:#10B981}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .vg .vs.warn b::before{background:#F59E0B}html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .vg .vs.err b::before{background:#F43F5E}
html:not(.sj-phone):not([data-sjt=dark]):not([data-sjt=night]) .rc.v2 .ceoc.go{border-color:#E2E8F0!important}
}
/* v102.33: 목록 카드 공통 모양 (방선 · 특별점검 · D.P.A · 심사 · 캠페인) — 도구마다 같은 모양 */
.rc.v2 .r1{display:flex;align-items:center;gap:8px;min-width:0}.rc.v2 .r1 .nm{font-size:16px;font-weight:800;letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.rc.v2 .r1 .dt{color:#7A8499;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc.v2 .r1 .sp{flex:1}
.rc.v2 .r1 .ib2{flex:none;min-height:30px;height:30px;padding:0 9px;font-size:14px}.rc.v2 .icb{width:32px;padding:0!important;justify-content:center;background:#fff}.rc.v2 .btn.p.ib2{padding:0 14px;font-weight:700}
.rc.v2 .pbar{display:flex;gap:6px;height:6px;margin-top:12px}.rc.v2 .pbar span{background:#EDF0F4;border-radius:3px;overflow:hidden}.rc.v2 .pbar i{display:block;height:100%;border-radius:3px}
.rc.v2 .pm{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:9px;font-size:12.5px;color:#5B6578}.rc.v2 .pd{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.rc.v2 .pd i{width:7px;height:7px;border-radius:50%;display:inline-block}.rc.v2 .pd.err{color:#C2362F;font-weight:700}.rc.v2 .pd.err i{background:#D33}.rc.v2 .pd.ok{color:#1E7A4E;font-weight:700}.rc.v2 .pd.ok i{background:#1E8E4E}
.rc.v2 .pf{position:static;display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid #EEF1F5;font-size:12px;font-style:normal;color:#7A8499;white-space:normal}.rc.v2 .pf .mc{font-size:12px}.rc.v2 .mc.wl{background:none;color:#475569;font-weight:600;padding-left:2px;padding-right:0}
/* v102.37: PC 도구 안 선박 고르기 · 관리대장 탭 없앰 — 선박은 왼쪽 메뉴, 관리대장 종류는 위쪽 줄 */
html:not(.sj-phone) body.rail .hd.sjt .vslot,html:not(.sj-phone) body.rail .hd.sjt #ptabs{display:none!important}
.sjt-fc{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 6px 0 12px;border-radius:17px;background:#EFF6FF;border:1px solid #BFDBFE;color:#1D4ED8;font-weight:800;font-size:13.5px;text-decoration:none;white-space:nowrap}.sjt-fc b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#DBEAFE;color:#1D4ED8;font-size:13px}.sjt-fc:hover b{background:#1D4ED8;color:#fff}html.sj-phone .sjt-fc{display:none}
.yg .vcr{display:grid;grid-template-columns:118px minmax(0,1fr) 46px;gap:8px;align-items:center;margin:3px 0}.yg .vcn{font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yg .vct{font-size:12.5px;font-weight:800;color:#94A3B8;text-align:right}.yg .vct.ok{color:#059669}
.yg .vcc{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px}.yg .vcc button{white-space:nowrap;overflow:hidden;letter-spacing:-.2px;height:24px;border-radius:6px;border:1.5px solid transparent;font-size:11px;font-weight:800;color:#fff;padding:0;min-width:0;cursor:pointer}.yg .vcc button[disabled]{cursor:default}.yg .vcc button small{font-size:10px;opacity:.85}
.yg .vcc .v-ok{background:#2E9D62}.yg .vcc .v-pg{background:#3E7BD6}.yg .vcc .v-ms{background:#FDECEC;box-shadow:inset 0 0 0 1px #F8C9C9}.yg .vcc .v-nw{background:#FFF8E1;border-color:#F0C46A;color:#8A6400;font-size:14px}.yg .vcc .v-fu{background:#EEF1F6}
.yg .vch .vcc button.vm{height:22px;background:none;color:#94A3B8;font-size:11.5px;font-weight:700;border-radius:11px}.yg .vch .vcc button.vm:not([disabled]):hover{background:#F1F5F9;color:#0F172A}.yg .vch .vcc button.vm.on{background:#0B1D3A;color:#fff}
.yg .vcl{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:#64748B;margin-top:8px}.yg .vcl i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px}.yg .vcl .v-ok{background:#2E9D62}.yg .vcl .v-pg{background:#3E7BD6}.yg .vcl .v-ms{background:#FDECEC;box-shadow:inset 0 0 0 1px #F8C9C9}.yg .vcl .v-nw{background:#FFF8E1;border:1.5px solid #F0C46A}
html.sj-phone .yg .vcr{grid-template-columns:84px minmax(0,1fr) 34px;gap:5px}html.sj-phone .yg .vcn{font-size:12px}html.sj-phone .yg .vcc{gap:2px}html.sj-phone .yg .vcc button{height:22px;border-radius:5px}
@media(max-width:899px){.vslot{display:none!important}}`;
  /* 왼쪽 메뉴 HTML. act = home|pms|rsk|devices|settings, base = 앱 홈 기준 경로 ('' 또는 '../') */
  /* 도구 목록 (왼쪽 메뉴·휴대폰 탭·검색·알림이 같이 씀) — 재고·구매, 증서·검사는 계획정비와 같은 자료를 씀 */
  U.TOOLS = () => [['pms', U.T('계획정비', 'Maintenance'), 'pms'], ['rsk', U.T('위험성 관리', 'Risk'), 'rsk'], ['inv', U.T('재고·구매', 'Stores & purchasing'), 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8'], ['cert', U.T('증서·검사', 'Certificates & surveys'), 'M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM9 14.5 8 22l4-2 4 2-1-7.5M5 3h14'], ['vst', U.T('방선 보고서', 'Visit report'), 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9 2 2 4-4']];
  /* 도구 공개 설정 (관리자가 설정에서 정함 · 서버 sj_config 'tools'): 'admin' = 관리자만 보임. 관리자 기기는 항상 전부 보임 */
  U.toolCfg = () => { try { return JSON.parse(localStorage.getItem('sejul_tools') || '{}') || {}; } catch (e) { return {}; } };
  /* v96.2: 선박 선택 칸 — 모든 도구 같은 모양 (도구 이름 옆) · attr = 이 칸의 data- 속성 (도구마다 처리) */
  U.vesSel = (cur, attr, list) => `<label class="sjtb-ves" title="${U.T('보는 선박', 'Vessel')}"><span>${U.ic('ship', 16)}</span><select ${attr || 'data-sjvsel'} aria-label="${U.T('보는 선박', 'Vessel')}"><option value="">${U.T('전체 선박', 'All vessels')}</option>${(list || U.VES).map(n => `<option ${n === cur ? 'selected' : ''}>${U.esc(n)}</option>`).join('')}</select></label>`;
  U.TOOLDEF = { stat: 'office', reg: 'all', cmp: 'office', lib: 'office' };   /* v98: 절차·간행물 기본 = 사무실만 */   /* v97: 안전 캠페인 기본 = 사무실만 (전체 공개면 선박은 자기 배 점수·순위만) */   /* v88: 도구마다 전체 공개 · 사무실만 · 관리자만 (통계·분석은 기본 사무실만) */
  U.toolOn = k => { const off = U.role() === 'office', v = U.toolCfg()[k] || U.TOOLDEF[k] || 'all'; if (v === 'rest') return false;   /* v100.6: 휴식 = 관리자 포함 모두에게 숨김 · 백그라운드 동기화도 쉼 (자료는 그대로) */
    if (U.perm() === 'admin') return true; const m = U.me(); if (!m || m.status !== 'approved') return true; return v === 'all' || (v === 'office' && off); };
  U.lite = () => !!U.role() && !['pms', 'rsk', 'inv', 'cert'].some(U.toolOn);   /* 방선 보고서만 쓰는 화면 */
  U.canSp = () => true;   /* v75: 공무 특별점검은 모든 감독이 봄 (다른 팀은 보기 + 지적 칸 추가 — 권한은 방선 보고서 안에서) */
  U.spOwner = () => { if (U.role() !== 'office') return true; const m = U.me() || {}, t = String((m.user || {}).team || C.get('team') || '').toUpperCase(); return ['TST', 'ALL', ''].includes(t) || U.perm() === 'admin'; };
  U.vstHome = () => { try { const h = localStorage.getItem('sejul_vst_home'); return h === 'sp' && U.canSp() ? 'sp' : h === 'dp' && U.role() === 'office' ? 'dp' : h === 'ia' && (U.role() === 'office' || (U.foreign && U.foreign(C.get('vessel') || ''))) ? 'ia' : 'rep'; } catch (e) { return 'rep'; } };
  const IC_DP = 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4'; U.IC_DP = IC_DP;
  const IC_IA = 'M9 4H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1H9zM9 13l2 2 4-4'; U.IC_IA = IC_IA;   /* v101.21 내부심사 */
  /* 통계·분석 (사무실 전용 · tools/stat.html) */
  const IC_ST = 'M3 3v18h18M8 17V11M13 17V7M18 17v-4'; U.IC_ST = IC_ST; const IC_LIB = 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5zM9 7h7M9 11h5'; U.IC_LIB = IC_LIB; const IC_RG = 'M9 4H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1H9zM9 11h6M9 15h6M9 19h3'; U.IC_RG = IC_RG; U.IC_DP = IC_DP; const IC_CMP = 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.4 5.6a9 9 0 0 1 0 12.8'; U.IC_CMP = IC_CMP;
  const IC_SP = 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z', IC_APV = 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'; U.IC_SP = IC_SP;
  /* 방선 전용 아래 탭 (휴대폰·태블릿): 사무실 = 방선 · 특별점검 · 승인 · 설정 / 선박 = 방선 · 할 일 · 설정 */
  U.liteNav = (act, base, cls) => { const T = U.T, off = U.role() === 'office', h = act === 'vst' ? U.vstHome() : '', vu = base + 'tools/vst.html';
    const t = (on, attrs, label, ic, bd) => `<a class="${on ? 'on' : ''}" ${attrs}>${U.ic(ic, 22)}<span>${label}</span>${bd || ''}</a>`;
    return `<nav class="sjb ${cls || ''}">${t(h === 'rep', `href="${vu}?home=rep" data-vsthome="rep"`, T('방선', 'Visit'), U.TOOLS()[4][2])}${U.canSp() ? t(h === 'sp', `href="${vu}?home=sp" data-vsthome="sp"`, T('특별점검', 'Special'), IC_SP) : ''}${off ? t(h === 'dp', `href="${vu}?home=dp" data-vsthome="dp"`, 'D.P.A', IC_DP) + t(h === 'ia', `href="${vu}?home=ia" data-vsthome="ia"`, T('내부심사', 'Audit'), IC_IA) : ''}${t(false, 'href="#" data-sjinb="apv"', off ? T('승인', 'Approve') : T('할 일', 'To do'), IC_APV, '<b class="sjb-n" data-sjapvn hidden></b>')}${t(act === 'settings', `href="${base}index.html#settings"`, T('설정', 'Settings'), 'set')}</nav>`; };
  /* PC 왼쪽 메뉴 — 방선 전용 */
  /* v102.4 PC 위쪽 가로 도구줄 — 왼쪽은 승인함·알림·선대(선박)만, 도구는 위로 */
  U.topBar = (act, base) => { if (window.top !== window) return '';   /* v102.7: 관리대장 안에 열린 문서(창 속 창)에는 도구줄 없음 */
    const T = U.T, off = U.role() === 'office', vu = base + 'tools/vst.html', h = act === 'vst' ? U.vstHome() : '';
    const B = (() => { try { return U.toolBadges(off, '', U.topShips()); } catch (e) { return {}; } })();
    const t = (on, href, label, icon, k, bd, j) => `<a class="${on ? 'on' : ''}" href="${href}" data-tk="${j || k}"${k ? ` data-sjk="${k}"` : ''}><i class="sjtb-i">${U.ic(icon, 18)}</i><span>${label}</span>${bd || ''}</a>`;
    const VB = k => { try { const S = U.topShips(), M = { rep: 'vst', sp: 'vsp', dp: 'vdp', ia: 'via' }; return U.bdg(U.cellSum(S, [M[k]]), S.length); } catch (e) { return ''; } };   /* v102.5: 처음부터 숫자 (도구를 열기 전에도) */
    const tv = (k, label, icon) => `<a class="${h === k ? 'on' : ''}" href="${vu}?home=${k}" data-vsthome="${k}" data-tk="${k}"><i class="sjtb-i">${U.ic(icon, 18)}</i><span>${label}</span>${VB(k)}</a>`;
    /* v102.7: 맨 앞 = 현황 (왼쪽에서 선대 현황 → 선대 현황 / 선박 → 그 선박 화면) */
    const vn = off ? (C.get('view') || '') : '', hm = act === 'home' && (off || !vn);
    const L = [`<a class="${hm ? 'on' : ''}" href="${base}index.html" data-tk="home" title="${vn ? T('이 선박 현황', 'Vessel overview') : T('선대 현황', 'Fleet overview')}"><i class="sjtb-i">${U.ic('home', 18)}</i><span>${vn ? U.esc(vn) + ' ' + T('현황', 'overview') : off ? T('선대 현황', 'Fleet overview') : T('홈', 'Home')}</span></a>`, '<i class="sjtb-s"></i>', tv('rep', T('방선 보고서', 'Visit report'), U.TOOLS()[4][2])];
    if (U.canSp()) L.push(tv('sp', T('공무 특별점검', 'Special inspection'), IC_SP));
    if (off) L.push(tv('dp', T('D.P.A 방선', 'D.P.A visit'), IC_DP), tv('ia', T('내부심사', 'Internal audit'), IC_IA));
    else if (U.foreign && U.foreign(C.get('vessel') || '')) L.push(tv('ia', T('내부심사', 'Internal audit'), IC_IA));   /* v102.10: 외항선 선박 — 내부심사 결과 보기·선장 서명 */
    L.push('<i class="sjtb-s"></i>');
    /* v102.37: 관리대장 = 부적합 · 결함 · 사고를 위쪽 줄에 펼침 (결함 = 외항선이 있을 때만) · 통계·분석 / 절차·간행물은 왼쪽 메뉴로 */
    if (U.toolOn('reg')) { const S0 = (() => { try { return U.topShips(); } catch (e) { return U.VES; } })(), rt = act === 'reg' ? (new URLSearchParams(location.search).get('t') || (() => { try { return localStorage.getItem('sejul_reg_tab') || 'nc'; } catch (e) { return 'nc'; } })()) : '', RB = k => { try { return U.bdg(U.cellSum(off && S0.length > 1 ? [...S0, 'OFFICE'] : S0, [k]), S0.length); } catch (e) { return ''; } };
      L.push(t(rt === 'nc', base + 'tools/reg.html?t=nc', T('부적합 NC', 'NC'), IC_RG, '', RB('nc'), 'rnc'));
      if (U.cellOn('def') && S0.some(v => U.foreign(v))) L.push(t(rt === 'def', base + 'tools/reg.html?t=def', T('결함', 'Defects'), 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', '', RB('def'), 'rdef'));
      if (U.cellOn('acc')) L.push(t(rt === 'acc', base + 'tools/reg.html?t=acc', T('사고', 'Accidents'), 'M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8', '', RB('acc'), 'racc')); }
    U.TOOLS().slice(0, 4).filter(([k]) => U.toolOn(k)).forEach(([k, label, ic]) => L.push(t(act === k, U.toolUrl(base, k), label, ic, k, B[k])));
    if (U.toolOn('cmp')) L.push('<i class="sjtb-s"></i>');
    if (U.toolOn('cmp')) L.push(t(act === 'cmp', base + 'tools/cmp.html', T('안전 캠페인', 'Safety campaign'), IC_CMP, '', '', 'cmp'));
    document.querySelectorAll('.sjtb').forEach(x => x.remove()); queueMicrotask(U.topMove); setTimeout(U.topMove, 0);
    return `<nav class="sjtb" aria-label="${T('도구', 'Tools')}">${L.join('')}</nav>`; };
  /* v102.5: 위쪽 도구 = 왼쪽에서 고른 대상 그대로 (선대 현황 → 전체 선박 / 선박 이름 → 그 선박) — 계획정비·위험성·재고·증서는 같은 'view' 값을 씀 */
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('.sjtb a[href]'); if (!a || U.role() !== 'office') return; const n = C.get('view') || '';
    if (!/tools\/(vst|reg|stat|cmp)\.html/.test(a.getAttribute('href'))) return; const u = new URL(a.href, location.href); if (n) u.searchParams.set('ship', n); else u.searchParams.delete('ship'); a.href = u.href; }, true);
  /* 위쪽 줄은 본문 맨 앞에 (스크롤하면 위로 사라지고, 도구 머리줄은 그대로 위에 붙음) */
  U.topMove = () => { const A = [...document.querySelectorAll('.sjtb')]; if (!A.length) return; const t = A[A.length - 1]; A.slice(0, -1).forEach(x => x.remove()); if (document.body.firstElementChild !== t) document.body.insertBefore(t, document.body.firstElementChild);
    /* 줄 높이(한 줄·두 줄)를 재서 아래 머리줄 위치에 씀 */ const H = () => { const rl = document.querySelector('.sjr'); if (rl) { t.style.marginLeft = '0px'; const L = t.getBoundingClientRect().left, W = rl.getBoundingClientRect().right; t.style.marginLeft = Math.max(0, Math.round(W - L)) + 'px'; }   /* 왼쪽 줄 바로 옆부터 (도구마다 본문 들여쓰기가 달라서 재서 맞춤) */
      const h = t.offsetHeight; if (h) { document.documentElement.style.setProperty('--sjtb-h', h + 'px'); document.documentElement.classList.add('sjtb-on'); } }; H(); try { if (U._tbRO) U._tbRO.disconnect(); U._tbRO = new ResizeObserver(H); U._tbRO.observe(t); const rl = document.querySelector('.sjr'); if (rl) U._tbRO.observe(rl); } catch (e) { } };
  U.liteRail = (act, base, top) => { const T = U.T, off = U.role() === 'office', v = C.get('vessel') || '', pc = C.get('pcname') || '', h = act === 'vst' ? U.vstHome() : '', vu = base + 'tools/vst.html', m = U.me() || {}, us = m.user || {};
    const it = (on, attrs, label, icon, extra) => `<a class="sj-it ${on ? 'on' : ''}" ${attrs} title="${U.esc(label)}"><span class="sj-ii">${U.ic(icon)}</span><span class="sj-lt">${label}</span>${extra || ''}</a>`;
    const who = off ? `<div class="sj-vb" title="${U.esc(us.name || '')}"><span class="sj-vi">${U.ic('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 17)}</span><span class="sj-vt"><b>${U.esc(us.name || T('사무실', 'Office'))}</b><small>${U.esc(us.team || '')}${U.perm() === 'dpa' ? ' · D.P.A' : U.perm() === 'ceo' ? ' · C.E.O' : ''}</small></span></div>`
      : `<div class="sj-vb" title="${U.esc(v)}"><span class="sj-vi s">${U.ic('ship', 17)}</span><span class="sj-vt"><b>${v ? U.esc(v) : T('선박 미설정', 'No vessel')}</b><small>${T('선박 기기', 'Ship device')}${pc ? ' · ' + U.esc(pc) : ''}</small></span></div>`;
    const ver = U.esc(String(C.ver || '').replace(/^(\d{4})\.(\d\d)\.(\d\d)\.(\d\d)(\d\d)$/, '$2.$3 $4:$5'));
    return `<nav class="sjr sj-lite" aria-label="${T('메뉴', 'Menu')}"><div class="sj-lgr"><a class="sj-lg" href="${vu}" title="${T('방선 보고서', 'Visit report')}"><i class="sj-mk"><img src="${base}logo.svg" alt="" width="26" height="25"></i><span><b>${T('세줄선박관리', 'SEJUL Ship Mgmt')}</b><small>SEJUL FLEET APPS</small></span></a><button type="button" class="sj-min" data-sjmin aria-label="${T('메뉴 접기·펴기', 'Collapse menu')}" title="${T('메뉴 접기·펴기', 'Collapse / expand')}">${U.ic('M11 17l-5-5 5-5M18 17l-5-5 5-5', 16)}</button></div>
      ${it(false, 'href="#" data-sjinb="apv"', off ? T('승인함', 'Approvals') : T('할 일', 'To do'), IC_APV, '<b class="sj-bd y" data-sjapvn hidden></b>')}${it(false, 'href="#" data-sjinb="news"', T('알림', 'Notifications'), 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0', '<b class="sj-bd" data-sjnewn hidden></b>')}   <!-- v102.21: 승인함이 따로 있으니 알림 숫자는 새 알림만 · v102.3: 승인함·알림은 맨 위 -->
      ${top ? top : who}
      <div class="sj-ft">${U.toolOn('stat') ? it(act === 'stat', `href="${base}tools/stat.html"`, T('통계·분석', 'Analytics'), IC_ST) : ''}${U.toolOn('lib') ? it(act === 'lib', `href="${base}tools/lib.html"`, T('절차·간행물', 'Procedures'), IC_LIB) : ''}${off && U.can('admin') ? it(act === 'devices', `href="${base}index.html#devices" data-sjt="devices"`, T('계정·기기', 'Accounts & devices'), 'dev', '<span class="sj-bd y" data-sjpend hidden></span>') : ''}${it(act === 'settings', `href="${base}index.html#settings" data-sjt="settings"`, T('설정', 'Settings'), 'set')}<div class="sj-ftl"><a class="sj-sy" id="sjSync" href="${base}index.html#settings/sync"><span class="sj-d"></span><span class="sj-t">${T('서버 동기화', 'Server sync')}</span></a><a class="sj-up" href="#" data-sjupd title="${T('업데이트 확인', 'Check for updates')}"><span class="sj-ut"><span>v${ver}</span><small>${T('업데이트 확인', 'Check for updates')}</small></span></a></div></div></nav>` + U.topBar(act, base); };
  /* 방선 화면 안에서 메뉴로 보고서 ↔ 특별점검 바꿀 때는 새로 열지 않음 */
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-vsthome]'); if (!a || U.curTool() !== 'vst' || typeof window.SJ_VSTHOME !== 'function') return; e.preventDefault(); window.SJ_VSTHOME(a.dataset.vsthome); });
  U.vstHomePaint = () => { const h = U.vstHome(); document.querySelectorAll('[data-vsthome]').forEach(a => a.classList.toggle('on', a.dataset.vsthome === h)); };
  /* 숨긴 도구 화면을 주소로 열면 방선 보고서로 */
  const guard = () => { const t = U.curTool(); if (t && t !== 'vst' && U.role() && !U.toolOn(t)) location.replace(U.lite() ? 'vst.html' : '../index.html'); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', guard); else setTimeout(guard, 0);
  addEventListener('sejul-tools', () => { guard(); if (U.curTool() === 'vst') { const r = document.querySelector('.sjr'); if (r && r.classList.contains('sj-lite') !== U.lite() && !document.querySelector('.mb') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) location.reload(); } });
  U.toolOf = k => k === 'req' ? 'inv' : k === 'cls' || k === 'cal' ? 'cert' : k === 'def' || k === 'acc' ? 'reg' : 'pms';
  /* 증서·검사 '할 일' — 배지·선박 고르기·증서 홈이 같은 정의: 선급 검사(기한 초과 + 검사 기간 중) + 검교정 기한 초과 */
  U.certN = s => !s ? 0 : (s.cl != null ? s.cl : (s.O || []).filter(x => x[0] === 'cls').length) + (s.kod || 0);
  U.certTxt = s => { const T = U.T, a = s.cl != null ? s.cl : (s.O || []).filter(x => x[0] === 'cls').length, k = s.kod || 0; return a + k ? T(`선급 검사 ${a}개 / 검교정 ${k}개`, `Surveys ${a} / calibration ${k}`) : T('할 일 없음', 'Nothing due'); };
  U.certSplit = S => S.reduce((o, s) => { if (!s) return o; o.a += s.cl != null ? s.cl : (s.O || []).filter(x => x[0] === 'cls').length; o.k += s.kod || 0; return o; }, { a: 0, k: 0 });
  /* ===== 할 일 숫자 (v74) — 메뉴 배지 · 도구 탭 · 선박 이름 옆 · 선대 현황 표가 모두 같은 정의 =====
     색: 'r' 빨강 = 지금 처리할 것 (기한 초과·미결) / 'y' 노랑 = 곧 할 것 (7일 이내·승인 대기·재고 미달) / '' = 없음
     칸 P: [건수, 색, 이름, 표시만(f: 숫자에 더하지 않음 — 방선 기한)] */
  /* v100.9: 휴식 도구는 숫자·배지·선대 현황에서 빠짐 · 결함 = 관리대장 자료 (외항선만) */
  U.cellOn = k => k === 'def' || k === 'acc' || k === 'nc' ? U.toolOn('reg') : U.toolOn(k);   /* v101: 결함·사고 관리대장 = 관리대장 공개 설정대로 */
  Object.defineProperty(U, 'CELLS', { configurable: true, get: () => ['pms', 'nc', 'def', 'acc', 'rsk', 'inv', 'cert', 'vst'].filter(U.cellOn) });
  Object.defineProperty(U, 'TK', { configurable: true, get: () => { const o = {}; [['pms', ['pms']], ['reg', ['nc', 'def', 'acc']], ['rsk', ['rsk']], ['inv', ['inv']], ['cert', ['cert']], ['vst', ['vst']]].forEach(([k, L]) => { if (U.toolOn(k)) o[k] = L; }); return o; } });
  U.regDef = v => { const J = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }, a = (J('sejul_reg_vdf').rows || []).filter(r => r.st !== 'ok' && r.st !== 'x'), b = (J('sejul_reg_def').rows || []).filter(r => r.st !== 'closed');
    if (!U.foreign(v)) return null; const L = b.filter(r => r.ship === v); return { n: L.length, sp: L.filter(r => r.sp || r.w24).length }; };   /* 관리대장에 등록한 결함만 (방선 'Defect' 지적은 방선 보고서 쪽) */
  U.cellName = k => ({ nc: U.T('관리대장 NC', 'Register NC'), pms: U.T('계획정비', 'PMS'), def: U.T('결함', 'Defects'), acc: U.T('사고', 'Accidents'), rsk: U.T('위험성', 'Risk'), inv: U.T('재고', 'Stores'), cert: U.T('증서·검사', 'Surveys'), cls: U.T('선급 검사', 'Class'), cal: U.T('검교정', 'Calibration'), vst: U.T('방선', 'Visits') })[k] || k;
  U.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  U.cell = function (v, k) { const T = U.T, off = U.role() === 'office', sp = U.sum('pms'), sr = U.sum('rsk'), sv = U.sum('vst');
    const s = sp && sp.ships && sp.ships[v], c = (sp && sp.cert && sp.cert[v]) || null, r = sr && sr.v && sr.v[v], q = sv && sv.v && sv.v[v], P = [], add = (n, col, t, f) => { if (n > 0) P.push([n, col, t, f ? 1 : 0]); };
    if (k === 'pms') { if (!s || !s.n) return null; add(s.od, 'r', T('기한 초과', 'Overdue')); add(s.d7, 'y', T('7일 이내', '≤ 7 days')); }
    else if (k === 'nc') { let R; try { R = (JSON.parse(localStorage.getItem('sejul_reg_nc') || 'null') || {}).rows; } catch (e) { R = null; } if (!R) return null; const L = R.filter(r => r.ship === v && r.st !== 'ok' && r.st !== 'x' && (U._ncAll !== false || (!r.rid && !['vst', 'vstF', 'dpa'].includes(r.src))));   /* v102.4: 관리대장 숫자 = 관리대장 화면 미결 수 그대로 (방선 지적에서 나온 NC 포함) · 방선과 함께 더할 때만 겹치지 않게 뺌 */   /* v100.58: 관리대장 = 관리대장에 등록한 미결 NC 전부 (방선 보고서 숫자처럼 — 차례 상관없이) · 방선 지적에서 나온 NC는 방선 보고서 쪽 */
      add(L.filter(r => r.st === 'r').length, 'r', T('기한 지난 NC', 'Overdue NC')); add(L.filter(r => r.st !== 'r').length, 'r', T('미결 NC', 'Open NC'));
      add(R.filter(r => r.ship === v && r.st === 'ok' && r.edu && r.eduL > 0 && !r.rid).length, 'r', T('교육 기록서 서명 남은 NC', 'NC — training record signatures pending')); }   /* 종결돼도 교육 서명이 남으면 셈 */
    else if (k === 'acc') { let R; try { R = (JSON.parse(localStorage.getItem('sejul_reg_acc') || 'null') || {}).rows; } catch (e) { R = null; } if (!R) return null; const L = R.filter(r => r.ship === v && r.st !== 'closed'); add(L.filter(r => r.w24).length, 'r', T('사고 보고 24시간 경과', 'Accident report over 24 h')); add(L.filter(r => !r.w24).length, 'r', T('미결 사고', 'Open accidents')); }
    else if (k === 'def') { const d = U.regDef(v); if (!d) return null; add(d.sp, 'r', T('미결 결함 (특별 관리·24시간)', 'Open defects (special)')); add(d.n - d.sp, 'r', T('미결 결함', 'Open defects')); }
    else if (k === 'rsk') { if (!r) return null; add(r.stop, 'r', T('작업 중지 — 보완', 'Stopped — revise')); add(r.wait, 'y', T('DPA·회사 승인 대기', 'Awaiting DPA / company')); if (!off) add(r.draft, 'y', T('작성 중 위험성 평가', 'Draft RA')); }
    else if (k === 'inv') { if (!s || !s.n) return null; if (off) add(s.rq != null ? s.rq : (s.O || []).filter(x => x[0] === 'req').length, 'y', T('청구 처리 대기', 'Requisitions to process')); else add(s.low, 'y', T('최소 재고 미달', 'Below minimum')); }
    else if (k === 'cert' || k === 'cls' || k === 'cal') { const x = c || s; if (!x) return null; const a = x.cl != null ? x.cl : (x.O || []).filter(y => y[0] === 'cls').length, ao = Math.min(a, x.od || 0), kk = x.kod || 0, ko = Math.min(kk, x.kover || 0);
      if (k !== 'cal') { add(ao, 'r', T('선급 검사 기한 지남', 'Surveys overdue')); add(a - ao, 'y', T('선급 검사 기간 중', 'Surveys in window')); }
      if (k !== 'cls') { add(ko, 'r', T('검교정 기한 지남', 'Calibration overdue')); add(kk - ko, 'y', T('검교정 30일 안', 'Calibration ≤ 30 d')); } }
    else if (k === 'vst' && U.perm && U.perm() === 'ceo') { const n = ((U.sum('vst') || {}).CS || []).filter(x => x[0] === v).length; add(n, 'y', T('C.E.O 서명 차례', 'C.E.O signature')); }   /* v96.5: 대표이사 = 서명할 것만 */
    else if (k === 'vst') { if (!q) return null; add(q.over, 'r', T('기한 지난 지적', 'Findings overdue')); add((q.open || 0) - (q.over || 0), 'r', T('미결 지적', 'Open findings'));
      if (off && q.due) { const t0 = U.today(), d = (Date.parse(q.due) - Date.parse(t0)) / 864e5, lim = q.f ? 30 : 7; if (d < 0) add(1, 'r', T('방선 기한 지남', 'Visit overdue'), 1); else if (d <= lim) add(1, 'y', T('방선 기한 임박', 'Visit due soon'), 1); } }
    else if (k === 'vsp' || k === 'vdp') { if (U.perm && U.perm() === 'ceo') return null; const o = sv && sv[k === 'vsp' ? 'sp' : 'dp'] && sv[k === 'vsp' ? 'sp' : 'dp'][v]; if (!o) return null; const nm = k === 'vsp' ? T('특별점검', 'Special insp.') : 'D.P.A'; add(o.o, 'r', nm + ' ' + T('기한 지난 지적', 'findings overdue')); add(o.n - o.o, 'r', nm + ' ' + T('미결 지적', 'open findings')); }   /* v100.65 */
    else if (k === 'via') { if (!off || (U.perm && U.perm() === 'ceo')) return null; const o = sv && sv.ia && sv.ia[v]; if (!o) return null; add(o.p, 'y', T('내부심사 진행 중', 'Internal audit in progress'));
      if (o.due && !o.p) { const d = (Date.parse(o.due) - Date.parse(U.today())) / 864e5; if (d < 0) add(1, 'r', T('내부심사 기한 지남', 'Internal audit overdue'), 1); else if (d <= 30) add(1, 'y', T('내부심사 기한 임박', 'Internal audit due soon'), 1); } }
    return U.cellOf(P); };
  /* 보이는 숫자 = 가장 급한 색의 건수 (빨강이 있으면 빨강만 셈) — 나머지는 말풍선에 */
  U.cellOf = P => { const c = P.some(x => x[1] === 'r') ? 'r' : P.length ? 'y' : '', cnt = f => P.filter(x => !x[3] && f(x)).reduce((a, x) => a + x[0], 0), n = cnt(x => x[1] === c) || cnt(() => true), fl = P.some(x => x[3]); return { n, all: cnt(() => true), P, c, show: n ? String(n) : fl ? '!' : '' }; };
  /* 여러 칸·여러 선박 합치기 — 설명은 이름별로 더함 (방선 기한은 '척') */
  U.cellSum = function (ships, keys, byTool) { const M = new Map(); let any = false; const dd = false;   /* v102.4: 겹침 빼기 안 함 — 각 도구 화면 숫자 그대로 더함 */
    ships.forEach(v => keys.forEach(k => { if (k === 'nc' && dd) U._ncAll = false; let c; try { c = U.cell(v, k); } finally { U._ncAll = undefined; } if (!c) return; any = true; c.P.forEach(([n, col, t, f]) => { const key = (byTool ? U.cellName(k) + ' — ' : '') + t + '|' + col + '|' + f, o = M.get(key) || [0, col, (byTool ? U.cellName(k) + ' ' : '') + t, f]; o[0] += n; M.set(key, o); }); }));
    if (!any) return null; return U.cellOf([...M.values()].sort((a, b) => (a[1] === 'r' ? 0 : 1) - (b[1] === 'r' ? 0 : 1))); };
  U.cellTip = (c, ships) => !c ? '' : c.P.length ? c.P.map(([n, , t, f]) => f ? t + (ships > 1 ? ' ' + n + U.T('척', ' vessels') : '') : t + ' ' + n).join(' · ') : U.T('할 일 없음', 'Nothing to do');
  U.bdg = (c, ships, cls) => c && c.show ? `<span class="sj-bd ${c.c === 'y' ? 'y' : ''} ${cls || ''}" title="${U.esc(U.cellTip(c, ships))}">${c.show}</span>` : '';
  U.badgeShips = (off, v) => off ? U.VES : (v ? [v] : []);
  /* v102.6: 위쪽 도구줄 숫자 = 왼쪽에서 고른 대상 (선대 현황 = 전체 / 선박 = 그 선박만) */
  U.topShips = () => { const off = U.role() === 'office', n = off ? (C.get('view') || '') : (C.get('vessel') || ''); return off ? (n && U.VES.includes(n) ? [n] : U.VES) : (n ? [n] : []); };
  U.toolBadges = function (off, v, S0) { const S = S0 || U.badgeShips(off, v), B = {};
    Object.keys(U.TK).forEach(k => { B[k] = U.bdg(U.cellSum(k === 'reg' && off && S.length > 1 ? [...S, 'OFFICE'] : S, U.TK[k]), S.length); });
    B.more = U.bdg(U.cellSum(S, ['cert', 'vst'].filter(U.cellOn)), S.length); B.ph = U.bdg(U.cellSum(S, ['pms', 'def', 'inv', 'cert'].filter(U.cellOn)), S.length); return B; };
  /* 선박 이름 옆: 지금 도구 기준 (앱 홈·통계·설정 = 모든 도구 합계) */
  U.shipKeys = act => U.CELLS;   /* v102.4: 왼쪽 선박 숫자는 어느 도구에서나 같음 (모든 도구 합계) */
  U.shipCell = (n, act) => U.cellSum([n], U.CELLS, true);
  U.shipDot = n => { const c = U.cellSum([n], U.CELLS); return c ? c.c || 'n' : 'n'; };
  /* 이미 그려진 배지만 바꿔 칠하기 (요약이 새로 들어올 때 — 화면 다시 그리지 않음) */
  addEventListener('storage', e => { if (/^sejul_reg_(nc|def|vdf)$/.test(e.key || '')) { clearTimeout(U._bpT); U._bpT = setTimeout(() => { try { U.badgePaint(); } catch (er) { } }, 500); } });
  U.badgePaint = function () { try { const off = U.role() === 'office', v = C.get('vessel') || '', B = U.toolBadges(off, v), act = U.curTool() || 'home';
      const put = (el, html) => { if (!el) return; el.querySelectorAll(':scope > .sj-bd:not([data-sjpend]):not([data-sjinbn])').forEach(x => x.remove()); if (html) el.insertAdjacentHTML('beforeend', html); };
      const TS = U.topShips(), TB = U.toolBadges(off, '', TS); document.querySelectorAll('[data-sjk]').forEach(a => put(a, (a.closest('.sjtb') ? TB : B)[a.dataset.sjk] || ''));
      { const S = U.badgeShips(off, v), MK = { rep: 'vst', sp: 'vsp', dp: 'vdp', ia: 'via' }; document.querySelectorAll('.sjr [data-vsthome], .sjb [data-vsthome], .sjtb [data-vsthome]').forEach(a => { const k = MK[a.dataset.vsthome], S1 = a.closest('.sjtb') ? TS : S; if (k) put(a, U.bdg(U.cellSum(S1, [k]), S1.length)); }); }   /* v100.65: 방선 메뉴 [방선 보고서] [공무 특별점검] [D.P.A]에도 빨간 숫자 */
      document.querySelectorAll('.sjr .sj-vs[data-sjves]').forEach(a => { const n = a.dataset.sjves, d = a.querySelector('.sj-dt'); if (d) d.className = 'sj-dt ' + U.shipDot(n); put(a, U.bdg(U.shipCell(n, act), 1)); });
      U.tabBadges(); } catch (e) { console.warn('badgePaint', e); } };
  addEventListener('storage', e => { if (/^sejul_sum_/.test(e.key || '')) { clearTimeout(U._bpT); U._bpT = setTimeout(U.badgePaint, 300); } });
  /* 도구 안 위쪽 탭에도 같은 숫자 (계획정비 · 재고 · 증서 · 위험성 · 방선) */
  /* 계획정비·재고·증서·위험성 탭 숫자는 shell.js(CNT)가 같은 정의로 그림 — 여기서는 방선 보고서 탭만 */
  U.tabBadges = function () { const t = U.curTool(); if (t !== 'vst' || !U.role()) return; const off = U.role() === 'office', view = off ? '' : (C.get('vessel') || ''), S = view ? [view] : off ? U.VES : [];
    const set = (el, keys) => { if (!el) return; const c = U.cellSum(S, keys), h = U.bdg(c, S.length, 'sj-tbd'), old = el.querySelector(':scope > .sj-tbd'); if (old && h && old.outerHTML === h) return; if (old) old.remove(); if (h) el.insertAdjacentHTML('beforeend', h); };
    document.querySelectorAll('.hd.sjt .sjt-p button[data-home=rep]').forEach(b => set(b, ['vst'])); };
  (function () { let q = 0; const run = () => { q = 0; try { U.tabBadges(); } catch (e) { } };
    const mo = new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); });
    const st = () => { if (U.curTool() === 'vst') mo.observe(document.body, { childList: true, subtree: true }); run(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', st); else setTimeout(st, 0); })();
  /* 왼쪽 메뉴 (A안: 도구 → 선대 → 관리, 아래는 설정·동기화 한 줄 · [≪]로 아이콘만 남기기) */
  U.rail = function (act, base) { base = base || ''; const T = U.T, role = U.role(), off = role === 'office', v = C.get('vessel') || '', pc = C.get('pcname') || '', view = C.get('view') || '';
    const sp = U.sum('pms'), sr = U.sum('rsk'), B = U.toolBadges(off, off ? view : v);
    const it = (k, href, label, icon, extra, sub) => `<a class="sj-it ${act === k ? 'on' : ''}" href="${href}" title="${U.esc(label.replace(/<[^>]+>/g, ''))}" data-sjt="${k}"${U.TK[k] ? ` data-sjk="${k}"` : ''}><span class="sj-ii">${U.ic(icon)}</span><span class="sj-lt">${label}${sub ? `<small>${sub}</small>` : ''}</span>${extra || ''}</a>`;
    const sec = t => `<div class="sj-hd"><span>${t}</span></div>`;
    const fleet = () => { const ps = (sp && sp.ships) || {}, rs = (sr && sr.v) || {};
      /* 선박 이름 옆 = 지금 연 도구 기준 숫자 (앱 홈에서는 모든 도구 합계) · 점 = 모든 도구 중 가장 급한 색 (빨강·노랑·회색) */
      const sc = act !== 'settings' && act !== 'devices';   /* v102.6: 도구를 열어도 왼쪽에 고른 대상(선대 현황 / 선박) 표시 유지 */
      const row = n => `<a class="sj-vs ${view === n && sc ? 'on' : ''}" href="#" data-sjves="${U.esc(n)}" title="${U.esc(n)}"><span class="sj-dt ${U.shipDot(n)}"></span><span class="sj-vn">${U.esc(n)}</span><span class="sj-vk">${U.foreign && U.foreign(n) ? U.T('외항', 'Ocean') : U.T('내항', 'Coastal')}</span>${U.bdg(U.shipCell(n, act), 1)}</a>`;
      let vmin = false; try { vmin = localStorage.getItem('sejul_vl_min') === '1'; } catch (e) { }
      const totC = U.cellSum(U.VES, U.shipKeys(act));
      return `<div class="sj-flr"><a class="sj-it sj-fl ${sc && !view ? 'on' : ''}" href="${base}index.html" data-sjves="" data-sjt="home" title="${T('선대 현황', 'Fleet overview')}"><span class="sj-ii">${U.ic('bld')}</span><span class="sj-lt">${T('선대 현황', 'Fleet overview')}<small>${T('전체 ' + U.VES.length + '척 요약', 'All ' + U.VES.length + ' vessels')}</small></span>${vmin ? U.bdg(totC, U.VES.length) : ''}</a><button type="button" class="sj-vtg ${vmin ? 'min' : ''}" data-sjvl aria-label="${T('선박 목록 접기·펴기', 'Collapse vessel list')}" title="${T('선박 목록 접기·펴기', 'Collapse / expand vessels')}">${U.ic('m6 9 6 6 6-6', 16)}</button></div><div class="sj-vl" ${vmin ? 'hidden' : ''}>${U.VES.map(row).join('')}</div>`; };
    /* v102.1: 방선 전용(lite) 메뉴라도 사무실은 위에 선대 현황·선박 목록 */
    if (U.lite()) return U.liteRail(act, base, off ? fleet() : '') + U.mob(act, base, { off, v, view: off ? view : '', sp, sr, B }) + (setTimeout(() => U.inb && U.inb.paint(), 0), '');
    const vbox = off ? '' : `<div class="sj-vb" title="${U.esc(v)}"><span class="sj-vi s">${U.ic('ship', 17)}</span><span class="sj-vt"><b>${v ? U.esc(v) : T('선박 미설정', 'No vessel')}</b><small>${T('선박 기기', 'Ship device')}${pc ? ' · ' + U.esc(pc) : ''}</small></span></div>`;
    const tsub = '';   /* 보는 선박은 위쪽 '선대 현황' 아래에 한 번만 */
    const ver = U.esc(String(C.ver || '').replace(/^(\d{4})\.(\d\d)\.(\d\d)\.(\d\d)(\d\d)$/, '$2.$3 $4:$5'));
    return `<nav class="sjr" aria-label="${T('도구 메뉴', 'Tools')}"><div class="sj-lgr"><a class="sj-lg" href="${base}index.html" title="${T('앱 홈', 'App home')}"><i class="sj-mk"><img src="${base}logo.svg" alt="" width="26" height="25"></i><span><b>${T('세줄선박관리', 'SEJUL Ship Mgmt')}</b><small>SEJUL FLEET APPS</small></span></a><button type="button" class="sj-min" data-sjmin aria-label="${T('메뉴 접기·펴기', 'Collapse menu')}" title="${T('메뉴 접기·펴기', 'Collapse / expand')}">${U.ic('M11 17l-5-5 5-5M18 17l-5-5 5-5', 16)}</button></div>
      <button class="sj-srch" data-sjsearch type="button" title="${T('검색', 'Search')} (Ctrl K)">${U.ic('M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z', 17)}<span>${T('검색', 'Search')}</span><kbd>Ctrl K</kbd></button><button class="sj-srch sj-inb" data-sjinb type="button" title="${T('알림함', 'Inbox')}">${U.ic('M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0', 17)}<span>${T('알림함', 'Inbox')}</span><b class="sj-bd" data-sjinbn hidden></b></button>${vbox}
      ${off ? fleet() : it('home', base + 'index.html', T('홈 · 오늘 할 일', 'Home · Today'), 'home')}   <!-- v102.4: 도구는 위쪽 가로줄 (U.topBar) · 계정·기기도 위쪽 오른쪽 -->
      <div class="sj-ft">${U.toolOn('stat') ? it('stat', base + 'tools/stat.html', T('통계·분석', 'Analytics'), IC_ST) : ''}${U.toolOn('lib') ? it('lib', base + 'tools/lib.html', T('절차·간행물', 'Procedures'), IC_LIB) : ''}${off && U.can('admin') ? it('devices', base + 'index.html#devices', T('계정·기기', 'Accounts & devices'), 'dev', '<span class="sj-bd y" data-sjpend hidden></span>') : ''}${it('settings', base + 'index.html#settings', T('설정', 'Settings'), 'set')}<div class="sj-ftl"><a class="sj-sy" id="sjSync" href="${base}index.html#settings/sync"><span class="sj-d"></span><span class="sj-t">${T('서버 동기화', 'Server sync')}</span></a><a class="sj-up" href="#" data-sjupd title="${T('업데이트 확인', 'Check for updates')}"><span class="sj-ut"><span>v${ver}</span><small>${T('업데이트 확인', 'Check for updates')}</small></span></a></div></div></nav>` + U.topBar(act, base) + U.mob(act, base, { off, v, view, sp, sr, B }) + (setTimeout(() => U.inb && U.inb.paint(), 0), ''); };
  /* 메뉴 접기: 기기마다 기억 */
  U.railMin = on => { try { if (on == null) on = localStorage.getItem('sejul_rail_min') === '1'; else localStorage.setItem('sejul_rail_min', on ? '1' : '0'); } catch (e) { } document.documentElement.classList.toggle('sj-railmin', !!on); };
  /* 사무실 선박 목록 접기 (선대 현황 옆 ⌄) */
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sjvl]'); if (!b) return; e.preventDefault(); const vl = document.querySelector('.sjr .sj-vl'); if (!vl) return; vl.hidden = !vl.hidden; b.classList.toggle('min', vl.hidden); try { localStorage.setItem('sejul_vl_min', vl.hidden ? '1' : '0'); } catch (x) { } });
  U.railMin(); document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-sjmin]')) { e.preventDefault(); U.railMin(!document.documentElement.classList.contains('sj-railmin')); } });
  /* ================= 공통 홈 틀 (앱 홈 · 계획정비 홈 · 위험성 관리 홈이 같이 씀) ================= */
  /* 도구 주소: 재고·구매·증서·검사는 계획정비와 같은 파일 (tools/pms.html?sub=inv) — 앱 크기 절약 */
  U.toolUrl = (base, tool, q) => (base || '') + 'tools/' + (tool === 'inv' || tool === 'cert' ? 'pms.html?sub=' + tool + (q ? '&' + q : '') : tool + '.html' + (q ? '?' + q : ''));
  U.curTool = () => { const m = /\/tools\/(\w+)\.html/.exec(location.pathname); if (!m) return ''; return m[1] === 'pms' ? (new URLSearchParams(location.search).get('sub') || 'pms') : m[1]; };
  U.goHref = (base, tool, o) => U.toolUrl(base, tool, o ? 'go=' + encodeURIComponent(JSON.stringify(o)) : '');
  /* 링크(href) 또는 도구 안 동작(data-*) — 도구 안 동작은 button으로 (주소가 #으로 바뀌지 않게) */
  const el = (o, cls, inner) => o.href ? `<a class="${cls}" href="${o.href}">${inner}</a>` : `<button type="button" class="${cls}" ${Object.entries(o.d || {}).map(([k, v]) => `data-${k}="${U.esc(v)}"`).join(' ')}>${inner}</button>`;
  const tagL = () => ({ p: U.T('계획정비', 'PMS'), r: U.T('위험성', 'Risk'), c: U.T('증서·검사', 'Surveys'), i: U.T('재고·구매', 'Stores') });
  U.H = {
    page: o => `<div class="sjh-hd"><div><small>${o.kicker || ''}</small><h1>${o.title}</h1></div><span class="sp"></span>${o.actions || ''}</div>`,
    btn: (label, o, pri) => el(o, 'sjh-btn ' + (pri ? 'pri' : ''), label),
    band: html => html ? `<div class="sjh-band">${html}</div>` : '',
    hero: o => `<div class="sjh-hero ${o.tone || 'n'}"><div class="sjh-tx"><small>${o.kicker || ''}</small><b>${o.title}</b><span>${o.sub || ''}</span></div>${o.btn ? el(o.btn, 'sjh-btn pri big', o.btn.label) : ''}</div>`,
    kpis: arr => `<div class="sjh-k">${arr.map(k => el(k, 'kc ' + (k.tone ? 't-' + k.tone : '') + ' ' + (k.n ? '' : 'zero'), `<b>${k.n == null ? '—' : k.n}</b><span>${k.label}</span>`)).join('')}</div>`,
    rows: (list, o) => { o = o || {}; const TL = tagL(); return list.length ? list.map(x => `<div class="sjh-r"><span class="sjh-bar ${x.bar || ''}"></span><span class="sjh-tx"><span>${o.tags && x.k ? `<span class="sjh-tag ${x.k}">${TL[x.k] || ''}</span>` : ''}<b>${U.esc(x.t)}</b></span>${x.sub ? `<small>${U.esc(x.sub)}</small>` : ''}</span>${x.due && x.due[1] ? `<span class="sjh-due ${x.due[0]}">${U.esc(x.due[1])}</span>` : ''}${x.act ? el(x, 'sjh-btn s', U.esc(x.act)) : ''}</div>`).join('') : `<div class="sjh-empty">${o.empty || '✅ ' + U.T('지금 처리할 일이 없습니다.', 'Nothing to do right now.')}</div>`; },
    card: (title, inner, right) => `<section class="sjh-card"><h2>${title}<span class="sp"></span>${right || ''}</h2>${inner}</section>`,
    quick: arr => `<div class="sjh-q">${arr.map(q => el(q, 'qi', `<span class="sjh-ic" style="background:${q.bg};color:${q.fg}">${U.ic(q.ic, 20)}</span><span><b>${q.t}</b><small>${q.sub || ''}</small></span>`)).join('')}</div>`,
    extra: (title, inner, id) => `<details class="sjh-x" ${id ? `id="${id}"` : ''}><summary>${title}</summary><div class="sjh-in">${inner}</div></details>`,
    cols: (main, side) => `<div class="sjh-c"><div>${main}</div><div>${side}</div></div>`,
    foot: t => t ? `<div class="sjh-ft">${t}</div>` : ''
  };
  /* 선박 한 척의 '처리할 일' (요약에서) — base: 앱 홈 '' · 도구 '../' */
  U.items = function (v, base) { const T = U.T, sp = U.sum('pms'), sr = U.sum('rsk'), out = [], g = (t, o) => U.goHref(base, t, o);
    const s = sp && sp.ships && sp.ships[v];
    if (s) { if (s.od) out.push({ k: 'p', pd: 1, bar: 'r', due: ['r', T('초과', 'Overdue')], t: T(`기한 초과 작업 ${s.od}건`, `${s.od} overdue jobs`), sub: (s.cri ? T(`중요장비 ${s.cri}건 포함 · `, `${s.cri} critical · `) : '') + T(`장비 ${(s.E || {}).od || 0}대`, `${(s.E || {}).od || 0} equipment`), act: T('목록 보기', 'View'), href: g('pms', { attrs: { v9due: 'od' } }) });
      if (s.d7) out.push({ k: 'p', pd: 1, bar: 'y', due: ['y', T('7일 이내', '≤ 7 days')], t: T(`7일 안에 할 작업 ${s.d7}건`, `${s.d7} jobs due in 7 days`), sub: T(`장비 ${(s.E || {}).d7 || 0}대`, `${(s.E || {}).d7 || 0} equipment`), act: T('목록 보기', 'View'), href: g('pms', { attrs: { v9due: 'd7' } }) });
      (s.S || []).forEach(([k, id, what, tx]) => out.push({ k: k === 'cls' ? 'c' : k === 'req' ? 'i' : 'p', bar: k === 'cls' ? 'y' : '', due: ['g', ''], t: what, sub: tx, act: T('열기', 'Open'), href: g(U.toolOf(k), { attrs: { opsk: k, opsid: id } }) }));
      if (s.def) out.push({ k: 'p', bar: s.defA ? 'r' : '', due: ['g', ''], t: T(`미결 결함 ${s.def}건`, `${s.def} open defects`), sub: s.defA ? T(`특별 관리 ${s.defA}건`, `${s.defA} special`) : T('결함 보고 진행 중', 'In progress'), act: T('결함', 'Defects'), href: g('reg', { t: 'def' }) });
      if (s.low) out.push({ k: 'p', bar: '', due: ['g', '—'], t: T(`재고 부족 ${s.low}품목`, `${s.low} items below minimum`), sub: T('최소 재고 아래 — 청구서에 담기', 'Below minimum stock — add to a requisition'), act: T('청구서', 'Requisition'), href: g('inv', { hash: '#/spares' }) }); }
    const r = sr && sr.v && sr.v[v];
    if (r) { const lab = { draft: T('작성 중 위험성 평가', 'Draft RA'), wait: T('DPA 승인 대기', 'Awaiting DPA'), stop: T('작업 중지 — 보완 필요', 'Stopped — revise'), mocw: T('MoC 회사 승인 대기', 'MoC awaiting approval') };
      (r.items || []).forEach(([k, id, tx]) => out.push({ k: 'r', bar: k === 'stop' ? 'r' : k === 'wait' || k === 'mocw' ? 'y' : '', due: ['g', ''], t: lab[k] || k, sub: tx, act: T('열기', 'Open'), href: g('rsk', { attrs: k === 'mocw' ? { a: 'open', k: 'moc', id } : { a: 'open', k: 'ra', id } }) }));
      if (r.act) out.push({ k: 'r', bar: 'y', due: ['y', T('작업 중', 'Active')], t: T(`작업 중 PTW ${r.act}건`, `${r.act} active permits`), sub: T('작업 종료 후 허가서 마감', 'Close permits after work'), act: T('보기', 'View'), href: g('rsk', { attrs: { a: 'kpiGo', v: 'ptwList:act' } }) }); }
    return out; };
  /* 영문 대문자 작업·품목 이름을 읽기 쉬운 문장형으로 (표시만 — 자료는 그대로). 약어·번호는 대문자 유지 */
  const ACR = new Set('AIS VHF UHF MF HF GPS DGPS GMDSS EPIRB SART ECDIS ARPA BNWAS VDR SSAS LRIT NAVTEX AMS ME AE GE FW SW LO FO DO HFO MGO MDO IG IGS UPS CO2 O2 H2S LEL UEL VOC UV PTW OWS STP ODME PV CCR ECR ER MSB ESB EM ACB MCCB RPM DC AC LED CPP PRV FFA LSA SCBA EEBD BWTS BWMS UMS ICCP ISO SOLAS MARPOL KR IMO IMPA OCM PMS CRI SFI TBT CCTV PA GSP PSC VFD HP LP HT LT RO UTI ROB SOPEP SMS DPA DSC PLC AVR ATS MOB GMT UTC NO'.split(' '));
  U.sc = t => { t = String(t || ''); if (!/[A-Z]{3}/.test(t) || /[a-z]/.test(t)) return t;
    let first = true; return t.replace(/[A-Za-z][A-Za-z0-9'./&-]*/g, w => { const bare = w.replace(/[^A-Za-z0-9]/g, '').toUpperCase(); let o;
      if (/\d/.test(w) || ACR.has(bare) || /^[A-Z]\/[A-Z]$/.test(w) || /^(NO|N)\.\d*/.test(w)) o = w; else o = w.toLowerCase(); if (first) { o = o.charAt(0).toUpperCase() + o.slice(1); first = false; } return o; }); };
  /* 휴대폰 작업 줄: 장비 이름 먼저(굵게), 작업은 둘째 줄(2줄까지) · 같은 장비·같은 기한은 묶어서 보여 줌 (기록은 하나씩) */
  U.jobRow = x => { const T = U.T, m = U.sc(x.j.mach || x.j.equip || ''), d = U.sc(x.j.desc || x.j.code); return { t: m || d, s: (m ? d + ' · ' : '') + T('기한', 'due') + ' ' + (x.s.due || '-'), g: (x.j.mach || '') + '|' + (x.s.due || ''), gt: m, ct: d, cs: x.j.code }; };
  U.phRows = (L, attr) => { const T = U.T, esc = U.esc, chev = U.ic('M9 18l6-6-6-6', 18), out = [];
    const one = (x, t, s2, cls) => { const a = !attr ? '' : attr.endsWith('data-id') ? `${attr}="${esc(x.id)}"` : `${attr}="${esc(x.id)}"`, tag = attr ? 'button type="button"' : 'div', end = attr ? 'button' : 'div';
      return `<${tag} class="sjph-r ${cls || ''} ${attr ? '' : 'sjpp-ro'}" role="listitem" ${a}><span class="tx"><b>${esc(t)}</b>${s2 ? `<small>${esc(s2)}</small>` : ''}</span>${x.bd ? `<span class="bd ${x.bc || 'n'}">${esc(x.bd)}</span>` : ''}${attr ? chev : ''}</${end}>`; };
    for (let i = 0; i < L.length;) { let j = i + 1; if (L[i].g) while (j < L.length && L[j].g === L[i].g) j++;
      if (j - i >= 2) { out.push(`<div class="sjph-g"><b>${esc(L[i].gt || '')}</b><small>${j - i}${T('건 · 같은 기한 — 하나씩 기록', ' jobs · same due date — record each')}</small></div>`); for (let k = i; k < j; k++) out.push(one(L[k], L[k].ct, L[k].cs, 'sub')); }
      else out.push(one(L[i], L[i].t, L[i].s)); i = j; }
    return out.join(''); };
  /* 계획정비 공통: 오늘 할 일 카드·숫자 카드 */
  U.pmsHero = (s, v, d, off) => { const T = U.T, n = s ? (s.od || 0) + (s.d7 || 0) : 0;
    return U.H.hero(!s || !s.n ? { tone: 'n', kicker: T('오늘 할 일', 'Today') + ' · ' + U.esc(v), title: s ? T('아직 등록된 작업이 없습니다', 'No jobs registered yet') : T('⏳ 자료를 모으는 중입니다', '⏳ Gathering data'), sub: s ? T('선박 기기가 승인되면 계획정비 자료가 자동으로 들어옵니다.', 'Vessel data arrives once a ship device is approved.') : T('잠시 후 자동으로 표시됩니다.', 'Shown automatically in a moment.') }
      : { tone: n ? (s.od ? 'r' : 'y') : 'g', kicker: T('오늘 할 일', 'Today') + ' · ' + U.esc(v), title: n ? `${T('기한 초과', 'Overdue')} <em class="r">${s.od}</em> · ${T('7일 이내', '≤ 7 days')} <em class="y">${s.d7}</em>` : '✅ ' + T('급한 작업이 없습니다', 'Nothing urgent'), sub: n ? T('작업을 누르고 실시 기록을 입력하면 목록에서 빠집니다.', 'Open a job and record it to clear it.') : T('30일 이내 작업은 작업 목록에서 미리 볼 수 있습니다.', 'See upcoming jobs in the job list.'), btn: Object.assign({ label: n && !off ? T('바로 실시 입력 →', 'Record now →') : n ? T('기한 초과 작업 보기 →', 'View overdue →') : T('작업 목록 →', 'Job list →') }, d(n ? 'od' : 'd30')), ...(off && n ? { sub: T('실시 기록은 선박에서 입력합니다. 사무실은 진행 상황을 확인합니다.', 'Records are entered on board; the office monitors progress.') } : {}) }); };
  U.pmsKpis = (s, d, h, noTop) => { const T = U.T; return U.H.kpis([{ n: s && s.od, label: T('기한 초과', 'Overdue'), tone: 'r', ...d('od') }, { n: s && s.d7, label: T('7일 이내', '≤ 7 days'), tone: 'y', ...d('d7') }, { n: s && s.d30, label: T('30일 이내', '≤ 30 days'), ...d('d30') }, { n: s && s.def, label: T('미결 결함', 'Open defects'), tone: s && s.defA ? 'r' : '', ...h('defects') }, { n: s && s.low, label: T('재고 부족', 'Low stock'), ...h('spares') }].slice(noTop ? 2 : 0)); };
  U.rskKpis = (r, d) => { const T = U.T; r = r || {}; return U.H.kpis([{ n: r.draft, label: T('작성 중 위험성 평가', 'Draft RA'), ...d('raList:draft') }, { n: r.wait, label: T('DPA·회사 승인 대기', 'Awaiting approval'), tone: 'y', ...d('raList:wait') }, { n: r.stop, label: T('작업 중지(불가)', 'Stopped'), tone: 'r', ...d('raList:stop') }, { n: r.act, label: T('작업 중 PTW', 'Active PTW'), tone: 'b', ...d('ptwList:act') }, { n: r.moc, label: T('진행 중 MoC', 'Open MoC'), ...d('mocList:open') }]); };

  /* ================= 앱 전체 검색 (Ctrl+K · /) ================= */
  U.search = (function () { let box, res = [], sel = 0;
    const base = () => /\/tools\//.test(location.pathname) ? '../' : '';
    const idx = k => { try { return JSON.parse(localStorage.getItem('sejul_idx_' + k) || 'null'); } catch (e) { return null; } };
    const vessels = () => { const off = U.role() === 'office', v = off ? (C.get('view') || '') : (C.get('vessel') || ''); const all = new Set([...Object.keys((idx('pms') || {}).v || {}), ...Object.keys((idx('rsk') || {}).v || {})]); return off ? [...(v ? [v] : []), ...[...all].filter(x => x !== v && x !== '—').sort()] : [v]; };
    function find(q) { const T = U.T, Q = q.trim().toLowerCase(); if (Q.length < 2) return []; const P = (idx('pms') || {}).v || {}, R = (idx('rsk') || {}).v || {}, out = [], hit = (...a) => a.join(' ').toLowerCase().includes(Q);
      const rskK = { ra: T('위험성 평가', 'RA'), ptw: 'PTW', moc: 'MoC', rir: T('식별 보고', 'Risk ID') };
      vessels().forEach(v => { const p = P[v] || {}, r = R[v] || [];
        (p.e || []).forEach(([id, n, sfi, mk]) => { if (hit(id, n, sfi, mk)) out.push({ g: 'e', v, t: n, s: `${sfi} · ${id}${mk ? ' · ' + mk : ''}`, tool: 'pms', o: { hash: '#/jobs', attrs: { sjfn: 'openEquip', arg: id } } }); });
        (p.j || []).forEach(([c, d, eq, pid]) => { if (hit(c, d, pid)) out.push({ g: 'j', v, t: d, s: `${pid || c} · ${eq || ''}`, tool: 'pms', o: { attrs: { sjfn: 'openJob', arg: c } } }); });
        (p.d || []).forEach(([id, no, t, cl]) => { if (hit(no, t)) out.push({ g: 'd', v, t: (no ? no + ' ' : '') + t, s: cl ? T('종결', 'Closed') : T('진행 중', 'Open'), tool: 'pms', o: { hash: '#/defects', attrs: { sjfn: 'openDefect', arg: id } } }); });
        (p.s || []).forEach(([id, n, pno, im]) => { if (hit(n, pno, im)) out.push({ g: 's', v, t: n, s: [pno, im ? 'IMPA ' + im : ''].filter(Boolean).join(' · '), tool: 'inv', o: { hash: '#/spares', attrs: { act: 'spEdit', id } } }); });
        (p.r || []).forEach(([id, no, it, st]) => { if (hit(no, it)) out.push({ g: 'q', v, t: no, s: it, tool: 'inv', o: { hash: '#/spares' } }); });
        r.forEach(([k, id, no, t]) => { if (hit(no, t, rskK[k])) out.push({ g: 'r', v, t: `${rskK[k]} ${no} ${t}`, s: '', tool: 'rsk', o: { attrs: { a: 'open', k, id } } }); }); });
      return out; }
    const GL = () => ({ e: U.T('장비', 'Equipment'), j: U.T('작업', 'Jobs'), d: U.T('결함', 'Defects'), s: U.T('인벤토리 품목', 'Inventory'), q: U.T('청구서', 'Requisitions'), r: U.T('위험성 관리', 'Risk') });
    function paint() { const T = U.T, q = box.querySelector('input').value, L = find(q), G = GL(), off = U.role() === 'office', cur = off ? C.get('view') : C.get('vessel'); res = [];
      const by = {}; L.forEach(x => (by[x.g] = by[x.g] || []).push(x));
      const html = Object.keys(G).filter(g => by[g]).map(g => { const a = by[g], shown = a.slice(0, 6); return `<div class="sjq-g">${G[g]} <span>${a.length}</span></div>` + shown.map(x => { res.push(x); return `<button class="sjq-r ${res.length - 1 === sel ? 'on' : ''}" data-sjqi="${res.length - 1}"><b>${U.esc(x.t)}</b><small>${U.esc(x.s)}${off && x.v !== cur ? ` · 🚢 ${U.esc(x.v)}` : ''}</small></button>`; }).join(''); }).join('');
      box.querySelector('.sjq-l').innerHTML = q.trim().length < 2 ? `<div class="sjq-e">${T('두 글자 이상 입력하세요 — 장비·작업·결함·품목·청구서·위험성 평가·PTW를 한 번에 찾습니다.', 'Type 2+ characters — searches equipment, jobs, defects, items, requisitions, RA and PTW.')}${(idx('pms') || idx('rsk')) ? '' : '<br>' + T('⏳ 검색 목록을 만드는 중입니다 — 잠시 후 다시 시도하세요.', '⏳ Building the search list — try again shortly.')}</div>` : html || `<div class="sjq-e">${T('찾는 항목이 없습니다.', 'No results.')}</div>`; }
    function goRes(x) { if (!x) return; const off = U.role() === 'office'; if (off && x.v && C.get('view') !== x.v) C.set('view', x.v); close();
      const here = U.curTool() === x.tool;
      if (here && !(off && x.v)) { if (x.o.hash) location.hash = x.o.hash; if (x.o.attrs) setTimeout(() => { const b = document.createElement('button'); b.hidden = true; Object.entries(x.o.attrs).forEach(([k, v]) => b.setAttribute('data-' + k, v)); document.body.appendChild(b); b.click(); b.remove(); }, x.o.hash ? 300 : 0); return; }
      location.href = U.goHref(base(), x.tool, Object.assign({}, x.o, off ? { view: x.v } : {})); }
    function open() { if (!box) { box = document.createElement('div'); box.className = 'sjq'; box.innerHTML = `<div class="sjq-bg"></div><div class="sjq-p" role="dialog" aria-label="${U.T('앱 전체 검색', 'Search')}"><div class="sjq-i">${U.ic('M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z', 20)}<input type="search" placeholder="${U.T('장비 · 작업 · 결함 · 품목 · 청구서 · 위험성 평가 찾기', 'Search equipment, jobs, defects, items, RA…')}" autocomplete="off"><button class="sjq-x" aria-label="${U.T('닫기', 'Close')}">✕</button></div><div class="sjq-l"></div></div>`;
        document.body.appendChild(box); const inp = box.querySelector('input');
        inp.addEventListener('input', () => { sel = 0; paint(); });
        inp.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(res.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); box.querySelectorAll('.sjq-r').forEach((b, i) => b.classList.toggle('on', i === sel)); const on = box.querySelector('.sjq-r.on'); if (on) on.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') goRes(res[sel]); else if (e.key === 'Escape') close(); });
        box.addEventListener('click', e => { const r = e.target.closest('[data-sjqi]'); if (r) return goRes(res[+r.dataset.sjqi]); if (e.target.closest('.sjq-bg,.sjq-x')) close(); }); }
      box.hidden = false; sel = 0; paint(); setTimeout(() => box.querySelector('input').focus(), 30); }
    function close() { if (box) box.hidden = true; }
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-sjsearch]')) { e.preventDefault(); open(); } });
    document.addEventListener('keydown', e => { const k = (e.key || '').toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); open(); } else if (k === '/' && !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) { e.preventDefault(); open(); } });
    return { open, close }; })();

  /* 좁은 화면(태블릿 세로·휴대폰): 위 막대(선박 칩) + 아래 공통 탭 + 선박 고르기 시트 */
  U.fleetRows = function (act, base, view, sp, sr, cls) { const T = U.T, ps = (sp && sp.ships) || {}, rs = (sr && sr.v) || {};
    return `<a class="${cls} fl ${act === 'home' && !view ? 'on' : ''}" href="${base}index.html" data-sjves=""><span class="sj-dt b">${U.ic('bld', 15)}</span><span class="sj-vn">${T('선대 현황', 'Fleet overview')} <small>· ${T('전체 ' + U.VES.length + '척', 'all ' + U.VES.length)}</small></span></a>` + U.VES.map(n => { const a = ps[n], r = rs[n]; const dc = !a || !a.n ? '' : a.od ? 'r' : a.d7 ? 'y' : 'g'; const k = (a ? (a.O || []).filter(x => x[0] !== 'cls').length : 0) + (r ? r.wait || 0 : 0);
      return `<a class="${cls} ${view === n ? 'on' : ''}" href="#" data-sjves="${U.esc(n)}"><span class="sj-dt ${dc}"></span><span class="sj-vn">${U.esc(n)}</span>${a && a.od ? `<small class="od">${T('초과', 'overdue')} ${a.od}</small>` : ''}${k ? `<span class="sj-bd y">${k}</span>` : ''}</a>`; }).join(''); };
  U.mob = function (act, base, o) { const T = U.T, { off, v, view, sp, sr, B } = o;
    const name = off ? (view || T('선대 전체', 'Whole fleet')) : (v || T('선박 미설정', 'No vessel'));
    const tab = (k, href, label, ic, bd) => `<a class="${act === k ? 'on' : ''}" href="${href}"${U.TK[k] ? ` data-sjk="${k}"` : ''}>${U.ic(ic, 22)}<span>${label}</span>${bd || ''}</a>`;
    const more = ['cert', 'vst', 'stat', 'reg', 'devices', 'settings'].includes(act);
    const pcNav = U.phone() ? '' : `<nav class="sjb">${tab('home', base + 'index.html', off ? T('선대', 'Fleet') : T('홈', 'Home'), off ? 'bld' : 'home')}${U.toolOn('pms') ? tab('pms', base + 'tools/pms.html', T('정비', 'PMS'), 'pms', B.pms) : ''}${U.toolOn('rsk') ? tab('rsk', base + 'tools/rsk.html', T('위험성', 'Risk'), 'rsk', B.rsk) : ''}${U.toolOn('inv') ? tab('inv', U.toolUrl(base, 'inv'), T('재고', 'Stores'), U.TOOLS()[2][2], B.inv) : ''}<a href="#" class="${more ? 'on' : ''}" data-sjmore data-sjk="more">${U.ic('M4 6h16M4 12h16M4 18h16', 22)}<span>${T('더보기', 'More')}</span>${B.more || ''}</a></nav>
      <div class="sjs sjmore" hidden><div class="sjs-bg" data-sjmore></div><div class="sjs-p" role="dialog" aria-label="${T('더보기', 'More')}"><div class="sjs-h"><b>${T('더보기', 'More')}</b><button type="button" data-sjmore aria-label="${T('닫기', 'Close')}">✕</button></div>
        <a class="sjs-r" href="${U.toolUrl(base, 'vst')}" data-sjk="vst"><span class="sj-dt b">${U.ic(U.TOOLS()[4][2], 15)}</span><span class="sj-vn">${T('방선 보고서', 'Visit report')}</span>${B.vst || ''}</a>${U.toolOn('stat') ? `<a class="sjs-r" href="${base}tools/stat.html"><span class="sj-dt b">${U.ic(IC_ST, 15)}</span><span class="sj-vn">${T('통계·분석', 'Analytics')}</span></a>` : ''}${U.toolOn('reg') ? `<a class="sjs-r" href="${base}tools/reg.html" data-sjk="reg"><span class="sj-dt b">${U.ic(IC_RG, 15)}</span><span class="sj-vn">${T('관리대장', 'Registers')}</span>${B.reg || ''}</a>` : ''}${U.toolOn('cmp') ? `<a class="sjs-r" href="${base}tools/cmp.html"><span class="sj-dt b">${U.ic(IC_CMP, 15)}</span><span class="sj-vn">${T('안전 캠페인', 'Safety campaign')}</span></a>` : ''}${U.toolOn('lib') ? `<a class="sjs-r" href="${base}tools/lib.html"><span class="sj-dt b">${U.ic(IC_LIB, 15)}</span><span class="sj-vn">${T('절차·간행물', 'Procedures & publications')}</span></a>` : ''}${U.toolOn('cert') ? '' : '<!--'}<a class="sjs-r" href="${U.toolUrl(base, 'cert')}" data-sjk="cert"><span class="sj-dt b">${U.ic(U.TOOLS()[3][2], 15)}</span><span class="sj-vn">${T('증서·검사', 'Certificates & surveys')}</span>${B.cert || ''}</a>${U.toolOn('cert') ? '' : '-->'}${off && U.can('admin') ? `<a class="sjs-r" href="${base}index.html#devices"><span class="sj-dt b">${U.ic('dev', 15)}</span><span class="sj-vn">${T('계정·기기', 'Accounts & devices')}</span><span class="sj-bd y" data-sjpend hidden></span></a>` : ''}<a class="sjs-r" href="${base}index.html#settings"><span class="sj-dt b">${U.ic('set', 15)}</span><span class="sj-vn">${T('설정', 'Settings')}</span></a></div></div>
`;
    if (U.lite()) { const us = (U.me() || {}).user || {};
      return `<div class="sjmob sj-lite"><header class="sjm">${U.phone() && act !== 'home' ? U.phBack(base) : `<a class="sjm-lg" href="${U.phone() ? base + 'index.html' : base + 'tools/vst.html'}" aria-label="${T('앱 홈', 'App home')}"><i class="sj-mk"><img src="${base}logo.svg" alt="" width="24" height="23"></i></a>`}
      ${U.phone() ? U.phVesBtn(off, us, name) : `<span class="sjm-v">${U.ic(off ? 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z' : 'ship', 17)}<b>${U.esc(off ? (us.name || T('사무실', 'Office')) + (us.team ? ' · ' + us.team : '') : name)}</b></span>`}
      <span class="sjm-sp"></span>${U.phone() ? '' : `<button class="sjm-sr sjm-inb" data-sjinb type="button" aria-label="${T('알림함', 'Inbox')}">${U.ic('M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0', 21)}<b data-sjinbn hidden></b></button>${U.toolOn('reg') ? `<a class="sjm-sr" href="${base}tools/reg.html" aria-label="${T('관리대장', 'Registers')}">${U.ic(IC_RG, 21)}</a>` : ''}${U.toolOn('stat') ? `<a class="sjm-sr" href="${base}tools/stat.html" aria-label="${T('통계·분석', 'Analytics')}">${U.ic(IC_ST, 21)}</a>` : ''}`}<a class="sjm-up" href="#" data-sjupd hidden>⬆ ${T('업데이트', 'Update')}</a>${U.topSync()}</header>
      ${U.phone() ? U.phNav(act, base) : U.liteNav(act, base, '')}</div>`; }
    return `<div class="sjmob"><header class="sjm">${U.phone() && act !== 'home' ? U.phBack(base) : `<a class="sjm-lg" href="${base}index.html" aria-label="${T('앱 홈', 'App home')}"><i class="sj-mk"><img src="${base}logo.svg" alt="" width="24" height="23"></i></a>`}
      ${U.phone() ? U.phVesBtn(off, (U.me() || {}).user || {}, name) : off ? `<button class="sjm-v" data-sjsheet type="button">${U.ic('bld', 17)}<b>${U.esc(name)}</b>${U.ic('m6 9 6 6 6-6', 16)}</button>` : `<span class="sjm-v">${U.ic('ship', 17)}<b>${U.esc(name)}</b></span>`}
      <span class="sjm-sp"></span>${U.phone() ? '' : `<button class="sjm-sr sjm-inb" data-sjinb type="button" aria-label="${T('알림함', 'Inbox')}">${U.ic('M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0', 21)}<b data-sjinbn hidden></b></button><button class="sjm-sr" data-sjsearch type="button" aria-label="${T('검색', 'Search')}">${U.ic('M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z', 21)}</button>`}<a class="sjm-up" href="#" data-sjupd hidden>⬆ ${T('업데이트', 'Update')}</a>${U.topSync()}</header>
      ${U.phone() ? U.phNav(act, base) : ''}${pcNav}      ${off ? `<div class="sjs sjves" hidden><div class="sjs-bg" data-sjsheet></div><div class="sjs-p" role="dialog" aria-label="${T('선박 고르기', 'Choose vessel')}"><div class="sjs-h"><b>${T('선박 고르기', 'Choose vessel')}</b><button type="button" data-sjsheet aria-label="${T('닫기', 'Close')}">✕</button></div>${U.fleetRows(act, base, view, sp, sr, 'sjs-r')}</div></div>` : ''}</div>`; };
  /* v102.32: 스마트폰 홈 맨 위 = 선박 고르기 상자 (사무실: 눌러서 선박 바꿈 · 선박 기기: 이 선박) + 알림 */
  U.phShip = () => { try { const n = localStorage.getItem('sejul_ph_ship') || ''; return U.role() === 'office' && U.VES.includes(n) ? n : ''; } catch (e) { return ''; } };
  U.phVesBtn = (off, us, name) => { const T = U.T, n = off ? U.phShip() : name, F = n && U.foreign(n), sub = off ? (us.name || T('사무실', 'Office')) + (us.team ? ' · ' + us.team : '') : T('선박 기기', 'Ship device');
    return `<${off ? 'button type="button" data-phves' : 'span'} class="sjm-vs"><i class="vi">${U.ic(off && !n ? 'bld' : 'ship', 16)}</i><span class="vt"><small>${U.esc(sub)}${n ? ` <em>${F ? T('외항', 'Ocean') : T('내항', 'Coastal')}</em>` : ''}</small><b>${U.esc(n || T('선대 전체', 'Whole fleet'))}</b></span>${off ? U.ic('m6 9 6 6 6-6', 16) : ''}</${off ? 'button' : 'span'}><button type="button" class="sjm-bell" data-sjinb aria-label="${T('알림', 'Inbox')}">${U.ic('M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0', 20)}<b data-sjinbn hidden></b></button>`; };
  /* v102.33: 선박 고르기 펼침 목록 — 홈 · 도구 화면 공통 (사무실 스마트폰). 고르면 홈은 그 선박만, 도구는 그 선박으로 다시 열림 */
  U.phDD = () => { const T = U.T, old = document.querySelector('.phdd'); if (old) { old.remove(); return; } const cur = U.phShip();
    const st = n => { const c = n ? U.cellSum([n], U.CELLS) : U.cellSum(U.VES, U.CELLS); return c && c.show ? [c.c === 'r' ? 'r' : 'y', T('할 일', 'To do') + ' ' + c.show] : ['g', T('없음', 'None')]; };
    const r = (n, lb, sub) => { const [c, t] = st(n); return `<a href="#" class="phv ${cur === n ? 'on' : ''}" data-phpick="${U.esc(n)}"><span class="dt ${c}"></span><span class="tx"><b>${U.esc(lb)}</b><small>${U.esc(sub)}</small></span>${cur === n ? `<em class="sel">${T('선택됨', 'Selected')}</em>` : `<i class="${c === 'g' ? 'n' : c}">${t}</i>`}</a>`; };
    const b = document.querySelector('[data-phves]'), rc = b ? b.getBoundingClientRect() : { left: 12, bottom: 54, width: 300 }, d = document.createElement('div'); d.className = 'phdd'; d.style.top = (rc.bottom + 6) + 'px'; d.style.left = rc.left + 'px'; d.style.width = Math.max(rc.width, 280) + 'px';
    d.innerHTML = `<div class="phdd-h">${T('관리 선단 목록', 'Managed fleet')} (${U.VES.length}${T('척', '')})</div><div class="phdd-b">${r('', T('선대 전체', 'Whole fleet'), T('모든 선박', 'All vessels'))}${U.VES.map(n => r(n, n, U.foreign(n) ? T('외항선', 'Ocean-going') : T('내항선', 'Coastal'))).join('')}</div>`;
    document.body.appendChild(d); };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-phves]'); if (!a) return; e.preventDefault(); e.stopPropagation(); U.phDD(); }, true);
  document.addEventListener('click', e => { const d = document.querySelector('.phdd'); if (!d || (e.target.closest && (e.target.closest('.phdd') || e.target.closest('[data-phves]')))) return; d.remove(); }, true);
  window.addEventListener('scroll', () => { const d = document.querySelector('.phdd'); if (d) d.remove(); }, { passive: true });
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-phpick]'); if (!a) return; e.preventDefault(); e.stopPropagation(); const n = a.dataset.phpick; try { localStorage.setItem('sejul_ph_ship', n); } catch (x) { } document.querySelectorAll('.phdd').forEach(x => x.remove());
    const b = document.querySelector('[data-phves]'); if (b) { const m = (U.me() || {}).user || {}; b.outerHTML = U.phVesBtn(true, m, '').replace(/<button type="button" class="sjm-bell"[\s\S]*$/, ''); }
    if (typeof window.SJ_PHPICK === 'function') return window.SJ_PHPICK(n);
    const f = (location.pathname.split('/').pop() || '').replace('.html', ''), u = new URL(location.href); if (n) u.searchParams.set('ship', n); else u.searchParams.delete('ship');
    if (/^(pms|rsk|inv|cert)$/.test(f)) { C.set('view', n); u.searchParams.delete('ship'); } if (f === 'vst') { let h = ''; try { h = S.home; } catch (x) { } if (h) u.searchParams.set('home', h); }   /* v102.39: 선박을 바꿔도 지금 보던 하위 도구 그대로 (특별점검 · D.P.A · 심사) */ u.hash = /^(vst)$/.test(f) && /^#\/(r|s|d|ia|n|p|x|y|np)\//.test(location.hash) ? '' : location.hash; location.replace(u.href); }, true);
  /* 도구를 열 때 (스마트폰 사무실) 고른 선박이 있으면 그 선박으로 — 주소에 선박이 이미 있으면 그대로 */
  try { if (U.phone() && U.role() === 'office' && /\/tools\/(vst|reg)\.html$/.test(location.pathname)) { const q = new URLSearchParams(location.search), n = U.phShip(); if (n && !q.has('ship') && !q.has('embed')) { q.set('ship', n); history.replaceState(history.state, '', location.pathname + '?' + q + location.hash); } } } catch (e) { }
  /* v102.37: PC 도구 제목 옆 = 고른 선박 칩 (✕ = 선대 전체로) — 선박은 왼쪽 메뉴에서 고름 */
  U.fchip = () => { try { if (U.phone() || U.role() !== 'office') return ''; const n = new URLSearchParams(location.search).get('ship') || ''; if (!n) return ''; return `<a class="sjt-fc" href="#" data-sjfcx title="${U.T('선대 전체로 보기', 'Show whole fleet')}">${U.esc(n)}<b>✕</b></a>`; } catch (e) { return ''; } };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjfcx]'); if (!a) return; e.preventDefault(); C.set('view', ''); const u = new URL(location.href); u.searchParams.delete('ship'); u.hash = ''; location.href = u.href; });
  /* v84 휴대폰: 아래 탭 = 홈 · 알림 · 설정 (도구 수와 상관없이 고정) · 도구 안 위 줄 왼쪽 = ‹ 홈 */
  U.phNav = function (act, base) { const T = U.T, t = (on, attrs, label, ic, bd) => `<a class="${on ? 'on' : ''}" ${attrs}>${U.ic(ic, 22)}<span>${label}</span>${bd || ''}</a>`;
    return `<nav class="sjb sjb-ph sjb3">${t(act === 'home', `href="${base}index.html"`, T('홈', 'Home'), 'home')}${t(false, 'href="#" data-sjinb', T('알림', 'Inbox'), 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0', '<b class="sjb-n" data-sjinbn hidden></b>')}${t(act === 'settings', `href="${base}index.html#settings"`, T('설정', 'Settings'), 'set')}</nav>`; };
  /* v90: 관리대장에서 다른 도구 화면으로 간 경우 돌아갈 곳 (이 탭에서만) */
  U.back = () => { try { const b = JSON.parse(sessionStorage.getItem('sejul_back') || 'null'); return b && b.h && Date.now() - (b.t || 0) < 6 * 3600e3 && (!b.hs || location.hash.indexOf(b.hs) === 0) ? b : null; } catch (e) { return null; } };
  U.phBack = base => { const b = U.back(); return b ? `<a class="sjm-bk" href="${U.esc(b.h)}" data-sjback aria-label="${U.esc(b.l)}">${U.ic('m15 18-6-6 6-6', 20)}<span>${U.esc(b.l)}</span></a>` : `<a class="sjm-bk" href="${base}index.html" aria-label="${U.T('앱 홈', 'App home')}">${U.ic('m15 18-6-6 6-6', 20)}<span>${U.T('홈', 'Home')}</span></a>`; };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-sjback]')) { try { sessionStorage.removeItem('sejul_back'); } catch (x) { } } }, true);
  /* 도구 색 (PC 왼쪽 메뉴와 같은 색) — [바탕, 글자·아이콘] */
  U.PHC = { pms: ['#E0F7FA', '#00838F'], rsk: ['#FFF0E0', '#C25E00'], inv: ['#F0EAFF', '#6A3FB5'], cert: ['#FFF6D6', '#8A6400'], vst: ['#E3F6EC', '#1E7A4E'], stat: ['#FFE6F1', '#B0306A'], reg: ['#E8EAFE', '#3949AB'], cmp: ['#FFF0E6', '#C2410C'] };
  /* 휴대폰 아래 탭: 할 일(선대) · 승인 · 검색 · 기록(선박만) · 더보기 — 작성·편집은 PC·태블릿에서 */
  U.mobPhone = function (act, base, o) { const T = U.T, { off } = o, B = U.toolBadges(off, C.get('vessel') || '');
    const t = (on, attrs, label, ic, bd) => `<a class="${on ? 'on' : ''}" ${attrs}>${U.ic(ic, 22)}<span>${label}</span>${bd || ''}</a>`;
    return `<nav class="sjb sjb-ph">${t(act === 'home', `href="${base}index.html"`, off ? T('선대', 'Fleet') : T('할 일', 'Today'), off ? 'bld' : 'home')}${t(false, 'href="#" data-sjinb="apv"', T('승인', 'Approve'), 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', '<b class="sjb-n" data-sjapvn hidden></b>')}${U.toolOn('pms') ? t(['pms', 'inv', 'cert'].includes(act), `href="${base}tools/pms.html" data-sjk="ph"`, T('정비', 'PMS'), 'pms', B.ph) : ''}${U.toolOn('rsk') ? t(act === 'rsk', `href="${base}tools/rsk.html" data-sjk="rsk"`, T('위험성', 'Risk'), 'rsk', B.rsk) : ''}${t(act === 'vst', `href="${base}tools/vst.html" data-sjk="vst"`, T('방선', 'Visit'), U.TOOLS()[4][2], B.vst)}</nav>`; };
  /* 외항선: 내항선 방선 보고서 서식 대신 외항선 전용 점검 보고서 (준비 중) */
  U.foreign = v => ['SUNNY QUEEN', 'KTS WHITE'].includes(String(v || '').trim().toUpperCase());
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjrec]'); if (!a) return; e.preventDefault(); const sh = document.querySelector('.sjrec'); if (sh) sh.hidden = !sh.hidden; });
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjfull]'); if (!a) return; e.preventDefault(); C.set('fullUI', a.dataset.sjfull === '1' ? '1' : ''); location.reload(); });
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjmore]'); if (!a) return; e.preventDefault(); const sh = document.querySelector('.sjmore'); if (sh) sh.hidden = !sh.hidden; });
  /* 동기화 표시 (레일 아래) */
  U.syncPaint = function () { const el = document.getElementById('sjSync'); if (!el) return; const T = U.T, m = U.me(), s = (window.SJCLOUD && SJCLOUD.state) || {};
    let c = '', t;
    const dirty = window.SJCLOUD && SJCLOUD.dirty ? SJCLOUD.dirty() : 0;
    if (!navigator.onLine) { t = dirty ? T('오프라인 — 보낼 변경 있음', 'Offline — changes waiting') : T('오프라인 — 이 기기에 저장', 'Offline — saved here'); if (dirty) c = 'warn'; }
    else if (!m || m.status === 'none') { c = 'warn'; t = T('서버 미등록', 'Not registered'); }
    else if (m.status === 'pending') { c = 'warn'; t = T('사무실 승인 대기', 'Waiting for approval'); }
    else if (m.status === 'revoked') { c = 'err'; t = T('동기화 해제됨', 'Revoked'); }
    else if (s.err) { c = 'err'; t = dirty ? T('동기화 오류 — 보낼 변경 있음', 'Sync error — changes waiting') : T('동기화 오류', 'Sync error'); }
    else if (dirty && !s.busy) { c = 'warn'; t = T('보낼 변경 있음 — 곧 전송', 'Changes waiting — sending soon'); }
    else if (s.busy) { c = 'ok'; t = T('동기화 중…', 'Syncing…'); }
    else { c = 'ok'; const at = s.last; t = at ? T('동기화', 'Synced') + ' · ' + U.ago(at) : T('서버 연결됨', 'Connected'); }
    document.querySelectorAll('.sjm-sy .sj-d').forEach(d => { d.className = 'sj-d ' + c; d.parentNode.title = t; });
    el.querySelector('.sj-d').className = 'sj-d ' + c; el.querySelector('.sj-t').textContent = t; el.title = s.err ? s.err : ''; try { U.topSyncPaint(); } catch (e) { } };
  /* 위쪽 줄 동기화 버튼 (모든 도구 공통) — 방선 보고서의 [● 동기화됨]과 같은 모양·같은 동작 */
  U.topSync = () => `<button type="button" class="sjt-sync" data-sjtsync title="${U.T('눌러서 지금 동기화', 'Tap to sync now')}"><i class="sjd"></i><span class="tx">${U.T('대기', 'Idle')}</span></button>`;
  U.topCloud = () => (typeof window.SJ_TOPCLOUD === 'function' ? window.SJ_TOPCLOUD() : null) || window.SJCLOUD || null;
  U.topSyncInfo = () => { const T = U.T, Cl = U.topCloud(), m = U.me(); if (!navigator.onLine) return ['warn', T('오프라인', 'Offline')]; if (!m || m.status === 'none') return ['', T('서버 미등록', 'Not registered')]; if (m.status === 'pending') return ['warn', T('승인 대기', 'Pending')]; if (m.status !== 'approved') return ['err', T('동기화 해제', 'Revoked')];
    const s = (Cl && Cl.state) || {}, dirty = window.SJCLOUD && SJCLOUD.dirty ? SJCLOUD.dirty() : 0; if (s.err) return ['err', T('동기화 오류', 'Sync error')]; if (s.busy) return ['ok', T('동기화 중…', 'Syncing…')]; if (dirty) return ['warn', T('보낼 변경', 'Pending changes')]; return ['ok', s.last ? T('동기화됨', 'Synced') : T('대기', 'Idle')]; };
  U.topSyncPaint = () => { const L = document.querySelectorAll('.sjt-sync'); if (!L.length) return; const [c, t] = U.topSyncInfo(); L.forEach(b => { if (b.dataset.busy) return; const d = b.querySelector('.sjd'), x = b.querySelector('.tx'); if (d) d.className = 'sjd ' + c; if (x) x.textContent = t; }); };
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-sjtsync]'); if (!b || b.disabled) return; e.preventDefault(); const T = U.T; b.disabled = true; b.dataset.busy = '1'; const x = b.querySelector('.tx'), d = b.querySelector('.sjd'); if (x) x.textContent = T('동기화 중…', 'Syncing…'); if (d) d.className = 'sjd ok';
    let n = 0, err = ''; try { if (typeof window.SJ_TOPSYNC === 'function') n = await window.SJ_TOPSYNC(); else { const Cl = window.SJCLOUD; if (!Cl || !Cl.sync || !Cl.A) err = T('서버 동기화를 쓸 수 없는 상태입니다 — 설정에서 기기를 등록하세요', 'Server sync not available'); else { n = await (Cl.syncWait ? Cl.syncWait(Cl.A) : Cl.sync(Cl.A, false)); err = (Cl.state && Cl.state.err) || ''; } } } catch (x2) { err = String(x2 && x2.message || x2); }
    b.disabled = false; delete b.dataset.busy; U.topSyncPaint(); try { U.syncPaint(); } catch (x3) { } if (U.toast) U.toast(err ? T('동기화 오류: ', 'Sync error: ') + err : n ? T(`받은 변경 ${n}건`, `${n} change(s) received`) : T('최신 상태입니다', 'Up to date'), 3000); });
  setInterval(() => { try { U.topSyncPaint(); } catch (e) { } }, 4000);
  /* 업데이트 표시 (왼쪽 메뉴) */
  U.updPaint = function (msg) { const H = !!(C.updHas || C.updAvail); document.querySelectorAll('.sjm-up').forEach(x => x.hidden = !H); const a = document.querySelector('.sjr [data-sjupd]'); if (!a) return; const has = H; a.classList.toggle('has', has); const sm = a.querySelector('small'); if (sm) sm.textContent = has ? U.T('⬆ 새 버전 — 눌러서 업데이트', '⬆ New version — tap to update') : (msg || U.T('업데이트 확인', 'Check for updates')); };
  document.addEventListener('click', async e => { const a = e.target.closest && e.target.closest('[data-sjupd]'); if (!a) return; e.preventDefault();
    if ((C.updHas || C.updAvail) && C.updNow && await C.updNow()) return; U.updPaint(U.T('확인 중…', 'Checking…')); const r = C.updCheck ? await C.updCheck() : 'none'; if (r === 'has' && C.updNow) return C.updNow();
    U.updPaint(r === 'latest' ? U.T('최신 버전입니다 ✓', 'Up to date ✓') : r === 'offline' ? U.T('오프라인 — 나중에 다시', 'Offline — try later') : r === 'has' ? '' : U.T('업데이트 확인', 'Check for updates')); });
  /* 선박 고르기 시트 열고 닫기 (좁은 화면) */
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjsheet]'); if (!a) return; e.preventDefault(); const sh = document.querySelector('.sjs.sjves'); if (sh) sh.hidden = !sh.hidden; });
  /* 선대 목록에서 선박 고르기 (사무실) */
  /* 휴대폰(사무실): 선박을 고르면 도구 화면이 아니라 휴대폰 전용 선박 요약으로 */
  U.phoneShip = n => { if (U.onPhoneShip) return U.onPhoneShip(n); location.href = (/\/tools\//.test(location.pathname) ? '' : 'tools/') + 'pms.html?ppv=' + encodeURIComponent(n); };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjves]'); if (!a || !U.phone() || (!a.dataset.sjves && !U.onPhoneShip)) return; e.preventDefault(); e.stopImmediatePropagation(); document.querySelectorAll('.sjs').forEach(sh => sh.hidden = true); C.set('view', a.dataset.sjves); U.phoneShip(a.dataset.sjves); }, true);
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjves]'); if (!a) return; const n = a.dataset.sjves; C.set('view', n);
    document.querySelectorAll('.sjs').forEach(sh => sh.hidden = true);
    if (!n && a.getAttribute('href') !== 'index.html') return; e.preventDefault();
    /* v102.7: 도구 화면에서 왼쪽 선박 = 지금 도구를 그 선박으로 (관리대장 → KTS RED 관리대장) · 선박 고르는 칸이 없는 도구(절차·간행물)만 선박 화면으로 */
    if (n && /\/tools\//.test(location.pathname)) { const f = (location.pathname.split('/').pop() || '').replace('.html', '');
      if (a.classList.contains('on')) { location.href = '../index.html'; return; }   /* 이미 고른 선박을 한 번 더 누르면 그 선박 화면 */
      if (f === 'vst' && /^#\/(r|s|d|ia|n|p|x|y|np)\//.test(location.hash)) { location.href = '../index.html'; return; }   /* v102.26: 다른 선박 보고서를 보다가 선박을 누르면 그 선박 화면으로 (보고서에 머물면 헷갈림) */
      if (/^(vst|reg|stat|cmp)$/.test(f)) { const u = new URL(location.href); u.searchParams.set('ship', n); if (f === 'vst') { try { const h = U.vstHome && U.vstHome(); if (h) u.searchParams.set('home', h); } catch (x) { } } location.href = u.href; return; }
      if (/^(pms|rsk|inv|cert)$/.test(f)) { location.reload(); return; }
      location.href = '../index.html'; return; }
    if (U.onView) U.onView(n); }, true);
  /* 보는 선박 바꾸기 (사무실) */
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-sjview]'); if (!s) return; C.set('view', s.value); if (U.onView) U.onView(s.value); });

  /* ================= 알림함 (Notifications inbox) =================
     서버 요약(계획정비·위험성)과 이 기기에서 바뀐 것을 비교해 새 일을 알림으로 쌓음 — 푸시를 꺼 둔 기기에서도 앱을 열면 보임
     사무실: 결함·청구·작업 연기 승인 요청·DPA 승인 요청·기기 승인 / 선박: 연기 승인·반려, DPA 결과, 오늘 정비, PTW 만료 임박
     보관 30일 · 최대 200건 · 처음 켤 때 이미 있던 일은 '읽음'으로 넣음 (알림 폭탄 방지) */
  U.inb = (function () { const KEY = 'sejul_inbox', DAY = 864e5; let box = null, flt = 'all';
    const PMSON = () => U.toolOn('pms') || U.toolOn('inv') || U.toolOn('cert');   /* 숨긴 도구의 알림·요청은 보이지 않음 */
    const load = () => { let o; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { } o = o && o.it ? o : { it: [], sc: {} }; o.sc = o.sc || {}; if (typeof NOISY === 'function') o.it = o.it.filter(x => !NOISY(x)); return o; };
    const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
    /* v94.11: 예전에 쌓인 방선 '진행 중' 알림(파트 완료·서명 취소·지적 추가·등록·정보 변경·사진 추가)을 한 번 정리 */
    try { if (!localStorage.getItem('sejul_inbox_v9411')) { const o = load(), RX = /(파트 점검 완료|서명 취소 — 수정 중|지적사항 \d+건 추가|특별점검 지적 \d+건 추가|부적합 \d+건 추가|방선 보고서 등록|공무 특별점검 등록|D\.P\.A 방선 등록|보고서 정보 변경|조치 사진 추가|part completed|reopened|finding\(s\) added|item\(s\) added|report created|details changed)/; o.it = (o.it || []).filter(x => !RX.test(String(x.t || ''))); save(o); localStorage.setItem('sejul_inbox_v9411', '1'); } } catch (e) { }
    /* v102: 알림은 꼭 필요한 결과만 — 결정·서명할 일은 승인함에만 (알림함에 중복으로 쌓지 않음)
       빼는 것: 승인·처리 요청(PMS 요청·위험성 승인·기기 승인·C.E.O 서명 차례) · 서명 진행 단계(선장·기관장·D.P.A·C.E.O 확인 서명, 특별점검 기관장·D.P.A 서명, D.P.A 방선 서명·위임) · 매일 정비 알림 */
    function NOISY(x) { return ( /^(o:|r:|dev:|ceo:|day:)/.test(String(x.k || '')) || /^vst:[^:]+:fin:/.test(x.k) || /^vsx:[^:]+:g[23]:/.test(x.k) || /^vsd:[^:]+:(g:|new|px:)/.test(x.k)); }
    try { if (!localStorage.getItem('sejul_inbox_v102')) { const o = load(); o.it = (o.it || []).filter(x => !NOISY(x)); save(o); localStorage.setItem('sejul_inbox_v102', '1'); } } catch (e) { }
    const h = t => { let x = 0; for (const c of String(t || '')) x = (x * 31 + c.charCodeAt(0)) | 0; return (x >>> 0).toString(36); };
    const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    function events() { const T = U.T, role = U.role(), off = role === 'office', sp = PMSON() ? U.sum('pms') : null, sr = U.toolOn('rsk') ? U.sum('rsk') : null, E = [];
      if (!role) return { scope: '', E };
      if (U.perm && U.perm() === 'ceo') { const sv = U.sum('vst') || {}; (sv.CS || []).forEach(([n, hh, t]) => E.push({ k: 'ceo:' + hh, g: 'apv', t: `${n} · ${T('C.E.O 서명 차례', 'C.E.O signature')}`, b: t, href: 'tools/vst.html' + hh })); return { scope: 'ceo', E }; }   /* v96.5: 대표이사 알림 = 서명 차례만 */
      if (off) { Object.entries((sp && sp.ships) || {}).forEach(([n, s]) => (s.O || []).forEach(([k, id, what, tx]) => { if (k === 'cls') return;
          E.push({ k: `o:${n}:${k}:${id}:${h(what)}`, g: k === 'pp' ? 'apv' : 'pms', t: `${n} · ${what}`, b: tx || '', tool: U.toolOf(k), o: { view: n, attrs: { opsk: k, opsid: id, opsship: n } } }); }));
        Object.entries((sr && sr.v) || {}).forEach(([n, r]) => (r.items || []).filter(x => x[0] === 'wait' || x[0] === 'mocw').forEach(([k, id, tx]) =>
          E.push({ k: `r:${n}:${k}:${id}`, g: 'apv', t: `${n} · ${k === 'mocw' ? T('MoC 회사 승인 요청', 'MoC approval request') : T('위험성 평가 DPA 승인 요청', 'RA approval request (DPA)')}`, b: tx || '', tool: 'rsk', o: { view: n, attrs: { a: 'sjApprove', id } } })));
        return { scope: 'office', E }; }
      const v = C.get('vessel') || ''; if (!v) return { scope: '', E }; const s = ((sp && sp.ships) || {})[v], r = ((sr && sr.v) || {})[v];
      if (s && sp.mode !== 'admin') { (s.Q || []).forEach(([id, tx, dec]) => E.push({ k: `q:${id}:${dec}`, g: dec === 'ok' ? 'apv' : 'rej', t: dec === 'ok' ? T('✅ 작업 연기 승인 (DPA)', '✅ Postponement approved') : T('↩ 작업 연기 반려 (DPA)', '↩ Postponement returned'), b: tx || '', tool: 'pms', o: { attrs: { opsk: 'pp', opsid: id } } }));
        if ((s.od || 0) + (s.d7 || 0) > 0) E.push({ k: 'day:' + today(), g: 'pms', t: T('오늘 정비', "Today's maintenance"), b: T(`기한 초과 ${s.od || 0}건 · 7일 이내 ${s.d7 || 0}건`, `Overdue ${s.od || 0} · due in 7 days ${s.d7 || 0}`), tool: 'pms', o: { attrs: { v9due: 'od' } } }); }
      if (r) { (r.dpa || []).forEach(x => { if (!['ok', 'cond', 'reject'].includes(x.dec)) return; E.push({ k: `dpa:${x.id}:${x.dec}`, g: x.dec === 'reject' ? 'rej' : 'apv', t: 'DPA ' + (x.dec === 'ok' ? T('승인', 'approved') : x.dec === 'cond' ? T('조건부 승인', 'approved with conditions') : T('반려 — 보완 후 다시 요청', 'returned')), b: ((x.no || '') + ' ' + (x.t || '')).trim(), tool: 'rsk', o: { attrs: { a: 'open', k: 'ra', id: x.id } } }); });
        (r.ptw || []).forEach(p => { const e = new Date(p.end).getTime(), now = Date.now(); if (!(e - now < 30 * 60e3 && now - e < 10 * 60e3)) return; E.push({ k: `ptw:${p.id}:${p.end}`, g: 'rsk', t: T('PTW 곧 만료', 'Permit expiring'), b: `${p.no || 'PTW'} ${p.t || ''} — ${new Date(e).toTimeString().slice(0, 5)}`, tool: 'rsk', o: { attrs: { a: 'kpiGo', v: 'ptwList:act' } } }); }); }
      return { scope: 'ship:' + v, E }; }
    /* 승인함: 지금 결정·서명이 필요한 일 (실시간 — 처리하면 사라짐). 모든 종류를 같은 카드·같은 상태·같은 버튼으로
       사무실 = 선박이 보낸 요청 / 선박 = 내가 보낸 요청의 진행 상황 + 반려되어 보완할 것 */
    const KIND = () => ({ def: [U.T('결함', 'Defect'), 'pms'], req: [U.T('청구서', 'Requisition'), 'inv'], pp: [U.T('작업 연기', 'Postponement'), 'pms'], dpa: [U.T('위험성 평가', 'Risk assessment'), 'rsk'], mocw: ['MoC', 'rsk'], wait: [U.T('위험성 평가', 'Risk assessment'), 'rsk'], dev: [U.T('기기', 'Device'), 'dev'], vst: [U.T('방선 보고서', 'Visit report'), 'vst'], late: [U.T('장기 미이행', 'Long overdue'), 'rsk'], vsx: [U.T('공무 특별점검', 'Special insp.'), 'vst'], vsd: [U.T('D.P.A 방선', 'D.P.A visit'), 'vst'] });
    function pend() { const T = U.T, role = U.role(), off = role === 'office', sp = PMSON() ? U.sum('pms') : null, sr = U.toolOn('rsk') ? U.sum('rsk') : null, out = [];
      if (U.perm && U.perm() === 'ceo') { const sv = U.sum('vst') || {}; (sv.CS || []).forEach(([n, h, t]) => out.push({ k: 'vst', n, t: T('C.E.O 서명', 'C.E.O signature'), b: t, st: 'sign', btn: T('서명', 'Sign'), href: 'tools/vst.html' + h })); return out; }   /* v96.5: 대표이사 = D.P.A 서명까지 끝난 보고서의 서명만 */
      if (off) { Object.entries((sp && sp.ships) || {}).forEach(([n, s]) => (s.O || []).forEach(([k, id, what, tx]) => { if (k === 'cls') return;
          out.push({ k, n, t: what, b: tx || '', st: k === 'req' ? 'rcv' : k === 'def' ? 'sign' : 'wait', btn: k === 'req' ? T('접수·처리', 'Process') : k === 'def' ? T('확인·서명', 'Review & sign') : T('검토·결정', 'Review'), tool: U.toolOf(k), o: { view: n, attrs: { opsk: k, opsid: id, opsship: n } } }); }));
        Object.entries((sr && sr.v) || {}).forEach(([n, r]) => (r.items || []).filter(x => x[0] === 'wait' || x[0] === 'mocw').forEach(([k, id, tx]) => out.push({ k: k === 'mocw' ? 'mocw' : 'dpa', n, t: k === 'mocw' ? T('MoC 회사 승인 요청', 'MoC approval request') : T('DPA 승인 요청', 'DPA approval request'), b: tx || '', st: 'wait', btn: T('검토·결정', 'Review'), tool: 'rsk', o: { view: n, attrs: { a: 'sjApprove', id } } })));
      }
      else { const v = C.get('vessel') || '', s = ((sp && sp.ships) || {})[v], r = ((sr && sr.v) || {})[v];
        if (s) (s.S || []).filter(x => x[0] === 'pp').forEach(([k, id, what, tx]) => { const rej = /반려|returned/i.test(what); out.push({ k: 'pp', n: v, t: what, b: tx || '', st: rej ? 'rej' : 'mine', btn: rej ? T('확인', 'Open') : T('보기', 'View'), tool: 'pms', o: { attrs: { opsk: 'pp', opsid: id } } }); });
        if (r) (r.items || []).filter(x => x[0] === 'wait' || x[0] === 'mocw').forEach(([k, id, tx]) => out.push({ k: k === 'mocw' ? 'mocw' : 'dpa', n: v, t: k === 'mocw' ? T('MoC — 회사 승인 대기', 'MoC — awaiting approval') : T('위험성 평가 — DPA 승인 대기', 'RA — awaiting DPA'), b: tx || '', st: 'mine', btn: T('보기', 'View'), tool: 'rsk', o: { attrs: { a: 'open', k: k === 'mocw' ? 'moc' : 'ra', id } } })); }
      try { if (U.toolOn('vst')) out.push(...vstPend()); } catch (e) { console.warn('vst pend', e); }
      /* v102: D.P.A — 기한이 7일 넘게 지난 본선 미결 조치 (선박별 1줄) → 독촉·선장 확인 화면 */
      try { if (off && U.can('dpa') && U.due) Object.entries((U.due() || {}).ships || {}).forEach(([n, L]) => { const late = L.filter(i => U.dday(i[4]) < -7); if (!late.length) return; const mx = Math.max(...late.map(i => -U.dday(i[4])));
        out.push({ k: 'late', n, t: T(`장기 미이행 ${late.length}건 — 최장 ${mx}일 지남`, `${late.length} long-overdue action(s) — up to ${mx} days`), b: late.slice(0, 3).map(i => `${(U.dueTy[i[1]] || [''])[0]} ${i[2]} ${i[3]}`.trim()).join(' / '), st: 'wait', btn: T('독촉 · 확인', 'Remind'), fn: () => U.nag(n) }); }); } catch (e) { }
      /* v102: 승인함 = 내 서명·결정이 필요한 것만 — 청구 접수(재고 도구 숫자로)·내가 보낸 요청 진행 상황은 뺌 · 위험성 승인은 D.P.A만 */
      const out2 = out.filter(x => x.st !== 'mine' && !(off && x.k === 'req') && !(off && ['dpa', 'mocw'].includes(x.k) && !U.can('dpa'))); out.length = 0; out.push(...out2);
      const ord = { rej: 0, wait: 1, sign: 1, rcv: 2, mine: 3 }; return out.sort((a, b) => (ord[a.st] - ord[b.st]) || a.n.localeCompare(b.n)); }
    /* 방선 보고서 · 공무 특별점검: 내 서명·결정이 필요한 것 (보고서 요약 sejul_vst_sum / sejul_vsx_sum 에서 계산) */
    function vstPend() { const T = U.T, role = U.role(), m = U.me() || {}, us = m.user || {}, perm = U.perm(), dpa = U.can('dpa'), ceo = perm === 'ceo', out = [];
      const J = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }, cut = new Date(Date.now() - 150 * 864e5).toISOString().slice(0, 10);
      const team = String(us.team || C.get('team') || '').toUpperCase(), myP = { SQOT: 'S', TST: 'T', MAT: 'M' }[team] || '', TN = { S: 'SQOT 안품', T: 'TST 공무', M: 'MAT 해무' };
      const v = role === 'ship' ? (C.get('vessel') || m.ship || '') : '', md = d => String(d || '').slice(5).replace('-', '.'), H = (id, t) => 'tools/vst.html#/r/' + id + '/' + t;
      const add = (k, n, t, b, st, btn, href) => out.push({ k, n, t, b, st, btn, href });
      Object.entries(J('sejul_vst_sum')).forEach(([id, n]) => { if (!n || n.del || !n.s || (n.d || '') < cut || (v && n.s !== v)) return;
        const sg = n.sg || {}, fin = n.fin || {}, all = sg.S && sg.T && sg.M, d = md(n.d), x = n.x || [], open = Object.values(n.f || {}).filter(f => !f[1]).length;
        if (all && fin.master && fin.ce && fin.dpa && fin.ceo && !(x[0] && !x[1])) return;
        if (role === 'ship') { if (open) add('vst', n.s, T(`${d} 방선 · 지적 조치 결과 입력 ${open}건`, `${d} visit · ${open} finding(s) to close`), T('조치 사진 · 조치완료일', 'Photos · date'), 'rcv', T('입력하기', 'Open'), H(id, 'F'));
          if (all && (!fin.master || !fin.ce)) add('vst', n.s, T(`${d} 방선 · 선장·기관장 확인 서명`, `${d} visit · Master/C/E sign`), T('감독 점검이 끝났습니다', 'Inspection finished'), 'sign', T('서명하기', 'Sign'), H(id, 'C')); return; }
        if (ceo) { if (all && fin.master && fin.ce && fin.dpa && !fin.ceo) add('vst', n.s, T(`${d} 방선 · C.E.O 확인 서명`, `${d} visit · C.E.O sign`), T('다른 서명이 모두 끝났습니다', 'All other signatures done'), 'sign', T('서명하기', 'Sign'), 'tools/vst.html#/'); return; }
        if (myP && !dpa && !sg[myP]) add('vst', n.s, T(`${d} 방선 · 우리 팀(${TN[myP]}) 점검·서명`, `${d} visit · our part`), T('팀 파트 서명 전', 'Part not signed'), 'sign', T('점검하기', 'Open'), H(id, myP));
        if (dpa && all && fin.master && fin.ce && !fin.dpa) add('vst', n.s, T(`${d} 방선 · D.P.A 확인 서명`, `${d} visit · D.P.A sign`), T('감독·선장·기관장 서명 완료', 'Superintendents, Master, C/E signed'), 'sign', T('서명하기', 'Sign'), H(id, 'C'));
        if (dpa && x[0] && !x[1]) add('vst', n.s, T(`${d} 방선 · 조치기한 연장 D.P 승인`, `${d} visit · extension approval`), T('연장기한 ', 'Until ') + String(x[0]).replace(/-/g, '.'), 'wait', T('검토·결정', 'Review'), H(id, 'C')); });
      Object.entries(J('sejul_vsx_sum')).forEach(([id, n]) => { if (!n || n.del || !n.s || (n.d || '') < cut || (v && n.s !== v)) return;
        const d = md(n.d), open = Object.values(n.i || {}).filter(i => !i[1]).length, href = 'tools/vst.html#/s/' + id;
        if (role === 'ship') { if (open) add('vsx', n.s, T(`${d} 특별점검 · 조치 결과 입력 ${open}건`, `${d} special · ${open} item(s) to close`), T('조치 사진 · 조치완료일', 'Photos · date'), 'rcv', T('입력하기', 'Open'), href);
          if (n.g1 && !n.g2) add('vsx', n.s, T(`${d} 특별점검 · 기관장 확인 서명`, `${d} special · C/E sign`), '', 'sign', T('서명하기', 'Sign'), href); return; }
        if (dpa && !ceo && U.canSp() && n.g1 && n.g2 && !n.g3) add('vsx', n.s, T(`${d} 특별점검 · D.P.A 검토 서명`, `${d} special · D.P.A review`), T('공무 감독·기관장 서명 완료', 'Supt. and C/E signed'), 'sign', T('서명하기', 'Sign'), href); });
      Object.entries(J('sejul_vsd_sum')).forEach(([id, n]) => { if (!n || n.del || !n.s || (v && n.s !== v)) return; const g = n.g || {}, d = md(n.d), href = 'tools/vst.html#/d/' + id, open = Object.values(n.f || {}).filter(f => !f[1]).length, px = n.ty === 'P', me = us.uid || '';
        if (role === 'ship') { if (open) add('vsd', n.s, T(`${d} D.P.A 방선 · 부적합 조치 ${open}건`, `${d} D.P.A visit · ${open} NC(s)`), T('조치 사진 · 조치완료일', 'Photos · date'), 'rcv', T('입력하기', 'Open'), href + '/D'); if (g.vis && !g.mas) add('vsd', n.s, T(`${d} D.P.A 방선 · 선장 확인 서명`, `${d} D.P.A visit · Master sign`), '', 'sign', T('서명하기', 'Sign'), href + '/K'); return; }
        if (ceo) { if (g.vis && g.mas && (!px || g.dpa) && !g.ceo) add('vsd', n.s, T(`${d} D.P.A 방선 · C.E.O 서명`, `${d} D.P.A visit · C.E.O sign`), '', 'sign', T('서명하기', 'Sign'), 'tools/vst.html?home=dp'); return; }
        if (px && n.px === me && !g.vis) add('vsd', n.s, T(`${d} 위임받은 D.P.A 방선 작성`, `${d} D.P.A visit by proxy`), T('A~D 작성 후 방선자 서명', 'Fill A–D and sign'), 'sign', T('작성하기', 'Open'), href + '/A');
        if (dpa && px && g.vis && g.mas && !g.dpa && n.px !== me) add('vsd', n.s, T(`${d} D.P.A 방선 · D.P.A 검토 서명`, `${d} D.P.A visit · review`), T('위임 방선 ', 'Proxy ') + (n.pxn || ''), 'sign', T('서명하기', 'Sign'), href + '/K');
        if (dpa && (n.x || [])[0] && !(n.x || [])[1]) add('vsd', n.s, T(`${d} D.P.A 방선 · 조치기한 연장 D.P 승인`, `${d} D.P.A visit · extension`), '', 'wait', T('검토·결정', 'Review'), href + '/D'); });
      return out; }
    const STL = () => ({ wait: [U.T('승인 대기', 'Awaiting decision'), 'y'], sign: [U.T('서명 대기', 'Awaiting signature'), 'y'], rcv: [U.T('접수 대기', 'To process'), 'b'], mine: [U.T('사무실 결정 대기', 'Waiting for office'), 'g'], rej: [U.T('반려 — 보완 필요', 'Returned — revise'), 'r'] });
    /* 새 일 넣기 (같은 열쇠는 한 번만) */
    function put(list, scope) { const o = load(), have = new Set(o.it.map(x => x.k)), first = scope && !o.sc[scope]; let n = 0;
      list = (list || []).filter(x => !NOISY(x));
      list.forEach(x => { if (have.has(x.k)) return; have.add(x.k); o.it.unshift(Object.assign({ at: Date.now(), rd: !!first || !!x.rd }, x)); if (!first) n++; });
      if (scope) o.sc[scope] = 1; const cut = Date.now() - 30 * DAY; o.it = o.it.filter(x => x.at > cut).slice(0, 200); if (n || first || list.length) save(o); return n; }
    function scan() { if (window.top !== window || (C.bg)) return 0; try { const { scope, E } = events(); const n = scope ? put(E, scope) : 0; paint(); return n; } catch (e) { console.warn('inbox', e); return 0; } }
    const add = (x, scope) => { const n = put(Array.isArray(x) ? x : [x], scope); paint(); return n; };
    const unread = () => load().it.filter(x => !x.rd).length;
    function paint() { let p = 0; try { p = pend().filter(x => x.st !== 'mine').length; } catch (e) { } const n = unread() + p; document.querySelectorAll('[data-sjinbn]').forEach(b => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; b.title = U.T(`승인·처리 ${p} · 새 알림 ${n - p}`, `${p} to decide · ${n - p} new`); }); document.querySelectorAll('[data-sjapvn]').forEach(b => { b.hidden = !p; b.textContent = p > 99 ? '99+' : p; }); { const u = n - p; document.querySelectorAll('[data-sjnewn]').forEach(b => { b.hidden = !u; b.textContent = u > 99 ? '99+' : u; b.title = U.T(`새 알림 ${u}`, `${u} new`); }); } if (box && !box.hidden) list(); }
    const G = () => Object.fromEntries(Object.entries({ all: U.T('전체', 'All'), un: U.T('안 읽음', 'Unread'), pms: U.T('계획정비', 'Maintenance'), rsk: U.T('위험성', 'Risk'), vst: U.T('방선', 'Visits'), apv: U.T('승인·결정', 'Approvals') }).filter(([k]) => k === 'pms' ? PMSON() : k === 'rsk' ? U.toolOn('rsk') : true));
    const IC = { pms: 'pms', rsk: 'rsk', vst: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2', apv: 'M20 6 9 17l-5-5', rej: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-1', dev: 'dev' };
    let tab = '', PL = [];
    /* 알림·승인 항목의 선박 — 항목에 적힌 선박(n·view) 또는 제목에 든 선박 이름 */
    const shipOf = x => { if (x.n && U.VES.includes(x.n)) return x.n; const v = x.o && x.o.view; if (v) return v; const t = String(x.t || '') + ' ' + String(x.b || ''); return U.VES.find(n => t.includes(n)) || ''; };
    const strip = (t, n) => { let s = String(t || ''); if (n) s = s.replace(n + ' · ', '').replace(n + ' ', '').replace(n, ''); return s.replace(/^[\u{1F527}\u{1F6E1}\u{1F4DD}]\uFE0F?\s*/u, '').replace(/\b20\d\d\.(\d\d\.\d\d)/, '$1').replace(/^\s*·\s*/, '').trim(); };
    const kindL = x => { const k = String(x.k || ''); return /^vsx:/.test(k) ? U.T('공무 특별점검', 'Special insp.') : /^vsd:/.test(k) ? U.T('D.P.A 방선', 'D.P.A visit') : /^vst:/.test(k) ? U.T('방선', 'Visit') : ''; };
    const dayK = at => { const d = new Date(at), t = new Date(); t.setHours(0, 0, 0, 0); const k = Math.floor((t - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / DAY); return k <= 0 ? 0 : k === 1 ? 1 : k < 7 ? 2 : 3; };
    let sflt = '';
    function shipBar(L, get, unr) { if (U.role() !== 'office') return ''; const C2 = {}, U2 = {}; L.forEach(x => { const n = get(x) || 'OFFICE'; C2[n] = (C2[n] || 0) + 1; if (unr && !x.rd) U2[n] = (U2[n] || 0) + 1; }); const T = U.T;
      const nm = n => n === 'OFFICE' ? T('사무실·기타', 'Office / other') : n, lab = n => `${nm(n)} — ${C2[n] || 0}${U2[n] ? T(` (새 ${U2[n]})`, ` (${U2[n]} new)`) : ''}`;
      return `<label class="sji-s2"><span>${U.ic('ship', 16)}</span><select data-sjisel aria-label="${T('선박', 'Vessel')}"><option value="">${T('전체 선박', 'All vessels')} — ${L.length}</option>${[...U.VES, 'OFFICE'].map(n => `<option value="${U.esc(n)}" ${sflt === n ? 'selected' : ''} ${C2[n] ? '' : 'class="z"'}>${U.esc(lab(n))}</option>`).join('')}</select></label>`; }
    function list() { const T = U.T, o = load(), P0 = pend(), off = U.role() === 'office'; const inS = n => !sflt || (n || 'OFFICE') === sflt;
      const P = P0.filter(x => inS(x.n)); PL = P; if (!tab) tab = P0.some(x => x.st !== 'mine') ? 'apv' : 'news';
      const un = o.it.filter(x => !x.rd).length;
      box.querySelector('.sji-tb').innerHTML = `<button type="button" data-sjit="apv" class="${tab === 'apv' ? 'on' : ''}">${off ? T('승인함', 'Approvals') : T('요청·결정', 'Requests')} <b class="${P0.length ? 'y' : ''}">${P0.length}</b></button><button type="button" data-sjit="news" class="${tab === 'news' ? 'on' : ''}">${T('알림', 'Notifications')} <b class="${un ? 'r' : ''}">${un}</b></button>`;
      box.querySelector('[data-sjiall]').hidden = tab !== 'news' || !un;
      if (tab === 'apv') { const K = KIND(), S = STL(); box.querySelector('.sji-f').innerHTML = shipBar(P0, x => x.n); box.querySelector('.sji-f').hidden = !off || (!P0.length && !sflt);
        box.querySelector('.sji-l').innerHTML = P.length ? `<div class="sji-ah">${off ? T('결정·서명할 일 — 처리하면 목록에서 빠집니다', 'To decide or sign — items leave the list once done') : T('서명·조치할 일과 내가 보낸 요청의 진행 상황 — 반려된 건은 보완해서 다시 보내세요', 'To sign or close, and status of your requests')}</div>` + P.map((x, i) => `<div class="sji-c"><div class="sji-ct"><span class="sji-k ${(K[x.k] || [])[1] || ''}">${U.esc((K[x.k] || [x.k])[0])}</span>${off && x.n ? `<span class="sji-v">${U.esc(x.n)}</span>` : ''}<span class="sji-st ${S[x.st][1]}">${S[x.st][0]}</span></div><b>${U.esc(strip(x.t, off ? x.n : ''))}</b>${x.b ? `<small>${U.esc(x.b)}</small>` : ''}<button type="button" class="sji-go ${x.st === 'mine' ? '' : 'pri'}" data-sjip="${i}">${U.esc(x.btn)} →</button></div>`).join('')
          : `<div class="sji-e">${sflt ? T('이 선박은 결정·서명할 일이 없습니다 ✓', 'Nothing for this vessel ✓') : off ? T('결정·서명할 일이 없습니다 ✓', 'Nothing to decide ✓') : T('진행 중인 요청이 없습니다 ✓', 'No open requests ✓')}</div>`; return; }
      const A = o.it.filter(x => inS(shipOf(x))), L = A.filter(x => flt === 'all' || (flt === 'un' ? !x.rd : flt === 'apv' ? (x.g === 'apv' || x.g === 'rej') : x.g === flt));
      box.querySelector('.sji-f').hidden = false;
      box.querySelector('.sji-f').innerHTML = shipBar(o.it, shipOf, 1) + `<div class="sji-g">${Object.entries(G()).map(([k, l]) => { const c = k === 'all' ? A.length : k === 'un' ? A.filter(x => !x.rd).length : A.filter(x => k === 'apv' ? (x.g === 'apv' || x.g === 'rej') : x.g === k).length; return k !== 'all' && k !== 'un' && !c && flt !== k ? '' : `<button type="button" data-sjif="${k}" class="${flt === k ? 'on' : ''}">${l} <span>${c}</span></button>`; }).join('')}</div>`;
      const DN = [T('오늘', 'Today'), T('어제', 'Yesterday'), T('이번 주', 'This week'), T('이전', 'Earlier')]; let lastD = -1;
      box.querySelector('.sji-l').innerHTML = L.length ? L.map(x => { const n = shipOf(x), d = dayK(x.at), hd = d !== lastD ? `<div class="sji-d">${DN[d]}</div>` : ''; lastD = d;
          return `${hd}<button type="button" class="sji-r ${x.rd ? '' : 'un'}" data-sjik="${U.esc(x.k)}"><span class="dot"></span><span class="ic ${x.g}">${U.ic(IC[x.g] || 'pms', 18)}</span><span class="tx">${(off && n && !sflt) || kindL(x) ? `<span class="sji-tg">${off && n && !sflt ? `<i class="sji-sv">${U.esc(n)}</i>` : ''}${kindL(x) ? `<i class="sji-kd">${kindL(x)}</i>` : ''}</span>` : ''}<b>${U.esc(off ? strip(x.t, n) : x.t)}</b>${x.b ? `<small>${U.esc(x.b)}</small>` : ''}</span><span class="tm">${U.ago(x.at)}</span></button>`; }).join('')
        : `<div class="sji-e">${flt === 'un' ? T('안 읽은 알림이 없습니다 ✓', 'All caught up ✓') : sflt ? T('이 선박의 알림이 없습니다.', 'No notifications for this vessel.') : T('알림이 없습니다.<br>새 결함·청구·연기 요청·승인 결과 등이 생기면 여기에 쌓입니다.', 'No notifications yet.')}</div>`; }
    const base = () => /\/tools\//.test(location.pathname) ? '../' : '';
    function go(x) { const off = U.role() === 'office'; close(); if (x.fn) return x.fn();
      if (x.href) { location.href = base() + x.href; return; } if (!x.tool) return;
      const v = x.o && x.o.view, prev = C.get('view') || ''; if (off && v && prev !== v) C.set('view', v);
      const here = U.curTool() === x.tool;
      if (here && !(off && v && prev !== v)) { const a = (x.o || {}).attrs; if (a) { const b = document.createElement('button'); b.hidden = true; Object.entries(a).forEach(([k, val]) => b.setAttribute('data-' + k, val)); document.body.appendChild(b); b.click(); b.remove(); } return; }
      location.href = U.goHref(base(), x.tool, x.o); }
    function open(t0) { if (!box) { box = document.createElement('div'); box.className = 'sji'; box.innerHTML = `<div class="sji-bg"></div><div class="sji-p" role="dialog" aria-label="${U.T('알림함', 'Notifications')}"><div class="sji-h"><b>${U.T('알림함', 'Inbox')}</b><button type="button" data-sjiall>${U.T('모두 읽음', 'Mark all read')}</button><button type="button" class="x" aria-label="${U.T('닫기', 'Close')}">✕</button></div><div class="sji-tb"></div><div class="sji-f"></div><div class="sji-l"></div><div class="sji-ft">${U.T('최근 30일 · 이 기기에 보관 (푸시를 꺼도 여기에는 쌓입니다)', 'Last 30 days on this device (kept even when push is off)')}</div></div>`;
        document.body.appendChild(box);
        box.addEventListener('change', e => { const sl = e.target.closest('[data-sjisel]'); if (sl) { sflt = sl.value; list(); } });
        box.addEventListener('click', e => { const tb = e.target.closest('[data-sjit]'); if (tb) { tab = tb.dataset.sjit; return list(); } const pp = e.target.closest('[data-sjip]'); if (pp) { const x = PL[+pp.dataset.sjip]; if (x) go(x); return; }
          const f = e.target.closest('[data-sjif]'); if (f) { flt = f.dataset.sjif; return list(); } 
          if (e.target.closest('[data-sjiall]')) { const o = load(); o.it.forEach(x => { if (!sflt || (shipOf(x) || 'OFFICE') === sflt) x.rd = true; }); save(o); return paint(); }
          const r = e.target.closest('[data-sjik]'); if (r) { const o = load(), x = o.it.find(y => y.k === r.dataset.sjik); if (x) { x.rd = true; save(o); paint(); go(x); } return; }
          if (e.target.closest('.sji-bg,.x')) close(); }); }
      /* 휴대폰: 아래 탭(선대·승인·정비·위험성)은 가리지 않음 — 알림함을 탭 위까지만 */
      const bb = document.querySelector('.sjb-ph'); box.style.bottom = bb && bb.getClientRects().length ? Math.round(innerHeight - bb.getBoundingClientRect().top) + 'px' : '';
      if (bb && !bb._sjic) { bb._sjic = 1; bb.addEventListener('click', e => { if (!e.target.closest('[data-sjinb]')) close(); }, true); }
      box.classList.toggle('ph', !!(U.phone && U.phone())); scan(); tab = t0 || ''; box.hidden = false; list(); }
    function close() { if (box) box.hidden = true; }
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sjinb]'); if (a) { e.preventDefault(); open(a.dataset.sjinb || ''); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && box && !box.hidden) close(); });
    addEventListener('storage', e => { if (e.key === KEY) paint(); else if (/^sejul_sum_/.test(e.key || '')) scan(); });
    if (window.top === window) { setInterval(scan, 30e3); setTimeout(scan, 1500); }
    /* 끝난 일 읽음 처리 (예: 기기 승인 요청이 처리됨) */
    const read = f => { const o = load(); let n = 0; o.it.forEach(x => { if (!x.rd && f(x)) { x.rd = true; n++; } }); if (n) { save(o); paint(); } };
    return { scan, add, open, close, paint, unread, read, pend }; })();

  /* ================= 도구 미리 준비 (Speculation Rules prerender) =================
     앱을 켜 두면 계획정비·위험성 관리 화면을 뒤에서 미리 불러 둠 → 눌렀을 때 '불러오는 중' 없이 바로 열림 (Chrome·Edge·갤럭시)
     ?go= 같은 바로가기 주소는 미리 준비 대상이 아님 (그때는 예전처럼 불러옴) */
  (function () { if (window.top !== window || /[?&]bg=1/.test(location.search) || !(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
    const inTool = /\/tools\//.test(location.pathname), base = inTool ? '../' : '', here = location.pathname.split('/').pop();
    const cur = U.curTool(), urls = ['pms', 'rsk', 'inv', 'cert'].filter(t => t !== cur).map(t => U.toolUrl(base, t)).concat(inTool ? [base + 'index.html'] : []);
    const add = () => { if (document.getElementById('sjSpec') || !U.role()) return; const sc = document.createElement('script'); sc.type = 'speculationrules'; sc.id = 'sjSpec';
      const eager = u => /(pms|rsk)\.html$/.test(u); sc.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: urls.filter(eager), eagerness: 'eager' }, { source: 'list', urls: urls.filter(u => !eager(u)), eagerness: 'moderate' }].filter(r => r.urls.length) });   /* 재고·증서·앱 홈은 마우스를 올리거나 누를 때 준비 (메모리 절약) */
      document.head.appendChild(sc); };
    /* 켠 직후에는 지금 화면을 먼저 — 4초 뒤 준비 시작 */
    const go = () => setTimeout(add, document.prerendering ? 0 : 4000);
    if (document.prerendering) document.addEventListener('prerenderingchange', go, { once: true }); else if (document.readyState === 'complete') go(); else addEventListener('load', go); })();

  /* ================= 공통 결정 창 (검토·결정) =================
     작업 연기 · 청구서 · 결함 · 위험성 평가(DPA) · MoC 모두 같은 모양: 머리(종류·선박·번호·상태) → 요약 → 세부·이력 → 의견 → 버튼
     o = { kind, tool:'pms'|'rsk', vessel, no, title, sub, st:[label, tone], rows:[[k, html]], secs:[{h, html}], hist:[[at, who, text]],
           fields:[{id, label, type:'text'|'date'|'ta'|'num', value, min, max, ph, req}], acts:[{k, label, tone:'ok'|'cond'|'rej'|'neu', need:[fieldId], run(v, el)}] } */
  U.decide = function (o) { const T = U.T; let el = document.getElementById('sjd'); if (el) el.remove();
    /* DPA 결정(위험성 평가·변화관리)·작업 연기 결정은 DPA·관리자만 — 일반 계정은 내용만 보기 */
    if (U.role() === 'office' && (U.perm() === 'ceo' || (/DPA|회사 승인|company approval|작업 연기|Postponement/i.test(String(o.kind || '')) && !U.can('dpa')))) o = Object.assign({}, o, { acts: [], fields: [], secs: [...(o.secs || []), { h: '🔒', html: `<p>${T('DPA·관리자만 결정할 수 있습니다. 내용 확인만 가능합니다.', 'Only the DPA or an administrator can decide. View only.')}</p>` }] });
    el = document.createElement('div'); el.id = 'sjd'; el.className = 'sjd';
    const fld = f => { const at = `id="sjd_${f.id}" ${f.min ? `min="${U.esc(f.min)}"` : ''} ${f.max ? `max="${U.esc(f.max)}"` : ''} placeholder="${U.esc(f.ph || '')}"`;
      return `<label class="sjd-f ${f.type === 'ta' ? 'w' : ''}"><span>${f.label}${f.req ? ' <i>*</i>' : ''}</span>${f.type === 'ta' ? `<textarea ${at} rows="3">${U.esc(f.value || '')}</textarea>` : `<input type="${f.type === 'num' ? 'number' : f.type || 'text'}" ${at} value="${U.esc(f.value || '')}">`}</label>`; };
    const acts = o.acts || [], ord = { neu: 0, rej: 1, cond: 2, ok: 3 };
    el.innerHTML = `<div class="sjd-bg"></div><div class="sjd-p" role="dialog" aria-label="${U.esc(o.kind || '')}">
      <div class="sjd-h"><div class="sjd-ct"><span class="sjd-k ${o.tool || 'pms'}">${U.esc(o.kind || '')}</span>${o.vessel ? `<span class="sjd-v">${U.esc(o.vessel)}</span>` : ''}${o.no ? `<span class="sjd-no">${U.esc(o.no)}</span>` : ''}${o.st ? `<span class="sjst ${o.st[1] || 'wait'}">${U.esc(o.st[0])}</span>` : ''}<button type="button" class="sjd-x" aria-label="${T('닫기', 'Close')}">✕</button></div>
        <h2>${U.esc(o.title || '')}</h2>${o.sub ? `<div class="sjd-sub">${o.sub}</div>` : ''}</div>
      <div class="sjd-b">${(o.rows || []).length ? `<dl class="sjd-kv">${o.rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
        ${(o.secs || []).filter(x => x && x.html).map(x => `<section class="sjd-s"><h3>${x.h}</h3>${x.html}</section>`).join('')}
        ${(o.hist || []).length ? `<section class="sjd-s"><h3>${T('처리 이력', 'History')}</h3><ol class="sjd-tl">${o.hist.map(([at, who, tx]) => `<li><b>${U.esc(at || '')}</b> ${U.esc(who || '')}<span>${U.esc(tx || '')}</span></li>`).join('')}</ol></section>` : ''}
        ${(o.fields || []).length ? `<section class="sjd-s sjd-in"><h3>${T('결정 입력', 'Decision')}</h3><div class="sjd-fs">${o.fields.map(fld).join('')}</div></section>` : ''}
        <div class="sjd-err" role="alert"></div></div>
      <div class="sjd-ft"><button type="button" class="sjd-b0 sjd-x2">${T('닫기', 'Close')}</button>${acts.map((a, i) => [a, i]).filter(x => (x[0].tone || 'neu') === 'neu').map(([a, i]) => `<button type="button" class="sjd-a neu" data-sjda="${i}">${a.label}</button>`).join('')}<span class="sp"></span>${acts.map((a, i) => [a, i]).filter(x => (x[0].tone || 'neu') !== 'neu').sort((x, y) => (ord[x[0].tone] || 0) - (ord[y[0].tone] || 0)).map(([a, i]) => `<button type="button" class="sjd-a ${a.tone || 'neu'}" data-sjda="${i}" ${a.off ? 'disabled title="' + U.esc(a.off) + '"' : ''}>${a.label}</button>`).join('')}</div></div>`;
    document.body.appendChild(el); const close = () => el.remove(); el._close = close;
    const vals = () => { const v = {}; (o.fields || []).forEach(f => { const i = el.querySelector('#sjd_' + f.id); v[f.id] = i ? String(i.value || '').trim() : ''; }); return v; };
    el.addEventListener('click', async e => { if (e.target.closest('.sjd-bg,.sjd-x,.sjd-x2')) return close(); const b = e.target.closest('[data-sjda]'); if (!b || b.disabled) return;
      const a = acts[+b.dataset.sjda], v = vals(), er = el.querySelector('.sjd-err'); er.textContent = '';
      const miss = (a.need || []).filter(k => !v[k]); if (miss.length) { const f = (o.fields || []).find(x => x.id === miss[0]); er.textContent = T(`'${f ? f.label.replace(/<[^>]+>/g, '') : miss[0]}'을(를) 입력하세요.`, `Enter '${f ? f.label.replace(/<[^>]+>/g, '') : miss[0]}'.`); const i = el.querySelector('#sjd_' + miss[0]); if (i) i.focus(); return; }
      let r; try { r = await a.run(v, el); } catch (x) { r = x.message; } if (typeof r === 'string' && r) { er.textContent = r; return; } if (r !== false) close(); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { if (document.getElementById('sjd') === el) close(); document.removeEventListener('keydown', k); } });
    setTimeout(() => { const f = el.querySelector('.sjd-in textarea,.sjd-in input'); if (f && window.matchMedia('(min-width: 900px)').matches) f.focus(); }, 40); return el; };
  U.sjdTable = (head, rows) => `<div class="sjd-tw"><table class="sjd-t"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;

  /* ================= 작은 그래프 (라이브러리 없이 — 가볍고 인터넷 없이 됨) =================
     U.chart.cols(값[], 이름[], {hi, tone, unit}) — 세로 막대 · U.chart.hbars(줄[], 구분[]) — 선박별 누적 가로 막대 */
  U.chart = {
    /* o.ranges: [8, 12, 26] → 기간 바꾸기 단추 (vals 는 가장 긴 기간 길이), o.back: 지난 주들 (끝이 이번 주) */
    cols(vals, labels, o) { o = o || {};
      if (o.ranges) { const id = 'sjc' + (++U.chart._n), M = Math.max(...o.ranges), pad = Array(Math.max(0, M - vals.length)).fill(0); vals = o.back ? pad.concat(vals) : vals.concat(pad); if (o.key) { try { const r = +localStorage.getItem('sejul_cr_' + o.key); if (o.ranges.includes(r)) o.r = r; } catch (x) { } } U.chart._d[id] = { vals, o }; return `<div class="sjc-w" data-sjcw="${id}">${U.chart._seg(id, o.r || o.ranges[0])}</div>`; }
      if (!vals.some(v => v > 0)) return `<div class="sjc-none">${U.esc(o.empty || '아직 기록이 없습니다 · No records yet')}</div>`;
      const mx = Math.max(1, ...vals), sum = vals.reduce((x, y) => x + y, 0), thin = vals.length > 13 ? 4 : vals.length > 8 ? 2 : 1;
      return `<div class="sjc-cols" role="img" aria-label="${U.esc((o.aria || '') + ' — ' + U.T('합계', 'total') + ' ' + sum)}">${vals.map((v, i) => `<div class="sjc-c ${o.hi === i ? 'hi' : ''} ${o.tone ? 't-' + o.tone : ''}" tabindex="0" data-tip="${U.esc(labels[i] + ' · ' + v + (o.unit || U.T('건', '')))}"><span class="sjc-v">${v || ''}</span><i style="height:${Math.round(v / mx * 100)}%"></i><small>${i % thin && i !== o.hi ? '&nbsp;' : U.esc(labels[i])}</small></div>`).join('')}</div>`; },
    _n: 0, _d: {},
    _seg(id, r) { const D = U.chart._d[id], o = D.o, v = o.back ? D.vals.slice(-r) : D.vals.slice(0, r), lab = U.chart.weeks(r, o.back), sum = v.reduce((x, y) => x + y, 0);
      return `<div class="sjc-bar"><span class="sjc-sum">${U.T('합계', 'Total')} <b>${sum}</b>${U.T('건', '')}</span><span class="sjc-rg" role="group" aria-label="${U.T('기간', 'Range')}">${o.ranges.map(n => `<button type="button" data-sjcr="${id}:${n}" class="${n === r ? 'on' : ''}" aria-pressed="${n === r}">${n}${U.T('주', 'w')}</button>`).join('')}</span></div>`
        + U.chart.cols(v, lab, Object.assign({}, o, { ranges: null, hi: o.back ? r - 1 : 0 })); },
    hbars(rows, defs, o) { o = o || {}; const mx = Math.max(1, ...rows.map(r => r.segs.reduce((a, b) => a + b, 0)));
      return `<div class="sjc-leg">${defs.map(([n, c]) => `<span><i style="background:${c}"></i>${U.esc(n)}</span>`).join('')}</div><div class="sjc-h">${rows.map(r => { const t = r.segs.reduce((a, b) => a + b, 0);
        return `<${r.d ? 'button type="button"' : 'div'} class="sjc-hr" ${r.d ? Object.entries(r.d).map(([k, v]) => `data-${k}="${U.esc(v)}"`).join(' ') : ''} title="${U.esc(r.label + ' · ' + defs.map((d, i) => d[0] + ' ' + r.segs[i]).join(' · '))}"><span class="sjc-hl">${U.esc(r.label)}</span><span class="sjc-hb">${t ? r.segs.map((n, i) => n ? `<i style="width:${n / mx * 100}%;background:${defs[i][1]}"></i>` : '').join('') : `<em>${U.T('없음', 'none')}</em>`}</span><span class="sjc-ht">${t || ''}</span></${r.d ? 'button' : 'div'}>`; }).join('')}</div>`; },
    weeks(n, back) { const out = [], d0 = new Date(); for (let i = 0; i < n; i++) { const d = new Date(d0.getTime() + (back ? -(n - 1 - i) : i) * 7 * 864e5); out.push(back && i === n - 1 ? U.T('이번 주', 'This wk') : !back && i === 0 ? U.T('이번 주', 'This wk') : (d.getMonth() + 1) + '/' + d.getDate()); } return out; } };
  /* 저장 반응: 고친 내용이 저장되면 오른쪽 아래(휴대폰은 아래 가운데)에 '저장됨' 잠깐 표시 */
  U.saved = (() => { let el = null, tm = 0, t0 = 0, act = 0; ['pointerdown', 'keydown'].forEach(k => addEventListener(k, () => { act = Date.now(); }, true)); return msg => { if (Date.now() - t0 < 600 || Date.now() - act > 8000) return; t0 = Date.now(); try { if (!el) { el = document.createElement('div'); el.className = 'sj-saved'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.innerHTML = `<b>${U.ic('M20 6 9 17l-5-5', 12)}</b>${U.esc(msg || (navigator.onLine ? U.T('저장됨', 'Saved') : U.T('저장됨 · 오프라인 (연결되면 서버로 보냄)', 'Saved · offline (will send when online)')))}`; el.style.color = ''; requestAnimationFrame(() => el.classList.add('on')); clearTimeout(tm); tm = setTimeout(() => el.classList.remove('on'), 1600); } catch (e) { } }; })();
  ['online', 'offline'].forEach(k => addEventListener(k, () => { try { U.syncPaint(); } catch (e) { } }));
  /* 앱 확인 창 (브라우저 confirm 대신) — await U.ask(msg, {ok:'삭제', danger:true}) → true/false */
  U._askCss = () => { if (!document.getElementById('sjaskCss2')) { const st = document.createElement('style'); st.id = 'sjaskCss2'; st.textContent = '.sjask{position:fixed;inset:0;z-index:100000;background:rgba(10,18,38,.45);display:flex;align-items:center;justify-content:center;padding:16px}.sjask-c{background:#fff;border-radius:16px;max-width:620px;width:100%;padding:18px 18px 16px;box-shadow:0 10px 40px rgba(0,0,0,.25)}.sjask-h{display:flex;align-items:center;font-weight:800;font-size:18px;margin-bottom:12px}.sjask-h button{margin-left:auto;border:0;background:none;font-size:22px;cursor:pointer;color:#5B6578}.sjask p{white-space:pre-wrap;margin:0 0 16px;font-size:15px;line-height:1.55}.sjask-b{display:flex;gap:8px}.sjask-b button{flex:1;height:42px;border-radius:10px;font:inherit;font-weight:700;cursor:pointer;background:#fff;border:1px solid #C9D1DD}.sjask-b .r{color:#C0392B;border-color:#F2C4C4}.sjask-b .p{background:#1B2A4A;color:#fff;border-color:#1B2A4A}.sjask textarea{width:100%;box-sizing:border-box;min-height:90px;border:1px solid #C9D1DD;border-radius:10px;padding:10px 12px;font:inherit;font-size:15px;margin:-6px 0 14px;resize:vertical}.sjask textarea:focus{outline:2px solid #2F6FD6;border-color:#2F6FD6}'; document.head.appendChild(st); } };
  U.ask = (msg, o) => new Promise(res => { o = o || {}; const E = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    U._askCss();
    const x = document.createElement('div'); x.className = 'sjask'; x.innerHTML = `<div class="sjask-c" role="dialog" aria-modal="true"><div class="sjask-h">확인<button type="button" data-n aria-label="닫기">✕</button></div><p>${E(msg)}</p><div class="sjask-b"><button type="button" data-n>취소</button><button type="button" class="${o.danger ? 'r' : 'p'}" data-y>${E(o.ok || '확인')}</button></div></div>`;
    const end = v => { x.remove(); document.removeEventListener('keydown', kd, true); res(v); }, kd = e => { if (e.key === 'Escape') { e.preventDefault(); end(false); } };
    x.onclick = e => { if (e.target === x || e.target.closest('[data-n]')) end(false); else if (e.target.closest('[data-y]')) end(true); };
    document.addEventListener('keydown', kd, true); document.body.appendChild(x); try { x.querySelector('[data-y]').focus(); } catch (e) { } });
  /* 앱 입력 창 (브라우저 prompt 대신) — await U.askText(msg, {ok, ph, v}) → 문자열 / 취소면 null */
  U.askText = (msg, o) => new Promise(res => { o = o || {}; U._askCss();
    const E = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const x = document.createElement('div'); x.className = 'sjask'; x.innerHTML = `<div class="sjask-c" role="dialog" aria-modal="true"><div class="sjask-h">${E(o.title || '입력')}<button type="button" data-n aria-label="닫기">✕</button></div><p>${E(msg)}</p><textarea placeholder="${E(o.ph || '')}">${E(o.v || '')}</textarea><div class="sjask-b"><button type="button" data-n>취소</button><button type="button" class="p" data-y>${E(o.ok || '확인')}</button></div></div>`;
    const ta = x.querySelector('textarea'), end = v => { x.remove(); document.removeEventListener('keydown', kd, true); res(v); }, kd = e => { if (e.key === 'Escape') { e.preventDefault(); end(null); } };
    x.onclick = e => { if (e.target === x || e.target.closest('[data-n]')) end(null); else if (e.target.closest('[data-y]')) end(ta.value); };
    document.addEventListener('keydown', kd, true); document.body.appendChild(x); setTimeout(() => ta.focus(), 30); });
  /* ================= v102 미이행 조치 — 독촉 · 선장 확인 · 장기 미이행 =================
     자료: sejul_due (방선 도구가 만든 선박별 본선 미결 조치) · 서버 sj_nag (독촉·확인 기록) */
  U.due = () => { try { return JSON.parse(localStorage.getItem('sejul_due') || 'null'); } catch (e) { return null; } };
  U.dday = d => { if (!d) return null; const a = new Date(String(d).slice(0, 10) + 'T00:00:00'), b = new Date(); b.setHours(0, 0, 0, 0); return Math.round((a - b) / 864e5); };
  U.dueTy = { nc: ['부적합', 'r'], df: ['결함', 'b'], vst: ['방선 지적', 'g'], vsx: ['특별점검', 'o'], vsd: ['D.P.A 방선', 'p'] };
  U.nagHist = () => { try { return JSON.parse(localStorage.getItem('sejul_nag') || 'null') || { at: 0, rows: [] }; } catch (e) { return { at: 0, rows: [] }; } };
  U.nagLoad = async (ship, force) => { const h = U.nagHist(); if (!force && Date.now() - h.at < 120e3) return h.rows; const CL = window.SJCLOUD; if (!CL || !CL.rpc || !navigator.onLine) return h.rows;
    try { const rows = await CL.rpc('sj_nag_list', { p_ship: '' }); localStorage.setItem('sejul_nag', JSON.stringify({ at: Date.now(), rows: rows || [] })); return rows || []; } catch (e) { return h.rows; } };
  U._nagCss = () => { if (document.getElementById('sjnagCss')) return; const st = document.createElement('style'); st.id = 'sjnagCss'; st.textContent = `.sjnag .sjask-c{width:min(640px,96vw);max-height:90vh;display:flex;flex-direction:column}.sjnag .sjn-l{overflow:auto;flex:1;margin:8px 0;border:1px solid var(--sj-bd,#E1E6EE);border-radius:10px}.sjn-r{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-bottom:1px solid var(--sj-bd,#E1E6EE);font-size:13.5px;cursor:pointer}.sjn-r:last-child{border-bottom:0}.sjn-r input{margin-top:3px;width:18px;height:18px;flex:none}.sjn-r .tx{flex:1;min-width:0}.sjn-r .tx b{font-weight:700}.sjn-r small{display:block;color:var(--sj-tx3,#6B7588);font-size:12px;margin-top:2px}.sjn-c{display:inline-block;font-size:11.5px;font-weight:700;border-radius:6px;padding:1px 6px;margin-right:5px}.sjn-c.r{background:#FDECEC;color:#C62828}.sjn-c.b{background:#E8F0FB;color:#1D5FAE}.sjn-c.g{background:#E6F4EE;color:#1E7A52}.sjn-c.o{background:#FFF0E0;color:#B85C00}.sjn-c.p{background:#EEEAFB;color:#4E3AA8}.sjn-c.y{background:#FFF6D6;color:#8A6400}.sjn-c.k{background:#EEF1F6;color:#4A5568}.sjn-h{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:13px}.sjnag textarea{min-height:54px}.sjn-e{padding:24px;text-align:center;color:var(--sj-tx3,#6B7588)}`; document.head.appendChild(st); };
  U.nagRows = ship => { const du = U.due() || {}, L = ((du.ships || {})[ship] || []).slice(); return L; };
  U.nag = async (ship) => { U._askCss(); U._nagCss(); const T = U.T, E = U.esc, L = U.nagRows(ship);
    const x = document.createElement('div'); x.className = 'sjask sjnag'; document.body.appendChild(x);
    const draw = H => { const cnt = {}, last = {}; let ack = null; H.filter(r => r.ship === ship).forEach(r => { if (r.kind === 'ack') { if (!ack) ack = r; return; } cnt[r.item] = (cnt[r.item] || 0) + 1; if (!last[r.item]) last[r.item] = r; });
      const md = t => { const d = new Date(t); return (d.getMonth() + 1) + '.' + String(d.getDate()).padStart(2, '0'); }, mdt = t => { const d = new Date(t); return md(t) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
      const ov = L.filter(i => U.dday(i[4]) < 0).length;
      x.innerHTML = `<div class="sjask-c" role="dialog" aria-modal="true"><div class="sjask-h">📣 ${E(ship)} — ${T('미이행 조치 · 독촉', 'Open actions · reminder')}<button type="button" data-n aria-label="닫기">✕</button></div>
        <div class="sjn-h">${ov ? `<span class="sjn-c r">${T('기한 지남', 'Overdue')} ${ov}</span>` : ''}<span class="sjn-c y">${T('미결', 'Open')} ${L.length}</span>${ack ? `<span class="sjn-c g">✍ ${T('선장 확인', 'Master ack')} ${mdt(ack.at)}${ack.by_name ? ' · ' + E(ack.by_name) : ''}</span>` : `<span class="sjn-c k">${T('선장 확인 없음', 'Not acknowledged')}</span>`}</div>
        <div class="sjn-l">${L.length ? L.map((i, n) => { const dd = U.dday(i[4]), ty = U.dueTy[i[1]] || [i[1], 'k'], c = cnt[i[0]] || 0, la = last[i[0]];
          return `<label class="sjn-r"><input type="checkbox" data-ni="${n}" ${dd < 0 ? 'checked' : ''}><span class="tx"><span class="sjn-c ${ty[1]}">${ty[0]}</span><b>${E(i[2])}</b> ${E(i[3])}<small>${T('기한', 'Due')} ${E(String(i[4]).slice(5).replace('-', '.'))} ${dd < 0 ? `<span class="sjn-c r">${-dd}${T('일 지남', 'd over')}</span>` : dd <= 3 ? `<span class="sjn-c y">${dd}${T('일 남음', 'd left')}</span>` : ''} · ${c ? T(`독촉 ${c}회 · 마지막 ${md(la.at)} ${la.by_name || ''}`, `${c} reminder(s)`) : T('독촉 없음', 'No reminder')}</small></span></label>`; }).join('') : `<div class="sjn-e">${T('기한이 있는 미결 조치가 없습니다 ✓', 'No open actions with a due date ✓')}</div>`}</div>
        ${L.length ? `<p style="margin:0 0 4px">${T('한마디 (선택)', 'Message (optional)')}</p><textarea placeholder="${T('예: 이번 주 금요일까지 조치 결과 입력 바랍니다.', 'e.g. Please enter the results by Friday.')}"></textarea>` : ''}
        <div class="sjask-b"><button type="button" data-n>${T('닫기', 'Close')}</button>${L.length ? `<button type="button" class="r" data-y>📣 ${T('독촉 보내기', 'Send reminder')}</button>` : ''}</div></div>`; };
    draw(U.nagHist().rows); U.nagLoad(ship, true).then(draw);
    x.onclick = async e => { if (e.target === x || e.target.closest('[data-n]')) return x.remove(); if (!e.target.closest('[data-y]')) return;
      const sel = [...x.querySelectorAll('[data-ni]:checked')].map(c => L[+c.dataset.ni]); if (!sel.length) return U.toast(T('독촉할 항목을 고르세요', 'Pick items'));
      const msg = (x.querySelector('textarea') || {}).value || '';
      if (!await U.ask(T(`${ship}에 ${sel.length}건 독촉을 보냅니다.\n본선 기기로 알림이 가고, 본선 앱 첫 화면에 빨간 줄로 표시됩니다. 보낸 기록은 남습니다.`, `Send ${sel.length} reminder(s) to ${ship}?`), { ok: T('독촉 보내기', 'Send') })) return;
      try { await window.SJCLOUD.rpc('sj_nag_put', { p_ship: ship, p_items: sel.map(i => ({ k: i[0], t: `${(U.dueTy[i[1]] || [''])[0]} ${i[2]} ${i[3]}`.trim().slice(0, 200) })), p_msg: msg.trim() }); U.toast(T(`${ship}에 독촉을 보냈습니다 (${sel.length}건)`, 'Reminder sent')); draw(await U.nagLoad(ship, true)); }
      catch (er) { U.toast(T('보내지 못했습니다 — 인터넷 연결을 확인하세요', 'Could not send — check the connection') + ' (' + er.message + ')'); } }; };
  /* 독촉 대상 선박 목록 (사무실) — 선박마다 미결·기한 지남 수 → 누르면 U.nag */
  U.nagBoard = () => { U._askCss(); U._nagCss(); const T = U.T, E = U.esc, du = U.due() || {}, S = du.ships || {}, H = U.nagHist().rows;
    const x = document.createElement('div'); x.className = 'sjask sjnag';
    x.innerHTML = `<div class="sjask-c" role="dialog" aria-modal="true"><div class="sjask-h">📣 ${T('미이행 조치 · 독촉', 'Open actions · reminders')}<button type="button" data-n aria-label="닫기">✕</button></div><div class="sjn-l">${U.VES.map(v => { const L = S[v] || [], ov = L.filter(i => U.dday(i[4]) < 0).length, late = L.filter(i => U.dday(i[4]) < -7).length, ack = H.find(r => r.ship === v && r.kind === 'ack'), nn = H.filter(r => r.ship === v && r.kind === 'nag').length;
      return `<div class="sjn-r" data-nv="${E(v)}"><span class="tx"><b>${E(v)}</b> ${ov ? `<span class="sjn-c r">${T('기한 지남', 'Overdue')} ${ov}</span>` : ''}${late ? `<span class="sjn-c r">${T('7일 넘음', '>7 days')} ${late}</span>` : ''}<span class="sjn-c ${L.length ? 'y' : 'k'}">${T('미결', 'Open')} ${L.length}</span><small>${nn ? T(`독촉 ${nn}회`, `${nn} reminder(s)`) : T('독촉 없음', 'No reminder')}${ack ? ' · ' + T('선장 확인 ', 'Ack ') + new Date(ack.at).toLocaleDateString() : ''}</small></span><span style="font-size:20px;color:var(--sj-tx3)">›</span></div>`; }).join('')}</div><div class="sjask-b"><button type="button" data-n>${T('닫기', 'Close')}</button></div></div>`;
    x.onclick = e => { if (e.target === x || e.target.closest('[data-n]')) return x.remove(); const r = e.target.closest('[data-nv]'); if (r) { x.remove(); U.nag(r.dataset.nv); } }; document.body.appendChild(x); U.nagLoad('', true); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sjnag]'); if (!b) return; e.preventDefault(); b.dataset.sjnag ? U.nag(b.dataset.sjnag) : U.nagBoard(); });
  /* 본선 첫 화면 경고 — 기한 지난 조치 + 사무실 독촉 · 선장 확인 (확인 후 3일 · 새 독촉·새 기한 지남이 생기면 다시 펼침) · 알림 꺼짐 안내 */
  U.shipWarnHTML = () => { try { const T = U.T, E = U.esc; if (U.role() !== 'ship') return ''; const v = C.get('vessel') || '', du = U.due() || {}, L = ((du.ships || {})[v] || []).filter(i => U.dday(i[4]) < 0);
      const H = U.nagHist().rows.filter(r => r.ship === v), cnt = {}; H.filter(r => r.kind === 'nag').forEach(r => cnt[r.item] = (cnt[r.item] || 0) + 1);
      const ack = (() => { try { return JSON.parse(localStorage.getItem('sejul_ack') || 'null'); } catch (e) { return null; } })(), sig = L.map(i => i[0]).sort().join('|'), lastNag = (H.find(r => r.kind === 'nag') || {}).at || '';
      const folded = ack && ack.sig === sig && Date.now() - ack.at < 3 * 864e5 && (!lastNag || new Date(lastNag).getTime() <= ack.at);
      let h = '';
      if (L.length) h += folded ? `<div class="sjw sjw-f">⚠ ${T(`기한 지난 조치 ${L.length}건`, `${L.length} overdue`)} — ✍ ${T('선장 확인함', 'acknowledged')} ${new Date(ack.at).toLocaleDateString()} <a href="#" data-sjwopen>${T('보기', 'View')}</a></div>`
        : `<div class="sjw"><b>⚠ ${T(`기한 지난 조치 ${L.length}건`, `${L.length} overdue action(s)`)}</b><div class="sjw-l">${L.slice(0, 5).map(i => `· ${(U.dueTy[i[1]] || [''])[0]} ${E(i[2])} ${E(i[3]).slice(0, 40)} — ${-U.dday(i[4])}${T('일 지남', 'd over')}${cnt[i[0]] ? ` <b>(${T('사무실 독촉', 'office reminder')} ${cnt[i[0]]}${T('회', '')})</b>` : ''}`).join('<br>')}${L.length > 5 ? `<br>· ${T(`외 ${L.length - 5}건`, `+${L.length - 5} more`)}` : ''}</div><div class="sjw-b"><a class="sjw-go" href="${/\/tools\//.test(location.pathname) ? '../' : ''}${E(L[0][5] || 'tools/vst.html')}">${T('바로 입력 →', 'Open →')}</a><button type="button" data-sjack>✍ ${T('선장 확인', 'Master ack')}</button></div></div>`;
      if (localStorage.getItem('sejul_push_on') !== '1' && 'Notification' in window) h += `<div class="sjw sjw-p">🔕 ${T('알림이 꺼져 있습니다 — 사무실 독촉·기한 알림을 받을 수 없습니다', 'Notifications are off — you will miss reminders')} <a href="${/\/tools\//.test(location.pathname) ? '../' : ''}index.html#settings">${T('켜기', 'Turn on')}</a></div>`;
      return h ? `<style>.sjw{background:#D93636;color:#fff;border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:14px;line-height:1.5}.sjw-l{font-size:13px;margin-top:4px;opacity:.95}.sjw-b{display:flex;gap:8px;margin-top:10px}.sjw-b>*{flex:1;text-align:center;border:0;border-radius:8px;padding:9px;font:inherit;font-weight:800;font-size:14px;text-decoration:none}.sjw-go{background:#fff;color:#14244A}.sjw-b button{background:#FFE3E3!important;color:#A31515!important;opacity:1!important;cursor:pointer}#app>[data-sjwm]{padding:12px 14px 0}.sjw-f{background:#FDECEC;color:#8A1C1C;padding:8px 12px;font-size:13px}.sjw-f a{color:#C62828;font-weight:800;margin-left:6px}.sjw-p{background:#FFF6D6;color:#6B4E00;padding:9px 12px;font-size:13px}.sjw-p a{font-weight:800;color:#14244A;margin-left:6px}</style><div data-sjw>${h}</div>` : ''; } catch (e) { return ''; } };
  U.shipWarnMount = el => { if (!el || U.role() !== 'ship') return; const h = U.shipWarnHTML(); (el.closest('#app') || el).querySelectorAll('[data-sjwm]').forEach(x => x.remove());   /* v102.6: 한 번만 (두 번 나오던 것) */ if (h) el.insertAdjacentHTML('afterbegin', `<div data-sjwm>${h}</div>`); };
  document.addEventListener('click', async e => { const o = e.target.closest && e.target.closest('[data-sjwopen]'); if (o) { e.preventDefault(); try { localStorage.removeItem('sejul_ack'); } catch (x) { } const m = o.closest('[data-sjwm]'); if (m) m.outerHTML = `<div data-sjwm>${U.shipWarnHTML()}</div>`; return; }
    const a = e.target.closest && e.target.closest('[data-sjack]'); if (!a) return; e.preventDefault(); const T = U.T, v = C.get('vessel') || '', L = (((U.due() || {}).ships || {})[v] || []).filter(i => U.dday(i[4]) < 0);
    if (!await U.ask(T(`기한 지난 조치 ${L.length}건을 선장이 확인했습니다.\n확인 기록이 사무실로 갑니다. 3일 안에 조치하지 않으면 다시 펼쳐집니다.`, `Acknowledge ${L.length} overdue action(s)?`), { ok: T('선장 확인', 'Acknowledge') })) return;
    try { await window.SJCLOUD.rpc('sj_ack', { p_txt: L.map(i => i[2]).join(', ').slice(0, 200) }); } catch (er) { U.toast(T('서버에 보내지 못했습니다 — 인터넷이 되면 다시 눌러 주세요', 'Could not reach the server')); return; }
    localStorage.setItem('sejul_ack', JSON.stringify({ at: Date.now(), sig: L.map(i => i[0]).sort().join('|') })); U.nagLoad('', true); const m = a.closest('[data-sjwm]'); if (m) m.outerHTML = `<div data-sjwm>${U.shipWarnHTML()}</div>`; U.toast(T('선장 확인을 보냈습니다', 'Acknowledged')); });
  U.toast = (msg, ms) => { try { let el = document.querySelector('.sj-toast1'); if (!el) { el = document.createElement('div'); el.className = 'sj-saved sj-toast1'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = msg; requestAnimationFrame(() => el.classList.add('on')); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), ms || 4500); } catch (e) { } };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sjcr]'); if (!b) return; const [id, n] = b.dataset.sjcr.split(':'), w = b.closest('[data-sjcw]'); if (w && U.chart._d[id]) { w.innerHTML = U.chart._seg(id, +n); try { localStorage.setItem('sejul_cr_' + (U.chart._d[id].o.key || ''), n); } catch (x) { } } });
  U.CC = { od: 'var(--sj-red,#D93636)', d7: 'var(--sj-amb,#E0A100)', def: 'var(--sj-pur,#7C4DDB)', apv: 'var(--sj-blu,#1F64B8)', ok: 'var(--sj-grn,#2FA36B)', g: 'var(--sj-gry,#8A94A6)', brand: 'var(--sj-blu,#1F64B8)' };
  /* ===================== v100.68 공통 입력 규칙 (모든 도구 같은 방식) =====================
     U.F.guard  — 이미 적힌 칸·날짜·선택·체크를 고치려 하면 「수정하시겠습니까?」 (빈 칸에 처음 쓰는 건 묻지 않음)
     U.F.dirty  — 이 화면에서 바뀐 것이 있는지 · U.F.leave(go, save) — 바뀐 것이 있을 때만 「저장하고 목록으로 갑니다」
     U.LG       — 변경 이력 (누가 · 언제 · 어느 칸 · 옛 값 → 새 값 · 서명 뒤 수정) — 기록 안 lg 에 저장, 기기끼리 키별로 합쳐짐
     U.F.css    — 아래 바 (.sjbar) 공통 모양 */
  U.F = U.F || {};
  U.who = () => { const T = U.T; let n = ''; try { const m = U.me(); if (m && m.user && m.user.name) n = m.user.name; } catch (e) { } if (!n) n = String(C.get('pcname') || C.get('name') || '').trim();
    if (U.role() === 'ship') { const v = String(C.get('vessel') || '').trim(); return `${v ? v + ' ' : ''}${T('선박', 'ship')}${n && n !== v ? ' · ' + n : ''}`; } const tm = (U.TEAMS.find(x => x[0] === U.team()) || [])[1] || ''; return n + (tm ? ` (${tm})` : ''); };
  U.devKind = () => { try { return U.phoneDev() ? U.T('휴대폰', 'Phone') : 'PC'; } catch (e) { return 'PC'; } };
  /* --- 수정 확인 --- o: { zone(el)→true면 검사, ask(msg, ok, danger)→Promise<bool>, choice: '선택 버튼 묶음 안 버튼' 선택자 } */
  U.F.guard = function (o) { if (U.F._g) return; U.F._g = 1; o = o || {}; const OK = new WeakSet(); let busy = false;
    const ask = o.ask || ((m, ok, danger) => U.ask(m, { ok, danger }));
    const zone = el => !!(el && el.closest && !el.disabled && !el.readOnly && !el.closest('[data-noguard]') && (o.zone ? o.zone(el) : true));
    const filled = el => el.type === 'checkbox' ? el.checked : String(el.value || '').trim() !== '';
    const conf = async (el, msg, after, okLbl, danger) => { if (busy) return; busy = true; let y = false; try { y = await ask(msg, okLbl || U.T('수정', 'Edit'), danger); } catch (e) { } busy = false; if (y) { OK.add(el); try { after && after(); } catch (e) { } } };
    const pick = n => { try { n.showPicker(); } catch (er) { n.focus(); } };
    document.addEventListener('beforeinput', e => { const el = e.target; if (!(el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && /^(text|number|email|tel|url|search|)$/.test(el.type)))) return; if (el.type === 'search' || !zone(el) || OK.has(el)) return;
      if (!filled(el)) { OK.add(el); return; } e.preventDefault(); conf(el, U.T('이미 적힌 내용을 수정하시겠습니까?', 'Edit the text already entered?'), () => el.focus()); }, true);
    document.addEventListener('mousedown', e => { const t = e.target.closest && e.target.closest('select, input[type=date]:not(.dpk-n)'); if (!t || !zone(t) || OK.has(t) || !filled(t)) return; e.preventDefault(); e.stopImmediatePropagation(); conf(t, U.T('이미 고른 것을 수정하시겠습니까?', 'Change the value already chosen?'), () => pick(t)); }, true);
    document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('input[type=date]:not(.dpk-n)'); if (!t || !zone(t) || OK.has(t) || !filled(t)) return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
    document.addEventListener('keydown', e => { const t = e.target; if (!(t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && t.type === 'date'))) return; if (e.key === 'Tab' || e.key === 'Escape') return; if (!zone(t) || OK.has(t) || !filled(t)) return; e.preventDefault(); conf(t, U.T('이미 적힌 날짜·선택을 수정하시겠습니까?', 'Change the date / choice already entered?'), () => t.focus()); }, true);
    if (o.choice) document.addEventListener('click', e => { const b = e.target.closest && e.target.closest(o.choice); if (!b || !zone(b)) return; const g = b.parentNode; if (OK.has(g) || b.classList.contains('on') || !g.querySelector('button.on, .on')) return;
      e.preventDefault(); e.stopImmediatePropagation(); conf(g, U.T('이미 고른 것을 바꾸시겠습니까?', 'Change the option already chosen?'), () => { b.click(); setTimeout(() => OK.delete(g), 50); }, U.T('바꾸기', 'Change')); }, true);
    document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('input[type=checkbox]'); if (!c || !zone(c) || OK.has(c) || c.checked) return; e.preventDefault(); e.stopImmediatePropagation(); conf(c, U.T('체크를 해제하시겠습니까?', 'Uncheck this?'), () => { c.click(); setTimeout(() => OK.delete(c), 50); }, U.T('해제', 'Uncheck')); }, true);
    U.F.guardOK = el => OK.add(el); };
  /* --- 바뀐 것 표시 --- o: { zone(el), choice } · 화면이 바뀌면 U.F.dirty.clear() */
  U.F.dirty = { v: false, get() { return !!this.v || !!window.__sjDirty; }, set() { this.v = true; window.__sjDirty = true; }, clear() { this.v = false; window.__sjDirty = false; } };
  U.F.track = function (o) { if (U.F._t) return; U.F._t = 1; o = o || {}; const z = el => el && el.closest && (o.zone ? o.zone(el) : true);
    ['input', 'change'].forEach(k => document.addEventListener(k, e => { if (e.isTrusted && z(e.target) && !(e.target.type === 'search')) U.F.dirty.set(); }, true));
    if (o.choice) document.addEventListener('click', e => { if (e.isTrusted && e.target.closest && e.target.closest(o.choice) && z(e.target)) U.F.dirty.set(); }, true); };
  U.F.leave = async function (go, save) { if (!U.F.dirty.get()) return go(); if (!(await U.ask(U.T('저장하고 목록으로 갑니다.', 'Save and go back to the list.'), { ok: U.T('확인', 'OK') }))) return; try { const a = document.activeElement; if (a && a.blur) a.blur(); if (save) await save(); } catch (e) { } U.F.dirty.clear(); go(); };
  /* --- 아래 바 모양 (방선 보고서·관리대장과 같음) --- */
  U.F.css = () => { if (document.getElementById('sjfCss')) return; const st = document.createElement('style'); st.id = 'sjfCss'; st.textContent = `.sjbar{position:sticky;bottom:0;z-index:30;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--sj-sf,#fff);border:1px solid var(--sj-bd,#DDE3EC);border-radius:14px;padding:10px 12px;margin-top:14px;box-shadow:0 -4px 14px rgba(20,36,74,.08)}.sjbar .sp{flex:1}.sjbar .mu{color:var(--sj-tx2,#5B6578);font-size:13px}.sjbar .btn{min-height:40px}.sjbar .sv{background:var(--sj-blu,#1F64B8);border-color:var(--sj-blu,#1F64B8);color:#fff;font-weight:800}.sjbar .dl{color:#C0392B;border-color:#F2C4C4}
html.sj-phone .sjbar{display:none}
.lgln{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--sj-tx2,#5B6578);background:var(--sj-sf2,#F3F5F9);border:1px solid var(--sj-bd,#E1E6EE);border-radius:10px;padding:6px 12px;margin:0 0 12px}.lgln b{color:var(--sj-tx,#1B2A4A)}.lgln .sp{flex:1}.lgw2{color:#C62828;font-weight:700}
.lgw{border:1px solid #E1E6EE;border-radius:10px;overflow:auto;max-height:60vh;font-size:14px;text-align:left}.lgr{display:grid;grid-template-columns:92px 150px minmax(0,1fr);gap:10px;padding:9px 12px;border-top:1px solid #EEF1F5}.lgr:first-child{border-top:0}.lgr:nth-child(even){background:#FAFBFC}.lgr.s{background:#FFF5F5}.lgr small{display:block;color:#7A8497;font-size:12px}.lgt{color:#5B6578;font-variant-numeric:tabular-nums}.lgc{color:#3A4558;overflow-wrap:anywhere}.lgs{font-style:normal;background:#FDECEC;color:#C62828;border-radius:99px;padding:0 7px;font-size:12px;font-weight:700}
.sjask-c.lgx{max-width:760px}
@media(max-width:600px){.lgr{grid-template-columns:minmax(0,1fr)}.lgln{font-size:12.5px}}`; document.head.appendChild(st); };
  /* --- 변경 이력 --- */
  U.LG = (() => { const L = {}, MAX = 100, SKIP = new Set(['u', 'lu', 'at', 'at0', 'at1', 'ct', 'nt', 'rn', 'cdev', 'cuid', 'nver', 'ndone', 'phx', 'cphx', 'kind', 'id', 'lg', 'own', 'px', 'img', 'cleared', 'rel', 'esg', 'eduL', 'sgm', 'vtA', 'rno', 'upd', 'updatedAt', 'dr', 'ev', '_p', 'rev']);
    const isSig = v => v && typeof v === 'object' && !Array.isArray(v) && ('img' in v);
    const sigV = v => v.img && !v.cleared ? 'SIG:' + (v.name || '') + '|' + (v.at1 || v.at || v.u || '') : '';   /* at1 = 실제로 다시 서명한 때 */   /* v102.12: 같은 사람이 다시 서명해도 이력에 남게 서명 때를 함께 */
    L.flat = function flat(o, pre, out) { out = out || {}; if (o == null || typeof o !== 'object') return out; for (const k of Object.keys(o)) { if (SKIP.has(k)) continue; const v = o[k], p = pre ? pre + '.' + k : k;
        if (isSig(v)) out[p] = sigV(v); else if (Array.isArray(v)) { if (v.every(x => x == null || typeof x !== 'object')) out[p] = v.join('|'); else if (v.length > 80) out[p] = '[' + v.length + ']'; else v.forEach((x, i) => { if (x && typeof x === 'object') { if (isSig(x)) out[p + '.' + i] = sigV(x); else flat(x, p + '.' + i, out); } else if (x != null) out[p + '.' + i] = String(x); }); } else if (v && typeof v === 'object') flat(v, p, out); else if (v !== undefined && v !== null) out[p] = String(v); } return out; };
    L.hasSig = function hs(o) { if (!o || typeof o !== 'object') return false; if (isSig(o)) return !!(o.img && !o.cleared); return Object.keys(o).some(k => k !== 'lg' && hs(o[k])); };
    L.val = (p, v) => { if (v == null || v === '') return ''; v = String(v); if (v.startsWith('SIG:')) { const [nm, t] = v.slice(4).split('|'); if (!t || isNaN(+t)) return nm || '서명'; const d = new Date(+t), q = n => String(n).padStart(2, '0'); return `${nm || '서명'} (${q(d.getMonth() + 1)}.${q(d.getDate())} ${q(d.getHours())}:${q(d.getMinutes())} 서명)`; } if (/^\d{4}-\d\d-\d\d$/.test(v)) return v.replace(/-/g, '.'); if (v === 'true') return '✓'; if (v === 'false') return '—'; v = v.replace(/\s+/g, ' ').trim(); return v.length > 60 ? v.slice(0, 58) + '…' : v; };
    /* rec 에 이력 추가 — old: 고치기 전 기록(객체, 없으면 '작성'), o: { label(path, rec)→칸 이름, photo(path)→사진 칸?, signedAt(path, old)→서명 뒤?, created: '작성' 글, dev } */
    L.diff = function (rec, old, o) { o = o || {}; if (!rec) return; const t = Date.now(), who = U.who(), dv = U.devKind(), dev = o.dev || 'x'; rec.lg = rec.lg && typeof rec.lg === 'object' && !Array.isArray(rec.lg) ? rec.lg : {};
      const add = (p, f, a, b, sg) => { const E = Object.entries(rec.lg).filter(([, e]) => e && e.p === p && e.by === who && t - (e.u || 0) < 5 * 60e3).sort((x, y) => (y[1].u || 0) - (x[1].u || 0))[0];
        if (E) { const e = Object.assign({}, E[1], { u: t, b, f }); if ((e.a || '') === (b || '')) delete rec.lg[E[0]]; else rec.lg[E[0]] = e; return; } rec.lg[dev + '-' + t.toString(36) + '-' + Math.random().toString(36).slice(2, 5)] = { u: t, by: who, dv, f, p, a: a || '', b: b || '', s: sg ? 1 : 0 }; };
      if (!old) add('*', o.created || U.T('작성', 'Created'), '', o.createdVal || '', 0);
      else { const A = L.flat(old), B = L.flat(rec), K = new Set([...Object.keys(A), ...Object.keys(B)]); let n = 0;
        for (const p of K) { const a = A[p] || '', b = B[p] || ''; if (a === b) continue; if (++n > 40) break; if (o.skip && o.skip(p)) continue;
          const sg0 = a.startsWith('SIG:') || b.startsWith('SIG:'); let f = (o.label && o.label(p, rec)) || p, av = L.val(p, a), bv = L.val(p, b);
          if (sg0) { f = f + (b ? (a ? U.T(' 다시 서명', ' re-signed') : '') : U.T(' 지움', ' cleared')); av = ''; bv = b ? L.val(p, b) : ''; }   /* 이름 (MM.DD HH:MM 서명) */
          if (o.photo && o.photo(p)) { const na = a ? a.split('|').length : 0, nb = b ? b.split('|').length : 0; av = ''; bv = nb > na ? U.T(`사진 ${nb - na}장 추가`, `${nb - na} photo(s) added`) : U.T(`사진 ${na - nb}장 삭제`, `${na - nb} photo(s) removed`); }
          add(p, f, av, bv, !sg0 && o.signedAt ? o.signedAt(p, old) : 0); } }
      const E = Object.entries(rec.lg); if (E.length > MAX) E.sort((x, y) => (x[1].u || 0) - (y[1].u || 0)).slice(0, E.length - MAX).forEach(([k]) => delete rec.lg[k]); };
    /* 서명 뒤 수정: 고친 칸이 들어 있는 묶음(경로 앞 1~2단계)이 이미 서명돼 있었으면 */
    L.signedIn = (p, old, roots) => { const s = p.split('.'); for (const d of [2, 1]) { if (s.length <= d) continue; if (d === 1 && roots && roots.includes(s[0])) continue; let x = old; for (const k of s.slice(0, d)) x = x && x[k]; if (x && typeof x === 'object' && L.hasSig(x)) return 1; } return 0; };
    L.list = r => Object.values((r && r.lg) || {}).filter(e => e && e.u).sort((a, b) => b.u - a.u);
    /* v102.7: 관리대장 목록용 요약 — 마지막 수정 한 줄 + 줄 수 (목록 줄마다 '마지막 수정') */
    L.sum = r => { const Ls = L.list(r), e = Ls[0]; return e ? { u: e.u, by: e.by || '', f: e.f || '', s: e.s ? 1 : 0, n: Ls.length, ns: Ls.filter(x => x.s).length, l: Ls.slice(0, 30).map(x => { const y = Object.assign({}, x); delete y.p; return y; }) } : null; };   /* l = 최근 30줄 (목록에서 바로 이력 창) */
    /* 목록에서 [🕘] 눌러 문서를 열면 이력 창까지 바로 */
    L.autoKey = 'sejul_lg_auto';
    L.time = u => { const d = new Date(u), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
    L.lineHTML = (r, t0) => { const E = U.esc, Ls = L.list(r), e = Ls[0], ns = Ls.filter(x => x.s).length; return e ? `<span>🕘 ${U.T('마지막 수정', 'Last edit')} <b>${E(L.time(e.u))} · ${E(e.by || '')}</b></span><span class="sp"></span>${ns ? `<span class="lgw2">⚠ ${U.T('서명 뒤 수정', 'Edited after signing')} ${ns}${U.T('건', '')}</span>` : ''}` : `<span>🕘 ${U.T('마지막 수정', 'Last edit')} <b>${E(t0 ? L.time(t0) : '—')}</b> <span style="opacity:.75">· ${U.T('고친 사람 기록은 이 버전부터', 'editor log starts from this version')}</span></span>`; };
    /* 화면 맨 위 한 줄 넣기 (있으면 고침) */
    L.mount = (host, r, t0) => { if (!host) return; try { if (r && r.id && sessionStorage.getItem(L.autoKey) === String(r.id)) { sessionStorage.removeItem(L.autoKey); setTimeout(() => L.open(r, r.no || (r.h && r.h.no) || ''), 300); } } catch (e) { } let el = host.querySelector(':scope > .lgln'); if (!r) { if (el) el.remove(); return; } U.F.css(); const h = L.lineHTML(r, t0); if (!el) { el = document.createElement('div'); el.className = 'lgln'; host.insertBefore(el, host.firstChild); } if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } };
    L.open = (r, title) => { const E = U.esc, Ls = L.list(r); U._askCss(); U.F.css(); const x = document.createElement('div'); x.className = 'sjask';
      x.innerHTML = `<div class="sjask-c lgx" role="dialog" aria-modal="true"><div class="sjask-h">🕘 ${U.T('변경 이력', 'Change log')} — ${E(title || '')}<button type="button" data-n aria-label="닫기">✕</button></div><p style="font-size:13px;color:#5B6578;margin:-4px 0 10px">${U.T(`최근 것이 위 · 같은 사람이 같은 칸을 5분 안에 고친 것은 한 줄 · 기록마다 최근 ${MAX}줄`, `Newest first · edits to the same field within 5 min are merged · last ${MAX} lines kept`)}</p>
        <div class="lgw">${Ls.length ? Ls.map(e => `<div class="lgr${e.s ? ' s' : ''}"><span class="lgt">${E(L.time(e.u).slice(5))}</span><span><b>${E(e.by || '')}</b><small>${E(e.dv || '')}</small></span><span><b>${E(e.f || '')}</b>${e.s ? ` <i class="lgs">${U.T('서명 뒤 수정', 'after signing')}</i>` : ''}<br><span class="lgc">${e.a && e.b ? `${E(e.a)} → ${E(e.b)}` : e.b ? E(e.b) : e.a ? `${E(e.a)} → (${U.T('빈칸', 'blank')})` : `(${U.T('빈칸', 'blank')})`}</span></span></div>`).join('') : `<div style="padding:14px;color:#5B6578">${U.T('아직 남은 이력이 없습니다 — 이 버전부터 고친 내용이 쌓입니다.', 'No history yet — edits are logged from this version.')}</div>`}</div>
        <div class="sjask-b" style="margin-top:14px"><button type="button" data-n>${U.T('닫기', 'Close')}</button></div></div>`;
      const end = () => { x.remove(); document.removeEventListener('keydown', kd, true); }, kd = e => { if (e.key === 'Escape') { e.preventDefault(); end(); } }; x.onclick = e => { if (e.target === x || e.target.closest('[data-n]')) end(); }; document.addEventListener('keydown', kd, true); document.body.appendChild(x); };
    return L; })();
})();
