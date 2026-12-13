"use client";

import Link from "next/link";
import { Suspense, use } from "react";
import { AppShell } from "@/components/app-shell";
import { DeviceAttendancePanel } from "@/components/device-attendance-panel";

function DeviceAttendanceContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const deviceId = Number(id);
  return <AppShell><div className="mb-5"><Link href={`/devices/${id}`} className="text-sm font-semibold text-cyan-700 hover:text-cyan-900">← Kembali ke detail device</Link></div><DeviceAttendancePanel deviceId={deviceId} deviceName={`Device #${deviceId}`} /></AppShell>;
}

export default function DeviceAttendancePage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="p-10 text-sm text-slate-500">Memuat attendance device…</p>}><DeviceAttendanceContent params={params} /></Suspense>;
}
