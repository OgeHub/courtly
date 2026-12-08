import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import type { Request } from 'express';

import { UsersService } from '../../users/users.service.js';
import { ACCESS_TOKEN_COOKIE } from '../auth.controller.js';

interface JwtPayload {
  sub: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: (request: Request): string | null => {
        const cookies: Record<string, unknown> | undefined = request.cookies;
        const token = cookies?.[ACCESS_TOKEN_COOKIE];
        return typeof token === 'string' && token.length > 0 ? token : null;
      },
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.usersService.findById(payload.sub);

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User is no longer active');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
