import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import prisma from "./prisma";
import { User } from "@prisma/client";

const JWT_SECRET = process.env.JWT_SECRET || "default_secret";
const SESSION_DURATION_MS = 60 * 60 * 1000;

export interface TokenPayload {
  sub: string;
  sid: string;
  role: string;
  subRole?: string | null;
  isAdmin: boolean;
  name: string;
}

export const hashPassword = async (password: string) => bcrypt.hash(password, 10);

export const verifyPassword = async (password: string, passwordHash: string) =>
  bcrypt.compare(password, passwordHash);

export const hashOtp = (otp: string) =>
  crypto.createHash("sha256").update(otp).digest("hex");

export const generateOtp = () =>
  `${crypto.randomInt(100000, 999999)}`;

export const revokeAllUserSessions = async (userId: string) => {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

export const createSessionToken = async (user: User) => {
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      userId: user.id,
      jwtId: sessionId,
      expiresAt,
    },
  });

  const payload: TokenPayload = {
    sub: user.id,
    sid: sessionId,
    role: user.role,
    subRole: user.subRole,
    isAdmin: user.isAdmin,
    name: user.name,
  };

  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });

  return { token, expiresAt };
};

export const verifyJwt = (token: string) =>
  jwt.verify(token, JWT_SECRET) as TokenPayload;
