// State & Storage Keys
const KEYS = {
  apiKey: "cmock_api_key",
  history: "cmock_history",
  bank: "cmock_bank",
  active: "cmock_active_test"
};

let state = {
  questions: [],
  answers: {},
  marked: {},
  current: 0,
  timeLeft: 0,
  timerId: null,
  meta: null
};

const $ = (id) => document.getElementById(id);

function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function showView(viewId) {
  ["view-setup", "view-test", "view-result", "view-history", "view-bank"].forEach(id => {
    $(id).classList.toggle("hidden", id !== viewId);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateBankCount() {
  const bank = loadJSON(KEYS.bank, []);
  $("bank-count").textContent = bank.length;
}

// Init
document.addEventListener("DOMContentLoaded", () => {
  const savedKey = localStorage.getItem(KEYS.apiKey) || "";
  if (savedKey) {
    $("api-key").value = savedKey;
    $("api-status").textContent = "API key loaded from this browser.";
  }
  updateBankCount();

  // Check for saved in-progress test
  const saved = loadJSON(KEYS.active, null);
  if (saved && saved.questions?.length && saved.timeLeft > 0) {
    if (confirm(`Resume your unfinished test from ${saved.meta?.date || "earlier"}?`)) {
      state = { ...saved, timerId: null };
      renderTestView();
      startTimer();
    } else {
      localStorage.removeItem(KEYS.active);
    }
  }

  // Navigation
  $("btn-home").onclick = () => showView("view-setup");
  $("btn-new-test").onclick = () => showView("view-setup");
  $("btn-history").onclick = () => { renderHistory(); showView("view-history"); };
  $("btn-bank").onclick = () => { renderBank(); showView("view-bank"); };

  // Save API Key
  $("btn-save-key").onclick = () => {
    const k = $("api-key").value.trim();
    if (!k) {
      localStorage.removeItem(KEYS.apiKey);
      $("api-status").textContent = "API key cleared.";
    } else {
      localStorage.setItem(KEYS.apiKey, k);
      $("api-status").textContent = "API key saved securely in your browser.";
    }
  };

  // Prompt Template Chips
  document.querySelectorAll("#prompt-chips .chip").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll("#prompt-chips .chip").forEach(c => c.classList.remove("active"));
      btn.classList.add("active");
      const tpl = PROMPT_TEMPLATES[btn.dataset.tpl] || "";
      const filled = tpl
        .replace("{exam}", $("exam-level").value)
        .replace("{subject}", $("subject-select").value)
        .replace("{chapter}", $("chapter-input").value.trim() || "all key chapters")
        .replace("{difficulty}", $("difficulty").value);
      $("custom-prompt").value = filled;
    };
  });

  // Start Buttons
  $("btn-start-local").onclick = startLocalTest;
  $("btn-start-ai").onclick = startAITest;

  // Test Controls
  $("btn-prev").onclick = () => { if (state.current > 0) { state.current--; renderQuestion(); } };
  $("btn-next").onclick = () => {
    if (state.current < state.questions.length - 1) { state.current++; renderQuestion(); }
  };
  $("btn-clear").onclick = () => {
    delete state.answers[state.current];
    saveActive();
    renderQuestion();
  };
  $("btn-mark").onclick = () => {
    state.marked[state.current] = !state.marked[state.current];
    saveActive();
    renderQuestion();
  };
  $("btn-submit").onclick = () => {
    if (confirm("Submit this test now?")) submitTest();
  };

  // Bank Actions
  $("btn-bank-test").onclick = () => {
    const bank = loadJSON(KEYS.bank, []);
    if (!bank.length) return alert("Your mistake bank is empty!");
    launchTest(bank, {
      focus: "Mistake Bank",
      subject: "Mixed",
      difficulty: "Mixed",
      negMarking: $("neg-marking").checked,
      minutes: Math.max(5, Math.ceil(bank.length * 1.2)),
      date: new Date().toLocaleString()
    });
  };
  $("btn-clear-bank").onclick = () => {
    if (confirm("Clear all saved wrong/unattempted questions?")) {
      saveJSON(KEYS.bank, []);
      updateBankCount();
      renderBank();
    }
  };
});

function getConfig() {
  return {
    focus: $("test-focus").value,
    exam: $("exam-level").value,
    subject: $("subject-select").value,
    chapter: $("chapter-input").value.trim(),
    difficulty: $("difficulty").value,
    count: Math.min(150, Math.max(1, parseInt($("q-count").value, 10) || 10)),
    minutes: Math.min(180, Math.max(1, parseInt($("time-limit").value, 10) || 15)),
    negMarking: $("neg-marking").checked,
    prompt: $("custom-prompt").value.trim(),
    date: new Date().toLocaleString()
  };
}

