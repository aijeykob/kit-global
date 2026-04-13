import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { TaskTag } from '../../common/enums/task-tag.enum';
import { TaskLocationDto } from './task-location.dto';
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';

export class CreateTaskDto {
  @ApiProperty({
    description: 'Parent project id',
    example: '680fca8ab10cc57f42f8c0bf',
  })
  @IsMongoId()
  projectId: string;

  @ApiPropertyOptional({
    description: 'Parent task id for nested tasks',
    example: '680fca8ab10cc57f42f8c0aa',
  })
  @IsOptional()
  @IsMongoId()
  parentTaskId?: string;

  @ApiProperty({ example: 'Design DB schema' })
  @IsString()
  @MaxLength(160)
  title: string;

  @ApiPropertyOptional({
    example: 'Prepare schema for projects/tasks/comments',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ enum: TaskStatus, example: TaskStatus.TODO })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiPropertyOptional({
    enum: TaskTag,
    isArray: true,
    example: [TaskTag.BACKEND, TaskTag.BUG],
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TaskTag, { each: true })
  tags?: TaskTag[];

  @ApiPropertyOptional({ example: '2026-05-01T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiPropertyOptional({ type: TaskLocationDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => TaskLocationDto)
  location?: TaskLocationDto;
}
