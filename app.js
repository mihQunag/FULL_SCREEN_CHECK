const QUESTIONS = [
  {
    id: 1,
    question: "Sự kiện nào của trình duyệt được kích hoạt khi người dùng vào hoặc thoát chế độ toàn màn hình?",
    options: [
      "window.onresize",
      "document.fullscreenchange",
      "document.visibilitychange",
      "window.onblur",
    ],
    answer: 1,
  },
  {
    id: 2,
    question: "Thuộc tính nào cho biết phần tử hiện tại đang ở chế độ toàn màn hình?",
    options: [
      "document.isFullscreen",
      "window.fullScreenMode",
      "document.fullscreenElement",
      "screen.activeElement",
    ],
    answer: 2,
  },
  {
    id: 3,
    question: "Sự kiện `visibilitychange` kết hợp với `document.hidden` thường dùng để phát hiện hành vi nào?",
    options: [
      "Người dùng đổi kích thước cửa sổ",
      "Người dùng chuyển sang tab khác hoặc thu nhỏ trình duyệt",
      "Người dùng nhấn chuột phải",
      "Người dùng mất kết nối mạng",
    ],
    answer: 1,
  },
  {
    id: 4,
    question: "Phương thức nào yêu cầu trình duyệt đưa một phần tử HTML vào chế độ toàn màn hình?",
    options: [
      "element.enterFullscreen()",
      "element.openFullscreen()",
      "element.requestFullscreen()",
      "document.startFullscreen()",
    ],
    answer: 2,
  },
  {
    id: 5,
    question: "Vì sao trình duyệt yêu cầu `requestFullscreen()` phải được gọi bên trong một thao tác của người dùng (như click)?",
    options: [
      "Để tiết kiệm pin cho thiết bị",
      "Để ngăn trang web tự ý chiếm toàn màn hình gây phiền hoặc giả mạo giao diện",
      "Vì JavaScript không thể chạy khi trang mới tải",
      "Để tăng tốc độ hiển thị CSS",
    ],
    answer: 1,
  },
];

const EXAM_DURATION_SECONDS = 10 * 60;

// State
const state = {
  inExam: false,
  modes: {
    fullscreen: true,
    tab: false,
    lock: false,
  },
  answers: {},
  violations: [],
  remainingSeconds: EXAM_DURATION_SECONDS,
  timerId: null,
  lastBlurViolationAt: 0,
  toastTimerId: null,
};

// Elements
const startScreen = document.getElementById("start-screen");
const examScreen = document.getElementById("exam-screen");
const resultScreen = document.getElementById("result-screen");

const optFullscreen = document.getElementById("opt-fullscreen");
const optTab = document.getElementById("opt-tab");
const optLock = document.getElementById("opt-lock");

const btnStart = document.getElementById("btn-start");
const btnSubmit = document.getElementById("btn-submit");
const btnSubmitBottom = document.getElementById("btn-submit-bottom");
const btnRestart = document.getElementById("btn-restart");
const btnResume = document.getElementById("btn-resume");

const activeModesEl = document.getElementById("active-modes");
const timerDisplay = document.getElementById("timer-display");
const violationBadge = document.getElementById("violation-badge");
const violationCountEl = document.getElementById("violation-count");
const logCountEl = document.getElementById("log-count");
const violationLogEl = document.getElementById("violation-log");
const questionsContainer = document.getElementById("questions-container");
const questionNav = document.getElementById("question-nav");

const warningModal = document.getElementById("warning-modal");
const warningTitle = document.getElementById("warning-title");
const warningMessage = document.getElementById("warning-message");
const modalViolationCount = document.getElementById("modal-violation-count");
const toastEl = document.getElementById("toast");

// Helpers
function isFullscreen() {
  return Boolean(
    document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
  );
}

async function enterFullscreen() {
  const el = document.documentElement;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    } else if (el.msRequestFullscreen) {
      await el.msRequestFullscreen();
    }
    return true;
  } catch (err) {
    console.warn("Không thể bật toàn màn hình:", err);
    return false;
  }
}

async function exitFullscreenIfActive() {
  if (!isFullscreen()) return;
  try {
    if (document.exitFullscreen) {
      await document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      await document.webkitExitFullscreen();
    }
  } catch (err) {
    console.warn("Lỗi khi thoát toàn màn hình:", err);
  }
}

function formatTime(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function nowTimeString() {
  return new Date().toLocaleTimeString("vi-VN", { hour12: false });
}

function showScreen(target) {
  [startScreen, examScreen, resultScreen].forEach((s) => s.classList.remove("active"));
  target.classList.add("active");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(state.toastTimerId);
  state.toastTimerId = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2500);
}

