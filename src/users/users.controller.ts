import { Controller, Delete, Param, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Admin soft delete user' })
  @ApiForbiddenResponse({ description: 'Accessible only for admin role' })
  remove(@Param('id') id: string): Promise<{ key: string }> {
    return this.usersService.softDeleteByAdmin(id);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Admin restore soft-deleted user' })
  @ApiForbiddenResponse({ description: 'Accessible only for admin role' })
  restore(@Param('id') id: string): Promise<{ key: string }> {
    return this.usersService.restoreByAdmin(id);
  }
}
