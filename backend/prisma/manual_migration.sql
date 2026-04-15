-- ============================================================
-- Full DB repair: align all tables with the Prisma schema
-- ============================================================

-- 1. Drop the malformed Session table (wrong columns, no data to preserve)
DROP TABLE IF EXISTS "Session" CASCADE;

-- 2. Drop stale enums that were created by db pull
DROP TYPE IF EXISTS "Status" CASCADE;

-- 3. Create AttendanceStatus enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE "AttendanceStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'AUTO_CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Recreate Session table with the correct schema
CREATE TABLE "Session" (
  "id"         TEXT         NOT NULL,
  "userId"     TEXT         NOT NULL,
  "jwtId"      TEXT         NOT NULL,
  "expiresAt"  TIMESTAMP(3) NOT NULL,
  "revokedAt"  TIMESTAMP(3),
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Session_jwtId_key" ON "Session"("jwtId");
CREATE INDEX IF NOT EXISTS "Session_userId_expiresAt_idx" ON "Session"("userId", "expiresAt");

ALTER TABLE "Session"
  ADD CONSTRAINT "Session_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 5. Create Attendance table if it doesn't exist
CREATE TABLE IF NOT EXISTS "Attendance" (
  "id"              TEXT             NOT NULL,
  "userId"          TEXT             NOT NULL,
  "nameSnapshot"    TEXT             NOT NULL,
  "roleSnapshot"    "Role"           NOT NULL,
  "subRoleSnapshot" TEXT,
  "checkInTime"     TIMESTAMP(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checkOutTime"    TIMESTAMP(3),
  "durationMinutes" INTEGER,
  "status"          "AttendanceStatus" NOT NULL DEFAULT 'ACTIVE',
  "syncedToSheets"  BOOLEAN          NOT NULL DEFAULT false,
  "syncAttempts"    INTEGER          NOT NULL DEFAULT 0,
  "lastSyncError"   TEXT,
  "syncedAt"        TIMESTAMP(3),
  "autoClosedAt"    TIMESTAMP(3),
  "createdAt"       TIMESTAMP(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3)     NOT NULL,
  CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Attendance_userId_status_idx"       ON "Attendance"("userId", "status");
CREATE INDEX IF NOT EXISTS "Attendance_checkInTime_idx"         ON "Attendance"("checkInTime");
CREATE INDEX IF NOT EXISTS "Attendance_syncedToSheets_status_idx" ON "Attendance"("syncedToSheets", "status");

ALTER TABLE "Attendance"
  DROP CONSTRAINT IF EXISTS "Attendance_userId_fkey";

ALTER TABLE "Attendance"
  ADD CONSTRAINT "Attendance_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 6. Create PasswordReset table if it doesn't exist
CREATE TABLE IF NOT EXISTS "PasswordReset" (
  "id"        TEXT         NOT NULL,
  "userId"    TEXT         NOT NULL,
  "otpHash"   TEXT         NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt"    TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PasswordReset_userId_expiresAt_idx" ON "PasswordReset"("userId", "expiresAt");

ALTER TABLE "PasswordReset"
  DROP CONSTRAINT IF EXISTS "PasswordReset_userId_fkey";

ALTER TABLE "PasswordReset"
  ADD CONSTRAINT "PasswordReset_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
