"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Department, ListResponse } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, Field, FilterActions, FilterDisclosure, FilterField, Input, Modal, Pagination, PrimaryButton, SecondaryButton, SuccessNotice, TableState } from "@/components/management-ui";

const emptyForm = { code: "", name: "" };

export default function DepartmentsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Department[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [codeFilter, setCodeFilter] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [appliedCodeFilter, setAppliedCodeFilter] = useState("");
  const [appliedNameFilter, setAppliedNameFilter] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Department | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try { setLoading(true); setError(""); const query = new URLSearchParams({ page: String(page), limit: "10", ...(appliedCodeFilter ? { code: appliedCodeFilter } : {}), ...(appliedNameFilter ? { name: appliedNameFilter } : {}) }); const response = await apiRequest<ListResponse<Department>>(`/departments?${query}`); setItems(response.data.items); setTotalPages(response.data.pagination.totalPages); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat department"); }
    finally { setLoading(false); }
  }, [page, appliedCodeFilter, appliedNameFilter]);
  useEffect(() => { void load(); }, [load]);

  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(item: Department) { setEditing(item); setForm({ code: item.code, name: item.name }); setModalOpen(true); }
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setSaving(true); setError(""); try { await apiRequest(editing ? `/departments/${editing.id}` : "/departments", { method: editing ? "PATCH" : "POST", body: JSON.stringify(form) }); setModalOpen(false); setNotice(editing ? "Department berhasil diperbarui." : "Department berhasil dibuat."); await load(); } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menyimpan department"); } finally { setSaving(false); } }
  async function remove(item: Department) { if (!window.confirm(`Hapus department ${item.name}?`)) return; try { setError(""); await apiRequest(`/departments/${item.id}`, { method: "DELETE" }); setNotice("Department berhasil dihapus."); await load(); } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menghapus department"); } }

  const canManage = user?.role === "superadmin";
  return <AppShell>
    {error && <ErrorNotice message={error} />}{notice && <SuccessNotice message={notice} />}
    <FilterDisclosure activeCount={[appliedCodeFilter, appliedNameFilter].filter(Boolean).length} label="Filter department">
      <div className="grid grid-cols-12 items-end gap-x-4 gap-y-5"><div className="col-span-12 sm:col-span-4"><FilterField label="Department Code"><Input value={codeFilter} onChange={(event) => setCodeFilter(event.target.value)} /></FilterField></div><div className="col-span-12 sm:col-span-4"><FilterField label="Department Name"><Input value={nameFilter} onChange={(event) => setNameFilter(event.target.value)} /></FilterField></div><FilterActions onApply={() => { setAppliedCodeFilter(codeFilter); setAppliedNameFilter(nameFilter); setPage(1); }} onReset={() => { setCodeFilter(""); setNameFilter(""); setAppliedCodeFilter(""); setAppliedNameFilter(""); setPage(1); }} /></div>
    </FilterDisclosure>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-[#102b46]">Daftar department</h3>{canManage && <PrimaryButton onClick={openCreate}>Tambah department</PrimaryButton>}</div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th>{canManage && <th className="px-4 py-3 text-right">Action</th>}</tr></thead>
          <tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={canManage ? 3 : 2} />{!loading && items.map((item) => <tr key={item.id} className="hover:bg-slate-50"><td className="px-4 py-4 font-semibold text-cyan-700">{item.code}</td><td className="px-4 py-4 font-semibold text-[#102b46]">{item.name}</td>{canManage && <td className="px-4 py-4 text-right"><div className="flex justify-end gap-2"><SecondaryButton onClick={() => openEdit(item)}>Edit</SecondaryButton><button type="button" onClick={() => void remove(item)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Hapus</button></div></td>}</tr>)}</tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
    {canManage && modalOpen && <Modal title={editing ? "Edit department" : "Tambah department"} onClose={() => setModalOpen(false)}><form onSubmit={submit} className="space-y-4"><Field label="Code" required><Input required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} /></Field><Field label="Name" required><Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><div className="flex justify-end gap-3"><SecondaryButton onClick={() => setModalOpen(false)}>Batal</SecondaryButton><PrimaryButton type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</PrimaryButton></div></form></Modal>}
  </AppShell>;
}
