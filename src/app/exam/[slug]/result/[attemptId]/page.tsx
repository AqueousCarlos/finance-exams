"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import CalculatorModal from "@/components/exam/CalculatorModal";
import {
  Star,
  Check,
  X,
  Flag,
  ChevronLeft,
  ChevronRight,
  Calculator,
  LogOut,
  RotateCcw,
} from "lucide-react";

interface ResultSummary {
  discloseMode: "DO_NOT_DISCLOSE" | "SCORE_ONLY" | "DETAILED_REPORT";
  allowCandidateReview: boolean;
  attemptId: string;
  examSlug: string;
  examName: string;
  brandName: string;
  durationMinutes: number;
  accessType: string;
  candidateName: string;
  startedAt: string;
  submittedAt: string;
  timeTakenSec: number;
  totalQuestions: number;
  correctCount: number;
  partialCount: number;
  incorrectCount: number;
  unansweredCount: number;
  scoreMarks: number;
  maxMarks: number;
  negativeMarksDeducted: number;
  percentage: number;
  minPassPercentage: number;
  passed: boolean;
  resultType: string;
  rating: number | null;
}

interface ReviewItem {
  number: number;
  questionId: string;
  qid: number;
  sectionName: string;
  difficulty: string;
  marksEarned: number;
  maxMarks: number;
  timeSpentSec: number;
  flagged: boolean;
  status: "CORRECT" | "PARTIAL" | "INCORRECT" | "UNANSWERED";
  questionRaw?: string;
  options?: Array<{
    displayLabel: string;
    optionKey: string;
    raw: string;
  }>;
  selectedKeys?: string[];
  correctKeys?: string[];
  explanation?: string;
}

function formatTimeTaken(sec: number): string {
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  return `${mins}:${remSec} Minutes`;
}

function formatSecLabel(sec: number): string {
  return sec === 1 ? "1 Second" : `${sec} Seconds`;
}