function startLocalTest() {
  const cfg = getConfig();
  let pool = [...LOCAL_QUESTIONS];

  if (cfg.focus === "subject") {
    const m = pool.filter(q => q.subject === cfg.subject);
    if (m.length) pool = m;
  } else if (cfg.focus === "chapter" && cfg.chapter) {
    const kw = cfg.chapter.toLowerCase();
    const m = pool.filter(q => q.chapter.toLowerCase().includes(kw) || q.q.toLowerCase().includes(kw));
    if (m.length) pool = m;
  } else if (["formulas", "statement", "numerical"].includes(cfg.focus)) {
    const m = pool.filter(q => q.type === cfg.focus);
    if (m.length) pool = m;
  }

  // Shuffle and trim to requested count
  pool.sort(() => Math.random() - 0.5);
  const selected = pool.slice(0, Math.min(cfg.count, pool.length));
  if (!selected.length) return alert("No matching offline questions found. Try AI Test!");
  launchTest(selected, cfg);
}

async function startAITest() {
  const key = $("api-key").value.trim() || localStorage.getItem(KEYS.apiKey) || "";
  if (!key) return alert("Please enter and save your Google AI Studio API key first.");

  const cfg = getConfig();
  const basePrompt = cfg.prompt ||
    `Generate ${cfg.count} multiple choice questions for ${cfg.exam} exam. Focus type: ${cfg.focus}. Subject: ${cfg.subject}. Chapter: ${cfg.chapter || "Any"}. Difficulty: ${cfg.difficulty}.`;

  const fullPrompt = `${basePrompt}
Return ONLY a valid JSON array (no markdown fences) of exactly ${cfg.count} objects with this exact schema:
[{"id":"ai-1","subject":"${cfg.subject}","chapter":"${cfg.chapter || "General"}","type":"${cfg.focus}","difficulty":"${cfg.difficulty}","q":"question text","options":["optA","optB","optC","optD"],"ans":0,"exp":"concise explanation"}]
Where "ans" is the 0-based index (0, 1, 2, or 3) of the correct option.`;

  $("loading-msg").classList.remove("hidden");
  $("btn-start-ai").disabled = true;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || "API Error");

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
    if (!Array.isArray(parsed) || !parsed.length) throw new Error("Invalid question format returned.");
    launchTest(parsed, cfg);
  } catch (err) {
    alert("AI Generation failed: " + err.message);
  } finally {
    $("loading-msg").classList.add("hidden");
    $("btn-start-ai").disabled = false;
  }
}

function launchTest(questions, meta) {
  clearInterval(state.timerId);
  state = {
    questions,
    answers: {},
    marked: {},
    current: 0,
    timeLeft: (meta.minutes || 15) * 60,
    timerId: null,
    meta
  };
  saveActive();
  renderTestView();
  startTimer();
}

function saveActive() {
  saveJSON(KEYS.active, {
    questions: state.questions,
    answers: state.answers,
    marked: state.marked,
    current: state.current,
    timeLeft: state.timeLeft,
    meta: state.meta
  });
}

