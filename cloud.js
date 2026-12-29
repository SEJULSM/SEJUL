/* ===== SEJUL 서버 동기화 (Supabase RPC) — 각 도구 페이지·앱 홈 공용 =====
   기기마다 비밀 열쇠(브라우저에만 보관) → 아이디·비밀번호 로그인으로 서버 연결 → 자료 파일을 올리고 받음.
   올리는 내용은 공유 폴더에 쓰는 파일과 같은 형식(gzip+base64). 합치기는 각 도구의 기존 합치기 함수 사용. */
(function () {
  const C = window.SJCLOUD = window.SJCLOUD || {};
  C.url = 'https://zfstmwmmtphmvkcvkago.supabase.co'; C.key = 'sb_publishable_zXVcET74c_Gd7jOKqtwl7Q_FYFoyeQK';
  const LS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, LSS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  C.devKey = () => { let k = LS('sejul_cloud_key'); if (!k) { const a = new Uint8Array(32); crypto.getRandomValues(a); k = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); LSS('sejul_cloud_key', k); } return k; };
  C.me = () => { try { return JSON.parse(LS('sejul_cloud_me') || 'null'); } catch (e) { return null; } };
  C.setMe = m => LSS('sejul_cloud_me', JSON.stringify(m));
  C.rpc = async (fn, args, timeout = 60e3) => { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), timeout);
    try { const r = await fetch(C.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ p_key: C.devKey() }, args || {})), signal: ac.signal });
      const tx = await r.text(); let j; try { j = tx ? JSON.parse(tx) : null; } catch (e) { j = tx; } if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status)); return j; } finally { clearTimeout(tm); } };
  /* 로그인 (아이디·비밀번호) — 성공하면 이 기기가 그 계정으로 승인됨 · 선박 = 선박 공용 계정, 사무실 = 개인 계정 */
  C.login = async (uid, pw, pc, kind) => { const r = await C.rpc('sj_login', { p_uid: uid, p_pw: pw, p_pc: pc || null, p_kind: kind || (window.SJAPP && SJAPP.get('kind')) || null });
    if (!r || r.error) { const e = new Error((r && r.error) || 'login failed'); e.left = r && r.left; e.until = r && r.until; throw e; } C.setMe(Object.assign(r, { at: Date.now() })); return r; };
  C.logout = async () => { try { if (C.pushOff) await C.pushOff(); } catch (e) { } try { await C.rpc('sj_logout'); } catch (e) { } LSS('sejul_cloud_me', ''); };
  C.user = () => { const m = C.me(); return m && m.status === 'approved' && m.user ? m.user : null; };
  /* 도구 공개 설정 (관리자가 정함) — 바뀌면 화면 다시 그림 */
  /* D.P.A 직전 방선일 기준표 (서버 sj_config 'dpa_last') */
  C.dpaLastLoad = async () => { try { let v = await C.rpc('sj_cfg_get', { p_k: 'dpa_last' }); if (v && typeof v !== 'string') v = JSON.stringify(v); if (v) { JSON.parse(v); LSS('sejul_dpa_last', v); } } catch (e) { } };
  C.dpaLastSet = async o => { const v = await C.rpc('sj_cfg_set', { p_k: 'dpa_last', p_v: JSON.stringify(o) }); LSS('sejul_dpa_last', typeof v === 'string' ? v : JSON.stringify(o)); return v; };
  C.toolsLoad = async () => { try { let v = await C.rpc('sj_tools_get'); if (v && typeof v !== 'string') v = JSON.stringify(v); if (!v) return; JSON.parse(v); const old = LS('sejul_tools'); if (v !== old) { LSS('sejul_tools', v); try { dispatchEvent(new CustomEvent('sejul-tools')); } catch (e) { } } } catch (e) { } };
  C.toolsSet = async o => { const v = await C.rpc('sj_tools_set', { p_v: JSON.stringify(o) }); LSS('sejul_tools', typeof v === 'string' ? v : JSON.stringify(o)); try { dispatchEvent(new CustomEvent('sejul-tools')); } catch (e) { } return v; };
  C.refresh = async () => { const m = await C.rpc('sj_me'); C.setMe(Object.assign(m || {}, { at: Date.now() })); if (m && m.status === 'approved') { C.toolsLoad(); C.dpaLastLoad(); }
    /* 관리자가 계정의 팀·이름을 바꾸면 이 기기 설정도 따라감 */
    try { const u = m && m.status === 'approved' && m.user, A = window.SJAPP; if (u && A && A.get && A.set) { if (u.role === 'office' && (A.get('team') || '') !== (u.team || '')) A.set('team', u.team || ''); if (u.name && A.get('username') !== u.name) A.set('username', u.name); } } catch (e) { }
    return m; };
  C.register = async (role, ship, pc, pin, kind) => { const m = await C.rpc('sj_register', { p_role: role, p_ship: ship, p_pc: pc, p_pin: pin || null, p_kind: kind || (window.SJAPP && SJAPP.get('kind')) || null }); C.setMe(Object.assign(m, { at: Date.now() })); return m; };
  /* gzip + base64 */
  C.gz = async s => { const b = await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(), u = new Uint8Array(b); let o = ''; for (let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(o); };
  C.ungz = async b64 => { const b = atob(b64), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); };
  C.hashOf = o => hash(JSON.stringify(o));   /* 2026.12.23: 서명 그림 줄이기 뒤 '이미 올린 것' 표시를 맞추는 데 씀 */
  /* 2026.12.29 되올리기 방지: 서버에 이미 같은 내용(수정 시각·만든 기기 표시만 다른 것)이, 내 계정보다 권한이 낮지 않은 사무실 기기의 사본으로 있으면 이 기기 사본을 또 올리지 않음 */
  C.canon = v => Array.isArray(v) ? '[' + v.map(C.canon).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] != null && k !== 'lu' && k !== 'ct' && k !== 'cdev').sort().map(k => k + ':' + C.canon(v[k])).join() + '}' : JSON.stringify(v === undefined ? null : v);
  const EK = 'sejul_cloud_vst_srvh', ERK = { admin: 3, dpa: 2, user: 1 };
  const recOf = o => o && (o.rep || o.sp || o.dp || o.nc || o.ia) || null, idOf = n => { const m = /^((?:VST|VSX|VSD|VSN|VSI)_.+)_[^_]+\.json$/.exec(n || ''); return m ? m[1] : ''; };
  const hash = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36) + ':' + s.length; };
  /* 상태 표시 */
  C.state = { busy: false, last: null, err: '', up: 0, down: 0 };
  C.badge = () => { if (window.SJUI && SJUI.syncPaint) SJUI.syncPaint(); try { if (typeof window.paintSync === 'function') setTimeout(window.paintSync, 0); } catch (e) { } const b = document.getElementById('sjAppHome'); if (!b) return; let c = b.querySelector('.cl'); if (!c) { c = document.createElement('i'); c.className = 'cl'; b.appendChild(c); }
    const m = C.me(), s = C.state; c.textContent = !m || m.status === 'none' ? '' : m.status !== 'approved' ? ' ☁⏳' : s.err ? ' ☁⚠' : s.busy ? ' ☁…' : s.last ? ' ☁✓' : ' ☁';
    b.title = '앱 홈 · App home' + (m && m.status === 'approved' ? `\n서버 동기화: ${s.err ? '오류 — ' + s.err : s.last ? new Date(s.last).toLocaleTimeString() + ' (올림 ' + s.up + ' · 받음 ' + s.down + ')' : '대기'}` : m ? '\n서버 동기화: 로그인 필요' : ''); };
  /* 동기화 한 번: 올리기 → 받기 */
  /* 동시에 k개씩 돌리기 — 하나가 실패하면 나머지는 끝까지 하고 첫 오류를 던짐 */
  const pool = async (L, k, fn) => { let i = 0, err = null; const w = async () => { while (i < L.length) { const x = L[i++]; try { await fn(x); } catch (e) { if (!err) err = e; } } }; await Promise.all(Array.from({ length: Math.min(k, L.length) }, w)); if (err) throw err; };
  /* v97.13: 서버 목록은 한 번에 1,000줄까지만 옴 → 1,000줄이면 이어서 다음 쪽을 받아 전부 모음 (새 기기 첫 동기화 · 파일 1,800개 넘음) */
  C.list2 = async (tool, since) => { const M = new Map(); let s = since || null;
    for (let i = 0; i < 40; i++) { const L = await C.rpc('sj_list2', { p_tool: tool, p_since: s }) || []; L.forEach(r => M.set(r.name, r)); if (L.length < 1000) break;
      const mx = L.reduce((a, r) => r.up_at && r.up_at > a ? r.up_at : a, ''); if (!mx) break; const nx = new Date(new Date(mx).getTime() - 1).toISOString(); if (s && nx <= s) break; s = nx; }
    return [...M.values()]; };
  C.sync = async function (A, force) { if (A && C.state.busy && Date.now() - (C.state.t0 || 0) > 240e3) C.state.busy = false;   /* v94.12: 4분 넘게 멈춘 동기화는 풀고 다시 */
    if (A && C.state.busy) { C.state.again = A; return 0; }   /* 동기화 중이면 버리지 않고 끝난 뒤 한 번 더 */
    if (!A || !navigator.onLine) return 0; let m = C.me();
    try { if (m && m.status === 'approved' && m.at && Date.now() - m.at < 12 * 3600e3 && !force) { if (Date.now() - m.at > 10 * 60e3) C.refresh().catch(() => { }); /* 승인된 기기는 계정 확인을 기다리지 않고 시작 (서버가 매번 다시 확인함) */ } else if (!m || !m.at || Date.now() - m.at > 10 * 60e3) m = await C.refresh(); } catch (e) { C.state.err = e.message; C.badge(); return 0; }
    if (!m || m.status !== 'approved') { C.badge(); return 0; }
    C.state.busy = true; C.state.t0 = Date.now(); C.state.aerr = ''; C.badge(); let n = 0;
    try { const tool = A.tool, pushed = JSON.parse(LS('sejul_cloud_' + tool + '_pushed') || '{}'), seen = JSON.parse(LS('sejul_cloud_' + tool + '_seen') || '{}');
      const files = A.files(m) || [], mine = new Set(files.map(f => f.name)); C.state.up = 0; C.state.down = 0;
      const bg = !!(window.SJAPP && SJAPP.bg);   /* 앱 홈이 요약만 만들려고 연 보이지 않는 창: 올리기·저장 없이 받아서 계산만 (열려 있는 도구 화면의 자료를 덮어쓰지 않게) */
      const d0 = LS('sejul_cloud_' + tool + '_dirty') || '', pushAt0 = +LS('sejul_cloud_' + tool + '_pushAt') || 0; let pre = null; try { pre = !bg && A.track ? A.track() : null; } catch (e) { }
      const ro = (m && m.user && m.user.perm === 'ceo' && tool !== 'vst');   /* 대표이사 계정: 보기만 — 계획정비·위험성 자료는 서버로 올리지 않음 */
      /* v94.13: 여러 파일을 동시에 올림 (보고서 먼저, 사진은 뒤에) — 한 개씩 차례로 하던 것보다 빠름 */
      const EH = tool === 'vst' ? (() => { try { return JSON.parse(LS(EK) || '{}') || {}; } catch (e) { return {}; } })() : null, myRk = m.role === 'ship' ? 0 : ERK[(m.user || {}).perm] || 9;
      const onSrv = f => { if (!EH || !m.user) return false; const id = idOf(f.name), L = id && EH[id]; if (!L || (f.core && f.core.del) || !recOf(f.obj)) return false; const q = hash(C.canon(f.core)); return L.some(x => x[0] === q && x[1] >= myRk); };
      const upQ = (bg || ro ? [] : files).map(f => [f, hash(JSON.stringify(f.core))]).filter(([f, h]) => force || pushed[f.name] !== h).filter(([f, h]) => { if (force || !onSrv(f)) return true; pushed[f.name] = h; return false; }).sort((a, b) => (/P_/.test(a[0].name) ? 1 : 0) - (/P_/.test(b[0].name) ? 1 : 0));
      let upErr = null; /* 2026.12.29: 올리는 동안 목록·받을 파일을 같이 내려받음 (합치기는 올리기가 끝난 뒤 차례대로) */ const upP = (async () => { await pool(upQ, 6, async ([f, h]) => { const at = new Date().toISOString(), body = await C.gz(JSON.stringify(Object.assign({}, f.obj, { savedAt: at })));
        await C.rpc('sj_put', { p_tool: tool, p_name: f.name, p_ship: f.ship, p_body: body, p_size: body.length, p_saved_at: at, p_pc: A.pc() }); pushed[f.name] = h; seen[f.name] = at; C.state.up++; }).catch(e => { upErr = e; });   /* 올리기가 하나 실패해도 받기는 계속 */
      if (!bg) LSS('sejul_cloud_' + tool + '_pushed', JSON.stringify(pushed));
      if (!bg && !upErr) { if ((LS('sejul_cloud_' + tool + '_dirty') || '') === d0) LSS('sejul_cloud_' + tool + '_dirty', ''); LSS('sejul_cloud_' + tool + '_pushAt', String(Date.now())); }
      else if (bg && d0 && !ro) { try { const nd = (files || []).every(f => pushed[f.name] === hash(JSON.stringify(f.core))); if (nd && (LS('sejul_cloud_' + tool + '_dirty') || '') === d0) LSS('sejul_cloud_' + tool + '_dirty', ''); } catch (e) { } }   /* v96.4: 숨은 창 — 실제로 보낼 것이 없으면 '보낼 변경' 표시를 지움 */   /* 보낼 변경 표시 지움 */
      })();
      /* v94.14: 서버에 sj_list2가 있으면 지난번 이후 바뀐 파일만 목록으로 받음 (없으면 전체 목록) */
      const curK = 'sejul_cloud_' + tool + '_lcur', cur0 = !force ? LS(curK) : '', fast = C.noFast !== true;   /* v97.10: 숨은 창(bg)도 지난번 이후 바뀐 것만 */ let list, maxUp = '', partial = false;
      try { if (fast) { try { list = await C.list2(tool, cur0); partial = !!cur0; } catch (e) { if (/does not exist|Could not find the function|PGRST202/i.test(e.message)) C.noFast = true; else throw e; } }
      if (!list) list = await C.rpc('sj_list', { p_tool: tool }) || []; } catch (e) { await upP; throw e; }
      list.forEach(r => { if (r.up_at && r.up_at > maxUp) maxUp = r.up_at; }); let fail = 0;
      /* v94.13: 받을 파일을 동시에 6개씩 내려받고, 합치기(apply)는 차례대로 — 같은 보고서를 두 파일이 동시에 고치지 않게 */
      const dnQ = list.filter(r => !(r.mine || mine.has(r.name))).map(r => [r, new Date(r.saved_at).toISOString()]).filter(([r, at]) => !(bg && /^[A-Z]+P_/.test(r.name)) && !(A.lazy && A.lazy.test(r.name)))   /* v97.11: 사진처럼 큰 파일(A.lazy)은 동기화 때 받지 않고, 볼 때 그 기기에서만 받음 */.filter(([r, at]) => force || !(seen[r.name] && seen[r.name] >= at)).sort((a, b) => (/P_/.test(a[0].name) ? 1 : 0) - (/P_/.test(b[0].name) ? 1 : 0));
      let chain = upP;
      const applyOne = (r, at, b64) => { const step = chain.then(async () => { try { const o = JSON.parse(await C.ungz(b64)); if (EH && !bg) { const id = idOf(r.name), x = recOf(o); if (id && x && o.role === 'office' && o.perm !== 'ceo' && (o.kind !== 'SEJUL-VSX' || o.perm === 'admin' || ['TST', 'ALL', '', undefined].includes(o.team))) { const q = hash(C.canon(x)), k = ERK[o.perm] || 1, L = (EH[id] || []).filter(y => !(y[0] === q && y[1] <= k)); if (!L.some(y => y[0] === q)) L.push([q, k]); EH[id] = L.slice(-8); } } n += (await A.apply(o, r)) || 0; seen[r.name] = at; C.state.down++; } catch (e) { fail++; console.warn('cloud apply', r.name, e); if (!C.state.aerr) C.state.aerr = `${r.name}: ${(e && (e.name === 'QuotaExceededError' ? '기기 저장 공간 부족 (QuotaExceeded)' : e.message)) || e}`; } }); chain = step; return step; };   /* 받기 실패한 파일은 다음 동기화 때 다시 */
      /* v94.14: 서버에 sj_get_many가 있으면 여러 파일을 한 번에 (최대 25개 · 약 2MB씩) */
      const groups = []; if (C.noMany !== true) { let g = [], sz = 0; for (const q of dnQ) { const z = +q[0].size || 0; if (g.length && (g.length >= 80 || sz + z > 2.5e6)) { groups.push(g); g = []; sz = 0; } g.push(q); sz += z; } if (g.length) groups.push(g); }
      if (groups.length) { try { await pool(groups, 5, async g => { const rows = await C.rpc('sj_get_many', { p_tool: tool, p_names: g.map(q => q[0].name) }) || [], B = {}; rows.forEach(x => B[x.name] = x.body);
            for (const [r, at] of g) { if (B[r.name]) await applyOne(r, at, B[r.name]); else fail++; } }); }
        catch (e) { if (/does not exist|Could not find the function|PGRST202/i.test(e.message)) { C.noMany = true; groups.length = 0; } else { upErr = upErr || e; fail++; } } }
      if (C.noMany === true) await pool(dnQ.filter(([r, at]) => !(seen[r.name] && seen[r.name] >= at)), 6, async ([r, at]) => { const b64 = await C.rpc('sj_get', { p_tool: tool, p_name: r.name }); if (!b64) return; await applyOne(r, at, b64); }).catch(e => { upErr = upErr || e; fail++; });
      await upP; await chain;
      /* v97.10: 받은 내용을 합쳐서 바뀐 기록을 다시 서버로 올리지 않음 (기기마다 같은 보고서를 되올리던 '메아리' → 데이터 사용량 폭증 원인) */
      if (!bg && !ro && n && !fail && !upErr && (LS('sejul_cloud_' + tool + '_dirty') || '') === '') { try { (A.files(m) || []).forEach(f => { pushed[f.name] = hash(JSON.stringify(f.core)); }); LSS('sejul_cloud_' + tool + '_pushed', JSON.stringify(pushed)); } catch (e) { } }
      C.state.files = list.length; C.state.dur = Date.now() - C.state.t0;
      if (!bg && !force && maxUp && !fail && !upErr) { const t = new Date(new Date(maxUp).getTime() - 120e3).toISOString(); if (!cur0 || t > cur0) LSS(curK, t); }   /* 다음에는 이 시각(2분 겹침) 뒤에 올라온 것만 — 받기 실패가 있으면 그대로 둠 */
      if (!bg) LSS('sejul_cloud_' + tool + '_seen', JSON.stringify(seen)); if (EH && !bg) LSS(EK, JSON.stringify(EH));
      if (n) { if (bg) { try { render(); } catch (e) { } } else await A.after(n); }
      if (upErr) throw upErr;
      /* 충돌 알림: 지난 동기화 뒤 이 기기에서 고친 항목을 다른 기기의 더 새 내용이 덮었을 때 */
      try { if (n && pre && pushAt0) { const post = A.track(), lost = []; pre.forEach((v, k) => { if (v[0] > pushAt0) { const q = post.get(k); if (!q || q[0] !== v[0]) lost.push(v[1]); } });
        if (lost.length && window.SJUI && SJUI.toast) { const en = (SJAPP.get('lang') || 'ko') !== 'ko', names = lost.slice(0, 3).join(', ') + (lost.length > 3 ? ' …' : '');
          SJUI.toast(en ? `Another device changed ${lost.length} item(s) after you did — showing the newer version: ${names}` : `다른 기기에서 더 나중에 고친 항목 ${lost.length}건 — 이 기기에서 고친 내용 대신 최신 내용으로 맞췄습니다: ${names}`, 12000); C.state.conf = { at: Date.now(), items: lost }; } } } catch (e) { console.warn('conflict check', e); }
      /* v102.67: 받은 파일을 합치지 못하면(저장 공간 부족 등) 조용히 넘어가지 않고 오류로 보여 줌 — 이 기기만 옛 자료로 남는 원인 */
      if (fail && C.state.aerr) { const msg = `받은 파일 ${fail}개를 이 기기에 합치지 못했습니다 — ${C.state.aerr}`; C.state.aerr = ''; throw new Error(msg); }
      C.state.last = Date.now(); C.state.err = '';
      setTimeout(() => C.sumPush().catch(() => {}), 2500); setTimeout(() => { try { C.noteFlush && C.noteFlush().catch(() => { }); C.teamPush && C.teamPush().catch(() => { }); } catch (e) { } }, 3500);
    } catch (e) { C.state.err = e.message; console.warn('cloud', e); }
    C.state.busy = false; C.badge(); try { if (C.vstPoll && !C.vstBusy && !window.SJ_VST) setTimeout(() => C.vstPoll().catch(() => { }), 200); } catch (e) { }   /* 2026.12.28 동기화할 때 방선 보고서 요약도 같이 받음 */ if (C.state.again) { const a2 = C.state.again; C.state.again = null; setTimeout(() => C.sync(a2), 300); } return n; };
  /* 지금 동기화 (버튼): 다른 동기화가 돌고 있으면 끝날 때까지 기다렸다가 실행 */
  C.syncWait = async function (A) { for (let i = 0; i < 100 && C.state.busy; i++) await new Promise(r => setTimeout(r, 300)); C.state.again = null; return C.sync(A); };
  /* 알림용 요약 올리기 — 선박: 자기 선박의 계획정비·위험성 요약 / 사무실: 선박별 DPA 결정 (바뀐 것만) */
  C.sumPush = async function () { const m = C.me(); if (!m || m.status !== 'approved' || !navigator.onLine || (m.user && m.user.perm === 'ceo')) return;
    const rd = k => { try { if (window.SJUI && SJUI.sum) return SJUI.sum(k); return JSON.parse(LS('sejul_sum_' + k) || 'null'); } catch (e) { return null; } }, sp = rd('pms'), sr = rd('rsk'), out = [];
    if (m.role === 'ship') { const v = m.ship, s = sp && sp.ships && sp.ships[v], r = sr && sr.v && sr.v[v];
      if (s && sp.mode !== 'admin') out.push(['pms', v, { od: s.od || 0, d7: s.d7 || 0, d30: s.d30 || 0, cri: s.cri || 0, def: s.def || 0, defA: s.defA || 0, low: s.low || 0, D: s.D || [], R: s.R || [], P: s.P || [] }]);
      if (r && sr.site !== 'office') out.push(['rsk', v, { draft: r.draft || 0, waitN: r.wait || 0, stop: r.stop || 0, act: r.act || 0, moc: r.moc || 0, wait: (r.items || []).filter(x => x[0] === 'wait' || x[0] === 'mocw').map(x => [x[1], x[2]]), ptw: r.ptw || [] }]); }
    else if (sr && sr.site === 'office') Object.entries(sr.v || {}).forEach(([v, r]) => { if (v && v !== '—' && (r.dpa || []).length) out.push(['dpa', v, { list: r.dpa }]); });
    if (m.role === 'office' && sp && sp.mode === 'admin') Object.entries(sp.ships || {}).forEach(([v, s]) => { if (v && ((s.Q || []).length || (s.DFE || []).length)) out.push(['pmso', v, { list: s.Q || [], DF: s.DFE || [] }]); });   /* 사무실 → 선박: 작업 연기 승인·반려 · 결함 차례(지시·보완 요청·종결) */   /* 사무실 → 선박: 작업 연기 승인·반려 */
    /* v102: 사무실 → 선박별 본선 미결 조치 (기한 있는 것) — 서버가 매일 09:00 본선 기기에 알림 */
    if (m.role === 'office') { try { const du = JSON.parse(LS('sejul_due') || 'null'); if (du && du.off && Date.now() - du.at < 864e5) (window.SJUI && SJUI.VES || Object.keys(du.ships || {})).forEach(v => out.push(['due', v, { I: ((du.ships || {})[v] || []).map(x => x.slice(0, 5)) }])); } catch (e) { } }
    let h = {}; try { h = JSON.parse(LS('sejul_cloud_sum_h') || '{}'); } catch (e) { }
    for (const [tool, ship, data] of out) { const j = JSON.stringify(data), hk = tool + ':' + ship, hv = hash(j); if (h[hk] === hv) continue;
      try { await C.rpc('sj_summary_put', { p_ship: ship, p_tool: tool, p_data: data }); h[hk] = hv; } catch (e) { if (/does not exist|Could not find the function/i.test(e.message)) break; console.warn('sum', e.message); } }
    LSS('sejul_cloud_sum_h', JSON.stringify(h)); };
  /* 알림(푸시) 켜기·끄기·시험 */
  /* 알림 함수 이름: 대시보드에서 정한 이름이 달라도 찾아서 기억 (sj-push → sg-push → rapid-api) */
  /* v100.39: AI (Claude) — 서버 중계 함수 sj-ai 를 거침 (API 키는 서버 비밀값에만) · 승인된 기기만 */
  /* v102.59: 서버(sj-ai)는 system을 20,000자에서 자름 → 끝에 있는 「Return ONLY JSON」 지시가 잘리면 AI 답을 못 읽음.
     넘치면 끝부분(답 형식 지시)은 꼭 남기고 가운데(용어집·지침 뒷부분)를 줄임 */
  const SYSMAX = 19500, sysFit = s => { s = String(s || ''); if (s.length <= SYSMAX) return s; const tail = s.slice(-3500), cut = s.lastIndexOf('\n', s.length - 3500); const t2 = cut > 0 && s.length - cut < 4500 ? s.slice(cut) : tail; return s.slice(0, SYSMAX - t2.length - 40) + '\n[… shortened …]' + t2; };
  C.sysFit = sysFit;
  /* v102.69: AI 요청 중 표시 (C.aiBusy) — 동기화로 화면을 다시 그려 검수가 끊기지 않게 */
  C.aiBusy = 0; C.ai = async (o, timeout = 120e3) => { C.aiBusy++; try { return await aiRaw(o, timeout); } finally { C.aiBusy = Math.max(0, C.aiBusy - 1); } };
  const aiRaw = async (o, timeout) => { if (!navigator.onLine) throw new Error('인터넷 연결이 없습니다'); o = Object.assign({}, o); if (o.system) o.system = sysFit(o.system); const dp = o.model === 'deep'; if (dp) timeout = Math.max(timeout || 0, 170e3); /* 2026-12-23: deep = Opus 5.6 (초안·검수) */ o.max_tokens = Math.min(dp ? 16000 : 8000, Math.max(dp ? 8000 : 4000, (Number(o.max_tokens) || 2000) * 2));   /* v102.60: AI가 생각하는 데도 토큰을 써서 답 끝이 잘림 → 넉넉히 */ const ac = new AbortController(), tm = setTimeout(() => ac.abort(), timeout);
    try { const r = await fetch(C.url + '/functions/v1/sj-ai', { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ p_key: C.devKey() }, o || {})), signal: ac.signal }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = { error: t }; }
      if (r.ok && j && typeof j.text === 'string') return j;
      const M = { NOT_APPROVED: '승인된 기기에서만 AI를 쓸 수 있습니다', OFFICE_ONLY: 'AI는 사무실 계정에서만 씁니다', NO_KEY: 'AI 연결 준비 중입니다 (서버에 API 키가 아직 없습니다)', NO_CREDIT: '이번 달 AI 사용량을 다 썼습니다', DAY_LIMIT: '오늘 AI 사용 횟수를 다 썼습니다', AI_ERROR: 'AI 응답 오류' };
      throw new Error(r.status === 404 ? 'AI 서버 기능(sj-ai)이 아직 없습니다' : (M[j && j.error] || ('AI 오류 ' + r.status)) + (j && j.detail && j.detail.msg ? ' — ' + j.detail.msg : '')); }
    catch (e) { if (e.name === 'AbortError') throw new Error('AI 응답이 늦습니다 — 잠시 뒤 다시 해 주세요'); throw e; } finally { clearTimeout(tm); } };
  C.FN = ['sj-push', 'sg-push', 'rapid-api'];
  /* 2026.12.23: 종결 보고서 출력본 보관 (서버 저장소 arc) — 관리대장(결함·사고·아차사고)에서 쓰는 공용 올리기
     c = { id, kind, ship, no, title, cdate, rev } · 다른 PC가 맡았거나 이미 보관돼 있으면 false */
  C.arc = (() => { let LIST = null, at = 0;
    const list = async force => { if (!force && LIST && Date.now() - at < 10 * 60e3) return LIST; const L = await C.rpc('sj_arc_list', {}) || []; LIST = {}; L.forEach(a => { LIST[a.id] = a; }); at = Date.now(); return LIST; };
    const url = async (op, id) => { const r = await fetch(C.url + '/functions/v1/sj-arc', { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_key: C.devKey(), op, id }) }); let j = {}; try { j = await r.json(); } catch (e) { } if (!r.ok || !j.url) throw new Error('보관 서버 응답 오류 (' + r.status + ') ' + (j.error || '')); return j.url; };
    const push = async (c, html) => { const ok = await C.rpc('sj_arc_claim', { p_id: c.id, p_kind: c.kind, p_ship: c.ship || '', p_no: c.no || '', p_title: c.title || '', p_cdate: c.cdate || '', p_rev: c.rev }); if (!ok) { at = 0; return false; }
      const blob = new Blob([html], { type: 'text/html' }), buf = await blob.arrayBuffer(); let sha = ''; try { sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { }
      const pr = await fetch(await url('up', c.id), { method: 'PUT', headers: { 'Content-Type': 'text/html; charset=utf-8', 'x-upsert': 'true' }, body: blob }); if (!pr.ok) throw new Error('보관 올리기 실패 (' + pr.status + ')');
      await C.rpc('sj_arc_done', { p_id: c.id, p_size: buf.byteLength, p_sha: sha }); if (LIST) LIST[c.id] = { id: c.id, kind: c.kind, ship: c.ship, no: c.no, title: c.title, cdate: c.cdate, rev: c.rev, size: buf.byteLength, up_at: new Date().toISOString() }; return true; };
    return { list, url, push }; })();
  C.fn = async (body) => { const saved = LS('sejul_push_fn'), names = saved ? [saved, ...C.FN.filter(n => n !== saved)] : C.FN; let last;
    for (const n of names) { const r = await fetch(C.url + '/functions/v1/' + n, { method: 'POST', headers: { apikey: C.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = { error: t }; }
      if (r.status === 404 && /NOT_FOUND|not found/i.test(t)) { last = new Error('HTTP 404 function not found'); continue; }
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (j.error || j.message || j.msg || ''));
      if (j.key === undefined && j.sent === undefined && j.error === undefined) { last = new Error('NOT_SEJUL ' + n); continue; }   /* 그 이름의 함수에 SEJUL 코드가 아닌 예제 코드가 올라가 있음 */
      LSS('sejul_push_fn', n); return j; }
    throw last || new Error('HTTP 404 function not found'); };
  const u8 = b => { const p = '='.repeat((4 - b.length % 4) % 4), s = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  C.pushState = async () => { if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsup'; if (Notification.permission === 'denied') return 'denied';
    try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); return sub ? 'on' : 'off'; } catch (e) { return 'off'; } };
  C.prefs = () => { let o = {}; try { o = JSON.parse(LS('sejul_push_prefs') || '{}') || {}; } catch (e) { } return Object.assign({ quiet: true, from: 1320, to: 420, ptw: true, types: {} }, o); };
  C.prefsSet = async o => { LSS('sejul_push_prefs', JSON.stringify(o)); const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); if (sub) await C.rpc('sj_push_prefs', { p_endpoint: sub.endpoint, p_prefs: o, p_tz: -new Date().getTimezoneOffset() }); };
  C.pushOn = async () => { const p = await Notification.requestPermission(); if (p !== 'granted') throw new Error(p === 'denied' ? 'denied' : 'dismissed');
    const reg = await navigator.serviceWorker.ready, { key } = await C.fn({ op: 'vapid' });
    let sub = await reg.pushManager.getSubscription(); if (sub && sub.options && sub.options.applicationServerKey) { const a = new Uint8Array(sub.options.applicationServerKey), b = u8(key); if (a.length !== b.length || a.some((x, i) => x !== b[i])) { await sub.unsubscribe(); sub = null; } }
    if (!sub) { const opt = { userVisibleOnly: true, applicationServerKey: u8(key) };   /* 휴대폰 알림 서비스(구글 FCM 등)가 잠깐 거절하면 2번 더 시도 */
      for (let i = 0; ; i++) { try { sub = await reg.pushManager.subscribe(opt); break; } catch (e) { if (i >= 2 || !/push service|AbortError|Registration failed/i.test(String(e && (e.message || e.name)))) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); } } }
    await C.rpc('sj_push_sub', { p_sub: sub.toJSON(), p_tz: -new Date().getTimezoneOffset(), p_prefs: C.prefs() }); LSS('sejul_push_on', '1'); return true; };
  C.pushOff = async () => { const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription(); if (sub) { try { await C.rpc('sj_push_unsub', { p_endpoint: sub.endpoint }); } catch (e) { } await sub.unsubscribe(); } LSS('sejul_push_on', ''); };
  C.pushTest = () => C.fn({ op: 'test', key: C.devKey() });
  /* 도구 연결: 시작 5초 후 · 2분마다 · 저장 15초 후 · 창으로 돌아올 때 · 인터넷 연결될 때 */
  /* v100.22: 실시간 바뀜 알림 — 서버(sj_files)에 무엇이 올라오면 내용 없이 신호만 옴 → 그 도구만 바로 받기 · 2분 자동 받기는 안전장치로 그대로 */
  C.rt = (() => { let ws = null, hb = 0, rf = 1, back = 1000, off = false, hideT = 0;
    const open = () => { if (ws || off || !navigator.onLine || !C.url || /__CLOUD/.test(C.url) || !('WebSocket' in self)) return; const m = C.me(); if (!m || m.status !== 'approved') return;
      try { ws = new WebSocket(C.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(C.key) + '&vsn=1.0.0'); } catch (e) { ws = null; return; }
      ws.onopen = () => { back = 1000; try { ws.send(JSON.stringify({ topic: 'realtime:sejul', event: 'phx_join', payload: { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }, ref: String(rf++), join_ref: '1' })); } catch (e) { }
        clearInterval(hb); hb = setInterval(() => { try { ws && ws.readyState === 1 && ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(rf++) })); } catch (e) { } }, 25e3); };
      ws.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (er) { return; } if (!o || o.event !== 'broadcast' || !o.payload || o.payload.event !== 'chg') return; const p = o.payload.payload || {}, me = C.me() || {};
        if (me.role === 'ship' && p.s && p.s !== me.ship) return; C.rtAt = Date.now();
        try { dispatchEvent(new CustomEvent('sejul-rt', { detail: p })); } catch (er) { } if (C.A && C.kick && p.t === C.A.tool) C.kick(1200); };
      ws.onclose = () => { clearInterval(hb); ws = null; if (!off && document.visibilityState === 'visible') setTimeout(open, back = Math.min(back * 2, 60e3)); };
      ws.onerror = () => { try { ws && ws.close(); } catch (e) { } }; };
    const close = () => { off = true; clearInterval(hb); try { ws && ws.close(); } catch (e) { } ws = null; };
    document.addEventListener('visibilitychange', () => { clearTimeout(hideT); if (document.visibilityState === 'visible') { off = false; open(); } else hideT = setTimeout(close, 60e3); });   /* 1분 넘게 안 보면 끊음 (데이터·배터리) */
    addEventListener('online', () => { off = false; open(); });
    if (!/[?&]bg(def)?=1\b/.test(location.search)) setTimeout(open, 1500);
    return { open, close, on: () => !!ws && ws.readyState === 1 }; })();
  /* 「항해」 위치 — 본선 기기는 세줄앱이 열려 있을 때 6시간마다(하루 4번) 자기 위치(GPS)를 서버에 올림
     · 정확도 2 km 안쪽만 · 알림 없음 · 앱을 켤 때·화면으로 돌아올 때·켜 둔 동안 30분마다 확인
     · 인터넷이 끊겨 있으면 이 기기에 모아 두었다가(최근 4건) 연결되면 올림 · 위치 권한을 거절하면 조용히 건너뜀 */
  const POS_GAP = 6 * 3600e3 - 10 * 60e3;
  C.posFlush = async function () { let Q = []; try { Q = JSON.parse(LS('sejul_pos_q') || '[]'); } catch (e) { } if (!Q.length || !navigator.onLine) return;
    while (Q.length) { try { await C.rpc('sj_pos_put', { p_row: Q[0] }, 20e3); } catch (e) { if (!/does not exist|Could not find the function|wrong ship|bad /i.test(e.message)) break; } Q.shift(); LSS('sejul_pos_q', JSON.stringify(Q)); } };
  /* 2026.12.19: 본선 앱(폰) GPS 위치는 더 이상 올리지 않음 — 폰이 배 밖에 있으면(시험 로그인·상륙) 선박 위치가 틀어짐. 위치는 AIS·Port-MIS·사무실 입력으로만 */
  C.posTick = async function () { return; try { const m = C.me(), A = window.SJAPP; if (!m || m.status !== 'approved' || m.role !== 'ship' || !('geolocation' in navigator)) return;
      const ship = m.ship || (A && A.get && A.get('vessel')) || ''; if (!ship) return;
      C.posFlush().catch(() => { });
      const last = +LS('sejul_pos_last') || 0; if (Date.now() - last < POS_GAP || C.posBusy) return; C.posBusy = true;
      try { if (navigator.permissions) { const p = await navigator.permissions.query({ name: 'geolocation' }); if (p.state === 'denied') return; } } catch (e) { }
      const g = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: true, timeout: 60e3, maximumAge: 10 * 60e3 }));
      const c = g.coords; if (!c || !(c.accuracy <= 2000)) return; LSS('sejul_pos_last', String(Date.now()));
      const sp = c.speed != null && isFinite(c.speed) ? c.speed * 1.94384 : null;
      const row = { ship, lat: +c.latitude.toFixed(5), lon: +c.longitude.toFixed(5), t: g.timestamp || Date.now(), sog: sp != null ? +sp.toFixed(1) : null, cog: c.heading != null && isFinite(c.heading) && sp >= 1 ? Math.round(c.heading) : null, src: 'app', note: `GPS ±${Math.round(c.accuracy)} m` };
      let Q = []; try { Q = JSON.parse(LS('sejul_pos_q') || '[]'); } catch (e) { } Q.push(row); LSS('sejul_pos_q', JSON.stringify(Q.slice(-4)));
      await C.posFlush();
    } catch (e) { if (e && e.code === 1) LSS('sejul_pos_last', String(Date.now())); } finally { C.posBusy = false; } };
  if (!C.posOn) { C.posOn = true; setInterval(() => C.posTick(), 30 * 60e3); addEventListener('online', () => C.posTick()); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') C.posTick(); }); }
  C.start = function (A) { if (!C.url || /__CLOUD/.test(C.url)) return; C.A = A; let t; setTimeout(() => C.posTick(), 9000);
    let due = 0; const kick = (d) => { const at = Date.now() + d; if (due && due > Date.now() && due <= at) return; clearTimeout(t); due = at; t = setTimeout(() => { due = 0; C.sync(A); }, d); };   /* 이미 더 빨리 잡힌 동기화가 있으면 미루지 않음 (계속 고쳐도 첫 저장 뒤 바로 올림) */
    kick(A.tool === 'vst' ? 500 : 1500); setInterval(() => { if (document.visibilityState === 'visible' || LS('sejul_cloud_' + A.tool + '_dirty')) C.sync(A); }, 2 * 60e3);   /* v97.10: 화면을 안 볼 때는 쉼 */ addEventListener('online', () => kick(3000)); addEventListener('focus', () => kick(2000));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(800); else if (LS('sejul_cloud_' + A.tool + '_dirty')) C.sync(A); });   /* 다른 앱으로 넘어갈 때 안 올린 변경이 있으면 바로 올림 */   /* 앱을 다시 볼 때 바로 받기 */
    C.kick = kick; C.onSave = (d) => { try { if (!LS('sejul_cloud_' + A.tool + '_dirty')) LSS('sejul_cloud_' + A.tool + '_dirty', String(Date.now())); } catch (e) { } C.badge(); kick(d || 15000); }; };
  /* 서버로 아직 안 보낸 변경이 있는지 (도구별 표시 시각) */
  C.dirty = () => ['pms', 'rsk', 'vst', 'def'].map(t => +LS('sejul_cloud_' + t + '_dirty') || 0).filter(Boolean).sort()[0] || 0;
})();

