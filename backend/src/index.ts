import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import attendanceRoutes from "./routes/attendance";
import adminRoutes from "./routes/admin";
import prisma from "./utils/prisma";
import { AttendanceStatus } from "@prisma/client";
import { ensureBootstrapAdmin } from "./utils/bootstrap";
import { syncAttendanceRecord, syncPendingAttendance } from "./utils/attendanceSync";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", message: "IEEE Attendance Log Portal API running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/admin", adminRoutes);

const autoCloseStaleAttendance = async () => {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const staleRecords = await prisma.attendance.findMany({
    where: {
      status: AttendanceStatus.ACTIVE,
      checkInTime: { lte: cutoff },
    },
  });

  for (const record of staleRecords) {
    const checkOutTime = new Date(record.checkInTime.getTime() + 24 * 60 * 60 * 1000);
    const durationMinutes = 24 * 60;

    const updated = await prisma.attendance.update({
      where: { id: record.id },
      data: {
        checkOutTime,
        durationMinutes,
        autoClosedAt: new Date(),
        status: AttendanceStatus.AUTO_CLOSED,
      },
    });

    await syncAttendanceRecord(updated.id);
  }
};

const start = async () => {
  await ensureBootstrapAdmin();

  setInterval(() => {
    void autoCloseStaleAttendance();
    void syncPendingAttendance();
  }, 5 * 60 * 1000);

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
