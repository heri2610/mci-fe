"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Area, Department, Employee, ListResponse, LookupOption } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, Field, FilterDisclosure, Input, Modal, PageHeader, Pagination, PrimaryButton, SecondaryButton, Select, SuccessNotice, TableState } from "@/components/management-ui";

interface EmployeeForm { employeeId: string; name: string; devProfilePicture: string; devPrivilege: "0" | "2" | "6" | "10" | "14"; nik: string; departmentId: string; areaIds: number[] }
const emptyForm: EmployeeForm = { employeeId: "", name: "", devProfilePicture: "", devPrivilege: "0", nik: "", departmentId: "", areaIds: [] };
interface LookupResponse { success: true; data: { items: LookupOption[] } }
const privileges = [{ value: "0", label: "0 · Normal User" }, { value: "2", label: "2 · Register" }, { value: "6", label: "6 · Admin" }, { value: "10", label: "10 · User Define" }, { value: "14", label: "14 · Super Administrator" }];

export default function EmployeesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Employee[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<LookupOption[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [form, setForm] = useState<EmployeeForm>(emptyForm);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {     setLoading(true); setError("");
    const query = new URLSearchParams({ page: String(page), limit: "10", ...(search ? { search } : {}), ...(employeeFilter ? { employeeId: employeeFilter } : {}), ...(areaFilter ? { areaId: areaFilter } : {}), ...(departmentFilter ? { departmentId: departmentFilter } : {}) });
    const lookupQuery = new URLSearchParams({ limit: "500", ...(areaFilter ? { areaId: areaFilter } : {}), ...(departmentFilter ? { departmentId: departmentFilter } : {}) });
    const [employeesResponse, areasResponse, departmentsResponse, employeeLookupResponse] = await Promise.all([apiRequest<ListResponse<Employee>>(`/employees?${query}`), apiRequest<ListResponse<Area>>("/areas?limit=100"), apiRequest<ListResponse<Department>>("/departments?limit=100"), apiRequest<LookupResponse>(`/employees/lookup?${lookupQuery}`)]);
    setItems(employeesResponse.data.items); setTotalPages(employeesResponse.data.pagination.totalPages); setAreas(areasResponse.data.items); setDepartments(departmentsResponse.data.items); setEmployeeOptions(employeeLookupResponse.data.items); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat employee"); }
    finally { setLoading(false); }
  }, [areaFilter, departmentFilter, employeeFilter, page, search]);
  useEffect(() => { void load(); }, [load]);

  function selectedAreas(event: ChangeEvent<HTMLSelectElement>) { return Array.from(event.target.selectedOptions).map((option) => Number(option.value)); }
  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(item: Employee) { setEditing(item); setForm({ employeeId: item.employeeId, name: item.name ?? "", devProfilePicture: item.devProfilePicture ?? "", devPrivilege: item.devPrivilege, nik: item.nik ?? "", departmentId: item.department?.id ? String(item.department.id) : "", areaIds: item.areas.map((area) => area.id) }); setModalOpen(true); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try { const payload = { employeeId: form.employeeId, name: form.name || null, devProfilePicture: form.devProfilePicture || null, devPrivilege: form.devPrivilege, nik: form.nik || null, departmentId: form.departmentId ? Number(form.departmentId) : null, areaIds: form.areaIds }; await apiRequest(editing ? `/employees/${editing.id}` : "/employees", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) }); setModalOpen(false); setNotice(editing ? "Employee berhasil diperbarui." : "Employee berhasil dibuat."); await load(); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menyimpan employee"); }
    finally { setSaving(false); }
  }
  async function remove(item: Employee) { if (!window.confirm(`Hapus employee ${item.employeeId}?`)) return; try { setError(""); await apiRequest(`/employees/${item.id}`, { method: "DELETE" }); setNotice("Employee berhasil dihapus."); await load(); } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menghapus employee"); } }

  return <AppShell><PageHeader eyebrow="Master data" title="Employees" description={user?.role === "superadmin" ? "Kelola seluruh employee, termasuk employee yang belum memiliki area." : "Kelola employee yang memiliki minimal satu area yang sama dengan assignment Anda."} action={<PrimaryButton onClick={openCreate}>Tambah employee</PrimaryButton>} />
    {error && <ErrorNotice message={error} />}{notice && <SuccessNotice message={notice} />}
    <FilterDisclosure activeCount={[search, employeeFilter, areaFilter, departmentFilter].filter(Boolean).length} label="Filter karyawan">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari ID, nama, atau NIK…" aria-label="Pencarian karyawan" />
        <Select value={areaFilter} onChange={(event) => { setAreaFilter(event.target.value); setEmployeeFilter(""); setPage(1); }} aria-label="Filter area">
          <option value="">Semua area</option>{areas.map((area) => <option key={area.id} value={area.id}>{area.code} · {area.name}</option>)}
        </Select>
        <Select value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setEmployeeFilter(""); setPage(1); }} aria-label="Filter department">
          <option value="">Semua department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.code} · {department.name}</option>)}
        </Select>
        <Select value={employeeFilter} onChange={(event) => { setEmployeeFilter(event.target.value); setPage(1); }} aria-label="Filter karyawan">
          <option value="">Semua karyawan</option>{employeeOptions.map((employee) => <option key={employee.id} value={employee.code}>{employee.code} · {employee.name}</option>)}
        </Select>
      </div>
    </FilterDisclosure>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-[#102b46]">Daftar karyawan</h3></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">NIK</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Privilege</th><th className="px-4 py-3">Areas</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={6} />{!loading && items.map((item) => <tr key={item.id} className="hover:bg-slate-50"><td className="px-4 py-4"><p className="font-semibold text-[#102b46]">{item.employeeId}</p><p className="text-xs text-slate-500">{item.name || "Tanpa nama"}</p></td><td className="px-4 py-4 text-slate-500">{item.nik || "—"}</td><td className="px-4 py-4 text-slate-500">{item.department?.name || "—"}</td><td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{item.devPrivilege}</span></td><td className="max-w-xs px-4 py-4 text-xs text-slate-500">{item.areas.map((area) => `${area.code} · ${area.name}`).join(", ") || "Tanpa area"}</td><td className="px-4 py-4 text-right"><div className="flex justify-end gap-2"><SecondaryButton onClick={() => openEdit(item)}>Edit</SecondaryButton><button type="button" onClick={() => void remove(item)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Hapus</button></div></td></tr>)}</tbody></table></div>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
    {modalOpen && <Modal title={editing ? "Edit employee" : "Tambah employee"} onClose={() => setModalOpen(false)}><form onSubmit={submit} className="space-y-4"><Field label="Employee ID" required><Input required value={form.employeeId} onChange={(event) => setForm({ ...form, employeeId: event.target.value })} /></Field><Field label="Name"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><Field label="NIK"><Input value={form.nik} onChange={(event) => setForm({ ...form, nik: event.target.value })} /></Field><Field label="Device Profile Picture (text)"><textarea value={form.devProfilePicture} onChange={(event) => setForm({ ...form, devProfilePicture: event.target.value })} className="min-h-20 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500" /></Field><Field label="Device Privilege"><Select value={form.devPrivilege} onChange={(event) => setForm({ ...form, devPrivilege: event.target.value as EmployeeForm["devPrivilege"] })}>{privileges.map((privilege) => <option key={privilege.value} value={privilege.value}>{privilege.label}</option>)}</Select></Field><Field label="Department"><Select value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}><option value="">Tanpa department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.code} · {department.name}</option>)}</Select></Field><Field label="Areas (multiple, optional)"><Select multiple value={form.areaIds.map(String)} onChange={(event) => setForm({ ...form, areaIds: selectedAreas(event) })} className="min-h-36">{areas.map((area) => <option key={area.id} value={area.id}>{area.code} · {area.name}</option>)}</Select><span className="mt-1 block text-xs text-slate-400">Boleh kosong. Gunakan Ctrl/Cmd untuk memilih beberapa area; clear all menghapus assignment.</span></Field><div className="flex justify-end gap-3"><SecondaryButton onClick={() => setModalOpen(false)}>Batal</SecondaryButton><PrimaryButton type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</PrimaryButton></div></form></Modal>}
  </AppShell>;
}
