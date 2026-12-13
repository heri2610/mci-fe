"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Area, ListResponse } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, Field, FilterDisclosure, Input, Modal, Pagination, PrimaryButton, SecondaryButton, SuccessNotice, TableState } from "@/components/management-ui";

interface AreaForm { code: string; name: string; description: string }

const emptyForm: AreaForm = { code: "", name: "", description: "" };

export default function AreasPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Area[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<AreaForm>(emptyForm);
  const [editing, setEditing] = useState<Area | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true); setError("");
      const query = new URLSearchParams({ page: String(page), limit: "10", ...(search ? { search } : {}) });
      const response = await apiRequest<ListResponse<Area>>(`/areas?${query}`);
      setItems(response.data.items); setTotalPages(response.data.pagination.totalPages);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat area");
    } finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); setError(""); }
  function openEdit(area: Area) { setEditing(area); setForm({ code: area.code, name: area.name, description: area.description ?? "" }); setModalOpen(true); setError(""); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = { code: form.code, name: form.name, description: form.description || null };
      await apiRequest(editing ? `/areas/${editing.id}` : "/areas", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      setEditing(null); setForm(emptyForm); setModalOpen(false); setNotice(editing ? "Area berhasil diperbarui." : "Area berhasil dibuat."); await load();
    } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menyimpan area"); }
    finally { setSaving(false); }
  }

  async function remove(area: Area) {
    if (!window.confirm(`Hapus area ${area.name}?`)) return;
    try { setError(""); await apiRequest(`/areas/${area.id}`, { method: "DELETE" }); setNotice("Area berhasil dihapus."); await load(); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menghapus area"); }
  }

  const canManage = user?.role === "superadmin";
  return (
    <AppShell>
      <div className="space-y-7">
        <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#102b46] via-[#153c5c] to-[#17606b] px-6 py-8 text-white shadow-[0_24px_70px_-35px_rgba(16,43,70,0.65)] sm:px-9 sm:py-10">
          <div className="absolute -right-16 -top-32 -z-10 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl" />
          <div className="absolute -bottom-36 right-1/4 -z-10 h-64 w-64 rounded-full bg-teal-300/15 blur-3xl" />
          <div className="flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-teal-100">
                <span className="h-2 w-2 rounded-full bg-teal-300 shadow-[0_0_12px_rgba(94,234,212,0.8)]" />
                MASTER DATA
              </div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Area kerja</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-200 sm:text-base">
                {canManage ? "Kelola area kerja dan pastikan cakupan akses user serta employee tetap tertata." : "Daftar area yang ditugaskan kepada Anda. Data ini tersedia dalam mode hanya-baca."}
              </p>
            </div>
            {canManage && (
              <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#123b55] shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/30">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 5v14m-7-7h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Tambah area
              </button>
            )}
          </div>
        </section>

        {error && <ErrorNotice message={error} />}
        {notice && <SuccessNotice message={notice} />}

        <FilterDisclosure activeCount={search ? 1 : 0} label="Filter area">
          <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari berdasarkan kode atau nama area…" />
        </FilterDisclosure>
        <section className="overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <h3 className="text-base font-bold text-[#102b46] sm:text-lg">Daftar area</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-5 py-4">Kode area</th>
                  <th className="px-5 py-4">Nama area</th>
                  <th className="px-5 py-4">Deskripsi</th>
                  {canManage && <th className="px-5 py-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <TableState loading={loading} empty={!items.length} colSpan={canManage ? 4 : 3} />
                {!loading && items.map((area) => (
                  <tr key={area.id} className="transition-colors hover:bg-teal-50/30">
                    <td className="px-5 py-5">
                      <span className="inline-flex rounded-lg border border-teal-100 bg-teal-50 px-2.5 py-1.5 font-mono text-xs font-bold tracking-wide text-teal-800">{area.code}</span>
                    </td>
                    <td className="px-5 py-5 font-semibold text-[#102b46]">{area.name}</td>
                    <td className="max-w-sm px-5 py-5 leading-5 text-slate-500">{area.description || "—"}</td>
                    {canManage && (
                      <td className="px-5 py-5 text-right">
                        <div className="flex justify-end gap-2">
                          <SecondaryButton onClick={() => openEdit(area)}>Edit</SecondaryButton>
                          <button type="button" onClick={() => void remove(area)} className="rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50">Hapus</button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </section>
      </div>
      {canManage && modalOpen && (
        <Modal title={editing ? "Edit area" : "Tambah area"} onClose={() => setModalOpen(false)}>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Kode area" required>
              <Input required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
            </Field>
            <Field label="Nama area" required>
              <Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Deskripsi">
              <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="min-h-28 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10" />
            </Field>
            <div className="flex justify-end gap-3 pt-2">
              <SecondaryButton onClick={() => setModalOpen(false)}>Batal</SecondaryButton>
              <PrimaryButton type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </AppShell>
  );
}
