import { memo } from "react";

function NavIcon({ name }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (name) {
    case "quiz":
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="2.5" />
          <path d="M8 8h8" />
          <path d="M8 12h8" />
          <path d="M8 16h5" />
        </svg>
      );
    case "book":
      return (
        <svg {...common}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case "flame":
      return (
        <svg {...common}>
          <path d="M13 2 4.5 13h6.5l-1 9 9.5-12h-6.5l0-8z" />
        </svg>
      );
    case "layers":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="7" rx="1.5" />
          <rect x="4" y="13" width="16" height="7" rx="1.5" />
        </svg>
      );
    case "wrong":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      );
    case "shuffle":
      return (
        <svg {...common}>
          <path d="M16 3h5v5" />
          <path d="M4 20 21 3" />
          <path d="M21 16v5h-5" />
          <path d="m15 15 6 6" />
          <path d="m4 4 5 5" />
        </svg>
      );
    case "swap":
      return (
        <svg {...common}>
          <path d="M7 16V4m0 0L3 8m4-4 4 4" />
          <path d="M17 8v12m0 0 4-4m-4 4-4-4" />
        </svg>
      );
    case "bulb":
      return (
        <svg {...common}>
          <path d="M9 18h6" />
          <path d="M10 22h4" />
          <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
        </svg>
      );
    case "eye":
      return (
        <svg {...common}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "reset":
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      );
    case "layout":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18" />
          <path d="M9 21V9" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      );
    case "moon":
      return (
        <svg {...common}>
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      );
    default:
      return null;
  }
}

