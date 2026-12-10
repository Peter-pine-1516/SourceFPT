import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ExamTabsNav } from "./components/ExamTabsNav";
import { formatDurationMs, HardcoreBanner } from "./components/HardcoreBanner";
import { LandingPage } from "./components/LandingPage";
import { QuestionCard } from "./components/QuestionCard";
import { StudyGuide } from "./components/StudyGuide";
import {
  buildQuestionBank,
  computeExamStats,
  getDisplayedOptions,
  getFilteredQuestions,
  isAnswerMatch,
  parseStudyGuide,
  shuffleArray,
} from "./lib/quiz";
import {
  getHardcoreStorageKey,
  loadHardcoreRecords,
  loadProgress,
  loadSubjectPrefs,
  loadTabLayout,
  loadTheme,
  saveHardcoreRecords,
  saveProgress,
  saveSubjectPrefs,
  saveTabLayout,
  saveTheme,
} from "./lib/storage";
import { getSubjectById, SUBJECTS } from "./lib/subjects";

const KEY_TO_INDEX = {
  "1": 0,
  "2": 1,
  "3": 2,
  "4": 3,
  "5": 4,
  "6": 5,
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
  F: 5,
};

function readSubjectIdFromHash() {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  const matched = getSubjectById(raw);
  return matched ? matched.id : null;
}

