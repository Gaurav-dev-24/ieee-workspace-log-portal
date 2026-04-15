import express from "express";
import prisma from "../utils/prisma";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { formatIstDateTime, formatIstTime, getNow } from "../utils/time";
import { syncAttendanceRecord } from "../utils/attendanceSync";
import { AttendanceStatus } from "@prisma/client";

const router = express.Router();

const buildAttendanceState = (attendance: any | null) => {
  if (!attendance) {
    return "Checked Out";
  }

  return attendance.status === "ACTIVE" ? "Checked In" : "Checked Out";
};

router.get("/status", requireAuth, async (req: AuthRequest, res) => {
  const activeAttendance = await prisma.attendance.findFirst({
    where: {
      userId: req.user!.sub,
      status: AttendanceStatus.ACTIVE,
    },
    orderBy: { checkInTime: "desc" },
  });

  return res.json({
    status: buildAttendanceState(activeAttendance),
    activeAttendance,
    currentTimeIst: formatIstTime(getNow()),
    currentDateTimeIst: formatIstDateTime(getNow()),
  });
});

router.post("/check-in", requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.sub },
  });

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const existingActive = await prisma.attendance.findFirst({
    where: { userId: user.id, status: AttendanceStatus.ACTIVE },
  });

  if (existingActive) {
    return res.status(400).json({ message: "You already have an active check-in" });
  }

  const attendance = await prisma.attendance.create({
    data: {
      userId: user.id,
      nameSnapshot: user.name,
      roleSnapshot: user.role,
      subRoleSnapshot: user.subRole,
    },
  });

  return res.json({
    message: "Checked in successfully",
    attendance,
    currentDateTimeIst: formatIstDateTime(attendance.checkInTime),
  });
});

router.post("/check-out", requireAuth, async (req: AuthRequest, res) => {
  const activeAttendance = await prisma.attendance.findFirst({
    where: {
      userId: req.user!.sub,
      status: AttendanceStatus.ACTIVE,
    },
    include: { user: true },
    orderBy: { checkInTime: "desc" },
  });

  if (!activeAttendance) {
    return res.status(404).json({ message: "No active check-in found" });
  }

  const checkOutTime = getNow();
  const durationMinutes = Math.max(
    1,
    Math.round((checkOutTime.getTime() - activeAttendance.checkInTime.getTime()) / 60000)
  );

  const attendance = await prisma.attendance.update({
    where: { id: activeAttendance.id },
    data: {
      checkOutTime,
      durationMinutes,
      status: AttendanceStatus.COMPLETED,
    },
  });

  void syncAttendanceRecord(attendance.id);

  return res.json({
    message: "Checked out successfully",
    attendance,
    currentDateTimeIst: formatIstDateTime(checkOutTime),
  });
});

router.get("/history", requireAuth, async (req: AuthRequest, res) => {
  const records = await prisma.attendance.findMany({
    where: { userId: req.user!.sub },
    orderBy: { checkInTime: "desc" },
    take: 20,
  });

  return res.json({ records });
});

export default router;
