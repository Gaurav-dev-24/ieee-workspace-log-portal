"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.appendAttendanceToSheet = void 0;
const googleapis_1 = require("googleapis");
const dotenv_1 = __importDefault(require("dotenv"));
const time_1 = require("./time");
dotenv_1.default.config();
const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];
const hasSheetsConfig = () => Boolean(process.env.GOOGLE_SHEET_ID &&
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
    process.env.GOOGLE_PRIVATE_KEY);
const auth = new googleapis_1.google.auth.GoogleAuth({
    credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: SCOPES,
});
const appendAttendanceToSheet = async (attendance, user) => {
    if (!hasSheetsConfig()) {
        throw new Error("Google Sheets environment variables are not configured");
    }
    if (!attendance.checkOutTime || attendance.durationMinutes === null) {
        throw new Error("Attendance record is incomplete");
    }
    const sheets = googleapis_1.google.sheets({ version: "v4", auth });
    const row = [
        (0, time_1.formatIstDateTime)(attendance.checkInTime),
        user.name,
        user.role,
        user.subRole || "",
        (0, time_1.formatIstDateTime)(attendance.checkOutTime),
        (0, time_1.formatDurationLabel)(attendance.durationMinutes),
    ];
    await sheets.spreadsheets.values.append({
        spreadsheetId: process.env.GOOGLE_SHEET_ID,
        range: "Sheet1!A:F",
        valueInputOption: "USER_ENTERED",
        requestBody: {
            values: [row],
        },
    });
};
exports.appendAttendanceToSheet = appendAttendanceToSheet;
