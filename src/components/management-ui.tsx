"use client";

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-600">{eyebrow}</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-[#102b46]">{title}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p></div>{action}</div>;
}

export function FilterDisclosure({ children, activeCount = 0, label = "Filter & pencarian" }: { children: ReactNode; activeCount?: number; label?: string }) {
  return (
    <details className="group mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 marker:hidden [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-sm font-bold text-[#102b46]">{label}</span>
          <span className="mt-1 block text-xs text-slate-500">Buka untuk mengatur pencarian dan filter.</span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {activeCount > 0 && <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-bold text-cyan-700">{activeCount} aktif</span>}
          <svg className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </summary>
      <div className="border-t border-slate-100 p-5">{children}</div>
    </details>
  );
}

export function PrimaryButton({ children, type = "button", onClick, disabled = false }: { children: ReactNode; type?: "button" | "submit"; onClick?: () => void; disabled?: boolean }) {
  return <button type={type} onClick={onClick} disabled={disabled} className="rounded-xl bg-[#102b46] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#183d60] disabled:cursor-not-allowed disabled:opacity-50">{children}</button>;
}

export function SecondaryButton({ children, type = "button", onClick, disabled = false }: { children: ReactNode; type?: "button" | "submit"; onClick?: () => void; disabled?: boolean }) {
  return <button type={type} onClick={onClick} disabled={disabled} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">{children}</button>;
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true"><div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-6 flex items-center justify-between"><h3 className="text-xl font-bold text-[#102b46]">{title}</h3><button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100" aria-label="Tutup">×</button></div>{children}</div></div>;
}

export function Field({ label, children, required = false }: { label: string; children: ReactNode; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">{label}{required && <span className="text-red-500"> *</span>}</span>{children}</label>;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 ${props.className ?? ""}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 ${props.className ?? ""}`} />;
}

export function ErrorNotice({ message }: { message: string }) {
  return <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{message}</p>;
}

export function SuccessNotice({ message }: { message: string }) {
  return <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{message}</p>;
}

export function TableState({ loading, empty, colSpan }: { loading: boolean; empty: boolean; colSpan: number }) {
  if (!loading && !empty) return null;
  return <tr><td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-slate-500">{loading ? "Memuat data…" : "Belum ada data."}</td></tr>;
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500"><span>Halaman {page} dari {totalPages}</span><div className="flex gap-2"><SecondaryButton onClick={() => onChange(page - 1)} disabled={page <= 1}>Sebelumnya</SecondaryButton><SecondaryButton onClick={() => onChange(page + 1)} disabled={page >= totalPages}>Berikutnya</SecondaryButton></div></div>;
}

export function AccessDenied() {
  return <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-sm text-red-700">Anda tidak memiliki akses ke halaman ini.</div>;
}