export default function ExamResultPage({
  params,
}: {
  params: Promise<{ slug: string; attemptId: string }>;
}) {
  const { slug, attemptId } = use(params);
  const [summary, setSummary] = useState<ResultSummary | null>(null);
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [discloseOnly, setDiscloseOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"summary" | "analysis" | "review">(
    "summary"
  );
  const [reviewIndex, setReviewIndex] = useState(0);
  const [rating, setRating] = useState<number>(0);
  const [showCalc, setShowCalc] = useState(false);

  useEffect(() => {
    fetch(`/api/public/attempts/${attemptId}/result`)
      .then((r) => r.json())
      .then((d) => {
        if (d.discloseMode === "DO_NOT_DISCLOSE") {
          setDiscloseOnly(true);
          return;
        }
        if (d.summary) {
          setSummary(d.summary);
          setRating(d.summary.rating ?? 0);
        }
        if (Array.isArray(d.items)) {
          setItems(d.items);
        }
      })
      .finally(() => setLoading(false));
  }, [attemptId]);

  async function saveRating(stars: number) {
    setRating(stars);
    await fetch(`/api/public/attempts/${attemptId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: stars }),
    });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-500">
        Loading exam report...
      </div>
    );
  }

  if (discloseOnly) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        <header className="bg-[#1b9aaa] text-white h-14 px-6 flex items-center">
          <span className="font-bold">MINGNAV</span>
        </header>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center max-w-md">
            <h1 className="text-xl font-bold text-slate-900">
              Exam Submitted Successfully
            </h1>
            <p className="text-xs text-slate-500 mt-2">
              Your responses have been recorded. Results are not disclosed for this
              examination.
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded bg-[#1b9aaa] px-5 py-2 text-xs font-semibold text-white"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-rose-600">
        Exam result not found.
      </div>
    );
  }

  // Stage 3: Question-by-Question Review (Page 8)
  if (view === "review" && items[reviewIndex]) {
    const q = items[reviewIndex];
    return (
      <div className="min-h-screen bg-[#f0f2f5] flex flex-col">
        <header className="bg-[#1e9aa9] text-white px-4 sm:px-6 h-14 flex items-center justify-between shadow-sm">
          <div>
            <div className="text-base font-semibold leading-tight">MINGNAV</div>
            <div className="text-[11px] text-cyan-50">
              {summary.brandName} | {summary.examName}
            </div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold leading-tight">Stopped</div>
            <div className="text-[11px] text-cyan-100">
              Duration:{" "}
              {summary.durationMinutes === 0
                ? "Unlimited"
                : `${String(Math.floor(summary.durationMinutes / 60)).padStart(
                    2,
                    "0"
                  )}:${String(summary.durationMinutes % 60).padStart(2, "0")}`}
            </div>
          </div>
        </header>

        <div className="flex-1 max-w-[1400px] w-full mx-auto p-3 sm:p-5 flex flex-col lg:flex-row gap-4">
          <div className="flex-1 bg-white rounded-md border border-slate-200 shadow-sm flex flex-col overflow-hidden">
            <div className="bg-[#eef1f5] border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                Question: {q.number} of {items.length}
              </span>
              <span>
                QID: {q.qid} [{q.maxMarks}Mark]
              </span>
              <span className="font-medium text-slate-700">
                Section: {q.sectionName}
              </span>
            </div>

            <div className="flex-1 p-5 sm:p-6 space-y-5 overflow-y-auto">
              <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {(q.questionRaw || "").replace(/<br\s*\/?>/gi, "\n")}
              </div>

              <div className="space-y-2.5">
                {q.options?.map((opt) => {
                  const isUserPick = q.selectedKeys?.includes(opt.optionKey);
                  const isCorrectOpt = q.correctKeys?.includes(opt.optionKey);

                  let cardStyle =
                    "bg-white border-slate-200 text-slate-800";
                  if (isCorrectOpt) {
                    cardStyle =
                      "bg-[#d4edda] border-[#8fd19e] text-emerald-950 font-medium";
                  } else if (isUserPick && !isCorrectOpt) {
                    cardStyle =
                      "bg-[#f8d7da] border-[#f1aeb5] text-rose-950 font-medium";
                  }

                  return (
                    <div
                      key={opt.optionKey}
                      className={`flex items-start gap-3 rounded border p-3.5 text-xs sm:text-[13px] leading-relaxed ${cardStyle}`}
                    >
                      <div className="flex items-center gap-1.5 pt-0.5 shrink-0 font-bold">
                        {isCorrectOpt ? (
                          <Check className="w-4 h-4 text-emerald-700" />
                        ) : isUserPick ? (
                          <X className="w-4 h-4 text-rose-700" />
                        ) : (
                          <span className="w-4 inline-block" />
                        )}
                        <span>{opt.displayLabel}.</span>
                      </div>
                      <div className="whitespace-pre-wrap flex-1">
                        {opt.raw.replace(/<br\s*\/?>/gi, "\n")}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation Box matching Page 8 */}
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-sm font-bold text-slate-900 mb-2">
                  Explanation
                </h3>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-xs sm:text-[13px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {q.explanation || "No explanation available for this question."}
                </div>
              </div>
            </div>

            <div className="bg-[#f5f7fa] border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setView("analysis")}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 px-4 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Exit
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={reviewIndex === 0}
                  onClick={() => setReviewIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 px-4 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={reviewIndex === items.length - 1}
                  onClick={() =>
                    setReviewIndex((i) => Math.min(items.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 px-5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowCalc(!showCalc)}
                className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <Calculator className="w-4 h-4" />
                Calc
              </button>
            </div>
          </div>

          {/* Right Question Grid with Correct / Incorrect markers */}
          <aside className="w-full lg:w-72 bg-white rounded-md border border-slate-200 shadow-sm p-4 shrink-0">
            <div className="text-sm font-bold text-slate-800 pb-2.5 border-b border-slate-200">
              Questions
            </div>
            <div className="mt-2.5 text-xs text-slate-600 text-right">
              Answered <strong>{items.length - summary.unansweredCount}</strong>
            </div>
            <div className="mt-4 grid grid-cols-5 lg:grid-cols-3 gap-2">
              {items.map((item, idx) => (
                <button
                  key={item.questionId}
                  type="button"
                  onClick={() => setReviewIndex(idx)}
                  className={`relative h-9 rounded text-xs font-semibold transition cursor-pointer ${
                    idx === reviewIndex
                      ? "bg-[#3b4d71] text-white"
                      : "bg-[#c5d1eb] text-slate-900 hover:bg-[#b2c2e4]"
                  }`}
                >
                  {item.number}
                  {item.status === "CORRECT" ? (
                    <Check className="w-3 h-3 text-emerald-600 absolute top-1 right-1" />
                  ) : (
                    <X className="w-3 h-3 text-rose-600 absolute top-1 right-1" />
                  )}
                </button>
              ))}
            </div>
          </aside>
        </div>

        <CalculatorModal open={showCalc} onClose={() => setShowCalc(false)} />
      </div>
    );
  }

  // Stage 2: Analysis Dashboard + Breakdown Table (Page 7)
  if (view === "analysis") {
    const correctPct =
      summary.totalQuestions > 0
        ? (summary.correctCount / summary.totalQuestions) * 100
        : 0;
    const partialPct =
      summary.totalQuestions > 0
        ? (summary.partialCount / summary.totalQuestions) * 100
        : 0;
    const incorrectPct =
      summary.totalQuestions > 0
        ? (summary.incorrectCount / summary.totalQuestions) * 100
        : 0;

    return (
      <div className="min-h-screen bg-[#f4f6f9] flex flex-col">
        <header className="bg-[#1e9aa9] text-white px-6 h-14 flex items-center justify-between shadow-sm">
          <span className="text-base font-semibold">MINGNAV</span>
          <div className="flex items-center gap-3 text-xs">
            <Link
              href={`/exam/${slug}`}
              className="inline-flex items-center gap-1 rounded bg-white/15 hover:bg-white/25 px-3 py-1.5 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake Exam
            </Link>
            <Link
              href="/"
              className="rounded bg-white/15 hover:bg-white/25 px-3 py-1.5 font-medium"
            >
              All Exams
            </Link>
          </div>
        </header>

        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
          <div className="bg-white rounded-md border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-5">
              <h1 className="text-base font-bold text-slate-800">
                Review Exam
              </h1>
              <button
                type="button"
                onClick={() => setView("summary")}
                className="text-xs text-sky-600 hover:underline cursor-pointer"
              >
                ← Back to Result Summary
              </button>
            </div>

            <div className="text-center mb-6">
              <div className="text-sm font-semibold text-slate-600">
                {summary.examName}
              </div>
              <div className="text-sm font-bold text-slate-800 mt-1">
                Your Score{" "}
                <span className="text-lg text-slate-900">
                  {summary.percentage}%
                </span>
              </div>

              <div className="max-w-lg mx-auto mt-3">
                <div className="w-full h-5 bg-slate-100 rounded-sm overflow-hidden border border-slate-200">
                  <div
                    className={`h-full transition-all ${
                      summary.passed ? "bg-emerald-500" : "bg-[#e74c3c]"
                    }`}
                    style={{ width: `${Math.min(100, summary.percentage)}%` }}
                  />
                </div>
                <div className="mt-2">
                  <span
                    className={`inline-block rounded px-2.5 py-0.5 text-[11px] font-bold text-white ${
                      summary.passed ? "bg-emerald-600" : "bg-amber-600"
                    }`}
                  >
                    {summary.passed ? "Pass" : "Fail"}
                  </span>
                </div>
              </div>
            </div>

            {/* 3-Column Metrics + Donut Chart matching Page 7 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center pt-4 border-t border-slate-100">
              <div className="space-y-3 text-xs">
                <div>
                  <div className="text-lg font-bold text-slate-800">
                    {summary.totalQuestions}
                  </div>
                  <div className="text-slate-500">Total Questions</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-slate-800">
                    {summary.scoreMarks}/{summary.maxMarks}
                  </div>
                  <div className="text-slate-500">Marks/Points/Grades</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-slate-800">
                    {summary.negativeMarksDeducted}%
                  </div>
                  <div className="text-slate-500">Negative Mark</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-slate-800">
                    {formatTimeTaken(summary.timeTakenSec)}
                  </div>
                  <div className="text-slate-500">Time Taken</div>
                </div>
              </div>

              {/* SVG Donut Chart */}
              <div className="flex justify-center">
                <div className="relative w-36 h-36">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="transparent"
                      stroke="#e2e8f0"
                      strokeWidth="5.5"
                    />
                    {/* Incorrect */}
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="transparent"
                      stroke="#f39c12"
                      strokeWidth="5.5"
                      strokeDasharray={`${incorrectPct} ${100 - incorrectPct}`}
                      strokeDashoffset={0}
                      pathLength={100}
                    />
                    {/* Partial */}
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="transparent"
                      stroke="#3498db"
                      strokeWidth="5.5"
                      strokeDasharray={`${partialPct} ${100 - partialPct}`}
                      strokeDashoffset={-incorrectPct}
                      pathLength={100}
                    />
                    {/* Correct */}
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="transparent"
                      stroke="#2ecc71"
                      strokeWidth="5.5"
                      strokeDasharray={`${correctPct} ${100 - correctPct}`}
                      strokeDashoffset={-(incorrectPct + partialPct)}
                      pathLength={100}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-800">
                    {summary.percentage}%
                  </div>
                </div>
              </div>

              {/* Correct / Partially / Incorrect / Unanswered */}
              <div className="space-y-3 text-xs">
                <div className="border-l-4 border-emerald-500 pl-3">
                  <div className="text-base font-bold text-slate-800">
                    {summary.correctCount}
                  </div>
                  <div className="text-slate-500">Correct</div>
                </div>
                <div className="border-l-4 border-sky-500 pl-3">
                  <div className="text-base font-bold text-slate-800">
                    {summary.partialCount}
                  </div>
                  <div className="text-slate-500">Partially Correct</div>
                </div>
                <div className="border-l-4 border-amber-500 pl-3">
                  <div className="text-base font-bold text-slate-800">
                    {summary.incorrectCount}
                  </div>
                  <div className="text-slate-500">Incorrect</div>
                </div>
                <div className="border-l-4 border-slate-300 pl-3">
                  <div className="text-base font-bold text-slate-800">
                    {summary.unansweredCount}
                  </div>
                  <div className="text-slate-500">Unanswered</div>
                </div>
              </div>

              {/* Metadata */}
              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="font-semibold text-slate-800">
                    {summary.brandName}
                  </div>
                  <div className="text-slate-500">{summary.accessType}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-800">
                    {new Date(summary.startedAt).toLocaleString()}
                  </div>
                  <div className="text-slate-500">Start Time</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-800">
                    {new Date(summary.submittedAt).toLocaleString()}
                  </div>
                  <div className="text-slate-500">End Time</div>
                </div>
              </div>
            </div>
          </div>

          {/* Per-Question Breakdown Table matching Page 7 bottom */}
          {items.length > 0 && (
            <div className="bg-white rounded-md border border-slate-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-center text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Number</th>
                      <th className="px-4 py-3 font-semibold">QID</th>
                      <th className="px-4 py-3 font-semibold">Answer Status</th>
                      <th className="px-4 py-3 font-semibold">Difficulty</th>
                      <th className="px-4 py-3 font-semibold">Marks</th>
                      <th className="px-4 py-3 font-semibold">Section</th>
                      <th className="px-4 py-3 font-semibold">Time Spent</th>
                      <th className="px-4 py-3 font-semibold">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item, idx) => (
                      <tr key={item.questionId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {item.number}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{item.qid}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center justify-center gap-1">
                            {item.status === "CORRECT" ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <X className="w-4 h-4 text-rose-600" />
                            )}
                            {item.flagged && (
                              <Flag className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-block rounded bg-amber-400/90 text-white px-2 py-0.5 text-[10px] font-bold">
                            {item.difficulty}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {item.marksEarned}/{item.maxMarks}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {item.sectionName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {formatSecLabel(item.timeSpentSec)}
                        </td>
                        <td className="px-4 py-3">
                          {summary.allowCandidateReview ? (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewIndex(idx);
                                setView("review");
                              }}
                              className="text-sky-600 hover:text-sky-800 font-semibold cursor-pointer"
                            >
                              Review
                            </button>
                          ) : (
                            <span className="text-slate-400">Disabled</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Stage 1: Report the exam result - 1 (Page 6 bottom)
  return (
    <div className="min-h-screen bg-[#f4f6f9] flex flex-col">
      <header className="bg-[#1e9aa9] text-white px-6 h-14 flex items-center justify-between shadow-sm">
        <span className="text-base font-semibold">MINGNAV</span>
        <Link
          href="/"
          className="text-xs text-white/90 hover:text-white font-medium"
        >
          Back to Exam Portal
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="bg-white rounded-md border border-slate-200 shadow-sm w-full max-w-2xl px-8 py-12 text-center">
          <h1 className="text-2xl font-normal text-slate-600">
            You have completed your exam
          </h1>
          <div className="text-sm font-medium text-slate-500 mt-1.5">
            {summary.examName}
          </div>

          <div className="mt-8">
            <div
              className={`text-lg font-medium ${
                summary.passed ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {summary.passed ? "Pass" : "Fail"}
            </div>
            <div className="w-40 mx-auto h-3 bg-slate-100 rounded-full overflow-hidden mt-2 mb-3">
              <div
                className={`h-full ${
                  summary.passed ? "bg-emerald-500" : "bg-[#e74c3c]"
                }`}
                style={{ width: `${Math.min(100, summary.percentage)}%` }}
              />
            </div>

            <div className="text-5xl font-bold text-slate-900 tabular-nums">
              {summary.percentage}%
            </div>
            <div className="text-xs text-slate-500 mt-2">
              Total Time Taken: {formatTimeTaken(summary.timeTakenSec)}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            {summary.discloseMode === "DETAILED_REPORT" && (
              <button
                type="button"
                onClick={() => setView("analysis")}
                className="rounded bg-[#262b38] hover:bg-[#191d27] px-6 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                Analysis
              </button>
            )}
            <Link
              href={`/exam/${slug}`}
              className="rounded border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2 text-xs font-medium text-slate-700 transition"
            >
              Retake Exam
            </Link>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-100">
            <div className="text-xs text-slate-500 mb-2">
              How was your exam?
            </div>
            <div className="flex items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => saveRating(star)}
                  className="p-1 cursor-pointer transition hover:scale-110"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating
                        ? "text-amber-400 fill-amber-400"
                        : "text-slate-200 fill-slate-200"
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="flex justify-between w-40 mx-auto text-[11px] text-slate-400 mt-1">
              <span>Terrible</span>
              <span>Excellent</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
