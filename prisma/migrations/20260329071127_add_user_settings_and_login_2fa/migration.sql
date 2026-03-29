-- CreateTable
CREATE TABLE "UserSettings" (
    "userId" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "language" TEXT NOT NULL DEFAULT 'en',
    "notificationsPush" BOOLEAN NOT NULL DEFAULT false,
    "notificationsEmail" BOOLEAN NOT NULL DEFAULT false,
    "notificationsTransactions" BOOLEAN NOT NULL DEFAULT false,
    "notificationsPriceAlerts" BOOLEAN NOT NULL DEFAULT false,
    "notificationsMarketing" BOOLEAN NOT NULL DEFAULT false,
    "securityTwoFactor" BOOLEAN NOT NULL DEFAULT false,
    "securitySessionTimeoutMinutes" INTEGER NOT NULL DEFAULT 30,
    "securityHideBalance" BOOLEAN NOT NULL DEFAULT false,
    "privacyAnalytics" BOOLEAN NOT NULL DEFAULT true,
    "privacyCrashReports" BOOLEAN NOT NULL DEFAULT true,
    "displayCompactMode" BOOLEAN NOT NULL DEFAULT false,
    "displayShowTestnetWarning" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "LoginTwoFactorChallenge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "failedAttempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoginTwoFactorChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LoginTwoFactorChallenge_userId_idx" ON "LoginTwoFactorChallenge"("userId");

-- CreateIndex
CREATE INDEX "LoginTwoFactorChallenge_expiresAt_idx" ON "LoginTwoFactorChallenge"("expiresAt");

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoginTwoFactorChallenge" ADD CONSTRAINT "LoginTwoFactorChallenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
