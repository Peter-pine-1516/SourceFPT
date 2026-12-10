import { memo, useEffect, useState } from "react";

export function formatDurationMs(ms) {
  const safeMs = Math.max(0, Math.floor(ms || 0));
  const totalTenths = Math.floor(safeMs / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}.${tenths}`;
  }
  return `${mm}:${ss}.${tenths}`;
}

export const HardcoreBanner = memo(function HardcoreBanner({
  examTitle,
  answeredCorrect,
  totalQuestions,
  status,
  runStartAt,
  finalElapsedMs,
  bestMs,
  prevBestMs,
  isNewRecord,
  failedQuestionNumber,
  onRestart,
}) {
  const [liveElapsedMs, setLiveElapsedMs] = useState(() =>
    status === "running" && runStartAt ? Math.max(0, Date.now() - runStartAt) : finalElapsedMs
  );

  useEffect(() => {
    if (status !== "running" || !runStartAt) {
      setLiveElapsedMs(finalElapsedMs || 0);
      return;
    }

    const tick = () => {
      setLiveElapsedMs(Math.max(0, Date.now() - runStartAt));
    };
    tick();
    const timerId = setInterval(tick, 100);
    return () => clearInterval(timerId);
  }, [status, runStartAt, finalElapsedMs]);

  const displayedMs = status === "running" ? liveElapsedMs : finalElapsedMs;
  const progressPercent =
    totalQuestions > 0 ? Math.min(100, Math.round((answeredCorrect / totalQuestions) * 100)) : 0;

  return (
    <div
      className={`hc-banner${
        status === "failed" ? " is-failed" : status === "won" ? " is-won" : " is-running"
      }`}
    >
      <div className="hc-top">
        <div className="hc-info">
          <span className="hc-badge">HARDCORE</span>
          <span className="hc-exam-name">{examTitle}</span>
          <span className="hc-progress-text">
            Chuỗi đúng: <strong>{answeredCorrect}/{totalQuestions}</strong>
          </span>
        </div>

        <div className="hc-metrics">
          <div className="hc-metric-box hc-timer-box" title="Thời gian lượt làm hiện tại">
            <span className={`hc-dot${status === "running" ? " is-live" : ""}`} aria-hidden="true" />
            <span className="hc-metric-label">Thời gian</span>
            <strong className="hc-timer-value">{formatDurationMs(displayedMs)}</strong>
          </div>

          <div className="hc-metric-box hc-best-box" title="Thành tích hoàn thành 100% nhanh nhất của đề này">
            <span className="hc-metric-label">Kỷ lục</span>
            <strong className="hc-best-value">
              {typeof bestMs === "number" && bestMs > 0 ? formatDurationMs(bestMs) : "--:--.-"}
            </strong>
          </div>

          {status === "running" ? (
            <button
              type="button"
              className="hc-restart-mini"
              onClick={onRestart}
              title="Đặt lại đồng hồ và làm lại từ câu 1"
            >
              Chơi lại
            </button>
          ) : null}
        </div>
      </div>

      <div className="hc-bar-track" aria-hidden="true">
        <div className="hc-bar-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      {status === "failed" ? (
        <div className="hc-alert hc-alert-failed" role="alert">
          <div className="hc-alert-msg">
            <strong>
              Sai ở câu {failedQuestionNumber || answeredCorrect + 1}/{totalQuestions}!
            </strong>{" "}
            Chế độ Hardcore không cho phép sai — bạn bắt buộc phải làm lại từ đầu.
          </div>
          <button type="button" className="hc-action-btn is-danger" onClick={onRestart}>
            Làm lại từ đầu (Enter / Space)
          </button>
        </div>
      ) : null}

      {status === "won" ? (
        <div className="hc-alert hc-alert-won" role="status">
          <div className="hc-alert-msg">
            {isNewRecord ? <span className="hc-record-pill">KỶ LỤC MỚI</span> : null}
            <strong>
              Hoàn thành tuyệt đối {totalQuestions}/{totalQuestions} câu trong{" "}
              {formatDurationMs(finalElapsedMs)}!
            </strong>
            {isNewRecord && typeof prevBestMs === "number" && prevBestMs > 0 ? (
              <span className="hc-prev-record">
                {" "}
                (Phá kỷ lục cũ {formatDurationMs(prevBestMs)})
              </span>
            ) : null}
          </div>
          <button type="button" className="hc-action-btn is-success" onClick={onRestart}>
            Chơi lại phá kỷ lục
          </button>
        </div>
      ) : null}
    </div>
  );
});
