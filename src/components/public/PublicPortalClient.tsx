"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  ArrowRight,
  ArrowLeft,
  Clock,
  CheckCircle2,
  FileText,
  Globe,
  Lock,
  BookOpen,
  Shield,
  Briefcase,
  Users,
  TrendingUp,
  BarChart3,
  Landmark,
  Scale,
  Coins,
} from "lucide-react";

export interface PortalSettings {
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
}

export interface PortalExam {
  id: string;
  slug: string;
  name: string;
  brandName: string;
  subSectionId: string | null;
  durationMinutes: number;
  minPassPercentage: number;
  examMode: "TEST" | "PRACTICE";
  requiresLogin: boolean;
  _count: { examQuestions: number };
}

export interface PortalSubSection {
  id: string;
  name: string;
  nameZh: string | null;
  slug: string;
  description: string | null;
  requiresLogin: boolean;
  _count: { questions: number };
  exams: PortalExam[];
}

export interface PortalMainSection {
  id: string;
  name: string;
  nameZh: string | null;
  slug: string;
  descriptionEn: string | null;
  descriptionZh: string | null;
  iconKey: string;
  colorHex: string;
  subSections: PortalSubSection[];
}

function renderSectionIcon(iconKey: string) {
  switch (iconKey) {
    case "coins":
      return <Coins className="w-5 h-5" />;
    case "shield":
      return <Shield className="w-5 h-5" />;
    case "briefcase":
      return <Briefcase className="w-5 h-5" />;
    case "users":
      return <Users className="w-5 h-5" />;
    case "trending":
      return <TrendingUp className="w-5 h-5" />;
    case "bar-chart":
      return <BarChart3 className="w-5 h-5" />;
    case "award":
      return <Award className="w-5 h-5" />;
    case "landmark":
      return <Landmark className="w-5 h-5" />;
    case "scale":
      return <Scale className="w-5 h-5" />;
    default:
      return <BookOpen className="w-5 h-5" />;
  }
}