// Rendering
function renderActiveModes() {
  activeModesEl.innerHTML = "";
  const labels = [];
  if (state.modes.fullscreen) labels.push("Fullscreen");
  if (state.modes.tab) labels.push("Chuyển tab / Blur");
  if (state.modes.lock) labels.push("Chặn Copy & Phím tắt");

  if (labels.length === 0) {
    const chip = document.createElement("span");
    chip.className = "mode-chip";
    chip.textContent = "Chế độ tự do (không bật kiểm tra)";
    activeModesEl.appendChild(chip);
    return;
  }

  labels.forEach((text) => {
    const chip = document.createElement("span");
    chip.className = "mode-chip";
    chip.textContent = text;
    activeModesEl.appendChild(chip);
  });
}

function renderQuestions() {
  questionsContainer.innerHTML = "";
  questionNav.innerHTML = "";

  QUESTIONS.forEach((q, idx) => {
    const card = document.createElement("article");
    card.className = "question-card";
    card.id = `question-${q.id}`;

    const title = document.createElement("div");
    title.className = "question-title";
    title.textContent = `Câu ${idx + 1}: ${q.question}`;
    card.appendChild(title);

    const optionsList = document.createElement("div");
    optionsList.className = "options-list";

    q.options.forEach((optText, optIdx) => {
      const label = document.createElement("label");
      label.className = "option-label";
      if (state.answers[q.id] === optIdx) {
        label.classList.add("selected");
      }

      const input = document.createElement("input");
      input.type = "radio";
      input.name = `q-${q.id}`;
      input.value = optIdx;
      input.checked = state.answers[q.id] === optIdx;

      input.addEventListener("change", () => {
        state.answers[q.id] = optIdx;
        optionsList.querySelectorAll(".option-label").forEach((el) => el.classList.remove("selected"));
        label.classList.add("selected");
        updateQuestionNav();
      });

      const span = document.createElement("span");
      span.textContent = `${String.fromCharCode(65 + optIdx)}. ${optText}`;

      label.appendChild(input);
      label.appendChild(span);
      optionsList.appendChild(label);
    });

    card.appendChild(optionsList);
    questionsContainer.appendChild(card);

    // Nav button
    const navBtn = document.createElement("button");
    navBtn.type = "button";
    navBtn.className = "nav-btn";
    navBtn.textContent = idx + 1;
    navBtn.dataset.qid = q.id;
    navBtn.addEventListener("click", () => {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    questionNav.appendChild(navBtn);
  });
}

function updateQuestionNav() {
  questionNav.querySelectorAll(".nav-btn").forEach((btn) => {
    const qid = Number(btn.dataset.qid);
    btn.classList.toggle("answered", state.answers[qid] !== undefined);
  });
}

function renderViolationLog(targetList) {
  targetList.innerHTML = "";
  if (state.violations.length === 0) {
    const empty = document.createElement("li");
    empty.className = "log-empty";
    empty.textContent = "Chưa có vi phạm nào.";
    targetList.appendChild(empty);
    return;
  }

  state.violations
    .slice()
    .reverse()
    .forEach((v) => {
      const li = document.createElement("li");
      li.innerHTML = `<span class="log-time">[${v.time}]</span>${v.reason}`;
      targetList.appendChild(li);
    });
}

// Violation handling
function recordViolation(reason, { showModal = true, title = "Cảnh báo vi phạm!", requireFullscreen = false } = {}) {
  if (!state.inExam) return;

  state.violations.push({
    time: nowTimeString(),
    reason,
  });

  const total = state.violations.length;
  violationCountEl.textContent = total;
  logCountEl.textContent = total;
  violationBadge.classList.toggle("has-violation", total > 0);
  renderViolationLog(violationLogEl);

  if (showModal) {
    warningTitle.textContent = title;
    warningMessage.textContent = reason;
    modalViolationCount.textContent = total;
    btnResume.textContent = requireFullscreen
      ? "Quay lại toàn màn hình & Tiếp tục"
      : "Đã hiểu & Tiếp tục làm bài";
    warningModal.classList.remove("hidden");
  } else {
    showToast(`⚠ Vi phạm #${total}: ${reason}`);
  }
}

// Anti-cheat listeners
function handleFullscreenChange() {
  if (!state.inExam || !state.modes.fullscreen) return;

  if (!isFullscreen()) {
    recordViolation(
      "Bạn đã thoát khỏi chế độ toàn màn hình. Vui lòng bật lại toàn màn hình để tiếp tục làm bài.",
      {
        showModal: true,
        title: "Phát hiện thoát toàn màn hình!",
        requireFullscreen: true,
      }
    );
  } else {
    // Đã quay lại toàn màn hình -> ẩn modal nếu đang mở
    warningModal.classList.add("hidden");
  }
}

function handleTabOrBlur(reason) {
  if (!state.inExam || !state.modes.tab) return;

  // Chống ghi nhận trùng lặp khi blur và visibilitychange bắn cùng lúc
  const now = Date.now();
  if (now - state.lastBlurViolationAt < 800) return;
  state.lastBlurViolationAt = now;

  recordViolation(reason, {
    showModal: true,
    title: "Phát hiện rời khỏi màn hình thi!",
    requireFullscreen: state.modes.fullscreen && !isFullscreen(),
  });
}

document.addEventListener("fullscreenchange", handleFullscreenChange);
document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    handleTabOrBlur("Bạn vừa chuyển sang tab khác hoặc thu nhỏ trình duyệt.");
  }
});

