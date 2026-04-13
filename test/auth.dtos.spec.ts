import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { LoginDto } from '../src/auth/dto/login.dto';
import { AuthResponseDto } from '../src/auth/dto/auth-response.dto';
import { RefreshDto } from '../src/auth/dto/refresh.dto';
import { RegisterDto } from '../src/auth/dto/register.dto';
import { ResetPasswordConfirmDto } from '../src/auth/dto/reset-password-confirm.dto';
import { ResetPasswordRequestDto } from '../src/auth/dto/reset-password-request.dto';
import { VerifyEmailDto } from '../src/auth/dto/verify-email.dto';

describe('Auth DTO validation', () => {
  it('AuthResponseDto has expected token fields', () => {
    const dto: AuthResponseDto = {
      accessToken: 'access',
      refreshToken: 'refresh',
    };
    expect(dto.accessToken).toBeDefined();
    expect(dto.refreshToken).toBeDefined();
  });

  it('RegisterDto validates strong password', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'candidate@kit.global',
      password: 'StrongPass123!',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('RegisterDto rejects weak password', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'candidate@kit.global',
      password: 'weak',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('LoginDto rejects invalid email', async () => {
    const dto = plainToInstance(LoginDto, {
      email: 'invalid-email',
      password: 'StrongPass123!',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('RefreshDto requires refresh token string', async () => {
    const dto = plainToInstance(RefreshDto, { refreshToken: 'token' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('ResetPasswordRequestDto validates email', async () => {
    const dto = plainToInstance(ResetPasswordRequestDto, {
      email: 'candidate@kit.global',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('ResetPasswordConfirmDto validates token and password policy', async () => {
    const dto = plainToInstance(ResetPasswordConfirmDto, {
      token: 'reset-token',
      password: 'StrongPass123!',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('VerifyEmailDto requires token', async () => {
    const dto = plainToInstance(VerifyEmailDto, { token: 'verify-token' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
