"use client";

import { use, useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import ExamForm, { ExamInitialData } from "@/components/admin/ExamForm";

export default function AdminEditExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [initial, setInitial] = useState<ExamInitialData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/exams/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.exam) {
          setError(d.error || "Exam not found.");
          return;
        }
        const e = d.exam;
        const sectionSet = new Set<string>();
        if (e.subSectionId) sectionSet.add(e.subSectionId);
        for (const eq of e.examQuestions ?? []) {
          if (eq.question?.sectionId) sectionSet.add(eq.question.sectionId);
        }

        const toLocalInput = (iso: string | null) => {
          if (!iso) return "";
          const dt = new Date(iso);
          const pad = (n: number) => String(n).padStart(2, "0");
          return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
            dt.getDate()
          )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
        };

        setInitial({
          id: e.id,
          name: e.name,
          brandName: e.brandName,
          status: e.status,
          requiresLogin: Boolean(e.requiresLogin),
          allowedCandidateIds: e.allowedCandidateIds ?? [],
          durationMinutes: e.durationMinutes,
          negativeMarksMode: e.negativeMarksMode,
          questionPickingMode: e.questionPickingMode,
          autoPickCount: e.autoPickCount,
          sectionIds: Array.from(sectionSet),
          allowEarlySubmit: e.allowEarlySubmit,
          availabilityType: e.availabilityType,
          availableFrom: toLocalInput(e.availableFrom),
          availableTo: toLocalInput(e.availableTo),
          dailySlotEnabled: e.dailySlotEnabled,
          displayCountdown: e.displayCountdown,
          assignTo: e.assignTo,
          allowPartialMarks: e.allowPartialMarks,
          showResultIn: e.showResultIn,
          resultType: e.resultType,
          minPassPercentage: e.minPassPercentage,
          examMode: e.examMode,
          allowQuestionBack: e.allowQuestionBack,
          allowSectionBack: e.allowSectionBack,
          disabilityAllowance: e.disabilityAllowance,
          certificateEnabled: e.certificateEnabled,
          displayResults: e.displayResults,
          displayAfterElapsed: e.displayAfterElapsed,
          allowCandidateReview: e.allowCandidateReview,
          questionOrder: e.questionOrder,
          shuffleAcrossSections: e.shuffleAcrossSections,
          textHighlighter: e.textHighlighter,
          questionDisplay: e.questionDisplay,
          watermark: e.watermark || "",
          interfaceLanguage: e.interfaceLanguage,
          mandatoryAllQuestions: e.mandatoryAllQuestions,
        });
      })
      .catch(() => setError("Failed to load exam details."));
  }, [id]);

  return (
    <AdminShell>
      {error ? (
        <div className="bg-white rounded-xl border border-rose-200 p-8 text-center text-xs text-rose-600">
          {error}
        </div>
      ) : !initial ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading exam configuration...
        </div>
      ) : (
        <ExamForm mode="edit" initial={initial} />
      )}
    </AdminShell>
  );
}
