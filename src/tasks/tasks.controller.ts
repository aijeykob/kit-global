import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import type { JwtPayload } from '../common/interfaces/jwt-payload.interface';
import { CreateTaskDto } from './dto/create-task.dto';
import { ListSubtasksDto } from './dto/list-subtasks.dto';
import { ListTasksDto } from './dto/list-tasks.dto';
import { TasksAnalyticsDto } from './dto/tasks-analytics.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@ApiTags('Tasks')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({ summary: 'Create task in project' })
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateTaskDto) {
    return this.tasksService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List tasks by project with filters' })
  list(@CurrentUser() user: JwtPayload, @Query() query: ListTasksDto) {
    return this.tasksService.list(user.sub, query);
  }

  @Get('analytics')
  @UseGuards(RolesGuard)
  @Roles('admin')
  @ApiOperation({
    summary: 'Admin analytics for created tasks metadata',
    description:
      'Aggregated analytics for tasks. Includes total count, status split, overdue count, top tags and tasks created by day.',
  })
  @ApiQuery({
    name: 'projectId',
    required: false,
    description: 'Optional project id to scope analytics to one project',
    example: '680fca8ab10cc57f42f8c0bf',
  })
  @ApiQuery({
    name: 'from',
    required: false,
    description: 'Optional lower bound for createdAt in UTC ISO format',
    example: '2026-04-01T00:00:00.000Z',
  })
  @ApiQuery({
    name: 'to',
    required: false,
    description: 'Optional upper bound for createdAt in UTC ISO format',
    example: '2026-04-30T23:59:59.999Z',
  })
  @ApiOkResponse({
    description:
      'Returns analytics object with summary, status counters, top tags (top 10) and createdByDay series',
  })
  @ApiForbiddenResponse({ description: 'Accessible only for admin role' })
  analytics(@Query() query: TasksAnalyticsDto) {
    return this.tasksService.getAnalytics(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get task by id' })
  getOne(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.tasksService.getById(user.sub, id);
  }

  @Get(':id/subtasks')
  @ApiOperation({ summary: 'List direct subtasks or descendants tree' })
  listSubtasks(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Query() query: ListSubtasksDto,
  ) {
    return this.tasksService.listSubtasks(
      user.sub,
      id,
      query.recursive ?? false,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update task' })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(user.sub, id, dto);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore soft-deleted task' })
  restore(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.tasksService.restore(user.sub, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete task' })
  remove(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.tasksService.remove(user.sub, id);
  }
}
