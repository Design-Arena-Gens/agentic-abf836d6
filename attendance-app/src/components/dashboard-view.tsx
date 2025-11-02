"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AttendanceRecord, AttendanceStatus } from "@/types/attendance";
import { cn } from "@/lib/utils";
import { Loader2, MapPin, QrCode, RefreshCw } from "lucide-react";
import { toast } from "react-hot-toast";

const Pie = dynamic(
  () => import("react-chartjs-2").then((mod) => mod.Pie),
  { ssr: false }
);
const Bar = dynamic(
  () => import("react-chartjs-2").then((mod) => mod.Bar),
  { ssr: false }
);

const chartJsInitializer = dynamic(
  () =>
    import("chart.js").then(async (ChartJS) => {
      ChartJS.Chart.register(
        ChartJS.ArcElement,
        ChartJS.BarElement,
        ChartJS.CategoryScale,
        ChartJS.LinearScale,
        ChartJS.Tooltip,
        ChartJS.Legend,
        ChartJS.Title
      );
      return () => null;
    }),
  { ssr: false }
);

const STATUS_LABELS: AttendanceStatus[] = ["Hadir", "Izin", "Sakit", "Alpha"];
const TIME_FILTERS = ["Semua", "Per Minggu", "Per Bulan"] as const;

export function DashboardView() {
  // explicitly render initializer component once
  const ChartInitializer = chartJsInitializer;

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"Semua" | AttendanceStatus>("Semua");
  const [classFilter, setClassFilter] = useState<string>("Semua");
  const [timeFilter, setTimeFilter] = useState<(typeof TIME_FILTERS)[number]>("Semua");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/attendance");
      if (!response.ok) throw new Error("Gagal memuat data absensi");
      const data = await response.json();
      setRecords(data.records);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, classFilter, timeFilter]);

  const classOptions = useMemo(() => {
    const classes = Array.from(new Set(records.map((record) => record.className))).sort();
    return ["Semua", ...classes];
  }, [records]);

  const filteredRecords = useMemo(() => {
    let filtered = [...records];

    if (statusFilter !== "Semua") {
      filtered = filtered.filter((record) => record.status === statusFilter);
    }

    if (classFilter !== "Semua") {
      filtered = filtered.filter((record) => record.className === classFilter);
    }

    if (timeFilter === "Per Minggu") {
      const latestWeek = filtered[0]?.week;
      if (latestWeek) {
        filtered = filtered.filter((record) => record.week === latestWeek);
      }
    }

    if (timeFilter === "Per Bulan") {
      const latestMonth = filtered[0]?.month;
      if (latestMonth) {
        filtered = filtered.filter((record) => record.month === latestMonth);
      }
    }

    return filtered.slice(0, 200); // to keep things manageable
  }, [records, statusFilter, classFilter, timeFilter]);

  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, page]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));

  const stats = useMemo(() => {
    const putra = records.filter((record) => record.gender === "Putra").length;
    const putri = records.filter((record) => record.gender === "Putri").length;
    const byStatus = STATUS_LABELS.map((status) => ({
      status,
      count: records.filter((record) => record.status === status).length,
    }));

    return {
      total: records.length,
      putra,
      putri,
      byStatus,
    };
  }, [records]);

  return (
    <div className="space-y-6">
      <ChartInitializer />

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Dashboard Absensi</h2>
          <p className="text-sm text-slate-600">Pantau kehadiran siswa secara real-time.</p>
        </div>

        <button
          type="button"
          onClick={fetchData}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
        >
          <RefreshCw className="h-4 w-4" />
          Segarkan Data
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Kehadiran Tercatat</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.total}</p>
          <p className="mt-1 text-xs text-slate-500">Data termasuk hasil sinkronisasi Google Sheets</p>
        </div>
        <div className="rounded-3xl border border-sky-200 bg-sky-50 p-5">
          <p className="text-sm font-medium text-sky-700">Siswa Putra</p>
          <p className="mt-2 text-3xl font-semibold text-sky-900">{stats.putra}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-sky-600">
            <QrCode className="h-3 w-3" />
            Data dari QR Code
          </p>
        </div>
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-5">
          <p className="text-sm font-medium text-rose-700">Siswa Putri</p>
          <p className="mt-2 text-3xl font-semibold text-rose-900">{stats.putri}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
            <MapPin className="h-3 w-3" />
            Tersertifikasi GPS
          </p>
        </div>
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-sm font-medium text-emerald-700">Hadir Tepat Waktu</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-900">
            {stats.byStatus.find((item) => item.status === "Hadir")?.count ?? 0}
          </p>
          <p className="mt-1 text-xs text-emerald-600">Termasuk verifikasi QR dan lokasi</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[360px,1fr]">
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Komposisi Siswa</h3>

          <div className="h-64">
            {typeof window === "undefined" ? null : (
              <Pie
                data={{
                  labels: ["Putra", "Putri"],
                  datasets: [
                    {
                      data: [stats.putra, stats.putri],
                      backgroundColor: ["#0f172a", "#f43f5e"],
                    },
                  ],
                }}
                options={{
                  plugins: {
                    legend: {
                      position: "bottom",
                    },
                  },
                }}
              />
            )}
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">Status Kehadiran</h3>

          <div className="h-64">
            {typeof window === "undefined" ? null : (
              <Bar
                data={{
                  labels: STATUS_LABELS,
                  datasets: [
                    {
                      label: "Jumlah Siswa",
                      data: STATUS_LABELS.map(
                        (label) => stats.byStatus.find((item) => item.status === label)?.count ?? 0
                      ),
                      backgroundColor: ["#10b981", "#facc15", "#f97316", "#ef4444"],
                      borderRadius: 12,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  indexAxis: "y",
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    x: {
                      ticks: { stepSize: 1 },
                    },
                  },
                }}
              />
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Data Kehadiran Siswa</h3>
            <p className="text-sm text-slate-600">20 entri terbaru dengan filter dinamis.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 text-xs">
              <span className="rounded-full bg-white px-2 py-1 font-medium text-slate-600">Status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
                className="rounded-full border border-transparent bg-slate-50 px-2 py-1 focus:border-slate-300 focus:outline-none"
              >
                <option value="Semua">Semua</option>
                {STATUS_LABELS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 text-xs">
              <span className="rounded-full bg-white px-2 py-1 font-medium text-slate-600">Range</span>
              <select
                value={timeFilter}
                onChange={(event) => setTimeFilter(event.target.value as (typeof TIME_FILTERS)[number])}
                className="rounded-full border border-transparent bg-slate-50 px-2 py-1 focus:border-slate-300 focus:outline-none"
              >
                {TIME_FILTERS.map((filter) => (
                  <option key={filter} value={filter}>
                    {filter}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 text-xs">
              <span className="rounded-full bg-white px-2 py-1 font-medium text-slate-600">Kelas</span>
              <select
                value={classFilter}
                onChange={(event) => setClassFilter(event.target.value)}
                className="rounded-full border border-transparent bg-slate-50 px-2 py-1 focus:border-slate-300 focus:outline-none"
              >
                {classOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Siswa</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Kelas</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Jenis Kelamin</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Tanggal</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Koordinat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memuat data...
                    </div>
                  </td>
                </tr>
              )}

              {!loading && paginatedData.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    Tidak ada data yang sesuai dengan filter.
                  </td>
                </tr>
              )}

              {paginatedData.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-900">{record.name}</span>
                      <span className="text-xs text-slate-500">{record.studentId}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">{record.className}</td>
                  <td className="px-4 py-3">{record.gender}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
                        record.status === "Hadir" && "bg-emerald-100 text-emerald-700",
                        record.status === "Izin" && "bg-amber-100 text-amber-700",
                        record.status === "Sakit" && "bg-orange-100 text-orange-700",
                        record.status === "Alpha" && "bg-rose-100 text-rose-700"
                      )}
                    >
                      {record.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-800">{record.date}</span>
                      <span className="text-xs text-slate-500">{record.timestamp ? new Date(record.timestamp).toLocaleTimeString("id-ID") : "-"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {record.latitude && record.longitude ? (
                      <div className="flex flex-col text-xs text-slate-500">
                        <span>
                          {record.latitude.toFixed(4)}, {record.longitude.toFixed(4)}
                        </span>
                        {record.locationAccuracy && <span>± {Math.round(record.locationAccuracy)} m</span>}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Tidak tersedia</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-xs text-slate-500">
            Menampilkan {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, filteredRecords.length)} dari{" "}
            {filteredRecords.length} entri
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="inline-flex h-9 items-center justify-center rounded-full border border-slate-300 px-4 text-xs font-semibold text-slate-600 transition hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
            >
              Sebelumnya
            </button>
            <span className="text-sm font-medium text-slate-600">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              className="inline-flex h-9 items-center justify-center rounded-full border border-slate-300 px-4 text-xs font-semibold text-slate-600 transition hover:border-slate-400 hover:text-slate-900 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}
    </div>
  );
}
