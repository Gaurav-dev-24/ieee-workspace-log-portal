"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const prisma_1 = __importDefault(require("../utils/prisma"));
const auth_1 = require("../middleware/auth");
const time_1 = require("../utils/time");
const attendanceSync_1 = require("../utils/attendanceSync");
const client_1 = require("@prisma/client");
const router = express_1.default.Router();
const buildAttendanceState = (attendance) => {
    if (!attendance) {
        return "Checked Out";
    }
    return attendance.status === "ACTIVE" ? "Checked In" : "Checked Out";
};
router.get("/status", auth_1.requireAuth, async (req, res) => {
    const activeAttendance = await prisma_1.default.attendance.findFirst({
        where: {
            userId: req.user.sub,
            status: client_1.AttendanceStatus.ACTIVE,
        },
        orderBy: { checkInTime: "desc" },
    });
    return res.json({
        status: buildAttendanceState(activeAttendance),
        activeAttendance,
        currentTimeIst: (0, time_1.formatIstTime)((0, time_1.getNow)()),
        currentDateTimeIst: (0, time_1.formatIstDateTime)((0, time_1.getNow)()),
    });
});
router.post("/check-in", auth_1.requireAuth, async (req, res) => {
    const user = await prisma_1.default.user.findUnique({
        where: { id: req.user.sub },
    });
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    const existingActive = await prisma_1.default.attendance.findFirst({
        where: { userId: user.id, status: client_1.AttendanceStatus.ACTIVE },
    });
    if (existingActive) {
        return res.status(400).json({ message: "You already have an active check-in" });
    }
    const attendance = await prisma_1.default.attendance.create({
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
        currentDateTimeIst: (0, time_1.formatIstDateTime)(attendance.checkInTime),
    });
});
router.post("/check-out", auth_1.requireAuth, async (req, res) => {
    const activeAttendance = await prisma_1.default.attendance.findFirst({
        where: {
            userId: req.user.sub,
            status: client_1.AttendanceStatus.ACTIVE,
        },
        include: { user: true },
        orderBy: { checkInTime: "desc" },
    });
    if (!activeAttendance) {
        return res.status(404).json({ message: "No active check-in found" });
    }
    const checkOutTime = (0, time_1.getNow)();
    const durationMinutes = Math.max(1, Math.round((checkOutTime.getTime() - activeAttendance.checkInTime.getTime()) / 60000));
    const attendance = await prisma_1.default.attendance.update({
        where: { id: activeAttendance.id },
        data: {
            checkOutTime,
            durationMinutes,
            status: client_1.AttendanceStatus.COMPLETED,
        },
    });
    void (0, attendanceSync_1.syncAttendanceRecord)(attendance.id);
    return res.json({
        message: "Checked out successfully",
        attendance,
        currentDateTimeIst: (0, time_1.formatIstDateTime)(checkOutTime),
    });
});
router.get("/history", auth_1.requireAuth, async (req, res) => {
    const records = await prisma_1.default.attendance.findMany({
        where: { userId: req.user.sub },
        orderBy: { checkInTime: "desc" },
        take: 20,
    });
    return res.json({ records });
});
exports.default = router;
