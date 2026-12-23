"use client";

import { useEffect, useRef, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import {
  Download,
  RefreshCw,
  Upload,
  X,
  Lock,
  Trash2,
  Eye,
  Plus,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface MainSectionRef {
  id: string;
  name: string;
}

interface SectionItem {
  id: string;
  name: string;
  slug: string;
  mainSection?: MainSectionRef | null;
  _count: { questions: number };
}

interface QuestionItem {
  id: string;
  qid: number;
  sectionId: string;
  sectionName: string;
  questionType: string;
  questionEn: string;
  questionZh: string;
  questionRaw: string;
  options: Array<{ key: string; raw: string; en: string; zh: string }>;
  correctKeys: string[];
  explanation: string;
  marks: number;
  difficultyLevel: number;
  encryptedAtRest: boolean;
}

export default function AdminQuestionsPage() {
  const [sections, setSections] = useState<SectionItem[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const [filterSectionId, setFilterSectionId] = useState<string>("");
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [mainSections, setMainSections] = useState<MainSectionRef[]>([]);
  const [newSectionMainId, setNewSectionMainId] = useState<string>("");
  const [showNewSectionModal, setShowNewSectionModal] = useState(false);
  const [newSectionName, setNewSectionName] = useState("");
  const [creatingSection, setCreatingSection] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState<QuestionItem | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadSections() {
    const [res, mRes] = await Promise.all([
      fetch("/api/admin/sections"),
      fetch("/api/admin/main-sections"),
    ]);
    const data = await res.json();
    const mData = await mRes.json();
    if (mRes.ok && Array.isArray(mData.mainSections)) {
      setMainSections(mData.mainSections);
      if (!newSectionMainId && mData.mainSections.length > 0) {
        setNewSectionMainId(mData.mainSections[0].id);
      }
    }
    if (res.ok && Array.isArray(data.sections)) {
      setSections(data.sections);
      if (!selectedSectionId && data.sections.length > 0) {
        setSelectedSectionId(data.sections[0].id);
      }
    }
  }

  async function loadQuestions(secId?: string) {
    const url = secId
      ? `/api/admin/questions?sectionId=${encodeURIComponent(secId)}`
      : "/api/admin/questions";
    const res = await fetch(url);
    const data = await res.json();
    if (res.ok && Array.isArray(data.questions)) {
      setQuestions(data.questions);
    }
  }

  useEffect(() => {
    loadSections();
    loadQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateSection(e: React.FormEvent) {
    e.preventDefault();
    if (!newSectionName.trim()) return;
    setCreatingSection(true);
    try {
      const res = await fetch("/api/admin/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mainSectionId: newSectionMainId || null,
          name: newSectionName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "error", text: data.error || "Failed to add section" });
        return;
      }
      await loadSections();
      setSelectedSectionId(data.section.id);
      setNewSectionName("");
      setShowNewSectionModal(false);
      setStatusMsg({
        type: "success",
        text: `Section "${data.section.name}" added.`,
      });
    } finally {
      setCreatingSection(false);
    }
  }

  async function handleUpload() {
    setStatusMsg(null);
    if (!selectedSectionId) {
      setStatusMsg({ type: "error", text: "Please select a section first." });
      return;
    }
    if (!selectedFile) {
      setStatusMsg({ type: "error", text: "Please select an .XLSX file to upload." });
      return;
    }
    if (!selectedFile.name.toLowerCase().endsWith(".xlsx")) {
      setStatusMsg({
        type: "error",
        text: "Please make sure the file type is .XLSX (Not .XLS or CSV).",
      });
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("sectionId", selectedSectionId);
      form.append("file", selectedFile);

      const res = await fetch("/api/admin/questions/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "error", text: data.error || "Upload failed." });
        return;
      }
      setStatusMsg({
        type: "success",
        text: `Uploaded ${data.uploadedCount} encrypted question(s) into "${data.sectionName}".`,
      });
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await Promise.all([loadSections(), loadQuestions(filterSectionId)]);
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteQuestion(id: string, qid: number) {
    if (!confirm(`Delete QID ${qid} permanently from the encrypted question bank?`)) {
      return;
    }
    const res = await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    if (res.ok) {
      await Promise.all([loadSections(), loadQuestions(filterSectionId)]);
    }
  }

  return (
    <AdminShell>
      {/* Upload Questions Card — Styled after Page 1 of vibe coding.docx */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <h1 className="text-lg font-bold text-slate-800">Upload Questions</h1>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
            <Lock className="w-3.5 h-3.5" />
            Answers & Explanations AES-256-GCM Encrypted
          </span>
        </div>

        {statusMsg && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium ${
              statusMsg.type === "success"
                ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                : "bg-rose-50 border border-rose-200 text-rose-700"
            }`}
          >
            {statusMsg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="mt-6 space-y-8">
          {/* Step 1 */}
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full border-2 border-amber-400 text-amber-600 font-bold text-sm flex items-center justify-center shrink-0">
              1
            </div>
            <div className="flex-1 border-b border-dashed border-slate-200 pb-6">
              <h2 className="text-sm font-semibold text-slate-700 mb-3">
                Download Sample Excel File
              </h2>
              <a
                href="/api/admin/questions/sample"
                className="inline-flex items-center gap-2 rounded bg-emerald-500 hover:bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white transition"
              >
                <Download className="w-4 h-4" />
                Download Sample File
              </a>
              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                <li>▸ Please follow the format provided in the sample file</li>
                <li>
                  ▸ Detailed instructions for each column are provided in the file
                  sheet &quot;Instructions&quot;
                </li>
              </ul>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full border-2 border-amber-400 text-amber-600 font-bold text-sm flex items-center justify-center shrink-0">
              2
            </div>
            <div className="flex-1 border-b border-dashed border-slate-200 pb-6">
              <h2 className="text-sm font-semibold text-slate-700 mb-3">
                Select Section
              </h2>
              <p className="text-xs text-slate-500 mb-2.5">
                Please select the section where your questions would be uploaded.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="min-w-[260px] rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
                >
                  <option value="">Select Section</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.mainSection ? `${s.mainSection.name} / ` : ""}
                      {s.name} ({s._count.questions} questions)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={loadSections}
                  title="Refresh sections"
                  className="p-2 text-sky-600 hover:bg-sky-50 rounded border border-slate-200 transition cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-400 font-medium">OR</span>
                <button
                  type="button"
                  onClick={() => setShowNewSectionModal(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add New Section
                </button>
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full border-2 border-amber-400 text-amber-600 font-bold text-sm flex items-center justify-center shrink-0">
              3
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-slate-700 mb-3">
                Upload Your Excel File
              </h2>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded bg-emerald-500 hover:bg-emerald-600 px-6 py-2.5 text-xs font-semibold text-white transition cursor-pointer"
                >
                  Browse For File
                </button>
                {selectedFile && (
                  <span className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded">
                    {selectedFile.name} (
                    {(selectedFile.size / 1024).toFixed(1)} KB)
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-xs text-slate-500">
                ▸ Please make sure the file type is .XLSX (Not .XLS or CSV)
              </p>

              <div className="mt-6 pt-5 border-t border-dashed border-slate-200 flex items-center gap-3">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleUpload}
                  className="inline-flex items-center gap-2 rounded bg-sky-500 hover:bg-sky-600 disabled:opacity-50 px-5 py-2 text-xs font-semibold text-white transition cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Encrypting & Uploading..." : "Upload Questions"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setStatusMsg(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Question Bank Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              Question Bank ({questions.length})
            </h2>
            <p className="text-xs text-slate-500">
              Decrypted view restricted to authenticated administrators only
            </p>
          </div>
          <select
            value={filterSectionId}
            onChange={(e) => {
              const val = e.target.value;
              setFilterSectionId(val);
              loadQuestions(val);
            }}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
          >
            <option value="">All Sections</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">QID</th>
                <th className="px-4 py-3 font-semibold">Section</th>
                <th className="px-4 py-3 font-semibold">Question (EN / 中文)</th>
                <th className="px-4 py-3 font-semibold">Correct</th>
                <th className="px-4 py-3 font-semibold">Marks</th>
                <th className="px-4 py-3 font-semibold">Difficulty</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                    {q.qid}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{q.sectionName}</td>
                  <td className="px-4 py-3 max-w-md">
                    <div className="text-slate-800 line-clamp-2">
                      {q.questionEn}
                    </div>
                    {q.questionZh && q.questionZh !== q.questionEn && (
                      <div className="text-slate-500 line-clamp-1 mt-0.5">
                        {q.questionZh}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-700">
                      <Lock className="w-3 h-3" />
                      {q.correctKeys.join(", ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{q.marks}</td>
                  <td className="px-4 py-3">
                    <span className="inline-block rounded bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-medium">
                      {q.difficultyLevel === 1
                        ? "Easy"
                        : q.difficultyLevel === 3
                        ? "Hard"
                        : "Avg"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setPreviewQuestion(q)}
                      className="inline-flex items-center gap-1 text-sky-600 hover:text-sky-800 font-medium cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id, q.qid)}
                      className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Section Modal */}
      {showNewSectionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSection}
            className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-slate-900">
                Add New Section
              </h3>
              <button
                type="button"
                onClick={() => setShowNewSectionModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mb-3">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Main Section
              </label>
              <select
                value={newSectionMainId}
                onChange={(e) => setNewSectionMainId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:border-sky-500"
              >
                <option value="">-- Unassigned --</option>
                {mainSections.map((ms) => (
                  <option key={ms.id} value={ms.id}>
                    {ms.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Sub-Section Name
            </label>
            <input
              type="text"
              required
              value={newSectionName}
              onChange={(e) => setNewSectionName(e.target.value)}
              placeholder="e.g. CVAP Module 2 - Custody & AML"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-sky-500"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewSectionModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingSection}
                className="rounded-lg bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white"
              >
                {creatingSection ? "Saving..." : "Create Section"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Decrypted Question Modal */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="text-sm font-bold text-slate-900">
                QID: {previewQuestion.qid} · {previewQuestion.sectionName}
              </div>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 whitespace-pre-wrap text-slate-800">
                {previewQuestion.questionRaw}
              </div>
              <div className="space-y-2">
                {previewQuestion.options.map((opt) => {
                  const isCorrect = previewQuestion.correctKeys.includes(opt.key);
                  return (
                    <div
                      key={opt.key}
                      className={`rounded-lg border p-3 whitespace-pre-wrap ${
                        isCorrect
                          ? "bg-emerald-50 border-emerald-300 text-emerald-900 font-medium"
                          : "bg-white border-slate-200 text-slate-700"
                      }`}
                    >
                      <span className="font-bold mr-2">{opt.key}.</span>
                      {opt.raw}
                    </div>
                  );
                })}
              </div>
              <div className="bg-sky-50 border border-sky-200 rounded-lg p-3.5">
                <div className="font-bold text-sky-900 mb-1">
                  Decrypted Explanation:
                </div>
                <div className="whitespace-pre-wrap text-slate-700">
                  {previewQuestion.explanation || "No explanation provided."}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
