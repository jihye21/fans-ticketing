let targetTimestamp = 0;
let isPenalty = false;
let isCompleted = false;
let historyRecords = JSON.parse(localStorage.getItem('fans_sim_history') || '[]');

// 기준이 될 가상의 정각 시간 (01시 00분 00초 000ms)
const VIRTUAL_OPEN_DATE = new Date();
VIRTUAL_OPEN_DATE.setHours(1, 0, 0, 0);
const VIRTUAL_OPEN_MS = VIRTUAL_OPEN_DATE.getTime();

// 시간 포맷 함수 (반드시 Date 객체를 받아야 함)
function formatMinSecMs(dateObj) {
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  const s = String(dateObj.getSeconds()).padStart(2, '0');
  const ms = String(dateObj.getMilliseconds()).padStart(3, '0');
  return `${m}분 ${s}초 ${ms}ms`;
}

// 타이머 초기화
function resetTimer() {
  isCompleted = false;
  isPenalty = false;
  const mode = document.getElementById('modeSelect').value;
  const nowMs = Date.now();

  if (mode === '5sec') {
    targetTimestamp = nowMs + 5000;
  } else {
    targetTimestamp = nowMs + 60000;
  }

  // 대기 상태 버튼 텍스트 초기화 (패널티 상태였다가 리셋할 때를 대비)
  const btn = document.getElementById('applyBtn');
  btn.className = 'btn-apply btn-wait';
  btn.innerText = '오픈 대기중';

  document.getElementById('targetTimeText').innerText =
    `01시 ${formatMinSecMs(VIRTUAL_OPEN_DATE)} 오픈`;
}

// 60fps 실시간 루프
function updateLoop() {
  const nowMs = Date.now();
  const diff = targetTimestamp - nowMs;

  const virtualDate = new Date(VIRTUAL_OPEN_MS - diff);
  document.getElementById('liveClock').innerText = formatMinSecMs(virtualDate);

  const btn = document.getElementById('applyBtn');

  if (!isCompleted && !isPenalty) {
    if (diff > 0) {
      btn.className = 'btn-apply btn-wait';
      btn.innerText = '오픈 대기중';
    } else {
      btn.className = 'btn-apply btn-active';
      btn.innerText = '신청하기';
    }
  }
  requestAnimationFrame(updateLoop);
}

// 신청 버튼 클릭 핸들러 (B타입 로직)
function handleApplyClick() {
  if (isCompleted || isPenalty) return;

  // ✅ 수정: Date.now()는 그 자체가 밀리초 숫자입니다.
  const clickMs = Date.now();
  const diffMs = clickMs - targetTimestamp; // 오픈 시간 대비 차이(ms)

  // 1. 오픈 전 조기 클릭 (부정 출발 패널티)
  if (diffMs < 0) {
    isPenalty = true;
    const btn = document.getElementById('applyBtn');
    btn.className = 'btn-apply btn-penalty';
    btn.innerText = '아직 신청 시간이 아닙니다! (1초 패널티)';
    setTimeout(() => {
      isPenalty = false;
    }, 1000);
    return;
  }

  // 2. 정상 신청 완료 처리
  isCompleted = true;
  const usersPerSec = parseInt(document.getElementById('difficultySelect').value, 10);
  const elapsedSec = diffMs / 1000;

  // B타입 가상 대기 순번 산출 공식
  const randomNoise = Math.floor(Math.random() * 4);
  const rank = Math.floor(elapsedSec * usersPerSec) + 1 + randomNoise;

  // ✅ 수정: 가상 정각 시간(VIRTUAL_OPEN_MS)에 지연시간(diffMs)을 더한 Date 객체 생성
  const virtualClickDate = new Date(VIRTUAL_OPEN_MS + diffMs);
  const exactTimeStr = formatMinSecMs(virtualClickDate);
  const diffTimeStr = `+${elapsedSec.toFixed(3)}초`;

  // 결과 모달 업데이트
  document.getElementById('resultRank').innerText = rank.toLocaleString();
  document.getElementById('resultExactTime').innerText = exactTimeStr;
  document.getElementById('resultDiffTime').innerText = diffTimeStr;

  const badge = document.getElementById('resultBadge');
  if (rank <= 300) {
    badge.className = 'result-status status-win';
    badge.innerText = '🎉 당첨 안정권 (선착순 300명 이내)';
  } else if (rank <= 330) {
    badge.className = 'result-status status-sub';
    badge.innerText = '⚠️ 예비 번호권 (예비 30명 이내)';
  } else {
    badge.className = 'result-status status-fail';
    badge.innerText = '😢 아쉽게 광탈 (330번 초과)';
  }

  document.getElementById('resultModal').style.display = 'flex';
  saveHistory(rank, exactTimeStr, diffTimeStr);
}

function closeModalAndReset() {
  document.getElementById('resultModal').style.display = 'none';
  resetTimer();
}

function saveHistory(rank, exactTime, diffTime) {
  historyRecords.unshift({ rank, exactTime, diffTime });
  if (historyRecords.length > 5) historyRecords.pop();
  localStorage.setItem('fans_sim_history', JSON.stringify(historyRecords));
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById('historyList');
  if (historyRecords.length === 0) {
    list.innerHTML = '<li class="history-item empty">아직 신청 기록이 없습니다.</li>';
    return;
  }
  list.innerHTML = historyRecords.map(item => `
    <li class="history-item">
      <span><strong class="highlight-pink">${item.rank.toLocaleString()}번째</strong> 대기열</span>
      <span class="history-time">${item.exactTime} (${item.diffTime})</span>
    </li>
  `).join('');
}

function clearHistory() {
  historyRecords = [];
  localStorage.removeItem('fans_sim_history');
  renderHistory();
}

// 초기 실행
resetTimer();
renderHistory();
requestAnimationFrame(updateLoop);
