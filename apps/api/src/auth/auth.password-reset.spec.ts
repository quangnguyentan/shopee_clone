import * as bcrypt from 'bcrypt';
import { EntityManager, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { User } from '@/user/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { SessionsService } from '@/session/session.service';
import { AppException } from '@/common/exceptions/app.exception';

const createService = (user: User | null) => {
  const queryBuilder = {
    setLock: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getOne: jest.fn().mockResolvedValue(user),
  };
  const userRepository = {
    createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    save: jest.fn(async (entity: User) => entity),
  };
  const manager = {
    getRepository: jest.fn().mockReturnValue(userRepository),
  };
  const userRepo = {
    manager: {
      transaction: jest.fn(
        (callback: (transactionManager: EntityManager) => Promise<unknown>) =>
          callback(manager as unknown as EntityManager),
      ),
    },
  } as unknown as Repository<User>;
  const sessionsService = {
    revokeAll: jest.fn().mockResolvedValue(undefined),
  } as unknown as SessionsService;
  const service = new AuthService(
    userRepo,
    {} as Repository<RefreshToken>,
    {} as JwtService,
    sessionsService,
  );

  return { service, sessionsService, userRepository };
};

const createResetUser = async (): Promise<User> =>
  ({
    id: 'user-id',
    email: 'buyer@example.com',
    role: 'buyer',
    auth_provider: 'local',
    email_verified: true,
    password_hash: 'old-password-hash',
    password_reset_otp: await bcrypt.hash('123456', 4),
    password_reset_otp_expires_at: new Date(Date.now() + 60_000),
    password_reset_otp_attempts: 0,
    last_password_reset_sent_at: new Date(),
  }) as unknown as User;

describe('AuthService password reset', () => {
  it('returns a generic response for an unknown account', async () => {
    const { service } = createService(null);

    await expect(
      service.requestPasswordReset('missing@example.com'),
    ).resolves.toEqual({
      message:
        'If an account exists for this email, a password reset code has been sent.',
    });
  });

  it('changes the password and revokes existing sessions for a valid code', async () => {
    const user = await createResetUser();
    const { service, sessionsService, userRepository } = createService(user);

    await expect(
      service.resetPassword('buyer@example.com', '123456', 'new-password'),
    ).resolves.toEqual({ message: 'Password reset successfully' });

    expect(await bcrypt.compare('new-password', user.password_hash ?? '')).toBe(
      true,
    );
    expect(user.password_reset_otp).toBeNull();
    expect(user.password_reset_otp_expires_at).toBeNull();
    expect(user.password_reset_otp_attempts).toBe(0);
    expect(userRepository.save).toHaveBeenCalledWith(user);
    expect(sessionsService.revokeAll).toHaveBeenCalledWith('user-id');
  });

  it('counts invalid codes and expires the code after the attempt limit', async () => {
    const user = await createResetUser();
    user.password_reset_otp_attempts = 4;
    const { service, sessionsService, userRepository } = createService(user);

    await expect(
      service.resetPassword('buyer@example.com', '654321', 'new-password'),
    ).rejects.toBeInstanceOf(AppException);

    expect(user.password_reset_otp).toBeNull();
    expect(user.password_reset_otp_expires_at).toBeNull();
    expect(user.password_reset_otp_attempts).toBe(0);
    expect(userRepository.save).toHaveBeenCalledWith(user);
    expect(sessionsService.revokeAll).not.toHaveBeenCalled();
  });
});
