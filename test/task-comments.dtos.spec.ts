import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateTaskCommentDto } from '../src/task-comments/dto/create-task-comment.dto';
import { UpdateTaskCommentDto } from '../src/task-comments/dto/update-task-comment.dto';

describe('Task comments DTO validation', () => {
  it('CreateTaskCommentDto accepts valid comment', async () => {
    const dto = plainToInstance(CreateTaskCommentDto, {
      content: 'Need to split this task into two subtasks.',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('CreateTaskCommentDto rejects too long content', async () => {
    const dto = plainToInstance(CreateTaskCommentDto, {
      content: 'a'.repeat(5001),
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('UpdateTaskCommentDto allows partial payload', async () => {
    const dto = plainToInstance(UpdateTaskCommentDto, {
      content: 'Updated text',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
