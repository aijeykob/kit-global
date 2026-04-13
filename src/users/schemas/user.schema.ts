import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({
  timestamps: true,
  collection: 'users',
})
export class User {
  _id: Types.ObjectId;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  /**
   * Security version for password-bound tokens (for example reset-password links).
   *
   * Why this exists:
   * - helps invalidate previously issued reset tokens after a successful password change
   * - protects against reset-token replay attacks (token theft + delayed reuse)
   *
   * Flow:
   * - reset token is issued with current passwordVersion in JWT payload
   * - confirm endpoint compares token version with current DB value
   * - on success the version is incremented, making old tokens unusable
   */
  @Prop({ required: true, default: 1 })
  passwordVersion: number;

  @Prop({ required: true, default: 'user' })
  role: string;

  @Prop({ required: true, default: false })
  emailVerified: boolean;

  @Prop()
  emailVerifiedAt?: Date;

  @Prop({ required: true, default: false })
  isDeleted: boolean;

  @Prop()
  deletedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ isDeleted: 1, emailVerified: 1 });
