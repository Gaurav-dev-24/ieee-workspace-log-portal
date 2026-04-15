import { Request, Response, NextFunction } from "express";
import prisma from "../utils/prisma";
import { verifyJwt, TokenPayload } from "../utils/auth";

export interface AuthRequest extends Request {
  user?: TokenPayload;
}

const unauthorized = (res: Response, message = "Unauthorized") =>
  res.status(401).json({ message });

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return unauthorized(res, "No token provided");
  }

  try {
    const decoded = verifyJwt(token);
    const session = await prisma.session.findUnique({
      where: { jwtId: decoded.sid },
    });

    if (
      !session ||
      session.revokedAt ||
      session.userId !== decoded.sub ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      return unauthorized(res, "Session expired");
    }

    await prisma.session.update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    });

    req.user = decoded;
    next();
  } catch (error) {
    return unauthorized(res, "Token is not valid");
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  await requireAuth(req, res, async () => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    next();
  });
};
