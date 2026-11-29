let targetTimestamp = 0;
let isPenalty = false;
let isCompleted = false;
let historyRecords = JSON.parse(localStorage.getItem('fans_sim_history') || '[]');

// 시간 포맷 함수 (분, 초, 밀리초)
function formatMinSecMs(dateObj) {
  const m = String(dateObj.getMinutes()).padStart(2, '0');
    const s = String(dateObj.getSeconds()).padStart(2, '0');
      const ms = String(dateObj.getMilliseconds()).padStart(3, '0');
        return `${m}분 ${s}초 ${ms}ms`;
        }

        // 타이머 초기화 (5초 연습 모드 또는 매분 정각 모드)
        function resetTimer() {
          isCompleted = false;
            isPenalty = false;
              const mode = document.getElementById('modeSelect').value;
                const now = new Date();

                  if (mode === '5sec') {
                      targetTimestamp = now.getTime() + 5000;
                        } else {
                            // 다음 분 00초 000ms 설정
                                const nextMin = new Date(now);
                                    nextMin.setMinutes(now.getMinutes() + 1, 0, 0);
                                        targetTimestamp = nextMin.getTime();
                                          }

                                            const targetDate = new Date(targetTimestamp);
                                              document.getElementById('targetTimeText').innerText =
                                                  `${String(targetDate.getHours()).padStart(2, '0')}시 ${formatMinSecMs(targetDate)} 오픈`;
                                                  }

                                                  // 60fps 실시간 루프
                                                  function updateLoop() {
                                                    const now = new Date();
                                                      const nowMs = now.getTime();
                                                        document.getElementById('liveClock').innerText = formatMinSecMs(now);

                                                          const btn = document.getElementById('applyBtn');
                                                            const diff = targetTimestamp - nowMs;

                                                              if (!isCompleted && !isPenalty) {
                                                                  if (diff > 0) {
                                                                        btn.className = 'btn-apply btn-wait';
                                                                            //  btn.innerText = `신청 오픈까지 ${(diff / 1000).toFixed(2)}초 전`;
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

                                                                                                          const clickDate = new Date();
                                                                                                            const clickMs = clickDate.getTime();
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

                                                                                                                                                        // 2. 정상 신청 완료 처리 (로딩 없이 즉시 계산)
                                                                                                                                                          isCompleted = true;
                                                                                                                                                            const usersPerSec = parseInt(document.getElementById('difficultySelect').value, 10);
                                                                                                                                                              const elapsedSec = diffMs / 1000;

                                                                                                                                                                // B타입 가상 대기 순번 산출 공식: (지연시간 * 초당유입수) + 미세 랜덤 오차 + 1
                                                                                                                                                                  const randomNoise = Math.floor(Math.random() * 4);
                                                                                                                                                                    const rank = Math.floor(elapsedSec * usersPerSec) + 1 + randomNoise;

                                                                                                                                                                      const exactTimeStr = formatMinSecMs(clickDate);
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
