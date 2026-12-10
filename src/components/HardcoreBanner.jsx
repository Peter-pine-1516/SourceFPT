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

export const HardcoreHud = memo(function HardcoreHud({
  answeredCorrect,
  totalQuestions,
  status,
  runStartAt,
  finalElapsedMs,
  bestMs,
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

  return (
    <div className="hc-hud">
      <span className="stat-item stat-correct">
        Chuỗi: <strong>{answeredCorrect}/{totalQuestions}</strong>
      </span>

      <span
        className={`hc-pill hc-timer${
          status === "failed" ? " is-failed" : status === "won" ? " is-won" : ""
        }`}
        title="Thời gian lượt làm hiện tại"
      >
        <span className={`hc-dot${status === "running" ? " is-live" : ""}`} aria-hidden="true" />
        <strong className="hc-timer-value">{formatDurationMs(displayedMs)}</strong>
      </span>

      <span className="hc-pill hc-best" title="Thành tích hoàn thành 100% nhanh nhất của đề này">
        <span className="hc-metric-label">Kỷ lục</span>
        <strong className="hc-best-value">
          {typeof bestMs === "number" && bestMs > 0 ? formatDurationMs(bestMs) : "--:--.-"}
        </strong>
      </span>
    </div>
  );
});

export const HardcoreVictoryCard = memo(function HardcoreVictoryCard({
  examTitle,
  totalQuestions,
  finalElapsedMs,
  prevBestMs,
  isNewRecord,
  onRestart,
}) {
  return (
    <div className="hc-victory-card" role="status">
      <div className="hc-victory-main">
        <div className="hc-victory-title-row">
          {isNewRecord ? <span className="hc-record-pill">KỶ LỤC MỚI</span> : null}
          <span className="hc-victory-exam">{examTitle}</span>
        </div>
        <div className="hc-victory-desc">
          Hoàn thành tuyệt đối{" "}
          <strong>
            {totalQuestions}/{totalQuestions}
          </strong>{" "}
          câu trong <strong>{formatDurationMs(finalElapsedMs)}</strong>
          {isNewRecord && typeof prevBestMs === "number" && prevBestMs > 0 ? (
            <span className="hc-prev-record">
              {" "}
              (nhanh hơn kỷ lục cũ {formatDurationMs(prevBestMs)})
            </span>
          ) : null}
        </div>
      </div>

      <button type="button" className="hc-action-btn is-success" onClick={onRestart}>
        Chơi lại phá kỷ lục
      </button>
    </div>
  );
});
