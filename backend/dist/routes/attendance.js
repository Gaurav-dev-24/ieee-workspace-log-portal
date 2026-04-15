"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const prisma_1 = __importDefault(require("../utils/prisma"));
const googleSheets_1 = require("../utils/googleSheets");
const date_fns_tz_1 = require("date-fns-tz");
const router = express_1.default.Router();
// Helper for IST timezone
const formatToIST = (date) => {
    return (0, date_fns_tz_1.format)(date, "yyyy-MM-dd HH:mm:ss", { timeZone: "Asia/Kolkata" });
};
router.post("/check-in", auth_1.requireAuth, async (req, res) => {
    try {
        const userId = req.user.id;
        // Check if there is an active session
        const activeSession = await prisma_1.default.session.findFirst({
            where: { userId, status: "active" }
        });
        if (activeSession) {
            return res.status(400).json({ message: "You already have an active session" });
        }
        const session = await prisma_1.default.session.create({
            data: {
                userId,
                status: "active"
            }
        });
        res.json({ message: "Checked in successfully", session });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error during Check-In" });
    }
});
router.post("/check-out", auth_1.requireAuth, async (req, res) => {
    try {
        const userId = req.user.id;
        const activeSession = await prisma_1.default.session.findFirst({
            where: { userId, status: "active" },
            include: { user: true }
        });
        if (!activeSession) {
            return res.status(404).json({ message: "No active session found" });
        }
        const checkOutTime = new Date();
        const durationMs = checkOutTime.getTime() - activeSession.checkInTime.getTime();
        const durationMinutes = Math.floor(durationMs / 60000);
        const session = await prisma_1.default.session.update({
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
                await (0, googleSheets_1.appendToSheet)(row);
                await prisma_1.default.session.update({
                    where: { id: session.id },
                    data: { syncedToSheets: true }
                });
            }
            catch (sheetErr) {
                console.error("Sheet sync failed but check-out succeeded.", sheetErr);
            }
        }, 0);
        res.json({ message: "Checked out successfully", session });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error during Check-Out" });
    }
});
router.get("/status", auth_1.requireAuth, async (req, res) => {
    try {
        const userId = req.user.id;
        const activeSession = await prisma_1.default.session.findFirst({
            where: { userId, status: "active" }
        });
        res.json({ active: !!activeSession, session: activeSession });
    }
    catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
});
exports.default = router;
