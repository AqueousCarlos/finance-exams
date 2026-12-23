"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { List, CheckCircle2, AlertCircle, Lock } from "lucide-react";

interface SectionOption {
  id: string;
  name: string;
  mainSection?: { id: string; name: string } | null;
  _count: { questions: number };
}

interface CandidateUserOption {
  id: string;
  username: string;
  fullName: string;
  isActive: boolean;
}

export interface ExamInitialData {
  id?: string;
  name: string;
  brandName: string;
  status: "DRAFT" | "PUBLISHED" | "ENDED" | "ARCHIVED";
  requiresLogin: boolean;
  allowedCandidateIds: string[];
  durationMinutes: number;
  negativeMarksMode: "DO_NOT_APPLY" | "APPLY_PERCENTAGE";
  questionPickingMode: "AUTO_PICK" | "MANUAL_PICK" | "ALL_IN_SECTION";
  autoPickCount: number;
  sectionIds: string[];
  allowEarlySubmit: boolean;
  availabilityType: "ALWAYS" | "SPECIFIC_TIME";
  availableFrom: string;
  availableTo: string;
  dailySlotEnabled: boolean;
  displayCountdown: boolean;
  assignTo: "LINKS" | "GROUPS" | "SERIES";
  allowPartialMarks: boolean;
  showResultIn: "PERCENTAGE" | "MARKS";
  resultType: "PASS_FAIL" | "SCORE_ONLY";
  minPassPercentage: number;
  examMode: "TEST" | "PRACTICE";
  allowQuestionBack: boolean;
  allowSectionBack: boolean;
  disabilityAllowance: boolean;
  certificateEnabled: boolean;
  displayResults: "DO_NOT_DISCLOSE" | "SCORE_ONLY" | "DETAILED_REPORT";
  displayAfterElapsed: boolean;
  allowCandidateReview: boolean;
  questionOrder: "DO_NOT_SHUFFLE" | "SHUFFLE_QUESTIONS" | "SHUFFLE_BOTH";
  shuffleAcrossSections: boolean;
  textHighlighter: boolean;
  questionDisplay: "ONE_PER_PAGE" | "ALL_ON_PAGE";
  watermark: string;
  interfaceLanguage: string;
  mandatoryAllQuestions: boolean;
}

const DURATION_CHOICES: Array<{ value: number; label: string }> = [
  { value: 10, label: "00:10 (10 mins)" },
  { value: 15, label: "00:15 (15 mins)" },
  ...Array.from({ length: 23 }, (_, idx) => {
    const mins = (idx + 2) * 10; // 20..240
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    return { value: mins, label: `${hh}:${mm} (${mins} mins)` };
  }),
  { value: 0, label: "Unlimited" },
];

