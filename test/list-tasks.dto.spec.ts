import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { TaskTag } from '../src/common/enums/task-tag.enum';
import { ListTasksDto } from '../src/tasks/dto/list-tasks.dto';

describe('ListTasksDto validation', () => {
  it('accepts valid date filters and sorting', async () => {
    const dto = plainToInstance(ListTasksDto, {
      projectId: '680fca8ab10cc57f42f8c0bf',
      deadlineFrom: '2026-01-01T00:00:00.000Z',
      deadlineTo: '2026-12-31T23:59:59.000Z',
      sortBy: 'deadline',
      order: 'asc',
      tag: TaskTag.BACKEND,
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('rejects invalid date and sort values', async () => {
    const dto = plainToInstance(ListTasksDto, {
      projectId: '680fca8ab10cc57f42f8c0bf',
      deadlineFrom: 'not-a-date',
      sortBy: 'priority',
      order: 'up',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
