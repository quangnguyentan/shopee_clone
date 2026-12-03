import { JwtService } from '@nestjs/jwt';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '@/user/entities/user.entity';
import { AppException } from '@/common/exceptions/app.exception';
import { AUTH_ERROR } from '@/common/errors/auth.error';
import { SessionsService } from '@/session/session.service';
import { AuthService } from './auth.service';
import { RefreshToken } from './entities/refresh-token.entity';

const createService = (
  existingEmail: User | null,
  existingPhone: User | null,
  saveError?: Error,
) => {
  const queryBuilder = {
    where: jest.fn().mockReturnThis(),
    getOne: jest.fn().mockResolvedValue(existingEmail),
  };
  const userRepository = {
    createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    findOne: jest.fn().mockResolvedValue(existingPhone),
    create: jest.fn((entity: Partial<User>) => entity),
    save: jest.fn(() =>
      saveError ? Promise.reject(saveError) : Promise.resolve(null),
    ),
  };
  const service = new AuthService(
    userRepository as unknown as Repository<User>,
    {} as Repository<RefreshToken>,
    {} as JwtService,
    {} as SessionsService,
  );

  return { service, userRepository };
};

const existingUser = { id: 'existing-user' } as unknown as User;

describe('AuthService registration conflicts', () => {
  it('returns an email-specific conflict when the email already exists', async () => {
    const { service, userRepository } = createService(existingUser, null);

    let thrown: unknown;
    try {
      await service.register({
        email: 'buyer@example.com',
        phone: '1234567890',
        password: 'password123',
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(AppException);
    expect((thrown as AppException).getResponse()).toMatchObject({
      code: AUTH_ERROR.EMAIL_EXISTS,
    });
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('returns a phone-specific conflict when the phone already exists', async () => {
    const { service, userRepository } = createService(null, existingUser);

    let thrown: unknown;
    try {
      await service.register({
        email: 'buyer@example.com',
        phone: '1234567890',
        password: 'password123',
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(AppException);
    expect((thrown as AppException).getResponse()).toMatchObject({
      code: AUTH_ERROR.PHONE_EXISTS,
    });
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('maps a concurrent phone insert conflict to the phone error code', async () => {
    const driverError = Object.assign(new Error('duplicate key'), {
      code: '23505',
      constraint: 'uq_users_phone_active',
    });
    const databaseError = new QueryFailedError(
      'INSERT INTO users',
      [],
      driverError,
    );
    const { service } = createService(null, null, databaseError);

    let thrown: unknown;
    try {
      await service.register({
        email: 'buyer@example.com',
        phone: '1234567890',
        password: 'password123',
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(AppException);
    expect((thrown as AppException).getResponse()).toMatchObject({
      code: AUTH_ERROR.PHONE_EXISTS,
    });
  });
});
