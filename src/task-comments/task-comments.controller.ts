import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { CreateTaskCommentDto } from './dto/create-task-comment.dto';
import { UpdateTaskCommentDto } from './dto/update-task-comment.dto';
import { TaskCommentsService } from './task-comments.service';

@ApiTags('Task Comments')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('tasks/:taskId/comments')
export class TaskCommentsController {
  constructor(private readonly taskCommentsService: TaskCommentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create comment for task' })
  create(
    @CurrentUser() user: JwtPayload,
    @Param('taskId') taskId: string,
    @Body() dto: CreateTaskCommentDto,
  ) {
    return this.taskCommentsService.create(user.sub, taskId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List task comments' })
  list(@CurrentUser() user: JwtPayload, @Param('taskId') taskId: string) {
    return this.taskCommentsService.list(user.sub, taskId);
  }

  @Patch(':commentId')
  @ApiOperation({ summary: 'Update task comment' })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('taskId') taskId: string,
    @Param('commentId') commentId: string,
    @Body() dto: UpdateTaskCommentDto,
  ) {
    return this.taskCommentsService.update(user.sub, taskId, commentId, dto);
  }

  @Patch(':commentId/restore')
  @ApiOperation({ summary: 'Restore soft-deleted task comment' })
  restore(
    @CurrentUser() user: JwtPayload,
    @Param('taskId') taskId: string,
    @Param('commentId') commentId: string,
  ) {
    return this.taskCommentsService.restore(user.sub, taskId, commentId);
  }

  @Delete(':commentId')
  @ApiOperation({ summary: 'Soft delete task comment' })
  remove(
    @CurrentUser() user: JwtPayload,
    @Param('taskId') taskId: string,
    @Param('commentId') commentId: string,
  ) {
    return this.taskCommentsService.remove(user.sub, taskId, commentId);
  }
}
