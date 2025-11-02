"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "react-hot-toast";
import { QrScanner } from "@/components/qr-scanner";
import { AttendanceStatus, Gender } from "@/types/attendance";
import { cn, toTitleCase } from "@/lib/utils";

const attendanceSchema = z.object({
  studentId: z.string().min(1, "ID Siswa wajib diisi"),
  name: z.string().min(1, "Nama wajib diisi"),
  className: z.string().min(1, "Kelas wajib diisi"),
  gender: z.enum(["Putra", "Putri"]),
  status: z.enum(["Hadir", "Izin", "Sakit", "Alpha"]),
  notes: z.string().optional(),
});

type AttendanceFormValues = z.infer<typeof attendanceSchema>;

type GeoLocationState = {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  timestamp?: number;
  error?: string;
};

const STATUS_OPTIONS: AttendanceStatus[] = ["Hadir", "Izin", "Sakit", "Alpha"];
const GENDER_OPTIONS: Gender[] = ["Putra", "Putri"];
const CLASS_OPTIONS = [
  "X IPA 1",
  "X IPA 2",
  "X IPS 1",
  "X IPS 2",
  "XI IPA 1",
  "XI IPA 2",
  "XI IPS 1",
  "XI IPS 2",
  "XII IPA 1",
  "XII IPA 2",
  "XII IPS 1",
  "XII IPS 2",
];

export function AttendanceForm({ onSuccess }: { onSuccess?: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locationState, setLocationState] = useState<GeoLocationState>({});
  const [qrResult, setQrResult] = useState<string | null>(null);
  const [scannerPaused, setScannerPaused] = useState(false);

  const form = useForm<AttendanceFormValues>({
    resolver: zodResolver(attendanceSchema),
    defaultValues: {
      status: "Hadir",
    },
  });

  const requestGeolocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationState({ error: "Perangkat tidak mendukung geolokasi" });
      return;
    }

    setLocationState((prev) => ({ ...prev, error: undefined }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationState({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        setLocationState({ error: error.message });
        toast.error("Gagal mendapatkan lokasi, mohon aktifkan GPS");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  useEffect(() => {
    requestGeolocation();
  }, [requestGeolocation]);

  const parseQrData = useCallback(
    (value: string) => {
      setQrResult(value);
      setScannerPaused(true);

      const parts = value.split("|").map((item) => item.trim());
      const [studentId, name, className, gender] = parts;

      if (studentId) form.setValue("studentId", studentId);
      if (name) form.setValue("name", toTitleCase(name));
      if (className) form.setValue("className", className.toUpperCase());
      if (gender && (gender === "Putra" || gender === "Putri")) {
        form.setValue("gender", gender);
      }

      toast.success("QR Code berhasil dipindai");
    },
    [form]
  );

  const handleSubmit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...values,
          latitude: locationState.latitude,
          longitude: locationState.longitude,
          locationAccuracy: locationState.accuracy,
          qrData: qrResult ?? `${values.studentId}|${values.name}|${values.className}|${values.gender}`,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.message ?? "Gagal menyimpan kehadiran");
      }

      toast.success("Absensi berhasil disimpan");
      form.reset({ status: values.status });
      setQrResult(null);
      setScannerPaused(false);
      onSuccess?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  });

  const locationDetails = useMemo(() => {
    if (locationState.error) return locationState.error;
    if (locationState.latitude && locationState.longitude) {
      const accuracy = locationState.accuracy ? `${Math.round(locationState.accuracy)} m` : "N/A";
      return `Lat: ${locationState.latitude.toFixed(5)}, Lng: ${locationState.longitude.toFixed(
        5
      )} (akurasi ${accuracy})`;
    }
    return "Menunggu lokasi...";
  }, [locationState]);

  return (
    <div className="grid gap-6 lg:grid-cols-[380px,1fr]">
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-slate-900">Pemindai QR</h2>
          <p className="text-sm text-slate-600">
            Pindai kartu siswa untuk mengisi data secara otomatis. Pastikan kamera menghadap kode QR dengan jelas.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <QrScanner onScan={parseQrData} onError={(err) => console.error(err)} paused={scannerPaused} />
          <button
            type="button"
            onClick={() => {
              setScannerPaused(false);
              setQrResult(null);
              toast.success("Pemindai aktif kembali");
            }}
            className="inline-flex h-10 items-center justify-center rounded-full border border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
          >
            Aktifkan ulang pemindai
          </button>
          {qrResult && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              <p className="font-medium">Hasil Pemindaian</p>
              <p className="break-all text-xs">{qrResult}</p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-700">Lokasi saat ini</p>
              <p className="text-xs text-slate-500">{locationDetails}</p>
            </div>
            <button
              type="button"
              onClick={requestGeolocation}
              className="inline-flex h-9 items-center justify-center rounded-full bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-700"
            >
              Perbarui lokasi
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Form Absensi</h2>
            <p className="text-sm text-slate-600">Lengkapi data kehadiran siswa sesuai hasil pemindaian.</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            Real-time Geolocation
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="studentId">
              ID Siswa
            </label>
            <input
              id="studentId"
              type="text"
              className="w-full rounded-full border border-slate-300 px-4 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
              placeholder="Contoh: S-001"
              {...form.register("studentId")}
            />
            {form.formState.errors.studentId && (
              <p className="text-xs text-red-500">{form.formState.errors.studentId.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="name">
              Nama Lengkap
            </label>
            <input
              id="name"
              type="text"
              className="w-full rounded-full border border-slate-300 px-4 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
              placeholder="Nama siswa"
              {...form.register("name")}
            />
            {form.formState.errors.name && <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="className">
              Kelas
            </label>
            <select
              id="className"
              className="w-full rounded-full border border-slate-300 px-4 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
              {...form.register("className")}
            >
              <option value="">Pilih kelas</option>
              {CLASS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {form.formState.errors.className && (
              <p className="text-xs text-red-500">{form.formState.errors.className.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-700">Jenis Kelamin</span>
            <div className="flex items-center gap-2">
              {GENDER_OPTIONS.map((option) => (
                <label
                  key={option}
                  className={cn(
                    "flex flex-1 cursor-pointer items-center justify-center rounded-full border px-3 py-2 text-sm transition",
                    form.watch("gender") === option
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                  )}
                >
                  <input type="radio" value={option} className="sr-only" {...form.register("gender")} />
                  {option}
                </label>
              ))}
            </div>
            {form.formState.errors.gender && (
              <p className="text-xs text-red-500">{form.formState.errors.gender.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="status">
              Status Kehadiran
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((option) => (
                <label
                  key={option}
                  className={cn(
                    "flex cursor-pointer items-center justify-center rounded-full border px-3 py-2 text-sm transition",
                    form.watch("status") === option
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
                  )}
                >
                  <input type="radio" value={option} className="sr-only" {...form.register("status")} />
                  {option}
                </label>
              ))}
            </div>
            {form.formState.errors.status && (
              <p className="text-xs text-red-500">{form.formState.errors.status.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="notes">
            Keterangan (opsional)
          </label>
          <textarea
            id="notes"
            rows={3}
            className="w-full rounded-3xl border border-slate-300 px-4 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-200"
            placeholder="Tambahkan catatan jika diperlukan"
            {...form.register("notes")}
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Data kehadiran akan tersimpan otomatis ke Google Sheets dengan timestamp dan koordinat GPS.
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex h-11 items-center justify-center rounded-full bg-slate-900 px-6 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {isSubmitting ? "Menyimpan..." : "Simpan Absensi"}
          </button>
        </div>
      </form>
    </div>
  );
}
