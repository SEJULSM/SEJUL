/* ===== SEJUL 앱 공통 (PWA) — 각 도구 페이지 맨 앞에서 먼저 실행 =====
   공통 설정(PC 이름 · 언어 · 선박 · 데이터 폴더)을 한 곳(sejul_common_*)에 두고, 도구별 저장 키와 양방향으로 맞춤.
   도구 코드는 그대로 두고 저장 키만 연결하므로, 도구를 따로(HTML 파일) 써도 동작은 같음. */
(function () {
  const C = window.SJAPP = window.SJAPP || {};
  C.ver = 'v2026.12.24.1715';
  C.inApp = true;
  /* v91: 관리대장 안에서 원래 도구 화면을 그대로 보여 줄 때 (?embed=1 · 창 안의 창) — 메뉴·머리줄을 숨기고 내용만 */
  C.embed = /[?&]embed=1\b/.test(location.search) && window.top !== window;
  /* v94.17: 관리대장에서 결함 등록·결함 화면을 열 때 계획정비 화면이 잠깐 보이지 않게 가림 (등록 서식·결함 카드만 보임) */
  try { const g0 = C.embed ? new URLSearchParams(location.search).get('go') : null, f0 = g0 ? (JSON.parse(g0) || {}).fn : '';
    if (f0 === 'sjRegDefNew' || f0 === 'sjDefFlow') { const de = document.documentElement; de.classList.add('sj-cover');
      const st = document.createElement('style'); st.textContent = 'html.sj-cover body>*:not(.sjrd):not(.sjsp):not(.sj-toast):not(.sjph-v){visibility:hidden!important}html.sj-cover body{background:var(--sj-bg,#F3F5F9)!important}html.sj-cover body:before{content:"' + '불러오는 중… Loading…' + '";position:fixed;top:40%;left:0;right:0;text-align:center;color:#5B6578;font-size:15px}html.sj-cover body:has(.sjrd):before{content:none}'; de.appendChild(st);
      const rdy = () => { try { parent.postMessage({ kind: 'SEJUL-PANE-READY' }, location.origin); } catch (e) { } }; new MutationObserver((m, ob) => { if (document.querySelector('.sjrd')) { ob.disconnect(); setTimeout(rdy, 30); } }).observe(de, { childList: true, subtree: true });
      window.sjUncover = () => { de.classList.remove('sj-cover'); rdy(); }; setTimeout(() => { if (!document.querySelector('.sjrd')) window.sjUncover(); else rdy(); }, 8000); } } catch (e) { }
  if (C.embed) { const de = document.documentElement; de.classList.add('sj-embed'); const st = document.createElement('style'); st.textContent = 'html.sj-embed .sjr,html.sj-embed .sjmob,html.sj-embed .sjb,html.sj-embed #top,html.sj-embed header.top,html.sj-embed header.hd.sjt,html.sj-embed .sjtb-back,html.sj-embed #mtab,html.sj-embed #sjUpd,html.sj-embed .sj-toast1{display:none!important}html.sj-embed body{padding-left:0!important;padding-top:0!important;padding-bottom:0!important}html.sj-embed main{padding-bottom:24px!important}html.sj-embed body .tabs{top:0!important}html.sj-embed body .itb{top:54px!important}html.sj-embed body .pvbar{top:0!important}'; de.appendChild(st);
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href*="reg.html"],a[href$="index.html"]'); if (!a) return; e.preventDefault(); e.stopPropagation(); try { parent.postMessage({ kind: 'SEJUL-PANE-CLOSE' }, location.origin); } catch (x) { } }, true); }
  /* 도구별 키 ↔ 공통 키 */
  const MAP = {
    pcname: ['sejul_pms_pcname', '_rskPcName'],
    lang: ['sejul-pms-lang', 'sejul_rsk_tool_v1_lang']
  };
  const ls = window.localStorage, rawSet = Storage.prototype.setItem, rawGet = Storage.prototype.getItem;
  const get = k => { try { return rawGet.call(ls, k); } catch (e) { return null; } };
  const put = (k, v) => { try { rawSet.call(ls, k, v); } catch (e) { } };
  C.get = k => get('sejul_common_' + k);
  /* 글자 크기 (설정 → 글자 크기) — 앱 홈·모든 도구 공통 */
  C.applyZoom = () => { const z = +get('sejul_common_zoom') || 1; document.documentElement.style.zoom = z === 1 ? '' : String(z); };
  try { C.applyZoom(); } catch (e) { }
  C.set = (k, v) => { put('sejul_common_' + k, v); (MAP[k] || []).forEach(t => put(t, v)); };
  /* 1) 시작할 때: 공통 → 도구 키 (공통 값이 없으면 도구 값에서 공통을 채움) */
  for (const [k, ts] of Object.entries(MAP)) { const v = C.get(k); if (v) ts.forEach(t => put(t, v)); else { const tv = ts.map(get).find(Boolean); if (tv) C.set(k, tv); } }
  /* 2) 도구가 자기 키를 바꾸면 공통에도 반영 */
  const REV = {}; Object.entries(MAP).forEach(([k, ts]) => ts.forEach(t => REV[t] = k));
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === ls && REV[k]) { put('sejul_common_' + REV[k], v); REV[k] && MAP[REV[k]].forEach(t => t !== k && put(t, v)); } };
  /* v2026.12.18.1200: 큰 목록(관리대장 목록 · 방선 보고서 사본)은 브라우저 메모 칸(localStorage, 약 5MB) 대신 기기 데이터베이스(IndexedDB 'sejul_big')에 저장
     — 도구 코드는 그대로 localStorage.getItem/setItem 을 쓰고, 여기서 이 키들만 메모리 사본 + 기기 DB로 돌림
     — 같은 기기의 다른 화면·숨은 화면에는 BroadcastChannel 로 알리고 'storage' 이벤트를 똑같이 일으킴 (기존 화면 갱신 코드 그대로 동작)
     — 기기 DB를 다 읽으면 SJAPP.bigReady 가 끝나고, 읽은 키마다 'storage' 이벤트 + 'sejul-big-ready' 이벤트 */
  const BIG = /^sejul_(reg_(nc|vdf|def|acc|nm|moc)|vst_hubrep|vsx_hubrep|vsd_hubrep)$/, M = new Map(), PRE = new Set();
  const rawRemove = Storage.prototype.removeItem, setP = Storage.prototype.setItem, getP = Storage.prototype.getItem;
  let bdb = null; const bOpen = () => bdb || (bdb = new Promise(res => { try { const r = indexedDB.open('sejul_big', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } }));
  const bPut = (k, v) => bOpen().then(db => { if (!db) return; try { const tx = db.transaction('kv', 'readwrite'), o = tx.objectStore('kv'); v == null ? o.delete(k) : o.put(v, k); } catch (e) { console.warn('sejul_big put', k, e); } });
  let bch = null; try { bch = new BroadcastChannel('sejul_big'); } catch (e) { }
  const fire = (k, ov, nv) => { try { dispatchEvent(new StorageEvent('storage', { key: k, oldValue: ov, newValue: nv, storageArea: ls, url: location.href })); } catch (e) { } };
  if (bch) bch.onmessage = e => { const d = e.data || {}; if (!d.k || !BIG.test(d.k)) return; const ov = M.has(d.k) ? M.get(d.k) : null; if (d.v == null) M.delete(d.k); else M.set(d.k, d.v); PRE.add(d.k); fire(d.k, ov, d.v == null ? null : d.v); };
  const bSet = (k, v, from) => { v = String(v); M.set(k, v); PRE.add(k); bPut(k, v); if (bch && !from) try { bch.postMessage({ k, v }); } catch (e) { } };
  const bDel = k => { M.delete(k); PRE.add(k); bPut(k, null); if (bch) try { bch.postMessage({ k, v: null }); } catch (e) { } };
  /* 예전 기기: 메모 칸에 남아 있는 큰 목록을 기기 DB로 옮기고 메모 칸에서는 지움 (바로 읽을 수 있게 메모리에도 둠) */
  try { const old = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k && BIG.test(k)) old.push(k); } old.forEach(k => { const v = getP.call(ls, k); if (v != null) { M.set(k, v); PRE.add(k); bPut(k, v); } try { rawRemove.call(ls, k); } catch (e) { } }); } catch (e) { console.warn('sejul_big migrate', e); }
  Storage.prototype.setItem = function (k, v) { if (this === ls && BIG.test(k)) return bSet(k, v); return setP.call(this, k, v); };
  Storage.prototype.getItem = function (k) { if (this === ls && BIG.test(k)) return M.has(k) ? M.get(k) : null; return getP.call(this, k); };
  Storage.prototype.removeItem = function (k) { if (this === ls && BIG.test(k)) return bDel(k); return rawRemove.call(this, k); };
  C.bigReady = new Promise(res => { const t0 = setTimeout(() => res(0), 4000); bOpen().then(db => { if (!db) { clearTimeout(t0); return res(0); } try { const tx = db.transaction('kv'), st = tx.objectStore('kv'), q = st.getAllKeys(), qv = st.getAll();
    tx.oncomplete = () => { clearTimeout(t0); const ks = q.result || [], vs = qv.result || []; const got = []; ks.forEach((k, i) => { if (!PRE.has(k) && BIG.test(k) && typeof vs[i] === 'string') { M.set(k, vs[i]); got.push(k); } }); C.bigOn = true; res(got.length); setTimeout(() => { got.forEach(k => fire(k, null, M.get(k))); try { dispatchEvent(new Event('sejul-big-ready')); } catch (e) { } }, 0); };
    tx.onerror = () => { clearTimeout(t0); res(0); }; } catch (e) { clearTimeout(t0); res(0); } }); });
  /* 3) 데이터 폴더: 한 번 고르면 두 도구에 모두 연결 (같은 주소의 IndexedDB) */
  const idbPut = (db, store, key, val) => new Promise(res => { try { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore(store); r.onsuccess = () => { try { const tx = r.result.transaction(store, 'readwrite'); val == null ? tx.objectStore(store).delete(key) : tx.objectStore(store).put(val, key); tx.oncomplete = () => res(true); tx.onerror = () => res(false); } catch (e) { res(false); } }; r.onerror = () => res(false); } catch (e) { res(false); } });
  const idbGet = (db, store, key) => new Promise(res => { try { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore(store); r.onsuccess = () => { try { const q = r.result.transaction(store).objectStore(store).get(key); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }; r.onerror = () => res(null); } catch (e) { res(null); } });
  C.dirGet = () => idbGet('sejul_common', 'h', 'dir');
  C.dirSet = async h => { await idbPut('sejul_common', 'h', 'dir', h); await idbPut('sejul-pms', 'kv', 'dir', h); await idbPut('sejul_rsk_fs', 'h', 'dir', h); };
  /* 도구에서 폴더를 고르면 공통에도 저장 → 다른 도구도 다음 실행부터 같은 폴더 */
  C.hookTools = function () {
    try { if (window.KV && KV.set && !KV.__sj) { const s = KV.set.bind(KV); KV.set = async (k, v) => { const r = await s(k, v); if (k === 'dir' && v && v.kind === 'directory') { idbPut('sejul_common', 'h', 'dir', v); idbPut('sejul_rsk_fs', 'h', 'dir', v); } return r; }; KV.__sj = 1; } } catch (e) { }
    try { if (typeof fsIdbSet === 'function' && !window.__sjFs) { const f = fsIdbSet; window.fsIdbSet = fsIdbSet = async v => { await f(v); if (v && v.kind === 'directory') { idbPut('sejul_common', 'h', 'dir', v); idbPut('sejul-pms', 'kv', 'dir', v); } }; window.__sjFs = 1; } } catch (e) { }
  };
  /* 4) 선박: 공통 선박이 있고 도구에 선박이 없으면 자동 적용 */
  C.applyVessel = function () { const v = C.get('vessel'); if (!v || v === '__office') return;
    try { if (typeof DB !== 'undefined' && DB.settings && !DB.settings.vessel && DB.settings.site !== 'office') { DB.settings.vessel = v; if (typeof save === 'function') save(); if (typeof render === 'function') render(); } } catch (e) { }
    try { if (typeof SHIP !== 'undefined' && !SHIP && typeof MODE !== 'undefined' && MODE === 'ship' && typeof ACT !== 'undefined' && ACT.v9pickVessel) { const b = document.createElement('button'); b.dataset.name = v; ACT.v9pickVessel(b); setTimeout(() => { const ok = document.querySelector('#mback .modal:last-child .mf button:last-child'); if (ok && /선박|vessel/i.test((document.querySelector('#mback .modal:last-child') || {}).textContent || '')) ok.click(); }, 50); } } catch (e) { }
    try { if (typeof DB !== 'undefined' && DB.settings && DB.settings.vessel && DB.settings.vessel !== v && !C.get('vessel')) C.set('vessel', DB.settings.vessel); } catch (e) { } };
  /* 5) 앱 홈으로 버튼 */
  C.homeBtn = function () { if (document.getElementById('sjAppHome')) return; const a = document.createElement('a'); a.id = 'sjAppHome'; a.href = '../index.html'; a.title = '앱 홈 · App home'; a.innerHTML = '<b>⌂</b><span>앱 홈</span>'; document.body.appendChild(a); };
  const css = `#sjAppHome{position:fixed;left:8px;bottom:84px;z-index:9998;display:flex;align-items:center;gap:4px;background:var(--sj-navy,#14244A);color:var(--sj-on,#FFFFFF);text-decoration:none;border-radius:20px;padding:6px 12px 6px 9px;font:600 13px/1 'Noto Sans KR',sans-serif;box-shadow:0 3px 10px #0004;opacity:.88}#sjAppHome:hover{opacity:1}#sjAppHome b{font-size:16px;color:var(--sj-amb-fg,#8A6400)}#sjAppHome .cl{font-style:normal;font-size:12px}
  @media (max-width:760px){#sjAppHome{left:auto;right:8px;top:6px;bottom:auto;padding:5px 9px;font-size:0}#sjAppHome b{font-size:16px}}
  #sjUpd{position:fixed;left:0;right:0;top:0;z-index:10000;min-height:46px;box-sizing:border-box;background:var(--sj-amb-bg,#FFF6D6);border-bottom:2px solid var(--sj-amb,#E0A100);color:var(--sj-tx,#1A2233);padding:6px 16px;font:14px 'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif;box-shadow:0 2px 10px #0002;display:flex;gap:10px 14px;align-items:center;justify-content:center;flex-wrap:wrap;animation:sjUpdIn .25s ease-out}#sjUpd .ic{display:inline-flex;width:28px;height:28px;border-radius:50%;background:var(--sj-amb,#E0A100);color:var(--sj-on,#FFFFFF);align-items:center;justify-content:center}#sjUpd small{color:var(--sj-tx2,#4A5568);font-size:12px}#sjUpd button{background:var(--sj-blu,#1F64B8);color:var(--sj-on,#FFFFFF);border:0;border-radius:8px;padding:8px 18px;cursor:pointer;font:inherit;font-weight:700;min-height:36px}#sjUpd button:disabled{opacity:.75;cursor:progress}@keyframes sjUpdIn{from{transform:translateY(-100%)}to{transform:none}}html.sj-hasupd .sjm{top:46px!important}@media (max-width:760px){#sjUpd small{display:none}#sjUpd{min-height:46px}}html.sj-hasupd body{padding-top:46px!important}html.sj-hasupd #top.sj-top,html.sj-hasupd .sjr{top:46px!important}`;
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  /* 6) 새 버전 알림 (서비스 워커) */
  C.updHas = false;
  /* 지금 업데이트해도 안전한가: 입력 중·팝업 열림·방금 조작 중이면 기다림 */
  let lastAct = Date.now(), fresh = Date.now(); ['pointerdown', 'keydown', 'input', 'touchstart'].forEach(ev => addEventListener(ev, () => lastAct = Date.now(), true));
  /* v94.4: 사진 찍기·고르기(카메라 앱으로 나감) 중에는 업데이트로 새로 고치지 않음 — 찍은 사진이 들어가지 않던 문제 */
  C.pickAt = 0; try { const ck = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { C.pickAt = Date.now(); const end = () => setTimeout(() => { C.pickAt = 0; }, 15000); this.addEventListener('change', end, { once: true }); this.addEventListener('cancel', end, { once: true }); } return ck.apply(this, arguments); }; } catch (e) { }
  addEventListener('click', e => { const t = e.target; if (t && t.matches && t.matches('input[type=file]')) C.pickAt = Date.now(); }, true);
  const picking = () => C.pickAt && Date.now() - C.pickAt < 5 * 60e3;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !picking()) fresh = Date.now(); });   /* 앱을 켜거나 다시 돌아온 직후 30초 = 아직 입력 전 → 바로 업데이트 (사진 찍고 돌아온 때는 제외) */
  C.updSafe = function () { if (picking()) return false; const a = document.activeElement; if (a && a.matches && a.matches('input:not([type=button]):not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable=true]')) return false;
    if ([...document.querySelectorAll('.modal,#modal,dialog[open],.sjs:not([hidden]),.sjq:not([hidden]),#mback .modal')].some(m => m.offsetParent || (m.getClientRects && m.getClientRects().length))) return false;
    return document.visibilityState !== 'visible' || Date.now() - fresh < 30000 || Date.now() - lastAct > 8000; };
  /* 새 버전 안내 띠 (위쪽) — 서버에 새 버전이 보이면 바로 띄움. [지금 업데이트] = 즉시 적용 (받는 중이면 다 받은 뒤 바로) */
  C.updBar = function () { if (!(C.updHas || C.updAvail) || !document.body || window.top !== window) return; const en = (C.get('lang') || 'ko') !== 'ko'; let d = document.getElementById('sjUpd');
    if (!d) { d = document.createElement('div'); d.id = 'sjUpd'; d.setAttribute('role', 'alert'); document.body.appendChild(d); document.documentElement.classList.add('sj-hasupd'); }
    if (C.updBusy) return; const v = C.updNew ? ' (v' + C.updNew + ')' : '';
    d.innerHTML = '<span class="ic">' + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg></span><b>' + (en ? 'A new version is available' + v : '새 버전이 있습니다' + v) + '</b><small>' + (en ? 'Save your work, then update. (If you don\'t, it updates by itself when you pause.)' : '입력 중인 내용을 저장한 뒤 누르세요. (누르지 않으면 작업을 멈췄을 때 자동 업데이트)') + '</small><button type="button">' + (en ? 'Update now' : '지금 업데이트') + '</button>';
    d.querySelector('button').onclick = () => C.updNow(); };
  C.updMsg = function (t) { const b = document.querySelector('#sjUpd button'); if (b) { b.disabled = true; b.textContent = t; } const sm = document.querySelector('#sjUpd small'); if (sm) sm.textContent = ''; };
  /* 지금 업데이트: ① 받아 둔 새 버전이 있으면 바로 적용 ② 아직이면 받는 즉시 적용 ③ 그래도 안 되면(서버 연결 확인된 경우만) 보관 파일을 비우고 새로 불러옴. 데이터(작업·기록)는 그대로 */
  C.updNow = async function () { if (C.updBusy) return true; C.updBusy = true; C.updForce = true; const en = (C.get('lang') || 'ko') !== 'ko';
    try { sessionStorage.setItem('sejul_upd_done', '1'); } catch (e) { }
    C.updMsg(en ? 'Updating…' : '업데이트 중…');
    let done = false; const fb = async () => { if (done) return; done = true;
      try { if (await C.updNewer() === true) { for (const k of (await caches.keys()).filter(k => k.startsWith('sejul-'))) await caches.delete(k); const r = await navigator.serviceWorker.getRegistration(); if (r) await r.unregister(); } } catch (e) { }
      location.reload(); };
    try { if (!('serviceWorker' in navigator)) { location.reload(); return true; } const reg = await navigator.serviceWorker.getRegistration(); if (!reg) { location.reload(); return true; }
      if (!reg.waiting) { C.updMsg(en ? 'Downloading…' : '새 버전 받는 중…'); try { await reg.update(); } catch (e) { }
        const t0 = Date.now(); while (!reg.waiting && Date.now() - t0 < 40000) await new Promise(r => setTimeout(r, 400)); }
      if (reg.waiting) { C.updMsg(en ? 'Applying…' : '적용 중…'); reg.waiting.postMessage('skip'); setTimeout(fb, 8000); return true; }
    } catch (e) { }
    fb(); return true; };
  C.updCheck = async function () { try { const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return 'none'; if (reg.waiting && await C.updNewer() === true) { C.updFound(); return 'has'; } if (await C.updNewer() === false) return 'latest'; await reg.update(); await new Promise(r => setTimeout(r, 1800)); if (reg.waiting || reg.installing) { C.updFound(); return 'has'; } return 'latest'; } catch (e) { return 'offline'; } };
  /* 새 버전을 받으면: 안내 띠 + 안전한 때(입력·팝업 없음, 15초 조작 없음 또는 앱이 뒤로 갔을 때) 자동 적용 */
  let autoT = null;
  /* 서버의 최신 버전 번호(version.json, 캐시 안 거침) — 지금 버전보다 높을 때만 '새 버전'으로 인정 */
  C.updVurl = () => (C.swPath || '../sw.js').replace(/sw\.js$/, 'version.json');
  C.updNewer = async function () { try { const j = await (await fetch(C.updVurl() + '?t=' + Date.now(), { cache: 'no-store' })).json(); if (j && j.v && j.v > C.ver) { C.updNew = j.v; return true; } return false; } catch (e) { return null; } };
  C.updFound = async function () { if (C.updHas) return; const nw = await C.updNewer(); if (nw !== true) return; /* 최신 버전이면(또는 확인 불가) 띠·자동 적용 안 함 */ C.updHas = true; C.updBar(); if (window.SJUI && SJUI.updPaint) SJUI.updPaint(); if (C.onUpd) C.onUpd();
    if (window.top !== window || C.bg || autoT) return; autoT = setInterval(() => { if (C.updSafe()) { clearInterval(autoT); C.updNow(); } }, 2000); if (C.updSafe()) { clearInterval(autoT); C.updNow(); } };
  C.watchUpdate = function () { if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(C.swPath || '../sw.js').then(reg => {
      if (reg.waiting && navigator.serviceWorker.controller) C.updFound();
      reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) C.updFound(); }); });
      /* 새 버전 확인: version.json(캐시 안 거침)과 지금 버전을 비교 → 다르면 새 앱 파일을 받아 두고(reg.update) 안전할 때 자동 적용 */
      /* 최신 버전이면 아무것도 하지 않음 — 서버 버전이 더 높을 때만 새 파일을 받음(reg.update) */
      const chk = async () => { if (window.top !== window || navigator.onLine === false || C.bg || C.updHas) return;
          if (await C.updNewer() !== true) return; C.updAvail = true; C.updBar(); if (window.SJUI && SJUI.updPaint) SJUI.updPaint();
          if (reg.waiting && navigator.serviceWorker.controller) return C.updFound(); reg.update().catch(() => { }); setTimeout(() => { if (!C.updHas) reg.update().catch(() => { }); }, 20e3); };
      setTimeout(chk, 1500); setTimeout(chk, 15e3); setInterval(chk, 30e3);   /* 켤 때 · 3분마다 · 앱으로 돌아올 때 · 인터넷이 다시 연결될 때 — 찾으면 안전한 때 자동 적용 */
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') chk(); }); addEventListener('online', chk); addEventListener('focus', chk); addEventListener('pageshow', chk); }).catch(() => { });
    /* 다른 창이 업데이트를 적용하면: 이 창도 안전할 때 새로 고침 (입력 중이면 기다림) */
    let rl = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (rl) return; rl = true; const go = () => { if (C.updForce || window.top !== window || C.updSafe() || document.visibilityState !== 'visible') location.reload(); else setTimeout(go, 3000); }; go(); });
    /* 업데이트 직후 한 번 알림 */
    try { if (sessionStorage.getItem('sejul_upd_done') && window.top === window) { sessionStorage.removeItem('sejul_upd_done'); const show = () => { if (!document.body) return setTimeout(show, 300); const t = document.createElement('div'); t.id = 'sjUpdOk'; t.textContent = ((C.get('lang') || 'ko') !== 'ko' ? '✅ Updated to v' : '✅ 최신 버전으로 업데이트되었습니다 — v') + C.ver; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:10001;background:var(--sj-navy,#14244A);color:var(--sj-on,#FFFFFF);padding:10px 18px;border-radius:12px;font:600 14px "Noto Sans KR",sans-serif;box-shadow:0 6px 20px #0004'; document.body.appendChild(t); setTimeout(() => t.remove(), 5000); }; setTimeout(show, 800); } } catch (e) { } };
  /* 2026.12.23: 서명을 그림(PNG 25~105 KB) 대신 선(획) 자료(SVG 2~5 KB)로 저장 — 화면·출력 모양은 같고 확대해도 안 깨짐
     S = 획 목록 [[ [x,y], … ], …] (화면 px) · 돌려주는 값은 <img src>에 그대로 쓰는 주소 · 실패하면 '' (그때는 예전처럼 그림으로 저장) */
  C.sigSvg = function (S, bw, bh, lw) { try { lw = lw || 2.6; const cl = (v, m) => m > 0 ? Math.max(0, Math.min(m, v)) : v;   /* 서명 칸 밖으로 나간 선은 칸 가장자리까지만 (화면에 보인 것과 같게) */
      const P = (S || []).filter(s => s && s.length).map(s => s.map(p => [cl(p[0], bw), cl(p[1], bh)])); if (!P.length) return '';
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach(s => s.forEach(p => { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }));
      if (!isFinite(x0 + y0 + x1 + y1)) return ''; const pad = 8; x0 -= pad; y0 -= pad; const W = Math.max(1, Math.round(x1 - x0 + pad)), H = Math.max(1, Math.round(y1 - y0 + pad));
      const f = v => String(Math.round(v * 10) / 10); let d = '', dots = '';
      P.forEach(s => { const q = [s[0]]; for (let i = 1; i < s.length; i++) { const a = q[q.length - 1], b = s[i]; if (Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) >= 0.6 || i === s.length - 1) q.push(b); }
        const sx = q[0][0] - x0, sy = q[0][1] - y0; dots += `<circle cx="${f(sx)}" cy="${f(sy)}" r="1.2"/>`; if (q.length < 2) return;
        let cx = Math.round(sx * 10) / 10, cy = Math.round(sy * 10) / 10; d += `M${f(cx)} ${f(cy)}l`; const seg = [];
        for (let i = 1; i < q.length; i++) { const nx = Math.round((q[i][0] - x0) * 10) / 10, ny = Math.round((q[i][1] - y0) * 10) / 10; seg.push(f(nx - cx) + ' ' + f(ny - cy)); cx = nx; cy = ny; } d += seg.join(' '); });
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g fill="#0B1B3F">${dots}</g><path d="${d}" fill="none" stroke="#0B1B3F" stroke-width="${lw}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      return 'data:image/svg+xml;base64,' + btoa(svg); } catch (e) { return ''; } };
  /* 2026.12.23: 이미 한 서명 그림(PNG) 줄이기 — 긴 변 400점 이하 · 잉크 한 가지 색 · 진하기 8단계 (평균 44 KB → 9 KB)
     모양·이름·시각은 그대로, 그림 자료만 바뀜 · 줄여도 더 작아지지 않으면 원본을 그대로 돌려줌 */
  /* 색 8개짜리 PNG를 직접 만듦 (팔레트 = 잉크 한 색 × 진하기 8단계) — 브라우저 기본 PNG보다 훨씬 작음 */
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (ty, d) => { const o = new Uint8Array(12 + d.length), v = new DataView(o.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) o[4 + i] = ty.charCodeAt(i); o.set(d, 8); v.setUint32(8 + d.length, crc(o.subarray(4, 8 + d.length))); return o; };
  async function png8(w, h, lv) { if (!('CompressionStream' in self)) return ''; const bpr = Math.ceil(w / 2), raw = new Uint8Array((bpr + 1) * h);
    for (let y = 0; y < h; y++) { const r0 = y * (bpr + 1) + 1; for (let x = 0; x < w; x++) { const v = lv[y * w + x]; if (v) raw[r0 + (x >> 1)] |= x & 1 ? v : v << 4; } }
    const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    const ih = new Uint8Array(13), iv = new DataView(ih.buffer); iv.setUint32(0, w); iv.setUint32(4, h); ih[8] = 4; ih[9] = 3;
    const pl = new Uint8Array(24), tr = new Uint8Array(8); for (let i = 0; i < 8; i++) { pl[i * 3] = 11; pl[i * 3 + 1] = 27; pl[i * 3 + 2] = 63; tr[i] = Math.round(i * 255 / 7); }
    const P = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('PLTE', pl), chunk('tRNS', tr), chunk('IDAT', z), chunk('IEND', new Uint8Array(0))], n = P.reduce((a, b) => a + b.length, 0), o = new Uint8Array(n); let k = 0; for (const q of P) { o.set(q, k); k += q.length; }
    let bin = ''; for (let i = 0; i < o.length; i += 8192) bin += String.fromCharCode.apply(null, o.subarray(i, i + 8192)); return 'data:image/png;base64,' + btoa(bin); }
  C.sigShrink = function (u) { return new Promise(res => { try { if (typeof u !== 'string' || u.length < 9000 || u.slice(0, 22) !== 'data:image/png;base64,') return res(u);
      const im = new Image(); im.onerror = () => res(u); im.onload = async () => { try { const w0 = im.naturalWidth, h0 = im.naturalHeight; if (!w0 || !h0) return res(u); const k = Math.min(1, 400 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
          const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h);
          const d = x.getImageData(0, 0, w, h).data, lv = new Uint8Array(w * h); let ink = 0; for (let i = 0, j = 0; i < d.length; i += 4, j++) { const a = Math.round(d[i + 3] / 255 * 7); if (a) { lv[j] = a; ink++; } }
          if (!ink) return res(u); const o = await png8(w, h, lv); if (!o || o.length >= u.length * 0.8) return res(u);
          const t = new Image(); t.onerror = () => res(u); t.onload = () => res(t.naturalWidth === w && t.naturalHeight === h ? o : u); t.src = o;   /* 만든 그림이 제대로 열리는지 확인한 뒤에만 바꿈 */
        } catch (e) { res(u); } }; im.src = u; } catch (e) { res(u); } }); };
  /* 자료 안의 모든 서명 그림(img)을 줄임 — 돌려주는 값 { n: 바꾼 개수, all: 서명 개수, was, now: 글자 수 } · 다른 칸은 건드리지 않음 */
  C.sigShrinkAll = async function (o) { const L = []; const w = v => { if (!v || typeof v !== 'object') return; if (Array.isArray(v)) { for (const x of v) w(x); return; } for (const k in v) { const x = v[k]; if (k === 'img' && typeof x === 'string') L.push(v); else if (x && typeof x === 'object') w(x); } }; w(o);
    const r = { n: 0, all: L.length, was: 0, now: 0 }; for (const g of L) { const a = g.img, b = await C.sigShrink(a); r.was += a.length; r.now += b.length; if (b !== a) { g.img = b; r.n++; } } return r; };
  /* 도구 페이지: 불러온 뒤 연결 */
  if (!C.isHub) { const go = () => { C.hookTools(); if (!C.shell) { C.homeBtn(); setTimeout(C.applyVessel, 1500); } C.watchUpdate(); setTimeout(C.hookTools, 2500); };
    if (document.readyState === 'complete') setTimeout(go, 300); else window.addEventListener('load', () => setTimeout(go, 300)); }
})();
