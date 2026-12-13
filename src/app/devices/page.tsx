"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { Area, Device, ListResponse } from "@/types/master-data";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";
import { ErrorNotice, Field, FilterDisclosure, Input, Modal, PageHeader, Pagination, PrimaryButton, SecondaryButton, Select, SuccessNotice, TableState } from "@/components/management-ui";

interface DeviceForm { deviceName: string; areaId: string; timezone: string; isAttendance: boolean; isRegistered: boolean }
const emptyForm: DeviceForm = { deviceName: "", areaId: "", timezone: "7", isAttendance: true, isRegistered: false };

function isConnected(lastHeartbeat: string | null, now = Date.now()) {
  if (!lastHeartbeat) return false;
  return now - new Date(lastHeartbeat).getTime() <= 5 * 60 * 1000;
}

function formatDate(value: string | null) {
  if (!value) return "Belum pernah heartbeat";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function DevicesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Device[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [form, setForm] = useState<DeviceForm>(emptyForm);
  const [editing, setEditing] = useState<Device | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(0);
  const canManage = user?.role === "superadmin";

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true); setError("");
      const query = new URLSearchParams({ page: String(page), limit: "10", ...(search ? { search } : {}), ...(areaFilter ? { areaId: areaFilter } : {}) });
      const [devicesResponse, areasResponse] = await Promise.all([apiRequest<ListResponse<Device>>(`/devices?${query}`), apiRequest<ListResponse<Area>>("/areas?limit=100")]);
      setItems(devicesResponse.data.items); setTotalPages(devicesResponse.data.pagination.totalPages); setAreas(areasResponse.data.items);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat device");
    } finally { setLoading(false); }
  }, [areaFilter, page, search]);

  useEffect(() => { void load(); }, [load]);

  function openEdit(device: Device) {
    setEditing(device); setForm({ deviceName: device.deviceName ?? "", areaId: device.area?.id ? String(device.area.id) : "", timezone: device.timezone, isAttendance: device.isAttendance, isRegistered: device.isRegistered }); setModalOpen(true); setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editing) return; setSaving(true); setError("");
    try { await apiRequest(`/devices/${editing.id}`, { method: "PATCH", body: JSON.stringify({ deviceName: form.deviceName, areaId: form.areaId ? Number(form.areaId) : null, timezone: form.timezone, isAttendance: form.isAttendance, isRegistered: form.isRegistered }) }); setModalOpen(false); setNotice("Device berhasil diperbarui."); await load(); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal memperbarui device"); }
    finally { setSaving(false); }
  }

  async function remove(device: Device) {
    if (!window.confirm(`Hapus device ${device.deviceName || device.deviceSn}?`)) return;
    try { setError(""); await apiRequest(`/devices/${device.id}`, { method: "DELETE" }); setNotice("Device berhasil dihapus."); await load(); }
    catch (requestError) { setError(requestError instanceof ApiError ? requestError.message : "Gagal menghapus device"); }
  }

  return <AppShell>
    <PageHeader eyebrow="Device management" title="Devices" description="Satu pintu untuk melihat status device, mengubah konfigurasi yang diizinkan, menghapus device, dan membuka seluruh aksi langsung dari halaman detail." />
    {error && <ErrorNotice message={error} />}{notice && <SuccessNotice message={notice} />}
    <FilterDisclosure activeCount={[search, areaFilter].filter(Boolean).length} label="Filter device">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari nama, serial number, atau IP…" />
        <Select value={areaFilter} onChange={(event) => { setAreaFilter(event.target.value); setPage(1); }} aria-label="Filter area">
          <option value="">Semua area</option>{areas.map((area) => <option key={area.id} value={area.id}>{area.code} · {area.name}</option>)}
        </Select>
      </div>
    </FilterDisclosure>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-4"><h3 className="font-bold text-[#102b46]">Daftar device</h3></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Device</th><th className="px-4 py-3">Area</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Last heartbeat</th><th className="px-4 py-3">Registered</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={6} />{!loading && items.map((device) => { const connected = isConnected(device.lastHeartbeat, now); return <tr key={device.id} className="hover:bg-slate-50"><td className="px-4 py-4"><p className="font-semibold text-[#102b46]">{device.deviceName || "Tanpa nama"}</p><p className="text-xs text-slate-500">SN: {device.deviceSn}<br />{device.deviceIp || "IP belum tersedia"}</p></td><td className="px-4 py-4 text-slate-500">{device.area ? `${device.area.code} · ${device.area.name}` : "Tanpa area"}</td><td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${connected ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}><span className="mr-1">●</span>{connected ? "Connected" : "Disconnected"}</span></td><td className="px-4 py-4 text-xs text-slate-500">{formatDate(device.lastHeartbeat)}</td><td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${device.isRegistered ? "bg-cyan-50 text-cyan-700" : "bg-slate-100 text-slate-500"}`}>{device.isRegistered ? "Yes" : "No"}</span></td><td className="px-4 py-4 text-right"><div className="flex justify-end gap-2"><Link href={`/devices/${device.id}`} className="rounded-xl bg-[#102b46] px-3 py-2 text-sm font-semibold text-white hover:bg-[#183d60]">Detail</Link>{canManage && <><SecondaryButton onClick={() => openEdit(device)}>Edit</SecondaryButton><button type="button" onClick={() => void remove(device)} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Hapus</button></>}</div></td></tr>; })}</tbody></table></div><Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
    {canManage && modalOpen && <Modal title="Edit device" onClose={() => setModalOpen(false)}><form onSubmit={submit} className="space-y-4"><Field label="Device name" required><Input required value={form.deviceName} onChange={(event) => setForm({ ...form, deviceName: event.target.value })} /></Field><Field label="Serial number"><Input value={editing?.deviceSn ?? ""} disabled /></Field><Field label="Area"><Select value={form.areaId} onChange={(event) => setForm({ ...form, areaId: event.target.value })}><option value="">Tanpa area</option>{areas.map((area) => <option key={area.id} value={area.id}>{area.code} · {area.name}</option>)}</Select></Field><Field label="Timezone"><Input required value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })} /></Field><label className="flex items-center gap-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.isAttendance} onChange={(event) => setForm({ ...form, isAttendance: event.target.checked })} /> Attendance device</label><label className="flex items-center gap-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.isRegistered} onChange={(event) => setForm({ ...form, isRegistered: event.target.checked })} /> Registered</label><div className="flex justify-end gap-3"><SecondaryButton onClick={() => setModalOpen(false)}>Batal</SecondaryButton><PrimaryButton type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</PrimaryButton></div></form></Modal>}
  </AppShell>;
}
