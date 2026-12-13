"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import { DeviceLog, ListResponse } from "@/types/master-data";
import { ErrorNotice, Input, Pagination, SecondaryButton, TableState } from "@/components/management-ui";

export function DeviceLogsPanel({ deviceId }: { deviceId: number }) {
  const [items, setItems] = useState<DeviceLog[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const query = new URLSearchParams({ page: String(page), limit: "10" });
      if (search) query.set("search", search);
      const response = await apiRequest<ListResponse<DeviceLog>>(`/devices/${deviceId}/logs?${query}`);
      setItems(response.data.items);
      setTotalPages(response.data.pagination.totalPages);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat device log");
    } finally {
      setLoading(false);
    }
  }, [deviceId, page, search]);

  useEffect(() => { void load(); }, [load]);

  return <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 p-6"><div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-cyan-600">Device log</p><h3 className="mt-1 text-xl font-bold text-[#102b46]">Raw communication log</h3><p className="mt-1 text-sm text-slate-500">Log komunikasi yang diterima dari device.</p></div><div className="flex gap-2"><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Cari isi log…" /><SecondaryButton onClick={() => void load()} disabled={loading}>Refresh</SecondaryButton></div></div></div>{error && <div className="p-5 pb-0"><ErrorNotice message={error} /></div>}<div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Timestamp</th><th className="px-4 py-3">Serial</th><th className="px-4 py-3">Content</th><th className="px-4 py-3">Return value</th></tr></thead><tbody className="divide-y divide-slate-100"><TableState loading={loading} empty={!items.length} colSpan={4} />{!loading && items.map((item) => <tr key={item.id}><td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "medium" }).format(new Date(item.timestamp))}</td><td className="px-4 py-4 text-xs text-slate-500">{item.deviceSn}</td><td className="max-w-xl whitespace-pre-wrap px-4 py-4 font-mono text-xs text-[#102b46]">{item.content}</td><td className="px-4 py-4 text-xs text-slate-500">{item.returnValue || "—"}</td></tr>)}</tbody></table></div><Pagination page={page} totalPages={totalPages} onChange={setPage} /></section>;
}
