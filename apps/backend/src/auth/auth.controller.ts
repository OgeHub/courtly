import {
  Body,
  Controller,
  Post,
  Get,
  UseGuards,
  Res,
  HttpCode,
  Req,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { ApiBody } from '@nestjs/swagger';

import type {
  AuthenticatedRequest,
  LoginResponse,
} from './interfaces/auth.interface.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

export const ACCESS_TOKEN_COOKIE = 'access_token';

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(200)
  @ApiBody({ type: LoginDto })
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponse> {
    const { accessToken, user } = await this.authService.login(loginDto);

    response.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      secure: this.configService.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge:
        Number(this.configService.getOrThrow<string>('JWT_EXPIRES_IN')) * 1000,
    });

    return { user };
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) response: Response): void {
    response.clearCookie(ACCESS_TOKEN_COOKIE, {
      httpOnly: true,
      secure: this.configService.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: '/',
    });
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@Req() req: AuthenticatedRequest) {
    return this.authService.currentUser(req.user.id);
  }
}
