import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength, Matches } from 'class-validator';

export class ResetPasswordConfirmDto {
  @ApiProperty()
  @IsString()
  token: string;

  /**
   * Password policy is intentionally strict and mirrors the registration policy.
   * This keeps auth behavior predictable across register/reset flows.
   */
  @ApiProperty({
    example: 'StrongPass123!',
    description:
      'Password must have at least 8 chars, 1 uppercase, 1 lowercase, 1 digit and 1 special symbol.',
  })
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, {
    message:
      'Password must include uppercase, lowercase, number and special symbol.',
  })
  password: string;
}
