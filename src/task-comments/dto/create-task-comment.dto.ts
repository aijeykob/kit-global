import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class CreateTaskCommentDto {
  @ApiProperty({ example: 'Need to split this task into two subtasks.' })
  @IsString()
  @MaxLength(5000)
  content: string;
}
