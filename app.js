window.onerror = function(msg) {
  const box = document.getElementById('global-error');
  if (box) { box.classList.remove('hidden'); box.textContent = 'App Notice: ' + msg; }
};

const CHAPTER_MAP = {
  "Strength of Materials (SOM)": ["Simple Stresses & Strains", "SFD & BMD", "Bending & Shear Stresses", "Torsion of Shafts", "Deflection of Beams", "Columns & Struts", "Principal Stresses"],
  "Reinforced Cement Concrete (RCC - IS 456)": ["Limit State Method & IS 456", "Design of Beams (Singly/Doubly)", "Shear, Bond & Development Length", "Design of Slabs (One-way/Two-way)", "Design of Columns & Footings", "Pre-stressed Concrete"],
  "Soil Mechanics & Foundation Engg": ["Index Properties & Classification", "Permeability & Seepage", "Compaction & Consolidation", "Shear Strength of Soil", "Earth Pressure Theories", "Bearing Capacity & Pile Foundations"],
  "Surveying & Geomatics": ["Chain & Compass Surveying", "Levelling & Contouring", "Theodolite & Traversing", "Tacheometry & Curves", "Total Station & GPS"],
  "Fluid Mechanics & Hydraulics": ["Fluid Properties & Pressure", "Fluid Kinematics & Dynamics", "Pipe Flow & Losses", "Open Channel Flow (Governing Equations)", "Hydraulic Jump & Weirs", "Turbines & Pumps"],
  "Environmental Engineering": ["Water Demand & Quality (IS 10500)", "Water Treatment Units", "Distribution Systems", "Sewage Characteristics & BOD", "Sewage Treatment (ASP/Trickling Filter)", "Air & Noise Pollution"],
  "Transportation & Highway Engg": ["Highway Geometric Design", "Traffic Engineering", "Pavement Materials & Bitumen", "Flexible & Rigid Pavement Design", "Railway Track & Turnouts"],
  "Building Materials & Construction": ["Cement & Hydration", "Concrete Mix Design & Admixtures", "Bricks, Stones & Timber", "Masonry & Formwork"],
  "Andhra Pradesh Geography, History & Economy": ["AP Physiography & Rivers", "AP Bifurcation Act 2014", "AP Projects & Irrigation", "AP History & Culture", "AP Economy & Schemes"]
};

let activeUser = localStorage.getItem('active_student_user') || 'Venkannababu';
let testMode = 'SUBJECT';
let currentTest = null;
let userAnswers = {};
let visited = {};
let markedReview = {};
let currentQIdx = 0;
let timerInterval = null;
let secondsLeft = 0;

