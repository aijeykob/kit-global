import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MigrationsService } from './migrations.service';
import { MigrationLog, MigrationLogSchema } from './schemas/migration.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MigrationLog.name, schema: MigrationLogSchema },
    ]),
  ],
  providers: [MigrationsService],
})
export class MigrationsModule {}
