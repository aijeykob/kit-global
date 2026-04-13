import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsMongoId, IsOptional } from 'class-validator';

export class TasksAnalyticsDto {
  @ApiPropertyOptional({
    description:
      'Optional project id to calculate analytics only for one project',
    example: '680fca8ab10cc57f42f8c0bf',
  })
  @IsOptional()
  @IsMongoId()
  projectId?: string;

  @ApiPropertyOptional({
    description: 'Optional lower bound for createdAt (UTC ISO string)',
    example: '2026-04-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({
    description: 'Optional upper bound for createdAt (UTC ISO string)',
    example: '2026-04-30T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  to?: string;
}
