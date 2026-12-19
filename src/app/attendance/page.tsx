"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, FilterActions, FilterDisclosure, FilterField, Input, Pagination, SearchSelect, TableState } from "@/components/management-ui";
import { apiRequest, ApiError } from "@/lib/api";
import { DeviceAttendanceLog, ListResponse, LookupOption } from "@/types/master-data";

interface LookupResponse {
  success: true;
  data: { items: LookupOption[] };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(value));
}

function localDateTimeToIso(value: string) {
  return value ? new Date(value).toISOString() : "";
}

export default function AttendancePage() {
  const [items, setItems] = useState<DeviceAttendanceLog[]>([]);
  const [areas, setAreas] = useState<LookupOption[]>([]);
  const [employees, setEmployees] = useState<LookupOption[]>([]);
  const [areaId, setAreaId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [appliedAreaId, setAppliedAreaId] = useState("");
  const [appliedEmployeeId, setAppliedEmployeeId] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ page: String(page), limit: "25" });
      if (appliedAreaId) query.set("areaId", appliedAreaId);
      if (appliedEmployeeId) query.set("employeeId", appliedEmployeeId);
      if (appliedFrom) query.set("from", localDateTimeToIso(appliedFrom));
      if (appliedTo) query.set("to", localDateTimeToIso(appliedTo));

      const employeeQuery = new URLSearchParams({ limit: "500" });
      if (appliedAreaId) employeeQuery.set("areaId", appliedAreaId);
      const [attendanceResponse, areaResponse, employeeResponse] = await Promise.all([
        apiRequest<ListResponse<DeviceAttendanceLog>>(`/device-attendances?${query}`),
        apiRequest<LookupResponse>("/areas/lookup?limit=500"),
        apiRequest<LookupResponse>(`/employees/lookup?${employeeQuery}`),
      ]);
      setItems(attendanceResponse.data.items);
      setTotalPages(attendanceResponse.data.pagination.totalPages);
      setAreas(areaResponse.data.items);
      setEmployees(employeeResponse.data.items);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat attendance log");
    } finally {
      setLoading(false);
    }
  }, [appliedAreaId, appliedEmployeeId, appliedFrom, appliedTo, page]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  function resetPage() {
    setPage(1);
  }

  return (
    <AppShell>
      {error && <ErrorNotice message={error} />}
      <FilterDisclosure activeCount={[appliedAreaId, appliedEmployeeId, appliedFrom, appliedTo].filter(Boolean).length} label="Filter attendance">
        <div className="grid grid-cols-12 items-end gap-x-4 gap-y-5">
          <div className="col-span-12 sm:col-span-4"><SearchSelect label="Area" value={areaId} options={areas} placeholder="Semua area dalam scope" onChange={(value) => { setAreaId(value); setEmployeeId(""); }} /></div>
          <div className="col-span-12 sm:col-span-4"><SearchSelect label="Karyawan" value={employeeId} options={employees} optionKey="id" placeholder="Semua karyawan" onChange={setEmployeeId} /></div>
          <div className="col-span-12 sm:col-span-4"><FilterField label="Mulai"><Input type="datetime-local" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} /></FilterField></div>
          <div className="col-span-12 sm:col-span-4"><FilterField label="Sampai"><Input type="datetime-local" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} /></FilterField></div>
          <FilterActions onApply={() => { setAppliedAreaId(areaId); setAppliedEmployeeId(employeeId); setAppliedFrom(from); setAppliedTo(to); resetPage(); }} onReset={() => { setAreaId(""); setEmployeeId(""); setFrom(""); setTo(""); setAppliedAreaId(""); setAppliedEmployeeId(""); setAppliedFrom(""); setAppliedTo(""); resetPage(); }} />
        </div>
      </FilterDisclosure>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-bold text-[#102b46]">Log kehadiran dari device</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Karyawan</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">PIN</th>
                <th className="px-4 py-3">Status / verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <TableState loading={loading} empty={!items.length} colSpan={6} />
              {!loading && items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">{formatDate(item.attTime)}</td>
                  <td className="px-4 py-4">
                    <p className="font-semibold text-[#102b46]">{item.employee?.name || "Karyawan tidak ditemukan"}</p>
                    <p className="text-xs text-slate-500">{item.employee?.employeeId || item.pin}{item.employee?.nik ? ` · NIK ${item.employee.nik}` : ""}</p>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-500">{item.device?.area ? `${item.device.area.code} · ${item.device.area.name}` : "Tanpa area"}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{item.device?.deviceName || item.device?.deviceSn || "—"}</td>
                  <td className="px-4 py-4 font-mono text-xs text-slate-600">{item.pin}</td>
                  <td className="px-4 py-4 text-xs text-slate-600">{item.attStatus} / {item.verify}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </section>
    </AppShell>
  );
}
