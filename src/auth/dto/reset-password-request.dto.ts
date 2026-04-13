import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class ResetPasswordRequestDto {
  @ApiProperty({ example: 'candidate@kit.global' })
  @IsEmail()
  email: string;
}
