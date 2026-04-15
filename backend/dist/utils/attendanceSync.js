"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncPendingAttendance = exports.syncAttendanceRecord = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const googleSheets_1 = require("./googleSheets");
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const syncAttendanceRecord = async (attendanceId) => {
    const attendance = await prisma_1.default.attendance.findUnique({
        where: { id: attendanceId },
        include: { user: true },
    });
    if (!attendance || !attendance.checkOutTime || attendance.durationMinutes === null) {
        return;
    }
    let lastError = "Unknown sync error";
    for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
            await (0, googleSheets_1.appendAttendanceToSheet)(attendance, attendance.user);
            await prisma_1.default.attendance.update({
                where: { id: attendanceId },
                data: {
                    syncedToSheets: true,
                    syncedAt: new Date(),
                    syncAttempts: attempt,
                    lastSyncError: null,
                },
            });
            return;
        }
        catch (error) {
            lastError = error?.message || lastError;
            await prisma_1.default.attendance.update({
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
exports.syncAttendanceRecord = syncAttendanceRecord;
const syncPendingAttendance = async () => {
    const records = await prisma_1.default.attendance.findMany({
        where: {
            syncedToSheets: false,
            checkOutTime: { not: null },
        },
        take: 25,
        orderBy: { checkInTime: "asc" },
    });
    for (const record of records) {
        await (0, exports.syncAttendanceRecord)(record.id);
    }
};
exports.syncPendingAttendance = syncPendingAttendance;