function startTimer() {
  clearInterval(state.timerId);
  updateTimerDisplay();
  state.timerId = setInterval(() => {
    state.timeLeft--;
    if (state.timeLeft <= 0) {
      clearInterval(state.timerId);
      submitTest();
    } else {
      updateTimerDisplay();
      if (state.timeLeft % 5 === 0) saveActive();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const m = String(Math.floor(state.timeLeft / 60)).padStart(2, "0");
  const s = String(state.timeLeft % 60).padStart(2, "0");
  $("timer-display").textContent = `${m}:${s}`;
}

function renderTestView() {
  $("test-badge").textContent = state.meta.focus.toUpperCase();
  showView("view-test");
  renderQuestion();
}

function renderQuestion() {
  const q = state.questions[state.current];
  $("q-progress").textContent = `Q ${state.current + 1} / ${state.questions.length}`;
  $("question-text").textContent = q.q;

  const optsEl = $("options-list");
  optsEl.innerHTML = "";
  q.options.forEach((opt, i) => {
    const div = document.createElement("div");
    div.className = "option-item" + (state.answers[state.current] === i ? " selected" : "");
    div.textContent = `${String.fromCharCode(65 + i)}. ${opt}`;
    div.onclick = () => {
      state.answers[state.current] = i;
      saveActive();
      renderQuestion();
    };
    optsEl.appendChild(div);
  });

  $("btn-mark").textContent = state.marked[state.current] ? "Unmark" : "Mark";
  renderPalette();
}

function renderPalette() {
  const pal = $("question-palette");
  pal.innerHTML = "";
  state.questions.forEach((_, idx) => {
    const btn = document.createElement("button");
    btn.className = "pal-btn";
    btn.textContent = idx + 1;
    if (state.answers[idx] !== undefined) btn.classList.add("answered");
    if (state.marked[idx]) btn.classList.add("marked");
    if (idx === state.current) btn.classList.add("current");
    btn.onclick = () => { state.current = idx; renderQuestion(); };
    pal.appendChild(btn);
  });
}

function submitTest() {
  clearInterval(state.timerId);
  localStorage.removeItem(KEYS.active);

  let correct = 0, wrong = 0, skipped = 0;
  const wrongOrSkipped = [];
  const reviewHtml = [];

  state.questions.forEach((q, idx) => {
    const picked = state.answers[idx];
    let cls = "skipped", status = "Skipped";
    if (picked === undefined) {
      skipped++;
      wrongOrSkipped.push(q);
    } else if (picked === q.ans) {
      correct++;
      cls = "correct"; status = "Correct";
    } else {
      wrong++;
      cls = "wrong"; status = "Wrong";
      wrongOrSkipped.push(q);
    }
    const yourAns = picked !== undefined ? q.options[picked] : "Not answered";
    reviewHtml.push(`
      <div class="review-card ${cls}">
        <strong>Q${idx + 1} (${status}):</strong> ${q.q}<br/>
        <small>Your Answer: <b>${yourAns}</b> | Correct: <b>${q.options[q.ans]}</b></small>
        <div class="exp-box">${q.exp || "No explanation provided."}</div>
      </div>`);
  });

  const score = +(correct - (state.meta.negMarking ? wrong * 0.33 : 0)).toFixed(2);
  const acc = correct + wrong ? Math.round((correct / (correct + wrong)) * 100) : 0;

  // Save to history
  const hist = loadJSON(KEYS.history, []);
  hist.unshift({ date: state.meta.date, focus: state.meta.focus, subject: state.meta.subject, score, total: state.questions.length, acc });
  saveJSON(KEYS.history, hist.slice(0, 30));

  // Add to mistake bank (avoid duplicate question text)
  const bank = loadJSON(KEYS.bank, []);
  wrongOrSkipped.forEach(item => {
    if (!bank.some(b => b.q === item.q)) bank.push(item);
  });
  saveJSON(KEYS.bank, bank);
  updateBankCount();

  $("result-meta").textContent = `${state.meta.focus} • ${state.meta.subject} • ${state.meta.date}`;
  $("result-stats").innerHTML = `
    <div class="stat-box"><div class="stat-val">${score}</div><div class="stat-lbl">Score</div></div>
    <div class="stat-box"><div class="stat-val">${correct}</div><div class="stat-lbl">Correct</div></div>
    <div class="stat-box"><div class="stat-val">${wrong}</div><div class="stat-lbl">Wrong</div></div>
    <div class="stat-box"><div class="stat-val">${acc}%</div><div class="stat-lbl">Accuracy</div></div>
  `;
  $("review-list").innerHTML = reviewHtml.join("");

  $("btn-reattempt-wrong").classList.toggle("hidden", !wrongOrSkipped.length);
  $("btn-reattempt-wrong").onclick = () => launchTest(wrongOrSkipped, { ...state.meta, focus: "Reattempt", date: new Date().toLocaleString() });
  showView("view-result");
}

function renderHistory() {
  const hist = loadJSON(KEYS.history, []);
  $("history-list").innerHTML = hist.length
    ? hist.map(h => `<div class="list-item"><strong>${h.focus} (${h.subject})</strong><br/><small>${h.date} • Score: <b>${h.score}/${h.total}</b> • Accuracy: <b>${h.acc}%</b></small></div>`).join("")
    : `<p class="muted">No completed tests yet.</p>`;
}

function renderBank() {
  const bank = loadJSON(KEYS.bank, []);
  $("bank-list").innerHTML = bank.length
    ? bank.map((q, i) => `<div class="list-item"><strong>${i + 1}.</strong> ${q.q}<br/><small>Subject: ${q.subject} • Answer: <b>${q.options[q.ans]}</b></small></div>`).join("")
    : `<p class="muted">Great job! Your mistake bank is empty.</p>`;
}
