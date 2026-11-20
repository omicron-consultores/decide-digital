-- CreateEnum
CREATE TYPE "permission_condition" AS ENUM ('NONE', 'IS_RESPONSIBLE', 'IS_PROPOSER', 'IS_VALIDATOR');

-- AlterTable
ALTER TABLE "role_permissions" ADD COLUMN     "condition" "permission_condition" NOT NULL DEFAULT 'NONE';
