"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyJwt = exports.createSessionToken = exports.revokeAllUserSessions = exports.generateOtp = exports.hashOtp = exports.verifyPassword = exports.hashPassword = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = __importDefault(require("./prisma"));
const JWT_SECRET = process.env.JWT_SECRET || "default_secret";
const SESSION_DURATION_MS = 60 * 60 * 1000;
const hashPassword = async (password) => bcrypt_1.default.hash(password, 10);
exports.hashPassword = hashPassword;
const verifyPassword = async (password, passwordHash) => bcrypt_1.default.compare(password, passwordHash);
exports.verifyPassword = verifyPassword;
const hashOtp = (otp) => crypto_1.default.createHash("sha256").update(otp).digest("hex");
exports.hashOtp = hashOtp;
const generateOtp = () => `${crypto_1.default.randomInt(100000, 999999)}`;
exports.generateOtp = generateOtp;
const revokeAllUserSessions = async (userId) => {
    await prisma_1.default.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
    });
};
exports.revokeAllUserSessions = revokeAllUserSessions;
const createSessionToken = async (user) => {
    const sessionId = crypto_1.default.randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    await prisma_1.default.session.create({
        data: {
            userId: user.id,
            jwtId: sessionId,
            expiresAt,
        },
    });
    const payload = {
        sub: user.id,
        sid: sessionId,
        role: user.role,
        subRole: user.subRole,
        isAdmin: user.isAdmin,
        name: user.name,
    };
    const token = jsonwebtoken_1.default.sign(payload, JWT_SECRET, { expiresIn: "1h" });
    return { token, expiresAt };
};
exports.createSessionToken = createSessionToken;
const verifyJwt = (token) => jsonwebtoken_1.default.verify(token, JWT_SECRET);
exports.verifyJwt = verifyJwt;
