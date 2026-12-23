"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { Settings, Upload, CheckCircle2, AlertCircle, Trash2 } from "lucide-react";

interface SiteSettingsForm {
  portalTitleEn: string;
  portalTitleZh: string;
  portalSubtitleEn: string;
  portalSubtitleZh: string;
  logoDataUrl: string | null;
  heroBadgeEn: string;
  heroBadgeZh: string;
  heroTitleEn: string;
  heroTitleZh: string;
  heroDescEn: string;
  heroDescZh: string;
  examHeaderTitle: string;
  examLogoDataUrl: string | null;
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<SiteSettingsForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setForm(d.settings);
      });
  }, []);

  function handleLogoFile(
    e: React.ChangeEvent<HTMLInputElement>,
    field: "logoDataUrl" | "examLogoDataUrl"
  ) {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    if (file.size > 1_000_000) {
      setMsg({ type: "err", text: "Logo file must be under 1 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm({ ...form, [field]: String(reader.result) });
    };
    reader.readAsDataURL(file);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ type: "err", text: data.error || "Save failed." });
        return;
      }
      setForm(data.settings);
      setMsg({
        type: "ok",
        text: "Portal branding, logo, and bilingual text updated.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Settings className="w-5 h-5 text-sky-600" />
          Public Portal Branding &amp; Text Settings
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Customize the public exam header text, uploaded logo, hero banner copy (EN / 繁體中文), and exam runner header branding
        </p>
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

      {!form ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading portal settings...
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6 text-xs">
          {/* Header & Logo */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-800 border-b border-slate-200 pb-2.5">
              1. Public Portal Header &amp; Logo
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Portal Title (English)
                </label>
                <input
                  type="text"
                  required
                  value={form.portalTitleEn}
                  onChange={(e) =>
                    setForm({ ...form, portalTitleEn: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Portal Title (繁體中文)
                </label>
                <input
                  type="text"
                  required
                  value={form.portalTitleZh}
                  onChange={(e) =>
                    setForm({ ...form, portalTitleZh: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Portal Subtitle (English)
                </label>
                <input
                  type="text"
                  required
                  value={form.portalSubtitleEn}
                  onChange={(e) =>
                    setForm({ ...form, portalSubtitleEn: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Portal Subtitle (繁體中文)
                </label>
                <input
                  type="text"
                  required
                  value={form.portalSubtitleZh}
                  onChange={(e) =>
                    setForm({ ...form, portalSubtitleZh: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              {form.logoDataUrl && (
                <img
                  src={form.logoDataUrl}
                  alt="Portal Logo Preview"
                  className="h-12 w-auto rounded border border-slate-200 bg-slate-50 p-1 object-contain"
                />
              )}
              <label className="inline-flex items-center gap-2 rounded bg-emerald-600 hover:bg-emerald-700 px-4 py-2 font-semibold text-white cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Portal Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleLogoFile(e, "logoDataUrl")}
                />
              </label>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoDataUrl: null })}
                  className="inline-flex items-center gap-1 rounded border border-rose-200 px-3 py-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Logo
                </button>
              )}
            </div>
          </div>

          {/* Hero Banner Text */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-800 border-b border-slate-200 pb-2.5">
              2. Front-End Hero Banner Text
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hero Badge (English)
                </label>
                <input
                  type="text"
                  required
                  value={form.heroBadgeEn}
                  onChange={(e) =>
                    setForm({ ...form, heroBadgeEn: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hero Badge (繁體中文)
                </label>
                <input
                  type="text"
                  required
                  value={form.heroBadgeZh}
                  onChange={(e) =>
                    setForm({ ...form, heroBadgeZh: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hero Headline (English)
                </label>
                <input
                  type="text"
                  required
                  value={form.heroTitleEn}
                  onChange={(e) =>
                    setForm({ ...form, heroTitleEn: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hero Headline (繁體中文)
                </label>
                <input
                  type="text"
                  required
                  value={form.heroTitleZh}
                  onChange={(e) =>
                    setForm({ ...form, heroTitleZh: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hero Description (English)
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.heroDescEn}
                  onChange={(e) =>
                    setForm({ ...form, heroDescEn: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hero Description (繁體中文)
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.heroDescZh}
                  onChange={(e) =>
                    setForm({ ...form, heroDescZh: e.target.value })
                  }
                  className="w-full rounded border border-slate-300 px-3 py-2"
                />
              </div>
            </div>
          </div>

          {/* Exam Runner Header */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-800 border-b border-slate-200 pb-2.5">
              3. Exam Taking &amp; Start Page Header
            </h2>
            <div className="max-w-md">
              <label className="block font-semibold text-slate-700 mb-1">
                Top-Left Exam Brand Text
              </label>
              <input
                type="text"
                required
                value={form.examHeaderTitle}
                onChange={(e) =>
                  setForm({ ...form, examHeaderTitle: e.target.value })
                }
                className="w-full rounded border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {form.examLogoDataUrl && (
                <img
                  src={form.examLogoDataUrl}
                  alt="Exam Logo Preview"
                  className="h-10 w-auto rounded border border-slate-200 bg-slate-50 p-1 object-contain"
                />
              )}
              <label className="inline-flex items-center gap-2 rounded bg-sky-600 hover:bg-sky-700 px-4 py-2 font-semibold text-white cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Exam Header Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleLogoFile(e, "examLogoDataUrl")}
                />
              </label>
              {form.examLogoDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, examLogoDataUrl: null })}
                  className="inline-flex items-center gap-1 rounded border border-rose-200 px-3 py-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Exam Logo
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 px-6 py-2.5 font-semibold text-white cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? "Saving..." : "Save Branding & Text"}
            </button>
          </div>
        </form>
      )}
    </AdminShell>
  );
}