window.addEventListener("blur", () => {
  handleTabOrBlur("Cửa sổ làm bài vừa mất tiêu điểm (Alt+Tab hoặc bấm ra ngoài).");
});

// Input lock listeners
document.addEventListener("contextmenu", (e) => {
  if (!state.inExam || !state.modes.lock) return;
  e.preventDefault();
  recordViolation("Thao tác chuột phải bị chặn trong khi làm bài.", { showModal: false });
});

["copy", "cut", "paste"].forEach((evt) => {
  document.addEventListener(evt, (e) => {
    if (!state.inExam || !state.modes.lock) return;
    e.preventDefault();
    recordViolation(`Thao tác ${evt.toUpperCase()} bị chặn trong khi làm bài.`, { showModal: false });
  });
});

document.addEventListener("keydown", (e) => {
  if (!state.inExam || !state.modes.lock) return;

  const key = e.key.toLowerCase();
  const isDevTools =
    e.key === "F12" ||
    (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(key)) ||
    (e.ctrlKey && ["u", "c", "v", "x", "a"].includes(key));

  if (isDevTools) {
    e.preventDefault();
    recordViolation(`Phím tắt (${e.ctrlKey ? "Ctrl+" : ""}${e.shiftKey ? "Shift+" : ""}${e.key}) bị chặn.`, {
      showModal: false,
    });
  }
});

// Exam lifecycle
async function startExam() {
  state.modes = {
    fullscreen: optFullscreen.checked,
    tab: optTab.checked,
    lock: optLock.checked,
  };
  state.answers = {};
  state.violations = [];
  state.remainingSeconds = EXAM_DURATION_SECONDS;

  if (state.modes.fullscreen) {
    const ok = await enterFullscreen();
    if (!ok) {
      showToast("Trình duyệt không cho phép bật toàn màn hình tự động.");
    }
  }

  state.inExam = true;
  violationCountEl.textContent = "0";
  logCountEl.textContent = "0";
  violationBadge.classList.remove("has-violation");
  timerDisplay.textContent = formatTime(state.remainingSeconds);

  renderActiveModes();
  renderQuestions();
  renderViolationLog(violationLogEl);
  warningModal.classList.add("hidden");
  showScreen(examScreen);

  clearInterval(state.timerId);
  state.timerId = setInterval(() => {
    state.remainingSeconds -= 1;
    timerDisplay.textContent = formatTime(Math.max(0, state.remainingSeconds));
    if (state.remainingSeconds <= 0) {
      submitExam();
    }
  }, 1000);
}

async function submitExam() {
  if (!state.inExam) return;
  state.inExam = false;
  clearInterval(state.timerId);
  warningModal.classList.add("hidden");

  await exitFullscreenIfActive();

  let correct = 0;
  QUESTIONS.forEach((q) => {
    if (state.answers[q.id] === q.answer) correct += 1;
  });

  const elapsed = EXAM_DURATION_SECONDS - state.remainingSeconds;
  const percent = Math.round((correct / QUESTIONS.length) * 100);

  document.getElementById("result-score").textContent = `${correct} / ${QUESTIONS.length}`;
  document.getElementById("result-percent").textContent = `${percent}% chính xác`;
  document.getElementById("result-time").textContent = formatTime(elapsed);
  document.getElementById("result-violations").textContent = state.violations.length;

  const enabledModes = [];
  if (state.modes.fullscreen) enabledModes.push("Fullscreen");
  if (state.modes.tab) enabledModes.push("Tab/Blur");
  if (state.modes.lock) enabledModes.push("Input Lock");
  document.getElementById("result-modes").textContent =
    enabledModes.length > 0 ? enabledModes.join(", ") : "Không bật";

  renderViolationLog(document.getElementById("result-violation-log"));
  showScreen(resultScreen);
}

// Button events
btnStart.addEventListener("click", startExam);
btnSubmit.addEventListener("click", submitExam);
btnSubmitBottom.addEventListener("click", submitExam);

btnResume.addEventListener("click", async () => {
  if (state.modes.fullscreen && !isFullscreen()) {
    const ok = await enterFullscreen();
    if (ok) {
      warningModal.classList.add("hidden");
    } else {
      showToast("Vui lòng cho phép toàn màn hình để tiếp tục.");
    }
  } else {
    warningModal.classList.add("hidden");
  }
});

btnRestart.addEventListener("click", () => {
  showScreen(startScreen);
});
