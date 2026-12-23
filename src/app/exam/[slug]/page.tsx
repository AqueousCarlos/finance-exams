"use client";

import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CalculatorModal from "@/components/exam/CalculatorModal";
import {
  Clock,
  Eraser,
  Flag,
  XCircle,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Calculator,
  HelpCircle,
  Highlighter,
  AlertTriangle,
  Play,
  ArrowLeft,
  Lock,
  Check,
  X,
  Type,
  ShieldAlert,
  Infinity as InfinityIcon,
} from "lucide-react";

interface SanitizedOption {
  displayLabel: string;
  optionKey: string;
  raw: string;
  en: string;
  zh: string;
}

interface SanitizedQuestion {
  id: string;
  qid: number;
  sectionName: string;
  questionType: string;
  questionRaw: string;
  questionEn: string;
  questionZh: string;
  marks: number;
  difficultyLevel: number;
  options: SanitizedOption[];
}

interface ActiveExamMeta {
  id: string;
  slug: string;
  name: string;
  brandName: string;
  examMode: "TEST" | "PRACTICE";
  durationMinutes: number;
  isUnlimited: boolean;
  displayCountdown: boolean;
  allowEarlySubmit: boolean;
  allowQuestionBack: boolean;
  textHighlighter: boolean;
  questionDisplay: "ONE_PER_PAGE" | "ALL_ON_PAGE";
  mandatoryAllQuestions: boolean;
  watermark: string | null;
}

interface PreStartExamInfo {
  slug: string;
  name: string;
  brandName: string;
  durationMinutes: number;
  minPassPercentage: number;
  examMode: "TEST" | "PRACTICE";
  questionCount: number;
  requiresLogin: boolean;
  subSectionName: string | null;
}

interface ExamHeaderSettings {
  examHeaderTitle: string;
  examLogoDataUrl: string | null;
}

interface AnswerState {
  selectedKeys: string[];
  flagged: boolean;
  dropped: boolean;
  timeSpentSec: number;
}

interface PracticeCheckState {
  isCorrect: boolean;
  correctKeys: string[];
  explanation: string;
}

