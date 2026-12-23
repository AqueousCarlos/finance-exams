"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import {
  ClipboardList,
  PlusCircle,
  ShieldAlert,
  Upload,
  Users,
  Activity,
  Filter,
} from "lucide-react";

interface OverviewData {
  stats: {
    mainSectionCount: number;
    sectionCount: number;
    questionCount: number;
    examCount: number;
    publishedExamCount: number;
    candidateUserCount: number;
    totalAttempts: number;
    publicAttemptCount: number;
    userAttemptCount: number;
    passRate: number;
  };
  chartSeries: Array<{
    label: string;
    count: number;
    testCount: number;
    practiceCount: number;
  }>;
  candidateUsers: Array<{
    id: string;
    username: string;
    fullName: string;
    isActive: boolean;
  }>;
  recentAttempts: Array<{
    id: string;
    candidateName: string;
    candidateUsername: string | null;
    accessType: string;
    examModeSnapshot: "TEST" | "PRACTICE";
    status: string;
    percentage: number;
    passed: boolean;
    timeTakenSec: number;
    startedAt: string;
    submittedAt: string | null;
    createdAt: string;
    exam: { name: string; slug: string; examMode: string };
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    target: string | null;
    detail: string | null;
    ipAddress: string | null;
    createdAt: string;
    admin: { name: string; email: string };
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const [range, setRange] = useState<"24h" | "7d" | "30d" | "all">("7d");
  const [mode, setMode] = useState<"ALL" | "TEST" | "PRACTICE">("ALL");
  const [access, setAccess] = useState<"ALL" | "PUBLIC" | "USER">("ALL");
  const [username, setUsername] = useState("");

  async function loadOverview() {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        range,
        mode,
        access,
        ...(username ? { username } : {}),
      });
      const res = await fetch(`/api/admin/overview?${qs.toString()}`);
      const ov = await res.json();
      if (res.ok && ov?.stats) setData(ov);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetch("/api/admin/auth/me")
      .then((r) => r.json())
      .then((me) => {
        if (me?.admin?.email) setAdminEmail(me.admin.email);
      });
  }, []);

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, mode, access, username]);

  const series = data?.chartSeries ?? [];
  const maxVal = Math.max(2, ...series.map((s) => s.count));

  // Build SVG polyline points
  const chartW = 640;
  const chartH = 190;
  const padX = 28;
  const padY = 20;
  const usableW = chartW - padX * 2;
  const usableH = chartH - padY * 2;

  const pts = series.map((pt, i) => {
    const x =
      series.length > 1
        ? padX + (i / (series.length - 1)) * usableW
        : padX + usableW / 2;
    const y = padY + usableH - (pt.count / maxVal) * usableH;
    return { x, y, ...pt };
  });

  const linePath =
    pts.length > 0
      ? pts.map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ")
      : "";
  const areaPath =
    pts.length > 0
      ? `${linePath} L${pts[pts.length - 1].x},${padY + usableH} L${pts[0].x},${padY + usableH} Z`
      : "";

  return (
    <AdminShell adminEmail={adminEmail}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            DashBoard &amp; Access Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track public access and specific candidate username attempts across Test &amp; Practice modes
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/questions"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Questions
          </Link>
          <Link
            href="/admin/exams/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Create New Exam
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <Filter className="w-3.5 h-3.5 text-sky-600" />
            Filters:
          </span>
          <select
            value={mode}
            onChange={(e) =>
              setMode(e.target.value as "ALL" | "TEST" | "PRACTICE")
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">All Modes (Test &amp; Practice)</option>
            <option value="TEST">Test Mode Only</option>
            <option value="PRACTICE">Practice Mode Only</option>
          </select>

          <select
            value={access}
            onChange={(e) =>
              setAccess(e.target.value as "ALL" | "PUBLIC" | "USER")
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">All Access (Public &amp; Users)</option>
            <option value="PUBLIC">Public Open Access Only</option>
            <option value="USER">Specific Username Only</option>
          </select>

          <select
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
          >
            <option value="">All Usernames</option>
            {data?.candidateUsers.map((u) => (
              <option key={u.id} value={u.username}>
                {u.username} ({u.fullName})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1 text-xs">
          {(
            [
              { k: "24h", label: "24 Hrs" },
              { k: "7d", label: "7 Days" },
              { k: "30d", label: "30 Days" },
              { k: "all", label: "All" },
            ] as const
          ).map((btn) => (
            <button
              key={btn.k}
              type="button"
              onClick={() => setRange(btn.k)}
              className={`px-3 py-1 rounded-md font-medium cursor-pointer transition ${
                range === btn.k
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading dashboard metrics...
        </div>
      ) : data ? (
        <>
          {/* Top Dashboard Row: Chart + KPI Grid matching Attachment 1 Page 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Exams Taken Chart */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-600" />
                    Exams Taken
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Total filtered attempts: {data.stats.totalAttempts} (Public:{" "}
                    {data.stats.publicAttemptCount} · Username:{" "}
                    {data.stats.userAttemptCount})
                  </p>
                </div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  Pass Rate: {data.stats.passRate}%
                </span>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH + 22}`}
                  className="w-full h-52"
                >
                  <defs>
                    <linearGradient id="examArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22c55e" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {/* Grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                    const y = padY + usableH - ratio * usableH;
                    const val = Math.round(ratio * maxVal);
                    return (
                      <g key={idx}>
                        <line
                          x1={padX}
                          y1={y}
                          x2={chartW - padX}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={padX - 6}
                          y={y + 3}
                          textAnchor="end"
                          fontSize="9"
                          fill="#94a3b8"
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}
                  {areaPath && <path d={areaPath} fill="url(#examArea)" />}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#22c55e"
                      strokeWidth="2.2"
                    />
                  )}
                  {pts.map((p, idx) => (
                    <g key={idx}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r="3.8"
                        fill="#ffffff"
                        stroke="#16a34a"
                        strokeWidth="2"
                      />
                      <text
                        x={p.x}
                        y={chartH + 14}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#64748b"
                      >
                        {p.label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* KPI Tiles */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                <span className="text-xs text-slate-500">Exams</span>
                <div>
                  <div className="text-2xl font-bold text-slate-900">
                    {data.stats.examCount}
                  </div>
                  <div className="text-[11px] text-emerald-600">
                    {data.stats.publishedExamCount} Published
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                <span className="text-xs text-slate-500">Candidate Users</span>
                <div>
                  <div className="text-2xl font-bold text-slate-900">
                    {data.stats.candidateUserCount}
                  </div>
                  <Link
                    href="/admin/users"
                    className="text-[11px] text-sky-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Users className="w-3 h-3" />
                    Manage Users
                  </Link>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                <span className="text-xs text-slate-500">Sections</span>
                <div>
                  <div className="text-2xl font-bold text-slate-900">
                    {data.stats.mainSectionCount} / {data.stats.sectionCount}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Main / Sub Sections
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
                <span className="text-xs text-slate-500">Questions</span>
                <div>
                  <div className="text-2xl font-bold text-slate-900">
                    {data.stats.questionCount}
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    AES-256-GCM Encrypted
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Access Times Table & Audit Log */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-sky-600" />
                  Exam Access &amp; Attempt Log ({data.recentAttempts.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Candidate</th>
                      <th className="px-4 py-2.5 font-semibold">Access</th>
                      <th className="px-4 py-2.5 font-semibold">Exam &amp; Mode</th>
                      <th className="px-4 py-2.5 font-semibold">Access Time</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.recentAttempts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-6 text-center text-slate-500"
                        >
                          No attempts match the selected filters.
                        </td>
                      </tr>
                    ) : (
                      data.recentAttempts.map((a) => (
                        <tr key={a.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-slate-800">
                              {a.candidateName}
                            </div>
                            {a.candidateUsername && (
                              <div className="text-[11px] font-mono text-sky-700">
                                @{a.candidateUsername}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${
                                a.accessType === "username"
                                  ? "bg-indigo-100 text-indigo-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {a.accessType === "username" ? "Username" : "Public"}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="text-slate-800 line-clamp-1">
                              {a.exam.name}
                            </div>
                            <span
                              className={`inline-block text-[10px] font-semibold ${
                                a.examModeSnapshot === "PRACTICE"
                                  ? "text-purple-700"
                                  : "text-teal-700"
                              }`}
                            >
                              {a.examModeSnapshot}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-[11px] text-slate-500">
                            <div>
                              Start: {new Date(a.startedAt).toLocaleString()}
                            </div>
                            {a.submittedAt && (
                              <div>
                                End: {new Date(a.submittedAt).toLocaleString()}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {a.status === "SUBMITTED" ? (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full font-semibold ${
                                  a.passed
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {a.percentage}% · {a.passed ? "Pass" : "Fail"}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                In Progress
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-emerald-600" />
                  Admin Security Audit Log
                </h2>
              </div>
              <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                {data.auditLogs.map((log) => (
                  <div key={log.id} className="px-4 py-3 text-xs">
                    <div className="font-medium text-slate-800">
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono mr-1.5">
                        {log.action}
                      </span>
                      {log.target || ""}
                    </div>
                    <div className="text-slate-500 mt-0.5 text-[11px]">
                      {log.detail || log.admin.email} ·{" "}
                      {new Date(log.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </AdminShell>
  );
}
