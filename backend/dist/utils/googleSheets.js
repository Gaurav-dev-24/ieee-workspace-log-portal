"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.appendToSheet = void 0;
const googleapis_1 = require("googleapis");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];
const auth = new googleapis_1.google.auth.GoogleAuth({
    credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: SCOPES,
});
const appendToSheet = async (data) => {
    if (!process.env.GOOGLE_SHEET_ID || !process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) {
        console.log("No Google Sheets env variables found. Skipping sheets sync.");
        return;
    }
    try {
        const sheets = googleapis_1.google.sheets({ version: "v4", auth });
        await sheets.spreadsheets.values.append({
            spreadsheetId: process.env.GOOGLE_SHEET_ID,
            range: "Sheet1!A:G", // Assuming columns A to G
            valueInputOption: "USER_ENTERED",
            requestBody: {
                values: [data],
            },
        });
        console.log("Successfully pushed to Google Sheets");
    }
    catch (error) {
        console.error("Failed to append to Google Sheets:", error);
        throw error;
    }
};
exports.appendToSheet = appendToSheet;
