import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { TaskStatus } from '../src/common/enums/task-status.enum';
import { TaskTag } from '../src/common/enums/task-tag.enum';
import { CreateTaskDto } from '../src/tasks/dto/create-task.dto';
import { ListSubtasksDto } from '../src/tasks/dto/list-subtasks.dto';
import { ListTasksDto } from '../src/tasks/dto/list-tasks.dto';
import { TaskLocationDto } from '../src/tasks/dto/task-location.dto';
import { TasksAnalyticsDto } from '../src/tasks/dto/tasks-analytics.dto';
import { UpdateTaskDto } from '../src/tasks/dto/update-task.dto';

describe('Tasks DTO validation', () => {
  it('TaskLocationDto validates point coordinates', async () => {
    const dto = plainToInstance(TaskLocationDto, {
      type: 'Point',
      coordinates: [30.5234, 50.4501],
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('CreateTaskDto accepts valid payload', async () => {
    const dto = plainToInstance(CreateTaskDto, {
      projectId: '680fca8ab10cc57f42f8c0bf',
      parentTaskId: '680fca8ab10cc57f42f8c0aa',
      title: 'Implement DTO tests',
      description: 'Cover all task DTOs',
      status: TaskStatus.IN_PROGRESS,
      tags: [TaskTag.TESTS, TaskTag.BACKEND],
      deadline: '2026-05-01T10:00:00.000Z',
      location: {
        type: 'Point',
        coordinates: [30.5234, 50.4501],
      },
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('UpdateTaskDto allows partial inherited fields', async () => {
    const dto = plainToInstance(UpdateTaskDto, {
      title: 'Renamed task',
      tags: [TaskTag.REFACTOR],
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('ListTasksDto validates project id and date range format', async () => {
    const dto = plainToInstance(ListTasksDto, {
      projectId: '680fca8ab10cc57f42f8c0bf',
      deadlineFrom: '2026-01-01T00:00:00.000Z',
      deadlineTo: '2026-12-31T23:59:59.000Z',
      status: TaskStatus.TODO,
      tag: TaskTag.BACKEND,
      sortBy: 'deadline',
      order: 'desc',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('ListSubtasksDto transforms recursive query flag', async () => {
    const dto = plainToInstance(ListSubtasksDto, { recursive: 'true' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.recursive).toBe(true);
  });

  it('TasksAnalyticsDto validates optional filters', async () => {
    const dto = plainToInstance(TasksAnalyticsDto, {
      projectId: '680fca8ab10cc57f42f8c0bf',
      from: '2026-04-01T00:00:00.000Z',
      to: '2026-04-30T23:59:59.999Z',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
