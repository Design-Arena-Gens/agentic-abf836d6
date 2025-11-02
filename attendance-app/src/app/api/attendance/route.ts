import { NextResponse } from "next/server";
import { z } from "zod";
import { appendAttendance, buildAttendanceRecord, fetchAttendance, isSheetsConfigured } from "@/lib/googleSheets";

const attendancePayloadSchema = z.object({
  studentId: z.string().min(1),
  name: z.string().min(1),
  className: z.string().min(1),
  gender: z.enum(["Putra", "Putri"]),
  status: z.enum(["Hadir", "Izin", "Sakit", "Alpha"]),
  notes: z.string().optional(),
  qrData: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  locationAccuracy: z.number().optional(),
});

export async function GET() {
  try {
    const records = (await fetchAttendance()).sort((a, b) => {
      const tsA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tsB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return tsB - tsA;
    });

    const summary = {
      total: records.length,
      byGender: {
        putra: records.filter((record) => record.gender === "Putra").length,
        putri: records.filter((record) => record.gender === "Putri").length,
      },
      byStatus: {
        hadir: records.filter((record) => record.status === "Hadir").length,
        izin: records.filter((record) => record.status === "Izin").length,
        sakit: records.filter((record) => record.status === "Sakit").length,
        alpha: records.filter((record) => record.status === "Alpha").length,
      },
      classes: Array.from(
        records.reduce((map, record) => {
          map.set(record.className, (map.get(record.className) ?? 0) + 1);
          return map;
        }, new Map<string, number>())
      ).map(([className, count]) => ({ className, count })),
      source: isSheetsConfigured() ? "google-sheets" : "in-memory",
    };

    return NextResponse.json({ records, summary });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        message: "Gagal memuat data absensi",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const data = attendancePayloadSchema.parse(payload);

    const record = buildAttendanceRecord({
      studentId: data.studentId,
      name: data.name,
      className: data.className,
      gender: data.gender,
      status: data.status,
      notes: data.notes,
      qrData: data.qrData,
      latitude: data.latitude,
      longitude: data.longitude,
      locationAccuracy: data.locationAccuracy,
    });

    await appendAttendance(record);

    return NextResponse.json({
      message: "Absensi berhasil disimpan",
      record,
      storage: isSheetsConfigured() ? "google-sheets" : "in-memory",
    });
  } catch (error) {
    console.error(error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          message: "Data tidak valid",
          issues: error.issues,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Gagal menyimpan absensi",
      },
      { status: 500 }
    );
  }
}
