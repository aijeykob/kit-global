import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type MigrationLogDocument = HydratedDocument<MigrationLog>;

@Schema({ collection: 'migrations', timestamps: true })
export class MigrationLog {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ required: true, default: Date.now })
  executedAt: Date;
}

export const MigrationLogSchema = SchemaFactory.createForClass(MigrationLog);