function uKey(base) {
  return base + '_' + activeUser.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

function setTestMode(mode) {
  testMode = mode;
  const btnSubj = document.getElementById('mode-btn-subject');
  const btnFull = document.getElementById('mode-btn-full');
  const secSubj = document.getElementById('section-subject-only');
  const secFull = document.getElementById('section-full-only');
  const genBtn = document.getElementById('generate-btn');

  if (mode === 'SUBJECT') {
    btnSubj.classList.add('active');
    btnFull.classList.remove('active');
    secSubj.classList.remove('hidden');
    secFull.classList.add('hidden');
    genBtn.textContent = '🚀 Start Subject Mock Test';
  } else {
    btnFull.classList.add('active');
    btnSubj.classList.remove('active');
    secFull.classList.remove('hidden');
    secSubj.classList.add('hidden');
    genBtn.textContent = '🏛️ Start Full-Length CBT Mock';
    updateFullPresetBanner();
  }
}

function updateFullPresetBanner() {
  const preset = document.getElementById('full-exam-preset').value;
  const banner = document.getElementById('full-preset-banner');
  if (preset === 'APPSC_AEE_P2') {
    banner.innerHTML = '<b>🏗️ APPSC AEE Paper-II / III (Civil Engineering):</b><br/>• <b>150 Questions | 150 Minutes</b> (+1 / -0.33 Marks)<br/>• Full Civil Engineering Syllabus.';
  } else if (preset === 'APPSC_AEE_P1') {
    banner.innerHTML = '<b>🏛️ APPSC AEE Paper-I (General Studies & Mental Ability):</b><br/>• <b>150 Questions | 150 Minutes</b> (+1 / -0.33 Marks)<br/>• AP Geography & Bifurcation, Polity, Economy, CA & Reasoning.';
  } else if (preset === 'SSC_JE_CBT2') {
    banner.innerHTML = '<b>⚙️ SSC JE CBT-2 (Civil Engineering):</b><br/>• <b>100 Questions | 120 Minutes</b> (+3 Marks / -1 Mark)<br/>• Complete SSC JE Paper-2 Civil Syllabus.';
  } else if (preset === 'RRB_JE_CBT2') {
    banner.innerHTML = '<b>🚆 RRB JE CBT-2 (Full Official Pattern):</b><br/>• <b>150 Questions | 120 Minutes</b> (+1 / -0.33 Marks)<br/>• 100 Civil Tech + 50 GA, Physics/Chem, Computers & Env.';
  }
}

function showTab(tab) {
  ['new', 'tracker', 'pdf', 'saved', 'history', 'settings', 'exam', 'result'].forEach(id => {
    const el = document.getElementById('view-' + id);
    if (el) el.classList.add('hidden');
  });
  ['new', 'tracker', 'pdf', 'saved', 'history', 'settings'].forEach(id => {
    const btn = document.getElementById('tab-' + id);
    if (btn) btn.classList.remove('active');
  });
  const target = document.getElementById('view-' + tab);
  if (target) target.classList.remove('hidden');
  const activeBtn = document.getElementById('tab-' + tab);
  if (activeBtn) activeBtn.classList.add('active');

  if (tab === 'history') renderHistory();
  if (tab === 'tracker') renderStudyTracker();
  if (tab === 'saved') renderSaved();
}

function loadAvatar() {
  const box = document.getElementById('avatar-box');
  const savedAvatar = localStorage.getItem('venky_avatar');
  if (savedAvatar) { box.innerHTML = '<img src="' + savedAvatar + '" alt="Profile" />'; return; }
  const img = new Image();
  img.onload = function() { box.innerHTML = '<img src="profile.jpg" alt="Profile" />'; };
  img.src = 'profile.jpg';
}

async function callGemini(promptText, asJson) {
  const apiKey = (localStorage.getItem('gemini_api_key') || '').trim();
  if (!apiKey) {
    alert('Please paste and save your Google Gemini API key first.');
    showTab('settings');
    throw new Error('Missing API Key');
  }
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(apiKey);
  const payload = { contents: [{ parts: [{ text: promptText }] }] };
  if (asJson) payload.generationConfig = { responseMimeType: "application/json" };

  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error ? data.error.message : ('HTTP ' + res.status));
  return data.candidates[0].content.parts[0].text.trim();
}

async function saveAndVerifyApiKey() {
  const key = document.getElementById('api-key-input').value.trim();
  const status = document.getElementById('key-status');
  if (!key) return alert('Paste your API key first.');
  localStorage.setItem('gemini_api_key', key);
  status.style.color = 'var(--primary)';
  status.textContent = 'Testing API key connection...';
  try {
    await callGemini('Reply with just the word OK', false);
    status.style.color = 'var(--green)';
    status.textContent = '✔ API Key verified and working!';
    setTimeout(() => showTab('new'), 800);
  } catch (e) {
    status.style.color = 'var(--red)';
    status.textContent = '✘ Key Error: ' + e.message;
  }
}

function updateChapters() {
  const subj = document.getElementById('subject-select').value;
  document.getElementById('chapter-suggestions').innerHTML = (CHAPTER_MAP[subj] || []).map(ch => '<option value="' + ch + '">').join('');
}

async function generateCheatSheet() {
  const notes = document.getElementById('pdf-text-area').value.trim();
  if (!notes) return alert('Paste your study notes first.');
  const btn = document.getElementById('btn-cheat');
  btn.disabled = true; btn.textContent = '⏳ Creating Cheat Codes...';
  try {
    const prompt = 'You are an expert Civil Engineering & Competitive Exam coach (APPSC AEE / SSC JE / RRB JE). Analyze these notes and create: 1. Memory Cheat Codes & Mnemonics 2. Key Formulas & IS-Code Values 3. Common Exam Traps.\n\nNOTES:\n' + notes;
    const reply = await callGemini(prompt, false);
    document.getElementById('cheat-content').textContent = reply;
    document.getElementById('cheat-output').classList.remove('hidden');
  } catch (err) {
    if (err.message !== 'Missing API Key') alert('Error: ' + err.message);
  } finally {
    btn.disabled = false; btn.textContent = '⚡ Create Cheat Codes & Tricks';
  }
}

