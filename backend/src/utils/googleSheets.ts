import { google } from "googleapis";
import dotenv from "dotenv";
import { Attendance, User } from "@prisma/client";
import { formatDurationLabel, formatIstDateTime } from "./time";

dotenv.config();

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

const hasSheetsConfig = () =>
  Boolean(
    process.env.GOOGLE_SHEET_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY
  );

const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  },
  scopes: SCOPES,
});

export const appendAttendanceToSheet = async (
  attendance: Attendance,
  user: User
) => {
  if (!hasSheetsConfig()) {
    throw new Error("Google Sheets environment variables are not configured");
  }

  if (!attendance.checkOutTime || attendance.durationMinutes === null) {
    throw new Error("Attendance record is incomplete");
  }

  const sheets = google.sheets({ version: "v4", auth });
  const row = [
    formatIstDateTime(attendance.checkInTime),
    user.name,
    user.role,
    user.subRole || "",
    formatIstDateTime(attendance.checkOutTime),
    formatDurationLabel(attendance.durationMinutes),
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
