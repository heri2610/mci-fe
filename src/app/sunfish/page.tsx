"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, FilterActions, FilterDisclosure, FilterField, Input, Pagination, PrimaryButton, SearchSelect, SecondaryButton, Select, SuccessNotice, TableState } from "@/components/management-ui";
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
  const [appliedStatus, setAppliedStatus] = useState<SunfishAttendanceStatus>("UNSENT");
  const [appliedAreaFilter, setAppliedAreaFilter] = useState("");
  const [appliedEmployeeFilter, setAppliedEmployeeFilter] = useState("");
  const [appliedDepartmentFilter, setAppliedDepartmentFilter] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ page: String(page), limit: "20", status: appliedStatus });
      if (appliedAreaFilter) query.set("areaId", appliedAreaFilter);
      if (appliedEmployeeFilter) query.set("employeeId", appliedEmployeeFilter);
      if (appliedDepartmentFilter) query.set("departmentId", appliedDepartmentFilter);
      if (appliedFrom) query.set("from", appliedFrom);
      if (appliedTo) query.set("to", appliedTo);
      const queueQuery = new URLSearchParams({ page: String(queuePage), limit: "10" });
      if (queueStatus) queueQuery.set("status", queueStatus);
      const [attendanceResponse, queueResponse, areasResponse, employeesResponse, departmentsResponse] = await Promise.all([
        apiRequest<AttendanceListResponse>(`/sunfish/attendance?${query}`),
        apiRequest<QueueListResponse>(`/sunfish/attendance/queue?${queueQuery}`),
        apiRequest<LookupResponse>("/areas/lookup?limit=500"),
        apiRequest<LookupResponse>(`/employees/lookup?limit=500${appliedAreaFilter ? `&areaId=${appliedAreaFilter}` : ""}`),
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
  }, [appliedAreaFilter, appliedDepartmentFilter, appliedEmployeeFilter, appliedFrom, appliedStatus, appliedTo, page, queuePage, queueStatus]);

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
      if (appliedAreaFilter) payload.areaId = Number(appliedAreaFilter);
      if (appliedEmployeeFilter) payload.employeeId = Number(appliedEmployeeFilter);
      if (appliedDepartmentFilter) payload.departmentId = Number(appliedDepartmentFilter);
      if (appliedFrom) payload.from = appliedFrom;
      if (appliedTo) payload.to = appliedTo;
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


        {error && <ErrorNotice message={error} />}
        {notice && <SuccessNotice message={notice} />}

        <FilterDisclosure activeCount={[appliedAreaFilter, appliedEmployeeFilter, appliedDepartmentFilter, appliedFrom, appliedTo].filter(Boolean).length + (appliedStatus !== "ALL" ? 1 : 0)} label="Filter attendance Sunfish">
          <div className="grid grid-cols-12 items-end gap-x-4 gap-y-5">
            <div className="col-span-12 sm:col-span-4"><SearchSelect label="Area" value={areaFilter} options={areas} placeholder="Semua area dalam scope" onChange={(value) => { setAreaFilter(value); setEmployeeFilter(""); }} /></div>
            <div className="col-span-12 sm:col-span-4"><SearchSelect label="Employee" value={employeeFilter} options={employees} placeholder="Semua employee" onChange={setEmployeeFilter} /></div>
            <div className="col-span-12 sm:col-span-4"><SearchSelect label="Department" value={departmentFilter} options={departments} placeholder="Semua department" onChange={setDepartmentFilter} /></div>
            <div className="col-span-12 sm:col-span-4"><FilterField label="Status data"><Select value={status} onChange={(event) => setStatus(event.target.value as SunfishAttendanceStatus)}>{statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</Select></FilterField></div>
            <div className="col-span-12 sm:col-span-4"><FilterField label="Dari tanggal"><Input type="datetime-local" value={from} onChange={(event) => setFrom(event.target.value)} /></FilterField></div>
            <div className="col-span-12 sm:col-span-4"><FilterField label="Sampai tanggal"><Input type="datetime-local" value={to} onChange={(event) => setTo(event.target.value)} /></FilterField></div>
            <FilterActions onApply={() => { setAppliedAreaFilter(areaFilter); setAppliedEmployeeFilter(employeeFilter); setAppliedDepartmentFilter(departmentFilter); setAppliedFrom(from); setAppliedTo(to); setAppliedStatus(status); resetPage(); }} onReset={() => { setAreaFilter(""); setEmployeeFilter(""); setDepartmentFilter(""); setFrom(""); setTo(""); setStatus("ALL"); setAppliedAreaFilter(""); setAppliedEmployeeFilter(""); setAppliedDepartmentFilter(""); setAppliedFrom(""); setAppliedTo(""); setAppliedStatus("ALL"); resetPage(); }} />
          </div>
        </FilterDisclosure>


        <section className="overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
        <div className="flex flex-col gap-5 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between">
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
