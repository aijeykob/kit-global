import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return this.userModel.findById(id).exec();
  }

  async createUser(payload: {
    email: string;
    passwordHash: string;
    role: string;
  }): Promise<UserDocument> {
    const created = new this.userModel({
      email: payload.email.toLowerCase(),
      passwordHash: payload.passwordHash,
      role: payload.role,
      passwordVersion: 1,
      emailVerified: false,
      isDeleted: false,
    });
    return created.save();
  }

  async markEmailVerified(userId: string): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      { $set: { emailVerified: true, emailVerifiedAt: new Date() } },
    );
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.userModel.updateOne({ _id: userId }, { $set: { passwordHash } });
  }

  /**
   * Updates user password and increments passwordVersion atomically.
   *
   * Why increment:
   * - any reset token signed with the previous passwordVersion becomes invalid
   * - prevents reset-token replay until token TTL expiration
   */
  async updatePasswordAndBumpVersion(
    userId: string,
    passwordHash: string,
  ): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      {
        $set: { passwordHash },
        $inc: { passwordVersion: 1 },
      },
    );
  }

  async setAdminFlags(userId: string): Promise<void> {
    await this.userModel.updateOne(
      { _id: userId },
      {
        $set: {
          role: 'admin',
          emailVerified: true,
          isDeleted: false,
          deletedAt: null,
          emailVerifiedAt: new Date(),
        },
      },
    );
  }
}