/* ===== 감독 방선 보고서 알림 (사무실 기기) =====
   방선 보고서가 등록·변경·삭제되면 사무실 기기 알림함에 쌓고, 앱이 뒤에 있으면 휴대폰·PC 알림도 띄움.
   · 방선 보고서 화면: 다른 감독의 내용을 받을 때 바로 확인 (SJ_VST.apply)
   · 앱 홈·다른 도구 화면: 2분마다 서버 목록(sj_list 'vst')을 보고 바뀐 보고서만 받아서 확인
   · 이 기기에서 고친 내용은 알리지 않음 (vstNote(rep, true)로 기준만 맞춤) · 처음 한 번은 조용히 기준만 만듦 */
(function () { const C = window.SJCLOUD; if (!C) return;
  const LS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, LSS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const J = (k, d) => { try { return JSON.parse(LS(k) || 'null') || d; } catch (e) { return d; } };
  const PN = { S: ['안품', 'S&Q'], T: ['공무', 'Technical'], M: ['해무', 'Marine'] }, FN = { master: ['선장', 'Master'], ce: ['기관장', 'C/E'], dpa: ['D.P.A', 'D.P.A'], ceo: ['C.E.O', 'C.E.O'] };
  const T = (k, e) => window.SJUI && SJUI.T ? SJUI.T(k, e) : k;
  const sg = x => !!(x && x.img && !x.cleared);
  const mrg = (a, b) => { if (a == null) return b; if (b == null) return a; if (typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) || Array.isArray(b)) return b;
  /* v2026.12.18: 방선 보고서 사본(알림 판단용)에서 서명·사진 그림 데이터를 빼고 저장 — 그림이 브라우저 저장 공간(약 5MB)을 채워 NC 관리대장 목록이 사라지던 문제. 알림은 그림이 있는지만 봄 */
  const SLIM = o => JSON.stringify(o, (k, v) => typeof v === 'string' && v.length > 300 && v.slice(0, 5) === 'data:' ? 'data:,' : v);
  C.slimHub = () => { ['sejul_vst_hubrep', 'sejul_vsx_hubrep', 'sejul_vsd_hubrep'].forEach(k => { try { const v = localStorage.getItem(k); if (v && v.length > 2e4) { const n = SLIM(JSON.parse(v)); if (n.length < v.length) localStorage.setItem(k, n); } } catch (e) { console.warn('slimHub', k, e); } }); };
  try { C.slimHub(); } catch (e) { }
    if ('u' in a || 'u' in b) return (b.u || 0) > (a.u || 0) ? b : a; const o = {}; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => o[k] = mrg(a[k], b[k])); return o; };
  C.vstMerge = mrg;
  /* 보고서 요약 (알림 비교용) */
  const dig = r => { const h = r.h || {}, P = r.parts || {}, F = Object.entries(r.fnd || {}).filter(([, f]) => f && !f.del);
    return { s: h.ship || '', d: h.date || '', q: !!h.q, fx: !!h.f, p: h.port || '', del: !!(r.del && r.del.v), into: (r.del && r.del.into) || '', pk: ['S', 'T', 'M'].filter(k => P[k]),
      sg: Object.fromEntries(['S', 'T', 'M'].map(k => [k, sg(P[k] && P[k].sign) ? P[k].sign.name || '✓' : ''])),
      f: Object.fromEntries(F.map(([id, f]) => [id, [f.desc || '', f.done || '', (f.cph || []).length]])),
      fin: Object.fromEntries(Object.keys(FN).map(k => [k, sg((r.fin || {})[k]) ? r.fin[k].name || '✓' : ''])),
      x: [((r.ext || {}).r || {}).to || '', sg((r.ext || {}).a) ? 1 : 0] }; };
  C.vstNote = function (r, quiet, post) { if (!r || !r.id) return 0; if (window.SJUI && SJUI.perm && SJUI.perm() === 'ceo') return 0;   /* v96.5: 대표이사는 진행 알림 없음 (서명 차례만) */ const S = J('sejul_vst_sum', {}), o = S[r.id], n = dig(r); S[r.id] = n; LSS('sejul_vst_sum', JSON.stringify(S));
    const role = window.SJUI && SJUI.role ? SJUI.role() : '', show = !quiet && role === 'office'; if (!show && !post) return 0;
    const head = `${n.s} ${String(n.d).replace(/-/g, '.')}`, E = [], K = (k, t, b) => E.push({ k: `vst:${r.id}:${k}`, g: 'vst', t: `${head} · ${t}`, b: b || '', href: 'tools/vst.html#/v/' + r.id });   /* 2026.12.27 알림을 누르면 보고서 화면 (PC = 보고서 보기) */
    /* v94.11 알림 줄이기: 진행 중 알림(등록·정보 변경·파트별 완료·서명 취소·지적 추가)은 보내지 않고, 점검이 다 끝났을 때 한 줄 + 조치 완료(묶음) + 확인 서명 + 삭제만 */
    if (!o) { }
    else if (n.del && !o.del) { if (n.into) K('merged', T('같은 달 보고서가 하나로 합쳐졌습니다', 'Duplicate report merged'), T('두 감독이 따로 만든 보고서를 먼저 만든 보고서로 합침', 'Merged into the earlier report')); else K('del:' + Date.now(), T('방선 보고서 삭제', 'Visit report deleted')); }
    else if (!n.del) {
      const allS = x => (x.pk || Object.keys(PN)).every(k => (x.sg || {})[k]); if (allS(n) && !allS(o)) { const F = Object.values(n.f); K('done:' + (n.pk || []).map(k => n.sg[k]).join(','), T(`방선 점검 완료 — 지적 ${F.length}건`, `Visit completed — ${F.length} finding(s)`), F.map(f => f[0]).join(' / ').slice(0, 120) || T('지적 없음', 'No findings')); }
      const fd = Object.keys(n.f).filter(id => { const a = (o.f || {})[id], b = n.f[id]; return a && b[1] && !a[1]; }); if (fd.length) K('fd:' + fd.join(','), T(`지적 조치 완료 ${fd.length}건`, `${fd.length} finding(s) closed`), fd.map(id => n.f[id][0]).join(' / ').slice(0, 120));
      /* v102: 확인 서명 단계 알림은 보내지 않음 — 다음 서명자는 승인함에서 봄 */ }
    if (post) C.notePost('vst', n.s, E, r.ct); if (!show || !E.length) return 0;
    try { if (window.SJUI && SJUI.inb && SJUI.inb.add) SJUI.inb.add(E); } catch (e) { }
    try { if (document.visibilityState !== 'visible' && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(reg => E.slice(0, 3).forEach(x => reg.showNotification(x.t, { body: x.b, tag: x.k.slice(0, 60), icon: (/\/tools\//.test(location.pathname) ? '../' : '') + 'sj2-icon-192.png', data: { url: x.href } }))); } catch (e) { }
    return E.length; };
  /* 공무팀 특별 점검 (사내용 · 방선 보고서와 따로 저장) — 공무팀(TST)·전체 사무실 기기에만 알림 */
  const digX = x => { const h = x.h || {}, P = x.sp || {}, I = Object.entries(P.items || {}).filter(([, i]) => i && !i.del);
    return { s: h.ship || '', d: h.date || '', p: h.port || '', del: !!(x.del && x.del.v), g1: sg(P.sign) ? P.sign.name || '✓' : '', g2: sg(P.ce) ? P.ce.name || '✓' : '', g3: sg(P.dpa) ? P.dpa.name || '✓' : '',
      i: Object.fromEntries(I.map(([id, i]) => [id, [i.title || '', i.done || '', (i.cph || []).length]])) }; };
  C.spNote = function (x, quiet, post) { if (!x || !x.id) return 0; if (window.SJUI && SJUI.perm && SJUI.perm() === 'ceo') return 0;   /* v96.5: 대표이사는 진행 알림 없음 (서명 차례만) */ const b0 = LS('sejul_vsx_base'); if (!b0) LSS('sejul_vsx_base', String(Date.now())); if (!b0 || Date.now() - +b0 < 3e5) { quiet = true; post = false; } /* 처음 5분: 기존 특별점검을 기준으로만 기록 (알림 폭주 방지) */ const S = J('sejul_vsx_sum', {}), o = S[x.id], n = digX(x); S[x.id] = n; LSS('sejul_vsx_sum', JSON.stringify(S));
    const role = window.SJUI && SJUI.role ? SJUI.role() : '', team = (window.SJAPP && SJAPP.get && SJAPP.get('team')) || '', show = !quiet && role === 'office' && (['', 'TST', 'ALL'].includes(team) || (window.SJUI && SJUI.isDpaMain && SJUI.isDpaMain())); if (!show && !post) return 0;
    const head = `🔧 ${n.s} ${String(n.d).replace(/-/g, '.')}`, E = [], K = (k, t, b) => E.push({ k: `vsx:${x.id}:${k}`, g: 'vst', t: `${head} · ${t}`, b: b || '', href: 'tools/vst.html#/v/' + x.id });
    if (!o) { }
    else if (n.del && !o.del) K('del:' + Date.now(), T('공무 특별점검 삭제', 'Technical inspection deleted'));
    else if (!n.del) {
      const di = Object.keys(n.i).filter(id => { const a = (o.i || {})[id], b = n.i[id]; return a && b[1] && !a[1]; }); if (di.length) K('d:' + di.join(','), T(`특별점검 시정조치 완료 ${di.length}건`, `${di.length} corrective action(s) done`), di.map(id => n.i[id][0]).join(' / ').slice(0, 120));
      if (n.g1 && n.g1 !== o.g1) { const I = Object.values(n.i); K('g1:' + n.g1, T(`공무 특별점검 완료 — 지적 ${I.length}건`, `Technical inspection done — ${I.length} item(s)`), I.map(i => i[0]).join(' / ').slice(0, 120) || n.g1); }
      /* v102: 기관장·D.P.A 서명 단계 알림은 보내지 않음 (승인함) */ }
    if (post) C.notePost('vsx', n.s, E, x.ct); if (!show || !E.length) return 0;
    try { if (window.SJUI && SJUI.inb && SJUI.inb.add) SJUI.inb.add(E); } catch (e) { }
    try { if (document.visibilityState !== 'visible' && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(reg => E.slice(0, 3).forEach(z => reg.showNotification(z.t, { body: z.b, tag: z.k.slice(0, 60), icon: (/\/tools\//.test(location.pathname) ? '../' : '') + 'sj2-icon-192.png', data: { url: z.href } }))); } catch (e) { }
    return E.length; };
  /* D.P.A 연간 방선 (SMM-3C-03F) — D.P.A·관리자·대표이사 + 위임받은 감독에게 알림 */
  const digD = x => { const h = x.h || {}, G = x.sg || {}, F = Object.entries(x.fnd || {}).filter(([, f]) => f && !f.del), g = k => sg(G[k]) ? G[k].name || '✓' : '';
    return { s: h.ship || '', d: h.date || '', ty: h.ty || 'D', px: h.px || '', pxn: h.pxn || '', last: h.last || '', del: !!(x.del && x.del.v), f: Object.fromEntries(F.map(([id, f]) => [id, [String(f.desc || '').slice(0, 60), f.done || '', (f.cph || []).length]])),
      g: { vis: g('vis'), mas: g('mas'), dpa: g('dpa'), ceo: g('ceo') }, x: [((x.ext || {}).r || {}).to || '', sg((x.ext || {}).a) ? 1 : 0] }; };
  C.dpNote = function (x, quiet, post) { if (!x || !x.id) return 0; if (window.SJUI && SJUI.perm && SJUI.perm() === 'ceo') return 0;   /* v96.5: 대표이사는 진행 알림 없음 (서명 차례만) */ const b0 = LS('sejul_vsd_base'); if (!b0) LSS('sejul_vsd_base', String(Date.now())); if (!b0 || Date.now() - +b0 < 3e5) { quiet = true; post = false; }
    const S = J('sejul_vsd_sum', {}), o = S[x.id], n = digD(x); S[x.id] = n; LSS('sejul_vsd_sum', JSON.stringify(S));
    const role = window.SJUI && SJUI.role ? SJUI.role() : '', perm = window.SJUI && SJUI.perm ? SJUI.perm() : '', me = (C.user && C.user() || {}).uid || '', show = !quiet && role === 'office' && (['dpa', 'admin', 'ceo'].includes(perm) || (n.px && n.px === me)); if (!show && !post) return 0;
    const head = `🛡 ${n.s} ${String(n.d).replace(/-/g, '.')}`, E = [], K = (k, t, b, to) => E.push({ k: `vsd:${x.id}:${k}`, g: 'vst', t: `${head} · ${t}`, b: b || '', href: 'tools/vst.html#/v/' + x.id, to: to || '' });
    if (!o) { if (false) K('new', n.ty === 'P' ? T(`D.P.A 방선 위임 — ${n.pxn}`, `D.P.A visit delegated — ${n.pxn}`) : T('D.P.A 방선 등록', 'D.P.A visit created'), n.ty === 'P' ? T('위임받은 감독이 작성합니다', 'Proxy superintendent fills it in') : '', n.px); }
    else if (n.del && !o.del) K('del:' + Date.now(), T('D.P.A 방선 삭제', 'D.P.A visit deleted'));
    else if (!n.del) {
      if (false) K('px:' + n.px, T(`D.P.A 방선 위임 — ${n.pxn}`, `D.P.A visit delegated — ${n.pxn}`), T('위임받은 감독이 작성합니다', 'Proxy superintendent fills it in'), n.px);
      const fd = Object.keys(n.f).filter(id => { const a = (o.f || {})[id], b = n.f[id]; return a && b[1] && !a[1]; }); if (fd.length) K('fd:' + fd.join(','), T(`부적합 조치 완료 ${fd.length}건`, `${fd.length} NC(s) closed`), fd.map(id => n.f[id][0]).join(' / ').slice(0, 120));
      const GN = { vis: ['방선자 서명 (점검 완료)', 'Visitor signed'], mas: ['선장 확인 서명', 'Master signed'], dpa: ['D.P.A 검토 서명', 'D.P.A reviewed'], ceo: ['대표이사 서명', 'C.E.O signed'] };
      /* v102: 서명 단계 알림은 보내지 않음 (승인함) */ void GN;
      }
    if (post) C.notePost('vsd', n.s, E, x.ct); if (!show || !E.length) return 0;
    try { if (window.SJUI && SJUI.inb && SJUI.inb.add) SJUI.inb.add(E); } catch (e) { }
    return E.length; };
  /* 앱이 닫혀 있어도 오는 푸시: 고친 기기가 알림 내용을 서버 대기열(sj_note_put)에 올림 → 서버가 10분마다 사무실 기기로 보냄
     · 인터넷이 없으면 이 기기에 모아 두었다가 다음 동기화 때 보냄 · 서버에 함수가 없으면 조용히 건너뜀 */
  C.notePost = function (kind, ship, E, ct) { if (!E || !E.length || !ship) return; const recent = ct && Date.now() - ct < 864e5;
    const L = E.filter(e => !/:new$/.test(e.k) || recent || e.to).map(e => Object.assign({ k: e.k, t: e.t, b: e.b || '', u: e.href || 'tools/vst.html' }, e.to ? { to: e.to } : {})); if (!L.length) return;
    const Q = J('sejul_note_q', []); Q.push({ kind, ship, items: L, at: Date.now() }); LSS('sejul_note_q', JSON.stringify(Q.filter(q => Date.now() - q.at < 864e5).slice(-50))); setTimeout(() => C.noteFlush().catch(() => { }), 1500); };
  C.noteFlush = async function () { if (C.noteBusy || !navigator.onLine) return; const m = C.me(); if (!m || m.status !== 'approved') return; let Q = J('sejul_note_q', []); if (!Q.length) return; C.noteBusy = true;
    try { while (Q.length) { const q = Q[0]; try { await C.rpc('sj_note_put', { p_kind: q.kind, p_ship: q.ship, p_items: q.items.slice(0, 30) }); } catch (e) { if (/does not exist|Could not find the function|wrong ship|bad /i.test(e.message)) { /* 서버 미설치·잘못된 건: 버림 */ } else throw e; }
        Q = J('sejul_note_q', []); Q.shift(); LSS('sejul_note_q', JSON.stringify(Q)); } } catch (e) { console.warn('note', e.message); }
    C.noteBusy = false; };
  /* 이 기기의 소속 팀을 서버에 알림 (공무 특별점검 푸시는 공무팀·전체만) */
  C.teamPush = async function () { const m = C.me(); if (!m || m.status !== 'approved' || m.role !== 'office') return; const t = (window.SJAPP && SJAPP.get && SJAPP.get('team')) || '';
    if (LS('sejul_team_sent') === t + '|' + m.id) return; try { await C.rpc('sj_team', { p_team: t }); LSS('sejul_team_sent', t + '|' + m.id); } catch (e) { if (/does not exist|Could not find the function/i.test(e.message)) LSS('sejul_team_sent', t + '|' + m.id); } };
  /* 앱 홈·다른 도구: 서버 목록에서 바뀐 방선 보고서만 받아 확인 (로그인한 사무실 기기만) */
  C.vstPoll = async function () { if (window.SJ_VST || C.vstBusy || !navigator.onLine) return; try { const O = window.SJUI && SJUI.only && SJUI.only(); if (O && !O.includes('vst')) return; } catch (e) { } const m = C.me(); if (!m || m.status !== 'approved' || !['office', 'ship'].includes(m.role)) return; const shipV = m.role === 'ship' ? (SJAPP.get('vessel') || m.ship || '') : ''; if (m.role === 'ship' && !shipV) return;
    if (!LS('sejul_vst_dig3')) { try { localStorage.removeItem('sejul_vst_hubseen'); } catch (e) { } LSS('sejul_vst_dig3', '1'); }   /* 2026.12.28: 요약이 옛 상태로 남은 기기 바로잡기 — 모든 기기가 한 번 다시 읽음 (알림 없이, 이어 받기) */   /* 요약에 연장 승인 정보 추가 → 한 번 다시 읽음 (알림 없이) */
    C.vstBusy = true; try { try { await (window.SJAPP && SJAPP.bigReady); } catch (e) { } const hcK = 'sejul_vst_hubcur', hc0 = (LS('sejul_vst_hubseen') == null || LS('sejul_vst_hubfirst')) ? '' : (LS(hcK) || ''); let list = null;   /* v97.10: 지난번 이후 바뀐 파일 목록만 (2분마다 전체 목록 1,000줄 받던 것) */
      if (C.noFast !== true) { try { list = await C.list2('vst', hc0); } catch (e) { if (/does not exist|Could not find the function|PGRST202/i.test(e.message)) C.noFast = true; else throw e; } }
      if (!list) list = await C.rpc('sj_list', { p_tool: 'vst' }) || []; C.vstMax = list.reduce((a, r) => r.up_at && r.up_at > a ? r.up_at : a, '');
      const first = LS('sejul_vst_hubseen') == null || !!LS('sejul_vst_hubfirst'), seen = J('sejul_vst_hubseen', {}), R = J('sejul_vst_hubrep', {});
      const RX = J('sejul_vsx_hubrep', {});
      const RD = J('sejul_vsd_hubrep', {});
      /* 2026.12.28: 처음 받는 기기(파일 1,000개 이상)에서 도중에 앱을 닫으면 처음부터 다시 받느라 요약이 옛 상태로 남던 문제 —
         ① 파일을 8개씩 미리 받아 빠르게 ② 25개마다 진행 상황을 저장해 이어 받기 ③ 처음 받는 동안에는 알림 없이 */
      /* 이 함수 안에서는 SLIM 이 보이지 않아 합친 보고서 저장이 늘 실패하고 있었음 → 여기서 따로 정의 */ const SLIMH = o => JSON.stringify(o, (k, v) => typeof v === 'string' && v.length > 300 && v.slice(0, 5) === 'data:' ? 'data:,' : v);
      const ISO = r => new Date(r.saved_at).toISOString(), need = list.filter(r => /^(VSD|VSX|VST)_/.test(r.name) && !(seen[r.name] && seen[r.name] >= ISO(r))); let nP = Date.now();
      /* 받을 것이 많으면(10개 이상) 「동기화 중… n/N」으로 보임 */ const PROG = () => { C.badge(); try { dispatchEvent(new CustomEvent('sejul-vstprog')); } catch (e) { } }; C.vstProg = need.length >= 10 ? { n: 0, N: need.length } : null; if (C.vstProg) PROG();
      /* 2026.12.29: 하나씩(1,500번 왕복) → 50개·2 MB씩 묶어 4묶음 동시에. 묶음 받기에 실패한 파일은 '봤음'으로 적지 않고 다음에 다시 받음 */
      const GR = []; { let g = [], z = 0; for (const x of need) { const k = +x.size || 0; if (g.length && (g.length >= 50 || z + k > 2e6)) { GR.push(g); g = []; z = 0; } g.push(x.name); z += k; } if (g.length) GR.push(g); } const G_OF = new Map(); GR.forEach((g, i) => g.forEach(n => G_OF.set(n, i))); const GP = []; let bad = 0;
      const one = g => C.rpc('sj_get_many', { p_tool: 'vst', p_names: g }).then(L => new Map((L || []).map(x => [x.name, x.body])));
      const run = i => { if (i < GR.length && !GP[i]) { GP[i] = one(GR[i]).catch(() => one(GR[i])); GP[i].catch(() => { }); } return GP[i]; };
      const GET = async r => { const i = G_OF.get(r.name); if (i == null) return C.rpc('sj_get', { p_tool: 'vst', p_name: r.name }); for (let k = 0; k < 4; k++) run(i + k); try { const M = await GP[i], b = M.get(r.name); M.delete(r.name); return b; } catch (e) { bad++; e.net = 1; throw e; } finally { if (C.vstProg && (++C.vstProg.n % 25 === 0)) PROG(); } };
      const SAVE = () => { if (Date.now() - nP < 3000) return; nP = Date.now(); if (first) LSS('sejul_vst_hubfirst', '1'); LSS('sejul_vst_hubseen', JSON.stringify(seen)); try { LSS('sejul_vst_hubrep', SLIMH(R)); } catch (e) { C.vstSaveErr = String(e && e.message || e); } try { LSS('sejul_vsx_hubrep', SLIMH(RX)); } catch (e) { } try { LSS('sejul_vsd_hubrep', SLIMH(RD)); } catch (e) { } };
      for (const r of list) { if (/^VSD_/.test(r.name)) { const at = new Date(r.saved_at).toISOString(); if (seen[r.name] && seen[r.name] >= at) continue;
          try { const b64 = await GET(r); if (b64) { const o = JSON.parse(await C.ungz(b64)); if (o && o.dp && o.dp.id && (!shipV || (o.dp.h || {}).ship === shipV)) { const x = mrg(RD[o.dp.id], o.dp); RD[o.dp.id] = x; C.dpNote(x, first || r.mine); } } } catch (e) { console.warn('vsd poll', r.name, e); if (e && e.net) continue; }
          seen[r.name] = at; SAVE(); continue; }
        if (/^VSX_/.test(r.name)) { const at = new Date(r.saved_at).toISOString(); if (seen[r.name] && seen[r.name] >= at) continue;
          try { const b64 = await GET(r); if (b64) { const o = JSON.parse(await C.ungz(b64)); if (o && o.sp && o.sp.id && (!shipV || (o.sp.h || {}).ship === shipV)) { const x = mrg(RX[o.sp.id], o.sp); RX[o.sp.id] = x; C.spNote(x, first || r.mine); } } } catch (e) { console.warn('vsx poll', r.name, e); if (e && e.net) continue; }
          seen[r.name] = at; SAVE(); continue; }
        if (!/^VST_/.test(r.name)) continue; const at = new Date(r.saved_at).toISOString(); if (seen[r.name] && seen[r.name] >= at) continue;
        try { const b64 = await GET(r); if (b64) { const o = JSON.parse(await C.ungz(b64)); if (o && o.rep && o.rep.id && (!shipV || (o.rep.h || {}).ship === shipV)) { const x = mrg(R[o.rep.id], o.rep); R[o.rep.id] = x; C.vstNote(x, first || r.mine); } } } catch (e) { console.warn('vst poll', r.name, e); if (e && e.net) continue; }
        seen[r.name] = at; SAVE(); }
      if (first && !bad) { try { localStorage.removeItem('sejul_vst_hubfirst'); } catch (e) { } }
      /* 오래된 보고서 정리 (200일) */
      const cut = Date.now() - 200 * 864e5; Object.keys(R).forEach(k => { if ((R[k].lu || 0) < cut) delete R[k]; }); Object.keys(RX).forEach(k => { if ((RX[k].lu || 0) < cut) delete RX[k]; }); try { LSS('sejul_vsx_hubrep', SLIMH(RX)); } catch (e) { } try { LSS('sejul_vsd_hubrep', SLIMH(RD)); } catch (e) { }
      LSS('sejul_vst_hubseen', JSON.stringify(seen)); try { LSS('sejul_vst_hubrep', SLIMH(R)); } catch (e) { C.vstSaveErr = String(e && e.message || e); console.warn('vst hub save', e); } if (C.vstMax && !bad) { const t = new Date(new Date(C.vstMax).getTime() - 120e3).toISOString(); if (t > (LS('sejul_vst_hubcur') || '')) LSS('sejul_vst_hubcur', t); } } catch (e) { console.warn('vst poll', e); }
    C.vstBusy = false; if (C.vstProg) { C.vstProg = null; C.badge(); try { dispatchEvent(new CustomEvent('sejul-vstprog')); } catch (e) { } } };
  const tick = () => { if (document.visibilityState === 'hidden' || window.SJ_VST || window.top !== window || (window.SJAPP && SJAPP.bg) || /[?&]bg\b/.test(location.search)) return; C.vstPoll().catch(() => { }); };
  if (document.readyState === 'complete') setTimeout(tick, 1500); else addEventListener('load', () => setTimeout(tick, 1500));
  setInterval(tick, 2 * 60e3); addEventListener('focus', () => setTimeout(tick, 1500));
})();

/* ===== 도구별 연결 (도구 페이지에서만) ===== */
(function () { const C = window.SJCLOUD; if (!C || (window.SJAPP && SJAPP.isHub)) return;
  const fs = s => String(s || '').replace(/[^A-Za-z0-9가-힣_-]+/g, '_');
  const PMS = { tool: 'pms', pc: () => SJ.pcLabel('pms'),
    files(m) { const s = SJ.pcSlug('pms'), base = { pc: SJ.pcId('pms'), pcName: SJ.pcLabel('pms') };
      if (MODE === 'admin') { if (m.role !== 'office') return []; return Object.entries(OFFICE.ships || {}).map(([k, d]) => ({ name: `PMS_OFFICE_${s}__${fs(k)}.json`, ship: k, core: d, obj: Object.assign({ type: 'office', app: APP.name, schema: APP.schema, office: { ships: { [k]: d }, adminHash: OFFICE.adminHash } }, base) })).concat(window.SJPMSPH ? SJPMSPH.files(m) : []); }
      if (!SHIP || /^__/.test(SHIP.ship.name)) return []; if (m.role === 'ship' && SHIP.ship.name !== m.ship) return [];
      return [{ name: `PMS_${fs(SHIP.ship.name)}_${s}.json`, ship: SHIP.ship.name, core: SHIP, obj: Object.assign(wrapShipData(SHIP), base) }].concat(window.SJPMSPH ? SJPMSPH.files(m) : []); },
    track() { const M = new Map(), dbs = MODE === 'admin' ? Object.entries(OFFICE.ships || {}) : (SHIP ? [[SHIP.ship.name, SHIP]] : []); for (const [v, d] of dbs) { (d.reqs || []).forEach(r => M.set(v + '|rq|' + r.id, [r.upd || 0, (r.no || L('청구서', 'Requisition'))])); (d.defects || []).forEach(x => M.set(v + '|df|' + x.id, [x.upd || 0, (x.no || L('결함', 'Defect'))])); ((d.cls || {}).items || []).forEach(x => { if (x.upd !== x.kra) M.set(v + '|cl|' + x.id, [x.upd || 0, x.ko || '']); }); } return M; },
    apply(o) { if (o && o.kind === 'SEJUL-PMSP') { if (window.SJPMSPH) SJPMSPH.recv(o); return 0; } if (MODE !== 'admin' && o.type === 'office' && SHIP && !(o.office.ships || {})[SHIP.ship.name]) return 0; return pmsApplyObj(o); },
    async after(n) { SY.base = {}; trackAll(); await KV.set('ship', SHIP); await KV.set('office', OFFICE); try { resetHistory(); } catch (e) { } if (pmsBusy()) { SY.pending += n; renderTop(); } else { render(); toast(L('🔄 최신 자료로 갱신됨', '🔄 Updated with the latest data')); } } };
  const RSK = { tool: 'rsk', pc: () => fsPcLabel(),
    files(m) { const base = { kind: 'SEJUL-RSK-DATA', app: APP_VER, pc: fsPc(), pcName: fsPcLabel() };
      if (DB.settings.site === 'office') { if (m.role !== 'office') return []; const V = [...new Set(['ras', 'ptws', 'mocs', 'rirs'].flatMap(k => (DB[k] || []).map(x => x.vessel)).filter(Boolean))];
        return V.map(v => { const d = { ras: DB.ras.filter(x => x.vessel === v), ptws: DB.ptws.filter(x => x.vessel === v), mocs: DB.mocs.filter(x => x.vessel === v), rirs: DB.rirs.filter(x => x.vessel === v), reg: DB.reg, del: DB.del, stdEdit: DB.stdEdit, simM: DB.simM, simW: DB.simW, stdMeta: DB.stdMeta, settings: {} };
          return { name: `RSK_OFFICE_${fs(fsPcLabel())}__${fs(v)}.json`, ship: v, core: d, obj: Object.assign({ vessel: v, data: d }, base) }; }); }
      const v = vesselName(); if (!v || /^__/.test(v) || (m.role === 'ship' && v !== m.ship)) return [];
      return [{ name: fsName(), ship: v, core: DB, obj: Object.assign({ vessel: v, data: DB }, base) }]; },
    track() { const M = new Map(); [['ras', 'RA'], ['ptws', 'PTW'], ['mocs', 'MoC'], ['rirs', 'RIR']].forEach(([k, n]) => (DB[k] || []).forEach(x => M.set(k + ':' + x.id, [x.updatedAt || 0, n + ' ' + (x.no || x.title || x.desc || '')]))); return M; },
    apply(j) { return j && j.data ? fsMerge(migrate(j.data)) : 0; },
    async after(n) { _save0(); try { applyStd && applyStd(); } catch (e) { } if (fsTyping() || MODAL) { FS.pending = (FS.pending || 0) + n; fsBadge(); } else { render(); toast(t('🔄 최신 자료로 갱신됨', '🔄 Updated with the latest data')); } } };
  const boot = () => { if (window.SJ_VST) return; /* 방선 보고서(vst.html)는 자기 연결을 직접 시작 */ let A = null;
    if (typeof pmsApplyObj === 'function' && typeof SJ !== 'undefined') { A = PMS; if (typeof doSave === 'function' && !doSave.__cl) { const d0 = doSave; doSave = async function () { const r = await d0.apply(this, arguments); C.onSave && C.onSave(); return r; }; doSave.__cl = 1; } }
    else if (typeof fsMerge === 'function' && typeof DB !== 'undefined') { A = RSK; if (typeof save === 'function' && !save.__cl) { const s0 = save; save = function () { const r = s0.apply(this, arguments); C.onSave && C.onSave(); return r; }; save.__cl = 1; } }
    if (!A) return setTimeout(boot, 1000); C.start(A); setTimeout(C.badge, 1500); };
  if (document.readyState === 'complete') setTimeout(boot, 1200); else addEventListener('load', () => setTimeout(boot, 1200));
})();
