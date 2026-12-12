"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAuth } from "./auth-provider";

function LoadingState() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb]">
      <div className="flex items-center gap-3 text-sm text-slate-500"><span className="h-2 w-2 animate-pulse rounded-full bg-cyan-500" /> Memuat sesi…</div>
    </main>
  );
}

const allNavigation = [
  { href: "/", label: "Dashboard", superadmin: false },
  { href: "/areas", label: "Areas", superadmin: false },
  { href: "/users", label: "Users", superadmin: true },
  { href: "/departments", label: "Departments", superadmin: true },
  { href: "/employees", label: "Employees", superadmin: false },
  { href: "/devices", label: "Devices", superadmin: false },
];

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, status, logout } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [router, status]);

  if (status === "loading" || !user) return <LoadingState />;

  const isSuperadmin = user.role === "superadmin";
  const navigation = allNavigation.filter((item) => isSuperadmin || !item.superadmin);
  const initials = user.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1480px]">
        <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-[#102b46] px-6 py-7 text-white lg:flex lg:flex-col">
          <div className="mb-12 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400 font-black text-[#102b46]">ZK</div>
            <div><p className="text-sm font-bold tracking-wide">ZK ATTENDANCE</p><p className="text-xs text-slate-300">Access control console</p></div>
          </div>
          <nav className="space-y-2 text-sm" aria-label="Navigasi utama">
            {navigation.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return <Link key={item.href} href={item.href} className={`block rounded-xl px-4 py-3 font-semibold transition ${active ? "bg-white/10 text-cyan-200" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>{item.label}</Link>;
            })}
          </nav>
          <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300"><p className="mb-2 font-semibold text-white">Device workspace</p><p>Semua interaksi langsung device tersedia dari detail Devices.</p></div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-10">
            <div className="flex items-center justify-between gap-4">
              <div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-600">Workspace</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-[#102b46]">ZK Attendance</h1></div>
              <div className="flex items-center gap-3">
                <div className="hidden text-right sm:block"><p className="text-sm font-semibold text-slate-800">{user.name}</p><p className="text-xs text-slate-500">{isSuperadmin ? "Superadmin" : "Area administrator"}</p></div>
                <div className="grid h-10 w-10 place-items-center rounded-full bg-[#102b46] text-sm font-bold text-cyan-200">{initials}</div>
                <button type="button" onClick={() => void logout()} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">Keluar</button>
              </div>
            </div>
            <nav className="mt-4 flex gap-2 overflow-x-auto lg:hidden" aria-label="Navigasi mobile">
              {navigation.map((item) => <Link key={item.href} href={item.href} className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)) ? "bg-cyan-50 text-cyan-700" : "text-slate-500"}`}>{item.label}</Link>)}
            </nav>
          </header>
          <div className="p-5 sm:p-10">{children}</div>
        </section>
      </div>
    </main>
  );
}
