import express from "express";
import prisma from "../utils/prisma";
import { requireAdmin, AuthRequest } from "../middleware/auth";
import { AttendanceStatus } from "@prisma/client";
import { formatDurationLabel, formatIstDateTime } from "../utils/time";
import { syncAttendanceRecord } from "../utils/attendanceSync";

const router = express.Router();

router.get("/attendance", requireAdmin, async (req: AuthRequest, res) => {
  const { date, role, subRole } = req.query;
  const normalizedRole = typeof role === "string" ? role : undefined;
  const normalizedSubRole = typeof subRole === "string" ? subRole : undefined;

  const where: any = {};

  if (normalizedRole) {
    where.roleSnapshot = normalizedRole;
  }

  if (normalizedSubRole) {
    where.subRoleSnapshot = normalizedSubRole;
  }

  if (date && typeof date === "string") {
    const start = new Date(`${date}T00:00:00.000Z`);
    const end = new Date(`${date}T23:59:59.999Z`);
    where.checkInTime = { gte: start, lte: end };
  }

  const records = await prisma.attendance.findMany({
    where,
    include: {
      user: {
        select: {
          email: true,
          membershipId: true,
          contactNo: true,
        },
      },
    },
    orderBy: { checkInTime: "desc" },
    take: 200,
  });

  return res.json({ records });
});

router.get("/active-users", requireAdmin, async (req: AuthRequest, res) => {
  const activeUsers = await prisma.attendance.findMany({
    where: { status: AttendanceStatus.ACTIVE },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          membershipId: true,
          role: true,
          subRole: true,
        },
      },
    },
    orderBy: { checkInTime: "desc" },
  });

  return res.json({ activeUsers });
});

router.post("/force-checkout/:attendanceId", requireAdmin, async (req: AuthRequest, res) => {
  const attendanceId = String(req.params.attendanceId);
  const attendance = await prisma.attendance.findUnique({
    where: { id: attendanceId },
  });

  if (!attendance || attendance.status !== AttendanceStatus.ACTIVE) {
    return res.status(404).json({ message: "Active attendance record not found" });
  }

  const checkOutTime = new Date();
  const durationMinutes = Math.max(
    1,
    Math.round((checkOutTime.getTime() - attendance.checkInTime.getTime()) / 60000)
  );

  const updated = await prisma.attendance.update({
    where: { id: attendance.id },
    data: {
      checkOutTime,
      durationMinutes,
      status: AttendanceStatus.COMPLETED,
    },
  });

  void syncAttendanceRecord(updated.id);

  return res.json({ message: "User force checked out", attendance: updated });
});

router.get("/export.csv", requireAdmin, async (req: AuthRequest, res) => {
  const records = await prisma.attendance.findMany({
    orderBy: { checkInTime: "desc" },
    include: { user: true },
    take: 1000,
  });

  const header = [
    "Check In",
    "Name",
    "Role",
    "Sub Role",
    "Check Out",
    "Duration",
    "Status",
  ];

  const rows = records.map((record) => [
    formatIstDateTime(record.checkInTime),
    record.nameSnapshot,
    record.roleSnapshot,
    record.subRoleSnapshot || "",
    record.checkOutTime ? formatIstDateTime(record.checkOutTime) : "",
    record.durationMinutes === null ? "" : formatDurationLabel(record.durationMinutes),
    record.status,
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=attendance.csv");
  return res.send(csv);
});

export default router;