export default function ExamForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: ExamInitialData;
}) {
  const router = useRouter();
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [candidateUsers, setCandidateUsers] = useState<CandidateUserOption[]>(
    []
  );
  const [activeTab, setActiveTab] = useState<
    "grading" | "display" | "security"
  >("grading");
  const [showAdvance, setShowAdvance] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initial?.name ?? "");
  const [brandName, setBrandName] = useState(
    initial?.brandName ?? "MINGNAV GROUP"
  );
  const [status, setStatus] = useState<
    "DRAFT" | "PUBLISHED" | "ENDED" | "ARCHIVED"
  >(initial?.status ?? "PUBLISHED");
  const [requiresLogin, setRequiresLogin] = useState(
    initial?.requiresLogin ?? false
  );
  const [allowedCandidateIds, setAllowedCandidateIds] = useState<string[]>(
    initial?.allowedCandidateIds ?? []
  );
  const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>(
    initial?.sectionIds ?? []
  );

  const [durationMinutes, setDurationMinutes] = useState(
    initial?.durationMinutes ?? 15
  );
  const [negativeMarksMode, setNegativeMarksMode] = useState<
    "DO_NOT_APPLY" | "APPLY_PERCENTAGE"
  >(initial?.negativeMarksMode ?? "DO_NOT_APPLY");
  const [questionPickingMode, setQuestionPickingMode] = useState<
    "AUTO_PICK" | "ALL_IN_SECTION"
  >(
    initial?.questionPickingMode === "ALL_IN_SECTION"
      ? "ALL_IN_SECTION"
      : "AUTO_PICK"
  );
  const [autoPickCount, setAutoPickCount] = useState(
    initial?.autoPickCount ?? 10
  );
  const [allowEarlySubmit, setAllowEarlySubmit] = useState(
    initial?.allowEarlySubmit ?? true
  );
  const [availabilityType, setAvailabilityType] = useState<
    "ALWAYS" | "SPECIFIC_TIME"
  >(initial?.availabilityType ?? "ALWAYS");
  const [availableFrom, setAvailableFrom] = useState(
    initial?.availableFrom ?? ""
  );
  const [availableTo, setAvailableTo] = useState(initial?.availableTo ?? "");
  const [dailySlotEnabled, setDailySlotEnabled] = useState(
    initial?.dailySlotEnabled ?? false
  );
  const [displayCountdown, setDisplayCountdown] = useState(
    initial?.displayCountdown ?? true
  );
  const [assignTo, setAssignTo] = useState<"LINKS" | "GROUPS" | "SERIES">(
    initial?.assignTo ?? "LINKS"
  );

  const [allowPartialMarks, setAllowPartialMarks] = useState(
    initial?.allowPartialMarks ?? false
  );
  const [showResultIn, setShowResultIn] = useState<"PERCENTAGE" | "MARKS">(
    initial?.showResultIn ?? "PERCENTAGE"
  );
  const [resultType, setResultType] = useState<"PASS_FAIL" | "SCORE_ONLY">(
    initial?.resultType ?? "PASS_FAIL"
  );
  const [minPassPercentage, setMinPassPercentage] = useState(
    initial?.minPassPercentage ?? 80
  );
  const [examMode, setExamMode] = useState<"TEST" | "PRACTICE">(
    initial?.examMode ?? "TEST"
  );
  const [allowQuestionBack, setAllowQuestionBack] = useState(
    initial?.allowQuestionBack ?? true
  );
  const [allowSectionBack, setAllowSectionBack] = useState(
    initial?.allowSectionBack ?? true
  );
  const [disabilityAllowance, setDisabilityAllowance] = useState(
    initial?.disabilityAllowance ?? false
  );
  const [certificateEnabled, setCertificateEnabled] = useState(
    initial?.certificateEnabled ?? false
  );

  const [displayResults, setDisplayResults] = useState<
    "DO_NOT_DISCLOSE" | "SCORE_ONLY" | "DETAILED_REPORT"
  >(initial?.displayResults ?? "DETAILED_REPORT");
  const [displayAfterElapsed, setDisplayAfterElapsed] = useState(
    initial?.displayAfterElapsed ?? false
  );
  const [allowCandidateReview, setAllowCandidateReview] = useState(
    initial?.allowCandidateReview ?? true
  );
  const [questionOrder, setQuestionOrder] = useState<
    "DO_NOT_SHUFFLE" | "SHUFFLE_QUESTIONS" | "SHUFFLE_BOTH"
  >(initial?.questionOrder ?? "DO_NOT_SHUFFLE");
  const [shuffleAcrossSections, setShuffleAcrossSections] = useState(
    initial?.shuffleAcrossSections ?? false
  );
  const [textHighlighter, setTextHighlighter] = useState(
    initial?.textHighlighter ?? true
  );
  const [questionDisplay, setQuestionDisplay] = useState<
    "ONE_PER_PAGE" | "ALL_ON_PAGE"
  >(initial?.questionDisplay ?? "ONE_PER_PAGE");
  const [watermark, setWatermark] = useState(initial?.watermark ?? "");
  const [interfaceLanguage, setInterfaceLanguage] = useState(
    initial?.interfaceLanguage ?? "en"
  );
  const [mandatoryAllQuestions, setMandatoryAllQuestions] = useState(
    initial?.mandatoryAllQuestions ?? false
  );

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/sections").then((r) => r.json()),
      fetch("/api/admin/users").then((r) => r.json()),
    ]).then(([secData, userData]) => {
      if (Array.isArray(secData.sections)) {
        setSections(secData.sections);
        if (
          mode === "create" &&
          selectedSectionIds.length === 0 &&
          secData.sections.length > 0
        ) {
          setSelectedSectionIds([secData.sections[0].id]);
        }
      }
      if (Array.isArray(userData.users)) {
        setCandidateUsers(userData.users);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleSection(id: string) {
    setSelectedSectionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleCandidate(id: string) {
    setAllowedCandidateIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Please enter an Exam Name (max 100 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        brandName,
        status,
        requiresLogin,
        allowedCandidateIds: requiresLogin ? allowedCandidateIds : [],
        durationMinutes,
        negativeMarksMode,
        questionPickingMode,
        autoPickCount,
        sectionIds: selectedSectionIds,
        allowEarlySubmit,
        availabilityType,
        availableFrom: availableFrom || null,
        availableTo: availableTo || null,
        dailySlotEnabled,
        displayCountdown: durationMinutes === 0 ? false : displayCountdown,
        assignTo,
        allowPartialMarks,
        showResultIn,
        resultType,
        minPassPercentage,
        examMode,
        allowQuestionBack,
        allowSectionBack,
        disabilityAllowance,
        certificateEnabled,
        displayResults,
        displayAfterElapsed,
        allowCandidateReview,
        questionOrder,
        shuffleAcrossSections,
        textHighlighter,
        questionDisplay,
        watermark: watermark.trim() || null,
        interfaceLanguage,
        mandatoryAllQuestions,
      };

      const url =
        mode === "edit" && initial?.id
          ? `/api/admin/exams/${initial.id}`
          : "/api/admin/exams";
      const method = mode === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save exam.");
        return;
      }
      router.push("/admin/exams");
      router.refresh();
    } catch {
      setError("Network error saving exam.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <h1 className="text-lg font-bold text-slate-800">
            {mode === "edit" ? "Edit Exam" : "Create New Exam"}
          </h1>
          <Link
            href="/admin/exams"
            className="inline-flex items-center gap-1.5 rounded bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white transition"
          >
            <List className="w-3.5 h-3.5" />
            List
          </Link>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 flex gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400 text-amber-600 font-bold text-sm flex items-center justify-center shrink-0">
            1
          </div>
          <div className="flex-1 space-y-5">
            <h2 className="text-sm font-semibold text-slate-700">
              Enter exam information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={100}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Add Exam Name (Max 100 characters), e.g. MINGNAV - CVAP Mock Set 2"
                  className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Brand Header
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {/* Duration (10..240 + Unlimited), Negative Marks, Question Picking */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Duration (Minutes)
                </label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 bg-white"
                >
                  {DURATION_CHOICES.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Negative Marks
                </label>
                <select
                  value={negativeMarksMode}
                  onChange={(e) =>
                    setNegativeMarksMode(
                      e.target.value as "DO_NOT_APPLY" | "APPLY_PERCENTAGE"
                    )
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 bg-white"
                >
                  <option value="DO_NOT_APPLY">Do not apply</option>
                  <option value="APPLY_PERCENTAGE">
                    Apply per-question Negativemarks(%)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Question Picking
                </label>
                <select
                  value={questionPickingMode}
                  onChange={(e) =>
                    setQuestionPickingMode(
                      e.target.value as "AUTO_PICK" | "ALL_IN_SECTION"
                    )
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 bg-white"
                >
                  <option value="AUTO_PICK">
                    Auto Pick (Select count below)
                  </option>
                  <option value="ALL_IN_SECTION">
                    Include All Questions in Selected Section(s)
                  </option>
                </select>
              </div>
            </div>

            {/* Section Picker */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Select Question Bank Sub-Section(s)
                </span>
                {questionPickingMode === "AUTO_PICK" && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-600">Number of Questions:</span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={autoPickCount}
                      onChange={(e) =>
                        setAutoPickCount(Math.max(1, Number(e.target.value)))
                      }
                      className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {sections.map((s) => {
                  const checked = selectedSectionIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs cursor-pointer transition ${
                        checked
                          ? "bg-sky-50 border-sky-400 text-sky-900 font-medium"
                          : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSection(s.id)}
                        className="accent-sky-600"
                      />
                      {s.mainSection ? `${s.mainSection.name} / ` : ""}
                      {s.name} ({s._count.questions})
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Authentication Requirement (#2 in Attachment 1 Section 1) */}
            <div className="bg-amber-50/50 border border-amber-200 rounded-lg p-4 space-y-3 text-xs">
              <div className="font-semibold text-slate-800">
                Authentication Requirement
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={!requiresLogin}
                    onChange={() => setRequiresLogin(false)}
                  />
                  No login required (Public Open Access)
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={requiresLogin}
                    onChange={() => setRequiresLogin(true)}
                  />
                  Login required (Username &amp; Password)
                </label>
              </div>

              {requiresLogin && (
                <div className="pt-2 border-t border-amber-200/70 space-y-2">
                  <div className="text-slate-600">
                    Select specific allowed username(s) (leave all unchecked to allow any active candidate user):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {candidateUsers.length === 0 ? (
                      <span className="text-slate-500">
                        No candidate users yet — add them in User Management.
                      </span>
                    ) : (
                      candidateUsers.map((u) => {
                        const checked = allowedCandidateIds.includes(u.id);
                        return (
                          <label
                            key={u.id}
                            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 cursor-pointer ${
                              checked
                                ? "bg-sky-50 border-sky-400 text-sky-900 font-medium"
                                : "bg-white border-slate-200 text-slate-700"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCandidate(u.id)}
                            />
                            @{u.username} ({u.fullName})
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Standard Toggles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-semibold text-slate-700 mb-1.5">
                  Submit the exam before end of duration
                </div>
                <div className="flex items-center gap-6">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={allowEarlySubmit}
                      onChange={() => setAllowEarlySubmit(true)}
                    />
                    Yes
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={!allowEarlySubmit}
                      onChange={() => setAllowEarlySubmit(false)}
                    />
                    No
                  </label>
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-700 mb-1.5">
                  Display countdown
                </div>
                <div className="flex items-center gap-6">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={displayCountdown}
                      onChange={() => setDisplayCountdown(true)}
                    />
                    Yes
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={!displayCountdown}
                      onChange={() => setDisplayCountdown(false)}
                    />
                    No
                  </label>
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-700 mb-1.5">
                  Exam Availability
                </div>
                <div className="flex items-center gap-6">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={availabilityType === "ALWAYS"}
                      onChange={() => setAvailabilityType("ALWAYS")}
                    />
                    Always available
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={availabilityType === "SPECIFIC_TIME"}
                      onChange={() => setAvailabilityType("SPECIFIC_TIME")}
                    />
                    Available on specific time
                  </label>
                </div>
                {availabilityType === "SPECIFIC_TIME" && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      type="datetime-local"
                      value={availableFrom}
                      onChange={(e) => setAvailableFrom(e.target.value)}
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                    <input
                      type="datetime-local"
                      value={availableTo}
                      onChange={(e) => setAvailableTo(e.target.value)}
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="font-semibold text-slate-700 mb-1.5">
                  Available during fixed time slot each day
                </div>
                <div className="flex items-center gap-6">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={dailySlotEnabled}
                      onChange={() => setDailySlotEnabled(true)}
                    />
                    Enable
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={!dailySlotEnabled}
                      onChange={() => setDailySlotEnabled(false)}
                    />
                    Disable
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-semibold text-slate-700 mb-1.5">
                  Assign this exam to
                </div>
                <div className="flex items-center gap-6">
                  {(["GROUPS", "LINKS", "SERIES"] as const).map((t) => (
                    <label
                      key={t}
                      className="inline-flex items-center gap-1.5 cursor-pointer capitalize"
                    >
                      <input
                        type="radio"
                        checked={assignTo === t}
                        onChange={() => setAssignTo(t)}
                      />
                      {t.toLowerCase()}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Exam Status
                </label>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(
                      e.target.value as
                        | "DRAFT"
                        | "PUBLISHED"
                        | "ENDED"
                        | "ARCHIVED"
                    )
                  }
                  className="w-full rounded border border-slate-300 px-3 py-1.5 bg-white"
                >
                  <option value="PUBLISHED">PUBLISHED (Active)</option>
                  <option value="ENDED">ENDED (Closed to public &amp; users)</option>
                  <option value="DRAFT">DRAFT</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Advance Options */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvance(!showAdvance)}
          className="w-full px-6 py-3.5 text-left text-xs font-bold text-slate-700 bg-slate-50 border-b border-slate-200 flex items-center justify-between cursor-pointer"
        >
          <span>{showAdvance ? "−" : "+"} Advance Options</span>
          <span className="text-[11px] font-normal text-slate-500">
            Grading, Accessibility, Display, Order &amp; Security
          </span>
        </button>

        {showAdvance && (
          <div>
            <div className="flex border-b border-slate-200 bg-slate-50/70 px-6 pt-2 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("grading")}
                className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border-t border-x cursor-pointer ${
                  activeTab === "grading"
                    ? "bg-white border-slate-200 text-slate-900 -mb-px"
                    : "bg-transparent border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Grading &amp; Accessibility
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("display")}
                className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border-t border-x cursor-pointer ${
                  activeTab === "display"
                    ? "bg-white border-slate-200 text-slate-900 -mb-px"
                    : "bg-transparent border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Display &amp; Order
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("security")}
                className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border-t border-x cursor-pointer ${
                  activeTab === "security"
                    ? "bg-white border-slate-200 text-slate-900 -mb-px"
                    : "bg-transparent border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Exam Security
              </button>
            </div>

            <div className="p-6 text-xs space-y-5">
              {activeTab === "grading" && (
                <>
                  <div>
                    <div className="font-semibold text-slate-700 mb-1.5">
                      Allow Partial Marks
                    </div>
                    <div className="flex gap-6">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={!allowPartialMarks}
                          onChange={() => setAllowPartialMarks(false)}
                        />
                        Disable
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={allowPartialMarks}
                          onChange={() => setAllowPartialMarks(true)}
                        />
                        Enable
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Show Result in
                      </label>
                      <select
                        value={showResultIn}
                        onChange={(e) =>
                          setShowResultIn(
                            e.target.value as "PERCENTAGE" | "MARKS"
                          )
                        }
                        className="w-full rounded border border-slate-300 px-3 py-2 bg-white"
                      >
                        <option value="PERCENTAGE">Percentage</option>
                        <option value="MARKS">Marks</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Choose Mode
                      </label>
                      <select
                        value={examMode}
                        onChange={(e) =>
                          setExamMode(e.target.value as "TEST" | "PRACTICE")
                        }
                        className="w-full rounded border border-slate-300 px-3 py-2 bg-white"
                      >
                        <option value="TEST">
                          Test (Answers hidden until submission)
                        </option>
                        <option value="PRACTICE">
                          Practice (Immediate answer &amp; explanation on select)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Result Type
                      </label>
                      <select
                        value={resultType}
                        onChange={(e) =>
                          setResultType(
                            e.target.value as "PASS_FAIL" | "SCORE_ONLY"
                          )
                        }
                        className="w-full rounded border border-slate-300 px-3 py-2 bg-white"
                      >
                        <option value="PASS_FAIL">Pass/Fail</option>
                        <option value="SCORE_ONLY">Score Only</option>
                      </select>
                    </div>

                    {resultType === "PASS_FAIL" && (
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Minimum required score (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={minPassPercentage}
                          onChange={(e) =>
                            setMinPassPercentage(Number(e.target.value))
                          }
                          className="w-28 rounded border border-slate-300 px-3 py-2"
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="font-semibold text-slate-700 mb-1.5">
                        Question Navigation during the exam
                      </div>
                      <div className="flex gap-5">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={allowQuestionBack}
                            onChange={() => setAllowQuestionBack(true)}
                          />
                          Allow going back
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={!allowQuestionBack}
                            onChange={() => setAllowQuestionBack(false)}
                          />
                          Don&apos;t allow to go back
                        </label>
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-slate-700 mb-1.5">
                        Section Navigation during the exam
                      </div>
                      <div className="flex gap-5">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={allowSectionBack}
                            onChange={() => setAllowSectionBack(true)}
                          />
                          Allow going back
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={!allowSectionBack}
                            onChange={() => setAllowSectionBack(false)}
                          />
                          Don&apos;t allow to go back
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Disability Allowance
                      </label>
                      <select
                        value={disabilityAllowance ? "ENABLE" : "DISABLE"}
                        onChange={(e) =>
                          setDisabilityAllowance(e.target.value === "ENABLE")
                        }
                        className="w-full rounded border border-slate-300 px-3 py-2 bg-white"
                      >
                        <option value="DISABLE">Disable</option>
                        <option value="ENABLE">Enable (+25% extra time)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Certificate
                      </label>
                      <select
                        value={certificateEnabled ? "ASSIGN" : "NONE"}
                        onChange={(e) =>
                          setCertificateEnabled(e.target.value === "ASSIGN")
                        }
                        className="w-full rounded border border-slate-300 px-3 py-2 bg-white"
                      >
                        <option value="NONE">Do not assign</option>
                        <option value="ASSIGN">Issue completion record</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "display" && (
                <>
                  <div>
                    <div className="font-semibold text-slate-700 mb-1.5">
                      Display Results
                    </div>
                    <div className="flex flex-wrap gap-6">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={displayResults === "DO_NOT_DISCLOSE"}
                          onChange={() => setDisplayResults("DO_NOT_DISCLOSE")}
                        />
                        Do not disclose
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={displayResults === "SCORE_ONLY"}
                          onChange={() => setDisplayResults("SCORE_ONLY")}
                        />
                        Show score only
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={displayResults === "DETAILED_REPORT"}
                          onChange={() => setDisplayResults("DETAILED_REPORT")}
                        />
                        Show detailed report
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="font-semibold text-slate-700 mb-1.5">
                        Display Results after exam availability has elapsed
                      </div>
                      <div className="flex gap-6">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={displayAfterElapsed}
                            onChange={() => setDisplayAfterElapsed(true)}
                          />
                          Enable
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={!displayAfterElapsed}
                            onChange={() => setDisplayAfterElapsed(false)}
                          />
                          Disable
                        </label>
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-slate-700 mb-1.5">
                        Allow candidates to review this exam
                      </div>
                      <div className="flex gap-6">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={allowCandidateReview}
                            onChange={() => setAllowCandidateReview(true)}
                          />
                          Enable
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={!allowCandidateReview}
                            onChange={() => setAllowCandidateReview(false)}
                          />
                          Disable
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-700 mb-1.5">
                      Question Order
                    </div>
                    <div className="flex flex-wrap gap-6">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={questionOrder === "SHUFFLE_QUESTIONS"}
                          onChange={() => setQuestionOrder("SHUFFLE_QUESTIONS")}
                        />
                        Shuffle Questions Only
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={questionOrder === "SHUFFLE_BOTH"}
                          onChange={() => setQuestionOrder("SHUFFLE_BOTH")}
                        />
                        Shuffle Questions &amp; Answers
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={questionOrder === "DO_NOT_SHUFFLE"}
                          onChange={() => setQuestionOrder("DO_NOT_SHUFFLE")}
                        />
                        Do not Shuffle
                      </label>
                    </div>
                    <label className="mt-2 inline-flex items-center gap-2 text-slate-600">
                      <input
                        type="checkbox"
                        checked={shuffleAcrossSections}
                        onChange={(e) =>
                          setShuffleAcrossSections(e.target.checked)
                        }
                      />
                      Shuffle Questions Across All Sections
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="font-semibold text-slate-700 mb-1.5">
                        Text Highlighter
                      </div>
                      <div className="flex gap-6">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={textHighlighter}
                            onChange={() => setTextHighlighter(true)}
                          />
                          Enable
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={!textHighlighter}
                            onChange={() => setTextHighlighter(false)}
                          />
                          Disable
                        </label>
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-slate-700 mb-1.5">
                        Question Display
                      </div>
                      <div className="flex gap-6">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={questionDisplay === "ONE_PER_PAGE"}
                            onChange={() => setQuestionDisplay("ONE_PER_PAGE")}
                          />
                          One question per page
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="radio"
                            checked={questionDisplay === "ALL_ON_PAGE"}
                            onChange={() => setQuestionDisplay("ALL_ON_PAGE")}
                          />
                          All questions on same page
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Water Mark (Optional)
                      </label>
                      <input
                        type="text"
                        value={watermark}
                        onChange={(e) => setWatermark(e.target.value)}
                        placeholder="e.g. MINGNAV CONFIDENTIAL"
                        className="w-full rounded border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Interface language
                      </label>
                      <select
                        value={interfaceLanguage}
                        onChange={(e) => setInterfaceLanguage(e.target.value)}
                        className="w-full rounded border border-slate-300 px-3 py-2 bg-white"
                      >
                        <option value="en">English (Default language)</option>
                        <option value="zh-TW">繁體中文 / Bilingual</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-700 mb-1.5">
                      Mandatory to attempt all questions
                    </div>
                    <div className="flex gap-6">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={!mandatoryAllQuestions}
                          onChange={() => setMandatoryAllQuestions(false)}
                        />
                        Not Required
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="radio"
                          checked={mandatoryAllQuestions}
                          onChange={() => setMandatoryAllQuestions(true)}
                        />
                        Required
                      </label>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "security" && (
                <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 font-semibold text-slate-800">
                    <Lock className="w-4 h-4 text-emerald-600" />
                    Built-In Exam Protection &amp; Anti-Leak Security
                  </div>
                  <p className="text-slate-600">
                    • Copy, cut, paste, right-click, printing, and DevTools /
                    Web Inspection shortcuts are blocked during active exams.
                  </p>
                  <p className="text-slate-600">
                    • Correct answers and explanations stay AES-256-GCM encrypted
                    in PostgreSQL and are never sent upfront in Test Mode.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3">
        <Link
          href="/admin/exams"
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 px-6 py-2.5 text-xs font-semibold text-white transition cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          {submitting
            ? "Saving..."
            : mode === "edit"
            ? "Save & Publish Exam"
            : "Save & Publish Exam"}
        </button>
      </div>
    </form>
  );
}
