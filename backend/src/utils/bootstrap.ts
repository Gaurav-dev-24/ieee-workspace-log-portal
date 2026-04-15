import prisma from "./prisma";
import { hashPassword } from "./auth";

export const ensureBootstrapAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    if (!existing.isAdmin) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { isAdmin: true },
      });
    }
    return;
  }

  await prisma.user.create({
    data: {
      role: "FACULTY",
      subRole: "SOU Professor",
      name: process.env.ADMIN_NAME || "Portal Admin",
      email,
      passwordHash: await hashPassword(password),
      branch: "Administration",
      isAdmin: true,
    },
  });
};