export const LeftNavSidebar = memo(function LeftNavSidebar({
  subject,
  hasGuide,
  isGuide,
  totalGuideChapters,
  currentExam,
  hardcoreMode,
  viewMode,
  wrongOnly,
  wrongCount,
  shuffleQuestions,
  shuffleOptions,
  examHasTips,
  showTips,
  showAnswers,
  tabLayout,
  theme,
  collapsed = false,
  onToggleCollapse,
  onBackToHome,
  onSelectQuiz,
  onSelectGuide,
  onToggleHardcore,
  onToggleViewMode,
  onToggleWrongOnly,
  onToggleShuffleQuestions,
  onToggleShuffleOptions,
  onToggleShowTips,
  onToggleShowAnswers,
  onResetExam,
  onToggleTabLayout,
  onToggleTheme,
}) {
  return (
    <aside className={`ig-nav${collapsed ? " is-collapsed" : ""}`} aria-label="Menu chức năng">
      <div className="ig-nav-brand">
        <button
          type="button"
          className="back-home-btn"
          onClick={onBackToHome}
          title="Quay lại chọn môn học"
          aria-label="Quay lại chọn môn học"
        >
          ←
        </button>
        <div className="ig-brand-text">
          <span className="brand-title">{subject.title}</span>
          <span className="ig-brand-sub">{subject.badge}</span>
        </div>
        <button
          type="button"
          className="ig-collapse-btn"
          onClick={onToggleCollapse}
          title={collapsed ? "Mở rộng thanh chức năng" : "Thu gọn thanh chức năng"}
          aria-label={collapsed ? "Mở rộng thanh chức năng" : "Thu gọn thanh chức năng"}
        >
          {collapsed ? "»" : "«"}
        </button>
        <div className="ig-brand-mobile-actions">
          <button
            type="button"
            className="ig-icon-btn"
            onClick={onToggleTabLayout}
            title={
              tabLayout === "list"
                ? "Đổi thanh chọn đề sang dropdown"
                : "Đổi thanh chọn đề sang danh sách 1 dòng"
            }
            aria-label="Đổi layout chọn đề"
          >
            <NavIcon name="layout" />
          </button>
          <button
            type="button"
            className="ig-icon-btn"
            onClick={onToggleTheme}
            title="Đổi giao diện Sáng / Tối"
            aria-label="Đổi giao diện Sáng / Tối"
          >
            <NavIcon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
      </div>

      <nav className="ig-nav-list" aria-label="Chức năng ôn tập">
        <button
          type="button"
          className={`ig-nav-item${!isGuide ? " active" : ""}`}
          onClick={onSelectQuiz}
          title="Làm bộ đề trắc nghiệm"
        >
          <span className="ig-nav-icon">
            <NavIcon name="quiz" />
          </span>
          <span className="ig-nav-label">Làm đề</span>
        </button>

        {hasGuide ? (
          <button
            type="button"
            className={`ig-nav-item${isGuide ? " active" : ""}`}
            onClick={onSelectGuide}
            title="Xem tài liệu lý thuyết"
          >
            <span className="ig-nav-icon">
              <NavIcon name="book" />
            </span>
            <span className="ig-nav-label">Lý thuyết</span>
            {totalGuideChapters > 0 ? (
              <span className="ig-nav-pill">{totalGuideChapters} ch</span>
            ) : null}
          </button>
        ) : null}

        {!isGuide ? (
          <>
            <div className="ig-nav-divider" aria-hidden="true" />

            <button
              type="button"
              className={`ig-nav-item is-hardcore${hardcoreMode ? " active" : ""}`}
              disabled={!currentExam}
              onClick={onToggleHardcore}
              title="Chế độ Hardcore: Đếm giờ kỷ lục nhanh nhất — sai 1 câu bắt buộc làm lại từ đầu"
            >
              <span className="ig-nav-icon">
                <NavIcon name="flame" />
              </span>
              <span className="ig-nav-label">Hardcore</span>
              {hardcoreMode ? <span className="ig-nav-pill is-hot">ON</span> : null}
            </button>

            <button
              type="button"
              className={`ig-nav-item${viewMode === "list" ? " active" : ""}`}
              onClick={onToggleViewMode}
              title="Đổi chế độ hiển thị Từng câu / Danh sách"
            >
              <span className="ig-nav-icon">
                <NavIcon name="layers" />
              </span>
              <span className="ig-nav-label">
                {viewMode === "single" ? "Từng câu" : "Danh sách"}
              </span>
            </button>

            {!hardcoreMode ? (
              <button
                type="button"
                className={`ig-nav-item${wrongOnly ? " active" : ""}`}
                onClick={onToggleWrongOnly}
                title="Chỉ hiện các câu đã chọn sai"
              >
                <span className="ig-nav-icon">
                  <NavIcon name="wrong" />
                </span>
                <span className="ig-nav-label">Câu sai</span>
                <span className="ig-nav-pill">{wrongCount}</span>
              </button>
            ) : null}

            <button
              type="button"
              className={`ig-nav-item${shuffleQuestions ? " active" : ""}`}
              onClick={onToggleShuffleQuestions}
              title="Xáo trộn thứ tự câu hỏi"
            >
              <span className="ig-nav-icon">
                <NavIcon name="shuffle" />
              </span>
              <span className="ig-nav-label">Trộn câu</span>
            </button>

            <button
              type="button"
              className={`ig-nav-item${shuffleOptions ? " active" : ""}`}
              onClick={onToggleShuffleOptions}
              title="Xáo trộn vị trí đáp án A/B/C/D"
            >
              <span className="ig-nav-icon">
                <NavIcon name="swap" />
              </span>
              <span className="ig-nav-label">Trộn đáp án</span>
            </button>

            {!hardcoreMode && examHasTips ? (
              <button
                type="button"
                className={`ig-nav-item is-tip${showTips ? " active" : ""}`}
                onClick={onToggleShowTips}
                title="Hiện sẵn mẹo bắt từ khoá ngay dưới đề câu hỏi trước khi chọn đáp án"
              >
                <span className="ig-nav-icon">
                  <NavIcon name="bulb" />
                </span>
                <span className="ig-nav-label">Hiện mẹo</span>
              </button>
            ) : null}

            {!hardcoreMode ? (
              <button
                type="button"
                className={`ig-nav-item is-reveal${showAnswers ? " active" : ""}`}
                onClick={onToggleShowAnswers}
                title="Hiện sẵn đáp án đúng và giải thích của bộ đề mà không cần chọn trước"
              >
                <span className="ig-nav-icon">
                  <NavIcon name="eye" />
                </span>
                <span className="ig-nav-label">Xem kết quả</span>
              </button>
            ) : null}

            <button
              type="button"
              className="ig-nav-item is-danger"
              onClick={onResetExam}
              title={
                hardcoreMode
                  ? "Bắt đầu lại lượt Hardcore từ câu 1 (00:00.0)"
                  : "Xoá kết quả đã làm của bộ đề hiện tại"
              }
            >
              <span className="ig-nav-icon">
                <NavIcon name="reset" />
              </span>
              <span className="ig-nav-label">Làm lại</span>
            </button>
          </>
        ) : null}
      </nav>

      <div className="ig-nav-footer">
        <button
          type="button"
          className="ig-nav-item"
          onClick={onToggleTabLayout}
          title={
            tabLayout === "list"
              ? "Đổi thanh chọn đề sang dạng dropdown"
              : "Đổi thanh chọn đề sang dạng danh sách 1 dòng"
          }
        >
          <span className="ig-nav-icon">
            <NavIcon name="layout" />
          </span>
          <span className="ig-nav-label">
            {tabLayout === "list" ? "Đề: Danh sách" : "Đề: Dropdown"}
          </span>
        </button>

        <button
          type="button"
          className="ig-nav-item"
          onClick={onToggleTheme}
          title="Đổi giao diện Sáng / Tối"
        >
          <span className="ig-nav-icon">
            <NavIcon name={theme === "dark" ? "sun" : "moon"} />
          </span>
          <span className="ig-nav-label">
            {theme === "dark" ? "Chế độ Sáng" : "Chế độ Tối"}
          </span>
        </button>
      </div>
    </aside>
  );
});
