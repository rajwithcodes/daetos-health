/*
  Warnings:

  - A unique constraint covering the columns `[userId,roleId,hospitalId]` on the table `user_roles` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "user_roles_userId_roleId_key";

-- AlterTable
ALTER TABLE "user_roles" ADD COLUMN     "hospitalId" UUID;

-- CreateIndex
CREATE INDEX "user_roles_hospitalId_idx" ON "user_roles"("hospitalId");

-- CreateIndex
CREATE UNIQUE INDEX "user_roles_userId_roleId_hospitalId_key" ON "user_roles"("userId", "roleId", "hospitalId");

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "hospitals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
