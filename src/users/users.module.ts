import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserSession, UserSessionSchema } from '../auth/schemas/user-session.schema';
import { UsersService } from './users.service';
import { User, UserSchema } from './schemas/user.schema';
import { AdminBootstrapService } from './admin-bootstrap.service';
import { UsersController } from './users.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: UserSession.name, schema: UserSessionSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService, AdminBootstrapService],
  exports: [UsersService, MongooseModule],
})
export class UsersModule {}
