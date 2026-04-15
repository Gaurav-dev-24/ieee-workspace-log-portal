"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.requireAuth = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
const auth_1 = require("../utils/auth");
const unauthorized = (res, message = "Unauthorized") => res.status(401).json({ message });
const requireAuth = async (req, res, next) => {
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) {
        return unauthorized(res, "No token provided");
    }
    try {
        const decoded = (0, auth_1.verifyJwt)(token);
        const session = await prisma_1.default.session.findUnique({
            where: { jwtId: decoded.sid },
        });
        if (!session ||
            session.revokedAt ||
            session.userId !== decoded.sub ||
            session.expiresAt.getTime() <= Date.now()) {
            return unauthorized(res, "Session expired");
        }
        await prisma_1.default.session.update({
            where: { id: session.id },
            data: { lastSeenAt: new Date() },
        });
        req.user = decoded;
        next();
    }
    catch (error) {
        return unauthorized(res, "Token is not valid");
    }
};
exports.requireAuth = requireAuth;
const requireAdmin = async (req, res, next) => {
    await (0, exports.requireAuth)(req, res, async () => {
        if (!req.user?.isAdmin) {
            return res.status(403).json({ message: "Admin access required" });
        }
        next();
    });
};
exports.requireAdmin = requireAdmin;
