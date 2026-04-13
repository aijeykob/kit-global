import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { TaskTag } from '../src/common/enums/task-tag.enum';
import { CreateTaskDto } from '../src/tasks/dto/create-task.dto';

describe('CreateTaskDto validation', () => {
  it('accepts whitelisted task tags', async () => {
    const dto = plainToInstance(CreateTaskDto, {
      projectId: '680fca8ab10cc57f42f8c0bf',
      title: 'Implement typed tags',
      tags: [TaskTag.BACKEND, TaskTag.TESTS],
      deadline: '2026-05-01T10:00:00.000Z',
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('rejects unknown tags', async () => {
    const dto = plainToInstance(CreateTaskDto, {
      projectId: '680fca8ab10cc57f42f8c0bf',
      title: 'Invalid tags',
      tags: ['random_tag'],
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
