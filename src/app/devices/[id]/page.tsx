"use client";

import Link from "next/link";
import { Suspense, use, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Device, DeviceCommand, Employee, ListResponse } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { DeviceLogsPanel } from "@/components/device-logs-panel";
import { ErrorNotice, Input, PageHeader, Pagination, PrimaryButton, SecondaryButton, Select, SuccessNotice, TableState } from "@/components/management-ui";

interface DeviceResponse { success: true; data: { device: Device } }
interface ActionForm { employeeId: string; fid: string; startDate: string; endDate: string }
const emptyActionForm: ActionForm = { employeeId: "", fid: "0", startDate: "", endDate: "" };

function isConnected(lastHeartbeat: string | null, now = Date.now()) {
  if (!lastHeartbeat) return false;
  return now - new Date(lastHeartbeat).getTime() <= 5 * 60 * 1000;
}

function formatDate(value: string | null) {
  if (!value) return "Belum pernah heartbeat";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function DeviceDetailContent({ id }: { id: string }) {
  const { user } = useAuth();
  const deviceId = Number(id);
  const canManage = user?.role === "superadmin";
  const [device, setDevice] = useState<Device | null>(null);
  const [commands, setCommands] = useState<DeviceCommand[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [commandPage, setCommandPage] = useState(1);
  const [commandTotalPages, setCommandTotalPages] = useState(0);
  const [actionForm, setActionForm] = useState<ActionForm>(emptyActionForm);
  const [loading, setLoading] = useState(true);
  const [commandsLoading, setCommandsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const loadDevice = useCallback(async () => {
    try { setLoading(true); const response = await apiRequest<DeviceResponse>(`/devices/${id}`); setDevice(response.data.device); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat detail device"); }
    finally { setLoading(false); }
  }, [id]);

  const loadCommands = useCallback(async () => {
    try { setCommandsLoading(true); const response = await apiRequest<ListResponse<DeviceCommand>>(`/devices/${id}/commands?page=${commandPage}&limit=10`); setCommands(response.data.items); setCommandTotalPages(response.data.pagination.totalPages); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat log command"); }
    finally { setCommandsLoading(false); }
  }, [commandPage, id]);

  useEffect(() => { void loadDevice(); }, [loadDevice]);
  useEffect(() => { void loadCommands(); }, [loadCommands]);
  useEffect(() => {
    if (!canManage) return;
    void apiRequest<ListResponse<Employee>>("/employees?limit=100").then((response) => setEmployees(response.data.items)).catch(() => undefined);
  }, [canManage]);

  async function runAction(action: string, payload: Record<string, unknown> = {}, confirmation?: string) {
    if (confirmation && !window.confirm(confirmation)) return;
    try {
      setActionLoading(action); setError(""); setNotice("");
      await apiRequest(`/device-actions/${action}`, { method: "POST", body: JSON.stringify({ deviceId, ...payload }) });
      setNotice(`Command ${action.replaceAll("-", " ")} berhasil dimasukkan ke queue device.`); setCommandPage(1); await loadCommands();
    } catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal mengirim command ke device"); }
    finally { setActionLoading(""); }
  }

  if (loading && !device) return <AppShell><p className="text-sm text-slate-500">Memuat detail device…</p></AppShell>;
  if (!device) return <AppShell><ErrorNotice message={error || "Device tidak ditemukan"} /></AppShell>;
  const connected = isConnected(device.lastHeartbeat, now);

  return <AppShell>
    <div className="mb-5"><Link href="/devices" className="text-sm font-semibold text-cyan-700 hover:text-cyan-900">← Kembali ke Devices</Link></div>
    <PageHeader eyebrow="Device detail" title={device.deviceName || device.deviceSn} description={`Serial number ${device.deviceSn}. Semua aksi di halaman ini dikirim ke device melalui command queue backend.`} action={<div className="flex gap-2"><Link href={`/devices/${device.id}/attendance`} className="rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-700">Device attendance</Link><SecondaryButton onClick={() => { void loadDevice(); void loadCommands(); }}>Refresh</SecondaryButton></div>} />
    {error && <ErrorNotice message={error} />}{notice && <SuccessNotice message={notice} />}
    <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-6"><div className="mb-5 flex items-center justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Connection</p><p className="mt-1 text-sm text-slate-500">Status dihitung dari lastHeartbeat dengan batas 5 menit.</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${connected ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{connected ? "● Connected" : "● Disconnected"}</span></div><div className="grid gap-4 sm:grid-cols-2"><div><p className="text-xs text-slate-400">IP address</p><p className="mt-1 font-semibold text-[#102b46]">{device.deviceIp || "—"}</p></div><div><p className="text-xs text-slate-400">Area</p><p className="mt-1 font-semibold text-[#102b46]">{device.area ? `${device.area.code} · ${device.area.name}` : "Tanpa area"}</p></div><div><p className="text-xs text-slate-400">Last heartbeat</p><p className="mt-1 font-semibold text-[#102b46]">{formatDate(device.lastHeartbeat)}</p></div><div><p className="text-xs text-slate-400">Firmware</p><p className="mt-1 font-semibold text-[#102b46]">{device.firmwareVersion || "—"}</p></div></div></section>
      <section className="grid grid-cols-2 gap-3">{[["Users", device.totalEnrolledUser], ["Fingerprints", device.totalEnrolledFingerprint], ["Faces", device.totalEnrolledFace], ["Attendance", device.totalAttendanceRecord]].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-[#102b46]">{value}</p></div>)}</section>
    </div>

    {canManage ? <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><div className="mb-5"><p className="text-xs font-semibold uppercase tracking-wide text-cyan-600">Device actions</p><h3 className="mt-1 text-xl font-bold text-[#102b46]">Interaksi langsung dengan device</h3><p className="mt-1 text-sm text-slate-500">Device offline tetap dapat menerima queue; command akan dieksekusi ketika device kembali polling ke backend.</p></div><div className="flex flex-wrap gap-2"><PrimaryButton onClick={() => void runAction("reboot", {}, "Reboot device sekarang?")}>{actionLoading === "reboot" ? "Mengirim…" : "Reboot"}</PrimaryButton><SecondaryButton onClick={() => void runAction("clear-log", {}, "Hapus log pada device?")}>{actionLoading === "clear-log" ? "Mengirim…" : "Clear log"}</SecondaryButton><SecondaryButton onClick={() => void runAction("clear-admin", {}, "Hapus admin pada device?")}>{actionLoading === "clear-admin" ? "Mengirim…" : "Clear admin"}</SecondaryButton><SecondaryButton onClick={() => void runAction("upload-employees")}>{actionLoading === "upload-employees" ? "Mengirim…" : "Upload employees"}</SecondaryButton><SecondaryButton onClick={() => void runAction("download-employees")}>{actionLoading === "download-employees" ? "Mengirim…" : "Download employees"}</SecondaryButton></div><div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2"><div className="space-y-3"><p className="text-sm font-bold text-[#102b46]">Download attendance</p><Select value={actionForm.employeeId} onChange={(event) => setActionForm({ ...actionForm, employeeId: event.target.value })}><option value="">Semua employee</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.employeeId} · {employee.name || "Tanpa nama"}</option>)}</Select><div className="grid grid-cols-2 gap-2"><Input type="datetime-local" value={actionForm.startDate} onChange={(event) => setActionForm({ ...actionForm, startDate: event.target.value })} aria-label="Start date" /><Input type="datetime-local" value={actionForm.endDate} onChange={(event) => setActionForm({ ...actionForm, endDate: event.target.value })} aria-label="End date" /></div><SecondaryButton onClick={() => void runAction("download-attendances", { employeeId: actionForm.employeeId ? Number(actionForm.employeeId) : null, startDate: actionForm.startDate || null, endDate: actionForm.endDate || null })}>{actionLoading === "download-attendances" ? "Mengirim…" : "Download attendance"}</SecondaryButton></div><div className="space-y-3"><p className="text-sm font-bold text-[#102b46]">Enroll fingerprint</p><Select value={actionForm.employeeId} onChange={(event) => setActionForm({ ...actionForm, employeeId: event.target.value })}><option value="">Pilih employee</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.employeeId} · {employee.name || "Tanpa nama"}</option>)}</Select><Select value={actionForm.fid} onChange={(event) => setActionForm({ ...actionForm, fid: event.target.value })}>{Array.from({ length: 10 }, (_, index) => <option key={index} value={index}>Finger ID {index}</option>)}</Select><SecondaryButton disabled={!actionForm.employeeId} onClick={() => void runAction("enroll-fingerprint", { employeeId: Number(actionForm.employeeId), fid: Number(actionForm.fid) })}>{actionLoading === "enroll-fingerprint" ? "Mengirim…" : "Enroll fingerprint"}</SecondaryButton></div></div></section> : <div className="mt-5 rounded-2xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-800">Aksi device hanya tersedia untuk superadmin. Anda tetap dapat melihat status dan log command sesuai scope area.</div>}

    <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 p-6"><p className="text-xs font-semibold uppercase tracking-wide text-cyan-600">Logs</p><h3 className="mt-1 text-xl font-bold text-[#102b46]">Device command log</h3><p className="mt-1 text-sm text-slate-500">Riwayat command, status eksekusi, dan balasan dari device.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">ID</th><th className="px-4 py-3">Command</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Reply</th><th className="px-4 py-3">Created</th></tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={commandsLoading} empty={!commands.length} colSpan={5} />{!commandsLoading && commands.map((command) => <tr key={command.id}><td className="px-4 py-4 font-semibold text-slate-500">#{command.id}</td><td className="max-w-md whitespace-pre-wrap px-4 py-4 font-mono text-xs text-[#102b46]">{command.cmd}</td><td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${command.status === "DONE" ? "bg-emerald-50 text-emerald-700" : command.status === "FAILED" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{command.status}</span></td><td className="max-w-xs px-4 py-4 text-xs text-slate-500">{command.reply || "—"}</td><td className="px-4 py-4 text-xs text-slate-500">{formatDate(command.createdAt)}</td></tr>)}</tbody></table></div><Pagination page={commandPage} totalPages={commandTotalPages} onChange={setCommandPage} /></section>
    <DeviceLogsPanel deviceId={deviceId} />
  </AppShell>;
}

function DeviceDetailParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DeviceDetailContent id={id} />;
}

export default function DeviceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="p-10 text-sm text-slate-500">Memuat detail device…</p>}><DeviceDetailParams params={params} /></Suspense>;
}
