"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { login, status } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") router.replace("/");
  }, [router, status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(username, password);
      router.replace("/");
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Login gagal. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f4f7fb] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[#102b46] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-20">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border-[60px] border-cyan-400/10" />
        <div className="absolute -bottom-40 -left-28 h-96 w-96 rounded-full border-[60px] border-cyan-400/10" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400 font-black text-[#102b46]">ZK</div>
            <div>
              <p className="text-sm font-bold tracking-wide">ZK ATTENDANCE</p>
              <p className="text-xs text-slate-300">Access control console</p>
            </div>
          </div>
          <div className="mt-32 max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-200">Secure by scope</p>
            <h1 className="mt-5 text-5xl font-bold leading-tight tracking-tight">Satu akses. Area yang tepat.</h1>
            <p className="mt-6 max-w-md text-base leading-7 text-slate-300">
              Platform fondasi untuk mengelola akses admin dan assignment area dengan aman dari satu workspace.
            </p>
          </div>
        </div>
        <p className="relative text-xs text-slate-400">ZK Attendance · RBAC foundation</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#102b46] font-black text-cyan-300">ZK</div>
              <div>
                <p className="text-sm font-bold tracking-wide text-[#102b46]">ZK ATTENDANCE</p>
                <p className="text-xs text-slate-500">Access control console</p>
              </div>
            </div>
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-600">Welcome back</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#102b46]">Masuk ke workspace</h2>
          <p className="mt-3 text-sm leading-6 text-slate-500">Gunakan akun yang diprovision oleh administrator sistem.</p>

          <form onSubmit={handleSubmit} className="mt-9 space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Username</span>
              <input required autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" placeholder="Masukkan username" />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Password</span>
              <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" placeholder="Masukkan password" />
            </label>

            {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

            <button type="submit" disabled={isSubmitting || status === "loading"} className="h-12 w-full rounded-xl bg-[#102b46] text-sm font-bold text-white transition hover:bg-[#183d60] disabled:cursor-not-allowed disabled:opacity-60">
              {isSubmitting ? "Memproses…" : "Masuk"}
            </button>
          </form>
          <p className="mt-8 text-center text-xs leading-5 text-slate-400">Akses dilindungi oleh autentikasi server dan pembatasan role.</p>
        </div>
      </section>
    </main>
  );
}
