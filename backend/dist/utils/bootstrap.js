"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureBootstrapAdmin = void 0;
const prisma_1 = __importDefault(require("./prisma"));
const auth_1 = require("./auth");
const ensureBootstrapAdmin = async () => {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) {
        return;
    }
    const existing = await prisma_1.default.user.findUnique({ where: { email } });
    if (existing) {
        if (!existing.isAdmin) {
            await prisma_1.default.user.update({
                where: { id: existing.id },
                data: { isAdmin: true },
            });
        }
        return;
    }
    await prisma_1.default.user.create({
        data: {
            role: "FACULTY",
            subRole: "SOU Professor",
            name: process.env.ADMIN_NAME || "Portal Admin",
            email,
            passwordHash: await (0, auth_1.hashPassword)(password),
            branch: "Administration",
            isAdmin: true,
        },
    });
};
exports.ensureBootstrapAdmin = ensureBootstrapAdmin;
