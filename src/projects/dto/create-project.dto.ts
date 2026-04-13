import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ProjectStatus } from '../../common/enums/project-status.enum';

export class CreateProjectDto {
  @ApiProperty({ example: 'KIT Global Backend' })
  @IsString()
  @MaxLength(120)
  name: string;

  @ApiProperty({
    example: 'Main project for task management API',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({
    enum: ProjectStatus,
    required: false,
    example: ProjectStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(ProjectStatus)
  status?: ProjectStatus;
}
