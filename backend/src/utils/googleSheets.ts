import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  },
  scopes: SCOPES,
});

export const appendToSheet = async (data: any[]) => {
  if (!process.env.GOOGLE_SHEET_ID || !process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) {
    console.log("No Google Sheets env variables found. Skipping sheets sync.");
    return;
  }

  try {
    const sheets = google.sheets({ version: "v4", auth });
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: "Sheet1!A:G", // Assuming columns A to G
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [data],
      },
    });
    console.log("Successfully pushed to Google Sheets");
  } catch (error) {
    console.error("Failed to append to Google Sheets:", error);
    throw error;
  }
};
