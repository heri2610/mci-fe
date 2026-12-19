"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Area, Department, Employee, ListResponse, LookupOption } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, Field, FilterActions, FilterDisclosure, Input, Modal, Pagination, PrimaryButton, SecondaryButton, SearchMultiSelect, SearchSelect, Select, SuccessNotice, TableState } from "@/components/management-ui";

interface EmployeeForm { employeeId: string; name: string; devPrivilege: "0" | "2" | "6" | "10" | "14"; nik: string; departmentId: string; areaIds: number[] }
const emptyForm: EmployeeForm = { employeeId: "", name: "", devPrivilege: "0", nik: "", departmentId: "", areaIds: [] };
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
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [appliedEmployeeFilter, setAppliedEmployeeFilter] = useState("");
  const [appliedAreaFilter, setAppliedAreaFilter] = useState("");
  const [appliedDepartmentFilter, setAppliedDepartmentFilter] = useState("");
  const [form, setForm] = useState<EmployeeForm>(emptyForm);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {     setLoading(true); setError("");
    const query = new URLSearchParams({ page: String(page), limit: "10", ...(appliedEmployeeFilter ? { employeeId: appliedEmployeeFilter } : {}), ...(appliedAreaFilter ? { areaId: appliedAreaFilter } : {}), ...(appliedDepartmentFilter ? { departmentId: appliedDepartmentFilter } : {}) });
    const lookupQuery = new URLSearchParams({ limit: "500", ...(appliedAreaFilter ? { areaId: appliedAreaFilter } : {}), ...(appliedDepartmentFilter ? { departmentId: appliedDepartmentFilter } : {}) });
    const [employeesResponse, areasResponse, departmentsResponse, employeeLookupResponse] = await Promise.all([apiRequest<ListResponse<Employee>>(`/employees?${query}`), apiRequest<LookupResponse>("/areas/lookup?limit=500"), apiRequest<LookupResponse>("/departments/lookup?limit=500"), apiRequest<LookupResponse>(`/employees/lookup?${lookupQuery}`)]);
    setItems(employeesResponse.data.items); setTotalPages(employeesResponse.data.pagination.totalPages); setAreas(areasResponse.data.items); setDepartments(departmentsResponse.data.items); setEmployeeOptions(employeeLookupResponse.data.items); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat employee"); }
    finally { setLoading(false); }
  }, [appliedAreaFilter, appliedDepartmentFilter, appliedEmployeeFilter, page]);
  useEffect(() => { void load(); }, [load]);

  function openCreate() { setEditing(null); setForm(emptyForm); setModalOpen(true); }
  function openEdit(item: Employee) { setEditing(item); setForm({ employeeId: item.employeeId, name: item.name ?? "", devPrivilege: item.devPrivilege, nik: item.nik ?? "", departmentId: item.department?.id ? String(item.department.id) : "", areaIds: item.areas.map((area) => area.id) }); setModalOpen(true); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try { const payload = { employeeId: form.employeeId, name: form.name || null, devPrivilege: form.devPrivilege, nik: form.nik || null, departmentId: form.departmentId ? Number(form.departmentId) : null, areaIds: form.areaIds }; await apiRequest(editing ? `/employees/${editing.id}` : "/employees", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) }); setModalOpen(false); setNotice(editing ? "Employee berhasil diperbarui." : "Employee berhasil dibuat."); await load(); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menyimpan employee"); }
    finally { setSaving(false); }
  }
  async function remove(item: Employee) { if (!window.confirm(`Hapus employee ${item.employeeId}?`)) return; try { setError(""); await apiRequest(`/employees/${item.id}`, { method: "DELETE" }); setNotice("Employee berhasil dihapus."); await load(); } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menghapus employee"); } }

  return <AppShell>
    {error && <ErrorNotice message={error} />}{notice && <SuccessNotice message={notice} />}
    <FilterDisclosure activeCount={[appliedEmployeeFilter, appliedAreaFilter, appliedDepartmentFilter].filter(Boolean).length} label="Filter karyawan">
      <div className="grid grid-cols-12 items-end gap-x-4 gap-y-5"><div className="col-span-12 sm:col-span-4"><SearchSelect label="Employee" value={employeeFilter} options={employeeOptions} optionKey="code" placeholder="Cari employee…" onChange={setEmployeeFilter} /></div><div className="col-span-12 sm:col-span-4"><SearchSelect label="Area" value={areaFilter} options={areas} placeholder="Cari area…" onChange={(value) => { setAreaFilter(value); setEmployeeFilter(""); }} /></div><div className="col-span-12 sm:col-span-4"><SearchSelect label="Department" value={departmentFilter} options={departments} placeholder="Cari department…" onChange={(value) => { setDepartmentFilter(value); setEmployeeFilter(""); }} /></div><FilterActions onApply={() => { setAppliedEmployeeFilter(employeeFilter); setAppliedAreaFilter(areaFilter); setAppliedDepartmentFilter(departmentFilter); setPage(1); }} onReset={() => { setEmployeeFilter(""); setAreaFilter(""); setDepartmentFilter(""); setAppliedEmployeeFilter(""); setAppliedAreaFilter(""); setAppliedDepartmentFilter(""); setPage(1); }} /></div>
    </FilterDisclosure>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-[#102b46]">Daftar karyawan</h3><PrimaryButton onClick={openCreate}>Tambah employee</PrimaryButton></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">ID</th><th className="px-4 py-3">Nama Karyawan</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Area</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={5} />{!loading && items.map((item) => <tr key={item.id} className="hover:bg-slate-50"><td className="px-4 py-4 font-semibold text-[#102b46]">{item.employeeId}</td><td className="px-4 py-4 text-slate-700">{item.name || "Tanpa nama"}</td><td className="px-4 py-4 text-slate-500">{item.department?.name || "—"}</td><td className="px-4 py-4 text-slate-500">{item.areas.map((area) => area.name).join(", ") || "Tanpa area"}</td><td className="px-4 py-4 text-right"><div className="flex justify-end gap-2"><SecondaryButton onClick={() => openEdit(item)}>Edit</SecondaryButton><button type="button" onClick={() => void remove(item)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Hapus</button></div></td></tr>)}</tbody></table></div>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
    {modalOpen && <Modal size="lg" title={editing ? "Edit employee" : "Tambah employee"} onClose={() => setModalOpen(false)}><form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="Employee ID" required><Input required value={form.employeeId} onChange={(event) => setForm({ ...form, employeeId: event.target.value })} /></Field><Field label="Name"><Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><Field label="NIK"><Input value={form.nik} onChange={(event) => setForm({ ...form, nik: event.target.value })} /></Field><Field label="Device Privilege"><Select value={form.devPrivilege} onChange={(event) => setForm({ ...form, devPrivilege: event.target.value as EmployeeForm["devPrivilege"] })}>{privileges.map((privilege) => <option key={privilege.value} value={privilege.value}>{privilege.label}</option>)}</Select></Field><div className="sm:col-span-1"><SearchSelect label="Department" value={form.departmentId} options={departments} placeholder="Tanpa department / cari department…" resetLabel="Tanpa department" onChange={(value) => setForm({ ...form, departmentId: value })} /></div><div className="sm:col-span-1"><Field label="Areas (multiple, optional)"><SearchMultiSelect value={form.areaIds} options={areas} onChange={(areaIds) => setForm({ ...form, areaIds })} /></Field></div><div className="flex justify-end gap-3 pt-2 sm:col-span-2"><SecondaryButton onClick={() => setModalOpen(false)}>Batal</SecondaryButton><PrimaryButton type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</PrimaryButton></div></form></Modal>}
  </AppShell>;
}
