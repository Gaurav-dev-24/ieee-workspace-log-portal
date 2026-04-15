"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const prisma_1 = __importDefault(require("../utils/prisma"));
const auth_1 = require("../middleware/auth");
const client_1 = require("@prisma/client");
const time_1 = require("../utils/time");
const attendanceSync_1 = require("../utils/attendanceSync");
const router = express_1.default.Router();
router.get("/attendance", auth_1.requireAdmin, async (req, res) => {
    const { date, role, subRole } = req.query;
    const normalizedRole = typeof role === "string" ? role : undefined;
    const normalizedSubRole = typeof subRole === "string" ? subRole : undefined;
    const where = {};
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
    const records = await prisma_1.default.attendance.findMany({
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
router.get("/active-users", auth_1.requireAdmin, async (req, res) => {
    const activeUsers = await prisma_1.default.attendance.findMany({
        where: { status: client_1.AttendanceStatus.ACTIVE },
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
router.post("/force-checkout/:attendanceId", auth_1.requireAdmin, async (req, res) => {
    const attendanceId = String(req.params.attendanceId);
    const attendance = await prisma_1.default.attendance.findUnique({
        where: { id: attendanceId },
    });
    if (!attendance || attendance.status !== client_1.AttendanceStatus.ACTIVE) {
        return res.status(404).json({ message: "Active attendance record not found" });
    }
    const checkOutTime = new Date();
    const durationMinutes = Math.max(1, Math.round((checkOutTime.getTime() - attendance.checkInTime.getTime()) / 60000));
    const updated = await prisma_1.default.attendance.update({
        where: { id: attendance.id },
        data: {
            checkOutTime,
            durationMinutes,
            status: client_1.AttendanceStatus.COMPLETED,
        },
    });
    void (0, attendanceSync_1.syncAttendanceRecord)(updated.id);
    return res.json({ message: "User force checked out", attendance: updated });
});
router.get("/export.csv", auth_1.requireAdmin, async (req, res) => {
    const records = await prisma_1.default.attendance.findMany({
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
        (0, time_1.formatIstDateTime)(record.checkInTime),
        record.nameSnapshot,
        record.roleSnapshot,
        record.subRoleSnapshot || "",
        record.checkOutTime ? (0, time_1.formatIstDateTime)(record.checkOutTime) : "",
        record.durationMinutes === null ? "" : (0, time_1.formatDurationLabel)(record.durationMinutes),
        record.status,
    ]);
    const csv = [header, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=attendance.csv");
    return res.send(csv);
});
exports.default = router;
