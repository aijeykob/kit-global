import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import { Db } from 'mongodb';
import { MigrationLog, MigrationLogDocument } from './schemas/migration.schema';
import { MigrationDefinition } from './interfaces/migration.interface';
import { initMigration } from './migrations/20260410000000-init';

@Injectable()
export class MigrationsService implements OnModuleInit {
  private readonly logger = new Logger(MigrationsService.name);

  private readonly migrations: MigrationDefinition[] = [initMigration];

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(MigrationLog.name)
    private readonly migrationLogModel: Model<MigrationLogDocument>,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    const shouldRun = this.configService.get<boolean>('app.runMigrations');
    if (!shouldRun) {
      this.logger.log('Migration runner disabled by RUN_MIGRATIONS=false');
      return;
    }

    await this.runMigrations();
  }

  /**
   * Executes pending migrations in deterministic order.
   *
   * Behavior:
   * - checks migration log collection
   * - applies only missing migrations
   * - writes execution record after successful migration
   */
  async runMigrations(): Promise<void> {
    if (!this.connection.db) {
      throw new Error('Database connection is not initialized');
    }
    const db: Db = this.connection.db;

    for (const migration of this.migrations) {
      const alreadyApplied = await this.migrationLogModel
        .findOne({ name: migration.name })
        .lean()
        .exec();

      if (alreadyApplied) {
        this.logger.log(`Migration skipped: ${migration.name}`);
        continue;
      }

      this.logger.log(`Migration start: ${migration.name}`);
      await migration.up(db);
      await this.migrationLogModel.create({
        name: migration.name,
        executedAt: new Date(),
      });
      this.logger.log(`Migration done: ${migration.name}`);
    }
  }
}
