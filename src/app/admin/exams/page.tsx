"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import {
  PlusCircle,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Globe,
  FileEdit,
  Ban,
  RotateCcw,
  Edit3,
  Lock,
} from "lucide-react";

interface ExamListItem {
  id: string;
  slug: string;
  name: string;
  brandName: string;
  status: "DRAFT" | "PUBLISHED" | "ENDED" | "ARCHIVED";
  durationMinutes: number;
  minPassPercentage: number;
  examMode: "TEST" | "PRACTICE";
  requiresLogin: boolean;
  displayResults: string;
  allowCandidateReview: boolean;
  createdAt: string;
  _count: { examQuestions: number; attempts: number };
}

export default function AdminExamsListPage() {
  const [exams, setExams] = useState<ExamListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function loadExams() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/exams");
      const data = await res.json();
      if (res.ok && Array.isArray(data.exams)) {
        setExams(data.exams);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExams();
  }, []);

  async function updateExamStatus(
    exam: ExamListItem,
    nextStatus: "PUBLISHED" | "ENDED" | "DRAFT"
  ) {
    const res = await fetch(`/api/admin/exams/${exam.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      loadExams();
    }
  }

  async function handleDelete(exam: ExamListItem) {
    if (!confirm(`Delete exam "${exam.name}" and all its attempt records?`)) {
      return;
    }
    const res = await fetch(`/api/admin/exams/${exam.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      loadExams();
    }
  }

  function copyPublicUrl(exam: ExamListItem) {
    const url = `${window.location.origin}/exam/${exam.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(exam.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Exams &amp; Configuration
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage published mock exams, End / Reactivate access, and edit exam parameters
          </p>
        </div>
        <Link
          href="/admin/exams/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition"
        >
          <PlusCircle className="w-4 h-4" />
          Create New Exam
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading exams...
          </div>
        ) : exams.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No exams created yet. Click &quot;Create New Exam&quot; to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-5 py-3 font-semibold">Exam Name</th>
                  <th className="px-4 py-3 font-semibold">Status &amp; Access</th>
                  <th className="px-4 py-3 font-semibold">Duration</th>
                  <th className="px-4 py-3 font-semibold">Mode</th>
                  <th className="px-4 py-3 font-semibold">Qs / Pass%</th>
                  <th className="px-4 py-3 font-semibold">Attempts</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">
                        {exam.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        /exam/{exam.slug}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 space-y-1">
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            exam.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-700"
                              : exam.status === "ENDED"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {exam.status === "PUBLISHED" ? (
                            <Globe className="w-3 h-3" />
                          ) : exam.status === "ENDED" ? (
                            <Ban className="w-3 h-3" />
                          ) : (
                            <FileEdit className="w-3 h-3" />
                          )}
                          {exam.status}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {exam.requiresLogin ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                            <Lock className="w-2.5 h-2.5" />
                            Login Required
                          </span>
                        ) : (
                          "Open Access"
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {exam.durationMinutes === 0
                        ? "Unlimited"
                        : `${exam.durationMinutes} min`}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${
                          exam.examMode === "PRACTICE"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-cyan-100 text-cyan-800"
                        }`}
                      >
                        {exam.examMode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {exam._count.examQuestions} Qs · {exam.minPassPercentage}%
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {exam._count.attempts}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                      <Link
                        href={`/admin/exams/${exam.id}/edit`}
                        className="inline-flex items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </Link>

                      {exam.status === "PUBLISHED" ? (
                        <button
                          type="button"
                          onClick={() => updateExamStatus(exam, "ENDED")}
                          className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
                        >
                          <Ban className="w-3 h-3" />
                          End Exam
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateExamStatus(exam, "PUBLISHED")}
                          className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reactivate
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => copyPublicUrl(exam)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {copiedId === exam.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>

                      <Link
                        href={`/exam/${exam.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-100"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDelete(exam)}
                        className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
