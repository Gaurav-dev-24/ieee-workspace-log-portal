"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const prisma_1 = __importDefault(require("../utils/prisma"));
const auth_1 = require("../utils/auth");
const auth_2 = require("../middleware/auth");
const mailer_1 = require("../utils/mailer");
const router = express_1.default.Router();
const normalizeEmail = (email) => email?.trim().toLowerCase();
const requiresPassword = (role, subRole) => role === "VISITOR"
    ? false
    : subRole !== "IEEE Student" && subRole !== "IEEE Faculty Advisor";
const validateRegistration = (payload) => {
    const { role, subRole, name, email, membershipId, password, confirmPassword } = payload;
    const passwordNeeded = requiresPassword(role, subRole);
    if (!["STUDENT", "FACULTY", "VISITOR"].includes(role)) {
        return "Invalid role";
    }
    if (!name?.trim()) {
        return "Name is required";
    }
    if (role === "STUDENT" && !["IEEE Student", "Non-IEEE Student"].includes(subRole)) {
        return "Invalid student sub-role";
    }
    if (role === "FACULTY" && !["IEEE Faculty Advisor", "SOU Professor"].includes(subRole)) {
        return "Invalid faculty sub-role";
    }
    if (role === "VISITOR" && subRole) {
        return "Visitors cannot have a sub-role";
    }
    if (passwordNeeded) {
        if (!email?.trim()) {
            return "Email is required";
        }
        if (!password) {
            return "Password is required";
        }
        if (password !== confirmPassword) {
            return "Passwords do not match";
        }
    }
    if (!passwordNeeded && !membershipId?.trim() && role !== "VISITOR") {
        return "Membership ID is required";
    }
    if (role === "VISITOR") {
        if (!email?.trim() || !payload.contactNo?.trim() || !payload.designation?.trim()) {
            return "Visitor registration requires name, email, contact number, and designation";
        }
    }
    if (subRole === "Non-IEEE Student") {
        const requiredFields = [
            "enrollmentNo",
            "email",
            "contactNo",
            "college",
            "branch",
            "semester",
            "division",
        ];
        const missing = requiredFields.find((field) => !payload[field]?.trim());
        if (missing) {
            return `${missing} is required`;
        }
    }
    if (subRole === "SOU Professor") {
        const requiredFields = ["email", "contactNo", "branch"];
        const missing = requiredFields.find((field) => !payload[field]?.trim());
        if (missing) {
            return `${missing} is required`;
        }
    }
    return null;
};
router.post("/register", async (req, res) => {
    try {
        const payload = {
            ...req.body,
            email: normalizeEmail(req.body.email),
            membershipId: req.body.membershipId?.trim(),
            name: req.body.name?.trim(),
        };
        const validationError = validateRegistration(payload);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }
        if (payload.email) {
            const existingEmail = await prisma_1.default.user.findUnique({
                where: { email: payload.email },
            });
            if (existingEmail) {
                return res.status(400).json({ message: "Email already registered" });
            }
        }
        if (payload.membershipId) {
            const existingMembership = await prisma_1.default.user.findUnique({
                where: { membershipId: payload.membershipId },
            });
            if (existingMembership) {
                return res.status(400).json({ message: "Membership ID already registered" });
            }
        }
        const user = await prisma_1.default.user.create({
            data: {
                role: payload.role,
                subRole: payload.role === "VISITOR" ? null : payload.subRole,
                name: payload.name,
                email: payload.email || null,
                membershipId: payload.membershipId || null,
                passwordHash: payload.password ? await (0, auth_1.hashPassword)(payload.password) : null,
                enrollmentNo: payload.enrollmentNo || null,
                contactNo: payload.contactNo || null,
                college: payload.college || null,
                branch: payload.branch || null,
                semester: payload.semester || null,
                division: payload.division || null,
                designation: payload.designation || null,
            },
        });
        const { token, expiresAt } = await (0, auth_1.createSessionToken)(user);
        return res.status(201).json({
            message: "Registration successful",
            token,
            expiresAt,
            user: {
                id: user.id,
                name: user.name,
                role: user.role,
                subRole: user.subRole,
                isAdmin: user.isAdmin,
            },
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message || "Registration failed" });
    }
});
router.post("/login", async (req, res) => {
    try {
        const email = normalizeEmail(req.body.email);
        const membershipId = req.body.membershipId?.trim();
        const password = req.body.password;
        const user = email
            ? await prisma_1.default.user.findUnique({ where: { email } })
            : membershipId
                ? await prisma_1.default.user.findUnique({ where: { membershipId } })
                : null;
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        if (user.passwordHash) {
            if (!password) {
                return res.status(400).json({ message: "Password is required" });
            }
            const isValid = await (0, auth_1.verifyPassword)(password, user.passwordHash);
            if (!isValid) {
                return res.status(400).json({ message: "Invalid credentials" });
            }
        }
        else if (password) {
            return res.status(400).json({ message: "This account does not use a password" });
        }
        const { token, expiresAt } = await (0, auth_1.createSessionToken)(user);
        return res.json({
            token,
            expiresAt,
            user: {
                id: user.id,
                name: user.name,
                role: user.role,
                subRole: user.subRole,
                isAdmin: user.isAdmin,
            },
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message || "Login failed" });
    }
});
router.post("/logout", auth_2.requireAuth, async (req, res) => {
    await prisma_1.default.session.updateMany({
        where: { jwtId: req.user?.sid, revokedAt: null },
        data: { revokedAt: new Date() },
    });
    return res.json({ message: "Logged out" });
});
router.get("/me", auth_2.requireAuth, async (req, res) => {
    const user = await prisma_1.default.user.findUnique({
        where: { id: req.user.sub },
        select: {
            id: true,
            name: true,
            role: true,
            subRole: true,
            email: true,
            membershipId: true,
            isAdmin: true,
        },
    });
    return res.json({ user });
});
router.post("/forgot-password", async (req, res) => {
    const email = normalizeEmail(req.body.email);
    if (!email) {
        return res.status(400).json({ message: "Email is required" });
    }
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
        return res.json({ message: "If the account exists, an OTP has been sent." });
    }
    const otp = (0, auth_1.generateOtp)();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await prisma_1.default.passwordReset.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
    });
    await prisma_1.default.passwordReset.create({
        data: {
            userId: user.id,
            otpHash: (0, auth_1.hashOtp)(otp),
            expiresAt,
        },
    });
    await (0, mailer_1.sendOtpEmail)(email, otp);
    return res.json({ message: "If the account exists, an OTP has been sent." });
});
router.post("/reset-password", async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const otp = req.body.otp?.trim();
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;
    if (!email || !otp || !password || !confirmPassword) {
        return res.status(400).json({ message: "Email, OTP, and new password are required" });
    }
    if (password !== confirmPassword) {
        return res.status(400).json({ message: "Passwords do not match" });
    }
    const user = await prisma_1.default.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
        return res.status(400).json({ message: "Invalid reset request" });
    }
    const reset = await prisma_1.default.passwordReset.findFirst({
        where: {
            userId: user.id,
            usedAt: null,
            expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
    });
    if (!reset || reset.otpHash !== (0, auth_1.hashOtp)(otp)) {
        return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    await prisma_1.default.$transaction([
        prisma_1.default.user.update({
            where: { id: user.id },
            data: { passwordHash: await (0, auth_1.hashPassword)(password) },
        }),
        prisma_1.default.passwordReset.update({
            where: { id: reset.id },
            data: { usedAt: new Date() },
        }),
    ]);
    await (0, auth_1.revokeAllUserSessions)(user.id);
    return res.json({ message: "Password reset successful" });
});
exports.default = router;
