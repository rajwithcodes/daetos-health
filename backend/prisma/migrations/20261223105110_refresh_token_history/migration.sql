-- CreateTable
CREATE TABLE "refresh_token_history" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "consumedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_token_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "refresh_token_history_tokenHash_key" ON "refresh_token_history"("tokenHash");

-- CreateIndex
CREATE INDEX "refresh_token_history_sessionId_idx" ON "refresh_token_history"("sessionId");

-- CreateIndex
CREATE INDEX "refresh_token_history_consumedAt_idx" ON "refresh_token_history"("consumedAt");

-- AddForeignKey
ALTER TABLE "refresh_token_history" ADD CONSTRAINT "refresh_token_history_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
