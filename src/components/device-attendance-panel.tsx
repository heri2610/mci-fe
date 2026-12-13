"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ErrorNotice, FilterDisclosure, Input, Pagination, PrimaryButton, Select, SuccessNotice, TableState } from "@/components/management-ui";
import { apiRequest, ApiError } from "@/lib/api";
import { ListResponse, LookupOption, SunfishAttendance, SunfishAttendanceStatus } from "@/types/master-data";

interface LookupResponse { success: true; data: { items: LookupOption[] } }
type EnqueueMode = "UNSENT" | "FAILED" | "ALL";

const statusOptions: Array<{ value: SunfishAttendanceStatus; label: string }> = [
  { value: "UNSENT", label: "Belum dikirim / pending" },
  { value: "FAILED", label: "Gagal terakhir" },
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SENDED", label: "Sudah dikirim" },
  { value: "ALL", label: "Semua" },
];

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function statusClass(status: string) {
  if (status === "SENDED" || status === "SUCCESS") return "bg-emerald-50 text-emerald-700";
  if (status === "FAILED" || status === "REQUEST_FAILED" || status === "INVALID_ATTENDANCE") return "bg-red-50 text-red-700";
  return "bg-amber-50 text-amber-700";
}

export function DeviceAttendancePanel({ deviceId, deviceName }: { deviceId: number; deviceName: string }) {
  const [items, setItems] = useState<SunfishAttendance[]>([]);
  const [areas, setAreas] = useState<LookupOption[]>([]);
  const [employees, setEmployees] = useState<LookupOption[]>([]);
  const [departments, setDepartments] = useState<LookupOption[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [status, setStatus] = useState<SunfishAttendanceStatus>("UNSENT");
  const [enqueueMode, setEnqueueMode] = useState<EnqueueMode>("UNSENT");
  const [areaId, setAreaId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ deviceId: String(deviceId), page: String(page), limit: "20", status });
      if (areaId) query.set("areaId", areaId);
      if (employeeId) query.set("employeeId", employeeId);
      if (departmentId) query.set("departmentId", departmentId);
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      const [attendanceResponse, areasResponse, employeesResponse, departmentsResponse] = await Promise.all([
        apiRequest<ListResponse<SunfishAttendance>>(`/sunfish/attendance?${query}`),
        apiRequest<LookupResponse>("/areas/lookup?limit=500"),
        apiRequest<LookupResponse>(`/employees/lookup?limit=500${areaId ? `&areaId=${areaId}` : ""}`),
        apiRequest<LookupResponse>("/departments/lookup?limit=500"),
      ]);
      setItems(attendanceResponse.data.items);
      setTotalPages(attendanceResponse.data.pagination.totalPages);
      setAreas(areasResponse.data.items);
      setEmployees(employeesResponse.data.items);
      setDepartments(departmentsResponse.data.items);
      setSelectedIds(new Set());
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat device attendance");
    } finally {
      setLoading(false);
    }
  }, [areaId, departmentId, deviceId, employeeId, from, page, status, to]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const visibleIds = useMemo(() => items.map((item) => item.id), [items]);
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));

  function resetPage() {
    setPage(1);
    setSelectedIds(new Set());
  }

  function toggleAll() {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (allSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function toggleSelected(id: number) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function enqueue(attendanceIds?: number[]) {
    if (enqueueMode === "ALL" && !attendanceIds?.length && !window.confirm(`Masukkan semua attendance ${deviceName} hasil filter ke antrean?`)) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const payload: Record<string, unknown> = { mode: enqueueMode, deviceIds: [deviceId] };
      if (attendanceIds?.length) payload.attendanceIds = attendanceIds;
      if (areaId) payload.areaId = Number(areaId);
      if (employeeId) payload.employeeId = Number(employeeId);
      if (departmentId) payload.departmentId = Number(departmentId);
      if (from) payload.from = from;
      if (to) payload.to = to;
      const response = await apiRequest<{ success: true; data: { queued: number; created: number; requeued: number } }>("/sunfish/attendance/queue", { method: "POST", body: JSON.stringify(payload) });
      setNotice(`${response.data.queued} attendance masuk antrean (${response.data.created} baru, ${response.data.requeued} diulang).`);
      setSelectedIds(new Set());
      await load();
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memasukkan attendance ke antrean");
    } finally {
      setSaving(false);
    }
  }

  return <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="border-b border-slate-100 p-6"><div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-cyan-600">Device attendance</p><h3 className="mt-1 text-xl font-bold text-[#102b46]">Attendance dari {deviceName}</h3><p className="mt-1 text-sm text-slate-500">Filter dapat dikombinasikan, lalu attendance terpilih atau seluruh hasil filter bisa dimasukkan ke antrean Sunfish.</p></div><span className="text-sm text-slate-500">{selectedIds.size} dipilih</span></div></div>
    {error && <div className="p-5 pb-0"><ErrorNotice message={error} /></div>}{notice && <div className="p-5 pb-0"><SuccessNotice message={notice} /></div>}
    <FilterDisclosure activeCount={[areaId, employeeId, departmentId, from, to].filter(Boolean).length + (status !== "ALL" ? 1 : 0)} label="Filter attendance device">
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
      <Select value={areaId} onChange={(event) => { setAreaId(event.target.value); resetPage(); }}><option value="">Semua area dalam scope</option>{areas.map((area) => <option key={area.id} value={area.id}>{area.code} · {area.name}</option>)}</Select>
      <Select value={employeeId} onChange={(event) => { setEmployeeId(event.target.value); resetPage(); }}><option value="">Semua employee</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.code} · {employee.name}</option>)}</Select>
      <Select value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); resetPage(); }}><option value="">Semua department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.code} · {department.name}</option>)}</Select>
      <Select value={status} onChange={(event) => { setStatus(event.target.value as SunfishAttendanceStatus); resetPage(); }}>{statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select>
      <Input type="datetime-local" value={from} onChange={(event) => { setFrom(event.target.value); resetPage(); }} aria-label="Dari" />
      <Input type="datetime-local" value={to} onChange={(event) => { setTo(event.target.value); resetPage(); }} aria-label="Sampai" />
      </div>
    </FilterDisclosure>
    <div className="flex flex-col gap-3 border-b border-slate-100 p-5 md:flex-row md:items-end md:justify-between"><label className="block md:w-64"><span className="mb-2 block text-sm font-semibold text-slate-700">Mode enqueue</span><Select value={enqueueMode} onChange={(event) => setEnqueueMode(event.target.value as EnqueueMode)}><option value="UNSENT">Belum dikirim / pending</option><option value="FAILED">Retry yang gagal</option><option value="ALL">Semua hasil filter</option></Select></label><div className="flex flex-wrap gap-2"><PrimaryButton onClick={() => void enqueue(Array.from(selectedIds))} disabled={saving || selectedIds.size === 0}>{saving ? "Memproses…" : `Enqueue terpilih (${selectedIds.size})`}</PrimaryButton><PrimaryButton onClick={() => void enqueue()} disabled={saving}>{saving ? "Memproses…" : "Enqueue sesuai filter"}</PrimaryButton></div></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="w-12 px-4 py-3"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Pilih semua attendance" /></th><th className="px-4 py-3">Waktu</th><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Area</th><th className="px-4 py-3">Queue</th><th className="px-4 py-3">Sunfish</th></tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={6} />{!loading && items.map((item) => { const latestStatus = item.sunfish.lastAttempt?.detailStatus || (item.sunfish.lastAttempt && !item.sunfish.lastAttempt.isSuccess ? "FAILED" : null); return <tr key={item.id} className="hover:bg-slate-50"><td className="px-4 py-4"><input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelected(item.id)} aria-label={`Pilih attendance ${item.id}`} /></td><td className="px-4 py-4 text-xs text-slate-600"><p className="font-semibold text-[#102b46]">{formatDate(item.attTime)}</p><p>#{item.id} · PIN {item.pin}</p></td><td className="px-4 py-4"><p className="font-semibold text-[#102b46]">{item.employee?.name || "Employee tidak ditemukan"}</p><p className="text-xs text-slate-500">{item.employee?.employeeId || "—"} · NIK {item.employee?.nik || "belum ada"}</p></td><td className="px-4 py-4 text-xs text-slate-500">{item.device?.area ? `${item.device.area.code} · ${item.device.area.name}` : "Tanpa area"}</td><td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(item.sunfish.queueStatus)}`}>{item.sunfish.queueStatus}</span></td><td className="px-4 py-4 text-xs"><span className={`rounded-full px-3 py-1 font-bold ${statusClass(latestStatus || "")}`}>{latestStatus || "Belum pernah dikirim"}</span>{item.sunfish.lastAttempt?.message && <p className="mt-2 max-w-xs text-slate-500">{item.sunfish.lastAttempt.message}</p>}</td></tr>; })}</tbody></table></div>
    <Pagination page={page} totalPages={totalPages} onChange={(nextPage) => { setPage(nextPage); setSelectedIds(new Set()); }} />
  </section>;
}
