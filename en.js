/* v102.47: 영어 모드 화면 번역 — 외항선(외국인 사관)용.
   화면에 그려진 한글 문구를 이 사전으로 영어로 바꿈 (보고서 출력물·입력값은 건드리지 않음).
   새 한글 문구가 영어 모드에서 보이면 아래 D(그대로 일치) 또는 RX(숫자·이름이 들어가는 문구)에 추가. */
(function () {
  'use strict';
  const H = /[가-힣]/;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mo = m => MON[(+m - 1 + 12) % 12] || m;

  /* ── 그대로 일치하는 문구 ── */
  const D = {
    /* 2026.12.27 휴대폰 선박별 화면 */
    "보고서 보기": "View report", "점검 완료 · 서명": "Finish \u00b7 sign", "다음": "Next", "부적합 추가": "Add NC", "지적 추가": "Add finding", "지적사항 추가": "Add finding", "영문 보기": "Show English", "영문 접기": "Hide English", "내항": "Domestic", "독촉": "Remind", "등급": "Grade", "매우 미흡": "Very poor", "미흡": "Poor", "보통": "Fair", "우수": "Good", "끝남": "Finished", "끝난 보고서": "Finished reports", "내부심사 대체": "In place of internal audit", "내항선 월별 방선": "Domestic ships \u2014 monthly visits", "외항선 월별": "Ocean-going ships by month", "미결 결함": "Open defects", "미결 부적합": "Open NCs", "미결 사고": "Open accidents", "미결 아차사고": "Open near-misses", "미결 변화관리": "Open MOC items", "미조치 지적": "Open findings", "기한 지난 지적": "Overdue findings", "방선 시작": "Start visit", "새 감독 방선": "New Supt. visit", "새 공무 특별점검": "New special inspection", "새 D.P.A 방선": "New D.P.A visit", "새 내부심사": "New internal audit", "새 캠페인 평가": "New campaign score", "선단 평균": "Fleet average", "아직": "Not yet", "평가함": "Scored", "아직 평가하지 않은 배": "Ships not scored yet", "올해 감독 방선": "Supt. visits this year", "올해 D.P.A 방선": "D.P.A visits this year", "올해 공무 특별점검": "Special inspections this year", "올해 내부심사": "Internal audits this year", "이어서 심사": "Continue audit", "이어서 점검": "Continue", "점수": "Score", "정기 기한 달": "Month due", "캠페인 평가": "Campaign scores", "평가 시작": "Score", "포스터 · 수칙": "Poster \u00b7 rules", "해야 할 방선": "Visits to do", "이 배의 결함 기록이 없습니다": "No defects recorded for this ship", "이 배의 사고 기록이 없습니다": "No accidents recorded for this ship", "이 배의 부적합 기록이 없습니다": "No NCs recorded for this ship", "더 보기": "Show more", 
    /* 2026.12.27 휴대폰 공통 화면 (방선·관리대장) */
    "감독": "Supt.", "D.P 종결": "D.P close-out", "공무 감독": "Technical Supt.", "끝난 보고서가 없습니다": "No completed reports", "내 차례": "My turn", "다른 사람 차례": "Waiting for others", "방선자": "Visitor", "보고 서명": "Review and sign", "보고서 확인": "Report", "보고서를 받는 중입니다. 잠시만 기다려 주세요.": "Receiving the report. Please wait.", "부적합 보고서를 받는 중입니다. 잠시만 기다려 주세요.": "Receiving the NC report. Please wait.", "부적합 등록": "Report NC", "아차사고 등록": "Report near-miss", "사진과 완료일을 적습니다": "Add photos and the completion date", "서명 취소": "Cancel signature", "선원 면담": "Crew interview", "선임감사자": "Lead auditor", "아직 차례가 아닙니다": "Not your turn yet", "안 끝난 것이 없습니다": "Nothing open", "업무 점검": "Work check", "우리 배 차례": "Our ship's turn", "원본 보고서": "Original report", "월별": "By month", "선박별": "By vessel", "점검 결과": "Inspection result", "점검 전": "Not checked yet", "조치": "Action", "조치 뒤": "After action", "조치 전": "No action yet", "조치 내용을 아직 쓰지 않았습니다": "Action not written yet", "조치 사진 · 완료일": "Action photo · completion date", "조치 입력": "Enter action", "조치 결과 보기": "View action result", "조치 남음": "Action open", "지금 진행 중인 것이 없습니다": "Nothing in progress", "지적이 없습니다": "No findings", "진행": "Ongoing", "월간 방선": "Monthly visit", "분기 방선": "Quarterly visit", "외항선 정식 방선": "Ocean-going formal visit", "부적합 · 관찰": "NC · Observation", "이 부적합이 나온 보고서": "Report this NC came from", "교육훈련 기록서": "Training record", "서명 완료": "Signed", "기관장 서명": "C/E sign", "선장 서명을 저장했습니다": "Master's signature saved", "기관장 서명을 저장했습니다": "C/E signature saved", "서명을 취소했습니다": "Signature cancelled", "재발 방지": "Preventive action", "지적 없음": "No findings", "모두 양호": "all good", "종결된 것이 없습니다": "Nothing closed", "작성 중": "Drafting", "개선 사항": "Improvements", "차항 입항 시": "At next port",
    /* 공통 */
    '열기': 'Open', '닫기': 'Close', '확인': 'OK', '취소': 'Cancel', '이동': 'Go', '저장': 'Save', '자동 저장': 'Auto-saved', '이력': 'History',
    '출력': 'Print', '엑셀': 'Excel', '새로 고침': 'Refresh', '서버 오류': 'Server error', '안품': 'SQ', '공무': 'Technical', '해무': 'Marine', '내': 'My', 'EN 접기': 'Collapse EN', '지남': 'overdue', 'Due 지남': 'Overdue', 'ISM·MLC 심사': 'ISM·MLC audit', 'ISPS 심사': 'ISPS audit', '경영검토': 'Management review', '가져와 합치기': 'Import and merge', '● 사진 필수 — 미첨부': '● Photo required — not attached', '↓ 다음 미판정': '↓ Next undecided', '분기': 'Quarterly', '월간': 'Monthly', '정기': 'Periodical', '특별': 'Special',
    '분기 점검': 'Quarterly inspection', '월간 점검': 'Monthly inspection', '점검': 'Inspection', '정기 Periodical': 'Periodical', '특별 Special': 'Special', '특별점검': 'Special inspection',
    '조치 대기 중인 지적이 없습니다.': 'No findings awaiting action.', '현장 확인': 'Verified on site', '🔒 조치완료일을 지우면 사진을 삭제할 수 있습니다': '🔒 Clear the completion date to delete photos',
    '조치완료일을 지우면 사진을 삭제할 수 있습니다': 'Clear the completion date to delete photos', '5. 본선 및 회사 확인': '5. Ship and company sign-off', '조치 사진·완료일 입력': 'Enter action photo · completion date',
    '공무팀 특별 점검 사항': 'Technical Team Special Inspection Items', '방선 일자': 'Visit date', '항구': 'Port', '제목': 'Title', '기한': 'Due date', '조치 완료일': 'Date completed',
    '선박 기기:': 'Ship device:', '(조치 사진·완료일) 입력과': '(action photo · completion date) and', '기관장 확인 서명': 'C/E confirmation signature', '만 할 수 있습니다.': ' only.',
    '숨기기 ▲': 'Hide ▲', '완료 숨기기 ▲': 'Hide completed ▲', '보이기 ▼': 'Show ▼', '완료 보기 ▼': 'Show completed ▼', '점검 진행': 'Inspection', '지적 사항': 'Findings',
    '방선 (외항선)': 'Visit (ocean-going)', '방선 (내항선)': 'Visit (domestic)', 'D.P 확인 대기': 'Awaiting D.P confirmation', 'D.P 서명': 'D.P signature', '선장 서명': 'Master signature',
    '교육': 'Training', '조치 보고됨 · PC 작성 필요': 'Action reported · complete on PC', '회사 절차서': 'Company procedure', '관찰': 'Observation', '부적합': 'Non-conformity', 'Master / 이름': 'Master / Name', 'PDF(스캔 포함)·그림 · 출력하면 사진 별지 뒤에 한 쪽씩 붙습니다 · 파일당 20쪽까지': 'PDF (incl. scans) · images · printed one page each after the photo sheet · up to 20 pages per file',
    '— 기한 내 완료가 어려우면 선장·부서장은 기한 1주일 전까지 「시정조치 계획서」를 D.P에게 제출한다.': '— If it cannot be completed in time, the Master or Head of Dept. submits a Corrective Action Plan to the D.P one week before the due date.',
    '① 보고 · ② 원인·담당자 — 선박 입력': '① Report · ② Cause · P.I.C — entered by ship', '③ 시정조치 결과·D.P 종결 · ④ 유효성 검증': '③ Corrective action result · D.P close-out · ④ Effectiveness verification',
    '결함 원인': 'Cause of Defect', '근본 원인': 'Root Cause', '직접 원인': 'Immediate Cause', '시정조치': 'Corrective Action', '예방조치': 'Preventive Action', '유효성 검증': 'Effectiveness Verification',
    '날짜 선택 ▾': 'Select date ▾', '내부 심사': 'Internal audit', '동종 결함': 'Similar Defects', '무엇이, 어디서, 어떻게': 'What, where, how', '무효 — 재조치 Not effective': 'Not effective — re-action',
    '유효 Effective': 'Effective', '별지 — 사진': 'Attachment — Photos', '별지 — 첨부 문서': 'Attachment — Documents', '보고': 'Report', '부적합 보고서': 'NC report', '📄 부적합 보고서': '📄 NC report',
    '사고 경위 (6하 원칙)': 'Statement of Accident (5W1H)', '사고 연계': 'Accident Related', '사진 넣기': 'Add photo', '사진 없음': 'No photos', '사진은 있어도 되고 없어도 됩니다': 'Photos are optional',
    '서명 없음': 'No signature', '선박 상태': "Ship's Condition", '성명': 'Name', '수리 방법': 'Repair Method', '안전운항 영향': 'Impact on Safe Operation', '외부 심사 (선급·기국)': 'External audit (Class, Flag)',
    '외부 통보': 'External Notification', '원인·담당': 'Cause · P.I.C', '조치 내용': 'Action Taken', '조치·D.P 종결': 'Action · D.P close-out', '종결 뒤 — D.P': 'After close-out — D.P', '지우기': 'Clear',
    '첨부 문서 없음': 'No attachments', '초동 조치': 'Immediate Action Taken', '출력 ▾': 'Print ▾', '🖨 출력 ▾': '🖨 Print ▾', '해사안전감독관': 'Maritime safety inspector',
    '＋ 계획서(NCP)': '＋ Plan (NCP)', '＋ 교육훈련 기록서': '＋ Training record', '📎 PDF·그림 첨부': '📎 Attach PDF · image', '📷 사진은 맨 아래': '📷 Photos at the bottom', '🖼 사진 넣기': '🖼 Add photo',
    '시정조치 완료일 ~ +3개월 자동 · 끝 날짜를 바꾸려면 직접 고치세요': 'Completion date ~ +3 months automatically · edit the end date if needed',
    '앞으로 할 조치 — 예: The procedure will be revised ~': 'Future action — e.g. The procedure will be revised ~', '이미 실시한 조치 — 예: 담당자는 선원들에게 ~ 교육을 실시했습니다': 'Action already taken — e.g. The P.I.C trained the crew on ~',
    '예: GS칼텍스 여수 제2부두 / SK에너지 울산 터미널': 'e.g. GS Caltex Yeosu No.2 berth / SK Energy Ulsan terminal', '예: ISGOTT 12.1.3 / VIQ 5.1.1': 'e.g. ISGOTT 12.1.3 / VIQ 5.1.1',
    '예: KR 심사원 / PSC Inspector': 'e.g. KR auditor / PSC Inspector', '예: SMS-SBM-03P-1 6.13.4': 'e.g. SMS-SBM-03P-1 6.13.4',
    '이 부적합의 시정조치 교육을 「교육훈련 기록서」로 함께 작성합니다': 'Also make an Education & Training Record for this NC', '자동 저장 · 노란 줄 = 지금 차례': 'Auto-saved · yellow row = current turn',
    '출력하면 유효성 검증 뒤에 붙습니다 · 사진이 없으면 별지도 없습니다': 'Printed after effectiveness verification · no sheet if there are no photos', '⏰ 본선 보고 24시간 경과': "⏰ Over 24 h since ship's report", '결함 기기명 (위치)': 'Defective Equipment (Location)', '결함 내용': 'Description of Defect',
    '결함 분류': 'Defect Category', '결함 출처': 'Source of Defect', '선급·기국 보고': 'Report to Class, Flag', '일반': 'General', '일반 결함': 'General defect', '자체 발견': 'Found by ship',
    '자료를 불러오는 중…': 'Loading data…', '조치 기한': 'Due Date', 'D.P 승인 Approved': 'D.P approved', 'D.P 종결확인 Closed': 'D.P close-out', 'Extension (필요 시)': 'Extension (if needed)', '— 지적 조치기한을 넘길 때만': '— only when the due date will be exceeded',
    '기타': 'Others', '기타 사유': 'Other reason', '날짜 지우기': 'Clear date', '날짜 지우기 Clear': 'Clear date', '수리/보급 지연': 'Repair / supply delay', '연장 사유 Reason': 'Reason for extension',
    '연장기한 Extended to': 'Extended to', '운항 일정': 'Voyage schedule', '조치기한 연장': 'Due date extension', 'NC 관리대장': 'NC register', '각 도구 자료를 지금 다시 모음': 'Re-collect data from each tool now', '결함': 'Defects', '사고': 'Accidents',
    '방선': 'Visits', '심사': 'Audit', '기록 보기': 'View history', '불러오는 중…': 'Loading…', '서버 확인 중…': 'Checking server…', '최근 12개월': 'Last 12 months',
    '아직 올린 문서가 없습니다': 'No documents uploaded yet', '선박에서는 번호·제목·요약을 검색합니다. 원본 PDF는 사무실에서 엽니다.': 'Ship devices search number, title and summary. Original PDFs open in the office.', '전체 기간': 'All dates', '이번 달만': 'This month', '올해': 'This year', '전체': 'All', '미결': 'Open', '종결': 'Closed', '완료': 'Completed', '진행 중': 'In progress',
    '대기': 'Pending', '서명': 'Sign', '서명하기': 'Sign', '서명 전': 'Not signed', '미서명': 'Not signed', '건': '', '상태': 'Status', '종결일': 'Closed Date',
    '도움말': 'Help', '메뉴': 'Menu', '뒤로': 'Back', '이전 해': 'Previous year', '다음 해': 'Next year', '촬영': 'Camera', '앨범': 'Album', '사진': 'Photo',
    '목록': 'List', '‹ 목록': '‹ List', '삭제': 'Delete', '수정': 'Edit', '추가': 'Add', '보기': 'View', '한국어': '한국어', '없음': 'None', '해당없음': 'N/A',
    '해당 보고서 페이지로 이동하시겠습니까?': 'Go to the report page?', '조건에 맞는 항목이 없습니다.': 'No matching items.', '전체 보기 ›': 'View all ›',
    '누가 언제 무엇을 고쳤는지': 'Who changed what and when', '서버에서 다시 받기': 'Download again from server',
    '눌러서 정렬 (▲ 오름 → ▼ 내림 → 처음 순서)': 'Click to sort (▲ ascending → ▼ descending → original)',
    '엑셀로 저장': 'Save as Excel', '출력·PDF': 'Print · PDF', '보기 · 출력': 'View · Print', '보고서 보기 · 출력': 'View · print report', '보고서 열기': 'Open report',
    '보고서 보기 · PDF 저장': 'View report · Save PDF', '파일로 내보내기': 'Export to file', '출력·보관': 'Print · Archive', '🖨 인쇄 · PDF 저장': '🖨 Print · Save PDF', '‹ 돌아가기': '‹ Back',
    /* 방선 보고서 */
    '방선 보고서': 'Visit report', '감독 방선': 'Supt. visit', '공무 특별점검': 'Technical special inspection', 'D.P.A 방선': 'D.P.A visit', 'D.P.A 연간 방선': 'D.P.A annual visit',
    '내부심사': 'Internal audit', '선박 내부심사': 'Shipboard internal audit', '내 할 일': 'My tasks', '조치 사진·조치완료일 입력': 'Enter action photo · completion date',
    '🔒 선박 기기: 보기 · 선장·기관장 서명 · 시정조치 결과 입력': '🔒 Ship device: view · Master / C/E signature · corrective action result',
    '🔒 선박 기기: 보기 · 기관장 확인 서명 · 시정조치 결과 입력': '🔒 Ship device: view · C/E confirmation · corrective action result',
    '방선 없음': 'No visit', '이번 달': 'This month', '외항 6개월 점검': 'Ocean-going 6-monthly inspection', '외항 6개월': 'Ocean-going 6-monthly',
    '진행 중인 방선이 없습니다.': 'No visits in progress.', '완료된 방선이 없습니다.': 'No completed visits.', '왼쪽에서 보고서를 고르세요.': 'Select a report on the left.',
    '진행 중인 특별점검이 없습니다.': 'No special inspections in progress.', '완료된 특별점검이 없습니다.': 'No completed special inspections.', '왼쪽에서 특별점검을 고르세요.': 'Select a special inspection on the left.',
    '진행 중인 내부심사가 없습니다.': 'No internal audits in progress.', '완료된 내부심사가 없습니다.': 'No completed internal audits.', '왼쪽에서 내부심사를 고르세요.': 'Select an internal audit on the left.',
    '우리 선박 내부심사입니다 — 눌러서 결과를 보고, 선임감사자 서명이 끝나면 선장 서명을 해 주세요.': 'Internal audit of our ship — open it to see the results; the Master signs after the lead auditor has signed.',
    '팀별 점검': 'Inspection by team', '팀별 진행': 'Progress by team', '확인 서명': 'Sign-off', '지적사항': 'Findings', '지적': 'Findings', '지적 조치': 'Finding actions',
    '지적 목록 열기': 'Open findings list', '확인·출력': 'Sign · Print', '조치 대기': 'Awaiting action', '조치 완료': 'Action completed', '구분 미정': 'Type not set',
    '시정조치 결과': 'Corrective action result', '조치 후 입력 · Result': 'Enter after action · Result', '조치 완료 사진': 'Photo after action', '조치완료일 Done': 'Completion date',
    '확인일 Verified': 'Verified date', '— 감독이 확인하면 입력': '— entered when the supt. verifies', '— 조치 완료 후 감독이 확인': '— verified by supt. after action',
    '아직 조치 완료된 지적이 없습니다.': 'No findings actioned yet.', '4. 지적사항 (공통)': '4. Findings (all parts)', '5. 지적사항 및 시정조치': '5. Findings and corrective actions',
    '6. 본선 및 회사 확인': '6. Ship and company sign-off', '보고서 정보': 'Report information', '직전 방선 Marine': 'Last visit Marine', '직전 방선 Technical': 'Last visit Technical',
    '(안품)': '(SQ)', '(공무)': '(Technical)', '(해무)': '(Marine)', '파트별 점검 현황': 'Inspection status by part', '본선 확인 서명': 'Ship sign-off', '회사 확인 서명': 'Company sign-off',
    '선장': 'Master', '기관장': 'C/E', '기관장 (안전관리자)': 'C/E (Safety Officer)', 'D.P.A (검토)': 'D.P.A (Review)', '서명 전 (회사)': 'Not signed (Company)', '선장 —': 'Master —', '기관장 —': 'C/E —',
    'SIRE PIQ: 안품 = Marine, 공무 = Technical · 정식 방선은 6개월(±1개월), 7개월 초과 금지 · Marine·Technical 각각 14개월 초과 금지': 'SIRE PIQ: SQ = Marine, Technical = Technical · regular visit every 6 months (±1), never over 7 months · Marine and Technical each never over 14 months',
    'NC 관리대장 번호 (내항선은 부적합 보고서 없이 이 지적에서 조치·확인)': 'NC register number',
    /* 관리대장 */
    '관리대장': 'Registers', '부적합 관리대장': 'NC register', '결함 관리대장': 'Defect register', '사고 관리대장': 'Accident register',
    '📌 NC 관리대장:': '📌 NC register:', '🛠 결함 관리대장:': '🛠 Defect register:', '🚨 사고 관리대장:': '🚨 Accident register:',
    '모든 차례': 'All', '🏢 사무실 차례': '🏢 Office turn', '🚢 본선 차례': '🚢 Ship turn', '사무실 차례': 'Office turn', '본선 차례': 'Ship turn',
    '＋ NC 작성': '＋ Write NC', '＋ NC 간단 등록': '＋ Quick NC', '＋ NCP 등록': '＋ Add NCP', '＋ 결함 보고서 작성': '＋ Write defect report', '＋ 결함 간단 등록': '＋ Quick defect',
    '＋ 사고 보고서 작성': '＋ Write accident report', '＋ 사고 간단 등록': '＋ Quick accident', 'NC 등록': 'Register NC', '사고 등록': 'Register accident', '결함 등록': 'Register defect',
    '기한 초과': 'Overdue', '부서/선박': 'Dept. / Vessel', '발견일': 'Found Date', '발견 경위': 'Source', '발견 경위 상세': 'Source details', '부적합 내용': 'Non-conformity',
    '시정조치 기한': 'Due Date', '시정조치 완료일': 'Completion Date', '시정조치 중': 'Corrective action in progress', '🚢 시정조치 중': '🚢 Corrective action in progress', 'NC 번호': 'NC No.',
    '터미널': 'Terminal', '선명': 'Vessel Name', '발생 일시': 'Date, Time', '사고 유형': 'Type of Accident', '발생 장소': 'Place', '사고 경위': 'Statement of Accident',
    '조사관': 'Investigator', '결함 연계': 'Defect Related', '인명 사상': 'Injury, fatality', '① 본선 보고': "① Ship's report", '🚢 ① 본선 보고': "🚢 ① Ship's report",
    '번호·선박·내용 검색': 'Search number · vessel · content',
    '선박·발견 경위·출처·내용·사진만 먼저 등록하고, 원인·조치 등은 나중에 서식에서 씁니다': 'Register vessel, source, content and photos first; causes and actions are written later in the form',
    '기한 내 완료가 어려운 NC에 시정조치 계획서(기한 연장)를 붙입니다': 'Attach a corrective action plan (extension) to an NC that cannot be completed in time',
    '특별 관리 · 중요설비 · 24시간 경과 (미결)': 'Special attention · critical equipment · over 24 h (open)', '인명 사상 · 24시간 경과 (미결)': 'Injury · over 24 h (open)',
    /* 안전 캠페인 */
    '안전 캠페인': 'Safety campaign', '📣 캠페인 결과가 아직 공개되지 않았습니다.': '📣 Campaign results are not published yet.',
    '회차가 끝나고 사무실이 공개하면 우리 배 점수와 순위가 여기에 나옵니다.': "When the round ends and the office publishes it, our ship's score and rank will appear here.",
    /* 절차·간행물 */
    '절차·간행물': 'Procedures', '📚 절차·간행물': '📚 Procedures', '내항선 절차서': 'Domestic procedures', '📗 외항선 절차서': '📗 Ocean-going procedures', '외항선 절차서': 'Ocean-going procedures',
    '공통': 'Common', '📙 간행물': '📙 Publications', '간행물': 'Publications', '모든 칸에서': 'In all sections', '모든 칸': 'All sections',
    '내항선 절차서에 올린 문서가 없습니다.': 'No documents uploaded to domestic procedures.', '📘 내항선 절차서에 올린 문서가 없습니다.': '📘 No documents uploaded to domestic procedures.',
    '외항선 절차서에 올린 문서가 없습니다.': 'No documents uploaded to ocean-going procedures.', '문서를 올리면 여기에 조항이 보입니다.': 'Sections appear here once documents are uploaded.',
    '🔍 번호·제목·내용 검색 (예: 밀폐구역, 6.35, enclosed, 5.2.4)': '🔍 Search number · title · content (e.g. enclosed, 6.35, 5.2.4)',
    '번호·제목·내용 검색 (예: 밀폐구역, 6.35, enclosed, 5.2.4)': 'Search number · title · content (e.g. enclosed, 6.35, 5.2.4)'
  };
  /* 역할·팀 이름 (' · '로 나뉜 조각에도 씀) */
  const F = {
    'Marine 감독': 'Marine Supt.', 'Technical 감독': 'Technical Supt.', '안품 감독': 'SQ Supt.', '공무 감독': 'Technical Supt.', '해무 감독': 'Marine Supt.', '감독': 'Supt.',
    '선장': 'Master', '기관장': 'C/E', '책임 부서장': 'Head of Dept.', '조치 완료자': 'Completed by', '안전품질팀장': 'SQ Team Leader', '공무팀장': 'Technical Team Leader',
    '안품': 'SQ', '공무': 'Technical', '해무': 'Marine', '선임감사자': 'Lead auditor', '감사자': 'Auditor', '없음': 'none', '이번 달': 'this month',
    '방선': 'Visit', '특별점검': 'Special inspection', '외항선': 'Ocean-going', '내항선': 'Domestic', '사내용': 'internal', '건': ''
  };
  const tF = s => { s = s.trim(); if (D[s] != null) return D[s]; if (F[s] != null) return F[s]; return null; };
  const segs = (s, sep) => { const p = s.split(sep); if (p.length < 2) return null; const o = []; for (const x of p) { if (!H.test(x)) { o.push(x); continue; } const v = tF(x) ?? rx(x.trim()); if (v == null) return null; o.push(x.replace(x.trim(), v)); } return o.join(sep); };
  const roles = s => segs(s, ' · ') ?? tF(s) ?? rx(s.trim()) ?? s;

  /* ── 숫자·이름이 들어가는 문구 ── */
  const GRD = { '매우 미흡': 'Very poor', '미흡': 'Poor', '보통': 'Fair', '우수': 'Good', '매우 우수': 'Very good' };
  const RX = [
    [/^전체 (\d+)$/, (...m) => `All ${m[1]}`],
    [/^다음 미판정 (\d+)$/, (...m) => `Next unchecked ${m[1]}`], [/^미판정 (\d+)$/, (...m) => `Unchecked ${m[1]}`],
    [/^내항 (\d+)월$/, (...m) => `Domestic ${mo(m[1])}`], [/^외항 6개월$/, () => 'Ocean 6-mth'], [/^다음 방선 기한$/, () => 'Next visit due'],
    [/^미결 (\d+) · 종결 (\d+)$/, (...m) => `${m[1]} open · ${m[2]} closed`], [/^종결 (\d+)$/, (...m) => `${m[1]} closed`], [/^(\d+)월 내항선 방선$/, (...m) => `${mo(m[1])} domestic visits`], [/^(\d+)월 방선 보고서가 없습니다$/, (...m) => `No ${mo(m[1])} visit report`], [/^(\d+\/\d+)척$/, (...m) => m[1]], [/^평가 (\d+\/\d+)척$/, (...m) => `${m[1]} ships scored`], [/^([\d.]+)점$/, (...m) => m[1]], [/^([\d.]+)점 (매우 미흡|미흡|보통|우수|매우 우수)$/, (...m) => `${m[1]} ${GRD[m[2]]}`], [/^(\d{4}-\d+)회차$/, (...m) => `Round ${m[1]}`], [/^시행 중 · (D-\d+)$/, (...m) => `Running · ${m[1]}`],
    [/^(\d\d\.\d\d)까지$/, (...m) => `By ${m[1]}`], [/^(\d\d\.\d\d) 종결$/, (...m) => `Closed ${m[1]}`], [/^고침 (.+)$/, (...m) => `Closed ${m[1]}`], [/^기한 지남 (\d\d\.\d\d)$/, (...m) => `Overdue ${m[1]}`], [/^미조치 (\d+)건$/, (...m) => `${m[1]} open`], [/^기한 지난 지적 (\d+)건$/, (...m) => `${m[1]} overdue`], [/^지적 (\d+)건 모두 고침$/, (...m) => `${m[1]} findings, all closed`], [/^(\d+)건 중 (\d+)건 (?:고침|끝남)$/, (...m) => `${m[2]} of ${m[1]} closed`], [/^(\d+)일 지남$/, (...m) => `${m[1]}d late`], [/^(\d+)일 남음$/, (...m) => `${m[1]}d left`], [/^(\d{4})년 감독 방선$/, (...m) => `${m[1]} Supt. visits`], [/^(\d{4})년 공무 특별점검$/, (...m) => `${m[1]} special inspections`], [/^(\d{4})년 D\.P\.A 방선$/, (...m) => `${m[1]} D.P.A visits`], [/^발견 (\d.+)$/, (...m) => `Found ${m[1]}`], [/^완료 (\d{4}\..+)$/, (...m) => `Completed ${m[1]}`], [/^적합 (\d+)$/, (...m) => `OK ${m[1]}`], [/^부적합 (\d+)$/, (...m) => `NC ${m[1]}`], [/^해당없음 (\d+)$/, (...m) => `N/A ${m[1]}`], [/^(\d+)명$/, (...m) => `${m[1]} persons`], [/^점검 (\d+)\/(\d+)$/, (...m) => `Checked ${m[1]}/${m[2]}`], [/^지적 (\d+)$/, (...m) => `Findings ${m[1]}`], [/^지적 (\d+)건$/, (...m) => `${m[1]} findings`], [/^조치 입력 (\d+)건$/, (...m) => `Enter action (${m[1]})`], [/^안품 차례$/, (...m) => `SQ turn`], [/^공무 차례$/, (...m) => `Technical turn`], [/^해무 차례$/, (...m) => `Marine turn`], [/^공무 감독 차례$/, (...m) => `Technical Supt. turn`], [/^선장 차례$/, (...m) => `Master's turn`], [/^기관장 차례$/, (...m) => `C/E's turn`], [/^방선자 차례$/, (...m) => `Visitor's turn`], [/^선임감사자 차례$/, (...m) => `Lead auditor's turn`], [/^(D\.P\.A|C\.E\.O) 차례$/, (...m) => `${m[1]} turn`], [/^(ISM·MLC|ISPS) 내부심사$/, (...m) => `${m[1]} internal audit`], [/^D\.P\.A 위임 방선 \((.*)\)$/, (...m) => `D.P.A visit by proxy (${m[1]})`], [/^감독 방선 (\d[\d.]+)$/, (...m) => `Supt. visit ${m[1]}`], [/^D\.P\.A 방선 (\d[\d.]+)$/, (...m) => `D.P.A visit ${m[1]}`], [/^내부심사 (\d[\d.]+)$/, (...m) => `Internal audit ${m[1]}`], [/^구역 순회 (\d+)곳$/, (...m) => `${m[1]} areas`], [/^보통·불량 (\d+)곳$/, (...m) => `${m[1]} fair or poor`], [/^미판정 (\d+)곳$/, (...m) => `${m[1]} not rated`], [/^(선장|기관장) 서명을 취소할까요\?$/, (...m) => `Cancel this signature?`], [/^지적 · 모두 (\d+)장$/, (...m) => `Finding · ${m[1]} photos`], [/^서명 (\d+)개 남음$/, (...m) => `${m[1]} signatures left`],
    [/^(\d+)건$/, (m, n) => n], [/^(\d+)회$/, (m, n) => n], [/^(\d+)줄$/, (m, n) => n],
    [/^조치기한 (.+)$/, (m, d) => 'Due ' + d], [/^기한 (.+)$/, (m, d) => 'Due ' + d], [/^지적 No\.(\d+)$/, (m, n) => 'Finding No.' + n],
    [/^지적 조치 (\d+)\/(\d+)$/, (m, a, b) => `Findings ${a}/${b}`], [/^확인 서명 (\d+)\/(\d+)$/, (m, a, b) => `Sign-off ${a}/${b}`],
    [/^조치 (\d+)\/(\d+)$/, (m, a, b) => `Actions ${a}/${b}`], [/^서명 (\d+)\/(\d+)$/, (m, a, b) => `Signed ${a}/${b}`], [/^외 (\d+)$/, (m, n) => '+' + n],
    [/^([STM]) (안품|공무|해무) (\d+\/\d+)$/, (m, k, t, v) => `${k} ${F[t]} ${v}`],
    [/^남은 서명: (.+)$/, (m, r) => 'Pending signatures: ' + roles(r)], [/^아직 서명하지 않은 사람: (.+)$/, (m, r) => 'Not yet signed: ' + roles(r)],
    [/^남은 서명 (\d+) · 다음 (.+)$/, (m, n, r) => `${n} signatures left · next: ${roles(r)}`],
    [/^감독 파트 서명이 모두 끝나야 선장·기관장이 서명합니다 — 남은 서명: (.+)$/, (m, r) => 'The Master and C/E sign after all supt. parts are signed — pending: ' + roles(r)],
    [/^감독 점검\(Marine·Technical 2개 파트\)이 모두 끝난 뒤 서명합니다 — 남은 파트: (.+)$/, (m, r) => 'Sign after both supt. parts (Marine · Technical) are done — remaining: ' + r],
    [/^(\d{4})년 방선 현황$/, (m, y) => `${y} visit status`], [/^(\d{4})년 특별점검 현황$/, (m, y) => `${y} special inspection status`], [/^(\d{4})년 내부심사 현황$/, (m, y) => `${y} internal audit status`],
    [/^완료 · (\d+)월$/, (m, n) => 'Completed · ' + mo(n)], [/^완료 · (\d{4})년$/, (m, y) => 'Completed · ' + y],
    [/^(\d+)월 완료 보기$/, (m, n) => 'View completed · ' + mo(n)], [/^(\d+)월 · (.+)$/, (m, n, r) => mo(n) + ' · ' + roles(r)],
    [/^(\d+)건 · (.+) 기준 · (.+) 자료만$/, (m, n, t, s) => `${n} items · as of ${t} · ${s} only`], [/^(\d+)건 · (.+) 기준$/, (m, n, t) => `${n} items · as of ${t}`],
    [/^(.+) · 우리 배 결과$/, (m, s) => s + ' · our results'], [/^(.+) (\d+\.\d+) · 지적 조치 (\d+)건$/, (m, s, d, n) => `${s} ${d} · ${n} findings to action`],
    [/^Open visit finding (\d+)건$/, (m, n) => 'Open visit findings: ' + n], [/^(.*)D\.P\.A (\d+)건$/, (m, a, n) => `${a}D.P.A ${n}`],
    [/^NC 시정조치 중 — (.+)$/, (m, s) => 'NC corrective action in progress — ' + s],
    [/^감독 방선 · (\S+) 외항선 · (.+)$/, (m, f, s) => `Supt. visit · ${f} Ocean-going · ${s}`], [/^감독 방선 · (\S+) 내항선 · (.+)$/, (m, f, s) => `Supt. visit · ${f} Domestic · ${s}`],
    [/^공무 특별점검 · 사내용 · (.+)$/, (m, s) => 'Technical special inspection · internal · ' + s],
    [/^D\.P\.A 방선 · (.+)$/, (m, s) => 'D.P.A visit · ' + s],
    [/^선박 내부심사 ISM·MLC \(SYS-03P\) · ISPS \(SSP\) · (.+)$/, (m, s) => 'Shipboard internal audit ISM·MLC (SYS-03P) · ISPS (SSP) · ' + s],
    [/^🌐 외항선 6개월 (\S+) · (.+)$/, (m, f, p) => `🌐 Ocean-going 6-monthly ${f} · ${p}`], [/^월간 Monthly · (.+)$/, (m, p) => 'Monthly · ' + p],
    [/^(.+) \(전체 \(DPA·관리자\)\)$/, (m, a) => a + ' (All (DPA · Admin))'],
    [/^변경 이력 (\d+)줄 — 눌러서 보기$/, (m, n) => `Change history (${n}) — click to view`], [/^자료를 모으는 중… \((.+)\)$/, (m, s) => `Collecting data… (${tF(s) || s})`],
    [/^NC 번호는 방선 지적을 저장하면 선박마다 자동으로 매겨지고 보고서에 기입됩니다 \(예: (.+?)\)\. 내항선 방선 지적은 부적합 보고서 없이 방선 보고서의 그 지적에서 조치·현장 확인합니다\.$/,
      (m, e) => `NC numbers are given automatically per vessel when a visit finding is saved and are written on the report (e.g. ${e}).`],
    [/^결함 관리대장 \(절차서 GEN-P-01 2\.8 · 2026\.12 결함 보고서 서식\) — .*예: (.+?)\)\.$/, (m, e) => `Defect register (procedure GEN-P-01 2.8 · 2026.12 Defect Report form) — ocean-going vessels only · Ship's report → company review → result of action → closure → effectiveness verification. Numbers are automatic per vessel (e.g. ${e}).`],
    [/^사고 관리대장 \(절차서 GEN-P-01 2\.9 · 2026\.12 사고 보고서 서식\) — .*예: (.+?)\)\.$/, (m, e) => `Accident register (procedure GEN-P-01 2.9 · 2026.12 Accident Report form) — Ship's report (phone within 2 h, report within 24 h) → company review · investigator → cause analysis · action → closure (SQ Team Leader · D.P) → effectiveness verification. Numbers are automatic per vessel (e.g. ${e}).`],
    [/^(\d+)개$/, (m, n) => n], [/^(\d+)월$/, (m, n) => mo(n)], [/^(\d{4})년$/, (m, y) => y], [/^(\d+)척$/, (m, n) => n], [/^(.+) 방선 보고서 보기$/, (m, v) => `View ${v} visit report`],
    [/^(\d{4}-\d{2}) (결함|방선 지적|부적합|사고) (\d+)건$/, (m, d, k, n) => `${d} ${{ '결함': 'Defects', '방선 지적': 'Visit findings', '부적합': 'NC', '사고': 'Accidents' }[k]} ${n}`], [/^▲ (\d+) 전기 대비$/, (m, n) => `▲ ${n} vs prev.`], [/^(.+) \((안품|공무|해무)\)$/, (m, a, t) => `${a} (${F[t]})`],
    [/^[가-힣 ]+ (Monthly|Quarterly|Periodical|Special) · (.+)$/, (m, e, r) => e + ' · ' + r], [/^[가-힣 ]+ (Monthly|Quarterly|Periodical|Special)$/, (m, e) => e],
    [/^(.+) 서명 · (.+)$/, (m, n, r) => `${n} signed · ${r}`], [/^(.+?) ✓ (.+)$/, (m, r, n) => `${roles(r)} ✓ ${n}`], [/^선임감사자 (.+)$/, (m, n) => 'Lead auditor ' + n],
    [/^조치 완료 (\d.+)$/, (m, d) => 'Action completed ' + d], [/^(.+) (\d+\.\d+) · 특별점검 조치 (\d+)건$/, (m, s, d, n) => `${s} ${d} · ${n} special inspection actions`],
    [/^지적 (\d+)$/, (m, n) => 'Findings ' + n], [/^점검 (\d+)\/(\d+)$/, (m, a, b) => `Checked ${a}/${b}`], [/^부적합 (\d+)$/, (m, n) => 'NC ' + n], [/^관찰 (\d+)$/, (m, n) => 'Obs. ' + n],
    [/^(안품|공무|해무) 감독 (.+)$/, (m, t, n) => `${F[t]} Supt. ${n}`], [/^✍(\d+) · 남음 (\d+)$/, (m, a, b) => `✍${a} · ${b} left`],
    [/^공무팀 특별 점검 · 사내용 · (.+)$/, (m, p) => 'Technical team special inspection · internal · ' + p], [/^부적합\(NC\) · (.+)$/, (m, v) => 'Non-conformity (NC) · ' + v], [/^에 있습니다 \(전 (\d+)장 · 후 (\d+)장\)$/, (m, a, b) => `(before ${a} · after ${b})`], [/^세줄선박관리㈜ · (.+) 출력 · (\d+)건$/, (m, d, n) => `SEJUL Ship Management · printed ${d} · ${n} items`], [/^(\S+) 진행$/, (m, d) => d + ' in progress'], [/^(\S+) 완료$/, (m, d) => d + ' completed']
  ];
  function rx(s) { for (const [re, f] of RX) { const m = s.match(re); if (m) { const v = f(...m); if (v != null && v !== s) return v; } } return null; }

  /* 방선 보고서 점검 항목 이름 (각 항목의 영문 이름 사용) */
  let IT = null;
  function items() {
    if (IT) return IT; IT = {};
    try { const add = L => (L || []).forEach(p => { if (p.ko && p.en) IT[p.ko] = p.en; (p.items || []).forEach(it => { if (!it.te) return; const e = it.te; [it.t, it.sh].forEach(k => { if (k) { IT[k] = e; IT[it.no + ' ' + k] = it.no + ' ' + e; IT[k.replace('[현장] ', '')] = e; IT[it.no + ' ' + k.replace('[현장] ', '')] = it.no + ' ' + e; } }); }); });
      /* eslint-disable no-undef */ if (typeof PARTS !== 'undefined') add(PARTS); if (typeof PARTSF !== 'undefined') add(PARTSF); /* eslint-enable */ } catch (e) { }
    if (!Object.keys(IT).length) IT = null; return IT || {};
  }

  const miss = window.__sjMiss = new Set();
  function tr(s) {
    const k = s.trim(); if (!k || !H.test(k)) return null;
    let v = D[k] ?? rx(k) ?? items()[k] ?? segs(k, ' · ') ?? segs(k, ' — ') ?? (k.includes('\n') ? segs(k, '\n') : null);
    if (v == null) { const m = k.match(/^([^\uAC00-\uD7A3A-Za-z0-9(]+\s*)(.+)$/); if (m) { const r = D[m[2]] ?? F[m[2]] ?? rx(m[2]) ?? items()[m[2]]; if (r != null) v = m[1] + r; } }   /* 📋 방선 보고서 처럼 그림 문자로 시작 */
    if (v == null && k.includes(' · ')) { let hit = 0; const o = k.split(' · ').map(x => { if (!H.test(x)) return x; const r = D[x] ?? F[x] ?? rx(x); if (r == null) return x; hit++; return r; }); if (hit) v = o.join(' · '); }   /* 2026.12.27 가운뎃점으로 이은 문구는 조각마다 */
    if (v == null || v === k) { miss.add(k); return null; }
    return s.replace(k, v);
  }
  const HARD = 'script,style,[contenteditable],[data-notr],#print .pv,.pv', SKIP = HARD + ',textarea';
  const ATTR = ['title', 'placeholder', 'aria-label'];
  /* 한글·영문 두 줄로 쓰던 곳: 번역 뒤 같은 말이 두 번 나오면 뒤의 것을 숨김 (예: Master / Master) */
  const nrm = x => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
  function dup(e) { if (!e || e.nodeType !== 1 || e.children.length || e.hasAttribute('data-sjdup')) return; const t = nrm(e.textContent); if (!t || t.length > 40) return;
    let p = e.previousSibling; while (p && p.nodeType === 3 && !p.nodeValue.trim()) p = p.previousSibling; if (!p) return;
    if (nrm(p.textContent) === t) { e.setAttribute('data-sjdup', ''); e.style.display = 'none'; } }
  function el(e) {
    if (e.nodeType !== 1 || e.closest(HARD)) return;
    dup(e);
    for (const a of ATTR) { const v = e.getAttribute(a); if (v && H.test(v)) { const t = tr(v); if (t != null) e.setAttribute(a, t); } }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { txt(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (root.closest(HARD)) return; el(root); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 && n.matches(HARD) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) txt(n); else el(n); }
  }
  /* 서식처럼 「한글 <i>English</i>」로 짝지어 쓴 곳은 그 영문을 그대로 쓰고 아래 영문 줄은 숨김 (회사 서식 영문 용어 그대로) */
  const PAIR = { I: 1, SMALL: 1, EM: 1 };
  function pairEn(n) { let x = n.nextSibling; while (x && ((x.nodeType === 3 && !x.nodeValue.trim()) || (x.nodeType === 1 && x.tagName === 'BR'))) x = x.nextSibling;
    if (!x && n.parentElement && n.parentElement.childNodes.length === 1 && PAIR[n.parentElement.tagName] == null) { x = n.parentElement.nextSibling; while (x && ((x.nodeType === 3 && !x.nodeValue.trim()) || (x.nodeType === 1 && x.tagName === 'BR'))) x = x.nextSibling; }
    if (!x || x.nodeType !== 1 || !PAIR[x.tagName] || x.children.length || x.hasAttribute('data-sjdup')) return null;
    const e = x.textContent.replace(/\s+/g, ' ').trim(); if (!e || e.length > 70 || H.test(e) || !/[A-Za-z]{2}/.test(e)) return null; return [x, e]; }
  function txt(n) { const v = n.nodeValue; if (!v || !H.test(v)) return; const p = n.parentElement; if (p && p.closest(SKIP)) return;
    { const k = v.trim(), pe = pairEn(n); if (pe && D[k] == null) { n.nodeValue = v.replace(k, pe[1]); pe[0].setAttribute('data-sjdup', ''); pe[0].style.display = 'none'; return; } }
    const t = tr(v); if (t != null && t !== v) { n.nodeValue = t; dup(n.nextElementSibling || (n.nextSibling && n.nextSibling.nextElementSibling)); if (p) { dup(p); dup(p.nextElementSibling); } } }
  let busy = false;
  const mo2 = new MutationObserver(ms => { if (busy) return; busy = true; try { for (const m of ms) { if (m.type === 'characterData') txt(m.target); else if (m.type === 'attributes') el(m.target); else m.addedNodes.forEach(walk); } } finally { busy = false; } });
  function start() { document.documentElement.classList.add('sj-en'); walk(document.body); mo2.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  /* 앱 확인 창 등 문구를 코드에서 바로 바꿀 때 */
  window.SJ_EN = { tr: s => (tr(String(s)) ?? s), D, RX, miss };
})();
