const STORAGE_KEY = 'appsc_saved_tests_v1';
const API_KEY_STORAGE = 'appsc_gemini_api_key';

let tests = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let currentTest = null;
let currentQIndex = 0;
let userAnswers = {};
let isReviewMode = false;
let timerInterval = null;
let secondsElapsed = 0;

// DOM Elements
const homeScreen = document.getElementById('homeScreen');
const examScreen = document.getElementById('examScreen');
const resultScreen = document.getElementById('resultScreen');
const apiModal = document.getElementById('apiModal');
const apiKeyInput = document.getElementById('apiKeyInput');
const statusMsg = document.getElementById('statusMsg');
const savedTestsList = document.getElementById('savedTestsList');

// API Key Modal
document.getElementById('apiKeyBtn').onclick = () => {
  apiKeyInput.value = localStorage.getItem(API_KEY_STORAGE) || '';
  apiModal.classList.remove('hidden');
};
document.getElementById('closeModalBtn').onclick = () => apiModal.classList.add('hidden');
document.getElementById('saveKeyBtn').onclick = () => {
  const key = apiKeyInput.value.trim();
  if (key) {
    localStorage.setItem(API_KEY_STORAGE, key);
    alert('API Key saved locally!');
    apiModal.classList.add('hidden');
  }
};

// Render Saved Tests List (Test 1, Test 2, Test 3...)
function renderSavedTests() {
  if (tests.length === 0) {
    savedTestsList.innerHTML = '<p class="empty-msg">No tests generated yet.</p>';
    return;
  }
  savedTestsList.innerHTML = tests.map((t, idx) => `
    <div class="saved-item">
      <div class="saved-info">
        <strong>${t.name}</strong>
        <span>${t.mode} | ${t.difficulty} | ${t.pattern} | ${t.questions.length} Qs${t.lastScore !== null ? ` | Last: ${t.lastScore}/${t.questions.length}` : ''}</span>
      </div>
      <button class="reattempt-btn" onclick="startTest(${idx})">Reattempt</button>
    </div>
  `).join('');
}

// Generate New Test via Gemini API
document.getElementById('generateBtn').onclick = async () => {
  const apiKey = localStorage.getItem(API_KEY_STORAGE);
  if (!apiKey) {
    apiModal.classList.remove('hidden');
    return;
  }

  const mode = document.getElementById('testMode').value;
  const topic = document.getElementById('topicInput').value.trim() || (mode === 'Full-Length' ? 'APPSC AEE GS + Civil Engineering' : 'Civil Engineering');
  const difficulty = document.getElementById('difficulty').value;
  const pattern = document.getElementById('questionType').value;
  const count = Math.min(150, Math.max(5, parseInt(document.getElementById('numQuestions').value, 10) || 10));

  const nextNum = tests.length + 1;
  const testName = `Test ${nextNum} - ${topic}`;

  statusMsg.textContent = `Generating ${testName} (${count} Qs)... Please wait.`;
  document.getElementById('generateBtn').disabled = true;

  const prompt = `Generate exactly ${count} multiple-choice questions for the APPSC AEE exam.
Mode: ${mode}
Topic/Subject: ${topic}
Difficulty: ${difficulty}
Question Pattern: ${pattern}

Return ONLY a valid JSON array (no markdown fences, no extra text) where each object has:
{
  "question": "string",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "answerIndex": 0,
  "explanation": "Brief clear explanation"
}`;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    if (!res.ok) throw new Error(`API Error: ${res.status}`);
    const data = await res.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const questions = JSON.parse(rawText);

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error('Invalid question format received.');
    }

    const newTest = {
      id: Date.now(),
      name: testName,
      mode,
      topic,
      difficulty,
      pattern,
      questions,
      lastScore: null
    };

    tests.push(newTest);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tests));
    renderSavedTests();
    statusMsg.textContent = `${testName} saved! Starting test...`;
    startTest(tests.length - 1);
  } catch (err) {
    statusMsg.textContent = `Error: ${err.message}. Check your API Key or internet connection.`;
  } finally {
    document.getElementById('generateBtn').disabled = false;
  }
};

// Start / Reattempt Test
window.startTest = (idx) => {
  currentTest = tests[idx];
  currentTest._index = idx;
  currentQIndex = 0;
  userAnswers = {};
  isReviewMode = false;
  secondsElapsed = 0;

  homeScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  examScreen.classList.remove('hidden');
  document.getElementById('examTitle').textContent = currentTest.name;
  document.getElementById('submitBtn').classList.remove('hidden');

  startTimer();
  renderQuestion();
};

function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    secondsElapsed++;
    const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
    const secs = String(secondsElapsed % 60).padStart(2, '0');
    document.getElementById('timer').textContent = `${mins}:${secs}`;
  }, 1000);
}

function renderQuestion() {
  const q = currentTest.questions[currentQIndex];
  const total = currentTest.questions.length;
  document.getElementById('qCounter').textContent = `Q${currentQIndex + 1} / ${total}`;
  document.getElementById('qText').textContent = q.question;

  const container = document.getElementById('optionsContainer');
  container.innerHTML = '';

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option';
    btn.textContent = `${String.fromCharCode(65 + i)}. ${opt}`;

    if (isReviewMode) {
      if (i === q.answerIndex) btn.classList.add('correct');
      else if (userAnswers[currentQIndex] === i) btn.classList.add('wrong');
      btn.disabled = true;
    } else {
      if (userAnswers[currentQIndex] === i) btn.classList.add('selected');
      btn.onclick = () => {
        userAnswers[currentQIndex] = i;
        renderQuestion();
      };
    }
    container.appendChild(btn);
  });

  const expBox = document.getElementById('explanationBox');
  if (isReviewMode) {
    expBox.textContent = `Explanation: ${q.explanation || 'No explanation provided.'}`;
    expBox.classList.remove('hidden');
  } else {
    expBox.classList.add('hidden');
  }
}

document.getElementById('prevBtn').onclick = () => {
  if (currentQIndex > 0) {
    currentQIndex--;
    renderQuestion();
  }
};
document.getElementById('nextBtn').onclick = () => {
  if (currentQIndex < currentTest.questions.length - 1) {
    currentQIndex++;
    renderQuestion();
  }
};

document.getElementById('submitBtn').onclick = () => {
  clearInterval(timerInterval);
  let score = 0;
  currentTest.questions.forEach((q, i) => {
    if (userAnswers[i] === q.answerIndex) score++;
  });

  tests[currentTest._index].lastScore = score;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tests));
  renderSavedTests();

  examScreen.classList.add('hidden');
  resultScreen.classList.remove('hidden');
  document.getElementById('resultSummary').textContent =
    `${currentTest.name} completed! Score: ${score} / ${currentTest.questions.length} (${secondsElapsed}s)`;
};

document.getElementById('reviewBtn').onclick = () => {
  isReviewMode = true;
  currentQIndex = 0;
  resultScreen.classList.add('hidden');
  examScreen.classList.remove('hidden');
  document.getElementById('submitBtn').classList.add('hidden');
  renderQuestion();
};

document.getElementById('backHomeBtn').onclick = () => {
  clearInterval(timerInterval);
  examScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  homeScreen.classList.remove('hidden');
  renderSavedTests();
};

// Initial Load
renderSavedTests();
