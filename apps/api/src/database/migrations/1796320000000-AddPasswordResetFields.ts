import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPasswordResetFields1796320000000
  implements MigrationInterface
{
  name = 'AddPasswordResetFields1796320000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN IF NOT EXISTS "password_reset_otp" varchar(255),
        ADD COLUMN IF NOT EXISTS "password_reset_otp_expires_at" timestamptz,
        ADD COLUMN IF NOT EXISTS "password_reset_otp_attempts" smallint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS "last_password_reset_sent_at" timestamptz
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
        DROP COLUMN IF EXISTS "last_password_reset_sent_at",
        DROP COLUMN IF EXISTS "password_reset_otp_attempts",
        DROP COLUMN IF EXISTS "password_reset_otp_expires_at",
        DROP COLUMN IF EXISTS "password_reset_otp"
    `);
  }
}