function safeParseJsonArray(rawText) {
  let cleaned = rawText.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/, '').trim();
  try { return JSON.parse(cleaned); }
  catch (e) { return JSON.parse(cleaned.replace(/\\(?!["\\/bfnrtu])/g, '\\\\')); }
}

async function generateTest(sourceMode) {
  const lang = document.getElementById('lang-mode').value;
  const difficulty = document.getElementById('difficulty').value;
  const qStyle = document.getElementById('q-style').value;

  let examLabel = '', topicLabel = '', syllabusRule = '', totalCount = 10, posMark = 1, negMark = 0.33, duration = 15;

  if (sourceMode === 'pdf') {
    const notes = document.getElementById('pdf-text-area').value.trim();
    if (!notes) return alert('Paste study notes first.');
    examLabel = 'Notes Mock'; topicLabel = 'Custom Notes Mock (10 Qs)';
    syllabusRule = 'Generate MCQs strictly from these study notes:\n' + notes;
  } else if (testMode === 'FULL') {
    const preset = document.getElementById('full-exam-preset').value;
    if (preset === 'APPSC_AEE_P1') {
      examLabel = 'APPSC AEE Paper-I'; topicLabel = 'Full Mock: GS & Mental Ability (150 Qs)';
      syllabusRule = 'Follow official APPSC AEE Paper-I syllabus: Current Affairs, General Science, History & Culture of India & AP, Indian Polity, Indian & AP Economy, Geography of India & AP, AP Bifurcation Act 2014, Disaster Management, and Reasoning.';
      totalCount = 150; duration = 150;
    } else if (preset === 'APPSC_AEE_P2') {
      examLabel = 'APPSC AEE Paper-II/III'; topicLabel = 'Full Mock: Civil Engineering (150 Qs)';
      syllabusRule = 'Follow official APPSC AEE Civil Engineering syllabus across SOM, Structural Analysis, RCC (IS 456), Steel (IS 800), Soil Mechanics, Fluid Mechanics, Hydrology, Irrigation, Environmental, Transportation, Surveying, and Building Materials.';
      totalCount = 150; duration = 150;
    } else if (preset === 'SSC_JE_CBT2') {
      examLabel = 'SSC JE CBT-2'; topicLabel = 'Full Mock: Civil Engineering CBT-2 (100 Qs)';
      syllabusRule = 'Follow official SSC JE CBT-2 Civil Engineering syllabus with realistic numericals, IS-code clauses, and statement-based questions.';
      totalCount = 100; posMark = 3; negMark = 1; duration = 120;
    } else if (preset === 'RRB_JE_CBT2') {
      examLabel = 'RRB JE CBT-2'; topicLabel = 'Full Mock: Civil Tech + GS/Comp/Env (150 Qs)';
      syllabusRule = 'Follow official RRB JE CBT-2 weightage: 65% Civil Engineering Technical and 35% General Awareness, Physics & Chemistry, Computers, and Environment.';
      totalCount = 150; duration = 120;
    }
  } else {
    examLabel = document.getElementById('exam-pattern').value;
    const subject = document.getElementById('subject-select').value;
    const chapter = document.getElementById('chapter-input').value.trim();
    totalCount = parseInt(document.getElementById('subj-q-count').value) || 10;
    negMark = parseFloat(document.getElementById('subj-neg-mark').value) || 0;
    duration = totalCount === 10 ? 15 : (totalCount === 20 ? 25 : 35);
    topicLabel = subject + (chapter ? ' — ' + chapter : '');
    syllabusRule = 'Focus strictly on Subject: "' + subject + '"' + (chapter ? ' and specifically Chapter: "' + chapter + '"' : '') + '. Do NOT include unrelated subjects.';
  }

  const btn = sourceMode === 'pdf' ? document.getElementById('btn-pdf-test') : document.getElementById('generate-btn');
  const status = document.getElementById('status-msg');
  btn.disabled = true;

  const batchSize = 15;
  const batches = Math.ceil(totalCount / batchSize);
  let allQuestions = [];

  try {
    for (let b = 0; b < batches; b++) {
      const needed = Math.min(batchSize, totalCount - allQuestions.length);
      status.textContent = batches > 1
        ? 'Generating Full Mock: Batch ' + (b + 1) + ' of ' + batches + ' (' + allQuestions.length + '/' + totalCount + ' ready)...'
        : 'Generating ' + needed + ' ' + difficulty + ' questions... (~10s)';

      const includeSvg = totalCount <= 30;
      const prompt = 'You are an expert Indian exam setter for ' + examLabel + '.\nCreate ' + needed + ' distinct exam-standard MCQs (Batch ' + (b + 1) + ' of ' + batches + ').\n' +
        syllabusRule + '\nDifficulty: ' + difficulty + '. Question Pattern: ' + qStyle + '. Language: ' + lang + '.\n' +
        'Write math formulas using plain Unicode symbols (like σ, τ, θ, √, ², ³, ×, ÷) instead of LaTeX backslashes.\n' +
        'Return a JSON array of objects with exact keys: "subject" (string), "question" (string), "options" (array of 4 strings), "answerIndex" (integer 0-3), "explanation" (step-by-step explanation with formula/IS code)' +
        (includeSvg ? ', "svgDiagram" (clean inline <svg viewBox="0 0 320 130" xmlns="[http://www.w3.org/2000/svg](http://www.w3.org/2000/svg)">...</svg> diagram)' : '') + '.';

      let chunk = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const rawText = await callGemini(prompt, true);
          chunk = safeParseJsonArray(rawText);
          if (Array.isArray(chunk) && chunk.length > 0) break;
        } catch (retryErr) { if (attempt === 2) throw retryErr; }
      }
      allQuestions = allQuestions.concat(chunk);
    }
    currentTest = { id: Date.now(), exam: examLabel, topic: topicLabel, difficulty, posMark, negMark, duration, questions: allQuestions };
    startExam();
  } catch (err) {
    if (err.message !== 'Missing API Key') {
      alert('Error: ' + err.message + (allQuestions.length > 0 ? '\nStarting test with ' + allQuestions.length + ' generated questions.' : ''));
      if (allQuestions.length > 0) {
        currentTest = { id: Date.now(), exam: examLabel, topic: topicLabel, difficulty, posMark, negMark, duration, questions: allQuestions };
        startExam();
      }
    }
  } finally {
    btn.disabled = false;
    btn.textContent = sourceMode === 'pdf' ? '📝 Create 10-Q Mock from Notes' : (testMode === 'FULL' ? '🏛️ Start Full-Length CBT Mock' : '🚀 Start Subject Mock Test');
    status.textContent = '';
  }
}

function startExam() {
  userAnswers = {}; visited = { 0: true }; markedReview = {}; currentQIdx = 0; secondsLeft = currentTest.duration * 60;
  document.getElementById('exam-title').textContent = currentTest.exam + ' — ' + currentTest.topic;
  document.getElementById('exam-sub').textContent = 'Student: ' + activeUser + ' | +' + (currentTest.posMark || 1) + ' / -' + currentTest.negMark;
  showTab('exam'); renderPalette(); renderCurrentQuestion();
  clearInterval(timerInterval); updateTimerDisplay();
  timerInterval = setInterval(() => { secondsLeft--; updateTimerDisplay(); if (secondsLeft <= 0) { clearInterval(timerInterval); submitTest(); } }, 1000);
}

function renderPalette() {
  document.getElementById('palette-grid').innerHTML = currentTest.questions.map((_, idx) => {
    let cls = 'pal-btn';
    if (markedReview[idx]) cls += ' pal-review';
    else if (userAnswers[idx] !== undefined) cls += ' pal-answered';
    else if (visited[idx]) cls += ' pal-not-answered';
    if (idx === currentQIdx) cls += ' pal-current';
    return '<button type="button" class="' + cls + '" data-jump="' + idx + '">' + (idx + 1) + '</button>';
  }).join('');
}

function renderCurrentQuestion() {
  visited[currentQIdx] = true;
  const q = currentTest.questions[currentQIdx];
  const optsHtml = q.options.map((opt, oIdx) => '<button type="button" class="option ' + (userAnswers[currentQIdx] === oIdx ? 'selected' : '') + '" data-opt="' + oIdx + '">' + String.fromCharCode(65 + oIdx) + '. ' + opt + '</button>').join('');
  document.getElementById('single-question-box').innerHTML =
    '<div class="flex-between" style="margin-bottom:8px;"><span class="badge">Q ' + (currentQIdx + 1) + ' / ' + currentTest.questions.length + ' • ' + (q.subject || 'General') + '</span>' +
    '<button type="button" class="btn btn-secondary btn-sm" id="btn-bm-curr">🔖 Bookmark</button></div>' +
    '<div style="font-weight:700; font-size:0.98rem; line-height:1.45; white-space:pre-line;">' + q.question + '</div><div style="margin-top:10px;">' + optsHtml + '</div>';
  renderPalette();
}

function updateTimerDisplay() {
  document.getElementById('timer-display').textContent = String(Math.floor(secondsLeft / 60)).padStart(2, '0') + ':' + String(secondsLeft % 60).padStart(2, '0');
}

function submitTest() {
  clearInterval(timerInterval);
  let correct = 0, wrong = 0, unattempted = 0;
  const posMark = currentTest.posMark || 1;
  const subjectStats = {};
  const mistakeLog = JSON.parse(localStorage.getItem(uKey('mistake_log')) || '[]');

  currentTest.questions.forEach((q, idx) => {
    const subj = q.subject || 'General';
    if (!subjectStats[subj]) subjectStats[subj] = { correct: 0, wrong: 0, total: 0 };
    subjectStats[subj].total++;
    if (userAnswers[idx] === undefined) unattempted++;
    else if (userAnswers[idx] === q.answerIndex) { correct++; subjectStats[subj].correct++; }
    else {
      wrong++; subjectStats[subj].wrong++;
      mistakeLog.unshift({ date: new Date().toLocaleDateString(), exam: currentTest.exam, subject: subj, question: q.question, options: q.options, yourChoice: userAnswers[idx], answerIndex: q.answerIndex, explanation: q.explanation, svgDiagram: q.svgDiagram || '' });
    }
  });

  localStorage.setItem(uKey('mistake_log'), JSON.stringify(mistakeLog.slice(0, 150)));
  const maxMarks = +(currentTest.questions.length * posMark).toFixed(2);
  const netScore = +((correct * posMark) - (wrong * currentTest.negMark)).toFixed(2);
  const record = { id: Date.now(), student: activeUser, date: new Date().toLocaleString(), exam: currentTest.exam, topic: currentTest.topic, difficulty: currentTest.difficulty, correct, wrong, unattempted, netScore, maxMarks, total: currentTest.questions.length, subjectStats, testSnapshot: currentTest, userAnswers: { ...userAnswers } };
  const history = JSON.parse(localStorage.getItem(uKey('mock_history')) || '[]');
  history.unshift(record);
  localStorage.setItem(uKey('mock_history'), JSON.stringify(history));
  showResultView(record);
}

function showResultView(record) {
  currentTest = record.testSnapshot; userAnswers = record.userAnswers;
  document.getElementById('stats-grid').innerHTML =
    '<div class="stat-box"><div class="stat-val" style="color:var(--primary);">' + record.netScore + ' / ' + (record.maxMarks || record.total) + '</div><div class="stat-lbl">Net Marks</div></div>' +
    '<div class="stat-box"><div class="stat-val" style="color:var(--green);">' + record.correct + '</div><div class="stat-lbl">Correct</div></div>' +
    '<div class="stat-box"><div class="stat-val" style="color:var(--red);">' + record.wrong + '</div><div class="stat-lbl">Wrong (-' + currentTest.negMark + ')</div></div>' +
    '<div class="stat-box"><div class="stat-val">' + record.unattempted + '</div><div class="stat-lbl">Skipped</div></div>';

  document.getElementById('review-container').innerHTML = currentTest.questions.map((q, qIdx) => {
    const chosen = userAnswers[qIdx];
    const statusText = chosen === undefined ? 'Skipped' : (chosen === q.answerIndex ? '✔ Correct' : '✘ Mistake');
    const opts = q.options.map((opt, oIdx) => '<div class="option ' + (oIdx === q.answerIndex ? 'correct' : (oIdx === chosen ? 'wrong' : '')) + '">' + String.fromCharCode(65 + oIdx) + '. ' + opt + '</div>').join('');
    const svgHtml = q.svgDiagram ? '<div class="diagram-box"><div style="font-size:0.75rem; color:#64748b; margin-bottom:4px;">AI Concept Diagram</div>' + q.svgDiagram + '</div>' : '';
    return '<div class="card"><div class="flex-between"><span class="badge ' + (chosen !== undefined && chosen !== q.answerIndex ? 'badge-red' : '') + '">' + (q.subject || 'General') + ' • ' + statusText + '</span>' +
      '<button type="button" class="btn btn-secondary btn-sm" dat
      function showResultView(record) {
  currentTest = record.testSnapshot; userAnswers = record.userAnswers;
  document.getElementById('stats-grid').innerHTML =
    '<div class="stat-box"><div class="stat-val" style="color:var(--primary);">' + record.netScore + ' / ' + (record.maxMarks || record.total) + '</div><div class="stat-lbl">Net Marks</div></div>' +
    '<div class="stat-box"><div class="stat-val" style="color:var(--green);">' + record.correct + '</div><div class="stat-lbl">Correct</div></div>' +
    '<div class="stat-box"><div class="stat-val" style="color:var(--red);">' + record.wrong + '</div><div class="stat-lbl">Wrong (-' + currentTest.negMark + ')</div></div>' +
    '<div class="stat-box"><div class="stat-val">' + record.unattempted + '</div><div class="stat-lbl">Skipped</div></div>';

  document.getElementById('review-container').innerHTML = currentTest.questions.map((q, qIdx) => {
    const chosen = userAnswers[qIdx];
    const statusText = chosen === undefined ? 'Skipped' : (chosen === q.answerIndex ? '✔ Correct' : '✘ Mistake');
    const opts = q.options.map((opt, oIdx) => '<div class="option ' + (oIdx === q.answerIndex ? 'correct' : (oIdx === chosen ? 'wrong' : '')) + '">' + String.fromCharCode(65 + oIdx) + '. ' + opt + '</div>').join('');
    const svgHtml = q.svgDiagram ? '<div class="diagram-box"><div style="font-size:0.75rem; color:#64748b; margin-bottom:4px;">AI Concept Diagram</div>' + q.svgDiagram + '</div>' : '';
    return '<div class="card"><div class="flex-between"><span class="badge ' + (chosen !== undefined && chosen !== q.answerIndex ? 'badge-red' : '') + '">' + (q.subject || 'General') + ' • ' + statusText + '</span>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-saveq="' + qIdx + '">🔖 Save</button></div>' +
      '<div style="font-weight:700; margin-top:8px; white-space:pre-line;">Q' + (qIdx + 1) + '. ' + q.question + '</div>' + opts +
      '<div style="font-size:0.9rem; margin-top:10px; background:var(--bg); padding:10px; border-radius:8px; border:1px solid var(--border);"><strong>💡 Explanation:</strong><br/>' + q.explanation + svgHtml + '</div></div>';
  }).join('');
  showTab('result');
}

function renderStudyTracker() {
  const history = JSON.parse(localStorage.getItem(uKey('mock_history')) || '[]');
  const mistakes = JSON.parse(localStorage.getItem(uKey('mistake_log')) || '[]');
  let totalQ = 0, totalCorrect = 0; const agg = {};
  history.forEach(h => {
    totalQ += h.total; totalCorrect += h.correct;
    if (h.subjectStats) Object.entries(h.subjectStats).forEach(([s, st]) => { if (!agg[s]) agg[s] = { correct: 0, total: 0 }; agg[s].correct += st.correct; agg[s].total += st.total; });
  });
  const overallAcc = totalQ ? Math.round((totalCorrect / totalQ) * 100) : 0;
  document.getElementById('tracker-summary').innerHTML =
    '<div class="stat-box"><div class="stat-val" style="color:var(--primary);">' + history.length + '</div><div class="stat-lbl">Tests</div></div>' +
    '<div class="stat-box"><div class="stat-val">' + totalQ + '</div><div class="stat-lbl">Qs Done</div></div>' +
    '<div class="stat-box"><div class="stat-val" style="color:var(--green);">' + overallAcc + '%</div><div class="stat-lbl">Accuracy</div></div>' +
    '<div class="stat-box"><div class="stat-val" style="color:var(--red);">' + mistakes.length + '</div><div class="stat-lbl">Mistakes</div></div>';

  const sortedSubjs = Object.entries(agg).sort((a, b) => (a[1].correct / a[1].total) - (b[1].correct / b[1].total));
  document.getElementById('subject-weakness-list').innerHTML = !sortedSubjs.length ? '<p style="font-size:0.85rem; color:var(--muted);">Complete any test to see weak vs. strong subjects.</p>' : sortedSubjs.map(([subj, st]) => {
    const pct = Math.round((st.correct / st.total) * 100);
    return '<div style="margin-bottom:10px;"><div class="flex-between" style="font-size:0.84rem; font-weight:700;"><span>' + subj + '</span><span>' + pct + '% (' + st.correct + '/' + st.total + ')</span></div><div class="progress-bar"><div class="progress-fill ' + (pct < 50 ? 'weak' : (pct >= 75 ? 'strong' : '')) + '" style="width:' + pct + '%"></div></div></div>';
  }).join('');

  document.getElementById('mistake-log-list').innerHTML = !mistakes.length ? '<p style="font-size:0.85rem; color:var(--muted);">No wrong answers logged yet.</p>' : mistakes.slice(0, 30).map(m =>
    '<div style="border:1px solid var(--border); border-radius:8px; padding:10px; margin-bottom:10px; background:var(--bg);"><div class="flex-between"><span class="badge badge-red">' + m.subject + ' • ' + m.exam + '</span><span style="font-size:0.75rem; color:var(--muted);">' + m.date + '</span></div>' +
    '<div style="font-weight:700; margin-top:6px; font-size:0.92rem;">' + m.question + '</div><div style="font-size:0.84rem; color:var(--red); margin-top:4px;">✘ Yours: ' + m.options[m.yourChoice] + '</div><div style="font-size:0.84rem; color:var(--green); font-weight:700;">✔ Correct: ' + m.options[m.answerIndex] + '</div><div style="font-size:0.83rem; color:var(--muted); margin-top:4px;">💡 ' + m.explanation + '</div></div>'
  ).join('');
}

function renderSaved() {
  const saved = JSON.parse(localStorage.getItem(uKey('saved_questions')) || '[]');
  document.getElementById('saved-count').textContent = saved.length;
  document.getElementById('saved-list').innerHTML = !saved.length ? '<div class="card">No bookmarked questions yet.</div>' : saved.map((q, i) =>
    '<div class="card"><div class="flex-between"><span class="badge">' + (q.subject || 'Saved') + ' • ' + q.savedAt + '</span><button type="button" class="btn btn-danger btn-sm" data-remsaved="' + i + '">Remove</button></div>' +
    '<div style="font-weight:700; margin-top:8px;">' + q.question + '</div><div style="color:var(--green); font-weight:700; margin-top:6px;">✔ Answer: ' + q.options[q.answerIndex] + '</div><p style="font-size:0.88rem; color:var(--muted);">' + q.explanation + '</p></div>'
  ).join('');
}

function renderHistory() {
  document.getElementById('hist-owner').textContent = activeUser;
  const history = JSON.parse(localStorage.getItem(uKey('mock_history')) || '[]');
  document.getElementById('history-list').innerHTML = !history.length ? '<div class="card">No past tests recorded yet for <b>' + activeUser + '</b>.</div>' : history.map((item, idx) =>
    '<div class="card"><div class="flex-between"><strong>' + item.exam + ' — ' + item.topic + '</strong><span class="badge">Net: ' + item.netScore + '/' + (item.maxMarks || item.total) + '</span></div>' +
    '<div style="font-size:0.8rem; color:var(--muted); margin-top:4px;">' + item.date + ' • ✔ ' + item.correct + ' | ✘ ' + item.wrong + '</div><button type="button" class="btn btn-sm" style="margin-top:8px;" data-loadhist="' + idx + '">Review Solutions / Retake</button></div>'
  ).join('');
}

document.addEventListener('click', function(e) {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.tab) return showTab(t.dataset.tab);
  if (t.dataset.opt !== undefined) { userAnswers[currentQIdx] = parseInt(t.dataset.opt); return renderCurrentQuestion(); }
  if (t.dataset.jump !== undefined) { currentQIdx = parseInt(t.dataset.jump); return renderCurrentQuestion(); }
  if (t.dataset.saveq !== undefined) {
    const q = currentTest.questions[parseInt(t.dataset.saveq)];
    const saved = JSON.parse(localStorage.getItem(uKey('saved_questions')) || '[]');
    saved.unshift({ ...q, savedAt: new Date().toLocaleDateString() });
    localStorage.setItem(uKey('saved_questions'), JSON.stringify(saved));
    document.getElementById('saved-count').textContent = saved.length;
    return alert('Bookmarked!');
  }
  if (t.dataset.remsaved !== undefined) {
    const saved = JSON.parse(localStorage.getItem(uKey('saved_questions')) || '[]');
    saved.splice(parseInt(t.dataset.remsaved), 1);
    localStorage.setItem(uKey('saved_questions'), JSON.stringify(saved));
    return renderSaved();
  }
  if (t.dataset.loadhist !== undefined) return showResultView(JSON.parse(localStorage.getItem(uKey('mock_history')) || '[]')[parseInt(t.dataset.loadhist)]);

  switch (t.id) {
    case 'mode-btn-subject': setTestMode('SUBJECT'); break;
    case 'mode-btn-full': setTestMode('FULL'); break;
    case 'dark-btn': document.body.classList.toggle('dark'); const d = document.body.classList.contains('dark'); localStorage.setItem('dark_mode', d ? '1' : '0'); t.textContent = d ? '☀️' : '🌙'; break;
    case 'btn-switch-user': { const n = prompt('Enter Student Name:', activeUser); if (n && n.trim()) { activeUser = n.trim(); localStorage.setItem('active_student_user', activeUser); document.getElementById('active-user-name').textContent = activeUser; document.getElementById('student-name-input').value = activeUser; renderSaved(); showTab('new'); } break; }
    case 'btn-save-name': { const n = document.getElementById('student-name-input').value.trim(); if (n) { activeUser = n; localStorage.setItem('active_student_user', activeUser); document.getElementById('active-user-name').textContent = activeUser; alert('Switched to: ' + activeUser); } break; }
    case 'btn-save-key': saveAndVerifyApiKey(); break;
    case 'generate-btn': generateTest('standard'); break;
    case 'btn-pdf-test': generateTest('pdf'); break;
    case 'btn-cheat': generateCheatSheet(); break;
    case 'btn-prev': if (currentQIdx > 0) { currentQIdx--; renderCurrentQuestion(); } break;
    case 'btn-next': if (currentQIdx < currentTest.questions.length - 1) { currentQIdx++; renderCurrentQuestion(); } break;
    case 'btn-review': markedReview[currentQIdx] = !markedReview[currentQIdx]; renderPalette(); break;
    case 'btn-clear-opt': delete userAnswers[currentQIdx]; renderCurrentQuestion(); break;
    case 'btn-bm-curr': { const q = currentTest.questions[currentQIdx]; const s = JSON.parse(localStorage.getItem(uKey('saved_questions')) || '[]'); s.unshift({ ...q, savedAt: new Date().toLocaleDateString() }); localStorage.setItem(uKey('saved_questions'), JSON.stringify(s)); document.getElementById('saved-count').textContent = s.length; alert('Bookmarked!'); break; }
    case 'btn-submit-exam': submitTest(); break;
    case 'btn-retake': if (currentTest) startExam(); break;
    case 'btn-new-from-res': showTab('new'); break;
    case 'btn-mistake-drill': { const m = JSON.parse(localStorage.getItem(uKey('mistake_log')) || '[]'); if (!m.length) return alert('No mistakes logged yet!'); currentTest = { id: Date.now(), exam: 'Mistake Drill', topic: 'Re-attempting ' + Math.min(20, m.length) + ' Mistakes', difficulty: 'Weak Areas', posMark: 1, negMark: 0.33, duration: 15, questions: m.slice(0, 20) }; startExam(); break; }
    case 'btn-clear-mistakes': if (confirm('Clear mistake log?')) { localStorage.removeItem(uKey('mistake_log')); renderStudyTracker(); } break;
    case 'btn-clear-saved': if (confirm('Clear saved?')) { localStorage.removeItem(uKey('saved_questions')); renderSaved(); } break;
    case 'btn-clear-hist': if (confirm('Clear history?')) { localStorage.removeItem(uKey('mock_history')); renderHistory(); } break;
    case 'btn-share-exam': case 'btn-share-res': {
      if (!currentTest || currentTest.questions.length > 25) return alert('Sharing works for tests up to 25 questions.');
      const url = window.location.origin + window.location.pathname + '#test=' + btoa(unescape(encodeURIComponent(JSON.stringify({ ...currentTest, questions: currentTest.questions.map(q => ({ ...q, svgDiagram: '' })) }))));
      if (navigator.share) navigator.share({ title: currentTest.exam, url }); else { navigator.clipboard.writeText(url); alert('Test link copied!'); }
      break;
    }
  }
});

document.getElementById('full-exam-preset').addEventListener('change', updateFullPresetBanner);
document.getElementById('subject-select').addEventListener('change', updateChapters);
document.getElementById('exam-pattern').addEventListener('change', function() { document.getElementById('subj-neg-mark').value = (this.value === 'SSC JE') ? '0.25' : '0.33'; });
document.getElementById('photo-upload').addEventListener('change', function(e) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = function() { localStorage.setItem('venky_avatar', reader.result); loadAvatar(); alert('Photo updated!'); };
  reader.readAsDataURL(file);
});

document.getElementById('active-user-name').textContent = activeUser;
document.getElementById('student-name-input').value = activeUser;
const savedKey = localStorage.getItem('gemini_api_key');
if (savedKey) document.getElementById('api-key-input').value = savedKey;
if (localStorage.getItem('dark_mode') === '1') { document.body.classList.add('dark'); document.getElementById('dark-btn').textContent = '☀️'; }
loadAvatar(); updateChapters(); setTestMode('SUBJECT'); renderSaved();

