import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAuthSessions1796311077346 implements MigrationInterface {
    name = 'CreateAuthSessions1796311077346'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "auth_sessions" ADD "access_token_jti" character varying(64)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "auth_sessions" DROP COLUMN "access_token_jti"`);
    }

}
