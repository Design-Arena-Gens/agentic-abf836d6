"use client";

import { useState } from "react";
import { AttendanceForm } from "@/components/attendance-form";
import { DashboardView } from "@/components/dashboard-view";
import { cn } from "@/lib/utils";
import { CalendarHeart, LineChart, MapPinCheck, QrCode } from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"absensi" | "dashboard">("absensi");

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl space-y-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                <QrCode className="h-3 w-3" />
                Smart Attendance Platform
              </span>
              <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
                Absensi Geolokasi &amp; QR Code untuk Monitoring Kehadiran Siswa
              </h1>
              <p className="text-sm text-slate-600 sm:text-base">
                Sistem absensi responsif yang terintegrasi dengan Google Sheets, memanfaatkan pemindaian QR dan
                koordinat GPS untuk verifikasi kehadiran, serta dashboard analitik realtime.
              </p>
            </div>

            <div className="grid gap-3 text-sm text-slate-600 lg:w-80">
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <MapPinCheck className="h-5 w-5 text-emerald-500" />
                Validasi lokasi otomatis setiap absensi
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <LineChart className="h-5 w-5 text-slate-900" />
                Dashboard ringkas rekap kelas &amp; status
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-full border border-slate-200 bg-slate-100 p-1 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab("absensi")}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 transition",
                activeTab === "absensi" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
              )}
            >
              <CalendarHeart className="h-4 w-4" />
              Form Absensi
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-2 transition",
                activeTab === "dashboard" ? "bg-white text-slate-900 shadow-sm" : "hover:text-slate-900"
              )}
            >
              <LineChart className="h-4 w-4" />
              Dashboard Kehadiran
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        {activeTab === "absensi" ? <AttendanceForm onSuccess={() => setActiveTab("dashboard")} /> : <DashboardView />}
      </main>
    </div>
  );
}
