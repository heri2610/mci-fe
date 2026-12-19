"use client";

import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-600">{eyebrow}</p><h2 className="mt-2 text-3xl font-bold tracking-tight text-[#102b46]">{title}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p></div>{action}</div>;
}

export function FilterDisclosure({ children, activeCount = 0, label = "Filter & pencarian" }: { children: ReactNode; activeCount?: number; label?: string }) {
  return (
    <details className="group relative z-20 mb-5 rounded-2xl border border-slate-200 bg-white shadow-sm open:z-50">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 marker:hidden [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-sm font-bold text-[#102b46]">{label}</span>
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

export function FilterActions({ onApply, onReset }: { onApply: () => void; onReset: () => void }) {
  return <><button type="button" onClick={onReset} className="col-span-6 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 sm:col-span-2">Reset</button><button type="button" onClick={onApply} className="col-span-6 rounded-xl bg-[#102b46] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#183d60] sm:col-span-2">Terapkan</button></>;
}

export function PrimaryButton({ children, type = "button", onClick, disabled = false }: { children: ReactNode; type?: "button" | "submit"; onClick?: () => void; disabled?: boolean }) {
  return <button type={type} onClick={onClick} disabled={disabled} className="rounded-xl bg-[#102b46] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#183d60] disabled:cursor-not-allowed disabled:opacity-50">{children}</button>;
}

export function SecondaryButton({ children, type = "button", onClick, disabled = false }: { children: ReactNode; type?: "button" | "submit"; onClick?: () => void; disabled?: boolean }) {
  return <button type={type} onClick={onClick} disabled={disabled} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">{children}</button>;
}

export function Modal({ title, children, onClose, size = "md" }: { title: string; children: ReactNode; onClose: () => void; size?: "md" | "lg" }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true"><div className={`max-h-[90vh] w-full ${size === "lg" ? "max-w-4xl" : "max-w-xl"} overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl`}><div className="mb-6 flex items-center justify-between"><h3 className="text-xl font-bold text-[#102b46]">{title}</h3><button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100" aria-label="Tutup">×</button></div>{children}</div></div>;
}

export function Field({ label, children, required = false }: { label: string; children: ReactNode; required?: boolean }) {
  return <label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">{label}{required && <span className="text-red-500"> *</span>}</span>{children}</label>;
}

export function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="relative block pt-2"><span className="absolute left-3 top-0 z-10 bg-white px-1 text-xs font-semibold text-slate-500">{label}</span>{children}</label>;
}

export function SearchSelect({ label, value, options, onChange, placeholder = "Semua", optionKey = "id", resetLabel = "Semua" }: { label: string; value: string; options: { id: number; code: string; name: string }[]; onChange: (value: string) => void; placeholder?: string; optionKey?: "id" | "code"; resetLabel?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((option) => String(option[optionKey]) === value);
  const filteredOptions = options.filter((option) => `${option.name} ${option.code}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  useEffect(() => {
    if (!open) return;
    function closeOnOutsideClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  return <FilterField label={label}><div ref={containerRef} className="relative"><input role="combobox" aria-expanded={open} aria-autocomplete="list" aria-label={label} value={open ? query : selected ? `${selected.name} (${selected.code})` : ""} onFocus={() => { setQuery(""); setOpen(true); }} onChange={(event) => setQuery(event.target.value)} placeholder={placeholder} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 pr-9 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" /><svg className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>{open && <ul role="listbox" className="absolute z-[100] mt-1 max-h-[400px] w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"><li role="option" aria-selected={!value}><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(""); setQuery(""); setOpen(false); }} className="w-full px-3 py-2.5 text-left text-sm text-slate-500 hover:bg-cyan-50">{resetLabel}</button></li>{filteredOptions.length ? filteredOptions.map((option) => <li key={option.id} role="option" aria-selected={String(option[optionKey]) === value}><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(String(option[optionKey])); setQuery(""); setOpen(false); }} className="w-full px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-cyan-50"><span className="font-medium">{option.name}</span><span className="ml-1 text-slate-500">({option.code})</span></button></li>) : <li className="px-3 py-3 text-sm text-slate-400">Data tidak ditemukan.</li>}</ul>}</div></FilterField>;
}

export function SearchMultiSelect({ value, options, onChange, placeholder = "Cari berdasarkan nama atau code…" }: { value: number[]; options: { id: number; code: string; name: string }[]; onChange: (value: number[]) => void; placeholder?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filteredOptions = options.filter((option) => `${option.name} ${option.code}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  useEffect(() => {
    if (!open) return;
    function closeOnOutsideClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  function toggle(id: number) {
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  }

  return <div ref={containerRef} className="relative">
    <div className="flex min-h-11 w-full flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-cyan-500 focus-within:ring-4 focus-within:ring-cyan-500/10">
      {value.map((id) => { const option = options.find((item) => item.id === id); return option ? <span key={id} className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-800">{option.name} ({option.code})<button type="button" onClick={() => toggle(id)} aria-label={`Hapus ${option.name}`} className="ml-1 text-cyan-700 hover:text-red-600">×</button></span> : null; })}
      <input role="combobox" aria-expanded={open} aria-autocomplete="list" value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} placeholder={value.length ? "Tambah pilihan…" : placeholder} className="min-w-36 flex-1 border-0 bg-transparent p-1 text-sm outline-none placeholder:text-slate-400" />
      {value.length > 0 && <button type="button" onClick={() => onChange([])} className="text-xs font-semibold text-slate-500 hover:text-red-600">Hapus semua</button>}
    </div>
    {open && <ul role="listbox" aria-multiselectable="true" className="absolute z-[100] mt-1 max-h-[400px] w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl">{filteredOptions.length ? filteredOptions.map((option) => <li key={option.id} role="option" aria-selected={value.includes(option.id)}><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => toggle(option.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-cyan-50"><span className={`flex h-4 w-4 items-center justify-center rounded border ${value.includes(option.id) ? "border-cyan-600 bg-cyan-600 text-white" : "border-slate-300"}`}>{value.includes(option.id) && "✓"}</span><span><span className="font-medium">{option.name}</span><span className="ml-1 text-slate-500">({option.code})</span></span></button></li>) : <li className="px-3 py-3 text-sm text-slate-400">Data tidak ditemukan.</li>}</ul>}
  </div>;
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