export default function PublicPortalClient({
  settings,
  mainSections,
  publishedExams,
}: {
  settings: PortalSettings;
  mainSections: PortalMainSection[];
  publishedExams: PortalExam[];
}) {
  const [lang, setLang] = useState<"en" | "zh">("en");
  const [selectedMainId, setSelectedMainId] = useState<string | null>(null);

  const isZh = lang === "zh";
  const selectedMain =
    mainSections.find((m) => m.id === selectedMainId) ?? null;

  const t = {
    langBtn: isZh ? "語言：繁體中文" : "Language: English",
    categoriesHeading: isZh
      ? `考試科目分類 (${mainSections.length})`
      : `EXAMINATION CATEGORIES (${mainSections.length})`,
    allExamsHeading: isZh
      ? `所有已發佈模擬考試 (${publishedExams.length})`
      : `AVAILABLE MOCK EXAMINATIONS (${publishedExams.length})`,
    backToCategories: isZh ? "返回所有科目分類" : "Back to All Categories",
    startQuestions: isZh ? "進入題庫 / 模擬試" : "Start questions",
    subSectionsLabel: isZh ? "子章節" : "Sub-sections",
    questionsLabel: isZh ? "題" : "Questions",
    openAccess: isZh ? "公開存取" : "Open Access",
    loginRequired: isZh ? "需要登入驗證" : "Login Required",
    mins: isZh ? "分鐘" : "Mins",
    unlimited: isZh ? "不限時" : "Unlimited",
    pass: isZh ? "及格" : "Pass",
    modeTest: isZh ? "模式：計時模擬試" : "Mode: Timed Mock Test",
    modePractice: isZh ? "模式：即時解析練習" : "Mode: Practice (Instant Answers)",
    startMockExam: isZh ? "開始模擬考試" : "Start Mock Exam",
    noExamsInSection: isZh
      ? "此科目分類目前尚未有已發佈的模擬試卷。"
      : "No published mock exams in this category yet.",
    footerRight: isZh
      ? "伺服器端評分 · 題庫加密保護"
      : "Server-Graded · Protected Question Bank",
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header — No Admin Back Office link; replaced with Language Switcher */}
      <header className="bg-[#1b9aaa] text-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {settings.logoDataUrl ? (
              <img
                src={settings.logoDataUrl}
                alt="Portal Logo"
                className="h-10 w-auto max-w-[140px] rounded bg-white/95 p-1 object-contain shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center font-bold text-base shrink-0">
                M
              </div>
            )}
            <div className="min-w-0">
              <div className="font-bold text-base tracking-tight truncate">
                {isZh ? settings.portalTitleZh : settings.portalTitleEn}
              </div>
              <div className="text-[11px] text-cyan-100 truncate">
                {isZh ? settings.portalSubtitleZh : settings.portalSubtitleEn}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white/15 rounded-lg p-1 shrink-0">
            <Globe className="w-3.5 h-3.5 ml-1.5 text-cyan-100 hidden sm:inline" />
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer ${
                lang === "en"
                  ? "bg-white text-[#157f8c]"
                  : "text-white hover:bg-white/10"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLang("zh")}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer ${
                lang === "zh"
                  ? "bg-white text-[#157f8c]"
                  : "text-white hover:bg-white/10"
              }`}
            >
              繁體中文
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-9 sm:py-11">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-3 py-1 text-xs font-semibold text-cyan-800 mb-3">
              <Award className="w-3.5 h-3.5" />
              {isZh ? settings.heroBadgeZh : settings.heroBadgeEn}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {isZh ? settings.heroTitleZh : settings.heroTitleEn}
            </h1>
            <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
              {isZh ? settings.heroDescZh : settings.heroDescEn}
            </p>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Main Section View OR Drill-down Sub-Section View */}
        {!selectedMain ? (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
              {t.categoriesHeading}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mainSections.map((ms) => {
                const totalQs = ms.subSections.reduce(
                  (acc, sub) => acc + sub._count.questions,
                  0
                );
                const totalExams = ms.subSections.reduce(
                  (acc, sub) => acc + sub.exams.length,
                  0
                );
                return (
                  <button
                    key={ms.id}
                    type="button"
                    onClick={() => setSelectedMainId(ms.id)}
                    className="text-left bg-white rounded-xl border border-slate-200 hover:border-[#1b9aaa] shadow-xs hover:shadow-md transition p-5 flex flex-col justify-between group cursor-pointer"
                  >
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-xs"
                          style={{ backgroundColor: ms.colorHex || "#1b9aaa" }}
                        >
                          {renderSectionIcon(ms.iconKey)}
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#1b9aaa] transition" />
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {isZh && ms.nameZh ? ms.nameZh : ms.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-3 leading-relaxed">
                        {isZh
                          ? ms.descriptionZh || ms.descriptionEn || ""
                          : ms.descriptionEn || ""}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {ms.subSections.length} {t.subSectionsLabel} ·{" "}
                          {totalQs} {t.questionsLabel} · {totalExams}{" "}
                          {isZh ? "份試卷" : "Exams"}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                        {t.startQuestions}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedMainId(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1b9aaa] hover:underline mb-2 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t.backToCategories}
                </button>
                <h2 className="text-xl font-bold text-slate-900">
                  {isZh && selectedMain.nameZh
                    ? selectedMain.nameZh
                    : selectedMain.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isZh
                    ? selectedMain.descriptionZh || selectedMain.descriptionEn
                    : selectedMain.descriptionEn}
                </p>
              </div>
            </div>

            {selectedMain.subSections.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                {t.noExamsInSection}
              </div>
            ) : (
              <div className="space-y-6">
                {selectedMain.subSections.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {isZh && sub.nameZh ? sub.nameZh : sub.name}
                        </h3>
                        {sub.description && (
                          <p className="text-xs text-slate-500 mt-0.5">
                            {sub.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">
                          {sub._count.questions} {t.questionsLabel}
                        </span>
                        {sub.requiresLogin ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            <Lock className="w-3 h-3" />
                            {t.loginRequired}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {t.openAccess}
                          </span>
                        )}
                      </div>
                    </div>

                    {sub.exams.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        {t.noExamsInSection}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sub.exams.map((exam) => {
                          const needsLogin =
                            exam.requiresLogin || sub.requiresLogin;
                          return (
                            <div
                              key={exam.id}
                              className="rounded-lg border border-slate-200 p-4 flex flex-col justify-between bg-slate-50/50"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <span className="text-[11px] font-semibold uppercase text-[#1b9aaa]">
                                    {exam.brandName}
                                  </span>
                                  {needsLogin ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                      <Lock className="w-2.5 h-2.5" />
                                      {t.loginRequired}
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                      {t.openAccess}
                                    </span>
                                  )}
                                </div>
                                <div className="font-bold text-sm text-slate-900">
                                  {exam.name}
                                </div>
                                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                                  <span>
                                    {exam._count.examQuestions} {t.questionsLabel}
                                  </span>
                                  <span>·</span>
                                  <span>
                                    {exam.durationMinutes === 0
                                      ? t.unlimited
                                      : `${exam.durationMinutes} ${t.mins}`}
                                  </span>
                                  <span>·</span>
                                  <span>
                                    {t.pass} {exam.minPassPercentage}%
                                  </span>
                                </div>
                              </div>

                              <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between">
                                <span className="text-[11px] text-slate-500">
                                  {exam.examMode === "PRACTICE"
                                    ? t.modePractice
                                    : t.modeTest}
                                </span>
                                <Link
                                  href={`/exam/${exam.slug}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b9aaa] hover:bg-[#157f8c] px-3.5 py-1.5 text-xs font-semibold text-white transition"
                                >
                                  {t.startMockExam}
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* All Published Mock Exams Quick Grid */}
        {!selectedMain && publishedExams.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
              {t.allExamsHeading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {publishedExams.map((exam) => (
                <div
                  key={exam.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#1b9aaa]">
                        {exam.brandName}
                      </span>
                      {exam.requiresLogin ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                          <Lock className="w-3 h-3" />
                          {t.loginRequired}
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          {t.openAccess}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {exam.name}
                    </h3>

                    <div className="mt-4 grid grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {exam._count.examQuestions} {t.questionsLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {exam.durationMinutes === 0
                            ? t.unlimited
                            : `${exam.durationMinutes} ${t.mins}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {t.pass} {exam.minPassPercentage}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      {exam.examMode === "PRACTICE"
                        ? t.modePractice
                        : t.modeTest}
                    </span>
                    <Link
                      href={`/exam/${exam.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1b9aaa] hover:bg-[#157f8c] px-4 py-2 text-xs font-semibold text-white transition"
                    >
                      {t.startMockExam}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {isZh ? settings.portalTitleZh : settings.portalTitleEn}
          </span>
          <span>{t.footerRight}</span>
        </div>
      </footer>
    </div>
  );
}
