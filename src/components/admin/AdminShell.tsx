"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  FileSpreadsheet,
  ClipboardList,
  LogOut,
  ShieldCheck,
  ExternalLink,
  Users,
  FolderTree,
  Settings,
} from "lucide-react";

interface AdminShellProps {
  children: React.ReactNode;
  adminEmail?: string;
}

const NAV_ITEMS = [
  { href: "/admin", label: "DashBoard", icon: LayoutDashboard },
  { href: "/admin/sections", label: "Sections", icon: FolderTree },
  { href: "/admin/questions", label: "Upload & Questions", icon: Upload },
  { href: "/admin/exams", label: "Exams & Setup", icon: ClipboardList },
  { href: "/admin/exams/new", label: "Create Exam", icon: FileSpreadsheet },
  { href: "/admin/users", label: "User Management", icon: Users },
  { href: "/admin/settings", label: "Portal Branding", icon: Settings },
];

export default function AdminShell({ children, adminEmail }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 overflow-x-auto">
            <Link href="/admin" className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight">
                  MINGNAV Back Office
                </div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  Isolated Admin · AES-256-GCM
                </div>
              </div>
            </Link>

            <nav className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href ||
                      (item.href === "/admin/exams" &&
                        pathname.startsWith("/admin/exams") &&
                        pathname !== "/admin/exams/new");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition ${
                      active
                        ? "bg-sky-600 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white border border-slate-700 rounded-md px-2.5 py-1 transition"
            >
              Public Portal
              <ExternalLink className="w-3 h-3" />
            </Link>
            {adminEmail && (
              <span className="hidden xl:inline text-xs text-slate-400">
                {adminEmail}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 hover:bg-rose-600/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>
    </div>
  );
}
