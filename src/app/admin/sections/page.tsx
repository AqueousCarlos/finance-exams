"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import {
  FolderTree,
  Plus,
  Trash2,
  Edit3,
  Lock,
  Globe,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface SubSectionItem {
  id: string;
  mainSectionId: string | null;
  name: string;
  nameZh: string | null;
  slug: string;
  description: string | null;
  requiresLogin: boolean;
  accessUsername: string | null;
  allowedCandidateIds: string[];
  _count: { questions: number; exams: number };
}

interface MainSectionItem {
  id: string;
  name: string;
  nameZh: string | null;
  slug: string;
  descriptionEn: string | null;
  descriptionZh: string | null;
  iconKey: string;
  colorHex: string;
  isActive: boolean;
  subSections: SubSectionItem[];
}

interface CandidateUserOption {
  id: string;
  username: string;
  fullName: string;
  isActive: boolean;
}

export default function AdminSectionsPage() {
  const [mainSections, setMainSections] = useState<MainSectionItem[]>([]);
  const [orphanSubs, setOrphanSubs] = useState<SubSectionItem[]>([]);
  const [candidateUsers, setCandidateUsers] = useState<CandidateUserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // Main Section Modal
  const [mainModalOpen, setMainModalOpen] = useState(false);
  const [editingMain, setEditingMain] = useState<MainSectionItem | null>(null);
  const [mName, setMName] = useState("");
  const [mNameZh, setMNameZh] = useState("");
  const [mDescEn, setMDescEn] = useState("");
  const [mDescZh, setMDescZh] = useState("");
  const [mColor, setMColor] = useState("#1b9aaa");

  // Sub-Section Modal
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SubSectionItem | null>(null);
  const [sMainId, setSMainId] = useState("");
  const [sName, setSName] = useState("");
  const [sNameZh, setSNameZh] = useState("");
  const [sDesc, setSDesc] = useState("");
  const [sRequiresLogin, setSRequiresLogin] = useState(false);
  const [sAccessUsername, setSAccessUsername] = useState("");
  const [sAccessPassword, setSAccessPassword] = useState("");
  const [sAllowedIds, setSAllowedIds] = useState<string[]>([]);

  async function loadAll() {
    setLoading(true);
    try {
      const [mRes, sRes, uRes] = await Promise.all([
        fetch("/api/admin/main-sections").then((r) => r.json()),
        fetch("/api/admin/sections").then((r) => r.json()),
        fetch("/api/admin/users").then((r) => r.json()),
      ]);
      if (Array.isArray(mRes.mainSections)) setMainSections(mRes.mainSections);
      if (Array.isArray(sRes.sections)) {
        setOrphanSubs(
          sRes.sections.filter((s: SubSectionItem) => !s.mainSectionId)
        );
      }
      if (Array.isArray(uRes.users)) setCandidateUsers(uRes.users);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openCreateMain() {
    setEditingMain(null);
    setMName("");
    setMNameZh("");
    setMDescEn("");
    setMDescZh("");
    setMColor("#1b9aaa");
    setMainModalOpen(true);
  }

  function openEditMain(ms: MainSectionItem) {
    setEditingMain(ms);
    setMName(ms.name);
    setMNameZh(ms.nameZh || "");
    setMDescEn(ms.descriptionEn || "");
    setMDescZh(ms.descriptionZh || "");
    setMColor(ms.colorHex || "#1b9aaa");
    setMainModalOpen(true);
  }

  async function saveMainSection(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const url = editingMain
      ? `/api/admin/main-sections/${editingMain.id}`
      : "/api/admin/main-sections";
    const method = editingMain ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: mName,
        nameZh: mNameZh || null,
        descriptionEn: mDescEn || null,
        descriptionZh: mDescZh || null,
        colorHex: mColor,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: data.error || "Failed to save main section" });
      return;
    }
    setMainModalOpen(false);
    setMsg({
      type: "ok",
      text: editingMain ? "Main section updated." : "Main section created.",
    });
    loadAll();
  }

  async function deleteMainSection(ms: MainSectionItem) {
    if (!confirm(`Remove Main Section "${ms.name}"? Sub-sections will be detached.`))
      return;
    const res = await fetch(`/api/admin/main-sections/${ms.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMsg({ type: "ok", text: `Removed "${ms.name}".` });
      loadAll();
    }
  }

  function openCreateSub(defaultMainId?: string) {
    setEditingSub(null);
    setSMainId(defaultMainId || mainSections[0]?.id || "");
    setSName("");
    setSNameZh("");
    setSDesc("");
    setSRequiresLogin(false);
    setSAccessUsername("");
    setSAccessPassword("");
    setSAllowedIds([]);
    setSubModalOpen(true);
  }

  function openEditSub(sub: SubSectionItem) {
    setEditingSub(sub);
    setSMainId(sub.mainSectionId || "");
    setSName(sub.name);
    setSNameZh(sub.nameZh || "");
    setSDesc(sub.description || "");
    setSRequiresLogin(sub.requiresLogin);
    setSAccessUsername(sub.accessUsername || "");
    setSAccessPassword("");
    setSAllowedIds(sub.allowedCandidateIds || []);
    setSubModalOpen(true);
  }

  async function saveSubSection(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const url = editingSub
      ? `/api/admin/sections/${editingSub.id}`
      : "/api/admin/sections";
    const method = editingSub ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mainSectionId: sMainId || null,
        name: sName,
        nameZh: sNameZh || null,
        description: sDesc || null,
        requiresLogin: sRequiresLogin,
        accessUsername: sAccessUsername || null,
        ...(sAccessPassword ? { accessPassword: sAccessPassword } : {}),
        allowedCandidateIds: sAllowedIds,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg({ type: "err", text: data.error || "Failed to save sub-section" });
      return;
    }
    setSubModalOpen(false);
    setMsg({
      type: "ok",
      text: editingSub ? "Sub-section updated." : "Sub-section created.",
    });
    loadAll();
  }

  async function deleteSubSection(sub: SubSectionItem) {
    if (
      !confirm(
        `Delete Sub-Section "${sub.name}" and all ${sub._count.questions} questions inside it?`
      )
    )
      return;
    const res = await fetch(`/api/admin/sections/${sub.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMsg({ type: "ok", text: `Deleted sub-section "${sub.name}".` });
      loadAll();
    }
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-sky-600" />
            Main Section &amp; Sub-Section Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage predefined &amp; custom Main Sections (CVAP, CAMS, IIQE, HKSI...) and Sub-Sections with per-section access control
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateMain}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Main Section
          </button>
          <button
            type="button"
            onClick={() => openCreateSub()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Sub-Section
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`mb-5 flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium ${
            msg.type === "ok"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-rose-50 border border-rose-200 text-rose-700"
          }`}
        >
          {msg.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading sections hierarchy...
        </div>
      ) : (
        <div className="space-y-4">
          {mainSections.map((ms) => (
            <div
              key={ms.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-8 rounded-full shrink-0"
                    style={{ backgroundColor: ms.colorHex || "#1b9aaa" }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {ms.name}
                      </span>
                      {ms.nameZh && (
                        <span className="text-xs text-slate-500">
                          ({ms.nameZh})
                        </span>
                      )}
                    </div>
                    {ms.descriptionEn && (
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                        {ms.descriptionEn}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => openCreateSub(ms.id)}
                    className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 font-medium text-sky-700 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Sub-Section
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditMain(ms)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMainSection(ms)}
                    className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {ms.subSections.length === 0 ? (
                <div className="px-5 py-3 text-xs text-slate-400">
                  No sub-sections under {ms.name} yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {ms.subSections.map((sub) => (
                    <div
                      key={sub.id}
                      className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50/50"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">
                            {sub.name}
                          </span>
                          {sub.nameZh && (
                            <span className="text-slate-500">
                              ({sub.nameZh})
                            </span>
                          )}
                          {sub.requiresLogin ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              <Lock className="w-2.5 h-2.5" />
                              Login Required
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <Globe className="w-2.5 h-2.5" />
                              Open Access
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {sub._count.questions} questions · {sub._count.exams}{" "}
                          exams
                          {sub.accessUsername &&
                            ` · Sub-Section Login: ${sub.accessUsername}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditSub(sub)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          Configure
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSubSection(sub)}
                          className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {orphanSubs.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h2 className="text-sm font-bold text-slate-800 mb-3">
                Unassigned Sub-Sections
              </h2>
              <div className="space-y-2">
                {orphanSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between text-xs border border-slate-100 rounded-lg px-3 py-2"
                  >
                    <span>
                      {sub.name} ({sub._count.questions} Qs)
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditSub(sub)}
                      className="text-sky-600 font-medium"
                    >
                      Assign Main Section
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Section Modal */}
      {mainModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveMainSection}
            className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingMain ? "Edit Main Section" : "Add Main Section"}
              </h3>
              <button
                type="button"
                onClick={() => setMainModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  placeholder="e.g. CVAP"
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Name (繁體中文)
                </label>
                <input
                  type="text"
                  value={mNameZh}
                  onChange={(e) => setMNameZh(e.target.value)}
                  placeholder="e.g. CVAP 虛擬資產專業課程"
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">
                Description (English)
              </label>
              <textarea
                rows={2}
                value={mDescEn}
                onChange={(e) => setMDescEn(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">
                Description (繁體中文)
              </label>
              <textarea
                rows={2}
                value={mDescZh}
                onChange={(e) => setMDescZh(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="text-xs flex items-center gap-3">
              <label className="font-semibold text-slate-700">Badge Color</label>
              <input
                type="color"
                value={mColor}
                onChange={(e) => setMColor(e.target.value)}
                className="w-10 h-8 rounded border border-slate-300 cursor-pointer"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMainModalOpen(false)}
                className="rounded border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Main Section
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Sub-Section Modal */}
      {subModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveSubSection}
            className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingSub ? "Configure Sub-Section" : "Add Sub-Section"}
              </h3>
              <button
                type="button"
                onClick={() => setSubModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">
                Parent Main Section
              </label>
              <select
                value={sMainId}
                onChange={(e) => setSMainId(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="">-- Unassigned --</option>
                {mainSections.map((ms) => (
                  <option key={ms.id} value={ms.id}>
                    {ms.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Sub-Section Name (EN) *
                </label>
                <input
                  type="text"
                  required
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder="e.g. CVAP Quiz 1"
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Sub-Section Name (繁體中文)
                </label>
                <input
                  type="text"
                  value={sNameZh}
                  onChange={(e) => setSNameZh(e.target.value)}
                  placeholder="e.g. CVAP 測驗 1"
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold text-slate-700 mb-1">
                Description
              </label>
              <input
                type="text"
                value={sDesc}
                onChange={(e) => setSDesc(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2"
              />
            </div>

            {/* Sub-Section Authentication Mode */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
              <div className="font-semibold text-slate-800">
                Sub-Section Access Mode
              </div>
              <div className="flex gap-5">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={!sRequiresLogin}
                    onChange={() => setSRequiresLogin(false)}
                  />
                  No login required (Public / Open Access)
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    checked={sRequiresLogin}
                    onChange={() => setSRequiresLogin(true)}
                  />
                  Login required
                </label>
              </div>

              {sRequiresLogin && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Sub-Section Username (Optional)
                      </label>
                      <input
                        type="text"
                        value={sAccessUsername}
                        onChange={(e) => setSAccessUsername(e.target.value)}
                        placeholder="e.g. cvap_vip"
                        className="w-full rounded border border-slate-300 bg-white px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Sub-Section Password
                      </label>
                      <input
                        type="password"
                        value={sAccessPassword}
                        onChange={(e) => setSAccessPassword(e.target.value)}
                        placeholder={
                          editingSub ? "Leave blank to keep unchanged" : "Set password"
                        }
                        className="w-full rounded border border-slate-300 bg-white px-3 py-1.5"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="font-medium text-slate-700 mb-1">
                      Or Allow Specific Candidate Usernames (leave all unchecked to allow any active user):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {candidateUsers.map((u) => {
                        const checked = sAllowedIds.includes(u.id);
                        return (
                          <label
                            key={u.id}
                            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 cursor-pointer ${
                              checked
                                ? "bg-sky-50 border-sky-400 text-sky-900 font-medium"
                                : "bg-white border-slate-200 text-slate-600"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSAllowedIds((prev) =>
                                  prev.includes(u.id)
                                    ? prev.filter((x) => x !== u.id)
                                    : [...prev, u.id]
                                )
                              }
                            />
                            @{u.username}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSubModalOpen(false)}
                className="rounded border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Sub-Section
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
