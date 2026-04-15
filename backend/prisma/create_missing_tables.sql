-- Create Attendance table
CREATE TABLE IF NOT EXISTS "Attendance" (
  "id"              TEXT              NOT NULL,
  "userId"          TEXT              NOT NULL,
  "nameSnapshot"    TEXT              NOT NULL,
  "roleSnapshot"    "Role"            NOT NULL,
  "subRoleSnapshot" TEXT,
  "checkInTime"     TIMESTAMP(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checkOutTime"    TIMESTAMP(3),
  "durationMinutes" INTEGER,
  "status"          "AttendanceStatus" NOT NULL DEFAULT 'ACTIVE',
  "syncedToSheets"  BOOLEAN           NOT NULL DEFAULT false,
  "syncAttempts"    INTEGER           NOT NULL DEFAULT 0,
  "lastSyncError"   TEXT,
  "syncedAt"        TIMESTAMP(3),
  "autoClosedAt"    TIMESTAMP(3),
  "createdAt"       TIMESTAMP(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3)      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Attendance"
  DROP CONSTRAINT IF EXISTS "Attendance_userId_fkey";
ALTER TABLE "Attendance"
  ADD CONSTRAINT "Attendance_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "Attendance_userId_status_idx"          ON "Attendance"("userId", "status");
CREATE INDEX IF NOT EXISTS "Attendance_checkInTime_idx"             ON "Attendance"("checkInTime");
CREATE INDEX IF NOT EXISTS "Attendance_syncedToSheets_status_idx"   ON "Attendance"("syncedToSheets", "status");

-- Create PasswordReset table
CREATE TABLE IF NOT EXISTS "PasswordReset" (
  "id"        TEXT         NOT NULL,
  "userId"    TEXT         NOT NULL,
  "otpHash"   TEXT         NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt"    TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "PasswordReset"
  DROP CONSTRAINT IF EXISTS "PasswordReset_userId_fkey";
ALTER TABLE "PasswordReset"
  ADD CONSTRAINT "PasswordReset_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "PasswordReset_userId_expiresAt_idx" ON "PasswordReset"("userId", "expiresAt");
