"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
const PORT = process.env.PORT || 5000;
app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "IEEE Log Portal API running" });
});
const auth_1 = __importDefault(require("./routes/auth"));
const attendance_1 = __importDefault(require("./routes/attendance"));
app.use("/api/auth", auth_1.default);
app.use("/api/attendance", attendance_1.default);
// app.use("/api/admin", adminRoutes);
// app.use("/api/admin", adminRoutes);
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
