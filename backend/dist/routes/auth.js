"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = __importDefault(require("../utils/prisma"));
const router = express_1.default.Router();
router.post("/register", async (req, res) => {
    try {
        const { role, subRole, name, email, membershipId, password, ...rest } = req.body;
        // Check existing
        if (email) {
            const existingEmail = await prisma_1.default.user.findUnique({ where: { email } });
            if (existingEmail)
                return res.status(400).json({ message: "Email already registered" });
        }
        if (membershipId) {
            const existingId = await prisma_1.default.user.findUnique({ where: { membershipId } });
            if (existingId)
                return res.status(400).json({ message: "Membership ID already registered" });
        }
        let passwordHash = null;
        if (password) {
            const salt = await bcrypt_1.default.genSalt(10);
            passwordHash = await bcrypt_1.default.hash(password, salt);
        }
        const maxEnumValues = {
            STUDENT: 'STUDENT',
            FACULTY: 'FACULTY',
            VISITOR: 'VISITOR'
        };
        const user = await prisma_1.default.user.create({
            data: {
                role: maxEnumValues[role] || "STUDENT",
                subRole,
                name,
                email,
                membershipId,
                passwordHash,
                ...rest
            }
        });
        res.status(201).json({ message: "User registered successfully!", user });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});
router.post("/login", async (req, res) => {
    try {
        const { email, membershipId, password } = req.body;
        let user;
        if (email) {
            user = await prisma_1.default.user.findUnique({ where: { email } });
        }
        else if (membershipId) {
            user = await prisma_1.default.user.findUnique({ where: { membershipId } });
        }
        if (!user)
            return res.status(404).json({ message: "User not found" });
        // Validate password if it's required for this role
        if (user.passwordHash && password) {
            const isMatch = await bcrypt_1.default.compare(password, user.passwordHash);
            if (!isMatch)
                return res.status(400).json({ message: "Invalid credentials" });
        }
        // Sign JWT token
        const token = jsonwebtoken_1.default.sign({ id: user.id, role: user.role, subRole: user.subRole, name: user.name }, process.env.JWT_SECRET || "default_secret", { expiresIn: "1h" });
        res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});
exports.default = router;
