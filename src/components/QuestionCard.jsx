import { memo } from "react";

const EMPTY_LIST = [];

export const QuestionCard = memo(function QuestionCard({
  question,
  indexInList,
  totalInList,
  displayedOptions,
  pendingPicked,
  showAnswers = false,
  showTips = false,
  isHardcore = false,
  isLocked = false,
  isImageOpen,
  onSelectOption,
  onResetQuestion,
  onHardcoreRestart,
  onToggleImage,
}) {
  const attempt = question.attempt;
  const isRevealed = Boolean(attempt) || showAnswers;
  const correctAnswer = attempt ? attempt.correctAnswer : question.correctAnswer || EMPTY_LIST;
  const tip = question.tip || "";
  const explanation = attempt ? attempt.explanation : question.explanation;
  const imageUrl = attempt ? attempt.imageUrl : question.imageUrl;
  const pending = pendingPicked || EMPTY_LIST;
  const need = question.chooseCount || 1;

  const origToDisplay = {};
  for (const o of displayedOptions) {
    origToDisplay[o.origKey] = o.displayLabel;
  }

  const sourceLabel =
    question.sources && question.sources.length > 1
      ? `${question.sources[0]} - lặp ${question.sources.length} đề`
      : `${question.examTitle} - #${question.number}`;

  const correctLabels = isRevealed
    ? correctAnswer.map((k) => origToDisplay[k] || k).join(", ")
    : "";

  return (
    <article className="q-card" id={`qcard-${question.uid}`}>
      <div className="q-meta">
        <div className="q-meta-left">
          <span className="q-num">
            Câu {indexInList + 1}/{totalInList}
          </span>
          <span className="q-badge" title={(question.sources || []).join(", ")}>
            {sourceLabel}
          </span>
          {need > 1 ? <span className="q-badge multi">Chọn {need} đáp án</span> : null}
        </div>
      </div>

      <div className="q-stem">{question.question}</div>

      {question.code ? (
        <pre className="q-code">
          <code>{question.code}</code>
        </pre>
      ) : null}

      {question.image ? (
        <div className="q-figure">
          <img src={question.image} alt={`Minh hoạ câu ${question.number}`} loading="lazy" />
        </div>
      ) : null}

      {!isRevealed && showTips && tip ? (
        <div className="q-tip-box">
          <span className="fb-tip-badge">Mẹo nhớ</span>
          <span className="fb-tip-text">{tip}</span>
        </div>
      ) : null}

      <div className="options-list">
        {displayedOptions.map((opt) => {
          let cls = "opt-btn";
          let mark = "";

          if (isRevealed) {
            const isTrue = correctAnswer.includes(opt.origKey);
            const wasPicked = attempt ? attempt.picked.includes(opt.origKey) : false;
            if (isTrue) {
              cls += " is-correct";
            } else if (wasPicked) {
              cls += " is-wrong";
            } else {
              cls += " is-dimmed";
            }
          } else if (pending.includes(opt.origKey)) {
            cls += " pending-selected";
            mark = "Đã chọn";
          }

          return (
            <button
              key={opt.origKey}
              type="button"
              className={cls}
              disabled={isRevealed || isLocked}
              onClick={() => onSelectOption(question, opt.origKey)}
            >
              <span className="opt-key">{opt.displayLabel}</span>
              <span className="opt-text">{opt.text}</span>
              {mark ? <span className="opt-mark">{mark}</span> : null}
            </button>
          );
        })}
      </div>

      {isRevealed ? (
        <div className={`feedback ${!attempt || attempt.isCorrect ? "fb-correct" : "fb-wrong"}`}>
          <div className="fb-header">
            <span className={!attempt || attempt.isCorrect ? "fb-status-correct" : "fb-status-wrong"}>
              {!attempt
                ? `Đáp án đúng: ${correctLabels}`
                : attempt.isCorrect
                  ? "Chính xác"
                  : isHardcore
                    ? `Sai ở câu ${indexInList + 1}/${totalInList} — Đáp án đúng: ${correctLabels}`
                    : `Chưa đúng — Đáp án đúng: ${correctLabels}`}
            </span>
          </div>
          {tip ? (
            <div className="fb-tip">
              <span className="fb-tip-badge">Mẹo nhớ</span>
              <span className="fb-tip-text">{tip}</span>
            </div>
          ) : null}
          {explanation ? <div className="fb-explain">{explanation}</div> : null}
          {(!isHardcore && attempt) ||
          (isHardcore && attempt && !attempt.isCorrect && onHardcoreRestart) ||
          imageUrl ? (
            <div className="fb-actions">
              {!isHardcore && attempt ? (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => onResetQuestion(question.uid)}
                >
                  Làm lại câu này
                </button>
              ) : null}
              {isHardcore && attempt && !attempt.isCorrect && onHardcoreRestart ? (
                <button
                  type="button"
                  className="hc-inline-restart-btn"
                  onClick={onHardcoreRestart}
                >
                  Làm lại từ đầu (Enter / Space)
                </button>
              ) : null}
              {imageUrl ? (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => onToggleImage(question.uid)}
                >
                  {isImageOpen ? "Ẩn ảnh đề gốc" : "Xem ảnh đề gốc"}
                </button>
              ) : null}
            </div>
          ) : null}
          {isImageOpen && imageUrl ? (
            <div className="orig-img-wrap">
              <a
                href={imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="orig-img-link"
                title="Mở ảnh gốc kích thước đầy đủ trong tab mới"
              >
                <img
                  src={imageUrl}
                  alt={`Ảnh gốc câu ${question.number}`}
                  loading="lazy"
                />
              </a>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
});
