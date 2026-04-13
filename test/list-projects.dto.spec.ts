import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ListProjectsDto } from '../src/projects/dto/list-projects.dto';

describe('ListProjectsDto validation', () => {
  it('accepts allowed sorting values', async () => {
    const dto = plainToInstance(ListProjectsDto, {
      sortBy: 'updatedAt',
      order: 'desc',
      page: 1,
      limit: 20,
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('rejects unknown sorting values', async () => {
    const dto = plainToInstance(ListProjectsDto, {
      sortBy: 'priority',
      order: 'up',
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
