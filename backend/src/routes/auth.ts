import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../utils/prisma";

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { role, subRole, name, email, membershipId, password, ...rest } = req.body;

    // Check existing
    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) return res.status(400).json({ message: "Email already registered" });
    }
    if (membershipId) {
      const existingId = await prisma.user.findUnique({ where: { membershipId } });
      if (existingId) return res.status(400).json({ message: "Membership ID already registered" });
    }

    let passwordHash = null;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(password, salt);
    }

    const maxEnumValues = {
        STUDENT: 'STUDENT',
        FACULTY: 'FACULTY',
        VISITOR: 'VISITOR'
    };

    const user = await prisma.user.create({
      data: {
        role: maxEnumValues[role as keyof typeof maxEnumValues] || "STUDENT",
        subRole,
        name,
        email,
        membershipId,
        passwordHash,
        ...rest
      }
    });

    res.status(201).json({ message: "User registered successfully!", user });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, membershipId, password } = req.body;

    let user;
    if (email) {
      user = await prisma.user.findUnique({ where: { email } });
    } else if (membershipId) {
      user = await prisma.user.findUnique({ where: { membershipId } });
    }

    if (!user) return res.status(404).json({ message: "User not found" });

    // Validate password if it's required for this role
    if (user.passwordHash && password) {
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });
    }

    // Sign JWT token
    const token = jwt.sign(
      { id: user.id, role: user.role, subRole: user.subRole, name: user.name },
      process.env.JWT_SECRET || "default_secret",
      { expiresIn: "1h" }
    );

    res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
