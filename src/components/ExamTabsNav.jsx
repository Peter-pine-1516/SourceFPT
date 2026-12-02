import { useCallback, useEffect, useRef, useState } from "react";

export function ExamTabsNav({ items, activeId, layout, onSelect }) {
  const scrollRef = useRef(null);
  const dropdownRef = useRef(null);
  const [scrollState, setScrollState] = useState({ left: false, right: false });
  const [menuOpen, setMenuOpen] = useState(false);

  const activeItem = items.find((item) => item.id === activeId) || null;

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 2) {
      setScrollState((prev) => (prev.left || prev.right ? { left: false, right: false } : prev));
      return;
    }
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft < maxScroll - 2;
    setScrollState((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    if (layout !== "list") return;
    const el = scrollRef.current;
    if (!el) return;

    updateScrollState();
    const raf = requestAnimationFrame(updateScrollState);
    el.addEventListener("scroll", updateScrollState, { passive: true });

    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
    }
    window.addEventListener("resize", updateScrollState);

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", updateScrollState);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [layout, items.length, updateScrollState]);

  useEffect(() => {
    if (layout !== "list") return;
    const el = scrollRef.current;
    if (!el) return;
    const activeBtn = el.querySelector(".tab-btn.active");
    if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
      activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [layout, activeId, items.length]);

  useEffect(() => {
    if (layout !== "dropdown") {
      setMenuOpen(false);
      return;
    }
    if (!menuOpen) return;

    function handlePointerDown(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [layout, menuOpen]);

  const scrollTabs = useCallback((direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(220, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  }, []);

  if (layout === "dropdown") {
    return (
      <div className="exam-dropdown" ref={dropdownRef}>
        <button
          type="button"
          className={`exam-dropdown-trigger${menuOpen ? " is-open" : ""}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={menuOpen}
          aria-label="Chọn bộ đề"
        >
          <span className="exam-dropdown-current">
            <span
              className={`exam-dropdown-label${!activeItem ? " is-placeholder" : ""}`}
            >
              {activeItem ? activeItem.label : "Chọn bộ đề"}
            </span>
            {activeItem && activeItem.countText ? (
              <span className="tab-count">{activeItem.countText}</span>
            ) : null}
          </span>
          <span className="exam-dropdown-caret" aria-hidden="true">
            {menuOpen ? "▴" : "▾"}
          </span>
        </button>

        {menuOpen ? (
          <div className="exam-dropdown-menu" role="listbox" aria-label="Danh sách bộ đề">
            {items.map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  className={`exam-dropdown-item${isActive ? " active" : ""}`}
                  onClick={() => {
                    onSelect(item.id);
                    setMenuOpen(false);
                  }}
                >
                  <span>{item.label}</span>
                  {item.countText ? <span className="tab-count">{item.countText}</span> : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  }

  const hasOverflow = scrollState.left || scrollState.right;

  return (
    <div className="exam-tabs-shell">
      {hasOverflow ? (
        <button
          type="button"
          className="tabs-scroll-btn"
          disabled={!scrollState.left}
          onClick={() => scrollTabs(-1)}
          aria-label="Cuộn danh sách đề sang trái"
          title="Sang trái"
        >
          ‹
        </button>
      ) : null}

      <nav className="exam-tabs" ref={scrollRef} aria-label="Chọn bộ đề">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`tab-btn${item.id === activeId ? " active" : ""}`}
            onClick={() => onSelect(item.id)}
          >
            {item.label}
            {item.countText ? <span className="tab-count">{item.countText}</span> : null}
          </button>
        ))}
      </nav>

      {hasOverflow ? (
        <button
          type="button"
          className="tabs-scroll-btn"
          disabled={!scrollState.right}
          onClick={() => scrollTabs(1)}
          aria-label="Cuộn danh sách đề sang phải"
          title="Sang phải"
        >
          ›
        </button>
      ) : null}
    </div>
  );
}