function formatHMS(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

function formatDurationHHMM(minutes: number): string {
  if (minutes === 0) return "Unlimited";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function cleanLineBreaks(text: string): string {
  return text.replace(/<br\s*\/?>/gi, "\n");
}

const TEXT_SIZE_PRESETS = [50, 75, 100, 125, 150, 200, 250, 300];

export default function ExamRunnerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();

  const [phase, setPhase] = useState<"intro" | "active">("intro");
  const [preInfo, setPreInfo] = useState<PreStartExamInfo | null>(null);
  const [headerSettings, setHeaderSettings] = useState<ExamHeaderSettings>({
    examHeaderTitle: "MINGNAV",
    examLogoDataUrl: null,
  });
  const [infoError, setInfoError] = useState<string | null>(null);

  const [candidateName, setCandidateName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [exam, setExam] = useState<ActiveExamMeta | null>(null);
  const [questions, setQuestions] = useState<SanitizedQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [practiceFeedback, setPracticeFeedback] = useState<
    Record<string, PracticeCheckState>
  >({});
  const [remainingSec, setRemainingSec] = useState(0);

  const [textSizePct, setTextSizePct] = useState<number>(100);
  const [securityNotice, setSecurityNotice] = useState<string | null>(null);
  const [privacyBlur, setPrivacyBlur] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackNote, setFeedbackNote] = useState("");
  const [highlightMode, setHighlightMode] = useState(false);
  const [submitWarning, setSubmitWarning] = useState<string | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;
  const questionsRef = useRef(questions);
  questionsRef.current = questions;
  const attemptIdRef = useRef(attemptId);
  attemptIdRef.current = attemptId;

  useEffect(() => {
    fetch(`/api/public/exams/${slug}/info`)
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setHeaderSettings(d.settings);
        if (d.exam) {
          setPreInfo(d.exam);
        } else {
          setInfoError(d.error || "Exam is not available.");
        }
      })
      .catch(() => setInfoError("Failed to load exam details."));
  }, [slug]);

  function triggerSecurityAlert(msg: string) {
    setSecurityNotice(msg);
    setTimeout(() => setSecurityNotice(null), 4000);
  }

  // Strict Active Exam Anti-Copy, Anti-Print, Anti-Inspect & Screenshot Deterrent
  useEffect(() => {
    if (phase !== "active") return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      triggerSecurityAlert("Right-click & web inspection are disabled during the exam.");
    };

    const handleCopyCutPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      triggerSecurityAlert("Copying, cutting, and pasting are disabled during the exam.");
    };

    const handleDragStart = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;

      // Block PrintScreen
      if (e.key === "PrintScreen") {
        e.preventDefault();
        setPrivacyBlur(true);
        triggerSecurityAlert("Screenshots are not permitted during the exam.");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText("").catch(() => {});
        }
        return;
      }

      // Block Print (Ctrl+P / Cmd+P)
      if (isCtrlOrMeta && key === "p") {
        e.preventDefault();
        triggerSecurityAlert("Printing is disabled during the exam.");
        return;
      }

      // Block Copy/Cut/SelectAll/Save/ViewSource
      if (isCtrlOrMeta && ["c", "x", "a", "s", "u"].includes(key)) {
        e.preventDefault();
        triggerSecurityAlert("Copying and source inspection are disabled during the exam.");
        return;
      }

      // Block DevTools (F12, Ctrl+Shift+I/J/C, Cmd+Option+I/J/C)
      if (
        e.key === "F12" ||
        (isCtrlOrMeta && e.shiftKey && ["i", "j", "c", "k"].includes(key)) ||
        (e.metaKey && e.altKey && ["i", "j", "c"].includes(key))
      ) {
        e.preventDefault();
        triggerSecurityAlert("Developer tools and web inspection are disabled during the exam.");
      }
    };

    const handleBeforePrint = (e: Event) => {
      e.preventDefault();
      triggerSecurityAlert("Printing is not allowed during the exam.");
    };

    const handleWindowBlur = () => {
      setPrivacyBlur(true);
    };

    const handleWindowFocus = () => {
      setPrivacyBlur(false);
    };

    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleCopyCutPaste);
    document.addEventListener("cut", handleCopyCutPaste);
    document.addEventListener("paste", handleCopyCutPaste);
    document.addEventListener("dragstart", handleDragStart);
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("beforeprint", handleBeforePrint);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleCopyCutPaste);
      document.removeEventListener("cut", handleCopyCutPaste);
      document.removeEventListener("paste", handleCopyCutPaste);
      document.removeEventListener("dragstart", handleDragStart);
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("beforeprint", handleBeforePrint);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [phase]);

  async function handleStartExam(e: React.FormEvent) {
    e.preventDefault();
    setStartError(null);
    if (!candidateName.trim()) {
      setStartError("Candidate Name is required.");
      return;
    }
    if (preInfo?.requiresLogin && (!username.trim() || !password)) {
      setStartError("Username and Password are required for this exam.");
      return;
    }

    setStarting(true);
    try {
      const res = await fetch(`/api/public/exams/${slug}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateName: candidateName.trim(),
          username: username.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStartError(data.error || "Unable to start exam.");
        return;
      }

      if (data.settings) setHeaderSettings(data.settings);
      setAttemptId(data.attempt.id);
      setExam(data.exam);
      setQuestions(data.questions);

      const initialAnswers: Record<string, AnswerState> = {};
      for (const q of data.questions as SanitizedQuestion[]) {
        initialAnswers[q.id] = {
          selectedKeys: [],
          flagged: false,
          dropped: false,
          timeSpentSec: 0,
        };
      }
      setAnswers(initialAnswers);

      if (!data.exam.isUnlimited) {
        const expMs = new Date(data.attempt.expiresAt).getTime();
        const diffSec = Math.max(1, Math.round((expMs - Date.now()) / 1000));
        setRemainingSec(diffSec);
      }
      setPhase("active");
    } catch {
      setStartError("Network error starting exam.");
    } finally {
      setStarting(false);
    }
  }

  // Countdown + per-question time tracking
  useEffect(() => {
    if (phase !== "active" || !attemptId || !exam) return;

    const timer = setInterval(() => {
      if (!exam.isUnlimited) {
        setRemainingSec((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            void finalizeSubmission();
            return 0;
          }
          return prev - 1;
        });
      }

      const activeQ = questionsRef.current[currentIndexRef.current];
      if (activeQ) {
        setAnswers((prev) => {
          const cur = prev[activeQ.id] ?? {
            selectedKeys: [],
            flagged: false,
            dropped: false,
            timeSpentSec: 0,
          };
          return {
            ...prev,
            [activeQ.id]: {
              ...cur,
              timeSpentSec: cur.timeSpentSec + 1,
            },
          };
        });
      }
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, attemptId, exam]);

  async function syncAnswerToServer(qId: string, state: AnswerState) {
    if (!attemptIdRef.current) return;
    await fetch(`/api/public/attempts/${attemptIdRef.current}/answer`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: qId,
        ...state,
      }),
    }).catch(() => {});
  }

  function updateQuestionAnswer(
    qId: string,
    updater: (prev: AnswerState) => AnswerState
  ) {
    setAnswers((prev) => {
      const current = prev[qId] ?? {
        selectedKeys: [],
        flagged: false,
        dropped: false,
        timeSpentSec: 0,
      };
      const updated = updater(current);
      void syncAnswerToServer(qId, updated);
      return { ...prev, [qId]: updated };
    });
  }

  async function selectOption(qId: string, optionKey: string) {
    updateQuestionAnswer(qId, (cur) => ({
      ...cur,
      selectedKeys: [optionKey],
      dropped: false,
    }));

    // In Practice Mode, immediately verify answer & show Explanation
    if (exam?.examMode === "PRACTICE" && attemptIdRef.current) {
      try {
        const res = await fetch(
          `/api/public/attempts/${attemptIdRef.current}/check`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              questionId: qId,
              selectedKeys: [optionKey],
            }),
          }
        );
        const data = await res.json();
        if (res.ok && Array.isArray(data.correctKeys)) {
          setPracticeFeedback((prev) => ({
            ...prev,
            [qId]: {
              isCorrect: Boolean(data.isCorrect),
              correctKeys: data.correctKeys,
              explanation: data.explanation || "",
            },
          }));
        }
      } catch {
        // Ignore transient network check error
      }
    }
  }

  function clearOption(qId: string) {
    updateQuestionAnswer(qId, (cur) => ({
      ...cur,
      selectedKeys: [],
      dropped: false,
    }));
    if (exam?.examMode === "PRACTICE") {
      setPracticeFeedback((prev) => {
        const next = { ...prev };
        delete next[qId];
        return next;
      });
    }
  }

  function toggleFlag(qId: string) {
    updateQuestionAnswer(qId, (cur) => ({
      ...cur,
      flagged: !cur.flagged,
    }));
  }

  function dropQuestion(qId: string) {
    updateQuestionAnswer(qId, (cur) => ({
      ...cur,
      selectedKeys: [],
      dropped: true,
    }));
  }

  function requestFinish() {
    setSubmitWarning(null);
    if (exam?.mandatoryAllQuestions) {
      const unanswered = questions.filter(
        (q) => (answers[q.id]?.selectedKeys.length ?? 0) === 0
      );
      if (unanswered.length > 0) {
        setSubmitWarning(
          `Mandatory setting: please answer all questions before finishing (${unanswered.length} remaining).`
        );
        return;
      }
    }
    setShowConfirmModal(true);
  }

  async function finalizeSubmission() {
    if (!attemptIdRef.current || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/public/attempts/${attemptIdRef.current}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: answersRef.current }),
        }
      );
      if (res.ok) {
        router.push(`/exam/${slug}/result/${attemptIdRef.current}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function submitInlineFeedback() {
    if (!attemptId || !feedbackNote.trim()) {
      setShowFeedbackModal(false);
      return;
    }
    await fetch(`/api/public/attempts/${attemptId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedbackText: feedbackNote.trim() }),
    });
    setFeedbackNote("");
    setShowFeedbackModal(false);
  }

  // Pre-Start Gate (Mandatory Candidate Name + Conditional Login)
  if (phase === "intro") {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        <header className="bg-[#1b9aaa] text-white h-14 px-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            {headerSettings.examLogoDataUrl && (
              <img
                src={headerSettings.examLogoDataUrl}
                alt="Exam Logo"
                className="h-8 w-auto rounded bg-white/95 p-0.5 object-contain"
              />
            )}
            <div className="font-bold text-base">
              {headerSettings.examHeaderTitle}
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-white/90 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Mock Exams
          </Link>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          {infoError ? (
            <div className="bg-white rounded-xl border border-rose-200 shadow-lg w-full max-w-md p-7 text-center">
              <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
              <h1 className="text-lg font-bold text-slate-900 mb-1">
                Examination Unavailable
              </h1>
              <p className="text-xs text-slate-600 mb-5">{infoError}</p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b9aaa] px-4 py-2 text-xs font-semibold text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Return to Exam Portal
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleStartExam}
              className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg p-7"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-[#1b9aaa] mb-1">
                {preInfo?.brandName || "MINGNAV GROUP"} ·{" "}
                {preInfo?.examMode === "PRACTICE"
                  ? "PRACTICE MODE"
                  : "MOCK EXAM"}
              </div>
              <h1 className="text-xl font-bold text-slate-900 mb-2">
                {preInfo?.name || "Ready to Start Your Mock Exam"}
              </h1>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                {preInfo?.examMode === "PRACTICE"
                  ? "Practice Mode reveals the correct answer and detailed explanation immediately after you select an option."
                  : "Test Mode includes bilingual questions, server-timed countdown, question flagging, and detailed post-exam explanations."}
              </p>

              {preInfo && (
                <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200 rounded-lg p-3 mb-5 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      {preInfo.questionCount}
                    </div>
                    <div className="text-[11px] text-slate-500">Questions</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">
                      {preInfo.durationMinutes === 0
                        ? "Unlimited"
                        : `${preInfo.durationMinutes} min`}
                    </div>
                    <div className="text-[11px] text-slate-500">Duration</div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">
                      {preInfo.minPassPercentage}%
                    </div>
                    <div className="text-[11px] text-slate-500">Pass Score</div>
                  </div>
                </div>
              )}

              {startError && (
                <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                  {startError}
                </div>
              )}

              <div className="space-y-4 mb-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Candidate Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    maxLength={80}
                    placeholder="Enter your full name (required)"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#1b9aaa]"
                  />
                </div>

                {preInfo?.requiresLogin && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <Lock className="w-3.5 h-3.5" />
                      Login Required for This Exam
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Username <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter assigned username"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#1b9aaa]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Password <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#1b9aaa]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={starting || !preInfo}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1b9aaa] hover:bg-[#157f8c] disabled:opacity-50 px-5 py-3 text-sm font-semibold text-white transition cursor-pointer"
              >
                <Play className="w-4 h-4" />
                {starting ? "Preparing Encrypted Exam..." : "Start Exam Now"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const currentState = currentQuestion ? answers[currentQuestion.id] : undefined;
  const currentPractice = currentQuestion
    ? practiceFeedback[currentQuestion.id]
    : undefined;
  const answeredCount = questions.filter(
    (q) => (answers[q.id]?.selectedKeys.length ?? 0) > 0
  ).length;
  const isLast = currentIndex === questions.length - 1;
  const scaleFactor = textSizePct / 100;

  return (
    <>
      <div className="hidden exam-print-block-msg min-h-screen items-center justify-center p-10 text-center text-lg font-bold text-rose-700">
        Printing of examination materials is strictly prohibited.
      </div>

      <div
        className="exam-no-print min-h-screen bg-[#f0f2f5] flex flex-col select-none"
        style={{ WebkitUserSelect: "none", userSelect: "none" }}
      >
        {/* Top Teal Header */}
        <header className="bg-[#1e9aa9] text-white px-4 sm:px-6 h-14 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            {headerSettings.examLogoDataUrl && (
              <img
                src={headerSettings.examLogoDataUrl}
                alt="Logo"
                className="h-8 w-auto rounded bg-white/95 p-0.5 object-contain shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="text-base font-semibold leading-tight tracking-tight truncate">
                {headerSettings.examHeaderTitle}
              </div>
              <div className="text-[11px] text-cyan-50 truncate">
                {exam?.brandName} | {exam?.name}
                {exam?.examMode === "PRACTICE" ? " (Practice Mode)" : ""}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            {exam?.isUnlimited ? (
              <>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold leading-tight">
                  <InfinityIcon className="w-4 h-4" />
                  Unlimited
                </div>
                <div className="text-[11px] text-cyan-100 leading-tight">
                  No Time Limit
                </div>
              </>
            ) : exam?.displayCountdown ? (
              <>
                <div className="inline-flex items-center gap-1.5 text-lg font-bold tabular-nums leading-tight">
                  <Clock className="w-4 h-4" />
                  {formatHMS(remainingSec)}
                </div>
                <div className="text-[11px] text-cyan-100 leading-tight">
                  Duration: {formatDurationHHMM(exam.durationMinutes)}
                </div>
              </>
            ) : null}
          </div>
        </header>

        {/* Security Notice Banner */}
        {securityNotice && (
          <div className="bg-rose-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{securityNotice}</span>
          </div>
        )}

        {/* Main Content Split */}
        <div
          className={`flex-1 max-w-[1400px] w-full mx-auto p-3 sm:p-5 flex flex-col lg:flex-row gap-4 transition ${
            privacyBlur ? "blur-md" : ""
          }`}
        >
          {/* Left: Question Panel */}
          <div className="flex-1 bg-white rounded-md border border-slate-200 shadow-sm flex flex-col relative overflow-hidden">
            {/* Dynamic Anti-Screenshot Candidate Watermark */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.045] text-2xl sm:text-3xl font-black tracking-widest rotate-[-18deg] text-slate-900">
              {exam?.watermark
                ? `${exam.watermark} · ${candidateName}`
                : `${candidateName} · MINGNAV PROTECTED`}
            </div>

            {currentQuestion && (
              <div className="bg-[#eef1f5] border-b border-slate-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 relative z-10">
                <span className="font-semibold text-slate-800">
                  Question: {currentIndex + 1} of {questions.length}
                </span>
                <span className="text-slate-500">
                  QID: {currentQuestion.qid} [{currentQuestion.marks}Mark]
                </span>
                <div className="flex items-center gap-3">
                  {exam?.textHighlighter && (
                    <button
                      type="button"
                      onClick={() => setHighlightMode(!highlightMode)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                        highlightMode
                          ? "bg-amber-100 border-amber-300 text-amber-900 font-semibold"
                          : "bg-white border-slate-300 text-slate-600"
                      }`}
                    >
                      <Highlighter className="w-3 h-3" />
                      Highlighter
                    </button>
                  )}
                  <span className="font-medium text-slate-700">
                    Section: {currentQuestion.sectionName}
                  </span>
                </div>
              </div>
            )}

            {/* Question Body (Scaled by Text Size 50% - 300%) */}
            {currentQuestion && (
              <div className="flex-1 p-4 sm:p-6 space-y-5 overflow-y-auto relative z-10">
                {submitWarning && (
                  <div className="flex items-center gap-2 rounded bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-800">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{submitWarning}</span>
                  </div>
                )}

                <div
                  style={{ fontSize: `${0.875 * scaleFactor}rem` }}
                  className="leading-relaxed text-slate-800 whitespace-pre-wrap"
                >
                  {cleanLineBreaks(currentQuestion.questionRaw)}
                </div>

                <div className="space-y-2.5 pt-2">
                  {currentQuestion.options.map((opt) => {
                    const isSelected =
                      currentState?.selectedKeys.includes(opt.optionKey) ?? false;

                    // Practice mode immediate coloring (matching Attachment 1 Page 3)
                    const isPracticeChecked = Boolean(currentPractice);
                    const isCorrectOpt =
                      isPracticeChecked &&
                      currentPractice?.correctKeys.includes(opt.optionKey);
                    const isWrongPick =
                      isPracticeChecked && isSelected && !isCorrectOpt;

                    let cardClasses =
                      "bg-white border-slate-200 hover:bg-slate-50 text-slate-800";
                    if (isPracticeChecked) {
                      if (isCorrectOpt) {
                        cardClasses =
                          "bg-[#e6f7ea] border-[#78c68d] text-emerald-950 font-medium";
                      } else if (isWrongPick) {
                        cardClasses =
                          "bg-[#fde8e8] border-[#f29b9b] text-rose-950 font-medium";
                      }
                    } else if (isSelected) {
                      cardClasses =
                        "bg-[#edf4ff] border-[#4f86f7] text-slate-900 shadow-xs";
                    }

                    return (
                      <label
                        key={opt.optionKey}
                        onClick={() =>
                          selectOption(currentQuestion.id, opt.optionKey)
                        }
                        style={{ fontSize: `${0.82 * scaleFactor}rem` }}
                        className={`flex items-start gap-3 rounded border p-3.5 leading-relaxed cursor-pointer transition ${cardClasses}`}
                      >
                        <div className="flex items-center gap-2 pt-0.5 shrink-0 font-bold">
                          {isPracticeChecked && isCorrectOpt && (
                            <Check className="w-4 h-4 text-emerald-600" />
                          )}
                          {isPracticeChecked && isWrongPick && (
                            <X className="w-4 h-4 text-rose-600" />
                          )}
                          <span>{opt.displayLabel}.</span>
                          <input
                            type="radio"
                            name={`q-${currentQuestion.id}`}
                            checked={isSelected}
                            onChange={() =>
                              selectOption(currentQuestion.id, opt.optionKey)
                            }
                            className="accent-sky-600 w-4 h-4 cursor-pointer"
                          />
                        </div>
                        <div className="whitespace-pre-wrap flex-1">
                          {cleanLineBreaks(opt.raw)}
                        </div>
                      </label>
                    );
                  })}
                </div>

                {/* Practice Mode Immediate Explanation Card (Attachment 1 Page 3) */}
                {exam?.examMode === "PRACTICE" && currentPractice && (
                  <div className="border-t border-slate-200 pt-4 mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        Explanation
                      </h3>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          currentPractice.isCorrect
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {currentPractice.isCorrect
                          ? "Correct"
                          : `Incorrect · Answer: ${currentPractice.correctKeys.join(
                              ", "
                            )}`}
                      </span>
                    </div>
                    <div
                      style={{ fontSize: `${0.8 * scaleFactor}rem` }}
                      className="bg-slate-50 border border-slate-200 rounded-md p-4 leading-relaxed text-slate-700 whitespace-pre-wrap"
                    >
                      {currentPractice.explanation ||
                        "No explanation provided for this question."}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Toolbar with Text Size (50% - 300%) */}
            {currentQuestion && (
              <div className="bg-[#f5f7fa] border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 relative z-10">
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <button
                    type="button"
                    onClick={() => clearOption(currentQuestion.id)}
                    className="inline-flex flex-col items-center gap-0.5 hover:text-slate-900 cursor-pointer"
                  >
                    <Eraser className="w-4 h-4 text-slate-500" />
                    <span className="text-[11px]">Clear</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlag(currentQuestion.id)}
                    className={`inline-flex flex-col items-center gap-0.5 cursor-pointer ${
                      currentState?.flagged
                        ? "text-rose-600 font-semibold"
                        : "hover:text-slate-900"
                    }`}
                  >
                    <Flag
                      className={`w-4 h-4 ${
                        currentState?.flagged
                          ? "fill-rose-500 text-rose-600"
                          : "text-slate-500"
                      }`}
                    />
                    <span className="text-[11px]">Flag</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => dropQuestion(currentQuestion.id)}
                    className={`inline-flex flex-col items-center gap-0.5 cursor-pointer ${
                      currentState?.dropped
                        ? "text-amber-700 font-semibold"
                        : "hover:text-slate-900"
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-slate-500" />
                    <span className="text-[11px]">Drop</span>
                  </button>

                  {/* Text Size 50% - 300% Control (Attachment 2 Page 4) */}
                  <div className="inline-flex items-center gap-1.5 border-l border-slate-300 pl-3">
                    <Type className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-[11px] font-medium text-slate-600 hidden sm:inline">
                      Text Size
                    </span>
                    <select
                      aria-label="Text Size"
                      value={textSizePct}
                      onChange={(e) => setTextSizePct(Number(e.target.value))}
                      className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      {TEXT_SIZE_PRESETS.map((pct) => (
                        <option key={pct} value={pct}>
                          {pct}%
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Center Prev / Next / Finish */}
                <div className="flex items-center gap-2">
                  {exam?.allowQuestionBack && (
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 px-4 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Previous
                    </button>
                  )}

                  {!isLast ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentIndex((i) =>
                          Math.min(questions.length - 1, i + 1)
                        )
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-100 px-5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={requestFinish}
                      className="inline-flex items-center gap-1 rounded bg-[#a61c28] hover:bg-[#8c1620] px-6 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
                    >
                      Finish
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Right tools */}
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <button
                    type="button"
                    onClick={() => setShowFeedbackModal(true)}
                    className="inline-flex flex-col items-center gap-0.5 hover:text-slate-900 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-slate-500" />
                    <span className="text-[11px]">Feedback</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCalc(!showCalc)}
                    className="inline-flex flex-col items-center gap-0.5 hover:text-slate-900 cursor-pointer"
                  >
                    <Calculator className="w-4 h-4 text-slate-500" />
                    <span className="text-[11px]">Calc</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar: Questions Grid */}
          <aside className="w-full lg:w-72 bg-white rounded-md border border-slate-200 shadow-sm p-4 flex flex-col justify-between shrink-0">
            <div>
              <div className="text-sm font-bold text-slate-800 pb-2.5 border-b border-slate-200">
                Questions
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 relative">
                <button
                  type="button"
                  onClick={() => setShowLegend(!showLegend)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="Question status legend"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
                <span>
                  Answered{" "}
                  <strong className="text-slate-900">{answeredCount}</strong>
                </span>
                {showLegend && (
                  <div className="absolute left-0 top-6 z-20 bg-white border border-slate-200 shadow-lg rounded-lg p-3 text-[11px] space-y-1.5 w-48">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-[#3b4d71] inline-block" />
                      Current Question
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-[#c5d1eb] inline-block" />
                      Answered
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />
                      Unanswered
                    </div>
                    <div className="flex items-center gap-2">
                      <Flag className="w-3 h-3 text-rose-600 fill-rose-500" />
                      Flagged for Review
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 grid grid-cols-5 lg:grid-cols-3 gap-2">
                {questions.map((q, idx) => {
                  const st = answers[q.id];
                  const isCurrent = idx === currentIndex;
                  const isAnswered = (st?.selectedKeys.length ?? 0) > 0;
                  const isFlagged = Boolean(st?.flagged);

                  return (
                    <button
                      key={q.id}
                      type="button"
                      disabled={
                        !exam?.allowQuestionBack && idx < currentIndex
                      }
                      onClick={() => setCurrentIndex(idx)}
                      className={`relative h-9 rounded text-xs font-semibold transition cursor-pointer disabled:opacity-40 ${
                        isCurrent
                          ? "bg-[#3b4d71] text-white shadow-xs"
                          : isAnswered
                          ? "bg-[#c5d1eb] text-slate-900 hover:bg-[#b2c2e4]"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <Flag className="w-2.5 h-2.5 text-rose-500 fill-rose-500 absolute top-1 right-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {exam?.allowEarlySubmit && (
              <div className="mt-6 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={requestFinish}
                  className="w-full rounded bg-[#a61c28] hover:bg-[#8c1620] py-2 text-xs font-semibold text-white transition cursor-pointer"
                >
                  Finish Exam
                </button>
              </div>
            )}
          </aside>
        </div>

        {/* Privacy Blur Overlay when window unfocused / PrintScreen */}
        {privacyBlur && (
          <div
            onClick={() => setPrivacyBlur(false)}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-6 cursor-pointer"
          >
            <div className="bg-white rounded-xl shadow-2xl max-w-md p-6 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
              <div className="text-base font-bold text-slate-900">
                Exam Screen Protected
              </div>
              <p className="text-xs text-slate-600">
                Screenshots, screen recording, and switching away from the exam window are restricted. Click anywhere to resume your exam.
              </p>
            </div>
          </div>
        )}

        {/* Confirm Finish Modal */}
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
            <div className="bg-white rounded-md shadow-2xl w-full max-w-md overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
                <span>Please confirm</span>
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="px-6 py-7 text-center">
                <p className="text-base font-medium text-slate-700">
                  Are you sure you want to finish your exam?
                </p>
                <p className="text-xs text-rose-600 mt-3">
                  Exam once finished cannot be resumed.
                </p>
              </div>
              <div className="bg-slate-50 border-t border-slate-200 px-6 py-3.5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={finalizeSubmission}
                  className="rounded bg-[#a61c28] hover:bg-[#8c1620] disabled:opacity-50 px-6 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {submitting ? "Grading..." : "Finish"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setShowConfirmModal(false)}
                  className="rounded border border-slate-300 bg-white hover:bg-slate-100 px-6 py-2 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Inline Feedback Modal */}
        {showFeedbackModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                Send Question / Exam Feedback
              </h3>
              <textarea
                rows={4}
                value={feedbackNote}
                onChange={(e) => setFeedbackNote(e.target.value)}
                placeholder="Report an issue or comment on this question..."
                className="w-full rounded border border-slate-300 p-2.5 text-xs focus:outline-none focus:border-[#1b9aaa]"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFeedbackModal(false)}
                  className="rounded border border-slate-300 px-4 py-1.5 text-xs text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitInlineFeedback}
                  className="rounded bg-[#1b9aaa] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Submit Feedback
                </button>
              </div>
            </div>
          </div>
        )}

        <CalculatorModal open={showCalc} onClose={() => setShowCalc(false)} />
      </div>
    </>
  );
}
