const problems = [{
  id: "market-001",
  text: "你有 120 枚月光幣。先買 2 份星塵果，每份 18 枚，再買 1 盞月燈，要 32 枚。最後剩下幾枚？",
  start: 120,
  fruitPrice: 18,
  fruitCount: 2,
  lanternPrice: 32,
  answer: 52
}, {
  id: "market-002", text: "你有 150 枚月光幣。先買 3 個夢境麵包，每個 16 枚，再買 1 張星圖 42 枚。最後剩下幾枚？",
  start: 150, fruitPrice: 16, fruitCount: 3, lanternPrice: 42, answer: 60
}];
let problem = problems[0];

const $ = (id) => document.getElementById(id);
const state = { mode: "short", step: 0, score: 0, attempts: 0, hints: 0, errors: [], events: [], startedAt: 0, feedbackShown: false };
function record(type, detail = {}) {
  state.events.push({ type, at_ms: Date.now() - state.startedAt, problem_id: problem.id, ...detail });
}
function show(id) {
  document.querySelectorAll(".screen").forEach((screen) => screen.classList.remove("active"));
  $(id).classList.add("active");
}
function startGame(mode) {
  Object.assign(state, { mode, step: 0, score: 0, attempts: 0, hints: 0, errors: [], events: [], startedAt: Date.now(), feedbackShown: false, problemIndex: 0 });
  problem = problems[0];
  record("session_started", { mode });
  record("problem_opened");
  show("market-screen");
  renderStep();
}
function renderStep() {
  const isFirst = state.step === 0;
  $("step-tag").textContent = `攤位 1 / ${state.mode === "short" ? "1" : "2"}　·　解題步驟 ${isFirst ? "1" : "2"} / 2`;
  $("wallet-count").textContent = isFirst ? problem.start : problem.start - problem.fruitPrice * problem.fruitCount;
  $("score").textContent = state.score;
  $("step-number").textContent = `STEP 0${state.step + 1}`;
  $("problem-text").textContent = problem.text;
  $("step-title").textContent = isFirst ? "先算星塵果的總價" : "再算買完月燈後的餘額";
  $("step-prompt").textContent = isFirst
    ? `每份 ${problem.fruitPrice} 枚，買了 ${problem.fruitCount} 份。先選出要用的運算，再計算總價。`
    : `你有 ${problem.start - problem.fruitPrice * problem.fruitCount} 枚，月燈要 ${problem.lanternPrice} 枚。算算最後剩多少。`;
  $("operation-row").innerHTML = "";
  const choices = isFirst ? [["×", "乘法"], ["+", "加法"], ["−", "減法"], ["÷", "除法"]] : [["−", "減法"], ["+", "加法"], ["×", "乘法"], ["÷", "除法"]];
  choices.forEach(([symbol, label]) => {
    const button = document.createElement("button");
    button.className = "operation";
    button.type = "button";
    button.innerHTML = `<strong>${symbol}</strong><span>${label}</span>`;
    button.addEventListener("click", () => selectOperation(symbol, button));
    $("operation-row").appendChild(button);
  });
  $("equation").textContent = isFirst ? `${problem.fruitPrice}　□　${problem.fruitCount}　=　?` : `${problem.start} − ${problem.fruitPrice * problem.fruitCount} − ${problem.lanternPrice}　=　?`;
  $("answer-input").value = "";
  $("answer-input").disabled = true;
  $("submit-answer").disabled = true;
  $("step-feedback").textContent = "先選一個運算符號，再輸入答案。";
  $("step-feedback").className = "feedback";
  $("continue-btn").hidden = true;
  $("continue-btn").textContent = isFirst ? "完成第一步 →" : "完成任務，取得 KEY →";
  $("step-progress").style.width = isFirst ? "50%" : "85%";
  $("step-events").textContent = `已記錄 ${state.events.length} 個學習歷程`; 
  $("hint-text").hidden = true;
  state.feedbackShown = false;
}
function selectOperation(symbol, button) {
  document.querySelectorAll(".operation").forEach((item) => item.classList.remove("chosen"));
  button.classList.add("chosen");
  state.operation = symbol;
  record("operation_selected", { step: state.step + 1, operation: symbol });
  $("answer-input").disabled = false;
  $("submit-answer").disabled = false;
  $("answer-input").focus();
}
function submitAnswer() {
  if (!state.operation) return;
  const raw = $("answer-input").value.trim();
  if (!/^\d+$/.test(raw)) {
    $("step-feedback").textContent = "請輸入數字答案。";
    $("step-feedback").className = "feedback nudge";
    return;
  }
  const value = Number(raw);
  state.attempts += 1;
  const hadPriorError = state.errors.length > 0;
  const isFirst = state.step === 0;
  const correctOperation = isFirst ? state.operation === "×" : state.operation === "−";
  const correctValue = isFirst ? problem.fruitPrice * problem.fruitCount : problem.answer;
  record("step_answer_submitted", { step: state.step + 1, operation: state.operation, value, correct: correctOperation && value === correctValue });
  if (hadPriorError) record("correction_submitted", { step: state.step + 1, operation: state.operation, value, correct: correctOperation && value === correctValue });
  if (correctOperation && value === correctValue) {
    state.score += 50;
    $("score").textContent = state.score;
    record("step_completed", { step: state.step + 1, value });
    $("step-feedback").textContent = isFirst ? "算對了！兩份星塵果共 36 枚。" : "算對了！買完後還剩 52 枚月光幣。";
    $("step-feedback").className = "feedback success";
    $("continue-btn").hidden = false;
    $("answer-input").disabled = true;
    $("submit-answer").disabled = true;
    document.querySelectorAll(".operation").forEach((item) => item.disabled = true);
    $("step-progress").style.width = isFirst ? "55%" : "100%";
  } else {
    const errorType = !correctOperation ? "operation_choice" : "calculation";
    state.errors.push(errorType);
    record("error_detected", { step: state.step + 1, error_type: errorType, value, operation: state.operation });
    $("step-feedback").textContent = !correctOperation ? "看看題目中的「每份」和「幾份」，想想怎麼合成總價。" : "再檢查一次運算和數字，月光幣還留在你手上，可以再試試。";
    $("step-feedback").className = "feedback nudge";
    $("answer-input").select();
  }
  $("step-events").textContent = `已記錄 ${state.events.length} 個學習歷程`;
}
function showHint() {
  state.hints += 1;
  record("hint_opened", { step: state.step + 1, hint_level: state.hints });
  $("hint-text").hidden = false;
  $("hint-text").textContent = state.step === 0
    ? "提示：相同價錢的物品買好幾份，可以用乘法找總價。"
    : "提示：先扣掉星塵果的總價，再扣掉月燈的價錢。";
  $("step-events").textContent = `已記錄 ${state.events.length} 個學習歷程`;
}
function continueStep() {
  if (state.step === 0) {
    state.step = 1;
    state.operation = null;
    record("step_order", { completed_step: 1, next_step: 2 });
    renderStep();
  } else finishGame();
}
function finishGame() {
  if (state.mode === "full" && state.problemIndex === 0) {
    record("problem_completed", { problem_id: problem.id, score: state.score, attempts: state.attempts, hints: state.hints, errors: state.errors });
    record("key_unlocked", { problem_id: problem.id });
    state.problemIndex = 1;
    problem = problems[1];
    state.step = 0;
    state.operation = null;
    record("problem_opened", { problem_id: problem.id });
    show("market-screen");
    renderStep();
    return;
  }
  record("problem_completed", { problem_id: problem.id, score: state.score, attempts: state.attempts, hints: state.hints, errors: state.errors });
  record("key_unlocked", { problem_id: problem.id });
  record("session_completed", { duration_ms: Date.now() - state.startedAt });
  $("result-score").textContent = state.score;
  $("result-score-max").textContent = state.mode === "full" ? "/ 200" : "/ 100";
  $("result-steps").textContent = "2 / 2";
  $("result-steps").textContent = state.mode === "full" ? "4 / 4" : "2 / 2";
  $("result-attempts").textContent = state.attempts;
  $("result-hints").textContent = state.hints;
  $("result-errors").textContent = state.errors.length ? state.errors.join("、") : "尚未出錯";
  $("event-count").textContent = state.events.length;
  show("result-screen");
}
function downloadReport() {
  const report = { game: "月光市集", version: "0.3.0-prototype", mode: state.mode, problem_id: problem.id, summary: { score: state.score, attempts: state.attempts, hints: state.hints, errors: state.errors }, events: state.events };
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "moonlight-market-learning-record.json";
  link.click();
  URL.revokeObjectURL(link.href);
}
function restart() { state.step = 0; state.operation = null; show("start-screen"); }

$("short-mode").addEventListener("click", () => startGame("short"));
$("full-mode").addEventListener("click", () => startGame("full"));
$("submit-answer").addEventListener("click", submitAnswer);
$("answer-input").addEventListener("keydown", (event) => { if (event.key === "Enter") submitAnswer(); });
$("hint-btn").addEventListener("click", showHint);
$("continue-btn").addEventListener("click", continueStep);
$("report-btn").addEventListener("click", downloadReport);
$("restart-btn").addEventListener("click", restart);
document.addEventListener("keydown", (event) => { if (event.code === "Space" && !$("market-screen").classList.contains("active")) return; });
