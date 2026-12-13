"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, FilterDisclosure, Input, Pagination, PrimaryButton, SecondaryButton, Select, SuccessNotice, TableState } from "@/components/management-ui";
import { apiRequest, ApiError } from "@/lib/api";
import { LookupOption, ListResponse, SunfishAttendance, SunfishAttendanceStatus, SunfishQueueItem, SunfishQueueStatus } from "@/types/master-data";

type AttendanceListResponse = ListResponse<SunfishAttendance>;
type QueueListResponse = ListResponse<SunfishQueueItem>;
interface LookupResponse { success: true; data: { items: LookupOption[] } }
interface QueueResult { success: true; data: { mode: string; queued: number; created: number; requeued: number }; message?: string }
type EnqueueMode = "UNSENT" | "FAILED" | "ALL";

const statusOptions: Array<{ value: SunfishAttendanceStatus; label: string }> = [
  { value: "UNSENT", label: "Belum dikirim / pending" },
  { value: "FAILED", label: "Gagal terakhir" },
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SENDED", label: "Sudah dikirim" },
  { value: "ALL", label: "Semua" },
];

const queueStatusOptions: Array<{ value: SunfishQueueStatus | ""; label: string }> = [
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SENDED", label: "Sended" },
  { value: "", label: "Semua status" },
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

export default function SunfishPage() {
  const [items, setItems] = useState<SunfishAttendance[]>([]);
  const [queueItems, setQueueItems] = useState<SunfishQueueItem[]>([]);
  const [areas, setAreas] = useState<LookupOption[]>([]);
  const [employees, setEmployees] = useState<LookupOption[]>([]);
  const [departments, setDepartments] = useState<LookupOption[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [queueStatus, setQueueStatus] = useState<SunfishQueueStatus | "">("PENDING");
  const [queuePage, setQueuePage] = useState(1);
  const [queueTotalPages, setQueueTotalPages] = useState(0);
  const [status, setStatus] = useState<SunfishAttendanceStatus>("UNSENT");
  const [enqueueMode, setEnqueueMode] = useState<EnqueueMode>("UNSENT");
  const [areaFilter, setAreaFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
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
      const query = new URLSearchParams({ page: String(page), limit: "20", status });
      if (areaFilter) query.set("areaId", areaFilter);
      if (employeeFilter) query.set("employeeId", employeeFilter);
      if (departmentFilter) query.set("departmentId", departmentFilter);
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      const queueQuery = new URLSearchParams({ page: String(queuePage), limit: "10" });
      if (queueStatus) queueQuery.set("status", queueStatus);
      const [attendanceResponse, queueResponse, areasResponse, employeesResponse, departmentsResponse] = await Promise.all([
        apiRequest<AttendanceListResponse>(`/sunfish/attendance?${query}`),
        apiRequest<QueueListResponse>(`/sunfish/attendance/queue?${queueQuery}`),
        apiRequest<LookupResponse>("/areas/lookup?limit=500"),
        apiRequest<LookupResponse>(`/employees/lookup?limit=500${areaFilter ? `&areaId=${areaFilter}` : ""}`),
        apiRequest<LookupResponse>("/departments/lookup?limit=500"),
      ]);
      setItems(attendanceResponse.data.items);
      setTotalPages(attendanceResponse.data.pagination.totalPages);
      setQueueItems(queueResponse.data.items);
      setQueueTotalPages(queueResponse.data.pagination.totalPages);
      setAreas(areasResponse.data.items);
      setEmployees(employeesResponse.data.items);
      setDepartments(departmentsResponse.data.items);
      setSelectedIds(new Set());
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat data attendance");
    } finally {
      setLoading(false);
    }
  }, [areaFilter, departmentFilter, employeeFilter, from, page, queuePage, queueStatus, status, to]);

  useEffect(() => { void load(); }, [load]);

  const visibleIds = useMemo(() => items.map((item) => item.id), [items]);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));

  function toggleSelected(id: number) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (allVisibleSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function resetPage() {
    setPage(1);
    setSelectedIds(new Set());
  }

  async function enqueue(attendanceIds?: number[]) {
    if (enqueueMode === "ALL" && !attendanceIds?.length && !window.confirm("Masukkan semua attendance hasil filter ke antrean?")) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const payload: Record<string, unknown> = { mode: enqueueMode };
      if (attendanceIds?.length) payload.attendanceIds = attendanceIds;
      if (areaFilter) payload.areaId = Number(areaFilter);
      if (employeeFilter) payload.employeeId = Number(employeeFilter);
      if (departmentFilter) payload.departmentId = Number(departmentFilter);
      if (from) payload.from = from;
      if (to) payload.to = to;
      const response = await apiRequest<QueueResult>("/sunfish/attendance/queue", { method: "POST", body: JSON.stringify(payload) });
      setNotice(`${response.data.queued} attendance masuk antrean (${response.data.created} baru, ${response.data.requeued} diulang).`);
      setSelectedIds(new Set());
      await load();
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memasukkan attendance ke antrean");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-7">
        <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#102b46] px-6 py-8 text-white shadow-[0_24px_70px_-35px_rgba(16,43,70,0.65)] sm:px-9 sm:py-10">
          <div className="absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="absolute -bottom-36 right-1/4 -z-10 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-cyan-100">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
                INTEGRASI SUNFISH
              </div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Attendance, lebih terkendali.</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                Pilih data kehadiran dan kelola pengirimannya ke Sunfish dalam satu tempat. Admin area hanya dapat mengakses area sesuai scope-nya.
              </p>
            </div>
            <SecondaryButton onClick={() => void load()} disabled={loading}>
              <span className="inline-flex items-center gap-2">
                <svg className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4m-4 5a8 8 0 0 0 14.9 3M20 20v-4h-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Refresh data
              </span>
            </SecondaryButton>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
              <p className="text-xs font-medium text-slate-300">Attendance di halaman ini</p>
              <p className="mt-1 text-2xl font-bold">{items.length}<span className="ml-2 text-sm font-medium text-slate-400">data</span></p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
              <p className="text-xs font-medium text-slate-300">Dipilih untuk antrean</p>
              <p className="mt-1 text-2xl font-bold">{selectedIds.size}<span className="ml-2 text-sm font-medium text-slate-400">data</span></p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
              <p className="text-xs font-medium text-slate-300">Antrean di halaman ini</p>
              <p className="mt-1 text-2xl font-bold">{queueItems.length}<span className="ml-2 text-sm font-medium text-slate-400">item</span></p>
            </div>
          </div>
        </section>

        {error && <ErrorNotice message={error} />}
        {notice && <SuccessNotice message={notice} />}

        <FilterDisclosure activeCount={[areaFilter, employeeFilter, departmentFilter, from, to].filter(Boolean).length + (status !== "ALL" ? 1 : 0)} label="Filter attendance Sunfish">
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Area</span>
              <Select value={areaFilter} onChange={(event) => { setAreaFilter(event.target.value); resetPage(); }}>
                <option value="">Semua area dalam scope</option>
                {areas.map((area) => <option key={area.id} value={area.id}>{area.code} · {area.name}</option>)}
              </Select>
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Employee</span>
              <Select value={employeeFilter} onChange={(event) => { setEmployeeFilter(event.target.value); resetPage(); }}>
                <option value="">Semua employee</option>
                {employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.code} · {employee.name}</option>)}
              </Select>
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Department</span>
              <Select value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); resetPage(); }}>
                <option value="">Semua department</option>
                {departments.map((department) => <option key={department.id} value={department.id}>{department.code} · {department.name}</option>)}
              </Select>
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Status data</span>
              <Select value={status} onChange={(event) => { setStatus(event.target.value as SunfishAttendanceStatus); resetPage(); }}>
                {statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Dari tanggal</span>
              <Input type="datetime-local" value={from} onChange={(event) => { setFrom(event.target.value); resetPage(); }} />
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Sampai tanggal</span>
              <Input type="datetime-local" value={to} onChange={(event) => { setTo(event.target.value); resetPage(); }} />
            </label>
          </div>
        </FilterDisclosure>
        <div className="mb-5 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between">
            <label className="block lg:w-72">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Mode enqueue</span>
              <Select value={enqueueMode} onChange={(event) => setEnqueueMode(event.target.value as EnqueueMode)}>
                <option value="UNSENT">Belum dikirim / pending</option>
                <option value="FAILED">Retry yang gagal</option>
                <option value="ALL">Semua hasil filter</option>
              </Select>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <SecondaryButton onClick={() => void enqueue(Array.from(selectedIds))} disabled={saving || selectedIds.size === 0}>
                {saving ? "Memproses…" : `Enqueue terpilih (${selectedIds.size})`}
              </SecondaryButton>
              <PrimaryButton onClick={() => void enqueue()} disabled={saving}>
                {saving ? "Memproses…" : "Enqueue sesuai filter"}
              </PrimaryButton>
            </div>
          </div>

        <section className="overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-start gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 5h16v14H4zM4 10h16M9 10v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#102b46] sm:text-lg">Device attendance</h3>
                <p className="mt-1 text-sm text-slate-500">Pilih baris tertentu atau kirim seluruh hasil filter ke antrean.</p>
              </div>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-800">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
              {selectedIds.size} dipilih
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="w-14 px-5 py-4"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} aria-label="Pilih semua attendance di halaman ini" /></th>
                  <th className="px-5 py-4">Waktu</th>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Device / Area</th>
                  <th className="px-5 py-4">Queue</th>
                  <th className="px-5 py-4">Sunfish terakhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <TableState loading={loading} empty={!items.length} colSpan={6} />
                {!loading && items.map((item) => {
                  const latestStatus = item.sunfish.lastAttempt?.detailStatus || (item.sunfish.lastAttempt && !item.sunfish.lastAttempt.isSuccess ? "FAILED" : null);
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-5"><input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelected(item.id)} aria-label={`Pilih attendance ${item.id}`} /></td>
                      <td className="px-5 py-5 text-xs text-slate-500"><p className="font-semibold text-[#102b46]">{formatDate(item.attTime)}</p><p className="mt-1">Attendance #{item.id} · PIN {item.pin}</p></td>
                      <td className="px-5 py-5"><p className="font-semibold text-[#102b46]">{item.employee?.name || "Employee tidak ditemukan"}</p><p className="mt-1 text-xs text-slate-500">{item.employee?.employeeId || "—"} · NIK {item.employee?.nik || "belum ada"}</p></td>
                      <td className="px-5 py-5 text-xs text-slate-600"><p className="font-medium text-slate-700">{item.device?.deviceName || item.device?.deviceSn || "—"}</p><p className="mt-1 text-slate-500">{item.device?.area ? `${item.device.area.code} · ${item.device.area.name}` : "Tanpa area"}</p></td>
                      <td className="px-5 py-5"><span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-bold ${statusClass(item.sunfish.queueStatus)}`}>{item.sunfish.queueStatus}</span></td>
                      <td className="px-5 py-5 text-xs"><span className={`inline-flex rounded-full px-3 py-1.5 font-bold ${statusClass(latestStatus || "")}`}>{latestStatus || "Belum pernah dikirim"}</span>{item.sunfish.lastAttempt?.message && <p className="mt-2 max-w-xs leading-5 text-slate-500">{item.sunfish.lastAttempt.message}</p>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={(nextPage) => { setPage(nextPage); setSelectedIds(new Set()); }} />
        </section>

        <section className="overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-start gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M7 7h10l2 3v9H5v-9l2-3Zm0 0V4h10v3m-7 6 2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#102b46] sm:text-lg">Antrean Sunfish</h3>
                <p className="mt-1 text-sm text-slate-500">Scheduler backend akan memproses item pending secara otomatis.</p>
              </div>
            </div>
            <Select value={queueStatus} onChange={(event) => { setQueueStatus(event.target.value as SunfishQueueStatus | ""); setQueuePage(1); }} className="sm:w-52">
              {queueStatusOptions.map((option) => <option key={option.value || "all"} value={option.value}>{option.label}</option>)}
            </Select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <tr><th className="px-5 py-4">Attendance</th><th className="px-5 py-4">Employee</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Attempts</th><th className="px-5 py-4">Last attempt</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <TableState loading={loading} empty={!queueItems.length} colSpan={5} />
                {!loading && queueItems.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-5 py-5 text-xs text-slate-500"><p className="font-semibold text-[#102b46]">#{item.attendanceId}</p><p className="mt-1">{formatDate(item.attendance?.attTime)}</p></td>
                    <td className="px-5 py-5"><p className="font-semibold text-[#102b46]">{item.attendance?.employee?.name || "Employee tidak ditemukan"}</p><p className="mt-1 text-xs text-slate-500">{item.attendance?.employee?.nik || "NIK belum ada"}</p></td>
                    <td className="px-5 py-5"><span className={`inline-flex rounded-full px-3 py-1.5 text-[11px] font-bold ${statusClass(item.status)}`}>{item.status}</span></td>
                    <td className="px-5 py-5 font-semibold text-slate-700">{item.attempts}</td>
                    <td className="px-5 py-5 text-xs text-slate-500">{formatDate(item.lastAttemptAt || item.availableAt)}{item.lastSunfishAttempt?.message && <p className="mt-1 max-w-xs leading-5">{item.lastSunfishAttempt.message}</p>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={queuePage} totalPages={queueTotalPages} onChange={setQueuePage} />
        </section>
      </div>
    </AppShell>
  );
}
