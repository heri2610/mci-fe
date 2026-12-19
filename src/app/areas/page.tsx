"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Area, ListResponse } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, Field, FilterActions, FilterDisclosure, FilterField, Input, Modal, Pagination, PrimaryButton, SecondaryButton, SuccessNotice, TableState } from "@/components/management-ui";

interface AreaForm { code: string; name: string; description: string }

const emptyForm: AreaForm = { code: "", name: "", description: "" };

export default function AreasPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Area[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [codeFilter, setCodeFilter] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [appliedCodeFilter, setAppliedCodeFilter] = useState("");
  const [appliedNameFilter, setAppliedNameFilter] = useState("");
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
      const query = new URLSearchParams({ page: String(page), limit: "10", ...(appliedCodeFilter ? { code: appliedCodeFilter } : {}), ...(appliedNameFilter ? { name: appliedNameFilter } : {}) });
      const response = await apiRequest<ListResponse<Area>>(`/areas?${query}`);
      setItems(response.data.items); setTotalPages(response.data.pagination.totalPages);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat area");
    } finally { setLoading(false); }
  }, [page, appliedCodeFilter, appliedNameFilter]);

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


        {error && <ErrorNotice message={error} />}
        {notice && <SuccessNotice message={notice} />}

        <FilterDisclosure activeCount={[appliedCodeFilter, appliedNameFilter].filter(Boolean).length} label="Filter area">
          <div className="grid grid-cols-12 items-end gap-x-4 gap-y-5"><div className="col-span-12 sm:col-span-4"><FilterField label="Area Code"><Input value={codeFilter} onChange={(event) => setCodeFilter(event.target.value)} /></FilterField></div><div className="col-span-12 sm:col-span-4"><FilterField label="Area Name"><Input value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} /></FilterField></div><FilterActions onApply={() => { setAppliedCodeFilter(codeFilter); setAppliedNameFilter(nameFilter); setPage(1); }} onReset={() => { setCodeFilter(""); setNameFilter(""); setAppliedCodeFilter(""); setAppliedNameFilter(""); setPage(1); }} /></div>
        </FilterDisclosure>
        <section className="overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-7">
            <h3 className="text-base font-bold text-[#102b46] sm:text-lg">Daftar area</h3>
            {canManage && <PrimaryButton onClick={openCreate}>Tambah area</PrimaryButton>}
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
