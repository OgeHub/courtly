import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { RolesGuard } from './guards/roles.guard.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';
import { User, UserRole } from '../users/models/user.model.js';
import { BookingsController } from '../bookings/bookings.controller.js';
import { BookingsService } from '../bookings/bookings.service.js';
import { CourtsController } from '../courts/courts.controller.js';
import { CourtsService } from '../courts/courts.service.js';

vi.mock('../users/models/user.model.js', () => ({
  User: class User {},
  UserRole: { USER: 'USER', ADMIN: 'ADMIN' },
}));

describe('Cookie authentication', () => {
  let app: INestApplication;
  let config: ConfigService;
  let jwt: JwtService;
  let user: User;

  beforeEach(async () => {
    config = new ConfigService({
      NODE_ENV: 'development',
      COOKIE_SECURE: 'false',
      JWT_SECRET: 'test-only-secret-for-cookie-authentication',
      JWT_EXPIRES_IN: '3600',
    });
    jwt = new JwtService({
      secret: config.getOrThrow<string>('JWT_SECRET'),
      signOptions: { expiresIn: 3600 },
    });
    user = Object.assign(new User(), {
      id: 'user-1',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane@example.com',
      role: UserRole.USER,
      isActive: true,
      validatePassword: (password: string) => password === 'correct-password',
    });
    const usersService = new UsersService(User);
    vi.spyOn(usersService, 'findByEmail').mockResolvedValue(user);
    vi.spyOn(usersService, 'findById').mockResolvedValue(user);

    // Vitest's transformer does not emit constructor metadata.
    Reflect.defineMetadata(
      'design:paramtypes',
      [AuthService, ConfigService],
      AuthController,
    );
    Reflect.defineMetadata('design:paramtypes', [Reflector], RolesGuard);
    Reflect.defineMetadata(
      'design:paramtypes',
      [BookingsService],
      BookingsController,
    );
    Reflect.defineMetadata(
      'design:paramtypes',
      [CourtsService],
      CourtsController,
    );
    const module = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
      controllers: [AuthController, BookingsController, CourtsController],
      providers: [
        { provide: ConfigService, useValue: config },
        {
          provide: BookingsService,
          useValue: {
            getMyBookings: vi.fn().mockResolvedValue([]),
            getAllBookings: vi.fn().mockResolvedValue({ bookings: [] }),
            getDailyBookings: vi.fn().mockResolvedValue({ bookings: [], date: '2030-01-02' }),
          },
        },
        {
          provide: CourtsService,
          useValue: {
            findAllForAdmin: vi.fn().mockResolvedValue({ courts: [] }),
          },
        },
        JwtAuthGuard,
        RolesGuard,
        {
          provide: AuthService,
          useValue: new AuthService(usersService, jwt),
        },
        {
          provide: JwtStrategy,
          useValue: new JwtStrategy(config, usersService),
        },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  it('returns only user details and sets a reusable HttpOnly cookie', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: user.email, password: 'correct-password' })
      .expect(200);

    expect(response.body).toEqual({
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      },
    });
    const cookies = response.get('Set-Cookie');
    expect(cookies).toHaveLength(1);
    const cookie = cookies![0];
    expect(cookie).toMatch(/^access_token=/);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Max-Age=3600');
    expect(cookie).not.toContain('Secure');

    await request(app.getHttpServer())
      .get('/bookings/me')
      .set('Cookie', cookie.split(';')[0])
      .expect(200)
      .expect([]);
  });

  it('marks the cookie Secure in production', async () => {
    config.set('NODE_ENV', 'production');
    config.set('COOKIE_SECURE', 'true');
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: user.email, password: 'correct-password' })
      .expect(200);

    expect(response.get('Set-Cookie')![0]).toContain('Secure');
  });

  it('does not set a cookie when login fails', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: user.email, password: 'wrong-password' })
      .expect(401);

    expect(response.get('Set-Cookie')).toBeUndefined();
  });

  it('clears the session cookie so subsequent requests stay signed out', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/login')
      .send({ email: user.email, password: 'correct-password' })
      .expect(200);
    await agent.get('/api/auth/me').expect(200);

    const response = await agent.post('/api/auth/logout').expect(204);
    const cookies = response.get('Set-Cookie');
    expect(cookies).toHaveLength(1);
    expect(cookies![0]).toMatch(/^access_token=;/);
    expect(cookies![0]).toContain('Path=/');
    expect(cookies![0]).toContain('HttpOnly');
    expect(cookies![0]).toContain('SameSite=Lax');
    expect(cookies![0]).toContain('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    expect(cookies![0]).not.toContain('Secure');
    await agent.get('/api/auth/me').expect(401);
    await agent.get('/bookings/me').expect(401);
  });

  it.each([undefined, 'access_token=invalid'])(
    'allows logout without a valid session (%s) and matches production cookie attributes',
    async (cookie) => {
      config.set('NODE_ENV', 'production');
      config.set('COOKIE_SECURE', 'true');
      const logout = request(app.getHttpServer()).post('/api/auth/logout');
      if (cookie) logout.set('Cookie', cookie);
      const response = await logout.expect(204);
      const clearedCookie = response.get('Set-Cookie')![0];
      expect(clearedCookie).toMatch(/^access_token=;/);
      expect(clearedCookie).toContain('Secure');
      expect(clearedCookie).toContain('HttpOnly');
      expect(clearedCookie).toContain('SameSite=Lax');
      expect(clearedCookie).toContain('Path=/');
    },
  );

  it('rejects missing, invalid, expired, and bearer-only tokens', async () => {
    const unauthorizedBody = {
      statusCode: 401,
      message: 'Unauthorized: login to gain access',
      error: 'Unauthorized',
    };
    await request(app.getHttpServer())
      .get('/bookings/me')
      .expect(401)
      .expect(unauthorizedBody);
    for (const token of [
      'invalid',
      await jwt.signAsync({ sub: user.id }, { expiresIn: -1 }),
    ]) {
      await request(app.getHttpServer())
        .get('/bookings/me')
        .set('Cookie', `access_token=${token}`)
        .expect(401)
        .expect(unauthorizedBody);
    }
    await request(app.getHttpServer())
      .get('/bookings/me')
      .set('Authorization', `Bearer ${await jwt.signAsync({ sub: user.id })}`)
      .expect(401)
      .expect(unauthorizedBody);
  });

  it('rejects an inactive user even with a valid cookie', async () => {
    user.isActive = false;
    await request(app.getHttpServer())
      .get('/bookings/me')
      .set('Cookie', `access_token=${await jwt.signAsync({ sub: user.id })}`)
      .expect(401);
  });

  it('returns an explicit permission error for a user accessing an admin route', async () => {
    await request(app.getHttpServer())
      .get('/courts/admin')
      .set('Cookie', `access_token=${await jwt.signAsync({ sub: user.id })}`)
      .expect(403)
      .expect({
        statusCode: 403,
        message: "You don't have permission to perform this action",
        error: 'Forbidden',
      });
  });

  it('allows admins and keeps unauthenticated admin requests at 401', async () => {
    await request(app.getHttpServer()).get('/courts/admin').expect(401).expect({
      statusCode: 401,
      message: 'Unauthorized: login to gain access',
      error: 'Unauthorized',
    });

    user.role = UserRole.ADMIN;
    await request(app.getHttpServer())
      .get('/courts/admin')
      .set('Cookie', `access_token=${await jwt.signAsync({ sub: user.id })}`)
      .expect(200)
      .expect({ courts: [] });
  });

  it.each(['/bookings/admin', '/bookings/admin/day?date=2030-01-02'])(
    'restricts booking administration to authenticated admins: %s',
    async (path) => {
      await request(app.getHttpServer()).get(path).expect(401);
      const cookie = `access_token=${await jwt.signAsync({ sub: user.id })}`;
      await request(app.getHttpServer()).get(path).set('Cookie', cookie).expect(403);

      user.role = UserRole.ADMIN;
      const response = await request(app.getHttpServer())
        .get(path)
        .set('Cookie', cookie)
        .expect(200);
      expect(response.body.bookings).toEqual([]);
    },
  );
});
