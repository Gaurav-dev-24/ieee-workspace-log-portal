"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_1 = __importDefault(require("./routes/auth"));
const attendance_1 = __importDefault(require("./routes/attendance"));
const admin_1 = __importDefault(require("./routes/admin"));
const prisma_1 = __importDefault(require("./utils/prisma"));
const client_1 = require("@prisma/client");
const bootstrap_1 = require("./utils/bootstrap");
const attendanceSync_1 = require("./utils/attendanceSync");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", message: "IEEE Attendance Log Portal API running" });
});
app.use("/api/auth", auth_1.default);
app.use("/api/attendance", attendance_1.default);
app.use("/api/admin", admin_1.default);
const autoCloseStaleAttendance = async () => {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const staleRecords = await prisma_1.default.attendance.findMany({
        where: {
            status: client_1.AttendanceStatus.ACTIVE,
            checkInTime: { lte: cutoff },
        },
    });
    for (const record of staleRecords) {
        const checkOutTime = new Date(record.checkInTime.getTime() + 24 * 60 * 60 * 1000);
        const durationMinutes = 24 * 60;
        const updated = await prisma_1.default.attendance.update({
            where: { id: record.id },
            data: {
                checkOutTime,
                durationMinutes,
                autoClosedAt: new Date(),
                status: client_1.AttendanceStatus.AUTO_CLOSED,
            },
        });
        await (0, attendanceSync_1.syncAttendanceRecord)(updated.id);
    }
};
const start = async () => {
    await (0, bootstrap_1.ensureBootstrapAdmin)();
    setInterval(() => {
        void autoCloseStaleAttendance();
        void (0, attendanceSync_1.syncPendingAttendance)();
    }, 5 * 60 * 1000);
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};
start().catch((error) => {
    console.error("Failed to start server", error);
    process.exit(1);
});
