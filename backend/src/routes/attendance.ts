import express from "express";
import { requireAuth, AuthRequest } from "../middleware/auth";
import prisma from "../utils/prisma";
import { appendToSheet } from "../utils/googleSheets";
import { format } from "date-fns-tz";

const router = express.Router();

// Helper for IST timezone
const formatToIST = (date: Date) => {
  return format(date, "yyyy-MM-dd HH:mm:ss", { timeZone: "Asia/Kolkata" });
};

router.post("/check-in", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user.id;

    // Check if there is an active session
    const activeSession = await prisma.session.findFirst({
      where: { userId, status: "active" }
    });

    if (activeSession) {
      return res.status(400).json({ message: "You already have an active session" });
    }

    const session = await prisma.session.create({
      data: {
        userId,
        status: "active"
      }
    });

    res.json({ message: "Checked in successfully", session });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: "Server Error during Check-In" });
  }
});

router.post("/check-out", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user.id;

    const activeSession = await prisma.session.findFirst({
      where: { userId, status: "active" },
      include: { user: true }
    });

    if (!activeSession) {
      return res.status(404).json({ message: "No active session found" });
    }

    const checkOutTime = new Date();
    const durationMs = checkOutTime.getTime() - activeSession.checkInTime.getTime();
    const durationMinutes = Math.floor(durationMs / 60000);

    const session = await prisma.session.update({
      where: { id: activeSession.id },
      data: {
        checkOutTime,
        durationMinutes,
        status: "completed"
      }
    });

    // Run Google Sheets append in background
    setTimeout(async () => {
      try {
        const row = [
          activeSession.user.name,
          activeSession.user.role,
          activeSession.user.subRole || "N/A",
          formatToIST(activeSession.checkInTime),
          formatToIST(checkOutTime),
          String(durationMinutes),
          formatToIST(new Date()).split(' ')[0]
        ];
        await appendToSheet(row);
        await prisma.session.update({
          where: { id: session.id },
          data: { syncedToSheets: true }
        });
      } catch (sheetErr) {
        console.error("Sheet sync failed but check-out succeeded.", sheetErr);
      }
    }, 0);

    res.json({ message: "Checked out successfully", session });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: "Server Error during Check-Out" });
  }
});

router.get("/status", requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user.id;
    const activeSession = await prisma.session.findFirst({
      where: { userId, status: "active" }
    });
    res.json({ active: !!activeSession, session: activeSession });
  } catch (err: any) {
    res.status(500).json({ message: "Server Error" });
  }
});

export default router;
