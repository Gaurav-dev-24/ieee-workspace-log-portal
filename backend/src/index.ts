import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "IEEE Log Portal API running" });
});

import authRoutes from "./routes/auth";
import attendanceRoutes from "./routes/attendance";

app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);
// app.use("/api/admin", adminRoutes);
// app.use("/api/admin", adminRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
