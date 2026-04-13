import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserSessionDocument = HydratedDocument<UserSession>;

@Schema({
  timestamps: true,
  collection: 'user_sessions',
})
export class UserSession {
  @Prop({ required: true, unique: true, index: true })
  userId: string;

  @Prop({ required: true })
  refreshTokenHash: string;

  @Prop({ type: String, default: null })
  userAgent?: string | null;

  @Prop({ type: String, default: null })
  ipAddress?: string | null;

  @Prop({ type: Date, default: null })
  lastUsedAt?: Date | null;
}

export const UserSessionSchema = SchemaFactory.createForClass(UserSession);
