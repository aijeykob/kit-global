import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ProjectStatus } from '../src/common/enums/project-status.enum';
import { CreateProjectDto } from '../src/projects/dto/create-project.dto';
import { ListProjectsDto } from '../src/projects/dto/list-projects.dto';
import { UpdateProjectDto } from '../src/projects/dto/update-project.dto';

describe('Projects DTO validation', () => {
  it('CreateProjectDto accepts valid payload', async () => {
    const dto = plainToInstance(CreateProjectDto, {
      name: 'KIT Global Backend',
      description: 'Main project',
      status: ProjectStatus.ACTIVE,
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('CreateProjectDto rejects invalid status', async () => {
    const dto = plainToInstance(CreateProjectDto, {
      name: 'KIT Global Backend',
      status: 'invalid_status',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('UpdateProjectDto allows partial payload', async () => {
    const dto = plainToInstance(UpdateProjectDto, {
      description: 'Updated description',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('ListProjectsDto validates sorting options', async () => {
    const dto = plainToInstance(ListProjectsDto, {
      sortBy: 'createdAt',
      order: 'asc',
      page: 1,
      limit: 20,
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