function SubjectWorkspace({
  subject,
  theme,
  tabLayout,
  onToggleTheme,
  onToggleTabLayout,
  onBackToHome,
}) {
  const [answers, setAnswers] = useState(() => loadProgress(subject));
  const [prefs, setPrefs] = useState(() => loadSubjectPrefs(subject));
  const [hardcoreRecords, setHardcoreRecords] = useState(() => loadHardcoreRecords(subject));

  const [hardcoreMode, setHardcoreMode] = useState(false);
  const [hardcoreAnswers, setHardcoreAnswers] = useState({});
  const [hardcoreRun, setHardcoreRun] = useState({
    status: "running",
    startAt: 0,
    finalMs: 0,
    isNewRecord: false,
    prevBestMs: null,
    failedQuestionNumber: null,
  });

  const [bankData, setBankData] = useState(null);
  const [guideMarkdown, setGuideMarkdown] = useState("");
  const [loadError, setLoadError] = useState("");
  const [isLoadingData, setIsLoadingData] = useState(true);

  const [wrongOnly, setWrongOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pendingByUid, setPendingByUid] = useState({});
  const [openImages, setOpenImages] = useState({});
  const [questionOrderMap, setQuestionOrderMap] = useState({});
  const [optionOrderMap, setOptionOrderMap] = useState({});
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);
  const autoAdvanceTimerRef = useRef(null);
  const pendingRef = useRef(pendingByUid);
  pendingRef.current = pendingByUid;
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const hardcoreAnswersRef = useRef(hardcoreAnswers);
  hardcoreAnswersRef.current = hardcoreAnswers;
  const hardcoreRunRef = useRef(hardcoreRun);
  hardcoreRunRef.current = hardcoreRun;
  const hardcoreRecordsRef = useRef(hardcoreRecords);
  hardcoreRecordsRef.current = hardcoreRecords;

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.title = `${subject.title} — Ôn tập trắc nghiệm`;
  }, [subject.title]);

  // Nạp dữ liệu đề thi (và tài liệu lý thuyết nếu môn có)
  useEffect(() => {
    let cancelled = false;
    async function loadStaticData() {
      try {
        const v = typeof __APP_DATA_VERSION__ !== "undefined" ? __APP_DATA_VERSION__ : "";
        const qs = v ? `?v=${encodeURIComponent(v)}` : "";

        const fetches = [fetch(`${subject.questionsPath}${qs}`)];
        if (subject.guidePath) {
          fetches.push(fetch(`${subject.guidePath}${qs}`));
        }

        const [qRes, gRes] = await Promise.all(fetches);
        if (!qRes.ok) throw new Error(`Không tải được dữ liệu đề thi (HTTP ${qRes.status})`);
        if (gRes && !gRes.ok) {
          throw new Error(`Không tải được tài liệu ôn tập (HTTP ${gRes.status})`);
        }

        const rawBank = await qRes.json();
        const mdText = gRes ? await gRes.text() : "";
        if (cancelled) return;

        setBankData(buildQuestionBank(rawBank));
        setGuideMarkdown(mdText);
        setLoadError("");
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Lỗi tải dữ liệu ôn tập.");
        }
      } finally {
        if (!cancelled) setIsLoadingData(false);
      }
    }
    loadStaticData();
    return () => {
      cancelled = true;
    };
  }, [subject.questionsPath, subject.guidePath]);

  // Đồng bộ tiến độ tự động nếu mở nhiều tab trên cùng trình duyệt
  useEffect(() => {
    const hcKey = getHardcoreStorageKey(subject);
    function handleStorageChange(e) {
      if (e.key === subject.progressKey) {
        setAnswers(loadProgress(subject));
      } else if (e.key === hcKey) {
        setHardcoreRecords(loadHardcoreRecords(subject));
      }
    }
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [subject]);

  const updatePrefs = useCallback(
    (updater) => {
      setPrefs((prev) => {
        const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
        saveSubjectPrefs(subject, next);
        return next;
      });
    },
    [subject]
  );

  const hasGuide = Boolean(subject.guidePath);

  const activeExamId = useMemo(() => {
    if (hasGuide && prefs.examId === "guide") return "guide";
    if (!bankData) return prefs.examId;
    return bankData.exams.some((e) => e.id === prefs.examId)
      ? prefs.examId
      : bankData.exams[0]?.id || (hasGuide ? "guide" : "");
  }, [hasGuide, prefs.examId, bankData]);

  const currentExam = useMemo(() => {
    if (!bankData || activeExamId === "guide") return null;
    return bankData.exams.find((e) => e.id === activeExamId) || null;
  }, [bankData, activeExamId]);

  const examHasTips = useMemo(() => {
    if (!bankData || !currentExam) return false;
    return currentExam.questionUids.some((uid) => Boolean(bankData.questionsByUid.get(uid)?.tip));
  }, [bankData, currentExam]);

  const effectiveAnswers = hardcoreMode ? hardcoreAnswers : answers;

  const stats = useMemo(() => {
    if (!bankData || !currentExam) {
      return { correct: 0, wrong: 0, answered: 0, total: 0, accuracyPercent: 0 };
    }
    return computeExamStats(currentExam, bankData.questionsByUid, effectiveAnswers);
  }, [bankData, currentExam, effectiveAnswers]);

  const filteredQuestions = useMemo(() => {
    if (!bankData || !currentExam) return [];
    return getFilteredQuestions(
      currentExam,
      bankData.questionsByUid,
      effectiveAnswers,
      hardcoreMode
        ? { wrongOnly: false, searchQuery: "" }
        : { wrongOnly, searchQuery: deferredSearch }
    );
  }, [bankData, currentExam, effectiveAnswers, hardcoreMode, wrongOnly, deferredSearch]);

  const orderedQuestions = useMemo(() => {
    if (!prefs.shuffleQuestions || !currentExam) return filteredQuestions;
    const savedOrder = questionOrderMap[currentExam.id];
    if (!Array.isArray(savedOrder)) return filteredQuestions;
    const rank = new Map(savedOrder.map((uid, idx) => [uid, idx]));
    return filteredQuestions
      .slice()
      .sort(
        (a, b) =>
          (rank.get(a.uid) ?? Number.MAX_SAFE_INTEGER) -
          (rank.get(b.uid) ?? Number.MAX_SAFE_INTEGER)
      );
  }, [filteredQuestions, prefs.shuffleQuestions, currentExam, questionOrderMap]);

  const parsedGuide = useMemo(() => {
    if (!hasGuide || activeExamId !== "guide") return { blocks: [], toc: [] };
    return parseStudyGuide(guideMarkdown, deferredSearch);
  }, [hasGuide, activeExamId, guideMarkdown, deferredSearch]);

  const totalGuideChapters = useMemo(() => {
    if (!hasGuide || !guideMarkdown) return 0;
    const matches = guideMarkdown.match(/^## /gm);
    return matches ? matches.length : 0;
  }, [hasGuide, guideMarkdown]);

  useEffect(() => {
    if (!prefs.shuffleQuestions || !currentExam) return;
    setQuestionOrderMap((prev) => {
      if (Array.isArray(prev[currentExam.id])) return prev;
      return { ...prev, [currentExam.id]: shuffleArray(currentExam.questionUids) };
    });
  }, [prefs.shuffleQuestions, currentExam]);

  useEffect(() => {
    if (!prefs.shuffleOptions || !bankData) return;
    setOptionOrderMap((prev) => {
      if (Object.keys(prev).length > 0) return prev;
      const next = {};
      for (const [uid, q] of bankData.questionsByUid.entries()) {
        next[uid] = shuffleArray(Object.keys(q.options).sort());
      }
      return next;
    });
  }, [prefs.shuffleOptions, bankData]);

  const safeCurrentIndex =
    orderedQuestions.length === 0
      ? 0
      : Math.min(currentIndex, orderedQuestions.length - 1);

  const startFreshHardcoreRun = useCallback(
    (examForRun, overrides = {}) => {
      clearAutoAdvance();
      const targetExam = examForRun || currentExam;
      const shouldShuffleQ =
        "shuffleQuestions" in overrides ? overrides.shuffleQuestions : prefs.shuffleQuestions;
      const shouldShuffleOpt =
        "shuffleOptions" in overrides ? overrides.shuffleOptions : prefs.shuffleOptions;

      hardcoreAnswersRef.current = {};
      setHardcoreAnswers({});
      pendingRef.current = {};
      setPendingByUid({});
      setOpenImages({});
      setCurrentIndex(0);

      if (shouldShuffleQ && targetExam) {
        setQuestionOrderMap((prev) => ({
          ...prev,
          [targetExam.id]: shuffleArray(targetExam.questionUids),
        }));
      }
      if (shouldShuffleOpt && bankData) {
        const nextOpts = {};
        for (const [uid, q] of bankData.questionsByUid.entries()) {
          nextOpts[uid] = shuffleArray(Object.keys(q.options).sort());
        }
        setOptionOrderMap(nextOpts);
      }

      const nextRun = {
        status: "running",
        startAt: Date.now(),
        finalMs: 0,
        isNewRecord: false,
        prevBestMs: null,
        failedQuestionNumber: null,
      };
      hardcoreRunRef.current = nextRun;
      setHardcoreRun(nextRun);

      if (window.scrollY > 80) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [clearAutoAdvance, currentExam, prefs.shuffleQuestions, prefs.shuffleOptions, bankData]
  );

  const handleRestartHardcore = useCallback(() => {
    startFreshHardcoreRun(currentExam);
  }, [startFreshHardcoreRun, currentExam]);

  const handleToggleHardcore = useCallback(() => {
    if (hardcoreMode) {
      clearAutoAdvance();
      setHardcoreMode(false);
      setPendingByUid({});
      return;
    }
    setHardcoreMode(true);
    setWrongOnly(false);
    startFreshHardcoreRun(currentExam);
  }, [hardcoreMode, clearAutoAdvance, startFreshHardcoreRun, currentExam]);

  const commitQuestionAnswer = useCallback(
    (q, picked) => {
      if (!hardcoreMode) {
        const nextAns = { ...answersRef.current, [q.uid]: picked };
        saveProgress(subject, nextAns);
        setAnswers(nextAns);
        return;
      }

      const expected =
        q.correctAnswer || bankData?.questionsByUid.get(q.uid)?.answer || [];
      const correct = isAnswerMatch(expected, picked);
      const nextHcAns = { ...hardcoreAnswersRef.current, [q.uid]: picked };
      hardcoreAnswersRef.current = nextHcAns;
      setHardcoreAnswers(nextHcAns);

      const elapsedMs = Math.max(
        100,
        Date.now() - (hardcoreRunRef.current.startAt || Date.now())
      );

      if (!correct) {
        clearAutoAdvance();
        const failedIdx = orderedQuestions.findIndex((item) => item.uid === q.uid);
        const failedRun = {
          ...hardcoreRunRef.current,
          status: "failed",
          finalMs: elapsedMs,
          failedQuestionNumber: failedIdx >= 0 ? failedIdx + 1 : null,
        };
        hardcoreRunRef.current = failedRun;
        setHardcoreRun(failedRun);
        return;
      }

      const totalInExam = currentExam ? currentExam.questionUids.length : 0;
      let answeredCount = 0;
      if (currentExam) {
        for (const uid of currentExam.questionUids) {
          if (Array.isArray(nextHcAns[uid]) && nextHcAns[uid].length > 0) {
            answeredCount++;
          }
        }
      }

      if (totalInExam > 0 && answeredCount >= totalInExam) {
        clearAutoAdvance();
        const prevBest = hardcoreRecordsRef.current[currentExam.id]?.bestMs ?? null;
        const isNewRecord = prevBest === null || elapsedMs < prevBest;
        if (isNewRecord) {
          const nextRecords = {
            ...hardcoreRecordsRef.current,
            [currentExam.id]: {
              bestMs: elapsedMs,
              achievedAt: Date.now(),
              questionCount: totalInExam,
            },
          };
          hardcoreRecordsRef.current = nextRecords;
          setHardcoreRecords(nextRecords);
          saveHardcoreRecords(subject, nextRecords);
        }

        const wonRun = {
          ...hardcoreRunRef.current,
          status: "won",
          finalMs: elapsedMs,
          isNewRecord,
          prevBestMs: prevBest,
          failedQuestionNumber: null,
        };
        hardcoreRunRef.current = wonRun;
        setHardcoreRun(wonRun);
        return;
      }

      if (prefs.viewMode === "single" && orderedQuestions.length > 0) {
        const curIdx = orderedQuestions.findIndex((item) => item.uid === q.uid);
        let nextIdx = -1;
        for (let step = 1; step <= orderedQuestions.length; step++) {
          const candidate = (Math.max(0, curIdx) + step) % orderedQuestions.length;
          const candUid = orderedQuestions[candidate]?.uid;
          if (candUid && !nextHcAns[candUid]) {
            nextIdx = candidate;
            break;
          }
        }
        if (nextIdx >= 0) {
          clearAutoAdvance();
          autoAdvanceTimerRef.current = setTimeout(() => {
            autoAdvanceTimerRef.current = null;
            if (hardcoreRunRef.current.status === "running") {
              setCurrentIndex(nextIdx);
              if (window.scrollY > 120) {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }
          }, 220);
        }
      }
    },
    [
      hardcoreMode,
      subject,
      bankData,
      clearAutoAdvance,
      orderedQuestions,
      currentExam,
      prefs.viewMode,
    ]
  );

  const handleSelectOption = useCallback(
    (q, origKey) => {
      if (q.attempt) return;
      if (hardcoreMode) {
        if (hardcoreRunRef.current.status !== "running") return;
      } else if (prefs.showAnswers) {
        return;
      }

      const need = q.chooseCount || 1;

      if (need === 1) {
        const picked = [String(origKey).trim().toUpperCase()];
        commitQuestionAnswer(q, picked);
        return;
      }

      const cur = new Set(pendingRef.current[q.uid] || []);
      if (cur.has(origKey)) cur.delete(origKey);
      else cur.add(origKey);
      const arr = Array.from(cur);

      if (arr.length < need) {
        setPendingByUid((prev) => ({ ...prev, [q.uid]: arr }));
        return;
      }

      const normalized = Array.from(
        new Set(arr.map((s) => String(s).trim().toUpperCase()))
      ).sort();

      setPendingByUid((prev) => {
        const nextPending = { ...prev };
        delete nextPending[q.uid];
        return nextPending;
      });
      commitQuestionAnswer(q, normalized);
    },
    [hardcoreMode, prefs.showAnswers, commitQuestionAnswer]
  );

  const handleResetQuestion = useCallback(
    (uid) => {
      const nextAns = { ...answersRef.current };
      delete nextAns[uid];
      saveProgress(subject, nextAns);
      setAnswers(nextAns);
      setPendingByUid((prev) => {
        if (!(uid in prev)) return prev;
        const next = { ...prev };
        delete next[uid];
        return next;
      });
    },
    [subject]
  );

  const handleToggleImage = useCallback((uid) => {
    setOpenImages((prev) => ({ ...prev, [uid]: !prev[uid] }));
  }, []);

  const handleResetExam = useCallback(() => {
    if (hardcoreMode) {
      startFreshHardcoreRun(currentExam);
      showToast("Đã bắt đầu lại lượt Hardcore từ đầu.");
      return;
    }
    if (!currentExam || stats.answered === 0) return;
    if (!window.confirm(`Xoá kết quả đã làm (${stats.answered} câu) của "${currentExam.title}"?`)) {
      return;
    }

    const nextAns = { ...answersRef.current };
    for (const uid of currentExam.questionUids) {
      delete nextAns[uid];
    }
    saveProgress(subject, nextAns);
    setAnswers(nextAns);
    setPendingByUid({});
    setWrongOnly(false);
    setCurrentIndex(0);
    showToast(`Đã đặt lại tiến độ của "${currentExam.shortTitle}".`);
  }, [hardcoreMode, startFreshHardcoreRun, subject, currentExam, stats.answered, showToast]);

  // Phím tắt 1-4 / A-D, Trái / Phải và Enter/Space làm lại nhanh trong Hardcore
  useEffect(() => {
    if (activeExamId === "guide") return;

    function handleKeyDown(e) {
      const tag = e.target ? e.target.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (hardcoreMode && hardcoreRun.status !== "running") {
        const isEnabledButton = tag === "BUTTON" && !e.target.disabled;
        if ((e.key === "Enter" || e.key === " ") && !isEnabledButton) {
          e.preventDefault();
          startFreshHardcoreRun(currentExam);
        }
        return;
      }

      if (prefs.viewMode !== "single") return;
      if (orderedQuestions.length === 0) return;
      const q = orderedQuestions[safeCurrentIndex];
      if (!q) return;

      const key = e.key.toUpperCase();
      const dispOpts = getDisplayedOptions(q, prefs.shuffleOptions, optionOrderMap);
      const canAnswer = hardcoreMode ? hardcoreRun.status === "running" : !prefs.showAnswers;
      if (canAnswer && key in KEY_TO_INDEX && dispOpts[KEY_TO_INDEX[key]]) {
        e.preventDefault();
        handleSelectOption(q, dispOpts[KEY_TO_INDEX[key]].origKey);
        return;
      }

      if (e.key === "ArrowRight" || e.key === " ") {
        if (safeCurrentIndex < orderedQuestions.length - 1) {
          e.preventDefault();
          clearAutoAdvance();
          setCurrentIndex(safeCurrentIndex + 1);
        }
      } else if (e.key === "ArrowLeft") {
        if (safeCurrentIndex > 0) {
          e.preventDefault();
          clearAutoAdvance();
          setCurrentIndex(safeCurrentIndex - 1);
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    activeExamId,
    hardcoreMode,
    hardcoreRun.status,
    startFreshHardcoreRun,
    currentExam,
    clearAutoAdvance,
    prefs.viewMode,
    prefs.shuffleOptions,
    prefs.showAnswers,
    orderedQuestions,
    safeCurrentIndex,
    optionOrderMap,
    handleSelectOption,
  ]);

  const isGuide = hasGuide && activeExamId === "guide";

  const tabItems = useMemo(() => {
    const list = [];
    for (const ex of bankData ? bankData.exams : []) {
      list.push({
        id: ex.id,
        label: ex.shortTitle,
        countText: String(ex.questionUids.length),
      });
    }
    return list;
  }, [bankData]);

  const handleSelectTab = useCallback(
    (tabId) => {
      updatePrefs({ examId: tabId });
      if (tabId === "guide") {
        if (hardcoreMode) {
          clearAutoAdvance();
          setHardcoreMode(false);
        }
        return;
      }
      setCurrentIndex(0);
      setWrongOnly(false);
      if (hardcoreMode) {
        const nextExam = bankData?.exams.find((e) => e.id === tabId) || null;
        startFreshHardcoreRun(nextExam);
      }
    },
    [updatePrefs, hardcoreMode, clearAutoAdvance, bankData, startFreshHardcoreRun]
  );

  const currentBestMs = currentExam ? hardcoreRecords[currentExam.id]?.bestMs ?? null : null;

  useEffect(() => {
    setMobilePanelOpen(false);
  }, [activeExamId]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-row">
            <div className="brand">
              <button
                type="button"
                className="back-home-btn"
                onClick={onBackToHome}
                title="Quay lại chọn môn học"
                aria-label="Quay lại chọn môn học"
              >
                ←
              </button>
              <span className="brand-title">{subject.title}</span>
              <span className="brand-badge">{subject.badge}</span>
              {hasGuide ? (
                <button
                  type="button"
                  className={`guide-top-btn${isGuide ? " active" : ""}`}
                  onClick={() => handleSelectTab("guide")}
                >
                  Lý thuyết
                  {totalGuideChapters > 0 ? (
                    <span className="tab-count">{totalGuideChapters} chương</span>
                  ) : null}
                </button>
              ) : null}
              <button
                type="button"
                className="layout-toggle-btn"
                onClick={onToggleTabLayout}
                title={
                  tabLayout === "list"
                    ? "Đổi thanh chọn đề sang dạng dropdown"
                    : "Đổi thanh chọn đề sang dạng danh sách 1 dòng"
                }
              >
                Đổi layout
              </button>
            </div>

            <div className="stats-bar">
              {isGuide ? (
                <span className="stat-item">
                  {subject.guideLabel} <strong>{subject.guideSubject}</strong> {subject.guideExtra}
                </span>
              ) : hardcoreMode ? (
                <>
                  <span className="stat-item stat-hardcore">
                    Chế độ: <strong>HARDCORE</strong>
                  </span>
                  <span className="stat-item stat-correct">
                    Chuỗi đúng: <strong>{stats.correct}/{stats.total}</strong>
                  </span>
                  <span className="stat-item">
                    Kỷ lục đề:{" "}
                    <strong>
                      {typeof currentBestMs === "number" && currentBestMs > 0
                        ? formatDurationMs(currentBestMs)
                        : "Chưa có"}
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <span className="stat-item stat-correct">
                    Đúng: <strong>{stats.correct}</strong>
                  </span>
                  <span className="stat-item stat-wrong">
                    Sai: <strong>{stats.wrong}</strong>
                  </span>
                  <span className="stat-item">
                    Đã làm: <strong>{stats.answered}/{stats.total}</strong>
                  </span>
                  <span className="stat-item">
                    Chính xác: <strong>{stats.accuracyPercent}%</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className={`topbar-row topbar-row-tabs layout-${tabLayout}`}>
            <ExamTabsNav
              items={tabItems}
              activeId={activeExamId}
              layout={tabLayout}
              onSelect={handleSelectTab}
            />

            <div className="toolbar-controls">
              {!isGuide ? (
                <>
                  <button
                    type="button"
                    className={`chip-btn hardcore${hardcoreMode ? " active" : ""}`}
                    disabled={!currentExam}
                    onClick={handleToggleHardcore}
                    title="Chế độ Hardcore: Đếm giờ kỷ lục nhanh nhất — sai 1 câu bắt buộc làm lại từ đầu"
                  >
                    Hardcore
                  </button>

                  <button
                    type="button"
                    className={`chip-btn${prefs.viewMode === "list" ? " active" : ""}`}
                    onClick={() =>
                      updatePrefs((prev) => ({
                        ...prev,
                        viewMode: prev.viewMode === "single" ? "list" : "single",
                      }))
                    }
                    title="Đổi chế độ hiển thị"
                  >
                    {prefs.viewMode === "single" ? "Chế độ: Từng câu" : "Chế độ: Danh sách"}
                  </button>

                  {!hardcoreMode ? (
                    <button
                      type="button"
                      className={`chip-btn${wrongOnly ? " active" : ""}`}
                      onClick={() => {
                        setWrongOnly((prev) => !prev);
                        setCurrentIndex(0);
                      }}
                      title="Chỉ hiện các câu đã chọn sai"
                    >
                      Câu sai ({stats.wrong})
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className={`chip-btn${prefs.shuffleQuestions ? " active" : ""}`}
                    onClick={() => {
                      const nextShuffle = !prefs.shuffleQuestions;
                      setQuestionOrderMap({});
                      setCurrentIndex(0);
                      updatePrefs((prev) => ({
                        ...prev,
                        shuffleQuestions: nextShuffle,
                      }));
                      if (hardcoreMode) {
                        startFreshHardcoreRun(currentExam, { shuffleQuestions: nextShuffle });
                      }
                    }}
                    title="Xáo trộn thứ tự câu hỏi"
                  >
                    Trộn câu
                  </button>

                  <button
                    type="button"
                    className={`chip-btn${prefs.shuffleOptions ? " active" : ""}`}
                    onClick={() => {
                      const nextShuffleOpt = !prefs.shuffleOptions;
                      setOptionOrderMap({});
                      updatePrefs((prev) => ({
                        ...prev,
                        shuffleOptions: nextShuffleOpt,
                      }));
                      if (hardcoreMode) {
                        startFreshHardcoreRun(currentExam, { shuffleOptions: nextShuffleOpt });
                      }
                    }}
                    title="Xáo trộn vị trí đáp án A/B/C/D"
                  >
                    Trộn đáp án
                  </button>

                  {!hardcoreMode && examHasTips ? (
                    <button
                      type="button"
                      className={`chip-btn tip-toggle${prefs.showTips ? " active" : ""}`}
                      onClick={() =>
                        updatePrefs((prev) => ({
                          ...prev,
                          showTips: !prev.showTips,
                        }))
                      }
                      title="Hiện sẵn mẹo bắt từ khoá ngay dưới đề câu hỏi trước khi chọn đáp án"
                    >
                      Hiện mẹo
                    </button>
                  ) : null}

                  {!hardcoreMode ? (
                    <button
                      type="button"
                      className={`chip-btn reveal${prefs.showAnswers ? " active" : ""}`}
                      onClick={() => {
                        if (!prefs.showAnswers && wrongOnly && stats.wrong === 0) {
                          setWrongOnly(false);
                        }
                        updatePrefs((prev) => ({
                          ...prev,
                          showAnswers: !prev.showAnswers,
                        }));
                      }}
                      title="Hiện sẵn đáp án đúng và giải thích của bộ đề mà không cần chọn trước"
                    >
                      Xem kết quả
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className="chip-btn danger"
                    onClick={handleResetExam}
                    title={
                      hardcoreMode
                        ? "Bắt đầu lại lượt Hardcore từ câu 1 (00:00.0)"
                        : "Xoá kết quả đã làm của bộ đề hiện tại"
                    }
                  >
                    Làm lại
                  </button>
                </>
              ) : null}

              <button
                type="button"
                className="chip-btn"
                onClick={onToggleTheme}
                title="Đổi giao diện Sáng / Tối"
              >
                {theme === "dark" ? "Giao diện: Sáng" : "Giao diện: Tối"}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className={`layout${!isGuide && prefs.viewMode === "single" ? " has-single-nav" : ""}`}>
        <section className="questions-col">
          {!isGuide && hardcoreMode && currentExam && !isLoadingData && !loadError ? (
            <HardcoreBanner
              examTitle={currentExam.shortTitle}
              answeredCorrect={stats.correct}
              totalQuestions={stats.total}
              status={hardcoreRun.status}
              runStartAt={hardcoreRun.startAt}
              finalElapsedMs={hardcoreRun.finalMs}
              bestMs={currentBestMs}
              prevBestMs={hardcoreRun.prevBestMs}
              isNewRecord={hardcoreRun.isNewRecord}
              failedQuestionNumber={hardcoreRun.failedQuestionNumber}
              onRestart={handleRestartHardcore}
            />
          ) : null}

          {isLoadingData ? (
            <div className="empty-state">Đang tải dữ liệu ôn tập...</div>
          ) : loadError ? (
            <div className="empty-state">Lỗi tải dữ liệu: {loadError}</div>
          ) : isGuide ? (
            <StudyGuide blocks={parsedGuide.blocks} />
          ) : orderedQuestions.length === 0 ? (
            <div className="empty-state">Không có câu hỏi nào khớp bộ lọc hiện tại.</div>
          ) : prefs.viewMode === "single" ? (
            <>
              <QuestionCard
                question={orderedQuestions[safeCurrentIndex]}
                indexInList={safeCurrentIndex}
                totalInList={orderedQuestions.length}
                displayedOptions={getDisplayedOptions(
                  orderedQuestions[safeCurrentIndex],
                  prefs.shuffleOptions,
                  optionOrderMap
                )}
                pendingPicked={pendingByUid[orderedQuestions[safeCurrentIndex].uid]}
                showAnswers={!hardcoreMode && prefs.showAnswers}
                showTips={!hardcoreMode && prefs.showTips}
                isHardcore={hardcoreMode}
                isLocked={hardcoreMode && hardcoreRun.status !== "running"}
                isImageOpen={Boolean(openImages[orderedQuestions[safeCurrentIndex].uid])}
                onSelectOption={handleSelectOption}
                onResetQuestion={handleResetQuestion}
                onHardcoreRestart={handleRestartHardcore}
                onToggleImage={handleToggleImage}
              />
              <div className="single-nav">
                <button
                  type="button"
                  className="nav-btn"
                  disabled={safeCurrentIndex === 0 || (hardcoreMode && hardcoreRun.status === "failed")}
                  onClick={() => {
                    clearAutoAdvance();
                    setCurrentIndex((i) => Math.max(0, i - 1));
                    if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  ← Câu trước
                </button>
                <span className="single-nav-pos" aria-live="polite">
                  {safeCurrentIndex + 1} / {orderedQuestions.length}
                </span>
                <button
                  type="button"
                  className="nav-btn"
                  disabled={
                    safeCurrentIndex >= orderedQuestions.length - 1 ||
                    (hardcoreMode && hardcoreRun.status === "failed")
                  }
                  onClick={() => {
                    clearAutoAdvance();
                    setCurrentIndex((i) => Math.min(orderedQuestions.length - 1, i + 1));
                    if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Câu tiếp →
                </button>
              </div>
            </>
          ) : (
            orderedQuestions.map((q, idx) => (
              <QuestionCard
                key={q.uid}
                question={q}
                indexInList={idx}
                totalInList={orderedQuestions.length}
                displayedOptions={getDisplayedOptions(q, prefs.shuffleOptions, optionOrderMap)}
                pendingPicked={pendingByUid[q.uid]}
                showAnswers={!hardcoreMode && prefs.showAnswers}
                showTips={!hardcoreMode && prefs.showTips}
                isHardcore={hardcoreMode}
                isLocked={hardcoreMode && hardcoreRun.status !== "running"}
                isImageOpen={Boolean(openImages[q.uid])}
                onSelectOption={handleSelectOption}
                onResetQuestion={handleResetQuestion}
                onHardcoreRestart={handleRestartHardcore}
                onToggleImage={handleToggleImage}
              />
            ))
          )}
        </section>

        <aside className={`sidebar${mobilePanelOpen ? " is-open" : ""}`}>
          <div className="sidebar-head">
            <input
              type="search"
              className="search-input"
              disabled={hardcoreMode}
              placeholder={
                hardcoreMode
                  ? "Đang khoá tìm kiếm ở chế độ Hardcore..."
                  : isGuide
                    ? "Tìm trong lý thuyết..."
                    : "Tìm từ khoá câu hỏi / đáp án..."
              }
              autoComplete="off"
              value={hardcoreMode ? "" : searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentIndex(0);
              }}
            />

            <button
              type="button"
              className={`chip-btn mobile-panel-toggle${mobilePanelOpen ? " active" : ""}`}
              onClick={() => setMobilePanelOpen((prev) => !prev)}
              aria-expanded={mobilePanelOpen}
            >
              <span>
                {isGuide
                  ? `Mục lục (${parsedGuide.toc.length})`
                  : `Danh sách (${orderedQuestions.length})`}
              </span>
              <span aria-hidden="true">{mobilePanelOpen ? "▴" : "▾"}</span>
            </button>
          </div>

          <div className="sidebar-body">
            <div className="palette-title">
              <span>{isGuide ? "Mục lục nhanh" : "Danh sách câu"}</span>
              <span>
                {isGuide ? `${parsedGuide.toc.length} mục` : `${orderedQuestions.length} câu`}
              </span>
            </div>

            {isGuide ? (
              <div className="toc-list">
                {parsedGuide.toc.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="toc-btn"
                    onClick={() => {
                      setMobilePanelOpen(false);
                      const el = document.getElementById(item.id);
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            ) : (
              <div className="palette-grid">
                {orderedQuestions.map((q, idx) => {
                  let cls = "p-cell";
                  if (q.attempt) {
                    cls += q.attempt.isCorrect ? " p-correct" : " p-wrong";
                  }
                  if (prefs.viewMode === "single" && idx === safeCurrentIndex) {
                    cls += " p-current";
                  }

                  return (
                    <button
                      key={q.uid}
                      type="button"
                      className={cls}
                      disabled={hardcoreMode && hardcoreRun.status === "failed"}
                      onClick={() => {
                        clearAutoAdvance();
                        setCurrentIndex(idx);
                        setMobilePanelOpen(false);
                        if (prefs.viewMode === "list") {
                          const el = document.getElementById(`qcard-${q.uid}`);
                          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                        }
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}

            {!isGuide && prefs.viewMode === "single" ? (
              <div className="shortcut-hint">
                Phím tắt: <b>1-4</b> hoặc <b>A-D</b> để chọn | Phím mũi tên <b>Trái / Phải</b> để chuyển câu
              </div>
            ) : null}
          </div>
        </aside>
      </main>

      {toast ? (
        <div className="status-toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </>
  );
}

export function App() {
  const [theme, setTheme] = useState(() => loadTheme());
  const [tabLayout, setTabLayout] = useState(() => loadTabLayout());
  const [selectedSubjectId, setSelectedSubjectId] = useState(() => readSubjectIdFromHash());

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    function handleHashChange() {
      setSelectedSubjectId(readSubjectIdFromHash());
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const selectedSubject = useMemo(
    () => getSubjectById(selectedSubjectId),
    [selectedSubjectId]
  );

  useEffect(() => {
    if (!selectedSubject) {
      document.title = "Ôn tập trắc nghiệm FE";
    }
  }, [selectedSubject]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      saveTheme(next);
      return next;
    });
  }, []);

  const handleToggleTabLayout = useCallback(() => {
    setTabLayout((prev) => {
      const next = prev === "list" ? "dropdown" : "list";
      saveTabLayout(next);
      return next;
    });
  }, []);

  const handleSelectSubject = useCallback((subjectId) => {
    setSelectedSubjectId(subjectId);
    const nextHash = `#/${subjectId}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  const handleBackToHome = useCallback(() => {
    setSelectedSubjectId(null);
    if (window.location.hash) {
      window.history.pushState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  if (!selectedSubject) {
    return (
      <LandingPage
        subjects={SUBJECTS}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSelectSubject={handleSelectSubject}
      />
    );
  }

  return (
    <SubjectWorkspace
      key={selectedSubject.id}
      subject={selectedSubject}
      theme={theme}
      tabLayout={tabLayout}
      onToggleTheme={handleToggleTheme}
      onToggleTabLayout={handleToggleTabLayout}
      onBackToHome={handleBackToHome}
    />
  );
}
