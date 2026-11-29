"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Area, ListResponse } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, Field, Input, Modal, PageHeader, Pagination, PrimaryButton, SecondaryButton, SuccessNotice, TableState } from "@/components/management-ui";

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
  return <AppShell><PageHeader eyebrow="Master data" title="Areas" description={canManage ? "Kelola seluruh area yang menjadi scope user dan employee." : "Area yang ditugaskan kepada Anda. Data bersifat read-only."} action={canManage ? <PrimaryButton onClick={openCreate}>Tambah area</PrimaryButton> : undefined} />
    {error && <ErrorNotice message={error} />}{notice && <SuccessNotice message={notice} />}
    <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 p-4"><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari kode atau nama area…" /></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Description</th>{canManage && <th className="px-4 py-3 text-right">Action</th>}</tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={canManage ? 4 : 3} />{!loading && items.map((area) => <tr key={area.id} className="hover:bg-slate-50"><td className="px-4 py-4 font-semibold text-cyan-700">{area.code}</td><td className="px-4 py-4 font-semibold text-[#102b46]">{area.name}</td><td className="px-4 py-4 text-slate-500">{area.description || "—"}</td>{canManage && <td className="px-4 py-4 text-right"><div className="flex justify-end gap-2"><SecondaryButton onClick={() => openEdit(area)}>Edit</SecondaryButton><button type="button" onClick={() => void remove(area)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Hapus</button></div></td>}</tr>)}</tbody></table></div><Pagination page={page} totalPages={totalPages} onChange={setPage} /></div>
    {canManage && modalOpen && <Modal title={editing ? "Edit area" : "Tambah area"} onClose={() => setModalOpen(false)}><form onSubmit={submit} className="space-y-4"><Field label="Code" required><Input required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} /></Field><Field label="Name" required><Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><Field label="Description"><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="min-h-24 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500" /></Field><div className="flex justify-end gap-3"><SecondaryButton onClick={() => setModalOpen(false)}>Batal</SecondaryButton><PrimaryButton type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</PrimaryButton></div></form></Modal>}
  </AppShell>;
}
