/* =====================================================================
   안전 캠페인 (v97) — 자료·점수 계산·서버 동기화·포스터 PDF 읽기 (캠페인 화면과 통계·분석이 같이 씀)
   · 저장: 이 기기 localStorage 'sejul_cmp_db' { R: 회차, E: 평가, X: (선박 기기) 우리 배 결과 }
   · 서버: 도구 'cmp' · 회차·평가 하나 = 파일 하나 (CMPR_/CMPE_<id>_<기기>.json, 사무실 전용 ship '')
           선박 공개(도구 공개 설정 '전체 공개')일 때만 CMX_<선박> (ship = 그 선박) — 그 배 점수·순위만
   · 점수: 평가 1건 = 예 ÷ (문항 − 해당 없음) × 100 · 같은 회차·선박을 여러 번 평가하면 평균 · 최고점 같으면 공동 최우수
   ===================================================================== */
(function () {
  'use strict';
  if (window.SJCMP) return;
  const C = window.SJAPP || { get: () => null, set: () => { } }, U = window.SJUI || {};
  const pad = n => String(n).padStart(2, '0'), td = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = () => Date.now(), uid = p => p + now().toString(36) + Math.random().toString(36).slice(2, 6);
  const r1 = x => Math.round(x * 10) / 10;
  const KEY = 'sejul_cmp_db';
  const DEV = (() => { let k = null; try { k = localStorage.getItem('sejul_cmp_dev'); if (!k) { k = Math.random().toString(36).slice(2, 10); localStorage.setItem('sejul_cmp_dev', k); } } catch (e) { k = 'x' + now().toString(36); } return k; })();
  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.R) return Object.assign({ R: {}, E: {}, X: null }, o); } catch (e) { } return { R: {}, E: {}, X: null }; };
  let DB = load();
  const VES = () => (U.VES && U.VES.length ? U.VES : ['KTS GOLD', 'KTS SILVER', 'KTS RED', 'KTS WHITE', 'KTS GREEN', 'KTS BLUE', 'SKY ROYAL', 'SUNNY QUEEN']);
  const role = () => (U.role ? U.role() : (C.get('role') || ''));
  const perm = () => (U.perm ? U.perm() : '');
  const me = () => { const m = U.me ? U.me() : null, u = (m && m.user) || {}; return { name: u.name || C.get('username') || '', uid: u.uid || u.id || '', team: u.team || C.get('team') || '' }; };
  const myShip = () => String(C.get('vessel') || '').trim();

  /* ---- 기본 평가표 (NEW 캠페인 평가표 · 20문항 × 5점) ---- */
  const CATS = [['사관 이해도', "Officers' understanding"], ['부원 숙지도', 'Crew awareness'], ['선원 참여도', 'Crew participation'], ['자율 개선활동', 'Self-improvement'], ['포스터 게시', 'Poster display'], ['포스터 관리상태', 'Poster condition'], ['관련 절차서', 'Related procedures'], ['TBM 활성화', 'TBM'], ['현장 실무 적용', 'Field application'], ['안전 성과', 'Safety performance']];
  const ITEMS0 = [
    [1, '선장이 이번 캠페인의 핵심 수칙을 3가지 이상 말할 수 있다', '인터뷰'], [1, '1항사·1기사가 포스터의 금지사항(x 항목)을 말할 수 있다', '인터뷰'],
    [2, '무작위 부원 2명 모두 이번 캠페인 주제를 말할 수 있다', '인터뷰'], [2, '같은 부원 2명 모두 자기 부서 수칙을 1가지 이상 말할 수 있다', '인터뷰'],
    [3, '캠페인 교육(안전회의) 실시 기록이 있다', '교육 기록'], [3, '승선원 전원이 서명했다 (불참자는 추가 교육 후 서명)', '교육 기록'],
    [4, '안전회의 및 회의록에 캠페인 관련 토의 내용과 선원 개선 의견이 1건 이상 있다', '회의록'], [4, '회의록 외 선내 자체 활동이 1건 이상 있다 (자체 교육·훈련, 위험성평가 반영, 표지·점검표 제작, 설비 개선 등)', '기록·사진'],
    [5, '포스터가 선교와 ECR에 게시되어 있다', '현장'], [5, '포스터가 식당(사관·부원)에 게시되어 있다', '현장'],
    [6, '게시된 포스터에 훼손·오염·가림이 없다', '현장'], [6, '이전 차수 포스터가 모두 철거되어 있다', '현장'],
    [7, '사관이 캠페인 주제와 관련된 SMS 절차서를 바로 찾아 보여줄 수 있다', '인터뷰·문서'], [7, '선내 비치 절차서가 회사 최신 개정판과 일치한다', '문서 대조'],
    [8, '캠페인 주제 관련 작업 TBM 최근 3건에 해당 위험요인이 적혀 있다', 'TBM 기록부'], [8, '같은 TBM 기록에 대책과 참석자 서명이 있다', 'TBM 기록부'],
    [9, '포스터의 √ 수칙 중 감독이 고른 2개를 현장에서 확인하니 지켜지고 있다', '현장'], [9, '포스터의 √ 수칙 중 다른 2개가 일지·점검 기록으로 확인된다', '기록'],
    [10, '캠페인 기간 중 주제 관련 사고(인명·선박 손상)가 없다', '사고 보고'], [10, '캠페인 기간 중 주제 관련 외부 지적(PSC·MSA·검사)이 없다', '검사 보고서']];
  const GUIDE0 = [['선장', '이번 캠페인에서 꼭 지켜야 할 수칙은 무엇입니까?', '포스터 √ 항목과 같은 뜻으로 3가지 이상 → 1번'], ['1항사', '이번 캠페인에서 하지 말아야 할 것은 무엇입니까?', '포스터 x 항목 중 1가지 이상 → 1번'], ['1기사', '이번 캠페인에서 하지 말아야 할 것은 무엇입니까?', '포스터 x 항목 중 1가지 이상 → 1번'],
    ['부원 1·2', '이번 캠페인 주제가 무엇입니까?', '포스터 제목과 같은 뜻 → 2번'], ['부원 1·2', '본인 부서에서 지켜야 할 수칙 하나를 말해 보세요.', '포스터 해당 부서 항목 1가지 이상 → 2번'], ['사관', '이 캠페인과 관련된 절차서는 어디에 있습니까?', '바로 찾아 보여주면 → 7번']];
  const GRADES = [[90, '매우 우수', 'Excellent'], [80, '우수', 'Good'], [70, '보통', 'Fair'], [60, '미흡', 'Poor'], [0, '매우 미흡', 'Very poor']];
  const items0 = () => ITEMS0.map(([c, q, m], i) => ({ id: 'i' + (i + 1), c, q, m }));
  const guide0 = () => GUIDE0.map(x => x.slice());
  const grade = s => s == null ? null : (GRADES.find(g => s >= g[0]) || GRADES[GRADES.length - 1]);

  /* ---- 저장 ---- */
  const persist = (quiet) => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { console.warn('cmp save', e); } if (!quiet) { try { const CL = window.SJCLOUD; if (CL && CL.A && CL.A.tool === 'cmp' && CL.onSave) CL.onSave(1000); else if (CL && CL.sync) { clearTimeout(persist.t); persist.t = setTimeout(() => CL.sync(A), 1000); } } catch (e) { } } emit(); };
  const L = [], emit = () => L.forEach(f => { try { f(); } catch (e) { console.warn(e); } });
  const touch = o => { o.u = now(); o.ed = DEV; return o; };
  const rounds = (all) => Object.values(DB.R).filter(r => all || !r.del).sort((a, b) => (b.y - a.y) || (b.no - a.no));
  const evals = (rid) => Object.values(DB.E).filter(e => !e.del && (!rid || e.rid === rid));
  const code = r => r ? `${r.y}-${r.no}` : '';
  const status = r => { const t = td(); return !r ? '' : r.from && t < r.from ? 'plan' : r.to && t > r.to ? 'end' : 'on'; };
  const current = () => { const L0 = rounds(); return L0.find(r => status(r) === 'on') || L0.find(r => status(r) === 'plan') || L0[0] || null; };
  const locked = r => evals(r.id).some(e => Object.keys(e.ans || {}).length);

  /* ---- 점수 ---- */
  function evalScore(e, r) { if (e && e.cs) { const cats = {}; let sum = 0, k = 0; Object.entries(e.cs).forEach(([c, v]) => { if (v == null || v === '') return; cats[c] = +v; sum += +v; k++; });   /* v97.5: 엑셀에서 가져온 평가 = 분야별 점수만 (10점 × 10분야) */
      return { y: 0, n: 0, a: 0, left: 0, ap: k, total: k, score: k ? r1(sum / (k * 10) * 100) : null, cats, naMiss: 0, imp: true }; }
    const IT = (r && r.items) || []; let y = 0, n = 0, a = 0, left = 0; const cat = {};
    IT.forEach(it => { const v = (e.ans || {})[it.id], c = cat[it.c] = cat[it.c] || { y: 0, ap: 0, n: 0 }; c.n++;
      if (v === 'y') { y++; c.y++; c.ap++; } else if (v === 'n') { n++; c.ap++; } else if (v === 'a') a++; else left++; });
    const ap = y + n, cats = {}; Object.entries(cat).forEach(([k, c]) => cats[k] = c.ap ? r1(c.y / c.ap * 10) : null);
    const naMiss = IT.filter(it => (e.ans || {})[it.id] === 'a' && !String((e.na || {})[it.id] || '').trim()).length;
    return { y, n, a, left, ap, total: IT.length, score: ap ? r1(y / ap * 100) : null, cats, naMiss }; }
  const avg = L0 => { const v = L0.filter(x => x != null); return v.length ? r1(v.reduce((s, x) => s + x, 0) / v.length) : null; };
  function shipRound(r, ship) { const E0 = evals(r.id).filter(e => e.ship === ship && e.done), S0 = E0.map(e => evalScore(e, r));
    const cats = {}; (r.items || []).forEach(it => { if (!(it.c in cats)) cats[it.c] = avg(S0.map(s => s.cats[it.c])); });
    return { ship, n: E0.length, score: avg(S0.map(s => s.score)), cats, evs: E0 }; }
  function roundRes(r, ships) { const V = ships || VES(), rows = V.map(v => shipRound(r, v)), ok = rows.filter(x => x.score != null).sort((a, b) => b.score - a.score);
    ok.forEach((x, i) => { x.rank = i && x.score === ok[i - 1].score ? ok[i - 1].rank : i + 1; }); const top = ok.length ? ok[0].score : null;
    rows.forEach(x => { x.best = top != null && x.score === top; x.grade = grade(x.score); });
    const catNos = [...new Set((r.items || []).map(it => it.c))].sort((a, b) => a - b), fc = {}; catNos.forEach(c => fc[c] = avg(ok.map(x => x.cats[c])));
    return { r, rows, ok, best: ok.filter(x => x.best), fleet: avg(ok.map(x => x.score)), fcats: fc, catNos, nEval: evals(r.id).filter(e => e.done).length, nShip: ok.length }; }
  function yearRes(y) { const R0 = rounds().filter(r => +r.y === +y).sort((a, b) => a.no - b.no), RR = R0.map(r => roundRes(r));
    const ships = VES().map(v => { const sc = RR.map(rr => rr.rows.find(x => x.ship === v)), got = sc.filter(x => x && x.score != null);
      return { ship: v, sc, total: got.length ? r1(got.reduce((s, x) => s + x.score, 0)) : null, avg: avg(got.map(x => x.score)), n: got.length, best: sc.filter(x => x && x.best).length }; });
    const ok = ships.filter(s => s.avg != null).sort((a, b) => b.avg - a.avg); ok.forEach((x, i) => { x.rank = i && x.avg === ok[i - 1].avg ? ok[i - 1].rank : i + 1; });
    return { y, R: R0, RR, ships, ok, fleet: avg(RR.map(x => x.fleet)) }; }
  const years = () => [...new Set(rounds().map(r => +r.y))].sort((a, b) => b - a);

  /* ---- 권한 ---- */
  const OFF = () => role() !== 'ship';
  const CEO = () => perm() === 'ceo';
  const canAdmin = () => OFF() && !CEO() && (perm() === 'admin' || ['SQOT', 'ALL'].includes(String(me().team || C.get('team') || '').toUpperCase()));
  const canEval = () => OFF() && !CEO() && !!role();
  const shipOpen = () => { try { const v = (U.toolCfg ? U.toolCfg() : {}).cmp || 'office'; return v === 'all'; } catch (e) { return false; } };

  /* ---- 바꾸기 ---- */
  function newRound(o) { const r = touch(Object.assign({ id: uid('CR'), ct: now(), by: me().name, y: new Date().getFullYear(), no: 1, title: '', en: '', from: '', to: '', slogan: '', rules: [], items: items0(), guide: guide0() }, o || {})); DB.R[r.id] = r; persist(); return r; }
  function putRound(r) { touch(r); DB.R[r.id] = r; persist(); return r; }
  function delRound(id) { const r = DB.R[id]; if (!r) return; r.del = true; touch(r); evals(id).forEach(e => { e.del = true; touch(e); }); persist(); }
  function newEval(rid, ship, date) { const m = me(), e = touch({ id: uid('CE'), rid, ship, date: date || td(), by: m.name, team: m.team, buid: m.uid, ct: now(), ans: {}, na: {}, note: '', done: null }); DB.E[e.id] = e; persist(); return e; }
  function putEval(e) { touch(e); DB.E[e.id] = e; persist(); return e; }
  function delEval(id) { const e = DB.E[id]; if (!e) return; e.del = true; touch(e); persist(); }

  /* ---- 선박 공개용 결과 (그 배 점수·순위만 · 끝난 회차만) ---- */
  function shipRows(ship) { return rounds().filter(r => status(r) === 'end').map(r => { const rr = roundRes(r), x = rr.rows.find(z => z.ship === ship); if (!x || x.score == null) return null;
      return { rid: r.id, code: code(r), title: r.title, en: r.en, from: r.from, to: r.to, score: x.score, grade: x.grade ? x.grade[1] : '', rank: x.rank, of: rr.nShip, best: !!x.best, n: x.n }; }).filter(Boolean); }

  /* ---- 처음 쓰는 사무실 기기: 2026-1 · 2026-2 회차를 포스터 내용으로 미리 넣어 둠 (모든 기기 같은 번호 · 누가 고치면 그 내용이 이김) ---- */
  const SEED = [{"id":"CR2026-1","y":2026,"no":1,"title":"화재 및 폭발사고 예방","en":"FIRE AND EXPLOSION PREVENTION","from":"2026-09-01","to":"2026-10-31","slogan":"당신의 5 초 확인이 동료의 생명을 지킵니다","rules":[{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"화물 작업 안전절차","k":"k","t":"P/V 밸브 · 알람 작동 확인","en":"Check P/V valve & alarm operation"},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"화물 작업 안전절차","k":"k","t":"화물탱크 밀폐(Closed) 유지","en":"Keep cargo tank closed"},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"점화원 · 인화성 물질","k":"x","t":"휴대전화 · 라이터 갑판 반입 금지","en":"No mobile phones/lighters on deck"},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"점화원 · 인화성 물질","k":"x","t":"화물작업 중 화기작업 금지","en":"No hot work during cargo operations"},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"탱크 클리닝 작업 안전절차","k":"k","t":"START/RESTART ≤ 10% LFL","en":""},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"탱크 클리닝 작업 안전절차","k":"k","t":"STOP 35% LFL","en":""},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"탱크 클리닝 작업 안전절차","k":"k","t":"STEAMING BELOW 1% LFL","en":""},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"탱크 클리닝 작업 안전절차","k":"x","t":"세정수 및 슬롭의 비산/낙하 금지","en":"No splashing/free-fall of washing water or slops"},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"화재예방 일상점검","k":"k","t":"감지기 · 소화설비 정상 유지","en":"Keep detectors & firefighting equipment operational"},{"dep":"선내 및 갑판 · 화물구역 On Board, Deck and Cargo Areas","sec":"화재예방 일상점검","k":"k","t":"비상통로 · 소화설비 장애물 제거","en":"Keep escape routes & firefighting equipment clear"},{"dep":"기관실 Engine Room","sec":"보일러 점화 · 재점화","k":"k","t":"프리퍼지 시간 준수","en":"Observe pre-purge time"},{"dep":"기관실 Engine Room","sec":"보일러 점화 · 재점화","k":"x","t":"원인 확인없는 반복 재점화 금지","en":"No repeated reignition without identifying the cause"},{"dep":"기관실 Engine Room","sec":"연료 누설 · 고온부","k":"k","t":"누유 · 배관 · 방열재 점검","en":"Inspect leakage, piping and insulation damage"},{"dep":"기관실 Engine Room","sec":"연료 누설 · 고온부","k":"x","t":"고온부 주변 인화물 적치 금지","en":"No flammables stored near hot surfaces"},{"dep":"기관실 Engine Room","sec":"전기설비 · 전선","k":"k","t":"작업허가서 + 선장 승인","en":"Work permit + Master's approval"},{"dep":"기관실 Engine Room","sec":"전기설비 · 전선","k":"k","t":"LOTOTO · 무전압 확인","en":"Apply LOTOTO, verify zero voltage"},{"dep":"기관실 Engine Room","sec":"축전지 · 인화성 물질","k":"x","t":"화기 사용 및 스파크 유발 행위 금지","en":"No Naked Flames or Spark-Producing Activities"},{"dep":"기관실 Engine Room","sec":"축전지 · 인화성 물질","k":"x","t":"인화물 기관구역 보관 금지","en":"No flammables stored in machinery space"}]},{"id":"CR2026-2","y":2026,"no":2,"title":"정박 작업 안전 (접 · 이안 · 계류 · 투묘)","en":"BERTHING, MOORING & ANCHORING SAFETY","from":"2026-11-01","to":"2026-12-31","slogan":"한 번 더 확인한 계류줄과 앵커가 배와 동료를 지킵니다","rules":[{"dep":"갑판부 Deck Department","sec":"접 · 이안 계획","k":"k","t":"악천후로 접 · 이안 곤란 판단 시 회사 즉시 보고 · 지연 요청","en":"Report to company & request delay if bad weather makes berthing unsafe"},{"dep":"갑판부 Deck Department","sec":"접 · 이안 계획","k":"x","t":"과속 접근 · 과도한 접근각 금지","en":"No excessive approach speed or angle"},{"dep":"갑판부 Deck Department","sec":"계류 작업 · 스냅백","k":"k","t":"계류줄 추가 · 장력 조정 · 펜더와 본선 간격 순찰","en":"Extra lines, tension control & ship–fender clearance patrol"},{"dep":"갑판부 Deck Department","sec":"계류 작업 · 스냅백","k":"x","t":"스냅백 위험구역 (계류구역 전체) 에 작업자 외 출입 금지","en":"No entry to snap-back zone (entire mooring area) except line handlers"},{"dep":"갑판부 Deck Department","sec":"투묘 · 앵커 점검","k":"k","t":"수심 20 m 초과 시 Walk-back 투묘 · 급제동 금지","en":"Walk back in deep water, no sudden braking"},{"dep":"갑판부 Deck Department","sec":"투묘 · 앵커 점검","k":"k","t":"Kenter shackle 고정핀 · 납마개 · 스터드 확인","en":"Check Kenter pins, lead plugs & studs"},{"dep":"기관부 Engine Department","sec":"입출항 전 기관 시험","k":"k","t":"주기 Ahead/Astern · 바우스러스터 시험","en":"Test M/E ahead/astern & bow thruster"},{"dep":"기관부 Engine Department","sec":"입출항 전 기관 시험","k":"k","t":"기관 준비 완료 선교 보고 · 통신 시험","en":"Report engine readiness & test bridge–E/R comms"},{"dep":"기관부 Engine Department","sec":"조선 중 Standby","k":"k","t":"기관실 Standby 인원 배치 · 발전기 병렬운전","en":"Manned E/R standby, generators in parallel"},{"dep":"기관부 Engine Department","sec":"조선 중 Standby","k":"x","t":"조선 중 연료 전환 · 비필수 정비 작업 금지","en":"No fuel changeover or non-essential work"},{"dep":"기관부 Engine Department","sec":"시동공기 · 블랙아웃 대비","k":"k","t":"시동공기 탱크 충전 · 압축기 자동운전 확인","en":"Keep air receivers charged, compressors on auto"},{"dep":"기관부 Engine Department","sec":"시동공기 · 블랙아웃 대비","k":"k","t":"비상발전기 자동기동 · 블랙아웃 복구 절차 숙지","en":"Emergency generator auto-start & blackout recovery"}]}];
  function seed() { if (!OFF() || !role()) return; let n = 0; SEED.forEach(x => { if (DB.R[x.id]) return; DB.R[x.id] = Object.assign({ ct: 1, u: 1, ed: '', by: '', items: items0(), guide: guide0() }, JSON.parse(JSON.stringify(x))); n++; }); if (n) persist(true); }
  /* v97.5: 2026-1·2회차 평가 (박수길 정리 엑셀 '평가입력' 28건) — 분야별 점수로 넣어 둠 · 모든 사무실 기기 같은 번호 · 고치거나 지우면 그 내용이 이김 */
  const IMP = [{"id":"CX1-01","rid":"CR2026-1","ship":"SUNNY QUEEN","date":"2026-09-14","by":"박수길","cs":{"1":7,"2":7,"3":7,"4":7,"5":10,"6":10,"7":7,"8":4,"9":7,"10":4},"note":""},{"id":"CX1-02","rid":"CR2026-1","ship":"KTS WHITE","date":"2026-10-09","by":"최우석","cs":{"1":4,"2":4,"3":0,"4":0,"5":0,"6":0,"7":0,"8":0,"9":0,"10":0},"note":""},{"id":"CX1-03","rid":"CR2026-1","ship":"KTS BLUE","date":"2026-09-13","by":"조정훈","cs":{"1":7,"2":4,"3":7,"4":4,"5":10,"6":7,"7":7,"8":4,"9":4,"10":7},"note":""},{"id":"CX1-04","rid":"CR2026-1","ship":"KTS GOLD","date":"2026-09-15","by":"김찬년","cs":{"1":4,"2":4,"3":0,"4":0,"5":10,"6":10,"7":4,"8":4,"9":4,"10":4},"note":""},{"id":"CX1-05","rid":"CR2026-1","ship":"KTS GOLD","date":"2026-09-30","by":"최우석","cs":{"1":6,"2":2,"3":10,"4":10,"5":10,"6":10,"7":10,"8":5,"9":6,"10":6},"note":""},{"id":"CX1-06","rid":"CR2026-1","ship":"KTS GOLD","date":"2026-10-13","by":"조정훈","cs":{"1":10,"2":0,"3":4,"4":7,"5":7,"6":7,"7":7,"8":10,"9":7,"10":10},"note":""},{"id":"CX1-07","rid":"CR2026-1","ship":"KTS GREEN","date":"2026-09-16","by":"김찬년","cs":{"1":0,"2":0,"3":0,"4":0,"5":7,"6":10,"7":4,"8":4,"9":4,"10":4},"note":""},{"id":"CX1-08","rid":"CR2026-1","ship":"KTS GREEN","date":"2026-10-01","by":"박재현","cs":{"1":7,"2":4,"3":4,"4":4,"5":10,"6":10,"7":7,"8":4,"9":4,"10":0},"note":""},{"id":"CX1-09","rid":"CR2026-1","ship":"KTS GREEN","date":"2026-10-08","by":"김찬년","cs":{"1":7,"2":7,"3":7,"4":7,"5":10,"6":10,"7":7,"8":7,"9":7,"10":7},"note":""},{"id":"CX1-10","rid":"CR2026-1","ship":"KTS RED","date":"2026-09-22","by":"최우석","cs":{"1":0,"2":0,"3":0,"4":0,"5":0,"6":0,"7":4,"8":4,"9":4,"10":7},"note":""},{"id":"CX1-11","rid":"CR2026-1","ship":"KTS SILVER","date":"2026-10-02","by":"구태욱","cs":{"1":7,"2":4,"3":4,"4":0,"5":10,"6":10,"7":7,"8":4,"9":4,"10":4},"note":""},{"id":"CX1-12","rid":"CR2026-1","ship":"SKY ROYAL","date":"2026-09-22","by":"박재현","cs":{"1":0,"2":0,"3":0,"4":0,"5":0,"6":0,"7":7,"8":4,"9":0,"10":0},"note":""},{"id":"CX1-13","rid":"CR2026-1","ship":"SKY ROYAL","date":"2026-10-16","by":"박재현","cs":{"1":7,"2":4,"3":4,"4":0,"5":7,"6":10,"7":10,"8":0,"9":4,"10":4},"note":""},{"id":"CX1-14","rid":"CR2026-1","ship":"KTS RED","date":"2026-10-19","by":"최우석","cs":{"1":0,"2":0,"3":0,"4":0,"5":10,"6":10,"7":0,"8":0,"9":0,"10":0},"note":""},{"id":"CX1-15","rid":"CR2026-1","ship":"KTS GREEN","date":"2026-10-20","by":"박재현","cs":{"1":7,"2":4,"3":4,"4":4,"5":7,"6":10,"7":7,"8":4,"9":4,"10":4},"note":""},{"id":"CX1-16","rid":"CR2026-1","ship":"KTS WHITE","date":"2026-10-28","by":"최우석","cs":{"1":10,"2":5,"3":0,"4":5,"5":10,"6":10,"7":5,"8":0,"9":0,"10":10},"note":""},{"id":"CX1-17","rid":"CR2026-1","ship":"KTS WHITE","date":"2026-10-28","by":"조정훈","cs":{"1":5,"2":0,"3":0,"4":0,"5":10,"6":10,"7":5,"8":10,"9":10,"10":10},"note":""},{"id":"CX1-18","rid":"CR2026-1","ship":"KTS BLUE","date":"2026-10-30","by":"최우석","cs":{"1":5,"2":10,"3":0,"4":10,"5":10,"6":10,"7":0,"8":0,"9":10,"10":10},"note":""},{"id":"CX1-19","rid":"CR2026-1","ship":"KTS BLUE","date":"2026-10-30","by":"김찬년","cs":{"1":7,"2":4,"3":4,"4":4,"5":10,"6":10,"7":4,"8":4,"9":4,"10":4},"note":""},{"id":"CX2-01","rid":"CR2026-2","ship":"KTS SILVER","date":"2026-11-08","by":"조정훈","cs":{"1":0,"2":0,"3":0,"4":0,"5":10,"6":5,"7":0,"8":0,"9":0,"10":10},"note":""},{"id":"CX2-02","rid":"CR2026-2","ship":"SKY ROYAL","date":"2026-11-10","by":"조정훈","cs":{"1":0,"2":0,"3":5,"4":0,"5":0,"6":0,"7":0,"8":0,"9":5,"10":10},"note":""},{"id":"CX2-03","rid":"CR2026-2","ship":"KTS SILVER","date":"2026-11-10","by":"구태욱","cs":{"1":5,"2":0,"3":10,"4":0,"5":10,"6":5,"7":10,"8":10,"9":10,"10":10},"note":""},{"id":"CX2-04","rid":"CR2026-2","ship":"KTS SILVER","date":"2026-11-10","by":"박수길","cs":{"1":10,"2":0,"3":10,"4":5,"5":10,"6":10,"7":10,"8":10,"9":10,"10":10},"note":""},{"id":"CX2-05","rid":"CR2026-2","ship":"KTS BLUE","date":"2026-11-15","by":"김찬년","cs":{"1":10,"2":5,"3":0,"4":0,"5":10,"6":5,"7":10,"8":0,"9":10,"10":10},"note":""},{"id":"CX2-06","rid":"CR2026-2","ship":"SUNNY QUEEN","date":"2026-11-18","by":"조정훈","cs":{"1":10,"2":0,"3":10,"4":10,"5":10,"6":10,"7":5,"8":10,"9":5,"10":10},"note":""},{"id":"CX2-07","rid":"CR2026-2","ship":"KTS GOLD","date":"2026-11-25","by":"김찬년","cs":{"1":10,"2":5,"3":5,"4":0,"5":10,"6":5,"7":10,"8":10,"9":5,"10":10},"note":""},{"id":"CX2-08","rid":"CR2026-2","ship":"KTS RED","date":"2026-12-02","by":"최우석","cs":{"1":5,"2":0,"3":5,"4":0,"5":10,"6":5,"7":5,"8":10,"9":0,"10":10},"note":""},{"id":"CX2-09","rid":"CR2026-2","ship":"KTS RED","date":"2026-12-02","by":"조정훈","cs":{"1":10,"2":0,"3":5,"4":0,"5":10,"6":10,"7":10,"8":0,"9":5,"10":10},"note":""}];
  function seedImp() { if (!OFF() || !role()) return; let n = 0; IMP.forEach(x => { if (DB.E[x.id]) return; const t = Date.parse(x.date + 'T09:00:00') || 1; DB.E[x.id] = Object.assign({ ct: t, u: 1, ed: '', team: '', buid: '', ans: {}, na: {}, src: 'xlsx', done: { name: x.by, at: t } }, JSON.parse(JSON.stringify(x))); n++; }); if (n) persist(true); }
  try { seed(); seedImp(); } catch (e) { }

  /* ---- 서버 동기화 (도구 'cmp') ---- */
  const A = { tool: 'cmp', pc: () => C.get('pcname') || 'device',
    files(m) { if (!m || m.role === 'ship') return []; const out = [];
      Object.values(DB.R).forEach(r => { if (r.ed !== DEV) return; out.push({ name: `CMPR_${r.id}_${DEV}.json`, ship: '', core: r, obj: { kind: 'SEJUL-CMP', t: 'R', rec: r } }); });
      Object.values(DB.E).forEach(e => { if (e.ed !== DEV) return; out.push({ name: `CMPE_${e.id}_${DEV}.json`, ship: '', core: e, obj: { kind: 'SEJUL-CMP', t: 'E', rec: e } }); });
      if (!(m.user && m.user.perm === 'ceo')) { const open = shipOpen(); VES().forEach(v => { const rows = open ? shipRows(v) : []; out.push({ name: `CMX_${v.replace(/\s+/g, '_')}.json`, ship: v, core: { open, rows }, obj: { kind: 'SEJUL-CMX', ship: v, open, rows, at: new Date().toISOString() } }); }); }
      return out; },
    async apply(o) { if (!o) return 0;
      if (o.kind === 'SEJUL-CMX') { if (role() !== 'ship' || o.ship !== myShip()) return 0; const x = { open: !!o.open, rows: o.rows || [], at: o.at }; if (JSON.stringify(DB.X) === JSON.stringify(x)) return 0; DB.X = x; return 1; }
      if (o.kind !== 'SEJUL-CMP' || !o.rec || !o.rec.id) return 0; const T0 = o.t === 'E' ? DB.E : DB.R, a = T0[o.rec.id], b = o.rec;
      if (a && (a.u || 0) >= (b.u || 0)) return 0; T0[b.id] = Object.assign({}, b, { ed: a && a.ed === DEV && (a.u || 0) > (b.u || 0) ? DEV : b.ed }); return 1; },
    async after(n) { persist(true); },
    track() { return new Map(); } };
  const sync = async () => { const CL = window.SJCLOUD; if (!CL || !CL.sync) return 0; try { return await (CL.syncWait ? CL.syncWait(A) : CL.sync(A)); } catch (e) { return 0; } };
  addEventListener('storage', e => { if (e.key === KEY) { DB = load(); emit(); } });

  /* ---- 포스터 PDF 읽기 (글자가 있는 PDF · 그림만 있으면 빈칸) ---- */
  const loadPdf = () => window.pdfjsLib ? Promise.resolve() : new Promise((res, rej) => { const base = (document.currentScript && document.currentScript.src) || ''; const ld = s => new Promise((ok, no) => { const x = document.createElement('script'); x.src = s; x.onload = ok; x.onerror = () => no(new Error('PDF 모듈을 불러오지 못했습니다')); document.head.appendChild(x); });
    ld(PDFBASE + 'pdf.worker.min.js').then(() => ld(PDFBASE + 'pdf.min.js')).then(res, rej); });
  const PDFBASE = (() => { try { const s = document.currentScript && document.currentScript.src; return s ? new URL('../lib/', s).href : '../lib/'; } catch (e) { return '../lib/'; } })();
  const HAN = /[가-힣]/;

  /* v97.9 포스터 그림 — 회차에 붙은 그림(새 회차: PDF 쪽을 그림으로) · 없으면 앱에 넣어 둔 1·2회차 포스터 */
  const POST0 = { 'CR2026-1': ['poster/CR2026-1-1.jpg', 'poster/CR2026-1-2.jpg'], 'CR2026-2': ['poster/CR2026-2-1.jpg'] };
  const POSTBASE = (() => { try { const s = document.currentScript && document.currentScript.src; return s ? new URL('./', s).href : ''; } catch (e) { return ''; } })();
  const posters = r => !r ? [] : (r.poster && r.poster.length ? r.poster : (POST0[r.id] || []).map(u => POSTBASE + u));
  async function posterImgs(buf, max) { await loadPdf(); const doc = await pdfjsLib.getDocument({ data: buf }).promise, out = [];
    for (let i = 1; i <= Math.min(doc.numPages, max || 2); i++) { const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), sc = 820 / v0.width, v = pg.getViewport({ scale: sc }), cv = document.createElement('canvas'); cv.width = Math.round(v.width); cv.height = Math.round(v.height);
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); await pg.render({ canvasContext: cx, viewport: v }).promise; out.push(cv.toDataURL('image/jpeg', 0.72)); }
    return out; }
  async function parsePoster(buf) { await loadPdf(); const doc = await pdfjsLib.getDocument({ data: buf }).promise, P = [];
    for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i), tc = await pg.getTextContent(); P.push(tc.items.filter(t => t.str && t.str.trim()).map(t => ({ s: t.str.trim(), x: t.transform[4], y: t.transform[5], h: Math.round(t.height || Math.abs(t.transform[3]) || 10), w: t.width || 0 }))); }
    const all = P.flat(), txt = all.map(t => t.s).join('\n'), out = { pages: P.length, chars: txt.length, rules: [] };
    const mNo = /(20\d\d)\s*Safety\s*Campaign\s*No\.?\s*(\d+)/i.exec(txt) || /(20\d\d)\s*[-·.]?\s*(\d+)\s*(?:회차|차)/.exec(txt); if (mNo) { out.y = +mNo[1]; out.no = +mNo[2]; }
    const mP = /(20\d\d)\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})\.?\s*[~∼～-]\s*(20\d\d)\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})/.exec(txt.replace(/\n/g, ' '));
    if (mP) { out.from = `${mP[1]}-${pad(mP[2])}-${pad(mP[3])}`; out.to = `${mP[4]}-${pad(mP[5])}-${pad(mP[6])}`; if (!out.y) out.y = +mP[1]; }
    const skip = s => /SEJUL|Safety\s*Campaign|시행\s*기간|Campaign Period|SAFETY FIRST|^\d+\.\s|^[√✓✔xX×✕✗]\s*$|^[√✓✔]\s|LFL|^\p{Extended_Pictographic}+$/u.test(s) || /\d{4}\.\d{1,2}\.\d{1,2}/.test(s);
    /* 같은 줄(높이 비슷 · 가까운 x)을 이어 붙임 */
    const lines = pg => { const S0 = pg.slice().sort((a, b) => b.y - a.y), rows = []; S0.forEach(t => { const r = rows[rows.length - 1]; if (r && Math.abs(r.y - t.y) <= 2.5) r.L.push(t); else rows.push({ y: t.y, L: [t] }); });
      const out2 = []; rows.forEach(r => { r.L.sort((a, b) => a.x - b.x); let z = null; r.L.forEach(t => { if (z && t.x >= z.x1 - 2 && t.x - z.x1 < Math.max(14, t.h * 1.4)) { z.s += (/^[,.)]/.test(t.s) ? '' : ' ') + t.s; z.x1 = t.x + t.w; z.h = Math.max(z.h, t.h); } else { z = { s: t.s, x: t.x, x1: t.x + t.w, y: t.y, h: t.h }; out2.push(z); } }); }); return out2; };
    const LN = P.map(lines), flat = LN.flat();
    const ko = flat.filter(l => HAN.test(l.s) && !skip(l.s)), hmax = Math.max(0, ...ko.map(l => l.h)), tko = ko.filter(l => l.h === hmax).sort((a, b) => b.y - a.y)[0];
    if (tko) { out.title = tko.s.replace(/^\p{Extended_Pictographic}\s*/u, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim(); const en = flat.filter(l => !HAN.test(l.s) && /[A-Z]{3}/.test(l.s) && l.s === l.s.toUpperCase() && !skip(l.s) && l.h >= hmax * 0.6 && Math.abs(l.y - tko.y) < 60).sort((a, b) => Math.abs(a.y - tko.y) - Math.abs(b.y - tko.y))[0]; if (en) out.en = en.s; }
    const sf = flat.find(l => /SAFETY FIRST/i.test(l.s)); const slog = flat.filter(l => HAN.test(l.s) && /(니다|하자|합시다|지킵니다)[.!]?$/.test(l.s) && (!sf || (l.y <= sf.y + 4 && Math.abs(l.y - sf.y) < 60))).sort((a, b) => (sf ? Math.abs(a.y - sf.y) - Math.abs(b.y - sf.y) : 0))[0]; if (slog) out.slogan = slog.s;
    /* 수칙: √ / x 표시 + 바로 옆 한국어 · 아래 줄 영어 · 부서 = 그 쪽 위쪽 큰 제목 · 묶음 = 같은 칸 위쪽 "1. …" */
    LN.forEach((ls, pi) => { const pgT = P[pi], mid = 300;
      const heads = ls.filter(l => HAN.test(l.s) && !skip(l.s) && l.h >= 14 && !/^\d+\./.test(l.s) && l !== tko && l.s !== (tko && tko.s) && !(slog && l.s === slog.s)).sort((a, b) => Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x);
      const secs = ls.filter(l => /^\d+\.\s/.test(l.s) && HAN.test(l.s));
      const enBelow = (x, y) => { const c = ls.filter(l => !HAN.test(l.s) && l.y < y - 4 && l.y > y - 24 && Math.abs(l.x - x) < 40 && /[a-z]/i.test(l.s)).sort((a, b) => b.y - a.y)[0]; return c ? c.s : ''; };
      const depOf = (x, y) => { const H0 = heads.filter(z => z.y > y), Hc = H0.filter(z => (z.x < mid) === (x < mid)), h = (Hc.length ? Hc : H0).sort((a, b) => a.y - b.y)[0]; return h ? h.s : ''; };
      const secOf = (x, y) => { const s = secs.filter(z => z.y > y && (z.x < mid) === (x < mid)).sort((a, b) => a.y - b.y)[0]; return s ? s.s.replace(/^\d+\.\s*/, '') : ''; };
      const MK = /^[√✓✔xX×✕✗](\s|$)/;
      ls.filter(t => MK.test(t.s)).forEach(t => { const k = /^[√✓✔]/.test(t.s) ? 'k' : 'x'; let s = t.s.replace(/^[√✓✔xX×✕✗]\s*/, '').trim(), en = '';
        /* 아래로 이어지는 줄: 한국어 = 수칙 계속 · 영어 = 번역 (다음 √/x · 번호 제목 · 큰 간격에서 멈춤) */
        const nx = ls.filter(l => l.y < t.y - 2 && l.x >= t.x - 6 && l.x <= t.x + 30).sort((a, b) => b.y - a.y); let py = t.y, ko0 = HAN.test(s);
        for (const l of nx) { if (py - l.y > Math.max(18, l.h * 2.2) || MK.test(l.s) || /^\d+\.\s/.test(l.s) || l.h >= 13) break; const jn = (a0, b0) => a0 ? a0 + (/[-–]$/.test(a0) ? '' : ' ') + b0 : b0; if (HAN.test(l.s) && !en) { s = jn(s, l.s); ko0 = true; } else if (!ko0 && !en && l.h >= t.h - 1) s = jn(s, l.s); else en = jn(en, l.s); py = l.y; }
        if (!s || (!HAN.test(s) && !/LFL|[A-Z]{3}/.test(s))) return;
        const sc = secs.filter(z => z.y > t.y && (z.x < mid) === (t.x < mid)).sort((a, b) => a.y - b.y)[0]; s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')'); const dp0 = depOf(t.x, t.y); out.rules.push({ _d: heads.findIndex(z => z.s === dp0), dep: dp0, sec: secOf(t.x, t.y), k, t: s, en, _p: pi, _y: t.y, _sy: sc ? sc.y : 9999, _c: t.x < mid ? 0 : 1 }); }); });
    out.rules.sort((a, b) => a._p - b._p || a._d - b._d || (Math.abs(b._sy - a._sy) > 8 ? b._sy - a._sy : 0) || a._c - b._c || b._y - a._y).forEach(r => { delete r._p; delete r._y; delete r._sy; delete r._c; delete r._d; });
    /* 같은 페이지 순서: 위→아래 · 왼쪽→오른쪽 묶음 */
    return out; }

  const SJCMP = window.SJCMP = { DEV, CATS, GRADES, items0, guide0, grade, get db() { return DB; }, rounds, evals, code, status, current, locked, evalScore, shipRound, roundRes, yearRes, years, shipRows,
    canAdmin, canEval, OFF, CEO, shipOpen, me, myShip, newRound, putRound, delRound, newEval, putEval, delEval, adapter: A, sync, parsePoster, posters, posterImgs, on: f => L.push(f), reload: () => { DB = load(); emit(); }, persist };
})();
