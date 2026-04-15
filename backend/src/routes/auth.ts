import express from "express";
import prisma from "../utils/prisma";
import {
  createSessionToken,
  generateOtp,
  hashOtp,
  hashPassword,
  revokeAllUserSessions,
  verifyPassword,
} from "../utils/auth";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { sendOtpEmail } from "../utils/mailer";

const router = express.Router();

const normalizeEmail = (email?: string) => email?.trim().toLowerCase();

const requiresPassword = (role: string, subRole?: string) =>
  role === "VISITOR"
    ? false
    : subRole !== "IEEE Student" && subRole !== "IEEE Faculty Advisor";

const validateRegistration = (payload: any) => {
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
      const existingEmail = await prisma.user.findUnique({
        where: { email: payload.email },
      });
      if (existingEmail) {
        return res.status(400).json({ message: "Email already registered" });
      }
    }

    if (payload.membershipId) {
      const existingMembership = await prisma.user.findUnique({
        where: { membershipId: payload.membershipId },
      });
      if (existingMembership) {
        return res.status(400).json({ message: "Membership ID already registered" });
      }
    }

    const user = await prisma.user.create({
      data: {
        role: payload.role,
        subRole: payload.role === "VISITOR" ? null : payload.subRole,
        name: payload.name,
        email: payload.email || null,
        membershipId: payload.membershipId || null,
        passwordHash: payload.password ? await hashPassword(payload.password) : null,
        enrollmentNo: payload.enrollmentNo || null,
        contactNo: payload.contactNo || null,
        college: payload.college || null,
        branch: payload.branch || null,
        semester: payload.semester || null,
        division: payload.division || null,
        designation: payload.designation || null,
      },
    });

    const { token, expiresAt } = await createSessionToken(user);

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
  } catch (error: any) {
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
      ? await prisma.user.findUnique({ where: { email } })
      : membershipId
        ? await prisma.user.findUnique({ where: { membershipId } })
        : null;

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.passwordHash) {
      if (!password) {
        return res.status(400).json({ message: "Password is required" });
      }

      const isValid = await verifyPassword(password, user.passwordHash);
      if (!isValid) {
        return res.status(400).json({ message: "Invalid credentials" });
      }
    } else if (password) {
      return res.status(400).json({ message: "This account does not use a password" });
    }

    const { token, expiresAt } = await createSessionToken(user);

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
  } catch (error: any) {
    console.error(error);
    return res.status(500).json({ message: error.message || "Login failed" });
  }
});

router.post("/logout", requireAuth, async (req: AuthRequest, res) => {
  await prisma.session.updateMany({
    where: { jwtId: req.user?.sid, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  return res.json({ message: "Logged out" });
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.sub },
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

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.passwordHash) {
    return res.json({ message: "If the account exists, an OTP has been sent." });
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.passwordReset.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      otpHash: hashOtp(otp),
      expiresAt,
    },
  });

  await sendOtpEmail(email, otp);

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

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    return res.status(400).json({ message: "Invalid reset request" });
  }

  const reset = await prisma.passwordReset.findFirst({
    where: {
      userId: user.id,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!reset || reset.otpHash !== hashOtp(otp)) {
    return res.status(400).json({ message: "Invalid or expired OTP" });
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(password) },
    }),
    prisma.passwordReset.update({
      where: { id: reset.id },
      data: { usedAt: new Date() },
    }),
  ]);

  await revokeAllUserSessions(user.id);

  return res.json({ message: "Password reset successful" });
});

export default router;
