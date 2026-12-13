"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { useAuth } from "./auth-provider";
import { ErrorNotice, PageHeader } from "./management-ui";

interface SummaryResponse {
  success: true;
  data: {
    areaCount: number;
    employeeCount: number;
    departmentCount: number | null;
  };
}

export function DashboardOverview() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<SummaryResponse["data"] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      const response = await apiRequest<SummaryResponse>("/dashboard/summary");
      setSummary(response.data);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Gagal memuat ringkasan",
      );
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <PageHeader
        eyebrow=""
        title={`Selamat datang, ${user?.name.split(" ")[0] ?? ""}.`}
        description="Kelola karyawan, organisasi, dan kehadiran dalam satu Human Capital Platform."
      />
      {error && <ErrorNotice message={error} />}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            label: "Areas in scope",
            value: summary?.areaCount,
            tone: "bg-cyan-50 text-cyan-700",
          },
          {
            label: "Employees in scope",
            value: summary?.employeeCount,
            tone: "bg-emerald-50 text-emerald-700",
          },
          ...(user?.role === "superadmin"
            ? [
                {
                  label: "Departments",
                  value: summary?.departmentCount,
                  tone: "bg-amber-50 text-amber-700",
                },
              ]
            : []),
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div
              className={`mb-5 grid h-10 w-10 place-items-center rounded-xl text-lg font-bold ${card.tone}`}
            >
              #
            </div>
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="mt-2 text-3xl font-bold text-[#102b46]">
              {card.value ?? "—"}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-6">
        <p className="font-bold text-[#102b46]">Scope-aware workspace</p>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {user?.role === "superadmin"
            ? "Anda melihat seluruh area, employee, dan department."
            : `Anda melihat employee yang memiliki area yang sama dengan ${user?.areas.length ?? 0} assignment Anda.`}
        </p>
      </div>
    </div>
  );
}
