import prisma from "./prisma";
import { appendAttendanceToSheet } from "./googleSheets";

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const syncAttendanceRecord = async (attendanceId: string) => {
  const attendance = await prisma.attendance.findUnique({
    where: { id: attendanceId },
    include: { user: true },
  });

  if (!attendance || !attendance.checkOutTime || attendance.durationMinutes === null) {
    return;
  }

  let lastError = "Unknown sync error";

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await appendAttendanceToSheet(attendance, attendance.user);
      await prisma.attendance.update({
        where: { id: attendanceId },
        data: {
          syncedToSheets: true,
          syncedAt: new Date(),
          syncAttempts: attempt,
          lastSyncError: null,
        },
      });
      return;
    } catch (error: any) {
      lastError = error?.message || lastError;
      await prisma.attendance.update({
        where: { id: attendanceId },
        data: {
          syncAttempts: attempt,
          lastSyncError: lastError,
        },
      });

      if (attempt < 3) {
        await delay(attempt * 500);
      }
    }
  }
};

export const syncPendingAttendance = async () => {
  const records = await prisma.attendance.findMany({
    where: {
      syncedToSheets: false,
      checkOutTime: { not: null },
    },
    take: 25,
    orderBy: { checkInTime: "asc" },
  });

  for (const record of records) {
    await syncAttendanceRecord(record.id);
  }
};
