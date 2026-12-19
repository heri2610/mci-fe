"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Area, ListResponse, User } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { AccessDenied, ErrorNotice, Field, FilterActions, FilterDisclosure, FilterField, Input, Modal, Pagination, PrimaryButton, SecondaryButton, Select, SuccessNotice, TableState } from "@/components/management-ui";

interface UserForm { name: string; username: string; password: string; role: "superadmin" | "admin_area"; isActive: boolean; areaIds: number[] }
const emptyForm: UserForm = { name: "", username: "", password: "", role: "admin_area", isActive: true, areaIds: [] };

export default function UsersPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<User[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [usernameFilter, setUsernameFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [appliedUsernameFilter, setAppliedUsernameFilter] = useState("");
  const [appliedRoleFilter, setAppliedRoleFilter] = useState("");
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [editing, setEditing] = useState<User | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try { setLoading(true); setError(""); const query = new URLSearchParams({ page: String(page), pageSize: "10", ...(appliedUsernameFilter ? { username: appliedUsernameFilter } : {}), ...(appliedRoleFilter ? { role: appliedRoleFilter } : {}) }); const [usersResponse, areasResponse] = await Promise.all([apiRequest<ListResponse<User>>(`/users?${query}`), apiRequest<ListResponse<Area>>("/areas?limit=100")]); setItems(usersResponse.data.items); setTotalPages(usersResponse.data.pagination.totalPages); setAreas(areasResponse.data.items); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat users"); }
    finally { setLoading(false); }
  }, [page, appliedUsernameFilter, appliedRoleFilter]);
  useEffect(() => { void load(); }, [load]);

  if (user?.role !== "superadmin") return <AppShell><AccessDenied /></AppShell>;

  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(item: User) { setEditing(item); setForm({ name: item.name, username: item.username, password: "", role: item.role, isActive: item.isActive, areaIds: item.areas.map((area) => area.id) }); setModalOpen(true); }
  function selectedAreas(event: ChangeEvent<HTMLSelectElement>) { return Array.from(event.target.selectedOptions).map((option) => Number(option.value)); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (form.role === "admin_area" && form.areaIds.length === 0) { setError("admin_area wajib memiliki minimal satu area assignment"); return; }
    if (!editing && !form.password) { setError("Password wajib diisi saat membuat user"); return; }
    setSaving(true);
    try { const payload: Record<string, unknown> = { name: form.name, username: form.username, role: form.role, isActive: form.isActive, areaIds: form.areaIds }; if (form.password) payload.password = form.password; await apiRequest(editing ? `/users/${editing.id}` : "/users", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) }); setModalOpen(false); setNotice(editing ? "User berhasil diperbarui." : "User berhasil dibuat."); await load(); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menyimpan user"); }
    finally { setSaving(false); }
  }
  async function deactivate(item: User) { if (!window.confirm(`Nonaktifkan user ${item.username}?`)) return; try { setError(""); await apiRequest(`/users/${item.id}`, { method: "DELETE" }); setNotice("User berhasil dinonaktifkan."); await load(); } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menonaktifkan user"); } }

  return <AppShell>
    {error && <ErrorNotice message={error} />}{notice && <SuccessNotice message={notice} />}
    <FilterDisclosure activeCount={[appliedUsernameFilter, appliedRoleFilter].filter(Boolean).length} label="Filter user">
      <div className="grid grid-cols-12 items-end gap-x-4 gap-y-5"><div className="col-span-12 sm:col-span-4"><FilterField label="Username"><Input value={usernameFilter} onChange={(event) => setUsernameFilter(event.target.value)} /></FilterField></div><div className="col-span-12 sm:col-span-4"><FilterField label="Role"><Select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="">Semua role</option><option value="superadmin">superadmin</option><option value="admin_area">admin_area</option></Select></FilterField></div><FilterActions onApply={() => { setAppliedUsernameFilter(usernameFilter); setAppliedRoleFilter(roleFilter); setPage(1); }} onReset={() => { setUsernameFilter(""); setRoleFilter(""); setAppliedUsernameFilter(""); setAppliedRoleFilter(""); setPage(1); }} /></div>
    </FilterDisclosure>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-[#102b46]">Daftar user</h3><PrimaryButton onClick={openCreate}>Tambah user</PrimaryButton></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Areas</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={5} />{!loading && items.map((item) => <tr key={item.id} className="hover:bg-slate-50"><td className="px-4 py-4"><p className="font-semibold text-[#102b46]">{item.name}</p><p className="text-xs text-slate-500">{item.username}</p></td><td className="px-4 py-4"><span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-700">{item.role}</span></td><td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${item.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{item.isActive ? "Active" : "Inactive"}</span></td><td className="max-w-xs px-4 py-4 text-xs text-slate-500">{item.hasGlobalAccess ? "All areas" : item.areas.map((area) => `${area.code} · ${area.name}`).join(", ") || "—"}</td><td className="px-4 py-4 text-right"><div className="flex justify-end gap-2"><SecondaryButton onClick={() => openEdit(item)}>Edit</SecondaryButton>{item.id !== user.id && item.isActive && <button type="button" onClick={() => void deactivate(item)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Nonaktifkan</button>}</div></td></tr>)}</tbody></table></div>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
    {modalOpen && <Modal title={editing ? "Edit user" : "Tambah user"} onClose={() => setModalOpen(false)}><form onSubmit={submit} className="space-y-4"><Field label="Name" required><Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><Field label="Username" required><Input required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></Field><Field label={editing ? "Password baru (opsional)" : "Password"} required={!editing}><Input type="password" required={!editing} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></Field><Field label="Role" required><Select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserForm["role"], areaIds: event.target.value === "superadmin" ? [] : form.areaIds })}><option value="admin_area">admin_area</option><option value="superadmin">superadmin</option></Select></Field>{form.role === "admin_area" && <Field label="Assigned areas (multiple)" required><Select multiple required value={form.areaIds.map(String)} onChange={(event) => setForm({ ...form, areaIds: selectedAreas(event) })} className="min-h-32">{areas.map((area) => <option key={area.id} value={area.id}>{area.code} · {area.name}</option>)}</Select><span className="mt-1 block text-xs text-slate-400">Gunakan Ctrl/Cmd untuk memilih beberapa area.</span></Field>}<label className="flex items-center gap-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Active</label><div className="flex justify-end gap-3"><SecondaryButton onClick={() => setModalOpen(false)}>Batal</SecondaryButton><PrimaryButton type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</PrimaryButton></div></form></Modal>}
  </AppShell>;
}
